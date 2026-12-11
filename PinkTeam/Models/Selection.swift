import Foundation
import SwiftData

enum SelectionRole: String, Codable {
    case starting
    case bench
}

/// One player picked for one match, either in the XI or on the bench.
/// `slotIndex` is the position in the chosen formation for starters, and the
/// order on the bench for substitutes.
@Model
final class Selection {
    var roleRaw: String
    var slotIndex: Int

    var match: Match?
    var player: Player?

    init(role: SelectionRole, slotIndex: Int, player: Player? = nil) {
        self.roleRaw = role.rawValue
        self.slotIndex = slotIndex
        self.player = player
    }

    var role: SelectionRole {
        get { SelectionRole(rawValue: roleRaw) ?? .bench }
        set { roleRaw = newValue.rawValue }
    }
}
