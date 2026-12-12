# GoKnottiness development — deep QA / release readiness

**Audit date:** 12 December 2026
**Branch:** `develop`
**Development database:** `zxzudirblgbrafizmvha`
**Production changes:** None
**Release verdict:** **NOT READY FOR EXTERNAL QA SIGN-OFF**

This report distinguishes checked behavior from untested browser behavior. No "zero defects" claim is justified without successful live end-to-end testing.

## Completed fixes

1. Correct homepage basket photos to use the selected shade (not the product default).
2. Route product-page checkout through the website checkout rather than the previous WhatsApp order link.
3. Select development photo service for localhost/unknown hosts; keep production service for official production hostname.
4. Guard direct WhatsApp popup actions in development.
5. Reject reused guest checkout request IDs with a different basket; dev database function updated and tested.
6. Protect manually imported stock from development seed/reset scripts.
7. Refresh catalogue and application script cache versions across homepage, product pages, checkout and staff POS.
8. Earlier QC: corrected 372 blank product labels, corrected Blankie Basic names, clarified unverified Spectrum/Blankie Multi labels, and held DSR061 and PSH035 for review.

## Tested and passed

- JavaScript syntax: 12 checked frontend scripts, zero parse failures.
- Asset-path audit: all referenced local script, CSS, icon and image files found on five entry pages (index, product, checkout, payment status, staff POS).
- Catalogue/database: 17 product definitions; 473 database SKUs; 471 source-mapped SKUs with no conflicting nonblank names; DSR061 and PSH035 not mapped and held from sellable stock.
- Stock integrity: no negative quantities or reserve-above-on-hand; reserved stock matches active reservation lines (zero mismatches).
- Transactional backend: guest order creation, retry, server-derived amount, delivery-address persistence, stock hold/ledger, and excessive quantity rejection. Test transaction rolled back.
- Idempotency repair: same request ID + same basket succeeds; same request ID + changed basket is rejected. Transaction rolled back.
- Changes were committed to `develop` and backend migration applied to development only.

## Blocking findings

| Priority | Area | Evidence / impact | Current status |
| --- | --- | --- | --- |
| P0 | Full live QA | `dev.goknottiness.com` could not be resolved from this QA environment. Browser functional, responsive, accessibility, performance, and real checkout navigation could not be verified. | BLOCKED |
| P0 | Inventory data quality | 389/473 dev SKU counts are still synthetic; 84 were transcribed from handwritten inventory sheets. Do not represent synthetic quantities as sale-ready shop stock. | OPEN |
| P0 | Photo completeness | Approximately 118 shade codes have an explicit mapped source image in the catalogue; the rest depend on a lookup service or code-based filename fallbacks. Neither reachability nor true SKU-colour match has been visually verified for all 473. | OPEN |
| P1 | Payments | PhonePe gateway is sandbox-only and not activated. Real UPI QR on dev may accept actual money, but QR payments require manual merchant verification. A tested automatic payment capture flow is NOT proven. | OPEN |
| P1 | Browser/mobile | 320, 375, 390, 430, 768, and 1024 px rendering, touch controls, keyboard focus, error states and network failure behavior not tested in a live browser. | BLOCKED |
| P1 | DB lint | Supabase flags SECURITY DEFINER grants for review, leaked-password protection disabled, and one RLS query-plan warning. Some definer grants appear intentional for guest stock/order operations; assess before release rather than revoking blindly. | REVIEW |
| P2 | Existing test data | 3 completed development POS orders and 1 expired online test order remain; the expired legacy order has no delivery address. They were preserved rather than deleting data without need. | REVIEW |

## Regression automation

- `scripts/qa-static.cjs`: no-dependency Node 22 static checks. Checks syntax, asset paths, catalogue cache version, SKU duplication, photo lookup candidates, development resolver, price definitions, selected shade cart photo, checkout route, and reset guards.
- `.github/workflows/develop-qa.yml`: runs static QA on pushes and pull requests targeting `develop`.
- `backend/dev/qa-smoke.sql`: updated transactional guest checkout smoke suite; the latest scripted rerun was blocked by the tool environment, though equivalent individual transaction tests passed.

**Important:** A photo lookup candidate is not evidence that the image returns HTTP 200 or matches the supplier shade.

## Release gate criteria (all required before sign-off)

1. Dev URL resolves reliably and is confirmed to deploy the latest `develop` commit to a separate document root.
2. CI workflow completes successfully and live browser testing passes across mobile and desktop breakpoints.
3. All available SKUs have manually confirmed quantity sources; synthetic QA stock is not treated as real sellable inventory.
4. Exact SKU/name/photo mapping is visually verified, not merely inferred from filenames or fallback URLs; unmatched images remain clearly identified rather than replaced by wrong colours.
5. Homepage -> PDP -> shade/quantity -> cart -> guest checkout -> staff order confirmation -> stock ledger completes correctly in a browser, including refresh, duplicate submission, invalid input and network failure cases.
6. Staff PIN login, logout, bad-PIN lockout, receipt simulation, role permissions, order cancellation and stock adjustments are tested against development only.
7. PhonePe sandbox payment flow is tested once credentials exist; manual UPI verification remains clearly labelled and real-money risk is understood.
8. Security warnings reviewed and final screenshots/performance/accessibility results recorded.

**No production modifications were made during this audit.**
