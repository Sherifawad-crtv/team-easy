import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../../data'
import { LIMITS } from '../../config/limits'
import type { Flight } from '../../data/types'
import { Avatar, BackButton, Button, IconButton, TextField } from '../../design/ui'
import { IconClose, IconPlus } from '../../design/icons'
import { haptic } from '../../design/haptics'
import { track } from '../../analytics'
import { useSession } from '../../state/session'
import { useSubmit } from '../../state/useSubmit'
import { ErrorBanner } from '../auth/AuthFrame'
import { AddTaskSheet, PickPeopleSheet, type Picked } from './FlightSheets'
import { HideAfter } from './HideAfter'

/** Start a flight (GRP-03): name it, choose the people, list the tasks, set when it hides (GRP-04). */
export function NewFlightScreen() {
  const navigate = useNavigate()
  const { account } = useSession()
  const [name, setName] = useState('')
  const [about, setAbout] = useState('')
  const [people, setPeople] = useState<Picked[]>([])
  const [tasks, setTasks] = useState<{ title: string; assigneeId?: string }[]>([])
  const [hideAt, setHideAt] = useState<number | null>(() => Date.now() + LIMITS.flightDurationDays[1] * 86_400_000)
  const [sheet, setSheet] = useState<'people' | 'task' | null>(null)
  const [touched, setTouched] = useState(false)
  const { busy, error, run } = useSubmit()
  const me: Picked = { id: 'me', name: account?.name ?? 'You' }
  const nameProblem = name.trim() ? undefined : 'Give it a name'
  const peopleProblem = people.length ? undefined : 'Choose at least one other person'

  const create = async () => {
    setTouched(true)
    if (nameProblem || peopleProblem || hideAt === null) { haptic('error'); return }
    let made: Flight | undefined
    if (await run(async () => { made = await api.flights.create({ name, about, memberIds: people.map((p) => p.id), tasks, hideAt }) }) && made) {
      haptic('success')
      track('flight_created', { people: people.length + 1, tasks: tasks.length })
      navigate(`/groups/flights/${made.id}`, { replace: true })
    }
  }

  return (
    <main className="page surface fade-in invite">
      <header className="bar bar--back">
        <BackButton onClick={() => navigate('/groups/flights')} />
        <h1 className="bar__title">New flight</h1>
      </header>
      <div className="page__body stack-lg">
        <p className="t-body-sm muted">A short-lived group for one job. It gets its own chat and hides itself when the time is up.</p>
        {error != null && <ErrorBanner error={error} onRetry={() => void create()} />}
        <div className="stack">
          <TextField label="Name" value={name} onChange={setName} maxLength={LIMITS.groupNameMax} error={touched ? nameProblem : undefined} hint={`${name.trim().length} of ${LIMITS.groupNameMax}`} />
          <TextField label="What it is for (optional)" value={about} onChange={setAbout} maxLength={120} />
        </div>

        <section aria-label="People">
          <div className="meter-head"><h2 className="t-title-sm">People</h2><Button variant="tertiary" block={false} onClick={() => setSheet('people')}><IconPlus size={18} /> {people.length ? 'Change' : 'Add people'}</Button></div>
          <ul className="card tasks" role="list">
            {[me, ...people].map((p) => (
              <li key={p.id} className="task">
                <span className="task__main"><Avatar name={p.name} size={36} src={p.id === 'me' ? account?.photoUrl : undefined} /><span className="t-title-sm people__name">{p.name}{p.id === 'me' && <span className="muted"> (you)</span>}</span></span>
                {p.id !== 'me' && <IconButton label={`Take out ${p.name}`} title="Take out" onClick={() => { setPeople((l) => l.filter((x) => x.id !== p.id)); setTasks((l) => l.map((t) => (t.assigneeId === p.id ? { ...t, assigneeId: undefined } : t))) }}><IconClose size={18} /></IconButton>}
              </li>
            ))}
          </ul>
          {touched && peopleProblem && <p className="field__error" role="alert">{peopleProblem}</p>}
        </section>

        <section aria-label="Tasks">
          <div className="meter-head"><h2 className="t-title-sm">Tasks</h2><Button variant="tertiary" block={false} onClick={() => setSheet('task')}><IconPlus size={18} /> Add a task</Button></div>
          {tasks.length === 0 && <p className="t-body-sm muted">Optional. You can also add them later.</p>}
          {tasks.length > 0 && (
            <ul className="card tasks" role="list">
              {tasks.map((t, i) => (
                <li key={`${i}-${t.title}`} className="task">
                  <span className="task__main"><span className="people__text"><span className="task__title">{t.title}</span>{t.assigneeId && <span className="t-caption muted">{[me, ...people].find((p) => p.id === t.assigneeId)?.name}</span>}</span></span>
                  <IconButton label={`Remove ${t.title}`} title="Remove" onClick={() => setTasks((l) => l.filter((_, n) => n !== i))}><IconClose size={18} /></IconButton>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section aria-label="When it hides">
          <h2 className="t-title-sm" style={{ marginBottom: 'var(--s-3)' }}>Hide it after</h2>
          <HideAfter onChange={setHideAt} />
        </section>
      </div>
      <div className="cta-bar"><Button loading={busy} disabled={hideAt === null} onClick={() => void create()}>Start flight</Button></div>

      {sheet === 'people' && <PickPeopleSheet title="Who is in it?" start={people} action={(n) => (n ? `Done (${n} picked)` : 'Done')} onClose={() => setSheet(null)} onSave={(p) => { setPeople(p); setSheet(null) }} />}
      {sheet === 'task' && <AddTaskSheet people={[me, ...people]} onClose={() => setSheet(null)} onAdd={(title, assigneeId) => { setTasks((l) => [...l, { title, assigneeId }]); setSheet(null) }} />}
    </main>
  )
}
