// /admin 보호 (Next.js 16 에서 middleware.ts 의 새 이름이 proxy.ts 입니다)
// 화면을 그리기 전에 서버에서 먼저 실행되어, 관리자가 아니면 화면 자체를 보내지 않습니다.
import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { checkAdmin } from "@/lib/admin-check";

const LOGIN = "/admin/login";
const LOGIN_SUBMIT = "/admin/login/submit";
const MFA = "/admin/login/mfa";

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        // 로그인 세션이 갱신되면 새 쿠키를 응답에 실어 보냄
        setAll(cookiesToSet, headers) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
          Object.entries(headers).forEach(([key, value]) => response.headers.set(key, value));
        },
      },
    },
  );

  const path = request.nextUrl.pathname;
  const status = await checkAdmin(supabase);

  let redirectTo: string | null = null;
  if (path === LOGIN_SUBMIT) {
    // 로그인 처리 주소는 그대로 통과 (처리 코드 안에서 다시 검사함)
  } else if (status === "ok") {
    if (path === LOGIN || path === MFA) redirectTo = "/admin";
  } else if (status === "mfa") {
    if (path !== MFA) redirectTo = MFA;
  } else if (status === "forbidden") {
    // 관리자 목록에 없는 계정 → 즉시 로그아웃시키고 "권한 없음" 안내
    await supabase.auth.signOut();
    redirectTo = `${LOGIN}?error=forbidden`;
    if (path === LOGIN && request.nextUrl.searchParams.get("error") === "forbidden") redirectTo = null;
  } else if (status === "error") {
    if (path !== LOGIN) redirectTo = `${LOGIN}?error=server`;
  } else {
    // 로그인 안 함
    if (path !== LOGIN) redirectTo = LOGIN;
  }

  if (redirectTo) {
    const redirect = NextResponse.redirect(new URL(redirectTo, request.url));
    // 로그아웃·세션 갱신 쿠키를 리다이렉트 응답에도 그대로 옮김
    response.cookies.getAll().forEach((c) => redirect.cookies.set(c));
    response.headers.forEach((value, key) => {
      if (key.toLowerCase() !== "location" && key.toLowerCase() !== "set-cookie") redirect.headers.set(key, value);
    });
    response = redirect;
  }

  // 관리자 화면은 검색엔진 노출 금지, 브라우저·CDN 캐시 금지
  response.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
  response.headers.set("Cache-Control", "private, no-cache, no-store, must-revalidate, max-age=0");
  return response;
}

export const config = {
  matcher: ["/admin", "/admin/:path*"],
};
