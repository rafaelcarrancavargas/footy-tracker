import { Router } from 'express'
import type { Pool } from 'pg'

export function createSnapshotRoutes(pool: Pool) {
  const router = Router()

  router.get('/snapshot', async (_req, res) => {
    const [seasons, teams, players, memberships, matches, events, selections, rsvps] = await Promise.all([
      pool.query(`select id, name, start_date as "startDate", is_current as "isCurrent",
                         bye_rounds as "byeRounds", leagueapps_id as "leagueAppsId", synced_at as "syncedAt",
                         our_team_id as "ourTeamId", players_on_field as "playersOnField",
                         minimum_women as "minimumWomen"
                    from seasons order by start_date desc`),
      pool.query(`select id, season_id as "seasonId", name, short_name as "shortName", color_hex as "colorHex",
                         points_adjustment as "pointsAdjustment",
                         case when official_points is null then null else json_build_object(
                           'played', official_played, 'won', official_won, 'drawn', official_drawn,
                           'lost', official_lost, 'goalsFor', official_goals_for,
                           'goalsAgainst', official_goals_against, 'points', official_points) end as official
                    from teams`),
      pool.query(`select id, name, positions, counts_toward_womens_minimum as "countsTowardWomensMinimum",
                         pin_hash is not null as claimed, is_admin as "isAdmin"
                    from players order by name`),
      pool.query(`select player_id as "playerId", season_id as "seasonId", is_sub as "isSub",
                         is_captain as "isCaptain" from memberships`),
      pool.query(`select id, season_id as "seasonId", played_at as date, matchday, venue, status, stage,
                         home_team_id as "homeTeamId", away_team_id as "awayTeamId",
                         home_score as "homeScore", away_score as "awayScore", note, formation,
                         penalties_home as "penaltiesHome", penalties_away as "penaltiesAway",
                         started_at as "startedAt", leagueapps_id as "leagueAppsId"
                    from matches order by played_at`),
      pool.query(`select id, match_id as "matchId", kind, minute, credited_to_home as "creditedToHome",
                         scorer_id as "scorerId", assistant_id as "assistantId"
                    from match_events order by id`),
      pool.query(`select match_id as "matchId", player_id as "playerId", role, slot from selections`),
      pool.query(`select match_id as "matchId", player_id as "playerId", status from rsvps`),
    ])

    res.json({
      exportedAt: new Date().toISOString(),
      seasons: seasons.rows, teams: teams.rows, players: players.rows,
      memberships: memberships.rows, matches: matches.rows, events: events.rows,
      selections: selections.rows, rsvps: rsvps.rows,
    })
  })

  return router
}
