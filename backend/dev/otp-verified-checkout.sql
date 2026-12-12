-- GoKnottiness development: OTP-verified customer checkout and postal address.
-- NEVER apply this migration to the production project without a separate rollout.
DO $guard$ BEGIN
  IF to_regclass('public.gk_dev_marker') IS NULL OR NOT EXISTS
    (SELECT 1 FROM public.gk_dev_marker WHERE environment='development' AND project_ref='zxzudirblgbrafizmvha')
  THEN RAISE EXCEPTION 'DEVELOPMENT PROJECT MARKER MISSING'; END IF;
END $guard$;

CREATE TABLE IF NOT EXISTS public.gk_order_delivery_addresses (
  order_id uuid PRIMARY KEY REFERENCES public.gk_orders(id) ON DELETE CASCADE,
  customer_user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
  recipient_name text NOT NULL CHECK (char_length(recipient_name) BETWEEN 2 AND 80),
  phone text NOT NULL CHECK (phone ~ '^\+91[6-9][0-9]{9}$'),
  line1 text NOT NULL CHECK (char_length(line1) BETWEEN 8 AND 180),
  line2 text NOT NULL DEFAULT '' CHECK (char_length(line2) <= 180),
  landmark text NOT NULL DEFAULT '' CHECK (char_length(landmark) <= 120),
  city text NOT NULL CHECK (char_length(city) BETWEEN 2 AND 80),
  state text NOT NULL CHECK (char_length(state) BETWEEN 2 AND 80),
  postal_code text NOT NULL CHECK (postal_code ~ '^[1-9][0-9]{5}$'),
  country_code text NOT NULL DEFAULT 'IN' CHECK (country_code = 'IN'),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS gk_order_delivery_addresses_owner_idx ON public.gk_order_delivery_addresses(customer_user_id);
ALTER TABLE public.gk_order_delivery_addresses ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.gk_order_delivery_addresses FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.gk_order_delivery_addresses TO authenticated;
GRANT SELECT,INSERT,UPDATE,DELETE ON TABLE public.gk_order_delivery_addresses TO service_role;
DROP POLICY IF EXISTS gk_order_delivery_addresses_read ON public.gk_order_delivery_addresses;
CREATE POLICY gk_order_delivery_addresses_read
  ON public.gk_order_delivery_addresses FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = customer_user_id OR public.gk_is_staff());

CREATE OR REPLACE FUNCTION public.gk_place_online_order_verified(
 p_name text, p_address jsonb, p_lines jsonb, p_request_id uuid
) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO ''
AS $function$
DECLARE
 v_uid uuid; v_phone text; v_digits text; v_verified_phone text;
 v_line1 text; v_line2 text; v_landmark text; v_city text; v_state text; v_postal text;
 v_name text; v_order uuid; v_previous uuid; v_result jsonb; v_details public.gk_orders%rowtype;
BEGIN
 IF current_setting('role',true) IS DISTINCT FROM 'authenticated' THEN
   RAISE EXCEPTION 'Sign in with SMS OTP to reserve yarn';
 END IF;
 v_uid := (SELECT auth.uid());
 IF v_uid IS NULL THEN RAISE EXCEPTION 'Authenticated customer session required'; END IF;
 SELECT phone INTO v_phone FROM auth.users
  WHERE id=v_uid AND phone_confirmed_at IS NOT NULL;
 IF v_phone IS NULL THEN RAISE EXCEPTION 'Mobile number must be OTP-verified'; END IF;
 v_digits := regexp_replace(v_phone,'[^0-9]','','g');
 IF v_digits !~ '^91[6-9][0-9]{9}$' THEN
    RAISE EXCEPTION 'Verified Indian mobile number required';
 END IF;
 v_verified_phone := '+'||v_digits;
 IF p_request_id IS NULL THEN RAISE EXCEPTION 'Order reference is required'; END IF;
 v_name := btrim(coalesce(p_name,''));
 IF char_length(v_name) NOT BETWEEN 2 AND 80 THEN RAISE EXCEPTION 'Enter a valid customer name'; END IF;
 IF jsonb_typeof(p_address) IS DISTINCT FROM 'object' THEN RAISE EXCEPTION 'Delivery address required'; END IF;
 v_line1 := btrim(coalesce(p_address->>'line1',''));
 v_line2 := btrim(coalesce(p_address->>'line2',''));
 v_landmark := btrim(coalesce(p_address->>'landmark',''));
 v_city := btrim(coalesce(p_address->>'city',''));
 v_state := btrim(coalesce(p_address->>'state',''));
 v_postal := btrim(coalesce(p_address->>'postal_code',''));
 IF char_length(v_line1) NOT BETWEEN 8 AND 180 OR char_length(v_line2)>180
 OR char_length(v_landmark)>120 OR char_length(v_city) NOT BETWEEN 2 AND 80
 OR char_length(v_state) NOT BETWEEN 2 AND 80 OR v_postal !~ '^[1-9][0-9]{5}$'
 THEN RAISE EXCEPTION 'Enter a complete Indian delivery address and valid six-digit PIN code'; END IF;
 -- Any retry must belong to the same verified customer; never reveal other people's orders.
 SELECT id INTO v_previous FROM public.gk_orders WHERE idempotency_key=p_request_id FOR UPDATE;
 IF v_previous IS NOT NULL THEN
   IF NOT EXISTS (SELECT 1 FROM public.gk_order_delivery_addresses
     WHERE order_id=v_previous AND customer_user_id=v_uid)
   THEN RAISE EXCEPTION 'Order reference already belongs to another request'; END IF;
   SELECT * INTO v_details FROM public.gk_orders WHERE id=v_previous;
   RETURN jsonb_build_object('order_id',v_previous,'total_inr',v_details.total_inr,
     'reserved_until',v_details.reserved_until,'status',v_details.status,'already_exists',true);
 END IF;
 v_result := public.gk_place_online_order(v_name,v_verified_phone,p_lines,p_request_id);
 v_order := (v_result->>'order_id')::uuid;
 IF coalesce((v_result->>'already_exists')::boolean,false) THEN
   IF NOT EXISTS (SELECT 1 FROM public.gk_order_delivery_addresses
     WHERE order_id=v_order AND customer_user_id=v_uid)
   THEN RAISE EXCEPTION 'Order reference already belongs to another request'; END IF;
   RETURN v_result;
 END IF;
 INSERT INTO public.gk_order_delivery_addresses(
   order_id,customer_user_id,recipient_name,phone,line1,line2,landmark,city,state,postal_code,country_code
 ) VALUES (v_order,v_uid,v_name,v_verified_phone,v_line1,v_line2,v_landmark,v_city,v_state,v_postal,'IN');
 RETURN v_result;
END;
$function$;

-- The former anonymous endpoint is deliberately disabled: OTP cannot be bypassed by calling it.
REVOKE EXECUTE ON FUNCTION public.gk_place_online_order(text,text,jsonb,uuid) FROM PUBLIC,anon,authenticated;
REVOKE ALL ON FUNCTION public.gk_place_online_order_verified(text,jsonb,jsonb,uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.gk_place_online_order_verified(text,jsonb,jsonb,uuid) TO authenticated;
COMMENT ON FUNCTION public.gk_place_online_order_verified(text,jsonb,jsonb,uuid)
 IS 'DEV checkout: order phone from OTP-verified auth.users, validates and saves delivery address; browser phone is ignored.';
