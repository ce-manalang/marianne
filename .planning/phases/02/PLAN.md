# Phase 2 Plan: Habits & RLS Foundation

**Requirements:** SET-01, HAB-01..05, SEC-01, SEC-03

## Decisions

- **Weekdays** are `smallint[]`, 0 = Sunday to 6 = Saturday (same as JavaScript's `getUTCDay`).
- **Dates** in the schedule code are plain `YYYY-MM-DD` strings in my timezone. Only `dueInstant` turns a date and time into a UTC instant.
- **Habit names are unique** (ignoring case). That also makes the 11-habit setup safe to double-click: the second insert fails as a whole.
- **Reordering** goes through one SQL function, so positions can't be half-saved. The UI uses up/down buttons, which work on a phone and with a keyboard.
- **RLS test** runs the real migration in PGlite (Postgres in-process) with a small stand-in for Supabase's `auth` schema. It needs no Docker or live project, so it runs in CI.
- **Explicit grants**: `authenticated` only. `anon` has no access at all, on top of RLS.
- **Default times are placeholders** until I set my real Basecamp check-in times.

## Tasks

1. Migration: `settings`, `habits`, RLS, grants, `reorder_habits()`
2. `lib/habits/schedule.ts` with unit tests (midnight, weekdays, DST)
3. `lib/habits/validate.ts` with unit tests
4. `/habits`, `/habits/new`, `/habits/[id]`, `/settings`, and today's habits on the home page
5. RLS test: user B sees 0 rows and can't write to user A's rows
6. Lint, typecheck, tests, build, and a check against a real browser
