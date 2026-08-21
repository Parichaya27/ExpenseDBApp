import type { Kind } from "./types";

// หมวดรายจ่ายของ MyExpense — ใช้ชุดนี้ทั้งแอป
export const EXPENSE_CATEGORIES = [
  "อาหาร",
  "เดินทาง",
  "ช้อปปิ้ง",
  "ค่าบ้าน",
  "สุขภาพ",
  "อื่น ๆ",
] as const;

// หมวดรายรับ
export const INCOME_CATEGORIES = [
  "เงินเดือน",
  "รายได้เสริม",
  "ดอกเบี้ย",
  "ของขวัญ",
  "รายรับอื่น ๆ",
] as const;

// รวมทุกหมวด ใช้กับตัวกรอง
export const ALL_CATEGORIES = [...EXPENSE_CATEGORIES, ...INCOME_CATEGORIES];

// หมวดที่เลือกได้ ขึ้นกับว่ากำลังบันทึกรายจ่ายหรือรายรับ
export function categoriesFor(kind: Kind): readonly string[] {
  return kind === "income" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
}

// สีประจำหมวด ใช้กับป้ายกำกับในตาราง
// หมวดรายรับใช้โทนเขียวมะนาวเพื่อแยกจากรายจ่ายด้วยตา
export const CATEGORY_COLOR: Record<string, string> = {
  "อาหาร": "bg-tint text-brand-deep",
  "เดินทาง": "bg-azure-soft text-navy",
  "ช้อปปิ้ง": "bg-zest-soft text-zest-ink",
  "ค่าบ้าน": "bg-azure text-navy",
  "สุขภาพ": "bg-navy text-white",
  "อื่น ๆ": "bg-mist text-ink",
  "เงินเดือน": "bg-zest text-zest-ink",
  "รายได้เสริม": "bg-zest-soft text-zest-ink",
  "ดอกเบี้ย": "bg-zest-soft text-zest-ink",
  "ของขวัญ": "bg-zest-soft text-zest-ink",
  "รายรับอื่น ๆ": "bg-mist text-zest-ink",
};

// ป้ายกำกับภาษาไทยของประเภทรายการ
export const KIND_LABEL: Record<Kind, string> = {
  expense: "รายจ่าย",
  income: "รายรับ",
};

// แสดงจำนวนเงินให้มีคอมมาคั่นหลักพัน และลงท้ายด้วย บาท
export function formatBaht(n: number): string {
  return n.toLocaleString("th-TH", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " บาท";
}

// วันนี้ในรูปแบบ YYYY-MM-DD สำหรับใส่ใน input type=date
export function today(): string {
  return new Date().toISOString().slice(0, 10);
}
