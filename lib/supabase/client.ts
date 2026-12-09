"use client";

// 브라우저(클라이언트 컴포넌트)에서 쓰는 Supabase 연결.
// 공개 키(publishable key)만 사용하므로 할 수 있는 일은 RLS 정책이 허락한 범위뿐입니다.
import { createBrowserClient } from "@supabase/ssr";
import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from "./env";

export function createClient() {
  return createBrowserClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);
}
