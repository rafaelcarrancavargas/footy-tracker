import Foundation
import SwiftData

@Model
final class Team {
    var name: String
    var shortName: String
    /// Hex string like "1E88E5". Kept as a string so SwiftData stays happy.
    var colorHex: String
    /// Points docked by the league, e.g. for a forfeit. Negative.
    var pointsAdjustment: Int = 0

    /// The club's id on LeagueApps, which is how a synced club is recognised
    /// again even when the league renames it mid season.
    var leagueAppsID: Int?

    /// The league's own published table row. Points already carry any forfeit
    /// deduction, so `pointsAdjustment` is left alone for synced seasons.
    var officialPlayed: Int?
    var officialWon: Int?
    var officialDrawn: Int?
    var officialLost: Int?
    var officialGoalsFor: Int?
    var officialGoalsAgainst: Int?
    var officialPoints: Int?

    var season: Season?

    @Relationship(deleteRule: .nullify, inverse: \Match.homeTeam)
    var homeMatches: [Match] = []

    @Relationship(deleteRule: .nullify, inverse: \Match.awayTeam)
    var awayMatches: [Match] = []

    init(name: String, shortName: String? = nil, colorHex: String = "1E88E5") {
        self.name = name
        self.shortName = shortName ?? String(name.prefix(3)).uppercased()
        self.colorHex = colorHex
    }

    var allMatches: [Match] { homeMatches + awayMatches }
}
