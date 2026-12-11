import { Router } from 'express'
import type { Request, Response } from 'express'
import type { Pool } from 'pg'
import { requireAdmin, requirePlayer } from '../auth'
import { summary, syncSeason } from '../league/sync'

export function createLeagueRoutes(pool: Pool) {
  const router = Router()

  router.post('/seasons/:id/sync', [requirePlayer, requireAdmin(pool)], async (req: Request, res: Response) => {
    try {
      const report = await syncSeason(pool, Number(req.params.id))
      res.json({ ...report, summary: summary(report) })
    } catch (problem) {
      res.status(502).json({ error: problem instanceof Error ? problem.message : 'The league could not be read.' })
    }
  })

  /// Kits are set per season: a club is a row for one season only, so a change never reaches an older season.
  router.put('/teams/:id/color', [requirePlayer, requireAdmin(pool)], async (req: Request, res: Response) => {
    const hex = typeof req.body?.colorHex === 'string' ? req.body.colorHex.replace('#', '').toUpperCase() : ''
    if (!/^[0-9A-F]{6}$/.test(hex)) return res.status(400).json({ error: 'Send a six digit hex colour.' })

    const team = (await pool.query(
      `select t.id, s.is_current from teams t join seasons s on s.id = t.season_id where t.id = $1`,
      [Number(req.params.id)],
    )).rows[0]
    if (!team) return res.status(404).json({ error: 'No such club.' })
    if (!team.is_current) return res.status(403).json({ error: 'Only this season’s kits can change.' })

    await pool.query('update teams set color_hex = $1 where id = $2', [hex, team.id])
    res.json({ colorHex: hex })
  })

  return router
}
