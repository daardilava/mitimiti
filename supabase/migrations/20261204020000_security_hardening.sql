-- Security pass after the 2026-12-04 audit (Supabase security advisor + review of the settle-up change).

-- ─── claim_ai_call: closed ────────────────────────────────────────────────
-- Its only caller, the parse-expense Edge Function, was removed with Gasto rápido on 2026-11-03 and isn't deployed,
-- but signed-in users could still call it through /rest/v1/rpc/claim_ai_call. Nothing needs it, so nobody but the
-- database owner can run it. The function and ai_usage stay (applied migration, kept tested): bringing AI entry back
-- means granting execute to authenticated again in a new migration.
revoke execute on function claim_ai_call() from authenticated;

-- ─── Fixed search_path ────────────────────────────────────────────────────
-- The advisor's function_search_path_mutable: these three resolved names through the caller's search_path. None is
-- security definer, so it wasn't exploitable, but every function now resolves names the same way.
-- requesting_user_id() names everything it uses (auth.jwt(), and pg_catalog is always searched), so it gets an empty one.
alter function requesting_user_id() set search_path = '';
alter function enforce_two_members() set search_path = public;
alter function new_join_code() set search_path = public;

-- ─── record_settlement: the payment date is today ─────────────────────────
-- Since 1.0.2 the app sends the phone's date (src/api/balance.ts › recordSettlement): current_date here is UTC, which
-- dated evening payments in the Americas a day late. The phone's date is taken only within a day of the server's,
-- which covers every time zone (UTC−12 to UTC+14); anything further is a wrong clock or a modified client and would
-- put the payment in another period of Movimientos and Resumen. Same body as 20261018000000_settle_lock.sql otherwise.
create or replace function record_settlement(
  p_amount_minor bigint,
  p_method settle_method,
  p_paid_on date default null
) returns settlements
language plpgsql security definer set search_path = public as $$
declare
  h uuid := my_household();
  me text := requesting_user_id();
  partner text;
  my_net bigint;
  t settlements;
begin
  if h is null then raise exception 'not_in_household'; end if;
  if p_paid_on is not null and p_paid_on not between current_date - 1 and current_date + 1 then
    raise exception 'invalid_paid_on';
  end if;
  perform 1 from households where id = h for update;

  select user_id into partner from members where household_id = h and user_id <> me;
  if partner is null then raise exception 'no_partner'; end if;
  select net_minor into my_net from balance_view where household_id = h and user_id = me;
  if my_net = 0 then raise exception 'nothing_owed'; end if;
  if p_amount_minor <= 0 or p_amount_minor > abs(my_net) then raise exception 'amount_exceeds_balance'; end if;

  insert into settlements (household_id, from_user, to_user, amount_minor, method, paid_on, created_by)
  values (h,
          case when my_net > 0 then partner else me end,
          case when my_net > 0 then me else partner end,
          p_amount_minor, p_method, coalesce(p_paid_on, current_date), me)
  returning * into t;
  return t;
end $$;
