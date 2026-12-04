-- Undo a payment. A payment recorded by mistake (wrong amount, tapped twice, never happened) could not be removed,
-- so the balance stayed wrong for good. Either member can undo one, like deleting an expense: the row is soft-deleted
-- (deleted_at), settlements_audit writes the change to audit_log with the actor, and balance_view stops counting it.
-- The couple's households row is locked first, the same lock as record_settlement, so an undo and a new payment
-- never read the balance half-way.

create function delete_settlement(p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
declare
  h uuid := my_household();
begin
  if h is null then raise exception 'not_in_household'; end if;
  perform 1 from households where id = h for update;
  update settlements set deleted_at = now()
  where id = p_id and household_id = h and deleted_at is null;
  if not found then raise exception 'settlement_not_found'; end if;
end $$;

revoke execute on function delete_settlement(uuid) from public, anon;
grant execute on function delete_settlement(uuid) to authenticated;
