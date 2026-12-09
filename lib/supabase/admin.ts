import "server-only";

// ⚠️ 서버 전용: 비밀 키(secret / service_role)를 쓰는 연결입니다.
// 이 키는 RLS를 무시하고 모든 데이터를 바꿀 수 있으므로
//  - 절대 브라우저 코드(클라이언트 컴포넌트)에서 import 하지 않습니다. ("server-only" 가 빌드 단계에서 막아 줍니다)
//  - 환경변수 이름에 NEXT_PUBLIC_ 을 붙이지 않습니다. (붙이면 브라우저로 노출됩니다)
//  - 로그인 시도 횟수 기록처럼, 꼭 필요한 서버 작업에만 씁니다.
import { createClient } from "@supabase/supabase-js";
import { SUPABASE_URL } from "./env";

export function createAdminClient() {
  const secret = process.env.SUPABASE_SECRET_KEY;
  if (!secret) throw new Error("SUPABASE_SECRET_KEY 환경변수가 설정되지 않았습니다.");
  return createClient(SUPABASE_URL, secret, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
