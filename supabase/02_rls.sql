-- =====================================================================
-- 대경 대학 축구리그 — 2번 파일: 보안 정책 (RLS) 과 접근 권한
-- 01_schema.sql 을 실행한 다음에 실행하세요. 여러 번 실행해도 됩니다.
--
-- 규칙
--  - 읽기: 누구나 (로그인 안 한 방문자 포함)
--  - 추가·수정·삭제: admins 테이블에 있는 로그인 계정만
--  - admins, login_attempts: 방문자는 볼 수도 없음
-- 화면에서 버튼을 숨기는 것과 상관없이, 데이터베이스가 직접 요청을 거절합니다.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. "지금 로그인한 사람이 관리자인가?" 를 판단하는 함수
--    security definer: admins 표를 방문자에게 공개하지 않고도 판단할 수 있게 함
-- ---------------------------------------------------------------------
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.admins where user_id = (select auth.uid()));
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

-- 내부용 함수는 API로 호출하지 못하게 막음
revoke all on function public.set_updated_at() from public, anon, authenticated;
revoke all on function public.check_match_event() from public, anon, authenticated;

-- ---------------------------------------------------------------------
-- 2. 모든 테이블에 RLS 켜기
-- ---------------------------------------------------------------------
alter table public.admins         enable row level security;
alter table public.seasons        enable row level security;
alter table public.teams          enable row level security;
alter table public.players        enable row level security;
alter table public.matches        enable row level security;
alter table public.match_events   enable row level security;
alter table public.announcements  enable row level security;
alter table public.login_attempts enable row level security;

-- ---------------------------------------------------------------------
-- 3. 공개 데이터 테이블: 읽기는 누구나, 쓰기는 관리자만
-- ---------------------------------------------------------------------
do $$
declare t text;
begin
  foreach t in array array['seasons', 'teams', 'players', 'matches', 'match_events', 'announcements'] loop
    execute format('drop policy if exists "누구나 읽기" on public.%I', t);
    execute format('drop policy if exists "관리자만 추가" on public.%I', t);
    execute format('drop policy if exists "관리자만 수정" on public.%I', t);
    execute format('drop policy if exists "관리자만 삭제" on public.%I', t);

    execute format('create policy "누구나 읽기" on public.%I for select to anon, authenticated using (true)', t);
    execute format('create policy "관리자만 추가" on public.%I for insert to authenticated with check ((select public.is_admin()))', t);
    execute format('create policy "관리자만 수정" on public.%I for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()))', t);
    execute format('create policy "관리자만 삭제" on public.%I for delete to authenticated using ((select public.is_admin()))', t);
  end loop;
end;
$$;

-- ---------------------------------------------------------------------
-- 4. admins: 로그인한 본인 줄만 볼 수 있고, 추가·수정·삭제 정책은 없음
--    → 관리자 등록은 오직 Supabase 대시보드(SQL Editor)에서만 가능
-- ---------------------------------------------------------------------
drop policy if exists "본인만 읽기" on public.admins;
create policy "본인만 읽기" on public.admins for select to authenticated using (user_id = (select auth.uid()));

-- ---------------------------------------------------------------------
-- 5. login_attempts: 정책 없음 → 방문자·로그인 사용자 모두 접근 불가
--    서버가 비밀 키(service role)로만 기록·조회합니다.
-- ---------------------------------------------------------------------

-- ---------------------------------------------------------------------
-- 6. API 접근 권한 (GRANT)
--    프로젝트를 만들 때 "새 테이블 자동 공개"를 껐기 때문에 직접 허락해 줍니다.
--    권한을 줘도 실제로 어떤 줄을 읽고 쓸 수 있는지는 위의 RLS 정책이 결정합니다.
-- ---------------------------------------------------------------------
grant usage on schema public to anon, authenticated, service_role;

grant select on public.seasons, public.teams, public.players, public.matches, public.match_events, public.announcements
  to anon, authenticated;
grant insert, update, delete on public.seasons, public.teams, public.players, public.matches, public.match_events, public.announcements
  to authenticated;
grant select on public.admins to authenticated;

-- 방문자 쪽 권한은 확실히 제거
revoke all on public.admins from anon;
revoke all on public.login_attempts from anon, authenticated;

-- 서버(비밀 키) 권한
grant all on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to service_role;

-- =====================================================================
-- 7. 팀 로고 저장소 (Storage)
--    누구나 로고 이미지를 볼 수 있고, 올리기·바꾸기·지우기는 관리자만.
--    파일 크기 2MB 이하, 이미지 파일만 허용
-- =====================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('team-logos', 'team-logos', true, 2097152, array['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "팀 로고 관리자만 올리기" on storage.objects;
drop policy if exists "팀 로고 관리자만 바꾸기" on storage.objects;
drop policy if exists "팀 로고 관리자만 지우기" on storage.objects;

create policy "팀 로고 관리자만 올리기" on storage.objects for insert to authenticated
  with check (bucket_id = 'team-logos' and (select public.is_admin()));
create policy "팀 로고 관리자만 바꾸기" on storage.objects for update to authenticated
  using (bucket_id = 'team-logos' and (select public.is_admin()))
  with check (bucket_id = 'team-logos' and (select public.is_admin()));
create policy "팀 로고 관리자만 지우기" on storage.objects for delete to authenticated
  using (bucket_id = 'team-logos' and (select public.is_admin()));
