import Foundation
import SwiftData

/// A single competition run. Everything else hangs off a season, so you can
/// start 2027 fresh without losing last year's table.
@Model
final class Season {
    var name: String
    var startDate: Date
    var isCurrent: Bool
    /// Rounds where the whole league sat out. They have no matches, so they
    /// would otherwise vanish from the fixture list entirely.
    var byeRoundsRaw: String = ""

    /// The LeagueApps id this season maps to. Nil for a season typed in by
    /// hand, which never syncs.
    var leagueAppsID: Int?
    /// When the league was last read.
    var syncedAt: Date?

    @Relationship(deleteRule: .cascade, inverse: \Team.season)
    var teams: [Team] = []

    @Relationship(deleteRule: .cascade, inverse: \Match.season)
    var matches: [Match] = []

    @Relationship(deleteRule: .cascade, inverse: \Membership.season)
    var memberships: [Membership] = []

    init(name: String, startDate: Date = .now, isCurrent: Bool = true) {
        self.name = name
        self.startDate = startDate
        self.isCurrent = isCurrent
    }

    var playedMatches: [Match] { matches.filter(\.isPlayed) }

    /// True once every club carries the league's own table row, which the
    /// table then prefers over one computed from scorelines.
    var hasOfficialTable: Bool {
        !teams.isEmpty && teams.allSatisfy { $0.officialPoints != nil }
    }

    /// Everyone named for this season, regulars and subs.
    var everyone: [Player] {
        memberships.compactMap(\.player).sorted { $0.name < $1.name }
    }

    var roster: [Player] {
        memberships.filter { !$0.isSub }.compactMap(\.player).sorted { $0.name < $1.name }
    }

    var subs: [Player] {
        memberships.filter(\.isSub).compactMap(\.player).sorted { $0.name < $1.name }
    }

    var matchdays: [Int] {
        Array(Set(matches.map(\.matchday))).sorted()
    }

    var leagueByeRounds: Set<Int> {
        get { Set(byeRoundsRaw.split(separator: ",").compactMap { Int($0) }) }
        set { byeRoundsRaw = newValue.sorted().map(String.init).joined(separator: ",") }
    }

    /// Every round worth showing: those with matches, plus league wide byes.
    var allRounds: [Int] {
        Array(Set(matchdays).union(leagueByeRounds)).sorted()
    }
}
