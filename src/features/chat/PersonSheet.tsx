import { useNavigate } from 'react-router-dom'
import { api } from '../../data'
import type { Presence } from '../../data/types'
import { Avatar, BottomSheet, Button, PresenceTag, SettingsGroup, SettingsRow } from '../../design/ui'
import { IconChat, IconMail, IconPhone } from '../../design/icons'
import { track } from '../../analytics'
import { useSubmit } from '../../state/useSubmit'
import { ErrorBanner } from '../auth/AuthFrame'
import { statusLine } from './status'

export interface PersonInfo {
  id: string
  name: string
  jobTitle?: string
  titleTag?: string
  presence?: Presence
  lastSeenAt?: number
  phone?: string
  email?: string
}

/** Someone from a member list: who they are, and how to reach them. Opens from a group or a flight. */
export function PersonSheet({ person, onClose }: { person: PersonInfo; onClose: () => void }) {
  const navigate = useNavigate()
  const open = useSubmit()
  const message = async () => {
    let id: string | undefined
    if (await open.run(async () => { id = (await api.chat.openDirect(person.id)).id }) && id) {
      track('chat_opened', { conversation_id: id, kind: 'direct', from: 'member_list' })
      onClose()
      navigate(`/chats/${id}`)
    }
  }
  return (
    <BottomSheet title="Contact info" onClose={onClose}>
      <div className="contact">
        <Avatar name={person.name} size={96} presence={person.presence} />
        <h3 className="t-title contact__name">{person.name}</h3>
        {person.jobTitle && <p className="t-body">{person.jobTitle}</p>}
        {person.titleTag && <span className="tag">{person.titleTag}</span>}
        <PresenceTag presence={person.presence} />
        {person.presence === 'offline' && person.lastSeenAt && <p className="t-caption muted">{statusLine(person.presence, person.lastSeenAt)}</p>}
        {open.error != null && <ErrorBanner error={open.error} onRetry={() => void message()} />}
        <div className="contact__actions"><Button block={false} loading={open.busy} onClick={() => void message()}><IconChat size={20} /> Message</Button></div>
        {(person.email || person.phone) && (
          <div className="contact__safety">
            <SettingsGroup>
              {person.email && <SettingsRow icon={<IconMail size={20} />} title="Email" subtitle={person.email} external onClick={() => { track('contact_email_tapped'); window.location.href = `mailto:${person.email}` }} />}
              {person.phone && <SettingsRow icon={<IconPhone size={20} />} title={person.phone} subtitle="Phone number" external onClick={() => { window.location.href = `tel:${person.phone!.replace(/[^\d+]/g, '')}` }} />}
            </SettingsGroup>
          </div>
        )}
      </div>
    </BottomSheet>
  )
}
