import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import { mockApi } from '../data/mock/mockApi'
import { scenarioStore } from '../data/mock/scenario'
import { CallsProvider } from '../state/calls'
import { SessionProvider, useSession } from '../state/session'
import type { Conversation } from '../data/types'
import { validate } from '../features/auth/validators'
import { EditProfileScreen } from '../features/account/EditProfileScreen'
import { ContactSheet } from '../features/chat/ContactSheet'
import { SignUpScreen } from '../features/auth/SignUpScreen'

beforeEach(async () => {
  localStorage.clear()
  sessionStorage.clear()
  scenarioStore.set('normal')
  await mockApi.auth.signIn('layla@acme.co', 'longpass1')
})
afterEach(cleanup)

describe('phone and ID number rules', () => {
  it('both are optional: empty is fine', () => {
    expect(validate.phone('')).toBeUndefined()
    expect(validate.phone('   ')).toBeUndefined()
    expect(validate.idNumber('')).toBeUndefined()
  })

  it('accepts a phone number with the country code, spaces and dashes', () => {
    expect(validate.phone('+20 100 123 4567')).toBeUndefined()
    expect(validate.phone('(415) 555-0198')).toBeUndefined()
  })

  it('refuses letters and the wrong number of digits', () => {
    expect(validate.phone('call me')).toMatch(/digits/)
    expect(validate.phone('+1 23')).toMatch(/7 to 15 digits/)
    expect(validate.phone('+1 234 567 890 123 456 789')).toMatch(/7 to 15 digits/)
  })

  it('accepts a normal ID and refuses symbols and odd lengths', () => {
    expect(validate.idNumber('AB-1234567')).toBeUndefined()
    expect(validate.idNumber('123')).toMatch(/4 to 24/)
    expect(validate.idNumber('12 34 56')).toMatch(/4 to 24/)
  })
})

// Like the app, show the screen only once the signed-in account is known.
function Ready() {
  const { account } = useSession()
  return account ? <EditProfileScreen /> : null
}
const edit = () => render(<MemoryRouter><SessionProvider><Ready /></SessionProvider></MemoryRouter>)

describe('edit profile', () => {
  it('saves a phone number and an ID number, and removing them clears them', async () => {
    edit()
    fireEvent.change(await screen.findByLabelText('Phone number (optional)', {}, { timeout: 3000 }), { target: { value: '+20 100 123 4567' } })
    fireEvent.change(screen.getByLabelText('ID number (optional)'), { target: { value: 'AB-1234567' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }))
    await screen.findByText('Profile updated', {}, { timeout: 3000 })
    expect(await mockApi.auth.restoreSession()).toMatchObject({ phone: '+20 100 123 4567', idNumber: 'AB-1234567' })
    fireEvent.change(screen.getByLabelText('Phone number (optional)'), { target: { value: '' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }))
    await waitFor(async () => expect((await mockApi.auth.restoreSession())?.phone).toBeUndefined(), { timeout: 3000 })
  })

  it('shows what is wrong with an invalid phone number and does not save', async () => {
    edit()
    fireEvent.change(await screen.findByLabelText('Phone number (optional)', {}, { timeout: 3000 }), { target: { value: 'abc' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }))
    await screen.findByText('Use digits, spaces and a leading +')
    expect((await mockApi.auth.restoreSession())?.phone).toBeUndefined()
  })

  it('says the ID number is private', async () => {
    edit()
    expect(await screen.findByText('Kept private. Only you can see it.', {}, { timeout: 3000 })).toBeTruthy()
  })
})

describe('sign up', () => {
  const signUp = () => render(<MemoryRouter><SessionProvider><SignUpScreen /></SessionProvider></MemoryRouter>)

  it('keeps phone and ID out of the way until asked, then shows both as optional', async () => {
    await mockApi.auth.signOut()
    signUp()
    expect(screen.queryByLabelText('Phone number (optional)')).toBeNull()
    fireEvent.click(await screen.findByRole('button', { name: /Add phone number or ID number/ }, { timeout: 3000 }))
    expect(screen.getByLabelText('Phone number (optional)')).toBeTruthy()
    expect(screen.getByLabelText('ID number (optional)')).toBeTruthy()
  })

  it('an invalid phone number stops sign up with a reason', async () => {
    await mockApi.auth.signOut()
    signUp()
    fireEvent.change(await screen.findByLabelText('Full name', {}, { timeout: 3000 }), { target: { value: 'Dana Cole' } })
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'dana@acme.co' } })
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'longpass1' } })
    fireEvent.click(screen.getByRole('button', { name: /Add phone number or ID number/ }))
    fireEvent.change(screen.getByLabelText('Phone number (optional)'), { target: { value: 'nope' } })
    fireEvent.click(screen.getByRole('button', { name: 'Create account' }))
    await screen.findByText('Use digits, spaces and a leading +')
    expect(await mockApi.auth.restoreSession()).toBeNull()
  })
})

describe('contact info', () => {
  const sheet = (c: Partial<Conversation>) =>
    render(<MemoryRouter><CallsProvider><ContactSheet conversation={{ id: 'c-x', kind: 'direct', memberId: 'u-x', title: 'Dana Cole', lastMessage: '', lastAt: 0, unread: 0, ...c }} onClose={() => {}} /></CallsProvider></MemoryRouter>)

  it('shows a phone number the person shares, as a row that dials', () => {
    sheet({ phone: '+20 100 555 0142' })
    expect(screen.getByRole('button', { name: /\+20 100 555 0142/ })).toBeTruthy()
  })

  it('shows nothing when there is no phone number', () => {
    sheet({})
    expect(screen.queryByText('Phone number')).toBeNull()
  })

  it('the mock gives phone numbers to some people only, and defaults Privacy to contacts', async () => {
    const list = await mockApi.chat.listConversations()
    expect(list.find((c) => c.id === 'c-omar')?.phone).toBe('+20 100 555 0142')
    expect(list.find((c) => c.id === 'c-sam')?.phone).toBeUndefined()
    expect((await mockApi.settings.privacy()).phoneNumber).toBe('contacts')
  })
})
