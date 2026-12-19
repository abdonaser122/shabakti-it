-- ============================================================
-- تسجيل المستخدمين الجدد (Mader)
-- شغّله في Supabase: SQL Editor ثم Run. آمن لو اتشغل أكتر من مرة.
-- شرط: تكون شغّلت security.sql قبله (عزل بيانات كل مستخدم).
-- ============================================================

-- 1) جدول بيبعتلك بيانات كل حد يسجل (إيميل، تليفون، طريقة التسجيل)
create table if not exists public.signups (
  uid        uuid primary key references auth.users(id) on delete cascade,
  email      text,
  phone      text,
  provider   text,
  created_at timestamptz not null default now(),
  seen       boolean not null default false
);
alter table public.signups enable row level security;
revoke all on public.signups from anon, authenticated;   -- محدش يقراه مباشرة، الدوال تحت بس

-- 2) أول ما حد يسجل، بنسجل بياناته. لو حصل أي خطأ التسجيل نفسه مبيتعطلش.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.signups (uid, email, phone, provider)
  values (new.id, new.email,
          left(coalesce(new.raw_user_meta_data ->> 'phone', ''), 30),
          coalesce(new.raw_app_meta_data ->> 'provider', 'email'))
  on conflict (uid) do nothing;
  return new;
exception when others then
  return new;
end;
$$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- 3) المستخدم يحدّث رقم تليفونه بنفسه (للي سجل بجوجل)
create or replace function public.my_set_phone(p text) returns void
language sql security definer set search_path = ''
as $$
  update public.signups set phone = left(regexp_replace(coalesce(p, ''), '[^0-9+]', '', 'g'), 30)
  where uid = auth.uid();
$$;
revoke execute on function public.my_set_phone(text) from public, anon;
grant  execute on function public.my_set_phone(text) to authenticated;

-- 4) المدير بس يشوف قائمة المسجلين وعدد الجداد
create or replace function public.list_signups() returns setof public.signups
language plpgsql security definer set search_path = ''
as $$
begin
  if not public.is_admin() then raise exception 'not allowed'; end if;
  return query select * from public.signups order by created_at desc limit 200;
end;
$$;
create or replace function public.signups_unseen() returns integer
language plpgsql security definer set search_path = ''
as $$
begin
  if not public.is_admin() then return 0; end if;
  return (select count(*)::int from public.signups where not seen);
end;
$$;
create or replace function public.mark_signups_seen() returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if not public.is_admin() then return; end if;
  update public.signups set seen = true where not seen;
end;
$$;
revoke execute on function public.list_signups(), public.signups_unseen(), public.mark_signups_seen() from public, anon;
grant  execute on function public.list_signups(), public.signups_unseen(), public.mark_signups_seen() to authenticated;

-- 5) المستخدمين اللي سجلوا قبل كده يتضافوا للقائمة (مرة واحدة)
insert into public.signups (uid, email, phone, provider, created_at, seen)
select u.id, u.email, left(coalesce(u.raw_user_meta_data ->> 'phone', ''), 30),
       coalesce(u.raw_app_meta_data ->> 'provider', 'email'), u.created_at, true
from auth.users u on conflict (uid) do nothing;

-- للتراجع (يقفل القائمة بس ومبيمسحش مستخدمين):
-- drop trigger if exists on_auth_user_created on auth.users;
