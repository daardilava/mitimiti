-- Invite codes last 30 days instead of 7. On 2026-12-04 every couple space without a partner (16 of 19) had an
-- expired code: the partner often opens the invite after a week. Codes stay single-use (cleared on join) and
-- join_household() keeps its rate limit (5 tries per 10 minutes per person), so a longer life adds little guessing room.
-- Same bodies as before (create_household from 20261017000000_couple_account.sql, regenerate_join_code from
-- 20261015000000_init.sql) with only the interval changed. src/lib/joinCode.ts › JOIN_CODE_DAYS says the same.

create or replace function create_household(
  p_my_name text,
  p_partner_name text,
  p_currency currency_code default 'COP',
  p_default_split split_mode default 'half',
  p_default_pct smallint default 60
) returns households
language plpgsql security definer set search_path = public as $$
declare
  h households;
  me text := requesting_user_id();
  my_name text := trim(coalesce(p_my_name, ''));
  partner_name text := trim(coalesce(p_partner_name, ''));
begin
  if me is null then raise exception 'not_authenticated'; end if;
  if exists (select 1 from members where user_id = me) then raise exception 'already_in_household'; end if;
  if my_name = '' or partner_name = '' then raise exception 'name_required'; end if;
  if length(my_name) > 40 or length(partner_name) > 40 then raise exception 'name_too_long'; end if;
  if p_default_split not in ('half', 'pct') then raise exception 'invalid_split'; end if;
  if p_default_pct not between 30 and 70 then raise exception 'invalid_pct'; end if;

  insert into households (name, invited_name, currency, default_split, default_pct, join_code, join_code_expires_at)
  values (my_name || ' y ' || partner_name, partner_name, p_currency, p_default_split, p_default_pct,
          new_join_code(), now() + interval '30 days')
  returning * into h;

  insert into members (household_id, user_id, display_name, role) values (h.id, me, my_name, 'owner');
  insert into profiles (id, display_name) values (me, my_name)
    on conflict (id) do update set display_name = excluded.display_name;
  return h;
end $$;

create or replace function regenerate_join_code() returns text
language plpgsql security definer set search_path = public as $$
declare
  h uuid := my_household();
  code text := new_join_code();
begin
  if h is null then raise exception 'not_in_household'; end if;
  if (select count(*) from members where household_id = h) >= 2 then raise exception 'household_full'; end if;
  update households set join_code = code, join_code_expires_at = now() + interval '30 days' where id = h;
  return code;
end $$;
