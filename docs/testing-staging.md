# GoKnottiness — isolated manual QA environment

Status: **PREPARING**. GitHub branch `develop` exists, forked from the latest
`elite-redesign` source. The branch is **fail-closed**: `assets/inventory-config.js`
does not connect to production and contains no development credentials yet.

## Intended environment map

| Component | Production | Development |
| --- | --- | --- |
| Website | https://goknottiness.com | https://dev.goknottiness.com |
| Hostinger deployment branch | elite-redesign | develop |
| Supabase | existing bjwdokjhjlyvxvwyqooy | a new, separate Supabase project |
| Stock | real business quantities | synthetic test quantities |
| Staff PIN | securely configured server-side | separate test identity and PIN |
| Payments | actual merchant payments (when activated) | PhonePe sandbox ONLY |
| WhatsApp | real opt-in receipts (when activated) | disabled / test-only |
| Reset | auditable adjustments; no bulk wipe | test database may be reseeded |

## Deployment gate (DO NOT bypass)

1. Create a separate Supabase project under the approved GoKnottiness organization.
   Confirm cost before creating if the provider quotes a nonzero charge.
2. Recreate the database schema, RPCs, RLS, functions and staff roles in development.
   **Do not clone production customer names, phone numbers, authentication users,
   receipts, payments, or live stock counts.**
3. Seed product catalogue and synthetic quantities. Create a distinct development
   owner/staff login. Ensure development Edge Functions permit ONLY
   `https://dev.goknottiness.com` and authorised local testing origins, never
   broad wildcard origins. Ensure production functions remain restricted to
   production domains.
4. Populate the NEW Supabase URL/publishable key in the development branch's
   `assets/inventory-config.js`. The guard explicitly rejects the production project
   and disallows use from an unexpected hostname. Public keys are not secrets;
   server-only credentials must never appear in GitHub or browser code.
5. Configure the Hostinger `dev` subdomain with **its own document root**
   (not production `public_html`) and deploy `develop`, not `elite-redesign`.
   Restrict the test site with password/access control and prevent indexing.
6. Test connectivity, staff PIN authorization, checkout, and the isolation boundary
   *before* creating any test sale. Confirm dev stock changes leave production
   inventory untouched, using only read-only production snapshots for comparison.
7. Connect PhonePe test credentials to dev Edge Functions only. Keep the gateway
   disabled until verified merchant setup and webhook sandbox support are confirmed.

## Manual QA — scenarios and acceptance criteria

| ID | Test | Required result |
| --- | --- | --- |
| QA-01 | Load test storefront on 320 / 375 / 390 / 430px and tablet | No sideways overflow or inaccessible controls |
| QA-02 | Test staff PIN and wrong PIN | Valid test staff can enter; invalid PIN rejected |
| QA-03 | Filter POS by product, yarn weight, stock view and search | Correct intersected product/shade results |
| QA-04 | Sale of 2 units of synthetic BLK003 stock | Bill saved once; on-hand decreases by exactly 2 |
| QA-05 | Double submission/retry of same bill | One receipt and one stock deduction |
| QA-06 | Attempt overselling and unknown SKU | No bill or invalid deduction |
| QA-07 | Void a test bill | Stock restored exactly once, audit events retained |
| QA-08 | Create online reservation | Reserved rises, on-hand unchanged |
| QA-09 | Reservation expires / cancellation | Reserved stock released |
| QA-10 | Successful PhonePe sandbox payment | Server verifies transaction; order finalized once |
| QA-11 | Failed, pending and replayed PhonePe statuses | No false success; no duplicate charges |
| QA-12 | Offline / API timeout | No assumed successful bill, no unintended stock mutations |
| QA-13 | WhatsApp opt-out | No WhatsApp receipt sent |
| QA-14 | Dev sale isolation | Production stock, orders, and auth data unchanged |

### Release rules

- Do not merge development changes into production without passing the relevant
  scenarios above and reviewing any known failures.
- No test transaction should use the live merchant UPI QR.
- Database schema changes must be auditable and applied to development first.
- Test resets are allowed **only** in the isolated development database.
