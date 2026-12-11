import Foundation
import SwiftData

/// Seeds every season from source. A fresh install comes back with the squad,
/// their positions and every result recorded so far.
enum SampleData {
    private static let venue = "Prospect Park Parade Grounds"

    // MARK: Squad

    /// The roster, with the positions each player can cover. People exist once
    /// and are named for each season they played.
    private static let squad: [(name: String, positions: String)] = [
        ("Dev", "DM,CM,AM"),
        ("Sam K", "AM,LW,ST,RW"),
        ("Jordan B", "CB,DM,CM"),
        ("Owen", "GK,LB,CB,RB"),
        ("Theo", "LB,CB,RB,DM"),
        ("Mateo", "DM,LM,CM,RM,AM,LW,ST,RW"),
        ("Felix", "LB,CB"),
        ("Marco", "GK"),
        ("Priya", "CB,RB,RM"),
        ("Kwame", "LB,CB,RB,DM,CM,AM"),
        ("Hannah", "LB,LM,LW"),
        ("Zoe", "CB"),
        ("Nadia", "LM,RM,AM,LW,ST,RW"),
        ("Rafael", "LB,CB,RB,DM,LM,CM,RM,AM,LW,ST,RW"),
        ("Ruth", "LB,RB,DM"),
        ("Tomas", "DM,LM,CM,RM,AM,LW,ST,RW"),
    ]

    /// Players who count toward the league's minimum of three women on the
    /// pitch. Editable per player on the player page.
    private static let countTowardWomensMinimum: Set<String> = [
        "Ruth", "Nadia", "Hannah", "Priya", "Zoe",
    ]

    // MARK: Season plans

    private struct Fixture {
        let round: Int
        let month: Int
        let day: Int
        let hour: Int
        let minute: Int
        let home: String
        let away: String
        let homeScore: Int
        let awayScore: Int
        /// Our scorers, where we know them. Opposition goals stay anonymous.
        var goals: [(scorer: String, assist: String?)] = []
        var stage: MatchStage = .regular
        /// Whatever the league noted against the match.
        var note: String = ""
        var penalties: (home: Int, away: Int)? = nil
    }

    private struct SeasonPlan {
        let name: String
        let isCurrent: Bool
        var year: Int = 2026
        let leagueByeRounds: Set<Int>
        /// Points docked by the league. One per forfeit: -1 with notice,
        /// -2 without.
        var deductions: [String: Int] = [:]
        let clubs: [(name: String, mark: String, color: String)]
        let fixtures: [Fixture]
    }

    /// Summer 2026. Ten weeks, week 5 a league wide bye, and munchies4 played
    /// twice in week 9.
    private static let summer2026 = SeasonPlan(
        name: "Summer 2026",
        isCurrent: false,
        leagueByeRounds: [5],
        clubs: [
            ("Pink Team", "PNK", "2E7D32"),
            ("Blood, Sweat, and Beers", "BSB", Theme.ourClubColorHex),
            ("Golazo", "GOL", "7B1E3A"),
            ("FA Orange Julius", "FOJ", "FBC02D"),
            ("FA You Can't Messi With This", "FYC", "FFFFFF"),
            ("Nouhi FC", "NOU", "17151A"),
            ("munchies4", "MU4", "1E88E5"),
        ],
        fixtures: [
            // Week 1, 21 June
            Fixture(round: 1, month: 6, day: 21, hour: 14, minute: 0, home: "Blood, Sweat, and Beers", away: "Golazo", homeScore: 1, awayScore: 1),
            Fixture(round: 1, month: 6, day: 21, hour: 15, minute: 0, home: "FA You Can't Messi With This", away: "FA Orange Julius", homeScore: 5, awayScore: 0),
            Fixture(round: 1, month: 6, day: 21, hour: 16, minute: 0, home: "Nouhi FC", away: "Pink Team", homeScore: 3, awayScore: 0),
            // Week 2, 28 June
            Fixture(round: 2, month: 6, day: 28, hour: 12, minute: 0, home: "FA Orange Julius", away: "Nouhi FC", homeScore: 2, awayScore: 0),
            Fixture(round: 2, month: 6, day: 28, hour: 13, minute: 0, home: "Pink Team", away: "munchies4", homeScore: 0, awayScore: 5),
            Fixture(round: 2, month: 6, day: 28, hour: 14, minute: 0, home: "FA You Can't Messi With This", away: "Blood, Sweat, and Beers", homeScore: 1, awayScore: 7),
            // Week 3, 5 July
            Fixture(round: 3, month: 7, day: 5, hour: 12, minute: 0, home: "FA Orange Julius", away: "Blood, Sweat, and Beers", homeScore: 1, awayScore: 4),
            Fixture(round: 3, month: 7, day: 5, hour: 13, minute: 0, home: "munchies4", away: "FA You Can't Messi With This", homeScore: 2, awayScore: 0),
            Fixture(round: 3, month: 7, day: 5, hour: 14, minute: 0, home: "Golazo", away: "Nouhi FC", homeScore: 5, awayScore: 0),
            // Week 4, 12 July
            Fixture(round: 4, month: 7, day: 12, hour: 12, minute: 0, home: "Nouhi FC", away: "FA You Can't Messi With This", homeScore: 0, awayScore: 3),
            Fixture(round: 4, month: 7, day: 12, hour: 13, minute: 0, home: "Blood, Sweat, and Beers", away: "munchies4", homeScore: 0, awayScore: 1),
            Fixture(round: 4, month: 7, day: 12, hour: 14, minute: 0, home: "Pink Team", away: "Golazo", homeScore: 0, awayScore: 4),
            // Week 5, 19 July: league wide bye, no fixtures.
            // Week 6, 26 July
            Fixture(round: 6, month: 7, day: 26, hour: 12, minute: 0, home: "Pink Team", away: "FA Orange Julius", homeScore: 1, awayScore: 1),
            Fixture(round: 6, month: 7, day: 26, hour: 13, minute: 0, home: "Nouhi FC", away: "Blood, Sweat, and Beers", homeScore: 0, awayScore: 2),
            Fixture(round: 6, month: 7, day: 26, hour: 14, minute: 0, home: "munchies4", away: "Golazo", homeScore: 3, awayScore: 1),
            // Week 7, 2 August
            Fixture(round: 7, month: 8, day: 2, hour: 12, minute: 0, home: "FA Orange Julius", away: "munchies4", homeScore: 1, awayScore: 2),
            Fixture(round: 7, month: 8, day: 2, hour: 13, minute: 0, home: "Golazo", away: "FA You Can't Messi With This", homeScore: 4, awayScore: 2),
            Fixture(round: 7, month: 8, day: 2, hour: 14, minute: 0, home: "Blood, Sweat, and Beers", away: "Pink Team", homeScore: 2, awayScore: 0),
            // Week 8, 9 August
            Fixture(round: 8, month: 8, day: 9, hour: 12, minute: 0, home: "Golazo", away: "Blood, Sweat, and Beers", homeScore: 1, awayScore: 0),
            Fixture(round: 8, month: 8, day: 9, hour: 13, minute: 0, home: "Nouhi FC", away: "Pink Team", homeScore: 2, awayScore: 1),
            Fixture(round: 8, month: 8, day: 9, hour: 14, minute: 0, home: "FA You Can't Messi With This", away: "FA Orange Julius", homeScore: 4, awayScore: 3),
            // Week 9, 16 August
            Fixture(round: 9, month: 8, day: 16, hour: 12, minute: 0, home: "Blood, Sweat, and Beers", away: "FA You Can't Messi With This", homeScore: 1, awayScore: 1),
            Fixture(round: 9, month: 8, day: 16, hour: 13, minute: 0, home: "munchies4", away: "Pink Team", homeScore: 4, awayScore: 0),
            Fixture(round: 9, month: 8, day: 16, hour: 14, minute: 0, home: "Golazo", away: "munchies4", homeScore: 1, awayScore: 2),
            Fixture(round: 9, month: 8, day: 16, hour: 15, minute: 0, home: "Nouhi FC", away: "FA Orange Julius", homeScore: 1, awayScore: 1),
            // Week 10, 23 August
            Fixture(
                round: 10, month: 8, day: 23, hour: 12, minute: 0,
                home: "FA You Can't Messi With This", away: "Pink Team",
                homeScore: 3, awayScore: 2,
                goals: [("Sam K", "Nadia"), ("Hannah", "Nadia")]
            ),
            Fixture(round: 10, month: 8, day: 23, hour: 13, minute: 0, home: "FA Orange Julius", away: "Golazo", homeScore: 1, awayScore: 4),
            Fixture(round: 10, month: 8, day: 23, hour: 14, minute: 0, home: "munchies4", away: "Nouhi FC", homeScore: 2, awayScore: 1),
            // Week 11, 30 August: playoffs, top four.
            Fixture(round: 11, month: 8, day: 30, hour: 12, minute: 0, home: "Blood, Sweat, and Beers", away: "Golazo", homeScore: 0, awayScore: 0, stage: .semiFinal, note: "#2 v #3", penalties: (6, 7)),
            Fixture(round: 11, month: 8, day: 30, hour: 13, minute: 0, home: "FA You Can't Messi With This", away: "munchies4", homeScore: 0, awayScore: 2, stage: .semiFinal, note: "#1 v #4"),
            Fixture(round: 11, month: 8, day: 30, hour: 14, minute: 0, home: "Golazo", away: "munchies4", homeScore: 1, awayScore: 5, stage: .final),
        ]
    )

    /// Fall 2026. Round 1 played 13 September; Pink Team and munchies5 had byes.
    private static let fall2026 = SeasonPlan(
        name: "Fall 2026",
        isCurrent: true,
        leagueByeRounds: [],
        clubs: [
            ("Pink Team", "PNK", Theme.ourClubColorHex),
            ("Blood, Sweat, and Beers", "BSB", "17151A"),
            ("Silver Foxes", "SFX", "A2A2AD"),
            ("Golazo", "GOL", "A2D2F5"),
            ("West hamstring", "WHM", "7B1E3A"),
            ("FA Can't Change the Pass", "FCP", "1E63D6"),
            ("FA The Miyama Sutra", "FMS", "2E9E4F"),
            ("munchies5", "MU5", "FB8C00"),
            ("You Can't Messi With This", "YCM", "8E24AA"),
            ("Saka Potatoes", "SAK", "FF0D82"),
        ],
        fixtures: [
            Fixture(round: 1, month: 9, day: 13, hour: 16, minute: 0, home: "FA Can't Change the Pass", away: "FA The Miyama Sutra", homeScore: 0, awayScore: 0),
            Fixture(round: 1, month: 9, day: 13, hour: 16, minute: 50, home: "Golazo", away: "West hamstring", homeScore: 1, awayScore: 1),
            Fixture(round: 1, month: 9, day: 13, hour: 17, minute: 40, home: "Blood, Sweat, and Beers", away: "Saka Potatoes", homeScore: 5, awayScore: 0),
            Fixture(round: 1, month: 9, day: 13, hour: 18, minute: 20, home: "You Can't Messi With This", away: "Silver Foxes", homeScore: 2, awayScore: 6),
        ]
    )


    /// Spring 2026. Thirteen weeks: league byes in weeks 4 and 10, playoffs in
    /// week 13. Pink Team did not make the top four.
    private static let spring2026 = SeasonPlan(
        name: "Spring 2026",
        isCurrent: false,
        leagueByeRounds: [4, 10],
        deductions: [
            "Silver Foxes": -1,   // week 3, with notice
            "Nouhi FC": -5,       // week 7 without notice, week 9 with, week 12 without
        ],
        clubs: [
            ("Pink Team", "PNK", Theme.ourClubColorHex),
            ("Downstate FC", "DOW", "1565C0"),
            ("Snerricanes", "SNE", "00838F"),
            ("Silver Foxes", "SFX", "A2A2AD"),
            ("Golazo", "GOL", "7B1E3A"),
            ("Pollitos Plus", "POL", "FDD835"),
            ("munchies3", "MU3", "6A1B9A"),
            ("Nouhi FC", "NOU", "17151A"),
            ("Bayern Munchies", "BAY", "C62828"),
            ("FA You'll Never Wambach Alone", "YNW", "2E7D32"),
        ],
        fixtures: [
            // Week 1, 22 March
            Fixture(round: 1, month: 3, day: 22, hour: 15, minute: 0, home: "Snerricanes", away: "Downstate FC", homeScore: 1, awayScore: 0),
            Fixture(round: 1, month: 3, day: 22, hour: 16, minute: 0, home: "Pink Team", away: "Silver Foxes", homeScore: 0, awayScore: 5),
            Fixture(round: 1, month: 3, day: 22, hour: 17, minute: 0, home: "Pollitos Plus", away: "Golazo", homeScore: 0, awayScore: 1),
            Fixture(round: 1, month: 3, day: 22, hour: 18, minute: 0, home: "Nouhi FC", away: "munchies3", homeScore: 0, awayScore: 3),
            // Week 2, 29 March
            Fixture(round: 2, month: 3, day: 29, hour: 15, minute: 0, home: "Snerricanes", away: "Silver Foxes", homeScore: 2, awayScore: 0),
            Fixture(round: 2, month: 3, day: 29, hour: 16, minute: 0, home: "Pink Team", away: "Nouhi FC", homeScore: 2, awayScore: 0),
            Fixture(round: 2, month: 3, day: 29, hour: 17, minute: 0, home: "Bayern Munchies", away: "Golazo", homeScore: 0, awayScore: 4),
            Fixture(round: 2, month: 3, day: 29, hour: 18, minute: 0, home: "FA You'll Never Wambach Alone", away: "munchies3", homeScore: 2, awayScore: 0),
            // Week 3, 5 April
            Fixture(round: 3, month: 4, day: 5, hour: 16, minute: 0, home: "munchies3", away: "Pink Team", homeScore: 1, awayScore: 1),
            Fixture(round: 3, month: 4, day: 5, hour: 16, minute: 50, home: "Golazo", away: "FA You'll Never Wambach Alone", homeScore: 3, awayScore: 1),
            Fixture(round: 3, month: 4, day: 5, hour: 17, minute: 40, home: "Silver Foxes", away: "Bayern Munchies", homeScore: 0, awayScore: 3, note: "-1 Silver Foxes forfeit"),
            Fixture(round: 3, month: 4, day: 5, hour: 18, minute: 30, home: "Nouhi FC", away: "Pollitos Plus", homeScore: 2, awayScore: 3),
            // Week 4, 12 April: league wide bye, no fixtures.
            // Week 5, 19 April
            Fixture(round: 5, month: 4, day: 19, hour: 16, minute: 0, home: "Bayern Munchies", away: "Pollitos Plus", homeScore: 0, awayScore: 4),
            Fixture(round: 5, month: 4, day: 19, hour: 16, minute: 55, home: "Silver Foxes", away: "munchies3", homeScore: 0, awayScore: 1),
            Fixture(round: 5, month: 4, day: 19, hour: 17, minute: 50, home: "Snerricanes", away: "Nouhi FC", homeScore: 6, awayScore: 0),
            Fixture(round: 5, month: 4, day: 19, hour: 18, minute: 45, home: "Downstate FC", away: "Golazo", homeScore: 1, awayScore: 4),
            // Week 6, 26 April
            Fixture(round: 6, month: 4, day: 26, hour: 16, minute: 0, home: "Snerricanes", away: "Bayern Munchies", homeScore: 3, awayScore: 0),
            Fixture(round: 6, month: 4, day: 26, hour: 16, minute: 55, home: "Silver Foxes", away: "FA You'll Never Wambach Alone", homeScore: 3, awayScore: 1),
            Fixture(round: 6, month: 4, day: 26, hour: 17, minute: 50, home: "Pollitos Plus", away: "Downstate FC", homeScore: 4, awayScore: 0),
            Fixture(round: 6, month: 4, day: 26, hour: 18, minute: 45, home: "Golazo", away: "Pink Team", homeScore: 3, awayScore: 0),
            // Week 7, 3 May
            Fixture(round: 7, month: 5, day: 3, hour: 16, minute: 0, home: "Pollitos Plus", away: "FA You'll Never Wambach Alone", homeScore: 4, awayScore: 0),
            Fixture(round: 7, month: 5, day: 3, hour: 17, minute: 0, home: "Nouhi FC", away: "Bayern Munchies", homeScore: 0, awayScore: 3, note: "-2 Nouhi FC forfeit"),
            Fixture(round: 7, month: 5, day: 3, hour: 18, minute: 0, home: "Downstate FC", away: "Pink Team", homeScore: 3, awayScore: 1),
            Fixture(round: 7, month: 5, day: 3, hour: 19, minute: 0, home: "munchies3", away: "Snerricanes", homeScore: 3, awayScore: 1),
            // Week 8, 10 May
            Fixture(round: 8, month: 5, day: 10, hour: 16, minute: 0, home: "FA You'll Never Wambach Alone", away: "Pink Team", homeScore: 0, awayScore: 3),
            Fixture(round: 8, month: 5, day: 10, hour: 17, minute: 0, home: "munchies3", away: "Downstate FC", homeScore: 3, awayScore: 1),
            Fixture(round: 8, month: 5, day: 10, hour: 18, minute: 0, home: "Nouhi FC", away: "Golazo", homeScore: 0, awayScore: 3),
            Fixture(round: 8, month: 5, day: 10, hour: 19, minute: 0, home: "Pollitos Plus", away: "Silver Foxes", homeScore: 1, awayScore: 4),
            // Week 9, 17 May
            Fixture(round: 9, month: 5, day: 17, hour: 16, minute: 0, home: "Snerricanes", away: "FA You'll Never Wambach Alone", homeScore: 0, awayScore: 2),
            Fixture(round: 9, month: 5, day: 17, hour: 17, minute: 0, home: "Golazo", away: "munchies3", homeScore: 2, awayScore: 1),
            Fixture(round: 9, month: 5, day: 17, hour: 18, minute: 0, home: "Downstate FC", away: "Bayern Munchies", homeScore: 0, awayScore: 3),
            Fixture(round: 9, month: 5, day: 17, hour: 19, minute: 0, home: "Silver Foxes", away: "Nouhi FC", homeScore: 3, awayScore: 0, note: "-1 Nouhi FC forfeit"),
            // Week 10, 24 May: no games, Memorial Day weekend.
            // Week 11, 31 May
            Fixture(round: 11, month: 5, day: 31, hour: 16, minute: 0, home: "FA You'll Never Wambach Alone", away: "Downstate FC", homeScore: 2, awayScore: 4),
            Fixture(round: 11, month: 5, day: 31, hour: 17, minute: 0, home: "Snerricanes", away: "Pollitos Plus", homeScore: 3, awayScore: 4),
            Fixture(round: 11, month: 5, day: 31, hour: 18, minute: 0, home: "Golazo", away: "Silver Foxes", homeScore: 1, awayScore: 1),
            Fixture(round: 11, month: 5, day: 31, hour: 19, minute: 0, home: "Bayern Munchies", away: "Pink Team", homeScore: 0, awayScore: 2),
            // Week 12, 7 June
            Fixture(round: 12, month: 6, day: 7, hour: 16, minute: 0, home: "FA You'll Never Wambach Alone", away: "Bayern Munchies", homeScore: 4, awayScore: 1),
            Fixture(round: 12, month: 6, day: 7, hour: 17, minute: 0, home: "Pink Team", away: "Snerricanes", homeScore: 1, awayScore: 3),
            Fixture(round: 12, month: 6, day: 7, hour: 18, minute: 0, home: "munchies3", away: "Pollitos Plus", homeScore: 5, awayScore: 2),
            Fixture(round: 12, month: 6, day: 7, hour: 19, minute: 0, home: "Downstate FC", away: "Nouhi FC", homeScore: 3, awayScore: 0, note: "-2 Nouhi FC forfeit"),
            // Week 13, 14 June: playoffs, top four.
            Fixture(round: 13, month: 6, day: 14, hour: 16, minute: 0, home: "munchies3", away: "Snerricanes", homeScore: 2, awayScore: 1, stage: .semiFinal, note: "#2 v #3"),
            Fixture(round: 13, month: 6, day: 14, hour: 17, minute: 0, home: "Golazo", away: "Pollitos Plus", homeScore: 1, awayScore: 1, stage: .semiFinal, penalties: (5, 4)),
            Fixture(round: 13, month: 6, day: 14, hour: 18, minute: 0, home: "munchies3", away: "Golazo", homeScore: 1, awayScore: 1, stage: .final, penalties: (3, 2)),
        ]
    )


    /// Fall 2025. Seven clubs, eleven weeks, playoffs in week 11. Pink Team
    /// won it: 0-0 with Silver Foxes, 4-2 on penalties.
    private static let fall2025 = SeasonPlan(
        name: "Fall 2025",
        isCurrent: false,
        year: 2025,
        leagueByeRounds: [],
        deductions: [
            "Don't Messi With Us FC": -3,   // week 6 without notice, week 9 with
        ],
        clubs: [
            ("Pink Team", "PNK", Theme.ourClubColorHex),
            ("Silver Foxes", "SFX", "A2A2AD"),
            ("Amigos FC", "AMI", "00897B"),
            ("Gradient Descent", "GRD", "5E35B1"),
            ("FA French Connection", "FFC", "1E88E5"),
            ("FA The Honeybees", "HON", "FDD835"),
            ("Don't Messi With Us FC", "DMW", "D84315"),
        ],
        fixtures: [
            // Week 1, 7 September
            Fixture(round: 1, month: 9, day: 7, hour: 14, minute: 0, home: "Amigos FC", away: "Don't Messi With Us FC", homeScore: 6, awayScore: 0),
            Fixture(round: 1, month: 9, day: 7, hour: 15, minute: 0, home: "FA The Honeybees", away: "FA French Connection", homeScore: 0, awayScore: 4),
            // Week 2, 14 September
            Fixture(round: 2, month: 9, day: 14, hour: 16, minute: 0, home: "FA French Connection", away: "Silver Foxes", homeScore: 1, awayScore: 7),
            Fixture(round: 2, month: 9, day: 14, hour: 17, minute: 0, home: "Pink Team", away: "Gradient Descent", homeScore: 2, awayScore: 0),
            // Week 3, 21 September
            Fixture(round: 3, month: 9, day: 21, hour: 12, minute: 0, home: "Pink Team", away: "Silver Foxes", homeScore: 2, awayScore: 2),
            Fixture(round: 3, month: 9, day: 21, hour: 13, minute: 0, home: "Don't Messi With Us FC", away: "Gradient Descent", homeScore: 0, awayScore: 2),
            Fixture(round: 3, month: 9, day: 21, hour: 14, minute: 0, home: "FA The Honeybees", away: "Amigos FC", homeScore: 1, awayScore: 4),
            // Week 4, 28 September
            Fixture(round: 4, month: 9, day: 28, hour: 12, minute: 0, home: "Gradient Descent", away: "FA French Connection", homeScore: 3, awayScore: 1),
            Fixture(round: 4, month: 9, day: 28, hour: 13, minute: 0, home: "FA The Honeybees", away: "Don't Messi With Us FC", homeScore: 0, awayScore: 2),
            Fixture(round: 4, month: 9, day: 28, hour: 14, minute: 0, home: "Amigos FC", away: "Silver Foxes", homeScore: 3, awayScore: 2),
            // Week 5, 5 October
            Fixture(round: 5, month: 10, day: 5, hour: 12, minute: 0, home: "Silver Foxes", away: "Gradient Descent", homeScore: 2, awayScore: 1),
            Fixture(round: 5, month: 10, day: 5, hour: 13, minute: 0, home: "Pink Team", away: "Amigos FC", homeScore: 3, awayScore: 2),
            Fixture(round: 5, month: 10, day: 5, hour: 14, minute: 0, home: "FA French Connection", away: "FA The Honeybees", homeScore: 5, awayScore: 1),
            // Week 6, 12 October
            Fixture(round: 6, month: 10, day: 12, hour: 12, minute: 0, home: "FA French Connection", away: "Don't Messi With Us FC", homeScore: 3, awayScore: 0, note: "-2 Don't Messi With Us FC forfeit"),
            Fixture(round: 6, month: 10, day: 12, hour: 13, minute: 0, home: "Gradient Descent", away: "Amigos FC", homeScore: 4, awayScore: 1),
            Fixture(round: 6, month: 10, day: 12, hour: 14, minute: 0, home: "FA The Honeybees", away: "Pink Team", homeScore: 4, awayScore: 3),
            // Week 7, 19 October
            Fixture(round: 7, month: 10, day: 19, hour: 12, minute: 0, home: "Pink Team", away: "Don't Messi With Us FC", homeScore: 5, awayScore: 1),
            Fixture(round: 7, month: 10, day: 19, hour: 12, minute: 55, home: "Silver Foxes", away: "FA The Honeybees", homeScore: 5, awayScore: 3),
            Fixture(round: 7, month: 10, day: 19, hour: 13, minute: 50, home: "Amigos FC", away: "FA French Connection", homeScore: 0, awayScore: 2),
            // Week 8, 26 October
            Fixture(round: 8, month: 10, day: 26, hour: 12, minute: 0, home: "Gradient Descent", away: "FA The Honeybees", homeScore: 3, awayScore: 0),
            Fixture(round: 8, month: 10, day: 26, hour: 13, minute: 0, home: "FA French Connection", away: "Pink Team", homeScore: 3, awayScore: 5),
            Fixture(round: 8, month: 10, day: 26, hour: 14, minute: 0, home: "Don't Messi With Us FC", away: "Silver Foxes", homeScore: 0, awayScore: 5),
            // Week 9, 2 November
            Fixture(round: 9, month: 11, day: 2, hour: 12, minute: 0, home: "Don't Messi With Us FC", away: "Amigos FC", homeScore: 0, awayScore: 3, note: "-1 Don't Messi With Us FC forfeit"),
            Fixture(round: 9, month: 11, day: 2, hour: 13, minute: 0, home: "Silver Foxes", away: "FA French Connection", homeScore: 3, awayScore: 2),
            Fixture(round: 9, month: 11, day: 2, hour: 14, minute: 0, home: "Gradient Descent", away: "Pink Team", homeScore: 0, awayScore: 3),
            // Week 10, 9 November
            Fixture(round: 10, month: 11, day: 9, hour: 12, minute: 0, home: "Amigos FC", away: "FA The Honeybees", homeScore: 2, awayScore: 0),
            Fixture(round: 10, month: 11, day: 9, hour: 13, minute: 0, home: "Pink Team", away: "Silver Foxes", homeScore: 0, awayScore: 3),
            Fixture(round: 10, month: 11, day: 9, hour: 14, minute: 0, home: "Don't Messi With Us FC", away: "Gradient Descent", homeScore: 1, awayScore: 6),
            // Week 11, 16 November: playoffs, top four.
            Fixture(round: 11, month: 11, day: 16, hour: 12, minute: 0, home: "Pink Team", away: "Amigos FC", homeScore: 5, awayScore: 3, stage: .semiFinal, note: "#2 v #3"),
            Fixture(round: 11, month: 11, day: 16, hour: 13, minute: 0, home: "Silver Foxes", away: "Gradient Descent", homeScore: 6, awayScore: 0, stage: .semiFinal, note: "#1 v #4"),
            Fixture(round: 11, month: 11, day: 16, hour: 14, minute: 0, home: "Pink Team", away: "Silver Foxes", homeScore: 0, awayScore: 0, stage: .final, penalties: (4, 2)),
        ]
    )


    /// Summer 2025. Four clubs, nine weeks, a top three playoff: the league
    /// winner sat out the semifinal and went straight to the championship.
    private static let summer2025 = SeasonPlan(
        name: "Summer 2025",
        isCurrent: false,
        year: 2025,
        leagueByeRounds: [],
        deductions: [
            "FA The Goal Standard": -2,   // week 2, without notice
            "FA Sidekicks (n)": -2,       // week 2, without notice
        ],
        clubs: [
            ("Pink Team", "PNK", Theme.ourClubColorHex),
            ("Pacific Penguins FC", "PAC", "0277BD"),
            ("FA The Goal Standard", "TGS", "EF6C00"),
            ("FA Sidekicks (n)", "SID", "558B2F"),
        ],
        fixtures: [
            // Week 1, 29 June
            Fixture(round: 1, month: 6, day: 29, hour: 12, minute: 0, home: "Pacific Penguins FC", away: "Pink Team", homeScore: 1, awayScore: 2),
            Fixture(round: 1, month: 6, day: 29, hour: 13, minute: 0, home: "FA The Goal Standard", away: "FA Sidekicks (n)", homeScore: 2, awayScore: 0),
            // Week 2, 6 July
            Fixture(round: 2, month: 7, day: 6, hour: 12, minute: 0, home: "Pink Team", away: "FA The Goal Standard", homeScore: 3, awayScore: 0, note: "-2 FA The Goal Standard forfeit"),
            Fixture(round: 2, month: 7, day: 6, hour: 13, minute: 0, home: "FA Sidekicks (n)", away: "Pacific Penguins FC", homeScore: 0, awayScore: 3, note: "-2 FA Sidekicks (n) forfeit"),
            // Week 3, 13 July
            Fixture(round: 3, month: 7, day: 13, hour: 12, minute: 0, home: "Pacific Penguins FC", away: "FA The Goal Standard", homeScore: 0, awayScore: 0),
            Fixture(round: 3, month: 7, day: 13, hour: 13, minute: 0, home: "FA Sidekicks (n)", away: "Pink Team", homeScore: 4, awayScore: 1),
            // Week 4, 20 July
            Fixture(round: 4, month: 7, day: 20, hour: 12, minute: 0, home: "Pink Team", away: "Pacific Penguins FC", homeScore: 0, awayScore: 2),
            Fixture(round: 4, month: 7, day: 20, hour: 13, minute: 0, home: "FA The Goal Standard", away: "FA Sidekicks (n)", homeScore: 3, awayScore: 2),
            // Week 5, 27 July
            Fixture(round: 5, month: 7, day: 27, hour: 12, minute: 0, home: "Pink Team", away: "FA The Goal Standard", homeScore: 3, awayScore: 0),
            Fixture(round: 5, month: 7, day: 27, hour: 13, minute: 0, home: "Pacific Penguins FC", away: "FA Sidekicks (n)", homeScore: 0, awayScore: 0),
            // Week 6, 3 August
            Fixture(round: 6, month: 8, day: 3, hour: 12, minute: 0, home: "FA Sidekicks (n)", away: "Pink Team", homeScore: 4, awayScore: 3),
            Fixture(round: 6, month: 8, day: 3, hour: 13, minute: 0, home: "FA The Goal Standard", away: "Pacific Penguins FC", homeScore: 0, awayScore: 3),
            // Week 7, 10 August
            Fixture(round: 7, month: 8, day: 10, hour: 12, minute: 0, home: "FA Sidekicks (n)", away: "FA The Goal Standard", homeScore: 0, awayScore: 1),
            Fixture(round: 7, month: 8, day: 10, hour: 13, minute: 0, home: "Pacific Penguins FC", away: "Pink Team", homeScore: 1, awayScore: 0),
            // Week 8, 17 August
            Fixture(round: 8, month: 8, day: 17, hour: 12, minute: 0, home: "FA Sidekicks (n)", away: "Pacific Penguins FC", homeScore: 0, awayScore: 3),
            Fixture(round: 8, month: 8, day: 17, hour: 13, minute: 0, home: "FA The Goal Standard", away: "Pink Team", homeScore: 2, awayScore: 3),
            // Week 9, 24 August: playoffs, top three.
            Fixture(round: 9, month: 8, day: 24, hour: 12, minute: 0, home: "Pink Team", away: "FA The Goal Standard", homeScore: 0, awayScore: 3, stage: .semiFinal, note: "#2 v #3"),
            Fixture(round: 9, month: 8, day: 24, hour: 13, minute: 0, home: "Pacific Penguins FC", away: "FA The Goal Standard", homeScore: 1, awayScore: 2, stage: .final, note: "#1 v winner of the semifinal"),
        ]
    )


    /// Spring 2025. Seven clubs, eleven weeks, league wide bye in week 8,
    /// playoffs in week 11. Silver Foxes took it.
    private static let spring2025 = SeasonPlan(
        name: "Spring 2025",
        isCurrent: false,
        year: 2025,
        leagueByeRounds: [8],
        deductions: [
            "FA Murphy's Flaws": -1,           // week 3, with notice
            "FA Petr Cech Yourself (n)": -3,   // week 9 without notice, week 10 with
            "Silver Foxes": -1,                // week 10, with notice
        ],
        clubs: [
            ("Pink Team", "PNK", Theme.ourClubColorHex),
            ("4-2-3-W", "423", "283593"),
            ("Silver Foxes", "SFX", "A2A2AD"),
            ("Placeholders", "PLH", "00838F"),
            ("FCA NYC", "FCA", "AD1457"),
            ("FA Murphy's Flaws", "MUR", "2E7D32"),
            ("FA Petr Cech Yourself (n)", "PCY", "EF6C00"),
        ],
        fixtures: [
            // Week 1, 6 April
            Fixture(round: 1, month: 4, day: 6, hour: 16, minute: 0, home: "4-2-3-W", away: "FCA NYC", homeScore: 2, awayScore: 1),
            Fixture(round: 1, month: 4, day: 6, hour: 17, minute: 0, home: "FA Murphy's Flaws", away: "FA Petr Cech Yourself (n)", homeScore: 0, awayScore: 1),
            Fixture(round: 1, month: 4, day: 6, hour: 18, minute: 0, home: "Pink Team", away: "Placeholders", homeScore: 1, awayScore: 3),
            // Week 2, 13 April
            Fixture(round: 2, month: 4, day: 13, hour: 18, minute: 0, home: "4-2-3-W", away: "Pink Team", homeScore: 2, awayScore: 1),
            Fixture(round: 2, month: 4, day: 13, hour: 18, minute: 50, home: "FCA NYC", away: "Silver Foxes", homeScore: 3, awayScore: 4),
            // Week 3, 20 April
            Fixture(round: 3, month: 4, day: 20, hour: 16, minute: 0, home: "FA Petr Cech Yourself (n)", away: "Silver Foxes", homeScore: 2, awayScore: 4),
            Fixture(round: 3, month: 4, day: 20, hour: 17, minute: 0, home: "Placeholders", away: "FA Murphy's Flaws", homeScore: 3, awayScore: 0, note: "-1 FA Murphy's Flaws forfeit"),
            Fixture(round: 3, month: 4, day: 20, hour: 18, minute: 0, home: "Pink Team", away: "4-2-3-W", homeScore: 2, awayScore: 1),
            // Week 4, 27 April
            Fixture(round: 4, month: 4, day: 27, hour: 16, minute: 30, home: "Placeholders", away: "4-2-3-W", homeScore: 1, awayScore: 4),
            Fixture(round: 4, month: 4, day: 27, hour: 17, minute: 30, home: "Silver Foxes", away: "Pink Team", homeScore: 0, awayScore: 0),
            Fixture(round: 4, month: 4, day: 27, hour: 18, minute: 30, home: "FCA NYC", away: "FA Murphy's Flaws", homeScore: 2, awayScore: 4),
            // Week 5, 4 May
            Fixture(round: 5, month: 5, day: 4, hour: 16, minute: 30, home: "FA Murphy's Flaws", away: "Pink Team", homeScore: 5, awayScore: 1),
            Fixture(round: 5, month: 5, day: 4, hour: 17, minute: 30, home: "FA Petr Cech Yourself (n)", away: "FCA NYC", homeScore: 1, awayScore: 2),
            Fixture(round: 5, month: 5, day: 4, hour: 18, minute: 30, home: "4-2-3-W", away: "Silver Foxes", homeScore: 0, awayScore: 3),
            // Week 6, 11 May
            Fixture(round: 6, month: 5, day: 11, hour: 16, minute: 30, home: "Silver Foxes", away: "FA Murphy's Flaws", homeScore: 6, awayScore: 2),
            Fixture(round: 6, month: 5, day: 11, hour: 17, minute: 30, home: "Pink Team", away: "FA Petr Cech Yourself (n)", homeScore: 4, awayScore: 3),
            Fixture(round: 6, month: 5, day: 11, hour: 18, minute: 30, home: "Placeholders", away: "FCA NYC", homeScore: 1, awayScore: 4),
            // Week 7, 18 May
            Fixture(round: 7, month: 5, day: 18, hour: 16, minute: 30, home: "Silver Foxes", away: "FCA NYC", homeScore: 1, awayScore: 4),
            Fixture(round: 7, month: 5, day: 18, hour: 17, minute: 30, home: "FA Murphy's Flaws", away: "4-2-3-W", homeScore: 0, awayScore: 2),
            Fixture(round: 7, month: 5, day: 18, hour: 18, minute: 30, home: "FA Petr Cech Yourself (n)", away: "Placeholders", homeScore: 1, awayScore: 5),
            // Week 8, 25 May: no games, Memorial Day weekend.
            // Week 9, 1 June
            Fixture(round: 9, month: 6, day: 1, hour: 16, minute: 15, home: "4-2-3-W", away: "FA Petr Cech Yourself (n)", homeScore: 3, awayScore: 0, note: "-2 FA Petr Cech Yourself (n) forfeit"),
            Fixture(round: 9, month: 6, day: 1, hour: 17, minute: 15, home: "FCA NYC", away: "Pink Team", homeScore: 5, awayScore: 0),
            Fixture(round: 9, month: 6, day: 1, hour: 18, minute: 15, home: "Placeholders", away: "Silver Foxes", homeScore: 1, awayScore: 4),
            Fixture(round: 9, month: 6, day: 1, hour: 19, minute: 15, home: "FA Murphy's Flaws", away: "Placeholders", homeScore: 2, awayScore: 4),
            // Week 10, 8 June
            Fixture(round: 10, month: 6, day: 8, hour: 16, minute: 15, home: "Pink Team", away: "Placeholders", homeScore: 2, awayScore: 4),
            Fixture(round: 10, month: 6, day: 8, hour: 17, minute: 15, home: "FCA NYC", away: "4-2-3-W", homeScore: 0, awayScore: 3),
            Fixture(round: 10, month: 6, day: 8, hour: 18, minute: 15, home: "FA Murphy's Flaws", away: "FA Petr Cech Yourself (n)", homeScore: 3, awayScore: 0, note: "-1 FA Petr Cech Yourself (n) forfeit"),
            Fixture(round: 10, month: 6, day: 8, hour: 19, minute: 15, home: "Silver Foxes", away: "FA Petr Cech Yourself (n)", homeScore: 0, awayScore: 3, note: "-1 Silver Foxes forfeit"),
            // Week 11, 15 June: playoffs, top four.
            Fixture(round: 11, month: 6, day: 15, hour: 17, minute: 0, home: "4-2-3-W", away: "FCA NYC", homeScore: 0, awayScore: 0, stage: .semiFinal, note: "#1 v #4 · FCA NYC win on penalties"),
            Fixture(round: 11, month: 6, day: 15, hour: 18, minute: 0, home: "Silver Foxes", away: "Placeholders", homeScore: 2, awayScore: 0, stage: .semiFinal, note: "#2 v #3"),
            Fixture(round: 11, month: 6, day: 15, hour: 19, minute: 0, home: "Silver Foxes", away: "FCA NYC", homeScore: 3, awayScore: 1, stage: .final, note: "Winner of semifinal 1 v winner of semifinal 2"),
        ]
    )


    /// Fall 2024. Five clubs, ten weeks, a top three playoff. The earliest
    /// season on record.
    private static let fall2024 = SeasonPlan(
        name: "Fall 2024",
        isCurrent: false,
        year: 2024,
        leagueByeRounds: [],
        clubs: [
            ("Pink Team", "PNK", Theme.ourClubColorHex),
            ("Placeholders", "PLH", "00838F"),
            ("FA Old Dog New Hat Tricks", "ODN", "4527A0"),
            ("FA Smells Like Ream Spirit", "REA", "C62828"),
            ("FA Pass it to Mewis", "MEW", "F9A825"),
        ],
        fixtures: [
            // Week 1, 22 September
            Fixture(round: 1, month: 9, day: 22, hour: 12, minute: 0, home: "Pink Team", away: "Placeholders", homeScore: 0, awayScore: 1),
            Fixture(round: 1, month: 9, day: 22, hour: 13, minute: 0, home: "FA Old Dog New Hat Tricks", away: "FA Pass it to Mewis", homeScore: 1, awayScore: 1),
            // Week 2, 29 September
            Fixture(round: 2, month: 9, day: 29, hour: 12, minute: 0, home: "Placeholders", away: "FA Smells Like Ream Spirit", homeScore: 4, awayScore: 0),
            Fixture(round: 2, month: 9, day: 29, hour: 13, minute: 0, home: "FA Old Dog New Hat Tricks", away: "Pink Team", homeScore: 1, awayScore: 1),
            // Week 3, 6 October
            Fixture(round: 3, month: 10, day: 6, hour: 12, minute: 0, home: "Placeholders", away: "FA Old Dog New Hat Tricks", homeScore: 4, awayScore: 0),
            Fixture(round: 3, month: 10, day: 6, hour: 13, minute: 0, home: "FA Smells Like Ream Spirit", away: "FA Pass it to Mewis", homeScore: 3, awayScore: 2),
            Fixture(round: 3, month: 10, day: 6, hour: 14, minute: 0, home: "Pink Team", away: "FA Pass it to Mewis", homeScore: 6, awayScore: 1),
            // Week 4, 13 October
            Fixture(round: 4, month: 10, day: 13, hour: 12, minute: 0, home: "FA Old Dog New Hat Tricks", away: "FA Smells Like Ream Spirit", homeScore: 3, awayScore: 2),
            Fixture(round: 4, month: 10, day: 13, hour: 13, minute: 0, home: "FA Smells Like Ream Spirit", away: "Pink Team", homeScore: 2, awayScore: 2),
            Fixture(round: 4, month: 10, day: 13, hour: 14, minute: 0, home: "FA Pass it to Mewis", away: "Placeholders", homeScore: 1, awayScore: 1),
            // Week 5, 20 October
            Fixture(round: 5, month: 10, day: 20, hour: 12, minute: 0, home: "FA Pass it to Mewis", away: "FA Old Dog New Hat Tricks", homeScore: 2, awayScore: 3),
            Fixture(round: 5, month: 10, day: 20, hour: 13, minute: 0, home: "Placeholders", away: "Pink Team", homeScore: 2, awayScore: 0),
            // Week 6, 27 October
            Fixture(round: 6, month: 10, day: 27, hour: 12, minute: 0, home: "FA Smells Like Ream Spirit", away: "Placeholders", homeScore: 2, awayScore: 2),
            Fixture(round: 6, month: 10, day: 27, hour: 13, minute: 0, home: "Pink Team", away: "FA Old Dog New Hat Tricks", homeScore: 0, awayScore: 2),
            // Week 7, 3 November
            Fixture(round: 7, month: 11, day: 3, hour: 12, minute: 0, home: "FA Old Dog New Hat Tricks", away: "Placeholders", homeScore: 1, awayScore: 0),
            Fixture(round: 7, month: 11, day: 3, hour: 13, minute: 0, home: "FA Pass it to Mewis", away: "FA Smells Like Ream Spirit", homeScore: 2, awayScore: 2),
            // Week 8, 10 November
            Fixture(round: 8, month: 11, day: 10, hour: 12, minute: 0, home: "Pink Team", away: "FA Pass it to Mewis", homeScore: 3, awayScore: 2),
            Fixture(round: 8, month: 11, day: 10, hour: 13, minute: 0, home: "FA Smells Like Ream Spirit", away: "FA Old Dog New Hat Tricks", homeScore: 0, awayScore: 4),
            // Week 9, 17 November
            Fixture(round: 9, month: 11, day: 17, hour: 12, minute: 0, home: "Pink Team", away: "FA Smells Like Ream Spirit", homeScore: 2, awayScore: 2),
            Fixture(round: 9, month: 11, day: 17, hour: 13, minute: 0, home: "Placeholders", away: "FA Pass it to Mewis", homeScore: 3, awayScore: 0),
            // Week 10, 24 November: playoffs, top three.
            Fixture(round: 10, month: 11, day: 24, hour: 12, minute: 0, home: "FA Old Dog New Hat Tricks", away: "Pink Team", homeScore: 3, awayScore: 0, stage: .semiFinal, note: "#2 v #3"),
            Fixture(round: 10, month: 11, day: 24, hour: 13, minute: 0, home: "Placeholders", away: "FA Old Dog New Hat Tricks", homeScore: 0, awayScore: 0, stage: .final, note: "#1 v winner of the semifinal · FA Old Dog New Hat Tricks win on penalties"),
        ]
    )

    private static let plans = [fall2024, spring2025, summer2025, fall2025, spring2026, summer2026, fall2026]

    // MARK: Seeding

    /// Adds anything in source that the store does not already hold, and
    /// leaves everything else alone. Seasons, clubs and fixtures are matched by
    /// name, so new league data can be added without wiping what is there.
    static func seedMissing(in context: ModelContext) {
        var people: [String: Player] = [:]
        for player in (try? context.fetch(FetchDescriptor<Player>())) ?? [] {
            people[player.name] = player
        }
        for entry in squad where people[entry.name] == nil {
            let player = Player(
                name: entry.name,
                positions: entry.positions,
                countsTowardWomensMinimum: countTowardWomensMinimum.contains(entry.name)
            )
            context.insert(player)
            people[entry.name] = player
        }

        var seasons: [String: Season] = [:]
        for season in (try? context.fetch(FetchDescriptor<Season>())) ?? [] {
            seasons[season.name] = season
        }

        for plan in plans {
            seed(plan, into: seasons[plan.name], people: people, in: context)
        }

        try? context.save()
    }

    private static func seed(
        _ plan: SeasonPlan,
        into existing: Season?,
        people: [String: Player],
        in context: ModelContext
    ) {
        guard let first = plan.fixtures.first else { return }

        let season: Season
        if let existing {
            season = existing
        } else {
            season = Season(
                name: plan.name,
                startDate: kickoff(month: first.month, day: first.day, hour: first.hour, minute: first.minute, year: plan.year),
                isCurrent: plan.isCurrent
            )
            context.insert(season)
        }
        season.leagueByeRounds = season.leagueByeRounds.union(plan.leagueByeRounds)

        var clubs: [String: Team] = [:]
        for team in season.teams { clubs[team.name] = team }
        for club in plan.clubs where clubs[club.name] == nil {
            let team = Team(name: club.name, shortName: club.mark, colorHex: club.color)
            team.season = season
            context.insert(team)
            clubs[club.name] = team
        }
        for (name, deduction) in plan.deductions {
            clubs[name]?.pointsAdjustment = deduction
        }

        // Only the season being played has a roster on file; who turned out in
        // past seasons was never recorded.
        if plan.isCurrent {
            let named = Set(season.memberships.compactMap { $0.player?.name })
            for entry in squad {
                guard !named.contains(entry.name), let player = people[entry.name] else { continue }
                context.insert(Membership(player: player, season: season))
            }
        }

        // A fixture is the same fixture if it is the same round and the same
        // two clubs, however the score may since have been corrected.
        var present = Set<String>()
        for match in season.matches {
            present.insert("\(match.matchday)|\(match.homeTeam?.name ?? "")|\(match.awayTeam?.name ?? "")")
        }

        for fixture in plan.fixtures {
            let key = "\(fixture.round)|\(fixture.home)|\(fixture.away)"
            guard !present.contains(key) else { continue }

            let match = Match(
                date: kickoff(month: fixture.month, day: fixture.day, hour: fixture.hour, minute: fixture.minute, year: plan.year),
                matchday: fixture.round,
                venue: venue,
                homeTeam: clubs[fixture.home],
                awayTeam: clubs[fixture.away],
                status: .played,
                homeScore: fixture.homeScore,
                awayScore: fixture.awayScore
            )
            match.stage = fixture.stage
            match.note = fixture.note
            match.penaltiesHome = fixture.penalties?.home
            match.penaltiesAway = fixture.penalties?.away
            match.season = season
            context.insert(match)
            present.insert(key)

            let oursAtHome = clubs[fixture.home]?.isOurs == true
            for goal in fixture.goals {
                let event = MatchEvent(
                    kind: .goal,
                    minute: nil,
                    creditedToHome: oursAtHome,
                    scorer: people[goal.scorer],
                    assistant: goal.assist.flatMap { people[$0] }
                )
                event.match = match
                context.insert(event)
            }
        }
    }

    private static func kickoff(month: Int, day: Int, hour: Int, minute: Int, year: Int = 2026) -> Date {
        var components = DateComponents()
        components.year = year
        components.month = month
        components.day = day
        components.hour = hour
        components.minute = minute
        return Calendar.current.date(from: components) ?? .now
    }
}
