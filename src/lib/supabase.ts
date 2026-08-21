import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Expense } from "./types";

// ---------------------------------------------------------------
// จุดเชื่อมต่อ Supabase จุดเดียวของทั้งแอป
// ไฟล์อื่นห้ามเรียก createClient เองหรือแตะตาราง expenses โดยตรง
// ให้เรียกผ่านฟังก์ชันในไฟล์นี้เท่านั้น
// ---------------------------------------------------------------

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

// ตั้งค่า Environment Variable ครบแล้วหรือยัง
// ถ้ายังไม่ครบ แอปต้องไม่พังเป็นจอขาว แต่ให้แสดงข้อความบอกผู้ใช้
export const isSupabaseReady = Boolean(url && anonKey);

// รายชื่อตัวแปรที่ยังไม่ได้ตั้งค่า เอาไปแสดงให้ผู้ใช้รู้ว่าขาดอะไร
export const missingEnvVars: string[] = [
  !url && "NEXT_PUBLIC_SUPABASE_URL",
  !anonKey && "NEXT_PUBLIC_SUPABASE_ANON_KEY",
].filter(Boolean) as string[];

// สร้าง client เฉพาะเมื่อมีค่าครบ ถ้าไม่ครบเป็น null แล้วไปดักที่ฟังก์ชันด้านล่าง
export const supabase: SupabaseClient | null = isSupabaseReady
  ? createClient(url as string, anonKey as string)
  : null;

// ชื่อตารางเดียวที่แอปนี้ใช้
const TABLE = "expenses";

// ข้อความ error ภาษาไทยเวลาเรียกใช้ตอนที่ยังไม่ได้ตั้งค่า
const NOT_READY = "ยังไม่ได้ตั้งค่าการเชื่อมต่อ Supabase";

// รูปร่างข้อมูลที่ได้จากฐานข้อมูล note เป็น null ได้ ต่างจาก type Expense
type ExpenseRow = {
  id: string;
  expense_date: string;
  category: string;
  amount: number | string;
  note: string | null;
  created_at: string;
};

// แปลงแถวจากฐานข้อมูลให้เป็น Expense ที่แอปใช้
// numeric ของ PostgreSQL อาจกลับมาเป็น string จึงต้องแปลงเป็นตัวเลข
// และ note ที่เป็น null ต้องกลายเป็นข้อความว่าง
function toExpense(row: ExpenseRow): Expense {
  return {
    id: row.id,
    expense_date: row.expense_date,
    category: row.category,
    amount: Number(row.amount),
    note: row.note ?? "",
  };
}

// อ่านรายการทั้งหมด เรียงตามวันที่จากใหม่ไปเก่า
// วันเดียวกันให้เรียงตามเวลาที่บันทึก รายการที่บันทึกล่าสุดขึ้นก่อน
export async function fetchExpenses(): Promise<Expense[]> {
  if (!supabase) throw new Error(NOT_READY);

  const { data, error } = await supabase
    .from(TABLE)
    .select("id, expense_date, category, amount, note, created_at")
    .order("expense_date", { ascending: false })
    .order("created_at", { ascending: false });

  if (error) throw new Error(error.message);
  return (data as ExpenseRow[]).map(toExpense);
}

// เพิ่มรายการใหม่ ไม่ส่ง id กับ created_at ไป ให้ฐานข้อมูลสร้างเอง
export async function insertExpense(data: Omit<Expense, "id">): Promise<Expense> {
  if (!supabase) throw new Error(NOT_READY);

  const { data: row, error } = await supabase
    .from(TABLE)
    .insert({
      expense_date: data.expense_date,
      category: data.category,
      amount: data.amount,
      note: data.note || null,
    })
    .select("id, expense_date, category, amount, note, created_at")
    .single();

  if (error) throw new Error(error.message);
  return toExpense(row as ExpenseRow);
}

// แก้ไขรายการเดิมตาม id
export async function updateExpense(id: string, data: Omit<Expense, "id">): Promise<Expense> {
  if (!supabase) throw new Error(NOT_READY);

  const { data: row, error } = await supabase
    .from(TABLE)
    .update({
      expense_date: data.expense_date,
      category: data.category,
      amount: data.amount,
      note: data.note || null,
    })
    .eq("id", id)
    .select("id, expense_date, category, amount, note, created_at")
    .single();

  if (error) throw new Error(error.message);
  return toExpense(row as ExpenseRow);
}

// ลบรายการตาม id
export async function deleteExpense(id: string): Promise<void> {
  if (!supabase) throw new Error(NOT_READY);

  const { error } = await supabase.from(TABLE).delete().eq("id", id);
  if (error) throw new Error(error.message);
}
