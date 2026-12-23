import { useEffect, useMemo, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { api } from '../../data'
import type { Conversation } from '../../data/types'
import { LIMITS, formatBytes } from '../../config/limits'
import { Avatar, Banner, Button, IconButton, Logo, Skeleton } from '../../design/ui'
import { IconCheck, IconClose, IconFlight, IconMegaphone, IconSearch, IconShare } from '../../design/icons'
import { haptic } from '../../design/haptics'
import { track } from '../../analytics'
import { useSession } from '../../state/session'
import { useAsync } from '../../state/useAsync'
import { AuthFrame, ErrorBanner } from '../auth/AuthFrame'
import { DocIcon } from '../media/MessageAttachment'
import { clearShared, pendingShare, readShared, type Shared } from './shared'

function FilePreview({ file }: { file: File }) {
  const url = useMemo(() => (file.type.startsWith('image/') ? URL.createObjectURL(file) : null), [file])
  useEffect(() => () => { if (url) URL.revokeObjectURL(url) }, [url])
  if (url) return <img className="share__pic" src={url} alt={file.name} />
  return (
    <div className="doc-row doc-row--static">
      <DocIcon name={file.name} />
      <span className="doc-row__text"><span className="doc-row__name">{file.name}</span><span className="doc-row__meta">{formatBytes(file.size)}</span></span>
    </div>
  )
}

/** Something shared from another app (DEV-04): see it, choose chats, add a message, send. */
export function ShareScreen() {
  const navigate = useNavigate()
  const { search } = useLocation()
  const { account } = useSession()
  const shared = useAsync(() => readShared(search), [search])
  const leave = async (to: string) => { await clearShared(); navigate(to, { replace: true }) }

  if (account === undefined) return null
  if (account === null) {
    const go = (to: string) => { pendingShare.set(search); navigate(to) }
    return (
      <AuthFrame back={false}>
        <div className="stack-lg">
          <Logo size={56} />
          <h1 className="t-headline">Sign in to send this</h1>
          <p className="t-body muted">We keep what you shared, and bring you back here to choose a chat.</p>
          <div className="stack">
            <Button onClick={() => go('/sign-in')}>Sign in</Button>
            <Button variant="secondary" onClick={() => go('/sign-up')}>Create an account</Button>
            <Button variant="tertiary" onClick={() => void leave('/welcome')}>Cancel</Button>
          </div>
        </div>
      </AuthFrame>
    )
  }
  const empty = shared.status === 'ready' && !shared.data.text && shared.data.files.length === 0
  return (
    <main className="page surface fade-in invite">
      <header className="bar bar--back">
        <IconButton label="Cancel" title="Cancel" onClick={() => void leave('/chats')}><IconClose size={24} /></IconButton>
        <h1 className="bar__title">Send to</h1>
      </header>
      {shared.status === 'loading' && <div className="page__body stack-lg" aria-busy="true" aria-label="Loading what you shared"><Skeleton height={96} radius={20} /></div>}
      {shared.status === 'error' && <div className="page__body"><Banner kind="error" title="We couldn't open what you shared" actionLabel="Go to chats" onAction={() => void leave('/chats')}>Go back to the other app and share it again.</Banner></div>}
      {empty && (
        <div className="empty">
          <span className="empty__icon"><IconShare size={40} /></span>
          <h2 className="t-title">Nothing to send</h2>
          <p className="t-body-sm muted">Open a photo, document or link in another app, tap Share and choose this app.</p>
          <Button variant="secondary" block={false} onClick={() => void leave('/chats')}>Go to chats</Button>
        </div>
      )}
      {shared.status === 'ready' && !empty && <Picker shared={shared.data} onDone={leave} />}
    </main>
  )
}

function Picker({ shared, onDone }: { shared: Shared; onDone: (to: string) => Promise<void> }) {
  const chats = useAsync(() => api.chat.listConversations(), [])
  const [query, setQuery] = useState('')
  const [picked, setPicked] = useState<string[]>([])
  const [text, setText] = useState(shared.text)
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState<{ ids: string[]; error: unknown } | null>(null)
  const [sent, setSent] = useState<string[]>([])
  // How many files each chat already has, so trying again never sends one twice.
  const progress = useRef(new Map<string, number>())
  const files = shared.files.filter((f) => f.size <= LIMITS.maxAttachmentBytes)
  const tooBig = shared.files.filter((f) => f.size > LIMITS.maxAttachmentBytes)
  const nothing = files.length === 0 && !text.trim()

  const all = useMemo(() => (chats.status === 'ready' ? chats.data.filter((c) => !c.left && !c.blocked && !c.archived).sort((a, b) => b.lastAt - a.lastAt) : []), [chats])
  const q = query.trim().toLowerCase()
  const shown = q ? all.filter((c) => c.title.toLowerCase().includes(q)) : all
  const nameOf = (id: string) => all.find((c) => c.id === id)?.title ?? 'a chat'
  const full = picked.length >= LIMITS.shareMaxChats
  const toggle = (c: Conversation) => {
    haptic('selection')
    setPicked((p) => (p.includes(c.id) ? p.filter((x) => x !== c.id) : full ? p : [...p, c.id]))
  }

  const send = async (ids: string[]) => {
    setBusy(true)
    setFailed(null)
    const missed: string[] = []
    const ok: string[] = []
    let error: unknown = null
    for (const id of ids) {
      try {
        // The words go with the first file, like a caption.
        if (files.length === 0) await api.chat.sendMessage(id, { text: text.trim() })
        for (let i = progress.current.get(id) ?? 0; i < files.length; i++) {
          await api.chat.sendMessage(id, { text: i === 0 ? text.trim() : '', file: files[i] })
          progress.current.set(id, i + 1)
        }
        ok.push(id)
      } catch (e) { missed.push(id); error = e }
    }
    setBusy(false)
    const done = [...sent, ...ok]
    setSent(done)
    if (missed.length) { haptic('error'); setFailed({ ids: missed, error }); setPicked(missed); return }
    haptic('success')
    track('shared_into_app', { chats: done.length, files: files.length })
    await onDone(done.length === 1 ? `/chats/${done[0]}` : '/chats')
  }

  return (
    <>
      <div className="page__body stack-lg">
        <section className="stack" aria-label="What you are sending">
          {files.length > 0 && <div className={`share__files${files.length === 1 ? ' share__files--one' : ''}`}>{files.map((f) => <FilePreview key={f.name + f.size} file={f} />)}</div>}
          {tooBig.length > 0 && <Banner kind="warning" title={tooBig.length === 1 ? `${tooBig[0].name} is too big` : `${tooBig.length} files are too big`}>The limit is {formatBytes(LIMITS.maxAttachmentBytes)} a file.</Banner>}
          <div className="field">
            <label className="field__label" htmlFor="share-text">{files.length ? 'Add a message (optional)' : 'Message'}</label>
            <textarea id="share-text" className="field__input field__input--area" rows={Math.min(5, Math.max(2, text.split('\n').length))} value={text} onChange={(e) => setText(e.target.value)} />
          </div>
        </section>
        {failed && sent.length > 0 && <Banner kind="info">Sent to {sent.map(nameOf).join(', ')}.</Banner>}
        {failed && <ErrorBanner error={failed.error} onRetry={() => void send(failed.ids)} />}
        <section aria-label="Choose chats">
          <div className="search" style={{ margin: '0 0 var(--s-4)' }}>
            <IconSearch size={20} />
            <input type="search" placeholder="Search chats" aria-label="Search chats" value={query} onChange={(e) => setQuery(e.target.value)} />
          </div>
          {chats.status === 'loading' && <div aria-busy="true" aria-label="Loading chats">{[0, 1, 2, 3].map((i) => <div key={i} className="list-row"><Skeleton width={40} height={40} radius="50%" /><Skeleton width="55%" height={14} /></div>)}</div>}
          {chats.status === 'error' && <ErrorBanner error={chats.error} onRetry={chats.reload} />}
          {chats.status === 'ready' && shown.length === 0 && <p className="t-body-sm muted" style={{ textAlign: 'center' }}>{q ? `No chat matches “${query.trim()}”` : 'You have no chats to send this to yet'}</p>}
          <ul className="people" role="list">
            {shown.map((c) => {
              const on = picked.includes(c.id)
              return (
                <li key={c.id}>
                  <button type="button" className="list-row" role="checkbox" aria-checked={on} disabled={busy || (full && !on)} onClick={() => toggle(c)}>
                    <Avatar name={c.title} size={40} group={c.kind !== 'direct'} icon={c.kind === 'general' ? <IconMegaphone size={20} /> : c.kind === 'flight' ? <IconFlight size={20} /> : undefined} />
                    <span className="people__text"><span className="t-title-sm people__name">{c.title}</span>{c.parent && <span className="t-caption muted">in {c.parent}</span>}</span>
                    <span className={`check${on ? ' is-on' : ''}`} aria-hidden="true">{on && <IconCheck size={16} />}</span>
                  </button>
                </li>
              )
            })}
          </ul>
          {full && <p className="t-caption muted mt">You can send to {LIMITS.shareMaxChats} chats at once.</p>}
        </section>
      </div>
      <div className="cta-bar"><Button loading={busy} disabled={picked.length === 0 || nothing} onClick={() => void send(picked)}>{picked.length > 1 ? `Send to ${picked.length} chats` : picked.length === 1 ? `Send to ${nameOf(picked[0])}` : 'Choose a chat'}</Button></div>
    </>
  )
}
