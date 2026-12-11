import Foundation
import SwiftData

/// A complete, readable snapshot of everything in the app.
///
/// Records reference each other by name rather than by database id, so an
/// archive written today still restores after the data model changes. That is
/// the whole point: a backup that only works against the schema that wrote it
/// is not a backup.
struct Archive: Codable {
    var version = 1
    var exportedAt = Date()
    var players: [ArchivedPlayer] = []
    var seasons: [ArchivedSeason] = []
}

struct ArchivedPlayer: Codable {
    var name: String
    var positions: String
    var countsTowardWomensMinimum: Bool
}

struct ArchivedSeason: Codable {
    var name: String
    var startDate: Date
    var isCurrent: Bool
    var leagueByeRounds: [Int]
    var teams: [ArchivedTeam]
    var squad: [ArchivedMembership]
    var matches: [ArchivedMatch]
}

struct ArchivedTeam: Codable {
    var name: String
    var shortName: String
    var colorHex: String
    var pointsAdjustment: Int = 0
}

struct ArchivedMembership: Codable {
    var player: String
    var isSub: Bool
}

struct ArchivedMatch: Codable {
    var date: Date
    var matchday: Int
    var venue: String
    var status: String
    var homeTeam: String?
    var awayTeam: String?
    var homeScore: Int
    var awayScore: Int
    var formation: String
    var stage: String = MatchStage.regular.rawValue
    var note: String = ""
    var penaltiesHome: Int?
    var penaltiesAway: Int?
    var goals: [ArchivedGoal]
    var lineup: [ArchivedSelection]
}

struct ArchivedGoal: Codable {
    var kind: String
    var minute: Int?
    var creditedToHome: Bool
    var scorer: String?
    var assistant: String?
}

struct ArchivedSelection: Codable {
    var role: String
    var slotIndex: Int
    var player: String?
}

enum ArchiveService {
    // MARK: Export

    static func export(from context: ModelContext) throws -> Data {
        let players = try context.fetch(FetchDescriptor<Player>())
        let seasons = try context.fetch(
            FetchDescriptor<Season>(sortBy: [SortDescriptor(\.startDate)])
        )

        var archive = Archive()
        archive.players = players
            .sorted { $0.name < $1.name }
            .map {
                ArchivedPlayer(
                    name: $0.name,
                    positions: $0.positionsRaw,
                    countsTowardWomensMinimum: $0.countsTowardWomensMinimum
                )
            }

        archive.seasons = seasons.map { season in
            ArchivedSeason(
                name: season.name,
                startDate: season.startDate,
                isCurrent: season.isCurrent,
                leagueByeRounds: season.leagueByeRounds.sorted(),
                teams: season.teams
                    .sorted { $0.name < $1.name }
                    .map { ArchivedTeam(name: $0.name, shortName: $0.shortName, colorHex: $0.colorHex, pointsAdjustment: $0.pointsAdjustment) },
                squad: season.memberships
                    .compactMap { membership in
                        membership.player.map { ArchivedMembership(player: $0.name, isSub: membership.isSub) }
                    }
                    .sorted { $0.player < $1.player },
                matches: season.matches
                    .sorted { $0.date < $1.date }
                    .map { match in
                        ArchivedMatch(
                            date: match.date,
                            matchday: match.matchday,
                            venue: match.venue,
                            status: match.statusRaw,
                            homeTeam: match.homeTeam?.name,
                            awayTeam: match.awayTeam?.name,
                            homeScore: match.homeScore,
                            awayScore: match.awayScore,
                            formation: match.formationRaw,
                            stage: match.stageRaw,
                            note: match.note,
                            penaltiesHome: match.penaltiesHome,
                            penaltiesAway: match.penaltiesAway,
                            goals: match.events
                                .map { event in
                                    ArchivedGoal(
                                        kind: event.kindRaw,
                                        minute: event.minute,
                                        creditedToHome: event.creditedToHome,
                                        scorer: event.scorer?.name,
                                        assistant: event.assistant?.name
                                    )
                                }
                                .sorted {
                                    ($0.minute ?? 0, $0.scorer ?? "", $0.kind)
                                        < ($1.minute ?? 0, $1.scorer ?? "", $1.kind)
                                },
                            lineup: match.selections
                                .map { selection in
                                    ArchivedSelection(
                                        role: selection.roleRaw,
                                        slotIndex: selection.slotIndex,
                                        player: selection.player?.name
                                    )
                                }
                                .sorted { ($0.role, $0.slotIndex) < ($1.role, $1.slotIndex) }
                        )
                    }
            )
        }

        let encoder = JSONEncoder()
        encoder.outputFormatting = [.prettyPrinted, .sortedKeys]
        encoder.dateEncodingStrategy = .iso8601
        return try encoder.encode(archive)
    }

    // MARK: Import

    static func decode(_ data: Data) throws -> Archive {
        let decoder = JSONDecoder()
        decoder.dateDecodingStrategy = .iso8601
        return try decoder.decode(Archive.self, from: data)
    }

    /// Replaces everything in the store with the archive's contents.
    static func restore(_ archive: Archive, into context: ModelContext) throws {
        // Deleted one at a time and in dependency order. A batch delete trips
        // the nullify inverses on MatchEvent's scorer and assistant.
        try wipe(Selection.self, in: context)
        try wipe(MatchEvent.self, in: context)
        try wipe(Match.self, in: context)
        try wipe(Membership.self, in: context)
        try wipe(Team.self, in: context)
        try wipe(Player.self, in: context)
        try wipe(Season.self, in: context)
        try context.save()

        var people: [String: Player] = [:]
        for entry in archive.players {
            let player = Player(
                name: entry.name,
                positions: entry.positions,
                countsTowardWomensMinimum: entry.countsTowardWomensMinimum
            )
            context.insert(player)
            people[entry.name] = player
        }

        for archived in archive.seasons {
            let season = Season(
                name: archived.name,
                startDate: archived.startDate,
                isCurrent: archived.isCurrent
            )
            season.leagueByeRounds = Set(archived.leagueByeRounds)
            context.insert(season)

            var clubs: [String: Team] = [:]
            for team in archived.teams {
                let club = Team(name: team.name, shortName: team.shortName, colorHex: team.colorHex)
                club.pointsAdjustment = team.pointsAdjustment
                club.season = season
                context.insert(club)
                clubs[team.name] = club
            }

            for entry in archived.squad {
                guard let player = people[entry.player] else { continue }
                context.insert(Membership(player: player, season: season, isSub: entry.isSub))
            }

            for archivedMatch in archived.matches {
                let match = Match(
                    date: archivedMatch.date,
                    matchday: archivedMatch.matchday,
                    venue: archivedMatch.venue,
                    homeTeam: archivedMatch.homeTeam.flatMap { clubs[$0] },
                    awayTeam: archivedMatch.awayTeam.flatMap { clubs[$0] },
                    status: MatchStatus(rawValue: archivedMatch.status) ?? .scheduled,
                    homeScore: archivedMatch.homeScore,
                    awayScore: archivedMatch.awayScore
                )
                match.formationRaw = archivedMatch.formation
                match.stageRaw = archivedMatch.stage
                match.note = archivedMatch.note
                match.penaltiesHome = archivedMatch.penaltiesHome
                match.penaltiesAway = archivedMatch.penaltiesAway
                match.season = season
                context.insert(match)

                for goal in archivedMatch.goals {
                    let event = MatchEvent(
                        kind: MatchEventKind(rawValue: goal.kind) ?? .goal,
                        minute: goal.minute,
                        creditedToHome: goal.creditedToHome,
                        scorer: goal.scorer.flatMap { people[$0] },
                        assistant: goal.assistant.flatMap { people[$0] }
                    )
                    event.match = match
                    context.insert(event)
                }

                for entry in archivedMatch.lineup {
                    let selection = Selection(
                        role: SelectionRole(rawValue: entry.role) ?? .bench,
                        slotIndex: entry.slotIndex,
                        player: entry.player.flatMap { people[$0] }
                    )
                    selection.match = match
                    context.insert(selection)
                }
            }
        }

        try context.save()
    }

    private static func wipe<T: PersistentModel>(_ type: T.Type, in context: ModelContext) throws {
        for object in try context.fetch(FetchDescriptor<T>()) {
            context.delete(object)
        }
    }

    /// Filename with the date in it, so successive backups do not overwrite.
    static var suggestedFilename: String {
        let stamp = Date().formatted(.iso8601.year().month().day().dateSeparator(.dash))
        return "PinkTeam-\(stamp)"
    }
}
