import Foundation
import SwiftData

/// A player's place in one season's squad. Players exist independently of
/// seasons; this is what says who was on the books when.
@Model
final class Membership {
    /// Sub for that season. Someone can be a sub one season and a regular the
    /// next, so this belongs here rather than on the player.
    var isSub: Bool

    var player: Player?
    var season: Season?

    init(player: Player? = nil, season: Season? = nil, isSub: Bool = false) {
        self.player = player
        self.season = season
        self.isSub = isSub
    }
}
