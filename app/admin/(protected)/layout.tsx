import Link from "next/link";
import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth";
import { logout } from "./actions";
import { ADMIN_MENU } from "./admin-nav";

// 관리자 확인이 끝나야 안쪽 화면을 보여 줌 (proxy.ts 에 이은 2차 확인)
async function AdminGate({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  return <>{children}</>;
}

export default function ProtectedAdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <header className="sticky top-0 z-40 border-b border-line bg-bg/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-5xl items-center gap-4 px-5">
          <Link href="/admin" className="flex items-baseline gap-2">
            <strong className="text-base font-extrabold">대경 대학 축구리그</strong>
            <span className="text-xs font-bold text-accent">관리자</span>
          </Link>
          <form action={logout} className="ml-auto">
            <button type="submit" className="h-10 rounded-sm border border-line-2 px-4 text-sm font-semibold hover:border-ink">
              로그아웃
            </button>
          </form>
        </div>
        <nav className="mx-auto flex max-w-5xl gap-1 overflow-x-auto px-3 pb-2 [scrollbar-width:none]" aria-label="관리자 메뉴">
          {ADMIN_MENU.map((m) =>
            m.ready ? (
              <Link key={m.href} href={m.href} className="shrink-0 rounded-sm px-3 py-2 text-sm font-semibold hover:bg-card">
                {m.label}
              </Link>
            ) : (
              <span key={m.href} className="shrink-0 px-3 py-2 text-sm font-semibold text-muted/60" title="4단계에서 만듭니다">
                {m.label}
              </span>
            ),
          )}
        </nav>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-5 py-8">
        <Suspense fallback={<p className="py-10 text-muted">관리자 확인 중…</p>}>
          <AdminGate>{children}</AdminGate>
        </Suspense>
      </main>
    </>
  );
}
