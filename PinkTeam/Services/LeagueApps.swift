import Foundation

/// Reads the league's own pages. NYC Footy runs on LeagueApps, which publishes
/// the fixture list as JSON and the table as plain HTML, both without a login.
/// Individual scorelines are the one thing behind a session, so they stay ours
/// to enter.
enum LeagueApps {
    static let host = "https://nycfooty.leagueapps.com"
    /// Prospect Park Parade Grounds. Our league has never been anywhere else.
    static let ourVenueID = 146593

    // MARK: Shapes

    /// One season of the league, as listed on the site.
    struct League: Sendable, Identifiable {
        let id: Int
        /// "Fall 2026", in the order this app names seasons.
        let seasonName: String
        /// The site's own slug, kept for when a season needs identifying by
        /// hand.
        let slug: String
    }

    struct Fixture: Sendable {
        let id: Int
        let date: Date
        let home: String
        let away: String
        let homeID: Int
        let awayID: Int
        /// "Soccer-11 (East Field)", the pitch within the venue.
        let pitch: String
        let stage: Stage
        /// The league's own aside: "#2 vs #3", "Rescheduled from 7/19".
        let note: String

        enum Stage: Sendable { case regular, semiFinal, final }
    }

    /// A published table row. Points already have any deduction applied, so
    /// there is nothing left to adjust.
    struct Standing: Sendable {
        let teamID: Int?
        let name: String
        let played: Int
        let won: Int
        let drawn: Int
        let lost: Int
        let goalsFor: Int
        let goalsAgainst: Int
        let points: Int
    }

    enum Failure: LocalizedError {
        case badResponse(Int)
        case unreadable(String)

        var errorDescription: String? {
            switch self {
            case .badResponse(let code): "The league answered with \(code)."
            case .unreadable(let what): "Could not read the \(what)."
            }
        }
    }

    // MARK: Fetching

    /// Every season of our Sunday league the site still lists, newest first.
    static func ourLeagues() async throws -> [League] {
        var found: [Int: League] = [:]
        for state in ["LIVE", "COMPLETED"] {
            let html = try await text("\(host)/leagues?state=\(state)&locationId=\(ourVenueID)")
            for league in parseLeagues(html) { found[league.id] = league }
        }
        return found.values.sorted { $0.id > $1.id }
    }

    static func fixtures(leagueID: Int, around year: Int) async throws -> [Fixture] {
        // The feed wants a window, and a season never leaves its own year.
        let url = "\(host)/calendar/json?origin=site&scope=program&baseEventId=\(leagueID)"
            + "&startsAfterDate=01/01/\(year)&startsBeforeDate=01/01/\(year + 1)"
        return parseFixtures(try await data(url))
    }

    static func standings(leagueID: Int) async throws -> [Standing] {
        parseStandings(try await text("\(host)/leagues/\(leagueID)/standings"))
    }

    private static func request(_ url: String) -> URLRequest {
        var request = URLRequest(url: URL(string: url)!)
        // Plain browser headers: we are reading the same public pages a phone
        // browser would, nothing more.
        request.setValue("Mozilla/5.0", forHTTPHeaderField: "User-Agent")
        request.timeoutInterval = 20
        return request
    }

    private static func data(_ url: String) async throws -> Data {
        let (data, response) = try await URLSession.shared.data(for: request(url))
        let code = (response as? HTTPURLResponse)?.statusCode ?? 0
        guard code == 200 else { throw Failure.badResponse(code) }
        return data
    }

    private static func text(_ url: String) async throws -> String {
        String(decoding: try await data(url), as: UTF8.self)
    }

    // MARK: Parsing
    //
    // Kept as plain functions over strings so they can be exercised on saved
    // pages without a network or a simulator.

    static func parseLeagues(_ html: String) -> [League] {
        var leagues: [Int: League] = [:]
        // /leagues/soccer/5087638-2026-fall--sundays--prospect-park-parade-ground--11v11-coed--p3
        let pattern = #"/leagues/[a-z()\-]+/(\d+)-(\d{4})-(spring|summer|fall|winter)([a-z0-9\-]*)"#
        for match in html.captures(of: pattern) {
            guard let id = Int(match[1]), let year = Int(match[2]) else { continue }
            // Sundays only. The club has never played another day.
            guard match[4].contains("sunday") else { continue }
            let season = match[3].prefix(1).uppercased() + match[3].dropFirst()
            leagues[id] = League(
                id: id,
                seasonName: "\(season) \(year)",
                slug: "\(match[2])-\(match[3])\(match[4])"
            )
        }
        return Array(leagues.values)
    }

    static func parseFixtures(_ json: Data) -> [Fixture] {
        guard let rows = try? JSONSerialization.jsonObject(with: json) as? [[String: Any]] else { return [] }

        let clock = DateFormatter()
        clock.dateFormat = "yyyy-MM-dd HH:mm:ss"
        clock.timeZone = TimeZone(identifier: "America/New_York")

        return rows.compactMap { row in
            guard row["entityType"] as? String == "game",
                  let id = row["id"] as? Int,
                  let start = row["start"] as? String,
                  let date = clock.date(from: start),
                  let home = row["team1Name"] as? String,
                  let away = row["team2Name"] as? String
            else { return nil }

            let stage: Fixture.Stage = switch (row["type"] as? String ?? "") {
            case "SEMIFINAL", "QUARTERFINAL": .semiFinal
            case "CHAMPIONSHIP", "FINAL": .final
            default: .regular
            }

            return Fixture(
                id: id,
                date: date,
                home: decode(home),
                away: decode(away),
                homeID: row["team1Id"] as? Int ?? 0,
                awayID: row["team2Id"] as? Int ?? 0,
                pitch: decode(row["sublocationName"] as? String ?? ""),
                stage: stage,
                note: decode(row["description"] as? String ?? "")
            )
        }
        .sorted { $0.date < $1.date }
    }

    static func parseStandings(_ html: String) -> [Standing] {
        // Columns are Team GP W L T PS PSA PSD PF +/-. Note the league orders
        // them W L T, and that PF already carries any forfeit deduction.
        var rows: [Standing] = []

        for row in html.captures(of: #"<tr[^>]*>(.*?)</tr>"#) {
            let inner = row[1]
            let cells = inner.captures(of: #"<t[dh][^>]*>(.*?)</t[dh]>"#).map { strip($0[1]) }
            guard cells.count >= 9 else { continue }

            // Points come through as "21.0", so every column parses as a
            // Double first. The header row simply fails to, and drops out.
            let numbers = cells[1...8].compactMap { cell -> Int? in
                guard let value = Double(cell), value.isFinite else { return nil }
                return Int(value)
            }
            guard numbers.count == 8 else { continue }

            let name = cells[0]
            guard !name.isEmpty else { continue }

            let teamID = inner.captures(of: #"/teams/(\d+)"#).first.flatMap { Int($0[1]) }

            rows.append(Standing(
                teamID: teamID,
                name: name,
                played: numbers[0],
                won: numbers[1],
                drawn: numbers[3],
                lost: numbers[2],
                goalsFor: numbers[4],
                goalsAgainst: numbers[5],
                points: numbers[7]
            ))
        }
        return rows
    }

    // MARK: Text

    /// Tags out, entities in, whitespace squeezed.
    private static func strip(_ html: String) -> String {
        decode(html.replacingOccurrences(of: #"<[^>]+>"#, with: " ", options: .regularExpression))
            .replacingOccurrences(of: #"\s+"#, with: " ", options: .regularExpression)
            .trimmingCharacters(in: .whitespacesAndNewlines)
    }

    /// The league's pages are entity encoded, and club names are full of
    /// apostrophes: "FA You Can&#39;t Messi With This".
    static func decode(_ text: String) -> String {
        var out = text
        for (entity, character) in [
            ("&amp;", "&"), ("&#39;", "'"), ("&apos;", "'"), ("&quot;", "\""),
            ("&rsquo;", "\u{2019}"), ("&lsquo;", "\u{2018}"), ("&nbsp;", " "),
            ("&lt;", "<"), ("&gt;", ">"), ("&#8217;", "\u{2019}"),
        ] {
            out = out.replacingOccurrences(of: entity, with: character)
        }
        // The league writes free text into notes, newlines and all.
        return out
            .replacingOccurrences(of: #"\s+"#, with: " ", options: .regularExpression)
            .trimmingCharacters(in: .whitespacesAndNewlines)
    }
}

private extension String {
    /// Every match of `pattern`, each as its capture groups by index, with
    /// index 0 the whole match. Written once so the parsers stay readable.
    func captures(of pattern: String) -> [[String]] {
        guard let regex = try? NSRegularExpression(pattern: pattern, options: [.dotMatchesLineSeparators, .caseInsensitive]) else {
            return []
        }
        let whole = NSRange(startIndex..., in: self)
        return regex.matches(in: self, range: whole).map { match in
            (0..<match.numberOfRanges).map { index in
                guard let range = Range(match.range(at: index), in: self) else { return "" }
                return String(self[range])
            }
        }
    }
}
