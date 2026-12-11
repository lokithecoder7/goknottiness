# GoKnottiness — automatic WhatsApp POS receipts

## Architecture

The staff checkout continues to save a sale through the existing transaction-safe `gk_checkout_pos` RPC. After the database returns the saved order ID, and **only if the customer agreed to a WhatsApp receipt**, the staff client calls `POST /functions/v1/gk-send-pos-receipt` with that order ID. A business-issued staff JWT authorizes the call.

The Edge Function authenticates the staff session, checks that the caller created the completed POS sale, loads the receipt, products and quantities from Supabase (not the browser), and submits a Meta WhatsApp Cloud API **utility message template**. If the Meta API rejects it, the receipt can still be printed or manually shared. A WhatsApp failure never reverses, replays, or modifies the bill or stock.

The `gk_whatsapp_deliveries` table enforces **at most one automatic Meta submission attempt per order**. This is intentionally not an automatic retry queue: a timed-out call might already have been received by Meta; resending could duplicate the receipt. The statuses are `processing`, `submitted` (accepted by Meta, not proof of delivery), and `failed`. The table has RLS enabled and no direct client grants. Staff reads/writes it only through the authenticated Edge Function.

**Important:** This initial implementation invokes the Edge Function from the staff browser immediately after a successful sale. If the browser closes before that request starts, no automatic message is queued. A later, durable webhook/outbox processor would be needed for guaranteed eventual dispatch. Meta delivery receipts and customer read receipts require a Meta webhook.

## Required Meta Business Platform configuration

These secrets must exist in **Supabase Edge Function secrets** for this project, never in the public website or GitHub:

- `WA_ACCESS_TOKEN` — server-side Meta system-user token with `whatsapp_business_messaging` permission.
- `WA_PHONE_NUMBER_ID` — Meta Cloud API business phone-number ID (numeric; not the visible phone number).
- `WA_TEMPLATE_NAME` — name of the **approved utility template**, e.g. `goknottiness_receipt_v1`.
- `WA_TEMPLATE_LANGUAGE` — template language code, e.g. `en` (default `en`).
- `WA_GRAPH_VERSION` — supported Graph API version, e.g. `v24.0` (default `v24.0`; update as Meta deprecates versions).

Meta must approve the utility template before it can initiate receipts outside an open customer-service conversation. Delivery may incur Meta messaging charges depending on template category and recipient.

### Suggested utility template (body; exactly six variables)

> Hi {{1}}, thank you for shopping at GoKnottiness!
>
> Receipt number: {{2}}
>
> Purchased shades: {{3}}
>
> Total amount: ₹{{4}}
>
> Payment method: {{5}}
>
> Purchase date: {{6}}
>
> This message confirms your purchase at GoKnottiness, Electronic City, Bengaluru. goknottiness.com

Parameter order is fixed: (1) customer name, (2) saved receipt number, (3) itemized description from saved order lines, (4) total amount without currency prefix, (5) payment method, (6) India-local purchase date. For very long baskets, the item parameter explicitly notes remaining shades and directs the customer to the complete paper receipt; it never silently alters billed totals.

**The actual approved template name, language, number of body placeholders, and fixed wording must match the sending payload.** The Edge Function does not create Meta templates or Meta accounts.

## Safety and support

- Consent checkbox starts **unchecked**. The cashier must attest to the customer's agreement before any automatic submission.
- All sending is server-side. Tokens and secret API keys are never exposed in browser code.
- Only the staff account that saved the POS bill can request its receipt.
- No WhatsApp request is made for orders that are not completed POS sales.
- The receipt sender never trusts browser-supplied amount, products, name, or phone.
- Missing Meta configuration returns `not_configured`; billing remains operational and the staff UI offers the existing manual WhatsApp share link.
- Meta returning a message ID gives `submitted`, not `delivered`. Without webhook status handling, delivery confirmation cannot be claimed.
- The receipt delivery table and Edge Function are deployed; production end-to-end sending still requires Meta credentials and an approved template, plus a real consented test transaction.

## Database migration reference

Executed via Supabase migration `add_pos_whatsapp_receipt_delivery_log`:

```sql
create table public.gk_whatsapp_deliveries (
  order_id uuid primary key references public.gk_orders(id) on delete restrict,
  status text not null check(status in ('processing','submitted','failed')),
  template_name text,
  message_id text,
  last_error text,
  consent_at timestamptz not null default now(),
  attempted_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.gk_whatsapp_deliveries enable row level security;
revoke all on public.gk_whatsapp_deliveries from public, anon, authenticated;
grant select, insert, update on public.gk_whatsapp_deliveries to service_role;
```
