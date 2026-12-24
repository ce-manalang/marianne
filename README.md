# marianne

A personal daily habits and journal app. It's built with Next.js 16 and Supabase for a single user, and runs on free tiers.

> This repo previously held a Rails time-log mockup (Aug 2024). That code is preserved at the tag `legacy/time-log-mockup`.

Planning lives in [`.planning/`](.planning/) (roadmap, requirements, state).

## Stack

- **Next.js 16** (App Router, `proxy.ts` for session refresh), React 19, TypeScript
- **Supabase**: Auth (magic link), Postgres with Row Level Security, Storage
- **Tailwind CSS 4** + **shadcn/ui** (Radix base)
- **Jest** + Testing Library
- Hosting: **Vercel** (Hobby) + **Supabase** (free tier)

## Setup

Requires **Node 20.9 or newer** (`nvm use` reads `.nvmrc`).

```bash
npm install
cp .env.example .env.local   # then fill in the values
npm run dev
```

### Supabase (one-time)

1. Create a free project at supabase.com. Copy the **Project URL** and **anon key** into `.env.local`.
2. **Authentication → URL Configuration**:
   - Site URL: `http://localhost:3000` (and later your Vercel URL)
   - Redirect URLs: add `http://localhost:3000/auth/confirm` and `https://<your-vercel-domain>/auth/confirm`
3. **Authentication → Email Templates → Magic Link**: so the link also works when opened on a different device, change the link to:
   ```
   {{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email
   ```
   (Optional. Without this, the default PKCE link only works in the browser that requested it.)
4. **Authentication → Sign In / Providers**: turn off **Allow new users to sign up** after your first sign-in. `ALLOWED_EMAILS` already blocks other people in the app, and this blocks them at Supabase too.

5. **Create the tables** from `supabase/migrations/`. The project ref is the part before `.supabase.co` in your Project URL:
   ```bash
   npx supabase@3.8.0 login
   npx supabase@3.8.0 link --project-ref <project-ref>
   npx supabase@3.8.0 db push
   ```
   Run `db push` again whenever a new migration is added.

### Vercel

Import the repo and set the same four env vars from `.env.example`, with `NEXT_PUBLIC_SITE_URL` set to the production URL.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Dev server on :3000 |
| `npm run lint` | ESLint |
| `npm run typecheck` | Generate route types and run `tsc --noEmit` |
| `npm test` | Jest |
| `npm run build` | Production build |

CI (`.github/workflows/ci.yml`) runs lint, typecheck, test and build on every PR and every push to `main`.

## Security notes

- Only emails in `ALLOWED_EMAILS` can request a link or use the app (checked in `proxy.ts` and `/auth/confirm`).
- Every Supabase table has RLS (`owner_id = auth.uid()`). `__tests__/db/rls.test.ts` runs the real migrations in an in-process Postgres (PGlite) and checks that another user can't read or write any rows.
- `.env*` is git-ignored except `.env.example`, which holds placeholders only.
