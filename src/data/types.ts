// Domain types. These mirror what the backend will return, so replacing the
// mock with the real API changes no screen. Money-like values never appear
// here: anything computed is computed by the backend.

export type IdentityKind = 'individual' | 'organization'

export interface Organization {
  id: string
  name: string
}

export interface Account {
  id: string
  name: string
  email: string
  jobTitle?: string
  /** Optional. With country code. Shown to others only as Privacy allows. */
  phone?: string
  /** Optional. Private: never shown to anyone else. */
  idNumber?: string
  hasPhoto?: boolean
  /** Small resized photo as a data URL. */
  photoUrl?: string
  organization?: Organization
  activeIdentity: IdentityKind
}

export interface OrgInvite {
  token: string
  organization: Organization
  invitedBy: string
}

export interface SignUpData {
  name: string
  email: string
  password: string
  jobTitle?: string
  phone?: string
  idNumber?: string
  hasPhoto?: boolean
  photoUrl?: string
  inviteToken?: string
}

export type ConversationKind = 'direct' | 'group' | 'general' | 'subgroup' | 'flight'
export type Presence = 'online' | 'away' | 'offline'

export interface Conversation {
  id: string
  kind: ConversationKind
  title: string
  /** Parent group name for sub-groups. */
  parent?: string
  memberCount?: number
  lastMessage: string
  lastSender?: string
  lastAt: number
  unread: number
  presence?: Presence
  lastSeenAt?: number
  /** Direct chats: their phone number, when they share it with you. */
  phone?: string
  /** Direct chats: their email address, when you share an organization. */
  email?: string
  /** Direct chats: the other person's job title. */
  jobTitle?: string
  /** Direct chats: who the other person is, for blocking and reporting. */
  memberId?: string
  /** You blocked this person: no messages or calls either way. */
  blocked?: boolean
  /** ROL-05: the user left but kept the group in the list. Read only. */
  left?: boolean
  /** The group this chat belongs to, for group chats. */
  groupId?: string
  /** The flight this chat belongs to (GRP-03). */
  flightId?: string
  /** GRP-11: moved out of the main list by this person, for themselves only. */
  archived?: boolean
  /** DAT-04: when an archived chat is deleted if nothing new happens in it. Set by the server. */
  deleteAt?: number
  /** No banners for this chat. */
  muted?: boolean
  /** Marked as unread by hand: shows a dot even with no new messages. */
  flaggedUnread?: boolean
}

export type MessageStatus = 'sent' | 'sending' | 'failed'

export type AttachmentKind = 'image' | 'document'

export interface Attachment {
  kind: AttachmentKind
  name: string
  size: number
  mime: string
  /** Where the file can be shown or opened. Missing for demo documents. */
  url?: string
  /** Deleted by the retention rule (DAT-02). */
  expired?: boolean
  /** When the server deletes it if nobody opens it (DAT-02). */
  expiresAt?: number
}

export interface Message {
  id: string
  conversationId: string
  senderId: string
  senderName: string
  /** Text, or the caption when there is an attachment. May be empty. */
  text: string
  attachment?: Attachment
  /** Title tag of the sender, in group chats. */
  senderTitle?: string
  at: number
  status: MessageStatus
}

export interface Member {
  id: string
  name: string
  jobTitle?: string
  /** ROL-04: a short tag an admin gives the person, shown next to their name. */
  titleTag?: string
  /** Missing when the person hides it, or when you hide yours (nobody sees it then). */
  presence?: Presence
  /** When they were last online. Same visibility as `presence`. */
  lastSeenAt?: number
  /** Their phone number, when they added one and share it with you. */
  phone?: string
  /** Their email address, when you share an organization. */
  email?: string
}

export type ChatEvent =
  | { type: 'message'; message: Message }
  | { type: 'conversation'; conversation: Conversation }

/** What the client hands to the API when sending. The API turns the file into an Attachment. */
export interface MessageDraft {
  text: string
  file?: File
}

export type SearchDate = 'any' | 'today' | 'week' | 'month'
export type SearchType = 'all' | 'images' | 'documents'

export interface SearchFilters {
  date: SearchDate
  type: SearchType
  /** Limit the search to one conversation. */
  conversationId?: string
}

export interface MessageHit {
  message: Message
  conversation: Conversation
}

export interface SearchResults {
  chats: Conversation[]
  messages: MessageHit[]
  documents: MessageHit[]
}

export type PermissionKind = 'photos' | 'contacts' | 'notifications' | 'microphone' | 'camera' | 'tracking'
export type PermissionStatus = 'unknown' | 'granted' | 'denied'

export interface ProfilePatch {
  name?: string
  email?: string
  jobTitle?: string
  /** An empty string removes it. */
  phone?: string
  /** An empty string removes it. */
  idNumber?: string
  /** `null` removes the photo. */
  photoUrl?: string | null
}

// ---- Groups (GRP-*, ROL-*) ----

export type Role = 'admin' | 'member'
/** 1 = group, 2 = sub-group, 3 = sub-sub-group. */
export type GroupLevel = 1 | 2 | 3

export interface Group {
  id: string
  name: string
  parentId: string | null
  level: GroupLevel
  memberCount: number
  /** Members of the main group above this one, counting all its sub-groups (PRD §16).
   *  This is what the 300 cap applies to. Equals `memberCount` for a main group. */
  rootMemberCount: number
  myRole: Role
  archived: boolean
  /** DAT-04: when an archived group is deleted automatically. Set by the server. */
  deleteAt?: number
  /** ROL-05: the user left but kept the group in the list. */
  left: boolean
  unread: number
}

export interface GroupMember {
  id: string
  name: string
  jobTitle?: string
  titleTag?: string
  role: Role
  /** ROL-03: a blocked member stays listed but cannot post or receive new messages. */
  blocked: boolean
  presence?: Presence
  lastSeenAt?: number
  phone?: string
  email?: string
  isMe: boolean
}

/** What the organization may have right now: the free limits plus anything bought (PRD §16, MON-03). */
export interface GroupLimits {
  /** Members of one main group, counting all its sub-groups. */
  memberCap: number
  mainGroups: number
  subgroups: number
  subSubgroups: number
  groupsPerUser: number
}

export interface GroupTree {
  limits: GroupLimits
  groups: Group[]
  /** How many groups the signed-in user belongs to, against the per-user limit. */
  myGroupCount: number
}

export interface NewGroup {
  name: string
  parentId: string | null
}

export interface DeletedGroup {
  /** Pass to `undoDelete` within the undo window. */
  undoToken: string
  name: string
}

export type LeaveMode = 'keep' | 'delete'

export interface GroupLinkInfo {
  token: string
  groupId: string
  groupName: string
  /** Path of parent groups, outermost first. */
  path: string[]
  memberCount: number
  invitedBy: string
  alreadyMember: boolean
}

// ---- Flights (GRP-03, GRP-04) ----

/** Someone taking part in a flight. */
export interface FlightParty {
  id: string
  name: string
  jobTitle?: string
  presence?: Presence
  phone?: string
  email?: string
  isMe: boolean
  /** Made the flight. */
  isOwner: boolean
}

export interface FlightTask {
  id: string
  title: string
  assigneeId?: string
  assigneeName?: string
  done: boolean
  doneBy?: string
  doneAt?: number
}

/** A short-lived group for one job: the people involved, their tasks and a date it hides itself. */
export interface Flight {
  id: string
  name: string
  about?: string
  parties: FlightParty[]
  tasks: FlightTask[]
  /** Counted by the server. */
  tasksDone: number
  createdAt: number
  /** GRP-04: when it leaves the list by itself. */
  hideAt: number
  /** Past `hideAt`, or hidden by hand. Still readable under Hidden. */
  hidden: boolean
  /** DAT-04: when a hidden flight is deleted for good. */
  deleteAt?: number
  /** May the signed-in person edit, hide or delete it? */
  canManage: boolean
  unread: number
}

export interface NewFlight {
  name: string
  about?: string
  memberIds: string[]
  tasks: { title: string; assigneeId?: string }[]
  hideAt: number
}

export interface FlightPatch {
  name?: string
  about?: string
  hideAt?: number
  memberIds?: string[]
}

// ---- Library (MED-04) ----

/** A team in the library, with how many files it holds. */
export interface LibraryTeam {
  groupId: string
  name: string
  parent?: string
  photos: number
  documents: number
}

export interface LibraryItem {
  message: Message
  groupId: string
  groupName: string
}

export interface MediaLibrary {
  teams: LibraryTeam[]
  /** Newest first. */
  items: LibraryItem[]
}

// ---- Device contacts (DEV-02) ----

export interface DeviceContact {
  id: string
  name: string
  phone?: string
  email?: string
  /** Set when this person already uses the app. */
  memberId?: string
  jobTitle?: string
  presence?: Presence
}

// ---- Calendar (CAL-*) ----

export interface CalendarInfo {
  id: string
  name: string
  description: string
  /** Colour tone 0 to 4, the same palette as avatars. */
  tone: number
  /** Is this calendar assigned to me? Admins also see calendars that are not. */
  assigned: boolean
  assignedCount: number
}

export interface CalendarEvent {
  id: string
  calendarId: string
  title: string
  start: number
  end: number
  allDay: boolean
  location?: string
  description?: string
  /** Added by an admin, so it can be deleted. Recurring events come from the calendar. */
  oneOff?: boolean
}

export interface CalendarAssignee {
  id: string
  name: string
  jobTitle?: string
  assigned: boolean
}

// ---- Notifications (NTF-*) ----

export type UpdateKind = 'release' | 'update' | 'offer'

export interface UpdateItem {
  id: string
  kind: UpdateKind
  title: string
  summary: string
  body: string[]
  at: number
}

export interface NotificationSettings {
  messages: boolean
  groups: boolean
  updates: boolean
  offers: boolean
}

export interface PushNotification {
  id: string
  title: string
  body: string
  at: number
  /** Where tapping it goes (NTF-03). */
  target: { type: 'chat'; conversationId: string; messageId?: string } | { type: 'update'; updateId: string }
}

// ---- Data and storage (DAT-*) ----

export interface RetentionInfo {
  plan: 'standard' | 'business'
  /** DAT-02: days before an unopened attachment is deleted. */
  attachmentDays: number
  /** DAT-04: days before an archived group is deleted. A database value. */
  archivedDays: number
}

export interface ExpiringFile {
  conversationId: string
  conversationTitle: string
  messageId: string
  name: string
  kind: AttachmentKind
  size: number
  expiresAt: number
}

export interface BackupStatus {
  lastBackupAt: number | null
  sizeBytes: number | null
}

export interface TransferCode {
  code: string
  expiresAt: number
}

// ---- Calls (CLL-*) ----

export type CallMode = 'audio' | 'video'
export type ParticipantState = 'ringing' | 'connected' | 'declined' | 'no_answer' | 'left'

export interface CallParticipant {
  id: string
  name: string
  state: ParticipantState
  isMe: boolean
  speaking: boolean
  muted: boolean
  cameraOn: boolean
}

export interface CallSession {
  id: string
  conversationId: string
  title: string
  mode: CallMode
  /** A group or sub-group call (more than one other person can join). */
  group: boolean
  direction: 'outgoing' | 'incoming'
  participants: CallParticipant[]
  /** When the call became live (someone answered). Null while it is still ringing. */
  startedAt: number | null
}

export type CallEndReason = 'ended' | 'cap_reached' | 'declined' | 'no_answer' | 'failed'

export type CallEvent =
  | { type: 'incoming'; call: CallSession }
  | { type: 'started'; callId: string; startedAt: number }
  | { type: 'participant'; callId: string; participant: CallParticipant }
  | { type: 'ended'; callId: string; reason: CallEndReason; seconds: number }

export interface CallUsage {
  usedSeconds: number
  capSeconds: number
  /** When the daily total starts again (ms). */
  resetsAt: number
}

export interface CallRecord {
  id: string
  conversationId: string
  title: string
  mode: CallMode
  group: boolean
  direction: 'outgoing' | 'incoming' | 'missed'
  startedAt: number
  seconds: number
}

// ---- Monetization (MON-*) ----

export type ProductId = 'members_100' | 'main_groups_3' | 'subgroups_5'

export interface Product {
  id: ProductId
  title: string
  description: string
  /** Shown as given by the store. The app never works out prices. */
  priceLabel: string
  /** Set when the organization has it. `endsAt` is set once it was cancelled and runs to the end of the period. */
  owned: { renewsAt: number; endsAt?: number } | null
}

export interface Entitlements {
  plan: 'free' | 'paid'
  limits: GroupLimits
}

export type AdSlot = 'chat_list' | 'conversation'

export interface Ad {
  id: string
  advertiser: string
  headline: string
  body: string
  cta: string
  url: string
  /** Colour tone 0 to 4 for the artwork. */
  tone: number
}

// ---- Admin console ----

export interface AdminOverview {
  organization: Organization
  members: number
  /** People added or invited by email who have not signed in yet. */
  pendingMembers: number
  mainGroups: number
  activeInvites: number
  calendars: number
  /** Main groups close to their member cap (GRP-05). */
  nearCap: { id: string; name: string; members: number; cap: number }[]
  limits: GroupLimits
}

export interface AdminMember {
  id: string
  name: string
  email: string
  jobTitle?: string
  titleTag?: string
  groups: number
  status: 'active' | 'pending'
  isMe: boolean
}

export interface NewAdminMember {
  name: string
  email: string
  jobTitle?: string
}

/** What an admin can correct about a member. */
export interface AdminMemberPatch {
  name: string
  email: string
  jobTitle?: string
}

export type InviteStatus = 'active' | 'used' | 'expired' | 'revoked'

export interface AdminInvite {
  code: string
  link: string
  /** Set when the invite was made for one person. Those can be used once. */
  email?: string
  createdAt: number
  expiresAt: number
  uses: number
  status: InviteStatus
}

export interface NewInvite {
  email?: string
  /** How long it works. */
  days: 7 | 30
}

export interface NewCalendar {
  name: string
  description: string
  tone: number
}

export interface NewEvent {
  calendarId: string
  title: string
  start: number
  end: number
  allDay: boolean
  location?: string
  description?: string
}

/** What to send when inviting someone to the app. */
export interface InviteShare {
  /** A personal link that opens the app, or the store when it is not installed. Also the content of the QR code. */
  url: string
  /** The words that go with it. */
  message: string
}

// ---------- Settings, safety and legal (store compliance) ----------

/** Who can see a piece of your profile. */
export type Audience = 'everyone' | 'contacts' | 'nobody'

export interface PrivacySettings {
  /** Whether people see you as online or away. */
  onlineStatus: Audience
  profilePhoto: Audience
  jobTitle: Audience
  phoneNumber: Audience
  /** Who can put you in a group. */
  addToGroups: 'everyone' | 'contacts'
}

/** A request for a copy of your data (GDPR access and portability). */
export interface DataExport {
  requestedAt: number
  /** When the copy will have been emailed, at the latest. */
  readyBy: number
  email: string
}

export type ReportReason = 'spam' | 'harassment' | 'hate' | 'violence' | 'sexual' | 'scam' | 'other'

export type ReportTarget =
  | { kind: 'message'; conversationId: string; messageId: string; userId: string }
  | { kind: 'person'; userId: string }
  | { kind: 'group'; groupId: string }

export interface ReportInput {
  target: ReportTarget
  reason: ReportReason
  details?: string
  /** Also block the person the report is about. */
  block?: boolean
}

export interface BlockedPerson {
  id: string
  name: string
  jobTitle?: string
  blockedAt: number
}

export type LegalKind = 'terms' | 'privacy' | 'guidelines' | 'licenses'

export interface LegalDocument {
  kind: LegalKind
  title: string
  updatedAt: number
  /** Shown above the sections. */
  intro?: string
  sections: { heading: string; body: string[] }[]
}

/** DAT-03: what this device holds, by chat. */
export interface StorageUsage {
  total: number
  photos: number
  documents: number
  chats: { conversationId: string; title: string; bytes: number }[]
}
