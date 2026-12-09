-- =====================================================================
-- 대경 대학 축구리그 — 1번 파일: 테이블 만들기
-- Supabase 대시보드 > SQL Editor 에 전체를 붙여 넣고 Run 을 누르세요.
-- 여러 번 실행해도 이미 있는 테이블은 건드리지 않습니다.
-- =====================================================================

-- 관리자 목록: 여기에 등록된 로그인 계정만 데이터를 쓰고 고칠 수 있습니다.
create table if not exists public.admins (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  email      text not null,
  created_at timestamptz not null default now()
);

-- 시즌 (예: 2027 시즌). is_current = true 인 시즌이 사이트에 기본으로 보입니다.
create table if not exists public.seasons (
  id         uuid primary key default gen_random_uuid(),
  name       text not null,
  year       int  not null unique check (year between 2000 and 2100),
  is_current boolean not null default false,
  starts_on  date,
  ends_on    date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
-- 현재 시즌은 하나만 가능
create unique index if not exists seasons_one_current on public.seasons (is_current) where is_current;

-- 팀 (시즌이 바뀌어도 이어지는 팀 정보)
create table if not exists public.teams (
  id              uuid primary key default gen_random_uuid(),
  name            text not null unique check (char_length(name) between 1 and 30),
  short_name      text check (char_length(short_name) <= 3),
  university      text not null check (char_length(university) between 1 and 30),
  logo_url        text,
  color_primary   text not null default '#2B302C' check (color_primary ~ '^#[0-9A-Fa-f]{6}$'),
  color_secondary text not null default '#F4F5F0' check (color_secondary ~ '^#[0-9A-Fa-f]{6}$'),
  intro           text check (char_length(intro) <= 500),
  is_active       boolean not null default true,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

-- 선수
create table if not exists public.players (
  id         uuid primary key default gen_random_uuid(),
  team_id    uuid not null references public.teams (id) on delete cascade,
  name       text not null check (char_length(name) between 1 and 20),
  number     int  check (number between 0 and 99),
  position   text check (position in ('GK', 'DF', 'MF', 'FW')),
  is_active  boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists players_team_idx on public.players (team_id);

-- 경기
-- status: scheduled(예정) / finished(종료) / postponed(연기) / cancelled(취소)
create table if not exists public.matches (
  id           uuid primary key default gen_random_uuid(),
  season_id    uuid not null references public.seasons (id) on delete restrict,
  round        int  not null default 1 check (round between 1 and 99),
  kickoff_at   timestamptz not null,
  venue        text check (char_length(venue) <= 60),
  home_team_id uuid not null references public.teams (id) on delete restrict,
  away_team_id uuid not null references public.teams (id) on delete restrict,
  home_score   int  check (home_score between 0 and 99),
  away_score   int  check (away_score between 0 and 99),
  status       text not null default 'scheduled' check (status in ('scheduled', 'finished', 'postponed', 'cancelled')),
  note         text check (char_length(note) <= 300),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  constraint matches_different_teams check (home_team_id <> away_team_id),
  constraint matches_finished_needs_score check (status <> 'finished' or (home_score is not null and away_score is not null))
);
create index if not exists matches_season_idx on public.matches (season_id, kickoff_at);

-- 경기 기록 (득점·도움·경고·퇴장)
-- type: goal(득점) / own_goal(자책골) / yellow(경고) / red(퇴장)
-- 도움은 득점 기록 한 줄에 assist_player_id 로 함께 적습니다.
create table if not exists public.match_events (
  id               uuid primary key default gen_random_uuid(),
  match_id         uuid not null references public.matches (id) on delete cascade,
  team_id          uuid not null references public.teams (id) on delete restrict,
  player_id        uuid references public.players (id) on delete set null,
  assist_player_id uuid references public.players (id) on delete set null,
  type             text not null check (type in ('goal', 'own_goal', 'yellow', 'red')),
  minute           int  check (minute between 0 and 150),
  created_at       timestamptz not null default now(),
  constraint events_assist_only_for_goal check (type = 'goal' or assist_player_id is null)
);
create index if not exists match_events_match_idx on public.match_events (match_id);
create index if not exists match_events_player_idx on public.match_events (player_id);

-- 공지사항
create table if not exists public.announcements (
  id           uuid primary key default gen_random_uuid(),
  title        text not null check (char_length(title) between 1 and 100),
  body         text not null default '',
  is_pinned    boolean not null default false,
  published_at timestamptz not null default now(),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

-- 로그인 시도 기록 (실패가 반복되면 잠시 막기 위해). 서버만 읽고 씁니다.
create table if not exists public.login_attempts (
  id           bigint generated always as identity primary key,
  email        text not null,
  ip           text,
  success      boolean not null,
  attempted_at timestamptz not null default now()
);
create index if not exists login_attempts_lookup on public.login_attempts (email, attempted_at desc);
create index if not exists login_attempts_ip on public.login_attempts (ip, attempted_at desc);

-- ---------------------------------------------------------------------
-- 수정 시각 자동 기록
-- ---------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

do $$
declare t text;
begin
  foreach t in array array['seasons', 'teams', 'players', 'matches', 'announcements'] loop
    execute format('drop trigger if exists set_updated_at on public.%I', t);
    execute format('create trigger set_updated_at before update on public.%I for each row execute function public.set_updated_at()', t);
  end loop;
end;
$$;

-- ---------------------------------------------------------------------
-- 경기 기록 검사: 기록의 팀이 그 경기의 홈/원정 팀인지, 선수가 그 팀 소속인지 확인
-- ---------------------------------------------------------------------
create or replace function public.check_match_event()
returns trigger
language plpgsql
set search_path = ''
as $$
declare m record;
begin
  select home_team_id, away_team_id into m from public.matches where id = new.match_id;
  if new.team_id not in (m.home_team_id, m.away_team_id) then
    raise exception '경기 기록의 팀이 이 경기의 홈/원정 팀이 아닙니다.';
  end if;
  -- 자책골은 상대 팀 선수가 넣으므로 선수 소속 검사를 하지 않습니다.
  if new.type <> 'own_goal' and new.player_id is not null
     and not exists (select 1 from public.players p where p.id = new.player_id and p.team_id = new.team_id) then
    raise exception '선수가 해당 팀 소속이 아닙니다.';
  end if;
  if new.assist_player_id is not null
     and not exists (select 1 from public.players p where p.id = new.assist_player_id and p.team_id = new.team_id) then
    raise exception '도움 선수가 해당 팀 소속이 아닙니다.';
  end if;
  return new;
end;
$$;

drop trigger if exists check_match_event on public.match_events;
create trigger check_match_event before insert or update on public.match_events
  for each row execute function public.check_match_event();

-- ---------------------------------------------------------------------
-- 첫 시즌 만들기 (이미 있으면 건너뜀)
-- ---------------------------------------------------------------------
insert into public.seasons (name, year, is_current)
select '2027 시즌', 2027, true
where not exists (select 1 from public.seasons);
