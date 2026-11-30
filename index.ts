// Supabase Edge Function: telegram-notify
// نام تابع هنگام انتشار باید دقیقاً  telegram-notify  باشد (سایت با همین نام صدایش می‌زند).
// Secrets لازم: TELEGRAM_BOT_TOKEN و TELEGRAM_CHAT_ID
// توصیه: گزینهٔ «Verify JWT / Enforce JWT Verification» برای این تابع خاموش باشد.
// (احراز هویت داخل خود تابع انجام می‌شود؛ بدون این کار، ثبت‌نامِ بدون ورود نمی‌تواند پیام بفرستد.)
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-api-version",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
// ثبت‌نام بدون ورود فقط برای حساب‌هایی پذیرفته می‌شود که تازه ساخته شده‌اند.
const SIGNUP_WINDOW_MS = 30 * 60 * 1000;

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const botToken = Deno.env.get("TELEGRAM_BOT_TOKEN");
  const chatId = Deno.env.get("TELEGRAM_CHAT_ID");
  const missing: string[] = [];
  if (!supabaseUrl) missing.push("SUPABASE_URL");
  if (!serviceKey) missing.push("SUPABASE_SERVICE_ROLE_KEY");
  if (!botToken) missing.push("TELEGRAM_BOT_TOKEN");
  if (!chatId) missing.push("TELEGRAM_CHAT_ID");
  if (missing.length) return json({ error: "Server secrets are not configured", missing }, 500);

  let payload: { event?: string; comment_id?: string; user_id?: string };
  try {
    payload = await req.json();
  } catch {
    return json({ error: "Invalid JSON" }, 400);
  }

  const admin = createClient(supabaseUrl!, serviceKey!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  // کاربر واردشده (اگر نشست معتبر وجود داشته باشد)
  const token = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
  let user: any = null;
  if (token) {
    const { data, error } = await admin.auth.getUser(token);
    if (!error && data?.user) user = data.user;
  }

  let eventKey = "";
  let message = "";

  if (payload.event === "signup") {
    let target = user;
    if (!target) {
      const id = String(payload.user_id || "");
      if (!UUID_RE.test(id)) return json({ error: "Authentication required" }, 401);
      const { data, error } = await admin.auth.admin.getUserById(id);
      if (error || !data?.user) return json({ error: "User not found" }, 404);
      const age = Date.now() - new Date(data.user.created_at).getTime();
      if (!(age >= 0 && age <= SIGNUP_WINDOW_MS)) {
        return json({ error: "Signup notification window expired" }, 403);
      }
      target = data.user;
    }
    const displayName = await nameOf(admin, target);
    eventKey = `signup:${target.id}`;
    message =
      `🟢 <b>ثبت‌نام جدید در دیدبان</b>\n` +
      `نام: ${html(displayName)}\n` +
      `ایمیل: ${html(clean(target.email || "", 160))}\n` +
      `زمان: ${html(nowKabul())}`;
  } else if (payload.event === "comment" && payload.comment_id) {
    if (!user) return json({ error: "Authentication required" }, 401);
    const { data: comment, error } = await admin.from("comments")
      .select("id,body,user_id,announcement_id")
      .eq("id", payload.comment_id).eq("user_id", user.id).maybeSingle();
    if (error) return json({ error: "Comment lookup failed", details: error.message }, 500);
    if (!comment) return json({ error: "Comment not found or not owned by user" }, 404);

    // عنوان خبر جداگانه خوانده می‌شود تا به رابطهٔ بین جدول‌ها وابسته نباشیم.
    const { data: ann } = await admin.from("announcements")
      .select("title").eq("id", comment.announcement_id).maybeSingle();
    const displayName = await nameOf(admin, user);
    eventKey = `comment:${comment.id}`;
    message =
      `💬 <b>نظر جدید در دیدبان</b>\n` +
      `کاربر: ${html(displayName)}\n` +
      `خبر: ${html(clean(ann?.title || "خبر", 160))}\n` +
      `نظر: ${html(clean(comment.body || "", 1200))}\n` +
      `وضعیت: در انتظار بررسی`;
  } else {
    return json({ error: "Unsupported event" }, 400);
  }

  // جلوگیری از ارسال تکراری برای یک ثبت‌نام/نظر
  const { error: logError } = await admin.from("telegram_notification_log")
    .insert({ event_key: eventKey });
  if (logError) {
    if (logError.code === "23505") return json({ ok: true, duplicate: true });
    return json({
      error: "Could not record notification (آیا فایل telegram_notification_log.sql را اجرا کرده‌اید؟)",
      details: logError.message,
    }, 500);
  }

  let tgResult: any = {};
  let delivered = false;
  try {
    const tg = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: chatId,
        text: message,
        parse_mode: "HTML",
        disable_web_page_preview: true,
      }),
      signal: AbortSignal.timeout(10000),
    });
    tgResult = await tg.json().catch(() => ({}));
    delivered = tg.ok && tgResult.ok === true;
  } catch (err) {
    tgResult = { description: String((err as Error)?.message || err) };
  }

  if (!delivered) {
    // اگر ارسال نشد، ثبت را پاک می‌کنیم تا بار بعد دوباره تلاش شود.
    await admin.from("telegram_notification_log").delete().eq("event_key", eventKey);
    return json({
      error: "Telegram delivery failed",
      details: tgResult.description || "Telegram API error",
    }, 502);
  }
  return json({ ok: true });
});

async function nameOf(admin: any, u: any): Promise<string> {
  const { data: profile } = await admin.from("profiles")
    .select("display_name").eq("id", u.id).maybeSingle();
  const fallback = String(u.email || "").split("@")[0];
  return clean(profile?.display_name || u.user_metadata?.display_name || fallback || "کاربر", 100);
}
function nowKabul() {
  return new Date().toLocaleString("fa-AF", { timeZone: "Asia/Kabul" });
}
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
