"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import ExpenseForm from "@/components/ExpenseForm";
import ExpenseTable from "@/components/ExpenseTable";
import CategorySummary from "@/components/CategorySummary";
import Filters from "@/components/Filters";
import { formatBaht } from "@/lib/categories";
import type { Expense } from "@/lib/types";
import {
  isSupabaseReady,
  missingEnvVars,
  fetchExpenses,
  insertExpense,
  updateExpense,
  deleteExpense,
} from "@/lib/supabase";

export default function Home() {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [editing, setEditing] = useState<Expense | null>(null);
  const [month, setMonth] = useState(new Date().toISOString().slice(0, 7));
  const [category, setCategory] = useState("");
  const [loading, setLoading] = useState(isSupabaseReady);
  const [error, setError] = useState("");

  // โหลดรายการทั้งหมดจาก Supabase ตอนเปิดหน้าเว็บ
  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setExpenses(await fetchExpenses());
    } catch (e) {
      setError(e instanceof Error ? e.message : "โหลดข้อมูลไม่สำเร็จ");
    } finally {
      setLoading(false);
    }
  }, []);

  // โหลดครั้งแรกตอนเปิดหน้าเว็บ ไม่เรียก load() ตรง ๆ เพื่อไม่ให้ setState
  // ทำงานทันทีใน effect ซึ่งทำให้ render ซ้ำซ้อน
  useEffect(() => {
    if (!isSupabaseReady) return;
    let alive = true;
    fetchExpenses()
      .then((data) => { if (alive) setExpenses(data); })
      .catch((e) => { if (alive) setError(e instanceof Error ? e.message : "โหลดข้อมูลไม่สำเร็จ"); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, []);

  // บันทึกรายการใหม่ หรือบันทึกการแก้ไขรายการเดิม
  // แสดงผลบนหน้าจอทันทีก่อน แล้วค่อยส่งไป Supabase เบื้องหลัง
  // ถ้าส่งไม่สำเร็จ ย้อนหน้าจอกลับสภาพเดิม แล้วบอกเหตุผลเป็นภาษาไทย
  async function save(data: Omit<Expense, "id">, id?: string) {
    setError("");

    if (id) {
      // แก้ไขรายการเดิม เก็บข้อมูลก่อนแก้ไว้เผื่อต้องย้อนกลับ
      const before = expenses.find((e) => e.id === id);
      setExpenses((prev) => sortExpenses(prev.map((e) => (e.id === id ? { ...data, id } : e))));
      setEditing(null);

      try {
        const updated = await updateExpense(id, data);
        // เอาข้อมูลที่ฐานข้อมูลตอบกลับมาทับ ให้ตรงกับของจริง
        setExpenses((prev) => sortExpenses(prev.map((e) => (e.id === id ? updated : e))));
      } catch (err) {
        if (before) {
          setExpenses((prev) => sortExpenses(prev.map((e) => (e.id === id ? before : e))));
        }
        setError(`บันทึกการแก้ไขไม่สำเร็จ ย้อนกลับเป็นข้อมูลเดิมแล้ว เหตุผล: ${reason(err)}`);
      }
      return;
    }

    // รายการใหม่ ใส่ id ชั่วคราวไว้ก่อน เพื่อแสดงบนหน้าจอได้ทันที
    // แล้วสลับเป็น id จริงจากฐานข้อมูลเมื่อบันทึกสำเร็จ
    const tempId = `temp-${crypto.randomUUID()}`;
    setExpenses((prev) => sortExpenses([{ ...data, id: tempId }, ...prev]));

    try {
      const created = await insertExpense(data);
      setExpenses((prev) => sortExpenses(prev.map((e) => (e.id === tempId ? created : e))));
    } catch (err) {
      setExpenses((prev) => prev.filter((e) => e.id !== tempId));
      setError(`บันทึกรายจ่ายไม่สำเร็จ นำรายการออกจากหน้าจอแล้ว เหตุผล: ${reason(err)}`);
    }
  }

  // ลบแถวในฐานข้อมูลจริง
  async function remove(id: string) {
    setError("");
    try {
      await deleteExpense(id);
      setExpenses((prev) => prev.filter((e) => e.id !== id));
      if (editing?.id === id) setEditing(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "ลบข้อมูลไม่สำเร็จ");
    }
  }

  const filtered = useMemo(
    () =>
      expenses.filter(
        (e) =>
          (!month || e.expense_date.startsWith(month)) &&
          (!category || e.category === category)
      ),
    [expenses, month, category]
  );

  const total = filtered.reduce((s, e) => s + e.amount, 0);

  // ยังไม่ได้ตั้งค่า Environment Variable แสดงวิธีตั้งค่าแทนที่จะให้หน้าเว็บพัง
  if (!isSupabaseReady) {
    return (
      <main className="mx-auto max-w-3xl px-6 py-10">
        <header className="mb-8">
          <h1 className="text-3xl font-bold text-navy">MyExpense</h1>
          <p className="mt-1 text-ink">บันทึกรายจ่ายส่วนตัว</p>
        </header>

        <div className="rounded-xl bg-white p-8 shadow-sm ring-1 ring-line">
          <h2 className="text-lg font-semibold text-navy">ยังใช้งานไม่ได้ ต้องตั้งค่าการเชื่อมต่อก่อน</h2>
          <p className="mt-2 text-ink">
            แอปนี้เก็บข้อมูลไว้บน Supabase แต่ยังหาค่าเชื่อมต่อไม่เจอ
            จึงยังอ่านและบันทึกรายจ่ายไม่ได้
          </p>

          <p className="mt-5 text-sm font-medium text-ink-strong">ตัวแปรที่ยังไม่ได้ตั้งค่า</p>
          <ul className="mt-2 space-y-1">
            {missingEnvVars.map((name) => (
              <li key={name} className="rounded-lg bg-mist px-3 py-2 font-mono text-sm text-navy">
                {name}
              </li>
            ))}
          </ul>

          <p className="mt-5 text-sm font-medium text-ink-strong">วิธีตั้งค่า</p>
          <ol className="mt-2 list-decimal space-y-1.5 pl-5 text-sm text-ink">
            <li>สร้างไฟล์ชื่อ <code className="rounded bg-mist px-1.5 py-0.5 font-mono text-navy">.env.local</code> ไว้ที่โฟลเดอร์หลักของโปรเจกต์ ดูตัวอย่างชื่อตัวแปรได้จากไฟล์ <code className="rounded bg-mist px-1.5 py-0.5 font-mono text-navy">.env.local.example</code></li>
            <li>เปิด Supabase ของคุณ ไปที่ Settings แล้วเลือก API</li>
            <li>คัดลอก Project URL มาใส่ในตัวแปร <code className="rounded bg-mist px-1.5 py-0.5 font-mono text-navy">NEXT_PUBLIC_SUPABASE_URL</code></li>
            <li>คัดลอก anon public key มาใส่ในตัวแปร <code className="rounded bg-mist px-1.5 py-0.5 font-mono text-navy">NEXT_PUBLIC_SUPABASE_ANON_KEY</code></li>
            <li>ปิดแล้วเปิด dev server ใหม่ ค่าที่ใส่จึงจะมีผล</li>
          </ol>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-5xl px-6 py-10">
      <header className="mb-8">
        <h1 className="text-3xl font-bold text-navy">MyExpense</h1>
        <p className="mt-1 text-ink">บันทึกรายจ่ายส่วนตัว</p>
      </header>

      {error && (
        <div className="mb-6 rounded-xl bg-white p-4 shadow-sm ring-1 ring-line-strong">
          <p className="font-medium text-navy">เกิดข้อผิดพลาด</p>
          <p className="mt-1 text-sm text-ink">{error}</p>
          <button
            onClick={load}
            className="mt-3 rounded-lg px-4 py-2 text-sm font-medium text-ink ring-1 ring-line-strong hover:bg-ice"
          >
            ลองอีกครั้ง
          </button>
        </div>
      )}

      <div className="mb-6 rounded-xl bg-brand p-6 text-white shadow-sm">
        <p className="text-sm text-tint">ยอดรวมตามเงื่อนไขที่เลือก</p>
        <p className="mt-1 text-4xl font-bold">{formatBaht(total)}</p>
        <p className="mt-1 text-sm text-tint">{filtered.length} รายการ จากทั้งหมด {expenses.length} รายการ</p>
      </div>

      <div className="space-y-6">
        <ExpenseForm onSave={save} editing={editing} onCancelEdit={() => setEditing(null)} />
        <Filters month={month} category={category} onMonthChange={setMonth} onCategoryChange={setCategory} />

        {loading ? (
          <div className="rounded-xl bg-white p-10 text-center text-steel shadow-sm ring-1 ring-line">
            กำลังโหลดข้อมูล...
          </div>
        ) : (
          <div className="grid gap-6 lg:grid-cols-3">
            <div className="lg:col-span-2">
              <ExpenseTable expenses={filtered} onEdit={setEditing} onDelete={remove} />
            </div>
            <CategorySummary expenses={filtered} />
          </div>
        )}
      </div>
    </main>
  );
}

// ดึงเหตุผลที่บันทึกไม่สำเร็จออกมาเป็นข้อความ
// ตัดคำว่า Error: ที่บางไลบรารีติดมาหน้าข้อความออก ให้อ่านง่ายขึ้น
function reason(err: unknown): string {
  const msg = err instanceof Error ? err.message.replace(/^Error:\s*/, "") : "";
  return msg || "ไม่ทราบสาเหตุ";
}

// เรียงตามวันที่จากใหม่ไปเก่า ให้ลำดับบนหน้าเว็บตรงกับที่อ่านมาจากฐานข้อมูล
function sortExpenses(list: Expense[]): Expense[] {
  return [...list].sort((a, b) => (a.expense_date < b.expense_date ? 1 : a.expense_date > b.expense_date ? -1 : 0));
}
