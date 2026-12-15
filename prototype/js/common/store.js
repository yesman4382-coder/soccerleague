/*
 * 데이터 저장소
 *  - js/common/config.js 에 Supabase 주소·키가 있으면 → Supabase (모든 방문자가 같은 데이터를 봄)
 *  - 비어 있으면 → 이 브라우저(localStorage)에만 저장 + 처음 방문 시 샘플 데이터 (디자인 미리보기용)
 *
 * 모든 페이지는 Store 함수로만 데이터를 읽고 씁니다.
 *  - 읽기(getTeams 등): 바로 결과를 돌려줌 (페이지가 열릴 때 한 번에 불러 둔 데이터)
 *  - 쓰기(saveTeam 등): Promise 를 돌려줌 → .then(성공) / .catch(실패 메시지)
 *  - 페이지 코드는 Store.ready(function () { ... }) 안에서 시작합니다.
 *    운영진 페이지는 Store.requireAdmin(...) — 관리자 로그인 후에 시작합니다.
 */
(function () {
  var KEY = 'dgleague_v1';

  window.LEAGUE = {
    name: '대경 대학 축구리그',
    nameEn: 'DAEGYEONG UNIVERSITY FOOTBALL LEAGUE',
    season: '2027',
    region: '대구·경산권'
  };

  var CFG = window.SUPABASE_CONFIG || {};
  var REMOTE = !!(CFG.url && CFG.key);
  var sb = null;
  var problems = []; // 불러오기 중 생긴 문제 (운영진 화면에 안내)
  if (REMOTE) {
    if (window.supabase && window.supabase.createClient) {
      sb = window.supabase.createClient(CFG.url, CFG.key);
    } else {
      problems.push('Supabase 연결 도구를 불러오지 못했습니다. 인터넷 연결을 확인하세요.');
    }
  }

  function emptyData() {
    return { teams: [], matches: [], notices: [], albums: [], applications: [] };
  }

  /* ---------- 이 브라우저 저장 (Supabase 미설정일 때) ---------- */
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

  /* =====================================================================
   * 메모리 속 데이터 + 준비 완료 알림
   * ===================================================================== */
  var cache = REMOTE ? emptyData() : load();
  var season = { id: null, year: Number(window.LEAGUE.season) }; // 현재 시즌 (Supabase seasons 표의 is_current)
  var readyQueue = [], isReady = false;

  function run(cb) { try { cb(); } catch (err) { console.error(err); } }
  function fireReady() {
    isReady = true;
    var q = readyQueue; readyQueue = [];
    q.forEach(run);
  }
  function replace(list, item) {
    var i = list.findIndex(function (x) { return x.id === item.id; });
    if (i > -1) list[i] = item; else list.push(item);
    return item;
  }
  function removeById(list, id) {
    var i = list.findIndex(function (x) { return x.id === id; });
    if (i > -1) list.splice(i, 1);
  }
  // 이 브라우저 저장 방식의 쓰기 (오류가 나면 Promise 실패로 돌려줌)
  function local(fn) { return new Promise(function (resolve) { resolve(fn()); }); }

  /* =====================================================================
   * Supabase: 오류 메시지, 사진 올리기, 표 ↔ 화면 데이터 변환
   * ===================================================================== */
  function fail(err, codes) {
    if (err instanceof Error && !err.code && !err.status) return err; // 이미 알아보기 쉬운 메시지
    var msg = (err && err.message) || '저장하지 못했습니다.';
    if (err && codes && codes[err.code]) msg = codes[err.code];
    else if (err && (err.code === '42501' || /row-level security|permission denied/i.test(msg))) msg = '권한이 없습니다. 관리자 계정으로 다시 로그인하세요.';
    else if (/Failed to fetch|NetworkError|Load failed/i.test(msg)) msg = '서버에 연결하지 못했습니다. 인터넷 연결을 확인하세요.';
    else if (err && err.code === '23514') msg = '입력한 값이 허용 범위를 벗어났습니다. (' + msg + ')';
    return new Error(msg);
  }
  function q(builder) {
    return builder.then(function (r) { if (r.error) throw r.error; return r.data; });
  }
  function isUuid(s) { return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s || ''); }
  function newId() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
      var r = Math.random() * 16 | 0;
      return (c === 'x' ? r : (r & 3 | 8)).toString(16);
    });
  }
  function dateOnly(iso) {
    var d = new Date(iso);
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  function dataUrlToBlob(u) {
    var comma = u.indexOf(',');
    var head = u.slice(5, comma), body = u.slice(comma + 1);
    var mime = head.split(';')[0] || 'application/octet-stream';
    if (head.indexOf(';base64') < 0) return new Blob([decodeURIComponent(body)], { type: mime });
    var raw = atob(body), arr = new Uint8Array(raw.length);
    for (var i = 0; i < raw.length; i++) arr[i] = raw.charCodeAt(i);
    return new Blob([arr], { type: mime });
  }
  // 화면에서 만든 사진(data URL)을 Supabase 저장소에 올리고 공개 주소를 돌려줌. 이미 주소면 그대로.
  function upload(bucket, src) {
    if (!src || src.indexOf('data:') !== 0) return Promise.resolve(src || null);
    var blob = dataUrlToBlob(src);
    var ext = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp', 'image/svg+xml': 'svg' }[blob.type] || 'bin';
    var path = new Date().getFullYear() + '/' + newId() + '.' + ext;
    return sb.storage.from(bucket).upload(path, blob, { contentType: blob.type, cacheControl: '31536000' }).then(function (r) {
      if (r.error) throw new Error('사진을 올리지 못했습니다. (' + r.error.message + ')');
      return sb.storage.from(bucket).getPublicUrl(path).data.publicUrl;
    });
  }
  // 더 이상 쓰지 않는 사진 파일 정리 (실패해도 화면에는 영향 없음)
  function removeFiles(urls) {
    var by = {};
    urls.forEach(function (u) {
      if (!u || String(u).indexOf(CFG.url) !== 0) return;
      var m = String(u).match(/\/storage\/v1\/object\/public\/([^/]+)\/(.+)$/);
      if (m) (by[m[1]] = by[m[1]] || []).push(decodeURIComponent(m[2]));
    });
    Object.keys(by).forEach(function (b) { sb.storage.from(b).remove(by[b]).then(function () {}, function () {}); });
  }
  // 여러 장을 동시에 너무 많이 올리지 않도록 몇 장씩 나눠 처리
  function eachLimit(list, limit, fn) {
    var i = 0;
    function next() {
      if (i >= list.length) return Promise.resolve();
      var item = list[i++];
      return fn(item).then(next);
    }
    var lanes = [];
    for (var k = 0; k < Math.min(limit, list.length); k++) lanes.push(next());
    return Promise.all(lanes);
  }

  function toTeam(r) {
    return {
      id: r.id, name: r.name, short_name: r.short_name || '', university: r.university || '',
      logo: r.logo_url || '', color_primary: r.color_primary, color_secondary: r.color_secondary,
      intro: r.intro || '', motto: r.motto || '', photo: r.photo_url || '', created_at: r.created_at
    };
  }
  function toMatch(r) {
    return {
      id: r.id, round: r.round, date: r.kickoff_at, venue: r.venue || '', note: r.note || '',
      home_id: r.home_team_id, away_id: r.away_team_id, home_score: r.home_score, away_score: r.away_score, status: r.status,
      cards: (r.match_events || []).filter(function (e) { return e.type === 'yellow' || e.type === 'red'; })
        .map(function (e) { return { team_id: e.team_id, type: e.type === 'red' ? 'R' : 'Y' }; })
    };
  }
  function toNotice(r) {
    var edited = new Date(r.updated_at) - new Date(r.created_at) > 60000;
    return { id: r.id, title: r.title, body: r.body || '', pinned: !!r.is_pinned, created_at: r.published_at, updated_at: edited ? r.updated_at : undefined };
  }
  function toAlbum(r) {
    var photos = (r.album_photos || []).slice().sort(function (a, b) { return a.sort - b.sort; })
      .map(function (p) { return { id: p.id, src: p.url, caption: p.caption || '' }; });
    var cover = photos.some(function (p) { return p.id === r.cover_photo_id; }) ? r.cover_photo_id : (photos[0] ? photos[0].id : '');
    return { id: r.id, title: r.title, description: r.description || '', date: r.taken_on + 'T12:00:00', photos: photos, cover_id: cover, created_at: r.created_at };
  }
  function toApp(r) {
    return {
      id: r.id, code: r.code, type: r.type, team_name: r.team_name, university: r.university, phone: r.phone,
      message: r.message || '', status: r.status, memo: r.memo || '', created_at: r.created_at, updated_at: r.updated_at
    };
  }

  // 페이지가 열릴 때 공개 데이터를 한 번에 불러옴
  function fetchAll() {
    function grab(label, file, builder, map) {
      return builder.then(function (r) {
        if (r.error) {
          problems.push(label + ' 데이터를 불러오지 못했습니다 → Supabase SQL Editor 에서 ' + file + ' 을 실행했는지 확인하세요. (' + r.error.message + ')');
          return [];
        }
        return (r.data || []).map(map);
      }, function (err) {
        problems.push(label + ' 데이터를 불러오지 못했습니다 → 인터넷 연결이나 config.js 의 주소를 확인하세요. (' + err.message + ')');
        return [];
      });
    }
    function same(x) { return x; }
    return Promise.all([
      grab('팀', 'supabase/01_schema.sql · 02_rls.sql', sb.from('teams').select('*').eq('is_active', true), toTeam),
      grab('시즌', 'supabase/01_schema.sql', sb.from('seasons').select('id, year, is_current'), same),
      grab('경기', 'supabase/01_schema.sql', sb.from('matches').select('*, match_events(team_id, type)'), same),
      grab('공지', 'supabase/01_schema.sql', sb.from('announcements').select('*'), toNotice),
      grab('앨범', 'supabase/04_site.sql', sb.from('albums').select('*, album_photos(*)'), toAlbum),
      grab('팀 각오·사진', 'supabase/04_site.sql', sb.from('teams').select('motto, photo_url').limit(1), same)
    ]).then(function (r) {
      var cur = r[1].find(function (s) { return s.is_current; });
      if (cur) {
        season = { id: cur.id, year: cur.year };
        window.LEAGUE.season = String(cur.year);
      } else if (!problems.length) {
        problems.push('현재 시즌이 없습니다 → 운영 홈에서 시즌을 시작하거나 supabase/01_schema.sql 을 다시 실행하세요.');
      }
      cache.teams = r[0];
      cache.matches = r[2].filter(function (m) { return !cur || m.season_id === cur.id; }).map(toMatch);
      cache.notices = r[3];
      cache.albums = r[4];
    });
  }

  /* =====================================================================
   * 운영진 로그인 (Supabase Auth + admins 표)
   * ===================================================================== */
  // 결과: 'ok' 관리자 / 'login' 로그인 필요 / 'mfa' 2단계 인증 필요 / 'not-admin' 관리자 아님 / 'no-function' 02번 SQL 필요
  function checkAdmin() {
    return sb.auth.getSession().then(function (r) {
      if (!r.data || !r.data.session) return 'login';
      return sb.auth.mfa.getAuthenticatorAssuranceLevel().then(function (l) {
        if (l.data && l.data.nextLevel === 'aal2' && l.data.currentLevel !== 'aal2') return 'mfa';
        return sb.rpc('is_admin').then(function (x) {
          if (x.error) return 'no-function';
          return x.data ? 'ok' : 'not-admin';
        });
      });
    }).catch(function () { return 'login'; });
  }

  function loadApplications() {
    return sb.from('applications').select('*').then(function (r) {
      if (r.error) {
        problems.push('신청서를 불러오지 못했습니다 → Supabase SQL Editor 에서 supabase/04_site.sql 을 실행했는지 확인하세요. (' + r.error.message + ')');
        cache.applications = [];
      } else {
        cache.applications = r.data.map(toApp);
      }
    });
  }

  function escHtml(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
  }

  function adminMain() { return document.querySelector('main.admin-main') || document.querySelector('main'); }

  // 로그인 화면: 운영진 페이지 내용 대신 보여줌
  function showGate(state, detail) {
    var main = adminMain();
    if (!main) return;
    var box = document.createElement('section');
    box.className = 'card gate';
    var body = '';
    if (state === 'login') {
      body = '<div class="card-head"><h2>운영진 로그인</h2></div>' +
        '<form class="form" id="gate-form" novalidate>' +
          '<label><span>이메일</span><input name="email" type="email" autocomplete="username" required></label>' +
          '<label><span>비밀번호</span><input name="password" type="password" autocomplete="current-password" required></label>' +
          '<p class="form-error" id="gate-error" role="alert"></p>' +
          '<div class="form-actions"><button type="submit" class="btn btn-accent">로그인</button></div>' +
        '</form>' +
        '<p class="gate-note">Supabase 대시보드 → Authentication → Users 에 있는 관리자 계정으로 로그인하세요.</p>';
    } else if (state === 'mfa') {
      body = '<div class="card-head"><h2>2단계 인증</h2></div>' +
        '<form class="form" id="gate-form" novalidate>' +
          '<label><span>인증 앱의 6자리 코드</span><input name="code" inputmode="numeric" autocomplete="one-time-code" maxlength="6" required></label>' +
          '<p class="form-error" id="gate-error" role="alert"></p>' +
          '<div class="form-actions"><button type="submit" class="btn btn-accent">확인</button>' +
          '<button type="button" class="btn btn-line" data-logout>다른 계정으로</button></div>' +
        '</form>';
    } else if (state === 'not-admin') {
      body = '<div class="card-head"><h2>관리자로 등록되지 않은 계정</h2></div>' +
        '<p class="gate-note">로그인은 되었지만 <b>' + escHtml(detail || '') + '</b> 계정이 관리자 목록(admins 표)에 없습니다.<br>' +
        'Supabase 대시보드 → SQL Editor 에 <b>supabase/03_add_admin.sql</b> 내용을 붙여 넣고, 이메일을 이 계정으로 바꿔 실행하세요.</p>' +
        '<div class="form-actions"><button type="button" class="btn btn-accent" onclick="location.reload()">다시 확인</button>' +
        '<button type="button" class="btn btn-line" data-logout>로그아웃</button></div>';
    } else if (state === 'no-function') {
      body = '<div class="card-head"><h2>데이터베이스 설정이 필요합니다</h2></div>' +
        '<p class="gate-note">관리자 확인 기능(is_admin)이 없습니다. Supabase 대시보드 → SQL Editor 에서 ' +
        '<b>supabase/01_schema.sql</b>, <b>02_rls.sql</b>, <b>04_site.sql</b> 을 순서대로 실행한 뒤 새로고침하세요.</p>' +
        '<div class="form-actions"><button type="button" class="btn btn-line" data-logout>로그아웃</button></div>';
    } else {
      body = '<div class="card-head"><h2>Supabase 에 연결하지 못했습니다</h2></div><p class="gate-note">' + escHtml(detail || '') + '</p>';
    }
    box.innerHTML = body;
    main.appendChild(box);

    box.addEventListener('click', function (e) {
      if (e.target.hasAttribute('data-logout')) sb.auth.signOut().then(function () { location.reload(); });
    });
    var form = box.querySelector('#gate-form');
    if (!form) return;
    var errEl = box.querySelector('#gate-error');
    var btn = form.querySelector('[type=submit]');
    form.elements[0].focus();
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      errEl.textContent = '';
      btn.disabled = true;
      var job;
      if (state === 'login') {
        var email = form.elements.email.value.trim(), pw = form.elements.password.value;
        if (!email || !pw) { errEl.textContent = '이메일과 비밀번호를 입력하세요.'; btn.disabled = false; return; }
        job = sb.auth.signInWithPassword({ email: email, password: pw }).then(function (r) {
          if (r.error) throw new Error(/invalid login credentials/i.test(r.error.message) ? '이메일 또는 비밀번호가 맞지 않습니다.'
            : /email not confirmed/i.test(r.error.message) ? '이메일 인증이 끝나지 않은 계정입니다. Supabase 대시보드에서 계정을 확인하세요.'
            : r.error.message);
        });
      } else {
        var code = form.elements.code.value.replace(/\D/g, '');
        job = sb.auth.mfa.listFactors().then(function (r) {
          var f = r.data && r.data.totp && r.data.totp[0];
          if (!f) throw new Error('등록된 인증 앱이 없습니다.');
          return sb.auth.mfa.challengeAndVerify({ factorId: f.id, code: code });
        }).then(function (r) { if (r.error) throw new Error('코드가 맞지 않습니다. 인증 앱의 새 코드를 입력하세요.'); });
      }
      job.then(function () { location.reload(); }, function (err) {
        errEl.textContent = err.message;
        btn.disabled = false;
      });
    });
  }

  // 로그인 후: 위쪽 안내 문구를 바꾸고, 문제 안내와 로그아웃 버튼 표시
  function afterAdminLogin(email) {
    var main = adminMain();
    var alertEl = main && main.querySelector('.alert');
    if (alertEl) {
      alertEl.innerHTML = '<strong>Supabase 연결됨</strong> — 저장하면 바로 모든 방문자에게 보입니다. (로그인: ' + escHtml(email) + ')';
    }
    if (problems.length && main) {
      var p = document.createElement('div');
      p.className = 'alert alert-warn';
      p.innerHTML = '<strong>확인이 필요합니다</strong><ul>' + problems.map(function (x) { return '<li>' + escHtml(x) + '</li>'; }).join('') + '</ul>';
      (alertEl || main.firstChild).insertAdjacentElement(alertEl ? 'afterend' : 'beforebegin', p);
    }
    var tabs = document.querySelector('.admin-tabs');
    if (tabs) {
      var out = document.createElement('button');
      out.type = 'button';
      out.className = 'admin-logout';
      out.textContent = '로그아웃';
      out.addEventListener('click', function () { sb.auth.signOut().then(function () { location.reload(); }); });
      tabs.appendChild(out);
    }
  }

  /*
   * 운영진 페이지 문지기: 관리자 로그인이 확인되어야만 내용이 보이고 코드가 실행됩니다.
   * (내용은 CSS 로 처음부터 숨겨 두고, 확인되면 body 에 admin-ok 를 붙여 보여줌)
   * 데이터 자체는 Supabase 보안 정책(RLS)이 관리자만 쓰고 신청서를 읽을 수 있게 막습니다.
   */
  function requireAdmin(cb) {
    window.Store.ready(function () {
      if (!REMOTE) return showGate('error', 'Supabase 연결 설정(prototype/js/common/config.js)이 비어 있어 운영진 페이지를 열 수 없습니다. 운영진 페이지는 관리자 로그인으로만 들어올 수 있습니다.');
      if (!sb) return showGate('error', problems[0]);
      checkAdmin().then(function (state) {
        if (state !== 'ok') {
          if (state === 'not-admin') {
            return sb.auth.getUser().then(function (u) { showGate(state, u.data && u.data.user && u.data.user.email); });
          }
          return showGate(state);
        }
        return Promise.all([loadApplications(), sb.auth.getUser()]).then(function (r) {
          document.body.classList.add('admin-ok');
          afterAdminLogin(r[1].data && r[1].data.user ? r[1].data.user.email : '');
          if (window.UI && UI.refreshAppCount) UI.refreshAppCount();
          run(cb);
        });
      });
    });
  }

  /* =====================================================================
   * 이 브라우저에 저장해 둔 데이터를 Supabase 로 옮기기 (한 번만)
   * ===================================================================== */
  var MIGRATED = 'dgleague_migrated';
  var MOVED = 'dgleague_moved_ids'; // 이미 옮긴 항목 (중간에 멈췄다가 다시 눌러도 두 번 올라가지 않게)
  function movedIds() { try { return JSON.parse(localStorage.getItem(MOVED)) || []; } catch (e) { return []; } }
  function markMoved(id) { var m = movedIds(); m.push(id); localStorage.setItem(MOVED, JSON.stringify(m)); }
  function leftovers() {
    if (!REMOTE || localStorage.getItem(MIGRATED)) return null;
    var d = load();
    var moved = movedIds();
    function real(x) { return !x.sample && moved.indexOf(x.id) < 0; }
    var r = { teams: d.teams.filter(real), notices: d.notices.filter(real), albums: d.albums.filter(real), applications: d.applications.filter(real) };
    return r.teams.length + r.notices.length + r.albums.length + r.applications.length ? r : null;
  }

  function importLocal(onStep) {
    var r = leftovers();
    if (!r) return Promise.resolve({ teams: 0, notices: 0, albums: 0, applications: 0 });
    var done = { teams: 0, notices: 0, albums: 0, applications: 0 };
    var step = onStep || function () {};
    var chain = Promise.resolve();
    r.teams.forEach(function (t) {
      chain = chain.then(function () {
        step('팀: ' + t.name);
        if (cache.teams.some(function (x) { return x.name === t.name; })) return; // 이미 있는 팀은 건너뜀
        return window.Store.saveTeam({ name: t.name, short_name: t.short_name, university: t.university, color_primary: t.color_primary,
          color_secondary: t.color_secondary, logo: t.logo, intro: t.intro, motto: t.motto, photo: t.photo }).then(function () { done.teams++; markMoved(t.id); });
      });
    });
    r.notices.forEach(function (n) {
      chain = chain.then(function () {
        step('공지: ' + n.title);
        return window.Store.saveNotice({ title: n.title, body: n.body, pinned: n.pinned, created_at: n.created_at }).then(function () { done.notices++; markMoved(n.id); });
      });
    });
    r.albums.forEach(function (a) {
      chain = chain.then(function () {
        step('앨범: ' + a.title + ' (사진 ' + a.photos.length + '장)');
        return window.Store.saveAlbum({ title: a.title, description: a.description, date: a.date, photos: a.photos, cover_id: a.cover_id }).then(function () { done.albums++; markMoved(a.id); });
      });
    });
    r.applications.forEach(function (a) {
      chain = chain.then(function () {
        step('신청서: ' + a.team_name);
        var row = { code: a.code, type: a.type, team_name: a.team_name, university: a.university, phone: a.phone, message: a.message || '' };
        return sb.from('applications').insert(row).then(function (x) {
          if (x.error) { if (x.error.code === '23505') { markMoved(a.id); return; } throw fail(x.error); } // 이미 옮긴 신청서
          done.applications++;
          var after = (a.status !== 'new' || a.memo) ? q(sb.from('applications').update({ status: a.status, memo: a.memo || '' }).eq('code', a.code)) : Promise.resolve();
          return after.then(function () { markMoved(a.id); });
        });
      });
    });
    return chain.then(function () {
      localStorage.setItem(MIGRATED, new Date().toISOString());
      return loadApplications();
    }).then(function () { return done; });
  }

  /* =====================================================================
   * Store: 모든 페이지가 쓰는 함수
   * ===================================================================== */
  function genCode() {
    var now = new Date();
    return String(now.getFullYear()).slice(2) + String(now.getMonth() + 1).padStart(2, '0') + String(now.getDate()).padStart(2, '0') +
      '-' + Math.random().toString(36).slice(2, 6).toUpperCase();
  }

  window.Store = {
    isRemote: function () { return REMOTE; },
    problems: function () { return problems.slice(); },
    ready: function (cb) { if (isReady) run(cb); else readyQueue.push(cb); },
    requireAdmin: requireAdmin,
    leftovers: leftovers,
    importLocal: importLocal,

    /* ---------- 팀 ---------- */
    getTeams: function () {
      return cache.teams.slice().sort(function (a, b) { return a.name.localeCompare(b.name, 'ko'); });
    },
    getTeam: function (id) {
      return cache.teams.find(function (t) { return t.id === id; }) || null;
    },
    saveTeam: function (team) {
      var dup = cache.teams.find(function (t) { return t.name === team.name && t.id !== team.id; });
      if (dup) return Promise.reject(new Error('같은 이름의 팀이 이미 등록되어 있습니다.'));
      if (!REMOTE) return local(function () { var saved = upsert(cache.teams, team); save(cache); return saved; });
      var old = team.id ? window.Store.getTeam(team.id) : null;
      return Promise.all([upload('team-logos', team.logo), upload('team-photos', team.photo)]).then(function (u) {
        var row = {
          name: team.name, short_name: team.short_name || null, university: team.university, logo_url: u[0],
          color_primary: team.color_primary, color_secondary: team.color_secondary,
          intro: team.intro || null, motto: team.motto || null, photo_url: u[1]
        };
        return q((team.id ? sb.from('teams').update(row).eq('id', team.id) : sb.from('teams').insert(row)).select().single());
      }).then(function (r) {
        var t = replace(cache.teams, toTeam(r));
        if (old) removeFiles([old.logo !== t.logo && old.logo, old.photo !== t.photo && old.photo]);
        return t;
      }).catch(function (err) { throw fail(err, { '23505': '같은 이름의 팀이 이미 등록되어 있습니다.' }); });
    },
    deleteTeam: function (id) {
      var used = cache.matches.some(function (m) { return m.home_id === id || m.away_id === id; });
      if (used) return Promise.reject(new Error('이 팀이 포함된 경기가 있어 삭제할 수 없습니다. 경기를 먼저 삭제하세요.'));
      if (!REMOTE) return local(function () { removeById(cache.teams, id); save(cache); });
      var old = window.Store.getTeam(id);
      return q(sb.from('teams').delete().eq('id', id)).then(function () {
        removeById(cache.teams, id);
        if (old) removeFiles([old.logo, old.photo]);
      }).catch(function (err) { throw fail(err, { '23503': '이 팀이 포함된 경기나 기록이 있어 삭제할 수 없습니다.' }); });
    },

    /* ---------- 경기 (날짜순) ---------- */
    // 방문자 화면용: 취소된 경기는 빼고
    getMatches: function () {
      return window.Store.getAllMatches().filter(function (m) { return m.status !== 'cancelled'; });
    },
    // 운영진 화면용: 취소된 경기 포함
    getAllMatches: function () {
      return cache.matches.slice().sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; });
    },
    getMatch: function (id) {
      return cache.matches.find(function (m) { return m.id === id; }) || null;
    },
    // 경기 저장: { id?, round, date(ISO), venue, home_id, away_id, home_score, away_score, status, cards: [{team_id, type: 'Y'|'R'}] }
    saveMatch: function (m) {
      if (m.home_id === m.away_id) return Promise.reject(new Error('홈팀과 원정팀이 같습니다.'));
      if (m.status === 'finished' && (m.home_score == null || m.away_score == null)) return Promise.reject(new Error('종료된 경기는 양 팀 점수를 입력해야 합니다.'));
      if (!REMOTE) return local(function () { var saved = upsert(cache.matches, m); save(cache); return saved; });
      if (!season.id) return Promise.reject(new Error('현재 시즌이 없습니다. 운영 홈에서 시즌을 먼저 시작하세요.'));
      var row = {
        round: m.round, kickoff_at: m.date, venue: m.venue || null, note: m.note || null,
        home_team_id: m.home_id, away_team_id: m.away_id,
        home_score: m.home_score, away_score: m.away_score, status: m.status
      };
      if (!m.id) row.season_id = season.id;
      var matchId;
      return q((m.id ? sb.from('matches').update(row).eq('id', m.id) : sb.from('matches').insert(row)).select('id').single())
        .then(function (r) {
          matchId = r.id;
          // 카드 기록은 지우고 다시 저장 (득점 기록 등 다른 기록은 그대로)
          return q(sb.from('match_events').delete().eq('match_id', matchId).in('type', ['yellow', 'red']));
        }).then(function () {
          var rows = (m.cards || []).map(function (c) { return { match_id: matchId, team_id: c.team_id, type: c.type === 'R' ? 'red' : 'yellow' }; });
          return rows.length ? q(sb.from('match_events').insert(rows)) : null;
        }).then(function () {
          return q(sb.from('matches').select('*, match_events(team_id, type)').eq('id', matchId).single());
        }).then(function (r) {
          return replace(cache.matches, toMatch(r));
        }).catch(function (err) { throw fail(err, { '23514': '입력한 값이 허용 범위를 벗어났습니다. (종료 경기는 점수 필수, 점수 0~99, 라운드 1~99)' }); });
    },
    deleteMatch: function (id) {
      if (!REMOTE) return local(function () { removeById(cache.matches, id); save(cache); });
      return q(sb.from('matches').delete().eq('id', id)).then(function () { removeById(cache.matches, id); })
        .catch(function (err) { throw fail(err); });
    },

    /* ---------- 시즌 ---------- */
    getSeason: function () { return { id: season.id, year: season.year }; },
    // 새 시즌 시작: 새 시즌을 현재 시즌으로 바꿈 (지난 시즌 경기는 데이터베이스에 그대로 보관)
    startSeason: function (year) {
      year = Number(year);
      if (!(year >= 2000 && year <= 2100)) return Promise.reject(new Error('연도를 정확히 입력하세요.'));
      if (!REMOTE) return Promise.reject(new Error('새 시즌 시작은 Supabase 연결 후에 쓸 수 있습니다.'));
      var oldId = season.id, target;
      return sb.from('seasons').select('id').eq('year', year).then(function (r) {
        if (r.error) throw r.error;
        if (r.data.length) return r.data[0];
        return q(sb.from('seasons').insert({ name: year + ' 시즌', year: year, is_current: false }).select('id').single());
      }).then(function (s) {
        target = s;
        if (oldId === target.id) return null;
        return oldId ? q(sb.from('seasons').update({ is_current: false }).eq('id', oldId)) : null;
      }).then(function () {
        return q(sb.from('seasons').update({ is_current: true }).eq('id', target.id));
      }).then(function () {
        season = { id: target.id, year: year };
        window.LEAGUE.season = String(year);
      }).catch(function (err) { throw fail(err); });
    },

    /* ---------- 공지 (고정 공지 먼저, 그다음 최신순) ---------- */
    getNotices: function () {
      return cache.notices.slice().sort(function (a, b) {
        if (!!b.pinned !== !!a.pinned) return b.pinned ? 1 : -1;
        return a.created_at < b.created_at ? 1 : -1;
      });
    },
    getNotice: function (id) {
      return cache.notices.find(function (n) { return n.id === id; }) || null;
    },
    saveNotice: function (notice) {
      if (!REMOTE) {
        return local(function () {
          if (notice.id) notice.updated_at = new Date().toISOString();
          var saved = upsert(cache.notices, notice);
          save(cache);
          return saved;
        });
      }
      var row = { title: notice.title, body: notice.body || '', is_pinned: !!notice.pinned };
      if (!notice.id && notice.created_at) row.published_at = notice.created_at; // 옮겨 온 공지는 원래 날짜 유지
      return q((notice.id ? sb.from('announcements').update(row).eq('id', notice.id) : sb.from('announcements').insert(row)).select().single())
        .then(function (r) { return replace(cache.notices, toNotice(r)); })
        .catch(function (err) { throw fail(err); });
    },
    deleteNotice: function (id) {
      if (!REMOTE) return local(function () { removeById(cache.notices, id); save(cache); });
      return q(sb.from('announcements').delete().eq('id', id)).then(function () { removeById(cache.notices, id); })
        .catch(function (err) { throw fail(err); });
    },

    /* ---------- 앨범 (최신 날짜순) ---------- */
    getAlbums: function () {
      return cache.albums.filter(function (a) { return a.photos && a.photos.length; }).sort(function (a, b) {
        return a.date < b.date ? 1 : a.date > b.date ? -1 : (a.created_at < b.created_at ? 1 : -1);
      });
    },
    getAlbum: function (id) {
      return cache.albums.find(function (a) { return a.id === id; }) || null;
    },
    saveAlbum: function (album) {
      if (!REMOTE) {
        return local(function () {
          (album.photos || []).forEach(function (p) { if (!p.id) p.id = uid(); });
          if (album.photos && album.photos.length && !album.photos.some(function (p) { return p.id === album.cover_id; })) {
            album.cover_id = album.photos[0].id;
          }
          var saved = upsert(cache.albums, album);
          save(cache);
          return saved;
        });
      }
      var old = album.id ? window.Store.getAlbum(album.id) : null;
      var photos = (album.photos || []).map(function (p) {
        return { id: isUuid(p.id) ? p.id : newId(), oldId: p.id, src: p.src, caption: p.caption || '' };
      });
      var cover = photos.find(function (p) { return p.oldId === album.cover_id; }) || photos[0];
      var albumId;
      return eachLimit(photos, 3, function (p) {
        return upload('album-photos', p.src).then(function (url) { p.url = url; });
      }).then(function () {
        var row = { title: album.title, description: album.description || '', taken_on: dateOnly(album.date), cover_photo_id: cover ? cover.id : null };
        return q((album.id ? sb.from('albums').update(row).eq('id', album.id) : sb.from('albums').insert(row)).select().single());
      }).then(function (a) {
        albumId = a.id;
        var rows = photos.map(function (p, i) { return { id: p.id, album_id: a.id, url: p.url, caption: p.caption, sort: i }; });
        return rows.length ? q(sb.from('album_photos').upsert(rows)) : null;
      }).then(function () {
        var keep = photos.map(function (p) { return p.id; });
        var gone = old ? old.photos.filter(function (p) { return keep.indexOf(p.id) < 0; }) : [];
        if (!gone.length) return null;
        return q(sb.from('album_photos').delete().in('id', gone.map(function (p) { return p.id; })))
          .then(function () { removeFiles(gone.map(function (p) { return p.src; })); });
      }).then(function () {
        return q(sb.from('albums').select('*, album_photos(*)').eq('id', albumId).single());
      }).then(function (r) {
        return replace(cache.albums, toAlbum(r));
      }).catch(function (err) { throw fail(err); });
    },
    deleteAlbum: function (id) {
      if (!REMOTE) return local(function () { removeById(cache.albums, id); save(cache); });
      var old = window.Store.getAlbum(id);
      return q(sb.from('albums').delete().eq('id', id)).then(function () {
        removeById(cache.albums, id);
        if (old) removeFiles(old.photos.map(function (p) { return p.src; }));
      }).catch(function (err) { throw fail(err); });
    },

    /* ---------- 문의·참가신청 (최신순, 운영진만 볼 수 있음) ---------- */
    getApplications: function () {
      return cache.applications.slice().sort(function (a, b) { return a.created_at < b.created_at ? 1 : -1; });
    },
    getApplication: function (id) {
      return cache.applications.find(function (a) { return a.id === id; }) || null;
    },
    // 방문자가 보내는 신청서 (접수번호를 붙여서 저장)
    submitApplication: function (app) {
      var code = genCode();
      if (!REMOTE) {
        return local(function () {
          app.status = 'new';
          app.memo = '';
          app.code = code;
          var saved = upsert(cache.applications, app);
          save(cache);
          return saved;
        });
      }
      var row = { code: code, type: app.type, team_name: app.team_name, university: app.university, phone: app.phone, message: app.message || '' };
      return q(sb.from('applications').insert(row)).then(function () {
        return Object.assign({}, app, row, { status: 'new', memo: '', created_at: new Date().toISOString() });
      }).catch(function (err) { throw fail(err); });
    },
    // 운영진이 상태·메모 변경 (화면은 바로 바뀌고, 저장은 뒤에서)
    updateApplication: function (id, changes) {
      var a = window.Store.getApplication(id);
      if (!a) return Promise.resolve(null);
      Object.assign(a, changes, { updated_at: new Date().toISOString() });
      if (!REMOTE) return local(function () { save(cache); return a; });
      return q(sb.from('applications').update(changes).eq('id', id)).then(function () { return a; })
        .catch(function (err) { throw fail(err); });
    },
    deleteApplication: function (id) {
      removeById(cache.applications, id);
      if (!REMOTE) return local(function () { save(cache); });
      return q(sb.from('applications').delete().eq('id', id)).catch(function (err) { throw fail(err); });
    },

    /* ---------- 이 브라우저 저장 공간 사용량 (MB, Supabase 연결 시 0) ---------- */
    usageMB: function () {
      if (REMOTE) return 0;
      return ((localStorage.getItem(KEY) || '').length * 2) / 1024 / 1024;
    },

    /* ---------- 샘플 데이터 (Supabase 미연결일 때 디자인 미리보기용) ---------- */
    hasSample: function () {
      return cache.teams.some(function (x) { return x.sample; }) || cache.albums.some(function (x) { return x.sample; });
    },
    sampleComplete: function () {
      var d = cache;
      return d.teams.some(function (x) { return x.sample && x.photo; }) && d.albums.some(function (x) { return x.sample; }) && d.applications.some(function (x) { return x.sample; });
    },
    // 빠진 샘플만 채워 넣음 (이전에 팀 샘플만 넣었다면 앨범 샘플만 추가)
    loadSample: function () {
      if (REMOTE) return;
      var d = cache;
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
      if (REMOTE) return;
      var d = cache;
      function real(x) { return !x.sample; }
      d.teams = d.teams.filter(real);
      d.matches = d.matches.filter(real);
      d.notices = d.notices.filter(real);
      d.albums = d.albums.filter(real);
      d.applications = d.applications.filter(real);
      save(d);
    }
  };

  /* =====================================================================
   * 시작
   * ===================================================================== */
  if (REMOTE) {
    if (sb) fetchAll().then(fireReady, fireReady);
    else fireReady();
  } else {
    // Supabase 미연결 + 처음 방문(저장된 데이터 없음) → 샘플 데이터로 모든 디자인이 보이게
    try {
      if (localStorage.getItem(KEY) === null) window.Store.loadSample();
    } catch (err) { /* 저장소를 쓸 수 없는 환경이면 빈 화면으로 둠 */ }
    fireReady();
  }
})();
