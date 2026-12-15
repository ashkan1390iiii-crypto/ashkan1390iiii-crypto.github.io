import { createClient } from "npm:@supabase/supabase-js@2";
import { createProvider } from "./provider.ts";

const ORIGINS = new Set([
  "https://veblixa.ir",
  "https://www.veblixa.ir",
  "https://ashkan1390iiii-crypto.github.io",
]);
const cors = (origin: string | null) => ({
  "Access-Control-Allow-Origin": origin && ORIGINS.has(origin) ? origin : "https://veblixa.ir",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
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

    // Zibal's IPG callback is a browser redirect, not a signed webhook.
    if (body.action === "webhook") {
      return json({ error: "webhook_not_supported" }, 410, origin);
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

    const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
    const provider = createProvider();

    if (body.action === "create_checkout") {
      const orderId = String(body.orderId ?? "");
      if (!/^\d+$/.test(orderId)) return json({ error: "invalid_order_id" }, 400, origin);
      const { data: order, error } = await admin.from("orders")
        .select("id,user_id,amount,payment_status,status,tracking_code")
        .eq("id", orderId).maybeSingle();
      if (error) {
        console.error("payment order lookup failed", error.code ?? "db_error");
        return json({ error: "order_lookup_failed" }, 500, origin);
      }
      if (!order) return json({ error: "order_not_found" }, 404, origin);
      if (order.user_id !== authData.user.id) return json({ error: "order_access_denied" }, 403, origin);
      if (order.payment_status !== "pending" || order.status === "cancelled") {
        return json({ error: "order_not_payable" }, 409, origin);
      }
      const { data: activeAttempt, error: attemptError } = await admin.from("payment_transactions")
        .select("id").eq("order_id", order.id).eq("provider", provider.name).eq("status", "pending").limit(1).maybeSingle();
      if (attemptError) throw attemptError;
      if (activeAttempt) return json({ error: "payment_attempt_already_pending" }, 409, origin);

      const checkout = await provider.createCheckout({
        orderId: String(order.id),
        trackingCode: order.tracking_code,
        idempotencyKey: `veblixa-order-${order.id}`,
        amount: Number(order.amount),
        currency: "IRT",
        callbackUrl: "https://veblixa.ir/payment-return.html",
      });
      if (!checkout?.providerTransactionId || !checkout?.redirectUrl) {
        return json({ error: "invalid_provider_response" }, 502, origin);
      }
      const { error: insertError } = await admin.from("payment_transactions").insert({
        order_id: order.id,
        user_id: authData.user.id,
        provider: provider.name,
        provider_transaction_id: checkout.providerTransactionId,
        amount: order.amount,
        currency: "IRT",
        status: "pending",
        metadata: { tracking_code: order.tracking_code },
      });
      if (insertError) throw insertError;
      return json({ redirectUrl: checkout.redirectUrl }, 200, origin);
    }

    if (body.action === "verify_return") {
      const payload = body.payload && typeof body.payload === "object"
        ? body.payload as Record<string, unknown>
        : {};
      const trackId = String(payload.trackId ?? payload.trackid ?? "");
      if (!/^\d{1,20}$/.test(trackId)) return json({ error: "invalid_track_id" }, 400, origin);

      const { data: tx, error } = await admin.from("payment_transactions")
        .select("id,order_id,user_id,amount,currency,status")
        .eq("provider", provider.name)
        .eq("provider_transaction_id", trackId)
        .eq("user_id", authData.user.id).single();
      if (error || !tx) return json({ error: "transaction_not_found" }, 404, origin);
      if (tx.status === "succeeded") {
        // A prior verification may have committed the transaction but failed in an order trigger.
        // Reconcile the order idempotently; the transaction is already verified by Zibal.
        const { data: repairedOrder, error: repairError } = await admin.from("orders")
          .update({ payment_status: "paid", updated_at: new Date().toISOString() })
          .eq("id", tx.order_id).eq("user_id", authData.user.id)
          .in("payment_status", ["pending", "paid"])
          .select("id,payment_status").maybeSingle();
        if (repairError) {
          console.error("payment order reconciliation failed", repairError.code ?? "db_error");
          return json({ error: "order_update_failed" }, 503, origin);
        }
        if (!repairedOrder || repairedOrder.payment_status !== "paid") {
          return json({ error: "order_reconciliation_incomplete" }, 409, origin);
        }
        return json({ verified: true, orderId: tx.order_id, duplicate: true }, 200, origin);
      }
      if (tx.status !== "pending" || tx.currency !== "IRT") {
        return json({ error: "transaction_not_payable" }, 409, origin);
      }

      const result = await provider.verifyReturn({ payload });
      if (!result?.providerTransactionId || result.providerTransactionId !== trackId || result.status !== "succeeded") {
        return json({ error: "payment_not_verified" }, 409, origin);
      }
      // Zibal returns rial (IRR); Veblixa stores toman (IRT).
      if (Number(tx.amount) * 10 !== Number(result.amount) || result.currency !== "IRR") {
        return json({ error: "amount_or_currency_mismatch" }, 409, origin);
      }
      const zibalOrderId = String(result.metadata?.zibal_order_id ?? "");
      if (zibalOrderId !== String(tx.order_id)) {
        return json({ error: "order_id_mismatch" }, 409, origin);
      }

      const { error: updateTx } = await admin.from("payment_transactions")
        .update({ status: "succeeded", verified_at: new Date().toISOString(), metadata: result.metadata ?? {} })
        .eq("id", tx.id).eq("status", "pending");
      if (updateTx) throw updateTx;
      const { error: updateOrder } = await admin.from("orders")
        .update({ payment_status: "paid", updated_at: new Date().toISOString() })
        .eq("id", tx.order_id).eq("user_id", authData.user.id).eq("payment_status", "pending");
      if (updateOrder) throw updateOrder;
      return json({ verified: true, orderId: tx.order_id }, 200, origin);
    }

    return json({ error: "unknown_action" }, 400, origin);
  } catch (error) {
    const message = error instanceof Error ? error.message : "internal_error";
    console.error("payment-gateway error", message);
    return json({ error: "payment_gateway_unavailable" }, 503, req.headers.get("origin"));
  }
});