# Veblixa payment gateway integration scaffold

Status: **prepared, not deployed and not accepting money**.

## Current architecture
- Customer checkout requests are intended to call the Supabase Edge Function `payment-gateway`.
- User identity and order ownership are checked server-side.
- Provider secrets belong only in Supabase Edge Function secrets, never in GitHub Pages/browser code.
- A payment is marked paid only after the provider adapter independently verifies it and amount/currency match the order.
- The database trigger issues an invoice only after a verified transaction changes the order to paid.
- Webhook handling is designed to verify the provider signature before writing to the database.
- Refund processing remains a separate verified provider operation; an admin approval alone must never mark an order refunded.

## Files
- `index.ts`: authenticated checkout, return verification, webhook orchestration.
- `provider.ts`: provider adapter contract. All provider calls deliberately fail closed until a specific gateway is selected and implemented from its official API documentation.

## Not yet configured
No provider was selected/configured in this scaffold. No merchant ID, API key, signing secret, callback secret, or live endpoint is present. The Edge Function is **not deployed**. Do not enable the browser checkout button until the adapter is implemented, secrets are set, and sandbox tests pass.

## When a gateway is selected
1. Confirm gateway and account owner/authorized merchant.
2. Implement `provider.ts` against the gateway's current official API docs: payment request, server-side verification, signed webhook validation, and refund endpoint.
3. Set secrets in Supabase Edge Function secrets (never commit them): `PAYMENT_PROVIDER`, gateway-specific credentials, and any callback/signature secret.
4. Use `https://veblixa.ir/payment-return.html` as the browser return page. Deploy `payment-gateway` with gateway JWT verification disabled only because its webhook is public; the function itself MUST authenticate checkout/return users and verify webhook signatures.
5. Test success, failure, cancel, replay/duplicate webhook, wrong amount, wrong currency, invalid signature, expired request, and refund in the provider sandbox.
6. Enable checkout in `payment.html` only after all tests pass.

## Important
The project stores site prices in Iranian toman; ledger currency is `IRT`. Verify the provider's unit convention before converting to rial or toman. Never trust a browser return URL as proof of payment.
