-- =====================================================================
-- Feature 13: Live order updates (Supabase Realtime)
-- Paste this whole file into Supabase -> SQL Editor -> New query -> Run.
-- Run orders.sql and order_status.sql first. Safe to run more than once.
-- =====================================================================

-- 1) Turn Realtime ON for the orders table
--    (same as Database -> Publications -> supabase_realtime -> toggle "orders")
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'orders'
  ) then
    alter publication supabase_realtime add table public.orders;
  end if;
end
$$;

-- 2) Send the OLD row too, so the app can tell that the STATUS changed
--    (and not, for example, only the payment status)
alter table public.orders replica identity full;

-- Realtime respects the security rules from orders.sql: each user only receives
-- changes to their OWN orders.
