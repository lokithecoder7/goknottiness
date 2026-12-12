# GoKnottiness testing environment — implementation status (12 Dec 2026)

## Created and verified
- GitHub `develop` branch, isolated from `elite-redesign`.
- Supabase development project `zxzudirblgbrafizmvha` (Mumbai, ap-south-1).
- All six existing production schema migrations replayed onto development, **no production data copied**.
- 17 catalogue product definitions and 473 shade/SKU identities; **all on-hand quantities are synthetic**. BLK003 baseline 16; zero customer orders.
- Dev-exclusive PIN gate (bcrypt) and separate development staff identity, provisioned on first successful PIN login.
- Four DEV Edge Functions deployed: `gk-pos-login`, `gk-yarn-photo`, `gk-send-pos-receipt`, `gk-phonepe-payments`. WhatsApp is disabled. PhonePe is sandbox-only and not activated.
- Anon online reservation RPC executable **in development only** for manual checkout testing. Production permissions unchanged.
- Staff PIN checks (correct and incorrect), online reservation/idempotency/quantity/stock-ledger smoke tests passed and rolled back.
- New Dev website config points exclusively to `zxzudirblgbrafizmvha` and refuses the production Supabase ref.
- Dev banner, `robots.txt` indexing disallow, WhatsApp click protection, and test cart → `checkout.html` routing added on `develop` only.

## Not yet externally available
- `dev.goknottiness.com` still needs a separate Hostinger website/document root and Git deployment from `develop` (not the production branch).
- This connected ChatGPT environment has GitHub and Supabase access, but no Hostinger website/DNS control. **Never set the subdomain root to production public_html.**
- The test site should have Hostinger directory password/access restriction. No credentials should enter GitHub.
- Live rendering / browser and payment sandbox end-to-end testing have NOT been carried out; the subdomain is not hosted yet.

## Isolation checks
- Prod project: `bjwdokjhjlyvxvwyqooy`; dev project: `zxzudirblgbrafizmvha`.
- Production `elite-redesign` config must stay on prod; development `develop` config must stay on dev.
- Dev POS login will create a separate Auth user with internal `dev-pos@goknottiness.invalid` after a valid DEV PIN, NOT real owner account.
- Dev WhatsApp Edge Function always declines requests without contacting Meta.
- Dev PhonePe function is hardcoded to sandbox endpoints and requires credentials + enable flag; it cannot use live endpoints.

## Back-office links
- [Development Supabase dashboard](https://supabase.com/dashboard/project/zxzudirblgbrafizmvha)
- [Development GitHub branch](https://github.com/lokithecoder7/goknottiness/tree/develop)

## Reset and test scripts
- `backend/dev/environment.sql`: dev-only marker + baseline schema.
- `backend/dev/seed.sql`: original test-only catalogue and synthetic stock counts, no real quantities.
- `backend/dev/permissions.sql`: temporary anonymous reservation permission on dev only.
- `backend/dev/reset.sql`: database-guarded test reset. Clears dev orders/events and restores baseline, but never staff PIN.
- `backend/dev/qa-smoke.sql`: transactional reservation/idempotency/oversell test that always rolls back.

## QA targets
1. Staff PIN login, wrong PIN lockout and signout.
2. POS stock search and intersection of yarn type / yarn weight / stock availability.
3. Confirm test BLK003 sale of 2 restores to baseline 16 after reset.
4. Online reservation at dummy phone, 20-minute hold, expiry and cancellation.
5. Duplicate request protection, oversell rejection, and inventory ledger checks.
6. No real WhatsApp sends, no live payment, no dev -> prod URL requests.
7. PhonePe sandbox only after merchant sandbox credentials provided and enabled.
8. Mobile responsive checks at 320, 375, 390, 430, 768 and 1024 px.

## WhatsApp receipt simulation (DEV only)
- Test receipt workflow is now enabled in `gk-send-pos-receipt` on the development Supabase project.
- The function verifies a signed-in staff session, completed POS bill ownership, explicit consent, valid phone format, and line item totals.
- If valid, the function writes a single `simulated` audit entry to `gk_qa_whatsapp_receipts` (no customer phone/name stored), then returns `status: simulated`.
- No real WhatsApp message is sent, no Meta endpoint is contacted, and dev POS has no WhatsApp send links. The staff can **Copy test receipt** for inspection.
- The dev reset script clears test receipt simulation entries along with test orders.
- Actual Meta WhatsApp delivery is NOT enabled; that requires provider credentials, approved templates and an explicitly allowed test recipient.
