---
gsd_state_version: 1.0
milestone: v1.0
milestone_name: Daily Habits & Journal
status: in-progress
current_phase: 1
last_updated: "2026-12-21T00:00:00.000Z"
last_activity: 2026-12-21. Roadmap rewritten from a Basecamp clone (9 phases) to a daily habits & journal app (8 phases). Phases 1-4 are the cutover minimum. Phase 1 is committed locally (not pushed).
progress:
  total_phases: 8
  completed_phases: 0
  total_plans: 0
  completed_plans: 0
---

# State

## Current Position

**Phase 1: Reset & Scaffold (committed locally; push and setup remaining).**
- Done locally (2026-12-08):
  - Tag `legacy/time-log-mockup` → `077fc32` (local only, not pushed)
  - All Rails files removed
  - Next.js 16.5.1 + React 19.3 + Tailwind 4 + shadcn (radix-nova, neutral) scaffolded with exact-pinned deps (`.npmrc` save-exact)
  - Supabase auth: `@supabase/ssr` 0.12.7, `proxy.ts` session refresh, magic link (`/login`, `/auth/confirm` handling both token_hash and code, `/auth/signout`), `ALLOWED_EMAILS` allow-list, `safeNextPath` open-redirect guard, `getCurrentUser()` data-access function
  - Jest 30 + Testing Library: 15 tests passing
  - CI workflow (lint, typecheck, test, build) on Node 22 (`.nvmrc`)
  - Verified locally on Node 20: lint ✓, typecheck ✓, test ✓ (15/15), build ✓, curl smoke test of redirects ✓
- Remaining for Phase 1: push the tag and force-push `main`, confirm CI is green, create the Supabase project, set env vars, configure the Vercel deploy, do a real magic-link sign-in.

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

- 2026-12-21: Recorded my real Basecamp workflow (daily journal message, daily to-do list of 11 recurring items, each a scheduled check-in that notifies me). Rewrote the roadmap around habits with scheduled push notifications. Dropped projects, docs and the message board.
- 2026-12-08: Phase 1 implemented locally. Moved the session read into a `getCurrentUser()` data-access function behind Suspense, made `/auth/signout` public.
- 2026-12-07: Decided on Next.js + Supabase, single user, import as the last phase, and keeping the name marianne.
