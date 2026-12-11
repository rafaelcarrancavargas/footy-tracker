import { Router } from 'express'
import type { Request, Response } from 'express'
import type { Pool } from 'pg'
import { canPickFor, requirePlayer } from '../auth'

export function createLineupRoutes(pool: Pool) {
  const router = Router()

  router.put('/matches/:id/lineup', requirePlayer, async (req: Request, res: Response) => {
    const matchId = Number(req.params.id)
    const { formation, starting } = req.body ?? {}
    if (typeof formation !== 'string' || !Array.isArray(starting)) {
      return res.status(400).json({ error: 'Send a formation and a starting eleven.' })
    }

    const season = (await pool.query(
      `select s.id, s.players_on_field from matches m join seasons s on s.id = m.season_id where m.id = $1`,
      [matchId],
    )).rows[0]
    if (!season) return res.status(404).json({ error: 'No such match.' })
    if (!(await canPickFor(pool, req.player!.playerId, season.id))) {
      return res.status(403).json({ error: 'Not allowed.' })
    }

    const picks = starting
      .filter((s: unknown): s is { playerId: number; slot: number } =>
        !!s && typeof (s as { playerId: unknown }).playerId === 'number'
        && typeof (s as { slot: unknown }).slot === 'number')
      .slice(0, season.players_on_field)

    const client = await pool.connect()
    try {
      await client.query('begin')
      await client.query('update matches set formation = $1 where id = $2', [formation, matchId])
      await client.query(`delete from selections where match_id = $1 and role = 'starting'`, [matchId])
      for (const pick of picks) {
        await client.query(
          `insert into selections (match_id, player_id, role, slot) values ($1, $2, 'starting', $3)
           on conflict (match_id, player_id) do update set role = 'starting', slot = excluded.slot`,
          [matchId, pick.playerId, pick.slot],
        )
      }
      await client.query('commit')
      res.json({ ok: true })
    } catch (error) {
      await client.query('rollback')
      throw error
    } finally {
      client.release()
    }
  })

  return router
}
