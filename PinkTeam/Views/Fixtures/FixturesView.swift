import SwiftUI
import SwiftData

struct FixturesView<Bar: View>: View {
    let season: Season
    let seasonPicker: Bar
    /// Only jump on the first appearance, so returning from a match keeps the
    /// place the user had scrolled to.
    @State private var hasJumped = false

    /// Open on our most recent result, so the last game reads first and the
    /// next fixture sits directly underneath it.
    private var openingMatchday: Int? {
        let played = season.matches
            .filter { $0.isOurMatch && $0.isPlayed }
            .sorted { $0.date < $1.date }
        return played.last?.matchday ?? season.matchdays.first
    }

    var body: some View {
        NavigationStack {
            BlockPage {
                ScrollViewReader { proxy in
                    ScrollView {
                        // A plain stack, so every round is laid out and can be
                        // scrolled to before it has been on screen.
                        VStack(alignment: .leading, spacing: Theme.sectionGap) {
                            PageMasthead(title: Theme.ourClubName) {
                                seasonPicker
                            }
                            .padding(.top, 12)

                            ForEach(season.allRounds, id: \.self) { matchday in
                                MatchdaySection(
                                    matchday: matchday,
                                    matches: matches(on: matchday),
                                    isLeagueBye: season.leagueByeRounds.contains(matchday)
                                )
                                .id(matchday)
                            }
                        }
                        .padding(.horizontal, Theme.pageInset)
                        .padding(.bottom, 110)
                    }
                    .onAppear {
                        guard !hasJumped, let target = openingMatchday else { return }
                        hasJumped = true
                        proxy.scrollTo(target, anchor: .top)
                    }
                }
                .overlay {
                    if season.matches.isEmpty {
                        BlockLabel("No fixtures yet")
                    }
                }
            }
            .toolbar(.hidden, for: .navigationBar)
        }
    }

    private func matches(on matchday: Int) -> [Match] {
        season.matches
            .filter { $0.matchday == matchday }
            .sorted { $0.date < $1.date }
    }
}

/// One round: our match in full, everyone else's results folded away.
private struct MatchdaySection: View {
    let matchday: Int
    let matches: [Match]
    /// Nobody in the league played, so there is no elsewhere to show.
    let isLeagueBye: Bool

    /// Other clubs' results are reference data, so they start collapsed.
    @State private var showsElsewhere = false

    /// "Matchday 7 · Sun, Aug 2". A league bye round has no date to show.
    private var heading: String {
        guard let first = matches.sorted(by: { $0.date < $1.date }).first else {
            return "Matchday \(matchday)"
        }
        let day = first.date.formatted(.dateTime.weekday(.abbreviated).day().month(.abbreviated))
        let isPlayoffRound = !matches.isEmpty && matches.allSatisfy { !$0.stage.countsForTable }
        return isPlayoffRound ? "Playoffs · \(day)" : "Matchday \(matchday) · \(day)"
    }

    private var ours: [Match] { matches.filter(\.isOurMatch) }
    private var others: [Match] { matches.filter { !$0.isOurMatch } }

    var body: some View {
        VStack(alignment: .leading, spacing: Theme.blockGap) {
            SectionTitle(heading)

            if isLeagueBye {
                byeBlock(note: "League wide bye")
            } else if ours.isEmpty {
                byeBlock(note: "No match this round")
            } else {
                ForEach(ours) { match in
                    NavigationLink {
                        MatchDetailView(match: match)
                    } label: {
                        MatchBlock(match: match)
                    }
                    .buttonStyle(.plain)
                }
            }

            if !others.isEmpty && !isLeagueBye {
                elsewhereToggle

                if showsElsewhere {
                    ForEach(others) { match in
                        NavigationLink {
                            MatchDetailView(match: match)
                        } label: {
                            OtherResultBlock(match: match)
                        }
                        .buttonStyle(.plain)
                    }
                }
            }
        }
    }

    /// Weeks we are not scheduled to play.
    private func byeBlock(note: String) -> some View {
        VStack(alignment: .leading, spacing: 4) {
            Text("BYE")
                .font(Theme.display(40))
                .foregroundStyle(Theme.subtle)
            BlockLabel(note)
        }
        .padding(18)
        .frame(maxWidth: .infinity, alignment: .leading)
        .overlay(Rectangle().stroke(Theme.block, lineWidth: 2))
    }

    private var elsewhereToggle: some View {
        Button {
            withAnimation(Theme.motion) { showsElsewhere.toggle() }
        } label: {
            HStack(spacing: 8) {
                BlockLabel("Elsewhere · \(others.count)")
                Image(systemName: "chevron.down")
                    .font(.system(size: 10, weight: .black))
                    .foregroundStyle(Theme.subtle)
                    .rotationEffect(.degrees(showsElsewhere ? 0 : -90))
                Spacer()
            }
            .frame(height: 44)
            .contentShape(Rectangle())
        }
        .buttonStyle(.plain)
        .accessibilityLabel("Elsewhere, \(others.count) other results")
        .accessibilityValue(showsElsewhere ? "Expanded" : "Collapsed")
        .accessibilityHint("Double tap to \(showsElsewhere ? "hide" : "show") other clubs' results")
    }
}
