import SwiftUI
import SwiftData

/// Pulls the fixture list and the table from the league. Scorelines, scorers
/// and lineups are ours and are never touched by it.
struct SyncBlock: View {
    let season: Season
    @Environment(\.modelContext) private var context

    @State private var isWorking = false
    @State private var message = ""
    @State private var failed = false

    private var lastSync: String? {
        guard let synced = season.syncedAt else { return nil }
        return synced.formatted(.dateTime.weekday(.abbreviated).day().month(.abbreviated).hour().minute())
    }

    var body: some View {
        VStack(alignment: .leading, spacing: 12) {
            SectionTitle("NYC Footy")

            BlockLabel(
                lastSync.map { "Last read \($0)" } ?? "Not read yet",
                color: failed ? Theme.foreground : Theme.subtle
            )

            BlockButton(
                title: isWorking ? "Reading…" : "Sync fixtures and table",
                fill: Theme.pink,
                textColor: Theme.onPink,
                isEnabled: !isWorking,
                action: sync
            )

            if !message.isEmpty {
                Text(message)
                    .font(Theme.body(14))
                    .foregroundStyle(failed ? Theme.foreground : Theme.subtle)
                    .fixedSize(horizontal: false, vertical: true)
                    .padding(14)
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .background(failed ? Theme.pink : Theme.block)
            }

            BlockLabel("Scores, scorers and lineups stay yours", size: 10)
        }
    }

    private func sync() {
        isWorking = true
        message = ""
        failed = false

        Task {
            do {
                let report = try await LeagueSync.pull(season, into: context)
                message = report.summary
            } catch {
                failed = true
                message = error.localizedDescription
            }
            isWorking = false
        }
    }
}
