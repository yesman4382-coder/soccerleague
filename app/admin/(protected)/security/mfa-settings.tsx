"use client";

import { useCallback, useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

type Enrolling = { factorId: string; qr: string; secret: string };

function toQrSrc(qr: string) {
  return qr.startsWith("data:") ? qr : `data:image/svg+xml;utf-8,${encodeURIComponent(qr)}`;
}

export function MfaSettings() {
  const [loading, setLoading] = useState(true);
  const [verifiedId, setVerifiedId] = useState<string | null>(null);
  const [enrolling, setEnrolling] = useState<Enrolling | null>(null);
  const [code, setCode] = useState("");
  const [message, setMessage] = useState<{ type: "ok" | "error"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(async () => {
    const { data } = await createClient().auth.mfa.listFactors();
    const verified = data?.all.find((f) => f.factor_type === "totp" && f.status === "verified");
    setVerifiedId(verified?.id ?? null);
    setLoading(false);
  }, []);

  useEffect(() => {
    // 화면이 열릴 때 현재 2단계 인증 상태를 불러옴
    // eslint-disable-next-line react-hooks/set-state-in-effect
    refresh();
  }, [refresh]);

  async function startEnroll() {
    setBusy(true);
    setMessage(null);
    const supabase = createClient();
    // 이전에 끝내지 못한 등록이 남아 있으면 정리
    const { data } = await supabase.auth.mfa.listFactors();
    for (const f of data?.all ?? []) {
      if (f.status === "unverified") await supabase.auth.mfa.unenroll({ factorId: f.id });
    }
    const { data: enrolled, error } = await supabase.auth.mfa.enroll({ factorType: "totp", friendlyName: "관리자 휴대폰" });
    setBusy(false);
    if (error || !enrolled) {
      setMessage({ type: "error", text: `시작하지 못했습니다. Supabase에서 TOTP가 켜져 있는지 확인하세요. (${error?.message ?? ""})` });
      return;
    }
    setEnrolling({ factorId: enrolled.id, qr: enrolled.totp.qr_code, secret: enrolled.totp.secret });
  }

  async function confirmEnroll(e: React.FormEvent) {
    e.preventDefault();
    if (!enrolling) return;
    setBusy(true);
    const { error } = await createClient().auth.mfa.challengeAndVerify({ factorId: enrolling.factorId, code });
    setBusy(false);
    if (error) {
      setCode("");
      setMessage({ type: "error", text: "코드가 맞지 않습니다. 앱에 지금 표시된 새 코드를 입력하세요." });
      return;
    }
    setEnrolling(null);
    setCode("");
    setMessage({ type: "ok", text: "2단계 인증이 켜졌습니다. 다음 로그인부터 6자리 코드를 입력해야 합니다." });
    refresh();
  }

  async function cancelEnroll() {
    if (enrolling) await createClient().auth.mfa.unenroll({ factorId: enrolling.factorId });
    setEnrolling(null);
    setCode("");
  }

  async function disable() {
    if (!verifiedId) return;
    if (!window.confirm("2단계 인증을 끌까요? 계정 보안이 약해집니다.")) return;
    setBusy(true);
    const { error } = await createClient().auth.mfa.unenroll({ factorId: verifiedId });
    setBusy(false);
    if (error) {
      setMessage({ type: "error", text: `끄지 못했습니다. (${error.message})` });
      return;
    }
    setMessage({ type: "ok", text: "2단계 인증을 껐습니다." });
    refresh();
  }

  if (loading) return <p className="text-muted">상태 확인 중…</p>;

  return (
    <div className="grid gap-5">
      {message && (
        <p
          role="status"
          className={`border-l-2 bg-card px-4 py-3 text-sm font-semibold ${message.type === "ok" ? "border-accent text-accent" : "border-danger text-danger"}`}
        >
          {message.text}
        </p>
      )}

      {verifiedId && !enrolling && (
        <div className="flex flex-wrap items-center gap-4">
          <span className="font-bold text-accent">● 켜짐</span>
          <button onClick={disable} disabled={busy} className="h-12 rounded-sm border border-line-2 px-5 font-semibold hover:border-danger hover:text-danger">
            2단계 인증 끄기
          </button>
        </div>
      )}

      {!verifiedId && !enrolling && (
        <div className="flex flex-wrap items-center gap-4">
          <span className="font-bold text-muted">● 꺼짐</span>
          <button onClick={startEnroll} disabled={busy} className="h-12 rounded-sm bg-accent px-6 font-bold text-bg disabled:opacity-60">
            {busy ? "준비 중…" : "2단계 인증 켜기"}
          </button>
        </div>
      )}

      {enrolling && (
        <div className="grid gap-6 rounded-sm bg-card p-6 md:grid-cols-[220px_1fr]">
          <div>
            {/* QR 코드는 Supabase 가 만들어 준 이미지 (외부 라이브러리 사용 안 함) */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={toQrSrc(enrolling.qr)} alt="인증 앱으로 스캔할 QR 코드" width={220} height={220} className="rounded-sm bg-white p-2" />
          </div>
          <form onSubmit={confirmEnroll} className="grid content-start gap-4">
            <ol className="list-decimal space-y-1 pl-5 text-sm text-muted">
              <li>휴대폰에 Google Authenticator 또는 Microsoft Authenticator 앱을 설치합니다.</li>
              <li>앱에서 + 버튼 → QR 코드 스캔으로 왼쪽 QR을 찍습니다.</li>
              <li>앱에 나온 6자리 숫자를 아래에 입력합니다.</li>
            </ol>
            <details className="text-xs text-muted">
              <summary className="cursor-pointer">QR을 찍을 수 없을 때 (직접 입력용 키)</summary>
              <code className="mt-2 block break-all font-mono text-ink">{enrolling.secret}</code>
            </details>
            <input
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
              inputMode="numeric"
              autoComplete="one-time-code"
              placeholder="000000"
              aria-label="6자리 인증 코드"
              className="h-14 rounded-sm border border-line-2 bg-bg px-4 text-center font-display text-2xl tracking-[0.4em] outline-none focus:border-accent"
            />
            <div className="flex gap-2">
              <button type="submit" disabled={busy || code.length !== 6} className="h-12 flex-1 rounded-sm bg-accent font-bold text-bg disabled:opacity-50">
                확인하고 켜기
              </button>
              <button type="button" onClick={cancelEnroll} className="h-12 rounded-sm border border-line-2 px-5 font-semibold">
                취소
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
