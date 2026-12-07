import type { Presence } from '../../data/types'
import { messageTime } from './format'

const startOfDay = (t: number) => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime() }
const DAY = 86_400_000
const dateFmt = new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short' })

/** "today at 3:40 PM", "yesterday at 3:40 PM", or "on 12 Nov". */
export function seenWhen(at: number, now = Date.now(), compact = false): string {
  const days = Math.round((startOfDay(now) - startOfDay(at)) / DAY)
  const joiner = compact ? ' ' : ' at '
  if (days <= 0) return `today${joiner}${messageTime(at)}`
  if (days === 1) return `yesterday${joiner}${messageTime(at)}`
  return `on ${dateFmt.format(at)}`
}

/**
 * What to say about someone's presence under their name: "Online", "Away", or when they are
 * offline and we know it, "Last seen today at 3:40 PM". Returns nothing when the person hides it
 * (or you hide yours), so the screen shows no status at all instead of a wrong one.
 */
export function statusLine(presence?: Presence, lastSeenAt?: number, now = Date.now(), compact = false): string | undefined {
  if (!presence) return undefined
  if (presence === 'online') return 'Online'
  if (presence === 'away') return 'Away'
  return lastSeenAt ? `Last seen ${seenWhen(lastSeenAt, now, compact)}` : 'Offline'
}

export const PRESENCE_LABEL: Record<Presence, string> = { online: 'Online', away: 'Away', offline: 'Offline' }
