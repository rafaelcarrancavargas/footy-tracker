import { describe, expect, it } from 'vitest'
import { Store, fitted } from '../src/lib/model'
import type { GoalEvent, Match, Player, Snapshot, Team } from '../src/lib/types'

const team = (id: number, name: string, official: Team['official'] = null): Team => ({
  id, seasonId: 1, name, shortName: name.slice(0, 3), colorHex: 'FFF76B', pointsAdjustment: 0, official,
})

const match = (id: number, changes: Partial<Match>): Match => ({
  id, seasonId: 1, date: `2026-12-0${id}T01:30:00Z`, matchday: id, venue: '', status: 'played', stage: 'regular',
  homeTeamId: 1, awayTeamId: 2, homeScore: 0, awayScore: 0, note: '', formation: '',
  penaltiesHome: null, penaltiesAway: null, leagueAppsId: null, ...changes,
})

const player = (id: number, name: string): Player => ({ id, name, positions: [], countsTowardWomensMinimum: false })

function snapshot(changes: Partial<Snapshot> = {}): Snapshot {
  return {
    exportedAt: '2026-12-10T00:00:00Z',
    seasons: [{
      id: 1, name: 'Winter 2027', startDate: '2026-12-08', isCurrent: true, byeRounds: [], leagueAppsId: null,
      syncedAt: null, ourTeamId: 1, playersOnField: 7, minimumWomen: 2,
    }],
    teams: [team(1, 'Tall Stoop Kids FC'), team(2, 'Roster Czech FC'), team(3, 'BlackPink FC')],
    players: [player(1, 'Zed'), player(2, 'Amy'), player(3, 'Bo'), player(4, 'Cal'), player(5, 'Dee')],
    memberships: [
      { playerId: 1, seasonId: 1, isSub: false, isCaptain: true },
      { playerId: 2, seasonId: 1, isSub: false, isCaptain: false },
      { playerId: 3, seasonId: 1, isSub: false, isCaptain: false },
      { playerId: 4, seasonId: 1, isSub: true, isCaptain: false },
      { playerId: 5, seasonId: 1, isSub: true, isCaptain: false },
    ],
    matches: [match(1, { homeScore: 3, awayScore: 1 })],
    events: [],
    selections: [{ matchId: 1, playerId: 1, role: 'starting', slot: 0 }],
    rsvps: [
      { matchId: 1, playerId: 2, status: 'out' },
      { matchId: 1, playerId: 4, status: 'maybe' },
    ],
    ...changes,
  }
}

describe('who appeared', () => {
  const store = new Store(snapshot())
  const game = store.match(1)!

  it('counts starters, anyone who answered other than out, and squad members who never answered', () => {
    expect(store.roleIn(game, 1)).toBe('starting')
    expect(store.roleIn(game, 2)).toBeNull()
    expect(store.roleIn(game, 3)).toBe('bench')
    expect(store.roleIn(game, 4)).toBe('bench')
  })

  it('does not count a sub who never answered', () => {
    expect(store.roleIn(game, 5)).toBeNull()
  })

  it('lists the bench by name without starters or people who said out', () => {
    expect(store.bench(game).map((p) => p.name)).toEqual(['Bo', 'Cal'])
  })

  it('only counts played games toward appearances', () => {
    const later = new Store(snapshot({ matches: [match(1, {}), match(2, { status: 'scheduled' })] }))
    expect(later.appearances(3, later.currentSeason)).toBe(1)
    expect(later.appearances(2, later.currentSeason)).toBe(0)
  })
})

describe('results and the table', () => {
  it('reads a result from our side whether we were home or away', () => {
    const store = new Store(snapshot({
      matches: [
        match(1, { homeScore: 3, awayScore: 1 }),
        match(2, { homeTeamId: 2, awayTeamId: 1, homeScore: 2, awayScore: 0 }),
        match(3, { homeScore: 1, awayScore: 1 }),
        match(4, { status: 'scheduled' }),
      ],
    }))
    expect([1, 2, 3, 4].map((id) => store.ourResult(store.match(id)!))).toEqual(['W', 'L', 'D', null])
  })

  it('works the table out from regular season results, ignoring playoffs, with points adjustments', () => {
    const teams = [team(1, 'Tall Stoop Kids FC'), team(2, 'Roster Czech FC'), { ...team(3, 'BlackPink FC'), pointsAdjustment: -1 }]
    const store = new Store(snapshot({
      teams,
      matches: [
        match(1, { homeScore: 2, awayScore: 0 }),
        match(2, { homeTeamId: 3, awayTeamId: 2, homeScore: 1, awayScore: 1 }),
        match(3, { stage: 'final', homeTeamId: 2, awayTeamId: 1, homeScore: 5, awayScore: 0 }),
      ],
    }))
    const table = store.standings(store.currentSeason)
    expect(table.map((r) => [r.team.name, r.played, r.points, r.goalDifference])).toEqual([
      ['Tall Stoop Kids FC', 1, 3, 2],
      ['Roster Czech FC', 2, 1, -2],
      ['BlackPink FC', 1, 0, 0],
    ])
  })

  it('breaks a tie on points by goal difference, then goals scored, then name', () => {
    const official = (goalsFor: number, goalsAgainst: number) =>
      ({ played: 1, won: 1, drawn: 0, lost: 0, goalsFor, goalsAgainst, points: 3 })
    const store = new Store(snapshot({
      teams: [team(1, 'Zebras', official(6, 1)), team(2, 'Ants', official(7, 1)), team(3, 'Bees', official(3, 0))],
      matches: [],
    }))
    expect(store.standings(store.currentSeason).map((r) => r.team.name)).toEqual(['Ants', 'Zebras', 'Bees'])
    expect(store.hasOfficialTable(store.currentSeason)).toBe(true)
  })
})

describe('goals on the match screen', () => {
  const goal = (id: number, changes: Partial<GoalEvent>): GoalEvent => ({
    id, matchId: 2, kind: 'goal', minute: null, creditedToHome: false, scorerId: null, assistantId: null, ...changes,
  })
  const away = match(2, { homeTeamId: 2, awayTeamId: 1, homeScore: 1, awayScore: 3 })
  const store = new Store(snapshot({
    matches: [away],
    events: [
      goal(1, { scorerId: 3 }),
      goal(2, { kind: 'ownGoal' }),
      goal(3, {}),
      goal(4, { creditedToHome: true }),
    ],
  }))

  it('names our goals after the scorer, an own goal as such, and an unclaimed goal as unnamed', () => {
    expect(store.goalsIn(away).map((e) => store.goalLabel(e, away)))
      .toEqual(['Bo', 'Own goal', 'Unnamed', 'Roster Czech FC'])
  })

  it('tells our goals from theirs when we are the away side', () => {
    expect(store.goalsIn(away).map((e) => store.goalIsOurs(e, away))).toEqual([true, true, true, false])
  })

  it('describes a shootout from the winner, and nothing when there was none', () => {
    expect(store.shootout({ ...away, penaltiesHome: 3, penaltiesAway: 4 })).toBe('Tall Stoop Kids FC win 4-3 on penalties')
    expect(store.shootout(away)).toBeNull()
  })
})

describe('fitted', () => {
  it('keeps short names at full size and shrinks long ones down to a floor', () => {
    expect(fitted('Pink Team', 30)).toBe(30)
    expect(fitted('Meet Me At The Crossbar', 30)).toBe(22)
    expect(fitted('A club name long enough to hit the floor', 30)).toBe(18)
  })
})
