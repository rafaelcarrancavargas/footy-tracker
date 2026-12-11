import { Router } from 'express'
import type { Request, Response } from 'express'
import type { Pool } from 'pg'
import { requireAdmin, requirePlayer } from '../auth'

export function createMatchRoutes(pool: Pool) {
  const router = Router()
  const admin = [requirePlayer, requireAdmin(pool)]

  router.post('/matches/:id/start', admin, async (req: Request, res: Response) => {
    const { rowCount } = await pool.query(
      `update matches set status = 'live', started_at = now() where id = $1 and status = 'scheduled'`,
      [Number(req.params.id)],
    )
    if (rowCount === 0) return res.status(409).json({ error: 'That game is not waiting to start.' })
    res.json({ ok: true })
  })

  router.post('/matches/:id/end', admin, async (req: Request, res: Response) => {
    await pool.query(`update matches set status = 'played' where id = $1`, [Number(req.params.id)])
    res.json({ ok: true })
  })

  router.post('/matches/:id/reopen', admin, async (req: Request, res: Response) => {
    await pool.query(`update matches set status = 'live' where id = $1`, [Number(req.params.id)])
    res.json({ ok: true })
  })

  /// The score follows the goals only while the goals are still level with it, so naming a
  /// scorer after the fact on a score already entered cannot inflate it.
  router.post('/matches/:id/goals', admin, async (req: Request, res: Response) => {
    const matchId = Number(req.params.id)
    const { scorerId = null, assistantId = null, ownGoal = false, creditedToHome } = req.body ?? {}
    if (typeof creditedToHome !== 'boolean') return res.status(400).json({ error: 'Say which side scored.' })

    const client = await pool.connect()
    try {
      await client.query('begin')
      const match = (await client.query('select home_score, away_score from matches where id = $1 for update', [matchId])).rows[0]
      if (!match) { await client.query('rollback'); return res.status(404).json({ error: 'No such match.' }) }

      const logged = (await client.query(
        'select count(*)::int as n from match_events where match_id = $1 and credited_to_home = $2',
        [matchId, creditedToHome],
      )).rows[0].n
      const current = creditedToHome ? match.home_score : match.away_score

      await client.query(
        `insert into match_events (match_id, kind, credited_to_home, scorer_id, assistant_id)
         values ($1, $2, $3, $4, $5)`,
        [matchId, ownGoal ? 'ownGoal' : 'goal', creditedToHome, ownGoal ? null : scorerId, ownGoal ? null : assistantId],
      )

      if (logged >= current) {
        const column = creditedToHome ? 'home_score' : 'away_score'
        await client.query(`update matches set ${column} = ${column} + 1 where id = $1`, [matchId])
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

  /// The side a goal counts for never changes here, so the score stays as it is.
  router.put('/matches/:id/goals/:eventId', admin, async (req: Request, res: Response) => {
    const { scorerId = null, assistantId = null, ownGoal = false } = req.body ?? {}
    const { rowCount } = await pool.query(
      `update match_events set kind = $1, scorer_id = $2, assistant_id = $3 where id = $4 and match_id = $5`,
      [ownGoal ? 'ownGoal' : 'goal', ownGoal ? null : scorerId, ownGoal ? null : assistantId,
       Number(req.params.eventId), Number(req.params.id)],
    )
    if (rowCount === 0) return res.status(404).json({ error: 'No such goal.' })
    res.json({ ok: true })
  })

  router.delete('/matches/:id/goals/:eventId', admin, async (req: Request, res: Response) => {
    const matchId = Number(req.params.id)
    const eventId = Number(req.params.eventId)

    const client = await pool.connect()
    try {
      await client.query('begin')
      const match = (await client.query('select home_score, away_score from matches where id = $1 for update', [matchId])).rows[0]
      const event = (await client.query('select credited_to_home from match_events where id = $1 and match_id = $2', [eventId, matchId])).rows[0]
      if (!match || !event) { await client.query('rollback'); return res.status(404).json({ error: 'No such goal.' }) }

      const side = event.credited_to_home
      const logged = (await client.query(
        'select count(*)::int as n from match_events where match_id = $1 and credited_to_home = $2',
        [matchId, side],
      )).rows[0].n
      const current = side ? match.home_score : match.away_score

      await client.query('delete from match_events where id = $1', [eventId])
      if (logged >= current) {
        const column = side ? 'home_score' : 'away_score'
        await client.query(`update matches set ${column} = greatest(0, ${column} - 1) where id = $1`, [matchId])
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
