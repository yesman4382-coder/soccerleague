// 관리자 로그인·보호 검사 스크립트
// 1) 사이트를 켠 상태에서 (npm run build && npm start 또는 npm run dev)
// 2) node --env-file=.env.local scripts/verify-auth.mjs http://localhost:3000
//
// 관리자가 아닌 임시 계정을 만들어 시험한 뒤, 끝나면 계정과 로그인 기록을 지웁니다.

import { createClient } from "@supabase/supabase-js";
import { createServerClient } from "@supabase/ssr";
import { randomBytes } from "node:crypto";

const BASE = (process.argv[2] ?? "http://localhost:3000").replace(/\/$/, "");
const URL_ = process.env.NEXT_PUBLIC_SUPABASE_URL;
const PUB = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const SECRET = process.env.SUPABASE_SECRET_KEY;
if (!URL_ || !PUB || !SECRET) {
  console.error(".env.local 값이 필요합니다.");
  process.exit(1);
}

const results = [];
const record = (name, ok, detail = "") => results.push({ name, ok, detail });
const get = (path, init = {}) => fetch(BASE + path, { redirect: "manual", ...init });
const loc = (res) => res.headers.get("location") ?? "";
const postLogin = (email, password, origin = BASE) =>
  fetch(`${BASE}/admin/login/submit`, {
    method: "POST",
    redirect: "manual",
    headers: { "Content-Type": "application/x-www-form-urlencoded", ...(origin ? { Origin: origin } : {}) },
    body: new URLSearchParams({ email, password }),
  });

const admin = createClient(URL_, SECRET, { auth: { persistSession: false, autoRefreshToken: false } });
const email = `verify-${Date.now()}@example.com`;
const password = randomBytes(18).toString("base64url");
let userId = null;

try {
  // ── 1. 로그아웃 상태에서 /admin 접근 ──────────────────────────────
  for (const p of ["/admin", "/admin/security", "/admin/teams"]) {
    const r = await get(p);
    record(`로그아웃 상태 ${p} → 로그인 화면으로 이동`, [307, 308].includes(r.status) && loc(r).includes("/admin/login"), `${r.status} → ${loc(r)}`);
  }

  // ── 2. 검색엔진 차단 ───────────────────────────────────────────────
  {
    const r = await get("/admin/login");
    const html = await r.text();
    record("로그인 화면 X-Robots-Tag: noindex", (r.headers.get("x-robots-tag") ?? "").includes("noindex"), r.headers.get("x-robots-tag") ?? "없음");
    record("로그인 화면 <meta robots noindex>", /<meta name="robots" content="noindex/.test(html));
    const robots = await (await get("/robots.txt")).text();
    record("robots.txt 에 Disallow: /admin", robots.includes("Disallow: /admin"), robots.replace(/\n/g, " | "));
  }

  // ── 3. 다른 사이트에서 보낸 로그인 요청 차단 ─────────────────────────
  {
    const r = await postLogin("x@example.com", "x", null);
    record("Origin 없는 로그인 요청 차단", r.status === 403, `${r.status}`);
    const r2 = await postLogin("x@example.com", "x", "https://evil.example.com");
    record("다른 사이트 Origin 로그인 요청 차단", r2.status === 403, `${r2.status}`);
  }

  // ── 4. 관리자가 아닌 계정 ─────────────────────────────────────────
  const { data: created, error: createErr } = await admin.auth.admin.createUser({ email, password, email_confirm: true });
  if (createErr) throw new Error(`임시 계정 생성 실패: ${createErr.message}`);
  userId = created.user.id;

  {
    const r = await postLogin(email, password);
    record("비관리자 로그인 → '권한 없음'", r.status === 303 && loc(r).includes("error=forbidden"), `${r.status} → ${loc(r)}`);
    // 로그인 응답에서 받은 쿠키로 /admin 을 열어 봄 → 로그아웃되어 있어야 함
    const cookies = r.headers.getSetCookie().map((c) => c.split(";")[0]).join("; ");
    const r2 = await get("/admin", { headers: { Cookie: cookies } });
    record("비관리자 로그인 직후 /admin 차단 (로그아웃됨)", [307, 308].includes(r2.status) && loc(r2).includes("/admin/login"), `${r2.status} → ${loc(r2)}`);
  }

  // 비관리자의 실제 로그인 쿠키를 만들어 /admin 에 직접 들고 가 봄
  {
    const jar = new Map();
    const ssr = createServerClient(URL_, PUB, {
      cookies: {
        getAll: () => [...jar].map(([name, value]) => ({ name, value })),
        setAll: (list) => list.forEach(({ name, value }) => (value ? jar.set(name, value) : jar.delete(name))),
      },
    });
    const { error } = await ssr.auth.signInWithPassword({ email, password });
    if (error) throw new Error(`임시 계정 로그인 실패: ${error.message}`);
    const cookie = [...jar].map(([n, v]) => `${n}=${v}`).join("; ");
    const r = await get("/admin", { headers: { Cookie: cookie } });
    const cleared = r.headers.getSetCookie().some((c) => /sb-.*-auth-token/.test(c) && /Max-Age=0|Expires=Thu, 01 Jan 1970/i.test(c));
    record("비관리자 세션으로 /admin → 차단 + 권한 없음", [307, 308].includes(r.status) && loc(r).includes("error=forbidden"), `${r.status} → ${loc(r)}`);
    record("비관리자 세션 쿠키 삭제(로그아웃)", cleared);

    // ── 5. 비관리자 토큰으로 API 직접 수정 시도 ──────────────────────
    const { data: sess } = await ssr.auth.getSession();
    const h = { apikey: PUB, Authorization: `Bearer ${sess.session.access_token}`, "Content-Type": "application/json", Prefer: "return=representation" };
    const rest = (method, path, body) => fetch(`${URL_}/rest/v1/${path}`, { method, headers: h, body: body ? JSON.stringify(body) : undefined });

    const ins = await rest("POST", "teams", { name: "침입FC", university: "테스트" });
    record("비관리자 API 팀 추가 차단", ins.status >= 400, `${ins.status}`);
    const up = await rest("PATCH", "seasons?id=not.is.null", { name: "변조" });
    const upRows = up.ok ? (await up.json()).length : 0;
    record("비관리자 API 시즌 수정 차단", upRows === 0, `${up.status}, 바뀐 줄 ${upRows}`);
    const del = await rest("DELETE", "seasons?id=not.is.null");
    const delRows = del.ok ? (await del.json()).length : 0;
    record("비관리자 API 시즌 삭제 차단", delRows === 0, `${del.status}, 지워진 줄 ${delRows}`);
    const esc = await rest("POST", "admins", { user_id: userId, email });
    record("비관리자가 스스로 관리자 등록 시도 차단", esc.status >= 400, `${esc.status}`);
    const isAdm = await (await fetch(`${URL_}/rest/v1/rpc/is_admin`, { method: "POST", headers: h, body: "{}" })).json();
    record("비관리자 is_admin() = false", isAdm === false, JSON.stringify(isAdm));
    const la = await rest("GET", "login_attempts?select=*");
    const laRows = la.ok ? (await la.json()).length : 0;
    record("비관리자 로그인 기록 열람 차단", laRows === 0, `${la.status}, 보인 줄 ${laRows}`);
  }

  // ── 6. 로그인 실패 반복 → 잠금 ─────────────────────────────────────
  {
    const statuses = [];
    for (let i = 0; i < 5; i++) statuses.push(loc(await postLogin(email, "wrong-password-" + i)).split("?")[1]);
    record("틀린 비밀번호 5번 → 실패 안내", statuses.every((s) => s === "error=invalid"), statuses.join(", "));
    const r = await postLogin(email, password); // 6번째는 맞는 비밀번호여도 잠김
    record("6번째 시도 → 잠금 (맞는 비밀번호여도)", loc(r).includes("error=locked"), loc(r));
  }
} catch (e) {
  record("검사 중 오류", false, e instanceof Error ? e.message : String(e));
} finally {
  // ── 정리 ───────────────────────────────────────────────────────────
  await admin.from("login_attempts").delete().like("email", "verify-%@example.com");
  await admin.from("login_attempts").delete().eq("email", "x@example.com");
  if (userId) await admin.auth.admin.deleteUser(userId);
}

let fail = 0;
for (const r of results) {
  if (!r.ok) fail++;
  console.log(`${r.ok ? "OK  " : "FAIL"}  ${r.name}${r.detail ? `  (${r.detail})` : ""}`);
}
console.log(`\n총 ${results.length}개 중 ${results.length - fail}개 통과, ${fail}개 실패 (임시 계정·기록 정리 완료)`);
process.exit(fail ? 1 : 0);
