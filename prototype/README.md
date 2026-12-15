# 대경 대학 축구리그 — 정적 사이트 시안

서버 없이 HTML·CSS·JS 만으로 돌아가는 사이트입니다. 데이터는 **Supabase** 에 저장되어 모든 방문자가 같은 내용을 봅니다.
(`js/common/config.js` 가 비어 있으면 Supabase 없이 이 브라우저에만 저장하는 미리보기 모드로 동작합니다.)

## 폴더 구조

```
index.html                메인 페이지 (저장소 맨 위, GitHub Pages 첫 화면)
.nojekyll                 GitHub Pages 가 파일을 그대로 보여주도록 하는 표시
prototype/
├── favicon.svg           브라우저 탭 아이콘
├── html/                 나머지 모든 페이지
│   ├── matches.html          일정·결과
│   ├── standings.html        순위표
│   ├── teams.html            참가팀 (?team=팀ID)
│   ├── album.html            앨범
│   ├── notices.html          공지사항 (?id=글ID 로 글 보기)
│   ├── apply.html            문의·참가신청
│   ├── admin.html            운영 홈 (지금 할 일·관리 메뉴·시즌) — 관리자 로그인 필요
│   └── admin-*.html          경기·팀·신청·공지·앨범 관리 — 관리자 로그인 필요
├── css/
│   └── style.css         전체 디자인 (다크/화이트 모드 포함)
└── js/
    ├── common/           모든 페이지가 함께 쓰는 코드
    │   ├── config.js         Supabase 주소·공개 키 (여기만 채우면 연결)
    │   ├── store.js          데이터 저장·불러오기, 운영진 로그인 (+ 미리보기용 샘플 데이터)
    │   ├── layout.js         상단 메뉴·하단 정보·테마 버튼, 페이지 주소 만들기(UI.page)
    │   ├── standings.js      순위 계산
    │   └── gallery.js        사진 크게 보기(라이트박스)
    ├── pages/            방문자 페이지별 코드 (home.js = 메인 index.html)
    └── admin/            운영진 페이지별 코드
```

## 열어보기

- **배포된 사이트:** <https://yesman4382-coder.github.io/soccerleague/>
- **가장 간단하게:** 저장소 맨 위의 `index.html` 을 더블클릭.
- **실제 주소처럼:** 저장소 맨 위에서 `python -m http.server 8000` 실행 후 <http://localhost:8000> 접속.
  각 페이지는 `http://localhost:8000/prototype/html/teams.html` 처럼 주소로 바로 들어가도 됩니다.

## Supabase 연결 (처음 한 번)

1. Supabase 대시보드 → **SQL Editor** 에서 저장소의 `supabase/` 파일을 순서대로 붙여 넣고 Run
   - `01_schema.sql` → `02_rls.sql` → `04_site.sql` (여러 번 실행해도 안전)
   - 관리자 계정: Authentication → Users 에서 계정을 만든 뒤 `03_add_admin.sql` 실행 (이메일은 SQL Editor 안에서만 바꾸기)
2. Project Settings → **API Keys** 의 Project URL 과 Publishable key(`sb_publishable_…`)를 `js/common/config.js` 에 넣기
   - 이 두 값은 공개되어도 안전합니다. **Secret key 는 절대 넣지 마세요.**
3. 운영진 페이지에 들어가 로그인 → 위쪽에 "Supabase 연결됨" 이 보이면 성공. 문제가 있으면 무엇을 실행해야 하는지 화면에 안내가 나옵니다.
4. 연결 전에 이 브라우저에 등록해 둔 팀·공지·앨범·신청서가 있으면 팀 관리 화면의 **Supabase 로 옮기기** 를 한 번 누르세요.

| 데이터 | Supabase 표 | 누가 쓸 수 있나 |
| --- | --- | --- |
| 팀 (로고·단체 사진·각오) | `teams` + 저장소 `team-logos`, `team-photos` | 읽기 누구나 · 쓰기 관리자 |
| 경기 · 카드 | `matches`, `match_events` | 읽기 누구나 · 쓰기 관리자 |
| 공지 | `announcements` | 읽기 누구나 · 쓰기 관리자 |
| 앨범 | `albums`, `album_photos` + 저장소 `album-photos` | 읽기 누구나 · 쓰기 관리자 |
| 문의·참가신청 | `applications` | 보내기 누구나 · 읽기/관리 관리자만 |

미리보기 모드(config.js 비어 있음)에서는 처음 방문 시 예시 팀·경기·공지·앨범(샘플 데이터)이 자동으로 채워집니다.

## 리그 운영 (운영진)

사이트 위쪽 **운영진** → 관리자 로그인 → **운영 홈** 에서 모든 작업을 시작합니다. 저장하는 즉시 모든 방문자에게 보입니다.

| 할 일 | 메뉴 |
| --- | --- |
| 경기 일정 등록, 결과·경고·퇴장 입력, 연기·취소 | 경기 관리 |
| 참가팀 추가·수정·삭제 (로고·단체 사진·각오) | 팀 관리 |
| 참가신청·문의 확인, 상태·메모 | 신청 관리 |
| 공지 쓰기·고정 | 공지 관리 |
| 경기 사진 올리기 | 앨범 관리 |
| 새 시즌 시작 | 운영 홈 → 시즌 |

순위표·시즌 기록·메인 경기 띠는 경기 결과로 자동 계산되므로 따로 입력하지 않습니다.
운영진 페이지는 관리자 로그인 없이는 내용이 보이지 않으며, Supabase 설정이 비어 있으면 아예 열리지 않습니다.
(실제 데이터 보호는 Supabase 보안 정책이 맡아, 관리자가 아니면 쓰기와 신청서 읽기가 데이터베이스에서 거절됩니다.)

## 링크 규칙

페이지 사이 링크는 JS 안에서 `UI.page('teams.html')` 로 만듭니다. `layout.js` 가 자기 위치를 기준으로 `prototype/` 폴더와 메인 `index.html` 을 찾기 때문에,
메인에서든 `html/` 안에서든, 내 컴퓨터든 웹 주소든 링크가 항상 맞게 나옵니다. 새 페이지를 만들면 `html/` 에 넣고 `layout.js` 의 `MENU` 에 추가하세요.

## 배포

GitHub Pages 가 main 브랜치 맨 위 폴더를 그대로 보여줍니다. main 에 푸시하면 1~2분 뒤 자동으로 반영되고, 빌드 과정은 없습니다.
Supabase 에 연결된 뒤에는 운영진 페이지에서 저장하는 즉시 모든 방문자에게 보이므로, 내용을 바꿀 때마다 푸시할 필요가 없습니다.
