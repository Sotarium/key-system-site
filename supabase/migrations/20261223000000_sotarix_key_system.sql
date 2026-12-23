create table if not exists public.sotarix_payment_orders (
  payment_id text primary key,
  order_id text not null unique,
  plan_key text not null,
  plan text not null,
  email text,
  status text not null default 'waiting',
  pay_address text,
  pay_amount text,
  pay_currency text,
  price_amount numeric(12, 2) not null,
  price_currency text not null default 'usd',
  checkout_token_hash text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.sotarix_license_keys (
  license_key text primary key,
  payment_id text not null unique references public.sotarix_payment_orders(payment_id),
  plan text not null,
  is_lifetime boolean not null default false,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null
);

create index if not exists sotarix_license_keys_expires_at_idx
  on public.sotarix_license_keys (expires_at);

alter table public.sotarix_payment_orders enable row level security;
alter table public.sotarix_license_keys enable row level security;

revoke all on public.sotarix_payment_orders from anon, authenticated;
revoke all on public.sotarix_license_keys from anon, authenticated;
grant all on public.sotarix_payment_orders to service_role;
grant all on public.sotarix_license_keys to service_role;
