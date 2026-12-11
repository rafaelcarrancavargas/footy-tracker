import Foundation
import SwiftData

struct StandingsRow: Identifiable {
    let team: Team
    var played = 0
    var won = 0
    var drawn = 0
    var lost = 0
    var goalsFor = 0
    var goalsAgainst = 0
    /// Points docked by the league, already negative.
    var adjustment = 0
    /// The league's own points for this row, when the season has been synced.
    /// Any deduction is already inside the number.
    var officialPoints: Int?

    var id: PersistentIdentifier { team.persistentModelID }
    var points: Int { officialPoints ?? (won * 3 + drawn + adjustment) }
    var goalDifference: Int { goalsFor - goalsAgainst }
}

/// The table is always computed, never stored. Edit a result and the standings
/// follow, with no reconciliation step to get wrong.
enum Standings {
    static func rows(for season: Season) -> [StandingsRow] {
        // A synced season takes the league's own numbers. They are right
        // without us having typed a single opposition scoreline.
        if season.hasOfficialTable { return official(for: season) }
        return computed(for: season)
    }

    private static func official(for season: Season) -> [StandingsRow] {
        let rows = season.teams.map { team in
            var row = StandingsRow(team: team)
            row.played = team.officialPlayed ?? 0
            row.won = team.officialWon ?? 0
            row.drawn = team.officialDrawn ?? 0
            row.lost = team.officialLost ?? 0
            row.goalsFor = team.officialGoalsFor ?? 0
            row.goalsAgainst = team.officialGoalsAgainst ?? 0
            // The league's points already carry any deduction, so the row
            // reports them as they stand rather than recomputing.
            row.officialPoints = team.officialPoints
            return row
        }
        return rank(rows)
    }

    private static func computed(for season: Season) -> [StandingsRow] {
        var table: [PersistentIdentifier: StandingsRow] = [:]
        for team in season.teams {
            var row = StandingsRow(team: team)
            row.adjustment = team.pointsAdjustment
            table[team.persistentModelID] = row
        }

        // Playoff results decide a trophy, not the table.
        for match in season.playedMatches where match.stage.countsForTable {
            guard let home = match.homeTeam, let away = match.awayTeam,
                  var homeRow = table[home.persistentModelID],
                  var awayRow = table[away.persistentModelID]
            else { continue }

            homeRow.played += 1
            awayRow.played += 1
            homeRow.goalsFor += match.homeScore
            homeRow.goalsAgainst += match.awayScore
            awayRow.goalsFor += match.awayScore
            awayRow.goalsAgainst += match.homeScore

            if match.homeScore > match.awayScore {
                homeRow.won += 1
                awayRow.lost += 1
            } else if match.homeScore < match.awayScore {
                awayRow.won += 1
                homeRow.lost += 1
            } else {
                homeRow.drawn += 1
                awayRow.drawn += 1
            }

            table[home.persistentModelID] = homeRow
            table[away.persistentModelID] = awayRow
        }

        return rank(Array(table.values))
    }

    /// Points, then goal difference, then goals scored, then name.
    private static func rank(_ rows: [StandingsRow]) -> [StandingsRow] {
        // Read every sort key here, while still on the main actor. The
        // comparator below then compares plain numbers and strings, which is
        // what `sorted(by:)` needs: its closure runs nonisolated, so it cannot
        // reach into a model object.
        let ranked = rows.map { row in
            (
                points: row.points,
                goalDifference: row.goalDifference,
                goalsFor: row.goalsFor,
                name: row.team.name,
                row: row
            )
        }

        return ranked
            .sorted { a, b in
                // Points, then goal difference, then goals scored, then name.
                if a.points != b.points { return a.points > b.points }
                if a.goalDifference != b.goalDifference { return a.goalDifference > b.goalDifference }
                if a.goalsFor != b.goalsFor { return a.goalsFor > b.goalsFor }
                return a.name.localizedCaseInsensitiveCompare(b.name) == .orderedAscending
            }
            .map { $0.row }
    }
}
