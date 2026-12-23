import { useNavigate } from 'react-router-dom'
import { Button, Logo } from '../../design/ui'
import { useSession } from '../../state/session'
import { AuthFrame } from '../auth/AuthFrame'
import { GetApp } from './GetApp'

/** Where the personal invite link and its QR code lead: the right store for this phone, or carry on in the browser. */
export function GetAppScreen() {
  const navigate = useNavigate()
  const { account } = useSession()
  return (
    <AuthFrame back={false}>
      <div className="stack-lg">
        <div className="getapp__head">
          <Logo size={72} />
          <h1 className="t-headline">You're invited</h1>
          <p className="t-body muted">Chats, groups, calls and calendars for your team, in one place.</p>
        </div>
        <GetApp note="Install it, then create an account or sign in." />
        <div className="stack">
          {account ? (
            <Button variant="secondary" onClick={() => navigate('/chats')}>Open your chats</Button>
          ) : (
            <>
              <p className="t-body-sm muted" style={{ textAlign: 'center' }}>Or carry on in your browser</p>
              <Button variant="secondary" onClick={() => navigate('/sign-up')}>Create an account</Button>
              <Button variant="tertiary" onClick={() => navigate('/sign-in')}>I already have an account</Button>
            </>
          )}
        </div>
      </div>
    </AuthFrame>
  )
}
