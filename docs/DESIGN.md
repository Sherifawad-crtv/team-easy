# DESIGN

Owner: the product designer. This is the source of truth for how TeamEasy looks and behaves. Claude Code reads it before any UI work.

Sections marked **[TO DEFINE]** are the designer's decisions; Claude Code must not invent them. Until defined, ask.

## 1. Principles

**[TO DEFINE]** 3-5 principles for TeamEasy (for example: speed over decoration, clarity in dense chat lists, calm under heavy use). Each principle gets one line on what it means for a screen.

## 2. Where design lives in code

- Tokens: `src/styles/tokens.css` (CSS variables, light theme only). Components: `src/design/`. Layout and component styles: `src/styles/`.
- Screens and feature widgets: `src/features/<area>/`.
- Screens use tokens and design components only. No raw colors, sizes, radii or text styles.
- A new component goes into `src/design` first, then into screens.

## 3. Design language: WhatsApp layout on our design system

Decided 2026-10-28 by the designer. The layout and behavior of a messaging app people already know (WhatsApp), built from our own tokens and components (Material 3 Expressive tonal colors, shapes and spring motion, brand palette, Poppins, T logo). Brand blue stands where WhatsApp uses green, so it reads as ours. Light theme only.

| Area | What we do |
|---|---|
| Chat list | Flat, full-width rows with no cards or dividers. 56px circle avatars (groups are circles too), name, one-line preview, time at the right (brand blue when unread), unread count badge. Delivery ticks before the preview when my message was last. Sub-group rows show "in <parent>" |
| Top of the chat list | No app name. One row: search as a pill and a round new-chat button. Filter chips as pills below it |
| Phone navigation | The iOS-style floating glass pill with four tabs: Chats, Groups, Tools, Account. Centered and set low, close to the bottom edge; lists scroll under it. No floating action button. Only screens that exist are listed. Focused pages (a chat, group info, Invite people) hide it |
| Desktop (1024+) | Like WhatsApp Web: narrow rail, chat list column (same search and new-chat row), conversation filling the rest. Hairlines, no floating containers |
| Conversation | Patterned wallpaper in a brand tint. White header with avatar, name and status. Day pills in capitals |
| Bubbles | Incoming white, outgoing light brand blue. Small tail on the first bubble of a run. Time and double-tick inside the bubble, bottom right. Group sender names in a color per person. A failed message shows a red outline and "Not sent. Tap to retry" |
| Composer | White pill field over the wallpaper and a round send button |
| Motion | Spring curves from Material 3 Expressive, off for reduced motion. Buttons squarer while pressed |

What is deliberately not here: voice and video call buttons, camera, attachments, emoji, voice notes, status/updates and communities tabs. Those features are not built, and we do not draw stubs.

Tokens: `src/styles/tokens.css`. Color: primary `#1F62A3`, accent `#2BACE2`, navy text `#0D142E`, highlight `#F6F3DD`; container, surface, wallpaper and status colors are derived or proposed. Typeface: Poppins.

Limits: written from familiarity with WhatsApp's public UI. Exact WhatsApp pixel values are not copied and are not a goal.

## 3b. Platform standard

- Touch targets 48px (iOS 44pt minimum). Large flexible app bar that condenses on scroll. Back chevron on pushed screens. Bottom sheets for actions.
- Fluid layout checked at 360 to 440px, real layout swap at 1024px: navigation rail, list and conversation in two containers.
- Only screens that exist appear in navigation.
- Icons: only the Solar icon set (480 Design, CC BY 4.0, `@solar-icons/react`, Linear style). Every icon is exported from `src/design/icons.tsx` under an `Icon…` name; to change one, change it there. Do not draw icons by hand. Credit: icons by 480 Design (Solar), CC BY 4.0.
- Home screen icon: opaque 180x180 PNG at `/apple-touch-icon.png`. After changing it, clear Safari website data before re-adding.

## 4. Components to build (checklist)

Foundations: button (primary, secondary, tertiary, destructive, loading, disabled) · text field · search field · avatar (with presence, group, fallback initials) · badge/unread count · chip/tag · title tag (ROL-04) · divider · list tile · empty state · error state with retry · skeleton loader · snackbar with undo (GRP-10) · dialog · bottom sheet · tab bar · app bar.

Messaging: chat list item · message bubble (text, image, system) with states (sending, sent, failed, deleted) · composer · image viewer · date separator · typing/presence indicator · media library grid.

Groups: group tree item with nesting up to three levels (GRP-02) · member list item with role/tag · member counter vs cap (admin, §16) · join-link share sheet · flight card (GRP-03/04, once defined).

Calls: incoming call screen · in-call screen (audio, video, up to 5 participants) · daily-cap reached state (CLL-05).

Other: permission rationale prompt (NFR-04) · ad slot (MON-01/02) · in-app banner (NTF-01) · calendar views (CAL-01) · account switcher (ACC-07) · download-setting selector (MED-05).

## 5. Screen state matrix

Every screen ships these states. A screen is not done until all apply:

`loading` · `empty` · `error` (with retry) · `offline` · `success` · plus for messaging `sending` · `failed`.

Mocks provide each state through the debug scenario switch (`normal`, `empty`, `error`, `slow`, `offline`).

## 6. Flows and UX patterns

Flows are specified per area in `docs/PRD.md` (IDs). Record design decisions per flow here as they are made.

| Area | Decisions | Status |
|---|---|---|
| Onboarding and signup (ACC-01..04) | Welcome screen with three paths: Create account, Sign in, "I have an organization invite". Sign-in is email + password with Forgot password. Signup asks name, email, password, optional photo, optional job title, and an optional invite code (collapsed behind "I have an organization invite"). Invite link `/invite/<token>` shows the organization and who invited the user, then continues to signup with the organization attached. Invalid, expired and offline invites each have their own state. **Assumed:** password rules (8+, letter and number), job title is optional and feeds the title tag (ROL-04), a signed-in user opening an invite link is sent home, existing users cannot accept an invite yet. | Built on mocks, awaiting review |
| Account switching (ACC-07) | Placeholder on the signed-in screen: "Chat as" with Myself / organization name. Final placement is open. | Placeholder |
| Group tree and navigation (GRP-01, 02, 05, 08) | A **Groups** tab. Tapping a group goes straight to its chat; group info (members, sub-groups, invite link, mute, admin tools) opens from the top bar of the chat, like WhatsApp, and Back returns to the chat. An archived group has no chat in the list, so it opens its info. A nested tree you open level by level. Unread badges, an Archived section, "You're in 8 of 12 groups" line. A group page shows its chat button, invite link, sub-groups, members and, for admins, the member limit meter (counted across the main group and its sub-groups). A parent that is full disables Add and says why. Admins create groups and sub-groups; the round plus button creates a main group. **Assumed:** 5/5/5 is per parent, archived groups do not count toward it, per-user limit 12, only admins create groups. | Built on mocks |
| Delete with undo (GRP-09, 10, 11) | Admin only. A confirm sheet says what goes with it, then a bar at the bottom reads "deleted" with Undo and a countdown for the undo window (8 seconds assumed, a database value in production). Archive is separate, reversible, and sends the group and its sub-groups to Archived. | Built on mocks, awaiting review |
| Leave group options (ROL-05, 06) | Sheet with two choices: leave and keep it in my list (read only, composer replaced by a note, no new messages) or leave and delete it for me. | Built on mocks, awaiting review |
| Invites, blocking and title tags (ROL-01..04) | Admins add people from a searchable checklist (stops at the member cap with a clear message) or share a link; members can share the link too. A join link opens a page showing the group, its path and who invited; signed-out people sign in or sign up and return to it. Admins block or unblock from the member menu (blocked people stay listed with a Blocked tag). Title tags are short free text set by an admin, shown in member lists and next to the sender's name in group chats. **Assumed:** no approval for member invites, block means cannot post or receive, tags carry no permissions. | Built on mocks, awaiting review |
| Chat list and conversation (CHT-01..05) | **Chat list:** filter chips (All, Unread, Groups, Direct) and a pinned announcements card. **Conversation:** time and ticks inside every bubble. Day separators, sent and received bubbles, sending and failed states with retry, delete own message in private chats only (long-press or right-click), new chat by searching members. **Assumed:** the announcements chat allows posting; search from the list covers chats, message text and document names (SRC-02..04). | Built on mocks |
| Attachments (MED-01..03) | Attach button opens a sheet: choose, then preview with optional caption, then send. Images show as thumbnails (caption-less ones fill the bubble); documents show as a row with icon, name, size and Open. Tap an image for the full-screen viewer. Files over the size limit are refused with a plain message. Failed sends keep the file and offer retry. **Assumed:** 25 MB limit, documents allowed. | Built on mocks, awaiting review |
| Download setting (MED-05, DAT-03) | Account: Always / Wi-Fi only (default) / Never. On mobile data with Wi-Fi only, received files show a tap-to-download tile with size; opened files stay cached on the device. Expired files show a short note. The review tools can switch connection type. | Built on mocks, awaiting review |
| Search (SRC-02..04) | One search field on the chat list. Results grouped: Chats, Messages, Documents, with matched words highlighted. Filter chips: date (any, today, week, month), chat, type (all, images, documents). Tapping a message opens the chat and highlights it. | Built on mocks, awaiting review |
| Profile edit (PRF-01) | Account, Edit profile: name, email, job title, photo (choose or remove). Save is disabled until something changes; success banner; email already in use shows an inline error. **Assumed:** job title is the only extra detail. | Built on mocks, awaiting review |
| Calendar (CAL-01, 02) | A page under the Tools tab (Tools, Calendar, with a Back arrow; the old /calendar address redirects): month grid with coloured dots, the events of the picked day below, tap for details. Chips show or hide each calendar. People see only calendars assigned to them; admins see all, with a "not yours" tag, and a pencil button opens the list where they choose who has each calendar. **Assumed:** weeks start on Monday, events are managed outside the app, no personal events yet. | Built on mocks, awaiting review |
| Notifications (NTF-01..03) | A notice under the search field on the chat list (dismissible, opens a page). Account, What's new lists releases, updates and offers. Account, Notifications: switches for direct messages, group chats, updates and offers; the system permission is asked only after our own explanation sheet; a group page has Mute notifications. A push shows as a banner at the top, and a tap opens the chat or the page; it stays quiet for the chat you are in. | Built on mocks, awaiting review |
| Data and storage (DAT-01, 02, 04) | Account, Data and storage: plain rules for deleting unopened files (6 or 15 days) and archived groups (90 days assumed), a list of files about to be deleted (tap to jump to them), Back up now, and a 6-digit code to move chats to a new phone. Inside chats an unopened file shows "Deleted in N days unless you open it" when 3 days or fewer are left. Archived groups show their deletion date. | Built on mocks, awaiting review |
| Calls (CLL-01..05) | Phone and video buttons in the header of every chat except announcements and groups you left. First call asks for the microphone (and camera for video) with our own sheet. The call screen is brand blue with a minimize arrow, the name and a timer; 1-to-1 shows one large person (video adds a small self view), groups show a grid of up to 5 with the current speaker ringed and people who have not answered dimmed. Controls: mute, camera, speaker, end. Minimizing leaves a green bar at the top to return. An incoming call fills the screen with Answer and Decline. When a call ends a sheet shows how long it was, with Call again and, if nobody answered, Send a message. Account, Calls shows today's calling time against 1 hour and recent calls with a call-back button. Warnings at 5 minutes and under 1 minute left; at zero the call ends and says why. **Assumed:** warn at 5 and 1 minute, group calls start with you and ring up to 4 people (online first), calls are not placed in announcement chats. | Built as a simulation, awaiting review |
| Ads (MON-01, 02) | Free plan only, in personal chats only. A pale yellow sponsored row sits after the third chat in the list, and a slim banner sits under the header of a chat. Both carry an Ad tag and an info button that explains why you see it, links to add-ons and can hide it. Organization chats and paid plans show none. **Assumed:** this reading of MON-02, one ad at a time, hiding lasts for the visit. | Built on mocks, awaiting review |
| Plan and add-ons (MON-03, 04) | Account, Plan and add-ons: the limits you have now, your add-ons with their renewal date and Cancel (runs to the end of the month paid for, nothing deleted), Restore purchases. Buying: choose an add-on, confirm with the price and renewal terms, then a clear success or failed-payment screen with Try again. Where you hit a limit (sub-groups full, main groups full, member cap) a button offers the matching add-on. Members see the same screens but cannot buy. Prices are shown exactly as the store gives them and are examples for now. **Assumed:** three monthly add-ons (100 members, 3 main groups, 5 sub-groups), admins buy, any paid add-on removes ads. | Built on mocks, awaiting review |
| Admin console (ACC-05, ROL-01, GRP-05, 08, 09, CAL-02) | A desktop-first area at `/admin` with its own sidebar (Overview, Members, Invites, Teams, Calendars, Plan and add-ons) and Back to the app. The sidebar uses the deep-blue header gradient, tables and cards are white on the light-blue page. Tables always fit from 1280 px wide; actions stay pinned to the right edge if a table is ever wider. Teams rows show Archive (or Bring back) and Delete as icons with tooltips. Plan and add-ons opens inside the console (`/admin/plan`), same content as the phone page. Pages are tables with search and a primary action top right; creating, assigning and confirming use the same sheets as the app, centered on desktop. Overview shows people, main groups against the limit, open invites, calendars, the member cap, and what needs attention (groups nearly full, people who have not signed in). Members: add by email, title tag, remove. Invites: open link or one person, 7 or 30 days, copy, revoke; the same codes work on the invite page. Teams: every group with a member counter on main groups, add sub-group, archive, delete with undo. Calendars: create, assign people, one-off events. Members see Admins only. **Assumed:** weeks and cap rules as in the app, no roles beyond admin and member. | Built on mocks, awaiting review |
| Settings home | Account tab: your profile card (tap to edit), "Chat as" for organization members, then grouped rows with a round icon, title and one line: Your account, Privacy, Chats, Notifications, Storage and data, Calls, Accessibility; then Plan and add-ons, Invite a friend, Add to home screen; then Help and What's new; Sign out and the version at the bottom. Like WhatsApp and iPhone settings. | Built on mocks |
| Your account and deleting it (ACC-08) | Email, Change password (current password asked again), Request your data (a copy by email within 7 days), Delete account. Delete is its own page: what happens, a warning if add-ons are active (deleting does not cancel them), the password again, a destructive button, and a web address for people without the app. Afterwards the welcome screen says it worked. Required by both stores. | Built on mocks |
| Privacy | Who can see online status, profile photo and job title (Everyone, My contacts, Nobody), who can add you to groups, Blocked contacts, App permissions, then Ads and data: Personalized ads and Share usage data, both off until turned on. Turning on personalized ads shows our explanation before the system's tracking question. | Built on mocks |
| Reporting and blocking | Long press a message from someone else, Report. Contact info has Block and Report; a group's info has Report group. A report asks for a reason, optional details, optional block, says it is private and reviewed within 24 hours. A blocked chat replaces the composer with "You blocked X. Unblock to send messages or call" and the call buttons stop. Required by both stores for user-generated content. | Built on mocks |
| Legal pages | Terms, Privacy Policy, Community guidelines and Open-source licenses (credits Poppins and the Solar icons). Open without an account; linked from sign up ("you agree... at least 16 years old"), the welcome screen, Help, Privacy and the add-on confirm step. The text is a draft for counsel to replace. | Built on mocks |
| Storage and data, Chats, Accessibility, Help | Storage and data: media auto-download, less data for calls, Manage storage (per chat, Free up), backup and deletion rules. Chats: photo upload quality, backup. Accessibility: message text size with a preview, haptics, reduce motion follows the phone. Help: help center, contact us, legal pages, version. | Built on mocks |
| Tools | The Tools tab is a page of everyday extras, one row each with an icon and a line: Calendar. New tools get a row here; nothing is listed until it exists. | Built on mocks |
| Invite people | Account, Invite a friend (not in Tools). A card with a QR code ("Scan to join", scannable and checked by decoding it), the link in a box with Copy link, a line saying to use a group's own link to add someone to a group, and a **Send invitation** button fixed at the bottom that opens the phone's share sheet. With no share sheet it opens a sheet with Message, Email and Copy link. Loading, error with Try again; the button is off until the link is ready. The tab bar is hidden so the button sits at the very bottom. | Built on mocks |
| Online, away and offline, and last seen | A green dot on photos for online and an amber one for away. A small tag (Online, Away, Offline) in people lists, group members and contact info. Under a person's name in a chat: Online, Away, or Last seen today at 3:40 PM / yesterday / on 12 Nov (a shorter wording in the chat header so it fits). Privacy, Last seen and online decides who sees yours. Like WhatsApp it goes both ways: people who keep theirs private show nothing, and if you hide yours you see nobody's. Chat list rows keep the dot only. | Built on mocks |
| Phone number and ID number (optional) | Both optional. At sign up they sit behind "Add phone number or ID number (optional)"; in Edit profile they are always there; Your account shows the phone number. Phone: with country code, 7 to 15 digits; Privacy decides who sees it (default My contacts), and a shared number appears in contact info as a row that dials. ID number: 4 to 24 letters, numbers or dashes, kept private, never shown to anyone else. Clear a field to remove it. | Built on mocks |
| Add to home screen | A card under the notice on the chat list on phones, and Account, Add to home screen. Android gets one button; iPhone gets one line (Share, then Add to Home Screen, no step list); people inside another app get a link to copy and open in their browser. Closing the card hides it for a week. Nothing shows once installed. | Built, awaiting review on real phones |
| Motion between screens | List and detail slide over each other on phones, with a swipe-from-the-left-edge back gesture that follows the finger. Other pages slide in and out through the browser's view transition. Tabs switch instantly. Large titles shrink on scroll. Reduce Motion fades instead. See `docs/MOTION_PLAN.md`. | Built, needs a real-phone check |
| Sheets and layers you drag | Sheets close by dragging down and the long ones have a half and a full height. The picture viewer pinches, double-taps and closes by pulling. The call screen tucks into the green bar when pulled down. See `docs/MOTION_PLAN.md`. | Built, needs a real-phone check |
| Chat row actions, message menu, pull to refresh, moving rows | Mark as unread and Mute from a long press or right click on a chat row (swipe on touch screens). A long press on a message lifts it into a blurred menu with Copy and, where allowed, Delete or Try again. Pull a list down to refresh it. New and moved rows glide; your sent message rises from the composer. See `docs/MOTION_PLAN.md`. | Built, needs a real-phone check |
| Small touches | Filters and segmented controls have a highlight that slides; ticks and success marks draw; a wrong field shakes; lists fade in after loading; the message field grows smoothly; call buttons spring and Answer pops. See `docs/MOTION_PLAN.md`. | Built, needs a real-phone check |
| Permission prompts (NFR-04) | Before the system asks, an own sheet explains why photos are needed. Allow continues to the system request; Not now returns. If denied, the same place shows how to turn it on in settings. Review tools can simulate Ask first / Denied. | Built on mocks, awaiting review |
| Archived chats (GRP-11) | Swipe a 1-to-1 chat left (Mute, Archive), or long press it, or use contact info. A bar offers Undo. An Archived row above the chats opens them in the same place with a back button; each row says when it is deleted. | Built on mocks |
| Flights (GRP-03, 04) | Groups tab switches between Groups and Flights. A flight page shows the tasks with a progress bar first, then when it hides, then the people. Ticks show at once and go back if they fail. Starting one is a full page with the button fixed at the bottom. | Built on mocks |
| Library (MED-04) | In Tools and from group info. Photos or documents, filtered by team, grouped by month. The viewer and each document lead back to the message. Follows the download setting. | Built on mocks |
| Contacts (DEV-02) | New chat switches between People here and My contacts. Our explanation comes before the system question; a no shows where to change it. | Built on mocks |
| Shared into the app (DEV-04) | Preview, message, choose up to 5 chats, send. If one fails, it says which got it and tries only the rest. Signed out: sign in first, then come back. | Built, needs a real Android check |
| Buttons on long sheets | A sheet with a half and a full height keeps its main button at the bottom of the visible part (`.sheet__cta`). | Built |
| Ads placement (MON-02) | **[TO DEFINE]** | |

## 7. Accessibility and platform

- Touch targets at least 44×44 pt (iOS) / 48×48 dp (Android).
- Text contrast meets WCAG AA. Support dynamic type and bold text.
- Every interactive element has a semantic label.
- Respect reduce-motion.
- **Localization / RTL:** English only for now (Arabic not a target yet). Still prefer directional widgets (`start`/`end`, `EdgeInsetsDirectional`) so RTL stays cheap later.

## 8. Avoid the generic AI look

Claude Code defaults to a recognizable template look. Do not:
- Use default Material blue, purple gradients, or glassmorphism unless the tokens say so.
- Center everything, stack identical rounded cards, or add decorative icons to every row.
- Use placeholder-looking copy ("Lorem ipsum", "Welcome back!").
- Add motion that does not explain something.

Do:
- Use tokens strictly and let density follow the content (chat is dense; settings are calm).
- Write real, specific microcopy.
- Design the hard states (empty, failed, offline) as carefully as the happy path.

## 9. Mock data quality

Mock data is part of the design. Use varied names and lengths, very long names and messages, missing avatars, emoji, links, large groups (300 members), deep hierarchy (5/5/5), unread counts in the hundreds, and (if confirmed) Arabic and English mixed.

## 7. Motion durations (motion style B)

One spring per job. Use these names, not new numbers. Values are the starting point; the Motion lab in the review tools tunes them on a phone.

| Spring | Response, damping | Settles in | Used for |
|---|---|---|---|
| Smooth | 0.26, 1.00 | about 330 ms | Screens, sheets, list and detail slides, rows that move, large moves of dragged things |
| Smooth, slow | 0.34, 1.00 | about 430 ms | Large moves that need a little longer |
| Snappy | 0.20, 0.85 | about 240 ms | Taps, toggles, the sliding highlight, message and menu pops |
| Bouncy | 0.42, 0.60 | about 640 ms | Rare delight only: answering a call, a purchase or install finished |
| Fade, fast | 0.12, 1.00 | about 150 ms | Colour and opacity changes on press |
| Fade | 0.18, 1.00 | about 230 ms | Banners, content fading in |
| Fade, slow | 0.26, 1.00 | about 330 ms | Large fades (lists and tables use the fast fade) |

Rules: move only transform and opacity; every gesture follows the finger and hands its speed on; every animation can be interrupted; with Reduce Motion on, movement becomes a 140 ms fade (a test reads the stylesheets and fails if a new moving animation has no answer for it); every gesture has a visible alternative. See `docs/MOTION_PLAN.md`.


## Color theme (2026-12)
Deep-blue gradient headers (`--header-bg`) with white text and icons on every top bar, light-blue page ground (`--page-bg`), bright blue primary, red (`--unread`) count badges and dot for unread chats (muted chats stay grey). Palette follows the designer's reference image. All values live in `src/styles/tokens.css`; screens never use raw colors.

### Header
Every screen uses one header: 68px under the status bar (8 above, 48 content, 12 below), rounded bottom, 16px to the first thing on the page (`--header-h`, `--header-gap`). It stays in place while the page scrolls, and in Chats also during pull to refresh. The blue runs behind the phone's clock; screens without a header (sign in, welcome) get a blue strip there. A chat keeps a flat bottom edge. A minimized call bar pushes the header down and never covers its buttons.
