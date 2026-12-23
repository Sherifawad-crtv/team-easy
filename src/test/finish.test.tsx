import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { mockApi, simulatePermission } from '../data/mock/mockApi'
import { roleStore } from '../data/mock/role'
import { scenarioStore } from '../data/mock/scenario'
import { ChatsScreen } from '../features/chat/ChatsScreen'
import { NewChatSheet } from '../features/chat/NewChatSheet'
import { FlightsScreen } from '../features/flights/FlightsScreen'
import { NewFlightScreen } from '../features/flights/NewFlightScreen'
import { hideLabel } from '../features/flights/hide'
import { GroupsScreen } from '../features/groups/GroupsScreen'
import { JoinScreen } from '../features/groups/JoinScreen'
import { GetAppScreen } from '../features/install/GetAppScreen'
import { LibraryScreen } from '../features/library/LibraryScreen'
import { ShareScreen } from '../features/share/ShareScreen'
import { joinText } from '../features/share/shared'
import { AdminShell } from '../features/admin/AdminShell'
import { CalendarsPage } from '../features/admin/CalendarsPage'
import { MembersPage } from '../features/admin/MembersPage'
import { TeamPage } from '../features/admin/TeamPage'
import { TeamsPage } from '../features/admin/TeamsPage'
import { SessionProvider } from '../state/session'
import { CallsProvider } from '../state/calls'

const slow = { timeout: 4000 }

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
  return <p data-testid="where">{l.pathname + l.search}</p>
}
const where = () => screen.getByTestId('where').textContent

const app = (path: string) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <Where />
      <SessionProvider>
        <CallsProvider>
          <Routes>
            <Route path="/chats/:id?" element={<ChatsScreen />} />
            <Route path="/groups/flights/new" element={<NewFlightScreen />} />
            <Route path="/groups/flights/:id?" element={<FlightsScreen />} />
            <Route path="/groups/:id?" element={<GroupsScreen />} />
            <Route path="/tools/library" element={<LibraryScreen />} />
            <Route path="/share" element={<ShareScreen />} />
            <Route path="/get" element={<GetAppScreen />} />
            <Route path="/join/:token" element={<JoinScreen />} />
            <Route path="/admin" element={<AdminShell />}>
              <Route path="members" element={<MembersPage />} />
              <Route path="teams" element={<TeamsPage />} />
              <Route path="teams/:id" element={<TeamPage />} />
              <Route path="calendars" element={<CalendarsPage />} />
            </Route>
            <Route path="*" element={null} />
          </Routes>
        </CallsProvider>
      </SessionProvider>
    </MemoryRouter>,
  )

describe('archived chats (GRP-11, DAT-04)', () => {
  it('lives in its own view with the day each chat is deleted', async () => {
    app('/chats')
    fireEvent.click(await screen.findByRole('button', { name: /^Archived/ }, slow))
    await screen.findByRole('heading', { name: 'Archived' })
    expect(await screen.findByText('Marco Rossi')).toBeTruthy()
    expect(screen.getAllByText(/^Deleted in \d+ days$/).length).toBeGreaterThan(0)
    expect(screen.queryByText('Omar Al-Fayed')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Back to chats' }))
    await screen.findByText('Omar Al-Fayed')
    expect(screen.queryByText('Marco Rossi')).toBeNull()
  })

  it('archives from the menu and can be undone', async () => {
    app('/chats')
    const row = (await screen.findByText('Omar Al-Fayed', {}, slow)).closest('button')!
    fireEvent.contextMenu(row)
    fireEvent.click(await screen.findByRole('button', { name: 'Archive chat' }))
    await screen.findByText('Chat archived', {}, slow)
    await waitFor(() => expect(screen.queryByText('Omar Al-Fayed')).toBeNull())
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }))
    await screen.findByText('Omar Al-Fayed', {}, slow)
  })

  it('refuses to archive a group chat for one person', async () => {
    await expect(mockApi.chat.setArchived('c-product', true)).rejects.toBeTruthy()
  })
})

describe('contacts (DEV-02)', () => {
  const sheet = () => render(<MemoryRouter><NewChatSheet onClose={() => {}} onOpened={() => {}} /></MemoryRouter>)

  it('explains first, then splits contacts into here and not here yet', async () => {
    sheet()
    fireEvent.click(screen.getByRole('button', { name: 'My contacts' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Continue' }))
    const here = await screen.findByRole('region', { name: 'Already here' }, slow)
    expect(within(here).getByText('Omar')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Invite Adam Novak' })).toBeTruthy()
  })

  it('has a way forward when access is denied', async () => {
    simulatePermission('contacts', 'denied')
    sheet()
    fireEvent.click(screen.getByRole('button', { name: 'My contacts' }))
    await screen.findByText('Contacts access is off', {}, slow)
    expect(screen.getByRole('button', { name: 'Try again' })).toBeTruthy()
  })
})

describe('flights (GRP-03, GRP-04)', () => {
  it('shows progress, when each hides, and keeps hidden ones apart', async () => {
    app('/groups/flights')
    await screen.findByText('Store review submission', {}, slow)
    expect(screen.getByText(/3 of 5 tasks done · Hides in/)).toBeTruthy()
    expect(screen.queryByText('Client demo in November')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: /^Hidden \(1\)/ }))
    expect(screen.getByText('Client demo in November')).toBeTruthy()
  })

  it('ticks a task off and counts it', async () => {
    app('/groups/flights/f-offsite')
    fireEvent.click(await screen.findByRole('checkbox', { name: /Collect dietary needs/ }, slow))
    await screen.findByText('3 of 3 done')
    await screen.findByText('Every task is done')
  })

  it('needs a name and another person', async () => {
    app('/groups/flights/new')
    fireEvent.click(await screen.findByRole('button', { name: 'Start flight' }, slow))
    expect(screen.getByText('Give it a name')).toBeTruthy()
    expect(screen.getByText('Choose at least one other person')).toBeTruthy()
  })

  it('a hidden flight takes its chat out of the list, and a new time brings it back', async () => {
    const f = await mockApi.flights.create({ name: 'Short job', memberIds: ['u-omar'], tasks: [], hideAt: Date.now() + 3_600_000 })
    const titles = async () => (await mockApi.chat.listConversations()).map((c) => c.title)
    expect(await titles()).toContain('Short job')
    expect((await mockApi.flights.hide(f.id)).hidden).toBe(true)
    expect(await titles()).not.toContain('Short job')
    await mockApi.flights.update(f.id, { hideAt: Date.now() + 7_200_000 })
    expect(await titles()).toContain('Short job')
    const { undoToken } = await mockApi.flights.remove(f.id)
    expect((await mockApi.flights.undoDelete(undoToken)).name).toBe('Short job')
    await mockApi.flights.remove(f.id)
  })

  it('a member cannot manage a flight someone else started', async () => {
    roleStore.set('member')
    const f = await mockApi.flights.get('f-offsite')
    expect(f.canManage).toBe(false)
    await expect(mockApi.flights.hide('f-offsite')).rejects.toMatchObject({ code: 'not_allowed' })
  })

  it('says when it hides in plain words', () => {
    expect(hideLabel(1000, 2000)).toBe('Hidden')
    expect(hideLabel(3 * 86_400_000, 0)).toBe('Hides in 3 days')
  })

  it('has an empty and an error state', async () => {
    scenarioStore.set('empty')
    app('/groups/flights')
    await screen.findByText('No flights right now', {}, slow)
    cleanup()
    scenarioStore.set('error')
    app('/groups/flights')
    await screen.findAllByRole('button', { name: 'Try again' }, slow)
  })
})

describe('library (MED-04)', () => {
  it('filters by team and never shows files from 1-to-1 chats', async () => {
    const lib = await mockApi.media.library()
    expect(lib.items.length).toBeGreaterThan(5)
    const direct = new Set((await mockApi.chat.listConversations()).filter((c) => c.kind === 'direct').map((c) => c.id))
    expect(lib.items.some((i) => direct.has(i.message.conversationId))).toBe(false)
    app('/tools/library?team=g-finance')
    await screen.findByRole('heading', { name: 'Library' }, slow)
    fireEvent.click(screen.getByRole('button', { name: 'Documents' }))
    await screen.findByText('september-close.xlsx', {}, slow)
    expect(screen.queryByText('Q4-roadmap.pdf')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'All teams' }))
    await screen.findByText('Q4-roadmap.pdf')
  })

  it('has an empty state', async () => {
    scenarioStore.set('empty')
    app('/tools/library')
    await screen.findByText('No photos yet', {}, slow)
  })
})

describe('sharing into the app (DEV-04)', () => {
  it('does not repeat the same words', () => {
    expect(joinText('News', 'News https://a.example', 'https://a.example')).toBe('News\nNews https://a.example')
    expect(joinText(null, 'Hi', null)).toBe('Hi')
  })

  it('sends to a chosen chat and opens it', async () => {
    app('/share?text=Look%20at%20this')
    fireEvent.click(await screen.findByRole('checkbox', { name: /Sam Okafor/ }, slow))
    fireEvent.click(screen.getByRole('button', { name: 'Send to Sam Okafor' }))
    await waitFor(() => expect(where()).toMatch(/^\/chats\/c-/), slow)
  })

  it('names the chats it did not reach and lets you try again', async () => {
    app('/share?text=%23fail')
    fireEvent.click(await screen.findByRole('checkbox', { name: /Sam Okafor/ }, slow))
    fireEvent.click(screen.getByRole('button', { name: 'Send to Sam Okafor' }))
    await screen.findByRole('button', { name: 'Try again' }, slow)
  })

  it('says so when nothing was shared, and asks for sign-in when signed out', async () => {
    app('/share')
    await screen.findByText('Nothing to send', {}, slow)
    cleanup()
    await mockApi.auth.signOut()
    app('/share?text=Hi')
    fireEvent.click(await screen.findByRole('button', { name: 'Sign in' }, slow))
    expect(sessionStorage.getItem('te.pendingShare')).toBe('?text=Hi')
  })
})

describe('getting the app (GRP-07)', () => {
  it('offers the stores on a group link and on the personal link', async () => {
    await mockApi.auth.signOut()
    const open = vi.spyOn(window, 'open').mockReturnValue(null)
    app('/join/G-g-product')
    await screen.findByText("You're invited to join", {}, slow)
    fireEvent.click(screen.getByRole('button', { name: /App Store/ }))
    expect(open.mock.calls[0][0]).toContain('apps.apple.com')
    open.mockRestore()
    cleanup()
    app('/get')
    await screen.findByRole('button', { name: /Google Play/ }, slow)
  })
})

describe('admin portal edits', () => {
  it('opens a team inside the portal and renames it', async () => {
    app('/admin/teams/g-ops')
    await screen.findByRole('heading', { name: 'Operations' }, slow)
    fireEvent.click(screen.getByRole('button', { name: 'Rename' }))
    fireEvent.change(screen.getByRole('textbox', { name: 'Name' }), { target: { value: 'Engineering' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save name' }))
    await screen.findByText('That name is already used here', {}, slow)
    fireEvent.change(screen.getByRole('textbox', { name: 'Name' }), { target: { value: 'Ops' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save name' }))
    await screen.findByRole('heading', { name: 'Ops' }, slow)
    await mockApi.groups.rename('g-ops', 'Operations')
  })

  it('corrects a member, and refuses an email someone else has', async () => {
    app('/admin/members')
    fireEvent.click((await screen.findAllByRole('button', { name: 'Edit' }, slow))[0])
    fireEvent.change(screen.getByLabelText('Work email'), { target: { value: 'sam.okafor@acme.example' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))
    await within(screen.getByRole('dialog')).findByRole('alert', {}, slow)
    fireEvent.change(screen.getByLabelText('Work email'), { target: { value: 'omar.al-fayed@acme.example' } })
    fireEvent.change(screen.getByLabelText('Job title (optional)'), { target: { value: 'Head of engineering' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))
    await screen.findByText('Omar Al-Fayed was updated.', {}, slow)
  })

  it('edits and deletes a calendar and an event', async () => {
    const cal = await mockApi.calendar.createCalendar({ name: 'Trips', description: '', tone: 1 })
    const start = Date.now() + 86_400_000
    const e = await mockApi.calendar.createEvent({ calendarId: cal.id, title: 'Bus', start, end: start + 3_600_000, allDay: false })
    expect((await mockApi.calendar.updateEvent(e.id, { ...e, title: 'Train' })).title).toBe('Train')
    expect((await mockApi.calendar.updateCalendar(cal.id, { name: 'Travel', description: 'Trips', tone: 2 })).name).toBe('Travel')
    app('/admin/calendars')
    fireEvent.click(await screen.findByRole('button', { name: 'Delete Travel' }, slow))
    fireEvent.click(screen.getByRole('button', { name: 'Delete calendar' }))
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Delete Travel' })).toBeNull(), slow)
    expect((await mockApi.calendar.events(start - 1, start + 1)).some((x) => x.title === 'Train')).toBe(false)
  })
})
