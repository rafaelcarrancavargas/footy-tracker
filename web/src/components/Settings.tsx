import { useState } from 'react'
import { BlockLabel, SectionTitle } from './Blocks'
import { BigButton } from './LiveMatch'

export function Settings({ name, admin, onBack, onSignOut, onChangePin, onSync }: {
  name: string
  admin: boolean
  onBack: () => void
  onSignOut: () => void
  onChangePin: () => void
  onSync: () => Promise<string>
}) {
  const [syncing, setSyncing] = useState(false)
  const [report, setReport] = useState('')

  const sync = async () => {
    if (syncing) return
    setSyncing(true)
    setReport('')
    try {
      setReport(await onSync())
    } catch (problem) {
      setReport(problem instanceof Error ? problem.message : 'The league could not be read.')
    }
    setSyncing(false)
  }

  return (
    <div className="rise flex flex-col gap-10 px-4 pb-28 pt-[max(12px,env(safe-area-inset-top))]">
      <div className="flex flex-col gap-1.5">
        <button onClick={onBack} className="flex h-9 items-center gap-1.5 self-start">
          <svg width="12" height="12" viewBox="0 0 12 12" className="text-ink">
            <path d="M8 1L3 6l5 5" stroke="currentColor" strokeWidth="2.4" fill="none" strokeLinecap="square" />
          </svg>
          <BlockLabel tone="ink">{name}</BlockLabel>
        </button>
        <h1 className="display text-ink" style={{ fontSize: 46 }}>Settings</h1>
        <div className="-mx-4 h-2.5 bg-pink" />
      </div>

      <section className="flex flex-col gap-3">
        <SectionTitle>Notifications</SectionTitle>
        <div className="flex flex-col gap-1.5">
          {['Match reminders', 'RSVP nudges', 'Results'].map((label) => (
            <div key={label} className="flex h-14 items-center justify-between bg-block px-4 opacity-50">
              <span className="display text-ink" style={{ fontSize: 18 }}>{label}</span>
              <BlockLabel size={10}>Not set up</BlockLabel>
            </div>
          ))}
        </div>
        <BlockLabel size={10}>Nothing sends yet. These switch on once notifications are wired.</BlockLabel>
      </section>

      {admin && (
        <section className="flex flex-col gap-3">
          <SectionTitle>League</SectionTitle>
          <BigButton
            label={syncing ? 'Reading the league' : 'Refresh the table and results'}
            onClick={sync}
            fill={syncing ? 'var(--block)' : 'var(--accent)'}
            ink={syncing ? 'var(--subtle)' : 'var(--on-accent)'}
          />
          {report && <BlockLabel size={10}>{report}</BlockLabel>}
        </section>
      )}

      <section className="flex flex-col gap-3">
        <SectionTitle>Account</SectionTitle>
        <BigButton label="Change pin" onClick={onChangePin} fill="var(--block)" ink="var(--ink)" />
        <BigButton label="Sign out" onClick={onSignOut} fill="#17151A" ink="#FFFFFF" />
      </section>
    </div>
  )
}
