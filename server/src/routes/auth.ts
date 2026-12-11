import { Router } from 'express'
import type { Response } from 'express'
import type { Pool } from 'pg'
import {
  checkPin, failuresFor, hashPin, isValidPin, issue,
  MAX_FAILURES, recordAttempt, requireAdmin, requirePlayer, roleOf, WINDOW_MINUTES,
} from '../auth'

export function createAuthRoutes(pool: Pool) {
  const router = Router()

  router.get('/roster', async (_req, res) => {
    const { rows } = await pool.query(
      `select p.id, p.name, p.positions, p.claimed_at is not null as claimed, p.is_admin
         , m.is_captain
         from players p
         join memberships m on m.player_id = p.id
         join seasons s on s.id = m.season_id and s.is_current
        order by m.is_sub, p.name`,
    )
    res.json(rows)
  })

  router.post('/claim', async (req, res) => {
    const { playerId, pin } = req.body ?? {}
    if (!isValidPin(pin)) return res.status(400).json({ error: 'A pin is four digits.' })

    const { rows } = await pool.query('select id, name, is_admin, pin_hash from players where id = $1', [playerId])
    const player = rows[0]
    if (!player) return res.status(404).json({ error: 'No such player.' })
    if (player.pin_hash) return res.status(409).json({ error: 'That profile is already claimed.' })

    await pool.query('update players set pin_hash = $1, claimed_at = now() where id = $2', [await hashPin(pin), player.id])
    res.json({ token: issue({ playerId: player.id, name: player.name, isAdmin: player.is_admin }), name: player.name })
  })

  router.post('/login', async (req, res) => {
    const { playerId, pin } = req.body ?? {}
    if (!isValidPin(pin)) return res.status(400).json({ error: 'A pin is four digits.' })

    const { rows } = await pool.query('select id, name, is_admin, pin_hash from players where id = $1', [playerId])
    const player = rows[0]
    if (!player?.pin_hash) return res.status(404).json({ error: 'That profile has not been claimed yet.' })

    if (await failuresFor(pool, player.id) >= MAX_FAILURES) {
      return res.status(429).json({ error: `Too many tries. Wait ${WINDOW_MINUTES} minutes.` })
    }

    const ok = await checkPin(pin, player.pin_hash)
    await recordAttempt(pool, player.id, ok)
    if (!ok) return res.status(401).json({ error: 'That pin is wrong.' })

    res.json({ token: issue({ playerId: player.id, name: player.name, isAdmin: player.is_admin }), name: player.name })
  })

  router.get('/me', requirePlayer, async (req, res) => {
    const role = await roleOf(pool, req.player!.playerId)
    res.json({ ...req.player, ...role })
  })

  /// Only the admin hands out captaincies, and never their own admin rights.
  router.put('/players/:id/captain', requirePlayer, requireAdmin(pool), async (req, res) => {
    const { captain, seasonId } = req.body ?? {}
    if (typeof captain !== 'boolean') return res.status(400).json({ error: 'Send true or false.' })
    const { rowCount } = await pool.query(
      `update memberships set is_captain = $1
        where player_id = $2
          and season_id = coalesce($3, (select id from seasons where is_current limit 1))`,
      [captain, Number(req.params.id), typeof seasonId === 'number' ? seasonId : null],
    )
    if (rowCount === 0) return res.status(404).json({ error: 'Not in that season.' })
    res.json({ ok: true })
  })

  router.put('/players/:id/women', requirePlayer, requireAdmin(pool), async (req, res) => {
    const { counts } = req.body ?? {}
    if (typeof counts !== 'boolean') return res.status(400).json({ error: 'Send true or false.' })
    const { rowCount } = await pool.query(
      'update players set counts_toward_womens_minimum = $1 where id = $2',
      [counts, Number(req.params.id)],
    )
    if (rowCount === 0) return res.status(404).json({ error: 'No such player.' })
    res.json({ ok: true })
  })

  /// The current pin is required: a token alone should not be enough to lock out its owner.
  router.post('/reset-pin', requirePlayer, async (req, res) => {
    const { pin, currentPin } = req.body ?? {}
    if (!isValidPin(pin) || !isValidPin(currentPin)) {
      return res.status(400).json({ error: 'A pin is four digits.' })
    }

    const id = req.player!.playerId
    const { rows } = await pool.query('select pin_hash from players where id = $1', [id])
    if (!rows[0]?.pin_hash) return res.status(404).json({ error: 'No pin set.' })

    if (await failuresFor(pool, id) >= MAX_FAILURES) {
      return res.status(429).json({ error: `Too many tries. Wait ${WINDOW_MINUTES} minutes.` })
    }

    const ok = await checkPin(currentPin, rows[0].pin_hash)
    await recordAttempt(pool, id, ok)
    if (!ok) return res.status(401).json({ error: 'That pin is wrong.' })

    await pool.query('update players set pin_hash = $1 where id = $2', [await hashPin(pin), id])
    res.json({ ok: true })
  })

  const POSITIONS = ['GK','LB','CB','RB','DM','LM','CM','RM','AM','LW','ST','RW']

  const setPositions = async (id: number, raw: unknown, res: Response) => {
    if (!Array.isArray(raw) || raw.some((p) => typeof p !== 'string')) {
      return res.status(400).json({ error: 'Positions must be a list of codes.' })
    }
    const clean = [...new Set(raw.filter((p: string) => POSITIONS.includes(p)))]
    const { rowCount } = await pool.query('update players set positions = $1 where id = $2', [clean, id])
    if (rowCount === 0) return res.status(404).json({ error: 'No such player.' })
    res.json({ positions: clean })
  }

  /// Your own profile is a self description; an admin may also fix anyone else's.
  router.put('/positions', requirePlayer, async (req, res) => {
    await setPositions(req.player!.playerId, req.body?.positions, res)
  })

  router.put('/players/:id/positions', requirePlayer, requireAdmin(pool), async (req, res) => {
    await setPositions(Number(req.params.id), req.body?.positions, res)
  })

  return router
}
