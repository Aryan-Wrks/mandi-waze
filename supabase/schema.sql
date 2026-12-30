-- ============================================================
-- Mandi Waze — Supabase PostgreSQL Schema (Day 02)
-- Source scope: 12 Maharashtra soybean mandis (historical demo)
-- Historical window: 2008 to June 2017 (NOT live market data)
-- Run this in Supabase SQL Editor when you connect a project.
-- ============================================================

-- 1. Mandis reference table (12 Maharashtra soybean mandis)
create table if not exists public.mandis (
  id text primary key,                       -- e.g. 'latur', 'parbhani'
  name text not null,
  district text not null,
  state text not null default 'Maharashtra',
  cluster text not null,                     -- 'Marathwada' or 'Vidarbha'
  lat double precision not null,
  lon double precision not null,
  map_x double precision not null,           -- Pilot map schematic X
  map_y double precision not null,           -- Pilot map schematic Y
  is_prototype_core boolean not null default false,
  created_at timestamptz not null default now()
);

-- 2. Historical soybean prices & arrivals panel
create table if not exists public.historical_prices (
  id bigserial primary key,
  mandi_id text not null references public.mandis(id) on delete cascade,
  obs_date date not null,
  price_rs_per_q numeric(10, 2) not null,    -- Headline modal price (INR/quintal)
  arrivals_tonnes numeric(10, 2),            -- Market arrivals when available
  quote_age_days integer not null default 0, -- 0 = same-day quote
  next_day_pct_est numeric(6, 2),            -- Historical model estimate
  range_half_width numeric(10, 2) not null default 75.00,
  data_source text not null default 'historical_demo',
  unique (mandi_id, obs_date)
);

create index if not exists idx_prices_date on public.historical_prices (obs_date);
create index if not exists idx_prices_mandi_date on public.historical_prices (mandi_id, obs_date desc);

-- 3. Saved farmer cost scenarios (per authenticated Supabase user)
create table if not exists public.saved_scenarios (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  label text not null,
  home_mandi_id text not null references public.mandis(id),
  obs_date date not null default '2016-11-28',
  quantity_q numeric(10, 2) not null default 100 check (quantity_q > 0),
  transport_per_q_km numeric(8, 3) not null default 0.25 check (transport_per_q_km >= 0),
  handling_per_q numeric(8, 2) not null default 10.00 check (handling_per_q >= 0),
  commission_pct numeric(5, 2) not null default 1.00 check (commission_pct >= 0),
  other_per_q numeric(8, 2) not null default 0.00 check (other_per_q >= 0),
  vehicle_preset text default 'pickup',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_scenarios_user on public.saved_scenarios (user_id, created_at desc);

-- ============================================================
-- Row-Level Security (RLS)
-- ============================================================
alter table public.mandis enable row level security;
alter table public.historical_prices enable row level security;
alter table public.saved_scenarios enable row level security;

-- Public read-only access to historical demo tables (allows Guest Demo Mode)
drop policy if exists "Public read mandis" on public.mandis;
create policy "Public read mandis"
  on public.mandis for select using (true);

drop policy if exists "Public read historical prices" on public.historical_prices;
create policy "Public read historical prices"
  on public.historical_prices for select using (true);

-- Authenticated users can only manage their own saved cost scenarios
drop policy if exists "Users read own scenarios" on public.saved_scenarios;
create policy "Users read own scenarios"
  on public.saved_scenarios for select using (auth.uid() = user_id);

drop policy if exists "Users insert own scenarios" on public.saved_scenarios;
create policy "Users insert own scenarios"
  on public.saved_scenarios for insert with check (auth.uid() = user_id);

drop policy if exists "Users update own scenarios" on public.saved_scenarios;
create policy "Users update own scenarios"
  on public.saved_scenarios for update using (auth.uid() = user_id);

drop policy if exists "Users delete own scenarios" on public.saved_scenarios;
create policy "Users delete own scenarios"
  on public.saved_scenarios for delete using (auth.uid() = user_id);
