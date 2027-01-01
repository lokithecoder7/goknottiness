# GoKnottiness POS PDF receipts

Development is live in Supabase project `zxzudirblgbrafizmvha` with `LIVE_DELIVERY=false`; no real WhatsApp messages may leave development. The POS adds a compact PDF-download icon to bill success, receipt previews and receipt-history rows. `Send PDF to WhatsApp` no longer opens WhatsApp Web.

## Backend contract

`POST /functions/v1/gk-pos-receipt-pdf` with staff Bearer access token, `apikey`, `Origin`, and one of:

```json
{"order_id":"<saved-order-uuid>","action":"download"}
```

Returns PDF bytes with `Content-Type: application/pdf`.

```json
{"order_id":"<saved-order-uuid>","action":"send","customer_opt_in":true}
```

Returns JSON `status`: `test_only` (dev, no send), `not_configured` (no provider integration), `accepted` (Meta accepted), `processing` (unknown), `failed`, or `duplicate`. **Accepted does not mean delivered.**

The Edge Function checks a real user JWT via Supabase Auth and `gk_is_staff` server-side. It reads a completed POS bill, exact saved quantities/rates, and saved customer phone from the database. Manual and tracked item line totals must exactly reconcile. It never accepts client-provided prices or recipient phone numbers. PDF content includes the official logo mark and no invented shade names.

## Production activation prerequisites

Do not change the production site's `assets/inventory-config.js` to the dev Supabase project, expose keys in browser code, turn off staff verification, or promote `LIVE_DELIVERY=false` test logic unchanged.

1. An active Meta WhatsApp Cloud API sender with `WA_ACCESS_TOKEN` and `WA_PHONE_NUMBER_ID` stored **only** as Supabase Edge Function secrets.
2. An approved **utility template with a DOCUMENT header**, configured under `WA_PDF_TEMPLATE_NAME`; the code sends the receipt PDF as the header's uploaded `document.id`. Template body should not contain unsupported variables; the current sender does not populate body variables.
3. Optional `WA_PDF_TEMPLATE_LANGUAGE` (default `en`) and `WA_GRAPH_VERSION` (default `v24.0`).
4. Apply `backend/prod/pos_pdf_receipt_delivery.sql`, deploy the two files under `backend/prod/edge-functions/gk-pos-receipt-pdf/`, then promote the tested POS UI scripts with production cache-version changes.
5. Test with a consented, controlled WhatsApp recipient, and verify Meta document delivery through provider message-status webhooks before claiming final delivery.

The `gk_pdf_receipt_deliveries` table is server-only with a unique order ID: repeat clicks do not generate duplicate sends. An uncertain delivery must be investigated before a resend; production success is labelled *accepted by Meta*, not *delivered*.

## QA

- Existing tracked yarn bill, manual-only bill, and mixed receipt PDF download.
- Check saved receipt number, customer, product + verified shade or exact SKU, unit price, quantity, grand total, payment method, Instagram and WhatsApp details.
- Check the actual PDF begins with `%PDF-` and opens in mobile and desktop PDF readers. Check multi-page orders.
- Ensure no WhatsApp Web tab or `wa.me` navigation.
- Ensure checked consent triggers direct PDF API submission; unchecked consent saves the bill only.
- From receipt history, confirm download icon, print button and deliberate direct-send action.
- Confirm a non-staff and anonymous request cannot access a PDF.
- Development `test_only` must never send external messages. Production `not_configured` must not claim success.
- With failed or uncertain Meta API delivery, the POS should preserve the bill and report the send failure separately.
- Staff-only archive and live POS should not show placeholder text such as "Shade name unverified".
- Non-Latin customer names currently produce an explicit PDF font error rather than silently replacing characters; add embedded licensed Unicode font before enabling that use case.

**Deployment state:** development Edge Function active; production PDF Edge Function and migration are staged as source only, not deployed. Never infer the Meta credentials are configured from the existence of a WhatsApp Business phone number.
