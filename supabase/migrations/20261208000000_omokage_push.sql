-- Home-screen reminders: one row per subscribed device, plus a server-only config row (push keys, cron token).
create table if not exists public.omokage_push_subs (
  endpoint   text primary key check (endpoint ~ '^https://([a-z0-9-]+\.)*(push\.apple\.com|fcm\.googleapis\.com|push\.services\.mozilla\.com|notify\.windows\.com)/'),
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  p256dh     text not null,
  auth       text not null,
  tz         text not null default 'America/Toronto',
  cutoff     integer not null default 3 check (cutoff between 0 and 8),
  questions  integer not null default 10,
  morning    integer check (morning between 0 and 23),
  evening    integer check (evening between 0 and 23),
  last_sent  text,
  updated_at timestamptz not null default now()
);
alter table public.omokage_push_subs enable row level security;
revoke all on public.omokage_push_subs from anon;
grant select, insert, update, delete on public.omokage_push_subs to authenticated;
drop policy if exists "own rows" on public.omokage_push_subs;
create policy "own rows" on public.omokage_push_subs for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
drop trigger if exists omokage_push_subs_touch on public.omokage_push_subs;
create trigger omokage_push_subs_touch before update on public.omokage_push_subs
  for each row execute function public.pulse_touch();

create table if not exists public.omokage_push_config (
  id          integer primary key default 1 check (id = 1),
  public_key  text,
  private_key text,
  cron_token  text not null default encode(extensions.gen_random_bytes(24), 'hex')
);
alter table public.omokage_push_config enable row level security;
revoke all on public.omokage_push_config from anon, authenticated;
-- no policies: only the service role (edge function) and the cron job can read it
insert into public.omokage_push_config (id) values (1) on conflict do nothing;

-- Hourly: the function decides which devices are at their morning or evening hour.
select cron.schedule('omokage-remind', '0 * * * *', $cron$
  select net.http_post(
    url := 'https://ctiguagowcchjpyhqxze.supabase.co/functions/v1/omokage-remind',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron-token', (select cron_token from public.omokage_push_config where id = 1)),
    body := '{}'::jsonb,
    timeout_milliseconds := 30000
  );
$cron$);
