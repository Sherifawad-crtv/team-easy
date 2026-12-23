import type { LibraryItem } from '../../data/types'

const month = new Intl.DateTimeFormat(undefined, { month: 'long' })
const monthYear = new Intl.DateTimeFormat(undefined, { month: 'long', year: 'numeric' })

/** Splits items that are already newest first into months, with friendly names. */
export function byMonth(items: LibraryItem[], now = Date.now()): { key: string; label: string; items: LibraryItem[] }[] {
  const today = new Date(now)
  const out: { key: string; label: string; items: LibraryItem[] }[] = []
  for (const it of items) {
    const d = new Date(it.message.at)
    const key = `${d.getFullYear()}-${d.getMonth()}`
    const last = out[out.length - 1]
    if (last?.key === key) last.items.push(it)
    else {
      const sameYear = d.getFullYear() === today.getFullYear()
      const label = sameYear && d.getMonth() === today.getMonth() ? 'This month' : (sameYear ? month : monthYear).format(d)
      out.push({ key, label, items: [it] })
    }
  }
  return out
}
