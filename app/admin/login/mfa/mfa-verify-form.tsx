"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

export function MfaVerifyForm() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setPending(true);
    const supabase = createClient();
    const { data: factors, error: listError } = await supabase.auth.mfa.listFactors();
    const factor = factors?.all.find((f) => f.factor_type === "totp" && f.status === "verified");
    if (listError || !factor) {
      setPending(false);
      setError("등록된 인증 앱을 찾지 못했습니다. 다시 로그인하세요.");
      return;
    }
    const { error: verifyError } = await supabase.auth.mfa.challengeAndVerify({ factorId: factor.id, code });
    if (verifyError) {
      setPending(false);
      setCode("");
      setError("코드가 올바르지 않거나 시간이 지났습니다. 앱의 새 코드를 입력하세요.");
      return;
    }
    // 새 세션 쿠키로 관리자 화면 전체를 다시 불러옴
    router.replace("/admin");
    router.refresh();
  }

  async function onCancel() {
    await createClient().auth.signOut();
    router.replace("/admin/login");
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="grid gap-5">
      {error && (
        <p role="alert" className="border-l-2 border-danger bg-card px-4 py-3 text-sm font-semibold text-danger">
          {error}
        </p>
      )}
      <input
        value={code}
        onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
        inputMode="numeric"
        autoComplete="one-time-code"
        autoFocus
        required
        pattern="\d{6}"
        aria-label="6자리 인증 코드"
        placeholder="000000"
        className="h-16 rounded-sm border border-line-2 bg-bg px-4 text-center font-display text-3xl tracking-[0.4em] text-ink outline-none focus:border-accent"
      />
      <button
        type="submit"
        disabled={pending || code.length !== 6}
        className="h-14 rounded-sm bg-accent text-base font-bold text-bg disabled:opacity-50"
      >
        {pending ? "확인 중…" : "확인"}
      </button>
      <button type="button" onClick={onCancel} className="h-12 text-sm font-semibold text-muted hover:text-ink">
        취소하고 로그아웃
      </button>
    </form>
  );
}
