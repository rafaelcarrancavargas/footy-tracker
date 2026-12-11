# Footy Tracker

A web app my rec soccer teams use to follow their league, say whether they can play, pick lineups and keep track of who scored.

<img src="docs/screens.png" alt="The games list, a starting lineup on the pitch, and the league table">

## What it does

- Pulls fixtures, scores and the official table from the league's site after every game day, so nothing is typed by hand
- RSVPs for each game, and a lineup picked from whoever is in, counted against the league's women minimum
- A live console for logging goals and assists as they happen
- Several seasons and clubs, each with its own format and captains

## How it works

**League sync.** At 1am New York time after a game day, the server reads the league's public LeagueApps pages for fixtures, scores and the table, and tries again at noon if a result is still missing. League data is updated from the source; lineups, RSVPs and scorers stay as the team entered them.

**Sign in.** Players claim their profile with a four digit pin, stored as a bcrypt hash and locked after five wrong tries in fifteen minutes. Roles (player, captain, admin) are checked against the database on every request.

## Running it

Needs Node 22 and Postgres.

```bash
createdb pinkteam
npm run build
DATABASE_URL=postgres://localhost/pinkteam JWT_SECRET=dev npm start
```

The first boot creates the schema and seeds past seasons with made-up players. To load the current season, claim the Rafael profile (the admin) and choose Refresh the table and results in settings.

For development, copy `server/.env.example` to `server/.env`, then run `npm run dev` in `server/` (port 3002) and in `web/` (port 5174).

## Tests

`npm test` runs Vitest on both sides with no database or network: the time zone and retry logic, the league page parsers against saved copies of real pages, lineup formations, and the table. CI runs the type check, build and tests on every push.

## Layout

```
server/   Express + Postgres. Raw SQL, no ORM.
web/      React, Vite, Tailwind.
PinkTeam/ The original SwiftUI app, kept for reference.
```
