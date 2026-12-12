-- Verified source schema, no customer/stock data or credentials.
-- GoKnottiness free-tier commerce database. PostgreSQL / Supabase.
-- Run once as the project owner in the SQL editor. This file contains no passwords or private keys.
-- Staff access is enforced in PostgreSQL; the public website NEVER receives a secret/service-role key.

create extension if not exists pgcrypto;

create table if not exists public.gk_products (
  id integer primary key check (id between 0 and 16),
  name text not null unique,
  mrp_inr integer not null check (mrp_inr >= 0),
  active boolean not null default true
);
create table if not exists public.gk_stock (
  sku text primary key,
  product_id integer not null references public.gk_products(id),
  shade_name text not null default '',
  on_hand integer not null default 0 check (on_hand >= 0),
  reserved integer not null default 0 check (reserved >= 0 and reserved <= on_hand),
  reviewed boolean not null default true,
  source text not null default '',
  notes text not null default '',
  updated_at timestamptz not null default now(),
  constraint gk_sku_format check (sku ~ '^[A-Z0-9-]{3,24}$')
);
create index if not exists gk_stock_product_idx on public.gk_stock(product_id);

create table if not exists public.gk_staff (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null check (role in ('owner','manager','cashier')),
  enabled boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.gk_orders (
  id uuid primary key default gen_random_uuid(),
  receipt_no bigint generated always as identity unique,
  channel text not null check (channel in ('online','pos')),
  status text not null check (status in ('reserved','completed','cancelled','expired','refunded')),
  customer_name text not null,
  customer_phone text not null,
  payment_method text not null default 'pending',
  total_inr integer not null default 0 check (total_inr >= 0),
  reserved_until timestamptz,
  idempotency_key uuid unique,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  completed_at timestamptz
);
create index if not exists gk_orders_status_idx on public.gk_orders(status,created_at desc);
create index if not exists gk_orders_customer_idx on public.gk_orders(customer_phone,created_at desc);

create table if not exists public.gk_order_lines (
  id bigint generated always as identity primary key,
  order_id uuid not null references public.gk_orders(id) on delete cascade,
  sku text not null references public.gk_stock(sku),
  product_id integer not null references public.gk_products(id),
  shade_name text not null,
  quantity integer not null check (quantity between 1 and 99),
  unit_mrp_inr integer not null check (unit_mrp_inr >= 0)
);
create index if not exists gk_order_lines_order_idx on public.gk_order_lines(order_id);

create table if not exists public.gk_stock_events (
  id bigint generated always as identity primary key,
  sku text not null references public.gk_stock(sku),
  delta_on_hand integer not null,
  delta_reserved integer not null default 0,
  event_kind text not null check (event_kind in ('pos_sale','online_hold','online_sale','online_expiry','cancel_hold','adjustment','refund')),
  order_id uuid references public.gk_orders(id),
  actor_id uuid references auth.users(id),
  reason text not null default '',
  created_at timestamptz not null default now()
);
create index if not exists gk_stock_events_recent on public.gk_stock_events(created_at desc);

-- Table defaults: absolutely no anonymous table access. Staff see all business records once authorized.
alter table public.gk_products enable row level security;
alter table public.gk_stock enable row level security;
alter table public.gk_staff enable row level security;
alter table public.gk_orders enable row level security;
alter table public.gk_order_lines enable row level security;
alter table public.gk_stock_events enable row level security;
revoke all on public.gk_products,public.gk_stock,public.gk_staff,public.gk_orders,public.gk_order_lines,public.gk_stock_events from anon,authenticated;
grant select on public.gk_products to anon,authenticated;
grant select on public.gk_stock,public.gk_staff,public.gk_orders,public.gk_order_lines,public.gk_stock_events to authenticated;

-- Permission helper avoids recursive RLS policy checks. Only authenticated users can invoke it.
create or replace function public.gk_is_staff(roles text[] default array['owner','manager','cashier'])
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.gk_staff s
    where s.user_id = (select auth.uid()) and s.enabled and s.role = any(roles)
  );
$$;
revoke execute on function public.gk_is_staff(text[]) from public,anon;
grant execute on function public.gk_is_staff(text[]) to authenticated;

create policy gk_products_public_read on public.gk_products for select to anon,authenticated using (active);
create policy gk_staff_inventory_read on public.gk_stock for select to authenticated using (public.gk_is_staff());
create policy gk_staff_members_self_read on public.gk_staff for select to authenticated using (user_id=auth.uid());
create policy gk_staff_orders_read on public.gk_orders for select to authenticated using (public.gk_is_staff());
create policy gk_staff_order_lines_read on public.gk_order_lines for select to authenticated using (public.gk_is_staff());
create policy gk_staff_events_read on public.gk_stock_events for select to authenticated using (public.gk_is_staff());

-- Mutations happen ONLY through bounded, audited functions.
-- Default PUBLIC execute is dangerous for SECURITY DEFINER functions: revoke it explicitly.
create or replace function public.gk_expire_holds()
returns integer language plpgsql security definer set search_path = '' as $$
declare order_row record; item record; expired_count integer := 0;
begin
  for order_row in
    select id from public.gk_orders
    where channel='online' and status='reserved' and reserved_until < now()
    order by created_at, id for update skip locked
  loop
    for item in select sku,quantity from public.gk_order_lines where order_id=order_row.id order by sku loop
      update public.gk_stock set reserved=reserved-item.quantity,updated_at=now()
      where sku=item.sku and reserved>=item.quantity;
      if not found then raise exception 'Hold ledger inconsistency for %', item.sku; end if;
      insert into public.gk_stock_events(sku,delta_on_hand,delta_reserved,event_kind,order_id,reason)
      values(item.sku,0,-item.quantity,'online_expiry',order_row.id,'Reservation expired');
    end loop;
    update public.gk_orders set status='expired' where id=order_row.id;
    expired_count:=expired_count+1;
  end loop;
  return expired_count;
end;$$;
revoke execute on function public.gk_expire_holds() from public,anon,authenticated;

-- Safe anonymous stock view; no personal data, inventory notes, or staff details are exposed.
create or replace function public.gk_available_stock()
returns table(sku text, available integer)
language plpgsql security definer set search_path = '' as $$
begin
  perform public.gk_expire_holds();
  return query select s.sku,
    case when s.reviewed and p.active then greatest(s.on_hand-s.reserved,0) else 0 end::integer
  from public.gk_stock s join public.gk_products p on p.id=s.product_id;
end;$$;
revoke execute on function public.gk_available_stock() from public;
grant execute on function public.gk_available_stock() to anon,authenticated;

-- Reserve stock for a short online order, subject to a minimal per-phone cooldown.
-- No online payment is processed here. Staff must confirm the actual sale.
create or replace function public.gk_place_online_order(
  p_name text,p_phone text,p_lines jsonb,p_request_id uuid
) returns jsonb language plpgsql security definer set search_path = '' as $$
declare item record; stockrow public.gk_stock%rowtype; orderid uuid; until_time timestamptz; total integer := 0; n integer := 0;
begin
  if length(btrim(coalesce(p_name,''))) not between 2 and 80 then raise exception 'Enter a valid name'; end if;
  if coalesce(p_phone,'') !~ '^[0-9+ ()-]{8,18}$' then raise exception 'Enter a valid phone number'; end if;
  if p_request_id is null then raise exception 'Order reference required'; end if;
  if jsonb_typeof(p_lines) is distinct from 'array' or jsonb_array_length(p_lines) not between 1 and 8 then
    raise exception 'Choose between 1 and 8 yarn shades';
  end if;
  perform public.gk_expire_holds();
  -- Fast idempotent retry if a browser request was interrupted.
  select id into orderid from public.gk_orders where idempotency_key=p_request_id;
  if orderid is not null then return jsonb_build_object('order_id',orderid,'already_exists',true); end if;
  if (select count(*) from public.gk_orders where channel='online' and customer_phone=btrim(p_phone)
      and status='reserved' and created_at > now()-interval '15 minutes') >= 1 then
    raise exception 'There is already an active order for this phone number';
  end if;
  until_time:=now()+interval '20 minutes';
  insert into public.gk_orders(channel,status,customer_name,customer_phone,reserved_until,idempotency_key)
  values('online','reserved',btrim(p_name),btrim(p_phone),until_time,p_request_id) returning id into orderid;
  for item in
    select upper(btrim(v->>'sku')) as sku, sum((v->>'qty')::integer) as qty
    from jsonb_array_elements(p_lines) v group by upper(btrim(v->>'sku')) order by 1
  loop
    n:=n+1;
    if item.qty not between 1 and 5 then raise exception 'Maximum 5 units per shade'; end if;
    select * into stockrow from public.gk_stock where gk_stock.sku=item.sku for update;
    if not found or not stockrow.reviewed or stockrow.on_hand-stockrow.reserved<item.qty then
      raise exception 'Shade % is unavailable in requested quantity',item.sku;
    end if;
    insert into public.gk_order_lines(order_id,sku,product_id,shade_name,quantity,unit_mrp_inr)
    select orderid,stockrow.sku,stockrow.product_id,stockrow.shade_name,item.qty,p.mrp_inr
    from public.gk_products p where p.id=stockrow.product_id and p.active;
    if not found then raise exception 'Product unavailable'; end if;
    total:=total+item.qty*(select mrp_inr from public.gk_products where id=stockrow.product_id);
    update public.gk_stock set reserved=reserved+item.qty,updated_at=now() where sku=item.sku;
    insert into public.gk_stock_events(sku,delta_on_hand,delta_reserved,event_kind,order_id)
    values(item.sku,0,item.qty,'online_hold',orderid);
  end loop;
  update public.gk_orders set total_inr=total where id=orderid;
  return jsonb_build_object('order_id',orderid,'total_inr',total,'reserved_until',until_time);
end;$$;
revoke execute on function public.gk_place_online_order(text,text,jsonb,uuid) from public;
revoke execute on function public.gk_place_online_order(text,text,jsonb,uuid) from anon,authenticated;

create or replace function public.gk_checkout_pos(
  p_name text,p_phone text,p_method text,p_lines jsonb,p_request_id uuid
) returns jsonb language plpgsql security definer set search_path = '' as $$
declare item record; stockrow public.gk_stock%rowtype; orderid uuid; billno bigint; total integer := 0;
begin
  if not public.gk_is_staff() then raise exception 'Not authorized'; end if;
  if length(btrim(coalesce(p_name,''))) not between 2 and 80 then raise exception 'Enter customer name'; end if;
  if coalesce(p_phone,'') !~ '^[0-9+ ()-]{8,18}$' then raise exception 'Enter a valid phone number'; end if;
  if p_method not in ('cash','upi','card','other') then raise exception 'Invalid payment method'; end if;
  if p_request_id is null then raise exception 'Bill reference required'; end if;
  if jsonb_typeof(p_lines) is distinct from 'array' or jsonb_array_length(p_lines) not between 1 and 30 then raise exception 'Invalid bill lines'; end if;
  perform public.gk_expire_holds();
  select id,receipt_no into orderid,billno from public.gk_orders where idempotency_key=p_request_id;
  if orderid is not null then return jsonb_build_object('order_id',orderid,'receipt_no',billno,'already_exists',true); end if;
  insert into public.gk_orders(channel,status,customer_name,customer_phone,payment_method,created_by,idempotency_key,completed_at)
  values('pos','completed',btrim(p_name),btrim(p_phone),p_method,auth.uid(),p_request_id,now())
  returning id,receipt_no into orderid,billno;
  for item in
    select upper(btrim(v->>'sku')) as sku, sum((v->>'qty')::integer) as qty
    from jsonb_array_elements(p_lines) v group by upper(btrim(v->>'sku')) order by 1
  loop
    if item.qty not between 1 and 99 then raise exception 'Invalid quantity for %',item.sku; end if;
    select * into stockrow from public.gk_stock where gk_stock.sku=item.sku for update;
    if not found or not stockrow.reviewed or stockrow.on_hand-stockrow.reserved<item.qty then raise exception 'Insufficient available stock for %',item.sku; end if;
    insert into public.gk_order_lines(order_id,sku,product_id,shade_name,quantity,unit_mrp_inr)
    select orderid,item.sku,stockrow.product_id,stockrow.shade_name,item.qty,mrp_inr
    from public.gk_products where id=stockrow.product_id and active;
    if not found then raise exception 'Product inactive'; end if;
    total:=total+item.qty*(select mrp_inr from public.gk_products where id=stockrow.product_id);
    update public.gk_stock set on_hand=on_hand-item.qty,updated_at=now() where sku=item.sku;
    insert into public.gk_stock_events(sku,delta_on_hand,delta_reserved,event_kind,order_id,actor_id)
    values(item.sku,-item.qty,0,'pos_sale',orderid,auth.uid());
  end loop;
  update public.gk_orders set total_inr=total where id=orderid;
  return jsonb_build_object('order_id',orderid,'receipt_no',billno,'total_inr',total);
end;$$;
revoke execute on function public.gk_checkout_pos(text,text,text,jsonb,uuid) from public,anon;
grant execute on function public.gk_checkout_pos(text,text,text,jsonb,uuid) to authenticated;

-- Staff confirms online pickup/payment; converts reserved quantity into sold units.
create or replace function public.gk_confirm_online_order(p_order_id uuid,p_method text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare ord public.gk_orders%rowtype; item record;
begin
  if not public.gk_is_staff() then raise exception 'Not authorized'; end if;
  if p_method not in ('cash','upi','card','other') then raise exception 'Invalid payment method'; end if;
  select * into ord from public.gk_orders where id=p_order_id for update;
  if not found or ord.channel <> 'online' then raise exception 'Order not found'; end if;
  if ord.status='completed' then return jsonb_build_object('order_id',ord.id,'already_exists',true); end if;
  if ord.status <> 'reserved' or ord.reserved_until < now() then raise exception 'Reservation expired or cancelled'; end if;
  for item in select sku,quantity from public.gk_order_lines where order_id=ord.id order by sku loop
    update public.gk_stock set on_hand=on_hand-item.quantity,reserved=reserved-item.quantity,updated_at=now()
      where sku=item.sku and reserved>=item.quantity and on_hand>=item.quantity;
    if not found then raise exception 'Reservation quantity inconsistent for %',item.sku; end if;
    insert into public.gk_stock_events(sku,delta_on_hand,delta_reserved,event_kind,order_id,actor_id)
      values(item.sku,-item.quantity,-item.quantity,'online_sale',ord.id,auth.uid());
  end loop;
  update public.gk_orders set status='completed',payment_method=p_method,completed_at=now(),created_by=auth.uid() where id=ord.id;
  return jsonb_build_object('order_id',ord.id,'total_inr',ord.total_inr,'receipt_no',ord.receipt_no);
end;$$;
revoke execute on function public.gk_confirm_online_order(uuid,text) from public,anon;
grant execute on function public.gk_confirm_online_order(uuid,text) to authenticated;

create or replace function public.gk_cancel_online_order(p_order_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare ord public.gk_orders%rowtype; item record;
begin
  if not public.gk_is_staff() then raise exception 'Not authorized'; end if;
  select * into ord from public.gk_orders where id=p_order_id for update;
  if not found or ord.channel<>'online' or ord.status<>'reserved' then raise exception 'Not a cancellable order'; end if;
  for item in select sku,quantity from public.gk_order_lines where order_id=ord.id order by sku loop
    update public.gk_stock set reserved=reserved-item.quantity,updated_at=now() where sku=item.sku and reserved>=item.quantity;
    if not found then raise exception 'Reservation quantity inconsistent for %',item.sku; end if;
    insert into public.gk_stock_events(sku,delta_on_hand,delta_reserved,event_kind,order_id,actor_id)
      values(item.sku,0,-item.quantity,'cancel_hold',ord.id,auth.uid());
  end loop;
  update public.gk_orders set status='cancelled' where id=ord.id;
end;$$;
revoke execute on function public.gk_cancel_online_order(uuid) from public,anon;
grant execute on function public.gk_cancel_online_order(uuid) to authenticated;

-- Owner/manager adjust stock after recount, delivery or returns; full history preserved.
create or replace function public.gk_adjust_stock(p_sku text,p_new_quantity integer,p_reason text,p_mark_reviewed boolean default null)
returns void language plpgsql security definer set search_path = '' as $$
declare s public.gk_stock%rowtype;
begin
  if not public.gk_is_staff(array['owner','manager']) then raise exception 'Only managers can change inventory'; end if;
  if p_new_quantity < 0 or p_new_quantity > 100000 or length(btrim(coalesce(p_reason,''))) < 5 then raise exception 'Invalid stock count or reason'; end if;
  select * into s from public.gk_stock where sku=upper(btrim(p_sku)) for update;
  if not found then raise exception 'SKU not found'; end if;
  if p_new_quantity < s.reserved then raise exception 'Cannot set stock below existing online holds'; end if;
  update public.gk_stock set on_hand=p_new_quantity,reviewed=coalesce(p_mark_reviewed,s.reviewed),updated_at=now()
    where sku=s.sku;
  insert into public.gk_stock_events(sku,delta_on_hand,delta_reserved,event_kind,actor_id,reason)
    values(s.sku,p_new_quantity-s.on_hand,0,'adjustment',auth.uid(),btrim(p_reason));
end;$$;
revoke execute on function public.gk_adjust_stock(text,integer,text,boolean) from public,anon;
grant execute on function public.gk_adjust_stock(text,integer,text,boolean) to authenticated;

-- Readable staff roles, but only members themselves can see their row. No customer PII in public stock RPC.
-- Optional scheduled cleanup can be added later using Supabase Cron. Public stock requests also release expired holds.
