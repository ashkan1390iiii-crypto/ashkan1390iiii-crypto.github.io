export type CheckoutInput = {
  orderId: string;
  trackingCode: string;
  idempotencyKey: string;
  amount: number;
  currency: "IRT";
  callbackUrl: string;
};
export type VerifiedPayment = {
  providerTransactionId: string;
  status: "succeeded" | "failed" | "refunded";
  amount: number;
  currency: "IRT";
  metadata?: Record<string, unknown>;
};
export interface PaymentProvider {
  name: string;
  createCheckout(input: CheckoutInput): Promise<{ providerTransactionId: string; redirectUrl: string }>;
  verifyReturn(payload: unknown): Promise<VerifiedPayment>;
  verifyWebhook(req: Request, rawBody: string, payload: unknown): Promise<VerifiedPayment>;
}
export function createProvider(): PaymentProvider {
  // Provider-specific API calls and signature validation are intentionally not guessed.
  // Implement this adapter only after the merchant selects a gateway and obtains official docs.
  const notConfigured = async (): Promise<never> => {
    throw new Error("payment_provider_not_configured");
  };
  return {
    name: Deno.env.get("PAYMENT_PROVIDER") ?? "not-configured",
    createCheckout: notConfigured,
    verifyReturn: notConfigured,
    verifyWebhook: notConfigured,
  };
}
