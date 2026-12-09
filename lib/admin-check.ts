import type { SupabaseClient } from "@supabase/supabase-js";

// 관리자 판별 (proxy.ts 와 서버 화면이 같은 규칙을 쓰도록 한 곳에 모음)
//  anon      : 로그인 안 함
//  forbidden : 로그인했지만 admins 테이블에 없음 → 권한 없음 + 로그아웃
//  mfa       : 관리자지만 2단계 인증 코드를 아직 입력하지 않음
//  ok        : 관리자 확인 완료
//  error     : Supabase 응답 오류 (일시적일 수 있으므로 로그아웃시키지 않음)
export type AdminStatus = "anon" | "forbidden" | "mfa" | "ok" | "error";

export async function checkAdmin(supabase: SupabaseClient): Promise<AdminStatus> {
  // getUser() 는 Supabase 인증 서버에 직접 물어보므로 쿠키를 위조해도 통과할 수 없습니다.
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();
  if (userError || !user) return "anon";

  // 관리자 여부는 DB 함수 is_admin() 이 admins 테이블을 보고 판단
  const { data: isAdmin, error: rpcError } = await supabase.rpc("is_admin");
  if (rpcError) return "error";
  if (isAdmin !== true) return "forbidden";

  // 2단계 인증을 켜 둔 계정이면 코드 입력(aal2)까지 마쳐야 통과
  const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  if (aal?.nextLevel === "aal2" && aal.currentLevel !== "aal2") return "mfa";

  return "ok";
}
