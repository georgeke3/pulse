alter table public.omokage_todos add column if not exists notes jsonb not null default '{}'::jsonb;
comment on column public.omokage_todos.notes is 'What he said he did when checking it off, by day: {"yyyy-mm-dd": "text"}. Kept when unchecked.';
