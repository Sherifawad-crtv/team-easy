import { useCallback, useMemo, useRef, useState, type ReactNode } from 'react'
import { haptic } from '../../design/haptics'
import { Avatar, BackButton, Badge, BottomSheet, Button, Skeleton, Snackbar, useOnline } from '../../design/ui'
import { IconArchive, IconBell, IconChevronRight, IconDoubleTick, IconFlight, IconMegaphone, IconMute, IconPeople, IconSearch, IconUnarchive, IconUnread } from '../../design/icons'
import { api } from '../../data'
import { useMedia } from '../../state/useMedia'
import { useFlip } from '../../design/useFlip'
import { useSlide } from '../../design/useSlide'
import { SwipeRow } from './SwipeRow'
import { ErrorBanner } from '../auth/AuthFrame'
import { Banner } from '../../design/ui'
import type { Conversation } from '../../data/types'
import { AdRow } from '../ads/AdSlot'
import { LIMITS } from '../../config/limits'
import { SearchPanel } from '../search/SearchPanel'
import { track } from '../../analytics'
import { daysLeftLabel } from '../data/retention'
import { listTime } from './format'

type Filter = 'all' | 'unread' | 'groups' | 'direct'

const FILTERS: { id: Filter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'unread', label: 'Unread' },
  { id: 'groups', label: 'Groups' },
  { id: 'direct', label: 'Direct' },
]

const isGroupish = (c: Conversation) => c.kind !== 'direct'

function preview(c: Conversation): string {
  if (!c.lastMessage) return 'No messages yet'
  // My own last message shows delivery ticks instead of a name.
  return c.lastSender === 'You' ? c.lastMessage.replace(/^You: /, '') : c.lastMessage
}

const isUnread = (c: Conversation) => c.unread > 0 || Boolean(c.flaggedUnread)

function Row({ c, active, onOpen, onActions }: { c: Conversation; active: boolean; onOpen: (id: string, messageId?: string) => void; onActions: (c: Conversation) => void }) {
  // A long press (touch) or a right click opens the same actions the swipe does.
  const timer = useRef<number>(undefined)
  const fired = useRef(false)
  const at = useRef({ x: 0, y: 0 })
  const unread = isUnread(c)
  return (
    <button
      type="button"
      className={`chat-row${active ? ' chat-row--active' : ''}`}
      onClick={(e) => { if (fired.current) { fired.current = false; e.preventDefault(); return } onOpen(c.id) }}
      onContextMenu={(e) => { e.preventDefault(); onActions(c) }}
      onTouchStart={(e) => {
        fired.current = false
        at.current = { x: e.touches[0].clientX, y: e.touches[0].clientY }
        window.clearTimeout(timer.current)
        timer.current = window.setTimeout(() => { fired.current = true; haptic('light'); onActions(c) }, 500)
      }}
      onTouchMove={(e) => { if (Math.hypot(e.touches[0].clientX - at.current.x, e.touches[0].clientY - at.current.y) > 8) window.clearTimeout(timer.current) }}
      onTouchEnd={() => window.clearTimeout(timer.current)}
      onTouchCancel={() => window.clearTimeout(timer.current)}
      aria-current={active ? 'page' : undefined}
    >
      <Avatar
        name={c.title}
        size={56}
        presence={c.kind === 'direct' ? c.presence : undefined}
        icon={c.kind === 'general' ? <IconMegaphone size={22} /> : c.kind === 'flight' ? <IconFlight size={24} /> : undefined}
        group={c.kind === 'flight'}
        tone={c.kind === 'general' ? 0 : undefined}
      />
      <span className="chat-row__main">
        <span className="chat-row__top">
          <span className={`chat-row__title${unread ? ' is-unread' : ''}`}>{c.title}</span>
          {c.muted && <span className="chat-row__muted" role="img" aria-label="Muted"><IconMute size={14} /></span>}
          <span className="chat-row__time">{listTime(c.lastAt)}</span>
        </span>
        {c.parent && <span className="chat-row__parent">in {c.parent}</span>}
        {c.kind === 'flight' && <span className="chat-row__parent">Flight</span>}
        {c.archived && c.deleteAt && <span className="chat-row__parent">Deleted in {daysLeftLabel(c.deleteAt).text.replace(' left', '')}</span>}
        <span className="chat-row__bottom">
          <span className={`chat-row__preview${unread ? ' is-unread' : ''}`}>
            {c.lastSender === 'You' && c.lastMessage && <span className="ticks" aria-label="Delivered"><IconDoubleTick size={18} /></span>}
            {preview(c)}
          </span>
          <Badge count={c.unread} dot={Boolean(c.flaggedUnread)} muted={c.kind === 'general' || Boolean(c.muted)} />
        </span>
      </span>
    </button>
  )
}

export interface ChatListProps {
  state: { status: 'loading' | 'ready' | 'error'; data?: Conversation[]; error?: unknown }
  activeId?: string
  onOpen: (id: string, messageId?: string) => void
  onRetry: () => void
  onNewChat: () => void
  /** Rendered beside the search field (the new chat button). */
  action?: ReactNode
  /** In-app notice shown under the search field (NTF-01). */
  banner?: ReactNode
  /** Showing the archived chats instead of the main list (GRP-11). */
  archivedView?: boolean
  onArchivedView?: (on: boolean) => void
}

export function ChatList({ state, activeId, onOpen, onRetry, onNewChat, action, banner, archivedView = false, onArchivedView }: ChatListProps) {
  const online = useOnline()
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<Filter>('all')
  const [actionsFor, setActionsFor] = useState<Conversation | null>(null)
  const [actionError, setActionError] = useState<unknown>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const chipsRef = useRef<HTMLDivElement>(null)
  useSlide(chipsRef, `${filter}|${state.status}|${(state.data ?? []).length}`)
  const touch = useMedia('(pointer: coarse)')
  const swipe = touch

  const toggleUnread = (c: Conversation) => { setActionError(null); void (isUnread(c) ? api.chat.markRead(c.id) : api.chat.markUnread(c.id)).catch(setActionError) }
  const toggleMute = (c: Conversation) => { setActionError(null); void api.chat.setMuted(c.id, !c.muted).catch(setActionError) }

  // Archiving happens at once and can be taken back for a few seconds.
  const [moved, setMoved] = useState<Conversation | null>(null)
  const setArchived = (c: Conversation, on: boolean) => {
    setActionError(null)
    api.chat.setArchived(c.id, on).then(() => { track(on ? 'chat_archived' : 'chat_unarchived'); setMoved({ ...c, archived: on }) }, setActionError)
  }
  const undoMove = () => {
    if (!moved) return
    setMoved(null)
    void api.chat.setArchived(moved.id, !moved.archived).catch(setActionError)
  }
  const clearMoved = useCallback(() => setMoved(null), [])

  const every = state.data ?? []
  const all = useMemo(() => every.filter((c) => Boolean(c.archived) === archivedView), [every, archivedView])
  const archivedCount = every.filter((c) => c.archived).length
  const archivedUnread = every.filter((c) => c.archived && isUnread(c)).length
  const shown = useMemo(() => {
    const q = query.trim().toLowerCase()
    return all.filter((c) => {
      if (q && !`${c.title} ${c.lastMessage}`.toLowerCase().includes(q)) return false
      if (filter === 'unread') return isUnread(c)
      if (filter === 'groups') return isGroupish(c)
      if (filter === 'direct') return c.kind === 'direct'
      return true
    })
  }, [all, query, filter])

  const searching = query.trim().length >= 2 && state.status === 'ready'
  const pinned = !query && filter === 'all' ? shown.find((c) => c.kind === 'general') : undefined
  const rest = pinned ? shown.filter((c) => c.id !== pinned.id) : shown
  useFlip(listRef, rest.map((c) => c.id).join())

  return (
    <div className="chat-list">
      {archivedView ? (
        <header className="bar bar--back chat-list__bar">
          <BackButton label="Back to chats" animated={false} onClick={() => onArchivedView?.(false)} />
          <h2 className="bar__title">Archived</h2>
        </header>
      ) : (
      <div className="searchrow">
        <div className="search">
          <IconSearch size={20} />
          <input type="search" placeholder="Search chats" aria-label="Search chats" value={query} onChange={(e) => setQuery(e.target.value)} />
        </div>
        {action}
      </div>
      )}

      {!online && <div style={{ padding: '0 var(--gutter) var(--s-3)' }}><Banner kind="offline" title="You're offline">Messages will send when you're back online.</Banner></div>}

      {!searching && !archivedView && banner}

      {archivedView && all.length > 0 && <p className="t-body-sm muted gcount">Archived chats stay quiet and are deleted after {LIMITS.archivedRetentionDays} days without a new message. Only you see them here.</p>}

      {searching && <SearchPanel query={query} conversations={every} onOpen={onOpen} />}

      {!searching && !archivedView && state.status === 'ready' && all.length > 0 && (
        <div className="chips" role="group" aria-label="Filter chats" ref={chipsRef} data-slide>
          {FILTERS.map((f) => (
            <button key={f.id} type="button" className="chip" aria-pressed={filter === f.id} onClick={() => { haptic('selection'); setFilter(f.id) }}>
              {f.label}
              {f.id === 'unread' && all.some((c) => c.unread) && <span className="chip__count">{all.filter((c) => c.unread).length}</span>}
            </button>
          ))}
        </div>
      )}

      {state.status === 'loading' && (
        <div aria-busy="true" aria-label="Loading chats">
          {Array.from({ length: 7 }, (_, i) => (
            <div className="chat-row" key={i}>
              <Skeleton width={48} height={48} radius="50%" />
              <span className="chat-row__main" style={{ gap: 8 }}>
                <Skeleton width={`${50 + ((i * 17) % 35)}%`} height={14} />
                <Skeleton width={`${70 + ((i * 11) % 25)}%`} height={12} />
              </span>
            </div>
          ))}
        </div>
      )}

      {state.status === 'error' && (
        <div style={{ padding: 'var(--s-5) var(--gutter)' }}>
          <ErrorBanner error={state.error} onRetry={onRetry} />
        </div>
      )}

      {!searching && !archivedView && state.status === 'ready' && archivedCount > 0 && !query && filter === 'all' && (
        <button type="button" className="garchived__head chat-list__archived" onClick={() => { haptic('selection'); onArchivedView?.(true) }}>
          <IconArchive size={20} />
          <span style={{ flex: 1 }}>Archived</span>
          <span className="t-body-sm muted">{archivedCount}</span>
          <Badge count={archivedUnread} muted />
          <IconChevronRight size={18} />
        </button>
      )}

      {archivedView && state.status === 'ready' && all.length === 0 && (
        <div className="empty">
          <span className="empty__icon"><IconArchive size={40} /></span>
          <h2 className="t-title">Nothing archived</h2>
          <p className="t-body-sm muted">Swipe a chat to the left and tap Archive to move it here.</p>
          <Button variant="secondary" block={false} onClick={() => onArchivedView?.(false)}>Back to chats</Button>
        </div>
      )}

      {!archivedView && !searching && state.status === 'ready' && all.length === 0 && (
        <div className="empty">
          <span className="empty__icon"><IconPeople size={40} /></span>
          <h2 className="t-title">No conversations yet</h2>
          <p className="t-body-sm muted">Start a chat with someone on your team and it will show up here.</p>
          <Button block={false} onClick={onNewChat}>Start a chat</Button>
        </div>
      )}

      {!searching && state.status === 'ready' && all.length > 0 && shown.length === 0 && (
        <div className="empty">
          <h2 className="t-title">{query ? `No chats match “${query.trim()}”` : filter === 'unread' ? "You're all caught up" : 'Nothing here'}</h2>
          {(query || filter !== 'all') && (
            <Button variant="secondary" block={false} onClick={() => { setQuery(''); setFilter('all') }}>Clear search and filters</Button>
          )}
        </div>
      )}

      {!searching && state.status === 'ready' && shown.length > 0 && (
        <>
          {pinned && (
            <button type="button" className="pinned" onClick={() => onOpen(pinned.id)}>
              <Avatar name={pinned.title} tone={0} icon={<IconMegaphone size={22} />} />
              <span className="chat-row__main">
                <span className="chat-row__top">
                  <span className="chat-row__title is-unread">{pinned.title}</span>
                  <span className="chat-row__time">{listTime(pinned.lastAt)}</span>
                </span>
                <span className="chat-row__bottom">
                  <span className="chat-row__preview chat-row__preview--1">{pinned.lastMessage}</span>
                  <Badge count={pinned.unread} muted />
                </span>
              </span>
            </button>
          )}
          <div role="list" ref={listRef}>
            {rest.map((c, i) => (
              <div role="listitem" key={c.id} data-flip-id={c.id}>
                <SwipeRow
                  enabled={swipe}
                  lead={{ label: isUnread(c) ? 'Read' : 'Unread', icon: <IconUnread size={22} />, run: () => toggleUnread(c) }}
                  trail={[
                    { label: c.muted ? 'Unmute' : 'Mute', icon: c.muted ? <IconBell size={22} /> : <IconMute size={22} />, run: () => toggleMute(c) },
                    ...(c.kind === 'direct' ? [{ label: c.archived ? 'Unarchive' : 'Archive', tone: 'primary' as const, icon: c.archived ? <IconUnarchive size={22} /> : <IconArchive size={22} />, run: () => setArchived(c, !c.archived) }] : []),
                  ]}
                >
                  <Row c={c} active={c.id === activeId} onOpen={onOpen} onActions={setActionsFor} />
                </SwipeRow>
                {!archivedView && i === LIMITS.adAfterChats - 1 && <AdRow />}
              </div>
            ))}
          </div>
        </>
      )}
      {actionError != null && <div style={{ padding: 'var(--s-3) var(--gutter)' }}><ErrorBanner error={actionError} /></div>}
      {actionsFor && (
        <BottomSheet title={actionsFor.title} onClose={() => setActionsFor(null)}>
          <div className="stack">
            <Button variant="secondary" onClick={() => { toggleUnread(actionsFor); setActionsFor(null) }}>
              <IconUnread size={18} /> {isUnread(actionsFor) ? 'Mark as read' : 'Mark as unread'}
            </Button>
            <Button variant="secondary" onClick={() => { toggleMute(actionsFor); setActionsFor(null) }}>
              {actionsFor.muted ? <><IconBell size={18} /> Unmute notifications</> : <><IconMute size={18} /> Mute notifications</>}
            </Button>
            {actionsFor.kind === 'direct' && (
              <Button variant="secondary" onClick={() => { setArchived(actionsFor, !actionsFor.archived); setActionsFor(null) }}>
                {actionsFor.archived ? <><IconUnarchive size={18} /> Unarchive chat</> : <><IconArchive size={18} /> Archive chat</>}
              </Button>
            )}
          </div>
        </BottomSheet>
      )}
      {moved && <Snackbar key={`${moved.id}${moved.archived}`} message={moved.archived ? 'Chat archived' : 'Chat is back in your list'} actionLabel="Undo" onAction={undoMove} durationMs={LIMITS.undoWindowSeconds * 1000} onDone={clearMoved} />}
    </div>
  )
}
