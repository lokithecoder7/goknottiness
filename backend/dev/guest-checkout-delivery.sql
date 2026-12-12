-- GoKnottiness development ONLY: guest checkout with delivery address, no SMS OTP.
DO $dev_guard$
BEGIN
 IF to_regclass('public.gk_dev_marker') IS NULL OR NOT EXISTS
  (SELECT 1 FROM public.gk_dev_marker
   WHERE environment='development' AND project_ref='zxzudirblgbrafizmvha')
 THEN RAISE EXCEPTION 'NOT THE GOKNOTTINESS DEVELOPMENT PROJECT'; END IF;
END $dev_guard$;

-- Guest orders have no auth.users account. Staff can still read their address via RLS.
ALTER TABLE public.gk_order_delivery_addresses
 ALTER COLUMN customer_user_id DROP NOT NULL;
COMMENT ON COLUMN public.gk_order_delivery_addresses.customer_user_id
 IS 'Nullable for guest checkout; when present identifies the OTP-authenticated customer.';
-- Existing read policy: customer_user_id=auth.uid() OR gk_is_staff().
-- For guest rows with NULL customer_user_id, ONLY gk_is_staff() grants read.
-- Anonymous reads/writes remain revoked.

CREATE OR REPLACE FUNCTION public.gk_place_online_order_guest(
 p_name text, p_phone text, p_address jsonb, p_lines jsonb, p_request_id uuid
) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO ''
AS $function$
DECLARE
 v_name text; v_phone text; v_line1 text; v_line2 text; v_landmark text;
 v_city text; v_state text; v_postal text;
 v_existing public.gk_orders%rowtype;
 v_addr public.gk_order_delivery_addresses%rowtype;
 v_response jsonb; v_order_id uuid;
BEGIN
 -- Hard guard against accidentally moving a DEV-only anonymous endpoint to production.
 IF to_regclass('public.gk_dev_marker') IS NULL OR NOT EXISTS
  (SELECT 1 FROM public.gk_dev_marker
   WHERE environment='development' AND project_ref='zxzudirblgbrafizmvha')
 THEN RAISE EXCEPTION 'Guest checkout not enabled in this environment'; END IF;

 v_name:=btrim(coalesce(p_name,''));
 IF length(v_name) NOT BETWEEN 2 AND 80 THEN RAISE EXCEPTION 'Enter a valid name'; END IF;
 IF btrim(coalesce(p_phone,'')) !~ '^[6-9][0-9]{9}$' THEN
  RAISE EXCEPTION 'Enter a valid 10-digit Indian mobile number';
 END IF;
 v_phone:='+91'||btrim(p_phone);
 IF p_request_id IS NULL THEN RAISE EXCEPTION 'Order reference required'; END IF;

 IF jsonb_typeof(p_address) IS DISTINCT FROM 'object' THEN
  RAISE EXCEPTION 'Delivery address required';
 END IF;
 v_line1:=btrim(coalesce(p_address->>'line1',''));
 v_line2:=btrim(coalesce(p_address->>'line2',''));
 v_landmark:=btrim(coalesce(p_address->>'landmark',''));
 v_city:=btrim(coalesce(p_address->>'city',''));
 v_state:=btrim(coalesce(p_address->>'state',''));
 v_postal:=btrim(coalesce(p_address->>'postal_code',''));
 IF char_length(v_line1) NOT BETWEEN 8 AND 180 OR char_length(v_line2)>180
  OR char_length(v_landmark)>120 OR char_length(v_city) NOT BETWEEN 2 AND 80
  OR char_length(v_state) NOT BETWEEN 2 AND 80
  OR v_postal !~ '^[1-9][0-9]{5}$'
 THEN RAISE EXCEPTION 'Enter a complete delivery address and valid six-digit PIN code'; END IF;

 -- Idempotency: UUID belongs to this exact guest request, not any other customer.
 -- No anonymous database SELECT or address access is granted.
 SELECT * INTO v_existing FROM public.gk_orders
  WHERE idempotency_key=p_request_id FOR UPDATE;
 IF FOUND THEN
  SELECT * INTO v_addr FROM public.gk_order_delivery_addresses
   WHERE order_id=v_existing.id;
  IF v_existing.channel<>'online' OR v_existing.customer_phone<>v_phone
   OR v_existing.customer_name<>v_name OR v_addr.order_id IS NULL
   OR v_addr.customer_user_id IS NOT NULL
   OR v_addr.line1<>v_line1 OR v_addr.line2<>v_line2
   OR v_addr.landmark<>v_landmark OR v_addr.city<>v_city
   OR v_addr.state<>v_state OR v_addr.postal_code<>v_postal
  THEN RAISE EXCEPTION 'Order reference already belongs to another request'; END IF;
  -- Idempotency also binds the original SKU/quantity basket. A reused UUID
  -- with a changed basket is NOT a valid retry, even for the same customer.
  IF (
    SELECT coalesce(jsonb_object_agg(x.sku,x.qty),'{}'::jsonb)
    FROM (
      SELECT upper(btrim(e->>'sku')) AS sku, sum((e->>'qty')::integer) AS qty
      FROM jsonb_array_elements(p_lines) e
      GROUP BY 1
    ) x
  ) IS DISTINCT FROM (
    SELECT coalesce(jsonb_object_agg(l.sku,l.quantity),'{}'::jsonb)
    FROM public.gk_order_lines l WHERE l.order_id=v_existing.id
  ) THEN
    RAISE EXCEPTION 'Order reference already belongs to a different basket';
  END IF;
  RETURN jsonb_build_object('order_id',v_existing.id,'total_inr',v_existing.total_inr,
   'reserved_until',v_existing.reserved_until,'status',v_existing.status,
   'already_exists',true);
 END IF;

 -- Stock reservation, price, quantity, and 20-min expiry remain server-side.
 -- This call and address INSERT are atomic in the same transaction.
 v_response:=public.gk_place_online_order(v_name,v_phone,p_lines,p_request_id);
 v_order_id:=(v_response->>'order_id')::uuid;
 IF coalesce((v_response->>'already_exists')::boolean,false) THEN
  -- A concurrent or reused request must not expose another customer's order.
  SELECT * INTO v_existing FROM public.gk_orders WHERE id=v_order_id;
  SELECT * INTO v_addr FROM public.gk_order_delivery_addresses WHERE order_id=v_order_id;
  IF v_existing.customer_phone IS DISTINCT FROM v_phone
   OR v_existing.customer_name IS DISTINCT FROM v_name
   OR v_addr.order_id IS NULL OR v_addr.customer_user_id IS NOT NULL
   OR v_addr.line1<>v_line1 OR v_addr.line2<>v_line2
   OR v_addr.landmark<>v_landmark OR v_addr.city<>v_city
   OR v_addr.state<>v_state OR v_addr.postal_code<>v_postal
  THEN RAISE EXCEPTION 'Order reference already belongs to another request'; END IF;
  -- Idempotency also binds the original SKU/quantity basket. A reused UUID
  -- with a changed basket is NOT a valid retry, even for the same customer.
  IF (
    SELECT coalesce(jsonb_object_agg(x.sku,x.qty),'{}'::jsonb)
    FROM (
      SELECT upper(btrim(e->>'sku')) AS sku, sum((e->>'qty')::integer) AS qty
      FROM jsonb_array_elements(p_lines) e
      GROUP BY 1
    ) x
  ) IS DISTINCT FROM (
    SELECT coalesce(jsonb_object_agg(l.sku,l.quantity),'{}'::jsonb)
    FROM public.gk_order_lines l WHERE l.order_id=v_existing.id
  ) THEN
    RAISE EXCEPTION 'Order reference already belongs to a different basket';
  END IF;
  RETURN jsonb_build_object('order_id',v_existing.id,'total_inr',v_existing.total_inr,
   'reserved_until',v_existing.reserved_until,'status',v_existing.status,
   'already_exists',true);
 END IF;
 INSERT INTO public.gk_order_delivery_addresses(
  order_id,customer_user_id,recipient_name,phone,line1,line2,landmark,city,state,postal_code
 ) VALUES (
  v_order_id,NULL,v_name,v_phone,v_line1,v_line2,v_landmark,v_city,v_state,v_postal
 );
 RETURN v_response;
END;
$function$;
REVOKE ALL ON FUNCTION public.gk_place_online_order_guest(text,text,jsonb,jsonb,uuid)
 FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.gk_place_online_order_guest(text,text,jsonb,jsonb,uuid) TO anon;
-- Legacy direct reservation and authenticated-only OTP endpoint aren't used by guests.
REVOKE EXECUTE ON FUNCTION public.gk_place_online_order(text,text,jsonb,uuid)
 FROM PUBLIC,anon,authenticated;
-- Browser must not insert or inspect guest addresses directly.
REVOKE ALL ON TABLE public.gk_order_delivery_addresses FROM PUBLIC,anon;
COMMENT ON FUNCTION public.gk_place_online_order_guest(text,text,jsonb,jsonb,uuid)
 IS 'DEV ONLY: anonymous guest order with validated name, phone, address and lines; atomic stock reservation and saved delivery details. Never assumes payment confirmed.';
