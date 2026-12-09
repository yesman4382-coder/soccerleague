import "server-only";

import { redirect } from "next/navigation";
import { checkAdmin } from "./admin-check";
import { createClient } from "./supabase/server";

// 서버 화면·서버 작업에서 "관리자인지" 다시 확인하는 함수.
// proxy.ts 가 1차로 막지만, 데이터를 다루는 곳마다 한 번 더 확인합니다. (이중 잠금)
export async function requireAdmin() {
  const supabase = await createClient();
  const status = await checkAdmin(supabase);
  if (status === "mfa") redirect("/admin/login/mfa");
  if (status !== "ok") redirect("/admin/login");

  const {
    data: { user },
  } = await supabase.auth.getUser();
  return { supabase, user: { id: user!.id, email: user!.email ?? "" } };
}
