# Roadmap: marianne

## Milestones

- **v1.0 Daily Habits & Journal**: Phases 1-8 (planning). Rewritten 2026-12-21 around my actual Basecamp workflow (see PROJECT.md).
  - **Cutover:** Phases 1–4 are the minimum needed to stop using Basecamp. Aim: start 2027 (day 1) in marianne.
  - **Fallback:** if Phase 4 isn't done by 2027-01-01, pay one month at $25 and keep Basecamp's check-ins running alongside.
  - **Cancel Basecamp only when** marianne has handled about 2 weeks of real days and the final Basecamp export is downloaded and verified.
  - Phases 5–8 can land after cutover.

## Phases

### Phase 1: Reset & Scaffold
**Goal**: The repo is a clean, deployed Next.js + Supabase app that I can sign in to
**Depends on**: Nothing
**Requirements**: SETUP-01..07, AUTH-01..04
**Success Criteria** (what must be TRUE):
  1. `git tag -l legacy/time-log-mockup` exists locally and on GitHub, pointing at the old `main` (`077fc32`)
  2. After the force-push, `main` contains only the new app and `.planning/`. No Rails files remain
  3. `npm run lint`, `npm run typecheck`, `npm test` and `npm run build` all pass locally and in GitHub Actions
  4. Signing in with a magic link to my email lands on the home page. A different email is refused
  5. The Vercel production URL serves the app, and Supabase keys exist only in Vercel and `.env.local`
**Plans**: 0 plans
**Notes**: Code is done locally. Also delete the stale Dependabot branch `dependabot/github_actions/actions/upload-artifact-6`.

### Phase 2: Habits & RLS Foundation
**Goal**: My 11 recurring habits exist with their own schedules, and the security model is proven before any daily data exists
**Depends on**: Phase 1
**Requirements**: SET-01, HAB-01..05, SEC-01, SEC-03
**Success Criteria** (what must be TRUE):
  1. `supabase/migrations/` creates `settings` and `habits` with RLS enabled and owner-only policies
  2. I can create, edit, reorder, pause and resume habits. Each has a name, a prompt question, the days it runs and a time of day
  3. My timezone is a setting (default `Asia/Manila`), and the schedule logic ("which habits are due on date D, and at what UTC instant") is unit-tested, including the day boundary at midnight
  4. A seed script (or a one-time form) creates my current 11 habits: gallery, dsu, pray, bp, acfiles cleanup, savings update, basket, tokyo, read, draw, zine
  5. An automated check shows that user B gets 0 rows and failed writes against user A's habits
**Plans**: 1 plan (`phases/02/PLAN.md`)

### Phase 3: Daily Page & Journal
**Goal**: Each day has one page that sets itself up, replacing the nightly message + to-do list I make by hand
**Depends on**: Phase 2
**Requirements**: DAY-01..06, JRNL-01..03, PWA-01..02
**Success Criteria** (what must be TRUE):
  1. Opening the app shows today's page, titled like "day 355 – dec 21", in my timezone. No manual setup is needed
  2. The page lists every habit scheduled that day, in my order. Paused or unscheduled habits don't appear. A habit added later doesn't appear on past days
  3. I can write an answer for a habit, which also checks it off. I can un-check it, and edit the answer later
  4. I can add one-off to-dos to a day, and move an unfinished one to the next day
  5. Each day has one journal entry that autosaves
  6. I can step to the previous and next day. Past days stay editable
  7. The app installs to my phone's home screen, and every screen is usable at 375px
**Plans**: 1 plan (`phases/03/PLAN.md`)
**UI hint**: yes

### Phase 4: Scheduled Notifications
**Goal**: Each habit pings my phone at its own time, the way Basecamp check-ins do. **After this phase, I can stop using Basecamp day to day.**
**Depends on**: Phase 3
**Requirements**: PUSH-01..05, NOTIF-01..04
**Success Criteria** (what must be TRUE):
  1. With the app installed on my phone (iOS 16.4+), I can turn on notifications. The subscription is saved in `push_subscriptions` (RLS)
  2. A scheduled job (pg_cron, every 5 minutes) sends one push per habit at its time, ±5 minutes. It never sends the same habit twice for one day, even if a run is retried
  3. Tapping a notification opens that day's page at that habit's answer box
  4. If push isn't set up or fails, the same prompt arrives by email (Resend)
  5. If the day's journal is still empty at my chosen evening time, I get one reminder. If I've written it, no reminder is sent
  6. The job's endpoint rejects calls without the shared secret. The job also keeps the free Supabase project from pausing
  7. Run in parallel with Basecamp for at least 2 weeks without a missed or duplicate prompt
**Plans**: 0 plans
**Notes**: Optional "remind again if still unanswered after N hours" per habit (NOTIF-04).

### Phase 5: History & Search
**Goal**: I can look back over the year, per day and per habit
**Depends on**: Phase 4
**Requirements**: HIST-01..03, SRCH-01
**Success Criteria** (what must be TRUE):
  1. A year view shows every day as done, partly done or missed, and links to its page
  2. A habit's timeline lists all its answers, newest first. That covers logs like "savings update" and "basket"
  3. Each habit shows its current streak and completion rate
  4. Search finds text in habit answers, journal entries and one-off to-dos (Postgres full-text)
**Plans**: 0 plans
**UI hint**: yes

### Phase 6: Photos & Gallery
**Goal**: The "gallery" habit works: photos are attached to a day, and the retro shows yesterday's journal and photos
**Depends on**: Phase 3
**Requirements**: PHOTO-01..04, SEC-02
**Success Criteria** (what must be TRUE):
  1. I can add photos to a day from my phone. They're resized on the device before upload (long edge ≤ 2048px)
  2. Photos live in a private Storage bucket, limited to my own paths
  3. The gallery habit's answer box shows yesterday's journal entry and photos
  4. The settings page shows Storage used out of the free 1 GB
**Plans**: 0 plans
**Notes**: Can be built in parallel with Phase 4 or 5.

### Phase 7: Backups & Export
**Goal**: My data survives losing Supabase, and I can take it anywhere
**Depends on**: Phase 6
**Requirements**: BAK-01..04
**Success Criteria** (what must be TRUE):
  1. A nightly GitHub Action dumps the database, encrypts it with `age`, and stores it in a private backups location (about 30 daily and 12 monthly copies kept)
  2. Photos are copied by the same job or a sibling job
  3. "Export everything" in settings downloads a zip of JSON plus Markdown, one file per day
  4. A restore into a local Supabase (`supabase start`) has been done once and the data checked
**Plans**: 0 plans

### Phase 8: Basecamp 2026 Archive Import
**Goal**: My 2026 "365" project in Basecamp lives in marianne as past days
**Depends on**: Phase 5 (needs the final schema)
**Requirements**: IMP-01..04
**Success Criteria** (what must be TRUE):
  1. A script fetches the 2026 project through the Basecamp API and saves it to JSON files, which are kept as a backup
  2. Importing those files creates days, journal entries (from the daily messages), habit items with their done state (from the daily to-do lists) and answers (from the check-ins), with their original dates
  3. Running it a second time creates no duplicates
  4. Spot check: 5 random days match between Basecamp and marianne
**Plans**: 0 plans
**Notes**: Optional. The official Basecamp export (HTML archive) is kept regardless. Fetch the JSON before cancelling Basecamp.

## Progress

| Phase | Milestone | Plans Complete | Status | Completed |
|-------|-----------|----------------|--------|-----------|
| 1. Reset & Scaffold | v1.0 | 0/0 | In progress: pushed, CI green; Supabase, Vercel and real sign-in pending | - |
| 2. Habits & RLS Foundation | v1.0 | 1/1 | Code complete; migration not yet applied to a real Supabase project | - |
| 3. Daily Page & Journal | v1.0 | 1/1 | Code complete; not yet tried on a real Supabase project or phone | - |
| 4. Scheduled Notifications | v1.0 | 0/0 | Not started | - |
| 5. History & Search | v1.0 | 0/0 | Not started | - |
| 6. Photos & Gallery | v1.0 | 0/0 | Not started | - |
| 7. Backups & Export | v1.0 | 0/0 | Not started | - |
| 8. Basecamp 2026 Archive Import | v1.0 | 0/0 | Not started | - |
