import SwiftUI

/// The pitch, drawn in the app's own language: a dark block with pale
/// markings, not a green football sticker.
struct PitchView: View {
    let formation: Formation
    let assignments: [Int: Player]
    var isEditable: Bool = false
    var onTapSlot: ((Int) -> Void)?

    private let markings = Color.white.opacity(0.22)

    var body: some View {
        GeometryReader { geo in
            let width = geo.size.width
            let height = geo.size.height
            let chip = min(58, width / 5.6)

            ZStack {
                Theme.deep

                PitchMarkings(width: width, height: height)

                let xInset = chip * 0.62
                let yInset = chip * 0.62 + 12

                ForEach(Array(formation.slots.enumerated()), id: \.offset) { index, slot in
                    slotView(index: index, slot: slot, chip: chip)
                        .position(
                            x: xInset + slot.x * (width - xInset * 2),
                            // y runs from our own goal at the bottom upward.
                            y: height - yInset - slot.y * (height - yInset * 2)
                        )
                }
            }
        }
        .aspectRatio(0.66, contentMode: .fit)
    }

    @ViewBuilder
    private func slotView(index: Int, slot: FormationSlot, chip: CGFloat) -> some View {
        let player = assignments[index]

        let chipBody = VStack(spacing: 3) {
                ZStack {
                    if player != nil {
                        Rectangle().fill(Theme.pink)
                    } else {
                        Rectangle()
                            .stroke(Color.white.opacity(0.35), lineWidth: 2)
                    }

                    Text(slot.label)
                        .font(Theme.display(chip * 0.3))
                        .foregroundStyle(player == nil ? Color.white.opacity(0.6) : Theme.onPink)
                        .lineLimit(1)
                        .minimumScaleFactor(0.6)
                        .padding(.horizontal, 3)
                }
                .frame(width: chip, height: chip)

            if let player {
                Text(player.name.uppercased())
                    .font(Theme.label(9))
                    .tracking(0.6)
                    .foregroundStyle(.white)
                    .lineLimit(1)
                    .minimumScaleFactor(0.6)
                    .frame(width: chip + 30)
            }
        }
        .accessibilityElement(children: .combine)
        .accessibilityLabel(
            player == nil
                ? "\(slot.label), empty"
                : "\(slot.label), \(player?.name ?? "")"
        )

        if isEditable {
            Button { onTapSlot?(index) } label: { chipBody }
                .buttonStyle(.plain)
        } else {
            chipBody
        }
    }


}


/// Pitch lines, shared by the lineup board and the position picker.
struct PitchMarkings: View {
    let width: CGFloat
    let height: CGFloat

    private let markings = Color.white.opacity(0.22)

    var body: some View {
        let boxWidth = width * 0.54
        let boxHeight = height * 0.14

        ZStack {
            Rectangle()
                .stroke(markings, lineWidth: 2)

            Rectangle()
                .fill(markings)
                .frame(height: 2)

            Circle()
                .stroke(markings, lineWidth: 2)
                .frame(width: width * 0.28, height: width * 0.28)

            // Penalty areas, ours at the bottom.
            Rectangle()
                .stroke(markings, lineWidth: 2)
                .frame(width: boxWidth, height: boxHeight)
                .position(x: width / 2, y: height - boxHeight / 2)

            Rectangle()
                .stroke(markings, lineWidth: 2)
                .frame(width: boxWidth, height: boxHeight)
                .position(x: width / 2, y: boxHeight / 2)
        }
    }
}
