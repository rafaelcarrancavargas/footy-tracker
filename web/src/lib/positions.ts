/// x runs left to right, y from our own goal line (0) to theirs (1).
export const POSITIONS = [
  { code: 'GK', name: 'Goalkeeper', x: 0.50, y: 0.05 },
  { code: 'LB', name: 'Left back', x: 0.13, y: 0.24 },
  { code: 'CB', name: 'Centre back', x: 0.50, y: 0.20 },
  { code: 'RB', name: 'Right back', x: 0.87, y: 0.24 },
  { code: 'DM', name: 'Defensive midfield', x: 0.50, y: 0.40 },
  { code: 'LM', name: 'Left midfield', x: 0.13, y: 0.56 },
  { code: 'CM', name: 'Centre midfield', x: 0.50, y: 0.56 },
  { code: 'RM', name: 'Right midfield', x: 0.87, y: 0.56 },
  { code: 'AM', name: 'Attacking midfield', x: 0.50, y: 0.72 },
  { code: 'LW', name: 'Left wing', x: 0.15, y: 0.86 },
  { code: 'ST', name: 'Striker', x: 0.50, y: 0.90 },
  { code: 'RW', name: 'Right wing', x: 0.85, y: 0.86 },
] as const

export const positionName = (code: string) =>
  POSITIONS.find((p) => p.code === code)?.name ?? code
