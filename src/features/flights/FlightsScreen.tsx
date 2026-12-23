import { useCallback, useRef, useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import { api } from '../../data'
import { LIMITS } from '../../config/limits'
import type { DeletedGroup, Flight } from '../../data/types'
import { Avatar, Badge, Button, Skeleton, Snackbar } from '../../design/ui'
import { IconChevronDown, IconChevronRight, IconFlight, IconPlus } from '../../design/icons'
import { PullToRefresh } from '../../design/PullToRefresh'
import { useEdgeSwipeBack } from '../../design/swipe'
import { track } from '../../analytics'
import { useKept } from '../../state/useKept'
import { useMedia } from '../../state/useMedia'
import { useAsync } from '../../state/useAsync'
import { useReviewRole } from '../../state/useReviewRole'
import { useSubmit } from '../../state/useSubmit'
import { ErrorBanner } from '../auth/AuthFrame'
import { GroupsTabs } from '../groups/GroupsTabs'
import { FlightDetail } from './FlightDetail'
import { hideLabel } from './hide'

function Row({ flight: f, active, onOpen }: { flight: Flight; active: boolean; onOpen: (id: string) => void }) {
  const total = f.tasks.length
  return (
    <button type="button" className={`chat-row flight-row${active ? ' chat-row--active' : ''}`} aria-current={active ? 'page' : undefined} onClick={() => onOpen(f.id)}>
      <Avatar name={f.name} size={48} group icon={<IconFlight size={24} />} />
      <span className="chat-row__main">
        <span className="chat-row__top"><span className="chat-row__title">{f.name}</span></span>
        <span className="chat-row__bottom">
          <span className="chat-row__preview">{total ? `${f.tasksDone} of ${total} tasks done` : 'No tasks yet'} · {f.hidden ? 'Hidden' : hideLabel(f.hideAt)}</span>
          <Badge count={f.unread} />
        </span>
        {total > 0 && <span className="meter" aria-hidden="true"><span className={`meter__fill${f.tasksDone === total ? ' is-done' : ''}`} style={{ width: `${(f.tasksDone / total) * 100}%` }} /></span>}
      </span>
    </button>
  )
}

/** Flights: short-lived groups for one job. The list on phones, list plus the open flight on desktop. */
export function FlightsScreen() {
  const { id } = useParams()
  const navigate = useNavigate()
  const location = useLocation()
  const fromChat = (location.state as { from?: string } | null)?.from === 'chat'
  const role = useReviewRole()
  const list = useAsync(() => api.flights.list(), [role], 'flights')
  const phone = useMedia('(max-width: 1023.98px)')
  const root = useRef<HTMLDivElement>(null)
  const scroller = useRef<HTMLDivElement>(null)
  const shownId = useKept(id, phone ? 380 : 0)
  const back = () => (fromChat ? navigate(-1) : navigate('/groups/flights'))
  useEdgeSwipeBack(root, phone && Boolean(id), back)
  const [showHidden, setShowHidden] = useState(false)
  const [undo, setUndo] = useState<DeletedGroup | null>(null)
  const undoAction = useSubmit()
  const clearUndo = useCallback(() => setUndo(null), [])

  const flights = list.status === 'ready' ? list.data : []
  const live = flights.filter((f) => !f.hidden)
  const hidden = flights.filter((f) => f.hidden)
  const current = flights.find((f) => f.id === shownId)
  const open = (fid: string) => { track('flight_opened'); navigate(`/groups/flights/${fid}`) }
  const create = () => navigate('/groups/flights/new')
  const changed = (f: Flight) => list.patch((prev) => prev.map((x) => (x.id === f.id ? f : x)))
  const gone = (fid: string) => { navigate('/groups/flights'); list.patch((prev) => prev.filter((x) => x.id !== fid)) }

  return (
    <div className="chats" data-open={id ? 'true' : 'false'} ref={root}>
      <section className="chats__list" aria-label="Flights">
        <header className="bar">
          <h1 className="bar__title">Groups</h1>
          <button type="button" className="newchat" aria-label="New flight" onClick={create}><IconPlus size={22} /></button>
        </header>
        <div className="chats__scroll" ref={scroller}>
          <PullToRefresh onRefresh={list.refresh} scroller={scroller}>
            <GroupsTabs value="flights" />
            {list.status === 'loading' && <div aria-busy="true" aria-label="Loading flights">{[0, 1, 2].map((i) => <div key={i} className="list-row"><Skeleton width={48} height={48} radius={16} /><Skeleton width="60%" height={14} /></div>)}</div>}
            {list.status === 'error' && <div style={{ padding: 'var(--s-5)' }}><ErrorBanner error={list.error} onRetry={list.reload} /></div>}
            {list.status === 'ready' && live.length === 0 && (
              <div className="empty">
                <span className="empty__icon"><IconFlight size={40} /></span>
                <h2 className="t-title">No flights right now</h2>
                <p className="t-body-sm muted">A flight is a short-lived group for one job: the people involved, a chat and a list of tasks. It hides itself when the time you set is up.</p>
                <Button block={false} onClick={create}>Start a flight</Button>
              </div>
            )}
            {live.length > 0 && <div role="list">{live.map((f) => <div role="listitem" key={f.id}><Row flight={f} active={f.id === id} onOpen={open} /></div>)}</div>}
            {hidden.length > 0 && (
              <section className="garchived" aria-label="Hidden flights">
                <button type="button" className="garchived__head" aria-expanded={showHidden} onClick={() => setShowHidden((v) => !v)}>
                  {showHidden ? <IconChevronDown size={18} /> : <IconChevronRight size={18} />} Hidden ({hidden.length})
                </button>
                {showHidden && <div role="list">{hidden.map((f) => <div role="listitem" key={f.id}><Row flight={f} active={f.id === id} onOpen={open} /></div>)}</div>}
              </section>
            )}
          </PullToRefresh>
        </div>
      </section>

      {phone && id && <div className="chats__edge" aria-hidden="true" />}
      <section className="chats__pane" aria-label="Flight">
        {current ? (
          <FlightDetail key={current.id} flight={current} onBack={back} onOpenChat={(c) => navigate(`/chats/${c}`)} onChanged={changed} onLeft={() => gone(current.id)} onDeleted={(d) => { setUndo(d); gone(current.id) }} />
        ) : shownId && list.status === 'ready' ? (
          <div className="empty"><h2 className="t-title">That flight isn't available</h2><p className="t-body-sm muted">It may have been deleted, or you left it.</p><Button variant="secondary" block={false} onClick={() => navigate('/groups/flights')}>See your flights</Button></div>
        ) : shownId && list.status === 'error' ? (
          <div style={{ padding: 'var(--s-5)' }}><ErrorBanner error={list.error} onRetry={list.reload} /></div>
        ) : shownId ? (
          <div className="empty" aria-busy="true"><p className="t-body-sm muted">Loading…</p></div>
        ) : (
          <div className="empty empty--pane">
            <span className="empty__icon"><IconFlight size={40} /></span>
            <h2 className="t-title">Pick a flight</h2>
            <p className="t-body-sm muted">Choose one on the left to see its tasks and people.</p>
          </div>
        )}
      </section>

      {undo && (
        <Snackbar message={`“${undo.name}” deleted`} actionLabel={undoAction.busy ? 'Undoing…' : 'Undo'} durationMs={LIMITS.undoWindowSeconds * 1000} onDone={clearUndo}
          onAction={async () => { const token = undo.undoToken; if (await undoAction.run(() => api.flights.undoDelete(token))) { track('flight_delete_undone'); setUndo(null); void list.refresh() } }} />
      )}
      {undoAction.error != null && undo && <div className="gerror"><ErrorBanner error={undoAction.error} /></div>}
    </div>
  )
}
