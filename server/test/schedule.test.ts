import type { Pool } from 'pg'
import { describe, expect, it } from 'vitest'
import { fromNewYork } from '../src/league/clock'
import { nextSlot, shouldCheck } from '../src/league/schedule'

function fakePool(found: boolean) {
  const calls: unknown[][] = []
  const pool = {
    query: async (_sql: string, params: unknown[]) => {
      calls.push(params)
      return { rows: found ? [{ '?column?': 1 }] : [] }
    },
  } as unknown as Pool
  return { pool, calls }
}

describe('nextSlot', () => {
  it('checks at 1am after a Tuesday night game', () => {
    const slot = nextSlot(fromNewYork(2026, 12, 15, 21, 20))
    expect(slot).toEqual({ at: fromNewYork(2026, 12, 16, 1), retry: false })
  })

  it('follows the 1am check with the noon retry the same day', () => {
    const slot = nextSlot(fromNewYork(2026, 12, 16, 1))
    expect(slot).toEqual({ at: fromNewYork(2026, 12, 16, 12), retry: true })
  })

  it('goes back to the 1am check once the noon retry has passed', () => {
    const slot = nextSlot(fromNewYork(2026, 12, 16, 12))
    expect(slot).toEqual({ at: fromNewYork(2026, 12, 17, 1), retry: false })
  })
})

describe('shouldCheck', () => {
  it('looks at the whole previous New York day from the 1am check', async () => {
    const { pool, calls } = fakePool(true)
    await expect(shouldCheck(pool, 8, { at: fromNewYork(2026, 12, 16, 1), retry: false })).resolves.toBe(true)
    expect(calls[0]).toEqual([8, fromNewYork(2026, 12, 15, 0), fromNewYork(2026, 12, 16, 0), false])
  })

  it('looks at the same game day from the noon retry, and only for results still missing', async () => {
    const { pool, calls } = fakePool(false)
    await expect(shouldCheck(pool, 8, { at: fromNewYork(2026, 12, 16, 12), retry: true })).resolves.toBe(false)
    expect(calls[0]).toEqual([8, fromNewYork(2026, 12, 15, 0), fromNewYork(2026, 12, 16, 0), true])
  })
})
