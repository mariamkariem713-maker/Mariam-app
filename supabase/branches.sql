-- =====================================================================
-- Feature 19: Store locator (branches)
-- Paste this whole file into Supabase -> SQL Editor -> New query -> Run.
-- It is safe to run more than once.
-- =====================================================================

-- 1) The branches table: one row per store, with its map position
create table if not exists public.branches (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  address     text not null,
  phone       text,
  opening_hours text,
  latitude    double precision not null check (latitude between -90 and 90),
  longitude   double precision not null check (longitude between -180 and 180),
  created_at  timestamptz not null default now()
);

-- 2) Row Level Security: any logged-in user can read branches; nobody can change them from the app
alter table public.branches enable row level security;

drop policy if exists "Branches are readable by signed-in users" on public.branches;

create policy "Branches are readable by signed-in users"
  on public.branches for select
  to authenticated
  using (true);

grant select on public.branches to authenticated;

-- 3) Sample branches (only added when the table is empty).
--    These are example places: edit them in Table Editor or put your own latitude / longitude.
insert into public.branches (name, address, phone, opening_hours, latitude, longitude)
select * from (values
  ('Nasr City Branch',    'City Stars area, Nasr City, Cairo',     '+20 2 2400 1001', '10:00 - 23:00', 30.0731, 31.3458),
  ('Heliopolis Branch',   'Korba, Heliopolis, Cairo',              '+20 2 2400 1002', '10:00 - 22:00', 30.0870, 31.3225),
  ('Zamalek Branch',      '26th of July St, Zamalek, Cairo',       '+20 2 2400 1003', '10:00 - 22:00', 30.0626, 31.2197),
  ('Dokki Branch',        'Tahrir St, Dokki, Giza',                '+20 2 2400 1004', '09:00 - 21:00', 30.0384, 31.2118),
  ('Maadi Branch',        'Road 9, Maadi, Cairo',                  '+20 2 2400 1005', '10:00 - 22:00', 29.9602, 31.2569),
  ('New Cairo Branch',    '5th Settlement, New Cairo',             '+20 2 2400 1006', '10:00 - 23:00', 30.0300, 31.4700),
  ('6th of October Branch','Mall of Arabia area, 6th of October City', '+20 2 2400 1007', '10:00 - 23:00', 29.9285, 30.9188),
  ('Alexandria Branch',   'Smouha, Alexandria',                    '+20 3 2400 1008', '10:00 - 22:00', 31.2156, 29.9553)
) as v(name, address, phone, opening_hours, latitude, longitude)
where not exists (select 1 from public.branches);
