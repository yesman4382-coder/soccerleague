/*
 * Supabase 연결 설정
 *
 * Supabase 대시보드 → Project Settings → API Keys 에서 두 값을 복사해 넣으세요.
 *  - url : Project URL (https://xxxx.supabase.co)
 *  - key : Publishable key (sb_publishable_ 로 시작)
 *
 * 이 두 값은 원래 웹사이트에 공개되는 값이라 GitHub 에 올려도 안전합니다.
 * 데이터 보호는 Supabase 의 보안 정책(RLS)이 맡습니다.
 * ⚠️ Secret key(sb_secret_ 로 시작)는 절대 여기에 넣지 마세요.
 *
 * 둘 다 비워 두면 Supabase 없이 이 브라우저에만 저장하는 미리보기 모드로 동작합니다.
 */
window.SUPABASE_CONFIG = {
  url: 'https://pyejfpvcqejlarmeoouz.supabase.co',
  key: 'sb_publishable_NQ5o0UrSRWCllg9w1zYWXQ_Iw5LQAEG'
};

// 실수로 비밀 키를 넣으면 연결하지 않음
if (/^sb_secret_/.test(window.SUPABASE_CONFIG.key) || /service_role/.test(window.SUPABASE_CONFIG.key)) {
  console.error('config.js 에 비밀 키가 들어 있습니다. Publishable key 로 바꾸세요.');
  window.SUPABASE_CONFIG = { url: '', key: '' };
}
