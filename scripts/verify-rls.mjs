// 보안 정책(RLS) 검사 스크립트
// 실행: node --env-file=.env.local scripts/verify-rls.mjs
//
// 로그인하지 않은 방문자(공개 키)가 할 수 있는 일과 없는 일을 실제 API로 요청해 봅니다.
// 이 검사는 데이터를 바꾸지 않습니다. (쓰기 요청은 모두 거절되어야 정상이고,
// 혹시 통과하면 즉시 되돌리고 실패로 표시합니다.)

const URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
if (!URL || !KEY) {
  console.error(".env.local 에 NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY 가 필요합니다.");
  process.exit(1);
}

const headers = { apikey: KEY, "Content-Type": "application/json", Prefer: "return=representation" };
const results = [];

async function req(method, path, body) {
  const res = await fetch(`${URL}/rest/v1/${path}`, { method, headers, body: body ? JSON.stringify(body) : undefined });
  let data = null;
  try { data = await res.json(); } catch { /* 빈 응답 */ }
  return { status: res.status, data };
}

function record(name, ok, detail) {
  results.push({ name, ok, detail });
}

const PUBLIC_TABLES = ["seasons", "teams", "players", "matches", "match_events", "announcements"];

// 1) 공개 테이블 읽기는 성공해야 함
for (const t of PUBLIC_TABLES) {
  const r = await req("GET", `${t}?select=*&limit=1`);
  record(`방문자 읽기 허용: ${t}`, r.status === 200, `응답 ${r.status}`);
}

// 2) 공개 테이블 쓰기·수정·삭제는 거절되어야 함
const samples = {
  seasons: { name: "해킹 시즌", year: 2099 },
  teams: { name: "해킹FC", university: "테스트" },
  announcements: { title: "해킹 공지" },
};
for (const [t, row] of Object.entries(samples)) {
  const r = await req("POST", t, row);
  const blocked = r.status >= 400;
  if (!blocked && Array.isArray(r.data) && r.data[0]?.id) {
    await req("DELETE", `${t}?id=eq.${r.data[0].id}`); // 혹시 들어갔다면 되돌림
  }
  record(`방문자 추가 차단: ${t}`, blocked, `응답 ${r.status}`);
}
for (const t of PUBLIC_TABLES) {
  const u = await req("PATCH", `${t}?id=not.is.null`, { created_at: new Date().toISOString() });
  const changed = Array.isArray(u.data) && u.data.length > 0;
  record(`방문자 수정 차단: ${t}`, !changed, `응답 ${u.status}, 바뀐 줄 ${Array.isArray(u.data) ? u.data.length : 0}`);
  const d = await req("DELETE", `${t}?id=not.is.null`);
  const deleted = Array.isArray(d.data) && d.data.length > 0;
  record(`방문자 삭제 차단: ${t}`, !deleted, `응답 ${d.status}, 지워진 줄 ${Array.isArray(d.data) ? d.data.length : 0}`);
}

// 3) 비공개 테이블은 읽기조차 거절되어야 함
for (const t of ["admins", "login_attempts"]) {
  const r = await req("GET", `${t}?select=*`);
  const blocked = r.status >= 400 || (Array.isArray(r.data) && r.data.length === 0);
  record(`방문자 읽기 차단: ${t}`, blocked, `응답 ${r.status}`);
  const w = await req("POST", t, t === "admins" ? { user_id: "00000000-0000-0000-0000-000000000000", email: "x@x.x" } : { email: "x", success: true });
  record(`방문자 추가 차단: ${t}`, w.status >= 400, `응답 ${w.status}`);
}

// 4) 방문자는 관리자가 아님
{
  const res = await fetch(`${URL}/rest/v1/rpc/is_admin`, { method: "POST", headers, body: "{}" });
  const v = await res.json().catch(() => null);
  record("방문자 is_admin() = false", res.status === 200 && v === false, `응답 ${res.status}, 값 ${JSON.stringify(v)}`);
}

// 5) 첫 시즌이 만들어졌는지
{
  const r = await req("GET", "seasons?select=name,is_current&is_current=eq.true");
  record("현재 시즌 존재", r.status === 200 && Array.isArray(r.data) && r.data.length === 1, JSON.stringify(r.data));
}

let fail = 0;
for (const r of results) {
  if (!r.ok) fail++;
  console.log(`${r.ok ? "OK  " : "FAIL"}  ${r.name}  (${r.detail})`);
}
console.log(`\n총 ${results.length}개 중 ${results.length - fail}개 통과, ${fail}개 실패`);
process.exit(fail ? 1 : 0);
