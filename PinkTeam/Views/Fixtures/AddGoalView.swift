import SwiftUI
import SwiftData

/// Logs one of our goals. Opposition goals are a number on the score line,
/// because we do not know who scored them.
struct AddGoalView: View {
    let match: Match

    @Environment(\.modelContext) private var context
    @Environment(\.dismiss) private var dismiss

    @State private var kind: MatchEventKind = .goal
    @State private var scorer: Player?
    @State private var assistant: Player?

    private var squad: [Player] {
        match.availableSquad
    }

    /// Says whether this will name one of the goals already on the scoreline
    /// or record one that has not been counted.
    private var intent: String {
        let opponent = match.opposition?.name ?? "TBD"
        let waiting = match.unattributedOurGoals
        if kind == .goal && waiting > 0 {
            return "v \(opponent) · naming 1 of \(waiting) unnamed"
        }
        return "v \(opponent) · adds to the score"
    }

    /// An own goal by one of ours counts for the opposition.
    private var creditedToHome: Bool {
        kind == .ownGoal ? !match.weAreHome : match.weAreHome
    }

    var body: some View {
        NavigationStack {
            BlockPage {
                ScrollView {
                    LazyVStack(alignment: .leading, spacing: Theme.sectionGap) {
                        PageHeader(
                            title: kind == .goal ? "Goal" : "Own goal",
                            kicker: intent
                        )
                        .padding(.top, 8)

                        typeBlock
                        picker(title: "Scorer", selection: $scorer)

                        if kind == .goal {
                            picker(title: "Assist", selection: $assistant)
                        }

                        BlockButton(title: "Save goal", fill: Theme.pink, textColor: Theme.onPink, action: save)
                    }
                    .padding(.horizontal, Theme.pageInset)
                    .padding(.bottom, 40)
                }
            }
            .navigationBarTitleDisplayMode(.inline)
            .toolbarBackground(Theme.canvas, for: .navigationBar)
            .tint(Theme.foreground)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button("Cancel") { dismiss() }
                }
            }
            .onChange(of: kind) { _, _ in
                scorer = nil
                assistant = nil
            }
        }
    }

    private var typeBlock: some View {
        HStack(spacing: 6) {
            ForEach(MatchEventKind.allCases, id: \.self) { option in
                Button {
                    withAnimation(Theme.motion) { kind = option }
                } label: {
                    BlockLabel(
                        option.label,
                        color: kind == option ? Theme.onDeep : Theme.subtle,
                        size: 11
                    )
                    .frame(maxWidth: .infinity)
                    .frame(height: 48)
                    .background(kind == option ? Theme.deep : Theme.block)
                }
                .buttonStyle(.plain)
            }
        }
    }

    private func picker(title: String, selection: Binding<Player?>) -> some View {
        VStack(alignment: .leading, spacing: 12) {
            SectionTitle(title)

            if squad.isEmpty {
                Text("ADD PLAYERS ON THE SQUAD TAB FIRST")
                    .font(Theme.display(18))
                    .foregroundStyle(Theme.subtle)
            } else {
                VStack(spacing: 6) {
                    nameRow(label: "Not recorded", isSelected: selection.wrappedValue == nil) {
                        selection.wrappedValue = nil
                    }
                    ForEach(squad) { player in
                        nameRow(
                            label: player.name,
                            isSelected: selection.wrappedValue?.persistentModelID == player.persistentModelID
                        ) {
                            selection.wrappedValue = player
                        }
                    }
                }
            }
        }
    }

    private func nameRow(label: String, isSelected: Bool, action: @escaping () -> Void) -> some View {
        Button {
            withAnimation(Theme.motion) { action() }
        } label: {
            HStack {
                Text(label.uppercased())
                    .font(Theme.display(19))
                    .foregroundStyle(isSelected ? Theme.onPink : Theme.foreground)
                    .lineLimit(1)
                    .minimumScaleFactor(0.7)
                Spacer(minLength: 8)
                if isSelected {
                    Image(systemName: "checkmark")
                        .font(.system(size: 14, weight: .black))
                        .foregroundStyle(Theme.onPink)
                }
            }
            .padding(.horizontal, 14)
            .frame(height: 52)
            .frame(maxWidth: .infinity, alignment: .leading)
            .background(isSelected ? Theme.pink : Theme.block)
            .contentShape(Rectangle())
        }
        .buttonStyle(.plain)
        .accessibilityAddTraits(isSelected ? [.isSelected] : [])
    }

    private func save() {
        match.recordGoal(
            kind: kind,
            minute: nil,
            creditedToHome: creditedToHome,
            scorer: scorer,
            assistant: kind == .goal ? assistant : nil,
            in: context
        )
        dismiss()
    }
}
