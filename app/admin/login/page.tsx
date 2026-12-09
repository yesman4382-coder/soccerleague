import { Suspense } from "react";
import { SubmitButton } from "./submit-button";

const MESSAGES: Record<string, string> = {
  missing: "이메일과 비밀번호를 모두 입력하세요.",
  invalid: "이메일 또는 비밀번호가 올바르지 않습니다.",
  forbidden: "권한 없음: 관리자로 등록된 계정이 아닙니다. 로그아웃되었습니다.",
  rate: "요청이 너무 많습니다. 잠시 후 다시 시도하세요.",
  server: "서버와 통신하지 못했습니다. 잠시 후 다시 시도하세요.",
};

async function ErrorMessage({ searchParams }: { searchParams: PageProps<"/admin/login">["searchParams"] }) {
  const params = await searchParams;
  const code = typeof params.error === "string" ? params.error : "";
  if (!code) return null;
  const minutes = typeof params.m === "string" ? Number(params.m) : 15;
  const text =
    code === "locked"
      ? `로그인 실패가 여러 번 반복되어 잠시 막혔습니다. ${Number.isFinite(minutes) ? minutes : 15}분 후에 다시 시도하세요.`
      : (MESSAGES[code] ?? "로그인하지 못했습니다.");
  return (
    <p role="alert" className="border-l-2 border-danger bg-card px-4 py-3 text-sm font-semibold text-danger">
      {text}
    </p>
  );
}

export default function LoginPage({ searchParams }: PageProps<"/admin/login">) {
  return (
    <main className="flex flex-1 items-center justify-center px-5 py-16">
      <div className="w-full max-w-sm">
        <p className="mb-2 text-sm font-bold text-accent">관리자</p>
        <h1 className="mb-8 text-3xl font-extrabold tracking-tight">로그인</h1>

        <form method="post" action="/admin/login/submit" className="grid gap-5">
          <Suspense fallback={null}>
            <ErrorMessage searchParams={searchParams} />
          </Suspense>

          <label className="grid gap-2 text-sm font-semibold text-muted">
            이메일
            <input
              name="email"
              type="email"
              required
              autoComplete="username"
              inputMode="email"
              className="h-14 rounded-sm border border-line-2 bg-bg px-4 text-base text-ink outline-none focus:border-accent"
            />
          </label>

          <label className="grid gap-2 text-sm font-semibold text-muted">
            비밀번호
            <input
              name="password"
              type="password"
              required
              autoComplete="current-password"
              className="h-14 rounded-sm border border-line-2 bg-bg px-4 text-base text-ink outline-none focus:border-accent"
            />
          </label>

          <SubmitButton>로그인</SubmitButton>
        </form>

        <p className="mt-8 text-xs leading-relaxed text-muted">
          관리자 전용 화면입니다. 로그인에 5번 연속 실패하면 15분 동안 로그인할 수 없습니다.
        </p>
      </div>
    </main>
  );
}
