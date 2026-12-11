import type { Snapshot } from './types'

const BASE = import.meta.env.VITE_API_URL ?? ''
const TOKEN_KEY = 'pinkteam.token'

export interface Session { playerId: number; name: string; isAdmin: boolean; isCaptain: boolean }

export const token = {
  get: () => { try { return localStorage.getItem(TOKEN_KEY) } catch { return null } },
  set: (t: string) => { try { localStorage.setItem(TOKEN_KEY, t) } catch { /* private window */ } },
  clear: () => { try { localStorage.removeItem(TOKEN_KEY) } catch { /* private window */ } },
}

async function call<T>(path: string, init?: RequestInit): Promise<T> {
  const t = token.get()
  const res = await fetch(`${BASE}/api${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(t ? { Authorization: `Bearer ${t}` } : {}),
      ...init?.headers,
    },
  })
  const body = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error((body as { error?: string }).error ?? 'Something went wrong.')
  return body as T
}

export const api = {
  snapshot: () => call<Snapshot>('/snapshot'),
  me: () => call<Session>('/auth/me'),

  claim: (playerId: number, pin: string) =>
    call<{ token: string; name: string }>('/auth/claim', {
      method: 'POST',
      body: JSON.stringify({ playerId, pin }),
    }),

  setTeamColor: (teamId: number, colorHex: string) =>
    call<{ colorHex: string }>(`/teams/${teamId}/color`, { method: 'PUT', body: JSON.stringify({ colorHex }) }),

  syncSeason: (seasonId: number) =>
    call<{ summary: string }>(`/seasons/${seasonId}/sync`, { method: 'POST' }),

  setPositionsFor: (playerId: number, positions: string[]) =>
    call<{ positions: string[] }>(`/auth/players/${playerId}/positions`, {
      method: 'PUT',
      body: JSON.stringify({ positions }),
    }),

  setPositions: (positions: string[]) =>
    call<{ positions: string[] }>('/auth/positions', {
      method: 'PUT',
      body: JSON.stringify({ positions }),
    }),

  startMatch: (matchId: number) => call<{ ok: true }>(`/matches/${matchId}/start`, { method: 'POST' }),
  endMatch: (matchId: number) => call<{ ok: true }>(`/matches/${matchId}/end`, { method: 'POST' }),
  reopenMatch: (matchId: number) => call<{ ok: true }>(`/matches/${matchId}/reopen`, { method: 'POST' }),

  addGoal: (matchId: number, goal: {
    scorerId: number | null; assistantId: number | null; ownGoal: boolean; creditedToHome: boolean
  }) => call<{ ok: true }>(`/matches/${matchId}/goals`, { method: 'POST', body: JSON.stringify(goal) }),

  editGoal: (matchId: number, eventId: number, goal: { scorerId: number | null; assistantId: number | null; ownGoal: boolean }) =>
    call<{ ok: true }>(`/matches/${matchId}/goals/${eventId}`, { method: 'PUT', body: JSON.stringify(goal) }),

  removeGoal: (matchId: number, eventId: number) =>
    call<{ ok: true }>(`/matches/${matchId}/goals/${eventId}`, { method: 'DELETE' }),

  setLineup: (matchId: number, formation: string, starting: { playerId: number; slot: number }[]) =>
    call<{ ok: true }>(`/matches/${matchId}/lineup`, {
      method: 'PUT',
      body: JSON.stringify({ formation, starting }),
    }),

  changePin: (currentPin: string, pin: string) =>
    call<{ ok: true }>('/auth/reset-pin', {
      method: 'POST',
      body: JSON.stringify({ currentPin, pin }),
    }),

  join: (seasonId: number, name: string) =>
    call<{ playerId: number; name: string }>(`/seasons/${seasonId}/join`, {
      method: 'POST',
      body: JSON.stringify({ name }),
    }),

  addSub: (seasonId: number, who: { playerId?: number; name?: string }) =>
    call<{ playerId: number }>(`/seasons/${seasonId}/subs`, {
      method: 'POST',
      body: JSON.stringify(who),
    }),

  removeMember: (seasonId: number, playerId: number) =>
    call<{ ok: true }>(`/seasons/${seasonId}/members/${playerId}`, { method: 'DELETE' }),

  setCountsAsWoman: (playerId: number, counts: boolean) =>
    call<{ ok: true }>(`/auth/players/${playerId}/women`, { method: 'PUT', body: JSON.stringify({ counts }) }),

  setCaptain: (playerId: number, captain: boolean, seasonId: number) =>
    call<{ ok: true }>(`/auth/players/${playerId}/captain`, {
      method: 'PUT',
      body: JSON.stringify({ captain, seasonId }),
    }),

  rsvpFor: (matchId: number, playerId: number, status: 'in' | 'out' | 'maybe' | null) =>
    call<{ ok: true }>(`/matches/${matchId}/rsvp/${playerId}`, { method: 'PUT', body: JSON.stringify({ status }) }),

  rsvp: (matchId: number, status: 'in' | 'out' | 'maybe') =>
    call<{ ok: true }>(`/matches/${matchId}/rsvp`, {
      method: 'PUT',
      body: JSON.stringify({ status }),
    }),

  login: (playerId: number, pin: string) =>
    call<{ token: string; name: string }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ playerId, pin }),
    }),
}
