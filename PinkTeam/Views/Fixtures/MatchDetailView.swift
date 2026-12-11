import SwiftUI
import SwiftData

struct MatchDetailView: View {
    @Bindable var match: Match
    @Environment(\.modelContext) private var context
    @State private var isAddingGoal = false
    /// Changing a finished score is deliberate, never a stray thumb.
    @State private var isEditingScore = false

    var body: some View {
        BlockPage {
            ScrollView {
                LazyVStack(alignment: .leading, spacing: Theme.sectionGap) {
                    header
                    resultBlock

                    if match.isOurMatch {
                        lineupBlock
                        goalsBlock
                    } else {
                        notOurMatchBlock
                    }

                    detailsBlock
                }
                .padding(.horizontal, Theme.pageInset)
                .padding(.top, 8)
                .padding(.bottom, 110)
            }
        }
        .navigationBarTitleDisplayMode(.inline)
        .toolbarBackground(Theme.canvas, for: .navigationBar)
        .tint(Theme.foreground)
        .sheet(isPresented: $isAddingGoal) {
            AddGoalView(match: match)
        }
    }

    private var header: some View {
        let round = match.stage.countsForTable ? "Round \(match.matchday)" : match.stage.label
        return VStack(alignment: .leading, spacing: 6) {
            Kicker("\(round) · \(match.date.formatted(.dateTime.weekday(.abbreviated).day().month(.abbreviated))) · \(match.date.formatted(.dateTime.hour().minute()))")
            if let shootout = match.shootout {
                BlockLabel(shootout, color: Theme.foreground, size: 11)
            }
            if !match.note.isEmpty {
                BlockLabel(match.note, size: 11).lineLimit(2)
            }
        }
    }

    // MARK: Result

    @ViewBuilder
    private var resultBlock: some View {
        if match.isPlayed {
            VStack(spacing: 6) {
                scoreLine(team: match.homeTeam, score: match.homeScore)
                scoreLine(team: match.awayTeam, score: match.awayScore)

                if isEditingScore {
                    stepperRow
                }

                Button {
                    withAnimation(Theme.motion) { isEditingScore.toggle() }
                } label: {
                    BlockLabel(
                        isEditingScore ? "Done" : "Correct the score",
                        color: Theme.subtle,
                        size: 11
                    )
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .frame(height: 44)
                    .contentShape(Rectangle())
                }
                .buttonStyle(.plain)
            }
        } else {
            upcomingBlock
        }
    }

    /// One club, one number. No controls.
    private func scoreLine(team: Team?, score: Int) -> some View {
        let ours = team?.isOurs == true

        return HStack(spacing: 12) {
            Text(team?.name.uppercased() ?? "TBD")
                .font(Theme.display(22))
                .foregroundStyle(ours ? Theme.onPink : Theme.foreground)
                .lineLimit(1)
                .minimumScaleFactor(0.6)

            Spacer(minLength: 8)

            Text("\(score)")
                .font(Theme.numerals(40))
                .foregroundStyle(ours ? Theme.onPink : Theme.foreground)
                .contentTransition(.numericText())
                .animation(Theme.motion, value: score)
        }
        .padding(.horizontal, 16)
        .frame(height: 62)
        .background(ours ? Theme.pink : Theme.block)
    }

    private var stepperRow: some View {
        HStack(spacing: 6) {
            stepperGroup(team: match.homeTeam, score: $match.homeScore)
            stepperGroup(team: match.awayTeam, score: $match.awayScore)
        }
    }

    private func stepperGroup(team: Team?, score: Binding<Int>) -> some View {
        HStack(spacing: 6) {
            ClubTag(team: team, size: 30)

            Spacer(minLength: 0)

            IconBlock(
                systemImage: "minus",
                label: "Remove a goal for \(team?.name ?? "team")"
            ) {
                score.wrappedValue = max(0, score.wrappedValue - 1)
            }
            IconBlock(
                systemImage: "plus",
                fill: Theme.deep,
                tint: Theme.onDeep,
                label: "Add a goal for \(team?.name ?? "team")"
            ) {
                score.wrappedValue += 1
            }
        }
        .padding(.leading, 10)
        .frame(maxWidth: .infinity)
        .frame(height: 56)
        .background(Theme.block)
    }

    /// Before kick off there is no score to show, so show the plan instead.
    private var upcomingBlock: some View {
        VStack(alignment: .leading, spacing: 12) {
            VStack(alignment: .leading, spacing: 2) {
                BlockLabel("Kick off")
                Text(match.date, format: .dateTime.hour().minute())
                    .font(Theme.numerals(44))
                    .foregroundStyle(Theme.foreground)
                if !match.venue.isEmpty {
                    BlockLabel(match.venue)
                }
            }
            .padding(16)
            .frame(maxWidth: .infinity, alignment: .leading)
            .background(Theme.block)

            BlockButton(title: "Enter result", fill: Theme.pink, textColor: Theme.onPink) {
                withAnimation(Theme.motion) {
                    match.status = .played
                    isEditingScore = true
                }
            }
        }
    }

    // MARK: Lineup

    private var lineupBlock: some View {
        VStack(alignment: .leading, spacing: 12) {
            SectionTitle(match.isPlayed ? "Team sheet" : "Lineup")

            if match.hasLineup {
                PitchView(formation: match.formation, assignments: match.startingXI)

                if !match.benchPlayers.isEmpty {
                    HStack(alignment: .top, spacing: 8) {
                        BlockLabel("Bench")
                        Text(match.benchPlayers.map { $0.name.uppercased() }.joined(separator: " · "))
                            .font(Theme.label(11))
                            .tracking(Theme.labelTracking)
                            .foregroundStyle(Theme.foreground)
                            .fixedSize(horizontal: false, vertical: true)
                    }
                }
            } else {
                Text(match.isPlayed ? "NO LINEUP RECORDED" : "NOT PICKED YET")
                    .font(Theme.display(20))
                    .foregroundStyle(Theme.subtle)
            }

            NavigationLink {
                LineupView(match: match)
            } label: {
                BlockLabel(
                    match.hasLineup ? "Edit the team sheet" : "Pick the team sheet",
                    color: Theme.onPink,
                    size: 13
                )
                .frame(maxWidth: .infinity)
                .frame(height: 48)
                .background(Theme.pink)
            }
            .buttonStyle(.plain)
        }
    }

    // MARK: Goals

    private var goalsBlock: some View {
        VStack(alignment: .leading, spacing: 12) {
            SectionTitle("Our goals")

            if match.goals.isEmpty {
                Text("NONE LOGGED")
                    .font(Theme.display(20))
                    .foregroundStyle(Theme.subtle)
            } else {
                VStack(spacing: 6) {
                    ForEach(match.goals) { event in
                        goalRow(event)
                    }
                }
            }

            BlockButton(
                title: match.unattributedOurGoals > 0
                    ? "Name a scorer · \(match.unattributedOurGoals) unnamed"
                    : "Add our goal",
                fill: Theme.pink,
                textColor: Theme.onPink,
                isEnabled: match.homeTeam != nil && match.awayTeam != nil
            ) {
                isAddingGoal = true
            }

            if match.isPlayed && !match.ourGoalsAllLogged {
                Text("\(match.loggedOurGoals) of our \(match.ourScore) goals have a scorer.")
                    .font(Theme.body(13))
                    .foregroundStyle(Theme.onPink)
                    .padding(12)
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .background(Theme.pink)
            }
        }
    }

    private func goalRow(_ event: MatchEvent) -> some View {
        HStack(spacing: 12) {
            Image(systemName: "soccerball")
                .font(.system(size: 17, weight: .black))
                .foregroundStyle(Theme.onDeep)
                .frame(width: 52, height: 56)
                .background(Theme.deep)

            VStack(alignment: .leading, spacing: 1) {
                Text(event.summary.uppercased())
                    .font(Theme.display(18))
                    .foregroundStyle(Theme.foreground)
                    .lineLimit(1)
                    .minimumScaleFactor(0.7)
                if let assistant = event.assistant {
                    BlockLabel(assistant.name, size: 10)
                }
            }

            Spacer(minLength: 6)

            IconBlock(
                systemImage: "xmark",
                fill: .clear,
                tint: Theme.subtle,
                label: "Delete goal by \(event.summary)"
            ) {
                remove(event)
            }
        }
        .frame(height: 56)
        .background(Theme.block)
    }

    private func remove(_ event: MatchEvent) {
        match.removeGoal(event, in: context)
    }

    private var notOurMatchBlock: some View {
        VStack(alignment: .leading, spacing: 6) {
            SectionTitle("Goals")
            Text("Not our match. Record the score only.")
                .font(Theme.body(14))
                .foregroundStyle(Theme.subtle)
                .padding(14)
                .frame(maxWidth: .infinity, alignment: .leading)
                .background(Theme.block)
        }
    }

    // MARK: Details

    private var detailsBlock: some View {
        VStack(alignment: .leading, spacing: 18) {
            SectionTitle("Details")

            VStack(alignment: .leading, spacing: 8) {
                BlockLabel("Status")
                HStack(spacing: 6) {
                    ForEach(MatchStatus.allCases, id: \.self) { status in
                        Button {
                            withAnimation(Theme.motion) {
                                match.status = status
                                if status != .played { isEditingScore = false }
                            }
                        } label: {
                            BlockLabel(
                                status.rawValue,
                                color: match.status == status ? Theme.onDeep : Theme.subtle,
                                size: 11
                            )
                            .frame(maxWidth: .infinity)
                            .frame(height: 44)
                            .background(match.status == status ? Theme.deep : Theme.block)
                        }
                        .buttonStyle(.plain)
                        .accessibilityAddTraits(match.status == status ? [.isSelected] : [])
                    }
                }
            }

            HStack {
                BlockLabel("Kick off")
                Spacer()
                DatePicker("", selection: $match.date)
                    .labelsHidden()
            }

            BlockField(label: "Venue", text: $match.venue, placeholder: "Pitch")

            HStack {
                BlockLabel("Round")
                Spacer()
                IconBlock(systemImage: "minus", label: "Previous round") {
                    match.matchday = max(1, match.matchday - 1)
                }
                Text("\(match.matchday)")
                    .font(Theme.numerals(28))
                    .foregroundStyle(Theme.foreground)
                    .frame(minWidth: 38)
                IconBlock(
                    systemImage: "plus",
                    fill: Theme.deep,
                    tint: Theme.onDeep,
                    label: "Next round"
                ) {
                    match.matchday += 1
                }
            }
        }
    }
}
