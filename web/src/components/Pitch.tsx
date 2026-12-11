import { POSITIONS } from '../lib/positions'

export function Pitch({ marked, onToggle, hint }: {
  marked: string[]; onToggle?: (code: string) => void; hint?: string
}) {
  const chip = 15.5
  const inset = chip * 0.62

  return (
    <div className="relative w-full" style={{ aspectRatio: '0.66', background: '#17151A' }}>
      <svg viewBox="0 0 100 152" preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
        <g fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth="0.7" vectorEffect="non-scaling-stroke">
          <rect x="1" y="1" width="98" height="150" />
          <line x1="1" y1="76" x2="99" y2="76" />
          <circle cx="50" cy="76" r="16" />
          <rect x="26" y="1" width="48" height="20" />
          <rect x="26" y="131" width="48" height="20" />
          <rect x="39" y="1" width="22" height="8" />
          <rect x="39" y="143" width="22" height="8" />
        </g>
      </svg>

      {hint && (
        <span
          className="label pointer-events-none absolute left-2.5 top-2.5"
          style={{ fontSize: 9, color: 'rgba(255,255,255,0.55)' }}
        >
          {hint}
        </span>
      )}

      {POSITIONS.map((p) => {
        const on = marked.includes(p.code)
        return (
          <button
            key={p.code}
            disabled={!onToggle}
            onClick={() => onToggle?.(p.code)}
            className="display absolute flex items-center justify-center"
            style={{
              width: `${chip}%`,
              aspectRatio: '1',
              left: `${inset + p.x * (100 - inset * 2)}%`,
              bottom: `${inset + p.y * (100 - inset * 2)}%`,
              transform: 'translate(-50%, 50%)',
              background: on ? 'var(--accent)' : 'transparent',
              boxShadow: on ? undefined : 'inset 0 0 0 2px rgba(255,255,255,0.35)',
              color: on ? 'var(--on-accent)' : 'rgba(255,255,255,0.65)',
              fontSize: 'clamp(9px, 3.2vw, 15px)',
            }}
          >
            {p.code}
          </button>
        )
      })}
    </div>
  )
}
