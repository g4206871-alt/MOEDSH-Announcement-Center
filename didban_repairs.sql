-- دیدبان: تکمیل اعلان‌های داخلی و آمار بازدید
-- این فایل را یک‌بار در Supabase SQL Editor اجرا کنید. پیش از اجرا از دیتابیس نسخه پشتیبان داشته باشید.

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  body text,
  created_at timestamptz not null default now(),
  read_at timestamptz
);
create index if not exists notifications_user_created_idx on public.notifications(user_id, created_at desc);
alter table public.notifications enable row level security;
drop policy if exists "users read own notifications" on public.notifications;
create policy "users read own notifications" on public.notifications for select to authenticated using (user_id = auth.uid());
drop policy if exists "users mark own notifications read" on public.notifications;
create policy "users mark own notifications read" on public.notifications for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
revoke insert, delete on public.notifications from anon, authenticated;
grant select, update on public.notifications to authenticated;

create or replace function public.didban_notify_new_announcement()
returns trigger language plpgsql security definer set search_path=public as $$
begin
  insert into public.notifications(user_id,title,body)
  select p.id, new.title, left(coalesce(new.body,''),500)
  from public.profiles p
  where p.id is not null
  on conflict do nothing;
  return new;
end; $$;
revoke all on function public.didban_notify_new_announcement() from public;
drop trigger if exists didban_announcement_notification on public.announcements;
create trigger didban_announcement_notification after insert on public.announcements
for each row execute function public.didban_notify_new_announcement();

-- آمار بازدید: هر نشست/صفحه در جدول ثبت می‌شود؛ IP یا اطلاعات حساس دستگاه ذخیره نمی‌شود.
create table if not exists public.didban_page_visits (
  id bigint generated always as identity primary key,
  session_key text not null,
  user_id uuid null references auth.users(id) on delete set null,
  path text not null default '/',
  created_at timestamptz not null default now()
);
create index if not exists didban_page_visits_created_at_idx on public.didban_page_visits(created_at desc);
create index if not exists didban_page_visits_session_idx on public.didban_page_visits(session_key);
alter table public.didban_page_visits enable row level security;
drop policy if exists "public can record didban visits" on public.didban_page_visits;
create policy "public can record didban visits" on public.didban_page_visits for insert to anon, authenticated with check (char_length(session_key) between 10 and 100 and char_length(path) <= 500);
drop policy if exists "admins can read didban visits" on public.didban_page_visits;
create policy "admins can read didban visits" on public.didban_page_visits for select to authenticated using (exists(select 1 from public.admin_members a where a.user_id=auth.uid()));
