import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { mockApi } from '../data/mock/mockApi'
import { scenarioStore } from '../data/mock/scenario'
import { roleStore } from '../data/mock/role'
import { SessionProvider } from '../state/session'
import { AccountScreen } from '../features/account/AccountScreen'
import { InvitePeopleScreen } from '../features/tools/InvitePeopleScreen'
import { ToolsScreen } from '../features/tools/ToolsScreen'

beforeEach(async () => {
  localStorage.clear()
  sessionStorage.clear()
  scenarioStore.set('normal')
  roleStore.set('admin')
  await mockApi.auth.signIn('layla@acme.co', 'longpass1')
})
afterEach(() => {
  cleanup()
  Object.defineProperty(navigator, 'share', { value: undefined, configurable: true, writable: true })
})

function Where() {
  const l = useLocation()
  return <p data-testid="where">{l.pathname}</p>
}
const app = (path: string) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <Where />
      <SessionProvider>
        <Routes>
          <Route path="/tools" element={<ToolsScreen />} />
          <Route path="/tools/invite" element={<InvitePeopleScreen />} />
          <Route path="/account" element={<AccountScreen />} />
        </Routes>
      </SessionProvider>
    </MemoryRouter>,
  )

describe('invite people', () => {
  it('shows a QR code, the link and a Send invitation button at the bottom', async () => {
    app('/tools/invite')
    await screen.findByRole('img', { name: /QR code that opens your invitation link/ }, { timeout: 3000 })
    expect(screen.getByText('Scan to join')).toBeTruthy()
    expect(screen.getByLabelText('Your invitation link').textContent).toMatch(/^https:\/\//)
    const send = screen.getByRole('button', { name: 'Send invitation' }) as HTMLButtonElement
    expect(send.disabled).toBe(false)
    expect(send.closest('.cta-bar')).toBeTruthy()
  })

  it('the button waits until the invitation is ready', () => {
    app('/tools/invite')
    expect((screen.getByRole('button', { name: 'Send invitation' }) as HTMLButtonElement).disabled).toBe(true)
    expect(screen.getByLabelText('Loading your invitation')).toBeTruthy()
  })

  it('opens the phone share sheet with the invitation', async () => {
    const share = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'share', { value: share, configurable: true, writable: true })
    app('/tools/invite')
    await screen.findByRole('img', { name: /QR code/ }, { timeout: 3000 })
    fireEvent.click(screen.getByRole('button', { name: 'Send invitation' }))
    await waitFor(() => expect(share).toHaveBeenCalledTimes(1))
    expect(share.mock.calls[0][0].text).toMatch(/^Join me: https:\/\//)
  })

  it('without a share sheet it offers message, email and copy', async () => {
    app('/tools/invite')
    await screen.findByRole('img', { name: /QR code/ }, { timeout: 3000 })
    fireEvent.click(screen.getByRole('button', { name: 'Send invitation' }))
    const sheet = (await screen.findAllByRole('dialog')).at(-1)!
    for (const name of ['Message', 'Email', 'Copy link']) expect(within(sheet).getByRole('button', { name: new RegExp(name) })).toBeTruthy()
  })

  it('closing the share sheet is not an error', async () => {
    const share = vi.fn().mockRejectedValue(Object.assign(new Error('closed'), { name: 'AbortError' }))
    Object.defineProperty(navigator, 'share', { value: share, configurable: true, writable: true })
    app('/tools/invite')
    await screen.findByRole('img', { name: /QR code/ }, { timeout: 3000 })
    fireEvent.click(screen.getByRole('button', { name: 'Send invitation' }))
    await waitFor(() => expect(share).toHaveBeenCalled())
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('shows an error with Try again, and the button stays off', async () => {
    scenarioStore.set('error')
    app('/tools/invite')
    await screen.findByRole('button', { name: 'Try again' }, { timeout: 3000 })
    expect((screen.getByRole('button', { name: 'Send invitation' }) as HTMLButtonElement).disabled).toBe(true)
  })

  it('is the same code every time for the same person', async () => {
    const a = await mockApi.invites.share()
    const b = await mockApi.invites.share()
    expect(a.url).toBe(b.url)
  })
})

describe('where it is opened from', () => {
  it('Tools has an Invite people row', async () => {
    app('/tools')
    fireEvent.click(await screen.findByRole('button', { name: /Invite people/ }, { timeout: 3000 }))
    await waitFor(() => expect(screen.getByTestId('where').textContent).toBe('/tools/invite'))
  })

  it('Account, Invite a friend opens the same screen', async () => {
    app('/account')
    fireEvent.click(await screen.findByRole('button', { name: /Invite a friend/ }, { timeout: 3000 }))
    await waitFor(() => expect(screen.getByTestId('where').textContent).toBe('/tools/invite'))
  })
})
