import { describe, expect, it } from 'vitest'
import { kitFor, summary, type Report } from '../src/league/sync'

const report = (changes: Partial<Report>): Report => ({
  season: 'Winter 2027', addedClubs: 0, addedFixtures: 0, movedFixtures: 0, tableRows: 0, results: 0, goals: 0,
  ...changes,
})

describe('summary', () => {
  it('says so when nothing changed', () => {
    expect(summary(report({}))).toBe('Already up to date')
  })

  it('uses the singular for one of each', () => {
    expect(summary(report({ addedClubs: 1, addedFixtures: 1, results: 1, goals: 1 })))
      .toBe('1 club · 1 fixture · 1 result · 1 goal reconciled')
  })

  it('lists every kind of change in a fixed order, with plurals', () => {
    expect(summary(report({ tableRows: 10, goals: 7, results: 4, movedFixtures: 2, addedFixtures: 40, addedClubs: 10 })))
      .toBe('10 clubs · 40 fixtures · 2 moved · 4 results · 7 goals reconciled · 10 table rows')
  })
})

describe('kitFor', () => {
  const clubs = ['Roster Czech FC', 'BlackPink FC', 'FC Hosers', 'Meet Me At The Crossbar', 'FC Five Pointz',
    'FC KungFutbol', 'Atletico Headfirst', 'FA Goal Oriented', 'Seven Deadly Shins']

  it('gives every club in a new season its own color, next to the colors already taken', () => {
    const taken = ['FFF76B']
    for (const club of clubs) taken.push(kitFor(club, taken))
    expect(new Set(taken).size).toBe(clubs.length + 1)
  })

  it('gives a club the same color every time from the same starting point', () => {
    expect(kitFor('FC Hosers', ['FFF76B'])).toBe(kitFor('fc hosers', ['fff76b']))
  })

  it('still returns a color once every color is taken', () => {
    const taken: string[] = []
    for (let i = 0; i < 20; i++) taken.push(kitFor(`Club ${i}`, taken))
    expect(taken.every((hex) => /^[0-9A-F]{6}$/.test(hex))).toBe(true)
  })
})
