import "server-only";

// 서버(서버 컴포넌트, 서버 액션)에서 쓰는 Supabase 연결.
// 로그인한 관리자의 세션 쿠키를 읽어서 "누가 요청했는지"를 Supabase에 전달합니다.
// 키는 공개 키를 쓰므로, 권한은 여전히 RLS 정책으로 판단됩니다.
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from "./env";

export async function createClient() {
  const cookieStore = await cookies();

  return createServerClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
        } catch {
          // 서버 컴포넌트에서는 쿠키를 쓸 수 없습니다. 세션 갱신은 proxy.ts 가 대신 처리합니다.
        }
      },
    },
  });
}
