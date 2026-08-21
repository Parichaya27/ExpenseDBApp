"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { isSupabaseReady, onAuthChange, getSession, updatePassword } from "@/lib/supabase";

// หน้าตั้งรหัสผ่านใหม่ ผู้ใช้มาถึงหน้านี้จากลิงก์ในอีเมล
// ลิงก์นั้นพา session แบบกู้รหัสผ่านมาด้วย จึงเปลี่ยนรหัสผ่านได้เลย
export default function ResetPasswordPage() {
  const [ready, setReady] = useState(false);
  const [hasSession, setHasSession] = useState(false);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!isSupabaseReady) return;
    const alive = true;

    // Supabase อ่าน token จาก URL ให้เองตอนโหลดหน้า
    getSession()
      .then((s) => { if (alive) setHasSession(Boolean(s)); })
      .catch(() => {})
      .finally(() => { if (alive) setReady(true); });

    return onAuthChange((s) => {
      if (!alive) return;
      setHasSession(Boolean(s));
      setReady(true);
    });
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (password.length < 6) {
      setError("รหัสผ่านต้องยาวอย่างน้อย 6 ตัวอักษร");
      return;
    }
    if (password !== confirm) {
      setError("รหัสผ่านทั้งสองช่องไม่ตรงกัน");
      return;
    }

    setBusy(true);
    try {
      await updatePassword(password);
      setDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "ตั้งรหัสผ่านใหม่ไม่สำเร็จ");
    } finally {
      setBusy(false);
    }
  }

  const inputCls = "w-full rounded-lg border border-line-strong px-3 py-2 outline-none focus:border-brand";

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-6 py-10">
      <header className="mb-8 text-center">
        <h1 className="text-3xl font-bold text-navy">MyExpense</h1>
        <p className="mt-1 text-ink">ตั้งรหัสผ่านใหม่</p>
      </header>

      <div className="rounded-xl bg-white p-6 shadow-sm ring-1 ring-line">
        {!ready ? (
          <p className="text-center text-steel">กำลังโหลดข้อมูล...</p>
        ) : done ? (
          <div className="text-center">
            <h2 className="text-lg font-semibold text-navy">ตั้งรหัสผ่านใหม่เรียบร้อย</h2>
            <p className="mt-2 text-sm text-ink">ใช้รหัสผ่านใหม่นี้เข้าสู่ระบบได้เลย</p>
            <Link
              href="/"
              className="mt-5 inline-block rounded-lg bg-brand px-5 py-2.5 font-medium text-white hover:bg-brand-deep"
            >
              ไปหน้าเข้าสู่ระบบ
            </Link>
          </div>
        ) : !hasSession ? (
          <div className="text-center">
            <h2 className="text-lg font-semibold text-navy">ลิงก์ใช้ไม่ได้หรือหมดอายุแล้ว</h2>
            <p className="mt-2 text-sm text-ink">
              กรุณากลับไปกดลืมรหัสผ่านที่หน้าเข้าสู่ระบบ เพื่อขอลิงก์ใหม่
            </p>
            <Link
              href="/"
              className="mt-5 inline-block rounded-lg px-5 py-2.5 font-medium text-ink ring-1 ring-line-strong hover:bg-ice"
            >
              กลับหน้าเข้าสู่ระบบ
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <label className="block">
              <span className="mb-1 block text-sm font-medium text-ink-strong">รหัสผ่านใหม่</span>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="อย่างน้อย 6 ตัวอักษร"
                autoComplete="new-password"
                className={inputCls}
              />
            </label>

            <label className="block">
              <span className="mb-1 block text-sm font-medium text-ink-strong">ยืนยันรหัสผ่านใหม่</span>
              <input
                type="password"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                autoComplete="new-password"
                className={inputCls}
              />
            </label>

            {error && (
              <div className="rounded-lg bg-mist p-3">
                <p className="text-sm font-medium text-navy">{error}</p>
              </div>
            )}

            <button
              type="submit"
              disabled={busy}
              className="w-full rounded-lg bg-brand px-5 py-2.5 font-medium text-white hover:bg-brand-deep disabled:bg-steel-light"
            >
              {busy ? "กำลังบันทึก..." : "บันทึกรหัสผ่านใหม่"}
            </button>
          </form>
        )}
      </div>
    </main>
  );
}
