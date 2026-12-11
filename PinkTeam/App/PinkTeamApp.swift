import SwiftUI
import SwiftData

@main
struct PinkTeamApp: App {
    var body: some Scene {
        WindowGroup {
            RootView()
        }
        .modelContainer(
            for: [Season.self, Team.self, Player.self, Match.self, MatchEvent.self, Selection.self, Membership.self]
        )
    }
}
