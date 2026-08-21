import { createClient, type Session, type SupabaseClient } from "@supabase/supabase-js";
import type { Expense, Kind, Profile } from "./types";

// ---------------------------------------------------------------
// จุดเชื่อมต่อ Supabase จุดเดียวของทั้งแอป
// ไฟล์อื่นห้ามเรียก createClient เองหรือแตะตารางโดยตรง
// ให้เรียกผ่านฟังก์ชันในไฟล์นี้เท่านั้น
// ---------------------------------------------------------------

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export const isSupabaseReady = Boolean(url && anonKey);

export const missingEnvVars: string[] = [
  !url && "NEXT_PUBLIC_SUPABASE_URL",
  !anonKey && "NEXT_PUBLIC_SUPABASE_ANON_KEY",
].filter(Boolean) as string[];

export const supabase: SupabaseClient | null = isSupabaseReady
  ? createClient(url as string, anonKey as string)
  : null;

const TABLE = "expenses";
const NOT_READY = "ยังไม่ได้ตั้งค่าการเชื่อมต่อ Supabase";

// คอลัมน์ที่ดึงมาใช้ ไม่ต้องดึง user_id เพราะ RLS กรองให้แล้ว
const COLUMNS = "id, expense_date, category, amount, note, kind, created_at";

// ===============================================================
// แปลงข้อความ error ของ Supabase เป็นภาษาไทยที่ผู้ใช้อ่านรู้เรื่อง
// ===============================================================
function thaiAuthError(message: string): string {
  const m = message.toLowerCase();
  if (m.includes("invalid login credentials")) return "อีเมลหรือรหัสผ่านไม่ถูกต้อง";
  if (m.includes("email not confirmed")) return "ยังไม่ได้ยืนยันอีเมล กรุณาเปิดอีเมลแล้วกดยืนยันก่อนเข้าใช้งาน";
  if (m.includes("user already registered") || m.includes("already been registered")) return "อีเมลนี้สมัครไว้แล้ว ลองเข้าสู่ระบบแทน";
  if (m.includes("password should be at least")) return "รหัสผ่านสั้นเกินไป ต้องมีอย่างน้อย 6 ตัวอักษร";
  if (m.includes("is invalid") && m.includes("email")) return "รูปแบบอีเมลไม่ถูกต้อง หรือเป็นโดเมนที่ระบบไม่รับ";
  if (m.includes("unable to validate email")) return "รูปแบบอีเมลไม่ถูกต้อง";
  if (m.includes("database error saving new user")) return "สมัครไม่สำเร็จ ชื่อผู้ใช้อาจซ้ำกับคนอื่น ลองเปลี่ยนชื่อผู้ใช้";
  if (m.includes("rate limit") || m.includes("too many")) return "ลองบ่อยเกินไป กรุณารอสักครู่แล้วลองใหม่";
  if (m.includes("failed to fetch") || m.includes("network")) return "เชื่อมต่อเซิร์ฟเวอร์ไม่ได้ ตรวจสอบอินเทอร์เน็ต";
  return message;
}

// ===============================================================
// ส่วนของบัญชีผู้ใช้
// ===============================================================

// อ่าน session ปัจจุบัน ถ้ายังไม่ล็อกอินจะได้ null
export async function getSession(): Promise<Session | null> {
  if (!supabase) throw new Error(NOT_READY);
  const { data, error } = await supabase.auth.getSession();
  if (error) throw new Error(thaiAuthError(error.message));
  return data.session;
}

// เฝ้าดูการเปลี่ยนสถานะล็อกอิน เช่น ล็อกอิน ออกจากระบบ token หมดอายุ
export function onAuthChange(cb: (session: Session | null) => void): () => void {
  if (!supabase) return () => {};
  const { data } = supabase.auth.onAuthStateChange((_event, session) => cb(session));
  return () => data.subscription.unsubscribe();
}

// เช็คว่าชื่อผู้ใช้นี้มีคนใช้แล้วหรือยัง
export async function isUsernameTaken(username: string): Promise<boolean> {
  if (!supabase) throw new Error(NOT_READY);
  const { data, error } = await supabase.rpc("username_taken", { check_username: username });
  if (error) throw new Error(thaiAuthError(error.message));
  return Boolean(data);
}

// สมัครสมาชิก ชื่อผู้ใช้ที่กรอกจะไหลเข้าตาราง profiles อัตโนมัติผ่าน trigger
// คืนค่า needsEmailConfirm = true ถ้าโปรเจกต์ตั้งให้ต้องยืนยันอีเมลก่อนเข้าใช้งาน
export async function signUp(
  email: string,
  password: string,
  username: string
): Promise<{ needsEmailConfirm: boolean }> {
  if (!supabase) throw new Error(NOT_READY);

  if (await isUsernameTaken(username)) {
    throw new Error("ชื่อผู้ใช้นี้มีคนใช้แล้ว กรุณาตั้งชื่ออื่น");
  }

  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { username: username.trim() } },
  });
  if (error) throw new Error(thaiAuthError(error.message));

  return { needsEmailConfirm: !data.session };
}

// เข้าสู่ระบบ
export async function signIn(email: string, password: string): Promise<void> {
  if (!supabase) throw new Error(NOT_READY);
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw new Error(thaiAuthError(error.message));
}

// ออกจากระบบ
export async function signOut(): Promise<void> {
  if (!supabase) throw new Error(NOT_READY);
  const { error } = await supabase.auth.signOut();
  if (error) throw new Error(thaiAuthError(error.message));
}

// ขอลิงก์ตั้งรหัสผ่านใหม่ ระบบจะส่งอีเมลไปให้
// ลิงก์ในอีเมลจะพากลับมาที่หน้า /reset-password ของแอป
export async function requestPasswordReset(email: string): Promise<void> {
  if (!supabase) throw new Error(NOT_READY);

  const redirectTo =
    typeof window !== "undefined" ? `${window.location.origin}/reset-password` : undefined;

  const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo });
  if (error) throw new Error(thaiAuthError(error.message));
}

// เปลี่ยนรหัสผ่านของผู้ใช้ที่กำลังล็อกอินอยู่
// ใช้ได้ทั้งตอนแก้โปรไฟล์ และตอนเข้ามาจากลิงก์ตั้งรหัสผ่านใหม่
export async function updatePassword(newPassword: string): Promise<void> {
  if (!supabase) throw new Error(NOT_READY);
  const { error } = await supabase.auth.updateUser({ password: newPassword });
  if (error) throw new Error(thaiAuthError(error.message));
}

// เปลี่ยนชื่อผู้ใช้ที่แสดงในแอป
// เช็คชื่อซ้ำก่อน ยกเว้นกรณีที่เป็นชื่อเดิมของตัวเอง
export async function updateUsername(newUsername: string, currentUsername: string): Promise<Profile> {
  if (!supabase) throw new Error(NOT_READY);

  const name = newUsername.trim();
  if (name.toLowerCase() !== currentUsername.trim().toLowerCase()) {
    if (await isUsernameTaken(name)) {
      throw new Error("ชื่อผู้ใช้นี้มีคนใช้แล้ว กรุณาตั้งชื่ออื่น");
    }
  }

  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) throw new Error("ยังไม่ได้เข้าสู่ระบบ");

  const { data, error } = await supabase
    .from("profiles")
    .update({ username: name })
    .eq("id", auth.user.id)
    .select("id, username, email")
    .single();

  if (error) {
    if (error.message.toLowerCase().includes("duplicate") || error.code === "23505") {
      throw new Error("ชื่อผู้ใช้นี้มีคนใช้แล้ว กรุณาตั้งชื่ออื่น");
    }
    if (error.message.toLowerCase().includes("check constraint")) {
      throw new Error("ชื่อผู้ใช้ต้องยาว 3 ถึง 30 ตัวอักษร");
    }
    throw new Error(error.message);
  }

  // อัปเดต metadata ฝั่ง auth ให้ตรงกันไว้ด้วย เผื่อกรณีอ่านจาก auth
  await supabase.auth.updateUser({ data: { username: name } });

  return data as Profile;
}

// อ่านโปรไฟล์ของผู้ใช้ที่ล็อกอินอยู่ เอาไปใช้ทักทาย
export async function fetchProfile(): Promise<Profile | null> {
  if (!supabase) throw new Error(NOT_READY);

  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return null;

  const { data, error } = await supabase
    .from("profiles")
    .select("id, username, email")
    .eq("id", auth.user.id)
    .maybeSingle();

  if (error) throw new Error(error.message);

  // เผื่อกรณีที่ trigger ยังไม่ทันสร้างโปรไฟล์ ใช้ค่าจาก auth มาแสดงแทน
  if (!data) {
    return {
      id: auth.user.id,
      username: (auth.user.user_metadata?.username as string) || (auth.user.email ?? "").split("@")[0],
      email: auth.user.email ?? "",
    };
  }
  return data as Profile;
}

// ===============================================================
// ส่วนของรายการรายรับรายจ่าย
// RLS คุมให้เห็นและแก้ได้แต่รายการของตัวเองอยู่แล้ว
// ไม่ต้องส่ง user_id ฐานข้อมูลใส่ให้อัตโนมัติจากผู้ที่ล็อกอิน
// ===============================================================

type ExpenseRow = {
  id: string;
  expense_date: string;
  category: string;
  amount: number | string;
  note: string | null;
  kind: Kind;
  created_at: string;
};

// numeric ของ PostgreSQL อาจกลับมาเป็น string จึงต้องแปลงเป็นตัวเลข
// และ note ที่เป็น null ต้องกลายเป็นข้อความว่าง
function toExpense(row: ExpenseRow): Expense {
  return {
    id: row.id,
    expense_date: row.expense_date,
    category: row.category,
    amount: Number(row.amount),
    note: row.note ?? "",
    kind: row.kind,
  };
}

function payload(data: Omit<Expense, "id">) {
  return {
    expense_date: data.expense_date,
    category: data.category,
    amount: data.amount,
    note: data.note || null,
    kind: data.kind,
  };
}

// อ่านรายการทั้งหมดของผู้ใช้ที่ล็อกอิน เรียงตามวันที่จากใหม่ไปเก่า
export async function fetchExpenses(): Promise<Expense[]> {
  if (!supabase) throw new Error(NOT_READY);

  const { data, error } = await supabase
    .from(TABLE)
    .select(COLUMNS)
    .order("expense_date", { ascending: false })
    .order("created_at", { ascending: false });

  if (error) throw new Error(error.message);
  return (data as ExpenseRow[]).map(toExpense);
}

export async function insertExpense(data: Omit<Expense, "id">): Promise<Expense> {
  if (!supabase) throw new Error(NOT_READY);

  const { data: row, error } = await supabase
    .from(TABLE)
    .insert(payload(data))
    .select(COLUMNS)
    .single();

  if (error) throw new Error(error.message);
  return toExpense(row as ExpenseRow);
}

export async function updateExpense(id: string, data: Omit<Expense, "id">): Promise<Expense> {
  if (!supabase) throw new Error(NOT_READY);

  const { data: row, error } = await supabase
    .from(TABLE)
    .update(payload(data))
    .eq("id", id)
    .select(COLUMNS)
    .single();

  if (error) throw new Error(error.message);
  return toExpense(row as ExpenseRow);
}

export async function deleteExpense(id: string): Promise<void> {
  if (!supabase) throw new Error(NOT_READY);
  const { error } = await supabase.from(TABLE).delete().eq("id", id);
  if (error) throw new Error(error.message);
}
