# Footy Tracker

A web app my rec soccer teams use to follow their league, answer whether they can play, pick lineups and keep track of who scored.

<p>
  <img src="docs/games.png" width="300" alt="Games screen: last result, next fixture with RSVP, and the following week">
  <img src="docs/table.png" width="300" alt="League table with our club highlighted">
</p>

League tracker for Rafael's NYC Footy clubs: Pink Team (Sunday 11-a-side at Prospect Park Parade Grounds, through Fall 2026) and Tall Stoop Kids FC (Tuesday 7v7 indoor at Bedford Armory, from Winter 2027). Each season names its own club, format and captains.

## What it does

- Fixtures, the league table, and the squad across seven seasons
- Pulls the fixture list, every scoreline and the official table straight from NYC Footy at 1am after each game day (retried at noon if a result is missing), so none of it is typed by hand
- RSVP per match, and a starting eleven picked from whoever said they are in
- A live match console for logging goals and scorers as they happen

## How it works

### League sync

The league publishes everything on its LeagueApps site, so the server reads it there instead of anyone typing it in.

- **When.** At 1am New York time the server checks whether the current season had a game the day before, and syncs only if it did. At noon it looks again, but only if one of those games still has no result. If the server was down at a scheduled time, it catches up as soon as it starts. An admin can also start a sync from the app.
- **What it reads.** Three public pages: the calendar feed for fixtures and pitches, the schedule page for scores and cancellations, and the standings page for the official table. The site redirects until its cookies come back, so the reader carries them across redirects.
- **What it changes.** Fixtures, clubs and the table belong to the league and are updated from it. Lineups, RSVPs and goalscorers belong to the app and are kept. When the league's score and the logged goals disagree, the score wins: missing goals are added without a scorer for an admin to name, and extra ones are removed, unnamed ones first.
- **When it fails.** If the table or the results page cannot be read, the fixtures still sync and the error is logged. A failed run waits for the next scheduled one.

### Pin login

- Anyone can read everything without signing in.
- A player claims their own profile from the squad screen by choosing a four digit pin. Pins are stored only as bcrypt hashes.
- Five wrong pins on one profile within fifteen minutes lock that profile, not the site. A correct pin clears the count. Changing a pin requires the current one.
- Signing in returns a signed token (JWT). Roles are read from the database on every request rather than trusted from the token, so appointing or removing a captain takes effect at once.
- Captaincy belongs to a season, so a captain from one club cannot pick the lineup for the next.

## Roles

| | Can do |
|---|---|
| Anyone | Read everything |
| Player | RSVP, set their own positions, change their own pin |
| Captain | Set the starting eleven and the formation, answer for any player or sub |
| Admin | Start and end games, log and edit goals, add subs, appoint captains, set kit colors, sync with the league |

People claim their own profile from the squad screen with a four digit pin. Pins are bcrypt hashed and rate limited at five wrong tries per profile per fifteen minutes.

## Running it

Needs Node 22 and Postgres.

```bash
createdb pinkteam
npm run build
DATABASE_URL=postgres://localhost/pinkteam JWT_SECRET=dev npm start
```

An empty database creates its own schema and seeds itself on first boot. The server will not start without `JWT_SECRET`, since it signs every login.

The seed has past seasons and a squad with made-up names. The current season's fixtures come from the league on its first sync: claim the Rafael profile, which is the admin, then choose Refresh the table and results in settings.

For development, run the API and the web app separately. The API reads `server/.env`, so copy the example first:

```bash
cp server/.env.example server/.env
cd server && npm run dev     # :3002
cd web && npm run dev        # :5174, proxies /api to the API
```

## Tests

```bash
npm test
```

Runs Vitest on both sides. No database or network is needed.

- **Server:** the New York clock (time zones and daylight saving), the 1am check and noon retry and which day each one looks at, the sync summary, and the LeagueApps parsers against saved copies of real league pages in `server/test/fixtures`.
- **Web:** every formation's shape, carrying a lineup from one formation to another by role, and the model behind the screens: who counts as appearing, the bench, results home and away, the table and its tiebreaks, and how goals are labeled.

`npm run typecheck` checks both sides, tests included. GitHub Actions runs the type check, the build and the tests on every push and pull request.

## Layout

```
server/   Express + Postgres. Raw SQL, no ORM.
web/      React, Vite, Tailwind. The design is ported from the original iOS app.
PinkTeam/ The original SwiftUI app, kept for reference.
docs/     Screenshots for this README.
```
