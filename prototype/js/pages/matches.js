/* 일정·결과 페이지: 팀 로고 필터 + 월별 경기 목록 */
Store.ready(function () {
  var esc = UI.esc, badge = UI.badge;
  var teams = Store.getTeams();
  var matches = Store.getMatches();
  var teamById = {};
  teams.forEach(function (t) { teamById[t.id] = t; });
  var table = Standings.compute(teams, matches);
  var rowById = {};
  table.forEach(function (r) { rowById[r.team.id] = r; });

  var WEEK = ['일', '월', '화', '수', '목', '금', '토'];
  function pad2(n) { return String(n).padStart(2, '0'); }
  function ym(d) { return d.getFullYear() * 12 + d.getMonth(); }   // 월 번호 (비교용)
  function ymFromKey(s) { var p = /^(\d{4})-(\d{2})$/.exec(s || ''); return p ? Number(p[1]) * 12 + Number(p[2]) - 1 : null; }
  function ymKey(n) { return Math.floor(n / 12) + '-' + pad2(n % 12 + 1); }
  function tname(id) { var t = teamById[id]; return t ? t.name : '미정'; }

  /* ---------- 상태 (URL 에 저장: ?team=...&month=2027-03) ---------- */
  var params = new URLSearchParams(location.search);
  var state = {
    team: teamById[params.get('team')] ? params.get('team') : '',
    month: ymFromKey(params.get('month'))
  };
  if (state.month == null) state.month = defaultMonth();

  // 이번 달에 경기가 있으면 이번 달, 없으면 가장 가까운 다음 경기 달, 그것도 없으면 마지막 경기 달
  function defaultMonth() {
    var now = ym(new Date());
    var list = filtered();
    if (!list.length || list.some(function (m) { return ym(new Date(m.date)) === now; })) return now;
    var next = list.find(function (m) { return ym(new Date(m.date)) > now; });
    return ym(new Date((next || list[list.length - 1]).date));
  }

  function filtered() {
    if (!state.team) return matches;
    return matches.filter(function (m) { return m.home_id === state.team || m.away_id === state.team; });
  }

  function syncUrl() {
    var p = new URLSearchParams();
    if (state.team) p.set('team', state.team);
    p.set('month', ymKey(state.month));
    history.replaceState(null, '', '?' + p.toString());
  }

  /* ---------- 1. 팀 로고 필터 ---------- */
  var filterEl = document.getElementById('team-filter');

  function renderFilter() {
    if (!teams.length) {
      filterEl.innerHTML = '<p class="tf-empty">참가팀이 등록되면 팀별 일정을 볼 수 있습니다.</p>';
      return;
    }
    var all = '<button type="button" class="tf-item tf-all" role="tab" data-team="">' +
      '<span class="tf-logo">' + UI.emblem(40) + '</span><span class="tf-name">팀 전체</span></button>';
    filterEl.innerHTML = all + teams.map(function (t) {
      return '<button type="button" class="tf-item" role="tab" data-team="' + esc(t.id) + '" title="' + esc(t.name + (t.university ? ' · ' + t.university : '')) + '">' +
        '<span class="tf-logo">' + badge(t, 52) + '</span><span class="tf-name">' + esc(t.name) + '</span></button>';
    }).join('');
    filterEl.addEventListener('click', function (e) {
      var btn = e.target.closest('.tf-item');
      if (!btn) return;
      state.team = btn.getAttribute('data-team');
      // 팀을 바꿨는데 지금 달에 그 팀 경기가 없으면, 그 팀 경기가 있는 가까운 달로 이동
      var list = filtered();
      if (list.length && !list.some(function (m) { return ym(new Date(m.date)) === state.month; })) {
        state.month = defaultMonth();
      }
      render();
    });
  }

  function markFilter() {
    filterEl.querySelectorAll('.tf-item').forEach(function (b) {
      var on = b.getAttribute('data-team') === state.team;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
  }

  /* ---------- 2. 월 이동 ---------- */
  document.querySelectorAll('.mx-arrow').forEach(function (b) {
    b.addEventListener('click', function () {
      state.month += Number(b.getAttribute('data-dir'));
      render();
    });
  });
  document.getElementById('mx-today').addEventListener('click', function () {
    state.month = ym(new Date());
    render();
  });

  /* ---------- 3. 경기 목록 ---------- */
  var listEl = document.getElementById('mx-list');

  function resultFor(m, teamId) {
    if (m.status !== 'finished' || !teamId) return '';
    var mine = m.home_id === teamId ? Number(m.home_score) : Number(m.away_score);
    var other = m.home_id === teamId ? Number(m.away_score) : Number(m.home_score);
    var r = mine > other ? ['W', '승'] : mine < other ? ['L', '패'] : ['D', '무'];
    return '<span class="mx-res res-' + r[0] + '">' + r[1] + '</span>';
  }

  function matchRow(m) {
    var done = m.status === 'finished';
    var hs = Number(m.home_score), as = Number(m.away_score);
    var center, state_;
    if (done) {
      center = '<span class="mx-score"><b class="' + (hs < as ? 'is-lose' : '') + '">' + esc(m.home_score) + '</b><i>:</i><b class="' + (as < hs ? 'is-lose' : '') + '">' + esc(m.away_score) + '</b></span>';
      state_ = '<span class="mx-st st-done">경기 종료</span>';
    } else if (m.status === 'postponed') {
      center = '<span class="mx-vs">VS</span>';
      state_ = '<span class="mx-st st-pp">연기</span>';
    } else {
      center = '<span class="mx-vs">VS</span>';
      state_ = '<span class="mx-st st-up">경기 예정</span>';
    }
    function side(id, cls) {
      var mine = state.team && id === state.team ? ' is-mine' : '';
      return '<div class="mx-team ' + cls + mine + '">' + badge(teamById[id], 40) + '<strong>' + esc(tname(id)) + '</strong></div>';
    }
    return '<div class="mx-row' + (m.status === 'postponed' ? ' is-pp' : '') + '">' +
      '<div class="mx-time num">' + UI.formatTime(m.date) + '</div>' +
      '<div class="mx-match">' +
        side(m.home_id, 'home') +
        '<div class="mx-center">' + center + state_ + '</div>' +
        side(m.away_id, 'away') +
      '</div>' +
      '<div class="mx-venue">' + esc(m.venue || '장소 미정') + '</div>' +
      '<div class="mx-extra">' + resultFor(m, state.team) + '<span class="mx-round">' + esc(m.round) + 'R</span></div>' +
    '</div>';
  }

  function renderList() {
    var list = filtered().filter(function (m) { return ym(new Date(m.date)) === state.month; });
    if (!matches.length) {
      listEl.innerHTML = '<p class="empty">경기 일정이 등록되면 이곳에 표시됩니다.</p>';
      return;
    }
    if (!list.length) {
      listEl.innerHTML = '<p class="empty">' + (state.team ? esc(tname(state.team)) + '의 ' : '') +
        (state.month % 12 + 1) + '월 경기가 없습니다.</p>';
      return;
    }
    // 날짜별로 묶기
    var groups = [], last = null;
    list.forEach(function (m) {
      var key = new Date(m.date).toDateString();
      if (key !== last) { groups.push({ date: new Date(m.date), items: [] }); last = key; }
      groups[groups.length - 1].items.push(m);
    });
    var todayKey = new Date().toDateString();
    listEl.innerHTML =
      '<div class="mx-head" aria-hidden="true"><span>날짜</span><span>시간</span><span>경기</span><span>장소</span><span></span></div>' +
      groups.map(function (g) {
        var d = g.date, dow = d.getDay();
        return '<section class="mx-day' + (d.toDateString() === todayKey ? ' is-today' : '') + '">' +
          '<div class="mx-date">' +
            '<strong class="num">' + pad2(d.getMonth() + 1) + '.' + pad2(d.getDate()) + '</strong>' +
            '<span class="' + (dow === 0 ? 'sun' : dow === 6 ? 'sat' : '') + '">' + WEEK[dow] + '요일</span>' +
          '</div>' +
          '<div class="mx-rows">' + g.items.map(matchRow).join('') + '</div>' +
        '</section>';
      }).join('');
  }

  function renderSummary() {
    var y = Math.floor(state.month / 12), mo = state.month % 12 + 1;
    document.getElementById('mx-title').innerHTML = '<span class="num">' + y + '</span>년 <span class="num">' + mo + '</span>월';
    var el = document.getElementById('mx-summary');
    if (!state.team) {
      el.innerHTML = '전체 <b>' + matches.length + '</b>경기';
      return;
    }
    var r = rowById[state.team];
    el.innerHTML = badge(teamById[state.team], 22) + '<strong>' + esc(tname(state.team)) + '</strong>' +
      '<span>' + (r ? r.rank + '위 · ' + r.w + '승 ' + r.d + '무 ' + r.l + '패 · 승점 <b>' + r.pts + '</b>' : '') + '</span>';
  }

  function render() {
    syncUrl();
    markFilter();
    renderSummary();
    renderList();
  }

  renderFilter();
  render();

  // 선택된 팀 로고가 화면 밖이면 보이도록 스크롤
  var activeBtn = filterEl.querySelector('.tf-item.is-active');
  if (activeBtn && activeBtn.scrollIntoView) activeBtn.scrollIntoView({ block: 'nearest', inline: 'center' });
});
