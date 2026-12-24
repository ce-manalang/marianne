-- Phase 2: settings and habits, readable and writable only by their owner.

create function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- One row per user. A missing row means "use the defaults".
create table public.settings (
  owner_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  timezone text not null default 'Asia/Manila' check (char_length(timezone) between 1 and 64),
  journal_reminder_time time not null default '21:00',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.habits (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (name = btrim(name) and char_length(name) between 1 and 80),
  prompt text not null default '' check (char_length(prompt) <= 500),
  -- 0 = Sunday ... 6 = Saturday
  days smallint[] not null default '{0,1,2,3,4,5,6}'
    check (cardinality(days) between 1 and 7 and days <@ '{0,1,2,3,4,5,6}'::smallint[]),
  -- Local time in settings.timezone
  time_of_day time not null,
  paused_at timestamptz,
  position integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index habits_owner_name_key on public.habits (owner_id, lower(name));
create index habits_owner_position_idx on public.habits (owner_id, position);

create trigger settings_set_updated_at before update on public.settings
  for each row execute function public.set_updated_at();
create trigger habits_set_updated_at before update on public.habits
  for each row execute function public.set_updated_at();

-- Row Level Security: owner only.
alter table public.settings enable row level security;
alter table public.habits enable row level security;

create policy "Owner can read settings" on public.settings
  for select to authenticated using (owner_id = (select auth.uid()));
create policy "Owner can add settings" on public.settings
  for insert to authenticated with check (owner_id = (select auth.uid()));
create policy "Owner can update settings" on public.settings
  for update to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy "Owner can delete settings" on public.settings
  for delete to authenticated using (owner_id = (select auth.uid()));

create policy "Owner can read habits" on public.habits
  for select to authenticated using (owner_id = (select auth.uid()));
create policy "Owner can add habits" on public.habits
  for insert to authenticated with check (owner_id = (select auth.uid()));
create policy "Owner can update habits" on public.habits
  for update to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy "Owner can delete habits" on public.habits
  for delete to authenticated using (owner_id = (select auth.uid()));

-- Signed-out visitors get no access at all, whatever the project's defaults are.
revoke all on public.settings, public.habits from anon, authenticated;
grant select, insert, update, delete on public.settings, public.habits to authenticated;
grant all on public.settings, public.habits to service_role;

-- Saves a new order in one statement. Runs as the caller, so RLS applies.
create function public.reorder_habits(ids uuid[])
returns void
language sql
security invoker
set search_path = ''
as $$
  update public.habits h
  set position = o.ord
  from unnest(ids) with ordinality as o (id, ord)
  where h.id = o.id and h.owner_id = (select auth.uid());
$$;

revoke all on function public.reorder_habits(uuid[]) from public, anon;
grant execute on function public.reorder_habits(uuid[]) to authenticated;
