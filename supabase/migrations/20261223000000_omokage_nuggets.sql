-- Nuggets: insights worth keeping from chats and dumps. One line, a short why, his own words, and the day.
-- Written from chat ("save that nugget"). One that proves itself can be promoted into a motto; the nugget stays.
create table if not exists public.omokage_nuggets (
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id         text not null default gen_random_uuid()::text,
  day        date not null,                    -- the day he said it
  line       text not null check (btrim(line) <> ''),
  why        text not null default '',         -- the short backstory
  raw        text,                             -- his own words, as spoken
  source     text,                             -- where it came up, e.g. the chat's title
  motto      text,                             -- the motto it became, if promoted
  promoted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  voided_at  timestamptz,                      -- archived, never hard-deleted
  primary key (user_id, id)
);
alter table public.omokage_nuggets enable row level security;
revoke all on public.omokage_nuggets from anon;
grant select, insert, update, delete on public.omokage_nuggets to authenticated;
drop policy if exists "own rows" on public.omokage_nuggets;
create policy "own rows" on public.omokage_nuggets for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
drop trigger if exists omokage_nuggets_touch on public.omokage_nuggets;
create trigger omokage_nuggets_touch before update on public.omokage_nuggets for each row execute function public.pulse_touch();
