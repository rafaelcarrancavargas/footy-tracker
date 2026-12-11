import { useLayoutEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { isLight, needsOutline } from '../lib/model'
import type { Team } from '../lib/types'

/// Shrinks to the width it is actually given, the way minimumScaleFactor does on iOS.
export function Fitted({ text, max, min, className = '', style }: {
  text: string; max: number; min: number; className?: string; style?: CSSProperties
}) {
  const span = useRef<HTMLSpanElement>(null)

  useLayoutEffect(() => {
    const el = span.current
    const box = el?.parentElement
    if (!el || !box) return

    let measured = -1
    const fit = () => {
      let size = max
      el.style.fontSize = `${size}px`
      while (size > min && el.scrollWidth > el.clientWidth) {
        size -= 1
        el.style.fontSize = `${size}px`
      }
    }

    fit()
    const watch = new ResizeObserver(() => {
      if (box.clientWidth === measured) return
      measured = box.clientWidth
      fit()
    })
    watch.observe(box)
    return () => watch.disconnect()
  }, [text, max, min])

  return <span ref={span} className={`truncate ${className}`} style={{ fontSize: max, ...style }}>{text}</span>
}

export function BlockLabel({ children, size = 11, tone = 'subtle', className = '' }: {
  children: ReactNode; size?: number; tone?: 'subtle' | 'ink' | 'onPink' | 'onDeep'; className?: string
}) {
  const color = { subtle: 'text-subtle', ink: 'text-ink', onPink: 'text-onPink', onDeep: 'text-onDeep' }[tone]
  return <span className={`label ${color} ${className}`} style={{ fontSize: size }}>{children}</span>
}

export function SectionTitle({ children, trailing }: { children: ReactNode; trailing?: ReactNode }) {
  return (
    <div className="flex items-center gap-2">
      <span className="h-[14px] w-[14px] shrink-0 bg-ink" />
      <span className="label text-ink" style={{ fontSize: 13 }}>{children}</span>
      {trailing}
    </div>
  )
}

export function Kicker({ children }: { children: ReactNode }) {
  return (
    <span className="label inline-block bg-pink px-2 py-1 text-onPink" style={{ fontSize: 11 }}>
      {children}
    </span>
  )
}

export function PageMasthead({ title, kicker, rule = true, accessory }: {
  title: string; kicker?: string; rule?: boolean; accessory?: ReactNode
}) {
  return (
    <div className="sticky top-0 z-20 -mx-4 -mb-6 flex flex-col gap-1.5 bg-canvas px-4 pt-[max(12px,env(safe-area-inset-top))]">
      {kicker && <div><Kicker>{kicker}</Kicker></div>}
      <div className="flex items-center gap-3">
        <h1 className="display min-w-0 flex-1 text-ink"><Fitted text={title} max={46} min={24} className="block" /></h1>
        {accessory}
      </div>
      {rule && <div className="-mx-4 h-2.5 bg-pink" />}
    </div>
  )
}

/// `outline` off when the square sits on its own colour, where an edge would draw a box around nothing.
export function KitSquare({ team, size = 22, outline = true }: { team?: Team; size?: number; outline?: boolean }) {
  const hex = team ? `#${team.colorHex.replace('#', '')}` : 'var(--subtle)'
  return (
    <span
      className="block shrink-0"
      style={{
        width: size, height: size, background: hex,
        boxShadow: outline && team && needsOutline(team.colorHex) ? 'inset 0 0 0 1px rgba(107,102,118,0.6)' : undefined,
      }}
    />
  )
}

/// A captain's armband: the band with its stripe, marked C.
export function Armband({ size = 18, inverted = false }: { size?: number; inverted?: boolean }) {
  return (
    <span
      className="display flex shrink-0 items-center justify-center"
      style={{
        width: size, height: size,
        background: inverted ? '#17151A' : 'var(--accent)',
        color: inverted ? 'var(--accent)' : 'var(--on-accent)',
        fontSize: size * 0.62,
        boxShadow: [
          `inset 0 ${size * 0.22}px 0 -${size * 0.15}px ${inverted ? 'rgba(255,255,255,0.3)' : 'rgba(13,13,18,0.28)'}`,
          `inset 0 -${size * 0.22}px 0 -${size * 0.15}px ${inverted ? 'rgba(255,255,255,0.3)' : 'rgba(13,13,18,0.28)'}`,
        ].join(', '),
      }}
      aria-label="Captain"
    >
      C
    </span>
  )
}

export function ClubTag({ team, size = 26 }: { team?: Team; size?: number }) {
  const hex = team ? `#${team.colorHex.replace('#', '')}` : 'var(--subtle)'
  const light = team ? isLight(team.colorHex) : false
  const edged = team ? needsOutline(team.colorHex) : false
  return (
    <span
      className="display flex shrink-0 items-center justify-center"
      style={{
        width: size, height: size, background: hex, fontSize: size * 0.44,
        color: light ? '#0D0D12' : '#FFFFFF',
        boxShadow: edged ? 'inset 0 0 0 1px rgba(107,102,118,0.6)' : undefined,
      }}
    >
      {team?.shortName ?? '?'}
    </span>
  )
}

export function ResultTag({ result, fill, ink, size = 28 }: {
  result: string; fill: string; ink: string; size?: number
}) {
  return (
    <span
      className="display flex shrink-0 items-center justify-center"
      style={{ width: size, height: size, background: ink, color: fill, fontSize: size * 0.64 }}
    >
      {result}
    </span>
  )
}
