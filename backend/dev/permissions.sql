-- DEVELOPMENT ONLY: allow test visitors to place dummy online reservations.
-- Do NOT grant this to anonymous users in production without a full anti-abuse review.
grant execute on function public.gk_place_online_order(text,text,jsonb,uuid) to anon;
