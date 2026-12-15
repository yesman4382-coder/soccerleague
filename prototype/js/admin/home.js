/* 운영진: 운영 홈 — 지금 할 일, 다가오는 경기, 관리 메뉴, 시즌 */
Store.requireAdmin(function () {
  var esc = UI.esc;
  var now = new Date();
  var season = Store.getSeason();
  var teams = Store.getTeams();
  var matches = Store.getAllMatches();
  var apps = Store.getApplications();
  var notices = Store.getNotices();
  var albums = Store.getAlbums();
  var WEEK = ['일', '월', '화', '수', '목', '금', '토'];

  document.getElementById('ops-date').textContent = season.year + ' 시즌 · ' +
    (now.getMonth() + 1) + '월 ' + now.getDate() + '일 (' + WEEK[now.getDay()] + ')';

  function teamName(id) { var t = Store.getTeam(id); return t ? t.name : '(삭제된 팀)'; }
  function vs(m) { return esc(teamName(m.home_id)) + ' vs ' + esc(teamName(m.away_id)); }

  /* ---------- 지금 할 일 ---------- */
  var todo = [];
  function add(level, title, desc, href, action) { todo.push({ level: level, title: title, desc: desc, href: href, action: action }); }

  if (teams.length < 2) {
    add('high', '참가팀을 등록하세요', '경기를 만들려면 팀이 2팀 이상 있어야 합니다. 지금 ' + teams.length + '팀.', 'admin-teams.html', '팀 등록');
  }
  matches.filter(function (m) { return m.status === 'scheduled' && new Date(m.date) < now; }).forEach(function (m) {
    add('high', '결과 입력: ' + vs(m), m.round + '라운드 · ' + UI.formatDate(m.date, true) + ' 경기가 끝났지만 결과가 없습니다.',
      'admin-matches.html?result=' + encodeURIComponent(m.id), '결과 입력');
  });
  var fresh = apps.filter(function (a) { return a.status === 'new'; });
  if (fresh.length) {
    add('high', '새 신청서 ' + fresh.length + '건', fresh.slice(0, 3).map(function (a) { return esc(a.team_name); }).join(', ') + (fresh.length > 3 ? ' 외' : '') + ' — 확인 후 상태를 바꿔 주세요.',
      'admin-applications.html', '신청 확인');
  }
  var review = apps.filter(function (a) { return a.status === 'review'; });
  if (review.length) add('mid', '확인 중인 신청서 ' + review.length + '건', '처리가 끝나면 "처리 완료"나 "반려"로 바꿔 주세요.', 'admin-applications.html', '신청 관리');
  matches.filter(function (m) { return m.status === 'postponed'; }).forEach(function (m) {
    add('mid', '연기된 경기: ' + vs(m), '새 날짜가 정해지면 날짜를 고치고 상태를 "예정"으로 바꿔 주세요.', 'admin-matches.html?edit=' + encodeURIComponent(m.id), '일정 수정');
  });
  if (teams.length >= 2 && !matches.some(function (m) { return m.status === 'scheduled' && new Date(m.date) >= now; })) {
    add('mid', '다음 경기 일정이 없습니다', '방문자가 볼 수 있도록 다음 라운드 일정을 등록하세요.', 'admin-matches.html', '일정 등록');
  }
  teams.forEach(function (t) {
    var miss = [];
    if (!t.logo) miss.push('로고');
    if (!t.photo) miss.push('단체 사진');
    if (!t.motto) miss.push('각오');
    if (miss.length) add('low', '팀 정보 채우기: ' + esc(t.name), miss.join(' · ') + ' 이(가) 비어 있습니다.', 'admin-teams.html?edit=' + encodeURIComponent(t.id), '팀 수정');
  });

  var ORDER = { high: 0, mid: 1, low: 2 };
  todo.sort(function (a, b) { return ORDER[a.level] - ORDER[b.level]; });
  document.getElementById('todo-count').textContent = todo.length ? todo.length + '건' : '';
  document.getElementById('todo-list').innerHTML = todo.length
    ? todo.map(function (t) {
        return '<li class="ops-item lv-' + t.level + '"><div><strong>' + t.title + '</strong><small>' + t.desc + '</small></div>' +
          '<a class="btn btn-line" href="' + t.href + '">' + t.action + '</a></li>';
      }).join('')
    : '<li class="ops-done"><strong>밀린 일이 없습니다</strong><small>결과 입력, 신청서 확인, 팀 정보가 모두 정리되어 있습니다.</small></li>';

  /* ---------- 다가오는 경기 ---------- */
  var next = matches.filter(function (m) { return (m.status === 'scheduled' || m.status === 'postponed') && new Date(m.date) >= now; }).slice(0, 6);
  document.getElementById('upcoming').innerHTML = next.length
    ? '<ul class="admin-list">' + next.map(function (m) {
        return '<li><div class="info"><strong>' + vs(m) + (m.status === 'postponed' ? ' <span class="ma-tag st-postponed">연기</span>' : '') + '</strong>' +
          '<small>' + m.round + 'R · ' + UI.formatDate(m.date, true) + (m.venue ? ' · ' + esc(m.venue) : '') + '</small></div>' +
          '<div class="actions"><a class="btn-text" href="admin-matches.html?edit=' + encodeURIComponent(m.id) + '">수정</a></div></li>';
      }).join('') + '</ul>'
    : '<p class="empty">예정된 경기가 없습니다.</p>';

  /* ---------- 관리 메뉴 ---------- */
  var finished = matches.filter(function (m) { return m.status === 'finished'; }).length;
  var menu = [
    ['admin-matches.html', '경기 관리', matches.length + '경기', '종료 ' + finished + ' · 남은 경기 ' + (matches.length - finished), '일정 등록, 결과·경고·퇴장 입력, 연기·취소'],
    ['admin-teams.html', '팀 관리', teams.length + '팀', '', '팀 추가·수정·삭제, 로고·단체 사진·각오'],
    ['admin-applications.html', '신청 관리', apps.length + '건', fresh.length ? '새 신청 ' + fresh.length : '새 신청 없음', '참가신청·문의 확인, 상태·메모, 참가팀으로 등록'],
    ['admin-notices.html', '공지 관리', notices.length + '건', '', '공지 쓰기·수정·삭제, 중요 공지 고정'],
    ['admin-album.html', '앨범 관리', albums.length + '개', '', '경기 사진 올리기, 대표 사진·순서·설명']
  ];
  document.getElementById('ops-menu').innerHTML = menu.map(function (m) {
    return '<a class="ops-tile" href="' + m[0] + '"><span class="ops-tile-top"><strong>' + m[1] + '</strong><b class="num">' + m[2] + '</b></span>' +
      (m[3] ? '<em>' + esc(m[3]) + '</em>' : '') + '<small>' + m[4] + '</small></a>';
  }).join('');

  /* ---------- 시즌 ---------- */
  var sform = document.getElementById('season-form'), serr = document.getElementById('season-error');
  document.getElementById('season-now').textContent = season.year;
  sform.elements.year.value = season.year + 1;
  sform.addEventListener('submit', function (e) {
    e.preventDefault();
    var y = Number(sform.elements.year.value);
    serr.textContent = '';
    if (!(y >= 2000 && y <= 2100)) { serr.textContent = '연도를 정확히 입력하세요.'; return; }
    if (y === season.year) { serr.textContent = '이미 ' + y + ' 시즌입니다.'; return; }
    if (!confirm(y + ' 시즌을 시작할까요?\n\n· 일정·결과·순위가 ' + y + ' 시즌 기준으로 바뀝니다 (지금은 비어 있게 됩니다).\n· ' + season.year + ' 시즌 경기 기록은 지워지지 않고 보관됩니다.\n· 팀·공지·앨범·신청서는 그대로입니다.')) return;
    var btn = sform.querySelector('button');
    btn.disabled = true;
    Store.startSeason(y).then(function () {
      alert(y + ' 시즌을 시작했습니다.');
      location.reload();
    }, function (err) { btn.disabled = false; serr.textContent = err.message; });
  });
});
