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
-- امنیت ثبت بازدید: فقط کاربران واردشده، فقط از طریق RPC و با محدودیت نرخ.
create or replace function public.didban_is_admin()
returns boolean
language sql
stable
security definer
set search_path = pg_catalog, public
as $$
  select exists (
    select 1
    from public.admin_members a
    where a.user_id = auth.uid()
  );
$$;
revoke all on function public.didban_is_admin() from public, anon;
grant execute on function public.didban_is_admin() to authenticated;

alter table public.didban_page_visits enable row level security;
drop policy if exists "public can record didban visits" on public.didban_page_visits;
drop policy if exists "admins can read didban visits" on public.didban_page_visits;
drop policy if exists "didban admins read visits" on public.didban_page_visits;
revoke all on public.didban_page_visits from public, anon, authenticated;
grant select on public.didban_page_visits to authenticated;
create policy "didban admins read visits"
on public.didban_page_visits for select
to authenticated
using (public.didban_is_admin());

create or replace function public.didban_record_visit(p_session_key text, p_path text)
returns boolean
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_user_id uuid := auth.uid();
begin
  if v_user_id is null then
    raise exception 'Authentication required';
  end if;
  if p_session_key is null or p_session_key !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$' then
    raise exception 'Invalid session key';
  end if;
  if p_path is null or length(p_path) > 180 or p_path !~ '^/[A-Za-z0-9._/-]*$' then
    raise exception 'Invalid page path';
  end if;

  -- قفل تراکنشی مانع عبور هم‌زمان چند درخواست از محدودیت نرخ می‌شود.
  perform pg_advisory_xact_lock(hashtextextended(v_user_id::text || ':' || p_path, 0));

  -- حداکثر یک ثبت برای هر کاربر و مسیر در هر ۳۰ دقیقه؛ شناسه کاربر از JWT گرفته می‌شود.
  if exists (
    select 1
    from public.didban_page_visits v
    where v.user_id = v_user_id
      and v.path = p_path
      and v.created_at > now() - interval '30 minutes'
  ) then
    return false;
  end if;

  insert into public.didban_page_visits(session_key, user_id, path)
  values (p_session_key, v_user_id, p_path);
  return true;
end;
$$;
revoke all on function public.didban_record_visit(text, text) from public, anon;
grant execute on function public.didban_record_visit(text, text) to authenticated;


-- جدول نقش‌ها: کاربران فقط عضویت خود را می‌خوانند؛ نوشتن مستقیم از مرورگر ممنوع است.
create or replace function public.didban_is_super_admin()
returns boolean
language sql
stable
security definer
set search_path = pg_catalog, public
as $$
  select exists (
    select 1 from public.admin_members a
    where a.user_id = auth.uid() and a.role = 'super_admin'
  );
$$;
revoke all on function public.didban_is_super_admin() from public, anon;
grant execute on function public.didban_is_super_admin() to authenticated;

alter table public.admin_members enable row level security;
revoke all on public.admin_members from public, anon, authenticated;
grant select on public.admin_members to authenticated;

do $$
declare pol record;
begin
  for pol in
    select policyname from pg_policies
    where schemaname = 'public' and tablename = 'admin_members'
  loop
    execute format('drop policy %I on public.admin_members', pol.policyname);
  end loop;
end $$;

create policy "didban read own membership or super admin"
on public.admin_members for select to authenticated
using (user_id = auth.uid() or public.didban_is_super_admin());

-- اجازه مشاهده فهرست پروفایل‌ها فقط برای مدیران؛ کاربران همچنان پروفایل خود را طبق policyهای قبلی می‌بینند.
drop policy if exists "admins can read all profiles" on public.profiles;
create policy "admins can read all profiles" on public.profiles for select to authenticated
using (exists(select 1 from public.admin_members a where a.user_id=auth.uid() and a.role in ('super_admin','user_manager')));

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
returns void language plpgsql security definer set search_path=pg_catalog, public as $$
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
returns void language plpgsql security definer set search_path=pg_catalog, public as $$
begin
  if not exists(select 1 from public.admin_members where user_id=auth.uid() and role='super_admin') then raise exception 'فقط مدیر ارشد اجازه تغییر نقش مدیران را دارد'; end if;
  if exists(select 1 from public.admin_members where user_id=target_user_id and role='super_admin') then
    raise exception 'تغییر نقش مدیر ارشد از این تابع مجاز نیست';
  end if;
  if target_role='none' then
    delete from public.admin_members where user_id=target_user_id;
  elsif target_role in ('content_manager','library_manager','moderator','user_manager') then
    insert into public.admin_members(user_id,role) values(target_user_id,target_role)
    on conflict(user_id) do update set role=excluded.role;
  else raise exception 'نقش انتخاب‌شده معتبر نیست'; end if;
end; $$;
revoke all on function public.admin_set_user_role(uuid,text) from public;
grant execute on function public.admin_set_user_role(uuid,text) to authenticated;
