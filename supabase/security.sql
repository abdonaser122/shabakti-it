-- شبكتي: سياسات الأمان (RLS) — كل مستخدم يشوف بياناته بس.
-- الصق الملف كله في Supabase > SQL Editor ودوس Run. ممكن تشغّله أكتر من مرة بأمان.
-- قبل ما تشغّله: نزّل نسخة احتياطية من التطبيق (حسابي > تنزيل نسخة احتياطية).
--
-- الفكرة:
--  * كل صف في items ليه عمود ws = "مساحة" صاحبه.
--  * أعضاء جدول members (إنت وفريقك) كلهم في المساحة 'main' (بياناتكم الحالية مشتركة زي ما هي).
--  * أي مستخدم تاني مسجّل دخول مساحته 'u_<id>' لوحده، ومش بيشوف ولا يكتب في مساحة حد تاني.
--  * اللي مش مسجّل دخول (anon) ملوش أي قراءة ولا كتابة.

begin;

-- 1) عمود المساحة، والصفوف الحالية كلها تبقى في 'main'
alter table public.items add column if not exists ws text;
update public.items set ws = 'main' where ws is null;

-- 2) دالة بتحدد مساحة اللي مسجّل دخول
create or replace function public.cur_ws() returns text
language sql stable security definer set search_path = ''
as $$
  select case
    when auth.uid() is null then null
    when exists (select 1 from public.members m
                 where lower(m.email) = lower(auth.jwt() ->> 'email')) then 'main'
    else 'u_' || auth.uid()::text
  end;
$$;
revoke execute on function public.cur_ws() from public, anon;
grant execute on function public.cur_ws() to authenticated;

alter table public.items alter column ws set default public.cur_ws();
alter table public.items alter column ws set not null;

-- 3) المفتاح الأساسي (ws, id) عشان نفس الـid ميتعارضش بين مستخدمين
alter table public.items drop constraint if exists items_pkey;
alter table public.items add primary key (ws, id);

-- 4) حد أقصى لحجم الصف (حماية من الإساءة). الصفوف القديمة مش بتتفحص.
alter table public.items drop constraint if exists items_data_size;
alter table public.items add constraint items_data_size check (pg_column_size(data) < 300000) not valid;

-- 5) RLS شغّال على الجدولين ومفيش وصول لغير المسجلين
alter table public.items   enable row level security;
alter table public.members enable row level security;

drop policy if exists members_only  on public.items;
drop policy if exists items_own_ws  on public.items;
create policy items_own_ws on public.items
  for all to authenticated
  using (ws = public.cur_ws())
  with check (ws = public.cur_ws());

-- members: مفيش أي policy، يعني محدش يقراه من التطبيق (الدوال security definer بس)
revoke all on public.items   from anon;
revoke all on public.members from anon, authenticated;
grant select, insert, update, delete on public.items to authenticated;

commit;

-- ========== للتأكد بعد التشغيل (شغّل كل سطر لوحده) ==========
-- select tablename, rowsecurity from pg_tables where schemaname = 'public';        -- الاتنين true
-- select policyname, roles, cmd from pg_policies where schemaname = 'public';      -- items_own_ws بس
-- select ws, count(*) from public.items group by ws;                               -- كله 'main'
--
-- ========== للتراجع (لو حصل أي حاجة) ==========
-- begin;
-- drop policy if exists items_own_ws on public.items;
-- create policy members_only on public.items for all to authenticated
--   using (public.is_member()) with check (public.is_member());
-- commit;
-- (عمود ws والمفتاح الجديد مش بيضروا التطبيق القديم)
