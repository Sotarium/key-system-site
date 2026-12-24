create table if not exists public.sotarix_presence (
  license_key text primary key references public.sotarix_license_keys(license_key) on delete cascade,
  user_id bigint not null,
  place_id bigint not null,
  username text not null,
  executor text not null,
  game text not null,
  key_expires_at timestamptz,
  last_seen timestamptz not null default now()
);
alter table public.sotarix_presence enable row level security;
revoke all on public.sotarix_presence from anon, authenticated;
grant all on public.sotarix_presence to service_role;