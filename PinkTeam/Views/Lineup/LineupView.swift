import SwiftUI
import SwiftData

/// Pick the XI before kick off; read the team sheet back afterwards.
struct LineupView: View {
    @Bindable var match: Match
    @Environment(\.modelContext) private var context

    @State private var activeSlot: Int?
    @State private var isPickingBench = false

    /// Editable whether or not the match has been played, so old team sheets
    /// can be filled in after the fact.
    private let isEditable = true

    private var squad: [Player] {
        match.availableSquad
    }

    private var available: [Player] {
        let taken = match.selectedPlayerIDs
        return squad.filter { !taken.contains($0.persistentModelID) }
    }

    var body: some View {
        BlockPage {
            ScrollView {
                LazyVStack(alignment: .leading, spacing: Theme.sectionGap) {
                    PageHeader(
                        title: isEditable ? "Lineup" : "Team Sheet",
                        kicker: "v \(match.opposition?.name ?? "TBD") · Round \(match.matchday)"
                    )

                    if isEditable {
                        formationPicker
                    } else {
                        SectionTitle(match.formation.name)
                    }

                    womensMinimumBlock

                    PitchView(
                        formation: match.formation,
                        assignments: match.startingXI,
                        isEditable: isEditable,
                        onTapSlot: { activeSlot = $0 }
                    )

                    benchBlock

                    if isEditable && squad.isEmpty {
                        Text("ADD PLAYERS ON THE SQUAD TAB FIRST")
                            .font(Theme.display(18))
                            .foregroundStyle(Theme.subtle)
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
        .sheet(item: Binding(
            get: { activeSlot.map(SlotTarget.init) },
            set: { activeSlot = $0?.index }
        )) { target in
            PlayerPickerSheet(
                title: match.formation.slots[target.index].label,
                season: match.season,
                players: available,
                current: match.startingXI[target.index],
                onPick: { assign($0, to: target.index) },
                onClear: { clearSlot(target.index) },
                onAddSub: { name in
                    if let sub = makeSub(named: name) {
                        assign(sub, to: target.index)
                    }
                }
            )
        }
        .sheet(isPresented: $isPickingBench) {
            PlayerPickerSheet(
                title: "Bench",
                season: match.season,
                players: available,
                current: nil,
                onPick: addToBench,
                onClear: nil,
                onAddSub: { name in
                    if let sub = makeSub(named: name) {
                        addToBench(sub)
                    }
                }
            )
        }
    }

    // MARK: Formation

    private var formationPicker: some View {
        VStack(alignment: .leading, spacing: 12) {
            SectionTitle("Formation")

            ScrollView(.horizontal, showsIndicators: false) {
                HStack(spacing: 6) {
                    ForEach(Formation.all) { formation in
                        let isCurrent = formation.name == match.formation.name
                        Button {
                            withAnimation(Theme.motion) { match.formation = formation }
                        } label: {
                            Text(formation.name)
                                .font(Theme.display(20))
                                .foregroundStyle(isCurrent ? Theme.onPink : Theme.foreground)
                                .padding(.horizontal, 16)
                                .frame(height: 48)
                                .background(isCurrent ? Theme.pink : Theme.block)
                        }
                        .buttonStyle(.plain)
                        .accessibilityAddTraits(isCurrent ? [.isSelected] : [])
                    }
                }
            }
        }
    }

    // MARK: League rule

    /// The league requires three women on the pitch. This warns rather than
    /// blocks: an XI is built one player at a time and is short for most of
    /// that time.
    private var womensMinimumBlock: some View {
        let count = match.womenInStartingXI
        let met = match.meetsWomensMinimum

        return HStack(spacing: 12) {
            Text("\(count)/\(LeagueRules.minimumWomen)")
                .font(Theme.numerals(26))
                .foregroundStyle(met ? Theme.foreground : Theme.onPink)

            BlockLabel(
                met ? "Women in the XI · minimum met" : "Women in the XI · short",
                color: met ? Theme.subtle : Theme.onPink,
                size: 11
            )
            .lineLimit(2)

            Spacer(minLength: 0)
        }
        .padding(.horizontal, 14)
        .frame(height: 60)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(met ? Theme.block : Theme.pink)
        .accessibilityElement(children: .combine)
        .accessibilityLabel("\(count) of \(LeagueRules.minimumWomen) women in the starting eleven")
        .accessibilityValue(met ? "Minimum met" : "Below the minimum")
    }

    // MARK: Bench

    private var benchBlock: some View {
        VStack(alignment: .leading, spacing: 12) {
            SectionTitle("Bench · \(match.benchPlayers.count)")

            if match.benchPlayers.isEmpty {
                Text(isEditable ? "NOBODY NAMED" : "NO SUBS NAMED")
                    .font(Theme.display(18))
                    .foregroundStyle(Theme.subtle)
            } else {
                VStack(spacing: 6) {
                    ForEach(match.benchPlayers) { player in
                        HStack(spacing: 12) {
                            Text(player.name.uppercased())
                                .font(Theme.display(19))
                                .foregroundStyle(Theme.foreground)
                                .lineLimit(1)
                                .minimumScaleFactor(0.7)

                            Spacer(minLength: 6)

                            if isEditable {
                                IconBlock(
                                    systemImage: "xmark",
                                    fill: .clear,
                                    tint: Theme.subtle,
                                    label: "Remove \(player.name) from the bench"
                                ) {
                                    removeFromBench(player)
                                }
                            }
                        }
                        .padding(.leading, 14)
                        .frame(height: 52)
                        .background(Theme.block)
                    }
                }
            }

            if isEditable {
                BlockButton(
                    title: "Add to bench",
                    fill: Theme.pink,
                    textColor: Theme.onPink,
                    isEnabled: !available.isEmpty
                ) {
                    isPickingBench = true
                }
            }
        }
    }

    // MARK: Edits

    private func assign(_ player: Player, to slotIndex: Int) {
        clearSlot(slotIndex)
        // A player can only occupy one place on the sheet.
        removeSelections(for: player)
        let selection = Selection(role: .starting, slotIndex: slotIndex, player: player)
        selection.match = match
        context.insert(selection)
    }

    private func clearSlot(_ slotIndex: Int) {
        for selection in match.selections
        where selection.role == .starting && selection.slotIndex == slotIndex {
            context.delete(selection)
        }
    }

    private func addToBench(_ player: Player) {
        removeSelections(for: player)
        let nextIndex = (match.selections.filter { $0.role == .bench }.map(\.slotIndex).max() ?? -1) + 1
        let selection = Selection(role: .bench, slotIndex: nextIndex, player: player)
        selection.match = match
        context.insert(selection)
    }

    private func removeFromBench(_ player: Player) {
        removeSelections(for: player)
    }

    /// Creates a sub and names them for this season only.
    private func makeSub(named name: String) -> Player? {
        let trimmed = name.trimmingCharacters(in: .whitespaces)
        guard !trimmed.isEmpty, let season = match.season else { return nil }
        let sub = Player(name: trimmed)
        context.insert(sub)
        context.insert(Membership(player: sub, season: season, isSub: true))
        return sub
    }

    private func removeSelections(for player: Player) {
        for selection in match.selections
        where selection.player?.persistentModelID == player.persistentModelID {
            context.delete(selection)
        }
    }
}

/// Wraps a slot index so it can drive an item-based sheet.
private struct SlotTarget: Identifiable {
    let index: Int
    var id: Int { index }
}

private struct PlayerPickerSheet: View {
    let title: String
    let season: Season?
    let players: [Player]
    let current: Player?
    let onPick: (Player) -> Void
    let onClear: (() -> Void)?
    var onAddSub: ((String) -> Void)?

    @Environment(\.dismiss) private var dismiss
    @State private var subName = ""

    private var roster: [Player] {
        guard let season else { return players }
        return players.filter { !$0.isSub(in: season) }
    }

    private var subs: [Player] {
        guard let season else { return [] }
        return players.filter { $0.isSub(in: season) }
    }

    var body: some View {
        NavigationStack {
            BlockPage {
                ScrollView {
                    LazyVStack(alignment: .leading, spacing: Theme.blockGap) {
                        PageHeader(title: title, kicker: "Pick a player")
                            .padding(.top, 8)

                        if let current {
                            VStack(alignment: .leading, spacing: 6) {
                                SectionTitle("Currently")
                                row(name: current.name, isSelected: true) {
                                    onClear?()
                                    dismiss()
                                }
                                BlockLabel("Tap to clear this position")
                            }
                        }

                        if players.isEmpty {
                            Text("EVERYONE IS ALREADY PICKED")
                                .font(Theme.display(20))
                                .foregroundStyle(Theme.subtle)
                        } else {
                            VStack(spacing: 6) {
                                ForEach(roster) { player in
                                    row(name: player.name, isSelected: false) {
                                        onPick(player)
                                        dismiss()
                                    }
                                }
                            }

                            if !subs.isEmpty {
                                BlockLabel("Subs")
                                VStack(spacing: 6) {
                                    ForEach(subs) { sub in
                                        row(name: sub.name, isSelected: false) {
                                            onPick(sub)
                                            dismiss()
                                        }
                                    }
                                }
                            }
                        }

                        if onAddSub != nil {
                            VStack(alignment: .leading, spacing: 12) {
                                SectionTitle("Add a sub")
                                BlockField(label: "Sub name", text: $subName, placeholder: "Name") {
                                    addSub()
                                }
                                BlockButton(
                                    title: "Add sub and pick",
                                    fill: Theme.pink,
                                    textColor: Theme.onPink,
                                    isEnabled: !subName.trimmingCharacters(in: .whitespaces).isEmpty,
                                    action: addSub
                                )
                            }
                        }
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
                    Button("Close") { dismiss() }
                }
            }
        }
    }

    private func addSub() {
        let trimmed = subName.trimmingCharacters(in: .whitespaces)
        guard !trimmed.isEmpty else { return }
        onAddSub?(trimmed)
        subName = ""
        dismiss()
    }

    private func row(name: String, isSelected: Bool, action: @escaping () -> Void) -> some View {
        Button(action: action) {
            HStack {
                Text(name.uppercased())
                    .font(Theme.display(20))
                    .foregroundStyle(isSelected ? Theme.onPink : Theme.foreground)
                    .lineLimit(1)
                    .minimumScaleFactor(0.7)
                Spacer(minLength: 8)
                if isSelected {
                    Image(systemName: "xmark")
                        .font(.system(size: 14, weight: .black))
                        .foregroundStyle(Theme.onPink)
                }
            }
            .padding(.horizontal, 14)
            .frame(height: 56)
            .frame(maxWidth: .infinity, alignment: .leading)
            .background(isSelected ? Theme.pink : Theme.block)
            .contentShape(Rectangle())
        }
        .buttonStyle(.plain)
    }
}
