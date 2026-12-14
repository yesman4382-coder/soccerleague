/*
 * 데이터 저장소 (임시: 브라우저 localStorage)
 * 3단계에서 이 파일만 Supabase 연결로 바꾸면 나머지 화면은 그대로 동작하도록
 * 모든 페이지는 반드시 Store 함수를 통해서만 데이터를 읽고 씁니다.
 */
(function () {
  var KEY = 'dgleague_v1';
  var PUB_KEY = 'dgleague_published'; // 이 브라우저가 마지막으로 받은(또는 내보낸) 사이트 데이터 시각

  window.LEAGUE = {
    name: '대경 대학 축구리그',
    nameEn: 'DAEGYEONG UNIVERSITY FOOTBALL LEAGUE',
    season: '2027',
    region: '대구·경산권'
  };

  function emptyData() {
    return { teams: [], matches: [], notices: [], albums: [], applications: [] };
  }

  function load() {
    try {
      var d = JSON.parse(localStorage.getItem(KEY));
      if (!d) return emptyData();
      var e = emptyData();
      return { teams: d.teams || e.teams, matches: d.matches || e.matches, notices: d.notices || e.notices, albums: d.albums || e.albums, applications: d.applications || e.applications };
    } catch (err) {
      return emptyData();
    }
  }

  function save(d) {
    try {
      localStorage.setItem(KEY, JSON.stringify(d));
    } catch (err) {
      // 브라우저 저장 공간(약 5MB)이 가득 찬 경우
      throw new Error('저장 공간이 부족합니다. 사진 수를 줄이거나 오래된 앨범을 지운 뒤 다시 시도하세요. (Supabase 연결 후에는 이 제한이 없어집니다)');
    }
  }

  function uid() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }

  function upsert(list, item) {
    if (item.id) {
      var i = list.findIndex(function (x) { return x.id === item.id; });
      if (i > -1) { list[i] = Object.assign({}, list[i], item); return list[i]; }
    }
    item.id = uid();
    item.created_at = new Date().toISOString();
    list.push(item);
    return item;
  }

  /* ---------- 샘플 데이터 (디자인 미리보기용, 언제든 지울 수 있음) ---------- */
  function sampleData() {
    var t = [
      { name: '블루윙스', short_name: 'BW', university: '경북대학교', color_primary: '#1e4fd8', color_secondary: '#ffffff' },
      { name: '레드불스', short_name: 'RB', university: '계명대학교', color_primary: '#d62839', color_secondary: '#ffffff' },
      { name: '그린포레스트', short_name: 'GF', university: '영남대학교', color_primary: '#1f8a4c', color_secondary: '#ffe066' },
      { name: '퍼플킹스', short_name: 'PK', university: '대구대학교', color_primary: '#6a3fb5', color_secondary: '#ffffff' },
      { name: '블랙팬서스', short_name: 'BP', university: '대구가톨릭대학교', color_primary: '#1c1c1c', color_secondary: '#ffc72c' },
      { name: '오렌지FC', short_name: 'OF', university: '경일대학교', color_primary: '#f07d16', color_secondary: '#0b1f4b' }
    ].map(function (x) {
      return Object.assign(x, { id: uid(), sample: true, logo: '', intro: '샘플 팀입니다.', created_at: new Date().toISOString() });
    });
    var mottos = ['올 시즌 무패 우승, 끝까지 달립니다!', '한 골 한 골에 학교의 자존심을 걸겠습니다.', '작년의 아쉬움은 잊고, 올해는 정상에 서겠습니다.',
      '즐겁게, 그러나 누구보다 치열하게!', '팀워크로 증명하겠습니다. 끝까지 지켜봐 주세요.', '모든 경기를 결승처럼 뛰겠습니다.'];
    t.forEach(function (x, i) { x.motto = mottos[i % mottos.length]; x.photo = samplePhoto(101 + i * 17, x.color_primary); });

    function day(offset, hour) {
      var d = new Date();
      d.setDate(d.getDate() + offset);
      d.setHours(hour, 0, 0, 0);
      return d.toISOString();
    }
    var venues = ['경북대 대운동장', '계명대 성서캠퍼스 운동장', '영남대 천마운동장'];
    // [라운드, 날짜(오늘 기준 일), 시, 홈, 원정, 홈득점, 원정득점, 상태, 카드]
    var raw = [
      [1, -21, 14, 0, 1, 2, 1, 'finished', [[1, 'Y'], [1, 'Y']]],
      [1, -21, 16, 2, 3, 1, 1, 'finished', [[3, 'Y']]],
      [1, -20, 14, 4, 5, 0, 2, 'finished', [[4, 'R']]],
      [2, -14, 14, 0, 2, 3, 0, 'finished', []],
      [2, -14, 16, 1, 4, 2, 2, 'finished', [[1, 'Y']]],
      [2, -13, 14, 3, 5, 1, 0, 'finished', [[5, 'Y']]],
      [3, -7, 14, 5, 0, 1, 1, 'finished', []],
      [3, -7, 16, 2, 1, 0, 1, 'finished', [[2, 'Y']]],
      [3, -6, 14, 3, 4, null, null, 'postponed', []],
      [4, 4, 14, 0, 3, null, null, 'scheduled', []],
      [4, 4, 16, 1, 5, null, null, 'scheduled', []],
      [4, 5, 14, 2, 4, null, null, 'scheduled', []]
    ];
    var m = raw.map(function (r, i) {
      return {
        id: uid(), sample: true, round: r[0], date: day(r[1], r[2]), venue: venues[i % 3],
        home_id: t[r[3]].id, away_id: t[r[4]].id, home_score: r[5], away_score: r[6], status: r[7],
        cards: r[8].map(function (c) { return { team_id: t[c[0]].id, type: c[1] }; })
      };
    });
    var n = [
      { title: '[샘플] 2027 시즌 참가팀 모집 안내', pinned: true, created_at: day(-30, 10),
        body: '대경 대학 축구리그 2027 시즌에 함께할 팀을 모집합니다.\n\n■ 모집 대상: 대구·경산권 대학 축구 동아리·학과 팀\n■ 신청 방법: 홈페이지 [문의·참가신청] 메뉴\n■ 문의: 리그 운영진\n\n많은 신청 바랍니다.' },
      { title: '[샘플] 3라운드 경기 일정 변경 안내', pinned: false, created_at: day(-8, 10),
        body: '경기장 사정으로 3라운드 일부 경기 일정이 변경되었습니다.\n\n변경된 일정은 [일정·결과] 메뉴에서 확인해 주세요.\n불편을 드려 죄송합니다.' },
      { title: '[샘플] 경기장 이용 수칙 안내', pinned: false, created_at: day(-2, 10),
        body: '모든 팀과 관중은 아래 수칙을 지켜 주세요.\n\n1. 경기장 내 흡연 금지\n2. 쓰레기는 반드시 되가져가기\n3. 경기 시작 30분 전까지 도착하기' }
    ].map(function (x) { return Object.assign(x, { id: uid(), sample: true }); });
    var apps = [
      { type: 'join', team_name: '청룡FC', university: '대구가톨릭대학교', phone: '010-1234-5678', message: '2027 시즌 참가 희망합니다. 선수 18명입니다.', status: 'new', created_at: day(-1, 21) },
      { type: 'inquiry', team_name: '라이온즈', university: '경일대학교', phone: '010-2345-6789', message: '선수 등록은 최대 몇 명까지 가능한가요?', status: 'review', created_at: day(-3, 14) },
      { type: 'join', team_name: '이글스', university: '대구한의대학교', phone: '010-3456-7890', message: '', status: 'done', memo: '참가 확정, 회비 입금 완료', created_at: day(-9, 10) }
    ].map(function (x, i) { return Object.assign(x, { id: uid(), sample: true, memo: x.memo || '', code: 'SAMPLE-' + (i + 1) }); });
    return { teams: t, matches: m, notices: n, albums: sampleAlbums(day), applications: apps };
  }

  /* ---------- 샘플 앨범: 실제 사진 대신 쓰는 경기장 분위기 그림 (SVG) ---------- */
  function samplePhoto(seed, tint) {
    var r = function (n) { seed = (seed * 9301 + 49297) % 233280; return seed / 233280 * n; };
    var hz = 400 + Math.round(r(120));                 // 지평선 높이
    var l1 = 180 + Math.round(r(400)), l2 = 1000 + Math.round(r(400));
    var stripes = '';
    for (var i = 0; i < 10; i++) {
      var bx = -700 + i * 300, tx = 200 + i * 120;
      stripes += '<path d="M' + bx + ' 1000L' + (bx + 300) + ' 1000L' + (tx + 120) + ' ' + hz + 'L' + tx + ' ' + hz + 'Z" fill="' + (i % 2 ? '#1f5a33' : '#246a3b') + '"/>';
    }
    var crowd = '';
    for (var k = 0; k < 140; k++) {
      crowd += '<circle cx="' + Math.round(r(1600)) + '" cy="' + Math.round(hz - 30 - r(hz - 200)) + '" r="' + (1 + r(2.5)).toFixed(1) + '" fill="#fff" opacity="' + (0.08 + r(0.3)).toFixed(2) + '"/>';
    }
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice">' +
      '<defs>' +
        '<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#05070a"/><stop offset="1" stop-color="' + tint + '" stop-opacity=".55"/></linearGradient>' +
        '<radialGradient id="glow"><stop offset="0" stop-color="#fffbe6"/><stop offset=".25" stop-color="#fff3c4" stop-opacity=".55"/><stop offset="1" stop-color="#fff3c4" stop-opacity="0"/></radialGradient>' +
        '<radialGradient id="vig" cx=".5" cy=".55" r=".75"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".75"/></radialGradient>' +
        '<linearGradient id="grass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity=".45"/><stop offset=".5" stop-color="#000" stop-opacity="0"/></linearGradient>' +
      '</defs>' +
      '<rect width="1600" height="1000" fill="url(#sky)"/>' +
      '<rect y="' + (hz - 190) + '" width="1600" height="190" fill="' + tint + '" opacity=".22"/>' + crowd +
      stripes +
      '<path d="M200 ' + hz + 'L1400 ' + hz + 'L2300 1000L-700 1000Z" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="4"/>' +
      '<ellipse cx="800" cy="' + (hz + (1000 - hz) * 0.55) + '" rx="260" ry="' + Math.round((1000 - hz) * 0.16) + '" fill="none" stroke="#fff" stroke-opacity=".3" stroke-width="4"/>' +
      '<rect y="' + hz + '" width="1600" height="' + (1000 - hz) + '" fill="url(#grass)"/>' +
      '<circle cx="' + l1 + '" cy="90" r="260" fill="url(#glow)"/><circle cx="' + l2 + '" cy="110" r="300" fill="url(#glow)"/>' +
      '<rect width="1600" height="1000" fill="url(#vig)"/>' +
      '<text x="1560" y="960" text-anchor="end" font-family="Arial, sans-serif" font-size="22" font-weight="700" letter-spacing="4" fill="#fff" fill-opacity=".35">SAMPLE</text>' +
    '</svg>';
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }

  function sampleAlbums(day) {
    var caps = ['킥오프 직전 양 팀 선수 입장', '전반 초반 치열한 중원 싸움', '선제골 직후 세리머니', '하프타임 작전 회의',
      '후반 결정적인 슈팅 장면', '경기 종료 후 서로에게 인사', '응원석 분위기', '경기 후 단체 사진'];
    var tints = ['#1e4fd8', '#d62839', '#1f8a4c', '#6a3fb5', '#f07d16'];
    var list = [
      ['3라운드 현장 스케치', '블루윙스 vs 오렌지FC, 레드불스 vs 그린포레스트', -7, 6],
      ['2라운드 하이라이트', '경북대 대운동장에서 열린 2라운드 경기 모음', -14, 5],
      ['개막전, 첫 휘슬이 울리던 날', '2027 시즌 개막 라운드 현장', -21, 7],
      ['2027 시즌 미디어데이', '참가팀 주장들과 함께한 시즌 개막 행사', -28, 4]
    ];
    return list.map(function (a, ai) {
      var photos = [];
      for (var i = 0; i < a[3]; i++) {
        photos.push({ id: uid(), src: samplePhoto(ai * 37 + i * 11 + 3, tints[(ai + i) % tints.length]), caption: caps[(i + ai) % caps.length] });
      }
      return { id: uid(), sample: true, title: a[0], description: a[1], date: day(a[2], 12), photos: photos, cover_id: photos[0].id, created_at: new Date().toISOString() };
    });
  }

  window.Store = {
    /* 팀 */
    getTeams: function () {
      return load().teams.slice().sort(function (a, b) { return a.name.localeCompare(b.name, 'ko'); });
    },
    getTeam: function (id) {
      return load().teams.find(function (t) { return t.id === id; }) || null;
    },
    saveTeam: function (team) {
      var d = load();
      var dup = d.teams.find(function (t) { return t.name === team.name && t.id !== team.id; });
      if (dup) throw new Error('같은 이름의 팀이 이미 등록되어 있습니다.');
      var saved = upsert(d.teams, team);
      save(d);
      return saved;
    },
    deleteTeam: function (id) {
      var d = load();
      var used = d.matches.some(function (m) { return m.home_id === id || m.away_id === id; });
      if (used) throw new Error('이 팀이 포함된 경기가 있어 삭제할 수 없습니다. 경기를 먼저 삭제하세요.');
      d.teams = d.teams.filter(function (t) { return t.id !== id; });
      save(d);
    },

    /* 경기 (날짜순) */
    getMatches: function () {
      return load().matches.slice().sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; });
    },

    /* 공지 (고정 공지 먼저, 그다음 최신순) */
    getNotices: function () {
      return load().notices.slice().sort(function (a, b) {
        if (!!b.pinned !== !!a.pinned) return b.pinned ? 1 : -1;
        return a.created_at < b.created_at ? 1 : -1;
      });
    },

    /* 문의·참가신청 (최신순) */
    getApplications: function () {
      return load().applications.slice().sort(function (a, b) { return a.created_at < b.created_at ? 1 : -1; });
    },
    getApplication: function (id) {
      return load().applications.find(function (a) { return a.id === id; }) || null;
    },
    // 방문자가 보내는 신청서 (접수번호를 붙여서 저장)
    submitApplication: function (app) {
      var d = load();
      var now = new Date();
      app.status = 'new';
      app.memo = '';
      app.code = String(now.getFullYear()).slice(2) + String(now.getMonth() + 1).padStart(2, '0') + String(now.getDate()).padStart(2, '0') +
        '-' + Math.random().toString(36).slice(2, 6).toUpperCase();
      var saved = upsert(d.applications, app);
      save(d);
      return saved;
    },
    // 운영진이 상태·메모 변경
    updateApplication: function (id, changes) {
      var d = load();
      var a = d.applications.find(function (x) { return x.id === id; });
      if (!a) return null;
      Object.assign(a, changes, { updated_at: new Date().toISOString() });
      save(d);
      return a;
    },
    deleteApplication: function (id) {
      var d = load();
      d.applications = d.applications.filter(function (a) { return a.id !== id; });
      save(d);
    },

    getNotice: function (id) {
      return load().notices.find(function (n) { return n.id === id; }) || null;
    },
    saveNotice: function (notice) {
      var d = load();
      if (notice.id) notice.updated_at = new Date().toISOString();
      var saved = upsert(d.notices, notice);
      save(d);
      return saved;
    },
    deleteNotice: function (id) {
      var d = load();
      d.notices = d.notices.filter(function (n) { return n.id !== id; });
      save(d);
    },

    /* 앨범 (최신 날짜순) */
    getAlbums: function () {
      return load().albums.filter(function (a) { return a.photos && a.photos.length; }).sort(function (a, b) {
        return a.date < b.date ? 1 : a.date > b.date ? -1 : (a.created_at < b.created_at ? 1 : -1);
      });
    },
    getAlbum: function (id) {
      return load().albums.find(function (a) { return a.id === id; }) || null;
    },
    saveAlbum: function (album) {
      var d = load();
      (album.photos || []).forEach(function (p) { if (!p.id) p.id = uid(); });
      if (album.photos && album.photos.length && !album.photos.some(function (p) { return p.id === album.cover_id; })) {
        album.cover_id = album.photos[0].id;
      }
      var saved = upsert(d.albums, album);
      save(d);
      return saved;
    },
    deleteAlbum: function (id) {
      var d = load();
      d.albums = d.albums.filter(function (a) { return a.id !== id; });
      save(d);
    },
    // 저장 공간 사용량 (대략, MB)
    usageMB: function () {
      return ((localStorage.getItem(KEY) || '').length * 2) / 1024 / 1024;
    },

    /* 샘플 데이터 */
    hasSample: function () {
      var d = load();
      return d.teams.some(function (x) { return x.sample; }) || d.albums.some(function (x) { return x.sample; });
    },
    sampleComplete: function () {
      var d = load();
      return d.teams.some(function (x) { return x.sample && x.photo; }) && d.albums.some(function (x) { return x.sample; }) && d.applications.some(function (x) { return x.sample; });
    },
    // 빠진 샘플만 채워 넣음 (이전에 팀 샘플만 넣었다면 앨범 샘플만 추가)
    loadSample: function () {
      var d = load();
      var s = sampleData();
      // 예전에 넣은 샘플 팀에 사진·각오가 없으면 채워 줌
      d.teams.forEach(function (x) {
        if (!x.sample) return;
        var twin = s.teams.find(function (y) { return y.name === x.name; });
        if (twin) { if (!x.motto) x.motto = twin.motto; if (!x.photo) x.photo = twin.photo; }
      });
      if (!d.teams.some(function (x) { return x.sample; })) {
        d.teams = d.teams.concat(s.teams);
        d.matches = d.matches.concat(s.matches);
        d.notices = d.notices.concat(s.notices);
      }
      if (!d.albums.some(function (x) { return x.sample; })) d.albums = d.albums.concat(s.albums);
      if (!d.applications.some(function (x) { return x.sample; })) d.applications = d.applications.concat(s.applications);
      save(d);
    },
    clearSample: function () {
      var d = load();
      function real(x) { return !x.sample; }
      d.teams = d.teams.filter(real);
      d.matches = d.matches.filter(real);
      d.notices = d.notices.filter(real);
      d.albums = d.albums.filter(real);
      d.applications = d.applications.filter(real);
      save(d);
    },

    /* 배포용 데이터 내보내기: 참가신청(개인정보)은 빼고 site-data.js 파일 내용으로 만듦 */
    exportSite: function () {
      var d = load();
      var stamp = new Date().toISOString();
      var pub = { published_at: stamp, data: { teams: d.teams, matches: d.matches, notices: d.notices, albums: d.albums } };
      localStorage.setItem(PUB_KEY, stamp); // 내보낸 본인 브라우저는 이 파일로 덮어쓰지 않음
      return '/*\n * 배포용 사이트 데이터 (' + stamp + ' 내보냄)\n * 운영진 → 팀 관리 → [사이트 데이터 내보내기] 로 다시 만들 수 있습니다.\n */\n' +
        'window.SITE_DATA = ' + JSON.stringify(pub) + ';\n';
    }
  };

  /*
   * 처음 화면 데이터 정하기
   * 1) 배포된 사이트 데이터(site-data.js)가 새로 올라왔으면 그것으로 바꿈 (참가신청은 이 브라우저 것 유지)
   * 2) 아무 데이터도 없는 첫 방문이면 샘플 데이터를 채워 모든 디자인이 보이게 함
   *    운영진이 "샘플 데이터 지우기"를 누른 뒤에는 다시 채우지 않음
   */
  try {
    var pub = window.SITE_DATA;
    if (pub && pub.published_at && pub.data && localStorage.getItem(PUB_KEY) !== pub.published_at) {
      var cur = load(), e = emptyData();
      save({ teams: pub.data.teams || e.teams, matches: pub.data.matches || e.matches, notices: pub.data.notices || e.notices,
             albums: pub.data.albums || e.albums, applications: cur.applications });
      localStorage.setItem(PUB_KEY, pub.published_at);
    } else if (localStorage.getItem(KEY) === null) {
      window.Store.loadSample();
    }
  } catch (err) { /* 저장소를 쓸 수 없는 환경이면 빈 화면으로 둠 */ }
})();
