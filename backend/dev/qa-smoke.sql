-- GoKnottiness QA: guest checkout, retries, stock holds, address, and RBAC.
-- DEVELOPMENT ONLY. All test writes are rolled back.
BEGIN;
DO $guard$
BEGIN
 IF to_regclass('public.gk_dev_marker') IS NULL OR NOT EXISTS
  (SELECT 1 FROM public.gk_dev_marker WHERE environment='development' AND project_ref='zxzudirblgbrafizmvha')
 THEN RAISE EXCEPTION 'NOT DEV: QA refused'; END IF;
 IF (SELECT on_hand FROM public.gk_stock WHERE sku='BLK003')<>16
    OR (SELECT reserved FROM public.gk_stock WHERE sku='BLK003')<>0
 THEN RAISE EXCEPTION 'BLK003 baseline changed; QA refused'; END IF;
 IF has_function_privilege('anon','public.gk_place_online_order(text,text,jsonb,uuid)','EXECUTE')
 THEN RAISE EXCEPTION 'Legacy anonymous reservation RPC must stay revoked'; END IF;
END $guard$;
SET LOCAL ROLE anon;
DO $qa$
DECLARE
 request_id uuid:=gen_random_uuid();
 addr jsonb:='{"line1":"10 Example QA Street","line2":"","landmark":"","city":"Chennai","state":"Tamil Nadu","postal_code":"600001"}';
 first jsonb; retry jsonb; rejected boolean:=false;
BEGIN
 first:=public.gk_place_online_order_guest('QA Test Customer','9000000001',
  addr,'[{"sku":"BLK003","qty":2}]'::jsonb,request_id);
 retry:=public.gk_place_online_order_guest('QA Test Customer','9000000001',
  addr,'[{"sku":"BLK003","qty":2}]'::jsonb,request_id);
 IF first->>'order_id' IS DISTINCT FROM retry->>'order_id'
    OR first->>'total_inr'<>'220' OR retry->>'already_exists'<>'true'
 THEN RAISE EXCEPTION 'Guest checkout, price or idempotent retry failed'; END IF;
 PERFORM set_config('gk.qa_order_id',first->>'order_id',true);
 BEGIN
  PERFORM public.gk_place_online_order_guest('QA Test Customer','9000000001',
   addr,'[{"sku":"BLK003","qty":1}]'::jsonb,request_id);
 EXCEPTION WHEN others THEN rejected:=true; END;
 IF NOT rejected THEN RAISE EXCEPTION 'Same ID accepted a different basket'; END IF;
 rejected:=false;
 BEGIN
  PERFORM public.gk_place_online_order_guest('QA Test Customer','9000000002',
   addr,'[{"sku":"BLK003","qty":6}]'::jsonb,gen_random_uuid());
 EXCEPTION WHEN others THEN rejected:=true; END;
 IF NOT rejected THEN RAISE EXCEPTION 'Quantity limit was not enforced'; END IF;
END $qa$;
SET LOCAL ROLE postgres;
DO $verify$
DECLARE order_id uuid:=current_setting('gk.qa_order_id')::uuid;
BEGIN
 IF (SELECT reserved FROM public.gk_stock WHERE sku='BLK003')<>2
    OR (SELECT on_hand FROM public.gk_stock WHERE sku='BLK003')<>16
 THEN RAISE EXCEPTION 'Hold quantity corrupted'; END IF;
 IF (SELECT count(*) FROM public.gk_orders o WHERE o.id=order_id)<>1
    OR (SELECT count(*) FROM public.gk_order_delivery_addresses a WHERE a.order_id=order_id)<>1
    OR (SELECT count(*) FROM public.gk_order_lines l WHERE l.order_id=order_id)<>1
    OR (SELECT count(*) FROM public.gk_stock_events e WHERE e.order_id=order_id AND e.event_kind='online_hold')<>1
 THEN RAISE EXCEPTION 'Order, address, line or ledger event missing'; END IF;
END $verify$;
ROLLBACK;
SELECT 'PASS: all transactional guest checkout tests rolled back' AS qa_result;
