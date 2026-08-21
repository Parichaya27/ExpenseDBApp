"use client";

import { useState } from "react";
import { updatePassword, updateUsername } from "@/lib/supabase";
import type { Profile } from "@/lib/types";

type Props = {
  profile: Profile | null;
  onSaved: (p: Profile) => void;
  onBack: () => void;
};

// หน้าแก้โปรไฟล์ เปลี่ยนชื่อผู้ใช้ที่แสดงในแอป และเปลี่ยนรหัสผ่าน
export default function ProfileEditor({ profile, onSaved, onBack }: Props) {
  const [username, setUsername] = useState(profile?.username ?? "");
  const [nameMsg, setNameMsg] = useState("");
  const [nameErr, setNameErr] = useState("");
  const [nameBusy, setNameBusy] = useState(false);

  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [passMsg, setPassMsg] = useState("");
  const [passErr, setPassErr] = useState("");
  const [passBusy, setPassBusy] = useState(false);

  async function saveName(e: React.FormEvent) {
    e.preventDefault();
    setNameMsg("");
    setNameErr("");

    const name = username.trim();
    if (name.length < 3) return setNameErr("ชื่อผู้ใช้ต้องยาวอย่างน้อย 3 ตัวอักษร");
    if (name.length > 30) return setNameErr("ชื่อผู้ใช้ต้องไม่เกิน 30 ตัวอักษร");
    if (name === profile?.username) return setNameErr("ชื่อผู้ใช้เหมือนเดิม ไม่มีอะไรต้องบันทึก");

    setNameBusy(true);
    try {
      const updated = await updateUsername(name, profile?.username ?? "");
      onSaved(updated);
      setNameMsg("เปลี่ยนชื่อผู้ใช้เรียบร้อย");
    } catch (err) {
      setNameErr(err instanceof Error ? err.message : "เปลี่ยนชื่อผู้ใช้ไม่สำเร็จ");
    } finally {
      setNameBusy(false);
    }
  }

  async function savePassword(e: React.FormEvent) {
    e.preventDefault();
    setPassMsg("");
    setPassErr("");

    if (password.length < 6) return setPassErr("รหัสผ่านต้องยาวอย่างน้อย 6 ตัวอักษร");
    if (password !== confirm) return setPassErr("รหัสผ่านทั้งสองช่องไม่ตรงกัน");

    setPassBusy(true);
    try {
      await updatePassword(password);
      setPassword("");
      setConfirm("");
      setPassMsg("เปลี่ยนรหัสผ่านเรียบร้อย ครั้งต่อไปใช้รหัสผ่านใหม่เข้าสู่ระบบ");
    } catch (err) {
      setPassErr(err instanceof Error ? err.message : "เปลี่ยนรหัสผ่านไม่สำเร็จ");
    } finally {
      setPassBusy(false);
    }
  }

  const inputCls = "w-full rounded-lg border border-line-strong px-3 py-2 outline-none focus:border-brand";
  const note = (ok: string, bad: string) =>
    ok ? <p className="mt-2 text-sm text-brand-deep">{ok}</p>
       : bad ? <p className="mt-2 text-sm text-navy">{bad}</p> : null;

  return (
    <main className="mx-auto max-w-2xl px-6 py-10">
      <div className="mb-8 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-navy">แก้โปรไฟล์</h1>
          <p className="mt-1 text-ink">
            อีเมลที่ใช้ล็อกอิน <span className="text-steel">{profile?.email}</span>
          </p>
        </div>
        <button
          onClick={onBack}
          className="rounded-lg px-4 py-2 text-sm font-medium text-ink ring-1 ring-line-strong hover:bg-ice"
        >
          กลับหน้าหลัก
        </button>
      </div>

      <div className="space-y-6">
        {/* เปลี่ยนชื่อผู้ใช้ */}
        <form onSubmit={saveName} className="rounded-xl bg-white p-6 shadow-sm ring-1 ring-line">
          <h2 className="mb-4 text-lg font-semibold text-navy">ชื่อผู้ใช้</h2>
          <label className="block">
            <span className="mb-1 block text-sm font-medium text-ink-strong">ชื่อที่แสดงในแอป</span>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className={inputCls}
            />
          </label>
          {note(nameMsg, nameErr)}
          <button
            type="submit"
            disabled={nameBusy}
            className="mt-4 rounded-lg bg-brand px-5 py-2.5 font-medium text-white hover:bg-brand-deep disabled:bg-steel-light"
          >
            {nameBusy ? "กำลังบันทึก..." : "บันทึกชื่อผู้ใช้"}
          </button>
        </form>

        {/* เปลี่ยนรหัสผ่าน */}
        <form onSubmit={savePassword} className="rounded-xl bg-white p-6 shadow-sm ring-1 ring-line">
          <h2 className="mb-4 text-lg font-semibold text-navy">เปลี่ยนรหัสผ่าน</h2>
          <div className="grid gap-4 sm:grid-cols-2">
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
          </div>
          {note(passMsg, passErr)}
          <button
            type="submit"
            disabled={passBusy}
            className="mt-4 rounded-lg bg-brand px-5 py-2.5 font-medium text-white hover:bg-brand-deep disabled:bg-steel-light"
          >
            {passBusy ? "กำลังบันทึก..." : "บันทึกรหัสผ่านใหม่"}
          </button>
        </form>
      </div>
    </main>
  );
}
