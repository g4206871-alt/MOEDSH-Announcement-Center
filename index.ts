import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const authHeader = req.headers.get("Authorization") || "";
  const token = authHeader.replace(/^Bearer\s+/i, "");
  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const botToken = Deno.env.get("TELEGRAM_BOT_TOKEN");
  const chatId = Deno.env.get("TELEGRAM_CHAT_ID");
  if (!supabaseUrl || !anonKey || !serviceKey || !botToken || !chatId) {
    return json({ error: "Server secrets are not configured" }, 500);
  }
  if (!token) return json({ error: "Authentication required" }, 401);

  const userClient = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: authData, error: authError } = await userClient.auth.getUser(token);
  if (authError || !authData.user) return json({ error: "Invalid session" }, 401);
  const user = authData.user;

  let payload: { event?: string; comment_id?: string };
  try { payload = await req.json(); } catch { return json({ error: "Invalid JSON" }, 400); }

  const admin = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: profile } = await admin.from("profiles")
    .select("display_name").eq("id", user.id).maybeSingle();
  const displayName = clean(profile?.display_name || user.user_metadata?.display_name || "کاربر", 100);

  let eventKey = "";
  let message = "";
  if (payload.event === "signup") {
    eventKey = `signup:${user.id}`;
    message = `🟢 <b>ثبت‌نام جدید در دیدبان</b>\nنام: ${html(displayName)}\nزمان: ${new Date().toLocaleString("fa-AF", { timeZone: "Asia/Kabul" })}`;
  } else if (payload.event === "comment" && payload.comment_id) {
    const { data: comment, error } = await admin.from("comments")
      .select("id,body,user_id,announcement_id,status,announcements(title)")
      .eq("id", payload.comment_id).eq("user_id", user.id).maybeSingle();
    if (error || !comment) return json({ error: "Comment not found or not owned by user" }, 404);
    eventKey = `comment:${comment.id}`;
    const articleTitle = clean((comment as any).announcements?.title || "خبر", 160);
    const commentBody = clean(comment.body || "", 1200);
    message = `💬 <b>نظر جدید در دیدبان</b>\nکاربر: ${html(displayName)}\nخبر: ${html(articleTitle)}\nنظر: ${html(commentBody)}\nوضعیت: در انتظار بررسی`;
  } else {
    return json({ error: "Unsupported event" }, 400);
  }

  // Idempotency: a repeated request for the same signup/comment is not sent twice.
  const { error: logError } = await admin.from("telegram_notification_log")
    .insert({ event_key: eventKey });
  if (logError) {
    if (logError.code === "23505") return json({ ok: true, duplicate: true });
    return json({ error: "Could not record notification" }, 500);
  }

  const tg = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ chat_id: chatId, text: message, parse_mode: "HTML", disable_web_page_preview: true }),
  });
  const tgResult = await tg.json().catch(() => ({}));
  if (!tg.ok || !tgResult.ok) {
    await admin.from("telegram_notification_log").delete().eq("event_key", eventKey);
    return json({ error: "Telegram delivery failed", details: tgResult.description || "Telegram API error" }, 502);
  }
  return json({ ok: true });
});

function clean(value: string, max: number) {
  return String(value).replace(/[\u0000-\u001f\u007f]/g, " ").slice(0, max);
}
function html(value: string) {
  return value.replaceAll("&", "&amp;").replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;").replaceAll('"', "&quot;");
}
function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}
