// 브라우저에도 공개되는 값 (NEXT_PUBLIC_ 으로 시작) — 공개되어도 안전한 키만 여기에 둡니다.
// 실제 데이터 보호는 Supabase RLS(행 단위 보안 정책)가 담당합니다.
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const SUPABASE_PUBLISHABLE_KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";

export function hasPublicSupabaseEnv() {
  return SUPABASE_URL.startsWith("https://") && SUPABASE_PUBLISHABLE_KEY.length > 20;
}
