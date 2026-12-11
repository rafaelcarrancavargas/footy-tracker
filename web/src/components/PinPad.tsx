import { useState } from 'react'
import { BlockLabel } from './Blocks'

export type PinMode = 'claim' | 'login' | 'change'

const STAGES: Record<PinMode, string[]> = {
  login: ['enter'],
  claim: ['new', 'confirm'],
  change: ['current', 'new', 'confirm'],
}

const HEADINGS: Record<string, string> = {
  enter: 'Enter your pin',
  current: 'Enter your current pin',
  new: 'Pick a 4 digit pin',
  confirm: 'Type it again',
}

export function PinPad({ name, mode, onSubmit, onCancel }: {
  name: string
  mode: PinMode
  onSubmit: (pins: { pin: string; current?: string }) => Promise<void>
  onCancel: () => void
}) {
  const stages = STAGES[mode]
  const [step, setStep] = useState(0)
  const [entered, setEntered] = useState<string[]>([])
  const [digits, setDigits] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const restart = (message: string) => {
    setError(message)
    setStep(0)
    setEntered([])
    setDigits('')
  }

  const push = async (digit: string) => {
    if (busy || digits.length >= 4) return
    const next = digits + digit
    setDigits(next)
    if (next.length < 4) return

    const stage = stages[step]
    if (stage === 'confirm' && next !== entered[entered.length - 1]) {
      return restart('Those did not match. Start again.')
    }

    const all = [...entered, next]
    if (step < stages.length - 1) {
      setEntered(all)
      setStep(step + 1)
      setDigits('')
      setError('')
      return
    }

    setBusy(true)
    setError('')
    try {
      await onSubmit(mode === 'change' ? { current: all[0], pin: all[1] } : { pin: all[0] })
    } catch (problem) {
      restart(problem instanceof Error ? problem.message : 'Something went wrong.')
    }
    setBusy(false)
  }

  const back = () => {
    if (busy) return
    setError('')
    setDigits(digits.slice(0, -1))
  }

  return (
    <div className="lift fixed inset-0 z-50 flex flex-col bg-canvas px-4 pb-8 pt-[max(16px,env(safe-area-inset-top))]">
      <button onClick={onCancel} className="flex h-9 shrink-0 items-center gap-1.5 self-start">
        <svg width="12" height="12" viewBox="0 0 12 12" className="text-ink">
          <path d="M8 1L3 6l5 5" stroke="currentColor" strokeWidth="2.4" fill="none" strokeLinecap="square" />
        </svg>
        <BlockLabel tone="ink">Back</BlockLabel>
      </button>

      <div className="flex flex-1 flex-col items-center justify-center gap-6">
        <div className="flex flex-col items-center gap-1.5">
          <span className="display text-ink" style={{ fontSize: 40 }}>{name}</span>
          <BlockLabel>{HEADINGS[stages[step]]}</BlockLabel>
        </div>

        <div className="flex gap-2.5">
          {[0, 1, 2, 3].map((i) => (
            <span key={i} className="h-4 w-4" style={{ background: i < digits.length ? 'var(--accent)' : 'var(--block)' }} />
          ))}
        </div>

        <div className="grid w-full max-w-[280px] grid-cols-3 gap-1.5">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
            <button key={d} onClick={() => push(d)} className="display h-16 bg-block text-ink" style={{ fontSize: 26 }}>
              {d}
            </button>
          ))}
          <span />
          <button onClick={() => push('0')} className="display h-16 bg-block text-ink" style={{ fontSize: 26 }}>0</button>
          <button onClick={back} className="display h-16 bg-block text-subtle" style={{ fontSize: 20 }}>Del</button>
        </div>

        {/* Height is held whether or not there is an error, so the keypad never moves. */}
        <div className="flex h-10 w-full max-w-[280px] items-center justify-center">
          {error && (
            <span className="label text-center text-onPink" style={{ fontSize: 11, background: 'var(--accent)', padding: '8px 10px' }}>
              {error}
            </span>
          )}
        </div>
      </div>
    </div>
  )
}
