import 'dotenv/config'
import path from 'node:path'
import cors from 'cors'
import express from 'express'
import { attachPlayer } from './auth'
import { bootstrap } from './bootstrap'
import { pool } from './db'
import { createAuthRoutes } from './routes/auth'
import { createLeagueRoutes } from './routes/league'
import { createLineupRoutes } from './routes/lineup'
import { createMatchRoutes } from './routes/matches'
import { createRsvpRoutes } from './routes/rsvp'
import { createSnapshotRoutes } from './routes/snapshot'
import { createSquadRoutes } from './routes/squad'
import { scheduleLeagueChecks } from './league/schedule'

const app = express()
app.use(cors({ origin: process.env.FRONTEND_URL ?? true }))
app.use(express.json())
app.use(attachPlayer)

app.get('/api/health', (_req, res) => res.json({ ok: true }))
app.use('/api/auth', createAuthRoutes(pool))
app.use('/api', createLeagueRoutes(pool))
app.use('/api', createLineupRoutes(pool))
app.use('/api', createMatchRoutes(pool))
app.use('/api', createRsvpRoutes(pool))
app.use('/api', createSquadRoutes(pool))
app.use('/api', createSnapshotRoutes(pool))

// The API serves the built app too, so there is one origin and nothing to configure.
const web = process.env.WEB_DIST ?? path.resolve(__dirname, '../../web/dist')
app.use(express.static(web))
app.get(/^\/(?!api\/).*/, (_req, res) => res.sendFile(path.join(web, 'index.html')))

const port = Number(process.env.PORT ?? 3002)

bootstrap(pool)
  .then(() => {
    app.listen(port, () => console.log(`footy-tracker api on :${port}`))
    scheduleLeagueChecks(pool)
  })
  .catch((error) => {
    console.error('could not start:', error)
    process.exit(1)
  })
