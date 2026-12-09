/*
 * 데이터 저장소 (임시: 브라우저 localStorage)
 * 3단계에서 이 파일만 Supabase 연결로 바꾸면 나머지 화면은 그대로 동작하도록
 * 모든 페이지는 반드시 Store 함수를 통해서만 데이터를 읽고 씁니다.
 */
(function () {
  var KEY = 'dgleague_v1';

  window.LEAGUE = {
    name: '대경 대학 축구리그',
    nameEn: 'DAEGYEONG UNIVERSITY FOOTBALL LEAGUE',
    season: '2027',
    region: '대구·경산권'
  };

  function emptyData() {
    return { teams: [], matches: [], notices: [] };
  }

  function load() {
    try {
      var d = JSON.parse(localStorage.getItem(KEY));
      if (!d) return emptyData();
      var e = emptyData();
      return { teams: d.teams || e.teams, matches: d.matches || e.matches, notices: d.notices || e.notices };
    } catch (err) {
      return emptyData();
    }
  }

  function save(d) {
    localStorage.setItem(KEY, JSON.stringify(d));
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
      { title: '[샘플] 2027 시즌 참가팀 모집 안내', body: '샘플 공지입니다.', pinned: true, created_at: day(-30, 10) },
      { title: '[샘플] 3라운드 경기 일정 변경 안내', body: '샘플 공지입니다.', pinned: false, created_at: day(-8, 10) },
      { title: '[샘플] 경기장 이용 수칙 안내', body: '샘플 공지입니다.', pinned: false, created_at: day(-2, 10) }
    ].map(function (x) { return Object.assign(x, { id: uid(), sample: true }); });
    return { teams: t, matches: m, notices: n };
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

    /* 샘플 데이터 */
    hasSample: function () {
      var d = load();
      return d.teams.some(function (x) { return x.sample; });
    },
    loadSample: function () {
      var d = load();
      var s = sampleData();
      d.teams = d.teams.concat(s.teams);
      d.matches = d.matches.concat(s.matches);
      d.notices = d.notices.concat(s.notices);
      save(d);
    },
    clearSample: function () {
      var d = load();
      function real(x) { return !x.sample; }
      d.teams = d.teams.filter(real);
      d.matches = d.matches.filter(real);
      d.notices = d.notices.filter(real);
      save(d);
    }
  };
})();
