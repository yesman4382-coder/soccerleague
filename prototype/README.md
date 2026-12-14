# 대경 대학 축구리그 — 정적 사이트 시안

서버 없이 HTML·CSS·JS 만으로 돌아가는 사이트입니다. 데이터는 지금은 브라우저(localStorage)에 저장되며, 나중에 Supabase 로 옮길 예정입니다.

## 폴더 구조

```
prototype/
├── index.html            메인 페이지 (사이트 첫 화면)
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
    ├── pages/            방문자 페이지별 코드 (home.js = index.html)
    └── admin/            운영진 페이지별 코드
```

## 열어보기

- **가장 간단하게:** `index.html` 을 더블클릭.
- **실제 주소처럼:** 이 폴더에서 `python -m http.server 8000` 실행 후 <http://localhost:8000> 접속.
  각 페이지는 `http://localhost:8000/html/teams.html` 처럼 주소로 바로 들어가도 됩니다.

처음에는 데이터가 비어 있습니다. 운영진 → 팀 관리에서 **샘플 데이터 넣기** 를 누르면 예시 팀·경기·공지·앨범이 채워집니다.

## 링크 규칙

페이지 사이 링크는 JS 안에서 `UI.page('teams.html')` 로 만듭니다. `layout.js` 가 자기 위치를 기준으로 사이트 맨 위 폴더를 찾기 때문에,
`index.html` 에서든 `html/` 안에서든, 내 컴퓨터든 웹 주소든 링크가 항상 맞게 나옵니다. 새 페이지를 만들면 `html/` 에 넣고 `layout.js` 의 `MENU` 에 추가하세요.

## 배포

이 폴더 전체를 그대로 올리면 됩니다 (GitHub Pages, Netlify, Vercel 정적 배포 등). 빌드 과정은 없습니다.
단, 지금은 데이터가 각자의 브라우저에만 저장되므로 다른 사람이 보낸 참가신청은 Supabase 연결 후에 받을 수 있습니다.
