import { useState } from 'react'
import { api } from '../../data'
import type { DeviceContact } from '../../data/types'
import { Avatar, Banner, Button, PresenceTag, Skeleton } from '../../design/ui'
import { IconPeople } from '../../design/icons'
import { haptic } from '../../design/haptics'
import { track } from '../../analytics'
import { useAsync } from '../../state/useAsync'
import { useSubmit } from '../../state/useSubmit'
import { ErrorBanner } from '../auth/AuthFrame'
import type { usePermission } from '../media/usePermission'
import { whereToChange } from '../media/whereToChange'

/**
 * People from the phone's address book (DEV-02): who already uses the app comes first, the rest can be invited.
 * Our own explanation comes before the system question (NFR-04), and a "no" has a way forward.
 */
export function ContactsList({ access, query, starting, onStart }: { access: ReturnType<typeof usePermission>; query: string; starting: string | null; onStart: (memberId: string) => void }) {
  const [asked, setAsked] = useState(false)
  const allow = async () => {
    const result = await access.request()
    setAsked(true)
    track('permission_answered', { kind: 'contacts', result })
  }

  if (access.status === 'granted') return <Loaded query={query} starting={starting} onStart={onStart} />

  if (access.status === 'denied' || asked) {
    return (
      <div className="stack-lg">
        <Banner kind="warning" title="Contacts access is off">{whereToChange('Contacts')} You can still find people in your organization by name.</Banner>
        <Button variant="secondary" onClick={() => void allow()}>Try again</Button>
      </div>
    )
  }
  return (
    <div className="stack-lg">
      <div className="perm">
        <span className="empty__icon contacts__icon"><IconPeople size={28} /></span>
        <p className="t-title">Find people you know</p>
        <p className="t-body-sm muted">We check your contacts to show who already uses the app. We don't message anyone, and we don't keep the contacts of people who don't use it.</p>
      </div>
      <div className="sheet__cta"><Button onClick={() => void allow()}>Continue</Button></div>
    </div>
  )
}

function Loaded({ query, starting, onStart }: { query: string; starting: string | null; onStart: (memberId: string) => void }) {
  const list = useAsync(() => api.contacts.list(), [])
  const invite = useSubmit()
  const q = query.trim().toLowerCase()
  const shown = list.status === 'ready' ? list.data.filter((c) => !q || `${c.name} ${c.phone ?? ''} ${c.email ?? ''}`.toLowerCase().includes(q)) : []
  const here = shown.filter((c) => c.memberId)
  const others = shown.filter((c) => !c.memberId)

  const send = (c: DeviceContact) => void invite.run(async () => {
    const { message } = await api.invites.share()
    haptic('light')
    track('contact_invited', { by: c.phone ? 'message' : 'email' })
    window.location.href = c.phone
      ? `sms:${c.phone.replace(/[^\d+]/g, '')}?&body=${encodeURIComponent(message)}`
      : `mailto:${c.email}?subject=${encodeURIComponent('An invitation')}&body=${encodeURIComponent(message)}`
  })

  return (
    <>
      {list.status === 'loading' && (
        <div aria-busy="true" aria-label="Loading contacts">{[0, 1, 2, 3].map((i) => <div key={i} className="list-row"><Skeleton width={40} height={40} radius="50%" /><Skeleton width="55%" height={14} /></div>)}</div>
      )}
      {list.status === 'error' && <ErrorBanner error={list.error} onRetry={list.reload} />}
      {invite.error != null && <ErrorBanner error={invite.error} />}
      {list.status === 'ready' && shown.length === 0 && (
        <p className="t-body-sm muted" style={{ padding: 'var(--s-5) 0', textAlign: 'center' }}>{q ? `No contact matches “${query.trim()}”` : 'Your address book is empty'}</p>
      )}
      {here.length > 0 && (
        <section aria-label="Already here">
          <h3 className="sgroup__title">Already here</h3>
          <ul className="people" role="list">
            {here.map((c) => (
              <li key={c.id}>
                <button type="button" className="list-row" disabled={starting !== null} aria-busy={starting === c.memberId || undefined} onClick={() => onStart(c.memberId!)}>
                  <Avatar name={c.name} size={40} presence={c.presence} />
                  <span className="people__text"><span className="t-title-sm people__name">{c.name}</span>{c.jobTitle && <span className="t-caption muted">{c.jobTitle}</span>}</span>
                  <PresenceTag presence={c.presence} />
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
      {others.length > 0 && (
        <section aria-label="Invite" style={{ marginTop: 'var(--s-4)' }}>
          <h3 className="sgroup__title">Not here yet</h3>
          <ul className="people" role="list">
            {others.map((c) => (
              <li key={c.id} className="member" style={{ padding: 'var(--s-2) var(--s-4)' }}>
                <Avatar name={c.name} size={40} />
                <span className="people__text"><span className="t-title-sm people__name">{c.name}</span><span className="t-caption muted people__name">{c.phone ?? c.email}</span></span>
                <Button variant="secondary" block={false} className="btn--small" aria-label={`Invite ${c.name}`} onClick={() => send(c)}>Invite</Button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  )
}
