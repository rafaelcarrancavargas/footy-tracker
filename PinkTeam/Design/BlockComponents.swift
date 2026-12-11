import SwiftUI
import SwiftData

/// Small uppercase label. Used for every piece of running metadata.
struct BlockLabel: View {
    let text: String
    var color: Color = Theme.subtle
    var size: CGFloat = 11

    init(_ text: String, color: Color = Theme.subtle, size: CGFloat = 11) {
        self.text = text
        self.color = color
        self.size = size
    }

    var body: some View {
        Text(text.uppercased())
            .font(Theme.label(size))
            .tracking(Theme.labelTracking)
            .foregroundStyle(color)
    }
}

/// Page title: oversized compressed type over a solid club bar.
struct PageHeader: View {
    let title: String
    var kicker: String?
    /// Small run set before the title, e.g. "vs." on a match page.
    var prefix: String?
    /// Club names in this league run long, so headings may wrap.
    var titleLines: Int = 1

    var body: some View {
        VStack(alignment: .leading, spacing: 6) {
            if let kicker {
                Kicker(kicker)
            }
            HStack(alignment: .firstTextBaseline, spacing: 7) {
                if let prefix {
                    Text(prefix.uppercased())
                        .font(Theme.display(22))
                        .foregroundStyle(Theme.subtle)
                }
                Text(title.uppercased())
                    .font(Theme.display(46))
                    .foregroundStyle(Theme.foreground)
                    .lineLimit(titleLines)
                    .minimumScaleFactor(0.4)
            }
            Rectangle()
                .fill(Theme.pink)
                .frame(height: 10)
        }
    }
}

/// A short run above a title, set as a club-coloured chip. The club pink is
/// far too pale to read as text on paper, so it works as a ground instead of
/// as ink.
struct Kicker: View {
    let text: String

    init(_ text: String) { self.text = text }

    var body: some View {
        BlockLabel(text, color: Theme.onPink, size: 11)
            .lineLimit(1)
            .minimumScaleFactor(0.7)
            .padding(.horizontal, 8)
            .padding(.vertical, 4)
            .background(Theme.pink)
    }
}

/// A page heading with something parked on its right, on the same line as the
/// title. The tabs use it to keep the season picker out of the content's way.
struct PageMasthead<Accessory: View>: View {
    let title: String
    var kicker: String?
    /// The club-coloured rule under the title. A page that is itself a wall of
    /// blocks does not need one.
    var showsRule: Bool = true
    @ViewBuilder var accessory: Accessory

    var body: some View {
        VStack(alignment: .leading, spacing: 6) {
            if let kicker {
                Kicker(kicker)
            }
            HStack(alignment: .center, spacing: 10) {
                Text(title.uppercased())
                    .font(Theme.display(46))
                    .foregroundStyle(Theme.foreground)
                    .lineLimit(1)
                    .minimumScaleFactor(0.4)
                Spacer(minLength: 6)
                accessory
                    .fixedSize()
            }
            if showsRule {
                Rectangle()
                    .fill(Theme.pink)
                    .frame(height: 10)
            }
        }
    }
}

/// Opens a section. A short club-coloured tick, then the label.
struct SectionTitle: View {
    let title: String

    init(_ title: String) { self.title = title }

    var body: some View {
        HStack(spacing: 8) {
            Rectangle()
                .fill(Theme.foreground)
                .frame(width: 14, height: 14)
            BlockLabel(title, color: Theme.foreground, size: 13)
        }
    }
}

/// Club mark: hard square, compressed abbreviation, no radius.
struct ClubTag: View {
    let team: Team?
    var size: CGFloat = 34

    var body: some View {
        Text(team?.shortName.uppercased() ?? "?")
            .font(Theme.display(size * 0.44))
            .foregroundStyle(team?.onFill ?? .white)
            .frame(width: size, height: size)
            .background(team?.fill ?? Theme.subtle)
            .overlay {
                if team?.needsOutline == true {
                    Rectangle().stroke(Theme.subtle.opacity(0.5), lineWidth: 1)
                }
            }
    }
}

/// W / D / L marker. The letter carries the meaning, colour only reinforces it.
struct ResultTag: View {
    let result: MatchResult
    var size: CGFloat = 26

    private var fill: Color {
        switch result {
        case .win: Theme.pink
        case .draw: Theme.block
        case .loss: .clear
        }
    }

    private var textColor: Color {
        switch result {
        case .win: Theme.onPink
        case .draw: Theme.subtle
        case .loss: Theme.subtle
        }
    }

    var body: some View {
        Text(result.rawValue)
            .font(Theme.display(size * 0.62))
            .foregroundStyle(textColor)
            .frame(width: size, height: size)
            .background(fill)
            .overlay {
                if result == .loss {
                    Rectangle().stroke(Theme.subtle, lineWidth: 2)
                }
            }
            .accessibilityLabel(accessibleName)
    }

    private var accessibleName: String {
        switch result {
        case .win: "Win"
        case .draw: "Draw"
        case .loss: "Loss"
        }
    }
}

/// Solid action block. The only button shape in the app.
struct BlockButton: View {
    let title: String
    var fill: Color = Theme.deep
    var textColor: Color = Theme.onDeep
    var isEnabled: Bool = true
    let action: () -> Void

    var body: some View {
        Button(action: action) {
            BlockLabel(title, color: isEnabled ? textColor : Theme.subtle, size: 13)
                .frame(maxWidth: .infinity)
                .frame(height: 48)
                .background(isEnabled ? fill : Theme.block)
        }
        .buttonStyle(.plain)
        .disabled(!isEnabled)
        .accessibilityLabel(title)
    }
}

/// Square icon control sized for touch even though the mark is small.
struct IconBlock: View {
    let systemImage: String
    var fill: Color = Theme.block
    var tint: Color = Theme.foreground
    var label: String
    let action: () -> Void

    var body: some View {
        Button(action: action) {
            Image(systemName: systemImage)
                .font(.system(size: 15, weight: .black))
                .foregroundStyle(tint)
                .frame(width: 44, height: 44)
                .background(fill)
        }
        .buttonStyle(.plain)
        .accessibilityLabel(label)
    }
}

/// Text entry sitting inside a filled block rather than on a ruled line.
struct BlockField: View {
    let label: String
    @Binding var text: String
    var placeholder: String = ""
    var onSubmit: (() -> Void)?

    var body: some View {
        VStack(alignment: .leading, spacing: 6) {
            BlockLabel(label)
            TextField(placeholder, text: $text)
                .textFieldStyle(.plain)
                .font(Theme.display(22))
                .foregroundStyle(Theme.foreground)
                .padding(.horizontal, 12)
                .frame(height: 52)
                .background(Theme.block)
                .onSubmit { onSubmit?() }
        }
    }
}

/// Page ground. Flat colour, no texture, no gradient.
struct AppBackground: View {
    var body: some View {
        Theme.canvas.ignoresSafeArea()
    }
}

/// Wraps a screen in the app ground and hides the system bar chrome.
struct BlockPage<Content: View>: View {
    @ViewBuilder var content: Content

    var body: some View {
        ZStack {
            AppBackground()
            content
        }
        .toolbarBackground(Theme.canvas, for: .navigationBar)
    }
}


/// Season switcher. A menu, so the list stays out of the way until you want
/// it, however many seasons pile up.
struct SeasonPicker: View {
    let seasons: [Season]
    @Binding var selectedID: PersistentIdentifier?
    /// Sized to sit beside a page title rather than above it.
    var compact = false

    private var selected: Season? {
        seasons.first { $0.persistentModelID == selectedID } ?? seasons.first
    }

    var body: some View {
        Menu {
            ForEach(seasons) { season in
                Button {
                    selectedID = season.persistentModelID
                } label: {
                    if season.persistentModelID == selected?.persistentModelID {
                        Label(season.name, systemImage: "checkmark")
                    } else {
                        Text(season.name)
                    }
                }
            }
        } label: {
            HStack(spacing: compact ? 7 : 10) {
                Text((selected?.name ?? "No season").uppercased())
                    .font(Theme.display(compact ? 15 : 17))
                    .foregroundStyle(Theme.onPink)
                Image(systemName: "chevron.down")
                    .font(.system(size: compact ? 9 : 11, weight: .black))
                    .foregroundStyle(Theme.onPink.opacity(0.7))
            }
            .padding(.horizontal, compact ? 11 : 14)
            .frame(height: compact ? 36 : 42)
            .background(Theme.pink)
        }
        .menuOrder(.fixed)
        .accessibilityLabel("Season")
        .accessibilityValue(selected?.name ?? "None")
        .accessibilityHint("Double tap to choose a season")
    }
}
