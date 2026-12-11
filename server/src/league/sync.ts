import type { Pool } from 'pg'
import { weekStart } from './clock'
import { fixtures, key, ourLeagues, results, standings, type Fixture, type Result, type Standing } from './leagueapps'

export interface Report {
  season: string
  addedClubs: number
  addedFixtures: number
  movedFixtures: number
  tableRows: number
  results: number
  goals: number
}

interface TeamRow {
  id: number; name: string; leagueapps_id: number | null; color_hex: string
  official_played: number | null; official_won: number | null; official_drawn: number | null
  official_lost: number | null; official_goals_for: number | null; official_goals_against: number | null
}

interface MatchRow {
  id: number; played_at: Date; matchday: number; status: string
  home_team_id: number | null; away_team_id: number | null; leagueapps_id: number | null
}

const KITS = [
  'E53935', '1E88E5', '43A047', '8E24AA', 'FB8C00', '00897B', 'D81B60', '3949AB',
  '6D4C41', '212121', '00ACC1', '7CB342', 'F4511E', '5E35B1', 'C0CA33', '546E7A',
]

/// Picked from the club's name so a club keeps its color, skipping colors the season already uses.
export function kitFor(name: string, taken: Iterable<string>): string {
  const used = new Set([...taken].map((hex) => hex.toUpperCase()))
  const free = KITS.filter((hex) => !used.has(hex))
  const pool = free.length > 0 ? free : KITS
  let hash = 0
  for (const character of key(name)) hash = (hash * 31 + character.charCodeAt(0)) >>> 0
  return pool[hash % pool.length]
}

export function summary(report: Report): string {
  const parts: string[] = []
  if (report.addedClubs > 0) parts.push(`${report.addedClubs} club${report.addedClubs === 1 ? '' : 's'}`)
  if (report.addedFixtures > 0) parts.push(`${report.addedFixtures} fixture${report.addedFixtures === 1 ? '' : 's'}`)
  if (report.movedFixtures > 0) parts.push(`${report.movedFixtures} moved`)
  if (report.results > 0) parts.push(`${report.results} result${report.results === 1 ? '' : 's'}`)
  if (report.goals > 0) parts.push(`${report.goals} goal${report.goals === 1 ? '' : 's'} reconciled`)
  if (report.tableRows > 0) parts.push(`${report.tableRows} table rows`)
  return parts.length === 0 ? 'Already up to date' : parts.join(' · ')
}

/// Reads the league, then merges. Fixtures, clubs and the table are theirs; goalscorers and lineups stay ours.
export async function syncSeason(pool: Pool, seasonId: number): Promise<Report> {
  const season = (await pool.query(
    'select id, name, start_date, leagueapps_id from seasons where id = $1', [seasonId],
  )).rows[0]
  if (!season) throw new Error('No such season.')

  let leagueId: number | null = season.leagueapps_id
  if (leagueId === null) {
    const match = (await ourLeagues()).find((l) => l.seasonName.toLowerCase() === String(season.name).toLowerCase())
    if (!match) throw new Error(`The league does not list a ${season.name} Sunday season.`)
    leagueId = match.id
    await pool.query('update seasons set leagueapps_id = $1 where id = $2', [leagueId, seasonId])
  }

  const year = new Date(season.start_date).getUTCFullYear()
  const schedule = await fixtures(leagueId, year)
  const table = await standings(leagueId).catch((problem) => {
    console.error('league table could not be read:', problem instanceof Error ? problem.message : problem)
    return [] as Standing[]
  })
  const scores = await results(leagueId).catch((problem) => {
    console.error('league results could not be read:', problem instanceof Error ? problem.message : problem)
    return [] as Result[]
  })

  const report: Report = {
    season: season.name, addedClubs: 0, addedFixtures: 0, movedFixtures: 0, tableRows: 0, results: 0, goals: 0,
  }

  const clubs = await mergeClubs(pool, seasonId, schedule, report)
  await mergeFixtures(pool, seasonId, schedule, clubs, report)
  await mergeResults(pool, seasonId, scores, report)
  await mergeTable(pool, clubs, table, report)

  await pool.query('update seasons set synced_at = now() where id = $1', [seasonId])
  return report
}

async function teamsOf(pool: Pool, seasonId: number): Promise<TeamRow[]> {
  const { rows } = await pool.query(
    `select id, name, leagueapps_id, color_hex, official_played, official_won, official_drawn,
            official_lost, official_goals_for, official_goals_against
       from teams where season_id = $1`, [seasonId],
  )
  return rows
}

async function mergeClubs(pool: Pool, seasonId: number, schedule: Fixture[], report: Report): Promise<TeamRow[]> {
  let clubs = await teamsOf(pool, seasonId)

  const named = new Map<string, { name: string; id: number }>()
  for (const fixture of schedule) {
    if (fixture.home) named.set(key(fixture.home), { name: fixture.home, id: fixture.homeId })
    if (fixture.away) named.set(key(fixture.away), { name: fixture.away, id: fixture.awayId })
  }

  for (const [slug, club] of named) {
    const byId = club.id !== 0 ? clubs.find((t) => t.leagueapps_id === club.id) : undefined
    if (byId) continue

    const byName = clubs.find((t) => key(t.name) === slug)
    if (byName) {
      if (byName.leagueapps_id === null && club.id !== 0) {
        await pool.query('update teams set leagueapps_id = $1 where id = $2', [club.id, byName.id])
      }
      continue
    }

    const next = (await pool.query('select coalesce(max(id), 0) + 1 as id from teams')).rows[0].id
    const color = kitFor(club.name, clubs.map((t) => t.color_hex))
    await pool.query(
      `insert into teams (id, season_id, name, short_name, color_hex, leagueapps_id)
       values ($1, $2, $3, $4, $5, $6)`,
      [next, seasonId, club.name, club.name.slice(0, 3).toUpperCase(), color, club.id === 0 ? null : club.id],
    )
    clubs.push({
      id: next, name: club.name, leagueapps_id: club.id === 0 ? null : club.id, color_hex: color,
      official_played: null, official_won: null, official_drawn: null, official_lost: null,
      official_goals_for: null, official_goals_against: null,
    })
    report.addedClubs += 1
  }

  clubs = await teamsOf(pool, seasonId)
  await pool.query(
    `update seasons s set our_team_id = t.id
       from teams t
      where s.id = $1 and s.our_team_id is null
        and t.season_id = s.id and t.leagueapps_id = s.our_leagueapps_team_id`,
    [seasonId],
  )
  return clubs
}

/// Rounds are weeks counted from the opening day, which is how the league numbers its byes.
function rounds(schedule: Fixture[]): (date: Date) => number {
  const opening = schedule[0]?.date
  if (!opening) return () => 1
  const first = weekStart(opening)
  return (date: Date) => Math.max(1, Math.round((weekStart(date) - first) / (7 * 86_400_000)) + 1)
}

async function mergeFixtures(
  pool: Pool, seasonId: number, schedule: Fixture[], clubs: TeamRow[], report: Report,
): Promise<void> {
  if (schedule.length === 0) return
  const round = rounds(schedule)
  const { rows: matches } = await pool.query<MatchRow>(
    `select id, played_at, matchday, status, home_team_id, away_team_id, leagueapps_id
       from matches where season_id = $1`, [seasonId],
  )

  const club = (name: string, id: number) =>
    clubs.find((t) => (id !== 0 && t.leagueapps_id === id)) ?? clubs.find((t) => key(t.name) === key(name))

  for (const fixture of schedule) {
    const home = club(fixture.home, fixture.homeId)
    const away = club(fixture.away, fixture.awayId)
    if (!home || !away) continue

    const existing = matches.find((m) => m.leagueapps_id === fixture.id)
      ?? matches.find((m) => m.leagueapps_id === null
        && m.home_team_id === home.id && m.away_team_id === away.id
        && weekStart(new Date(m.played_at)) === weekStart(fixture.date))

    // Everything the league owns. The score, the status and anything logged against the match are left alone.
    if (existing) {
      if (new Date(existing.played_at).getTime() !== fixture.date.getTime()) report.movedFixtures += 1
      await pool.query(
        `update matches set leagueapps_id = $1, played_at = $2, matchday = $3, stage = $4,
                venue = case when $5 = '' then venue else $5 end,
                note = case when $6 = '' then note else $6 end
          where id = $7`,
        [fixture.id, fixture.date, round(fixture.date), fixture.stage, fixture.pitch, fixture.note, existing.id],
      )
      continue
    }

    const next = (await pool.query('select coalesce(max(id), 0) + 1 as id from matches')).rows[0].id
    await pool.query(
      `insert into matches (id, season_id, played_at, matchday, venue, stage, home_team_id, away_team_id, note, leagueapps_id)
       values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
      [next, seasonId, fixture.date, round(fixture.date), fixture.pitch, fixture.stage,
       home.id, away.id, fixture.note, fixture.id],
    )
    report.addedFixtures += 1
  }
}

/// The league's scoreline is the record, and our logged goals are made to add up to it.
async function mergeResults(pool: Pool, seasonId: number, scores: Result[], report: Report): Promise<void> {
  const byId = new Map(scores.map((r) => [r.id, r]))
  const { rows } = await pool.query(
    `select m.id, m.leagueapps_id, m.status, m.home_score, m.away_score, h.leagueapps_id as home_club,
            s.our_team_id in (m.home_team_id, m.away_team_id) as ours
       from matches m
       join seasons s on s.id = m.season_id
       left join teams h on h.id = m.home_team_id
      where m.season_id = $1 and m.leagueapps_id is not null`,
    [seasonId],
  )

  for (const match of rows) {
    const result = byId.get(match.leagueapps_id)
    if (!result) continue

    if (result.cancelled) {
      if (match.status === 'cancelled' || match.status === 'played') continue
      await pool.query(`update matches set status = 'cancelled' where id = $1`, [match.id])
      report.results += 1
      continue
    }
    if (result.homeScore === null || result.awayScore === null) continue

    const flipped = result.homeTeamId !== null && match.home_club !== null && result.homeTeamId !== match.home_club
    const [home, away] = flipped ? [result.awayScore, result.homeScore] : [result.homeScore, result.awayScore]
    if (match.ours) report.goals += await reconcileGoals(pool, match.id, home, away)
    if (match.status === 'played' && match.home_score === home && match.away_score === away) continue

    await pool.query(
      `update matches set home_score = $1, away_score = $2, status = 'played' where id = $3`,
      [home, away, match.id],
    )
    report.results += 1
  }
}

/// Missing goals are added without a scorer; extras go unnamed first, then newest first.
async function reconcileGoals(pool: Pool, matchId: number, home: number, away: number): Promise<number> {
  let changed = 0
  for (const [side, target] of [[true, home], [false, away]] as const) {
    const { rows } = await pool.query(
      `select id from match_events where match_id = $1 and credited_to_home = $2
        order by (scorer_id is null and kind = 'goal') desc, created_at desc, id desc`,
      [matchId, side],
    )
    if (rows.length > target) {
      await pool.query('delete from match_events where id = any($1)', [rows.slice(0, rows.length - target).map((r) => r.id)])
    }
    for (let i = rows.length; i < target; i++) {
      await pool.query(`insert into match_events (match_id, kind, credited_to_home) values ($1, 'goal', $2)`, [matchId, side])
    }
    changed += Math.abs(rows.length - target)
  }
  return changed
}

async function mergeTable(pool: Pool, clubs: TeamRow[], table: Standing[], report: Report): Promise<void> {
  for (const row of table) {
    const club = clubs.find((t) => (row.teamId !== null && t.leagueapps_id === row.teamId))
      ?? clubs.find((t) => t.leagueapps_id === null && key(t.name) === key(row.name))
    if (!club) continue

    await pool.query(
      `update teams set leagueapps_id = coalesce(leagueapps_id, $1),
              official_played = $2, official_won = $3, official_drawn = $4, official_lost = $5,
              official_goals_for = $6, official_goals_against = $7, official_points = $8
        where id = $9`,
      [row.teamId, row.played, row.won, row.drawn, row.lost,
       row.goalsFor, row.goalsAgainst, row.points, club.id],
    )
    report.tableRows += 1
  }
}
