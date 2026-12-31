-- ============================================================
-- Mandi Waze — Supabase Seed Data (12 Maharashtra Mandis)
-- Run AFTER supabase/schema.sql inside Supabase SQL Editor.
-- Historical demo metadata only (NOT live market prices).
-- ============================================================

insert into public.mandis (id, name, district, state, cluster, lat, lon, map_x, map_y, is_prototype_core) values
  ('parbhani',  'Parbhani',  'Parbhani',  'Maharashtra', 'Marathwada', 19.2608, 76.7748, 105, 152, true),
  ('latur',     'Latur',     'Latur',     'Maharashtra', 'Marathwada', 18.4088, 76.5604,  86, 178, true),
  ('udgir',     'Udgir',     'Latur',     'Maharashtra', 'Marathwada', 18.3943, 77.1127, 128, 176, true),
  ('jalna',     'Jalna',     'Jalna',     'Maharashtra', 'Marathwada', 19.8347, 75.8816,  48, 112, true),
  ('ambajogai', 'Ambajogai', 'Beed',      'Maharashtra', 'Marathwada', 18.7327, 76.3863,  64, 165, true),
  ('kalamb',    'Kalamb',    'Dharashiv', 'Maharashtra', 'Marathwada', 18.5734, 76.0209,  88, 126, true),
  ('akola',     'Akola',     'Akola',     'Maharashtra', 'Vidarbha',   20.7002, 77.0082, 126,  69, false),
  ('washim',    'Washim',    'Washim',    'Maharashtra', 'Vidarbha',   20.1110, 77.1330, 168,  62, false),
  ('amravati',  'Amravati',  'Amravati',  'Maharashtra', 'Vidarbha',   20.9320, 77.7523, 210,  45, false),
  ('wardha',    'Wardha',    'Wardha',    'Maharashtra', 'Vidarbha',   20.7453, 78.6022, 255,  34, false),
  ('nagpur',    'Nagpur',    'Nagpur',    'Maharashtra', 'Vidarbha',   21.1458, 79.0882, 285,  44, false),
  ('yavatmal',  'Yavatmal',  'Yavatmal',  'Maharashtra', 'Vidarbha',   20.3888, 78.1204, 262,  78, false)
on conflict (id) do update set
  name = excluded.name,
  district = excluded.district,
  cluster = excluded.cluster,
  lat = excluded.lat,
  lon = excluded.lon,
  map_x = excluded.map_x,
  map_y = excluded.map_y,
  is_prototype_core = excluded.is_prototype_core;

-- Prototype-day (2016-11-28) historical demo prices matching slide 3
insert into public.historical_prices (mandi_id, obs_date, price_rs_per_q, arrivals_tonnes, quote_age_days, next_day_pct_est, range_half_width, data_source) values
  ('latur',     '2016-11-28', 2900, 320, 0, -0.9,  78, 'presentation_prototype'),
  ('udgir',     '2016-11-28', 2890, 175, 1, null,  92, 'presentation_prototype'),
  ('jalna',     '2016-11-28', 2850, 245, 0, -0.8,  75, 'presentation_prototype'),
  ('ambajogai', '2016-11-28', 2800,  68, 4, null, 106, 'presentation_prototype'),
  ('parbhani',  '2016-11-28', 2775, 118, 0, -0.8,  75, 'presentation_prototype'),
  ('kalamb',    '2016-11-28', 2700,  59, 2, null,  86, 'presentation_prototype'),
  ('akola',     '2016-11-28', 2830, 201, 1, null,  94, 'historical_demo_peer'),
  ('washim',    '2016-11-28', 2790, 138, 2, null,  96, 'historical_demo_peer'),
  ('amravati',  '2016-11-28', 2845, 244, 0,  0.6,  79, 'historical_demo_peer'),
  ('wardha',    '2016-11-28', 2815, 112, 3, null, 104, 'historical_demo_peer'),
  ('nagpur',    '2016-11-28', 2860, 191, 0,  0.2,  80, 'historical_demo_peer'),
  ('yavatmal',  '2016-11-28', 2785, 124, 2, null,  95, 'historical_demo_peer')
on conflict (mandi_id, obs_date) do nothing;
