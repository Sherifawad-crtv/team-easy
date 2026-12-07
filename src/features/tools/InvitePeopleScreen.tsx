import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../../data'
import { Banner, BackButton, BottomSheet, Button, QrCode, SettingsGroup, SettingsRow, Skeleton } from '../../design/ui'
import { IconCheck, IconCopy, IconMail, IconChat } from '../../design/icons'
import { haptic } from '../../design/haptics'
import { track } from '../../analytics'
import { useAsync } from '../../state/useAsync'
import { ErrorBanner } from '../auth/AuthFrame'

/** Where the invitation can go when the phone has no share sheet (a desktop browser, an old phone). */
function SendSheet({ url, message, onClose, onCopy }: { url: string; message: string; onClose: () => void; onCopy: () => void }) {
  return (
    <BottomSheet title="Send invitation" onClose={onClose}>
      <div className="stack">
        <SettingsGroup>
          <SettingsRow icon={<IconChat size={20} />} title="Message" subtitle="Open your messages app" external onClick={() => { window.location.href = `sms:?&body=${encodeURIComponent(message)}`; onClose() }} />
          <SettingsRow icon={<IconMail size={20} />} title="Email" subtitle="Open your mail app" external onClick={() => { window.location.href = `mailto:?subject=${encodeURIComponent('An invitation')}&body=${encodeURIComponent(message)}`; onClose() }} />
          <SettingsRow icon={<IconCopy size={20} />} title="Copy link" subtitle={url} onClick={() => { onCopy(); onClose() }} />
        </SettingsGroup>
        <Button variant="tertiary" onClick={onClose}>Cancel</Button>
      </div>
    </BottomSheet>
  )
}

/**
 * Invite people to the app: a QR code to scan in person, the link to copy, and a Send invitation
 * button at the bottom that opens the phone's share sheet. Opened from Tools and from Account.
 */
export function InvitePeopleScreen() {
  const navigate = useNavigate()
  const invite = useAsync(() => api.invites.share(), [])
  const [copied, setCopied] = useState(false)
  const [sheet, setSheet] = useState(false)
  const ready = invite.status === 'ready' ? invite.data : null

  const copy = async () => {
    if (!ready) return
    try {
      await navigator.clipboard.writeText(ready.url)
      setCopied(true)
      haptic('light')
      track('invite_link_copied', { where: 'invite_screen' })
      window.setTimeout(() => setCopied(false), 2500)
    } catch {
      setSheet(true)
    }
  }

  const send = async () => {
    if (!ready) return
    track('invitation_send_tapped')
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({ text: ready.message })
        haptic('light')
      } catch (e) {
        // Closing the share sheet is not a failure.
        if ((e as Error).name !== 'AbortError') setSheet(true)
      }
    } else setSheet(true)
  }

  return (
    <main className="page surface fade-in invite">
      <header className="bar bar--back">
        <BackButton onClick={() => navigate('/account')} />
        <h1 className="bar__title">Invite people</h1>
      </header>

      <div className="page__body stack-lg">
        <p className="t-body-sm muted">Anyone who scans this code or opens your link can install the app and sign up.</p>

        {invite.status === 'loading' && <div aria-busy="true" aria-label="Loading your invitation"><Skeleton height={300} radius={28} /></div>}
        {invite.status === 'error' && <ErrorBanner error={invite.error} onRetry={invite.reload} />}
        {copied && <Banner kind="success" title="Link copied">Paste it into any message.</Banner>}

        {ready && (
          <>
            <section className="card invite__qr" aria-label="Your invitation code">
              <QrCode value={ready.url} label="QR code that opens your invitation link" />
              <p className="t-label">Scan to join</p>
              <p className="t-caption muted">Point a phone camera at it.</p>
            </section>
            <div className="linkbox" aria-label="Your invitation link"><span className="linkbox__url">{ready.url}</span></div>
            <Button variant="secondary" onClick={() => void copy()}>
              {copied ? <><IconCheck size={18} /> Link copied</> : <><IconCopy size={18} /> Copy link</>}
            </Button>
          </>
        )}

        <p className="t-caption muted">To add someone to a group instead, open the group and use its invite link.</p>
      </div>

      <div className="cta-bar">
        <Button disabled={!ready} onClick={() => void send()}>Send invitation</Button>
      </div>

      {sheet && ready && <SendSheet url={ready.url} message={ready.message} onClose={() => setSheet(false)} onCopy={() => void copy()} />}
    </main>
  )
}
