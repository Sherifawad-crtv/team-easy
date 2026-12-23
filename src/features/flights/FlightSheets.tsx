import { useEffect, useState, type FormEvent } from 'react'
import { api } from '../../data'
import { LIMITS } from '../../config/limits'
import type { DeletedGroup, Flight, FlightTask } from '../../data/types'
import { Avatar, Banner, BottomSheet, Button, Skeleton, TextField } from '../../design/ui'
import { IconCheck, IconSearch } from '../../design/icons'
import { haptic } from '../../design/haptics'
import { track } from '../../analytics'
import { useAsync } from '../../state/useAsync'
import { useSubmit } from '../../state/useSubmit'
import { ErrorBanner } from '../auth/AuthFrame'
import { HideAfter } from './HideAfter'

export interface Picked { id: string; name: string }

/** Choose people by name. Used when making a flight and when changing who is in it. */
export function PickPeopleSheet({ title, start, action, onClose, onSave }: { title: string; start: Picked[]; action: (n: number) => string; onClose: () => void; onSave: (people: Picked[]) => Promise<unknown> | void }) {
  const [query, setQuery] = useState('')
  const [debounced, setDebounced] = useState('')
  const [picked, setPicked] = useState<Picked[]>(start)
  const { busy, error, run } = useSubmit()
  useEffect(() => {
    const t = window.setTimeout(() => setDebounced(query), 200)
    return () => window.clearTimeout(t)
  }, [query])
  const people = useAsync(() => api.chat.searchMembers(debounced), [debounced])
  // People already picked stay in sight even when they are not in the first results.
  const found = people.status === 'ready' ? people.data : []
  const rows = debounced ? found : [...start.filter((s) => !found.some((f) => f.id === s.id)), ...found]
  const toggle = (p: Picked) => { haptic('selection'); setPicked((list) => (list.some((x) => x.id === p.id) ? list.filter((x) => x.id !== p.id) : [...list, { id: p.id, name: p.name }])) }

  return (
    <BottomSheet title={title} onClose={onClose} detents>
      <div className="search" style={{ margin: '0 0 var(--s-4)' }}>
        <IconSearch size={20} />
        <input type="search" placeholder="Search people by name" aria-label="Search people by name" value={query} onChange={(e) => setQuery(e.target.value)} />
      </div>
      {error != null && <div style={{ marginBottom: 'var(--s-4)' }}><ErrorBanner error={error} /></div>}
      {people.status === 'loading' && <div aria-busy="true" aria-label="Loading people">{[0, 1, 2].map((i) => <div key={i} className="list-row"><Skeleton width={40} height={40} radius="50%" /><Skeleton width="50%" height={14} /></div>)}</div>}
      {people.status === 'error' && <ErrorBanner error={people.error} onRetry={people.reload} />}
      {people.status === 'ready' && rows.length === 0 && <p className="t-body-sm muted" style={{ padding: 'var(--s-5) 0', textAlign: 'center' }}>{debounced ? `No one matches “${debounced}”` : 'No people to show yet'}</p>}
      {people.status === 'ready' && (
        <ul className="people" role="list">
          {rows.map((p) => {
            const on = picked.some((x) => x.id === p.id)
            const job = (p as { jobTitle?: string }).jobTitle
            return (
              <li key={p.id}>
                <button type="button" className="list-row" role="checkbox" aria-checked={on} onClick={() => toggle(p)}>
                  <Avatar name={p.name} size={40} />
                  <span className="people__text"><span className="t-title-sm people__name">{p.name}</span>{job && <span className="t-caption muted">{job}</span>}</span>
                  <span className={`check${on ? ' is-on' : ''}`} aria-hidden="true">{on && <IconCheck size={16} />}</span>
                </button>
              </li>
            )
          })}
        </ul>
      )}
      <div className="sheet__cta"><Button loading={busy} onClick={() => void run(async () => { await onSave(picked) })}>{action(picked.length)}</Button></div>
    </BottomSheet>
  )
}

export function EditFlightSheet({ flight, onClose, onSaved }: { flight: Flight; onClose: () => void; onSaved: (f: Flight) => void }) {
  const [name, setName] = useState(flight.name)
  const [about, setAbout] = useState(flight.about ?? '')
  const { busy, error, run } = useSubmit()
  const clean = name.trim()
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!clean) return
    let next: Flight | undefined
    if (await run(async () => { next = await api.flights.update(flight.id, { name: clean, about }) }) && next) { track('flight_edited'); onSaved(next) }
  }
  return (
    <BottomSheet title="Edit flight" onClose={onClose}>
      <form className="stack" onSubmit={submit} noValidate>
        {error != null && <ErrorBanner error={error} />}
        <TextField label="Name" value={name} onChange={setName} maxLength={LIMITS.groupNameMax} autoFocus error={clean ? undefined : 'Give it a name'} hint={`${clean.length} of ${LIMITS.groupNameMax}`} />
        <TextField label="What it is for (optional)" value={about} onChange={setAbout} maxLength={120} />
        <Button type="submit" loading={busy} disabled={clean === flight.name && about.trim() === (flight.about ?? '')}>Save</Button>
      </form>
    </BottomSheet>
  )
}

/** Change when it hides, or bring a hidden one back with a new time. */
export function HideTimeSheet({ flight, onClose, onSaved }: { flight: Flight; onClose: () => void; onSaved: (f: Flight) => void }) {
  const [at, setAt] = useState<number | null>(flight.hidden ? Date.now() + LIMITS.flightDurationDays[1] * 86_400_000 : flight.hideAt)
  const { busy, error, run } = useSubmit()
  return (
    <BottomSheet title={flight.hidden ? 'Bring it back for how long?' : 'When should it hide?'} onClose={onClose}>
      <div className="stack-lg">
        {error != null && <ErrorBanner error={error} />}
        <HideAfter start={flight.hidden ? undefined : flight.hideAt} onChange={setAt} />
        <Button loading={busy} disabled={at === null} onClick={async () => {
          let next: Flight | undefined
          if (await run(async () => { next = await api.flights.update(flight.id, { hideAt: at! }) }) && next) { haptic('light'); track(flight.hidden ? 'flight_brought_back' : 'flight_time_changed'); onSaved(next) }
        }}>{flight.hidden ? 'Bring back' : 'Save'}</Button>
      </div>
    </BottomSheet>
  )
}

/** Who does a task: no one in particular, or one of the people in the flight. */
export function AssigneeField({ people, value, onChange }: { people: Picked[]; value: string; onChange: (id: string) => void }) {
  return (
    <div className="field">
      <label className="field__label" htmlFor="task-who">Who does it (optional)</label>
      <select id="task-who" className="field__input" value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">Anyone</option>
        {people.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
      </select>
    </div>
  )
}

export function AddTaskSheet({ people, onClose, onAdd }: { people: Picked[]; onClose: () => void; onAdd: (title: string, assigneeId?: string) => Promise<unknown> | void }) {
  const [title, setTitle] = useState('')
  const [who, setWho] = useState('')
  const [touched, setTouched] = useState(false)
  const { busy, error, run } = useSubmit()
  return (
    <BottomSheet title="Add a task" onClose={onClose}>
      <form className="stack" noValidate onSubmit={(e) => {
        e.preventDefault()
        setTouched(true)
        if (title.trim()) void run(async () => { await onAdd(title.trim(), who || undefined) })
      }}>
        {error != null && <ErrorBanner error={error} />}
        <TextField label="Task" value={title} onChange={setTitle} maxLength={LIMITS.taskTitleMax} autoFocus error={touched && !title.trim() ? 'Say what needs doing' : undefined} />
        <AssigneeField people={people} value={who} onChange={setWho} />
        <Button type="submit" loading={busy}>Add task</Button>
      </form>
    </BottomSheet>
  )
}

export function RemoveTaskSheet({ flight, task, onClose, onRemoved }: { flight: Flight; task: FlightTask; onClose: () => void; onRemoved: (f: Flight) => void }) {
  const { busy, error, run } = useSubmit()
  return (
    <BottomSheet title="Remove this task?" onClose={onClose}>
      <div className="stack">
        {error != null && <ErrorBanner error={error} />}
        <p className="t-body">{task.title}</p>
        <Button variant="destructive" loading={busy} onClick={async () => {
          let next: Flight | undefined
          if (await run(async () => { next = await api.flights.removeTask(flight.id, task.id) }) && next) { track('flight_task_removed'); onRemoved(next) }
        }}>Remove task</Button>
        <Button variant="tertiary" onClick={onClose}>Keep it</Button>
      </div>
    </BottomSheet>
  )
}

/** Hide now, leave or delete: each says what happens before it does. */
export function EndFlightSheet({ flight, kind, onClose, onHidden, onLeft, onDeleted }: { flight: Flight; kind: 'hide' | 'leave' | 'delete'; onClose: () => void; onHidden: (f: Flight) => void; onLeft: () => void; onDeleted: (d: DeletedGroup) => void }) {
  const { busy, error, run } = useSubmit()
  const text = {
    hide: { title: `Hide ${flight.name} now?`, body: 'It moves to Hidden for everyone in it and its chat leaves the chat list. You can bring it back.', action: 'Hide now' },
    leave: { title: `Leave ${flight.name}?`, body: 'It disappears from your list and you stop getting its messages. The others keep it.', action: 'Leave flight' },
    delete: { title: `Delete ${flight.name}?`, body: `Its chat, files and tasks are deleted for everyone in it. You can undo for ${LIMITS.undoWindowSeconds} seconds right after.`, action: 'Delete flight' },
  }[kind]
  const go = async () => {
    let hidden: Flight | undefined
    let deleted: DeletedGroup | undefined
    const ok = await run(async () => {
      if (kind === 'hide') hidden = await api.flights.hide(flight.id)
      else if (kind === 'leave') await api.flights.leave(flight.id)
      else deleted = await api.flights.remove(flight.id)
    })
    if (!ok) return
    haptic(kind === 'delete' ? 'warning' : 'light')
    track(`flight_${{ hide: 'hidden', leave: 'left', delete: 'deleted' }[kind]}` as 'flight_hidden')
    if (hidden) onHidden(hidden)
    else if (deleted) onDeleted(deleted)
    else onLeft()
  }
  return (
    <BottomSheet title={text.title} onClose={onClose}>
      <div className="stack">
        {error != null && <ErrorBanner error={error} />}
        {kind === 'delete' ? <Banner kind="error">{text.body}</Banner> : <p className="t-body-sm muted">{text.body}</p>}
        <Button variant={kind === 'hide' ? 'primary' : 'destructive'} loading={busy} onClick={() => void go()}>{text.action}</Button>
        <Button variant="tertiary" onClick={onClose}>Cancel</Button>
      </div>
    </BottomSheet>
  )
}
