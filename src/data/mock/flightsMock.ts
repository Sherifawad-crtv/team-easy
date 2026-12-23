// Mock for flights: short-lived groups with people, tasks and a date they hide themselves (GRP-03, GRP-04).

import type { FlightApi } from '../api'
import { LIMITS } from '../../config/limits'
import { ApiError } from '../errors'
import type { ChatEvent, Conversation, Flight, FlightParty, Message } from '../types'
import { roleStore } from './role'
import { scenarioStore } from './scenario'
import { MEMBERS, ME } from './seed'

const HOUR = 3_600_000
const DAY = 24 * HOUR

interface Task { id: string; title: string; assignee?: string; done: boolean; doneBy?: string; doneAt?: number }
interface Row {
  id: string
  name: string
  about?: string
  owner: string
  people: string[]
  tasks: Task[]
  createdAt: number
  hideAt: number
  deletedAt?: number
  left?: boolean
}

const task = (id: string, title: string, assignee?: string, doneBy?: string): Task =>
  ({ id, title, assignee, done: Boolean(doneBy), doneBy, doneAt: doneBy ? Date.now() - 5 * HOUR : undefined })

const seed = (): Row[] => [
  { id: 'f-store', name: 'Store review submission', about: 'Get build 214 through App Store and Google Play review.', owner: ME.id,
    people: [ME.id, 'u-sam', 'u-omar', 'u-priya'], createdAt: Date.now() - 2 * DAY, hideAt: Date.now() + 2 * DAY + 3 * HOUR,
    tasks: [
      task('t1', 'Final screenshots for both stores', ME.id, ME.id), task('t2', 'Update the privacy answers', 'u-priya', 'u-priya'),
      task('t3', 'QA sign-off on push notifications', 'u-sam'), task('t4', 'Upload build 214', 'u-omar', 'u-omar'), task('t5', 'Submit for review', 'u-omar'),
    ] },
  { id: 'f-offsite', name: 'Friday offsite transport', about: 'Buses, pick-up points and who drives.', owner: 'u-maya',
    people: ['u-maya', 'u-tomas', 'u-fatima', ME.id], createdAt: Date.now() - DAY, hideAt: Date.now() + 9 * HOUR,
    tasks: [task('t1', 'Confirm two buses', 'u-maya', 'u-maya'), task('t2', 'Share pick-up points', 'u-tomas', 'u-tomas'), task('t3', 'Collect dietary needs', ME.id)] },
  { id: 'f-demo', name: 'Client demo in November', owner: 'u-marco',
    people: ['u-marco', 'u-amelia', ME.id], createdAt: Date.now() - 20 * DAY, hideAt: Date.now() - 6 * DAY,
    tasks: [task('t1', 'Demo script', 'u-amelia', 'u-amelia'), task('t2', 'Test accounts', ME.id, ME.id)] },
]

/** The first messages of the sample flight chats: [flight, who, text, minutes ago]. */
const LINES: [string, string, string, number][] = [
  ['f-store', ME.id, 'Made this so we can get the submission done by the end of the week.', 2900],
  ['f-store', 'u-priya', 'Privacy answers are updated in both stores ✅', 1500],
  ['f-store', 'u-omar', 'Build 214 is uploaded. Waiting on QA before I submit.', 320],
  ['f-store', 'u-sam', 'Two push tests left, I will finish them today', 52],
  ['f-offsite', 'u-maya', 'Two buses confirmed for 8:30 from the main entrance.', 400],
  ['f-offsite', 'u-tomas', 'Pick-up points are in the task list now', 210],
  ['f-demo', 'u-marco', 'Demo went well, thanks both!', 6 * 1440 + 200],
]

export interface FlightDeps {
  conversations: Conversation[]
  history: Map<string, Message[]>
  emit: (e: ChatEvent) => void
  gate: (base?: number) => Promise<void>
}

export function createFlights({ conversations, history, emit, gate }: FlightDeps) {
  let rows = seed()
  let next = 1
  const stashed = new Map<string, Conversation>()
  const nameOf = (id: string) => (id === ME.id ? ME.name : (MEMBERS.find((m) => m.id === id)?.name ?? 'Someone who left'))
  const convId = (r: Row) => `c-${r.id}`
  const isHidden = (r: Row) => r.hideAt <= Date.now()
  const canManage = (r: Row) => r.owner === ME.id || roleStore.get() === 'admin'

  function ensureConv(r: Row): Conversation {
    let conv = conversations.find((c) => c.id === convId(r))
    if (!conv) {
      const list: Message[] = LINES.filter(([f]) => f === r.id).map(([, who, text, mins], i) => ({
        id: `${convId(r)}-m${i}`, conversationId: convId(r), senderId: who, senderName: nameOf(who), text, at: Date.now() - mins * 60_000, status: 'sent',
      }))
      const last = list[list.length - 1]
      history.set(convId(r), list)
      conv = {
        id: convId(r), kind: 'flight', title: r.name, flightId: r.id, memberCount: r.people.length, unread: r.id === 'f-store' ? 1 : 0,
        lastMessage: last ? `${last.senderName.split(' ')[0]}: ${last.text}` : '', lastSender: last?.senderName.split(' ')[0], lastAt: last?.at ?? r.createdAt,
      }
      conversations.push(conv)
    }
    return conv
  }
  rows.forEach(ensureConv)

  const byId = (id: string) => {
    const r = rows.find((x) => x.id === id && !x.deletedAt && !x.left)
    if (!r) throw new ApiError('unknown')
    return r
  }
  const manage = (id: string) => {
    const r = byId(id)
    if (!canManage(r)) throw new ApiError('not_allowed')
    return r
  }

  function view(r: Row): Flight {
    return {
      id: r.id, name: r.name, about: r.about, createdAt: r.createdAt, hideAt: r.hideAt, hidden: isHidden(r),
      deleteAt: isHidden(r) ? r.hideAt + LIMITS.archivedRetentionDays * DAY : undefined,
      parties: r.people.map((id): FlightParty => {
        const m = MEMBERS.find((x) => x.id === id)
        return { id, name: nameOf(id), jobTitle: id === ME.id ? 'Product designer' : m?.jobTitle, presence: m?.presence, isMe: id === ME.id, isOwner: id === r.owner }
      }),
      tasks: r.tasks.map((t) => ({ id: t.id, title: t.title, assigneeId: t.assignee, assigneeName: t.assignee && nameOf(t.assignee), done: t.done, doneBy: t.doneBy && nameOf(t.doneBy), doneAt: t.doneAt })),
      tasksDone: r.tasks.filter((t) => t.done).length,
      canManage: canManage(r), unread: conversations.find((c) => c.id === convId(r))?.unread ?? 0,
    }
  }

  const checkDate = (hideAt: number) => {
    if (hideAt <= Date.now() || hideAt > Date.now() + LIMITS.flightMaxDays * DAY) throw new ApiError('unknown')
  }

  const api: FlightApi = {
    async list() {
      await gate()
      if (scenarioStore.get() === 'empty') return []
      return rows.filter((r) => !r.deletedAt && !r.left).map(view).sort((a, b) => a.hideAt - b.hideAt)
    },
    async get(id) {
      await gate(250)
      return view(byId(id))
    },
    async create(data) {
      await gate(500)
      checkDate(data.hideAt)
      const r: Row = {
        id: `f-new-${next++}`, name: data.name.trim(), about: data.about?.trim() || undefined, owner: ME.id,
        people: [ME.id, ...data.memberIds.filter((m) => m !== ME.id)], createdAt: Date.now(), hideAt: data.hideAt,
        tasks: data.tasks.map((t, i) => ({ id: `t${i + 1}`, title: t.title.trim(), assignee: t.assigneeId, done: false })),
      }
      rows.push(r)
      emit({ type: 'conversation', conversation: { ...ensureConv(r) } })
      return view(r)
    },
    async update(id, patch) {
      await gate(400)
      const r = manage(id)
      if (patch.hideAt !== undefined) { checkDate(patch.hideAt); r.hideAt = patch.hideAt }
      if (patch.name !== undefined) r.name = patch.name.trim()
      if (patch.about !== undefined) r.about = patch.about.trim() || undefined
      if (patch.memberIds) {
        r.people = [...new Set([r.owner, ...r.people.filter((p) => p === ME.id), ...patch.memberIds])]
        // Tasks of someone who was taken out are free again.
        for (const t of r.tasks) if (t.assignee && !r.people.includes(t.assignee)) t.assignee = undefined
      }
      const conv = ensureConv(r)
      conv.title = r.name
      conv.memberCount = r.people.length
      emit({ type: 'conversation', conversation: { ...conv } })
      return view(r)
    },
    async addTask(id, title, assigneeId) {
      await gate(300)
      const r = byId(id)
      if (isHidden(r)) throw new ApiError('not_allowed')
      r.tasks.push({ id: `t-new-${next++}`, title: title.trim().slice(0, LIMITS.taskTitleMax), assignee: assigneeId, done: false })
      return view(r)
    },
    async setTaskDone(id, taskId, done) {
      await gate(250)
      const r = byId(id)
      const t = r.tasks.find((x) => x.id === taskId)
      if (!t || isHidden(r)) throw new ApiError('unknown')
      Object.assign(t, { done, doneBy: done ? ME.id : undefined, doneAt: done ? Date.now() : undefined })
      return view(r)
    },
    async removeTask(id, taskId) {
      await gate(250)
      const r = manage(id)
      r.tasks = r.tasks.filter((t) => t.id !== taskId)
      return view(r)
    },
    async hide(id) {
      await gate(300)
      const r = manage(id)
      r.hideAt = Date.now()
      return view(r)
    },
    async leave(id) {
      await gate(400)
      const r = byId(id)
      r.left = true
      r.people = r.people.filter((p) => p !== ME.id)
      const i = conversations.findIndex((c) => c.id === convId(r))
      if (i >= 0) conversations.splice(i, 1)
    },
    async remove(id) {
      await gate(400)
      const r = manage(id)
      r.deletedAt = Date.now()
      const i = conversations.findIndex((c) => c.id === convId(r))
      if (i >= 0) stashed.set(r.id, conversations.splice(i, 1)[0])
      return { undoToken: `${id}@${r.deletedAt}`, name: r.name }
    },
    async undoDelete(token) {
      await gate(250)
      const [id, stamp] = token.split('@')
      const r = rows.find((x) => x.id === id)
      if (!r || r.deletedAt !== Number(stamp)) throw new ApiError('unknown')
      if (Date.now() - r.deletedAt > (LIMITS.undoWindowSeconds + 2) * 1000) throw new ApiError('undo_expired')
      r.deletedAt = undefined
      const conv = stashed.get(id)
      if (conv) { conversations.push(conv); stashed.delete(id) }
      return view(r)
    },
    async openChat(id) {
      await gate(200)
      return { ...ensureConv(byId(id)) }
    },
  }

  return {
    api,
    /** The chat of a hidden flight leaves the chat list with it. */
    hides(conv: Conversation) {
      const r = conv.flightId ? rows.find((x) => x.id === conv.flightId) : undefined
      return Boolean(r && isHidden(r))
    },
    /** The other people of a flight chat, for calls and incoming messages. */
    rosterOf(id: string) {
      const r = rows.find((x) => convId(x) === id)
      return (r?.people ?? []).filter((p) => p !== ME.id).map((p) => ({ id: p, name: nameOf(p), presence: MEMBERS.find((m) => m.id === p)?.presence ?? ('offline' as const) }))
    },
    /** Someone left the organization. */
    forget(personId: string) {
      for (const r of rows) {
        r.people = r.people.filter((p) => p !== personId)
        for (const t of r.tasks) if (t.assignee === personId && !t.done) t.assignee = undefined
      }
    },
    reset() {
      rows = seed()
      stashed.clear()
      for (let i = conversations.length - 1; i >= 0; i--) if (conversations[i].flightId) conversations.splice(i, 1)
      rows.forEach(ensureConv)
    },
  }
}
