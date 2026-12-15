# 대경 대학 축구리그

대구·경산권 대학생 아마추어 축구 리그 공식 사이트.
방문자는 로그인 없이 일정·결과·순위표·참가팀·선수·공지를 보고, 관리자 1명이 경기 결과를 입력합니다.

## 기술 스택

- Next.js 16 (App Router) + TypeScript + Tailwind CSS 4
- Supabase (데이터베이스, 관리자 인증)
- Vercel (배포)

## 제작 단계

- [x] 1단계: 프로젝트 생성과 Supabase 연결
- [x] 2단계: DB 테이블과 RLS(보안 정책)
- [x] 3단계: 관리자 로그인과 /admin 보호
- [ ] 4단계: 팀·선수·일정·결과 입력 화면
- [ ] 5단계: 공개 페이지 연동
- [ ] 6단계: 보안 점검과 배포

## 내 컴퓨터에서 실행하기

1. `.env.example` 을 복사해 `.env.local` 을 만들고 Supabase 값을 넣습니다. (`.env.local` 은 GitHub에 올라가지 않습니다)
2. 터미널에서 `npm install` (처음 한 번)
3. `npm run dev` 실행 후 브라우저에서 http://localhost:3000 접속

## 폴더 구조

| 폴더 | 내용 |
| --- | --- |
| `app/` | 화면(페이지) |
| `lib/supabase/` | Supabase 연결 코드 (`admin.ts` 는 서버 전용 비밀 키 사용) |
| `supabase/` | DB 테이블(01), 보안 정책(02), 관리자 등록(03), 홈페이지용 앨범·신청서·사진 저장소(04) SQL — SQL Editor 에 순서대로 실행 |
| `scripts/` | 검사 스크립트: `verify-rls.mjs` (DB 권한), `verify-auth.mjs` (관리자 로그인·보호, 사이트 실행 중 주소를 붙여 실행) |
| `proxy.ts` | /admin 보호 (Next.js 16 의 middleware) |
| `docs/` | 기획안 |
| `index.html` | 정적 사이트 메인 페이지 — GitHub Pages 첫 화면 (https://yesman4382-coder.github.io/soccerleague/) |
| `prototype/` | 정적 사이트의 나머지 페이지·디자인·스크립트 (`prototype/README.md` 참고) |

## 사용 라이브러리

| 라이브러리 | 이유 |
| --- | --- |
| `@supabase/supabase-js` | Supabase 데이터베이스·인증 기본 연결 |
| `@supabase/ssr` | 로그인 세션을 쿠키에 저장해 서버(proxy, 서버 컴포넌트)에서도 관리자인지 확인하기 위해 |
| `server-only` | 비밀 키를 쓰는 파일이 실수로 브라우저 코드에 포함되면 빌드 단계에서 막기 위해 |
