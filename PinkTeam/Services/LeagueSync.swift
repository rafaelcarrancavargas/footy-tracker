import Foundation
import SwiftData

/// Folds what the league publishes into what we keep. Fixtures, clubs and the
/// table come from them; scorelines, goalscorers and lineups stay ours, and are
/// never written over.
enum LeagueSync {
    struct Report {
        var season = ""
        var addedClubs = 0
        var addedFixtures = 0
        var movedFixtures = 0
        var tableRows = 0

        /// "3 fixtures added, 1 moved, 10 table rows" — or the quiet case.
        var summary: String {
            var parts: [String] = []
            if addedClubs > 0 { parts.append("\(addedClubs) club\(addedClubs == 1 ? "" : "s")") }
            if addedFixtures > 0 { parts.append("\(addedFixtures) fixture\(addedFixtures == 1 ? "" : "s")") }
            if movedFixtures > 0 { parts.append("\(movedFixtures) moved") }
            if tableRows > 0 { parts.append("\(tableRows) table rows") }
            return parts.isEmpty ? "Already up to date" : parts.joined(separator: " · ")
        }
    }

    enum Failure: LocalizedError {
        case noLeague(String)

        var errorDescription: String? {
            switch self {
            case .noLeague(let name): "The league does not list a \(name) Sunday season."
            }
        }
    }

    /// Reads the league, then merges. The fetching happens first and all at
    /// once, so a half finished download never leaves the store half written.
    @MainActor
    static func pull(_ season: Season, into context: ModelContext) async throws -> Report {
        let leagueID: Int
        if let known = season.leagueAppsID {
            leagueID = known
        } else {
            let leagues = try await LeagueApps.ourLeagues()
            guard let match = leagues.first(where: { $0.seasonName.caseInsensitiveCompare(season.name) == .orderedSame }) else {
                throw Failure.noLeague(season.name)
            }
            leagueID = match.id
        }

        let year = Calendar.current.component(.year, from: season.startDate)
        let fixtures = try await LeagueApps.fixtures(leagueID: leagueID, around: year)
        let standings = try await LeagueApps.standings(leagueID: leagueID)

        var report = Report(season: season.name)
        season.leagueAppsID = leagueID

        merge(fixtures: fixtures, into: season, context: context, report: &report)
        merge(standings: standings, into: season, report: &report)

        season.syncedAt = .now
        return report
    }

    // MARK: Fixtures

    @MainActor
    private static func merge(
        fixtures: [LeagueApps.Fixture],
        into season: Season,
        context: ModelContext,
        report: inout Report
    ) {
        guard let opening = fixtures.first?.date else { return }
        let rounds = roundNumbers(from: opening)

        for fixture in fixtures {
            let home = club(named: fixture.home, id: fixture.homeID, in: season, context: context, report: &report)
            let away = club(named: fixture.away, id: fixture.awayID, in: season, context: context, report: &report)

            let match = existing(fixture, home: home, away: away, in: season) ?? {
                let fresh = Match(date: fixture.date, matchday: 1)
                fresh.season = season
                fresh.homeTeam = home
                fresh.awayTeam = away
                context.insert(fresh)
                report.addedFixtures += 1
                return fresh
            }()

            if match.date != fixture.date { report.movedFixtures += 1 }

            // Everything the league owns. The score, the status and anything
            // we logged against the match are left exactly as they were.
            match.leagueAppsID = fixture.id
            match.date = fixture.date
            match.matchday = rounds(fixture.date)
            match.stage = switch fixture.stage {
            case .regular: .regular
            case .semiFinal: .semiFinal
            case .final: .final
            }
            if !fixture.pitch.isEmpty { match.venue = fixture.pitch }
            if !fixture.note.isEmpty { match.note = fixture.note }
        }
    }

    /// A match already on file: the same game over there, or failing that the
    /// same two clubs in the same week.
    @MainActor
    private static func existing(
        _ fixture: LeagueApps.Fixture,
        home: Team,
        away: Team,
        in season: Season
    ) -> Match? {
        if let byID = season.matches.first(where: { $0.leagueAppsID == fixture.id }) { return byID }

        let calendar = Calendar.current
        return season.matches.first { match in
            match.leagueAppsID == nil
                && match.homeTeam?.persistentModelID == home.persistentModelID
                && match.awayTeam?.persistentModelID == away.persistentModelID
                && calendar.isDate(match.date, equalTo: fixture.date, toGranularity: .weekOfYear)
        }
    }

    /// Rounds are weeks, counted from the opening day. A week nobody played is
    /// still a round, which is how the league numbers its byes.
    private static func roundNumbers(from opening: Date) -> (Date) -> Int {
        var calendar = Calendar(identifier: .gregorian)
        calendar.firstWeekday = 1   // the league plays Sundays
        let first = calendar.dateInterval(of: .weekOfYear, for: opening)?.start ?? opening

        return { date in
            guard let week = calendar.dateInterval(of: .weekOfYear, for: date)?.start else { return 1 }
            let weeks = calendar.dateComponents([.weekOfYear], from: first, to: week).weekOfYear ?? 0
            return max(1, weeks + 1)
        }
    }

    // MARK: Clubs

    @MainActor
    private static func club(
        named name: String,
        id: Int,
        in season: Season,
        context: ModelContext,
        report: inout Report
    ) -> Team {
        if id != 0, let byID = season.teams.first(where: { $0.leagueAppsID == id }) { return byID }

        if let byName = season.teams.first(where: { key($0.name) == key(name) }) {
            if byName.leagueAppsID == nil && id != 0 { byName.leagueAppsID = id }
            return byName
        }

        let club = Team(name: name)
        club.leagueAppsID = id == 0 ? nil : id
        club.season = season
        context.insert(club)
        report.addedClubs += 1
        return club
    }

    /// Club names are matched loosely: the league itself moves the "FA " prefix
    /// on and off between seasons, and types apostrophes both ways.
    static func key(_ name: String) -> String {
        var text = name
            .folding(options: [.diacriticInsensitive, .caseInsensitive], locale: .current)
            .replacingOccurrences(of: "\u{2019}", with: "'")
            .replacingOccurrences(of: #"[^a-z0-9]"#, with: "", options: .regularExpression)
        if text.hasPrefix("fa") { text.removeFirst(2) }
        return text
    }

    // MARK: Table

    @MainActor
    private static func merge(standings: [LeagueApps.Standing], into season: Season, report: inout Report) {
        for row in standings {
            let club = season.teams.first { team in
                if let id = row.teamID, team.leagueAppsID == id { return true }
                return team.leagueAppsID == nil && key(team.name) == key(row.name)
            }
            guard let club else { continue }

            if club.leagueAppsID == nil { club.leagueAppsID = row.teamID }
            club.officialPlayed = row.played
            club.officialWon = row.won
            club.officialDrawn = row.drawn
            club.officialLost = row.lost
            club.officialGoalsFor = row.goalsFor
            club.officialGoalsAgainst = row.goalsAgainst
            club.officialPoints = row.points
            report.tableRows += 1
        }
    }
}
