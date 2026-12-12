# GoKnottiness UPI merchant QR and online order payments (development)
Updated December 12, 2026.

## Real QR payment allowed in development
The official QR was decoded from the shop's provided PhonePe image and independently validated:
`upi://pay?pa=Q464372024@ybl&pn=PhonePeMerchant&mc=0000&mode=02&purpose=00`

The QR is **scannable** on the development checkout. It is a REAL merchant payment to the GoKnottiness merchant account, even though orders and stock are in a separate development database.

Available choices:
- **UPI QR (default):** reserve order with synthetic DEV stock, show the scanned merchant QR, exact amount from the server and order reference. On mobile, offer a UPI intent link with a suggested amount and a short order note. Do not mark the order paid after scan, redirect, UTR typed by a browser, or screenshot; staff verifies actual receipt in merchant account and completes the reserved online order in the Staff → Online orders tab (UPI method).
- **PhonePe secure gateway (optional):** when approved dev sandbox credentials are configured, checkout sends to PhonePe PG. Backend status checks amount and order ID, with atomic/idempotent stock finalize. Dev gateway remains sandbox only.
- **Pickup:** reserve order and pay on collection.

Static QR payments cannot automatically identify/verify a website order without bank/merchant transaction API access. Only merchant gateway verification supports fully automatic order completion. Do not infer from an account balance, amount alone, browser event, or customer claim.

## Server behavior
- `gk_place_online_order` reserves synthetic dev stock with an expiry (currently 20 minutes, intentionally not removed from server). Unpaid orders can expire.
- `gk_confirm_online_order` is available to authenticated staff, including payment method UPI, for **manually reconciled** QR payments.
- `gk-phonepe-payments` remains sandbox-only and disabled until credentials and webhook are configured; no actual merchant verification exists for static QR.
- All production data, website code and real sales are unchanged.

## Follow-up for automatic verification
Obtain approved PhonePe PG credentials (sandbox first), configure the development Edge Function secrets and PhonePe webhook/status verification; alternatively an authenticated merchant transaction API specifically supporting the existing static QR transaction feed. A static QR image cannot prove the merchant received a payment for an order.
