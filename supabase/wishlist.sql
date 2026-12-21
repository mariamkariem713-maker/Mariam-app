-- =====================================================================
-- Feature 14: Wishlist (favourite products)
-- Paste this whole file into Supabase -> SQL Editor -> New query -> Run.
-- Run catalog.sql first. Safe to run more than once.
-- =====================================================================

create table if not exists public.wishlist_items (
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  product_id  uuid not null references public.products (id) on delete cascade,
  created_at  timestamptz not null default now(),
  -- one row per user per product: the same product cannot be saved twice
  primary key (user_id, product_id)
);

-- Each user can only see, add and remove their OWN favourites
alter table public.wishlist_items enable row level security;

drop policy if exists "Users can view own wishlist"   on public.wishlist_items;
drop policy if exists "Users can add to own wishlist" on public.wishlist_items;
drop policy if exists "Users can remove from own wishlist" on public.wishlist_items;

create policy "Users can view own wishlist"
  on public.wishlist_items for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users can add to own wishlist"
  on public.wishlist_items for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Users can remove from own wishlist"
  on public.wishlist_items for delete to authenticated
  using ((select auth.uid()) = user_id);

grant select, insert, delete on public.wishlist_items to authenticated;
