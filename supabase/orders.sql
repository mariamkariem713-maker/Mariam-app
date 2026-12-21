-- =====================================================================
-- Features 10 + 11: Checkout, orders and payment method
-- Paste this whole file into Supabase -> SQL Editor -> New query -> Run.
-- Run catalog.sql, product_details.sql and cart.sql first.
-- Safe to run more than once.
-- =====================================================================

-- 1) Orders. Card numbers are NEVER stored: only payment_method + payment_status.
create table if not exists public.orders (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid not null references auth.users (id) on delete cascade,
  status           text not null default 'pending'
                     check (status in ('pending', 'confirmed', 'shipped', 'delivered', 'cancelled')),
  total            numeric(10, 2) not null check (total >= 0),
  delivery_address text not null,
  phone            text,
  payment_method   text not null check (payment_method in ('cod', 'card')),
  payment_status   text not null default 'pending'
                     check (payment_status in ('pending', 'paid', 'failed')),
  created_at       timestamptz not null default now()
);

create index if not exists orders_user_created_idx on public.orders (user_id, created_at desc);

-- 2) The products of each order. Name and price are copied at purchase time,
--    so old orders stay correct even if the product changes later.
create table if not exists public.order_items (
  id          uuid primary key default gen_random_uuid(),
  order_id    uuid not null references public.orders (id) on delete cascade,
  product_id  uuid references public.products (id) on delete set null,
  name        text not null,
  unit_price  numeric(10, 2) not null check (unit_price >= 0),
  qty         integer not null check (qty > 0)
);

create index if not exists order_items_order_id_idx on public.order_items (order_id);

-- 3) Security: users can only READ their own orders.
--    Nobody can insert/update/delete orders from the app: only place_order() below can.
alter table public.orders      enable row level security;
alter table public.order_items enable row level security;

drop policy if exists "Users can view own orders"      on public.orders;
drop policy if exists "Users can view own order items" on public.order_items;

create policy "Users can view own orders"
  on public.orders for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users can view own order items"
  on public.order_items for select to authenticated
  using (exists (
    select 1 from public.orders o
    where o.id = order_items.order_id and o.user_id = (select auth.uid())
  ));

grant select on public.orders, public.order_items to authenticated;

-- 4) place_order(): does everything in ONE transaction. If anything fails, nothing changes.
--    - prices come from the products table (the app's prices are never trusted)
--    - products are locked while checking stock, so two people cannot buy the last item
--    - the order, its items, the stock reduction and the cart clearing all happen together
create or replace function public.place_order(
  p_delivery_address text,
  p_payment_method   text,
  p_phone            text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user     uuid := auth.uid();
  v_order_id uuid;
  v_total    numeric(10, 2) := 0;
  r          record;
begin
  if v_user is null then
    raise exception 'Please log in first.';
  end if;
  if p_delivery_address is null or length(trim(p_delivery_address)) < 5 then
    raise exception 'Please enter a delivery address.';
  end if;
  if p_payment_method is null or p_payment_method not in ('cod', 'card') then
    raise exception 'Invalid payment method.';
  end if;
  if not exists (select 1 from public.cart_items where user_id = v_user) then
    raise exception 'Your cart is empty.';
  end if;

  -- Lock the products in the cart (always in the same order, to avoid deadlocks),
  -- check stock and add up the total from the REAL prices.
  for r in
    select ci.qty, p.name, p.price, p.stock
    from public.cart_items ci
    join public.products p on p.id = ci.product_id
    where ci.user_id = v_user
    order by p.id
    for update of p
  loop
    if r.stock < r.qty then
      raise exception 'Not enough stock for "%": only % left.', r.name, r.stock;
    end if;
    v_total := v_total + r.price * r.qty;
  end loop;

  insert into public.orders (user_id, total, delivery_address, phone, payment_method, payment_status)
  values (
    v_user,
    v_total,
    trim(p_delivery_address),
    nullif(trim(coalesce(p_phone, '')), ''),
    p_payment_method,
    -- Card payments are simulated as paid; cash on delivery is paid later
    case when p_payment_method = 'card' then 'paid' else 'pending' end
  )
  returning id into v_order_id;

  insert into public.order_items (order_id, product_id, name, unit_price, qty)
  select v_order_id, p.id, p.name, p.price, ci.qty
  from public.cart_items ci
  join public.products p on p.id = ci.product_id
  where ci.user_id = v_user;

  update public.products p
  set stock = p.stock - ci.qty
  from public.cart_items ci
  where ci.product_id = p.id and ci.user_id = v_user;

  delete from public.cart_items where user_id = v_user;

  return v_order_id;
end;
$$;

-- Only logged-in users may call it
revoke execute on function public.place_order(text, text, text) from public, anon;
grant  execute on function public.place_order(text, text, text) to authenticated;
