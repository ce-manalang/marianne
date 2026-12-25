# Requirements: v1.0 Daily Habits & Journal

Rewritten 2026-12-21. The earlier Basecamp-clone requirements (projects, message board, docs, generic check-ins) were replaced by what my workflow actually uses. See PROJECT.md for the workflow.

## Active Requirements

### Reset & Setup

- [ ] **SETUP-01**: The old code is tagged `legacy/time-log-mockup`, and the tag is pushed before anything is removed
- [ ] **SETUP-02**: The repo contains only the new Next.js app (TypeScript, Tailwind, ESLint, pinned dependency versions) plus `.planning/`
- [ ] **SETUP-03**: The shadcn/ui setup matches sylvia's style (neutral base, CSS variables, lucide icons)
- [ ] **SETUP-04**: Tests run with Jest + Testing Library, with at least one passing test
- [ ] **SETUP-05**: GitHub Actions runs lint, typecheck, test and build on every PR and every push to `main`
- [ ] **SETUP-06**: `.env*` is git-ignored except `.env.example`, which lists every variable with placeholder values
- [ ] **SETUP-07**: The app is deployed to Vercel from `main`

### Auth

- [ ] **AUTH-01**: I can sign in with a magic link sent to my email, or with the code in that email (needed in the installed iPhone app)
- [ ] **AUTH-02**: Signed-out visitors are redirected to `/login`, and no app data is visible without a session
- [ ] **AUTH-03**: The session persists across reloads and is refreshed by `proxy.ts` (`@supabase/ssr`)
- [ ] **AUTH-04**: Only my email can sign in (`ALLOWED_EMAILS` allow-list, plus sign-ups turned off in Supabase)

### Security

- [ ] **SEC-01**: Every table has RLS enabled, with policies limited to `owner_id = auth.uid()`
- [ ] **SEC-02**: Storage buckets are private, and access is limited to the owner's paths
- [ ] **SEC-03**: A test or SQL check proves that a different user can't read or write my rows

### Settings & Habits

- [ ] **SET-01**: Settings hold my timezone (default `Asia/Manila`) and my journal-reminder time
- [ ] **HAB-01**: I can create a habit with a name, a prompt question, the days of the week it runs, and a time of day
- [ ] **HAB-02**: I can edit, reorder and delete habits
- [ ] **HAB-03**: I can pause and resume a habit. Paused habits don't appear on new days and send no notifications
- [ ] **HAB-04**: Schedule logic (due on date D, and when in UTC) is pure, unit-tested, and correct across midnight in my timezone
- [ ] **HAB-05**: My current 11 habits can be created in one step (seed): gallery, dsu, pray, bp, acfiles cleanup, savings update, basket, tokyo, read, draw, zine

### Daily Page

- [ ] **DAY-01**: Today's page is created automatically, the first time it's opened or by the scheduled job, whichever comes first
- [ ] **DAY-02**: Each page is titled with its day of the year and date, e.g. "day 355 – dec 21"
- [ ] **DAY-03**: Today's items follow habit changes, without dropping anything answered. Once a day has passed, habit changes don't rewrite it
- [ ] **DAY-04**: Answering a habit item saves the text and checks it off. I can un-check it and edit the answer later
- [ ] **DAY-05**: I can add one-off to-dos to a day, check them off, and move an unfinished one to the next day
- [ ] **DAY-06**: I can go to the previous day, the next day, and back to today

### Journal

- [ ] **JRNL-01**: Each day has one journal entry (Markdown text to start with)
- [ ] **JRNL-02**: The journal entry autosaves while I type
- [ ] **JRNL-03**: Past journal entries stay editable

### Mobile

- [ ] **PWA-01**: The app installs to the iOS and Android home screen (manifest, icons, standalone display, service worker)
- [ ] **PWA-02**: Every screen is usable at 375px wide

### Push Notifications

- [ ] **PUSH-01**: I can turn notifications on and off from the installed app. Each device's subscription is stored in `push_subscriptions`
- [ ] **PUSH-02**: Each active habit sends one push at its scheduled time (±5 minutes) on the days it runs
- [ ] **PUSH-03**: No habit is notified twice for the same day, even if the job is retried (recorded per day item)
- [ ] **PUSH-04**: Tapping a notification opens that day's page at that habit's answer box
- [ ] **PUSH-05**: Expired or rejected subscriptions are removed automatically

### Reminders & Scheduler

- [ ] **NOTIF-01**: pg_cron runs every 5 minutes and calls a secret-protected endpoint that sends whatever is due
- [ ] **NOTIF-02**: If no push subscription works, the habit prompt is sent by email (Resend)
- [ ] **NOTIF-03**: If the day's journal is still empty at my reminder time, I get one reminder. None if it's written
- [ ] **NOTIF-04**: (Optional) A habit can remind me again if it's still unanswered after a chosen number of hours

### History & Search

- [ ] **HIST-01**: A year view shows every day as done, partly done or missed, linking to its page
- [ ] **HIST-02**: Each habit has a timeline of all its answers, newest first
- [ ] **HIST-03**: Each habit shows its current streak and completion rate
- [ ] **SRCH-01**: Search covers habit answers, journal entries and one-off to-dos (Postgres full-text)

### Photos

- [ ] **PHOTO-01**: I can attach photos to a day from my phone
- [ ] **PHOTO-02**: Photos are resized on the device before upload (long edge ≤ 2048px) to stay inside the free 1 GB of Storage
- [ ] **PHOTO-03**: The gallery habit's answer box shows yesterday's journal entry and photos
- [ ] **PHOTO-04**: Settings show Storage used out of the 1 GB limit

### Backups & Export

- [ ] **BAK-01**: A nightly GitHub Action dumps the database, encrypts it with `age`, and stores it privately, keeping about 30 daily and 12 monthly copies
- [ ] **BAK-02**: Photos in Storage are backed up too
- [ ] **BAK-03**: "Export everything" downloads a zip of JSON plus one Markdown file per day
- [ ] **BAK-04**: A restore has been tested once into a local Supabase

### Basecamp Import (optional)

- [ ] **IMP-01**: A script saves my 2026 project from the Basecamp API as JSON files (kept as a backup)
- [ ] **IMP-02**: An import turns those files into days, journal entries, habit items with done state, and answers, keeping the original dates
- [ ] **IMP-03**: The import can be re-run safely without creating duplicates (idempotent by Basecamp ID)
- [ ] **IMP-04**: Spot check: 5 random days match Basecamp

## Future Requirements

- Rich text editor (TipTap) for the journal, replacing Markdown
- Docs or long-form notes outside a day
- Habit fields with a fixed format (e.g. an amount for "savings update") and simple charts
- Backlog lists for tokyo, read, draw and zine, linked to their habits
- Offline support
- Dark mode

## Out of Scope

- Multiple users, sharing or invites. It's just me
- Projects, message board comments, Campfire chat, Hill Charts, card tables, schedule
- Native apps. The PWA is enough
- Basecamp branding or a look-alike design

## Traceability

| REQ-ID | Phase | Status |
|--------|-------|--------|
| SETUP-01..07 | Phase 1 | In progress (code done locally) |
| AUTH-01..04 | Phase 1 | In progress (code done locally) |
| SET-01, HAB-01..05 | Phase 2 | Code complete, not yet live |
| SEC-01, SEC-03 | Phase 2 (and every later phase that adds tables) | Tested for settings and habits |
| SEC-02 | Phase 6 | Pending |
| DAY-01..06, JRNL-01..03, PWA-01..02 | Phase 3 | Code complete, not yet live |
| PUSH-01..05, NOTIF-01..04 | Phase 4 | Pending |
| HIST-01..03, SRCH-01 | Phase 5 | Pending |
| PHOTO-01..04 | Phase 6 | Pending |
| BAK-01..04 | Phase 7 | Pending |
| IMP-01..04 | Phase 8 | Pending |
