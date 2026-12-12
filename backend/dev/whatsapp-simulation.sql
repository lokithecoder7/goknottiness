-- DEV ONLY. Run against project zxzudirblgbrafizmvha only.
-- WhatsApp test receipt audits never store customer names or phone numbers.
do $gk_guard$ begin
  if to_regclass('public.gk_dev_marker') is null or
     not exists(select 1 from public.gk_dev_marker
                where environment='development'
                  and project_ref='zxzudirblgbrafizmvha')
  then raise exception 'Not GoKnottiness development — refused'; end if;
end $gk_guard$;
create table if not exists public.gk_qa_whatsapp_receipts(
  order_id uuid primary key references public.gk_orders(id) on delete cascade,
  staff_id uuid not null references auth.users(id),
  receipt_no bigint not null,
  item_count integer not null check(item_count between 1 and 300),
  total_inr integer not null check(total_inr>=0),
  status text not null default 'simulated' check(status='simulated'),
  simulated_at timestamptz not null default now()
);
alter table public.gk_qa_whatsapp_receipts enable row level security;
revoke all on table public.gk_qa_whatsapp_receipts from public,anon,authenticated;
grant select,insert on table public.gk_qa_whatsapp_receipts to service_role;
comment on table public.gk_qa_whatsapp_receipts is 'DEV ONLY: server-verified receipt simulations; never sends WhatsApp or stores customer contact details.';
