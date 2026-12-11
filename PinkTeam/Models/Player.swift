import Foundation
import SwiftData

/// A person. Independent of any season: the same player carries their
/// positions from one season to the next, while their record does not.
@Model
final class Player {
    var name: String
    /// Positions this player can cover, stored as comma separated codes.
    var positionsRaw: String
    /// Whether this player counts toward the league's minimum of three women
    /// on the pitch.
    var countsTowardWomensMinimum: Bool

    @Relationship(deleteRule: .cascade, inverse: \Membership.player)
    var memberships: [Membership] = []

    @Relationship(deleteRule: .nullify, inverse: \MatchEvent.scorer)
    var goalEvents: [MatchEvent] = []

    @Relationship(deleteRule: .nullify, inverse: \MatchEvent.assistant)
    var assistEvents: [MatchEvent] = []

    @Relationship(deleteRule: .cascade, inverse: \Selection.player)
    var selections: [Selection] = []

    init(
        name: String,
        positions: String = "",
        countsTowardWomensMinimum: Bool = false
    ) {
        self.name = name
        self.positionsRaw = positions
        self.countsTowardWomensMinimum = countsTowardWomensMinimum
    }

    var positions: Set<PitchPosition> {
        get {
            Set(positionsRaw.split(separator: ",").compactMap { PitchPosition(rawValue: String($0)) })
        }
        set {
            positionsRaw = PitchPosition.allCases
                .filter(newValue.contains)
                .map(\.rawValue)
                .joined(separator: ",")
        }
    }

    /// Every season this person was named in, oldest first. Their record is
    /// season by season; this is the one number that spans all of them.
    var seasons: [Season] {
        memberships
            .compactMap(\.season)
            .sorted { $0.startDate < $1.startDate }
    }

    // MARK: Season scoped record

    func isIn(_ season: Season) -> Bool {
        memberships.contains { $0.season?.persistentModelID == season.persistentModelID }
    }

    func isSub(in season: Season) -> Bool {
        memberships.first { $0.season?.persistentModelID == season.persistentModelID }?.isSub ?? false
    }

    func goals(in season: Season) -> Int {
        goalEvents.filter { $0.kind == .goal && $0.match?.isIn(season) == true }.count
    }

    func assists(in season: Season) -> Int {
        assistEvents.filter { $0.match?.isIn(season) == true }.count
    }

    /// Matches started, once the match has been played.
    func appearances(in season: Season) -> Int {
        selections.filter {
            $0.role == .starting && $0.match?.isPlayed == true && $0.match?.isIn(season) == true
        }.count
    }
}
