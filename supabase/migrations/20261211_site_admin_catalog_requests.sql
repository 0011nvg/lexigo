-- Site-owner privileges are separate from teacher/student roles.
create table if not exists public.site_admins (
 user_id uuid primary key references auth.users(id) on delete cascade,
 granted_at timestamptz not null default now()
);
alter table public.site_admins enable row level security;
revoke all on public.site_admins from public, anon, authenticated;
grant select on public.site_admins to authenticated;
drop policy if exists site_admin_self on public.site_admins;
create policy site_admin_self on public.site_admins for select to authenticated using (user_id=(select auth.uid()));
create table if not exists public.catalog_word_requests (
 id uuid primary key default gen_random_uuid(),
 created_by uuid not null default auth.uid() references auth.users(id) on delete cascade,
 grade integer not null check(grade between 2 and 11),
 section_anchor text not null check(char_length(section_anchor) between 1 and 100),
 en text not null check(char_length(btrim(en)) between 1 and 80 and en ~ '[A-Za-z]'),
 ru text not null check(char_length(btrim(ru)) between 1 and 120),
 status text not null default 'pending' check(status in ('pending','published')),
 created_at timestamptz not null default now(),
 published_at timestamptz,
 commit_sha text check(commit_sha is null or commit_sha ~ '^[0-9a-f]{40}$'),
 check ((status='pending' and published_at is null and commit_sha is null) or (status='published' and published_at is not null and commit_sha is not null))
);
create unique index if not exists catalog_word_requests_unique on public.catalog_word_requests(created_by,grade,section_anchor,lower(btrim(en)),lower(btrim(ru)));
alter table public.catalog_word_requests enable row level security;
revoke all on public.catalog_word_requests from public, anon, authenticated;
grant select on public.catalog_word_requests to authenticated;
grant insert (grade, section_anchor, en, ru) on public.catalog_word_requests to authenticated;
grant delete on public.catalog_word_requests to authenticated;
drop policy if exists catalog_admin_read on public.catalog_word_requests;
create policy catalog_admin_read on public.catalog_word_requests for select to authenticated using (created_by=(select auth.uid()) and exists(select 1 from public.site_admins a where a.user_id=(select auth.uid())));
drop policy if exists catalog_admin_insert on public.catalog_word_requests;
create policy catalog_admin_insert on public.catalog_word_requests for insert to authenticated with check (created_by=(select auth.uid()) and status='pending' and exists(select 1 from public.site_admins a where a.user_id=(select auth.uid())));
drop policy if exists catalog_admin_cancel on public.catalog_word_requests;
create policy catalog_admin_cancel on public.catalog_word_requests for delete to authenticated using (created_by=(select auth.uid()) and status='pending' and exists(select 1 from public.site_admins a where a.user_id=(select auth.uid())));
