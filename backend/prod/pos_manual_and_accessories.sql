-- Production release of dev-tested staff-only POS manual item functionality.
-- No existing inventory counts or historic orders are rewritten.
create table if not exists public.gk_pos_price_book (
  id bigint generated always as identity primary key,
  item_name text not null unique check (length(btrim(item_name)) between 2 and 100),
  price_inr integer check (price_inr between 1 and 100000),
  unit_label text not null default 'piece'
    check (unit_label in ('piece','pack','pair','2 pairs','set','other')),
  active boolean not null default true
);
alter table public.gk_pos_price_book enable row level security;
revoke all on public.gk_pos_price_book from public, anon, authenticated;
grant select on public.gk_pos_price_book to authenticated;
drop policy if exists gk_pos_price_book_staff_read on public.gk_pos_price_book;
create policy gk_pos_price_book_staff_read on public.gk_pos_price_book
  for select to authenticated using ((select public.gk_is_staff()));

insert into public.gk_pos_price_book(item_name,price_inr,unit_label)
values
  ('Measure tape',50,'piece'),
  ('Hook single',50,'piece'),
  ('D clip gold',70,'pack'),
  ('D clip silver',65,'pack'),
  ('Eye 4mm',10,'2 pairs'),
  ('Eye 6mm',20,'2 pairs'),
  ('Eye 8mm',30,'2 pairs'),
  ('Eye 10mm',40,'2 pairs'),
  ('Magnet button',12,'piece'),
  ('Button',5,'piece'),
  ('Stitch marker',5,'piece'),
  ('Needle',5,'piece'),
  ('Stitch marker with needle set',25,'pack'),
  ('Scissors',70,'piece'),
  ('Green tape',50,'piece'),
  ('Green stick small',5,'piece'),
  ('Green stick large',10,'piece'),
  ('Green wire',7,'piece'),
  ('Bag base small',180,'piece'),
  ('Bag base medium',250,'piece'),
  ('Keychain hook',5,'piece'),
  ('Claw clip big',50,'pair'),
  ('Claw clip small',35,'pair'),
  ('Gemsy Crochet hook set',280,'pack'),
  ('Aluminum Crochet hook set',260,'pack'),
  ('Pipe cleaners',100,'pack'),
  ('Bouquet paper',25,'piece'),
  ('Bouquet card',25,'piece'),
  ('Beads',NULL,'piece'),
  ('Tshirt yarn',NULL,'piece'),
  ('Knit with metallic yarn',NULL,'piece'),
  ('Knit with tshirt yarn',NULL,'piece'),
  ('Ganga rangoli yarn',NULL,'piece')
on conflict(item_name) do update set
  price_inr=excluded.price_inr, unit_label=excluded.unit_label;

create table if not exists public.gk_pos_manual_lines (
  id bigint generated always as identity primary key,
  order_id uuid not null references public.gk_orders(id),
  line_index integer not null check (line_index between 1 and 30),
  item_name text not null check (length(btrim(item_name)) between 2 and 100),
  quantity integer not null check (quantity between 1 and 99),
  unit_price_inr integer not null check (unit_price_inr between 1 and 100000),
  unit_label text not null default 'piece'
    check (unit_label in ('piece','pack','pair','2 pairs','set','other')),
  unique(order_id,line_index)
);
create index if not exists gk_pos_manual_lines_order_id_idx on public.gk_pos_manual_lines(order_id);
alter table public.gk_pos_manual_lines enable row level security;
revoke all on public.gk_pos_manual_lines from public, anon, authenticated;
grant select on public.gk_pos_manual_lines to authenticated;
drop policy if exists gk_pos_manual_lines_staff_read on public.gk_pos_manual_lines;
create policy gk_pos_manual_lines_staff_read on public.gk_pos_manual_lines
  for select to authenticated using ((select public.gk_is_staff()));

-- Existing POS checkout RPC is retained for compatibility with test clients.
create or replace function public.gk_checkout_pos_v2(
  p_name text, p_phone text, p_method text,
  p_lines jsonb, p_manual_lines jsonb, p_request_id uuid
) returns jsonb
language plpgsql security definer set search_path=''
as $function$
declare
  item record;
  stockrow public.gk_stock%rowtype;
  orderid uuid;
  billno bigint;
  total bigint := 0;
  regular_count integer;
  manual_count integer;
begin
  if not public.gk_is_staff() then raise exception 'Not authorized'; end if;
  if length(btrim(coalesce(p_name,''))) not between 2 and 80 then raise exception 'Enter customer name'; end if;
  if coalesce(p_phone,'') !~ '^[0-9+ ()-]{8,18}$' then raise exception 'Enter a valid phone number'; end if;
  if p_method not in ('cash','upi','card','other') then raise exception 'Invalid payment method'; end if;
  if p_request_id is null then raise exception 'Bill reference required'; end if;
  if jsonb_typeof(p_lines) is distinct from 'array' or
     jsonb_typeof(p_manual_lines) is distinct from 'array'
  then raise exception 'Bill lines must be arrays'; end if;
  regular_count:=jsonb_array_length(p_lines);
  manual_count:=jsonb_array_length(p_manual_lines);
  if regular_count+manual_count not between 1 and 30 then raise exception 'A bill must contain 1–30 entries'; end if;
  -- Prevent a retry racing with an in-flight checkout with the same idempotency key.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_request_id::text,0));
  select id,receipt_no into orderid,billno from public.gk_orders where idempotency_key=p_request_id;
  if orderid is not null then
    return jsonb_build_object('order_id',orderid,'receipt_no',billno,'already_exists',true,
      'total_inr',(select total_inr from public.gk_orders where id=orderid));
  end if;
  perform public.gk_expire_holds();
  insert into public.gk_orders(channel,status,customer_name,customer_phone,payment_method,created_by,idempotency_key,completed_at)
  values('pos','completed',btrim(p_name),btrim(p_phone),p_method,auth.uid(),p_request_id,now())
  returning id,receipt_no into orderid,billno;

  for item in
    select upper(btrim(v->>'sku')) as sku, sum((v->>'qty')::integer) as qty
    from jsonb_array_elements(p_lines) v group by upper(btrim(v->>'sku')) order by 1
  loop
    if item.sku is null or item.qty not between 1 and 99 then raise exception 'Invalid tracked item'; end if;
    select * into stockrow from public.gk_stock where gk_stock.sku=item.sku for update;
    if not found or not stockrow.reviewed or stockrow.on_hand-stockrow.reserved<item.qty
    then raise exception 'Insufficient available stock for %',item.sku; end if;
    insert into public.gk_order_lines(order_id,sku,product_id,shade_name,quantity,unit_mrp_inr)
    select orderid,item.sku,stockrow.product_id,stockrow.shade_name,item.qty,mrp_inr
    from public.gk_products where id=stockrow.product_id and active and mrp_inr>0;
    if not found then raise exception 'Product unavailable for %',item.sku; end if;
    total:=total+item.qty*(select mrp_inr from public.gk_products where id=stockrow.product_id);
    update public.gk_stock set on_hand=on_hand-item.qty,updated_at=now() where sku=item.sku;
    insert into public.gk_stock_events(sku,delta_on_hand,delta_reserved,event_kind,order_id,actor_id)
    values(item.sku,-item.qty,0,'pos_sale',orderid,auth.uid());
  end loop;

  for item in
    select j.ordinality::int as line_index,
      btrim(j.v->>'name') as item_name,
      (j.v->>'qty')::integer as qty,
      (j.v->>'price')::integer as price,
      coalesce(nullif(btrim(j.v->>'unit'),''),'piece') as unit_label
    from jsonb_array_elements(p_manual_lines) with ordinality as j(v,ordinality)
    order by j.ordinality
  loop
    if length(coalesce(item.item_name,'')) not between 2 and 100
       or item.qty is null or item.qty not between 1 and 99
       or item.price is null or item.price not between 1 and 100000
       or item.unit_label not in ('piece','pack','pair','2 pairs','set','other')
    then raise exception 'Invalid manual item'; end if;
    insert into public.gk_pos_manual_lines(order_id,line_index,item_name,quantity,unit_price_inr,unit_label)
    values(orderid,item.line_index,item.item_name,item.qty,item.price,item.unit_label);
    total:=total+item.qty*item.price;
  end loop;
  if total>9999999 then raise exception 'Bill total exceeds maximum allowed'; end if;
  update public.gk_orders set total_inr=total::integer where id=orderid;
  return jsonb_build_object('order_id',orderid,'receipt_no',billno,'total_inr',total::integer);
end;
$function$;
revoke execute on function public.gk_checkout_pos_v2(text,text,text,jsonb,jsonb,uuid) from public, anon;
grant execute on function public.gk_checkout_pos_v2(text,text,text,jsonb,jsonb,uuid) to authenticated;

-- Only the existing accessory prices explicitly changed by the owner are corrected.
update public.gk_products set mrp_inr=12
where id=32 and name='Magnet button' and mrp_inr=15;
update public.gk_products set mrp_inr=25
where id=26 and name='Bouquet card single' and mrp_inr=20;

-- Confirmed owner price for Starlite. This changes product pricing only.
UPDATE public.gk_products SET mrp_inr=125, active=true WHERE id=17 AND name='Starlite' AND mrp_inr=0 AND active=false;
