// ประเภทรายการ รายจ่ายหรือรายรับ
export type Kind = "expense" | "income";

export type Expense = {
  id: string;
  expense_date: string; // YYYY-MM-DD
  category: string;
  amount: number;
  note: string;
  kind: Kind;
};

// ข้อมูลผู้ใช้จากตาราง profiles ไม่มีรหัสผ่าน
export type Profile = {
  id: string;
  username: string;
  email: string;
};
