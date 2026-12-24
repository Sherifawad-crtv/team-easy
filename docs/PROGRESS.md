# PROGRESS

Claude Code updates this file at the end of every session. One row per PRD requirement ID.

**Status key:** `TODO` not started · `UI` screens built on mocks · `WIRED` real backend connected · `DONE` wired, tested, reviewed.
**Wire ID** links to the registry in `docs/WIRING.md`.

## Foundations

| Item | Status | Notes |
|---|---|---|
| Engineer sign-off: client framework and architecture decisions | TODO | See `docs/decisions/README.md` and `0001-pwa-test-harness.md` |
| A/B testing | Done, removed | Final picks: chat list with filter chips and pinned announcements, plain conversation (time in every message), nested group tree, Apple-style motion with haptics. Event tracking stays as the `analytics.events` placeholder |
| Repo, lint, tests (PWA) | UI | Vite + React + TypeScript, oxlint, vitest. No CI workflow on GitHub yet; Vercel builds every push. Flutter attempt archived on `flutter-archive`. |
| Design system: tokens, theme, base components | UI | Approved. Tokens in `src/styles/tokens.css`, components in `src/design`. See `docs/DESIGN.md` |
| Mock infrastructure: typed contract, mock API, scenario switch, seed data | UI | `src/data`. Review tools in the app (bug icon) |
| Pipeline: web preview (Vercel) | UI | Vercel builds every push. Production branch is currently `claude/sharp-dijkstra-t3j0x6`; no `main` yet. Login protection is on |
| Pipeline: Android / iOS native builds | TODO | Archived with the Flutter attempt (`flutter-archive`). Not needed for the PWA |

## Requirements

| ID | Requirement | Status | Wire ID | PR | Notes |
|---|---|---|---|---|---|
| ACC-01 | Custom signup flow | UI | `auth.session` | | |
| ACC-02 | Signup path 1: individual | UI | `auth.session` | | |
| ACC-03 | Signup path 2: optionally attach to an organization | UI | `auth.session` | | |
| ACC-04 | Signup path 3: invited by an organization | UI | `auth.session` | | |
| ACC-05 | Joining an organization requires an admin-panel invite | UI | `members.invite` | | |
| ACC-06 | Org invite does not block individual use | UI | `auth.session` | | |
| ACC-07 | Account switching (org vs individual identity) | UI | `auth.account-switch` | | |
| ACC-08 | Account deletion | UI | `auth.delete-account` | | |
| GRP-01 | Groups and subgroups | UI | `groups.crud` | | |
| GRP-02 | Hierarchy limit 5/5/5 | UI | `groups.crud` | | PRD open question 5 |
| GRP-03 | Flights (disposable group type) | UI | `groups.flights` | | Groups tab, Flights. Rules assumed: PRD question 23 |
| GRP-04 | Flight auto-hide | UI | `groups.flights` | | Quick times or an exact date; Hidden list; bring back |
| GRP-05 | Member and per-user group limits | UI | `groups.crud`, `config.limits` | | PRD open question 4 |
| GRP-06 | Join-by-link (teams) | UI | `groups.join-link` | | |
| GRP-07 | App-store fallback | UI | `groups.join-link` | | Join, invite and `/get` pages offer the right store. Store addresses are placeholders |
| GRP-08 | Teams created manually | UI | `groups.crud` | | |
| GRP-09 | Only admin can delete a team | UI | `groups.crud` | | |
| GRP-10 | Delete group with instant undo (configurable window) | UI | `groups.crud`, `config.limits` | | |
| GRP-11 | Archive groups or chats | UI | `groups.crud`, `chat.archive` | | Groups by an admin, single chats by each person |
| ROL-01 | Admin adds members or sends join link | UI | `members.invite` | | PRD open question 7 |
| ROL-02 | Members can invite non-members | UI | `members.invite` | | PRD open question 7 |
| ROL-03 | Members can be blocked | UI | `roles.permissions` | | |
| ROL-04 | User title tags | UI | `roles.title-tags` | | PRD open question 2 |
| ROL-05 | Leave group, option 1 (keep, stop messages) | UI | `roles.permissions` | | |
| ROL-06 | Leave group, option 2 (leave and delete for self) | UI | `roles.permissions` | | |
| CHT-01 | 1-to-1 chat | UI | `chat.messages`, `chat.send-message` | | |
| CHT-02 | Group chat | UI | `chat.messages`, `chat.send-message` | | |
| CHT-03 | General chat (public announcements) | UI | `chat.messages`, `chat.send-message` | | |
| CHT-04 | Sub-group chat | UI | `chat.messages`, `chat.send-message` | | |
| CHT-05 | Delete own messages, private chats only | UI | `chat.delete-message` | | |
| SRC-01 | Search members by name | UI | `search.members` | | |
| SRC-02 | Search chats for a word | UI | `search.query` | | |
| SRC-03 | Search document names | UI | `search.query` | | |
| SRC-04 | Filters: date, group, document type | UI | `search.query` | | |
| MED-01 | Images to individuals | UI | `media.upload` | | |
| MED-02 | Images to groups | UI | `media.upload` | | |
| MED-03 | Images to sub-groups | UI | `media.upload` | | |
| MED-04 | Library tab (media per team) | UI | `media.library` | | In Tools, and from group info |
| MED-05 | Media download setting | UI | `media.download-policy` | | |
| CLL-01 | 1-to-1 audio calls | UI | `calls.service` | | |
| CLL-02 | Group and sub-group audio calls (max 5) | UI | `calls.service` | | |
| CLL-03 | 1-to-1 video calls | UI | `calls.service` | | |
| CLL-04 | Group and sub-group video calls (max 5) | UI | `calls.service` | | |
| CLL-05 | Daily call cap, 1 h/user/day | UI | `calls.service`, `config.limits` | | |
| CAL-01 | Built-in calendar | UI | `calendar.events` | | |
| CAL-02 | Admin assigns calendar to users | UI | `calendar.events` | | |
| NTF-01 | In-app banner (update logs, what's new) | UI | `notifications.in-app-banner` | | |
| NTF-02 | Chat and group chat notifications | UI | `notifications.push` | | |
| NTF-03 | Push banner opens release/update/offers page | UI | `notifications.push` | | |
| DEV-01 | App in suggested contact means on device | TODO | `device.contacts` | | Native only, no screen of ours. What to build is in WIRING |
| DEV-02 | See people from device contacts | UI | `device.contacts` | | New chat, My contacts |
| DEV-03 | Email icon opens native mail app | UI | `device.share-mail` | | Contact info |
| DEV-04 | App in native share sheet | UI | `device.share-mail` | | Works on Android from the installed web app; iPhone needs the native extension |
| PRF-01 | Profile editing | UI | `profile.edit` | | |
| DAT-01 | Backups for chat transfers | UI | `data.backup` | | |
| DAT-02 | Attachment retention (6 d / 15 d) | UI | `data.retention` | | |
| DAT-03 | Opened media cached locally | UI | `media.download-policy` | | |
| DAT-04 | Archived chat retention (configurable) | UI | `data.retention`, `chat.archive` | | Groups, single chats and hidden flights show when they are deleted |
| MON-01 | Ads for free users | UI | `monetization.ads` | | |
| MON-02 | Ads in private chats outside the organization | UI | `monetization.ads` | | PRD open question 6 |
| MON-03 | Paid additions (members > 300, extra groups) | UI | `monetization.purchases` | | |
| MON-04 | RevenueCat integration | UI | `monetization.purchases` | | |
| NFR-01 | Realtime by default | UI | `chat.messages` | | |
| NFR-02 | Load tolerance | TODO | | | PRD open question 8 (no numbers) |
| NFR-03 | Notifications live at launch | TODO | `notifications.push` | | |
| NFR-04 | Permission handling for all features | UI | `permissions.runtime` | | |
| DEP-01 | Zeego Cloud (calls) | TODO | `calls.service` | | Already owned |
| DEP-02 | Hostinger | TODO | | | Already owned |
| DEP-03 | Apple developer account | TODO | | | New account needed |
| DEP-04 | Google account (Play Store) | TODO | | | New account needed |
| DEP-05 | Tech stack may change | TODO | | | See `docs/decisions/` |

## Session log (latest first)

- 2026-12-07: Five requests built in batches. Tools tab replaces Calendar (Tools holds Calendar only; Invite people lives under Account, Invite a friend; /calendar redirects). Online, away and offline tags and last seen, with Privacy that works both ways like WhatsApp. Optional phone number and ID number (sign up, edit profile, Privacy for the phone; the ID is never shown). Invite people screen with a scannable QR code, Copy link and a Send invitation button at the bottom. Confirmed already built: tapping a group goes straight to its chat. Open: purpose of the ID number (PRD question 22).

- 2026-11-24: Real settings and store compliance. WhatsApp-style settings home with Your account (password, data request, delete account page), Privacy (audiences, blocked contacts, permissions, ads and usage consent off by default, tracking explanation), Chats, Storage and data (manage storage), Accessibility (message text size), Help and legal pages (terms, privacy, guidelines, licenses, readable signed out, linked at sign up). Report and block for user-generated content. Subscription terms, manage and restore. New `docs/COMPLIANCE.md`; PRD open question 21. Still open: content filtering, moderation team, counsel-approved text, real web addresses. The build guide has a new Part K with screenshots.

- 2026-11-22: Wrote the engineer build guide, one self-contained file (`docs/handover/BUILD_GUIDE.md`, screenshots embedded) with about 70 screenshots and motion film strips (mobile only) with a full haptics map: flows, behavior, design system, motion, states, phases per part and one overall build order, open questions and an acceptance checklist.

- 2026-11-19: Speed and HIG pass. Review tools icon removed from the product (opens only with `?review`). First load 918 kB to under 300 kB (WOFF2 fonts, lazy screens). Motion: press feedback now dims like iOS instead of shrinking, removed the tab icon bounce and the badge pop on every load, removed the page-dimming filter from screen slides, page bar no longer blurs while scrolling.

- 2026-11-19: Audit fixes. Sheets, the photo viewer, the message menu, toasts and the undo bar are now drawn above the whole app (before, the chat's top bar sat over the viewer, so tapping Close tapped Back). The swipe-back strip no longer covers the Back and attach buttons. Audited every screen with real taps on phone and desktop sizes.

- 2026-11-19: Made the app feel fast. Shorter springs (smooth 330 ms, snappy 240 ms), tabs switch instantly with no fade, list reveal 154 ms, last-loaded lists show at once when you return to a tab, mock latency cut to about 40%.

- 2026-11-19: Fixed tab changes freezing for about 4 seconds, and the tab bar going flat white with a halo during screen changes (it no longer gets its own transition layer, so the glass blur stays).

- 2026-11-19: A/B testing finished and removed. Final picks: chat list with filter chips and pinned announcements, conversation with the time in every message, nested group tree, Apple-style motion with haptics (now the only motion). Removed the experiments module, results page, A/B panel, quick switch and database migration. Kept the review tools (all data and permission states, calls, plan, role, spring lab) and event tracking as the `analytics.events` placeholder. Added `docs/HANDOVER.md`.

- 2026-10-28: Brought back the iOS-style floating glass pill tab bar, removed the app name from the chat list, moved New chat to a round button beside search, review tools moved to a thin edge tab.
- 2026-10-28: Restyled the messaging layout like WhatsApp on the same design system: flat chat rows with ticks, wallpaper conversation with tailed bubbles and in-bubble time, WhatsApp Web style desktop. Experiment `conversation` variant A is now time inside every bubble. Fixed the desktop page scrolling when a conversation opens.
- 2026-10-28: Redesigned the design system in Material 3 Expressive (Google Chat and Meet style): tonal color roles, rounded containers on a tinted background, spring motion, docked navigation bar with pill indicator and extended New chat button on phones, navigation rail on desktop. Also fixed old Flutter service worker caching on the live site.
- 2026-10-18: Switched the test harness from Flutter to a React PWA (Flutter archived on `flutter-archive`). Rebuilt onboarding ACC-01..08 and built chat list, conversation, new chat (CHT-01..05, SRC-01) with A/B experiments `chat_list` and `conversation`, results page, review tools. Blocked on: a new Supabase project for collecting A/B results (cost), real photo upload, SRC-02 message search. Next: designer picks the next area.
- 2026-10-17: Onboarding and signup (ACC-01..08) on mocks: welcome, sign in, forgot password, sign up (photo, job title, optional invite), invite link and code, signed-in account screen with identity switch, sign out, delete. Debug scenario control on every screen. Blocked on: PRD open question 14 (password reset, email verification), real invite deep links need wiring (`auth.org-invite`). Next: designer picks the next area.
- 2026-10-16: Bootstrap (KICKOFF step 1). Flutter 3.47.7 project (android, ios, web), Riverpod + go_router provisional, `AppConfig` with PRD limits, `USE_MOCKS` switch and debug scenario switcher. Placeholder bundle id `com.teameasy.team_easy` (to confirm). Design tokens next: palette received, light theme only, no Arabic/RTL for now. Blocked: GitHub Actions to Vercel preview needs the Vercel secrets (PIPELINE Phase 1).

## Known issues and tech debt

_None yet._

## Blocked on decisions

See `docs/decisions/README.md` and the PRD "Open questions".
- 2026-10-28: Phase 1 built on mocks. Send images and documents (MED-01..03) with caption, sending/failed states and a full-screen image viewer. Download setting and cache (MED-05, DAT-03): Always / Wi-Fi only / Never, tap-to-download on mobile data. Search (SRC-02..04): message text and document names with date, chat and type filters, jump to the message. Profile edit with photo (PRF-01). Photo permission prompt with rationale and denied state (NFR-04). Not built: read receipts and typing indicators (scope unconfirmed), retention notices (DAT-02, Phase 3), media library (MED-04, Phase 2). Next: Phase 2, groups and roles.
- 2026-10-28: Phase 2 built on mocks. Groups tab with the 5/5/5 tree (A/B `group_nav`: tree vs flat list), group page with chat, invite link, sub-groups, members, member limit counter (admin), per-user group limit, create, archive, delete with undo, leave (keep or delete for me), add people, block, title tags, join-by-link screen. Review tools can view as Admin or Member. Not built: Flights (GRP-03, 04) wait for product answers; GRP-07 store fallback is native; archiving a single chat (GRP-11) is groups only. Next: Phase 3 or review.
- 2026-10-30: Phase 3 built on mocks. Calendar tab (month, agenda, event details, calendar filter, admin assigns calendars). In-app notice banner on the chat list and a What's new log (NTF-01). Notification settings, per-group mute, own permission sheet, and push banners that open the chat or the release/update/offer page (NTF-02, 03). Data and storage: retention rules, files about to be deleted (with notes in chats), backup, and a transfer code for a new phone (DAT-01, 02, 04). Archived groups show their deletion date. Not built: real push (OS), retention of single archived chats. Next: Phase 4 calls or review.
- 2026-10-30: Phase 4 built as a working simulated prototype. Audio and video call buttons in every chat except announcements, microphone and camera permission sheet, ringing, in-call screen (1-to-1 and group up to 5, mute, camera, speaker, minimize to a bar, who is speaking), incoming call screen, call summary with Call again, daily 1-hour cap with warnings at 5 and 1 minute and a hard stop, Account, Calls with today's usage and history. Nothing carries real audio or video: people answer on a timer by presence (online answers, away declines, offline does not answer). Review tools: incoming calls, calling time left, microphone access. Next: Phase 5 monetization.
- 2026-11-01: Phase 5 built as a working simulation. Ads for free users (a sponsored row in the chat list, a slim banner in chats, a Why this ad sheet with hide) that never show in organization chats or on a paid plan. Plan and add-ons screen (limits, add-ons, cancel to end of period, restore purchases), add-ons for more members, main groups and sub-groups with a confirm, success and failed-payment flow, and upgrade buttons where a limit is reached. The group limits now come from the server and grow with purchases. No money moves; prices are examples. Next: Phase 6 admin web app (not started) or review.
- 2026-11-01: Phase 6 built as a working prototype in the same codebase: an admin console at `/admin` (Overview with the member counter and what needs attention, Members, Invites, Teams, Calendars). Admins add and remove members, give title tags, make and revoke organization invites that the real invite page and sign-up accept (open link or one person), create, archive and delete teams with undo, and create calendars, assign people and add or delete one-off events. Opens from Account, Admin console for admins; members see an Admins only page. Not built: roles beyond admin and member, audit log, billing screens beyond Plan and add-ons. Next: review, then engineers wire.
- 2026-11-15: Groups now open straight into the group's chat. Group info opens from the chat's top bar (avatar, name and member count are one tap target) and Back returns to the chat. Sub-groups listed on a group page also open their chat. Back from a chat returns to where it was opened from.
- Review panel revamped: quick A|B switch, Compare tab with verdicts and copyable summary, States and Motion tabs.
- Chat header: the name opens contact info (direct, announcements); groups open group info.
- 2026-12-07: Whole app recolored to the reference: deep-blue headers, light-blue pages, bright blue accents, red unread badges and dot.
- 2026-12-23: Header re-check on every phone screen. One height and spacing everywhere; the Chats header stays in place on scroll; blue behind the status bar; group info scrolls on phones; a minimized call bar no longer covers the header; calendar filters line up with the page.
- 2026-12-23: Admin console fixes. Teams rows show every action without sideways scrolling; deep-blue sidebar and white tables; labels in New invite; Plan and add-ons opens inside the console; one-off events no longer tagged Recurring; pages fit a phone's width. Warning banners across the app use a warning icon, the offline icon draws properly, and the offline message in Chats sits under the header.
- 2026-12-23: Finished the remaining flows on mocks: Archived chats with undo, Flights (tasks, people, hide time), Library, phone contacts, email in contact info, sharing into the app, the get-the-app pages, group rename, tapping a member to message them. Admin portal: a page per team, edit members, edit and delete calendars, edit events. Long sheets keep their main button in sight at half height. Sample documents now open. 22 new tests (252 in total). Every button on the main screens was pressed by a script to find ones that do nothing. Assumptions: PRD questions 23 to 27.
- 2026-12-24: Handover guide (`docs/handover/BUILD_GUIDE.md`) updated: blue colors, every screenshot retaken, Flights, archived chats, contacts, Library, sharing in, get-the-app pages and a new Part M for the admin portal. Decided by the designer the same day: anyone can start a flight and only its people see it; archived chats are deleted after 90 days without a new message. People in the same organization can see each other's email address. Fixed the Send button, which was almost invisible once text was typed.
