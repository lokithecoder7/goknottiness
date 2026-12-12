# GoKnottiness DEV guest checkout & delivery addresses
Date: 12 December 2026

## Current customer experience
1. Select yarn products and shades. See matching shade images in the checkout.
2. Fill in **name and 10-digit Indian mobile number**. No sign-up or OTP is required.
3. Add house/building/street, optional area and landmark, city, state and six-digit Indian postal code.
4. Choose live static UPI QR (real-money payment, **manual staff reconciliation**), PhonePe sandbox gateway (only if activated), or pay on pickup.
5. Submit. The server validates price, quantity, inventory, guest phone and address, writes a reserved online order plus its delivery address atomically.
6. Staff see the details under Staff → Online orders and can confirm UPI receipt before completing. Staff should verify actual payment in merchant app.

## Security
- This feature is scoped to Supabase DEV project `zxzudirblgbrafizmvha` and GitHub `develop` only.
- Only anonymous callers may execute `gk_place_online_order_guest`; the base `gk_place_online_order` stays revoked for anon to prevent address omissions.
- Phone validation is **format only**; the number is *not OTP verified*, so this is not proof of ownership. Guest addresses remain private (RLS: owner if authenticated, otherwise enabled shop staff only). Never grant public SELECT/INSERT to addresses.
- Idempotency UUID is a random browser-generated value; retries must match the same name, phone, and address, or the server rejects the request. The browser cannot request existing orders by phone or enumerate addresses.
- The server retains expiry of unpaid holds and caps per-shade quantities. Rate limits/CAPTCHA are recommended before production rollout.
- Static QR transfers are NOT automatically confirmed. PhonePe hosted gateway can verify server-side payment when configured; direct QR payment remains pending until staff confirmation.
- The DEV reset SQL truncates guest address rows along with orders. No production schema, code, or data were modified.

## Verification checklist
- A guest can reserve an order and the saved address appears for staff.
- Anonymous users cannot directly query `gk_order_delivery_addresses` or call the old reservation RPC.
- Malformed phone/address or an existing order's UUID with a different phone/address is rejected.
- Duplicate submission with the same data returns the same reservation and does not double-reserve stock.
- Stock/amount remain server-derived and unpaid orders are not marked paid.
- Check that Hostinger is serving the latest `develop` commit before browser testing.
