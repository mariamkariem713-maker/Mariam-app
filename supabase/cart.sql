-- =====================================================================
-- Feature 9: Shopping cart (saved per user)
-- Paste this whole file into Supabase -> SQL Editor -> New query -> Run.
-- Run supabase/catalog.sql first. Safe to run more than once.
-- =====================================================================

create table if not exists public.cart_items (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  product_id  uuid not null references public.products (id) on delete cascade,
  qty         integer not null default 1 check (qty > 0),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  -- one row per user per product: adding the same product again updates the row
  unique (user_id, product_id)
);

create index if not exists cart_items_user_id_idx on public.cart_items (user_id);

-- Each user can only see and change their OWN cart rows
alter table public.cart_items enable row level security;

drop policy if exists "Users can view own cart"   on public.cart_items;
drop policy if exists "Users can add to own cart" on public.cart_items;
drop policy if exists "Users can edit own cart"   on public.cart_items;
drop policy if exists "Users can empty own cart"  on public.cart_items;

create policy "Users can view own cart"
  on public.cart_items for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users can add to own cart"
  on public.cart_items for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Users can edit own cart"
  on public.cart_items for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Users can empty own cart"
  on public.cart_items for delete to authenticated
  using ((select auth.uid()) = user_id);

grant select, insert, update, delete on public.cart_items to authenticated;
