import { describe, expect, it } from 'vitest'
import { FORMATIONS, SEVENS, formationNamed, formationsFor, remap } from '../src/lib/formations'

describe('formations', () => {
  it('give every shape the right number of players, one keeper first, all on the pitch', () => {
    for (const [list, size] of [[FORMATIONS, 11], [SEVENS, 7]] as const) {
      for (const formation of list) {
        expect(formation.slots, formation.name).toHaveLength(size)
        expect(formation.slots.filter((s) => s.label === 'GK'), formation.name).toHaveLength(1)
        expect(formation.slots[0].label).toBe('GK')
        for (const slot of formation.slots) {
          expect(slot.x).toBeGreaterThanOrEqual(0); expect(slot.x).toBeLessThanOrEqual(1)
          expect(slot.y).toBeGreaterThanOrEqual(0); expect(slot.y).toBeLessThanOrEqual(1)
        }
      }
    }
  })

  it('offer seven-a-side shapes only to a seven-a-side season, and fall back to the first shape', () => {
    expect(formationsFor(7)).toBe(SEVENS)
    expect(formationsFor(11)).toBe(FORMATIONS)
    expect(formationNamed('3-2-1', 7).name).toBe('3-2-1')
    expect(formationNamed('3-2-1').name).toBe('4-4-2')
    expect(formationNamed('', 7).name).toBe('2-3-1')
  })
})

describe('remap', () => {
  const byName = (name: string, players = 11) => formationNamed(name, players)
  const labelOf = (name: string, slot: number, players = 11) => byName(name, players).slots[slot].label

  it('leaves a lineup untouched when the shape does not change', () => {
    const picks = { 0: 10, 1: 11, 5: 12, 9: 13 }
    expect(remap(byName('4-4-2'), byName('4-4-2'), picks)).toEqual(picks)
  })

  it('keeps everyone in the same role where the new shape has it', () => {
    const from = byName('4-4-2')
    const picks = Object.fromEntries(from.slots.map((_, i) => [i, 100 + i]))
    const next = remap(from, byName('4-3-3'), picks)

    expect(Object.keys(next)).toHaveLength(11)
    expect(new Set(Object.values(next)).size).toBe(11)
    for (const [slot, player] of Object.entries(next)) {
      const before = from.slots[player - 100].label
      const after = labelOf('4-3-3', Number(slot))
      if (['GK', 'LB', 'CB', 'RB'].includes(before)) expect(after).toBe(before)
    }
    const striker = Number(Object.entries(next).find(([, p]) => p === 109)![0])
    expect(['ST', 'LW', 'RW']).toContain(labelOf('4-3-3', striker))
  })

  it('never moves a keeper into the outfield or an outfielder into goal', () => {
    expect(remap(byName('2-3-1', 7), byName('3-1-2', 7), { 0: 1 })).toEqual({ 0: 1 })
    const next = remap(byName('2-3-1', 7), byName('3-1-2', 7), { 6: 2 })
    expect(next[0]).toBeUndefined()
    expect(labelOf('3-1-2', Number(Object.keys(next)[0]), 7)).toBe('ST')
  })

  it('ignores picks for slots the old shape does not have, and handles an empty lineup', () => {
    expect(remap(byName('2-3-1', 7), byName('3-2-1', 7), { 9: 5 })).toEqual({})
    expect(remap(byName('4-4-2'), byName('5-3-2'), {})).toEqual({})
  })
})
