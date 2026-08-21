@AGENTS.md

# MyExpense — แอปบันทึกรายจ่ายส่วนตัว

แอปบันทึกรายจ่ายส่วนตัว ใช้คนเดียว **ไม่มีระบบ login** และไม่ต้องมี
เป็นโปรเจกต์ของคอร์ส 9Expert (Build Business App with Claude Code)
โฟลเดอร์นี้คือ checkpoint **m04-finish** กำลังทำ Module 5 คือย้ายข้อมูลขึ้น Supabase

## สถานะปัจจุบัน

ทำได้แล้ว: เพิ่ม/แก้/ลบรายการ, ตรวจข้อมูลก่อนบันทึกพร้อมข้อความเตือนภาษาไทย,
กรองตามเดือนและหมวด, ยอดรวมตามตัวกรอง, สรุปยอดตามหมวดพร้อมแถบสัดส่วน

**ยังทำไม่ได้:** ข้อมูลหายเมื่อ refresh — ทุกอย่างเก็บใน `useState` ของ `src/app/page.tsx`
ยังไม่มีแพ็กเกจ Supabase ใน `package.json` และยังไม่มีไฟล์เชื่อมต่อฐานข้อมูล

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

### 4. กฎตรวจข้อมูลต้องตรงกับฐานข้อมูล

`src/lib/validate.ts` คุมกฎฝั่งหน้าเว็บ: เงิน > 0 และ ≤ 500,000 / วันที่ไม่เป็นอนาคต / ต้องเลือกหมวด
ถ้าแก้กฎตรงนี้ ต้องแก้ `check` constraint ใน `supabase/myexpense-seed.sql` ให้ตรงกันด้วย

## โครงไฟล์

```
src/app/page.tsx          Client Component ถือ state ทั้งหมดของแอป (แหล่งข้อมูลปัจจุบัน)
src/app/layout.tsx        ฟอนต์ไทย + metadata
src/app/globals.css       design token ของ 9Expert CI
src/components/           ExpenseForm, ExpenseTable, CategorySummary, Filters
src/lib/types.ts          type Expense
src/lib/categories.ts     CATEGORIES, CATEGORY_COLOR, formatBaht(), today()
src/lib/validate.ts       กฎตรวจข้อมูล
supabase/                 myexpense-seed.sql — SQL สร้างตาราง + ข้อมูลตัวอย่าง
```

## ฐานข้อมูล Supabase

Supabase project สร้างแล้ว (PostgreSQL) ตาราง `expenses` ตารางเดียว 6 คอลัมน์
schema อยู่ใน `supabase/myexpense-seed.sql` รันซ้ำได้ ยังไม่เปิด RLS ตามที่ตั้งใจในขั้นนี้

| คอลัมน์ | ชนิด | หมายเหตุ |
|---|---|---|
| `id` | uuid | primary key, `gen_random_uuid()` |
| `expense_date` | date | not null |
| `category` | text | not null |
| `amount` | numeric(12,2) | `check (amount > 0)` |
| `note` | text | ว่างได้ |
| `created_at` | timestamptz | `now()` |

ชื่อคอลัมน์ตั้งเป็น snake_case ให้ตรงกับ type `Expense` อยู่แล้ว ไม่ต้อง map ชื่อ

**จุดที่ต้องระวังตอนเชื่อมต่อ:** `note` ในฐานข้อมูลเป็น null ได้ แต่ `Expense.note`
ใน `types.ts` เป็น `string` ที่รับ null ไม่ได้ ต้องเลือกทางใดทางหนึ่ง —
แปลง null เป็น `""` ตอนอ่านข้อมูล หรือแก้ type เป็น `string | null`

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
