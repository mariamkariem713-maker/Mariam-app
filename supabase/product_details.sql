-- =====================================================================
-- Feature 8: Product details (stock + gallery pictures)
-- Paste this whole file into Supabase -> SQL Editor -> New query -> Run.
-- Run supabase/catalog.sql first. Safe to run more than once.
-- =====================================================================

-- 1) How many items are in stock (never negative)
alter table public.products
  add column if not exists stock integer not null default 10 check (stock >= 0);

-- 2) Extra gallery pictures. The details screen shows image_url first,
--    then these, so you can swipe through them.
alter table public.products
  add column if not exists gallery_urls text[] not null default '{}';

-- 3) Sample gallery pictures for products that have none yet
update public.products
set gallery_urls = array[
  'https://picsum.photos/seed/' || replace(lower(name), ' ', '-') || '-2/800/800',
  'https://picsum.photos/seed/' || replace(lower(name), ' ', '-') || '-3/800/800'
]
where gallery_urls = '{}';

-- 4) Make the demo more interesting: one low-stock and one sold-out product
update public.products set stock = 3 where name = 'Smart Watch';
update public.products set stock = 0 where name = 'Throw Blanket';
