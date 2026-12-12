-- Verified source schema, no customer/stock data or credentials.
create table if not exists public.gk_whatsapp_deliveries (
  order_id uuid primary key references public.gk_orders(id) on delete restrict,
  status text not null check (status in ('processing','submitted','failed')),
  template_name text,
  message_id text,
  last_error text,
  consent_at timestamptz not null default now(),
  attempted_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.gk_whatsapp_deliveries enable row level security;
revoke all on table public.gk_whatsapp_deliveries from public, anon, authenticated;
grant select, insert, update on table public.gk_whatsapp_deliveries to service_role;
comment on table public.gk_whatsapp_deliveries is 'At-most-once utility WhatsApp receipt submissions; no public access, only signed-in staff through server function. submitted means accepted by provider, not delivered to handset.';
