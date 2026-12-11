export type Stage = 'regular' | 'semiFinal' | 'final'
export type Status = 'scheduled' | 'live' | 'played' | 'cancelled'
export type Result = 'W' | 'D' | 'L'

export interface OfficialRow {
  played: number; won: number; drawn: number; lost: number
  goalsFor: number; goalsAgainst: number; points: number
}

export interface Season {
  id: number; name: string; startDate: string; isCurrent: boolean
  byeRounds: number[]; leagueAppsId: number | null; syncedAt: string | null
  ourTeamId: number | null; playersOnField: number; minimumWomen: number
}

export interface Team {
  id: number; seasonId: number; name: string; shortName: string
  colorHex: string; pointsAdjustment: number; official: OfficialRow | null
}

export interface Player {
  id: number; name: string; positions: string[]
  countsTowardWomensMinimum: boolean
  claimed?: boolean; isAdmin?: boolean
}

export interface Rsvp { matchId: number; playerId: number; status: 'in' | 'out' | 'maybe' }

export interface Membership { playerId: number; seasonId: number; isSub: boolean; isCaptain: boolean }

export interface Match {
  id: number; seasonId: number; date: string; matchday: number; venue: string
  status: Status; stage: Stage; homeTeamId: number | null; awayTeamId: number | null
  startedAt?: string | null
  homeScore: number; awayScore: number; note: string; formation: string
  penaltiesHome: number | null; penaltiesAway: number | null; leagueAppsId: number | null
}

export interface GoalEvent {
  id: number; matchId: number; kind: string; minute: number | null
  creditedToHome: boolean; scorerId: number | null; assistantId: number | null
}

export interface Selection { matchId: number; playerId: number; role: string; slot: number }

export interface Snapshot {
  exportedAt: string
  seasons: Season[]; teams: Team[]; players: Player[]
  memberships: Membership[]; matches: Match[]; events: GoalEvent[]; selections: Selection[]
  rsvps?: Rsvp[]
}

export interface StandingsRow {
  team: Team; played: number; won: number; drawn: number; lost: number
  goalsFor: number; goalsAgainst: number; points: number; goalDifference: number
  adjustment: number
}
