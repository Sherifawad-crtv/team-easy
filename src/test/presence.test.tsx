import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import { mockApi } from '../data/mock/mockApi'
import { scenarioStore } from '../data/mock/scenario'
import { CallsProvider } from '../state/calls'
import type { Conversation } from '../data/types'
import { ContactSheet } from '../features/chat/ContactSheet'
import { PresenceTag } from '../design/ui'

beforeEach(async () => {
  localStorage.clear()
  sessionStorage.clear()
  scenarioStore.set('normal')
  await mockApi.auth.signIn('layla@acme.co', 'longpass1')
})
afterEach(cleanup)

const conv = (over: Partial<Conversation>): Conversation => ({ id: 'c-x', kind: 'direct', memberId: 'u-x', title: 'Dana Cole', lastMessage: '', lastAt: 0, unread: 0, ...over })
const sheet = (c: Conversation) => render(<MemoryRouter><CallsProvider><ContactSheet conversation={c} onClose={() => {}} /></CallsProvider></MemoryRouter>)

describe('presence tags', () => {
  it('labels online, away and offline, and shows nothing when unknown', () => {
    const { container, rerender } = render(<PresenceTag presence="online" />)
    expect(container.textContent).toBe('Online')
    rerender(<PresenceTag presence="away" />)
    expect(container.textContent).toBe('Away')
    rerender(<PresenceTag presence="offline" />)
    expect(container.textContent).toBe('Offline')
    rerender(<PresenceTag />)
    expect(container.textContent).toBe('')
  })

  it('contact info shows the tag, and last seen for someone offline', () => {
    sheet(conv({ presence: 'offline', lastSeenAt: Date.now() - 3600_000 }))
    expect(screen.getByText('Offline')).toBeTruthy()
    expect(screen.getByText(/^Last seen today at /)).toBeTruthy()
  })

  it('contact info shows no status at all when it is private', () => {
    sheet(conv({}))
    expect(screen.queryByText('Online')).toBeNull()
    expect(screen.queryByText('Offline')).toBeNull()
    expect(screen.queryByText(/Last seen/)).toBeNull()
  })
})

describe('who can see status (mock rules, like WhatsApp: it goes both ways)', () => {
  const direct = async (id: string) => (await mockApi.chat.listConversations()).find((c) => c.id === id)!

  it('shows online, away and offline people with their last seen', async () => {
    expect((await direct('c-omar')).presence).toBe('online')
    const yuki = await direct('c-yuki')
    expect(yuki.presence).toBe('away')
    expect(yuki.lastSeenAt).toBeGreaterThan(0)
    const people = await mockApi.chat.searchMembers('Jonas')
    expect(people[0]).toMatchObject({ presence: 'offline' })
    expect(people[0].lastSeenAt).toBeGreaterThan(0)
  })

  it('a person who keeps their status private shows nothing', async () => {
    const noor = await direct('c-noor')
    expect(noor.presence).toBeUndefined()
    expect(noor.lastSeenAt).toBeUndefined()
  })

  it('if you hide yours, you do not see anyone elses', async () => {
    await mockApi.settings.savePrivacy({ onlineStatus: 'nobody' })
    expect((await direct('c-omar')).presence).toBeUndefined()
    expect((await mockApi.chat.searchMembers('Omar'))[0].presence).toBeUndefined()
    const members = await mockApi.groups.members('g-product')
    expect(members.filter((m) => !m.isMe).every((m) => m.presence === undefined)).toBe(true)
    await mockApi.settings.savePrivacy({ onlineStatus: 'everyone' })
    expect((await direct('c-omar')).presence).toBe('online')
  })
})
