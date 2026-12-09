-- =====================================================================
-- 대경 대학 축구리그 — 3번 파일: 관리자 등록
-- 먼저 Supabase 대시보드 > Authentication > Users 에서 내 계정을 만든 뒤 실행하세요.
--
-- 사용법: 이 파일은 고치지 말고, 내용을 SQL Editor 에 붙여 넣은 "다음" SQL Editor 안에서만
--         '여기에-내-이메일@example.com' 을 내 이메일로 바꾸고 Run 하세요.
--         (이 파일에 실제 이메일을 저장하면 GitHub 에 공개됩니다)
-- =====================================================================

insert into public.admins (user_id, email)
select id, email
from auth.users
where email = '여기에-내-이메일@example.com'
on conflict (user_id) do nothing;

-- 결과 확인: 아래 표에 내 이메일이 한 줄 보이면 성공입니다.
select email, created_at from public.admins;
