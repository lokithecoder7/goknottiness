-- Repeatable development smoke tests. No persistent sale or reservation is created.
-- Run as a database administrator against goknottiness-dev only.
begin;
do $gk_safe$
begin
  if to_regclass('public.gk_dev_marker') is null
     or not exists(select 1 from public.gk_dev_marker
                   where environment='development'
                     and project_ref='zxzudirblgbrafizmvha')
  then raise exception 'NOT DEV: QA smoke test refused'; end if;
  if (select on_hand from public.gk_stock where sku='BLK003')<>16
  then raise exception 'BLK003 baseline differs from 16'; end if;
end $gk_safe$;
set local role anon;
do $qa$
declare a jsonb; b jsonb; rejected boolean:=false;
begin
 a:=public.gk_place_online_order('QA Checkout Test','9000000001',
   '[{"sku":"BLK003","qty":2}]'::jsonb,
   'ba000000-0000-4000-8000-000000000001'::uuid);
 b:=public.gk_place_online_order('QA Checkout Test','9000000001',
   '[{"sku":"BLK003","qty":2}]'::jsonb,
   'ba000000-0000-4000-8000-000000000001'::uuid);
 if a->>'order_id' is distinct from b->>'order_id'
    or a->>'total_inr'<>'220' or b->>'already_exists'<>'true'
 then raise exception 'Reservation, pricing, or idempotency failed'; end if;
 begin
   perform public.gk_place_online_order('QA Checkout Test','9000000002',
   '[{"sku":"BLK003","qty":6}]'::jsonb,
   'ba000000-0000-4000-8000-000000000002'::uuid);
 exception when others then rejected:=true; end;
 if not rejected then raise exception 'Quantity limit not enforced'; end if;
end $qa$;
set local role postgres;
do $qa$
begin
 if (select reserved from public.gk_stock where sku='BLK003')<>2
    or (select on_hand from public.gk_stock where sku='BLK003')<>16
    or (select count(*) from public.gk_orders where channel='online')<>1
    or (select count(*) from public.gk_stock_events where event_kind='online_hold')<>1
 then raise exception 'Reservation ledger inconsistency'; end if;
end $qa$;
rollback;
