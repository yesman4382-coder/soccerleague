import "server-only";

// 로그인 실패 횟수 제한
// Vercel 에서는 서버가 여러 개로 나뉘어 돌기 때문에 메모리가 아니라 DB(login_attempts)에 기록합니다.
// login_attempts 는 RLS 로 막혀 있어 서버의 비밀 키로만 읽고 쓸 수 있습니다.
import { createAdminClient } from "./supabase/admin";

export const LOGIN_LIMIT = {
  maxFailuresPerEmail: 5, // 같은 이메일로 연속 5번 틀리면
  maxFailuresPerIp: 20, // 같은 접속 위치(IP)에서 20번 틀리면
  windowMinutes: 15, // 15분 동안 막음
};

export function getClientIp(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return headers.get("x-real-ip") ?? "unknown";
}

type Attempt = { success: boolean; attempted_at: string };

function minutesLeft(fromIso: string) {
  const until = new Date(fromIso).getTime() + LOGIN_LIMIT.windowMinutes * 60_000;
  return Math.min(LOGIN_LIMIT.windowMinutes, Math.max(1, Math.ceil((until - Date.now()) / 60_000)));
}

export async function checkLoginLimit(email: string, ip: string): Promise<{ blocked: false } | { blocked: true; minutes: number }> {
  const db = createAdminClient();
  const since = new Date(Date.now() - LOGIN_LIMIT.windowMinutes * 60_000).toISOString();

  // 1) 이메일 기준: 마지막 성공 이후 연속 실패 횟수
  const { data: byEmail } = await db
    .from("login_attempts")
    .select("success, attempted_at")
    .eq("email", email)
    .gte("attempted_at", since)
    .order("attempted_at", { ascending: false })
    .limit(LOGIN_LIMIT.maxFailuresPerEmail);
  const recent = (byEmail ?? []) as Attempt[];
  const consecutive = recent.findIndex((a) => a.success);
  const failures = consecutive === -1 ? recent.length : consecutive;
  if (failures >= LOGIN_LIMIT.maxFailuresPerEmail) {
    return { blocked: true, minutes: minutesLeft(recent[0].attempted_at) };
  }

  // 2) IP 기준: 여러 이메일을 바꿔 가며 시도하는 경우
  const { data: byIp, count } = await db
    .from("login_attempts")
    .select("attempted_at", { count: "exact" })
    .eq("ip", ip)
    .eq("success", false)
    .gte("attempted_at", since)
    .order("attempted_at", { ascending: false })
    .limit(1);
  if ((count ?? 0) >= LOGIN_LIMIT.maxFailuresPerIp && byIp?.[0]) {
    return { blocked: true, minutes: minutesLeft(byIp[0].attempted_at as string) };
  }

  return { blocked: false };
}

export async function recordLoginAttempt(email: string, ip: string, success: boolean) {
  const db = createAdminClient();
  await db.from("login_attempts").insert({ email, ip, success });
  // 7일 지난 기록은 정리
  await db.from("login_attempts").delete().lt("attempted_at", new Date(Date.now() - 7 * 86_400_000).toISOString());
}
