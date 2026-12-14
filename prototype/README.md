# 대경 대학 축구리그 — 정적 사이트 시안

서버 없이 HTML·CSS·JS 만으로 돌아가는 사이트입니다. 데이터는 지금은 브라우저(localStorage)에 저장되며, 나중에 Supabase 로 옮길 예정입니다.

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
│   └── admin-*.html          운영진 페이지 (팀·앨범·공지·신청 관리)
├── css/
│   └── style.css         전체 디자인 (다크/화이트 모드 포함)
└── js/
    ├── common/           모든 페이지가 함께 쓰는 코드
    │   ├── store.js          데이터 저장·불러오기 (+ 샘플 데이터)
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

처음 방문하면 예시 팀·경기·공지·앨범(샘플 데이터)이 자동으로 채워져 모든 디자인이 보입니다. 실제 데이터를 넣을 때는 운영진 → 팀 관리에서 **샘플 데이터 지우기** 를 누르세요.

## 링크 규칙

페이지 사이 링크는 JS 안에서 `UI.page('teams.html')` 로 만듭니다. `layout.js` 가 자기 위치를 기준으로 `prototype/` 폴더와 메인 `index.html` 을 찾기 때문에,
메인에서든 `html/` 안에서든, 내 컴퓨터든 웹 주소든 링크가 항상 맞게 나옵니다. 새 페이지를 만들면 `html/` 에 넣고 `layout.js` 의 `MENU` 에 추가하세요.

## 배포

GitHub Pages 가 main 브랜치 맨 위 폴더를 그대로 보여줍니다.

**내가 등록한 팀·경기·공지·앨범을 배포 사이트에 올리기:** 운영진 → 팀 관리 → **사이트 데이터 내보내기** → 받은 `site-data.js` 로 `prototype/js/common/site-data.js` 를 바꾸고 커밋·푸시. (참가신청은 개인정보라 포함되지 않습니다)
 main 에 푸시하면 1~2분 뒤 자동으로 반영되고, 빌드 과정은 없습니다.
단, 지금은 데이터가 각자의 브라우저에만 저장되므로 다른 사람이 보낸 참가신청은 Supabase 연결 후에 받을 수 있습니다.
