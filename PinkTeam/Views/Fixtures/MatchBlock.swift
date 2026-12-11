import SwiftUI

/// Our match as a solid block. The fill carries the result, so the season
/// reads as a column of colour before you read a single word.
struct MatchBlock: View {
    let match: Match

    private var palette: (fill: Color, text: Color, quiet: Color, outlined: Bool) {
        switch match.ourResult {
        case .win: (Theme.pink, Theme.onPink, Theme.onPink.opacity(0.72), false)
        case .draw: (Theme.block, Theme.foreground, Theme.subtle, false)
        case .loss: (Theme.deep, Theme.onDeep, Theme.onDeep.opacity(0.7), false)
        case nil: (Theme.canvas, Theme.foreground, Theme.subtle, true)
        }
    }

    /// The round heading already says which round and which day. A played
    /// match closes with its kick off; an upcoming one names the pitch,
    /// because the time is already the hero numeral above.
    private var trailingNote: String {
        let time = match.isPlayed
            ? match.date.formatted(.dateTime.hour().minute())
            : match.venue
        guard !match.stage.countsForTable else { return time }
        return time.isEmpty ? match.stage.label : "\(match.stage.label) · \(time)"
    }


    var body: some View {
        let palette = palette

        VStack(alignment: .leading, spacing: 0) {
            HStack(alignment: .firstTextBaseline, spacing: 8) {
                if let result = match.ourResult {
                    resultMark(result, palette: palette)
                }
                Text("VS.")
                    .font(Theme.display(15))
                    .foregroundStyle(palette.quiet)
                Text(match.opposition?.name.uppercased() ?? "TO BE DRAWN")
                    .font(Theme.display(28))
                    .foregroundStyle(palette.text)
                    .lineLimit(2)
                    .minimumScaleFactor(0.5)
                    .fixedSize(horizontal: false, vertical: true)
            }

            if match.isPlayed {
                HStack(alignment: .firstTextBaseline, spacing: 6) {
                    Text("\(match.ourScore)")
                        .font(Theme.numerals(64))
                        .foregroundStyle(palette.text)
                    Text("–")
                        .font(Theme.numerals(44))
                        .foregroundStyle(palette.quiet)
                    Text("\(match.oppositionScore)")
                        .font(Theme.numerals(64))
                        .foregroundStyle(palette.quiet)
                }
                .padding(.top, 6)
            } else {
                Text(match.date, format: .dateTime.hour().minute())
                    .font(Theme.numerals(44))
                    .foregroundStyle(palette.text)
                    .padding(.top, 8)
            }

            if let shootout = match.shootout {
                BlockLabel(shootout, color: palette.quiet, size: 11)
                    .lineLimit(2)
                    .padding(.top, 4)
            }

            // Kick off sits bottom right, out of the way of the score.
            if !trailingNote.isEmpty {
                HStack {
                    Spacer(minLength: 0)
                    BlockLabel(trailingNote, color: palette.quiet, size: 11)
                        .lineLimit(1)
                        .minimumScaleFactor(0.75)
                }
                .padding(.top, 8)
            }
        }
        .padding(18)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(palette.fill)
        .overlay {
            if palette.outlined {
                Rectangle().stroke(Theme.foreground, lineWidth: 2)
            }
        }
        .contentShape(Rectangle())
    }

    /// On a coloured block the tag inverts, so it never sits pink on pink.
    private func resultMark(_ result: MatchResult, palette: (fill: Color, text: Color, quiet: Color, outlined: Bool)) -> some View {
        Text(result.rawValue)
            .font(Theme.display(18))
            .foregroundStyle(palette.fill == Theme.block ? Theme.onDeep : palette.fill)
            .frame(width: 28, height: 28)
            .background(palette.text)
            .accessibilityLabel(result == .win ? "Win" : result == .draw ? "Draw" : "Loss")
    }
}

/// A result between two other clubs. Quiet by design: it only exists to keep
/// the table honest.
struct OtherResultBlock: View {
    let match: Match

    var body: some View {
        HStack(spacing: 10) {
            ClubTag(team: match.homeTeam, size: 26)

            Text(match.homeTeam?.name.uppercased() ?? "TBD")
                .font(Theme.label(10))
                .tracking(0.6)
                .foregroundStyle(Theme.foreground)
                .lineLimit(2)
                .minimumScaleFactor(0.7)
                .frame(maxWidth: .infinity, alignment: .leading)

            // Played: score with the kick off underneath. Not yet played: the
            // kick off is the only thing worth saying, so it leads.
            // Kick off leads, so the column reads top down: when, then what.
            VStack(spacing: -1) {
                Text(match.date, format: .dateTime.hour().minute())
                    .font(Theme.label(9))
                    .tracking(0.4)
                    .foregroundStyle(Theme.subtle)

                if match.isPlayed {
                    Text("\(match.homeScore)–\(match.awayScore)")
                        .font(Theme.numerals(22))
                        .foregroundStyle(Theme.foreground)

                    if !match.stage.countsForTable {
                        Text(match.stage.label.uppercased())
                            .font(Theme.label(9))
                            .tracking(0.4)
                            .foregroundStyle(Theme.subtle)
                    }
                } else {
                    Text("VS")
                        .font(Theme.display(17))
                        .foregroundStyle(Theme.subtle)
                }
            }
            .fixedSize()

            Text(match.awayTeam?.name.uppercased() ?? "TBD")
                .font(Theme.label(10))
                .tracking(0.6)
                .foregroundStyle(Theme.foreground)
                .lineLimit(2)
                .minimumScaleFactor(0.7)
                .multilineTextAlignment(.trailing)
                .frame(maxWidth: .infinity, alignment: .trailing)

            ClubTag(team: match.awayTeam, size: 26)
        }
        .padding(.horizontal, 12)
        .frame(height: 68)
        .background(Theme.block)
        .contentShape(Rectangle())
    }
}
