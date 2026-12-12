-- Verified source schema, no customer/stock data or credentials.
-- GoKnottiness PIN sign-in gate. PIN value is deliberately NOT stored in source control.
create table if not exists public.gk_pos_pin_gate (
  id smallint primary key check (id = 1),
  pin_hash text not null,
  failed_attempts integer not null default 0 check (failed_attempts between 0 and 10),
  locked_until timestamptz,
  updated_at timestamptz not null default now()
);
alter table public.gk_pos_pin_gate enable row level security;
revoke all on table public.gk_pos_pin_gate from anon,authenticated;
grant select,insert,update on table public.gk_pos_pin_gate to service_role;
create or replace function public.gk_check_pos_pin(p_passcode text)
returns boolean
language plpgsql security definer set search_path = '' as $$
declare s public.gk_pos_pin_gate%rowtype;
begin
  if coalesce(current_setting('request.jwt.claim.role',true),'') <> 'service_role' then
    raise exception 'Not authorized';
  end if;
  select * into s from public.gk_pos_pin_gate where id=1 for update;
  if not found then raise exception 'POS passcode has not been initialized'; end if;
  if s.locked_until is not null and s.locked_until>now() then
    return false;
  end if;
  if p_passcode ~ '^[0-9]{4}$' and extensions.crypt(p_passcode,s.pin_hash)=s.pin_hash then
    update public.gk_pos_pin_gate set failed_attempts=0,locked_until=null,updated_at=now() where id=1;
    return true;
  end if;
  update public.gk_pos_pin_gate
  set failed_attempts=case when s.failed_attempts>=4 then 0 else s.failed_attempts+1 end,
      locked_until=case when s.failed_attempts>=4 then now()+interval '30 minutes' else null end,
      updated_at=now()
  where id=1;
  return false;
end;$$;
revoke all on function public.gk_check_pos_pin(text) from public,anon,authenticated;
grant execute on function public.gk_check_pos_pin(text) to service_role;
