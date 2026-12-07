-- دیدبان: تکمیل داشبورد مدیران، آمار بازدید و اعلان Push
-- این فایل را یک‌بار در Supabase SQL Editor اجرا کنید.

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

-- اجازه مشاهده فهرست پروفایل‌ها فقط برای مدیران؛ کاربران همچنان پروفایل خود را طبق policyهای قبلی می‌بینند.
drop policy if exists "admins can read all profiles" on public.profiles;
create policy "admins can read all profiles" on public.profiles for select to authenticated using (exists(select 1 from public.admin_members a where a.user_id=auth.uid()));

create table if not exists public.didban_push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  endpoint text not null unique,
  subscription jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists didban_push_subscriptions_user_idx on public.didban_push_subscriptions(user_id);
alter table public.didban_push_subscriptions enable row level security;
revoke all on public.didban_push_subscriptions from anon, authenticated;

-- افزودن/حذف عضو یا تعیین رهبر از پنل مرکزی با شناسه کاربر، بدون نیاز به دانستن ایمیل او.
create or replace function public.admin_manage_group_member(target_group_id uuid, target_user_id uuid, action text)
returns void language plpgsql security definer set search_path=public as $$
begin
  if not exists(select 1 from public.admin_members where user_id=auth.uid() and role='super_admin') then
    raise exception 'فقط مدیر ارشد می‌تواند عضویت گروه‌ها را از پنل مرکزی تغییر دهد';
  end if;
  if action='add' then
    insert into public.honeycomb_group_members(group_id,user_id) values(target_group_id,target_user_id) on conflict do nothing;
  elsif action='remove' then
    delete from public.honeycomb_leaders where group_id=target_group_id and user_id=target_user_id;
    delete from public.honeycomb_group_members where group_id=target_group_id and user_id=target_user_id;
  elsif action='leader' then
    if not exists(select 1 from public.honeycomb_group_members where group_id=target_group_id and user_id=target_user_id) then
      raise exception 'کاربر عضو این گروه نیست';
    end if;
    insert into public.honeycomb_leaders(group_id,user_id) values(target_group_id,target_user_id) on conflict do nothing;
  else
    raise exception 'عملیات نامعتبر است';
  end if;
end; $$;
revoke all on function public.admin_manage_group_member(uuid,uuid,text) from public;
grant execute on function public.admin_manage_group_member(uuid,uuid,text) to authenticated;

create or replace function public.admin_set_user_role(target_user_id uuid, target_role text)
returns void language plpgsql security definer set search_path=public as $$
begin
  if not exists(select 1 from public.admin_members where user_id=auth.uid() and role='super_admin') then raise exception 'فقط مدیر ارشد اجازه تغییر نقش مدیران را دارد'; end if;
  if target_role='none' then
    delete from public.admin_members where user_id=target_user_id and role<>'super_admin';
  elsif target_role in ('content_manager','library_manager','moderator','user_manager') then
    insert into public.admin_members(user_id,role) values(target_user_id,target_role)
    on conflict(user_id) do update set role=excluded.role;
  else raise exception 'نقش انتخاب‌شده معتبر نیست'; end if;
end; $$;
revoke all on function public.admin_set_user_role(uuid,text) from public;
grant execute on function public.admin_set_user_role(uuid,text) to authenticated;
