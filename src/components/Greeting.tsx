"use client";

import { formatBaht } from "@/lib/categories";
import type { Expense, Profile } from "@/lib/types";

type Props = {
  profile: Profile | null;
  expenses: Expense[];
  onSignOut: () => void;
  onEditProfile: () => void;
};

// หน้าทักทายผู้ใช้ พร้อมสรุปรายรับรายจ่ายของคนนั้น
export default function Greeting({ profile, expenses, onSignOut, onEditProfile }: Props) {
  const income = expenses.filter((e) => e.kind === "income").reduce((s, e) => s + e.amount, 0);
  const expense = expenses.filter((e) => e.kind === "expense").reduce((s, e) => s + e.amount, 0);
  const balance = income - expense;

  const incomeCount = expenses.filter((e) => e.kind === "income").length;
  const expenseCount = expenses.filter((e) => e.kind === "expense").length;

  return (
    <div className="mb-6">
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-navy">
            สวัสดี {profile?.username ?? "ผู้ใช้งาน"}
          </h1>
          <p className="mt-1 text-ink">
            นี่คือสรุปรายรับรายจ่ายของคุณ
            {profile?.email ? <span className="text-steel"> · {profile.email}</span> : null}
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={onEditProfile}
            className="rounded-lg px-4 py-2 text-sm font-medium text-ink ring-1 ring-line-strong hover:bg-ice"
          >
            แก้โปรไฟล์
          </button>
          <button
            onClick={onSignOut}
            className="rounded-lg px-4 py-2 text-sm font-medium text-ink ring-1 ring-line-strong hover:bg-ice"
          >
            ออกจากระบบ
          </button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl bg-zest-soft p-5 ring-1 ring-line">
          <p className="text-sm text-zest-ink">รายรับ</p>
          <p className="mt-1 text-2xl font-bold text-zest-ink">{formatBaht(income)}</p>
          <p className="mt-1 text-xs text-zest-ink">{incomeCount} รายการ</p>
        </div>

        <div className="rounded-xl bg-tint p-5 ring-1 ring-line">
          <p className="text-sm text-brand-deep">รายจ่าย</p>
          <p className="mt-1 text-2xl font-bold text-brand-deep">{formatBaht(expense)}</p>
          <p className="mt-1 text-xs text-brand-deep">{expenseCount} รายการ</p>
        </div>

        <div className="rounded-xl bg-brand p-5 text-white shadow-sm">
          <p className="text-sm text-tint">คงเหลือ</p>
          <p className="mt-1 text-2xl font-bold">{formatBaht(balance)}</p>
          <p className="mt-1 text-xs text-tint">
            {balance >= 0 ? "รายรับมากกว่ารายจ่าย" : "รายจ่ายมากกว่ารายรับ"}
          </p>
        </div>
      </div>
    </div>
  );
}
