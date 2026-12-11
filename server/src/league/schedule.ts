import type { Pool } from 'pg'
import { fromNewYork, lastDailyAt, newYorkParts, nextDailyAt } from './clock'
import { summary, syncSeason } from './sync'

/// New York hours: the check after a game day, and a retry at noon for whatever was not yet posted.
const CHECK = 1
const RETRY = 12

interface Slot { at: Date; retry: boolean }

async function run(pool: Pool, seasonId: number): Promise<void> {
  try {
    console.log(`league sync: ${summary(await syncSeason(pool, seasonId))}`)
  } catch (problem) {
    console.error('league sync failed:', problem instanceof Error ? problem.message : problem)
  }
}

const midnight = (at: Date) => {
  const p = newYorkParts(at)
  return fromNewYork(p.year, p.month, p.day, 0)
}

export async function shouldCheck(pool: Pool, seasonId: number, slot: Slot): Promise<boolean> {
  const end = midnight(slot.at)
  const start = midnight(new Date(end.getTime() - 12 * 3_600_000))
  const { rows } = await pool.query(
    `select 1 from matches
      where season_id = $1 and played_at >= $2 and played_at < $3
        and ($4::boolean = false or status not in ('played', 'cancelled'))
      limit 1`,
    [seasonId, start, end, slot.retry],
  )
  return rows.length > 0
}

export function nextSlot(after: Date): Slot {
  const check = nextDailyAt(CHECK, after)
  const retry = nextDailyAt(RETRY, after)
  return check.getTime() <= retry.getTime() ? { at: check, retry: false } : { at: retry, retry: true }
}

function lastSlot(before: Date): Slot {
  const check = lastDailyAt(CHECK, before)
  const retry = lastDailyAt(RETRY, before)
  return check.getTime() >= retry.getTime() ? { at: check, retry: false } : { at: retry, retry: true }
}

async function checkSeasons(pool: Pool, slot: Slot, missedOnly: boolean): Promise<void> {
  const { rows } = await pool.query('select id, synced_at from seasons where is_current')
  for (const row of rows) {
    if (missedOnly && row.synced_at && new Date(row.synced_at).getTime() >= slot.at.getTime()) continue
    if (!(await shouldCheck(pool, row.id, slot))) continue
    await run(pool, row.id)
  }
}

export function scheduleLeagueChecks(pool: Pool): void {
  const arm = () => {
    const slot = nextSlot(new Date())
    console.log(`next league ${slot.retry ? 'retry' : 'check'} ${slot.at.toISOString()}`)
    setTimeout(async () => { await checkSeasons(pool, slot, false); arm() }, slot.at.getTime() - Date.now())
  }
  void checkSeasons(pool, lastSlot(new Date()), true)
  arm()
}
