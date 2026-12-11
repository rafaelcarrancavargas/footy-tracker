import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import type { Pool } from 'pg'

const sql = (name: string) => readFileSync(path.resolve(__dirname, '../..', name), 'utf8')

/// Every migration runs on every boot, in name order, so each one has to be safe to repeat.
async function migrate(pool: Pool) {
  const dir = path.resolve(__dirname, '../..', 'server/migrations')
  for (const file of readdirSync(dir).filter((f) => f.endsWith('.sql')).sort()) {
    await pool.query(readFileSync(path.join(dir, file), 'utf8'))
  }
}

/// Brings an empty database up on first boot, so the schema never needs a public endpoint.
export async function bootstrap(pool: Pool) {
  const { rows } = await pool.query(
    `select to_regclass('public.seasons') is not null as ready`,
  )
  if (rows[0]?.ready) {
    await migrate(pool)
    return
  }

  console.log('empty database: creating schema and seeding')
  await pool.query(sql('server/schema.sql'))
  await migrate(pool)
  await pool.query(sql('server/seed-data.sql'))
  // Again, so migrations that add data build on the seed instead of colliding with it.
  await migrate(pool)
  await pool.query(
    `select setval(pg_get_serial_sequence('match_events', 'id'),
                   coalesce((select max(id) from match_events), 1))`,
  )
  console.log('seeded')
}
