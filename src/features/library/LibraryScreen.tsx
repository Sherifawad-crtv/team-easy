import { useMemo, useState } from 'react'
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { api } from '../../data'
import type { LibraryItem } from '../../data/types'
import { formatBytes } from '../../config/limits'
import { BackButton, Button, IconButton, Segmented, Skeleton } from '../../design/ui'
import { IconChat, IconDocument, IconDownload, IconGallery } from '../../design/icons'
import { haptic } from '../../design/haptics'
import { useAnimatedNavigate } from '../../design/nav'
import { track } from '../../analytics'
import { settings, useCacheVersion, useConnection, useMediaPolicy } from '../../state/settings'
import { useAsync } from '../../state/useAsync'
import { ErrorBanner } from '../auth/AuthFrame'
import { listTime } from '../chat/format'
import { ImageViewer } from '../media/ImageViewer'
import { DocIcon } from '../media/MessageAttachment'
import { mediaState } from '../media/mediaState'
import { byMonth } from './months'

type Kind = 'photos' | 'documents'

/** Waits for a tap when the download setting says so (MED-05), like in a chat. */
function useDownload(item: LibraryItem) {
  const a = item.message.attachment!
  const policy = useMediaPolicy()
  const connection = useConnection()
  useCacheVersion()
  const [busy, setBusy] = useState(false)
  const waiting = mediaState({ mine: item.message.senderId === 'me', expired: Boolean(a.expired), cached: settings.isCached(item.message.id), policy, connection }) === 'needs-download'
  const download = () => {
    setBusy(true)
    window.setTimeout(() => { settings.cacheMedia(item.message.id); setBusy(false) }, 900)
  }
  return { waiting, busy, download }
}

function Photo({ item, showTeam, onOpen }: { item: LibraryItem; showTeam: boolean; onOpen: () => void }) {
  const a = item.message.attachment!
  const { waiting, busy, download } = useDownload(item)
  const about = `${item.message.senderName}, ${item.groupName}, ${listTime(item.message.at)}`
  if (waiting) {
    return (
      <button type="button" className="lib__tile lib__tile--wait" onClick={download} aria-busy={busy || undefined} aria-label={`Download photo from ${about}`}>
        {busy ? <span className="spinner" aria-label="Downloading" /> : <IconDownload size={24} />}
        <span className="t-caption">{formatBytes(a.size)}</span>
      </button>
    )
  }
  return (
    <button type="button" className="lib__tile" onClick={() => { settings.cacheMedia(item.message.id); onOpen() }} aria-label={`Open photo from ${about}`}>
      <img src={a.url} alt="" loading="lazy" />
      {showTeam && <span className="lib__team" aria-hidden="true">{item.groupName}</span>}
    </button>
  )
}

function Doc({ item, showTeam, onShow }: { item: LibraryItem; showTeam: boolean; onShow: () => void }) {
  const a = item.message.attachment!
  const { waiting, busy, download } = useDownload(item)
  return (
    <li className="doc-row lib__doc">
      <DocIcon name={a.name} />
      <span className="doc-row__text">
        <span className="doc-row__name">{a.name}</span>
        {showTeam && <span className="doc-row__meta lib__from">{item.groupName}</span>}
        <span className="doc-row__meta">{item.message.senderName} · {listTime(item.message.at)} · {formatBytes(a.size)}</span>
      </span>
      <IconButton label={`Show ${a.name} in its chat`} title="Show in chat" onClick={onShow}><IconChat size={20} /></IconButton>
      {waiting ? (
        <button type="button" className="icon-btn doc-row__act" aria-label={`Download ${a.name}`} aria-busy={busy || undefined} onClick={download}>
          {busy ? <span className="spinner" aria-label="Downloading" /> : <IconDownload size={22} />}
        </button>
      ) : a.url ? (
        <button type="button" className="doc-row__open" aria-label={`Open ${a.name}`} onClick={() => { settings.cacheMedia(item.message.id); window.open(a.url, '_blank', 'noopener') }}>Open</button>
      ) : null}
    </li>
  )
}

/** The library (MED-04): photos and documents sent in each of your teams. */
export function LibraryScreen() {
  const navigate = useNavigate()
  const go = useAnimatedNavigate()
  const location = useLocation()
  const [params, setParams] = useSearchParams()
  const teamId = params.get('team')
  const [kind, setKind] = useState<Kind>('photos')
  const [viewing, setViewing] = useState<LibraryItem | null>(null)
  const lib = useAsync(() => api.media.library(), [], 'library')
  const data = lib.status === 'ready' ? lib.data : null
  const team = data?.teams.find((t) => t.groupId === teamId)
  const shown = useMemo(() => (data?.items ?? []).filter((i) => (!teamId || i.groupId === teamId) && (i.message.attachment!.kind === 'image') === (kind === 'photos')), [data, teamId, kind])
  const months = useMemo(() => byMonth(shown), [shown])
  const pick = (id: string | null) => { haptic('selection'); setParams(id ? { team: id } : {}, { replace: true }) }
  const showInChat = (i: LibraryItem) => { track('library_show_in_chat'); setViewing(null); navigate(`/chats/${i.message.conversationId}?m=${encodeURIComponent(i.message.id)}`) }
  const back = () => (location.key === 'default' ? navigate('/tools') : go(-1))

  return (
    <main className="page surface fade-in">
      <header className="bar bar--back">
        <BackButton onClick={back} />
        <h1 className="bar__title">Library</h1>
      </header>
      <div className="page__body stack-lg">
        <Segmented label="What to show" value={kind} onChange={setKind} options={[{ id: 'photos', label: 'Photos' }, { id: 'documents', label: 'Documents' }]} />
        {data && data.teams.length > 0 && (
          <div className="chips lib__chips" role="group" aria-label="Team">
            <button type="button" className="chip" aria-pressed={!teamId} onClick={() => pick(null)}>All teams</button>
            {data.teams.map((t) => (
              <button key={t.groupId} type="button" className="chip" aria-pressed={teamId === t.groupId} onClick={() => pick(t.groupId)}>
                {t.name}<span className="chip__count">{kind === 'photos' ? t.photos : t.documents}</span>
              </button>
            ))}
          </div>
        )}
        {lib.status === 'loading' && (
          <div className="lib__grid" aria-busy="true" aria-label="Loading the library">{[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => <Skeleton key={i} height={112} radius={12} />)}</div>
        )}
        {lib.status === 'error' && <ErrorBanner error={lib.error} onRetry={lib.reload} />}
        {data && shown.length === 0 && (
          <div className="empty">
            <span className="empty__icon">{kind === 'photos' ? <IconGallery size={40} /> : <IconDocument size={40} />}</span>
            <h2 className="t-title">{kind === 'photos' ? 'No photos yet' : 'No documents yet'}</h2>
            <p className="t-body-sm muted">{kind === 'photos' ? 'Photos' : 'Documents'} sent in {team ? team.name : teamId ? 'this group' : 'your groups'} show up here.</p>
            {teamId && <Button variant="secondary" block={false} onClick={() => pick(null)}>See all teams</Button>}
          </div>
        )}
        {months.map((m) => (
          <section key={m.key} aria-label={m.label}>
            <h2 className="sgroup__title">{m.label}</h2>
            {kind === 'photos'
              ? <div className="lib__grid">{m.items.map((i) => <Photo key={i.message.id} item={i} showTeam={!teamId} onOpen={() => setViewing(i)} />)}</div>
              : <ul className="card" role="list">{m.items.map((i) => <Doc key={i.message.id} item={i} showTeam={!teamId} onShow={() => showInChat(i)} />)}</ul>}
          </section>
        ))}
        {data && data.items.length > 0 && <p className="t-caption muted">Only files from your groups. Photos and documents from 1-to-1 chats stay in those chats.</p>}
      </div>
      {viewing && <ImageViewer message={viewing.message} onClose={() => setViewing(null)} onShowInChat={() => showInChat(viewing)} />}
    </main>
  )
}
