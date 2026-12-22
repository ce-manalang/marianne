# marianne

## What This Is

A personal daily habits and journal app that replaces how I use Basecamp. Every day gets one page with my recurring habits. Each habit notifies my phone at its own time and asks its question. I answer and check it off, and I write the day's journal entry on the same page. It's built with Next.js and Supabase, runs on free tiers, and installs on my phone as a PWA.

It's built in the `marianne` repo, which previously held an abandoned time-log UI mockup from Aug 2024. That code is wiped. The old state is kept as the tag `legacy/time-log-mockup`.

## Core Value

My Basecamp daily routine runs in my own app for about $0/month, without the setup I do by hand every night, so I can cancel Basecamp (going from $15 to $25/month on 2027-01-01).

## My Basecamp Workflow (what's being replaced)

Recorded 2026-12-21. It all lives in one Basecamp project, "2026 - 365":

- **Message board:** every midnight I post the day's entry, e.g. "day 354 - dec 20". It's my journal.
- **To-dos:** at 1am I create the next day's list, e.g. "day 355 - dec 21", and move all my recurring items into it.
- **Check-ins:** each recurring item is also a Basecamp automatic check-in. It notifies me (the subscriber) at its own scheduled time, and I answer it:
  - **gallery:** retro of yesterday's journal and photos taken
  - **dsu:** daily stand-up updates for my day job
  - **pray:** prayer
  - **bp:** Bible reading
  - **acfiles cleanup:** moving photos and videos from my MacBook to the cloud
  - **savings update:** my savings log
  - **basket:** Caitlin Clark, Alex Eala and workouts log
  - **tokyo:** Tokyo migration backlog
  - **read:** reading backlog
  - **draw:** drawing backlog
  - **zine:** writing backlog
- **Reminders:** notifications all day from the check-ins, plus a snoozed email reminding me to write the journal entry.

In marianne, each item is a **habit** (a scheduled prompt). The day's page replaces the message entry and the to-do list, and it creates itself.

## Requirements

### Validated

(None yet.)

### Active

See `REQUIREMENTS.md` (v1.0 Daily Habits & Journal).

### Out of Scope (v1)

- Multiple users, sharing, invites or roles. It's just me. `owner_id` on every table keeps the door open.
- Projects, docs, message-board comments and the other Basecamp tools I don't use in this workflow
- Native mobile apps. A PWA is enough.
- Copying Basecamp's name, branding or visual design

## Context

- **Why now:** Basecamp goes from $15 to $25/month on 2027-01-01 ($300/year).
- **Clean cutover:** the 2026 project ends on Dec 31. Start 2027 (day 1) in marianne, and keep 2026 in the Basecamp export. Importing 2026 is optional (Phase 8).
- **Reused from my other repos:**
  - sylvia: the shadcn/ui style and the Jest + Testing Library setup
  - alice: the Resend + React Email send pattern for email fallback and reminders
- **Lessons from the 2026-12-06 audit:** RLS on every table from day one. Never commit `.env`. CI must run the real tests. Pin dependency versions.

### Data model (draft)

```
settings          (owner_id pk, timezone, journal_reminder_time, created_at)
habits            (id, owner_id, name, prompt, days smallint[] /*0=sun..6=sat*/, time_of_day time,
                   remind_again_hours int null, paused_at, position, timestamps)
days              (id, owner_id, date, unique(owner_id, date))          -- "day N" = day of year of date
day_items         (id, owner_id, day_id, habit_id null /*null = one-off to-do*/, title, prompt,
                   answer text, done_at, position, notified_at, reminded_at)
journal_entries   (id, owner_id, day_id unique, body text, timestamps)
photos            (id, owner_id, day_id, storage_path, width, height, byte_size, taken_at)
push_subscriptions(id, owner_id, endpoint unique, p256dh, auth, user_agent, created_at, last_ok_at)
```
Every table has `owner_id uuid references auth.users` and the RLS policy `owner_id = auth.uid()`. The scheduler endpoint uses the service role, server-side only. `day_items` copies the habit's title and prompt when the day is created, so editing a habit doesn't rewrite history. `notified_at` makes sending idempotent.

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| Next.js (App Router) + Supabase | About $0 hosting. Auth, Postgres, Storage and pg_cron are built in | ✓ Decided 2026-12-07 |
| Reuse the `marianne` repo and wipe its contents | Abandoned mockup. Old state tagged before the force-push | ✓ Decided 2026-12-07 |
| Single user | It's just me | ✓ Decided 2026-12-07 |
| Rebuild around daily habits, not a Basecamp clone | My real workflow is a daily journal plus scheduled check-ins. A projects/docs/message-board clone would be far bigger and still need the manual nightly setup | ✓ Decided 2026-12-21 |
| Notifications are part of the first usable version (Phase 4) | Basecamp check-in notifications are the core of the routine. Without them marianne can't replace Basecamp | ✓ Decided 2026-12-21 |
| Web push via the installed PWA, email as fallback | Works on iPhone (iOS 16.4+, home-screen app only) and Android. Email covers devices without push | — Pending |
| pg_cron (every 5 min) + pg_net calls a secret-protected Vercel route, which sends push with `web-push` in Node | Vercel Hobby cron runs only once a day. Sending from Node avoids Deno compatibility questions. Alternative: a Supabase Edge Function. Confirm in Phase 4 research | — Pending |
| Markdown text first, rich text later | Fastest path to the Jan 1 cutover | — Pending |
| Magic-link auth (Supabase Auth) | No passwords for a single user | ✓ Built in Phase 1 |

## Constraints

- **Cost:** Vercel Hobby and the Supabase free tier (500 MB database, 1 GB Storage). The 5-minute job keeps the project from pausing.
- **Security:** RLS on every table and bucket. The service-role key and the scheduler secret live only in server env vars.
- **Deadline:** aim to cut over on 2027-01-01. Fallback: pay one month and run both.
- **Mobile:** every screen works at 375px. The app installs as a PWA, which iPhone push requires.

## Evolution

This document evolves at phase transitions and milestone boundaries.

---
*Last updated: 2026-12-21, rewritten around the daily habits workflow*
