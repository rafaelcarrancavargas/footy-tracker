import bcrypt from 'bcryptjs'
import type { NextFunction, Request, Response } from 'express'
import jwt from 'jsonwebtoken'
import type { Pool } from 'pg'
import { JWT_SECRET as SECRET } from './config'

const TTL = '365d'

export const WINDOW_MINUTES = 15
export const MAX_FAILURES = 5

export interface Claim { playerId: number; name: string; isAdmin: boolean }
export interface Role { isAdmin: boolean; isCaptain: boolean }

declare global {
  namespace Express {
    interface Request { player?: Claim }
  }
}

export function issue(claim: Claim): string {
  return jwt.sign(claim, SECRET, { expiresIn: TTL })
}

export function readToken(req: Request): Claim | null {
  const header = req.headers.authorization
  if (!header?.startsWith('Bearer ')) return null
  try {
    return jwt.verify(header.slice(7), SECRET) as Claim
  } catch {
    return null
  }
}

export function attachPlayer(req: Request, _res: Response, next: NextFunction) {
  const claim = readToken(req)
  if (claim) req.player = claim
  next()
}

export function requirePlayer(req: Request, res: Response, next: NextFunction) {
  if (!req.player) return res.status(401).json({ error: 'Not signed in.' })
  next()
}

/// Read from the database, not the token, so granting or removing a role takes effect
/// on the next request rather than the next sign in.
export async function roleOf(pool: Pool, playerId: number): Promise<Role> {
  const { rows } = await pool.query(
    `select p.is_admin, coalesce(m.is_captain, false) as is_captain
       from players p
       left join seasons s on s.is_current
       left join memberships m on m.player_id = p.id and m.season_id = s.id
      where p.id = $1`,
    [playerId],
  )
  return { isAdmin: rows[0]?.is_admin === true, isCaptain: rows[0]?.is_captain === true }
}

/// Captaincy belongs to a season: a Pink Team captain picks nothing for the next club.
export async function canPickFor(pool: Pool, playerId: number, seasonId: number): Promise<boolean> {
  const { rows } = await pool.query(
    `select p.is_admin or coalesce(m.is_captain, false) as allowed
       from players p
       left join memberships m on m.player_id = p.id and m.season_id = $2
      where p.id = $1`,
    [playerId, seasonId],
  )
  return rows[0]?.allowed === true
}

export function requireAdmin(pool: Pool) {
  return async (req: Request, res: Response, next: NextFunction) => {
    if (!req.player) return res.status(401).json({ error: 'Not signed in.' })
    const role = await roleOf(pool, req.player.playerId)
    if (!role.isAdmin) return res.status(403).json({ error: 'Not allowed.' })
    next()
  }
}

export const hashPin = (pin: string) => bcrypt.hash(pin, 10)
export const checkPin = (pin: string, hash: string) => bcrypt.compare(pin, hash)

export const isValidPin = (pin: unknown): pin is string =>
  typeof pin === 'string' && /^\d{4}$/.test(pin)

/// Four digits fall in seconds without this; a run of failures locks the profile, not the site.
export async function failuresFor(pool: Pool, playerId: number): Promise<number> {
  const { rows } = await pool.query(
    `select count(*)::int as n from login_attempts
      where player_id = $1 and ok = false and at > now() - ($2 || ' minutes')::interval`,
    [playerId, WINDOW_MINUTES],
  )
  return rows[0].n
}

export async function recordAttempt(pool: Pool, playerId: number, ok: boolean) {
  await pool.query('insert into login_attempts (player_id, ok) values ($1, $2)', [playerId, ok])
  if (ok) await pool.query('delete from login_attempts where player_id = $1 and ok = false', [playerId])
}
