import { Suspense } from "react";
import { hasPublicSupabaseEnv, SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from "@/lib/supabase/env";
import { createAdminClient } from "@/lib/supabase/admin";
import { connection } from "next/server";

// 1단계 임시 화면: Supabase 연결 상태 확인용입니다. 5단계에서 실제 메인 페이지로 바뀝니다.
// 키 값 자체는 화면에 절대 표시하지 않고 "연결 성공/실패"만 보여 줍니다.

type Check = { label: string; ok: boolean; detail: string };

async function runChecks(): Promise<Check[]> {
  await connection(); // 빌드 때가 아니라 접속할 때마다 새로 확인
  const checks: Check[] = [];

  // 1) 공개 주소·공개 키
  if (!hasPublicSupabaseEnv()) {
    checks.push({
      label: "공개 주소·공개 키 (.env.local)",
      ok: false,
      detail: "NEXT_PUBLIC_SUPABASE_URL 또는 NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY 가 비어 있습니다.",
    });
  } else {
    try {
      const res = await fetch(`${SUPABASE_URL}/auth/v1/health`, {
        headers: { apikey: SUPABASE_PUBLISHABLE_KEY },
        cache: "no-store",
      });
      checks.push({
        label: "공개 키로 Supabase 접속",
        ok: res.ok,
        detail: res.ok ? "정상 연결되었습니다." : `연결 실패 (응답 코드 ${res.status}). 주소나 키를 다시 확인하세요.`,
      });
    } catch {
      checks.push({ label: "공개 키로 Supabase 접속", ok: false, detail: "주소에 접속할 수 없습니다. URL을 확인하세요." });
    }
  }

  // 2) 서버 전용 비밀 키
  if (!process.env.SUPABASE_SECRET_KEY) {
    checks.push({ label: "서버 전용 비밀 키", ok: false, detail: "SUPABASE_SECRET_KEY 가 비어 있습니다." });
  } else if (hasPublicSupabaseEnv()) {
    try {
      const { error } = await createAdminClient().auth.admin.listUsers({ page: 1, perPage: 1 });
      checks.push({
        label: "서버 전용 비밀 키",
        ok: !error,
        detail: error ? `키가 올바르지 않습니다. (${error.message})` : "정상 확인되었습니다. (값은 서버에만 있습니다)",
      });
    } catch (e) {
      checks.push({ label: "서버 전용 비밀 키", ok: false, detail: e instanceof Error ? e.message : "확인 실패" });
    }
  }

  return checks;
}

async function ConnectionStatus() {
  const checks = await runChecks();
  const allOk = checks.length > 0 && checks.every((c) => c.ok);

  return (
    <div>
      <p className={`mb-6 text-sm font-bold ${allOk ? "text-accent" : "text-danger"}`}>
        {allOk ? "● Supabase 연결 완료" : "● 아직 연결되지 않았습니다"}
      </p>
      <ul className="border-t border-line">
        {checks.map((c) => (
          <li key={c.label} className="flex gap-4 border-b border-line py-4">
            <span className={`w-10 shrink-0 font-display text-sm ${c.ok ? "text-accent" : "text-danger"}`}>
              {c.ok ? "OK" : "FAIL"}
            </span>
            <span>
              <strong className="block">{c.label}</strong>
              <span className="text-sm text-muted">{c.detail}</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-2xl px-6 py-20">
      <p className="mb-3 text-sm font-bold text-accent">1단계 · 프로젝트 생성과 Supabase 연결</p>
      <h1 className="mb-4 text-4xl font-extrabold tracking-tight md:text-5xl">대경 대학 축구리그</h1>
      <p className="mb-12 text-muted">
        이 화면은 연결 확인용 임시 페이지입니다. 공개 페이지는 5단계에서 디자인 시안대로 만듭니다.
      </p>
      <Suspense fallback={<p className="text-muted">연결 확인 중…</p>}>
        <ConnectionStatus />
      </Suspense>
    </main>
  );
}
