-- ============================================================
-- MyExpense — เพิ่มระบบสมาชิกและรายรับ
--
-- ไฟล์นี้เป็นบันทึกสิ่งที่ทำกับฐานข้อมูลไปแล้ว
-- รันซ้ำได้ ไม่ลบข้อมูล ไม่ลบตาราง
--
-- ต่างจาก 01 (myexpense-seed.sql) ที่ลบตารางแล้วสร้างใหม่
-- ไฟล์นั้นใช้ตอนเริ่มจากศูนย์เท่านั้น ถ้ามีข้อมูลแล้วห้ามรัน
-- ============================================================

-- ------------------------------------------------------------
-- 1) ตาราง expenses เพิ่มประเภทรายการและเจ้าของ
-- ------------------------------------------------------------

-- แยกว่าเป็นรายจ่ายหรือรายรับ แถวเดิมทั้งหมดถือเป็นรายจ่าย
alter table public.expenses
  add column if not exists kind text not null default 'expense'
  check (kind in ('expense', 'income'));

comment on column public.expenses.kind is
  'ประเภทรายการ expense คือรายจ่าย income คือรายรับ';

-- เจ้าของรายการ ฐานข้อมูลใส่ให้อัตโนมัติจากผู้ที่ล็อกอินอยู่
alter table public.expenses
  add column if not exists user_id uuid default auth.uid()
  references auth.users(id) on delete cascade;

comment on column public.expenses.user_id is
  'เจ้าของรายการ อ้างอิงผู้ใช้ใน auth.users ระบบใส่ให้อัตโนมัติจากผู้ที่ล็อกอิน';

create index if not exists expenses_user_id_idx on public.expenses(user_id);

-- ------------------------------------------------------------
-- 2) RLS ของ expenses — แต่ละคนแตะได้แต่รายการของตัวเอง
--    ถ้าไม่เปิดส่วนนี้ ใครมี anon key ก็อ่านและแก้ได้ทุกแถว
-- ------------------------------------------------------------
alter table public.expenses enable row level security;

drop policy if exists expenses_select_own on public.expenses;
create policy expenses_select_own on public.expenses
  for select to authenticated using (user_id = auth.uid());

drop policy if exists expenses_insert_own on public.expenses;
create policy expenses_insert_own on public.expenses
  for insert to authenticated with check (user_id = auth.uid());

drop policy if exists expenses_update_own on public.expenses;
create policy expenses_update_own on public.expenses
  for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists expenses_delete_own on public.expenses;
create policy expenses_delete_own on public.expenses
  for delete to authenticated using (user_id = auth.uid());

-- ------------------------------------------------------------
-- 3) ตาราง profiles รวมข้อมูลผู้ใช้
--    รหัสผ่านไม่ได้เก็บที่นี่ Supabase Auth เก็บแบบเข้ารหัสไว้ให้แล้ว
-- ------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null unique check (length(trim(username)) between 3 and 30),
  email text,
  created_at timestamptz not null default now()
);

comment on table  public.profiles            is 'ข้อมูลผู้ใช้ของแอป MyExpense หนึ่งแถวคือหนึ่งบัญชี ไม่เก็บรหัสผ่าน';
comment on column public.profiles.id         is 'รหัสผู้ใช้ ใช้ค่าเดียวกับ auth.users';
comment on column public.profiles.username   is 'ชื่อผู้ใช้ที่กรอกตอนสมัคร ยาว 3 ถึง 30 ตัวอักษร ห้ามซ้ำ';
comment on column public.profiles.email      is 'อีเมลที่ใช้ล็อกอิน';
comment on column public.profiles.created_at is 'เวลาที่สมัครสมาชิก';

alter table public.profiles enable row level security;

drop policy if exists profiles_select_own on public.profiles;
create policy profiles_select_own on public.profiles
  for select to authenticated using (id = auth.uid());

drop policy if exists profiles_update_own on public.profiles;
create policy profiles_update_own on public.profiles
  for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

-- ------------------------------------------------------------
-- 4) ตอนสมัครสมาชิก ข้อมูลที่กรอกไหลเข้าตาราง profiles อัตโนมัติ
--    ชื่อผู้ใช้อ่านจาก metadata ที่แอปส่งมาตอน sign up
-- ------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, username, email)
  values (
    new.id,
    coalesce(nullif(trim(new.raw_user_meta_data->>'username'), ''), split_part(new.email, '@', 1)),
    new.email
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created_profile on auth.users;
create trigger on_auth_user_created_profile
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ------------------------------------------------------------
-- 5) ยกรายการเดิมที่ยังไม่มีเจ้าของให้ผู้ใช้คนแรกที่สมัครเท่านั้น
--    เงื่อนไข count <= 1 กันไม่ให้คนที่สมัครทีหลังมาคว้าไปด้วย
-- ------------------------------------------------------------
create or replace function public.claim_orphan_expenses()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if (select count(*) from auth.users) <= 1 then
    update public.expenses set user_id = new.id where user_id is null;
  end if;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created_claim_expenses on auth.users;
create trigger on_auth_user_created_claim_expenses
  after insert on auth.users
  for each row execute function public.claim_orphan_expenses();

-- ------------------------------------------------------------
-- 6) เช็คชื่อผู้ใช้ซ้ำ ให้หน้าสมัครเรียกก่อนส่งฟอร์มได้
--    คืนค่าแค่ true/false ไม่เปิดเผยข้อมูลผู้ใช้คนอื่น
-- ------------------------------------------------------------
create or replace function public.username_taken(check_username text)
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1 from public.profiles
    where lower(username) = lower(trim(check_username))
  );
$$;

comment on function public.username_taken(text) is
  'เช็คว่าชื่อผู้ใช้นี้มีคนใช้แล้วหรือยัง ใช้ตอนสมัครสมาชิก คืนค่า true ถ้าซ้ำ';

-- ------------------------------------------------------------
-- 7) ปิดช่องไม่ให้เรียกฟังก์ชันของ trigger ผ่าน API
-- ------------------------------------------------------------
revoke execute on function public.claim_orphan_expenses() from anon, authenticated, public;
revoke execute on function public.handle_new_user() from anon, authenticated, public;
grant  execute on function public.username_taken(text) to anon, authenticated;
