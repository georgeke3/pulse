create table if not exists public.omokage_habits (
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id         text not null,
  name       text not null check (btrim(name) <> ''),
  icon       text not null,
  body       jsonb not null default '[]'::jsonb,
  done_days  date[] not null default '{}',
  ord        int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  voided_at  timestamptz,
  primary key (user_id, id)
);
comment on table public.omokage_habits is 'Present > Habits: small things he may or may not do on a day. Rows are written from chat; the app only ticks days. icon = an asset name in src/omokage/assets, unique among habits. body = blocks for the half sheet: {t:text,p} {t:steps,items[]} {t:video,url,title?} {t:link,url,title}. No streaks: gaps of months are fine.';
alter table public.omokage_habits enable row level security;
revoke all on public.omokage_habits from anon;
grant select, insert, update, delete on public.omokage_habits to authenticated;
drop policy if exists "own rows" on public.omokage_habits;
create policy "own rows" on public.omokage_habits for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
drop trigger if exists omokage_habits_touch on public.omokage_habits;
create trigger omokage_habits_touch before update on public.omokage_habits for each row execute function public.pulse_touch();
