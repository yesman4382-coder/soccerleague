import Link from "next/link";
import { ADMIN_MENU } from "./admin-nav";

export default function AdminHome() {
  return (
    <div>
      <h1 className="mb-2 text-3xl font-extrabold tracking-tight">관리자 홈</h1>
      <p className="mb-8 text-muted">무엇을 할까요? (흐린 메뉴는 4단계에서 만듭니다)</p>

      <ul className="grid gap-3 sm:grid-cols-2">
        {ADMIN_MENU.filter((m) => m.href !== "/admin").map((m) => (
          <li key={m.href}>
            {m.ready ? (
              <Link href={m.href} className="flex min-h-24 flex-col justify-center rounded-sm bg-card px-6 py-5 transition hover:bg-card-2">
                <strong className="text-xl font-extrabold">{m.label}</strong>
                <span className="text-sm text-muted">{m.desc}</span>
              </Link>
            ) : (
              <div className="flex min-h-24 flex-col justify-center rounded-sm border border-dashed border-line-2 px-6 py-5 opacity-60">
                <strong className="text-xl font-extrabold">{m.label}</strong>
                <span className="text-sm text-muted">{m.desc} · 준비 중</span>
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
