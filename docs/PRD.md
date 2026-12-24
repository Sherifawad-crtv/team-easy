# TeamEasy: Product Requirements (PRD)

**Source:** `TeamEasy_PRD_Q4S_2.pdf`, latest version received 17 Oct 2026 (document header still reads Q4S · v1.0 · 22 Sep 2026).
**Surfaces:** Native mobile app · Web admin app. **Status:** Agreed scope.
Each requirement has a unique ID used in design, code, commits, PRs and QA.

## Change log

Everything below the line "Agreed scope" is the PRD as received. Anything the team adds goes only in "Open questions" and this log; it never edits agreed scope.

| Date | Change |
|---|---|
| 22 Sep 2026 | v1.0 first received. |
| 17 Oct 2026 (design side) | Open question 13 answered by the designer: sign-in is email + password; org invite is a link that opens the app (GRP-07 store fallback applies). Added open question 14. Agreed scope unchanged. |
| 17 Oct 2026 | Newer PDF received (same header). Differences from the first copy: **added** GRP-03 Flights and GRP-04 Flight auto-hide; **removed** the Moderators requirement (permission levels) from Roles; **added** ROL-04 User title tags; NTF-01 renamed "Notifications center" → "In-app banner"; admin description no longer mentions moderators. **Group and role IDs renumbered**, see mapping below. |
| 24 Dec 2026 (design side) | Three open questions answered by the designer. Flights: anyone can start one, only the people in it see it (questions 1, 23). Archived 1-to-1 chats are deleted after 90 days without a new message (question 24). Email: people in the same organization can see each other's address (question 25). Agreed scope unchanged. |

### ID mapping, first copy → latest

| First copy | Latest |
|---|---|
| GRP-01, GRP-02 | GRP-01, GRP-02 (unchanged) |
| (new) | GRP-03 Flights, GRP-04 Flight auto-hide |
| GRP-03 | GRP-05 |
| GRP-04 | GRP-06 |
| GRP-05 | GRP-07 |
| GRP-06 | GRP-08 |
| GRP-07 | GRP-09 |
| GRP-08 | GRP-10 |
| GRP-09 | GRP-11 |
| ROL-01 Moderators | (removed) |
| ROL-02 | ROL-01 |
| ROL-03 | ROL-02 |
| ROL-04 | ROL-03 |
| (new) | ROL-04 User title tags |
| ROL-05, ROL-06 | ROL-05, ROL-06 (unchanged) |

---

# Agreed scope

## 01 Overview

TeamEasy is a team-management and messaging app. Users run their day-to-day communication (chats, calls and media) on a native mobile app, while organizations are administered through a web app. This document defines the agreed feature scope for the build.

**Problems to solve**
- No realtime functionality
- No proper UI
- No load tolerance
- No proper notification system

**Existing advantage**
- **Zeego Cloud** for voice and video calls: global coverage without requiring a VPN

## 02 Users & platforms

| User | Description | Surface |
|---|---|---|
| Individual | Signs up on their own; no organization required | Mobile app |
| Organization member | Joins an organization through an invite issued from the admin panel; can still use the app individually | Mobile app |
| Admin | Runs the organization: invites, calendars and teams | Web app |

# Part A: Functional requirements

## 03 Accounts & onboarding
- **ACC-01** Custom signup flow
- **ACC-02** **Signup path 1**: sign up as an individual
- **ACC-03** **Signup path 2**: sign up and optionally attach to an organization
- **ACC-04** **Signup path 3**: get invited by an organization
- **ACC-05** Joining an organization requires an invite issued from the admin panel
- **ACC-06** An organization invite does not restrict the user from also using the app individually
- **ACC-07** **Account switching**: separates organization identity from individual identity
- **ACC-08** Account deletion

## 04 Groups & teams
- **GRP-01** Groups and subgroups
- **GRP-02** **Hierarchy limit**: maximum 5 groups, 5 subgroups, 5 sub-subgroups
- **GRP-03** **Flights**: a separate, disposable group type containing the relevant parties and the progress of specified tasks
- **GRP-04** **Flight auto-hide**: flights are hidden automatically after a custom-set duration
- **GRP-05** Limited members per group and limited number of groups per user (see §16)
- **GRP-06** **Join-by-link**: for teams
- **GRP-07** **App-store fallback**: if the app isn't installed, the join link sends the user to the app store to download it and join
- **GRP-08** Teams created manually
- **GRP-09** Only the admin can delete a team
- **GRP-10** **Delete group**: with an instant undo right after deletion; undo window set as a configurable value in the database
- **GRP-11** Archive groups or chats

## 05 Roles & permissions
- **ROL-01** Admin adds members directly or sends a link to join
- **ROL-02** Members can send invites to non-members
- **ROL-03** Members can be blocked
- **ROL-04** User title tags
- **ROL-05** **Leave group, option 1**: keep the group in the list but stop receiving new messages
- **ROL-06** **Leave group, option 2**: leave and delete the group for the departing member only

## 06 Chats
- **CHT-01** 1-to-1 chat
- **CHT-02** Group chat
- **CHT-03** **General chat**: for public announcements
- **CHT-04** **Sub-group chat**: groups containing part of the main group
- **CHT-05** **Message deletion**: sender can delete their own messages in private chats only, not in group chats

## 07 Search
- **SRC-01** Search for members by name
- **SRC-02** Search chats for a word
- **SRC-03** Search document names
- **SRC-04** **Filters**: date, group, document type

## 08 Media
- **MED-01** Images sent to individuals
- **MED-02** Images sent to groups
- **MED-03** Images sent to sub-groups
- **MED-04** **Library tab**: teams with the media sent in each team
- **MED-05** **Media download setting**: auto-download, download on Wi-Fi only, or download manually when opening the chat

## 09 Audio & video calls
- **CLL-01** 1-to-1 audio calls
- **CLL-02** Group and sub-group audio calls, up to 5 people
- **CLL-03** 1-to-1 video calls
- **CLL-04** Group and sub-group video calls, up to 5 people
- **CLL-05** **Daily call cap**: 1 hour of calling per user per day, shared across audio and video

## 10 Calendar
- **CAL-01** **Built-in calendar**: a calendar built into the TeamEasy app
- **CAL-02** Admin assigns a calendar to users

## 11 Notifications
- **NTF-01** **In-app banner**: app-to-user notifications (update logs, what's new)
- **NTF-02** Chat and group chat notifications
- **NTF-03** **Push banner**: tapping it opens the new release, public update or offers page

## 12 Device integrations
- **DEV-01** App icon shown in the suggested means of contact on the device contacts page
- **DEV-02** See people from device contacts
- **DEV-03** Tapping an email icon redirects to the native mail app
- **DEV-04** App appears in the native share bottom sheet

## 13 Profile
- **PRF-01** **Profile editing**: name, email, photo and other essential details

## 14 Data & storage
- **DAT-01** Backups for chat transfers
- **DAT-02** **Attachment retention**: unopened attachments are deleted after 6 days for standard users and 15 days for business users
- **DAT-03** Opened images and videos are cached locally
- **DAT-04** **Archived chat retention**: archived chats are deleted automatically after a period set as a configurable value in the database

## 15 Monetization
- **MON-01** Ads shown to free users
- **MON-02** Ads appear in private chats only for groups outside the organization
- **MON-03** **Paid additions**: members beyond the 300 cap, and additional sub-groups and main groups
- **MON-04** **RevenueCat integration**: for in-app purchases and subscriptions

# Part B: Constraints & non-functional

## 16 Limits & quotas

| Limit | Value | Notes |
|---|---|---|
| Members per main group | 300 (free tier) | Counted across the main group and all of its sub-groups combined |
| Remaining-member counter | Visible to admin | Admin sees how much headroom is left against the cap |
| Adding members past the cap | Paid | Paid expansion of the 300-member cap |
| Group hierarchy | 5 / 5 / 5 | Groups, sub-groups, sub-sub-groups |
| Call duration | 1 hour / day | Total per user per day, across audio and video |
| Call participants | 5 people | Group and sub-group audio and video calls |

## 17 Non-functional requirements
- **NFR-01** **Realtime**: by default across the app
- **NFR-02** **Load tolerance**: the app must hold up under load
- **NFR-03** **Notifications at launch**: notification infrastructure must be live the moment the app is released
- **NFR-04** **Permissions**: proper permission handling for all app features

## 18 Dependencies & setup
- **DEP-01** **Zeego Cloud**: voice and video calls, already owned
- **DEP-02** **Hostinger**: already owned
- **DEP-03** **Apple developer account**: new account, required for App Store distribution
- **DEP-04** **Google account**: new account, required for Play Store distribution
- **DEP-05** **Tech stack**: may change later depending on what the app requires

---

# Open questions (not part of agreed scope)

Raised by the design/tooling side. None of these change the PRD. Each needs an answer from the product owner or engineers. Record answers here and in the change log.

| # | Question | Affects |
|---|---|---|
| 1 | **Flights (GRP-03/04):** who creates them, who can see them, what "progress of specified tasks" means (a task list? status per party?), and who sets the auto-hide duration (creator, admin, global)? Tasks are not a feature elsewhere in the PRD. **Answered by the designer (24 Dec 2026): anyone can start a flight, and only the people in it see it.** The rest is still assumed, see 23. | GRP-03, GRP-04 |
| 2 | **User title tags (ROL-04):** who assigns them, are they free text or a fixed set, where do they appear (profile, chat, member lists)? Do they carry permissions? | ROL-04 |
| 3 | **Moderators were removed.** Confirm there are no permission levels beyond admin and member. This changes the permissions model. | ROL-*, NFR-04 |
| 4 | **GRP-05:** "limited number of groups per user (see §16)" but §16 has no per-user group limit value. | GRP-05, §16 |
| 5 | **GRP-02:** is 5/5/5 per parent (5 groups, each with up to 5 sub-groups, each with up to 5 sub-sub-groups) or 5 total at each level? | GRP-01, GRP-02 |
| 6 | **MON-02:** wording is hard to read. Where exactly do ads appear (which chats, which users)? | MON-01, MON-02 |
| 7 | **ROL-01 vs ROL-02:** admin invites and member invites overlap with ACC-05. Confirm who can invite whom and whether member invites need approval. | ACC-05, ROL-01, ROL-02 |
| 8 | **NFR-02:** no numbers. Needed: concurrent users, messages per second, launch scale. | NFR-02 |
| 9 | **Languages / RTL:** is Arabic (RTL) a target? **Answered by the designer (2026-10): no Arabic for now.** English only; revisit before localization. | All UI |
| 10 | **Moderation / report abuse:** not in scope, but app stores usually expect it for user-generated content. | Store review |
| 11 | **Vendor name:** PRD writes "Zeego Cloud". Confirm the exact vendor/product name and SDK. | DEP-01, CLL-* |
| 12 | **Flights vs groups in limits:** do flights count toward the 300-member cap and the 5/5/5 hierarchy? | GRP-03, GRP-05, §16 |
| 13 | **Sign-in method and verification:** the PRD defines three signup paths but not how users authenticate. **Answered by the designer: email + password.** Whether verification is required is still open (see 14). | ACC-01..04 |
| 14 | **Email + password side effects:** password reset and email verification are not in the PRD but are needed with email + password sign-in. Password reset is built as an assumed flow (`auth.password-reset`); email verification is not built. Confirm both, plus password rules (assumed: 8+ characters, a letter and a number). | ACC-01..04 |
| 15 | **Attachments and search details:** the PRD names images only; documents are built as well because SRC-03 searches document names. The 25 MB file limit, the allowed file types and the document type filter (images / documents) are assumed. Confirm limits, which document types matter, and whether read receipts and typing indicators are in scope (not built). | MED-01..03, SRC-02..04 |
| 16 | **Groups assumptions made to build Phase 2:** only admins create groups and sub-groups; 5/5/5 is per parent and archived groups do not count; the per-user group limit is assumed to be 12 (question 4); the undo window is assumed to be 8 seconds; members who share an invite link need no approval (question 7); blocking means the person stays listed but cannot post or receive new messages in that group; title tags are free text of up to 24 characters set by an admin, org-wide, shown in member lists and group chats, with no permissions (question 2); joining a sub-group also adds the person to the groups above it; leaving counts you out of the member total. Archiving a single chat: see question 24. Confirm or correct. | GRP-01..11, ROL-01..06 |
| 17 | **Phase 3 assumptions:** a calendar holds events managed by admins (no personal events or reminders yet) and is assigned per person; weeks start on Monday; admins see all calendars; what the PRD calls "backups for chat transfers" is built as a backup plus a 10-minute single-use code to move chats to a new phone; archived groups are deleted 90 days after archiving (a database value in production) and single chats follow question 24; a work (organization) account counts as the business plan with 15-day file retention; notice banners are one at a time and dismissible; offers are off by default. Confirm or correct. | CAL-01, 02, NTF-01..03, DAT-01, 02, 04 |
| 18 | **Call behavior assumptions:** when the daily hour runs out mid-call the user is warned at 5 minutes and under 1 minute, and the call ends at zero with a clear message; a group call starts with the caller and rings up to 4 other members, online first, and a call holds 5 people in total; announcement chats cannot be called; the daily hour resets at midnight local time; missed and declined calls are listed in Account, Calls. Confirm or correct, and answer question 11 (vendor). | CLL-01..05 |
| 19 | **Monetization assumptions:** MON-02 is read as: ads appear only for free-plan users and only in personal chats (chats outside the organization), never in organization chats; one ad slot in the chat list after the third chat and one banner inside chats; any paid add-on removes ads (the PRD sets no ad-free product); three monthly add-ons stand in for MON-03 (100 more members per main group, 3 more main groups, 5 more sub-groups per group, and sub-groups at the next level); only admins buy; cancelling lets the add-on run to the end of the period and nothing is deleted if a limit is exceeded afterwards. Prices are examples. Needed from product: real plans and prices, the store product names for RevenueCat, ad network, and what happens to groups over a limit when an add-on ends. | MON-01..04 |
| 20 | **Admin console assumptions:** the PRD says admins work in a web app; a prototype lives in the same codebase at `/admin` so the flows can be tested. Admins can add a person directly by email (they finish signing up from an email), remove a person from the organization (they leave all groups and calendars), make open or one-person invites that last 7 or 30 days, and revoke them; there is no separate owner role, audit log or bulk import. Needed: the production admin stack (engineer decision), who the first admin is, and whether more than one admin is allowed. | ACC-05, ROL-01, GRP-05, 08, 09, CAL-02 |
| 21 | **Settings and store compliance (not in the PRD, needed to pass App Store and Google Play review):** a WhatsApp-style settings area (Your account, Privacy, Chats, Notifications, Storage and data, Calls, Accessibility, Plan, Invite a friend, Help). Built because the stores require: account deletion inside the app that removes the account and its data, with a web page for people without the app (Play); a way to report and block people and content (Apple 1.2, Play User Generated Content); a privacy policy, terms and community guidelines inside the app and at sign up, with a minimum age (assumed 16); subscription terms, restore and a way to cancel; consent for usage data and personalized ads (both off by default, and Apple's tracking question on iPhone). **Assumed:** reports are looked at within 24 hours, a copy of your data arrives by email within 7 days, messages you sent in groups stay for the group without your name after you delete your account, and legal records are kept only as long as the law requires. **Not built, needs a decision:** automatic filtering of objectionable content before it is posted (Apple 1.2), app lock with Face ID, two-step verification, disappearing messages, read receipts. Needed: counsel-approved terms, privacy policy and guidelines; the real support, help and deletion web addresses; who reviews reports and how; the age rating answers. See `docs/COMPLIANCE.md`. | Store review |
| 22 | **Tools, invitations, status and profile details (added by the designer, 2026-12):** (a) The **Tools** tab replaces the Calendar tab and holds Calendar; nothing else is listed until it exists. Needed: what other tools belong there (the Library of media per team, MED-04, was added in 2026-12). (b) **Invite people** shares a personal link to the app as a QR code and through the share sheet. Assumed: it invites to the app, not to an organization (organization invites still come from admins, ACC-05) and not to a group (groups have their own link, GRP-06). (c) **Online, away, offline and last seen** with a Privacy setting that works both ways like WhatsApp. Assumed: last seen is shown as today, yesterday, then a date; people who keep it private show nothing. Needed: how "away" is decided (idle time?) and whether last seen is kept after sign out. (d) **Phone number and ID number**, both optional. Assumed: the phone number is shown only as Privacy allows (default My contacts); the ID number is never shown to anyone. **Needed urgently:** what the ID number is for, what kind of ID it is, and the legal basis for collecting it. An ID number is sensitive personal data in many countries, changes the privacy policy, the Apple privacy answers and the Google Data safety form, and should be dropped if there is no clear purpose. | CHT, GRP, ACC, PRF-01 |
| 23 | **Flights. Decided by the designer (24 Dec 2026): anyone can start one and only its people see it.** Still assumed: a flight is a short-lived group for one job, with its own chat, the people in it and a shared task list; progress is tasks done out of all tasks. Everyone in it can add and tick tasks; whoever started it, or an admin, edits it, changes the people, hides, brings back or deletes it. The time is set by whoever starts it: 24 hours, 3 days, 1 week, 2 weeks or an exact date up to 180 days away. Hiding moves it to a Hidden list and takes its chat out of the chat list; nothing is deleted then, but hidden flights follow the 90-day archive deletion. Flights do not count toward 5/5/5, the 300 members or the groups-per-user limit. Confirm or correct the assumed parts, including whether the word "Flight" should be shown to users. | GRP-03, 04, 05, §16 |
| 24 | **Archived single chats. Decided by the designer (24 Dec 2026): deleted after 90 days without a new message**, counted from the last message or from archiving, whichever is later. Still assumed: each person archives for themselves, and only 1-to-1 chats (groups are archived for everyone by an admin). An archived chat stays archived and silent when a message arrives. Confirm the assumed parts. | GRP-11, DAT-04 |
| 25 | **Contacts and email. Decided by the designer (24 Dec 2026): people in the same organization can see each other's email address in contact info**; nobody outside it can. (The agreed scope does not say; DEV-03 only says that tapping an email icon opens the mail app.) Still assumed: contacts are matched to people who use the app; the others can be invited by message or email. Confirm the assumed part. | DEV-02, DEV-03 |
| 26 | **Library:** it lives in Tools and shows files from groups only, never from 1-to-1 chats. Something shared from another app can go to up to 5 chats at once. Confirm. | MED-04, DEV-04 |
| 27 | **Admin portal:** admins can correct a member's name, email and job title. Needed: whether changing the email must be confirmed by the member (it is their sign-in), who the first admin is, whether there can be several admins, and whether changes need a log. | ROL-01, ACC-05 |
