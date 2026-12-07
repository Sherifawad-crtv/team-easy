import { describe, expect, it } from 'vitest'
import { seenWhen, statusLine } from './status'

const noon = new Date(2026, 10, 24, 12, 0).getTime()
const at = (days: number, h: number, m = 0) => new Date(2026, 10, 24 - days, h, m).getTime()

describe('status line', () => {
  it('says Online and Away as they are', () => {
    expect(statusLine('online')).toBe('Online')
    expect(statusLine('away', at(0, 11), noon)).toBe('Away')
  })

  it('says nothing when the status is private', () => {
    expect(statusLine(undefined, at(0, 9), noon)).toBeUndefined()
  })

  it('says when an offline person was last seen: today, yesterday, then the date', () => {
    expect(statusLine('offline', at(0, 9, 5), noon)).toMatch(/^Last seen today at /)
    expect(statusLine('offline', at(1, 22, 10), noon)).toMatch(/^Last seen yesterday at /)
    expect(statusLine('offline', at(9, 8), noon)).toMatch(/^Last seen on \d+ \w+|^Last seen on \w+ \d+/)
  })

  it('falls back to Offline when no time is known', () => {
    expect(statusLine('offline', undefined, noon)).toBe('Offline')
  })

  it('uses a shorter wording in tight places', () => {
    expect(statusLine('offline', at(1, 22, 10), noon, true)).toMatch(/^Last seen yesterday \d/)
  })

  it('formats the moment in words', () => {
    expect(seenWhen(at(0, 9), noon)).toMatch(/^today at /)
    expect(seenWhen(at(1, 9), noon)).toMatch(/^yesterday at /)
  })
})
