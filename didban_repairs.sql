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
revoke all on public.notifications from public, anon, authenticated;
grant select on public.notifications to authenticated;
grant update (read_at) on public.notifications to authenticated;

create or replace function public.didban_notify_new_announcement()
returns trigger language plpgsql security definer set search_path=pg_catalog, public as $$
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


-- محافظت سمت دیتابیس از وضعیت و مالکیت نظرها؛ UI به‌تنهایی مرجع امنیت نیست.
create or replace function public.didban_secure_comment_write()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_user_id uuid := auth.uid();
  v_can_moderate boolean := false;
begin
  if v_user_id is null then
    if auth.role() = 'service_role' then
      if tg_op = 'DELETE' then return old; else return new; end if;
    end if;
    raise exception 'Authentication required';
  end if;

  if tg_op = 'INSERT' then
    if length(btrim(coalesce(new.body, ''))) < 2 or length(new.body) > 2000 then
      raise exception 'Invalid comment length';
    end if;
    new.user_id := v_user_id;
    new.status := 'pending';
    new.moderated_by := null;
    new.moderated_at := null;
    return new;
  end if;

  if tg_op in ('UPDATE', 'DELETE') then
    v_can_moderate := exists (
      select 1 from public.admin_members a
      where a.user_id = v_user_id and a.role in ('super_admin', 'moderator')
    );

    if not v_can_moderate and old.user_id <> v_user_id then
      raise exception 'Cannot modify another user comment';
    end if;
    if tg_op = 'DELETE' then
      if old.status <> 'pending' and not v_can_moderate then
        raise exception 'Published comments cannot be deleted by their author';
      end if;
      return old;
    end if;

    if new.user_id is distinct from old.user_id
       or new.announcement_id is distinct from old.announcement_id then
      raise exception 'Comment ownership and announcement cannot be changed';
    end if;

    if new.status is distinct from old.status
       or new.moderated_by is distinct from old.moderated_by
       or new.moderated_at is distinct from old.moderated_at then
      if not v_can_moderate then
        raise exception 'Only moderators can change comment moderation state';
      end if;
      if new.status not in ('pending', 'approved', 'rejected') then
        raise exception 'Invalid comment status';
      end if;
      new.moderated_by := v_user_id;
      new.moderated_at := now();
    end if;

    if new.body is distinct from old.body
       and old.status <> 'pending'
       and not v_can_moderate then
      raise exception 'Published comments cannot be edited by their author';
    end if;

    if length(btrim(coalesce(new.body, ''))) < 2 or length(new.body) > 2000 then
      raise exception 'Invalid comment length';
    end if;
    return new;
  end if;

  return new;
end;
$$;
revoke all on function public.didban_secure_comment_write() from public, anon, authenticated;
drop trigger if exists didban_secure_comment_write on public.comments;
create trigger didban_secure_comment_write
before insert or update or delete on public.comments
for each row execute function public.didban_secure_comment_write();

-- آمار بازدید: فقط کاربران واردشده از RPC محدودشده ثبت می‌شوند؛ IP یا اطلاعات حساس دستگاه ذخیره نمی‌شود.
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
