# GoKnottiness development: SMS OTP and delivery address
Updated 12 December 2026

## Customer flow
1. Customer opens `dev.goknottiness.com/checkout.html`.
2. Before order submission they enter a 10-digit Indian mobile number and request an SMS OTP from Supabase Auth (`POST /auth/v1/otp`).
3. They enter the six-digit OTP; the server verifies the code (`POST /auth/v1/verify`), and the browser receives a short-lived Auth session.
4. The customer enters name, house/street, optional area/landmark, city, state and six-digit postal code. The verified mobile number is read-only.
5. `public.gk_place_online_order_verified` derives the number from the **confirmed `auth.users` record**, validates address fields, creates/reserves the order using existing stock logic and writes `gk_order_delivery_addresses` atomically.
6. After reservation, UPI QR payments are permitted but not automatically verified. Staff sees the customer's delivery address in Staff → Online orders. Verified PhonePe PG completion is a separate integration.

## Authorization and privacy
- Old `gk_place_online_order` anonymous RPC access is revoked on **development only**.
- Only role `authenticated` can call `gk_place_online_order_verified`. The function checks `auth.uid()` and `phone_confirmed_at` on the server, not user-editable metadata.
- A repeated order UUID must belong to the same authenticated user or it is rejected.
- `gk_order_delivery_addresses` is not available to anon or direct browser INSERT; its RLS SELECT policy allows only the address owner or an enabled staff member. Staff read access is needed for fulfilment.
- Customer Auth tokens use a separate development-only, tab-scoped sessionStorage namespace. Production staff PIN/auth isn't affected.

## SMS provider prerequisite
Supabase Phone Auth must be **enabled** and an SMS provider configured in Authentication → Sign In / Providers → Phone for project `zxzudirblgbrafizmvha`. Verify a provider such as Twilio/MessageBird/Vonage/Textlocal (per current Supabase docs), follow provider setup and India TRAI DLT requirements as applicable. Setup may require paid SMS service/credentials and is not available through the connected database/GitHub actions here.

Until phone SMS is configured, the UI should show the provider's OTP error and **not bypass sign-in**; checkout remains unavailable for unverified customers. For testing without real SMS, Supabase offers explicitly configured test phone numbers and fixed OTPs in the Auth settings. Do **not** put an OTP or an Auth service-role credential in public GitHub files.

## QA items before accepting orders
- Correct OTP works; wrong/expired OTP rejected; rate limit and CAPTCHA.
- Invalid Indian mobile number rejected and a different signed-in mobile cannot be substituted in an order request.
- Missing/invalid address (PIN, city, street) rejected; anonymous order request rejected.
- Existing customer retries same order UUID without duplicate stock reservation.
- Staff can view the address; unrelated customers cannot.
- Checkout shade photos correspond to actual chosen SKUs, with fallbacks for missing CDN images.
- No real merchant UPI payment is deemed verified solely by scanning the QR, client screenshot or a button press.
- Actual Hostinger deployment of latest `develop` commit and live SMS OTP end-to-end sign-in remain unverified.

## Confirmed troubleshooting — 2026-12-12
The actual development Supabase Auth logs report HTTP 400 from `POST /auth/v1/otp` with `phone_provider_disabled` and `Unsupported phone provider`. This is a hosted Auth provider configuration error, not a frontend OTP verification bug.

The connected Supabase tools can manage SQL and Edge Functions but do **not** expose hosted Auth → Phone provider settings or SMS provider credentials. Never try to change these using database DDL or commit credentials into GitHub.

Dashboard: https://supabase.com/dashboard/project/zxzudirblgbrafizmvha/auth/providers → Phone. To enable real Indian SMS delivery, configure a supported provider such as Twilio or Vonage, with valid account credentials, and applicable India DLT registration. After that, verify an actual OTP request against a test number. For hosted-project fixed test numbers, the Phone provider and SMS provider must still be configured.

The UI now displays the exact provider-disabled explanation, does not show a code input for a failed request, and does not mark the mobile as verified.
