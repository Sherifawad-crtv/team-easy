import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { mockApi } from '../data/mock/mockApi'
import { scenarioStore } from '../data/mock/scenario'
import { roleStore } from '../data/mock/role'
import { SessionProvider } from '../state/session'
import { AppShell } from '../features/shell/AppShell'
import { ToolsScreen } from '../features/tools/ToolsScreen'
import { CalendarScreen } from '../features/calendar/CalendarScreen'

beforeEach(async () => {
  localStorage.clear()
  sessionStorage.clear()
  scenarioStore.set('normal')
  roleStore.set('admin')
  await mockApi.auth.signIn('layla@acme.co', 'longpass1')
})
afterEach(cleanup)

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
          <Route element={<AppShell />}>
            <Route path="/tools" element={<ToolsScreen />} />
            <Route path="/tools/calendar" element={<CalendarScreen />} />
            <Route path="/chats" element={<p>Chats page</p>} />
          </Route>
        </Routes>
      </SessionProvider>
    </MemoryRouter>,
  )

describe('tools tab', () => {
  it('replaces the calendar tab: Chats, Groups, Tools, Account', async () => {
    app('/tools')
    const nav = (await screen.findAllByRole('navigation', { name: 'Main' }, { timeout: 3000 })).at(-1)!
    const labels = [...nav.querySelectorAll('a')].map((a) => a.textContent)
    expect(labels).toEqual(['Chats', 'Groups', 'Tools', 'Account'])
  })

  it('lists the calendar as a tool and opens it on its own page', async () => {
    app('/tools')
    fireEvent.click(await screen.findByRole('button', { name: /Calendar/ }, { timeout: 3000 }))
    await waitFor(() => expect(screen.getByTestId('where').textContent).toBe('/tools/calendar'))
    await screen.findByRole('heading', { name: 'Calendar' }, { timeout: 3000 })
  })

  it('the calendar page has a way back to Tools', async () => {
    app('/tools/calendar')
    fireEvent.click(await screen.findByRole('button', { name: 'Back' }, { timeout: 3000 }))
    await waitFor(() => expect(screen.getByTestId('where').textContent).toBe('/tools'))
  })
})
