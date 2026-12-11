import SwiftUI
import SwiftData

/// One club's season, opened from any row of the table: where they finished,
/// what their record is, and every game they played, in order.
struct TeamSeasonView: View {
    @Bindable var team: Team
    let season: Season

    private var isOurs: Bool { team.isOurs }

    /// Recomputed rather than handed in, so an edited result shows here too.
    private var standing: (position: Int, row: StandingsRow)? {
        let rows = Standings.rows(for: season)
        guard let index = rows.firstIndex(where: { $0.id == team.persistentModelID }) else { return nil }
        return (index + 1, rows[index])
    }

    private var matches: [Match] {
        team.allMatches
            .filter { $0.isIn(season) }
            .sorted { $0.date < $1.date }
    }

    private var kicker: String {
        guard let standing else { return season.name }
        return "\(season.name) · \(Self.ordinal(standing.position))"
    }

    var body: some View {
        BlockPage {
            ScrollView {
                LazyVStack(alignment: .leading, spacing: Theme.sectionGap) {
                    header

                    if let row = standing?.row {
                        recordGrid(row)
                    }

                    fixtureList

                    // Our own kit and name live on the squad page, where the
                    // rest of our club does.
                    if !isOurs {
                        ClubIdentityBlock(team: team)
                    }
                }
                .padding(.horizontal, Theme.pageInset)
                .padding(.top, 8)
                .padding(.bottom, 110)
            }
        }
        .navigationBarTitleDisplayMode(.inline)
        .toolbarBackground(Theme.canvas, for: .navigationBar)
        .tint(Theme.foreground)
    }

    // MARK: Header

    private var header: some View {
        VStack(alignment: .leading, spacing: 8) {
            Kicker(kicker)

            HStack(alignment: .top, spacing: 12) {
                Rectangle()
                    .fill(team.fill)
                    .frame(width: 34, height: 34)
                    .overlay {
                        if team.needsOutline {
                            Rectangle().stroke(Theme.subtle.opacity(0.5), lineWidth: 1)
                        }
                    }
                    .padding(.top, 4)

                Text(team.name.uppercased())
                    .font(Theme.display(40))
                    .foregroundStyle(Theme.foreground)
                    .lineLimit(3)
                    .minimumScaleFactor(0.5)
                    .fixedSize(horizontal: false, vertical: true)
            }
        }
    }

    // MARK: Record

    private func recordGrid(_ row: StandingsRow) -> some View {
        let cells: [(String, String, Bool)] = [
            ("\(row.played)", "played", false),
            ("\(row.won)", "won", false),
            ("\(row.drawn)", "drawn", false),
            ("\(row.lost)", "lost", false),
            ("\(row.goalsFor)", "for", false),
            ("\(row.goalsAgainst)", "against", false),
            (row.goalDifference > 0 ? "+\(row.goalDifference)" : "\(row.goalDifference)", "gd", false),
            ("\(row.points)", row.adjustment != 0 ? "pts \(row.adjustment) ded" : "pts", true),
        ]

        return VStack(alignment: .leading, spacing: 12) {
            SectionTitle("Record")

            LazyVGrid(columns: Array(repeating: GridItem(.flexible(), spacing: 6), count: 4), spacing: 6) {
                ForEach(cells, id: \.1) { value, label, highlighted in
                    VStack(spacing: 0) {
                        Text(value)
                            .font(Theme.numerals(28))
                            .foregroundStyle(highlighted ? Theme.onPink : Theme.foreground)
                        BlockLabel(label, color: highlighted ? Theme.onPink.opacity(0.7) : Theme.subtle, size: 9)
                            .lineLimit(1)
                            .minimumScaleFactor(0.7)
                    }
                    .frame(maxWidth: .infinity)
                    .frame(height: 62)
                    .background(highlighted ? Theme.pink : Theme.block)
                    .accessibilityElement(children: .combine)
                    .accessibilityLabel("\(label) \(value)")
                }
            }
        }
    }

    // MARK: Fixtures

    private var fixtureList: some View {
        VStack(alignment: .leading, spacing: 12) {
            SectionTitle("\(matches.count) games")

            if matches.isEmpty {
                Text("NO FIXTURES THIS SEASON")
                    .font(Theme.display(20))
                    .foregroundStyle(Theme.subtle)
            } else {
                VStack(spacing: 6) {
                    ForEach(matches) { match in
                        // Only our own games have a report behind them; the
                        // rest are results we copy in.
                        if match.isOurMatch {
                            NavigationLink {
                                MatchDetailView(match: match)
                            } label: {
                                TeamMatchRow(match: match, team: team)
                            }
                            .buttonStyle(.plain)
                        } else {
                            TeamMatchRow(match: match, team: team)
                        }
                    }
                }
            }
        }
    }

    private static func ordinal(_ position: Int) -> String {
        let suffix: String
        switch (position % 10, position % 100) {
        case (_, 11), (_, 12), (_, 13): suffix = "th"
        case (1, _): suffix = "st"
        case (2, _): suffix = "nd"
        case (3, _): suffix = "rd"
        default: suffix = "th"
        }
        return "\(position)\(suffix) in the table"
    }
}

/// One game seen from a given club's side: their result, their opponent,
/// their score first.
private struct TeamMatchRow: View {
    let match: Match
    let team: Team

    private var opponent: Team? { match.opponent(of: team) }
    private var result: MatchResult? { match.result(for: team) }

    /// "H · SUN 3 NOV" — or the stage, when the round number means nothing.
    private var detail: String {
        let where_ = match.isHome(team) ? "H" : "A"
        let day = match.date.formatted(.dateTime.weekday(.abbreviated).day().month(.abbreviated))
        guard match.stage.countsForTable else { return "\(where_) · \(match.stage.label) · \(day)" }
        return "\(where_) · \(day)"
    }

    private var mark: (fill: Color, text: Color) {
        switch result {
        case .win: (Theme.pink, Theme.onPink)
        case .draw: (Theme.subtle.opacity(0.35), Theme.foreground)
        case .loss: (Theme.deep, Theme.onDeep)
        case nil: (Theme.block, Theme.subtle)
        }
    }

    var body: some View {
        HStack(spacing: 0) {
            Text("\(match.matchday)")
                .font(Theme.numerals(20))
                .foregroundStyle(Theme.onDeep)
                .frame(width: 40, height: 64)
                .background(Theme.deep)
                .accessibilityLabel("Round \(match.matchday)")

            VStack(alignment: .leading, spacing: 2) {
                Text(opponent?.name.uppercased() ?? "TO BE DRAWN")
                    .font(Theme.display(19))
                    .foregroundStyle(Theme.foreground)
                    .lineLimit(1)
                    .minimumScaleFactor(0.6)
                BlockLabel(detail, size: 10)
                    .lineLimit(1)
                    .minimumScaleFactor(0.8)
            }
            .padding(.leading, 12)

            Spacer(minLength: 10)

            if match.isPlayed {
                Text("\(match.score(for: team))–\(match.scoreAgainst(team))")
                    .font(Theme.numerals(24))
                    .foregroundStyle(Theme.foreground)
            } else {
                Text(match.date, format: .dateTime.hour().minute())
                    .font(Theme.numerals(18))
                    .foregroundStyle(Theme.subtle)
            }

            Text(result?.rawValue ?? "–")
                .font(Theme.display(16))
                .foregroundStyle(mark.text)
                .frame(width: 26, height: 26)
                .background(mark.fill)
                .padding(.horizontal, 12)
        }
        .frame(height: 64)
        .background(Theme.block)
        .contentShape(Rectangle())
    }
}
