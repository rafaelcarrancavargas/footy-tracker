import Foundation

/// The canonical positions a player can be marked for. Deliberately not tied
/// to a formation: a player covers a role, not a slot in one shape.
enum PitchPosition: String, CaseIterable, Identifiable {
    case gk = "GK"
    case lb = "LB"
    case cb = "CB"
    case rb = "RB"
    case dm = "DM"
    case lm = "LM"
    case cm = "CM"
    case rm = "RM"
    case am = "AM"
    case lw = "LW"
    case st = "ST"
    case rw = "RW"

    var id: String { rawValue }

    /// `x` runs left to right, `y` from our own goal line (0) to theirs (1).
    var point: (x: Double, y: Double) {
        switch self {
        case .gk: (0.50, 0.05)
        case .lb: (0.13, 0.24)
        case .cb: (0.50, 0.20)
        case .rb: (0.87, 0.24)
        case .dm: (0.50, 0.40)
        case .lm: (0.13, 0.56)
        case .cm: (0.50, 0.56)
        case .rm: (0.87, 0.56)
        case .am: (0.50, 0.72)
        case .lw: (0.15, 0.86)
        case .st: (0.50, 0.90)
        case .rw: (0.85, 0.86)
        }
    }

    var fullName: String {
        switch self {
        case .gk: "Goalkeeper"
        case .lb: "Left back"
        case .cb: "Centre back"
        case .rb: "Right back"
        case .dm: "Defensive midfield"
        case .lm: "Left midfield"
        case .cm: "Centre midfield"
        case .rm: "Right midfield"
        case .am: "Attacking midfield"
        case .lw: "Left wing"
        case .st: "Striker"
        case .rw: "Right wing"
        }
    }
}
