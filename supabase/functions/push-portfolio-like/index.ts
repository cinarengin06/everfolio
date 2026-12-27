import { createClient } from "npm:@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-webhook-secret",
  "Content-Type": "application/json",
};

function possessive(name: string) {
  const lower = name.toLocaleLowerCase("tr-TR");
  const vowel = lower.match(/[aeıioöuü]/g)?.at(-1) ?? "a";
  const suffix = "aı".includes(vowel) ? "ın" :
    "ei".includes(vowel) ? "in" :
    "ou".includes(vowel) ? "un" : "ün";
  return name + "’" + (/[aeıioöuü]$/.test(lower) ? "n" : "") + suffix;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), { status: 405, headers: cors });
  }

  const expected = Deno.env.get("PUSH_WEBHOOK_SECRET");
  if (!expected || req.headers.get("x-webhook-secret") !== expected) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401, headers: cors });
  }

  try {
    const payload = await req.json();
    const row = payload?.record;
    if (!row?.recipient_id || !row?.portfolio_id) {
      return new Response(JSON.stringify({ skipped: true }), { headers: cors });
    }

    const url = Deno.env.get("SUPABASE_URL");
    const secretKeys = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") ?? "{}");
    const serviceKey = secretKeys.default ?? Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!url || !serviceKey) throw new Error("Supabase server credentials are missing");

    const admin = createClient(url, serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data: devices, error } = await admin
      .from("push_devices")
      .select("expo_push_token")
      .eq("user_id", row.recipient_id)
      .eq("platform", "android");
    if (error) throw error;
    const tokens = [...new Set((devices ?? []).map((d) => d.expo_push_token).filter(Boolean))];
    if (!tokens.length) return new Response(JSON.stringify({ sent: 0 }), { headers: cors });

    const student = String(row.student_name ?? "öğrencin");
    const actor = String(row.actor_name ?? "Birisi");
    const title = String(row.portfolio_title ?? "Portfolyo");
    const body = "❤️ " + actor + ", " + possessive(student) + " " + title + " portfolyosunu beğendi.";

    const messages = tokens.map((to) => ({
      to,
      sound: "default",
      title: "Portfolyon beğenildi",
      body,
      channelId: "likes",
      priority: "high",
      data: { portfolioId: row.portfolio_id, screen: "portfolio" },
    }));

    const response = await fetch("https://exp.host/--/api/v2/push/send", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(messages),
    });
    const result = await response.json();
    if (!response.ok) throw new Error("Expo Push API returned " + response.status);
    return new Response(JSON.stringify({ sent: messages.length, result }), { headers: cors });
  } catch (error) {
    console.error("push-portfolio-like failed", error);
    return new Response(JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }), {
      status: 500,
      headers: cors,
    });
  }
});
