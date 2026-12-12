-- Verified source schema, no customer/stock data or credentials.
CREATE OR REPLACE FUNCTION public.gk_phonepe_finalize(p_order_id uuid, p_merchant_order_id text, p_amount_paise bigint, p_payment_method text, p_provider_transaction_id text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  ord public.gk_orders%rowtype;
  pay public.gk_phonepe_payments%rowtype;
  item record;
begin
  -- Callable only using service_role RPC EXECUTE grants, not by public clients.
  if p_payment_method not in ('upi','card','other') then raise exception 'Invalid payment method'; end if;
  select * into ord from public.gk_orders where id=p_order_id for update;
  if not found or ord.channel <> 'online' then raise exception 'Online order not found'; end if;
  select * into pay from public.gk_phonepe_payments where order_id=p_order_id for update;
  if not found or pay.merchant_order_id <> p_merchant_order_id
    or pay.amount_paise <> p_amount_paise or pay.amount_paise <> ord.total_inr::bigint*100 then
    raise exception 'Payment/order identity or amount mismatch';
  end if;
  if pay.state='completed' and ord.status='completed' then
    return jsonb_build_object('result','completed','order_id',ord.id,'receipt_no',ord.receipt_no,'already_completed',true);
  end if;
  if ord.status <> 'reserved' or ord.reserved_until <= now() then
    update public.gk_phonepe_payments
      set state='paid_review',paid_at=coalesce(paid_at,now()),verified_at=now(),
          provider_transaction_id=coalesce(p_provider_transaction_id,provider_transaction_id),
          last_error='Provider confirmed payment after order expired, cancelled or was otherwise completed. Manual review/refund required.',
          updated_at=now()
      where order_id=ord.id;
    return jsonb_build_object('result','paid_review','order_id',ord.id);
  end if;
  -- Stock stays reserved until confirmed; no extra decrement if callback repeats.
  for item in
    select sku,quantity from public.gk_order_lines
    where order_id=ord.id order by sku
  loop
    update public.gk_stock
    set on_hand=on_hand-item.quantity,reserved=reserved-item.quantity,updated_at=now()
    where sku=item.sku and reserved>=item.quantity and on_hand>=item.quantity;
    if not found then raise exception 'Stock ledger inconsistent for %',item.sku; end if;
    insert into public.gk_stock_events(sku,delta_on_hand,delta_reserved,event_kind,order_id,reason)
      values(item.sku,-item.quantity,-item.quantity,'online_sale',ord.id,'PhonePe PG server-verified payment');
  end loop;
  update public.gk_orders
    set status='completed',payment_method=p_payment_method,completed_at=now()
    where id=ord.id;
  update public.gk_phonepe_payments
    set state='completed',paid_at=coalesce(paid_at,now()),verified_at=now(),
        provider_transaction_id=coalesce(p_provider_transaction_id,provider_transaction_id),
        last_error=null,updated_at=now()
    where order_id=ord.id;
  return jsonb_build_object('result','completed','order_id',ord.id,'receipt_no',ord.receipt_no);
end;
$function$;

