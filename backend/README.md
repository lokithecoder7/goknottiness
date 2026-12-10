# GoKnottiness | Free-tier inventory & POS (staging)

This is a **production-oriented starter**, not a live database deployment. The front end uses the existing Hostinger static hosting. A Supabase Free PostgreSQL project provides one shared inventory ledger. The customer site and private `/staff/` POS are installable Progressive Web Apps (no app-store fees).

## What it does

- `001_schema.sql`: product, SKU/shade stock, staff roles, online reservations, bills, bill items and immutable stock-event history. Anonymous users can read **only** a bounded public stock-availability RPC. Authorized staff can read their business data; stock writes occur only through authenticated, transactional RPCs.
- `002_seed_inventory.sql`: **473 unique shade records** from the December 10, 2026 handwritten stock transcription. Four entries have `reviewed=false` and **cannot be sold**. This is insert-once seed data: re-running never resets quantities for existing SKUs. Initial counted quantity is 456; provisionally sellable is 442.
- `/staff/index.html`: private staff sign-in, point of sale, invoice/receipt printing, inventory adjustments (owner/manager) and online-order confirmations.
- `/checkout.html`: asks for customer name/phone and reserves stock for 20 minutes pending staff confirmation; payment is **not** collected online.
- `assets/customer-stock.js`: availability-aware catalogue and shade UI, activated **only** when the Supabase URL/key have been configured.
- `manifest.webmanifest` and `staff/manifest.webmanifest`: separate installed customer and staff app identity. Offline billing is intentionally **not supported**, to avoid overselling.

## Connection and deployment prerequisites

1. Create/connect a Supabase Free project (500 MB DB limit, project may pause when inactive).
2. Apply `001_schema.sql` and then `002_seed_inventory.sql` in that project's SQL editor.
3. In Supabase Auth, create/invite the first authorized staff account. Grant staff access via SQL using their **actual user ID**:
   ```sql
   insert into public.gk_staff (user_id,role)
   values ('<staff-auth-uuid>', 'owner');
   ```
   New staff accounts are **not authorized by default**. A manager/cashier is added explicitly with the same pattern.
4. Configure `assets/inventory-config.js` with the project's HTTPS URL and **publishable** (public) API key. Never use a secret/service-role key in browser code or GitHub.
5. Verify actual transactions, duplicate-submission behaviour and stock locking against the connected database before enabling public checkout.
6. Turn on abuse protection (e.g., Cloudflare Turnstile validated server-side via an Edge Function) and transactional email/notifications before allowing anonymous public reservations broadly. The current online hold RPC has only a basic per-phone cooldown and is **not sufficient to prevent deliberate reservation abuse**.
7. Disable open staff account signup; allow only explicitly invited accounts. Enable HTTPS, strong authentication and backups. Validate customer consent and privacy procedures before retaining phone numbers.
8. Confirm applicable GST registration, invoicing and consumer-payment requirements with a qualified accountant. Current printable receipt is a **basic sales receipt**, not a legally validated tax invoice.

## Operational rules

- `on_hand` is the physical quantity; `reserved` is held for online orders. Available = `on_hand - reserved` only when `reviewed=true`.
- Online reservation increases `reserved` atomically. POS sale decreases `on_hand` atomically. Online confirmation decreases **both** `on_hand` and `reserved`. Cancellation/expiry restores `reserved` only.
- Review-only rows: `DSR056`, `DSR061`, `PSH035`, `CCY027` (ambiguous/overwritten/missing-catalogue stock-sheet entries). These may be adjusted and reviewed from POS after an actual recount.
- No backend connection => **no** inventory changes. The existing storefront remains an enquiry-only experience, and the staff app shows a setup notice.
- A transaction failure performs **no** partial sale. Never use offline/localStorage stock calculations as the authority.
- Free-tier project pausing means always maintain export/backup records and expect possible availability interruptions.

## Testing scope

Local Chromium tests cover 1440/820/390/320 px responsive POS, login, mocked billing, adjustment, confirmation and no horizontal overflow. Syntax/data checks validate JavaScript and the seed. **Postgres functions have not yet been run against a live Supabase project**, and the static website has not been redeployed. No fake sample sales were inserted into a live database.
