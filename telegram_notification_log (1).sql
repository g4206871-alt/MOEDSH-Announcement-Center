-- Idempotency log for Telegram notifications sent by the Edge Function.
-- Safe to run more than once; does not touch existing site data.
create table if not exists public.telegram_notification_log (
  event_key text primary key,
  created_at timestamptz not null default now()
);
alter table public.telegram_notification_log enable row level security;
revoke all on public.telegram_notification_log from anon, authenticated;
-- The Edge Function accesses this table with the service-role key only.
