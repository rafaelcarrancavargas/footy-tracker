import SwiftUI
import SwiftData

struct StandingsView<Bar: View>: View {
    let season: Season
    let seasonPicker: Bar
    @Environment(\.modelContext) private var context
    @State private var newClubName = ""
    @State private var clubPendingDeletion: Team?

    private var rows: [StandingsRow] { Standings.rows(for: season) }

    /// A synced table is the league's own, so it says so rather than letting
    /// it read as something we worked out.
    private var officialStamp: String {
        guard let synced = season.syncedAt else { return "Official" }
        return "Official · read \(synced.formatted(.dateTime.weekday(.abbreviated).day().month(.abbreviated)))"
    }

    var body: some View {
        NavigationStack {
            BlockPage {
                ScrollView {
                    LazyVStack(alignment: .leading, spacing: Theme.sectionGap) {
                        PageMasthead(title: "Table") {
                            seasonPicker
                        }
                        .padding(.top, 12)

                        VStack(alignment: .leading, spacing: 6) {
                            if season.hasOfficialTable {
                                BlockLabel(officialStamp, size: 10)
                                    .padding(.bottom, 2)
                            }

                            ForEach(Array(rows.enumerated()), id: \.element.id) { index, row in
                                tableRow(position: index + 1, row: row)
                            }
                        }

                        if !playoffs.isEmpty {
                            playoffBlock
                        }

                        addClubBlock
                    }
                    .padding(.horizontal, Theme.pageInset)
                    .padding(.bottom, 110)
                }
            }
            .toolbar(.hidden, for: .navigationBar)
            .confirmationDialog(
                "Remove \(clubPendingDeletion?.name ?? "")?",
                isPresented: Binding(
                    get: { clubPendingDeletion != nil },
                    set: { if !$0 { clubPendingDeletion = nil } }
                ),
                titleVisibility: .visible
            ) {
                Button("Remove club", role: .destructive) {
                    if let club = clubPendingDeletion { context.delete(club) }
                    clubPendingDeletion = nil
                }
                Button("Keep", role: .cancel) { clubPendingDeletion = nil }
            } message: {
                Text("Its fixtures go with it.")
            }
        }
    }

    /// Every row opens that club's season, ours included.
    @ViewBuilder
    private func tableRow(position: Int, row: StandingsRow) -> some View {
        let link = NavigationLink {
            TeamSeasonView(team: row.team, season: season)
        } label: {
            StandingsBlock(position: position, row: row)
        }
        .buttonStyle(.plain)

        if row.team.isOurs {
            link
        } else {
            link.contextMenu {
                Button("Remove club", role: .destructive) {
                    clubPendingDeletion = row.team
                }
            }
        }
    }

    /// Knockouts, in the order they were played. They decide the trophy, so
    /// they sit under the table rather than in it.
    private var playoffs: [Match] {
        season.matches
            .filter { !$0.stage.countsForTable }
            .sorted { ($0.date, $0.stage == .final ? 1 : 0) < ($1.date, $1.stage == .final ? 1 : 0) }
    }

    private var playoffBlock: some View {
        VStack(alignment: .leading, spacing: 12) {
            SectionTitle("Playoffs")

            VStack(spacing: 10) {
                ForEach(playoffs) { match in
                    if match.isOurMatch {
                        NavigationLink {
                            MatchDetailView(match: match)
                        } label: {
                            PlayoffBlock(match: match)
                        }
                        .buttonStyle(.plain)
                    } else {
                        PlayoffBlock(match: match)
                    }
                }
            }
        }
    }

    private var addClubBlock: some View {
        VStack(alignment: .leading, spacing: 12) {
            SectionTitle("Add opposition")

            BlockField(label: "Club name", text: $newClubName, placeholder: "Name", onSubmit: addClub)

            BlockButton(title: "Add club", fill: Theme.pink, textColor: Theme.onPink, isEnabled: canAdd, action: addClub)

            BlockLabel("Long press a club to remove it")
        }
    }

    private var canAdd: Bool {
        !newClubName.trimmingCharacters(in: .whitespaces).isEmpty
    }

    private func addClub() {
        guard canAdd else { return }
        let club = Team(name: newClubName.trimmingCharacters(in: .whitespaces))
        club.season = season
        context.insert(club)
        newClubName = ""
    }
}

/// A knockout tie: the stage, both clubs with their scores, and whatever
/// decided it when the score did not.
private struct PlayoffBlock: View {
    let match: Match

    /// Nobody is marked as the winner until the tie is actually settled, so a
    /// level score with no shootout on record stays neutral.
    private var winner: PersistentIdentifier? {
        guard match.isPlayed else { return nil }
        if match.homeScore != match.awayScore {
            let side = match.homeScore > match.awayScore ? match.homeTeam : match.awayTeam
            return side?.persistentModelID
        }
        guard let home = match.penaltiesHome, let away = match.penaltiesAway, home != away else { return nil }
        let side = home > away ? match.homeTeam : match.awayTeam
        return side?.persistentModelID
    }

    /// The league's own seeding note, plus the shootout if one was recorded.
    private var footnote: String {
        [match.note, match.shootout ?? ""]
            .filter { !$0.isEmpty }
            .joined(separator: " · ")
    }

    var body: some View {
        VStack(spacing: 0) {
            HStack(spacing: 8) {
                BlockLabel(match.stage.label, color: Theme.onDeep, size: 11)
                Spacer(minLength: 8)
                BlockLabel(
                    match.date.formatted(.dateTime.weekday(.abbreviated).day().month(.abbreviated)),
                    color: Theme.onDeep.opacity(0.6),
                    size: 10
                )
            }
            .padding(.horizontal, 12)
            .frame(height: 30)
            .background(Theme.deep)

            side(match.homeTeam, score: match.homeScore)
            side(match.awayTeam, score: match.awayScore)

            if !footnote.isEmpty {
                BlockLabel(footnote, size: 10)
                    .lineLimit(2)
                    .minimumScaleFactor(0.8)
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .padding(.horizontal, 12)
                    .padding(.vertical, 8)
                    .background(Theme.block)
            }
        }
        .background(Theme.block)
        .contentShape(Rectangle())
    }

    private func side(_ team: Team?, score: Int) -> some View {
        let won = team != nil && team?.persistentModelID == winner
        let ink = won ? Theme.foreground : Theme.subtle

        return HStack(spacing: 0) {
            Rectangle()
                .fill(team?.fill ?? Theme.subtle)
                .frame(width: 20, height: 20)
                .overlay {
                    if team?.needsOutline == true {
                        Rectangle().stroke(Theme.subtle.opacity(0.5), lineWidth: 1)
                    }
                }
                .padding(.horizontal, 12)

            Text(team?.name.uppercased() ?? "TBD")
                .font(Theme.display(19))
                .foregroundStyle(ink)
                .lineLimit(1)
                .minimumScaleFactor(0.6)

            Spacer(minLength: 10)

            if match.isPlayed {
                Text("\(score)")
                    .font(Theme.numerals(24))
                    .foregroundStyle(ink)
            } else {
                Text(match.date, format: .dateTime.hour().minute())
                    .font(Theme.numerals(17))
                    .foregroundStyle(Theme.subtle)
            }

            // A tick rather than a colour, so the winner reads without relying
            // on the kit square next to it.
            Image(systemName: "checkmark")
                .font(.system(size: 11, weight: .black))
                .foregroundStyle(won ? Theme.foreground : .clear)
                .frame(width: 14)
                .padding(.trailing, 12)
                .padding(.leading, 8)
        }
        .frame(height: 44)
        .accessibilityElement(children: .combine)
        .accessibilityLabel("\(team?.name ?? "To be decided") \(score)\(won ? ", winner" : "")")
    }
}

/// One club as a solid row: rank block, name, form line, points.
private struct StandingsBlock: View {
    let position: Int
    let row: StandingsRow

    private var isOurs: Bool { row.team.isOurs }
    private var fill: Color { isOurs ? Theme.pink : Theme.block }
    private var text: Color { isOurs ? Theme.onPink : Theme.foreground }
    private var quiet: Color { isOurs ? Theme.onPink.opacity(0.65) : Theme.subtle }

    private var formLine: String {
        let form = "W\(row.won)   D\(row.drawn)   L\(row.lost)"
        guard row.adjustment != 0 else { return form }
        return "\(form)   \(row.adjustment) DED"
    }

    private var goalDifference: String {
        row.goalDifference > 0 ? "+\(row.goalDifference)" : "\(row.goalDifference)"
    }

    var body: some View {
        HStack(spacing: 0) {
            Text("\(position)")
                .font(Theme.numerals(22))
                .foregroundStyle(isOurs ? Theme.pink : Theme.onDeep)
                .frame(width: 44, height: 68)
                .background(isOurs ? Theme.onPink : Theme.deep)

            // The kit square sits on our row too, so every name lines up. On a
            // pink row it simply reads as space.
            Rectangle()
                .fill(row.team.fill)
                .frame(width: 22, height: 22)
                .overlay {
                    // A light kit needs an edge to exist on a pale row. Our own
                    // row is already the club colour, so an outline there would
                    // draw an empty box rather than a kit.
                    if row.team.needsOutline && !isOurs {
                        Rectangle().stroke(Theme.subtle.opacity(0.5), lineWidth: 1)
                    }
                }
                .padding(.horizontal, 12)

            VStack(alignment: .leading, spacing: 2) {
                Text(row.team.name.uppercased())
                    .font(Theme.display(21))
                    .foregroundStyle(text)
                    .lineLimit(1)
                    .minimumScaleFactor(0.6)
                BlockLabel(formLine, color: quiet, size: 11)
            }

            Spacer(minLength: 16)

            // Goal difference sits under the points: it is the tiebreaker for
            // them, not another item in the form line.
            VStack(alignment: .trailing, spacing: -1) {
                HStack(alignment: .firstTextBaseline, spacing: 4) {
                    Text("\(row.points)")
                        .font(Theme.numerals(34))
                        .foregroundStyle(text)
                    BlockLabel("pts", color: quiet, size: 11)
                }
                BlockLabel("\(goalDifference) gd", color: quiet, size: 9)
            }
            .padding(.trailing, 14)
            .accessibilityElement(children: .combine)
            .accessibilityLabel("\(row.points) points, goal difference \(row.goalDifference)")
        }
        .frame(height: 68)
        .background(fill)
        .contentShape(Rectangle())
    }
}
