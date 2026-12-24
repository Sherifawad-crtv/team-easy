# TeamEasy build guide

**Who this is for:** the three engineers building the production app. It describes what the finished app looks like and how it behaves, screen by screen, in plain language, and breaks every part into build phases. It contains no code.

**What it is based on:** a working reference prototype (a phone app and an admin portal, both built as web pages, running on fake data) that the designer finished and signed off. Every screenshot in this guide was taken from that prototype. The prototype is the visual and behavioural reference; the production app should look and behave the same way.

**Contents:** 1 The product in one page · 2 Design system · 3 How the app is laid out · 4 The parts, in phases (A Accounts, B Chat list and search, C Conversation, D Groups and teams, E Calendar, F Notifications, G Calls, H Account and data, I Plan and ads, J Platform, K Settings, safety and store compliance, L Tools, invitations, status and profile details, M Admin portal) · 5 Motion · 6 States · 7 Overall build order · 8 Open questions · 9 Acceptance checklist

**Where the rest lives** (all in the `docs` folder of the repository):

| File | What it adds |
|---|---|
| `PRD.md` | The agreed scope, with an ID for every requirement (for example `CHT-05`). IDs are used here, in commits and in QA. |
| `DESIGN.md` | Design decisions per area, and the motion durations table. |
| `MOTION_PLAN.md` | How each motion was decided and built. |
| `WIRING.md` | The list of every placeholder in the prototype that must become real, with what the real version must do. |
| `HANDOVER.md` | Short technical handover: where things live in the prototype, how to run it. |

**How to run the reference prototype:** it is a normal web project. `npm install`, `npm run dev`, then open the address it prints on a phone (or a browser window narrowed to phone width). Sign in with `layla@acme.co` and the password `longpass1`. The admin portal is at `/admin`, best seen in a desktop browser window. To see the fake-state switcher (empty, error, slow, offline and so on) open any page once with `?review` added to the address, for example `/chats?review`.

> **What changed in this edition (December 2026):** the blue look (Section 2 and every screenshot), Flights (Part D), archived chats and phone contacts (Part B), email in contact info (Part C), sharing into the app and the get-the-app pages (Part J), the Library (Part L) and the admin portal (Part M). Two rules were confirmed on 24 December 2026 and are marked **Decided**: anyone can start a flight and only its people see it, and archived chats are deleted after 90 days without a new message. What is still an assumption is marked **Open** where it appears and is in questions 1, 2 and 3 in Section 8.

> **One open decision that gates everything:** which client framework the production app uses. The prototype is a web app (React). An earlier Flutter attempt exists on the `flutter-archive` branch, and the engineers' own repo may use Flutter. This guide does not depend on the choice: it describes behaviour, not implementation. Settle the framework before Phase 1.

---

## 1. The product in one page

TeamEasy is a team messaging app. People use it on their phones for chats, calls, media and a calendar. People can use it on their own or as part of an organization.

| Who | What they do | Where |
|---|---|---|
| Individual | Signs up on their own, no organization needed | Phone app |
| Organization member | Joins an organization through an admin's invite, and can still use the app on their own | Phone app |
| Admin | Runs their organization's members, invites, groups, calendars and plan | Phone app for everyday group work, and the admin portal in a desktop browser for everything |

**What the app is made of** (the "parts" this guide builds in phases):

| Part | In one line |
|---|---|
| A. Accounts and onboarding | Sign up in three ways, sign in, invites, switching identity, deleting an account |
| B. Chat list and search | The home screen: your chats, filters, search, actions on a chat, archived chats, people from your phone's contacts |
| C. Conversation | Messages, photos and documents, message actions, contact info |
| D. Groups and teams | A tree of groups and sub-groups, roles, invites by link, leaving, deleting, archiving, and Flights (short-lived groups for one job) |
| E. Calendar | A shared calendar that admins assign to people |
| F. Notifications and updates | In-app banner, what's new, push, notification settings |
| G. Calls | Audio and video calls with a daily time cap |
| H. Account, profile and data | Profile editing, media download setting, retention rules, backup and transfer |
| I. Plan, ads and purchases | Free plan with ads, paid add-ons, restore purchases |
| J. Platform | Install to home screen, permissions, native feel, offline, sharing into the app, the get-the-app pages |
| L. Tools, invitations, status and profile details | The Tools tab (Calendar and Library), a QR code and Send invitation, online, away and offline with last seen, optional phone and ID number |
| K. Settings, safety and store compliance | The settings pages, deleting your account, privacy and consent, report and block, legal pages, subscription terms |
| M. Admin portal | Six pages in a desktop browser: Overview, Members, Invites, Teams, Calendars, Plan and add-ons |

### The numbers that shape the product

These are product rules. The server must enforce every one of them; the app only warns early. They must come from configuration, never be typed into screens.

| Rule | Value | Notes |
|---|---|---|
| Members per main group | 300 | Counted across the main group and all its sub-groups together. Admins see how many places are left. Going past it is a paid add-on |
| Group depth | 5 groups, each with up to 5 sub-groups, each with up to 5 sub-sub-groups | Assumed to be per parent, not 5 in total per level |
| Groups one person can belong to | 12 | Assumed; the PRD gives no number |
| Group call size | 5 people including you | |
| Calling time | 1 hour per person per day, shared by audio and video | Resets at midnight local time (assumed) |
| Attachment size | 25 MB | Assumed |
| Unopened attachments are deleted after | 6 days (standard) or 15 days (business) | A "deleted soon" note shows with 3 days left |
| Archived groups are deleted after | 90 days | Assumed; a database value in production |
| Archived 1-to-1 chats are deleted after | 90 days without a new message | **Decided.** Counted from the last message or from archiving, whichever is later |
| Hidden flights are deleted after | 90 days | **Open.** Same rule as archived groups |
| How long a flight lasts | 24 hours, 3 days, 1 week, 2 weeks, or a date up to 180 days away | **Open.** Set by whoever starts it |
| Chats one shared item can go to | 5 | Assumed |
| Undo after deleting a group | 8 seconds | Assumed; a database value in production |
| Phone transfer code lasts | 10 minutes, single use | |
| Password | 8+ characters, a letter and a number | Assumed |

---

## 2. Design system

Everything on screen is built from one small set of values. Use these names and values, not new ones.

### Look and feel in a sentence

It feels like the messaging apps people already know (WhatsApp's layout), in our own blue: a deep-blue header on every screen, light-blue pages, white rows, bright-blue buttons, red unread counts, Poppins type and iPhone-style motion. Light theme only. English only, no right-to-left for now. Calm in settings, dense in chat.

### Color

| Role | Value | Used for |
|---|---|---|
| Header | `#0B2E6E` at the top through `#0F4596` to `#1257B0` at the bottom | The top area of every signed-in screen and the portal's sidebar. Text and icons on it are white |
| On header, quiet | White at 78% | Second lines on the header |
| On header, online | `#7EE2AD` | "Online" under a name in the header |
| Primary (bright blue) | `#1565C0` | Main buttons, unread times, links, selected states. White text on it passes AA |
| Primary tint | `#D9EAFC` | Selected tab and chip, quiet buttons |
| Accent | `#2196F3` | Search field outline, highlighted words in search |
| Unread | `#E5332E` | Unread counts and dots. Grey-blue instead when the chat is muted |
| Page background | `#E6F2FD` | Every page |
| White | `#FFFFFF` | Chat rows, fields, incoming bubbles |
| Soft blue surfaces | `#F4F9FF`, `#E3EFFC`, `#D9E8F9`, `#CFE1F5` | Cards and sheets (lightest), then chips and quiet areas (darkest) |
| Highlight | `#D6E9FC` | Announcements card and ads |
| Notice card | `#D4ECFB` | New version, Add to home screen, information banners |
| Outgoing bubble | `#CDE4FB` | Your messages |
| Conversation wallpaper | `#E3EFFB` with a faint pattern | Behind messages |
| Main text | `#0B1F44` (deep navy) | All main text |
| Secondary text | `#4A6288` | Previews, captions |
| Disabled text | `#98A2B8` | Disabled controls |
| Lines | `#C3D8EE` (hairlines), `#6F89AD` (field outlines) | Dividers and outlines |
| Success | `#1E8E5A` (tint `#D5EFE2`) | Online, saved, done, the call bar |
| Warning | `#B7791F` (tint `#FBEBCB`) | Away, offline banner, limits close |
| Error | `#D92D27` (tint `#FBE1DD`) | Errors, failed message, destructive |

Sender names inside group chats use one color per person, picked from five: blue, teal, green, gold, purple. Avatars use five soft color pairs so people and groups are easy to tell apart. People without a photo show their initials.

**The header is the same on every screen:** 68 px tall below the status bar, 28 px rounded bottom corners, and 16 px of space before the first thing on the page. A chat's header has the same blue but square corners, because the wallpaper runs under it. The status bar takes the header's color.

### Type

One typeface: **Poppins** (400, 500, 600, 700). Sizes:

| Style | Size / line | Weight | Used for |
|---|---|---|---|
| Display | 32 / 40 | 600 | Welcome headline |
| Headline | 28 / 36 | 600 | Large page titles |
| Title | 22 / 28 | 600 | Section and sheet titles |
| Small title | 16 / 24 | 600 | Names, row titles |
| Body | 16 / 24 | 400 | Messages, fields |
| Small body | 14 / 20 | 400 | Previews, descriptions |
| Label | 14 / 20 | 500 | Chips, form labels |
| Caption | 12 / 16 | 400 | Times, hints |

### Spacing, shape, depth

- Spacing steps: 2, 4, 8, 12, 16, 20, 24, 32, 48 px. Screen side margin 16 px.
- Corner radius: 4, 8, 12, 16, 28 and fully round. Bubbles use 12. Sheets 28 on top. Buttons, chips, search and tab bar are fully round.
- Depth is mostly color, not shadow. Shadow only on floating things: the tab bar, sheets, menus, toasts.
- Touch targets: at least 48 px (44 pt on iPhone).

### Icons

Only the **Solar** icon set, Linear style (credit: 480 Design, CC BY 4.0). Never draw icons by hand. Icons carry a text label wherever the meaning is not obvious, and every icon-only button has an accessible name.

### The components every screen is made from

Button (primary, secondary, tertiary, destructive, with loading and disabled), text field (label, hint, inline error, show/hide password), search pill, avatar (with online dot, group, initials), unread badge, filter chip, segmented control, switch, banner (info, success, error, offline) with an action, bottom sheet (with a handle, optionally two heights; at half height its main button stays in sight at the bottom), snackbar with Undo and a countdown, toast, skeleton placeholders, empty-state block (icon, title, one line, one action), list row, large page title that shrinks on scroll.

### Every screen ships all its states

A screen is not finished until it has: **loading** (skeleton rows, never a lone spinner), **empty** (says what is missing and offers the next step), **error** (what happened and a Try again button), **offline** (a banner that says so, with cached content still visible), **success**, and for messaging also **sending** and **failed** (red outline and "Not sent. Tap to retry"). Section 6 shows these.

### Accessibility

Contrast meets WCAG AA. Every control has an accessible name. Respect the system "Reduce motion" setting (Section 5). Text fields use 16 px so iPhone does not zoom. Dynamic type should not break layouts. Gestures always have a visible alternative (sheets close with a tap outside, the photo viewer has a Close button, chats have a Back button, swipe actions are also in the long-press sheet).

---

## 3. How the app is laid out

**On a phone** there are four tabs in a floating glass pill near the bottom: **Chats, Groups, Tools, Account.** (Calendar and Library live under Tools.) Tabs switch instantly. Opening a chat slides it in from the right over the list; the tab bar slides away while a chat is open. Account is the settings home; its pages (Your account, Privacy, Chats, Notifications, Storage and data, Calls, Accessibility, Plan, Help and the rest) slide in from the right.

**On a desktop browser** admins also have the **admin portal**, with its own sidebar and six pages. It is Part M. Parts A to L are the phone app.

![Chat list with the floating tab bar | A conversation (tab bar hidden)](https://raw.githubusercontent.com/sherifawad-crtv/team-easy/56f50ced0c049b8a68a75f594c6a78c93bd45e3d/docs/handover/images/01-chats-list.jpg)

**Navigation rules**

- Only screens that exist appear in navigation.
- Pushed pages have a Back arrow at the top left. Chats can also be dismissed by swiping from the left edge.
- Opening a group from the Groups tab goes straight to its chat. The group's info page opens from the group's name in the chat's top bar, like WhatsApp.
- Signed-out people only see the Welcome, Sign up, Sign in, Forgot password, Invite, Join-link, Get-the-app and Send-to (something shared from another app) screens, and the legal pages. Signed-in people opening Welcome, Sign up, Sign in or Forgot password are sent home.

---

## 4. The parts, in phases

Each part below has: what the person sees and does, the rules, the screens, and **its own build phases** (A1, A2 and so on). Section 7 puts all of them in one overall order. A phase is done when its **exit check** passes.

> **Placeholders:** in the prototype, anything that needs a server, push service, payments, call service or device permission is faked on purpose. Every fake is listed in `WIRING.md` with what the real version must do. When a phase says "wire", it means replace that fake with the real thing without changing how the screen looks or behaves.

---

### Part A. Accounts and onboarding  (ACC-01 to ACC-08)

**What people do:** open the app, create an account in one of three ways, sign in, reset a password, accept an organization invite, switch between their personal and organization identity, or delete their account.

![Welcome: three paths | Sign up | Sign in | Sign in, wrong password](https://raw.githubusercontent.com/sherifawad-crtv/team-easy/56f50ced0c049b8a68a75f594c6a78c93bd45e3d/docs/handover/images/02-auth-welcome.jpg)

![Forgot password | Invite: enter a code | Invite link: valid | Invite link: expired](https://raw.githubusercontent.com/sherifawad-crtv/team-easy/56f50ced0c049b8a68a75f594c6a78c93bd45e3d/docs/handover/images/03-auth-forgot-password.jpg)

**Flows**

1. **Sign up as an individual (ACC-02):** Welcome, Create account, enter name, email, password, optional photo, optional job title, Create. Lands on Chats.
2. **Sign up and attach to an organization (ACC-03):** same form, with "I have an organization invite" expanded to enter a code. Joining always needs an admin-issued invite (ACC-05).
3. **Get invited (ACC-04):** an invite link opens a page that shows the organization and who invited the person, then continues to sign up with the organization already attached. An invalid, expired or offline invite each shows its own message with a way forward.
4. **Sign in:** email and password. A wrong password shows an inline error on the field and the form shakes once. Forgot password sends a reset email and says the same thing whether or not the address exists.
5. **Identity switch (ACC-07):** a "Chat as" choice on the Account screen: Myself or the organization. It separates the two identities' data. Joining an organization never stops someone using the app on their own (ACC-06).
6. **Delete account (ACC-08):** Account, Your account, Delete account. A full page says what happens, warns if add-ons are active (deleting does not cancel them), asks for the password again and offers a web address for people without the app. Confirming removes the account and its data, signs out, and the welcome screen says it worked. Both stores require this (Part K).

**Rules**

- Password: at least 8 characters, with a letter and a number (assumed). Show or hide toggle on the field.
- Buttons show a spinner while working and the form cannot be sent twice.
- Errors appear next to the field they belong to; network errors appear as a banner with Try again.
- Existing users cannot yet accept an organization invite (open question).
- A join link opened while signed out is remembered: after signing in or up, the person lands on that join page.

**Phases**

| Phase | What gets built | Exit check |
|---|---|---|
| A1 | Welcome, Sign up (individual), Sign in, sign out, session restored on cold start | A new person can create an account, close the app, reopen it and still be signed in |
| A2 | Forgot password, password rules and inline errors, loading and offline states | Every error in the screenshots is reproducible; the same message appears for unknown emails |
| A3 | Organization invites: code entry, invite link page, valid / expired / invalid / offline states, signup with organization attached | An admin-issued invite creates a member of that organization |
| A4 | Identity switch, delete account | Switching identity changes which chats and groups are shown; deleting removes the account and signs out |
| A5 | Verification and polish (open: email verification is not specified yet) | Decision recorded in the PRD open questions |

Wire later: `auth.session`, `auth.account-switch`, `auth.delete-account`, `auth.org-invite`, `auth.password-reset`.

---

### Part B. Chat list and search  (CHT-01 to CHT-04, SRC-01 to SRC-04, GRP-11, DEV-02)

**What people do:** see all their chats, filter them, find a person or a message, start a new chat, act on a chat without opening it, and archive chats they are done with.

![List: notice cards, filter chips, Archived, pinned announcements | Unread filter | Search results | New chat sheet](https://raw.githubusercontent.com/sherifawad-crtv/team-easy/56f50ced0c049b8a68a75f594c6a78c93bd45e3d/docs/handover/images/04-chats-list.jpg)

![Long press: actions | Swipe a row left: Mute and Archive | Empty | Error with Try again](https://raw.githubusercontent.com/sherifawad-crtv/team-easy/56f50ced0c049b8a68a75f594c6a78c93bd45e3d/docs/handover/images/05-chats-row-actions.jpg)

**What is on the screen, top to bottom**

- **Top row:** a search pill and a round new-chat button. No app name.
- **Notice cards** (dismissible): a "new version" notice that opens What's new, and the Add to home screen card on phones (Part J).
- **Filter chips:** All, Unread (with a count), Groups, Direct. The highlight slides to the chosen chip.
- **Archived**, a quiet row with the number of archived chats (only when there are any).
- **Announcements chat** pinned at the top as a light-blue card.
- **Rows:** a round 56 px avatar (groups are circles too, with an online dot for people), the name, a one-line preview, the time on the right (bright blue when unread) and a red unread count. A flight says "Flight" under its name. When the last message is yours, delivery ticks come before the preview. Sub-group rows show "in [parent group]". A chat you muted shows a small bell-off mark and a grey badge. A chat marked unread shows a red dot and a bold title.
- **An ad row** (free plan, personal chats only) after the third chat (Part I).

**Flows**

1. **Open a chat:** tap a row.
2. **Start a chat (CHT-01):** tap the round button, search members by name (SRC-01), tap a person. If a chat with them exists it opens.
3. **Search (SRC-02 to SRC-04):** type in the search pill. Results are grouped into Chats, Messages and Documents, with matched words highlighted, and filters for date (any, today, week, month), chat, and type (all, images, documents). Tapping a message opens its chat and highlights that message.
4. **Chat actions:** long press opens a sheet with Mark as unread / Mark as read, Mute / Unmute and, for 1-to-1 chats, Archive chat. Swiping a row right reveals read/unread; swiping left reveals Mute and, for 1-to-1 chats, Archive. A long swipe runs the outermost action at once, a short one leaves the button showing, and only one row is open at a time.
5. **Pull to refresh** on phones. The list refreshes without showing the loading skeleton; a failure keeps what is on screen.
6. **Archive a chat (GRP-11, DAT-04):** swipe, long press, or contact info. The row leaves the list and a bar says "Chat archived" with **Undo**. The **Archived** row above the chats opens the archived ones in the same place, with a Back arrow. Each shows when it is deleted ("Deleted in 78 days"). Unarchive works the same three ways.
7. **My contacts (DEV-02):** New chat switches between **People here** and **My contacts**. The first time, our own page explains why before the phone asks. Contacts who already use the app are listed first, and tapping one opens the chat. The others have an **Invite** button that opens a message or an email with your personal link. If access was refused, the page says where to turn it on, and People here still works.

![Archived, with Undo | The Archived list, with the day each chat is deleted](https://raw.githubusercontent.com/sherifawad-crtv/team-easy/56f50ced0c049b8a68a75f594c6a78c93bd45e3d/docs/handover/images/B1-archived.jpg)

![My contacts: our explanation first | Who already uses the app, then who to invite | Contacts access refused: where to change it](https://raw.githubusercontent.com/sherifawad-crtv/team-easy/56f50ced0c049b8a68a75f594c6a78c93bd45e3d/docs/handover/images/B2-contacts.jpg)

**Rules**

- Newest chat first. A chat that gets a new message glides to the top.
- A group chat's mute is the same setting as the mute on its group page.
- Unread filter counts chats marked unread by hand too. Opening a chat clears the flag.
- **Decided: archived chats** are deleted for that person after 90 days without a new message, counted from the last message or from archiving, whichever is later.
- **Open: the rest of archiving (question 2).** Built as: each person archives for themselves, and only 1-to-1 chats (a group is archived for everyone by an admin, Part D). An archived chat stays archived and silent when a new message arrives.
- Contacts are matched on the server by scrambled (hashed) phone number and email, never by sending the address book in the clear. Nothing is kept about people who do not use the app, and nobody is messaged automatically. Reading the whole address book needs the native app; a browser cannot do it.
- Realtime: new messages, presence and unread counts update live (NFR-01).

**States:** loading (skeleton rows), empty ("No conversations yet" with Start a chat), error (Try again), offline (banner, cached list stays), nothing archived, contacts refused, no contact matches.

**Phases**

| Phase | What gets built | Exit check |
|---|---|---|
| B1 | List with rows, avatars, previews, times, unread badges, pinned announcements; open a chat; all four states | Matches the screenshots on 360 to 440 px wide phones |
| B2 | Filter chips, search pill, new-chat sheet with member search | Finding a person and starting a chat takes under 5 seconds |
| B3 | Message and document search with grouped results, filters and highlighting | Tapping a result opens the chat scrolled to that message |
| B4 | Row actions: mark unread/read, mute, long press, swipe, pull to refresh | Every swipe action is also in the long-press sheet |
| B5 | Realtime: new messages, presence, unread, rows that move; load tolerance (NFR-02) | List stays correct while 20 messages arrive in a second |
| B6 | Archive a 1-to-1 chat with undo, the Archived list, the deletion date, the deletion itself | An archived chat stays quiet when a message arrives; Undo puts it back where it was |
| B7 | My contacts: our explanation, matching, invite, refused state (native app) | A contact who uses the app opens a chat; one who does not gets an invite message ready to send |

Wire later: `chat.messages`, `chat.archive`, `search.members`, `search.query`, `device.contacts`.

---

### Part C. Conversation  (CHT-01 to CHT-05, MED-01 to MED-05, DEV-03)

**What people do:** read and write messages, send photos and documents, copy or delete a message, open someone's info, call from the top bar.

![Direct chat | Group chat: sender names, title tags, photo | Typing: field grows, send button turns blue | Attach sheet](https://raw.githubusercontent.com/sherifawad-crtv/team-easy/56f50ced0c049b8a68a75f594c6a78c93bd45e3d/docs/handover/images/06-chat-direct.jpg)

![Photo viewer | Long press a message | Contact info (tap the name) | Send while offline: failed](https://raw.githubusercontent.com/sherifawad-crtv/team-easy/56f50ced0c049b8a68a75f594c6a78c93bd45e3d/docs/handover/images/07-chat-photo-viewer.jpg)

**What is on the screen**

- **Top bar** (deep blue): back arrow, avatar, name and status (online, away, members count), and phone and video buttons (not in the announcements chat or a group you left). **Tapping the name opens info:** contact info for a person, group info for a group, the flight's page for a flight.
- **Wallpaper:** a soft blue pattern. Day separators are small capital pills ("TODAY", "YESTERDAY").
- **Bubbles:** incoming white, outgoing light blue, 12 px corners, a small tail on the first bubble of a run. The time and double tick are inside the bubble at the bottom right. In groups the sender's name sits above their bubble in their own color, with their title tag next to it.
- **Composer:** an attach button, a white pill text field that grows as you type, and a round send button that is white and off while the field is empty and solid blue once there is text.
- **An ad banner** under the top bar, free plan and personal chats only (Part I).

**Flows**

1. **Send:** type, tap send. The bubble rises from the composer showing a clock (sending), then ticks when delivered. Failure turns it red with "Not sent. Tap to retry".
2. **Attach (MED-01 to MED-03):** attach button opens a sheet, the person chooses a photo or document, sees a preview with an optional caption, then sends. Photos show as a thumbnail (caption-less ones fill the bubble); documents show as a row with icon, name, size and Open. Files over 25 MB are refused with a plain message. A failed send keeps the file and offers retry.
3. **Open a photo:** full-screen viewer with Close. Pinch to zoom up to 5 times, double tap to zoom in and out, drag a zoomed photo, pull a normal-size photo up or down to close.
4. **Message menu:** long press a message. The rest of the chat blurs, the message lifts and a card appears with **Copy** (any message with text), **Delete** (your own messages, **private chats only**, CHT-05) and **Try again / Discard** for a failed message.
5. **Contact or group info:** tap the name in the top bar. Contact info shows a large photo, name, job title, status and Audio, Video, Mute; then **Email** (tapping it opens the phone's mail app, DEV-03) and the phone number if they share it; then Archive chat, Block and Report. Group info is Part D.
6. **Download setting (MED-05):** received photos and files follow the account setting (always, Wi-Fi only, never). On mobile data with Wi-Fi only a tap-to-download tile shows the size. Opened files are kept on the device (DAT-03). Expired files show a short note.

**Rules**

- A person cannot delete messages in group chats, ever, and cannot delete other people's messages.
- A group you left but kept shows a read-only note instead of the composer (ROL-05).
- **Open: who sees an email address (question 3).** Built as: people in the same organization see each other's email in contact info. It may need a Privacy setting like the one for the phone number.
- Drafts are kept per chat while you move around.
- Announcements chat (CHT-03) shows messages; posting is allowed in the prototype (assumed).

**States:** loading (skeleton bubbles), empty, error with retry, offline (banner), sending, failed.

**Phases**

| Phase | What gets built | Exit check |
|---|---|---|
| C1 | Conversation shell: top bar, bubbles, day separators, composer, scroll behaviour (opens at the newest message) | A 500-message chat scrolls smoothly both ways |
| C2 | Send with sending, delivered and failed states, retry, realtime incoming messages | Airplane mode produces a red failed bubble that retries successfully |
| C3 | Group chat details: sender names and colors, title tags, sub-group chats, read-only left groups | Matches the group screenshot |
| C4 | Message menu: copy, delete (private only), discard | Delete is absent in group chats |
| C5 | Attachments: attach sheet, preview with caption, thumbnails, document rows, size limit, retry | A 26 MB file is refused with the plain message |
| C6 | Photo viewer and download setting, caching, expiry notes | Zoom, double tap and pull-to-close all work and Close always works |
| C7 | Contact info sheet with the email row (after question 3) and header calls | Tapping the name always opens the right info; tapping the email opens the mail app with the address filled in |

Wire later: `chat.send-message`, `chat.delete-message`, `media.upload`, `device.share-mail`.

---

### Part D. Groups and teams  (GRP-01 to GRP-11, ROL-01 to ROL-06)

**What people do:** browse a tree of groups and sub-groups, join by link, leave, and (admins) create, rename, invite, block, archive and delete groups. Anyone can also start a **flight**: a short-lived group for one job.

![Groups tab | Tree opened level by level | Group info | Create a group](https://raw.githubusercontent.com/sherifawad-crtv/team-easy/56f50ced0c049b8a68a75f594c6a78c93bd45e3d/docs/handover/images/08-groups-tree.jpg)

![Join link page | Leave: two choices | Delete confirmation | Deleted, with Undo](https://raw.githubusercontent.com/sherifawad-crtv/team-easy/56f50ced0c049b8a68a75f594c6a78c93bd45e3d/docs/handover/images/09-groups-join-link.jpg)

**What is on the screen**

- **Groups tab:** a switch between **Groups** and **Flights** at the top (Flights is described below), then a line "You're in 8 of 12 groups you can join", then a tree. Each row has an avatar, name, member count and sub-group count, an unread badge and a chevron to open its sub-groups. An **Archived** section sits at the bottom.
- **Group info page:** the group's name (with a pencil for admins), chat button, invite link, **Photos and documents** (opens the Library for this group, Part L), mute switch, a **member limit meter** (admins only, counted across the main group and all its sub-groups, with places left), sub-groups, members with title tags and Blocked tags, and for admins Add people, Add sub-group, Archive and Delete.
- A round plus button creates a main group (admins).

**Flows**

1. **Open a group:** tap its name, which goes straight to its chat. Info opens from the chat's top bar. An archived group has no chat so it opens its info.
2. **Create (GRP-01, GRP-08):** admins only. A sheet asks for the name (40 characters). Sub-groups are created from a parent's info page. A full parent (5 children) disables Add and explains why, with a button to buy more room (Part I).
3. **Invite (ROL-01, ROL-02):** admins add people from a searchable checklist (stops at the 300 cap with a clear message) or share a link; members can share the link too. No approval needed (assumed).
4. **Join by link (GRP-06):** a link opens a page showing the group, its path and who invited. Signed-out people sign in or sign up and return to it. If the app is not installed, the page offers the right store and says to open the link again after installing (GRP-07, Part J).
5. **Block (ROL-03):** admins block or unblock from a member's menu. Blocked people stay listed with a Blocked tag and cannot post or receive new messages in that group (assumed).
6. **Title tags (ROL-04):** short free text (up to 24 characters) set by an admin, shown in member lists and beside the sender's name in group chats. They carry no permissions (assumed).
7. **Leave (ROL-05, ROL-06):** a sheet with two choices: leave and keep it in my list (read only, composer replaced by a note) or leave and delete it for me only.
8. **Delete (GRP-09, GRP-10):** admins only. A confirmation sheet says what goes with it, then a bar at the bottom reads "deleted" with **Undo** and a countdown (8 seconds, a database value). The row folds away before the list updates. Undo brings it back and it glides into place.
9. **Archive (GRP-11):** reversible; sends the group and its sub-groups to Archived, which are deleted after 90 days (assumed). Archived groups show their deletion date.
10. **Rename:** admins tap the pencil beside the name. Save stays off until the name changes. A name already used beside it is refused with a plain message.
11. **Message a member:** tapping someone in the member list opens their contact info with a **Message** button and their email.

![Rename a group | Tap a member: contact info with Message and Email](https://raw.githubusercontent.com/sherifawad-crtv/team-easy/56f50ced0c049b8a68a75f594c6a78c93bd45e3d/docs/handover/images/D1-group-extras.jpg)

**Rules**

- Hierarchy: 5 groups, 5 sub-groups under each, 5 sub-sub-groups under each (assumed per parent). Archived groups do not count.
- Only admins create groups, delete groups and block people.

The whole group info page, top to bottom, and the join link as a signed-out person sees it:

![Group info, full length (admin view) | Join link opened while signed out](https://raw.githubusercontent.com/sherifawad-crtv/team-easy/56f50ced0c049b8a68a75f594c6a78c93bd45e3d/docs/handover/images/10-groups-group-info-full.jpg)

**Flights (GRP-03, GRP-04)**

![Flights, beside Groups | A flight: tasks and progress first | Add a task | When it hides: quick times or a date](https://raw.githubusercontent.com/sherifawad-crtv/team-easy/56f50ced0c049b8a68a75f594c6a78c93bd45e3d/docs/handover/images/D2-flights.jpg)

![Start a flight | Choose who is in it | The flight has its own chat | Hidden: read it, or bring it back](https://raw.githubusercontent.com/sherifawad-crtv/team-easy/56f50ced0c049b8a68a75f594c6a78c93bd45e3d/docs/handover/images/D3-flights-new.jpg)

A flight is a group for one job that is over soon, such as an office move or a store submission. It has its own chat, the people involved and a shared list of tasks, and it hides itself when its time is up.

1. **Find them:** Groups tab, Flights. Each row shows how many tasks are done, a progress bar, when it hides and unread messages. Hidden flights fold away in a **Hidden** section at the bottom.
2. **Start one:** the round plus button opens a full page: name (40 characters), what it is for (optional), people (at least one other), tasks (optional, each can be given to someone), and when it hides. The Start flight button stays fixed at the bottom. Missing answers are marked beside their field.
3. **The flight page:** Open chat, then the tasks with the progress bar, then when it hides, then the people. Tapping the name in the flight's chat opens this page.
4. **Tasks:** tick and untick with one tap. The tick shows at once and goes back if saving fails. A done task is struck through and says who did it and when. Add a task names it (80 characters) and, if you like, who does it.
5. **When it hides:** 24 hours, 3 days, 1 week, 2 weeks, or a day and time you pick. The page says the exact moment.
6. **Hidden:** the flight moves to Hidden for everyone in it and its chat leaves the chat list. Nothing is deleted then. It can still be read, says when it is deleted, and **Bring it back** asks for how long. **Hide now** does the same early, after asking.
7. **Leave or delete:** leaving removes it from your list only. Deleting removes the chat, files and tasks for everyone, asks first, and has the same 8-second Undo as groups.

![A flight, full length | No flights](https://raw.githubusercontent.com/sherifawad-crtv/team-easy/56f50ced0c049b8a68a75f594c6a78c93bd45e3d/docs/handover/images/D4-flights-full.jpg)

**Decided:** anyone can start a flight, and only the people in it see it.

**Open: the other flight rules (question 1).** Built on these assumptions, not confirmed yet: everyone in it can add and tick tasks; whoever started it, or an admin, edits it, removes tasks, changes the people and the time, hides it, brings it back or deletes it; progress is tasks done out of all tasks; hidden flights are deleted after 90 days; flights do not count toward 5 / 5 / 5, the 300 members or the groups-per-person limit. Whether people should see the word "Flight" is open too.

**States:** loading, empty ("You're not in a group yet", or "No groups yet" with Create for admins; "No flights right now" with Start a flight), error with retry, offline.

![Empty | Error](https://raw.githubusercontent.com/sherifawad-crtv/team-easy/56f50ced0c049b8a68a75f594c6a78c93bd45e3d/docs/handover/images/11-states-groups-empty.jpg)

**Phases**

| Phase | What gets built | Exit check |
|---|---|---|
| D1 | Groups tab with the tree, counts, unread badges, open straight to chat, group info page | A 5 / 5 / 5 tree with 300 members renders and scrolls smoothly |
| D2 | Create group and sub-group, the limits (per-parent cap, per-user cap, full-parent message), server enforcement | A sixth child is refused by the server and the screen explains why |
| D3 | Invites and join links, members list, add people checklist, member cap and meter, title tags | A link taps through to joined, including from signed-out |
| D4 | Leave (two options), block and unblock, read-only groups | A kept group shows the read-only note; a deleted-for-me group is gone only for that person |
| D5 | Archive and delete with undo, retention date, Archived section | Undo within 8 seconds restores everything, after that it does not |
| D6 | Flights: list, start, page, tasks with live progress, chat (after question 1) | Two people tick tasks on two phones and both see the same progress |
| D7 | Flights hiding by the server's clock, Hidden, bring back, leave, delete with undo, deletion after the archive period | A flight set to 24 hours leaves everyone's list on time, even with the app closed |
| D8 | Rename a group, message a member from the list | A new name shows everywhere the group appears |

Wire later: `groups.crud`, `groups.flights`, `groups.join-link`, `members.invite`, `roles.permissions`, `roles.title-tags`.

---

### Part E. Calendar  (CAL-01, CAL-02)

*Where it lives: the Tools tab, then Calendar (Part L). It opens as its own page with a Back arrow to Tools.*

**What people do:** see a month, pick a day, read its events, and choose which calendars to show. Admins also choose who has each calendar.

![Month with colored dots and the day's agenda | Event details | Empty](https://raw.githubusercontent.com/sherifawad-crtv/team-easy/56f50ced0c049b8a68a75f594c6a78c93bd45e3d/docs/handover/images/12-calendar-month.jpg)

**Rules**

- A month grid with colored dots; the picked day's events are listed below; tapping one opens details. Weeks start on Monday (assumed).
- Chips show or hide each calendar. People see only calendars assigned to them. Admins see all of them, with a "not yours" tag on the others and a pencil that opens a list where they choose who has each calendar (CAL-02).
- Events come from the organization and arrive from the server; there are no personal events or reminders yet. Admins create, edit and delete calendars and events in the admin portal (Part M).
- Pull to refresh on phones.

**Phases**

| Phase | What gets built | Exit check |
|---|---|---|
| E1 | Month grid, day agenda, event details, empty and error states | Navigating months is instant |
| E2 | Calendar chips and per-person assignment, admin view and assign sheet | A person never sees a calendar that was not assigned to them |
| E3 | Live events: calendars and events arrive from the server and update in the app | An event added on the server appears in the app within seconds |

Wire later: `calendar.events`.

---

### Part F. Notifications and updates  (NTF-01 to NTF-03, NFR-03)

**What people do:** see app news inside the app, get pushed when something arrives, and choose what they are notified about.

![A push shown as a banner at the top, above the in-app notice | What's new | Notification settings](https://raw.githubusercontent.com/sherifawad-crtv/team-easy/56f50ced0c049b8a68a75f594c6a78c93bd45e3d/docs/handover/images/13-notifications-push-banner.jpg)

**Flows**

1. **In-app banner (NTF-01):** a dismissible notice under the search field on the chat list, such as "Version 0.4 is here". Tapping it opens What's new. Dismissing remembers the choice.
2. **What's new:** Account, What's new lists releases, public updates and offers, newest first, each opening its own page.
3. **Push (NTF-02, NTF-03):** a banner slides down from the top. Tapping it opens the chat or the release, update or offer page. It stays quiet for the chat you are looking at.
4. **Settings:** Account, Notifications has switches for direct messages, group chats, updates and offers. The system permission is only requested after our own sheet explains why. A group's info page has its own Mute notifications (the same mute used on the chat row).

**Rules:** notification infrastructure must be live on launch day (NFR-03). Pushes use the same wording as the in-app text.

**Phases**

| Phase | What gets built | Exit check |
|---|---|---|
| F1 | In-app banner, What's new list and pages, dismissal memory | A new release notice reaches every signed-in user without an app update |
| F2 | Notification settings, own permission sheet then the system request, denied state with how to enable it | A denied permission shows where to turn it on |
| F3 | Push: chat and group pushes, quiet in the open chat, tap opens the right place | Tapping a push from a closed app opens the right chat |
| F4 | Release, update and offer pushes (NTF-03) | Same, for pages |

Wire later: `notifications.in-app-banner`, `notifications.push`.

---

### Part G. Calls  (CLL-01 to CLL-05)

**What people do:** call one person or a group, with or without video, within a daily time allowance.

![First call: our own permission sheet | On a call | Minimized: green bar | Incoming call](https://raw.githubusercontent.com/sherifawad-crtv/team-easy/56f50ced0c049b8a68a75f594c6a78c93bd45e3d/docs/handover/images/14-calls-permission-sheet.jpg)

![Call ended | Account, Calls: today's time and recent calls](https://raw.githubusercontent.com/sherifawad-crtv/team-easy/56f50ced0c049b8a68a75f594c6a78c93bd45e3d/docs/handover/images/15-calls-ended-sheet.jpg)

**Flows**

1. **Place a call:** tap the phone or video button in the chat's top bar (not in announcements, not in a group you left). The first time, our own sheet asks for the microphone (and camera for video) before the system does.
2. **On the call:** a brand-blue screen with a minimize arrow, the name and a timer. A 1-to-1 call shows one large person (video adds a small self view). A group call shows a grid of up to 5, the current speaker ringed, people who have not answered dimmed. Controls: mute, camera, speaker, end.
3. **Minimize:** the arrow, or pulling the screen down, tucks the call into a green bar at the top. Tapping the bar brings it back.
4. **Incoming:** fills the screen with Answer and Decline. Answer pops, and gently breathes while ringing.
5. **Ended:** a sheet shows the call length with Call again and, if nobody answered, Send a message.
6. **The daily allowance (CLL-05):** one hour per person per day, shared by audio and video. Warnings at 5 minutes left and under 1 minute; at zero the call ends and says why. Account, Calls shows today's time against the hour and recent calls with a call-back button. Missed and declined calls are listed there.
7. **Group calls (CLL-02, CLL-04):** the caller plus up to 4 more; the app rings online members first.

**Rules:** the call vendor is Zeego Cloud (DEP-01), behind a call service. The server enforces the daily cap and the 5-person limit. Calls are never placed in announcement chats.

**Phases**

| Phase | What gets built | Exit check |
|---|---|---|
| G1 | Call service connection, 1-to-1 audio, permission sheet, call screen, end, ended sheet | Two phones can talk |
| G2 | 1-to-1 video, camera and speaker controls, self view | Video toggles mid-call |
| G3 | Daily cap (server), warnings, call ends at zero with reason, Account, Calls | Cap holds across audio and video and resets at midnight |
| G4 | Incoming calls, minimize and the green bar, background and lock-screen behavior | An incoming call rings while the app is closed |
| G5 | Group and sub-group calls up to 5, grid, speaker highlight | A sixth person is refused |

Wire later: `calls.service`.

---

### Part H. Account, profile and data  (PRF-01, MED-05, DAT-01 to DAT-04)

**What people do:** edit their profile, choose how media downloads, see what will be deleted, back up and move chats to a new phone.

![Settings home | Edit profile | Storage and data | Backup and deletion rules](https://raw.githubusercontent.com/sherifawad-crtv/team-easy/56f50ced0c049b8a68a75f594c6a78c93bd45e3d/docs/handover/images/H1-account-profile-data.jpg)

![Settings home, full length](https://raw.githubusercontent.com/sherifawad-crtv/team-easy/56f50ced0c049b8a68a75f594c6a78c93bd45e3d/docs/handover/images/K0-settings-home-full.jpg)

**What is on the Account tab (the settings home):** your profile card (tap to edit), "Chat as" for organization members, then grouped rows with a round icon, a title and one line, like WhatsApp and iPhone settings: **Your account, Privacy, Chats, Notifications, Storage and data, Calls, Accessibility**; then **Plan and add-ons, Invite a friend, Add to home screen** (until installed); then **Help** and **What's new**; **Sign out** and the version at the bottom. Part K describes the settings pages in detail.

**Flows**

1. **Edit profile (PRF-01):** name, email, job title, photo (choose or remove). Save stays disabled until something changes. A success banner confirms; an email already in use shows an inline error.
2. **Media download (MED-05, DAT-03):** Storage and data, Media auto-download: Always, Wi-Fi only (the default) or Never; opened photos and videos stay on the device.
3. **Retention (DAT-02, DAT-04):** Storage and data, Backup and deletion rules explains in plain words that unopened files are deleted after 6 days (15 for business), archived groups after 90, and lists files about to be deleted; tapping one jumps to it. Inside chats an unopened file reads "Deleted in N days unless you open it" once 3 days or fewer are left.
4. **Backup and transfer (DAT-01):** Back up now, and a 6-digit code (valid for 10 minutes, single use) to move chats to a new phone.

**Phases**

| Phase | What gets built | Exit check |
|---|---|---|
| H1 | Settings home, edit profile with photo, sign out | Changes show everywhere the name or photo appears |
| H2 | Media download setting and on-device cache | Wi-Fi only really holds back downloads on mobile data |
| H3 | Retention rules, list of files about to expire, in-chat expiry notes (server deletes) | A file really disappears on the day it says |
| H4 | Backup and the 10-minute transfer code | A new phone restores chats with the code |

Wire later: `profile.edit`, `data.retention`, `data.backup`.

---

### Part I. Plan, ads and purchases  (MON-01 to MON-04)

**What people do:** use the free plan with ads, or buy add-ons that raise limits and remove ads.

![Plan and add-ons | Add more room | Ad row after the third chat | Ad banner under the chat header](https://raw.githubusercontent.com/sherifawad-crtv/team-easy/56f50ced0c049b8a68a75f594c6a78c93bd45e3d/docs/handover/images/18-account-plan.jpg)

![Plan and add-ons, full length](https://raw.githubusercontent.com/sherifawad-crtv/team-easy/56f50ced0c049b8a68a75f594c6a78c93bd45e3d/docs/handover/images/19-account-plan-full.jpg)

**Rules**

- **Ads (MON-01, MON-02):** free plan only, personal chats only (never organization chats). One ad row in the chat list after the third chat, and one slim banner under a chat's header. Each carries an Ad tag and an info button that explains why you see it, links to add-ons and can hide it for the visit. Any paid add-on removes ads (assumed).
- **Add-ons (MON-03, MON-04):** three monthly examples: 100 more members per main group, 3 more main groups, 5 more sub-groups per group. Prices come from the store exactly as given. Admins buy; members see the same screens but cannot.
- **Buying:** choose an add-on, confirm with the price and renewal terms, then a clear success or failed-payment screen with Try again. **Cancel** runs to the end of the month paid for, nothing is deleted. **Restore purchases** is always available.
- **Where a limit is hit** (sub-groups full, main groups full, member cap) a button offers the matching add-on.
- Purchases use RevenueCat (MON-04).

**Phases**

| Phase | What gets built | Exit check |
|---|---|---|
| I1 | Plan screen showing current limits from the server | The numbers always match what the server enforces |
| I2 | Ad placements and the info sheet, free plan and personal chats only | An organization chat never shows an ad |
| I3 | Purchase flow via RevenueCat, success and failed states, cancel and restore | A purchase raises the limit immediately and removes ads |
| I4 | Limit-hit prompts in Groups and the member cap | Hitting a limit offers exactly the right add-on |

Wire later: `monetization.ads`, `monetization.purchases`, `config.limits`.

---

### Part J. Platform: install, permissions, offline, sharing in and native feel  (NFR-04, GRP-07, DEV-01 to DEV-04)

![Add to Home Screen, iPhone | Offline banner, cached list stays](https://raw.githubusercontent.com/sherifawad-crtv/team-easy/56f50ced0c049b8a68a75f594c6a78c93bd45e3d/docs/handover/images/20-install-iphone-guide.jpg)

- **Add to home screen (web version):** a card under the notice on the chat list on phones, and Account, Add to home screen. Android gets one button; iPhone gets one line ("Share, then Add to Home Screen"); people inside another app get a link to copy and open in their browser. Closing the card hides it for a week. Nothing shows once installed.
- **Permissions (NFR-04):** for each (photos, contacts, microphone and camera, notifications) our own sheet explains why first. Allow continues to the system request; Not now returns. If denied, the same place shows how to turn it on in settings. Nothing ever asks without explaining.
- **Offline:** an offline banner on every screen, cached content stays visible, sending waits or fails visibly with retry.
- **Native feel on touch screens:** no text selection except in fields, no page zoom, no browser long-press menus, no image dragging, no scrollbars, no browser pull-to-refresh. Text fields are 16 px so iPhone does not zoom. Copying a message is in its long-press menu.
- **Haptics:** five kinds of tap (selection, light, success, warning, error) with an Accessibility switch that turns them all off; the full list of when each one fires is in Section 5.
- **Sharing into the app (DEV-04):** in another app, tap Share and choose this one. A **Send to** page shows what was shared (photo, document, text or link), a message field, and your chats with a search. Pick up to 5 and send. If one fails, the page says which chats got it and tries only the others again. Signed-out people sign in first and come back to the same page with nothing lost. On Android the installed web app already does this; iPhone needs a small native share extension that opens the same page.
- **Get the app (GRP-07):** people who open an invitation or a group link without the app see a page with the right store for their phone, a way to carry on in the browser, and a note to open the link again after installing. On a computer it shows a QR code for the store. The store addresses are placeholders until the app is listed.
- **Phone contacts (DEV-02)** are in Part B and **email opening the mail app (DEV-03)** is in Part C.
- **The app inside the phone's own Contacts app (DEV-01):** native only, with no screen of ours, so it is **not in the prototype**. On iPhone it needs message and call intents, on Android a contacts account with its own row.
- **Store distribution (DEP-03, DEP-04):** Apple and Google developer accounts are new and required. The real store addresses replace the placeholders on the get-the-app pages.

![Something shared from another app: choose the chats | Shared while signed out | Get the app, from an invitation | Get the app, from a group link](https://raw.githubusercontent.com/sherifawad-crtv/team-easy/56f50ced0c049b8a68a75f594c6a78c93bd45e3d/docs/handover/images/J1-share-get-app.jpg)

**Phases**

| Phase | What gets built | Exit check |
|---|---|---|
| J1 | Permission sheets and denied states for photos, contacts, microphone, camera, notifications | Each denial is recoverable from the same screen |
| J2 | Offline handling and the offline banner everywhere | Airplane mode never shows a blank screen |
| J3 | Native feel rules and haptics (all five kinds, the Accessibility switch, off under Reduce Motion) | Every haptic in Section 5 fires once in the right place and nowhere else; the switch silences all of them |
| J4 | Store distribution and join-link fallback | A join link works from a phone without the app |
| J5 | Sharing into the app on Android and iPhone, including signed out and partly failed sends | A photo shared from the phone's gallery arrives in three chats |
| J6 | The app inside the phone's Contacts app (DEV-01) | Message and call buttons on a contact open the right chat or call |

Wire later: `permissions.runtime`, `device.share-mail`, `device.contacts`, `groups.join-link`, `legal.links`.

### Part K. Settings, safety and store compliance  (ACC-08, NFR-04, MED-05, DAT-01 to DAT-04, plus App Store and Google Play rules)

The PRD does not list settings pages, but neither store approves a messaging app without several of them. They are built like WhatsApp and iPhone settings. `COMPLIANCE.md` in the docs folder maps every store rule to the screen that meets it and lists what is still to do outside the app.

**The settings home, your account, and what you can change**

![Settings home | Your account | Change password: wrong current password | Request your data: received](https://raw.githubusercontent.com/sherifawad-crtv/team-easy/56f50ced0c049b8a68a75f594c6a78c93bd45e3d/docs/handover/images/K1-settings-account.jpg)

**What people do:** change their password, ask for a copy of their data, delete their account, choose who sees them, block and report people, read the terms and privacy policy, and set text size, haptics, downloads and notifications.

**Your account.** Email (tap to edit), Change password (the current one is asked again; a wrong one shows an error on that field), Request your data (a copy of what we hold, emailed within 7 days; the row then shows the date it will arrive), and Delete account.

**Delete account (required by both stores).**

![Delete account | Wrong password is refused | Privacy | Choosing who can see you](https://raw.githubusercontent.com/sherifawad-crtv/team-easy/56f50ced0c049b8a68a75f594c6a78c93bd45e3d/docs/handover/images/K2-delete-privacy.jpg)

A full page, not a pop-up: what happens (profile, photo and settings deleted; chats you started and files you sent deleted for you; your messages in group chats stay for the group but lose your name and photo; you leave every group and organization; the law-required records are kept only as long as the law requires), a warning if add-ons are active because deleting the account does not cancel them (with a link to manage them in the store), the password again, a red Delete button, and a web address for people who no longer have the app. After deleting, the welcome screen says the account was deleted. The deletion must really remove the account and its data on the server, not only switch it off.

**Privacy.** Who can see your online status, profile photo and job title (Everyone, My contacts, Nobody); who can add you to groups (Everyone, My contacts); Blocked contacts; App permissions. Under **Ads and data** are two switches, **Personalized ads** and **Share usage data**, both **off until the person turns them on**. Turning on personalized ads first shows our own explanation (what tracking means), and on iPhone the system's tracking question follows; a refusal leaves ads generic and says how to change it in the phone's settings. Nothing is collected or personalized without the stored consent.

![Our explanation before the tracking question | App permissions | One permission: why, status, where to change | Blocked contacts](https://raw.githubusercontent.com/sherifawad-crtv/team-easy/56f50ced0c049b8a68a75f594c6a78c93bd45e3d/docs/handover/images/K3-consent-permissions.jpg)

**App permissions** lists photos, contacts, microphone, camera and notifications with their status (Allowed, Not allowed, Not asked yet). Each opens a short page: why we ask, the status, and where to change it on that phone, or a button to allow it if it has never been asked.

**Report and block (required for any app with user-generated content).**

![Long press a message: Report | Reason, details, optional block | Report sent: private, within 24 hours | Block asks first](https://raw.githubusercontent.com/sherifawad-crtv/team-easy/56f50ced0c049b8a68a75f594c6a78c93bd45e3d/docs/handover/images/K4-report.jpg)

![Contact info: Block and Report | A blocked chat: no composer, Unblock | Report a group | No blocked contacts](https://raw.githubusercontent.com/sherifawad-crtv/team-easy/56f50ced0c049b8a68a75f594c6a78c93bd45e3d/docs/handover/images/K5-block-states.jpg)

- **Report** is on every message from someone else (long press), on a person (contact info) and on a group (group info). The sheet asks for a reason (spam, harassment or bullying, hate speech, violence or threats, sexual content, scam or fraud, something else), optional details, and offers to block the person in the same step. It says the report is private, the person is not told who reported, and that it is looked at within 24 hours.
- **Block** is in contact info and asks first: they cannot message or call you and they are not told. In a blocked chat the message field is replaced by "You blocked X. Unblock to send messages or call." with an Unblock button, and the call buttons stop working. Blocked contacts lists everyone blocked, with Unblock. The server must enforce blocking.
- **Not built:** automatic filtering of objectionable content before it is posted (Apple requires it) and the moderation team that answers reports. Both are engineering and operations work (`COMPLIANCE.md`).

**Legal pages and consent at sign-up.**

![Sign up: terms, privacy, minimum age | Privacy Policy | Help | Open-source licenses and credits](https://raw.githubusercontent.com/sherifawad-crtv/team-easy/56f50ced0c049b8a68a75f594c6a78c93bd45e3d/docs/handover/images/K6-legal-help.jpg)

Terms of Service, Privacy Policy, Community guidelines and Open-source licenses open **without an account**, because people agree to them before they have one. Sign-up says "By creating an account you agree to the Terms of Service and the Privacy Policy, and you confirm that you are at least 16 years old", and the welcome screen links the terms and privacy policy. Help also has Help center, Contact us (opens the mail app with the app version filled in) and the app version. The licenses page must credit the Solar icons (480 Design, CC BY 4.0) and Poppins. The in-app text is a draft: counsel must replace it, and the real support, help and deletion web addresses must replace the placeholders.

**Storage and data, Chats, Accessibility, Notifications.**

![Manage storage | Chats | Accessibility: message text size | Large text in a chat](https://raw.githubusercontent.com/sherifawad-crtv/team-easy/56f50ced0c049b8a68a75f594c6a78c93bd45e3d/docs/handover/images/K7-storage-chats-accessibility.jpg)

- **Storage and data:** Media auto-download (Always, Wi-Fi only, Never), Use less data for calls, Manage storage (what the device holds per chat, with Free up) and the backup, transfer and deletion rules page.
- **Chats:** photo upload quality (Standard sends smaller photos; Original sends full size) and a link to chat backup and transfer.
- **Accessibility:** message text size (Small, Default, Large) with a live preview that changes every message in the app, the haptics switch, and a line saying Reduce Motion follows the phone.
- **Notifications:** the existing switches plus Show previews, a note that Offers are optional and off by default, and Reset notification settings.

**Subscription terms (with Part I).**

![Notifications | Add-on terms before subscribing | After deleting: welcome says it worked | Terms and privacy on the welcome screen](https://raw.githubusercontent.com/sherifawad-crtv/team-easy/56f50ced0c049b8a68a75f594c6a78c93bd45e3d/docs/handover/images/K8-notifications-plan-delete.jpg)

Before a person subscribes the screen states the price and period, that payment is charged to their store account, that it renews automatically unless auto-renew is turned off at least 24 hours before the end of the period, where to manage or cancel it, and links to the Terms and Privacy Policy. The Plan screen has Restore purchases and a Manage in App Store / Google Play row, and says that deleting the app or the account does not cancel a subscription.

![Settings home, full length](https://raw.githubusercontent.com/sherifawad-crtv/team-easy/56f50ced0c049b8a68a75f594c6a78c93bd45e3d/docs/handover/images/K0-settings-home-full.jpg)

**Phases**

| Phase | What gets built | Exit check |
|---|---|---|
| K1 | Settings home, Your account (email, change password), Help, the four legal pages readable signed out, terms, privacy and minimum age at sign-up | Every legal page opens signed out; sign-up states terms, privacy and age |
| K2 | Delete account page (password again, what happens, subscription warning, web address), the web deletion page, Request your data | A deletion really removes the account from every system; the web page works without the app |
| K3 | Report and block: report a message, a person and a group; block and unblock; Blocked contacts; blocked chat state; calls stop; server-enforced blocking and a moderation queue | A blocked person cannot reach you; a report arrives in a queue someone answers within the promised time |
| K4 | Privacy: audiences, who can add me to groups, App permissions; consent for usage data and personalized ads, off by default; the tracking explanation | Nothing is collected or personalized before consent; the system tracking question only appears after our explanation |
| K5 | Storage and data, Chats, Accessibility (text size, haptics), notification extras | Text size changes every message; choices survive restarts |
| K6 | Subscription terms and manage links on the Plan screen and the confirm step; restore | The wording matches the store's subscription text; Manage opens the store |

Wire later: `settings.privacy`, `settings.password`, `settings.data-export`, `safety.report-block`, `legal.documents`, `legal.links`, `privacy.consent`, `data.storage`.

### Part L. Tools, invitations, status and profile details  (CAL-01, MED-04, ROL-02, PRF-01)

Additions on top of the earlier parts. Group taps already go straight to the chat (Part D), so that one needed nothing new.

**The Tools tab and Invite people**

![Tools tab: Calendar and Library | Calendar, under Tools | Invite people (from Account): QR code and Send invitation | Send invitation without a share sheet](https://raw.githubusercontent.com/sherifawad-crtv/team-easy/56f50ced0c049b8a68a75f594c6a78c93bd45e3d/docs/handover/images/L1-tools-invite.jpg)

**What people do:** open everyday extras from one page, and invite people to the app by showing a QR code or sending a link.

**Tools.** The third tab, with a toolbox icon, replaces the old Calendar tab. It is a page of rows, each with an icon, a title and one line. Today: **Calendar** ("Events from your organization") and **Library** ("Photos and documents from your teams"). Invite people is not here; it lives under Account. A new tool gets a row here; nothing is listed until it exists. Calendar opens as its own page with a Back arrow to Tools, and the tab stays highlighted while inside it. The old calendar address still works and redirects.

**Invite people** (also reachable from Account, Invite a friend):
1. A short line: anyone who scans the code or opens the link can install the app and sign up.
2. A card with a **QR code** (dark navy squares on white with the empty border scanners need), "Scan to join" and "Point a phone camera at it". The code contains the person's own link.
3. The **link** in a box, and a **Copy link** button (it turns into "Link copied" for a moment).
4. A note: to add someone to a group instead, open the group and use its invite link.
5. A **Send invitation** button **fixed at the bottom of the screen**. The tab bar is hidden on this screen so the button sits at the very bottom, above the home bar. Tapping it opens the phone's share sheet with "Join me: (link)". Closing the share sheet is not an error. On a device with no share sheet, a sheet opens with **Message**, **Email** and **Copy link**.

**States:** loading (a skeleton where the code goes), error with Try again, offline banner. The Send invitation button is off until the link has loaded.

**Rules**
- The QR code must be a real, scannable code of the same link shown on screen. Use medium error correction so a small or slightly dirty code still scans. Test it by scanning it with a phone camera.
- The link is personal and the same every time for the same person, opens the app (or the store if it is not installed) and records who invited, so it can be traced and revoked. It invites to the app, not to an organization (those invites still come from admins) and not to a group (groups have their own link).

**Library (MED-04)**

![Library: photos from your teams | A photo, with Show in chat | Documents | Empty](https://raw.githubusercontent.com/sherifawad-crtv/team-easy/56f50ced0c049b8a68a75f594c6a78c93bd45e3d/docs/handover/images/L4-library.jpg)

- Tools, Library, or Photos and documents on a group's info page (which opens it already filtered to that group).
- A switch between **Photos** and **Documents**, then a chip per team with a count. Everything is grouped by month, newest first.
- A photo opens in the same viewer as in chat, with **Show in chat** to jump to the message. A document has Open and a button that leads to its message.
- It follows the media download setting: on mobile data with Wi-Fi only, a photo waits for a tap.
- **Rules:** only files from groups the person is in, never from 1-to-1 chats, and nothing that was already deleted. The server decides what is listed (assumed).
- **States:** loading, "No photos yet" and "No documents yet", error with Try again, offline.

**Online, away, offline and last seen**

![Online in the chat header | Offline tag in a people list | Last seen in the header | Contact info: tag and last seen](https://raw.githubusercontent.com/sherifawad-crtv/team-easy/56f50ced0c049b8a68a75f594c6a78c93bd45e3d/docs/handover/images/L2-presence.jpg)

- **Dots:** a green dot on a photo for online, an amber one for away, none for offline (chat list, people lists, members, search).
- **Tags:** a small pill that says **Online**, **Away** or **Offline** in people lists (new chat, group members) and in contact info.
- **Under the name in a chat:** "Online" (in green), "Away", or for someone offline "Last seen today at 3:40 PM", "Last seen yesterday at 5:02 PM", or "Last seen on 12 Nov". In the chat header the wording is a little shorter ("Last seen yesterday 5:02 PM") so it fits beside the call buttons. Contact info shows the full wording.
- **Privacy, Last seen and online** (Everyone, My contacts, Nobody) decides who sees yours. **It goes both ways, like WhatsApp:** people who keep theirs private show nothing at all (no dot, no tag, no last seen), and if you hide yours you do not see anyone else's.
- The chat list keeps the dot only, to stay light.
- The server must apply these rules to what each person sees; the phone never decides.

**Phone number and ID number (optional)**

![Sign up: optional phone and ID number | Edit profile | Privacy: last seen and phone number | Contact info shows a shared phone number](https://raw.githubusercontent.com/sherifawad-crtv/team-easy/56f50ced0c049b8a68a75f594c6a78c93bd45e3d/docs/handover/images/L3-profile-fields.jpg)

- **Sign up:** both fields are behind an "Add phone number or ID number (optional)" link under the form, so sign up stays short. An invalid value opens the fields and shows the reason.
- **Edit profile:** both fields are always there. Clearing a field removes it. **Your account** shows the phone number (or "Not added") and opens Edit profile.
- **Phone number:** with the country code; 7 to 15 digits, with spaces, dashes or brackets allowed. **Privacy, Phone number** decides who sees it (default My contacts). When someone shares theirs, contact info shows it as a row that dials the number.
- **ID number:** 4 to 24 letters, numbers or dashes. Kept private: **never shown to anyone else**. The screens say "Kept private. Only you can see it."
- **Not decided:** what the ID number is for, what kind of ID it is, and the legal basis for collecting it. An ID number is sensitive personal data in many countries; it changes the privacy policy and the stores' privacy answers. If there is no clear purpose, remove the field.

**Phases**

| Phase | What gets built | Exit check |
|---|---|---|
| L1 | The Tools tab and page with Calendar moved under it (Back arrow, redirect from the old address) | Tabs are Chats, Groups, Tools, Account; Calendar opens from Tools and the Tools tab stays highlighted |
| L2 | Online, away and offline dots and tags, last seen, and the Privacy setting that works both ways | A person who hides theirs shows nothing; hiding yours hides theirs from you |
| L3 | Optional phone number and ID number: sign up, edit profile, Your account, Privacy for the phone, contact info row | Invalid values are explained; clearing removes the value; the ID number never appears to anyone else |
| L4 | Invite people: QR code, link and Copy, Send invitation at the bottom, share sheet and fallback sheet, from Account, Invite a friend | A phone camera reads the code and opens the link; the button opens the share sheet |
| L5 | Library: photos and documents per team, by month, Show in chat | Leaving a group removes its files from the Library; Show in chat lands on the right message |

Wire later: `media.library`, `invites.share-link`, `settings.privacy` (now includes the phone number and last seen), `legal.documents` (privacy policy mentions the new fields).

### Part M. Admin portal  (ACC-05, GRP-01 to GRP-11, ROL-01 to ROL-04, CAL-02, MON-03)

**What people do:** admins run the organization from a desktop browser: who is in it, how people join, which teams exist, who sees which calendar, and the plan. It opens from Account, Admin console, or at `/admin`.

![Overview: numbers and what needs attention | Members](https://raw.githubusercontent.com/sherifawad-crtv/team-easy/56f50ced0c049b8a68a75f594c6a78c93bd45e3d/docs/handover/images/M1-portal-overview.jpg)

**Layout.** A deep-blue sidebar with the organization's name, six pages and Back to the app. The page sits beside it on the same light blue as the phone app, with a large title, one line under it, and the page's main button at the top right. Lists are tables. Forms open as a small window in the middle; Escape or a click outside closes it. Destructive actions always ask first and say what happens. On a phone the sidebar becomes a row of links at the top and tables scroll sideways, so an admin can still check something on the go.

**The pages**

1. **Overview.** Five numbers (members, main groups, open invites, calendars, group size limit) and **Needs attention**: groups close to 300 members and people who have not signed in yet, each with a link to the right page.

2. **Members.** Search by name or email. Each row has the name and job title, email, title tag, number of groups and status.

![Add a member | Edit a member | Remove a member asks first](https://raw.githubusercontent.com/sherifawad-crtv/team-easy/56f50ced0c049b8a68a75f594c6a78c93bd45e3d/docs/handover/images/M2-portal-members.jpg)

   - **Add member:** name, work email and job title. They get an email to finish signing up. An email already in the organization is refused beside the field.
   - **Edit:** correct a name, email or job title. The form warns that they sign in with this email.
   - **Title tag:** up to 24 characters, shown beside their name in chats and member lists.
   - **Remove** (trash icon): they leave every group and calendar of the organization and lose access to its chats. Their personal account stays. You cannot remove yourself.

3. **Invites.** Links that let people join the organization.

![Invites | New invite | Invite ready, with its link](https://raw.githubusercontent.com/sherifawad-crtv/team-easy/56f50ced0c049b8a68a75f594c6a78c93bd45e3d/docs/handover/images/M3-portal-invites.jpg)

   - **New invite:** an open link, or one person by email; it works for 7 or 30 days. The next window shows the link with Copy link.
   - The table shows the code, who it is for, status, expiry and how often it was used. **Revoke** stops the link at once; people who already joined stay.
   - If the browser refuses to copy, the link itself is shown so it can be copied by hand.

4. **Teams.** Every group with its sub-groups under it, how full each main group is against 300, and its status.

![Teams, with each main group against its 300 limit | One team](https://raw.githubusercontent.com/sherifawad-crtv/team-easy/56f50ced0c049b8a68a75f594c6a78c93bd45e3d/docs/handover/images/M4-portal-teams.jpg)

![Manage one person in a team: title tag, block | Team deleted, with Undo](https://raw.githubusercontent.com/sherifawad-crtv/team-easy/56f50ced0c049b8a68a75f594c6a78c93bd45e3d/docs/handover/images/M5-portal-team-actions.jpg)

   - Create a main group or a sub-group. A full level turns the button off, says why and offers the add-on.
   - **Open** shows the team's own page: rename, invite link, add people, everyone in it, its sub-groups, archive and delete. **Manage** on a person sets their title tag or blocks them in that team.
   - **Archive** and **Bring back**; an archived team shows when it is deleted. **Delete** asks first, then a bar offers Undo for 8 seconds.

5. **Calendars.** The calendars, and the events of the next 30 days.

![Calendars and the next 30 days | Edit a one-off event | Choose who has a calendar](https://raw.githubusercontent.com/sherifawad-crtv/team-easy/56f50ced0c049b8a68a75f594c6a78c93bd45e3d/docs/handover/images/M6-portal-calendars.jpg)

   - Create, edit and delete a calendar (name, what it is for, color). **Assign people** decides who sees it (CAL-02).
   - Add, edit and delete one-off events: calendar, title, date, all day or start and end, where, details. Recurring events are listed but cannot be changed here yet.

6. **Plan and add-ons.** The same screen as on the phone (Part I).

![Plan and add-ons | Someone who is not an admin | Error with Try again](https://raw.githubusercontent.com/sherifawad-crtv/team-easy/56f50ced0c049b8a68a75f594c6a78c93bd45e3d/docs/handover/images/M7-portal-plan-states.jpg)

**Rules**

- Only admins get in. Anyone else sees "Admins only" and nothing of the organization. The server must check this on every request, not only the page.
- The portal and the phone app change the same data, so a change in one shows in the other within seconds.
- Every limit (300 members, 5 / 5 / 5) is enforced by the server.

**States:** loading (skeleton tables), empty (says what to create first), error with Try again, a success message after each change, and form errors beside their field.

**Not decided:** who the first admin is, whether there can be several, whether changes are logged, whether a member must confirm a changed email, and importing many people at once (question 27).

**Phases**

| Phase | What gets built | Exit check |
|---|---|---|
| M1 | Portal shell, admin-only access checked by the server, Overview | A member who opens the address sees nothing of the organization |
| M2 | Members: search, add, edit, title tag, remove | A removed person loses the organization's chats at once and keeps their own account |
| M3 | Invites: create, copy, revoke, expiry | A revoked link stops working immediately |
| M4 | Teams: the table, a team's page, create, rename, people, archive, delete with undo | A change here shows on a phone within seconds |
| M5 | Calendars: create, edit, delete, assign, one-off events | A person gets a calendar the moment it is assigned to them |
| M6 | Plan and add-ons in the portal | The limits shown match what the server enforces |

Wire later: `admin.members`, `admin.invites`, `groups.crud`, `calendar.events`, `roles.title-tags`, `roles.permissions`.

---

## 5. Motion: how the app moves

**Principle:** motion explains what just happened (where a screen came from, what you picked up, what finished). It follows Apple's Human Interface Guidelines: springs instead of fixed easing, quick, interruptible, never decorative. Anything that moves has an equivalent without movement.

### Springs (the only timing curves used)

Springs are described by how quick they are and how much they bounce. Build them as native springs (SwiftUI/Core Animation spring, Android spring animation) with these values, or as curves matching the durations.

| Name | Feels like | Settles in | Used for |
|---|---|---|---|
| Smooth | Quick, no bounce | about 330 ms | Screens, sheets, list changes, rows that move, things you drag |
| Smooth, slow | Same, longer | about 430 ms | Big moves that need a moment |
| Snappy | A hint of life | about 240 ms | Taps, toggles, the sliding highlight, message and menu pops |
| Bouncy | Playful | about 640 ms | Rare delight only: answering a call, a finished purchase or install |
| Fade (fast, normal, slow) | Never overshoots | about 150, 230, 330 ms | Colors and opacity: press feedback, banners, content appearing |

### What moves, and how

| Moment | What happens |
|---|---|
| **Press feedback** | Immediate, in the same frame as the touch. Rows get a soft blue highlight. Buttons, chips and icons dim. Big buttons also shrink by 2%. Release springs back. No delay on taps. |
| **Switching tabs** | Instant. No slide, no fade. A selection haptic. |
| **Opening a chat or group** (phone) | The new screen slides in from the right over the list (Smooth). The list underneath moves back 28% and dims. The tab bar slides down and away. Going back reverses it. The screen stays visible until it has finished leaving. |
| **Swipe back** | Start within 28 px of the left edge and drag right. The screen follows the finger one to one and the list moves and brightens with it. Past a third of the width, or a quick flick, goes back; otherwise it springs open again. Touch only, never a mouse. Not available over the top bar or message field so their buttons stay tappable at the very edge. |
| **Other pushed pages** (Account pages, What's new) | The new page slides in from the right and the old one moves back a little. Back reverses it. |
| **Sheets** | Rise from the bottom with a dim behind. Drag down to close: it follows the finger, a small pull springs back, a long pull or flick closes. Pulling past the top resists like rubber. Long sheets (New chat, Add people, Add room, Assign calendar) open half way with their main button in sight; pull up for full height. Escape or tapping outside also closes with the slide. |
| **Photo viewer** | Pinch to zoom up to 5 times, double tap to zoom in around the tap and again to zoom out, drag a zoomed photo within its edges, pull a normal photo up or down to close while the background fades. |
| **Call screen** | Rises from the bottom. Pull it down to tuck it into the green bar; tap the bar to bring it back. The control buttons do not start a drag. |
| **Message long press** | After about 0.45 s the rest of the chat blurs, the message lifts where it is and a card pops in beside it from its corner. |
| **Sending and receiving** | Your message rises from the composer. Theirs slides in softly. Ticks pop when delivered. Messages already on screen when a chat opens do not animate. |
| **Rows** | A chat that moves to the top glides there. A deleted group folds away before the list updates, and glides back on Undo. An archived chat leaves the list and glides back on Undo. Swiping a row follows the finger. |
| **Pull to refresh** | The content follows the finger with a rubber band, a spinner turns with the pull, and past the trigger it refreshes without showing the skeleton. |
| **Filters and segmented controls** | The highlight slides to the chosen option (measured, so it fits any label). |
| **Small touches** | Ticks and success marks draw themselves. A wrong field shakes once. Lists fade in (fast) as they replace their skeleton. The message field grows and shrinks smoothly. Call buttons spring; the Answer button gently breathes while ringing and pops when tapped. Large page titles shrink and a hairline appears as you scroll. |

### The same moments as film strips

![Opening a chat: the conversation slides in from the right while the list moves back and dims, finished in about 330 ms.](https://raw.githubusercontent.com/sherifawad-crtv/team-easy/56f50ced0c049b8a68a75f594c6a78c93bd45e3d/docs/handover/images/21-motion-open-chat.jpg)

![A sheet rising over a dimmed screen.](https://raw.githubusercontent.com/sherifawad-crtv/team-easy/56f50ced0c049b8a68a75f594c6a78c93bd45e3d/docs/handover/images/22-motion-sheet.jpg)

![Swipe back: the screen tracks the finger, the list underneath moves and brightens as it is revealed.](https://raw.githubusercontent.com/sherifawad-crtv/team-easy/56f50ced0c049b8a68a75f594c6a78c93bd45e3d/docs/handover/images/23-motion-swipe-back.jpg)

### Haptics (the tap you feel)

Haptic feedback is part of the product's feel: a small physical tap that matches something you can see, the same kind for the same event, and never on every touch. There are exactly five kinds.

| Kind | Meaning | Feels like | When it fires |
|---|---|---|---|
| **Selection** | Moving between choices | The lightest tick | Switching a tab. Choosing a filter chip (All, Unread, Groups, Direct). Choosing an option in a segmented control. Flipping a switch. Pulling to refresh past the point where it will trigger. Swiping a chat row far enough that the action is ready to run. Opening Archived. Picking people, chats, a team in the Library or a flight's time. Unticking a task |
| **Light** | A small action landed | A single soft tap | Sending a message. Hanging up a call. A long press that opens a chat's actions. A long press that lifts a message into its menu. A swipe on a chat row that runs its action. Sending an invitation. Saving a group's new name. Hiding a flight or changing its time |
| **Success** | Something finished | Two quick taps | Answering a call. A purchase completing. A backup finishing. A pull to refresh finishing. Ticking a task. Starting a flight. Sending something shared from another app. Sending a report. Freeing up storage |
| **Warning** | A confirmed removal | Two firmer taps | Deleting a group, a flight or a message. Blocking someone. Deleting your account |
| **Error** | Something failed | Three taps in a row | A message that failed to send. A payment that failed. Something shared that did not reach every chat. Starting a flight with an answer missing |

**Rules**

- A haptic fires in the same instant as the thing it matches, inside the person's own touch, never on its own and never later.
- Never for scrolling, ordinary taps on buttons and rows, typing, or anything that repeats quickly. If it would fire many times a second, it does not fire.
- One haptic per event. Never two at once, and never one on top of an animation that already has one.
- **Accessibility settings have a Haptics switch.** It is on by default. When it is off, nothing fires.
- Nothing fires when the system's Reduce Motion is on.
- If the device cannot do haptics, nothing happens and nothing breaks. There is no sound or visual stand-in.

**How to build it on each platform**

- **Native iPhone app:** use the system's selection, light impact and notification (success, warning, error) feedback. Map the five kinds one to one.
- **Native Android app:** use the system's tick, light and confirm / reject feedback constants, or short vibrations. Map the five kinds one to one.
- **The web version (the prototype):** Android browsers accept short vibrations (selection about 6 ms, light about 10 ms, success two 12 ms taps, warning two 18 ms taps, error three 26 ms taps). Safari on iPhone does not allow vibration, so the prototype uses an unofficial trick: Safari 17.4 and later answers a hidden switch control being toggled, but only inside a real touch. It works today and may stop working, so the guide's behavior above is the product requirement and the trick is only the way the prototype reaches it.

**Check on real phones:** whether each kind feels distinct from the next, whether any event fires twice, and that turning the Haptics switch off silences everything.

### Reduce Motion

When the system's Reduce Motion is on, every slide and grow becomes a short (about 140 ms) fade, drawing, shaking, breathing and bouncing stop, and sliding highlights just jump. Touch feedback stays: stillness is not silence.

### Rules for any new motion

Use one of the springs above. It must explain something. It must be interruptible (a new touch takes over). It must have a Reduce Motion answer. Gestures must have a visible alternative (sheets close from a tap outside, the viewer has Close, chats have Back).

### Check on real phones

The prototype is tested in an emulator. On real devices check: haptic feel, Safari's and Android's own back gestures against ours (move our edge strip a few pixels in if they compete), blur performance on older phones, and tune the spring numbers by feel.

---

## 6. States: every screen, including the bad moments

A screen is not done until all of these exist. These are the shared patterns.

![Loading: skeleton rows, never a lone spinner | Empty: says what is missing, offers the next step | Error: what happened, Try again | Offline: banner, cached content stays](https://raw.githubusercontent.com/sherifawad-crtv/team-easy/56f50ced0c049b8a68a75f594c6a78c93bd45e3d/docs/handover/images/24-states-chat-list-slow.jpg)

![Message sending: faded with a clock | Message failed: red outline, "Not sent. Tap to retry" | Groups, empty | Calendar, empty](https://raw.githubusercontent.com/sherifawad-crtv/team-easy/56f50ced0c049b8a68a75f594c6a78c93bd45e3d/docs/handover/images/25-states-message-sending.jpg)

**Rules that apply everywhere**

- Errors say what happened in plain words and offer one next step. They never blame the person, and they say "Nothing was changed" when true.
- A failed action keeps what the person typed or picked.
- Offline never shows a blank screen. Cached content stays, and actions queue or fail visibly.
- Tab roots (chat list, Groups, Calendar) show what was last loaded at once and refresh quietly, instead of a loading screen on every visit.
- Long names, long messages, no avatar, emoji and big numbers (99+) must not break a row. Test with a 300-member group, a 5 / 5 / 5 tree, and hundreds of unread.

---

## 7. Overall build order

The parts above fit together in this order. Each phase ends with an exit check that a person can try. Work inside a phase can run in parallel across the three engineers; phases themselves depend on earlier ones. "Gate" means a product answer is needed first.

| Phase | Goal | Parts and sub-phases | Exit check | Gate |
|---|---|---|---|---|
| **0. Foundations** | Decisions and plumbing | Client framework and backend choice; environments and CI; design tokens, icons, type and the shared components in Section 2; one place for business limits; the placeholder-to-real swap list (`WIRING.md`); analytics hook; Apple and Google developer accounts | A blank signed-out screen in the right fonts and colors runs on an iPhone and an Android phone | Framework, backend, vendor names |
| **1. Sign in and shell** | A person can get in | A1, A2, J1 (permission sheet pattern), J2 (offline banner), K1, K2, L1, the four-tab shell, loading / empty / error pattern | Create account, close app, reopen: still signed in. Tabs switch instantly | Email verification (A5) |
| **2. Messaging core** | Chat works in realtime | B1, B2, B4, B5, B6, C1 to C4, C7, K3, L2 | Two phones chat in realtime, a message retries after airplane mode, delete works only in private chats | Who archives and what stays quiet (question 2), email visibility (question 3) |
| **3. Media, search, profile** | Rich chat | B3, B7, C5, C6, H1, H2, J3, K4, K5, L3, L5 | Send a photo, find a message from last week, change the profile photo | Document types, file size |
| **4. Groups and roles** | Teams | D1 to D8, A3, A4, L4, M1 to M4 | A 5 / 5 / 5 tree, invite by link, leave in both ways, delete with 8-second undo, the cap enforced by the server; a team renamed in the portal changes on a phone | Flight rules (question 1), first admin, per-user group limit, member approval |
| **5. Calendar, notifications, data** | Daily life | E1 to E3, F1 to F4, H3, H4, M5 | A calendar assigned to a person appears; a push opens the right chat; an unopened file disappears on its day | None |
| **6. Calls** | Voice and video | G1 to G5 | Group call of five, daily hour holds, incoming call rings with the app closed | Vendor SDK details |
| **7. Money and distribution** | Paid plans and the stores | I1 to I4, J4 to J6, K6, M6 | A purchase raises a limit and removes ads; a join link works from a phone without the app | Ad placement wording |
| **8. Hardening and launch** | Ready for real people | Content filtering and the moderation team (store rule), load test (NFR-02), real-device motion and haptics tuning, accessibility pass, security review, store review (moderation and report-abuse is expected for user content), notifications live at launch (NFR-03) | The launch checklist below passes | Load numbers, moderation scope |

**Launch checklist:** every screen matches this guide in all its states; all limits are enforced by the server and read from configuration; Reduce Motion works; the app is usable offline-to-online; permissions are explained before the system asks; push works from a closed app; load numbers agreed in Phase 0 are met; store listings, privacy text and account deletion are in place.

---

## 8. Open questions for product

None of these change the agreed scope. Each needs an answer before the phase that depends on it.

The first three are **built on assumptions that are not confirmed**. The prototype shows how it could work; do not treat it as decided. Already decided: anyone can start a flight and only its people see it; archived 1-to-1 chats are deleted after 90 days without a new message.

| # | Question | Affects | Needed by |
|---|---|---|---|
| 1 | **Flights (GRP-03, GRP-04).** Who can start and see one is decided. Built as: everyone in it ticks tasks, whoever started it or an admin runs it, it lasts from 24 hours to 180 days, and it does not count toward 300 or 5 / 5 / 5. Is that right, and should people see the word "Flight"? | D6, D7 | Phase 4 |
| 2 | **Archived 1-to-1 chats (GRP-11, DAT-04).** The 90 days are decided. Built as: each person archives for themselves, only 1-to-1 chats, and the chat stays quiet when a message arrives. Is that right? | B6 | Phase 2 |
| 3 | **Email addresses (DEV-03).** Built as: people in the same organization see each other's email. Is that wanted, or should it have a Privacy setting like the phone number? | C7, D8 | Phase 2 |
| 4 | Title tags (ROL-04): who assigns, free text or fixed list, where shown, any permissions | D3 | Phase 4 |
| 5 | Moderators were removed: confirm only admin and member exist | All roles | Phase 4 |
| 6 | Per-user group limit (assumed 12) | D2 | Phase 4 |
| 7 | Is 5 / 5 / 5 per parent or per level in total (assumed per parent) | D2 | Phase 4 |
| 8 | Where exactly ads appear (assumed: free plan, personal chats, one row plus one banner) | I2 | Phase 7 |
| 9 | Who can invite whom, and do member invites need approval (assumed: no) | D3 | Phase 4 |
| 10 | Load numbers: concurrent users, messages per second, launch scale | Phase 8 | Phase 0 |
| 11 | Email verification, and the exact password rules | A2, A5 | Phase 1 |
| 12 | File types and size (assumed 25 MB, images and documents), read receipts and typing indicators | C5 | Phase 3 |
| 13 | Moderation and report abuse (app stores expect it) | Store review | Phase 7 |
| 14 | The exact call vendor name and SDK | G | Phase 6 |
| 15 | Retention of archived groups (assumed 90 days) and the undo window (assumed 8 seconds) | D5, H3 | Phase 4 |
| 16 | Which "other essential details" the profile holds besides the job title | H1 | Phase 3 |
| 17 | Existing users accepting an organization invite | A3 | Phase 4 |
| 18 | Content filtering before posting (Apple requires it): what is screened, with which tools, and who answers reports within 24 hours | K3, store review | Phase 2 |
| 19 | Minimum age (built as 16) and the answers to the store age-rating questions | K1 | Phase 1 |
| 20 | When an account is deleted: what happens to messages in groups and to an organization's groups, and which records the law makes us keep | K2 | Phase 1 |
| 21 | Counsel-approved terms, privacy policy and community guidelines to replace the draft text | K1 | Phase 1 |
| 22 | The real support email, help center and web deletion page addresses, and who owns the deletion page | K1, K2 | Phase 1 |
| 23 | Whether personalized ads and tracking are used at all (if not, the tracking explanation and iPhone prompt can be dropped) | K4, I2 | Phase 3 |
| 24 | What the ID number is for, what kind of ID it is, and the legal basis for collecting it (or remove the field) | L3, store privacy answers | Phase 1 |
| 25 | What other tools belong in the Tools tab, and whether the Library should stay limited to group files (MED-04) | L1, L5 | Phase 3 |
| 26 | How "away" is decided (idle time?) and whether last seen is kept after sign out | L2 | Phase 2 |
| 27 | Admin portal: who the first admin is, whether there can be several, whether changes are logged, whether a member must confirm a changed email, and whether many people can be imported at once | M1, M2 | Phase 4 |

---

## 9. Acceptance checklist (use for every phase)

For each screen in the phase, check against the screenshots:

- [ ] Looks the same at 360, 390 and 440 px wide, with and without the iPhone notch and home bar.
- [ ] Has loading, empty, error, offline and success states, and for messaging sending and failed.
- [ ] Uses only the colors, type sizes, spacing, radii and icons in Section 2.
- [ ] Portal pages: work at 1280 px wide and up, with the keyboard alone, and stay readable on a phone.
- [ ] Every control has an accessible name and a 48 px touch target. Contrast meets AA.
- [ ] Every gesture has a visible alternative.
- [ ] Haptics fire only where Section 5 lists them, once each, and the Accessibility switch and Reduce Motion silence them.
- [ ] Motion uses only the springs in Section 5, and Reduce Motion replaces slides with a quick fade.
- [ ] Every business limit is enforced by the server and read from configuration, never typed into a screen.
- [ ] Copy is specific and calm (no "Welcome back!", no blame in errors).
- [ ] Long names, long messages, emoji, 99+ badges and 300-person groups do not break layout.
- [ ] The matching placeholder is replaced by the real service and its row in `WIRING.md` is marked done.
