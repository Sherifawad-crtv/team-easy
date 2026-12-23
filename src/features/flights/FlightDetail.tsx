import { useState } from 'react'
import { api } from '../../data'
import type { DeletedGroup, Flight, FlightParty, FlightTask } from '../../data/types'
import { Avatar, BackButton, Banner, Button, IconButton, PresenceTag, SettingsGroup, SettingsRow } from '../../design/ui'
import { IconChat, IconCheck, IconClose, IconEyeOff, IconFlight, IconLeave, IconPen, IconPlus, IconTimer, IconTrash } from '../../design/icons'
import { haptic } from '../../design/haptics'
import { track } from '../../analytics'
import { useSubmit } from '../../state/useSubmit'
import { ErrorBanner } from '../auth/AuthFrame'
import { PersonSheet } from '../chat/PersonSheet'
import { listTime } from '../chat/format'
import { daysLeftLabel } from '../data/retention'
import { AddTaskSheet, EditFlightSheet, EndFlightSheet, HideTimeSheet, PickPeopleSheet, RemoveTaskSheet } from './FlightSheets'
import { hideDate, hideLabel } from './hide'

type Sheet = 'edit' | 'time' | 'people' | 'task' | 'hide' | 'leave' | 'delete' | null

interface Props {
  flight: Flight
  onBack: () => void
  onOpenChat: (conversationId: string) => void
  onChanged: (f: Flight) => void
  onLeft: () => void
  onDeleted: (d: DeletedGroup) => void
}

/** One flight: its tasks and progress, the people in it, and when it hides itself (GRP-03, GRP-04). */
export function FlightDetail({ flight, onBack, onOpenChat, onChanged, onLeft, onDeleted }: Props) {
  const [sheet, setSheet] = useState<Sheet>(null)
  const [person, setPerson] = useState<FlightParty | null>(null)
  const [removing, setRemoving] = useState<FlightTask | null>(null)
  const chat = useSubmit()
  const tick = useSubmit()
  const close = () => setSheet(null)
  const saved = (f: Flight) => { close(); onChanged(f) }
  const total = flight.tasks.length
  const done = flight.tasksDone
  const allDone = total > 0 && done === total
  const owner = flight.parties.find((p) => p.isOwner)

  const openChat = async () => {
    let id: string | undefined
    if (await chat.run(async () => { id = (await api.flights.openChat(flight.id)).id }) && id) onOpenChat(id)
  }
  // The tick shows at once. If it doesn't reach the server, it goes back.
  const toggle = async (t: FlightTask) => {
    if (flight.hidden) return
    haptic(t.done ? 'selection' : 'success')
    onChanged({ ...flight, tasks: flight.tasks.map((x) => (x.id === t.id ? { ...x, done: !t.done } : x)), tasksDone: done + (t.done ? -1 : 1) })
    let next: Flight | undefined
    if (await tick.run(async () => { next = await api.flights.setTaskDone(flight.id, t.id, !t.done) }) && next) { track('flight_task_ticked', { done: !t.done }); onChanged(next) }
    else onChanged(flight)
  }

  return (
    <main className="gdetail fade-in" aria-label={flight.name}>
      <header className="gdetail__bar">
        <span className="convo__back"><BackButton onClick={onBack} label="Back to flights" animated={false} /></span>
        <h2 className="gdetail__barTitle">Flight</h2>
      </header>

      <div className="gdetail__body stack-lg">
        <section className="ghead">
          <Avatar name={flight.name} size={72} group icon={<IconFlight size={32} />} />
          <h1 className="t-title ghead__name">{flight.name}{flight.canManage && !flight.hidden && <span className="ghead__edit"><IconButton label="Edit name and description" title="Edit" onClick={() => setSheet('edit')}><IconPen size={20} /></IconButton></span>}</h1>
          {flight.about && <p className="t-body-sm muted">{flight.about}</p>}
          <p className="t-body-sm muted">{flight.parties.length} {flight.parties.length === 1 ? 'person' : 'people'}{owner && ` · Started by ${owner.isMe ? 'you' : owner.name}`}</p>
        </section>

        {flight.hidden && (
          <Banner kind="info" title="This flight is hidden" actionLabel={flight.canManage ? 'Bring it back' : undefined} onAction={() => setSheet('time')}>
            Its chat is out of your chat list.{flight.deleteAt ? ` It is deleted in ${daysLeftLabel(flight.deleteAt).text.replace(' left', '')}.` : ''}
          </Banner>
        )}
        {allDone && !flight.hidden && (
          <Banner kind="success" title="Every task is done" actionLabel={flight.canManage ? 'Hide it now' : undefined} onAction={() => setSheet('hide')}>{hideLabel(flight.hideAt)} by itself.</Banner>
        )}
        {chat.error != null && <ErrorBanner error={chat.error} onRetry={() => void openChat()} />}

        <Button loading={chat.busy} onClick={() => void openChat()}><IconChat size={18} /> Open chat</Button>

        <section aria-label="Tasks">
          <div className="meter-head">
            <h2 className="t-title-sm">Tasks</h2>
            {total > 0 && <span className="t-body-sm muted">{done} of {total} done</span>}
          </div>
          {total > 0 && (
            <div className="meter" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={done} aria-label="Tasks done">
              <span className={`meter__fill${allDone ? ' is-done' : ''}`} style={{ width: `${(done / total) * 100}%` }} />
            </div>
          )}
          {tick.error != null && <div className="mt"><ErrorBanner error={tick.error} /></div>}
          {total === 0 && <p className="t-body-sm muted mt">No tasks yet. Add what has to happen and tick things off together.</p>}
          {total > 0 && (
            <ul className="card tasks" role="list">
              {flight.tasks.map((t) => (
                <li key={t.id} className="task">
                  <button type="button" className="task__main" role="checkbox" aria-checked={t.done} disabled={flight.hidden} onClick={() => void toggle(t)}>
                    <span className={`check check--round${t.done ? ' is-on' : ''}`} aria-hidden="true">{t.done && <IconCheck size={16} />}</span>
                    <span className="people__text">
                      <span className={`task__title${t.done ? ' is-done' : ''}`}>{t.title}</span>
                      {(t.assigneeName || t.done) && <span className="t-caption muted">{t.done && t.doneBy ? `Done by ${t.doneBy}${t.doneAt ? `, ${listTime(t.doneAt)}` : ''}` : t.assigneeName}</span>}
                    </span>
                  </button>
                  {flight.canManage && !flight.hidden && <IconButton label={`Remove ${t.title}`} title="Remove" onClick={() => setRemoving(t)}><IconClose size={18} /></IconButton>}
                </li>
              ))}
            </ul>
          )}
          {!flight.hidden && <div className="mt"><Button variant="secondary" onClick={() => setSheet('task')}><IconPlus size={18} /> Add a task</Button></div>}
        </section>

        {!flight.hidden && (
          <SettingsGroup footer={flight.canManage ? undefined : 'Whoever started it, or an admin, can change this.'}>
            <SettingsRow icon={<IconTimer size={20} />} title={hideLabel(flight.hideAt)} subtitle={hideDate(flight.hideAt)} onClick={flight.canManage ? () => setSheet('time') : undefined} />
          </SettingsGroup>
        )}

        <section aria-label="People">
          <div className="meter-head">
            <h2 className="t-title-sm">People</h2>
            {flight.canManage && !flight.hidden && <Button variant="tertiary" block={false} onClick={() => setSheet('people')}><IconPlus size={18} /> Add or remove</Button>}
          </div>
          <ul className="people" role="list">
            {flight.parties.map((p) => (
              <li key={p.id} className="member">
                <button type="button" className="member__open" disabled={p.isMe} onClick={() => setPerson(p)}>
                  <Avatar name={p.name} size={40} presence={p.presence} />
                  <span className="people__text">
                    <span className="t-title-sm people__name">{p.name}{p.isMe && <span className="muted"> (you)</span>}</span>
                    {p.jobTitle && <span className="t-caption muted">{p.jobTitle}</span>}
                  </span>
                  {!p.isMe && <PresenceTag presence={p.presence} />}
                </button>
              </li>
            ))}
          </ul>
        </section>

        <section className="stack" aria-label="More">
          {flight.canManage && !flight.hidden && <Button variant="outlined" onClick={() => setSheet('hide')}><IconEyeOff size={18} /> Hide now</Button>}
          {!owner?.isMe && <Button variant="outlined" onClick={() => setSheet('leave')}><IconLeave size={18} /> Leave flight</Button>}
          {flight.canManage && <Button variant="destructive" onClick={() => setSheet('delete')}><IconTrash size={18} /> Delete flight</Button>}
        </section>
      </div>

      {sheet === 'edit' && <EditFlightSheet flight={flight} onClose={close} onSaved={saved} />}
      {sheet === 'time' && <HideTimeSheet flight={flight} onClose={close} onSaved={saved} />}
      {sheet === 'task' && <AddTaskSheet people={flight.parties} onClose={close} onAdd={async (title, who) => { const f = await api.flights.addTask(flight.id, title, who); track('flight_task_added'); saved(f) }} />}
      {sheet === 'people' && (
        <PickPeopleSheet title="Who is in it?" start={flight.parties.filter((p) => !p.isMe && !p.isOwner)} action={(n) => `Save (${n + flight.parties.filter((p) => p.isMe || p.isOwner).length} people)`} onClose={close}
          onSave={async (people) => { const f = await api.flights.update(flight.id, { memberIds: people.map((p) => p.id) }); track('flight_people_changed', { count: f.parties.length }); saved(f) }} />
      )}
      {(sheet === 'hide' || sheet === 'leave' || sheet === 'delete') && (
        <EndFlightSheet flight={flight} kind={sheet} onClose={close} onHidden={saved} onLeft={() => { close(); onLeft() }} onDeleted={(d) => { close(); onDeleted(d) }} />
      )}
      {removing && <RemoveTaskSheet flight={flight} task={removing} onClose={() => setRemoving(null)} onRemoved={(f) => { setRemoving(null); onChanged(f) }} />}
      {person && <PersonSheet person={person} onClose={() => setPerson(null)} />}
    </main>
  )
}
