import { Router } from 'express'
import type { Pool } from 'pg'
import { canPickFor, requirePlayer } from '../auth'

export function createRsvpRoutes(pool: Pool) {
  const router = Router()

  /// Always your own answer: the player comes from the token, never the body.
  router.put('/matches/:id/rsvp', requirePlayer, async (req, res) => {
    const matchId = Number(req.params.id)
    const { status } = req.body ?? {}
    if (!['in', 'out', 'maybe'].includes(status)) {
      return res.status(400).json({ error: 'Answer in, out or maybe.' })
    }

    const { rows } = await pool.query('select status from matches where id = $1', [matchId])
    if (rows.length === 0) return res.status(404).json({ error: 'No such match.' })
    if (rows[0].status === 'played') return res.status(409).json({ error: 'That game has been played.' })

    await pool.query(
      `insert into rsvps (match_id, player_id, status) values ($1, $2, $3)
       on conflict (match_id, player_id) do update set status = excluded.status, updated_at = now()`,
      [matchId, req.player!.playerId, status],
    )
    res.json({ ok: true })
  })

  router.delete('/matches/:id/rsvp', requirePlayer, async (req, res) => {
    await pool.query('delete from rsvps where match_id = $1 and player_id = $2', [
      Number(req.params.id), req.player!.playerId,
    ])
    res.json({ ok: true })
  })

  /// Admins and captains answer for anyone in their season, played games included, since answers decide appearances.
  router.put('/matches/:id/rsvp/:playerId', requirePlayer, async (req, res) => {
    const matchId = Number(req.params.id)
    const { status } = req.body ?? {}
    if (status !== null && !['in', 'out', 'maybe'].includes(status)) {
      return res.status(400).json({ error: 'Answer in, out, maybe or null.' })
    }

    const { rows } = await pool.query('select season_id from matches where id = $1', [matchId])
    if (rows.length === 0) return res.status(404).json({ error: 'No such match.' })
    if (!(await canPickFor(pool, req.player!.playerId, rows[0].season_id))) {
      return res.status(403).json({ error: 'Not allowed.' })
    }

    if (status === null) {
      await pool.query('delete from rsvps where match_id = $1 and player_id = $2', [matchId, Number(req.params.playerId)])
    } else {
      await pool.query(
        `insert into rsvps (match_id, player_id, status) values ($1, $2, $3)
         on conflict (match_id, player_id) do update set status = excluded.status, updated_at = now()`,
        [matchId, Number(req.params.playerId), status],
      )
    }
    res.json({ ok: true })
  })

  return router
}
