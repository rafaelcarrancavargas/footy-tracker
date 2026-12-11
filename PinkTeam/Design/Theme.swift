import SwiftUI

/// Vibrant block-based system: two hard colours, solid blocks, no rounded
/// corners, no hairlines, and type big enough to read from the touchline.
enum Theme {
    static let ourClubName = "Pink Team"
    static let ourClubColorHex = "F7B7C7"

    // MARK: Surfaces

    static let canvas = Color.paper(light: "FFFFFF", dark: "0B0B10")
    static let block = Color.paper(light: "F1EFF4", dark: "1A1A23")
    static let foreground = Color.paper(light: "0D0D12", dark: "F4F2F7")
    static let onForeground = Color.paper(light: "FFFFFF", dark: "0B0B10")
    static let subtle = Color.paper(light: "6B6676", dark: "9B95A8")

    // MARK: Club

    /// The club pink is pale, so it is a FILL, never a text colour. Black on
    /// it clears 10.5:1; white on it is 1.7:1 and unusable.
    static let pink = Color(hex: "F7B7C7")
    static let onPink = Color(hex: "0D0D12")

    /// Fixed dark block. Stays dark in both themes so a loss never outshines
    /// a win when the interface inverts.
    static let deep = Color(hex: "17151A")
    static let onDeep = Color(hex: "FFFFFF")

    // MARK: Type

    /// Compressed black weight. The voice of the app.
    static func display(_ size: CGFloat) -> Font {
        .system(size: size, weight: .black).width(.compressed)
    }

    static func numerals(_ size: CGFloat) -> Font {
        .system(size: size, weight: .black).width(.compressed).monospacedDigit()
    }

    static func label(_ size: CGFloat = 11) -> Font {
        .system(size: size, weight: .bold)
    }

    static func body(_ size: CGFloat = 15) -> Font {
        .system(size: size, weight: .medium)
    }

    static let labelTracking: CGFloat = 1.2

    // MARK: Rhythm

    static let blockGap: CGFloat = 14
    static let sectionGap: CGFloat = 40
    static let pageInset: CGFloat = 16
    static let motion: Animation = .easeOut(duration: 0.22)
}

extension Team {
    var isOurs: Bool { name == Theme.ourClubName }

    /// The kit the club actually wore that season. Our own kit has been
    /// green as well as pink, so this is never assumed.
    var fill: Color { Color(hex: colorHex) }

    /// Text that can be read on top of the kit colour.
    var onFill: Color {
        UIColor(hex: colorHex).isLight ? Color(hex: "0D0D12") : .white
    }

    /// A white or near white kit vanishes on a white page, so it gets an edge.
    var needsOutline: Bool { UIColor(hex: colorHex).isLight }
}

enum MatchResult: String {
    case win = "W"
    case draw = "D"
    case loss = "L"
}

extension Match {
    /// The result from our point of view, once played.
    var ourResult: MatchResult? {
        guard isPlayed, isOurMatch else { return nil }
        if ourScore > oppositionScore { return .win }
        if ourScore < oppositionScore { return .loss }
        return .draw
    }
}
