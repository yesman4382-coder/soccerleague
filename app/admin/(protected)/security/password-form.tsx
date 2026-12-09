"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

const MIN_LENGTH = 12;

export function PasswordForm() {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [message, setMessage] = useState<{ type: "ok" | "error"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (password.length < MIN_LENGTH) {
      setMessage({ type: "error", text: `비밀번호는 ${MIN_LENGTH}자 이상이어야 합니다.` });
      return;
    }
    if (password !== confirm) {
      setMessage({ type: "error", text: "두 비밀번호가 서로 다릅니다." });
      return;
    }
    setBusy(true);
    const { error } = await createClient().auth.updateUser({ password });
    setBusy(false);
    if (error) {
      setMessage({ type: "error", text: `변경하지 못했습니다. (${error.message})` });
      return;
    }
    setPassword("");
    setConfirm("");
    setMessage({ type: "ok", text: "비밀번호를 변경했습니다." });
  }

  const inputClass = "h-14 rounded-sm border border-line-2 bg-bg px-4 text-base text-ink outline-none focus:border-accent";

  return (
    <form onSubmit={onSubmit} className="grid max-w-md gap-4">
      {message && (
        <p role="status" className={`border-l-2 bg-card px-4 py-3 text-sm font-semibold ${message.type === "ok" ? "border-accent text-accent" : "border-danger text-danger"}`}>
          {message.text}
        </p>
      )}
      <label className="grid gap-2 text-sm font-semibold text-muted">
        새 비밀번호 ({MIN_LENGTH}자 이상)
        <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" minLength={MIN_LENGTH} required className={inputClass} />
      </label>
      <label className="grid gap-2 text-sm font-semibold text-muted">
        새 비밀번호 확인
        <input type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="new-password" minLength={MIN_LENGTH} required className={inputClass} />
      </label>
      <button type="submit" disabled={busy} className="h-14 rounded-sm bg-accent font-bold text-bg disabled:opacity-60">
        {busy ? "변경 중…" : "비밀번호 변경"}
      </button>
    </form>
  );
}
