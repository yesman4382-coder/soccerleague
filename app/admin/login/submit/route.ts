// 관리자 로그인 처리 (로그인 화면의 폼이 여기로 전송됩니다)
import { NextResponse, type NextRequest } from "next/server";
import { checkAdmin } from "@/lib/admin-check";
import { checkLoginLimit, getClientIp, recordLoginAttempt } from "@/lib/login-limit";
import { createClient } from "@/lib/supabase/server";

function back(request: NextRequest, query: string) {
  // 303: 결과 화면을 GET 으로 다시 불러오게 함 (새로고침해도 다시 전송되지 않음)
  return NextResponse.redirect(new URL(`/admin/login?${query}`, request.url), 303);
}

export async function POST(request: NextRequest) {
  // 다른 사이트에서 몰래 보낸 요청 차단 (같은 주소에서 온 폼만 허용)
  const origin = request.headers.get("origin");
  if (!origin || new URL(origin).host !== request.nextUrl.host) {
    return new NextResponse("Forbidden", { status: 403 });
  }

  const form = await request.formData();
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const password = String(form.get("password") ?? "");
  if (!email || !password) return back(request, "error=missing");

  const ip = getClientIp(request.headers);
  const limit = await checkLoginLimit(email, ip);
  if (limit.blocked) return back(request, `error=locked&m=${limit.minutes}`);

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  await recordLoginAttempt(email, ip, !error);

  if (error) {
    if (error.status === 429) return back(request, "error=rate");
    // 이메일이 틀렸는지 비밀번호가 틀렸는지는 알려주지 않음 (계정 추측 방지)
    return back(request, "error=invalid");
  }

  const status = await checkAdmin(supabase);
  if (status === "forbidden" || status === "anon") {
    await supabase.auth.signOut();
    return back(request, "error=forbidden");
  }
  if (status === "error") return back(request, "error=server");
  if (status === "mfa") return NextResponse.redirect(new URL("/admin/login/mfa", request.url), 303);

  return NextResponse.redirect(new URL("/admin", request.url), 303);
}
