"use client";

import { useState } from "react";
import { requestPasswordReset, signIn, signUp } from "@/lib/supabase";

type Mode = "login" | "signup" | "forgot";

export default function AuthForm() {
  const [mode, setMode] = useState<Mode>("login");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  const isSignup = mode === "signup";
  const isForgot = mode === "forgot";

  function switchMode(next: Mode) {
    setMode(next);
    setErrors({});
    setMessage("");
    setPassword("");
  }

  // ตรวจข้อมูลก่อนส่ง คืนข้อความเตือนภาษาไทยของแต่ละช่อง
  function validate(): Record<string, string> {
    const found: Record<string, string> = {};

    if (isSignup) {
      const name = username.trim();
      if (!name) found.username = "กรุณากรอกชื่อผู้ใช้";
      else if (name.length < 3) found.username = "ชื่อผู้ใช้ต้องยาวอย่างน้อย 3 ตัวอักษร";
      else if (name.length > 30) found.username = "ชื่อผู้ใช้ต้องไม่เกิน 30 ตัวอักษร";
    }

    if (!email.trim()) found.email = "กรุณากรอกอีเมล";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) found.email = "รูปแบบอีเมลไม่ถูกต้อง";

    if (!isForgot) {
      if (!password) found.password = "กรุณากรอกรหัสผ่าน";
      else if (isSignup && password.length < 6) found.password = "รหัสผ่านต้องยาวอย่างน้อย 6 ตัวอักษร";
    }

    return found;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setMessage("");

    const found = validate();
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setBusy(true);
    try {
      if (isForgot) {
        await requestPasswordReset(email);
        setMessage(`ส่งลิงก์ตั้งรหัสผ่านใหม่ไปที่ ${email.trim()} แล้ว กรุณาเปิดอีเมลแล้วกดลิงก์เพื่อตั้งรหัสผ่านใหม่`);
        setMode("login");
      } else if (isSignup) {
        const { needsEmailConfirm } = await signUp(email.trim(), password, username);
        if (needsEmailConfirm) {
          setMessage(`สมัครสำเร็จแล้ว ระบบส่งอีเมลยืนยันไปที่ ${email.trim()} กรุณาเปิดอีเมลแล้วกดยืนยัน จากนั้นกลับมาเข้าสู่ระบบ`);
          setMode("login");
          setPassword("");
        }
        // ถ้าไม่ต้องยืนยันอีเมล จะได้ session ทันที แล้วหน้าจอเปลี่ยนเองจากตัวเฝ้าดูสถานะ
      } else {
        await signIn(email.trim(), password);
      }
    } catch (err) {
      setErrors({ form: err instanceof Error ? err.message : "ดำเนินการไม่สำเร็จ" });
    } finally {
      setBusy(false);
    }
  }

  const inputCls = (key: string) =>
    `w-full rounded-lg border px-3 py-2 outline-none focus:border-brand ${
      errors[key] ? "border-navy bg-mist" : "border-line-strong"
    }`;

  const err = (key: string) =>
    errors[key] ? <p className="mt-1 text-sm text-navy">{errors[key]}</p> : null;

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-6 py-10">
      <header className="mb-8 text-center">
        <h1 className="text-3xl font-bold text-navy">MyExpense</h1>
        <p className="mt-1 text-ink">บันทึกรายรับรายจ่ายส่วนตัว</p>
      </header>

      <div className="rounded-xl bg-white p-6 shadow-sm ring-1 ring-line">
        {/* สลับระหว่างเข้าสู่ระบบกับสมัครสมาชิก */}
        <div className="mb-6 flex gap-1 rounded-lg bg-mist p-1">
          <button
            type="button"
            onClick={() => switchMode("login")}
            className={`flex-1 rounded-md px-4 py-2 text-sm font-medium ${
              !isSignup && !isForgot ? "bg-white text-navy shadow-sm" : "text-ink hover:text-navy"
            }`}
          >
            เข้าสู่ระบบ
          </button>
          <button
            type="button"
            onClick={() => switchMode("signup")}
            className={`flex-1 rounded-md px-4 py-2 text-sm font-medium ${
              isSignup ? "bg-white text-navy shadow-sm" : "text-ink hover:text-navy"
            }`}
          >
            สมัครสมาชิก
          </button>
        </div>

        {message && (
          <div className="mb-4 rounded-lg bg-tint p-3 text-sm text-brand-deep">{message}</div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {isSignup && (
            <label className="block">
              <span className="mb-1 block text-sm font-medium text-ink-strong">ชื่อผู้ใช้</span>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="เช่น parichaya"
                autoComplete="username"
                className={inputCls("username")}
              />
              {err("username")}
              <span className="mt-1 block text-xs text-steel">ใช้แสดงเป็นชื่อทักทายในแอป ห้ามซ้ำกับคนอื่น</span>
            </label>
          )}

          <label className="block">
            <span className="mb-1 block text-sm font-medium text-ink-strong">อีเมล</span>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              autoComplete="email"
              className={inputCls("email")}
            />
            {err("email")}
          </label>

          {!isForgot && (
          <label className="block">
            <span className="mb-1 block text-sm font-medium text-ink-strong">รหัสผ่าน</span>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={isSignup ? "อย่างน้อย 6 ตัวอักษร" : ""}
              autoComplete={isSignup ? "new-password" : "current-password"}
              className={inputCls("password")}
            />
            {err("password")}
          </label>
          )}

          {isForgot && (
            <p className="text-sm text-ink">
              กรอกอีเมลที่ใช้สมัคร ระบบจะส่งลิงก์ไปให้ตั้งรหัสผ่านใหม่
            </p>
          )}

          {errors.form && (
            <div className="rounded-lg bg-mist p-3">
              <p className="text-sm font-medium text-navy">{errors.form}</p>
            </div>
          )}

          <button
            type="submit"
            disabled={busy}
            className="w-full rounded-lg bg-brand px-5 py-2.5 font-medium text-white hover:bg-brand-deep disabled:bg-steel-light"
          >
            {busy ? "กำลังดำเนินการ..." : isForgot ? "ส่งลิงก์ตั้งรหัสผ่านใหม่" : isSignup ? "สมัครสมาชิก" : "เข้าสู่ระบบ"}
          </button>
        </form>
      </div>

      {!isSignup && !isForgot && (
        <p className="mt-4 text-center text-sm">
          <button type="button" onClick={() => switchMode("forgot")} className="font-medium text-brand hover:underline">
            ลืมรหัสผ่าน?
          </button>
        </p>
      )}

      {isForgot && (
        <p className="mt-4 text-center text-sm">
          <button type="button" onClick={() => switchMode("login")} className="font-medium text-brand hover:underline">
            กลับไปหน้าเข้าสู่ระบบ
          </button>
        </p>
      )}

      <p className="mt-6 text-center text-sm text-steel">
        {isSignup ? "มีบัญชีอยู่แล้ว? " : "ยังไม่มีบัญชี? "}
        <button
          type="button"
          onClick={() => switchMode(isSignup ? "login" : "signup")}
          className="font-medium text-brand hover:underline"
        >
          {isSignup ? "เข้าสู่ระบบ" : "สมัครสมาชิก"}
        </button>
      </p>
    </main>
  );
}
