-- =====================================================================
-- Feature 12: Order status as a Postgres enum
-- Paste this whole file into Supabase -> SQL Editor -> New query -> Run.
-- Run orders.sql first. Your existing orders are kept. Safe to run more than once.
-- =====================================================================

-- 1) The enum: an order moves pending -> shipped -> delivered (or can be cancelled)
do $$
begin
  if not exists (
    select 1 from pg_type t join pg_namespace n on n.oid = t.typnamespace
    where t.typname = 'order_status' and n.nspname = 'public'
  ) then
    create type public.order_status as enum ('pending', 'shipped', 'delivered', 'cancelled');
  end if;
end
$$;

-- 2) Switch orders.status from text to the enum (only if it is still text)
do $$
begin
  if (select data_type from information_schema.columns
      where table_schema = 'public' and table_name = 'orders' and column_name = 'status') = 'text' then

    alter table public.orders drop constraint if exists orders_status_check;
    alter table public.orders alter column status drop default;
    alter table public.orders
      alter column status type public.order_status
      using (case when status = 'confirmed' then 'pending' else status end)::public.order_status;
    alter table public.orders alter column status set default 'pending';
  end if;
end
$$;

-- 3) Newest orders first is fast for each user's history
create index if not exists orders_user_created_idx on public.orders (user_id, created_at desc);

-- The security rules (RLS) from orders.sql stay in place:
--   users can read only their OWN orders  ->  using (auth.uid() = user_id)
--   nobody can change an order's status from the app (only you, in the dashboard, or the shop's staff)
