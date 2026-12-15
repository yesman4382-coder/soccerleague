-- =====================================================================
-- 대경 대학 축구리그 — 4번 파일: 홈페이지(정적 사이트)에 필요한 추가 테이블
-- 01, 02 번을 실행한 다음에 실행하세요. 여러 번 실행해도 됩니다.
--
-- 추가되는 것
--  - teams: 팀 각오(motto), 팀 단체 사진(photo_url)
--  - albums, album_photos: 리그 앨범
--  - applications: 문의·참가신청 (방문자는 보내기만, 읽기·관리는 관리자만)
--  - 사진 저장소: team-photos, album-photos
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. 팀: 각오, 단체 사진
-- ---------------------------------------------------------------------
alter table public.teams add column if not exists motto     text check (char_length(motto) <= 120);
alter table public.teams add column if not exists photo_url text;

-- ---------------------------------------------------------------------
-- 2. 앨범
-- ---------------------------------------------------------------------
create table if not exists public.albums (
  id             uuid primary key default gen_random_uuid(),
  title          text not null check (char_length(title) between 1 and 40),
  description    text not null default '' check (char_length(description) <= 60),
  taken_on       date not null default current_date,
  cover_photo_id uuid,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

create table if not exists public.album_photos (
  id         uuid primary key default gen_random_uuid(),
  album_id   uuid not null references public.albums (id) on delete cascade,
  url        text not null,
  caption    text not null default '' check (char_length(caption) <= 60),
  sort       int  not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists album_photos_album_idx on public.album_photos (album_id, sort);

-- ---------------------------------------------------------------------
-- 3. 문의·참가신청
--    type: join(참가신청) / inquiry(문의)
--    status: new(새 신청) / review(확인 중) / done(처리 완료) / rejected(반려)
-- ---------------------------------------------------------------------
create table if not exists public.applications (
  id         uuid primary key default gen_random_uuid(),
  code       text not null unique check (char_length(code) between 4 and 20),
  type       text not null check (type in ('join', 'inquiry')),
  team_name  text not null check (char_length(team_name) between 1 and 30),
  university text not null check (char_length(university) between 1 and 30),
  phone      text not null check (phone ~ '^[0-9-]{9,13}$'),
  message    text not null default '' check (char_length(message) <= 1000),
  status     text not null default 'new' check (status in ('new', 'review', 'done', 'rejected')),
  memo       text not null default '' check (char_length(memo) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists applications_created_idx on public.applications (created_at desc);

-- 수정 시각 자동 기록 (01 번 파일의 함수 사용)
do $$
declare t text;
begin
  foreach t in array array['albums', 'applications'] loop
    execute format('drop trigger if exists set_updated_at on public.%I', t);
    execute format('create trigger set_updated_at before update on public.%I for each row execute function public.set_updated_at()', t);
  end loop;
end;
$$;

-- ---------------------------------------------------------------------
-- 4. 보안 정책 (RLS)
-- ---------------------------------------------------------------------
alter table public.albums       enable row level security;
alter table public.album_photos enable row level security;
alter table public.applications enable row level security;

-- 앨범: 읽기는 누구나, 쓰기는 관리자만 (02 번 파일과 같은 규칙)
do $$
declare t text;
begin
  foreach t in array array['albums', 'album_photos'] loop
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

-- 신청서: 방문자는 "새 신청"으로 보내기만 가능 (다른 사람 신청서는 볼 수 없음)
--         읽기·상태 변경·메모·삭제는 관리자만
drop policy if exists "누구나 신청 보내기" on public.applications;
drop policy if exists "관리자만 읽기" on public.applications;
drop policy if exists "관리자만 수정" on public.applications;
drop policy if exists "관리자만 삭제" on public.applications;
create policy "누구나 신청 보내기" on public.applications for insert to anon, authenticated
  with check (status = 'new' and memo = '');
create policy "관리자만 읽기" on public.applications for select to authenticated using ((select public.is_admin()));
create policy "관리자만 수정" on public.applications for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "관리자만 삭제" on public.applications for delete to authenticated using ((select public.is_admin()));

-- ---------------------------------------------------------------------
-- 5. API 접근 권한
-- ---------------------------------------------------------------------
grant select on public.albums, public.album_photos to anon, authenticated;
grant insert, update, delete on public.albums, public.album_photos to authenticated;
grant insert (code, type, team_name, university, phone, message) on public.applications to anon, authenticated;
grant select, update, delete on public.applications to authenticated;
grant all on public.albums, public.album_photos, public.applications to service_role;

-- ---------------------------------------------------------------------
-- 6. 사진 저장소: 누구나 보기, 올리기·바꾸기·지우기는 관리자만 (사진 1장 5MB 이하)
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('team-photos',  'team-photos',  true, 5242880, array['image/png', 'image/jpeg', 'image/webp']),
  ('album-photos', 'album-photos', true, 5242880, array['image/png', 'image/jpeg', 'image/webp'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "사진 관리자만 올리기" on storage.objects;
drop policy if exists "사진 관리자만 바꾸기" on storage.objects;
drop policy if exists "사진 관리자만 지우기" on storage.objects;
create policy "사진 관리자만 올리기" on storage.objects for insert to authenticated
  with check (bucket_id in ('team-photos', 'album-photos') and (select public.is_admin()));
create policy "사진 관리자만 바꾸기" on storage.objects for update to authenticated
  using (bucket_id in ('team-photos', 'album-photos') and (select public.is_admin()))
  with check (bucket_id in ('team-photos', 'album-photos') and (select public.is_admin()));
create policy "사진 관리자만 지우기" on storage.objects for delete to authenticated
  using (bucket_id in ('team-photos', 'album-photos') and (select public.is_admin()));

-- ---------------------------------------------------------------------
-- 결과 확인: 아래 표에 albums, album_photos, applications 세 줄이 보이면 성공입니다.
-- ---------------------------------------------------------------------
select table_name from information_schema.tables
where table_schema = 'public' and table_name in ('albums', 'album_photos', 'applications')
order by table_name;
