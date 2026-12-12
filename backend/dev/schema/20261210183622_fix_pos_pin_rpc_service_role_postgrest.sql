-- Verified source schema, no customer/stock data or credentials.
CREATE OR REPLACE FUNCTION public.gk_check_pos_pin(p_passcode text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  s public.gk_pos_pin_gate%rowtype;
BEGIN
  -- PostgREST on PostgreSQL 17 provides the impersonated API role as
  -- current_setting('role'); the removed request.jwt.claim.role is empty.
  IF current_setting('role', true) IS DISTINCT FROM 'service_role' THEN
    RAISE EXCEPTION 'Not authorized';
  END IF;

  SELECT * INTO s FROM public.gk_pos_pin_gate WHERE id=1 FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'POS passcode has not been initialized';
  END IF;
  IF s.locked_until IS NOT NULL AND s.locked_until > now() THEN
    RETURN false;
  END IF;
  IF p_passcode ~ '^[0-9]{4}$'
     AND extensions.crypt(p_passcode, s.pin_hash) = s.pin_hash THEN
    UPDATE public.gk_pos_pin_gate
    SET failed_attempts=0, locked_until=NULL, updated_at=now()
    WHERE id=1;
    RETURN true;
  END IF;
  UPDATE public.gk_pos_pin_gate
  SET failed_attempts=CASE WHEN s.failed_attempts >= 4 THEN 0 ELSE s.failed_attempts+1 END,
      locked_until=CASE WHEN s.failed_attempts >= 4 THEN now()+interval '30 minutes' ELSE NULL END,
      updated_at=now()
  WHERE id=1;
  RETURN false;
END;
$function$;
REVOKE ALL ON FUNCTION public.gk_check_pos_pin(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.gk_check_pos_pin(text) TO service_role;
