# GoKnottiness UPI payment integration (development)

## What is possible now

- The shop's official QR, decoded from the provided PhonePe image, represents `upi://pay?pa=Q464372024@ybl&pn=PhonePeMerchant&mc=0000&mode=02&purpose=00`.
- The development checkout shows a **disabled/unscannable reference preview** of the official QR. This protects people from accidentally sending real money while testing.
- The existing PhonePe PG v2 integration can initiate **standard hosted checkout** once merchant sandbox credentials are set and `PHONEPE_PG_ENABLED=true` on the development Supabase Edge Function.
- The frontend only marks an order paid when server-verified PhonePe status is COMPLETED, the amount matches, and `public.gk_phonepe_finalize` atomically transitions order and stock.
- The payment status page now automatically requests status at most 12 times, at 15-second intervals, while visible; status remains pending otherwise. Webhooks can independently finalize successful payments.
- Without merchant credentials, the PhonePe option stays disabled, while pickup reservations remain available.

## Critical limitation
The business's existing **static merchant QR** is not a PhonePe PG order QR. It cannot automatically identify a particular website order or produce a verified order-status callback by merely embedding its image. Do not implement screenshot-based confirmation, client "I paid" buttons, automatic completion from a browser redirect, or exact-amount heuristics. A dynamic PG transaction (hosted PhonePe checkout or the separately approved PhonePe custom UPI QR integration) and server-side status verification are required. Official merchant QR remains appropriate for point-of-sale payments verified in the merchant app.

## Not yet completed
- Obtain development PhonePe PG v2 sandbox client ID, client secret, version and webhook credentials using a secure merchant dashboard and Supabase secret management.
- Configure callback/webhook endpoint for the **development project** and verify PhonePe transaction-to-order mapping.
- Perform sandbox Success/Failure/Pending + replay tests, and UAT signoff before production activation.
- Never write merchant secrets or a real merchant PIN into public JS or GitHub.
