-- Server-only at-most-once PDF receipt delivery audit for production rollout.
-- Deploy only after receipt PDF is approved and Meta document template is configured.
CREATE TABLE IF NOT EXISTS public.gk_pdf_receipt_deliveries (
  order_id uuid PRIMARY KEY REFERENCES public.gk_orders(id) ON DELETE RESTRICT,
  status text NOT NULL CHECK(status IN ('processing','accepted','failed')),
  provider_message_id text,
  attempted_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  last_error text NOT NULL DEFAULT ''
);
ALTER TABLE public.gk_pdf_receipt_deliveries ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.gk_pdf_receipt_deliveries FROM public,anon,authenticated;
COMMENT ON TABLE public.gk_pdf_receipt_deliveries IS 'Server-only idempotency and audit state for Meta PDF receipt delivery.';
