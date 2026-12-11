-- MOEDSH Announcement Center: schema.sql
create extension if not exists pgcrypto;

create table if not exists public.announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 150),
  category text not null default 'عمومی'
    check (category in ('عمومی','اخبار درسی','امتحانات','پروژه‌ها','برنامه‌ها')),
  importance text not null default 'normal'
    check (importance in ('normal','urgent')),
  body text not null,
  author_name text,
  created_at timestamptz not null default now()
);

-- Allowlist: only user IDs explicitly added here are administrators.
create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade
);
alter table public.admin_users enable row level security;
revoke all on public.admin_users from anon, authenticated;

create or replace function public.is_moedsh_admin()
returns boolean
language sql
stable
security definer
set search_path = pg_catalog, public
as $$
  select exists (
    select 1 from public.admin_users
    where user_id = auth.uid()
  );
$$;
revoke all on function public.is_moedsh_admin() from public;
grant execute on function public.is_moedsh_admin() to authenticated;

alter table public.announcements enable row level security;

drop policy if exists "Public can read announcements" on public.announcements;
create policy "Public can read announcements"
on public.announcements for select
to anon, authenticated
using (true);

drop policy if exists "Only MOEDSH admins can publish" on public.announcements;
create policy "Only MOEDSH admins can publish"
on public.announcements for insert
to authenticated
with check (public.is_moedsh_admin());

drop policy if exists "Only MOEDSH admins can delete" on public.announcements;
create policy "Only MOEDSH admins can delete"
on public.announcements for delete
to authenticated
using (public.is_moedsh_admin());

-- بعد از ساخت کاربر مدیر در Authentication > Users،
-- شناسه UUID او را بردار و دستور زیر را با شناسه واقعی اجرا کن:
-- insert into public.admin_users (user_id) values ('PASTE-ADMIN-USER-UUID-HERE');
