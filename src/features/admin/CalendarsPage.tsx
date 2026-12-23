import { useMemo, useState, type FormEvent } from 'react'
import { api } from '../../data'
import type { CalendarEvent, CalendarInfo } from '../../data/types'
import { Banner, BottomSheet, Button, IconButton, Skeleton, TextField } from '../../design/ui'
import { IconPlus, IconTrash } from '../../design/icons'
import { track } from '../../analytics'
import { useAsync } from '../../state/useAsync'
import { useReviewRole } from '../../state/useReviewRole'
import { useSubmit } from '../../state/useSubmit'
import { ErrorBanner } from '../auth/AuthFrame'
import { AssignSheet } from '../calendar/CalendarSheets'
import { dateText, eventTime, fromDateTime as at, timeText } from '../calendar/dates'
import { PageHead } from './AdminShell'

const DAY = 86_400_000
const day = (ms: number) => new Date(ms).toLocaleDateString([], { weekday: 'short', day: 'numeric', month: 'short' })

function CalendarFormSheet({ calendar, onClose, onSaved }: { calendar?: CalendarInfo; onClose: () => void; onSaved: () => void }) {
  const [name, setName] = useState(calendar?.name ?? '')
  const [description, setDescription] = useState(calendar?.description ?? '')
  const [tone, setTone] = useState(calendar?.tone ?? 0)
  const [touched, setTouched] = useState(false)
  const { busy, error, run } = useSubmit()
  return (
    <BottomSheet title={calendar ? `Edit ${calendar.name}` : 'New calendar'} onClose={onClose}>
      <form className="stack" noValidate onSubmit={async (e: FormEvent) => {
        e.preventDefault()
        setTouched(true)
        if (!name.trim()) return
        if (await run(() => (calendar ? api.calendar.updateCalendar(calendar.id, { name, description, tone }) : api.calendar.createCalendar({ name, description, tone })))) { track(calendar ? 'admin_calendar_edited' : 'admin_calendar_created'); onSaved() }
      }}>
        {error != null && <ErrorBanner error={error} />}
        <TextField label="Name" value={name} onChange={setName} autoFocus maxLength={30} error={touched && !name.trim() ? 'Give it a name' : undefined} />
        <TextField label="What it is for (optional)" value={description} onChange={setDescription} maxLength={80} />
        <div role="radiogroup" aria-label="Colour" className="swatches">
          {[0, 1, 2, 3, 4].map((t) => <button key={t} type="button" role="radio" aria-checked={tone === t} aria-label={`Colour ${t + 1}`} className="swatch" style={{ background: `var(--sender-${t})` }} onClick={() => setTone(t)} />)}
        </div>
        {!calendar && <p className="t-body-sm muted">You are the first person it is assigned to. Assign others after.</p>}
        <Button type="submit" loading={busy}>{calendar ? 'Save' : 'Create calendar'}</Button>
      </form>
    </BottomSheet>
  )
}

function DeleteCalendarSheet({ calendar, onClose, onDeleted }: { calendar: CalendarInfo; onClose: () => void; onDeleted: () => void }) {
  const { busy, error, run } = useSubmit()
  return (
    <BottomSheet title={`Delete ${calendar.name}?`} onClose={onClose}>
      <div className="stack">
        {error != null && <ErrorBanner error={error} />}
        <Banner kind="error">The calendar and all its events disappear for {calendar.assignedCount === 1 ? 'the person who has it' : `all ${calendar.assignedCount} people who have it`}. This can't be undone.</Banner>
        <Button variant="destructive" loading={busy} onClick={async () => { if (await run(() => api.calendar.deleteCalendar(calendar.id))) { track('admin_calendar_deleted'); onDeleted() } }}>Delete calendar</Button>
        <Button variant="tertiary" onClick={onClose}>Keep it</Button>
      </div>
    </BottomSheet>
  )
}

function DeleteEventSheet({ event, onClose, onDeleted }: { event: CalendarEvent; onClose: () => void; onDeleted: () => void }) {
  const { busy, error, run } = useSubmit()
  return (
    <BottomSheet title={`Delete ${event.title}?`} onClose={onClose}>
      <div className="stack">
        {error != null && <ErrorBanner error={error} />}
        <p className="t-body-sm muted">{day(event.start)}, {eventTime(event)}. It disappears for everyone who has this calendar.</p>
        <Button variant="destructive" loading={busy} onClick={async () => { if (await run(() => api.calendar.deleteEvent(event.id))) { track('admin_event_deleted'); onDeleted() } }}>Delete event</Button>
        <Button variant="tertiary" onClick={onClose}>Keep it</Button>
      </div>
    </BottomSheet>
  )
}

function EventFormSheet({ event, calendars, onClose, onSaved }: { event?: CalendarEvent; calendars: CalendarInfo[]; onClose: () => void; onSaved: () => void }) {
  const [calendarId, setCalendarId] = useState(event?.calendarId ?? calendars[0]?.id ?? '')
  const [title, setTitle] = useState(event?.title ?? '')
  const [date, setDate] = useState(dateText(event?.start ?? Date.now()))
  const [allDay, setAllDay] = useState(event?.allDay ?? false)
  const [start, setStart] = useState(event && !event.allDay ? timeText(event.start) : '10:00')
  const [end, setEnd] = useState(event && !event.allDay ? timeText(event.end) : '11:00')
  const [location, setLocation] = useState(event?.location ?? '')
  const [description, setDescription] = useState(event?.description ?? '')
  const [touched, setTouched] = useState(false)
  const { busy, error, run } = useSubmit()
  const problem = !title.trim() ? 'Give it a title' : !allDay && end <= start ? 'It has to end after it starts' : undefined
  return (
    <BottomSheet title={event ? 'Edit event' : 'New event'} onClose={onClose}>
      <form className="stack" noValidate onSubmit={async (e: FormEvent) => {
        e.preventDefault()
        setTouched(true)
        if (problem) return
        const startMs = allDay ? at(date, '00:00') : at(date, start)
        const endMs = allDay ? at(date, '23:59') : at(date, end)
        const data = { calendarId, title: title.trim(), start: startMs, end: endMs, allDay, location: location.trim() || undefined, description: description.trim() || undefined }
        if (await run(() => (event ? api.calendar.updateEvent(event.id, data) : api.calendar.createEvent(data)))) { track(event ? 'admin_event_edited' : 'admin_event_created'); onSaved() }
      }}>
        {error != null && <ErrorBanner error={error} />}
        <div>
          <label className="field__label" htmlFor="ev-cal">Calendar</label>
          <select id="ev-cal" className="field__input" value={calendarId} onChange={(e) => setCalendarId(e.target.value)}>
            {calendars.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <TextField label="Title" value={title} onChange={setTitle} autoFocus error={touched ? problem : undefined} />
        <TextField label="Date" type="date" value={date} onChange={setDate} />
        <label className="check-row"><input type="checkbox" checked={allDay} onChange={(e) => setAllDay(e.target.checked)} /> All day</label>
        {!allDay && (
          <div className="row-flex" style={{ gap: 'var(--s-4)' }}>
            <TextField label="Starts" type="time" value={start} onChange={setStart} />
            <TextField label="Ends" type="time" value={end} onChange={setEnd} />
          </div>
        )}
        <TextField label="Where (optional)" value={location} onChange={setLocation} />
        <TextField label="Details (optional)" value={description} onChange={setDescription} />
        <Button type="submit" loading={busy}>{event ? 'Save' : 'Add event'}</Button>
      </form>
    </BottomSheet>
  )
}

/** Calendars (CAL-01, 02): make, edit and delete them, choose who has them, and look after one-off events. */
export function CalendarsPage() {
  const role = useReviewRole()
  const cals = useAsync(() => api.calendar.calendars(), [role])
  const events = useAsync(() => { const from = new Date().setHours(0, 0, 0, 0); return api.calendar.events(from, from + 30 * DAY) }, [role])
  const [dialog, setDialog] = useState<'calendar' | 'event' | null>(null)
  const [assigning, setAssigning] = useState<CalendarInfo | null>(null)
  const [editCal, setEditCal] = useState<CalendarInfo | null>(null)
  const [deleteCal, setDeleteCal] = useState<CalendarInfo | null>(null)
  const [editEvent, setEditEvent] = useState<CalendarEvent | null>(null)
  const [deleteEvent, setDeleteEvent] = useState<CalendarEvent | null>(null)
  const calendars = cals.status === 'ready' ? cals.data : []
  const name = useMemo(() => new Map(calendars.map((c) => [c.id, c])), [calendars])
  const reload = () => { cals.reload(); events.reload() }

  return (
    <div className="admin__page">
      <PageHead title="Calendars" sub="Choose who sees which calendar, and add events"
        action={<span className="row-flex" style={{ gap: 'var(--s-3)' }}>
          <Button variant="secondary" block={false} onClick={() => setDialog('calendar')}><IconPlus size={18} /> New calendar</Button>
          <Button block={false} disabled={calendars.length === 0} onClick={() => setDialog('event')}><IconPlus size={18} /> New event</Button>
        </span>} />
      {cals.status === 'loading' && <div aria-busy="true" aria-label="Loading calendars">{[0, 1, 2].map((i) => <Skeleton key={i} height={52} radius={12} />)}</div>}
      {cals.status === 'error' && <ErrorBanner error={cals.error} onRetry={cals.reload} />}
      {cals.status === 'ready' && calendars.length === 0 && <Banner kind="info" title="No calendars yet">Make one, then assign it to the people who should see it.</Banner>}
      {calendars.length > 0 && (
        <div className="atable-wrap">
          <table className="atable">
            <caption className="sr-only">Calendars</caption>
            <thead><tr><th scope="col">Calendar</th><th scope="col">About</th><th scope="col">People</th><th scope="col"><span className="sr-only">Actions</span></th></tr></thead>
            <tbody>
              {calendars.map((c) => (
                <tr key={c.id}>
                  <th scope="row"><span className="atable__name"><span className="cal-dot" style={{ background: `var(--sender-${c.tone})` }} aria-hidden="true" /> {c.name}</span></th>
                  <td className="muted">{c.description || '—'}</td>
                  <td>{c.assignedCount}</td>
                  <td className="atable__actions">
                    <Button variant="tertiary" block={false} onClick={() => setAssigning(c)}>Assign people</Button>
                    <Button variant="tertiary" block={false} onClick={() => setEditCal(c)}>Edit</Button>
                    <IconButton label={`Delete ${c.name}`} title="Delete" onClick={() => setDeleteCal(c)}><IconTrash size={20} /></IconButton>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <section className="admin__section" aria-label="Upcoming events">
        <h2 className="t-title-sm">Next 30 days</h2>
        {events.status === 'loading' && <Skeleton height={52} radius={12} />}
        {events.status === 'error' && <ErrorBanner error={events.error} onRetry={events.reload} />}
        {events.status === 'ready' && events.data.length === 0 && <p className="t-body-sm muted">No events in the next 30 days.</p>}
        {events.status === 'ready' && events.data.length > 0 && (
          <div className="atable-wrap">
            <table className="atable">
              <caption className="sr-only">Upcoming events</caption>
              <thead><tr><th scope="col">When</th><th scope="col">Event</th><th scope="col">Calendar</th><th scope="col">Type</th><th scope="col"><span className="sr-only">Actions</span></th></tr></thead>
              <tbody>
                {events.data.slice(0, 40).map((e: CalendarEvent) => (
                  <tr key={e.id}>
                    <td>{day(e.start)}<span className="t-caption muted" style={{ display: 'block' }}>{eventTime(e)}</span></td>
                    <th scope="row">{e.title}{e.location && <span className="t-caption muted" style={{ display: 'block' }}>{e.location}</span>}</th>
                    <td>{name.get(e.calendarId)?.name ?? '—'}</td>
                    <td><span className="tag">{e.oneOff ? 'One-off' : 'Recurring'}</span></td>
                    <td className="atable__actions">{e.oneOff && <><Button variant="tertiary" block={false} onClick={() => setEditEvent(e)}>Edit</Button><IconButton label={`Delete ${e.title}`} title="Delete" onClick={() => setDeleteEvent(e)}><IconTrash size={20} /></IconButton></>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {dialog === 'calendar' && <CalendarFormSheet onClose={() => setDialog(null)} onSaved={() => { setDialog(null); reload() }} />}
      {dialog === 'event' && <EventFormSheet calendars={calendars} onClose={() => setDialog(null)} onSaved={() => { setDialog(null); reload() }} />}
      {editCal && <CalendarFormSheet calendar={editCal} onClose={() => setEditCal(null)} onSaved={() => { setEditCal(null); reload() }} />}
      {deleteCal && <DeleteCalendarSheet calendar={deleteCal} onClose={() => setDeleteCal(null)} onDeleted={() => { setDeleteCal(null); reload() }} />}
      {editEvent && <EventFormSheet event={editEvent} calendars={calendars} onClose={() => setEditEvent(null)} onSaved={() => { setEditEvent(null); reload() }} />}
      {deleteEvent && <DeleteEventSheet event={deleteEvent} onClose={() => setDeleteEvent(null)} onDeleted={() => { setDeleteEvent(null); reload() }} />}
      {assigning && <AssignSheet calendar={assigning} onClose={() => setAssigning(null)} onSaved={() => { setAssigning(null); reload() }} />}
    </div>
  )
}
