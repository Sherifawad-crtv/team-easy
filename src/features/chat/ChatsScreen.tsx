import { useCallback, useEffect, useRef } from 'react'
import { useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { api } from '../../data'
import type { Conversation } from '../../data/types'
import { IconChat, IconEdit } from '../../design/icons'
import { useEdgeSwipeBack } from '../../design/swipe'
import { track } from '../../analytics'
import { useKept } from '../../state/useKept'
import { useMedia } from '../../state/useMedia'
import { useAsync } from '../../state/useAsync'
import { InstallBanner } from '../install/InstallBanner'
import { UpdatesBanner } from '../notifications/UpdatesBanner'
import { PullToRefresh } from '../../design/PullToRefresh'
import { ChatList } from './ChatList'
import { ConversationView } from './Conversation'
import { NewChatSheet } from './NewChatSheet'
import { listTiming } from './timing'

/** Chats: the list on phones, list plus conversation side by side on desktop. */
export function ChatsScreen() {
  const { id } = useParams()
  const navigate = useNavigate()
  const location = useLocation()
  const list = useAsync(() => api.chat.listConversations(), [], 'conversations')
  const { patch } = list
  const [params, setParams] = useSearchParams()
  const sheet = params.get('new') === '1'
  const setSheet = (on: boolean) => setParams(on ? { new: '1' } : {}, { replace: true })
  // The archived chats are the same list with other rows, so on desktop the open chat stays beside them.
  const archivedView = params.get('view') === 'archived'
  const showArchived = (on: boolean) => {
    const to = id && !phone ? `/chats/${id}` : '/chats'
    if (on) navigate(`${to}?view=archived`)
    else if (location.key !== 'default' && phone) navigate(-1)
    else navigate(to)
    if (scroller.current) scroller.current.scrollTop = 0
  }
  const scroller = useRef<HTMLDivElement>(null)
  const root = useRef<HTMLDivElement>(null)
  const phone = useMedia('(max-width: 1023.98px)')
  // On phones the conversation slides in over the list.
  const slides = phone
  // Keep the conversation on screen while it slides out, and swipe from the left edge to go back.
  const shownId = useKept(id, slides ? 380 : 0)
  const goBack = () => (location.key !== 'default' ? navigate(-1) : navigate('/chats'))
  useEdgeSwipeBack(root, slides && Boolean(id), goBack)

  useEffect(() => {
    if (list.status === 'ready') {
      listTiming.shown()
    }
  }, [list.status])

  // Realtime: keep the list fresh as conversations change.
  useEffect(
    () =>
      api.chat.subscribe((e) => {
        if (e.type !== 'conversation') return
        patch((prev) => {
          const next = prev.some((c) => c.id === e.conversation.id)
            ? prev.map((c) => (c.id === e.conversation.id ? { ...e.conversation, muted: e.conversation.muted ?? c.muted } : c))
            : [...prev, e.conversation]
          return next.sort((a, b) => b.lastAt - a.lastAt)
        })
      }),
    [patch],
  )

  const open = useCallback(
    (convId: string, messageId?: string) => {
      const conv = list.status === 'ready' ? list.data.find((c) => c.id === convId) : undefined
      track('chat_opened', { conversation_id: convId, kind: conv?.kind, from_search: Boolean(messageId), ...listTiming.opened() })
      const q = new URLSearchParams()
      if (archivedView) q.set('view', 'archived')
      if (messageId) q.set('m', messageId)
      navigate(`/chats/${convId}${q.size ? `?${q}` : ''}`)
    },
    [list, navigate, archivedView],
  )

  const current: Conversation | undefined = list.status === 'ready' ? list.data.find((c) => c.id === shownId) : undefined

  return (
    <div className="chats" data-open={id ? 'true' : 'false'} ref={root}>
      <section className="chats__list" aria-label="Chats">
        <h1 className="sr-only">Chats</h1>
        <div className="chats__scroll" ref={scroller}>
          <PullToRefresh onRefresh={list.refresh} scroller={scroller}>
            <ChatList
              state={list}
              activeId={id}
              onOpen={open}
              onRetry={list.reload}
              onNewChat={() => setSheet(true)}
              archivedView={archivedView}
              onArchivedView={showArchived}
              banner={<><UpdatesBanner /><InstallBanner /></>}
              action={
                <button type="button" className="newchat" aria-label="New chat" onClick={() => setSheet(true)}>
                  <IconEdit size={22} />
                </button>
              }
            />
          </PullToRefresh>
        </div>
      </section>

      {slides && id && <div className="chats__edge" aria-hidden="true" />}
      <section className="chats__pane" aria-label="Conversation">
        {current ? (
          <ConversationView key={current.id} conversation={current} highlightId={params.get('m') ?? undefined} onBack={goBack} />
        ) : shownId && list.status === 'ready' ? (
          <div className="empty"><h2 className="t-title">That conversation isn't available</h2><p className="t-body-sm muted">It may have been removed.</p></div>
        ) : shownId ? (
          <div className="empty" aria-busy="true"><p className="t-body-sm muted">Loading…</p></div>
        ) : (
          <div className="empty empty--pane">
            <span className="empty__icon"><IconChat size={40} /></span>
            <h2 className="t-title">Pick a conversation</h2>
            <p className="t-body-sm muted">Choose a chat on the left, or start a new one.</p>
          </div>
        )}
      </section>

      {sheet && (
        <NewChatSheet
          onClose={() => setSheet(false)}
          onOpened={(c) => {
            setSheet(false)
            patch((prev) => (prev.some((x) => x.id === c.id) ? prev : [c, ...prev]))
            track('chat_opened', { conversation_id: c.id, kind: c.kind, ...listTiming.opened() })
            navigate(`/chats/${c.id}`)
          }}
        />
      )}
    </div>
  )
}
