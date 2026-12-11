import Foundation
import SwiftData

enum MatchEventKind: String, Codable, CaseIterable {
    case goal
    case ownGoal

    var label: String {
        switch self {
        case .goal: "Goal"
        case .ownGoal: "Own goal"
        }
    }
}

/// One goal. `creditedToHome` says which side the goal counts for, which is
/// what makes own goals work without a second model.
@Model
final class MatchEvent {
    var kindRaw: String
    var minute: Int?
    var creditedToHome: Bool

    var match: Match?
    var scorer: Player?
    var assistant: Player?

    init(
        kind: MatchEventKind = .goal,
        minute: Int? = nil,
        creditedToHome: Bool,
        scorer: Player? = nil,
        assistant: Player? = nil
    ) {
        self.kindRaw = kind.rawValue
        self.minute = minute
        self.creditedToHome = creditedToHome
        self.scorer = scorer
        self.assistant = assistant
    }

    var kind: MatchEventKind {
        get { MatchEventKind(rawValue: kindRaw) ?? .goal }
        set { kindRaw = newValue.rawValue }
    }

    var summary: String {
        guard let name = scorer?.name else {
            return kind == .ownGoal ? "Own goal" : "Unnamed"
        }
        return kind == .ownGoal ? "\(name) (OG)" : name
    }
}
