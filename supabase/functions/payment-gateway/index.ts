import { createClient } from "npm:@supabase/supabase-js@2";
import { createProvider } from "./provider.ts";

const ORIGINS = new Set([
  "https://veblixa.ir",
  "https://www.veblixa.ir",
  "https://ashkan1390iiii-crypto.github.io",
]);
const cors = (origin: string | null) => ({
  "Access-Control-Allow-Origin": origin && ORIGINS.has(origin) ? origin : "https://veblixa.ir",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-provider-signature",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Vary": "Origin",
});
const json = (body: unknown, status: number, origin: string | null) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors(origin), "Content-Type": "application/json" } });

Deno.serve(async (req: Request) => {
  const origin = req.headers.get("origin");
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors(origin) });
  if (req.method !== "POST") return json({ error: "method_not_allowed" }, 405, origin);

  try {
    const url = Deno.env.get("SUPABASE_URL");
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!url || !anonKey || !serviceKey) {
      return json({ error: "server_configuration_incomplete" }, 503, origin);
    }

    const rawBody = await req.text();
    let body: Record<string, unknown> | null = null;
    try { body = JSON.parse(rawBody); } catch { return json({ error: "invalid_json" }, 400, origin); }
    if (!body || typeof body.action !== "string") return json({ error: "invalid_request" }, 400, origin);

    const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
    const provider = createProvider();

    if (body.action === "webhook") {
      // Public endpoint: provider adapter MUST verify signature before any database write.
      const event = await provider.verifyWebhook(req, rawBody, body);
      if (!event || !event.providerTransactionId || !["succeeded", "failed", "refunded"].includes(event.status)) {
        return json({ error: "invalid_provider_event" }, 400, origin);
      }
      const { data: tx, error: txError } = await admin.from("payment_transactions")
        .select("id,order_id,amount,currency,status")
        .eq("provider", provider.name)
        .eq("provider_transaction_id", event.providerTransactionId)
        .maybeSingle();
      if (txError || !tx) return json({ error: "transaction_not_found" }, 404, origin);
      if (tx.status === "succeeded" || tx.status === "refunded") return json({ received: true, duplicate: true }, 200, origin);
      if (event.status === "succeeded") {
        if (Number(tx.amount) !== Number(event.amount) || tx.currency !== event.currency) {
          return json({ error: "amount_or_currency_mismatch" }, 409, origin);
        }
        const { error: updateTx } = await admin.from("payment_transactions")
          .update({ status: "succeeded", verified_at: new Date().toISOString(), metadata: event.metadata ?? {} })
          .eq("id", tx.id);
        if (updateTx) throw updateTx;
        const { error: updateOrder } = await admin.from("orders")
          .update({ payment_status: "paid", updated_at: new Date().toISOString() })
          .eq("id", tx.order_id);
        if (updateOrder) throw updateOrder;
      } else {
        const { error } = await admin.from("payment_transactions")
          .update({ status: event.status, verified_at: new Date().toISOString(), metadata: event.metadata ?? {} })
          .eq("id", tx.id);
        if (error) throw error;
      }
      return json({ received: true }, 200, origin);
    }

    const authHeader = req.headers.get("authorization") ?? "";
    if (!authHeader.startsWith("Bearer ")) return json({ error: "authentication_required" }, 401, origin);
    const token = authHeader.slice(7);
    const userClient = createClient(url, anonKey, {
      auth: { persistSession: false, autoRefreshToken: false },
      global: { headers: { Authorization: authHeader } },
    });
    const { data: authData, error: authError } = await userClient.auth.getUser(token);
    if (authError || !authData.user) return json({ error: "invalid_session" }, 401, origin);

    if (body.action === "create_checkout") {
      const orderId = String(body.orderId ?? "");
      if (!/^\d+$/.test(orderId)) return json({ error: "invalid_order_id" }, 400, origin);
      const { data: order, error } = await admin.from("orders")
        .select("id,user_id,amount,payment_status,status,tracking_code")
        .eq("id", orderId).eq("user_id", authData.user.id).single();
      if (error || !order) return json({ error: "order_not_found" }, 404, origin);
      if (order.payment_status !== "pending" || order.status === "cancelled") {
        return json({ error: "order_not_payable" }, 409, origin);
      }
      const { data: activeAttempt, error: attemptError } = await admin.from("payment_transactions")
        .select("id").eq("order_id", order.id).eq("provider", provider.name).eq("status", "pending").limit(1).maybeSingle();
      if (attemptError) throw attemptError;
      if (activeAttempt) return json({ error: "payment_attempt_already_pending" }, 409, origin);
      const checkout = await provider.createCheckout({
        orderId: String(order.id), trackingCode: order.tracking_code, idempotencyKey: `veblixa-order-${order.id}`,
        amount: Number(order.amount), currency: "IRT",
        callbackUrl: "https://veblixa.ir/payment-return.html",
      });
      if (!checkout?.providerTransactionId || !checkout?.redirectUrl) {
        return json({ error: "invalid_provider_response" }, 502, origin);
      }
      const { error: insertError } = await admin.from("payment_transactions").insert({
        order_id: order.id, user_id: authData.user.id, provider: provider.name,
        provider_transaction_id: checkout.providerTransactionId,
        amount: order.amount, currency: "IRT", status: "pending",
        metadata: { tracking_code: order.tracking_code },
      });
      if (insertError) throw insertError;
      return json({ redirectUrl: checkout.redirectUrl }, 200, origin);
    }

    if (body.action === "verify_return") {
      const result = await provider.verifyReturn(body);
      if (!result?.providerTransactionId || result.status !== "succeeded") {
        return json({ error: "payment_not_verified" }, 409, origin);
      }
      const { data: tx, error } = await admin.from("payment_transactions")
        .select("id,order_id,user_id,amount,currency,status")
        .eq("provider", provider.name)
        .eq("provider_transaction_id", result.providerTransactionId)
        .eq("user_id", authData.user.id).single();
      if (error || !tx) return json({ error: "transaction_not_found" }, 404, origin);
      if (Number(tx.amount) !== Number(result.amount) || tx.currency !== result.currency) {
        return json({ error: "amount_or_currency_mismatch" }, 409, origin);
      }
      if (tx.status !== "succeeded") {
        const { error: updateTx } = await admin.from("payment_transactions")
          .update({ status: "succeeded", verified_at: new Date().toISOString(), metadata: result.metadata ?? {} })
          .eq("id", tx.id);
        if (updateTx) throw updateTx;
        const { error: updateOrder } = await admin.from("orders")
          .update({ payment_status: "paid", updated_at: new Date().toISOString() })
          .eq("id", tx.order_id);
        if (updateOrder) throw updateOrder;
      }
      return json({ verified: true, orderId: tx.order_id }, 200, origin);
    }

    return json({ error: "unknown_action" }, 400, origin);
  } catch (error) {
    const message = error instanceof Error ? error.message : "internal_error";
    console.error("payment-gateway error", message);
    return json({ error: "payment_gateway_unavailable" }, 503, req.headers.get("origin"));
  }
});
