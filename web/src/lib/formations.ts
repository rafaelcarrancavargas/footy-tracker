/// Ported from the iOS model: x runs left to right, y from our goal line (0) to theirs (1).
/// 3-5-2 and 5-3-2 are spread wider than the iOS originals so named chips do not overlap.
export interface Slot { label: string; x: number; y: number }
export interface Formation { name: string; slots: Slot[] }

export const FORMATIONS: Formation[] = [
  { name: '4-4-2', slots: [
    { label: 'GK', x: 0.50, y: 0.06 },
    { label: 'LB', x: 0.15, y: 0.28 },
    { label: 'CB', x: 0.38, y: 0.23 },
    { label: 'CB', x: 0.62, y: 0.23 },
    { label: 'RB', x: 0.85, y: 0.28 },
    { label: 'LM', x: 0.15, y: 0.55 },
    { label: 'CM', x: 0.38, y: 0.51 },
    { label: 'CM', x: 0.62, y: 0.51 },
    { label: 'RM', x: 0.85, y: 0.55 },
    { label: 'ST', x: 0.38, y: 0.83 },
    { label: 'ST', x: 0.62, y: 0.83 },
  ] },
  { name: '4-3-3', slots: [
    { label: 'GK', x: 0.50, y: 0.06 },
    { label: 'LB', x: 0.15, y: 0.28 },
    { label: 'CB', x: 0.38, y: 0.23 },
    { label: 'CB', x: 0.62, y: 0.23 },
    { label: 'RB', x: 0.85, y: 0.28 },
    { label: 'CM', x: 0.27, y: 0.54 },
    { label: 'CM', x: 0.50, y: 0.49 },
    { label: 'CM', x: 0.73, y: 0.54 },
    { label: 'LW', x: 0.17, y: 0.82 },
    { label: 'ST', x: 0.50, y: 0.87 },
    { label: 'RW', x: 0.83, y: 0.82 },
  ] },
  { name: '4-2-3-1', slots: [
    { label: 'GK', x: 0.50, y: 0.06 },
    { label: 'LB', x: 0.15, y: 0.28 },
    { label: 'CB', x: 0.38, y: 0.23 },
    { label: 'CB', x: 0.62, y: 0.23 },
    { label: 'RB', x: 0.85, y: 0.28 },
    { label: 'DM', x: 0.38, y: 0.45 },
    { label: 'DM', x: 0.62, y: 0.45 },
    { label: 'LW', x: 0.17, y: 0.68 },
    { label: 'AM', x: 0.50, y: 0.66 },
    { label: 'RW', x: 0.83, y: 0.68 },
    { label: 'ST', x: 0.50, y: 0.89 },
  ] },
  { name: '3-5-2', slots: [
    { label: 'GK', x: 0.50, y: 0.06 },
    { label: 'CB', x: 0.25, y: 0.24 },
    { label: 'CB', x: 0.50, y: 0.21 },
    { label: 'CB', x: 0.75, y: 0.24 },
    { label: 'LM', x: 0.04, y: 0.54 },
    { label: 'CM', x: 0.27, y: 0.50 },
    { label: 'CM', x: 0.50, y: 0.46 },
    { label: 'CM', x: 0.73, y: 0.50 },
    { label: 'RM', x: 0.96, y: 0.54 },
    { label: 'ST', x: 0.36, y: 0.84 },
    { label: 'ST', x: 0.64, y: 0.84 },
  ] },
  { name: '3-4-3', slots: [
    { label: 'GK', x: 0.50, y: 0.06 },
    { label: 'CB', x: 0.25, y: 0.24 },
    { label: 'CB', x: 0.50, y: 0.21 },
    { label: 'CB', x: 0.75, y: 0.24 },
    { label: 'LM', x: 0.13, y: 0.53 },
    { label: 'CM', x: 0.38, y: 0.49 },
    { label: 'CM', x: 0.62, y: 0.49 },
    { label: 'RM', x: 0.87, y: 0.53 },
    { label: 'LW', x: 0.20, y: 0.84 },
    { label: 'ST', x: 0.50, y: 0.88 },
    { label: 'RW', x: 0.80, y: 0.84 },
  ] },
  { name: '5-3-2', slots: [
    { label: 'GK', x: 0.50, y: 0.06 },
    { label: 'LWB', x: 0.06, y: 0.38 },
    { label: 'CB', x: 0.27, y: 0.22 },
    { label: 'CB', x: 0.50, y: 0.22 },
    { label: 'CB', x: 0.73, y: 0.22 },
    { label: 'RWB', x: 0.94, y: 0.38 },
    { label: 'CM', x: 0.27, y: 0.56 },
    { label: 'CM', x: 0.50, y: 0.56 },
    { label: 'CM', x: 0.73, y: 0.56 },
    { label: 'ST', x: 0.36, y: 0.84 },
    { label: 'ST', x: 0.64, y: 0.84 },
  ] },
]

export const SEVENS: Formation[] = [
  { name: '2-3-1', slots: [
    { label: 'GK', x: 0.50, y: 0.06 },
    { label: 'CB', x: 0.30, y: 0.26 },
    { label: 'CB', x: 0.70, y: 0.26 },
    { label: 'LM', x: 0.15, y: 0.53 },
    { label: 'CM', x: 0.50, y: 0.50 },
    { label: 'RM', x: 0.85, y: 0.53 },
    { label: 'ST', x: 0.50, y: 0.84 },
  ] },
  { name: '3-2-1', slots: [
    { label: 'GK', x: 0.50, y: 0.06 },
    { label: 'LB', x: 0.18, y: 0.27 },
    { label: 'CB', x: 0.50, y: 0.23 },
    { label: 'RB', x: 0.82, y: 0.27 },
    { label: 'CM', x: 0.32, y: 0.54 },
    { label: 'CM', x: 0.68, y: 0.54 },
    { label: 'ST', x: 0.50, y: 0.84 },
  ] },
  { name: '2-1-2-1', slots: [
    { label: 'GK', x: 0.50, y: 0.06 },
    { label: 'CB', x: 0.30, y: 0.24 },
    { label: 'CB', x: 0.70, y: 0.24 },
    { label: 'DM', x: 0.50, y: 0.42 },
    { label: 'LW', x: 0.18, y: 0.62 },
    { label: 'RW', x: 0.82, y: 0.62 },
    { label: 'ST', x: 0.50, y: 0.85 },
  ] },
  { name: '3-1-2', slots: [
    { label: 'GK', x: 0.50, y: 0.06 },
    { label: 'LB', x: 0.18, y: 0.27 },
    { label: 'CB', x: 0.50, y: 0.23 },
    { label: 'RB', x: 0.82, y: 0.27 },
    { label: 'CM', x: 0.50, y: 0.52 },
    { label: 'ST', x: 0.32, y: 0.83 },
    { label: 'ST', x: 0.68, y: 0.83 },
  ] },
]

export const formationsFor = (players: number): Formation[] => (players === 7 ? SEVENS : FORMATIONS)

export const formationNamed = (name: string, players = 11): Formation => {
  const options = formationsFor(players)
  return options.find((f) => f.name === name) ?? options[0]
}

const SIDE = (label: string) => (label.startsWith('L') ? 'L' : label.startsWith('R') ? 'R' : 'C')

const LINE: Record<string, number> = {
  GK: 0, LB: 1, CB: 1, RB: 1, LWB: 1, RWB: 1,
  DM: 2, LM: 3, CM: 3, RM: 3, AM: 4, LW: 5, ST: 5, RW: 5,
}

/// How poorly one slot stands in for another: the same role costs nothing, and after that
/// it is distance on the pitch, penalised for switching flank or changing line.
function cost(from: Slot, to: Slot): number {
  if (from.label === to.label) return 0
  if ((from.label === 'GK') !== (to.label === 'GK')) return 100

  const distance = Math.hypot(from.x - to.x, from.y - to.y)
  const flank = SIDE(from.label) === SIDE(to.label) ? 0 : 0.25
  const line = Math.abs((LINE[from.label] ?? 3) - (LINE[to.label] ?? 3)) * 0.15
  return distance + flank + line
}

/// Carry an eleven across a formation change by role rather than by slot number, so a
/// striker stays a striker and a left midfielder does not become a left back.
export function remap(
  from: Formation,
  to: Formation,
  picks: Record<number, number>,
): Record<number, number> {
  const pairs: { oldSlot: number; newSlot: number; cost: number }[] = []
  for (const [slot, playerId] of Object.entries(picks)) {
    const index = Number(slot)
    if (!from.slots[index] || playerId === undefined) continue
    to.slots.forEach((candidate, target) => {
      pairs.push({ oldSlot: index, newSlot: target, cost: cost(from.slots[index], candidate) })
    })
  }

  pairs.sort((a, b) => a.cost - b.cost)
  const taken = new Set<number>()
  const placed = new Set<number>()
  const next: Record<number, number> = {}

  for (const pair of pairs) {
    if (pair.cost >= 100 || placed.has(pair.oldSlot) || taken.has(pair.newSlot)) continue
    next[pair.newSlot] = picks[pair.oldSlot]
    placed.add(pair.oldSlot)
    taken.add(pair.newSlot)
  }
  return next
}
