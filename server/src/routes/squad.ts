import { Router } from 'express'
import type { Request, Response } from 'express'
import type { Pool } from 'pg'
import { requireAdmin, requirePlayer } from '../auth'

export function createSquadRoutes(pool: Pool) {
  const router = Router()
  const admin = [requirePlayer, requireAdmin(pool)]

  /// A sub is someone filling in for a week: an existing person, or a new name.
  router.post('/seasons/:id/subs', admin, async (req: Request, res: Response) => {
    const seasonId = Number(req.params.id)
    const { playerId, name } = req.body ?? {}

    let id = typeof playerId === 'number' ? playerId : null
    if (id === null) {
      const clean = typeof name === 'string' ? name.trim() : ''
      if (!clean) return res.status(400).json({ error: 'Send a name.' })

      const existing = await pool.query('select id from players where lower(name) = lower($1)', [clean])
      if (existing.rows.length > 0) {
        id = existing.rows[0].id
      } else {
        const next = await pool.query('select coalesce(max(id), 0) + 1 as id from players')
        id = next.rows[0].id
        await pool.query('insert into players (id, name) values ($1, $2)', [id, clean])
      }
    }

    const { rows } = await pool.query('select 1 from players where id = $1', [id])
    if (rows.length === 0) return res.status(404).json({ error: 'No such player.' })

    await pool.query(
      `insert into memberships (player_id, season_id, is_sub) values ($1, $2, true)
       on conflict (player_id, season_id) do update set is_sub = true`,
      [id, seasonId],
    )
    res.json({ playerId: id })
  })

  /// Open on purpose: a newcomer adds themselves as a sub, and the pin they set next is what makes it theirs.
  router.post('/seasons/:id/join', async (req: Request, res: Response) => {
    const seasonId = Number(req.params.id)
    const clean = typeof req.body?.name === 'string' ? req.body.name.trim().replace(/\s+/g, ' ') : ''
    if (clean.length < 2 || clean.length > 40) return res.status(400).json({ error: 'A name is two to forty characters.' })

    const season = await pool.query('select id from seasons where id = $1 and is_current', [seasonId])
    if (season.rows.length === 0) return res.status(404).json({ error: 'That season is not running.' })

    const existing = await pool.query('select id from players where lower(name) = lower($1)', [clean])
    if (existing.rows.length > 0) {
      return res.status(409).json({ error: 'Someone by that name is in the squad already. Pick them from the list.' })
    }

    const next = await pool.query('select coalesce(max(id), 0) + 1 as id from players')
    const id = next.rows[0].id
    await pool.query('insert into players (id, name) values ($1, $2)', [id, clean])
    await pool.query(
      `insert into memberships (player_id, season_id, is_sub) values ($1, $2, true)
       on conflict (player_id, season_id) do update set is_sub = true`,
      [id, seasonId],
    )
    res.json({ playerId: id, name: clean })
  })

  router.delete('/seasons/:id/members/:playerId', admin, async (req: Request, res: Response) => {
    await pool.query('delete from memberships where season_id = $1 and player_id = $2', [
      Number(req.params.id), Number(req.params.playerId),
    ])
    res.json({ ok: true })
  })

  return router
}
