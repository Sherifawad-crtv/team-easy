import { useState } from 'react'
import { LIMITS } from '../../config/limits'
import { TextField } from '../../design/ui'
import { haptic } from '../../design/haptics'
import { dateText, fromDateTime, timeText } from '../calendar/dates'
import { durationLabel, hideDate } from './hide'

const DAY = 86_400_000

/** GRP-04: how long a flight stays. Quick choices, or an exact day and time. Hands back `null` while the date is not usable. */
export function HideAfter({ onChange, start }: { onChange: (hideAt: number | null) => void; start?: number }) {
  const [days, setDays] = useState<number | 'custom'>(start ? 'custom' : LIMITS.flightDurationDays[1])
  const first = start && start > Date.now() ? start : Date.now() + LIMITS.flightDurationDays[1] * DAY
  const [date, setDate] = useState(dateText(first))
  const [clock, setClock] = useState(timeText(first))
  const at = days === 'custom' ? fromDateTime(date, clock) : Date.now() + days * DAY
  const problem = (ms: number) => (!Number.isFinite(ms) ? 'Pick a day and a time' : ms <= Date.now() ? 'Pick a time that is still to come' : ms > Date.now() + LIMITS.flightMaxDays * DAY ? `Pick a day within ${LIMITS.flightMaxDays} days` : undefined)
  const send = (ms: number) => onChange(problem(ms) ? null : ms)
  const error = days === 'custom' ? problem(at) : undefined

  return (
    <div className="stack">
      <div className="chips chips--wrap" role="group" aria-label="How long it stays">
        {LIMITS.flightDurationDays.map((d) => (
          <button key={d} type="button" className="chip" aria-pressed={days === d} onClick={() => { haptic('selection'); setDays(d); send(Date.now() + d * DAY) }}>{durationLabel(d)}</button>
        ))}
        <button type="button" className="chip" aria-pressed={days === 'custom'} onClick={() => { haptic('selection'); setDays('custom'); send(fromDateTime(date, clock)) }}>Pick a date</button>
      </div>
      {days === 'custom' && (
        <div className="field-pair">
          <TextField label="Day" type="date" value={date} min={dateText(Date.now())} onChange={(v) => { setDate(v); send(fromDateTime(v, clock)) }} error={error} />
          <TextField label="Time" type="time" value={clock} onChange={(v) => { setClock(v); send(fromDateTime(date, v)) }} />
        </div>
      )}
      {!error && <p className="t-body-sm muted">It hides itself on {hideDate(at)}. Nothing is deleted then, and you can bring it back.</p>}
    </div>
  )
}
