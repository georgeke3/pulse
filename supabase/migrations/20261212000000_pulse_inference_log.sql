-- Log for the "fill in the day" feature and the felt check.
--   kind 'generate': one row per run (model, note sent, events already logged, events suggested, events added, scores)
--   kind 'felt':     one row per tap on lighter / about right / heavier next to a day's computed balance
-- Insert-only; the latest 'felt' row per day wins. AI-added events also carry custom_data.ai = {sid, cat, pct} on the
-- event itself, so accepted / edited / deleted can be read straight off pulse_events against the 'generate' row.
create table if not exists public.pulse_inference_log (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  day text not null,
  kind text not null check (kind in ('generate', 'felt')),
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists pulse_inference_log_user_day on public.pulse_inference_log (user_id, day, kind);
alter table public.pulse_inference_log enable row level security;
drop policy if exists "own rows" on public.pulse_inference_log;
create policy "own rows" on public.pulse_inference_log for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
