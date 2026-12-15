# Veblixa Zibal payment gateway

Status: **adapter implemented in GitHub; Edge Function not yet deployed; checkout defaults to sandbox mode.**

## Security and configuration
- Zibal merchant key is read only from Supabase Edge Function secret `ZIBAL_MERCHANT`.
- Never put the merchant key in GitHub or browser code.
- `ZIBAL_MODE` defaults to `sandbox`; the adapter uses Zibal's documented test merchant `zibal` unless `ZIBAL_MODE=live` is explicitly set.
- Set `ZIBAL_MODE=live` only after successful sandbox tests and confirmation that the merchant account is ready for live payments.
- Veblixa stores prices in toman (IRT). Zibal expects integer rial (IRR); the adapter converts toman to rial once when creating a payment and checks the returned rial amount against the stored toman amount.

## Flow
- Authenticated customer checkout calls the Supabase Edge Function `payment-gateway`.
- The function checks order ownership and payable status on the server.
- Zibal request endpoint: `POST https://gateway.zibal.ir/v1/request`.
- The customer is redirected to `https://gateway.zibal.ir/start/{trackId}`.
- Browser return is not proof of payment. The function calls Zibal's verify endpoint and, for an already-verified response, uses inquiry to confirm status, amount, and order ID.
- The function marks the order paid only after those server-side checks pass.
- Zibal's IPG browser callback is unsigned; the function intentionally does not accept an unsigned webhook as proof of payment.

## Files
- `supabase/functions/payment-gateway/index.ts`: authenticated checkout and return orchestration.
- `supabase/functions/payment-gateway/provider.ts`: Zibal request, verify, inquiry, and sandbox/live mode selection.
- `payment.html`: authenticated checkout button.
- `payment-return.html`: authenticated server-side verification result.

## Deploy and test
1. Confirm `ZIBAL_MERCHANT` exists in Supabase Edge Function secrets.
2. Deploy `payment-gateway` with JWT verification enabled; checkout and return are authenticated by the function.
3. Keep default sandbox mode. Test successful payment, failed/cancelled payment, repeated return, wrong amount, wrong order, and invalid track ID.
4. Only after tests pass, set Supabase secret `ZIBAL_MODE=live` and perform an explicitly approved live-payment readiness check.

Do not enable live payments before the sandbox tests pass.
