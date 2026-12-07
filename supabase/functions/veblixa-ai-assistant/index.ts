import { createClient } from "npm:@supabase/supabase-js@2";

const allowedOrigins = new Set([
  "https://veblixa.ir",
  "https://www.veblixa.ir",
  "https://ashkan1390iiii-crypto.github.io",
]);

function corsHeaders(origin: string) {
  const allowedOrigin = allowedOrigins.has(origin) ? origin : "null";
  return {
    "Access-Control-Allow-Origin": allowedOrigin,
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Vary": "Origin",
  };
}

function reply(body: unknown, status = 200, headers: Record<string, string> = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...headers, "Content-Type": "application/json; charset=utf-8" },
  });
}

function getPublishableKey() {
  const legacy = Deno.env.get("SUPABASE_ANON_KEY") || "";
  if (legacy) return legacy;
  try {
    const keys = JSON.parse(Deno.env.get("SUPABASE_PUBLISHABLE_KEYS") || "{}");
    return keys.default || Object.values(keys)[0] || "";
  } catch {
    return "";
  }
}

const usage = new Map<string, number[]>();

Deno.serve(async (req: Request) => {
  const origin = req.headers.get("Origin") || "";
  const headers = corsHeaders(origin);

  if (req.method === "OPTIONS") {
    return new Response("ok", { headers });
  }
  if (!allowedOrigins.has(origin)) {
    return reply({ error: "مبدأ درخواست مجاز نیست." }, 403, headers);
  }
  if (req.method !== "POST") {
    return reply({ error: "روش درخواست معتبر نیست." }, 405, headers);
  }

  try {
    const authHeader = req.headers.get("Authorization") || "";
    const supabaseUrl = Deno.env.get("SUPABASE_URL") || "";
    const publishableKey = getPublishableKey();

    if (!authHeader.startsWith("Bearer ") || !supabaseUrl || !publishableKey) {
      return reply({ error: "برای استفاده از دستیار، ابتدا وارد حساب کاربری شو." }, 401, headers);
    }

    const authClient = createClient(supabaseUrl, publishableKey, {
      global: { headers: { Authorization: authHeader } },
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data: { user }, error: authError } = await authClient.auth.getUser();
    if (authError || !user) {
      return reply({ error: "نشست ورود معتبر نیست؛ دوباره وارد حساب شو." }, 401, headers);
    }

    const now = Date.now();
    const recent = (usage.get(user.id) || []).filter((t) => now - t < 60_000);
    if (recent.length >= 8) {
      return reply({ error: "تعداد درخواست‌ها زیاد است؛ یک دقیقه دیگر دوباره تلاش کن." }, 429, headers);
    }
    recent.push(now);
    usage.set(user.id, recent);

    const apiKey = Deno.env.get("OPENAI_API_KEY") || "";
    if (!apiKey) {
      return reply({ error: "اتصال صفحه و سرور انجام شده؛ برای فعال‌شدن پاسخ هوش مصنوعی، مدیر سایت باید کلید API را در Secrets امن Supabase ثبت کند." }, 503, headers);
    }

    const body = await req.json().catch(() => ({}));
    const business = String(body.business || "").trim().slice(0, 120);
    const section = String(body.section || "پیشنهاد پروژه").trim().slice(0, 40);
    const title = String(body.title || "برنامه‌ریزی وب‌سایت").trim().slice(0, 180);
    const currentText = String(body.currentText || "").trim().slice(0, 1800);
    const goal = String(body.goal || "یک پیشنهاد کاربردی برای طراحی وب‌سایت ارائه کن").trim().slice(0, 500);

    if (!business) {
      return reply({ error: "نوع وب‌سایت را انتخاب کن." }, 400, headers);
    }

    const input = [
      "نوع وب‌سایت: " + business,
      "بخش: " + section,
      "عنوان: " + title,
      "نیازها و توضیحات: " + currentText,
      "هدف: " + goal,
    ].join("\n");

    const aiResponse = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: {
        "Authorization": "Bearer " + apiKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "gpt-6.2-astra",
        instructions: "تو مشاور حرفه‌ای طراحی و راه‌اندازی وب‌سایت هستی. به فارسی پاسخ بده. با توجه به نوع سایت، هدف و امکانات درخواستی، یک پیشنهاد اجرایی روشن و واقع‌بینانه ارائه کن: صفحات لازم، امکانات اصلی، ملاحظات امنیتی و تجربه موبایل، و اولویت شروع. قیمت، زمان قطعی، درگاه پرداخت فعال یا قابلیت اجراشده را جعل نکن. اطلاعات تماس یا مشخصات شخصی درخواست نکن. پاسخ را کاربردی و مختصر بنویس.",
        input,
        max_output_tokens: 550,
      }),
    });

    const result = await aiResponse.json().catch(() => ({}));
    if (!aiResponse.ok) {
      console.error("OpenAI API error:", aiResponse.status, JSON.stringify(result).slice(0, 400));
      return reply({
        error: aiResponse.status === 429
          ? "محدودیت درخواست سرویس هوش مصنوعی فعال شده است؛ بعداً دوباره تلاش کن."
          : "سرویس هوش مصنوعی فعلاً پاسخ نداد؛ تنظیمات اتصال را بررسی کن.",
      }, 502, headers);
    }

    const outputText = (result.output || [])
      .flatMap((item: any) => item.content || [])
      .filter((item: any) => item.type === "output_text")
      .map((item: any) => item.text || "")
      .join("\n")
      .trim();

    if (!outputText) {
      return reply({ error: "پاسخ قابل استفاده‌ای دریافت نشد؛ دوباره تلاش کن." }, 502, headers);
    }

    return reply({ ok: true, text: outputText }, 200, headers);
  } catch (error) {
    console.error("veblixa-ai-assistant error:", error);
    return reply({ error: "خطای داخلی در دستیار هوشمند." }, 500, headers);
  }
});
