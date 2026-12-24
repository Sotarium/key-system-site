-- Sotarix script uploads are administered only through TOTP-protected server routes.
-- This migration is non-destructive: it creates missing objects and tightens client access.

create table if not exists public.sotarix_scripts (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  enabled boolean not null default false,
  current_build_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.sotarix_builds (
  id uuid primary key default gen_random_uuid(),
  script_id uuid not null references public.sotarix_scripts(id),
  version integer not null check (version > 0),
  source_path text not null,
  payload text not null,
  checksum text,
  published boolean not null default false,
  created_at timestamptz not null default now(),
  unique (script_id, version)
);

create table if not exists public.sotarix_audit_events (
  id uuid primary key default gen_random_uuid(),
  event_type text not null,
  script_id uuid references public.sotarix_scripts(id),
  actor_email text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

alter table public.sotarix_scripts enable row level security;
alter table public.sotarix_builds enable row level security;
alter table public.sotarix_audit_events enable row level security;

revoke all on table public.sotarix_scripts from public, anon, authenticated;
revoke all on table public.sotarix_builds from public, anon, authenticated;
revoke all on table public.sotarix_audit_events from public, anon, authenticated;
grant all on table public.sotarix_scripts to service_role;
grant all on table public.sotarix_builds to service_role;
grant all on table public.sotarix_audit_events to service_role;

create or replace function public.sotarix_fetch_published_build(
  p_slug text,
  p_ip text,
  p_user_agent text
)
returns table(payload text)
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_script_id uuid;
  v_build_id uuid;
  v_payload text;
begin
  select s.id, b.id, b.payload
    into v_script_id, v_build_id, v_payload
  from public.sotarix_scripts as s
  join public.sotarix_builds as b on b.id = s.current_build_id
  where lower(s.slug) = lower(trim(coalesce(p_slug, '')))
    and s.enabled = true
    and b.published = true
  limit 1;

  if v_build_id is null then
    return;
  end if;

  insert into public.sotarix_audit_events (event_type, script_id, metadata)
  values (
    'fetch',
    v_script_id,
    jsonb_build_object(
      'ip', left(coalesce(p_ip, ''), 128),
      'user_agent', left(coalesce(p_user_agent, ''), 300)
    )
  );

  return query select v_payload;
end;
$$;

revoke all on function public.sotarix_fetch_published_build(text, text, text) from public;
grant execute on function public.sotarix_fetch_published_build(text, text, text) to anon, authenticated, service_role;

insert into storage.buckets (id, name, public)
values ('sotarix-scripts', 'sotarix-scripts', false)
on conflict (name) do update set public = false;

alter table storage.objects enable row level security;
do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'storage'
      and tablename = 'objects'
      and policyname = 'sotarix_scripts_block_client_access'
  ) then
    execute $policy$
      create policy sotarix_scripts_block_client_access
      on storage.objects as restrictive
      for all to anon, authenticated
      using (bucket_id <> 'sotarix-scripts')
      with check (bucket_id <> 'sotarix-scripts')
    $policy$;
  end if;
end;
$$;

notify pgrst, 'reload schema';
