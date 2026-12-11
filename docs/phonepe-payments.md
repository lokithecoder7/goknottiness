# PhonePe Payment Gateway v2 — GoKnottiness

## Current state

**Staged, not live**. Supabase Edge Function `gk-phonepe-payments` and database payment-intent/finalization migration are deployed. Public checkout stays in the existing **Reserve my yarns** mode until the server's `GET /functions/v1/gk-phonepe-payments?action=config` reports `enabled: true`. This requires configured secrets and an explicit enable flag.

The business's **static PhonePe UPI QR is not sufficient** for automated online verification. A separately approved PhonePe Payment Gateway merchant connection is required. Never paste client secret or webhook password into a chat, GitHub repository, public HTML/JS, or QR.

## Connect the official merchant gateway

1. Sign into [PhonePe Business Dashboard](https://business.phonepe.com/). Confirm that **Payment Gateway** is enabled for GoKnottiness; a QR-only business account does not automatically establish PG access.
2. Finish PhonePe's payment gateway onboarding, KYM/KYC and merchant settlement verification, if applicable.
3. In **Developer Settings**, obtain the **PG v2 Client ID, Client Secret and Client Version**. Request sandbox credentials for testing; production credentials may be distinct.
4. In the dashboard's **Developer Settings → Webhook**, choose **SHA** (username/password authentication). Set the URL to:
   `https://bjwdokjhjlyvxvwyqooy.supabase.co/functions/v1/gk-phonepe-payments`
5. Set an unpredictable webhook **username and password**, and subscribe to `checkout.order.completed` and `checkout.order.failed`. The sender validates the SHA-256 digest of `username:password`, and independently checks the order with PhonePe's Order Status API before committing any sale.
6. In [Supabase Edge Function secrets](https://supabase.com/dashboard/project/bjwdokjhjlyvxvwyqooy/functions/secrets), add all of the following securely:

| Secret | Required value |
| --- | --- |
| `PHONEPE_CLIENT_ID` | PhonePe PG v2 Client ID |
| `PHONEPE_CLIENT_SECRET` | PhonePe PG v2 Client Secret |
| `PHONEPE_CLIENT_VERSION` | Client Version |
| `PHONEPE_WEBHOOK_USERNAME` | Same SHA username configured in PhonePe |
| `PHONEPE_WEBHOOK_PASSWORD` | Same SHA password configured in PhonePe |
| `PHONEPE_PG_MODE` | `sandbox` for testing, `live` for production |
| `PHONEPE_PG_ENABLED` | Set to `true` **only after gateway readiness and testing** |

7. Use PhonePe's supported sandbox payment tests and confirm: a completed payment finalizes stock exactly once; failed payments keep stock on temporary hold and eventually expire; a late successful payment becomes **paid_review**, with no duplicate inventory deduction.
8. After PhonePe has authorized production, switch to production credentials, `PHONEPE_PG_MODE=live`, and `PHONEPE_PG_ENABLED=true`. Verify a small real transaction and merchant settlement before advertising online checkout.

## How checkout works

- Customers choose available yarn shades; the existing `gk_place_online_order` RPC creates a 20-minute reservation and atomically increments stock reservations.
- When PhonePe is enabled, checkout offers **Pay online with PhonePe** (default) or **Reserve and pay at pickup**.
- The server accepts only a saved order UUID + matching customer phone; the expected amount is fetched from the database, never supplied by the browser.
- PhonePe creates an order-specific checkout URL using merchantOrderId `GK_<order_uuid_without_dashes>`, amount **in paisa**, and an expiry shorter than the stock hold.
- Customer is redirected to PhonePe Standard Checkout. The redirect back to `payment-status.html` is **not proof of payment**.
- `payment-status.html` requests fresh server-to-server status from PhonePe. The authenticated webhook also triggers a fresh status lookup.
- On genuine COMPLETED status with matching amount, privileged RPC `gk_phonepe_finalize` locks the order and stock, deducts once, and marks the order paid. Replays are idempotent.
- If the reservation expires/cancels before an incoming successful payment is finalized, the amount is marked **paid_review** for manual fulfilment or refund without double-charging or fabricating available stock.
- Existing reserve-for-pickup and in-store QR collection continue to work without gateway credentials.

## Security controls and known limitations

- RLS is enabled on `gk_phonepe_payments` with no anonymous or staff table grants.
- `gk_phonepe_finalize` can be called only by the Supabase `service_role` backend, not the browser. Verify privileges if future migrations change grants.
- The Edge Function defaults to **disabled**. Set all client and webhook credentials plus the enable flag before checkout can appear.
- All checkout links are checked to be HTTPS URLs on `phonepe.com` subdomains.
- Inconsistent or late payments require manual handling; there is **no automatic refund function** or fully automated settlement reconciliation yet.
- `payment-status.html` uses an order reference and the checkout phone stored in the same browser session, without placing the customer phone in the URL.
- A webhook authentication failure, downtime, or delayed delivery is handled conservatively; if payment completion cannot be verified, it remains pending.
- This implementation has not been sandbox end-to-end tested, because merchant PG credentials have not been provided. **Do not enable production until those tests pass.**

## Official references

- [PhonePe PG v2 Authorization](https://developer.phonepe.com/payment-gateway/website-integration/standard-checkout/api-integration/api-reference/authorization)
- [PhonePe Initiate Payment](https://developer.phonepe.com/payment-gateway/website-integration/standard-checkout/api-integration/api-reference/create-payment/initiate-payment)
- [PhonePe Order Status](https://developer.phonepe.com/payment-gateway/website-integration/standard-checkout/api-integration/api-reference/order-status)
- [PhonePe Webhook Handling](https://developer.phonepe.com/payment-gateway/website-integration/standard-checkout/api-integration/api-reference/webhook)
