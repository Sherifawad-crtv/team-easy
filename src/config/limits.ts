// Business limits from the PRD, in one place. Screens read these, never a literal.
// The server enforces every one of them; the client only warns early.

export const LIMITS = {
  /** Assumed, the PRD sets no size limit (open question 15). */
  maxAttachmentBytes: 25_000_000,
  /** DAT-02: unopened attachments are deleted after this many days. */
  attachmentRetentionDays: { standard: 6, business: 15 },
  /** PRD §16: members per main group, counted across it and all its sub-groups. */
  maxMembers: 300,
  /** GRP-02: how many children one parent may have, by the level of the child.
   *  Assumed to be per parent (open question 5). */
  maxChildren: { 1: 5, 2: 5, 3: 5 },
  /** GRP-05: groups one person may belong to. The PRD gives no value (open question 4). */
  maxGroupsPerUser: 12,
  /** GRP-10: how long deleting a group can be undone. A database value in production. */
  undoWindowSeconds: 8,
  /** DAT-04: days before an archived group is deleted. A database value in production; assumed (open question 17). */
  archivedRetentionDays: 90,
  /** How long a transfer code works (DAT-01, assumed). */
  transferCodeMinutes: 10,
  /** Show the "deleted soon" note when this few days are left (DAT-02). */
  expiryWarningDays: 3,
  /** CLL-02, 04: people in one group call, counting you. */
  maxCallParticipants: 5,
  /** CLL-05: calling time per user per day, across audio and video. */
  callCapSeconds: 3600,
  /** Warn when this much calling time is left in a call (assumed, open question 18). */
  callWarnSeconds: [300, 60],
  /** Free-plan ad pacing: one ad in the chat list after this many chats (assumed, open question 19). */
  adAfterChats: 3,
  /** GRP-04: how long a flight stays before it hides itself, offered as quick choices (assumed, open question 1). */
  flightDurationDays: [1, 3, 7, 14],
  /** The furthest away a flight can be set to hide (assumed). */
  flightMaxDays: 180,
  taskTitleMax: 80,
  /** DEV-04: chats one shared item can go to at once (assumed). */
  shareMaxChats: 5,
  groupNameMax: 40,
  /** ROL-04: length of a title tag. */
  titleTagMax: 24,
} as const

/** File sizes in decimal units (1 MB = 1,000,000 bytes), like iOS and Android show them. */
export function formatBytes(n: number): string {
  if (n < 1000) return `${n} B`
  if (n < 1_000_000) return `${(n / 1000).toFixed(n < 10_000 ? 1 : 0)} KB`
  return `${(n / 1_000_000).toFixed(n < 10_000_000 ? 1 : 0)} MB`
}
