import SwiftUI
import SwiftData

/// One player: their record, and the positions they can cover.
struct PlayerDetailView: View {
    @Bindable var player: Player
    /// The season we arrived from. The record on screen can be switched to
    /// any other season this player was named in.
    let season: Season

    @State private var viewedSeasonID: PersistentIdentifier?
    /// The run of seasons is background on a page about this one, so it opens
    /// folded away.
    @State private var showsSeasons = false

    private var viewed: Season {
        player.seasons.first { $0.persistentModelID == viewedSeasonID } ?? season
    }

    var body: some View {
        BlockPage {
            ScrollView {
                LazyVStack(alignment: .leading, spacing: Theme.sectionGap) {
                    PageHeader(title: player.name, titleLines: 2)

                    statsRow

                    seasonsBlock

                    VStack(alignment: .leading, spacing: 12) {
                        SectionTitle("Positions")
                        BlockLabel("Tap a position to mark it")

                        PositionPicker(selected: $player.positions)

                        if player.positions.isEmpty {
                            Text("NONE MARKED")
                                .font(Theme.display(20))
                                .foregroundStyle(Theme.subtle)
                        } else {
                            Text(
                                PitchPosition.allCases
                                    .filter(player.positions.contains)
                                    .map(\.fullName)
                                    .joined(separator: " · ")
                                    .uppercased()
                            )
                            .font(Theme.label(11))
                            .tracking(Theme.labelTracking)
                            .foregroundStyle(Theme.foreground)
                            .fixedSize(horizontal: false, vertical: true)
                        }
                    }

                    VStack(alignment: .leading, spacing: 12) {
                        SectionTitle("League rule")
                        Toggle(isOn: $player.countsTowardWomensMinimum) {
                            BlockLabel(
                                "Counts toward the \(LeagueRules.minimumWomen) woman minimum",
                                color: Theme.foreground,
                                size: 11
                            )
                        }
                        .tint(Theme.pink)
                        .padding(.horizontal, 14)
                        .frame(height: 60)
                        .background(Theme.block)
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

    /// How long they have been around. Folded away by default: it is history,
    /// not this week's news.
    private var seasonsBlock: some View {
        let seasons = player.seasons

        return VStack(alignment: .leading, spacing: 12) {
            Button {
                withAnimation(Theme.motion) { showsSeasons.toggle() }
            } label: {
                HStack(spacing: 8) {
                    SectionTitle(seasons.count == 1 ? "1 season" : "\(seasons.count) seasons")
                    Image(systemName: "chevron.down")
                        .font(.system(size: 10, weight: .black))
                        .foregroundStyle(Theme.subtle)
                        .rotationEffect(.degrees(showsSeasons ? 0 : -90))
                    Spacer(minLength: 0)
                }
                .contentShape(Rectangle())
            }
            .buttonStyle(.plain)
            .accessibilityLabel("\(seasons.count) seasons")
            .accessibilityValue(showsSeasons ? "Expanded" : "Collapsed")
            .accessibilityHint("Double tap to \(showsSeasons ? "hide" : "show") the seasons")

            if showsSeasons {
                if seasons.isEmpty {
                    Text("NOT NAMED IN ANY SEASON")
                        .font(Theme.display(20))
                        .foregroundStyle(Theme.subtle)
                } else {
                    LazyVGrid(
                        columns: [GridItem(.adaptive(minimum: 116), spacing: 6)],
                        alignment: .leading,
                        spacing: 6
                    ) {
                        ForEach(seasons) { entry in
                            seasonChip(entry)
                        }
                    }
                }
            }
        }
    }

    private func seasonChip(_ entry: Season) -> some View {
        let isThisOne = entry.persistentModelID == viewed.persistentModelID
        let sub = player.isSub(in: entry)

        return VStack(alignment: .leading, spacing: 1) {
            Text(entry.name.uppercased())
                .font(Theme.display(16))
                .foregroundStyle(isThisOne ? Theme.onPink : Theme.foreground)
                .lineLimit(1)
                .minimumScaleFactor(0.7)
            // A sub is not a season on the roster, so the chip says which it was.
            BlockLabel(
                sub ? "sub" : "roster",
                color: isThisOne ? Theme.onPink.opacity(0.7) : Theme.subtle,
                size: 9
            )
        }
        .padding(.horizontal, 10)
        .frame(maxWidth: .infinity, minHeight: 46, alignment: .leading)
        .background(isThisOne ? Theme.pink : Theme.block)
        .accessibilityElement(children: .combine)
        .accessibilityLabel("\(entry.name), \(sub ? "sub" : "on the roster")")
    }

    private var statsRow: some View {
        HStack(spacing: 6) {
            StatBlock(value: player.appearances(in: viewed), label: "Matches")
            StatBlock(value: player.goals(in: viewed), label: "Goals")
            StatBlock(value: player.assists(in: viewed), label: "Assists")
            seasonBlock
        }
        .frame(height: 96)
    }

    /// The three numbers are only ever one season's worth, so the season they
    /// belong to rides in the row with them, and switches them.
    private var seasonBlock: some View {
        Menu {
            ForEach(player.seasons.reversed()) { entry in
                Button {
                    viewedSeasonID = entry.persistentModelID
                } label: {
                    if entry.persistentModelID == viewed.persistentModelID {
                        Label(entry.name, systemImage: "checkmark")
                    } else {
                        Text(entry.name)
                    }
                }
            }
        } label: {
            VStack(alignment: .leading, spacing: 2) {
                Text(viewed.name.uppercased())
                    .font(Theme.display(19))
                    .foregroundStyle(Theme.onPink)
                    .lineLimit(2)
                    .minimumScaleFactor(0.5)
                    .multilineTextAlignment(.leading)
                    .fixedSize(horizontal: false, vertical: true)

                Spacer(minLength: 0)

                HStack(spacing: 4) {
                    BlockLabel("Season", color: Theme.onPink.opacity(0.75), size: 9)
                        .lineLimit(1)
                        .minimumScaleFactor(0.7)
                    Image(systemName: "chevron.down")
                        .font(.system(size: 8, weight: .black))
                        .foregroundStyle(Theme.onPink.opacity(0.75))
                }
            }
            .padding(10)
            .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
            .background(Theme.pink)
        }
        .menuOrder(.fixed)
        .accessibilityLabel("Season shown")
        .accessibilityValue(viewed.name)
        .accessibilityHint("Double tap to see another season")
    }
}

/// The three numbers carry equal weight: the player is the headline, not a
/// single stat.
private struct StatBlock: View {
    let value: Int
    let label: String

    var body: some View {
        VStack(alignment: .leading, spacing: -2) {
            Text("\(value)")
                .font(Theme.numerals(36))
                .foregroundStyle(Theme.foreground)
                .lineLimit(1)
                .minimumScaleFactor(0.6)
            Spacer(minLength: 0)
            BlockLabel(label, color: Theme.subtle, size: 9)
                .lineLimit(1)
                .minimumScaleFactor(0.6)
        }
        .padding(10)
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
        .background(Theme.block)
        .accessibilityElement(children: .combine)
        .accessibilityLabel("\(value) \(label)")
    }
}

/// The whole field with every position marked out. Tap to toggle.
struct PositionPicker: View {
    @Binding var selected: Set<PitchPosition>

    var body: some View {
        GeometryReader { geo in
            let width = geo.size.width
            let height = geo.size.height
            let chip = min(54, width / 5.6)
            let xInset = chip * 0.62
            let yInset = chip * 0.62 + 8

            ZStack {
                Theme.deep
                PitchMarkings(width: width, height: height)

                ForEach(PitchPosition.allCases) { position in
                    let isOn = selected.contains(position)

                    Button {
                        withAnimation(Theme.motion) { toggle(position) }
                    } label: {
                        ZStack {
                            if isOn {
                                Rectangle().fill(Theme.pink)
                            } else {
                                Rectangle().stroke(Color.white.opacity(0.35), lineWidth: 2)
                            }
                            Text(position.rawValue)
                                .font(Theme.display(chip * 0.32))
                                .foregroundStyle(isOn ? Theme.onPink : Color.white.opacity(0.65))
                        }
                        .frame(width: chip, height: chip)
                        .contentShape(Rectangle())
                    }
                    .buttonStyle(.plain)
                    .accessibilityLabel(position.fullName)
                    .accessibilityValue(isOn ? "Can play" : "Not marked")
                    .accessibilityAddTraits(isOn ? [.isSelected] : [])
                    .position(
                        x: xInset + position.point.x * (width - xInset * 2),
                        y: height - yInset - position.point.y * (height - yInset * 2)
                    )
                }
            }
        }
        .aspectRatio(0.66, contentMode: .fit)
    }

    private func toggle(_ position: PitchPosition) {
        if selected.contains(position) {
            selected.remove(position)
        } else {
            selected.insert(position)
        }
    }
}
