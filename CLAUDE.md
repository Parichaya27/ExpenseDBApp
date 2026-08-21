@AGENTS.md

# MyExpense — แอปบันทึกรายจ่ายส่วนตัว

แอปบันทึก**รายรับรายจ่าย**ส่วนตัว **มีระบบสมาชิกหลายคน** แต่ละคนเห็นแต่ข้อมูลของตัวเอง
เป็นโปรเจกต์ของคอร์ส 9Expert (Build Business App with Claude Code)
เริ่มจาก checkpoint **m04-finish** ตอนนี้เลย Module 5 มาแล้ว

## สถานะปัจจุบัน

ทำได้แล้ว: สมัครสมาชิก/เข้าสู่ระบบ/ออกจากระบบ, หน้าทักทายพร้อมสรุปรายรับ-รายจ่าย-คงเหลือ,
เพิ่ม/แก้/ลบรายการทั้งรายรับและรายจ่าย, ข้อมูลอยู่บน Supabase ไม่หายเมื่อ refresh,
ตรวจข้อมูลก่อนบันทึกพร้อมข้อความเตือนภาษาไทย, กรองตามเดือน/ประเภท/หมวด,
สรุปรายจ่ายตามหมวดพร้อมแถบสัดส่วน

**การบันทึกเป็นแบบแสดงผลทันที** (optimistic) — รายการขึ้นหน้าจอก่อน
แล้วส่งไป Supabase เบื้องหลัง ถ้าล้มเหลวจะย้อนหน้าจอกลับพร้อมบอกเหตุผลภาษาไทย

## คำสั่ง

```bash
npm run dev     # dev server
npm run build   # ต้องผ่านก่อน deploy ทุกครั้ง
npm run lint
```

## Stack

- **Next.js 16.2.12** (App Router, Turbopack) + React 19.2.4 + TypeScript
- **Tailwind CSS v4** — ตั้งค่าใน CSS ด้วย `@theme` ใน `src/app/globals.css` **ไม่มี** `tailwind.config.js` อย่าสร้างขึ้นมา
- import ด้วย alias `@/` ชี้ไปที่ `src/`

Next.js เวอร์ชันนี้ใหม่กว่าข้อมูลที่โมเดลเคยเห็น — อ่าน `node_modules/next/dist/docs/`
ก่อนเขียนโค้ดที่แตะ API ของ Next ตามที่ `AGENTS.md` กำหนด

## กฎที่ห้ามพลาด

### 1. สีตาม CI ของ 9Expert — ห้ามใช้โทนอุ่นทุกกรณี

**ห้ามใช้ ส้ม แดง เหลือง อำพัน** เด็ดขาด รวมถึงสีแจ้ง error ด้วย
ใช้ได้แค่ token ที่ประกาศไว้ใน `@theme` ของ `src/app/globals.css` เท่านั้น
(`brand`, `azure`, `tint`, `ice`, `navy`, `zest`, `ink`, `line`, `mist` ฯลฯ)
สัดส่วน: น้ำเงินแบรนด์ 60% / ฟ้า+ขาว 30% / เขียวมะนาว `zest` 10%
อย่าใช้สีดิบของ Tailwind เช่น `text-red-500` หรือ `bg-gray-100`

### 2. ภาษาไทยทั้งหมด

ข้อความบน UI, ข้อความเตือน, comment ในโค้ด และ comment ใน SQL เขียนภาษาไทย
ฟอนต์ใช้ **Noto Sans Thai** ตั้งไว้ใน `layout.tsx` แล้ว (Geist ที่ Next ให้มาไม่รองรับภาษาไทย)
จำนวนเงินแสดงผ่าน `formatBaht()` เสมอ ห้าม format เอง

### 3. หมวดค่าใช้จ่ายมีที่มาที่เดียว

`CATEGORIES` ใน `src/lib/categories.ts` คือแหล่งความจริงเดียว
มี 6 หมวด: อาหาร, เดินทาง, ช้อปปิ้ง, ค่าบ้าน, สุขภาพ, อื่น ๆ
เพิ่มหรือแก้หมวดต้องแก้ที่ไฟล์นี้ที่เดียว และต้องเพิ่มสีใน `CATEGORY_COLOR` ด้วย

### 4. ห้ามทำให้ข้อมูลข้าม user เด็ดขาด

ตาราง `expenses` และ `profiles` เปิด RLS ไว้ กติกาคือ `user_id = auth.uid()`
แอปจึงเห็นแต่ข้อมูลของคนที่ล็อกอินอยู่ **ห้ามส่ง `user_id` ไปเองตอน insert**
ฐานข้อมูลใส่ให้อัตโนมัติจาก `default auth.uid()` ถ้าส่งไปเองแล้วไม่ตรงกับตัวเอง RLS จะปฏิเสธ

ห้ามใช้ service_role key ในแอปนี้ทุกกรณี เพราะมันข้าม RLS ได้หมด

### 5. กฎตรวจข้อมูลต้องตรงกับฐานข้อมูล

`src/lib/validate.ts` คุมกฎฝั่งหน้าเว็บ: เงิน > 0 และ ≤ 500,000 / วันที่ไม่เป็นอนาคต / ต้องเลือกหมวด
ถ้าแก้กฎตรงนี้ ต้องแก้ `check` constraint ใน `supabase/myexpense-seed.sql` ให้ตรงกันด้วย

## โครงไฟล์

```
src/app/page.tsx          Client Component ถือ state ทั้งหมด + ประตูเช็คว่าล็อกอินหรือยัง
src/app/layout.tsx        ฟอนต์ไทย + metadata
src/app/globals.css       design token ของ 9Expert CI
src/components/AuthForm.tsx    หน้าเข้าสู่ระบบ / สมัครสมาชิก
src/components/Greeting.tsx    หน้าทักทาย + การ์ดสรุปรายรับ/รายจ่าย/คงเหลือ
src/components/           ExpenseForm, ExpenseTable, CategorySummary, Filters
src/lib/supabase.ts       จุดเชื่อมต่อจุดเดียว ทั้ง auth และตาราง
src/lib/types.ts          type Expense, Kind, Profile
src/lib/categories.ts     EXPENSE_CATEGORIES, INCOME_CATEGORIES, categoriesFor(), formatBaht()
src/lib/validate.ts       กฎตรวจข้อมูล
supabase/myexpense-seed.sql        SQL ตั้งต้น ลบตารางแล้วสร้างใหม่ ห้ามรันถ้ามีข้อมูลแล้ว
supabase/02-add-auth-and-income.sql SQL เพิ่มสมาชิก+รายรับ+RLS รันซ้ำได้ ไม่ลบข้อมูล
```

## ฐานข้อมูล Supabase

project `behuxkntjccexzdivomf` (PostgreSQL 17) **เปิด RLS แล้วทั้งสองตาราง**

### ตาราง expenses

| คอลัมน์ | ชนิด | หมายเหตุ |
|---|---|---|
| `id` | uuid | primary key, `gen_random_uuid()` |
| `expense_date` | date | not null |
| `category` | text | not null |
| `amount` | numeric(12,2) | `check (amount > 0)` ทั้งรายรับและรายจ่ายเก็บเป็นเลขบวก |
| `note` | text | ว่างได้ |
| `kind` | text | `expense` หรือ `income` ค่าเริ่มต้น `expense` |
| `user_id` | uuid | เจ้าของ อ้าง `auth.users` ค่าเริ่มต้น `auth.uid()` |
| `created_at` | timestamptz | `now()` |

### ตาราง profiles

| คอลัมน์ | ชนิด | หมายเหตุ |
|---|---|---|
| `id` | uuid | primary key อ้าง `auth.users` |
| `username` | text | not null unique ยาว 3-30 ตัวอักษร |
| `email` | text | อีเมลที่ใช้ล็อกอิน |
| `created_at` | timestamptz | `now()` |

**ไม่มีตารางเก็บรหัสผ่าน** Supabase Auth เก็บแบบเข้ารหัสไว้ใน `auth.users` ให้แล้ว

### trigger ที่ทำงานตอนสมัครสมาชิก

- `on_auth_user_created_profile` → สร้างแถวใน `profiles` จาก `raw_user_meta_data->>'username'`
- `on_auth_user_created_claim_expenses` → ยกรายการที่ `user_id is null` ให้ผู้ใช้**คนแรก**เท่านั้น

### ฟังก์ชันที่แอปเรียก

- `username_taken(text)` → เช็คชื่อผู้ใช้ซ้ำก่อนสมัคร เรียกได้ตอนยังไม่ล็อกอิน

**จุดที่ต้องระวัง:**
- `amount` เป็น `numeric` PostgreSQL อาจส่งกลับเป็น string ต้อง `Number()` ก่อนใช้
- `note` เป็น null ได้ในฐานข้อมูล แต่ `Expense.note` เป็น `string` — แปลง null เป็น `""` ตอนอ่าน
- Supabase ตั้งให้ **ต้องยืนยันอีเมลก่อนเข้าใช้งาน** สมัครแล้วยังไม่ได้ session ทันที
  ถ้าอยากให้สมัครแล้วเข้าได้เลย ปิด Confirm email ใน Authentication > Sign In / Providers

## Deploy

โปรเจกต์บน Vercel ชื่อ `myexpense-app05mon` (scope `mon-0bc2`)
production: https://myexpense-app05mon.vercel.app

```bash
npm run build          # เช็คก่อนเสมอ
npx vercel --prod
```

- Deployment Protection **ยังเปิดอยู่** คนนอกเปิดดูไม่ได้จะเจอหน้าล็อกอิน Vercel
- ชื่อโปรเจกต์บน Vercel บังคับเป็นตัวพิมพ์เล็กทั้งหมด
- URL สั้น `myexpense-app05mon.vercel.app` ผูกไว้ด้วย `vercel alias` ต้องผูกใหม่ถ้าเปลี่ยนชื่อโปรเจกต์
