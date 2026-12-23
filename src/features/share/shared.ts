// What another app handed over through the phone's share sheet (DEV-04). The service
// worker (public/sw.js) keeps files in a cache called te-share until they are sent.

export interface Shared { text: string; files: File[] }

const KEY = 'te.pendingShare'
const CACHE = 'te-share'

/** Remembers what was being shared across sign-in. */
export const pendingShare = {
  get(): string | null { try { return sessionStorage.getItem(KEY) } catch { return null } },
  set(search: string) { try { sessionStorage.setItem(KEY, search) } catch { /* ignore */ } },
  clear() { try { sessionStorage.removeItem(KEY) } catch { /* ignore */ } },
}

/** Title, text and link in one message, without saying the same thing twice. */
export function joinText(title?: string | null, text?: string | null, url?: string | null): string {
  const parts: string[] = []
  for (const p of [title, text, url]) {
    const t = p?.trim()
    if (t && !parts.some((x) => x.includes(t))) parts.push(t)
  }
  return parts.join('\n')
}

export async function readShared(search: string): Promise<Shared> {
  const q = new URLSearchParams(search)
  const direct = joinText(q.get('title'), q.get('text'), q.get('url'))
  if (!q.has('stash') || !('caches' in globalThis)) return { text: direct, files: [] }
  const cache = await caches.open(CACHE)
  const meta = await cache.match('/te-share/meta')
  if (!meta) return { text: direct, files: [] }
  const m = (await meta.json()) as { title?: string; text?: string; url?: string; files: { name: string; type: string }[] }
  const files = await Promise.all(m.files.map(async (f, i) => new File([await (await cache.match(`/te-share/file/${i}`))!.blob()], f.name, { type: f.type })))
  return { text: joinText(m.title, m.text, m.url), files }
}

export async function clearShared() {
  pendingShare.clear()
  if ('caches' in globalThis) await caches.delete(CACHE).catch(() => false)
}
