-- =====================================================================
-- 대경 대학 축구리그 — 3번 파일: 관리자 등록
-- 먼저 Supabase 대시보드 > Authentication > Users 에서 내 계정을 만든 뒤 실행하세요.
--
-- 사용법: 아래 '여기에-내-이메일@example.com' 을 방금 만든 계정의 이메일로 바꾸고 Run.
-- =====================================================================

insert into public.admins (user_id, email)
select id, email
from auth.users
where email = '여기에-내-이메일@example.com'
on conflict (user_id) do nothing;

-- 결과 확인: 아래 표에 내 이메일이 한 줄 보이면 성공입니다.
select email, created_at from public.admins;
