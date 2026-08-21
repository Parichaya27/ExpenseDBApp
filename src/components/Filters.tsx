"use client";

import { ALL_CATEGORIES, KIND_LABEL } from "@/lib/categories";
import type { Kind } from "@/lib/types";

type Props = {
  month: string;
  category: string;
  kind: Kind | "";
  onMonthChange: (v: string) => void;
  onCategoryChange: (v: string) => void;
  onKindChange: (v: Kind | "") => void;
};

export default function Filters({ month, category, kind, onMonthChange, onCategoryChange, onKindChange }: Props) {
  return (
    <div className="flex flex-wrap items-end gap-4 rounded-xl bg-white p-4 shadow-sm ring-1 ring-line">
      <label className="block">
        <span className="mb-1 block text-sm font-medium text-ink-strong">เดือน</span>
        <input
          type="month"
          value={month}
          onChange={(e) => onMonthChange(e.target.value)}
          className="rounded-lg border border-line-strong px-3 py-2 outline-none focus:border-brand"
        />
      </label>

      <label className="block">
        <span className="mb-1 block text-sm font-medium text-ink-strong">ประเภท</span>
        <select
          value={kind}
          onChange={(e) => onKindChange(e.target.value as Kind | "")}
          className="rounded-lg border border-line-strong px-3 py-2 outline-none focus:border-brand"
        >
          <option value="">ทั้งรายรับและรายจ่าย</option>
          <option value="expense">{KIND_LABEL.expense}</option>
          <option value="income">{KIND_LABEL.income}</option>
        </select>
      </label>

      <label className="block">
        <span className="mb-1 block text-sm font-medium text-ink-strong">หมวด</span>
        <select
          value={category}
          onChange={(e) => onCategoryChange(e.target.value)}
          className="rounded-lg border border-line-strong px-3 py-2 outline-none focus:border-brand"
        >
          <option value="">ทุกหมวด</option>
          {ALL_CATEGORIES.map((c) => (<option key={c} value={c}>{c}</option>))}
        </select>
      </label>

      {(month || category || kind) && (
        <button
          onClick={() => { onMonthChange(""); onCategoryChange(""); onKindChange(""); }}
          className="rounded-lg px-4 py-2 text-sm font-medium text-ink ring-1 ring-line-strong hover:bg-ice"
        >
          ล้างตัวกรอง
        </button>
      )}
    </div>
  );
}
