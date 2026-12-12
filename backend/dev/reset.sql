-- DEV RESET ONLY: never use this file against production.
-- Deletes TEST orders, TEST events, gateway intents, and restores synthetic stock.
begin;
do $gk_safe$
begin
  if to_regclass('public.gk_dev_marker') is null
     or not exists(select 1 from public.gk_dev_marker
                   where environment='development'
                     and project_ref='zxzudirblgbrafizmvha')
  then raise exception 'NOT DEV: QA reset refused'; end if;
  -- The original baseline is synthetic and must not replace manually transcribed stock.
  if exists(select 1 from public.gk_stock where source<>'synthetic-qa') then
    raise exception 'DEV reset refused: manually imported stock would be overwritten; use rollback-only tests'; end if;
  if (select count(*) from public.gk_qa_baseline) < 100
  then raise exception 'QA inventory baseline missing: reset refused'; end if;
end
$gk_safe$;
truncate table public.gk_order_delivery_addresses,
 public.gk_qa_whatsapp_receipts,
 public.gk_phonepe_payments,
 public.gk_whatsapp_deliveries,
 public.gk_stock_events,
 public.gk_order_lines,
 public.gk_orders restart identity;
delete from public.gk_stock s
where not exists(select 1 from public.gk_qa_baseline b where b.sku=s.sku);
update public.gk_stock s
set on_hand=b.on_hand,reserved=0,reviewed=b.reviewed,updated_at=now()
from public.gk_qa_baseline b where b.sku=s.sku;
commit;
