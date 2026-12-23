// Mock for the media library of each team (MED-04) and the phone's contacts (DEV-02).

import type { ContactsApi, MediaApi } from '../api'
import { ApiError } from '../errors'
import type { Conversation, LibraryItem, LibraryTeam, Member, Message, PermissionStatus } from '../types'
import { scenarioStore } from './scenario'
import { DEVICE_CONTACTS, MEMBERS } from './seed'

interface Deps {
  gate: (base?: number) => Promise<void>
  conversations: Conversation[]
  messagesFor: (conversationId: string) => Message[]
  teamOf: (conversationId: string) => { id: string; name: string; parent?: string } | undefined
}

export function createLibrary(deps: Deps): MediaApi {
  return {
    async library() {
      await deps.gate(450)
      if (scenarioStore.get() === 'empty') return { teams: [], items: [] }
      const teams: LibraryTeam[] = []
      const items: LibraryItem[] = []
      for (const c of deps.conversations) {
        const team = deps.teamOf(c.id)
        if (!team) continue
        const files = deps.messagesFor(c.id).filter((m) => m.attachment && !m.attachment.expired)
        if (files.length === 0) continue
        const photos = files.filter((m) => m.attachment!.kind === 'image').length
        teams.push({ groupId: team.id, name: team.name, parent: team.parent, photos, documents: files.length - photos })
        items.push(...files.map((message) => ({ message: { ...message }, groupId: team.id, groupName: team.name })))
      }
      return { teams: teams.sort((a, b) => a.name.localeCompare(b.name)), items: items.sort((a, b) => b.message.at - a.message.at) }
    },
  }
}

export function createContacts(deps: { gate: (base?: number) => Promise<void>; allowed: () => Promise<PermissionStatus>; statusOf: (id?: string) => Pick<Member, 'presence'> }): ContactsApi {
  return {
    async list() {
      await deps.gate(500)
      if ((await deps.allowed()) !== 'granted') throw new ApiError('permission_needed')
      if (scenarioStore.get() === 'empty') return []
      return DEVICE_CONTACTS.map((c) => {
        const m = MEMBERS.find((x) => x.id === c.memberId)
        return { ...c, memberId: m?.id, jobTitle: m?.jobTitle, presence: deps.statusOf(m?.id).presence }
      }).sort((a, b) => a.name.localeCompare(b.name))
    },
  }
}
