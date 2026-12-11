import SwiftUI
import SwiftData

struct RootView: View {
    @Environment(\.modelContext) private var context
    @Query(sort: \Season.startDate, order: .reverse) private var seasons: [Season]
    @State private var selectedSeasonID: PersistentIdentifier?

    init() {
        Self.applyProgrammeChrome()
    }

    /// The season on screen: whatever was picked, else the current one.
    private var currentSeason: Season? {
        if let selectedSeasonID,
           let picked = seasons.first(where: { $0.persistentModelID == selectedSeasonID }) {
            return picked
        }
        return seasons.first { $0.isCurrent } ?? seasons.first
    }

    private var seasonPicker: some View {
        SeasonPicker(seasons: seasons, selectedID: Binding(
            get: { currentSeason?.persistentModelID },
            set: { selectedSeasonID = $0 }
        ), compact: true)
    }

    var body: some View {
        Group {
            if let season = currentSeason {
                TabView {
                    FixturesView(season: season, seasonPicker: seasonPicker)
                        .tabItem { Label("Fixtures", systemImage: "soccerball") }

                    StandingsView(season: season, seasonPicker: seasonPicker)
                        .tabItem { Label("Table", systemImage: "list.number") }

                    OurSquadView(season: season, seasonPicker: seasonPicker)
                        .tabItem { Label("Squad", systemImage: "person.2.fill") }

                }
                .tint(Theme.foreground)
            } else {
                BlockPage {
                    VStack(alignment: .leading, spacing: 10) {
                        Text("NO SEASON")
                            .font(Theme.display(40))
                            .foregroundStyle(Theme.foreground)
                        BlockLabel("Create a season to get started")
                    }
                }
            }
        }
        .task {
            SampleData.seedMissing(in: context)
            await refreshCurrentSeason()
        }
    }

    /// Reads the league on the way in, so the fixture list is never the stale
    /// thing it was the last time this device happened to be opened. Only the
    /// current season, only every few hours, and silent either way: a fixture
    /// list is not worth an error in the user's face.
    private func refreshCurrentSeason() async {
        guard let season = seasons.first(where: { $0.isCurrent }) else { return }
        if let last = season.syncedAt, Date.now.timeIntervalSince(last) < Self.refreshInterval { return }

        _ = try? await LeagueSync.pull(season, into: context)
    }

    /// Six hours. The league publishes on its own schedule, not ours.
    private static let refreshInterval: TimeInterval = 6 * 60 * 60

    /// Newsprint tab bar, so the system chrome does not fight the design.
    private static func applyProgrammeChrome() {
        let appearance = UITabBarAppearance()
        appearance.configureWithOpaqueBackground()
        appearance.backgroundColor = UIColor { traits in
            traits.userInterfaceStyle == .dark ? UIColor(hex: "0B0B10") : UIColor(hex: "FFFFFF")
        }
        appearance.shadowColor = UIColor { traits in
            traits.userInterfaceStyle == .dark ? UIColor(hex: "1A1A23") : UIColor(hex: "F1EFF4")
        }

        for item in [appearance.stackedLayoutAppearance, appearance.inlineLayoutAppearance, appearance.compactInlineLayoutAppearance] {
            item.normal.titleTextAttributes = [
                .font: UIFont.systemFont(ofSize: 10, weight: .bold),
                .kern: 0.8,
            ]
            item.selected.titleTextAttributes = [
                .font: UIFont.systemFont(ofSize: 10, weight: .bold),
                .kern: 0.8,
            ]
        }

        UITabBar.appearance().standardAppearance = appearance
        UITabBar.appearance().scrollEdgeAppearance = appearance
    }
}

#Preview {
    RootView()
        .modelContainer(for: [Season.self, Team.self, Player.self, Match.self, MatchEvent.self, Selection.self, Membership.self], inMemory: true)
}
