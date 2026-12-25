# Phase 3 Plan: Daily Page & Journal

**Requirements:** DAY-01..06, JRNL-01..03, PWA-01..02

## Decisions

- **`open_day(date)`** creates a day and its habit items in one database call. Opening the page calls it, and the Phase 4 job can use the same logic.
- **Today stays live, past days are fixed.** While a day is today (or tomorrow), habits added, edited or paused show up on it, but anything answered or checked off is never removed. Once the day has passed, habit changes don't touch it. Without this, adding my habits after first opening the app would leave that day empty.
- **A past day I never opened** is filled with the habits that existed then.
- **Pages go up to tomorrow**, so I can add to-dos for the next day.
- **Moving a to-do:** from a past day it goes to today, from today to tomorrow.
- **Answers save with a button** (which also checks the habit off). **The journal autosaves.**
- **Journal revisions:** each save names the version it started from. If my phone and laptop both have the page open, a stale one can't silently overwrite the other. It asks which version to keep.
- **Items can't point at another user's day or habit**: foreign keys include `owner_id`.
- **Sign-in code:** on iPhone an emailed link opens in Safari, not in the installed app, and the two don't share a session. The login page therefore also accepts the code from the email.
- **Service worker** is minimal and caches nothing. Phase 4 adds push to it.

## Tasks

1. Migration: `days`, `day_items`, `journal_entries`, RLS, `open_day`, `add_todo`, `move_todo`, `save_journal`
2. Database tests (PGlite)
3. `/` (today) and `/day/[date]`, with items, to-dos and journal
4. Manifest, icons, service worker, sign-in code
5. Browser check at 375px, then lint, typecheck, tests, build
