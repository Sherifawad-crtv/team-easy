// Mock for the person's own "invite people to the app" link.

import type { InvitesApi } from '../api'
import { LEGAL } from '../../config/legal'

interface Deps {
  gate: (base?: number) => Promise<void>
  accountId: () => string
}

export function createInvites(deps: Deps) {
  const api: InvitesApi = {
    async share() {
      await deps.gate(300)
      // A short code that is the same every time for the same person, so their code can be recognised.
      const code = [...deps.accountId()].reduce((n, ch) => (n * 31 + ch.charCodeAt(0)) >>> 0, 7).toString(36)
      const url = `${LEGAL.shareUrl}?invite=${code}`
      return { url, message: `Join me: ${url}` }
    },
  }
  return { api }
}
