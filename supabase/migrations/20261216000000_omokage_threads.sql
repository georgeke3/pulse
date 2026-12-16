-- Threads model (claude/threads-model-01): dumps are items of kind 'dump'; the trail is arcs > chapters > threads, plus spikes
-- and destinations, in omokage_threads; the reader's suggestions wait in omokage_proposals until reviewed.
alter table public.omokage_items drop constraint if exists omokage_items_kind_check;
alter table public.omokage_items add constraint omokage_items_kind_check check (kind in ('past','future','dump'));

create table if not exists public.omokage_threads (
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id         text not null,
  kind       text not null check (kind in ('arc','chapter','thread','spike','dest')),
  parent     text,                       -- arc id for chapters, spikes, dests; chapter or arc id for threads
  name       text not null default '',
  short      text,
  a          date,                       -- start (spikes and dests: the day)
  b          date,                       -- end; null while ongoing
  w          real not null default 1,    -- weight 0..3: how much room it takes
  tone       real not null default 0,    -- -1 draining .. 1 fueling
  readings   jsonb not null default '[]'::jsonb,   -- [{d, w, t}] changes over time (threads mostly)
  quotes     jsonb not null default '[]'::jsonb,   -- [{d, t}] short lines from what was written
  rem        boolean not null default false,       -- remembered later, from before the app
  ord        integer not null default 0,
  voided_at  timestamptz,
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);
alter table public.omokage_threads enable row level security;
revoke all on public.omokage_threads from anon;
grant select, insert, update, delete on public.omokage_threads to authenticated;
drop policy if exists "own rows" on public.omokage_threads;
create policy "own rows" on public.omokage_threads for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
drop trigger if exists omokage_threads_touch on public.omokage_threads;
create trigger omokage_threads_touch before update on public.omokage_threads for each row execute function public.pulse_touch();

create table if not exists public.omokage_proposals (
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id         text not null,
  run        text,                       -- which reading of the dumps made it
  kind       text not null check (kind in ('new','change','end','question')),
  target     text,                       -- the thread row it changes
  payload    jsonb not null default '{}'::jsonb,
  weight     integer not null default 1, -- how much it matters to see it
  why        text not null default '',
  status     text not null default 'open' check (status in ('open','accepted','edited','dismissed','auto')),
  answer     text,
  created_at timestamptz not null default now(),
  resolved_at timestamptz,
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);
alter table public.omokage_proposals enable row level security;
revoke all on public.omokage_proposals from anon;
grant select, insert, update, delete on public.omokage_proposals to authenticated;
drop policy if exists "own rows" on public.omokage_proposals;
create policy "own rows" on public.omokage_proposals for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
drop trigger if exists omokage_proposals_touch on public.omokage_proposals;
create trigger omokage_proposals_touch before update on public.omokage_proposals for each row execute function public.pulse_touch();

-- the pulse runs on chosen weekdays now (0 = Sunday)
alter table public.omokage_push_subs add column if not exists pulse_days integer[] not null default '{0,2,4}';
