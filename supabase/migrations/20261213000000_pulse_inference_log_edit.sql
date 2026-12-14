-- Reviewing what "Fill in the day" added: one 'edit' row per review (what changed vs. what was proposed) and one per deleted entry.
alter table public.pulse_inference_log drop constraint if exists pulse_inference_log_kind_check;
alter table public.pulse_inference_log add constraint pulse_inference_log_kind_check check (kind in ('generate', 'felt', 'edit'));
