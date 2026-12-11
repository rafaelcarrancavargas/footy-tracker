export type Answer = 'in' | 'maybe' | 'out'

const ANSWERS: Answer[] = ['in', 'maybe', 'out']

/// Maybe keeps the resting grey and is marked by a club coloured edge instead.
const picked = {
  in: { background: 'var(--accent)', color: 'var(--on-accent)' },
  maybe: { background: 'var(--block)', color: 'var(--ink)', boxShadow: 'inset 0 0 0 3px var(--accent)' },
  out: { background: '#17151A', color: '#FFFFFF' },
}

/// Inside a match card the row is flush, and the ink showing through the seams continues the card's edge.
export function RsvpButtons({ chosen, onPick, flush = false, forSomeoneElse = false }: {
  chosen: Answer | null
  onPick: (answer: Answer) => void
  flush?: boolean
  forSomeoneElse?: boolean
}) {
  return (
    <div
      className={`grid ${flush ? '' : 'gap-1.5'}`}
      style={{
        gridTemplateColumns: '2fr 1fr 2fr',
        ...(flush ? { gap: 2, paddingTop: 2, background: 'var(--ink)' } : {}),
      }}
    >
      {ANSWERS.map((answer) => (
        <button
          key={answer}
          onClick={() => onPick(answer)}
          className="display flex h-16 items-center justify-center px-1 text-center"
          style={{
            ...(chosen === answer ? picked[answer] : { background: 'var(--block)', color: 'var(--subtle)' }),
            fontSize: answer === 'maybe' ? 13 : 22,
          }}
        >
          {(forSomeoneElse ? { in: 'In', maybe: 'Maybe', out: 'Out' } : { in: "I'm in", maybe: 'Maybe', out: "I'm out" })[answer]}
        </button>
      ))}
    </div>
  )
}
