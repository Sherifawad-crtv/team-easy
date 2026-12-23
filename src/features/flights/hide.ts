import { daysLeftLabel } from '../data/retention'

/** "Hides in 2 days", "Hides in 9 hours", or "Hidden". */
export function hideLabel(hideAt: number, now = Date.now()): string {
  if (hideAt <= now) return 'Hidden'
  return `Hides in ${daysLeftLabel(hideAt, now).text.replace(' left', '')}`
}

const fmt = new Intl.DateTimeFormat(undefined, { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })
export const hideDate = (ms: number) => fmt.format(ms)

export const durationLabel = (days: number) => (days === 1 ? '24 hours' : days % 7 === 0 ? (days === 7 ? '1 week' : `${days / 7} weeks`) : `${days} days`)
