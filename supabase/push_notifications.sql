-- =====================================================================
-- Feature 17: Push notifications (order shipped)
-- Paste this whole file into Supabase -> SQL Editor -> New query -> Run.
-- It is safe to run more than once.
-- Needs: profiles.sql, orders.sql and order_status.sql to be run before.
-- =====================================================================

-- 1) pg_net lets the database make web requests (this is Supabase's own
--    "database webhook" engine). We use it to call Expo's push service.
create extension if not exists pg_net;

-- 2) Where the phone's push token is saved
alter table public.profiles add column if not exists push_token text;

-- 3) The app saves the token through this function (instead of a plain update) so that:
--    - a token belongs to ONE user only (if someone else logs in on the same phone,
--      the old owner stops receiving pushes on it)
--    - passing null removes the token (used when logging out)
create or replace function public.set_push_token(p_token text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select auth.uid()) is null then
    raise exception 'Not signed in';
  end if;

  if p_token is not null then
    update public.profiles set push_token = null
    where push_token = p_token and id <> (select auth.uid());
  end if;

  update public.profiles
  set push_token = p_token
  where id = (select auth.uid());
end;
$$;

revoke all on function public.set_push_token(text) from public, anon;
grant execute on function public.set_push_token(text) to authenticated;

-- 4) When an order's status BECOMES 'shipped', send a push to its owner.
--    It POSTs to https://exp.host/--/api/v2/push/send (Expo's push service).
create or replace function public.notify_order_shipped()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_token text;
begin
  select push_token into v_token from public.profiles where id = new.user_id;

  if v_token is not null and v_token <> '' then
    -- A problem with the push must NEVER stop the order from being updated
    begin
      perform net.http_post(
        url     := 'https://exp.host/--/api/v2/push/send',
        headers := jsonb_build_object(
          'Content-Type', 'application/json',
          'Accept', 'application/json'
        ),
        body    := jsonb_build_object(
          'to', v_token,
          'title', 'Your order is on the way 🚚',
          'body', 'Order #' || upper(left(new.id::text, 8)) || ' has been shipped.',
          'sound', 'default',
          'channelId', 'default',
          'data', jsonb_build_object('orderId', new.id, 'status', new.status)
        )
      );
    exception when others then
      raise warning 'Push notification failed: %', sqlerrm;
    end;
  end if;

  return new;
end;
$$;

drop trigger if exists orders_notify_shipped on public.orders;

create trigger orders_notify_shipped
  after update of status on public.orders
  for each row
  when (new.status = 'shipped' and old.status is distinct from new.status)
  execute function public.notify_order_shipped();
