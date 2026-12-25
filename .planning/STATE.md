---
gsd_state_version: 1.0
milestone: v1.0
milestone_name: Daily Habits & Journal
status: in-progress
current_phase: 3
last_updated: "2026-12-25T00:00:00.000Z"
last_activity: 2026-12-25. Phase 3 code complete (daily page, to-dos, autosaving journal, installable app, sign-in code). Phases 1-3 still need a real Supabase project.
progress:
  total_phases: 8
  completed_phases: 0
  total_plans: 2
  completed_plans: 2
---

# State

## Current Position

**Phase 1: Reset & Scaffold (pushed, CI green; account setup remaining).**
- Done locally (2026-12-08):
  - Tag `legacy/time-log-mockup` → `077fc32` (pushed)
  - All Rails files removed
  - Next.js 16.5.1 + React 19.3 + Tailwind 4 + shadcn (radix-nova, neutral) scaffolded with exact-pinned deps (`.npmrc` save-exact)
  - Supabase auth: `@supabase/ssr` 0.12.7, `proxy.ts` session refresh, magic link (`/login`, `/auth/confirm` handling both token_hash and code, `/auth/signout`), `ALLOWED_EMAILS` allow-list, `safeNextPath` open-redirect guard, `getCurrentUser()` data-access function
  - Jest 30 + Testing Library: 15 tests passing
  - CI workflow (lint, typecheck, test, build) on Node 22 (`.nvmrc`)
  - Verified locally on Node 20: lint ✓, typecheck ✓, test ✓ (15/15), build ✓, curl smoke test of redirects ✓
- Pushed 2026-12-23; CI green (Actions had been turned off in the repo settings).
- Remaining for Phase 1: create the Supabase project, set env vars, configure the Vercel deploy, do a real magic-link sign-in.

**Phase 2: Habits & RLS Foundation (code complete 2026-12-24).**
- Tables `settings` and `habits` with owner-only RLS, and `reorder_habits()`
- Screens: `/habits` (add the 11 habits, reorder, pause), `/habits/new`, `/habits/[id]`, `/settings`, and a read-only list of today's habits on `/`
- Checked in a browser at 375px against a local stand-in for Supabase's API, not a real project
- Remaining: `supabase db push` to the real project, and replace the placeholder habit times with my Basecamp check-in times

**Phase 3: Daily Page & Journal (code complete 2026-12-25).**
- Tables `days`, `day_items`, `journal_entries` with owner-only RLS. Functions `open_day`, `add_todo`, `move_todo`, `save_journal`
- `/` is today and `/day/YYYY-MM-DD` is any other day, up to tomorrow. Decisions are in `phases/03/PLAN.md`
- Checked in a browser at 375px against a local stand-in for Supabase's API, including two devices editing at once and losing the connection
- Remaining: `supabase db push`, both email templates (README step 3), and installing it on my phone
- For Phase 4: each habit row has the id `item-<id>`, for notification links. `day_items` needs `notified_at`. `open_day` uses `auth.uid()`, so the scheduled job needs a version that takes the owner

## Before Phase 1 (owner actions)

- [ ] Create a Supabase project (free tier) and note its URL and anon key. Never commit them.
- [ ] Decide whether to reuse the Vercel project (if marianne was ever deployed) or create a new one.
- [ ] Request the Basecamp account export now (Adminland). Download it, verify it, keep two copies. Export again right before cancelling.

## Known Facts (verified 2026-12-07)

- The old marianne is Rails 7.2.0 + Tailwind: 7 commits (2024-08-21 → 08-27), no models, hard-coded `/time` UI. Nothing worth keeping.
- The remote has a stale Dependabot branch, `dependabot/github_actions/actions/upload-artifact-6`.
- Node: v20.20.1 is installed via nvm (default is still 18.15). CI uses Node 22, because supabase-js warns that Node 20 is deprecated. Run `nvm install 22` locally when convenient.
- Using npm, not pnpm.
- create-next-app 16.5 enables **Cache Components** + `partialPrefetching`. Any read of cookies or searchParams must sit inside `<Suspense>`, or the build fails.
- With `partialPrefetching`, code after `cookies()` can still run while prefetching, where reading the clock is an error. `lib/supabase/server.ts` calls `await io()` first, so pages must create their client through it.
- `npm test` sets `--experimental-vm-modules`, which PGlite needs inside Jest.
- Server-rendered inputs can lose text typed before React starts. Forms that matter use `useReady()` from `lib/use-ready.ts`.
- `middleware.ts` is now **`proxy.ts`** in Next 16 (Node runtime, exports `proxy`).
- `npm audit`: 18 moderate findings, all dev-only (minimatch under Jest 30's glob). The suggested fix downgrades Jest. Accepted for now; revisit in a later phase.
- shadcn: used `npx shadcn@4.24.1 init` (radix, nova preset) instead of copying sylvia's 47 Tailwind-3 components. Same style settings (neutral, CSS variables, lucide). Add components as needed.

## Timeline

- Basecamp price change: **2027-01-01** ($15 → $25/month)
- 10 days from 2026-12-21 to finish Phases 1–4 (cutover). Fallback: pay January and run both
- Cancel Basecamp after about 2 weeks of parallel running and a verified final export

## Blockers

None.

## Session Notes

- 2026-12-25: Built Phase 3.
- 2026-12-24: Built Phase 2. Also fixed a Phase 1 bug where text fell back to a serif font.
- 2026-12-21: Recorded my real Basecamp workflow (daily journal message, daily to-do list of 11 recurring items, each a scheduled check-in that notifies me). Rewrote the roadmap around habits with scheduled push notifications. Dropped projects, docs and the message board.
- 2026-12-08: Phase 1 implemented locally. Moved the session read into a `getCurrentUser()` data-access function behind Suspense, made `/auth/signout` public.
- 2026-12-07: Decided on Next.js + Supabase, single user, import as the last phase, and keeping the name marianne.
