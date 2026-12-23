create table if not exists public.sotarix_lockr_sessions (
  id uuid primary key default gen_random_uuid(),
  state_hash text not null unique,
  link_id text,
  locale text not null default 'en',
  request_ip_hash text,
  status text not null default 'pending' check (status in ('pending', 'completed', 'failed')),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  completed_at timestamptz
);

create index if not exists sotarix_lockr_sessions_ip_created_idx
  on public.sotarix_lockr_sessions (request_ip_hash, created_at desc);

alter table public.sotarix_license_keys
  alter column payment_id drop not null;

alter table public.sotarix_license_keys
  add column if not exists source text not null default 'nowpayments';

alter table public.sotarix_license_keys
  add column if not exists lockr_session_id uuid references public.sotarix_lockr_sessions(id);

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'sotarix_license_keys_source_check'
      and conrelid = 'public.sotarix_license_keys'::regclass
  ) then
    alter table public.sotarix_license_keys
      add constraint sotarix_license_keys_source_check
      check (
        (source = 'nowpayments' and payment_id is not null and lockr_session_id is null)
        or (source = 'lockr' and payment_id is null and lockr_session_id is not null)
      );
  end if;
end $$;

create unique index if not exists sotarix_license_keys_lockr_session_id_key
  on public.sotarix_license_keys (lockr_session_id);

alter table public.sotarix_lockr_sessions enable row level security;
revoke all on public.sotarix_lockr_sessions from anon, authenticated;
grant all on public.sotarix_lockr_sessions to service_role;
