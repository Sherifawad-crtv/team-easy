import type {
  Account,
  AdminInvite,
  AdminMember,
  AdminMemberPatch,
  AdminOverview,
  Ad,
  AdSlot,
  BackupStatus,
  CallEvent,
  CallMode,
  CallRecord,
  CallSession,
  CallUsage,
  CalendarAssignee,
  CalendarEvent,
  CalendarInfo,
  ChatEvent,
  Conversation,
  DeletedGroup,
  DeviceContact,
  Entitlements,
  Flight,
  FlightPatch,
  Group,
  GroupLinkInfo,
  GroupMember,
  GroupTree,
  LeaveMode,
  MediaLibrary,
  NewAdminMember,
  NewCalendar,
  NewEvent,
  NewFlight,
  NewGroup,
  NewInvite,
  Product,
  ProductId,
  IdentityKind,
  Member,
  Message,
  MessageDraft,
  OrgInvite,
  PermissionKind,
  PermissionStatus,
  ExpiringFile,
  NotificationSettings,
  ProfilePatch,
  PushNotification,
  RetentionInfo,
  TransferCode,
  UpdateItem,
  SearchFilters,
  SearchResults,
  SignUpData,
  BlockedPerson,
  DataExport,
  InviteShare,
  LegalDocument,
  LegalKind,
  PrivacySettings,
  ReportInput,
  StorageUsage,
} from './types'

// The contract every backend must satisfy. Screens only ever talk to this.
// Methods reject with ApiError. Realtime comes through `subscribe`.

export interface AuthApi {
  restoreSession(): Promise<Account | null>
  signUp(data: SignUpData): Promise<Account>
  signIn(email: string, password: string): Promise<Account>
  signOut(): Promise<void>
  requestPasswordReset(email: string): Promise<void>
  resolveInvite(linkOrCode: string): Promise<OrgInvite>
  switchIdentity(kind: IdentityKind): Promise<Account>
  /** ACC-08: deletes the account and its data for good. Needs the password again. */
  deleteAccount(password: string): Promise<void>
}

export interface ChatApi {
  listConversations(): Promise<Conversation[]>
  listMessages(conversationId: string): Promise<Message[]>
  /** Text, an image or a document. Rejects on failure so the UI can retry. */
  sendMessage(conversationId: string, draft: MessageDraft): Promise<Message>
  /** Only allowed in direct (private) chats, CHT-05. */
  deleteMessage(conversationId: string, messageId: string): Promise<void>
  markRead(conversationId: string): Promise<void>
  /** Swipe action: flag a chat as unread by hand. Opening it clears the flag. */
  markUnread(conversationId: string): Promise<void>
  /** Swipe action: stop or start banners for one chat (a group chat follows its group's mute). */
  setMuted(conversationId: string, muted: boolean): Promise<void>
  /** GRP-11: move a 1-to-1 chat to Archived, or bring it back. Only for the person who does it. */
  setArchived(conversationId: string, archived: boolean): Promise<void>
  searchMembers(query: string): Promise<Member[]>
  /** SRC-02..04: chats, message text and document names, with filters. */
  search(query: string, filters: SearchFilters): Promise<SearchResults>
  openDirect(memberId: string): Promise<Conversation>
  subscribe(listener: (event: ChatEvent) => void): () => void
}

export interface ProfileApi {
  updateProfile(patch: ProfilePatch): Promise<Account>
}

export interface PermissionsApi {
  status(kind: PermissionKind): Promise<PermissionStatus>
  /** Asks the OS. The UI shows its own rationale first. */
  request(kind: PermissionKind): Promise<PermissionStatus>
  /** Review tool only: forget the answer. */
  reset(kind: PermissionKind): Promise<void>
}

export interface GroupApi {
  /** Every group the user can see, flat. The client builds the tree. */
  list(): Promise<GroupTree>
  get(id: string): Promise<Group>
  /** GRP-01, 02, 08: admin only. Rejects past the 5/5/5 hierarchy or the per-user limit. */
  create(data: NewGroup): Promise<Group>
  /** GRP-08: admin only. Rejects with `name_taken` when a sibling has that name. */
  rename(id: string, name: string): Promise<Group>
  /** GRP-11 */
  archive(id: string, archived: boolean): Promise<Group>
  /** GRP-09, 10: admin only. The group can be brought back with `undoDelete` for a short window. */
  remove(id: string): Promise<DeletedGroup>
  undoDelete(undoToken: string): Promise<Group>
  /** Opens (creating if needed) the group's chat. */
  openChat(id: string): Promise<Conversation>
  members(id: string): Promise<GroupMember[]>
  /** ROL-01: admin adds people directly. Rejects past the member cap. */
  addMembers(id: string, memberIds: string[]): Promise<void>
  /** Members not in the group yet, for the add sheet. */
  candidates(id: string, query: string): Promise<Member[]>
  /** ROL-03: admin only. */
  setBlocked(id: string, memberId: string, blocked: boolean): Promise<void>
  /** ROL-04: admin only. An empty tag clears it. */
  setTitleTag(memberId: string, tag: string): Promise<void>
  /** ROL-05, 06 */
  leave(id: string, mode: LeaveMode): Promise<void>
  /** GRP-06, ROL-01, ROL-02: admins and members can both create a link. */
  createLink(id: string): Promise<{ url: string; token: string }>
  resolveLink(token: string): Promise<GroupLinkInfo>
  join(token: string): Promise<Group>
}

/** GRP-03, 04: short-lived groups with people, tasks and a date they hide themselves. */
export interface FlightApi {
  /** The flights the signed-in person takes part in, hidden ones included. */
  list(): Promise<Flight[]>
  get(id: string): Promise<Flight>
  create(data: NewFlight): Promise<Flight>
  /** The person who made it, or an admin. A later `hideAt` brings a hidden flight back. */
  update(id: string, patch: FlightPatch): Promise<Flight>
  addTask(id: string, title: string, assigneeId?: string): Promise<Flight>
  setTaskDone(id: string, taskId: string, done: boolean): Promise<Flight>
  removeTask(id: string, taskId: string): Promise<Flight>
  /** Hide it now instead of waiting for `hideAt`. */
  hide(id: string): Promise<Flight>
  leave(id: string): Promise<void>
  /** The person who made it, or an admin. Can be undone for a short window. */
  remove(id: string): Promise<DeletedGroup>
  undoDelete(undoToken: string): Promise<Flight>
  openChat(id: string): Promise<Conversation>
}

export interface MediaApi {
  /** MED-04: photos and documents sent in the teams you belong to. Never includes 1-to-1 chats. */
  library(): Promise<MediaLibrary>
}

export interface ContactsApi {
  /** DEV-02: people in the phone's address book, with who already uses the app. Needs the contacts permission. */
  list(): Promise<DeviceContact[]>
}

export interface CalendarApi {
  /** CAL-01, 02: members get the calendars assigned to them, admins get all of them. */
  calendars(): Promise<CalendarInfo[]>
  /** Events of the visible calendars between two times (ms). */
  events(from: number, to: number): Promise<CalendarEvent[]>
  /** Admin only: everyone, with whether the calendar is assigned to them. */
  assignees(calendarId: string): Promise<CalendarAssignee[]>
  /** CAL-02: admin only. Sets exactly who has this calendar. */
  assign(calendarId: string, memberIds: string[]): Promise<void>
  /** Admin only: make a calendar. */
  createCalendar(data: NewCalendar): Promise<CalendarInfo>
  /** Admin only: rename it, or change its description or colour. */
  updateCalendar(calendarId: string, data: NewCalendar): Promise<CalendarInfo>
  /** Admin only: delete it with all its events, for everyone. */
  deleteCalendar(calendarId: string): Promise<void>
  /** Admin only: add a one-off event. */
  createEvent(data: NewEvent): Promise<CalendarEvent>
  /** Admin only: change a one-off event. */
  updateEvent(eventId: string, data: NewEvent): Promise<CalendarEvent>
  /** Admin only: delete a one-off event. */
  deleteEvent(eventId: string): Promise<void>
}

/** The admin console (ACC-05, ROL-01, GRP-05, GRP-08, GRP-09, CAL-02). Teams and calendars use their own APIs. */
export interface AdminApi {
  overview(): Promise<AdminOverview>
  members(query: string): Promise<AdminMember[]>
  /** ROL-01: add someone directly. They get an email to finish signing up. */
  addMember(data: NewAdminMember): Promise<AdminMember>
  /** Correct someone's name, email or job title. Rejects with `member_exists` when the email is in use. */
  updateMember(memberId: string, data: AdminMemberPatch): Promise<AdminMember>
  removeMember(memberId: string): Promise<void>
  /** ACC-05: invites that let people join the organization. */
  invites(): Promise<AdminInvite[]>
  createInvite(data: NewInvite): Promise<AdminInvite>
  revokeInvite(code: string): Promise<void>
}

export interface NotificationsApi {
  /** NTF-01: updates to show as a banner, not dismissed yet. */
  banners(): Promise<UpdateItem[]>
  dismissBanner(id: string): Promise<void>
  /** NTF-01, NTF-03: the log of releases, updates and offers, newest first. */
  updates(): Promise<UpdateItem[]>
  update(id: string): Promise<UpdateItem>
  /** NTF-02 */
  settings(): Promise<NotificationSettings>
  saveSettings(patch: Partial<NotificationSettings>): Promise<NotificationSettings>
  mutedGroups(): Promise<string[]>
  setGroupMuted(groupId: string, muted: boolean): Promise<void>
  /** Pushes that arrive while the app is open. The OS delivers them when it is closed. */
  subscribe(listener: (push: PushNotification) => void): () => void
}

export interface DataApi {
  retention(): Promise<RetentionInfo>
  /** DAT-02: files that will be deleted soon if nobody opens them. */
  expiringFiles(): Promise<ExpiringFile[]>
  backup(): Promise<BackupStatus>
  startBackup(): Promise<BackupStatus>
  /** DAT-01 (assumed meaning): a short code that moves chats to a new phone. */
  transferCode(): Promise<TransferCode>
  /** What this device holds, by chat. */
  storage(): Promise<StorageUsage>
  /** Frees the photos and documents of one chat on this device. */
  clearChatMedia(conversationId: string): Promise<StorageUsage>
}

export interface CallsApi {
  /** CLL-05: today's calling time against the daily cap. */
  usage(): Promise<CallUsage>
  /** CLL-01..04: start an audio or video call in a chat. Rejects past the daily cap or when the call is full. */
  start(conversationId: string, mode: CallMode): Promise<CallSession>
  answer(callId: string): Promise<CallSession>
  decline(callId: string): Promise<void>
  /** Hang up. Returns the record, with how long it lasted. */
  end(callId: string): Promise<CallRecord>
  history(): Promise<CallRecord[]>
  /** Call state changes: incoming calls, people joining and leaving, the call ending. */
  subscribe(listener: (event: CallEvent) => void): () => void
}

export interface PurchasesApi {
  /** MON-04: what can be bought, with prices as the store reports them. */
  offerings(): Promise<Product[]>
  /** What the organization has and the limits that follow. */
  entitlements(): Promise<Entitlements>
  /** Admin only. Rejects with `purchase_failed` or `purchase_cancelled`. */
  purchase(productId: ProductId): Promise<Entitlements>
  /** Admin only. The add-on runs to the end of the period it was paid for. */
  cancel(productId: ProductId): Promise<Entitlements>
  /** Brings back purchases made with the same store account. */
  restore(): Promise<Entitlements>
}

export interface AdsApi {
  /** MON-01, 02: an ad for this place, or null when none should show (paid plan, work chats). */
  forSlot(slot: AdSlot): Promise<Ad | null>
  report(adId: string, event: 'impression' | 'click' | 'hide'): Promise<void>
}

export interface SettingsApi {
  privacy(): Promise<PrivacySettings>
  savePrivacy(patch: Partial<PrivacySettings>): Promise<PrivacySettings>
  /** Rejects with `invalid_credentials` when the current password is wrong. */
  changePassword(current: string, next: string): Promise<void>
  /** Your open request for a copy of your data, if any. */
  exportStatus(): Promise<DataExport | null>
  requestExport(): Promise<DataExport>
}

/** Reporting and blocking, required for apps with user-generated content. */
export interface SafetyApi {
  report(input: ReportInput): Promise<void>
  block(userId: string): Promise<void>
  unblock(userId: string): Promise<void>
  blocked(): Promise<BlockedPerson[]>
}

export interface InvitesApi {
  /** The person's own link for inviting people to the app, and the words to send with it. */
  share(): Promise<InviteShare>
}

export interface LegalApi {
  document(kind: LegalKind): Promise<LegalDocument>
}

export interface Api {
  auth: AuthApi
  chat: ChatApi
  profile: ProfileApi
  groups: GroupApi
  flights: FlightApi
  media: MediaApi
  contacts: ContactsApi
  calendar: CalendarApi
  notifications: NotificationsApi
  data: DataApi
  calls: CallsApi
  purchases: PurchasesApi
  ads: AdsApi
  admin: AdminApi
  permissions: PermissionsApi
  settings: SettingsApi
  safety: SafetyApi
  legal: LegalApi
  invites: InvitesApi
}
