-- افزونهٔ کتابخانه جهانی دیدبان: ذخیره کتاب‌های موردعلاقه کاربران
-- این فایل را یک‌بار در Supabase > SQL Editor اجرا کنید.
create table if not exists public.library_user_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  source text not null,
  external_id text not null,
  title text not null,
  author text,
  cover_url text,
  item_url text,
  item_type text not null default 'favorite' check (item_type in ('favorite','history')),
  created_at timestamptz not null default now(),
  unique (user_id, source, external_id, item_type)
);

alter table public.library_user_items enable row level security;

drop policy if exists "Users read own library items" on public.library_user_items;
create policy "Users read own library items"
on public.library_user_items for select to authenticated
using (auth.uid() = user_id);

drop policy if exists "Users save own library items" on public.library_user_items;
create policy "Users save own library items"
on public.library_user_items for insert to authenticated
with check (auth.uid() = user_id);

drop policy if exists "Users update own library items" on public.library_user_items;
create policy "Users update own library items"
on public.library_user_items for update to authenticated
using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Users delete own library items" on public.library_user_items;
create policy "Users delete own library items"
on public.library_user_items for delete to authenticated
using (auth.uid() = user_id);

revoke all on public.library_user_items from public, anon, authenticated;
grant select, insert, update, delete on public.library_user_items to authenticated;
