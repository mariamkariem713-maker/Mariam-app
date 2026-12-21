-- =====================================================================
-- Feature 15: Reviews & ratings
-- Paste this whole file into Supabase -> SQL Editor -> New query -> Run.
-- Run catalog.sql and profiles.sql first. Safe to run more than once.
-- =====================================================================

-- 1) Reviews: one per user per product, rating between 1 and 5
create table if not exists public.reviews (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null default auth.uid() references auth.users (id) on delete cascade,
  product_id     uuid not null references public.products (id) on delete cascade,
  rating         smallint not null check (rating between 1 and 5),
  comment        text check (comment is null or char_length(comment) <= 500),
  reviewer_name  text not null default 'Customer',
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  unique (user_id, product_id)
);

create index if not exists reviews_product_created_idx on public.reviews (product_id, created_at desc);

-- 2) The reviewer's FIRST NAME is copied from their profile by the database itself,
--    so other customers can see who wrote a review without seeing anyone's
--    phone or address, and nobody can fake a name from the app.
create or replace function public.set_review_meta()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  new.reviewer_name := coalesce(
    nullif(split_part(trim(coalesce((select p.full_name from public.profiles p where p.id = new.user_id), '')), ' ', 1), ''),
    'Customer'
  );
  if tg_op = 'UPDATE' then
    new.updated_at := now();
  end if;
  return new;
end;
$$;

drop trigger if exists reviews_set_meta on public.reviews;
create trigger reviews_set_meta
  before insert or update on public.reviews
  for each row execute function public.set_review_meta();

-- 3) Security: every logged-in customer can READ reviews;
--    you can only write, change or delete YOUR OWN.
alter table public.reviews enable row level security;

drop policy if exists "Logged-in users can read reviews" on public.reviews;
drop policy if exists "Users can add own review"         on public.reviews;
drop policy if exists "Users can edit own review"        on public.reviews;
drop policy if exists "Users can delete own review"      on public.reviews;

create policy "Logged-in users can read reviews"
  on public.reviews for select to authenticated
  using (true);

create policy "Users can add own review"
  on public.reviews for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Users can edit own review"
  on public.reviews for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Users can delete own review"
  on public.reviews for delete to authenticated
  using ((select auth.uid()) = user_id);

grant select, insert, update, delete on public.reviews to authenticated;

-- 4) The average rating per product, as a view (rounded to 1 decimal)
create or replace view public.product_ratings
with (security_invoker = true) as
select
  product_id,
  round(avg(rating)::numeric, 1) as avg_rating,
  count(*)::int                  as review_count
from public.reviews
group by product_id;

grant select on public.product_ratings to authenticated;
