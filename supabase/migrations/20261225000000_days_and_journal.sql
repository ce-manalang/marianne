-- Phase 3: one page per day, with habit items, one-off to-dos and a journal.

-- Lets day_items reference a habit together with its owner.
alter table public.habits add constraint habits_id_owner_key unique (id, owner_id);

create table public.days (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  -- Calendar date in the owner's timezone
  date date not null,
  -- False while a day only exists because a to-do was moved to it
  habits_added boolean not null default false,
  created_at timestamptz not null default now(),
  unique (owner_id, date),
  unique (id, owner_id)
);

create table public.day_items (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  day_id uuid not null,
  kind text not null check (kind in ('habit', 'todo')),
  -- Null for to-dos, and for habits that were deleted later
  habit_id uuid,
  -- Copied from the habit, so later edits don't rewrite past days
  title text not null check (title = btrim(title) and char_length(title) between 1 and 200),
  prompt text not null default '',
  time_of_day time,
  answer text not null default '' check (char_length(answer) <= 20000),
  done_at timestamptz,
  position integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (kind = 'habit' or habit_id is null),
  unique (day_id, habit_id),
  -- Including owner_id stops an item pointing at someone else's day or habit.
  foreign key (day_id, owner_id) references public.days (id, owner_id) on delete cascade,
  foreign key (habit_id, owner_id) references public.habits (id, owner_id) on delete set null (habit_id)
);

create table public.journal_entries (
  day_id uuid primary key,
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  body text not null default '' check (char_length(body) <= 100000),
  -- Goes up by one on every save. See save_journal().
  revision integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (day_id, owner_id) references public.days (id, owner_id) on delete cascade
);

create index day_items_habit_idx on public.day_items (habit_id, owner_id);
create index day_items_owner_idx on public.day_items (owner_id);
create index journal_entries_owner_idx on public.journal_entries (owner_id);

create trigger day_items_set_updated_at before update on public.day_items
  for each row execute function public.set_updated_at();
create trigger journal_entries_set_updated_at before update on public.journal_entries
  for each row execute function public.set_updated_at();

-- Row Level Security: owner only.
alter table public.days enable row level security;
alter table public.day_items enable row level security;
alter table public.journal_entries enable row level security;

create policy "Owner has full access to days" on public.days
  for all to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy "Owner has full access to day items" on public.day_items
  for all to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy "Owner has full access to journal entries" on public.journal_entries
  for all to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));

revoke all on public.days, public.day_items, public.journal_entries from anon, authenticated;
grant select, insert, update, delete on public.days, public.day_items, public.journal_entries to authenticated;
grant all on public.days, public.day_items, public.journal_entries to service_role;

-- All functions below run as the caller, so RLS applies to everything they do.

-- Returns the id of the caller's page for a date, creating it if needed.
-- Today and tomorrow follow the current habits; past days are left alone.
create function public.open_day(p_date date)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_owner uuid := auth.uid();
  v_timezone text;
  v_today date;
  v_day_id uuid;
  v_habits_added boolean;
begin
  select s.timezone into v_timezone from public.settings s where s.owner_id = v_owner;
  v_timezone := coalesce(v_timezone, 'Asia/Manila');
  v_today := (now() at time zone v_timezone)::date;

  if p_date > v_today + 1 then
    raise exception 'date is too far ahead' using errcode = '22008';
  end if;

  insert into public.days (owner_id, date) values (v_owner, p_date)
    on conflict (owner_id, date) do nothing;
  -- The lock makes two pages opening the same day take turns.
  select d.id, d.habits_added into v_day_id, v_habits_added
    from public.days d where d.owner_id = v_owner and d.date = p_date for update;

  if p_date >= v_today then
    -- Drop untouched items whose habit was deleted, paused or rescheduled.
    delete from public.day_items i
      where i.day_id = v_day_id and i.kind = 'habit' and i.done_at is null and i.answer = ''
        and not exists (
          select 1 from public.habits h
          where h.id = i.habit_id and h.paused_at is null
            and extract(dow from p_date)::smallint = any (h.days)
        );

    update public.day_items i
      set title = h.name, prompt = h.prompt, time_of_day = h.time_of_day, position = h.position
      from public.habits h
      where i.day_id = v_day_id and h.id = i.habit_id
        and (i.title, i.prompt, i.time_of_day, i.position)
          is distinct from (h.name, h.prompt, h.time_of_day, h.position);

    insert into public.day_items (owner_id, day_id, kind, habit_id, title, prompt, time_of_day, position)
      select v_owner, v_day_id, 'habit', h.id, h.name, h.prompt, h.time_of_day, h.position
      from public.habits h
      where h.owner_id = v_owner and h.paused_at is null
        and extract(dow from p_date)::smallint = any (h.days)
      on conflict (day_id, habit_id) do nothing;
  elsif not v_habits_added then
    -- A past day that was never opened: use the habits that were active then.
    insert into public.day_items (owner_id, day_id, kind, habit_id, title, prompt, time_of_day, position)
      select v_owner, v_day_id, 'habit', h.id, h.name, h.prompt, h.time_of_day, h.position
      from public.habits h
      where h.owner_id = v_owner
        and (h.created_at at time zone v_timezone)::date <= p_date
        and (h.paused_at is null or (h.paused_at at time zone v_timezone)::date > p_date)
        and extract(dow from p_date)::smallint = any (h.days)
      on conflict (day_id, habit_id) do nothing;
  end if;

  if not v_habits_added then
    update public.days d set habits_added = true where d.id = v_day_id;
  end if;

  return v_day_id;
end;
$$;

create function public.add_todo(p_day_id uuid, p_title text)
returns void
language sql
security invoker
set search_path = ''
as $$
  insert into public.day_items (owner_id, day_id, kind, title, position)
  select auth.uid(), p_day_id, 'todo', btrim(p_title), coalesce(max(i.position), 0) + 1
  from public.day_items i
  where i.day_id = p_day_id and i.kind = 'todo';
$$;

-- Moves an unfinished to-do to another date. Returns false if there was
-- nothing to move, for example because it's already done.
create function public.move_todo(p_item_id uuid, p_date date)
returns boolean
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_day_id uuid;
begin
  insert into public.days (owner_id, date) values (auth.uid(), p_date)
    on conflict (owner_id, date) do nothing;
  select d.id into v_day_id from public.days d where d.owner_id = auth.uid() and d.date = p_date;

  update public.day_items i
    set day_id = v_day_id,
        position = (
          select coalesce(max(o.position), 0) + 1 from public.day_items o
          where o.day_id = v_day_id and o.kind = 'todo'
        )
    where i.id = p_item_id and i.kind = 'todo' and i.done_at is null;
  return found;
end;
$$;

-- Saves the journal only if p_revision is still the latest (0 = no entry yet).
-- Otherwise returns saved = false with the newer text, and changes nothing.
create function public.save_journal(p_day_id uuid, p_body text, p_revision integer)
returns table (saved boolean, body text, revision integer)
language plpgsql
security invoker
set search_path = ''
as $$
#variable_conflict use_column
declare
  v_revision integer;
begin
  if p_revision = 0 then
    insert into public.journal_entries (owner_id, day_id, body) values (auth.uid(), p_day_id, p_body)
      on conflict (day_id) do nothing
      returning journal_entries.revision into v_revision;
  else
    update public.journal_entries j
      set body = p_body, revision = j.revision + 1
      where j.day_id = p_day_id and j.revision = p_revision
      returning j.revision into v_revision;
  end if;

  if v_revision is not null then
    return query select true, p_body, v_revision;
  else
    -- The same text means an earlier save worked but its reply got lost.
    return query select j.body = p_body, j.body, j.revision
      from public.journal_entries j where j.day_id = p_day_id;
  end if;
end;
$$;

revoke all on function public.open_day(date), public.add_todo(uuid, text),
  public.move_todo(uuid, date), public.save_journal(uuid, text, integer) from public, anon;
grant execute on function public.open_day(date), public.add_todo(uuid, text),
  public.move_todo(uuid, date), public.save_journal(uuid, text, integer) to authenticated;
