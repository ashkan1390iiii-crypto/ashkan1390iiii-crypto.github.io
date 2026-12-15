export type CheckoutInput = {
  orderId: string;
  trackingCode: string;
  idempotencyKey: string;
  amount: number; // IRT (toman) as stored by Veblixa
  currency: "IRT";
  callbackUrl: string;
};
export type VerifiedPayment = {
  providerTransactionId: string;
  status: "succeeded" | "failed" | "refunded";
  amount: number; // IRR (rial), as returned by Zibal
  currency: "IRR";
  metadata?: Record<string, unknown>;
};
export interface PaymentProvider {
  name: string;
  createCheckout(input: CheckoutInput): Promise<{ providerTransactionId: string; redirectUrl: string }>;
  verifyReturn(payload: unknown): Promise<VerifiedPayment>;
  verifyWebhook(req: Request, rawBody: string, payload: unknown): Promise<VerifiedPayment>;
}

type ZibalReply = {
  result?: number;
  trackId?: number | string;
  amount?: number | string;
  orderId?: string | number;
  status?: number | string;
  refNumber?: string | number;
  paidAt?: string;
  message?: string;
};

const API = "https://gateway.zibal.ir";
const timeout = (ms: number) => AbortSignal.timeout(ms);

async function post(path: string, body: Record<string, unknown>): Promise<ZibalReply> {
  const response = await fetch(`${API}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify(body),
    signal: timeout(15000),
  });
  const raw = await response.text();
  let data: ZibalReply;
  try { data = JSON.parse(raw) as ZibalReply; }
  catch { throw new Error("zibal_invalid_response"); }
  if (!response.ok) throw new Error("zibal_http_error");
  return data;
}

function numericTrackId(value: unknown): string {
  const id = String(value ?? "");
  if (!/^\d{1,20}$/.test(id)) throw new Error("zibal_invalid_track_id");
  return id;
}

function paidAmount(value: unknown): number {
  const amount = Number(value);
  if (!Number.isSafeInteger(amount) || amount <= 0) throw new Error("zibal_invalid_amount");
  return amount;
}

export function createProvider(): PaymentProvider {
  const configuredMerchant = Deno.env.get("ZIBAL_MERCHANT")?.trim();
  const mode = (Deno.env.get("ZIBAL_MODE") ?? "sandbox").trim().toLowerCase();
  if (mode !== "sandbox" && mode !== "live") throw new Error("zibal_mode_invalid");
  if (mode === "live" && !configuredMerchant) throw new Error("zibal_secret_missing");
  // Stay in sandbox by default. The real merchant key is used only after an explicit mode switch.
  const merchant = mode === "live" ? configuredMerchant! : "zibal";

  return {
    name: "zibal",

    async createCheckout(input) {
      if (!Number.isSafeInteger(input.amount) || input.amount <= 0) {
        throw new Error("invalid_order_amount");
      }
      // Veblixa stores prices in toman (IRT); Zibal's API requires rial (IRR).
      const amountRial = input.amount * 10;
      if (!Number.isSafeInteger(amountRial) || amountRial < 1000) throw new Error("invalid_order_amount");

      const result = await post("/v1/request", {
        merchant,
        amount: amountRial,
        callbackUrl: input.callbackUrl,
        description: `Veblixa order ${input.trackingCode}`,
        orderId: input.orderId,
      });

      if (result.result !== 100 || result.trackId === undefined || result.trackId === null) {
        throw new Error(`zibal_request_rejected_${Number(result.result ?? 0)}`);
      }
      const trackId = numericTrackId(result.trackId);
      return {
        providerTransactionId: trackId,
        redirectUrl: `${API}/start/${trackId}`,
      };
    },

    async verifyReturn(payload) {
      const root = payload && typeof payload === "object"
        ? payload as Record<string, unknown>
        : {};
      const nested = root.payload && typeof root.payload === "object"
        ? root.payload as Record<string, unknown>
        : root;
      const trackId = numericTrackId(nested.trackId ?? nested.trackid);
      const verified = await post("/v1/verify", { merchant, trackId });

      let payment: ZibalReply;
      if (verified.result === 100) {
        payment = verified;
      } else if (verified.result === 201) {
        // A repeated verify omits amount/orderId; inquiry is required to validate it.
        payment = await post("/v1/inquiry", { merchant, trackId });
        if (Number(payment.status) !== 1) throw new Error("zibal_payment_not_paid");
      } else {
        throw new Error(`zibal_verify_rejected_${Number(verified.result ?? 0)}`);
      }

      const amount = paidAmount(payment.amount);
      const orderId = String(payment.orderId ?? "");
      if (!/^\d+$/.test(orderId)) throw new Error("zibal_order_id_missing");

      return {
        providerTransactionId: trackId,
        status: "succeeded",
        amount,
        currency: "IRR",
        metadata: {
          zibal_order_id: orderId,
          ref_number: payment.refNumber == null ? null : String(payment.refNumber),
          paid_at: payment.paidAt ?? null,
        },
      };
    },

    async verifyWebhook(_req, _rawBody, _payload) {
      // Zibal's IPG browser callback is unsigned. Never treat it as a trusted webhook.
      throw new Error("zibal_ipg_webhook_not_supported");
    },
  };
}
