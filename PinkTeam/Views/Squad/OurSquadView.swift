import SwiftUI
import SwiftData

struct OurSquadView<Bar: View>: View {
    let season: Season
    let seasonPicker: Bar

    @Environment(\.modelContext) private var context
    @Query(sort: \Player.name) private var allPlayers: [Player]

    @State private var newPlayerName = ""
    @State private var newSubName = ""

    private let columns = [
        GridItem(.flexible(), spacing: 6),
        GridItem(.flexible(), spacing: 6),
    ]

    private var club: Team? {
        season.teams.first { $0.isOurs }
    }

    /// People who exist from other seasons but are not named in this one.
    private var availableElsewhere: [Player] {
        allPlayers.filter { !$0.isIn(season) }
    }

    var body: some View {
        NavigationStack {
            BlockPage {
                ScrollView {
                    LazyVStack(alignment: .leading, spacing: Theme.sectionGap) {
                        PageMasthead(title: "Squad") {
                            seasonPicker
                        }
                        .padding(.top, 12)

                        squadGrid
                        addPlayerBlock
                        subsBlock

                        if let club {
                            ClubIdentityBlock(team: club)
                        }

                        SyncBlock(season: season)

                        BackupBlock()
                    }
                    .padding(.horizontal, Theme.pageInset)
                    .padding(.bottom, 110)
                }
            }
            .toolbar(.hidden, for: .navigationBar)
        }
    }

    // MARK: Squad

    private var squadGrid: some View {
        let players = season.roster

        return VStack(alignment: .leading, spacing: 12) {
            // The club's name rides with the headcount rather than the page
            // title, where it was only repeating the tab.
            HStack(spacing: 8) {
                SectionTitle("\(players.count) players")
                Kicker(club?.name ?? Theme.ourClubName)
                Spacer(minLength: 0)
            }

            if players.isEmpty {
                Text("NOBODY NAMED FOR THIS SEASON")
                    .font(Theme.display(20))
                    .foregroundStyle(Theme.subtle)
            } else {
                LazyVGrid(columns: columns, spacing: 6) {
                    ForEach(players) { player in
                        card(for: player)
                    }
                }
            }
        }
    }

    private func card(for player: Player) -> some View {
        NavigationLink {
            PlayerDetailView(player: player, season: season)
        } label: {
            PlayerCard(player: player, season: season)
        }
        .buttonStyle(.plain)
        .contextMenu {
            Button("Remove from \(season.name)", role: .destructive) {
                removeFromSeason(player)
            }
        }
    }

    private var addPlayerBlock: some View {
        VStack(alignment: .leading, spacing: 12) {
            BlockField(label: "Add player", text: $newPlayerName, placeholder: "Name") {
                addNewPlayer(isSub: false)
            }
            BlockButton(
                title: "Add to squad",
                fill: Theme.pink,
                textColor: Theme.onPink,
                isEnabled: !newPlayerName.trimmingCharacters(in: .whitespaces).isEmpty
            ) {
                addNewPlayer(isSub: false)
            }

            if !availableElsewhere.isEmpty {
                BlockLabel("From other seasons")
                ScrollView(.horizontal, showsIndicators: false) {
                    HStack(spacing: 6) {
                        ForEach(availableElsewhere) { player in
                            Button {
                                withAnimation(Theme.motion) { add(player, isSub: false) }
                            } label: {
                                Text(player.name.uppercased())
                                    .font(Theme.display(16))
                                    .foregroundStyle(Theme.foreground)
                                    .padding(.horizontal, 12)
                                    .frame(height: 40)
                                    .background(Theme.block)
                            }
                            .buttonStyle(.plain)
                            .accessibilityLabel("Add \(player.name) to \(season.name)")
                        }
                    }
                }
            }

            BlockLabel("Long press a player to remove them from this season")
        }
    }

    // MARK: Subs

    private var subsBlock: some View {
        let subs = season.subs

        return VStack(alignment: .leading, spacing: 12) {
            SectionTitle("Subs · \(subs.count)")

            if !subs.isEmpty {
                LazyVGrid(columns: columns, spacing: 6) {
                    ForEach(subs) { sub in
                        card(for: sub)
                    }
                }
            }

            BlockField(label: "Add sub", text: $newSubName, placeholder: "Name") {
                addNewPlayer(isSub: true)
            }
            BlockButton(
                title: "Add sub",
                isEnabled: !newSubName.trimmingCharacters(in: .whitespaces).isEmpty
            ) {
                addNewPlayer(isSub: true)
            }
        }
    }

    // MARK: Edits

    /// Creates the person if they are new, then names them for this season.
    private func addNewPlayer(isSub: Bool) {
        let field = isSub ? newSubName : newPlayerName
        let trimmed = field.trimmingCharacters(in: .whitespaces)
        guard !trimmed.isEmpty else { return }

        let existing = allPlayers.first {
            $0.name.caseInsensitiveCompare(trimmed) == .orderedSame
        }
        let player = existing ?? Player(name: trimmed)
        if existing == nil { context.insert(player) }

        add(player, isSub: isSub)

        if isSub { newSubName = "" } else { newPlayerName = "" }
    }

    private func add(_ player: Player, isSub: Bool) {
        guard !player.isIn(season) else { return }
        let membership = Membership(player: player, season: season, isSub: isSub)
        context.insert(membership)
    }

    /// Removes them from this season only. The person, and every other
    /// season they played, is untouched.
    private func removeFromSeason(_ player: Player) {
        for membership in player.memberships
        where membership.season?.persistentModelID == season.persistentModelID {
            context.delete(membership)
        }
    }
}

/// A player as a tile. The name is the point of the card; the record is a
/// quiet line along the bottom.
private struct PlayerCard: View {
    let player: Player
    let season: Season

    private var positionLine: String {
        PitchPosition.allCases
            .filter(player.positions.contains)
            .map(\.rawValue)
            .joined(separator: " · ")
    }

    var body: some View {
        VStack(alignment: .leading, spacing: 0) {
            Rectangle()
                .fill(Theme.pink)
                .frame(height: 6)

            VStack(alignment: .leading, spacing: 5) {
                Text(player.name.uppercased())
                    .font(Theme.display(26))
                    .foregroundStyle(Theme.foreground)
                    .lineLimit(2)
                    .minimumScaleFactor(0.5)
                    .fixedSize(horizontal: false, vertical: true)

                if !positionLine.isEmpty {
                    BlockLabel(positionLine, color: Theme.foreground, size: 9)
                }

                Spacer(minLength: 6)

                Rectangle()
                    .fill(Theme.subtle.opacity(0.3))
                    .frame(height: 1)

                HStack(spacing: 6) {
                    stat(player.appearances(in: season), "Matches")
                    stat(player.goals(in: season), "Goals")
                    stat(player.assists(in: season), "Assists")
                }
                .padding(.top, 2)
            }
            .padding(12)
        }
        .frame(height: 152, alignment: .topLeading)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(Theme.block)
        .contentShape(Rectangle())
        .accessibilityElement(children: .combine)
        .accessibilityLabel("\(player.name), \(player.appearances(in: season)) matches, \(player.goals(in: season)) goals, \(player.assists(in: season)) assists")
    }

    private func stat(_ value: Int, _ label: String) -> some View {
        VStack(alignment: .leading, spacing: -1) {
            Text("\(value)")
                .font(Theme.numerals(21))
                .foregroundStyle(Theme.foreground)
            Text(label.uppercased())
                .font(Theme.label(8))
                .tracking(0.2)
                .foregroundStyle(Theme.subtle)
                .lineLimit(1)
                .minimumScaleFactor(0.8)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
    }
}

/// Name, mark and kit colour. Shared by our club and the opposition pages.
struct ClubIdentityBlock: View {
    @Bindable var team: Team

    private static let kitColors = [
        "F7B7C7", "D32F2F", "1E88E5", "00B8A9",
        "43A047", "FB8C00", "8E24AA", "263238",
    ]

    private let columns = Array(repeating: GridItem(.flexible(), spacing: 6), count: 4)

    var body: some View {
        VStack(alignment: .leading, spacing: 18) {
            SectionTitle("Club identity")

            BlockField(label: "Name", text: $team.name, placeholder: "Club name")
            BlockField(label: "Mark", text: $team.shortName, placeholder: "Three letters")

            VStack(alignment: .leading, spacing: 8) {
                HStack(spacing: 10) {
                    BlockLabel("Kit colour")
                    Spacer()
                    Rectangle()
                        .fill(Color(hex: team.colorHex))
                        .frame(width: 44, height: 24)
                    TextField("Hex", text: $team.colorHex)
                        .textFieldStyle(.plain)
                        .font(Theme.display(18))
                        .foregroundStyle(Theme.foreground)
                        .multilineTextAlignment(.trailing)
                        .textInputAutocapitalization(.characters)
                        .autocorrectionDisabled()
                        .frame(width: 96)
                        .accessibilityLabel("Kit colour hex code")
                }
                LazyVGrid(columns: columns, spacing: 6) {
                    ForEach(Self.kitColors, id: \.self) { hex in
                        Button {
                            team.colorHex = hex
                        } label: {
                            Rectangle()
                                .fill(Color(hex: hex))
                                .frame(height: 52)
                                .overlay {
                                    if team.colorHex.caseInsensitiveCompare(hex) == .orderedSame {
                                        Rectangle()
                                            .stroke(Theme.foreground, lineWidth: 4)
                                    }
                                }
                        }
                        .buttonStyle(.plain)
                        .accessibilityLabel("Kit colour \(hex)")
                    }
                }
            }
        }
    }
}
