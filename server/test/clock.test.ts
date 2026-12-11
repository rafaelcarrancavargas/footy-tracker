import { describe, expect, it } from 'vitest'
import { fromNewYork, lastDailyAt, nextDailyAt, nextSundayAt, weekStart } from '../src/league/clock'

const at = (iso: string) => new Date(iso)

describe('fromNewYork', () => {
  it('reads a winter evening as Eastern Standard Time', () => {
    expect(fromNewYork(2026, 12, 15, 20, 30).toISOString()).toBe('2026-12-16T01:30:00.000Z')
  })

  it('reads a summer morning as Eastern Daylight Time', () => {
    expect(fromNewYork(2026, 7, 5, 11).toISOString()).toBe('2026-07-05T15:00:00.000Z')
  })

  it('lands on the right side of the spring change', () => {
    expect(fromNewYork(2027, 3, 14, 1).toISOString()).toBe('2027-03-14T06:00:00.000Z')
    expect(fromNewYork(2027, 3, 14, 3).toISOString()).toBe('2027-03-14T07:00:00.000Z')
  })
})

describe('weekStart', () => {
  it('puts a Tuesday night game in the week that began on the Sunday before', () => {
    expect(weekStart(fromNewYork(2026, 12, 15, 21, 20))).toBe(fromNewYork(2026, 12, 13, 0).getTime())
  })

  it('keeps a late Saturday game in its own week even though it is already Sunday in UTC', () => {
    const saturday = fromNewYork(2026, 12, 19, 23, 30)
    expect(saturday.getUTCDay()).toBe(0)
    expect(weekStart(saturday)).toBe(fromNewYork(2026, 12, 13, 0).getTime())
  })
})

describe('daily and weekly clocks', () => {
  it('finds the next 1am check strictly after the given moment', () => {
    expect(nextDailyAt(1, fromNewYork(2026, 12, 15, 23)).toISOString()).toBe(fromNewYork(2026, 12, 16, 1).toISOString())
    expect(nextDailyAt(1, fromNewYork(2026, 12, 16, 1)).toISOString()).toBe(fromNewYork(2026, 12, 17, 1).toISOString())
  })

  it('counts a check that is due right now as the last one', () => {
    expect(lastDailyAt(1, fromNewYork(2026, 12, 16, 1)).toISOString()).toBe(fromNewYork(2026, 12, 16, 1).toISOString())
    expect(lastDailyAt(12, at('2026-12-16T16:59:00Z')).toISOString()).toBe(fromNewYork(2026, 12, 15, 12).toISOString())
  })

  it('finds the next Sunday kickoff from midweek and from a Sunday that has passed', () => {
    expect(nextSundayAt(11, fromNewYork(2026, 9, 9, 12)).toISOString()).toBe(fromNewYork(2026, 9, 13, 11).toISOString())
    expect(nextSundayAt(11, fromNewYork(2026, 9, 13, 11, 1)).toISOString()).toBe(fromNewYork(2026, 9, 20, 11).toISOString())
  })
})
