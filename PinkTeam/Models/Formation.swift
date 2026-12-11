import Foundation

/// A position on the pitch. `x` runs left to right, `y` runs from our own
/// goal line (0) to the opposition goal (1).
struct FormationSlot: Hashable {
    let label: String
    let x: Double
    let y: Double
}

struct Formation: Identifiable, Hashable {
    let name: String
    let slots: [FormationSlot]

    var id: String { name }

    static let all: [Formation] = [
        Formation(name: "4-4-2", slots: [
            FormationSlot(label: "GK", x: 0.50, y: 0.06),
            FormationSlot(label: "LB", x: 0.15, y: 0.28),
            FormationSlot(label: "CB", x: 0.38, y: 0.23),
            FormationSlot(label: "CB", x: 0.62, y: 0.23),
            FormationSlot(label: "RB", x: 0.85, y: 0.28),
            FormationSlot(label: "LM", x: 0.15, y: 0.55),
            FormationSlot(label: "CM", x: 0.38, y: 0.51),
            FormationSlot(label: "CM", x: 0.62, y: 0.51),
            FormationSlot(label: "RM", x: 0.85, y: 0.55),
            FormationSlot(label: "ST", x: 0.38, y: 0.83),
            FormationSlot(label: "ST", x: 0.62, y: 0.83),
        ]),
        Formation(name: "4-3-3", slots: [
            FormationSlot(label: "GK", x: 0.50, y: 0.06),
            FormationSlot(label: "LB", x: 0.15, y: 0.28),
            FormationSlot(label: "CB", x: 0.38, y: 0.23),
            FormationSlot(label: "CB", x: 0.62, y: 0.23),
            FormationSlot(label: "RB", x: 0.85, y: 0.28),
            FormationSlot(label: "CM", x: 0.27, y: 0.54),
            FormationSlot(label: "CM", x: 0.50, y: 0.49),
            FormationSlot(label: "CM", x: 0.73, y: 0.54),
            FormationSlot(label: "LW", x: 0.17, y: 0.82),
            FormationSlot(label: "ST", x: 0.50, y: 0.87),
            FormationSlot(label: "RW", x: 0.83, y: 0.82),
        ]),
        Formation(name: "4-2-3-1", slots: [
            FormationSlot(label: "GK", x: 0.50, y: 0.06),
            FormationSlot(label: "LB", x: 0.15, y: 0.28),
            FormationSlot(label: "CB", x: 0.38, y: 0.23),
            FormationSlot(label: "CB", x: 0.62, y: 0.23),
            FormationSlot(label: "RB", x: 0.85, y: 0.28),
            FormationSlot(label: "DM", x: 0.38, y: 0.45),
            FormationSlot(label: "DM", x: 0.62, y: 0.45),
            FormationSlot(label: "LW", x: 0.17, y: 0.68),
            FormationSlot(label: "AM", x: 0.50, y: 0.66),
            FormationSlot(label: "RW", x: 0.83, y: 0.68),
            FormationSlot(label: "ST", x: 0.50, y: 0.89),
        ]),
        Formation(name: "3-5-2", slots: [
            FormationSlot(label: "GK", x: 0.50, y: 0.06),
            FormationSlot(label: "CB", x: 0.25, y: 0.24),
            FormationSlot(label: "CB", x: 0.50, y: 0.21),
            FormationSlot(label: "CB", x: 0.75, y: 0.24),
            FormationSlot(label: "LM", x: 0.10, y: 0.53),
            FormationSlot(label: "CM", x: 0.32, y: 0.50),
            FormationSlot(label: "CM", x: 0.50, y: 0.45),
            FormationSlot(label: "CM", x: 0.68, y: 0.50),
            FormationSlot(label: "RM", x: 0.90, y: 0.53),
            FormationSlot(label: "ST", x: 0.38, y: 0.84),
            FormationSlot(label: "ST", x: 0.62, y: 0.84),
        ]),
        Formation(name: "3-4-3", slots: [
            FormationSlot(label: "GK", x: 0.50, y: 0.06),
            FormationSlot(label: "CB", x: 0.25, y: 0.24),
            FormationSlot(label: "CB", x: 0.50, y: 0.21),
            FormationSlot(label: "CB", x: 0.75, y: 0.24),
            FormationSlot(label: "LM", x: 0.13, y: 0.53),
            FormationSlot(label: "CM", x: 0.38, y: 0.49),
            FormationSlot(label: "CM", x: 0.62, y: 0.49),
            FormationSlot(label: "RM", x: 0.87, y: 0.53),
            FormationSlot(label: "LW", x: 0.20, y: 0.84),
            FormationSlot(label: "ST", x: 0.50, y: 0.88),
            FormationSlot(label: "RW", x: 0.80, y: 0.84),
        ]),
        Formation(name: "5-3-2", slots: [
            FormationSlot(label: "GK", x: 0.50, y: 0.06),
            FormationSlot(label: "LWB", x: 0.10, y: 0.34),
            FormationSlot(label: "CB", x: 0.30, y: 0.22),
            FormationSlot(label: "CB", x: 0.50, y: 0.19),
            FormationSlot(label: "CB", x: 0.70, y: 0.22),
            FormationSlot(label: "RWB", x: 0.90, y: 0.34),
            FormationSlot(label: "CM", x: 0.30, y: 0.55),
            FormationSlot(label: "CM", x: 0.50, y: 0.52),
            FormationSlot(label: "CM", x: 0.70, y: 0.55),
            FormationSlot(label: "ST", x: 0.38, y: 0.84),
            FormationSlot(label: "ST", x: 0.62, y: 0.84),
        ]),
    ]

    static let `default` = all[0]

    static func named(_ name: String) -> Formation {
        all.first { $0.name == name } ?? .default
    }
}
