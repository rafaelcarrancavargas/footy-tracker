import Foundation
import SwiftData

/// Where a match sits in the season. Only regular season results count
/// toward the table; a semifinal is not worth three points.
enum MatchStage: String, Codable, CaseIterable {
    case regular
    case semiFinal
    case final

    var label: String {
        switch self {
        case .regular: "Regular season"
        case .semiFinal: "Semifinal"
        case .final: "Championship"
        }
    }

    var countsForTable: Bool { self == .regular }
}

enum MatchStatus: String, Codable, CaseIterable {
    case scheduled
    case played
    case cancelled
}

@Model
final class Match {
    var date: Date
    var matchday: Int
    var venue: String
    var statusRaw: String

    /// Source of truth for the result. Goal events are optional colour on top,
    /// so you can log a 4-3 on the drive home and fill in scorers later.
    var homeScore: Int
    var awayScore: Int

    /// Formation name, e.g. "4-4-2". Slot coordinates live in code.
    var formationRaw: String
    var stageRaw: String = MatchStage.regular.rawValue
    /// Anything the league recorded about the match: a forfeit, a shootout.
    var note: String = ""
    /// Penalty shootout score, when the match was level and went to kicks.
    var penaltiesHome: Int?
    var penaltiesAway: Int?

    /// The game's id on LeagueApps, so a rescheduled fixture is recognised
    /// as the same game rather than added twice.
    var leagueAppsID: Int?

    var season: Season?
    var homeTeam: Team?
    var awayTeam: Team?

    @Relationship(deleteRule: .cascade, inverse: \MatchEvent.match)
    var events: [MatchEvent] = []

    @Relationship(deleteRule: .cascade, inverse: \Selection.match)
    var selections: [Selection] = []

    init(
        date: Date,
        matchday: Int,
        venue: String = "",
        homeTeam: Team? = nil,
        awayTeam: Team? = nil,
        status: MatchStatus = .scheduled,
        homeScore: Int = 0,
        awayScore: Int = 0
    ) {
        self.date = date
        self.matchday = matchday
        self.venue = venue
        self.homeTeam = homeTeam
        self.awayTeam = awayTeam
        self.statusRaw = status.rawValue
        self.homeScore = homeScore
        self.awayScore = awayScore
        self.formationRaw = Formation.default.name
    }

    var status: MatchStatus {
        get { MatchStatus(rawValue: statusRaw) ?? .scheduled }
        set { statusRaw = newValue.rawValue }
    }

    var stage: MatchStage {
        get { MatchStage(rawValue: stageRaw) ?? .regular }
        set { stageRaw = newValue.rawValue }
    }

    /// Who went through, when the match was level and decided on kicks.
    var shootout: String? {
        guard let home = penaltiesHome, let away = penaltiesAway else { return nil }
        let winner = home > away ? homeTeam?.name : awayTeam?.name
        return "\(winner ?? "?") win \(max(home, away))-\(min(home, away)) on penalties"
    }

    var isPlayed: Bool { status == .played }

    var scoreline: String {
        isPlayed ? "\(homeScore) - \(awayScore)" : "vs"
    }

    var goals: [MatchEvent] {
        events.sorted { ($0.minute ?? 0) < ($1.minute ?? 0) }
    }

    /// Goals we logged a scorer for. Opposition goals are never logged, so
    /// only our own side is ever worth reconciling.
    var loggedOurGoals: Int {
        loggedGoals(creditedToHome: weAreHome)
    }

    func loggedGoals(creditedToHome: Bool) -> Int {
        events.filter { $0.creditedToHome == creditedToHome }.count
    }

    func score(creditedToHome: Bool) -> Int {
        creditedToHome ? homeScore : awayScore
    }

    /// Our goals still waiting for a name against them.
    var unattributedOurGoals: Int {
        max(0, ourScore - loggedOurGoals)
    }

    /// Records a goal and moves the score only if the scoreline does not
    /// already account for it.
    ///
    /// The decision is made here, before the event is inserted, because an
    /// inserted event would otherwise be counted against the score it is being
    /// compared to. Keeping this in the model means no caller can get the
    /// order wrong.
    @discardableResult
    func recordGoal(
        kind: MatchEventKind,
        minute: Int?,
        creditedToHome side: Bool,
        scorer: Player?,
        assistant: Player?,
        in context: ModelContext
    ) -> MatchEvent {
        let addsToScore = loggedGoals(creditedToHome: side) >= score(creditedToHome: side)

        let event = MatchEvent(
            kind: kind,
            minute: minute,
            creditedToHome: side,
            scorer: scorer,
            assistant: assistant
        )
        event.match = self
        context.insert(event)

        if addsToScore {
            if side { homeScore += 1 } else { awayScore += 1 }
        }
        status = .played
        return event
    }

    /// Removes a goal. Lowers the score only if every goal on that side had a
    /// name, in which case removing the name removes the goal.
    func removeGoal(_ event: MatchEvent, in context: ModelContext) {
        let side = event.creditedToHome
        let takesFromScore = loggedGoals(creditedToHome: side) >= score(creditedToHome: side)

        events.removeAll { $0.persistentModelID == event.persistentModelID }
        context.delete(event)

        if takesFromScore {
            if side {
                homeScore = max(0, homeScore - 1)
            } else {
                awayScore = max(0, awayScore - 1)
            }
        }
    }

    /// True when every one of our goals has a scorer against it.
    var ourGoalsAllLogged: Bool {
        !isOurMatch || loggedOurGoals == ourScore
    }
}

extension Match {
    /// True when our club is playing. Everything else on the card is a result
    /// we copy in to keep the table honest.
    var isOurMatch: Bool {
        homeTeam?.isOurs == true || awayTeam?.isOurs == true
    }

    var weAreHome: Bool { homeTeam?.isOurs == true }

    var ourTeam: Team? { weAreHome ? homeTeam : awayTeam }

    var opposition: Team? { weAreHome ? awayTeam : homeTeam }

    var ourScore: Int { weAreHome ? homeScore : awayScore }

    var oppositionScore: Int { weAreHome ? awayScore : homeScore }

    // MARK: Seen from any club
    //
    // The table lets you open a club we do not play for, so the same match has
    // to be readable from either side of it.

    func isHome(_ team: Team) -> Bool {
        homeTeam?.persistentModelID == team.persistentModelID
    }

    func opponent(of team: Team) -> Team? {
        isHome(team) ? awayTeam : homeTeam
    }

    func score(for team: Team) -> Int {
        isHome(team) ? homeScore : awayScore
    }

    func scoreAgainst(_ team: Team) -> Int {
        isHome(team) ? awayScore : homeScore
    }

    func result(for team: Team) -> MatchResult? {
        guard isPlayed else { return nil }
        let ours = score(for: team)
        let theirs = scoreAgainst(team)
        if ours > theirs { return .win }
        if ours < theirs { return .loss }
        return .draw
    }
}


extension Match {
    func isIn(_ season: Season) -> Bool {
        self.season?.persistentModelID == season.persistentModelID
    }

    /// Everyone eligible for this match: the season's squad plus its subs.
    var availableSquad: [Player] {
        season?.everyone ?? []
    }

    var formation: Formation {
        get { Formation.named(formationRaw) }
        set { formationRaw = newValue.name }
    }

    /// Slot index to player, for the slots that have been filled.
    var startingXI: [Int: Player] {
        var map: [Int: Player] = [:]
        for selection in selections where selection.role == .starting {
            if let player = selection.player { map[selection.slotIndex] = player }
        }
        return map
    }

    var benchPlayers: [Player] {
        selections
            .filter { $0.role == .bench }
            .sorted { $0.slotIndex < $1.slotIndex }
            .compactMap(\.player)
    }

    /// Everyone already picked, so the squad list can hide them.
    var selectedPlayerIDs: Set<PersistentIdentifier> {
        Set(selections.compactMap { $0.player?.persistentModelID })
    }

    var hasLineup: Bool {
        selections.contains { $0.player != nil }
    }
}


/// League rules that the app has to keep us honest about.
enum LeagueRules {
    /// At least three women must be on the pitch at all times.
    static let minimumWomen = 3
}

extension Match {
    var womenInStartingXI: Int {
        startingXI.values.filter(\.countsTowardWomensMinimum).count
    }

    var meetsWomensMinimum: Bool {
        womenInStartingXI >= LeagueRules.minimumWomen
    }
}
