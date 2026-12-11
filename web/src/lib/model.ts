import type { GoalEvent, Match, Player, Result, Season, Snapshot, StandingsRow, Team } from './types'

export function countsForTable(match: Match): boolean {
  return match.stage === 'regular'
}

export function stageLabel(stage: Match['stage']): string {
  return stage === 'semiFinal' ? 'Semifinal' : stage === 'final' ? 'Championship' : 'Regular season'
}

/// Stands in for SwiftUI's minimumScaleFactor: long club names shrink rather than clip.
export function fitted(name: string, base: number, room = 17, floor = 0.6): number {
  const over = name.length / room
  return Math.round(Math.max(base * floor, over > 1 ? base / over : base))
}

export function luma(hex: string): number {
  const h = hex.replace('#', '')
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255)
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

export function isLight(hex: string): boolean {
  return luma(hex) > 0.72
}

/// A near white kit vanishes on paper and a near black one vanishes in the dark,
/// so both ends get an edge.
export function needsOutline(hex: string): boolean {
  const value = luma(hex)
  return value > 0.72 || value < 0.12
}

/// A bullet is large enough that only a near black kit needs an edge, and only against the dark.
export function isNearBlack(hex: string): boolean {
  return luma(hex) < 0.12
}

export class Store {
  constructor(private snap: Snapshot) {}

  get seasons(): Season[] {
    return [...this.snap.seasons].sort((a, b) => b.startDate.localeCompare(a.startDate))
  }

  get currentSeason(): Season {
    return this.seasons.find((s) => s.isCurrent) ?? this.seasons[0]
  }

  team(id: number | null): Team | undefined {
    return id === null ? undefined : this.snap.teams.find((t) => t.id === id)
  }

  player(id: number | null) {
    return id === null ? undefined : this.snap.players.find((p) => p.id === id)
  }

  teams(season: Season): Team[] {
    return this.snap.teams.filter((t) => t.seasonId === season.id)
  }

  /// Which club is ours is a property of the season, so past seasons keep the club they were played for.
  isOurs(team: Team | undefined): boolean {
    return !!team && this.season(team.seasonId)?.ourTeamId === team.id
  }

  ourTeam(season: Season): Team | undefined {
    return season.ourTeamId === null ? undefined : this.team(season.ourTeamId)
  }

  isCaptain(playerId: number | undefined, season: Season | undefined): boolean {
    if (playerId === undefined || !season) return false
    return this.snap.memberships.some((m) => m.playerId === playerId && m.seasonId === season.id && m.isCaptain)
  }

  matches(season: Season): Match[] {
    return this.snap.matches
      .filter((m) => m.seasonId === season.id)
      .sort((a, b) => a.date.localeCompare(b.date))
  }

  isOurMatch(m: Match): boolean {
    return this.isOurs(this.team(m.homeTeamId)) || this.isOurs(this.team(m.awayTeamId))
  }

  weAreHome(m: Match): boolean {
    return this.isOurs(this.team(m.homeTeamId))
  }

  opposition(m: Match): Team | undefined {
    return this.weAreHome(m) ? this.team(m.awayTeamId) : this.team(m.homeTeamId)
  }

  ourScore(m: Match): number {
    return this.weAreHome(m) ? m.homeScore : m.awayScore
  }

  oppositionScore(m: Match): number {
    return this.weAreHome(m) ? m.awayScore : m.homeScore
  }

  ourResult(m: Match): Result | null {
    if (m.status !== 'played' || !this.isOurMatch(m)) return null
    const [us, them] = [this.ourScore(m), this.oppositionScore(m)]
    return us > them ? 'W' : us < them ? 'L' : 'D'
  }

  shootout(m: Match): string | null {
    if (m.penaltiesHome === null || m.penaltiesAway === null) return null
    const winner = m.penaltiesHome > m.penaltiesAway ? this.team(m.homeTeamId) : this.team(m.awayTeamId)
    const [hi, lo] = [Math.max(m.penaltiesHome, m.penaltiesAway), Math.min(m.penaltiesHome, m.penaltiesAway)]
    return `${winner?.name ?? '?'} win ${hi}-${lo} on penalties`
  }

  /// Weeks the league scheduled, byes included, so a blank round still shows.
  rounds(season: Season): number[] {
    const played = new Set(this.matches(season).map((m) => m.matchday))
    season.byeRounds.forEach((r) => played.add(r))
    return [...played].sort((a, b) => a - b)
  }

  roster(season: Season) {
    return this.membersOf(season, false)
  }

  subs(season: Season) {
    return this.membersOf(season, true)
  }

  private membersOf(season: Season, sub: boolean) {
    const ids = this.snap.memberships
      .filter((m) => m.seasonId === season.id && m.isSub === sub)
      .map((m) => m.playerId)
    return this.snap.players.filter((p) => ids.includes(p.id)).sort((a, b) => a.name.localeCompare(b.name))
  }

  /// People on file who are not named in this season, so a returning sub is one tap.
  notIn(season: Season): Player[] {
    const here = new Set(this.snap.memberships.filter((m) => m.seasonId === season.id).map((m) => m.playerId))
    return this.snap.players.filter((p) => !here.has(p.id)).sort((a, b) => a.name.localeCompare(b.name))
  }

  seasonsFor(playerId: number): Season[] {
    const ids = this.snap.memberships.filter((m) => m.playerId === playerId).map((m) => m.seasonId)
    return this.seasons.filter((s) => ids.includes(s.id)).reverse()
  }

  goals(playerId: number, season: Season): number {
    const ids = new Set(this.matches(season).map((m) => m.id))
    return this.snap.events.filter((e) => e.scorerId === playerId && e.kind === 'goal' && ids.has(e.matchId)).length
  }

  assists(playerId: number, season: Season): number {
    const ids = new Set(this.matches(season).map((m) => m.id))
    return this.snap.events.filter((e) => e.assistantId === playerId && ids.has(e.matchId)).length
  }

  /// The bench counts: turning up is an appearance, whether or not the captain started you.
  roleIn(match: Match, playerId: number): 'starting' | 'bench' | null {
    const picked = this.snap.selections.find((s) => s.matchId === match.id && s.playerId === playerId)
    if (picked) return picked.role === 'starting' ? 'starting' : 'bench'
    const said = this.myRsvp(match, playerId)
    if (said === 'out') return null
    if (said) return 'bench'
    const member = this.snap.memberships.find((m) => m.seasonId === match.seasonId && m.playerId === playerId)
    return member && !member.isSub ? 'bench' : null
  }

  /// Every match of the season this player turned out for, newest first.
  playedIn(playerId: number, season: Season): Match[] {
    return this.matches(season)
      .filter((m) => m.status === 'played' && this.isOurMatch(m) && this.roleIn(m, playerId) !== null)
      .reverse()
  }

  appearances(playerId: number, season: Season): number {
    return this.playedIn(playerId, season).length
  }

  goalsIn(match: Match) {
    return this.snap.events
      .filter((e) => e.matchId === match.id)
      .sort((a, b) => (a.minute ?? 0) - (b.minute ?? 0))
  }

  /// Own goals carry no scorer; an unnamed one is a goal we know about but nobody claimed.
  scorerName(event: GoalEvent): string {
    if (event.kind === 'ownGoal') return 'Own goal'
    return this.player(event.scorerId)?.name ?? 'Unnamed'
  }

  /// Their goals are a club, not a person: we do not know who plays for them.
  goalLabel(event: GoalEvent, match: Match): string {
    const oursSide = this.weAreHome(match)
    if (event.creditedToHome !== oursSide) return this.opposition(match)?.name ?? 'Them'
    return this.scorerName(event)
  }

  goalIsOurs(event: GoalEvent, match: Match): boolean {
    return event.creditedToHome === this.weAreHome(match)
  }

  selectionsFor(match: Match) {
    return this.snap.selections.filter((s) => s.matchId === match.id && s.role === 'starting')
  }

  startingXI(match: Match) {
    return this.snap.selections
      .filter((s) => s.matchId === match.id && s.role === 'starting')
      .sort((a, b) => a.slot - b.slot)
      .map((s) => this.player(s.playerId))
      .filter((p): p is Player => !!p)
  }

  /// Everyone in the squad who did not say out and did not start.
  bench(match: Match) {
    const ids = new Set([
      ...this.snap.selections.filter((s) => s.matchId === match.id).map((s) => s.playerId),
      ...(this.snap.rsvps ?? []).filter((r) => r.matchId === match.id).map((r) => r.playerId),
      ...this.snap.memberships.filter((m) => m.seasonId === match.seasonId).map((m) => m.playerId),
    ])
    return [...ids]
      .filter((id) => this.roleIn(match, id) === 'bench')
      .map((id) => this.player(id))
      .filter((p): p is Player => !!p)
      .sort((a, b) => a.name.localeCompare(b.name))
  }

  match(id: number) {
    return this.snap.matches.find((m) => m.id === id)
  }

  season(id: number) {
    return this.snap.seasons.find((s) => s.id === id)
  }

  /// The league's own rows when the season has been synced; otherwise worked out from results.
  standings(season: Season): StandingsRow[] {
    const teams = this.teams(season)
    const official = teams.length > 0 && teams.every((t) => t.official !== null)

    const rows: StandingsRow[] = teams.map((team) => {
      const o = team.official
      return {
        team,
        played: o?.played ?? 0, won: o?.won ?? 0, drawn: o?.drawn ?? 0, lost: o?.lost ?? 0,
        goalsFor: o?.goalsFor ?? 0, goalsAgainst: o?.goalsAgainst ?? 0,
        points: o?.points ?? 0, goalDifference: (o?.goalsFor ?? 0) - (o?.goalsAgainst ?? 0),
        adjustment: team.pointsAdjustment,
      }
    })

    if (!official) {
      rows.forEach((row) => {
        Object.assign(row, { played: 0, won: 0, drawn: 0, lost: 0, goalsFor: 0, goalsAgainst: 0 })
      })
      for (const m of this.matches(season)) {
        if (m.status !== 'played' || !countsForTable(m)) continue
        const home = rows.find((r) => r.team.id === m.homeTeamId)
        const away = rows.find((r) => r.team.id === m.awayTeamId)
        if (!home || !away) continue
        home.played++; away.played++
        home.goalsFor += m.homeScore; home.goalsAgainst += m.awayScore
        away.goalsFor += m.awayScore; away.goalsAgainst += m.homeScore
        if (m.homeScore > m.awayScore) { home.won++; away.lost++ }
        else if (m.homeScore < m.awayScore) { away.won++; home.lost++ }
        else { home.drawn++; away.drawn++ }
      }
      rows.forEach((r) => {
        r.points = r.won * 3 + r.drawn + r.adjustment
        r.goalDifference = r.goalsFor - r.goalsAgainst
      })
    }

    return rows.sort(
      (a, b) =>
        b.points - a.points ||
        b.goalDifference - a.goalDifference ||
        b.goalsFor - a.goalsFor ||
        a.team.name.localeCompare(b.team.name),
    )
  }

  rsvpsFor(match: Match, status: 'in' | 'out' | 'maybe'): Player[] {
    const ids = (this.snap.rsvps ?? []).filter((r) => r.matchId === match.id && r.status === status).map((r) => r.playerId)
    return this.snap.players.filter((p) => ids.includes(p.id)).sort((a, b) => a.name.localeCompare(b.name))
  }

  myRsvp(match: Match, playerId: number | undefined): 'in' | 'out' | 'maybe' | null {
    if (playerId === undefined) return null
    return (this.snap.rsvps ?? []).find((r) => r.matchId === match.id && r.playerId === playerId)?.status ?? null
  }

  rsvpTally(match: Match): { in: number; out: number; maybe: number } {
    const here = (this.snap.rsvps ?? []).filter((r) => r.matchId === match.id)
    return {
      in: here.filter((r) => r.status === 'in').length,
      out: here.filter((r) => r.status === 'out').length,
      maybe: here.filter((r) => r.status === 'maybe').length,
    }
  }

  standingFor(teamId: number | null, season: Season): { position: number; row: StandingsRow } | null {
    if (teamId === null) return null
    const rows = this.standings(season)
    const index = rows.findIndex((r) => r.team.id === teamId)
    return index < 0 ? null : { position: index + 1, row: rows[index] }
  }

  hasOfficialTable(season: Season): boolean {
    const teams = this.teams(season)
    return teams.length > 0 && teams.every((t) => t.official !== null)
  }
}

/// Every write returns a new snapshot, so swapping the JSON file for an API means
/// posting here and refetching rather than rewriting any screen.
export const edits = {
  start(snap: Snapshot, matchId: number): Snapshot {
    return mapMatch(snap, matchId, (m) => ({ ...m, status: 'live', startedAt: new Date().toISOString() }))
  },

  end(snap: Snapshot, matchId: number): Snapshot {
    return mapMatch(snap, matchId, (m) => ({ ...m, status: 'played' }))
  },

  reopen(snap: Snapshot, matchId: number): Snapshot {
    return mapMatch(snap, matchId, (m) => ({ ...m, status: 'live' }))
  },

  /// The score follows the goals only while we are still ahead of them, which is what
  /// stops a goal logged after the fact from inflating a score already entered.
  addGoal(snap: Snapshot, matchId: number, goal: {
    scorerId: number | null; assistantId: number | null; ownGoal: boolean; creditedToHome: boolean
  }): Snapshot {
    const match = snap.matches.find((m) => m.id === matchId)
    if (!match) return snap

    const logged = snap.events.filter((e) => e.matchId === matchId && e.creditedToHome === goal.creditedToHome).length
    const current = goal.creditedToHome ? match.homeScore : match.awayScore
    const bumps = logged >= current

    const event: GoalEvent = {
      id: Math.max(0, ...snap.events.map((e) => e.id)) + 1,
      matchId,
      kind: goal.ownGoal ? 'ownGoal' : 'goal',
      minute: null,
      creditedToHome: goal.creditedToHome,
      scorerId: goal.ownGoal ? null : goal.scorerId,
      assistantId: goal.ownGoal ? null : goal.assistantId,
    }

    const next = { ...snap, events: [...snap.events, event] }
    return bumps ? mapMatch(next, matchId, (m) => bump(m, goal.creditedToHome, 1)) : next
  },

  removeGoal(snap: Snapshot, matchId: number, eventId: number): Snapshot {
    const event = snap.events.find((e) => e.id === eventId)
    const match = snap.matches.find((m) => m.id === matchId)
    if (!event || !match) return snap

    const logged = snap.events.filter((e) => e.matchId === matchId && e.creditedToHome === event.creditedToHome).length
    const current = event.creditedToHome ? match.homeScore : match.awayScore
    const takes = logged >= current

    const next = { ...snap, events: snap.events.filter((e) => e.id !== eventId) }
    return takes ? mapMatch(next, matchId, (m) => bump(m, event.creditedToHome, -1)) : next
  },

  /// The opposition's goals are a number, never a scorer: we do not know their squad.
  bumpScore(snap: Snapshot, matchId: number, home: boolean, by: number): Snapshot {
    return mapMatch(snap, matchId, (m) => bump(m, home, by))
  },
}

function mapMatch(snap: Snapshot, matchId: number, fn: (m: Match) => Match): Snapshot {
  return { ...snap, matches: snap.matches.map((m) => (m.id === matchId ? fn(m) : m)) }
}

function bump(match: Match, home: boolean, by: number): Match {
  return home
    ? { ...match, homeScore: Math.max(0, match.homeScore + by) }
    : { ...match, awayScore: Math.max(0, match.awayScore + by) }
}

export { api as backend } from './api'


