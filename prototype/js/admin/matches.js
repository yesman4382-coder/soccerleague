/* 운영진: 경기 일정 등록, 결과·카드 입력, 수정·삭제 */
Store.requireAdmin(function () {
  var esc = UI.esc;
  var form = document.getElementById('match-form');
  var errorEl = document.getElementById('form-error');
  var listEl = document.getElementById('admin-match-list');
  var filterEl = document.getElementById('match-filter');
  var STATUS_LABEL = { scheduled: '예정', finished: '종료', postponed: '연기', cancelled: '취소' };
  var view = 'todo';

  function field(n) { return form.elements[n]; }
  function pad(n) { return String(n).padStart(2, '0'); }
  function localDate(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function localTime(d) { return pad(d.getHours()) + ':' + pad(d.getMinutes()); }
  function num(v) { return v === '' || v == null ? null : Number(v); }
  function teamName(id) { var t = Store.getTeam(id); return t ? t.name : '(삭제된 팀)'; }
  // 결과를 넣어야 하는 경기: 시작 시간이 지났는데 아직 '예정'
  function needsResult(m) { return m.status === 'scheduled' && new Date(m.date) < new Date(); }

  /* ---------- 폼 ---------- */
  function fillTeams() {
    var teams = Store.getTeams();
    var opts = '<option value="">팀 선택</option>' + teams.map(function (t) {
      return '<option value="' + esc(t.id) + '">' + esc(t.name) + ' · ' + esc(t.university) + '</option>';
    }).join('');
    field('home_id').innerHTML = opts;
    field('away_id').innerHTML = opts;
    // 예전에 쓴 경기장을 자동 완성 목록으로
    var venues = {};
    Store.getAllMatches().forEach(function (m) { if (m.venue) venues[m.venue] = 1; });
    document.getElementById('venue-list').innerHTML = Object.keys(venues).map(function (v) { return '<option value="' + esc(v) + '">'; }).join('');
  }

  function syncStatus() {
    var fin = field('status').value === 'finished';
    form.classList.toggle('is-finished', fin);
    field('home_score').disabled = field('away_score').disabled = !fin;
  }

  function resetForm(keep) {
    var last = Store.getAllMatches().slice(-1)[0];
    form.reset();
    field('id').value = '';
    // 연속 입력이 편하도록 마지막 경기의 라운드·경기장·날짜를 이어서 채움
    if (keep && last) {
      field('round').value = last.round;
      field('venue').value = last.venue || '';
      field('date').value = localDate(new Date(last.date));
    } else {
      field('date').value = localDate(new Date());
    }
    errorEl.textContent = '';
    document.getElementById('form-title').textContent = '새 경기 등록';
    document.getElementById('submit-btn').textContent = '등록하기';
    document.getElementById('cancel-btn').hidden = true;
    syncStatus();
  }

  function editMatch(id, forResult) {
    var m = Store.getMatch(id);
    if (!m) return;
    var d = new Date(m.date);
    field('id').value = m.id;
    field('round').value = m.round;
    field('status').value = forResult && m.status !== 'finished' ? 'finished' : m.status;
    field('date').value = localDate(d);
    field('time').value = localTime(d);
    field('venue').value = m.venue || '';
    field('note').value = m.note || '';
    field('home_id').value = m.home_id;
    field('away_id').value = m.away_id;
    field('home_score').value = m.home_score == null ? '' : m.home_score;
    field('away_score').value = m.away_score == null ? '' : m.away_score;
    ['home', 'away'].forEach(function (side) {
      var tid = m[side + '_id'];
      var cards = (m.cards || []).filter(function (c) { return c.team_id === tid; });
      field(side + '_y').value = cards.filter(function (c) { return c.type === 'Y'; }).length;
      field(side + '_r').value = cards.filter(function (c) { return c.type === 'R'; }).length;
    });
    errorEl.textContent = '';
    document.getElementById('form-title').textContent = forResult ? '결과 입력' : '경기 수정';
    document.getElementById('submit-btn').textContent = '저장';
    document.getElementById('cancel-btn').hidden = false;
    syncStatus();
    form.scrollIntoView({ behavior: 'smooth', block: 'start' });
    if (forResult) setTimeout(function () { field('home_score').focus(); }, 300);
  }

  field('status').addEventListener('change', syncStatus);
  document.getElementById('cancel-btn').addEventListener('click', function () { resetForm(false); });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var f = function (m, n) { errorEl.textContent = m; if (n) field(n).focus(); };
    var round = num(field('round').value);
    var status = field('status').value;
    if (!round || round < 1 || round > 99) return f('라운드를 1~99 사이로 입력하세요.', 'round');
    if (!field('date').value) return f('날짜를 선택하세요.', 'date');
    if (!field('time').value) return f('시작 시간을 입력하세요.', 'time');
    var home = field('home_id').value, away = field('away_id').value;
    if (!home) return f('홈팀을 선택하세요.', 'home_id');
    if (!away) return f('원정팀을 선택하세요.', 'away_id');
    if (home === away) return f('홈팀과 원정팀이 같습니다.', 'away_id');
    var hs = num(field('home_score').value), as = num(field('away_score').value);
    if (status === 'finished') {
      if (hs == null || as == null) return f('종료된 경기는 양 팀 점수를 입력하세요.', hs == null ? 'home_score' : 'away_score');
      if (hs < 0 || hs > 99 || as < 0 || as > 99) return f('점수는 0~99 사이로 입력하세요.', 'home_score');
    } else {
      hs = as = null; // 끝나지 않은 경기는 점수를 저장하지 않음
    }
    var cards = [];
    [['home', home], ['away', away]].forEach(function (p) {
      var y = Math.max(0, num(field(p[0] + '_y').value) || 0), r = Math.max(0, num(field(p[0] + '_r').value) || 0);
      for (var i = 0; i < y; i++) cards.push({ team_id: p[1], type: 'Y' });
      for (var k = 0; k < r; k++) cards.push({ team_id: p[1], type: 'R' });
    });
    var match = {
      round: round, status: status,
      date: new Date(field('date').value + 'T' + field('time').value + ':00').toISOString(),
      venue: field('venue').value.trim(), note: field('note').value.trim(),
      home_id: home, away_id: away, home_score: hs, away_score: as, cards: cards
    };
    var id = field('id').value;
    if (id) match.id = id;
    var btn = document.getElementById('submit-btn'), label = btn.textContent;
    btn.disabled = true;
    btn.textContent = '저장 중…';
    errorEl.textContent = '';
    Store.saveMatch(match).then(function () {
      btn.disabled = false;
      resetForm(!id); // 새로 등록했다면 같은 라운드로 이어서 입력
      fillTeams();
      renderList();
    }, function (err) {
      btn.disabled = false;
      btn.textContent = label;
      errorEl.textContent = err.message;
    });
  });

  /* ---------- 목록 ---------- */
  function renderFilter(all) {
    var todo = all.filter(needsResult).length;
    var list = [['todo', '결과 입력 필요', todo], ['scheduled', '예정', null], ['finished', '종료', null], ['all', '전체', all.length]];
    filterEl.innerHTML = list.map(function (x) {
      return '<button type="button" data-v="' + x[0] + '" class="' + (view === x[0] ? 'is-on' : '') + '">' + x[1] +
        (x[2] != null ? ' <span class="num">' + x[2] + '</span>' : '') + '</button>';
    }).join('');
  }

  function renderList() {
    var all = Store.getAllMatches();
    if (view === 'todo' && !all.some(needsResult)) view = 'all';
    renderFilter(all);
    document.getElementById('match-count').textContent = all.length + '경기';
    var shown = all.filter(function (m) {
      if (view === 'todo') return needsResult(m);
      if (view === 'scheduled') return m.status === 'scheduled' || m.status === 'postponed';
      if (view === 'finished') return m.status === 'finished';
      return true;
    });
    if (view === 'finished' || view === 'all') shown = shown.slice().reverse(); // 최근 경기가 위로
    if (!Store.getTeams().length) {
      listEl.innerHTML = '<p class="empty">먼저 <a href="admin-teams.html">팀 관리</a>에서 참가팀을 2팀 이상 등록하세요.</p>';
      return;
    }
    if (!shown.length) {
      listEl.innerHTML = '<p class="empty">' + (all.length ? '이 조건에 맞는 경기가 없습니다.' : '아직 등록된 경기가 없습니다. 왼쪽에서 첫 경기를 등록하세요.') + '</p>';
      return;
    }
    listEl.innerHTML = '<ul class="admin-list ma-list">' + shown.map(function (m) {
      var fin = m.status === 'finished';
      var score = fin ? '<b class="num">' + m.home_score + ' : ' + m.away_score + '</b>' : '<span class="ma-vs">vs</span>';
      var y = (m.cards || []).filter(function (c) { return c.type === 'Y'; }).length, r = (m.cards || []).length - y;
      var tag = needsResult(m) ? '<span class="ma-tag is-todo">결과 입력 필요</span>'
        : '<span class="ma-tag st-' + m.status + '">' + STATUS_LABEL[m.status] + '</span>';
      return '<li class="' + (m.status === 'cancelled' ? 'is-cancelled' : '') + '">' +
        '<div class="info">' +
          '<small>' + m.round + 'R · ' + UI.formatDate(m.date, true) + (m.venue ? ' · ' + esc(m.venue) : '') + '</small>' +
          '<strong>' + esc(teamName(m.home_id)) + ' ' + score + ' ' + esc(teamName(m.away_id)) + '</strong>' +
          '<small>' + tag + (y || r ? ' <span class="ma-cards">경고 ' + y + ' · 퇴장 ' + r + '</span>' : '') + '</small>' +
        '</div>' +
        '<div class="actions">' +
          (fin ? '' : '<button type="button" class="btn-text accent" data-result="' + esc(m.id) + '">결과 입력</button>') +
          '<button type="button" class="btn-text" data-edit="' + esc(m.id) + '">수정</button>' +
          '<button type="button" class="btn-text danger" data-del="' + esc(m.id) + '">삭제</button>' +
        '</div></li>';
    }).join('') + '</ul>';
  }

  filterEl.addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (!b) return;
    view = b.getAttribute('data-v');
    renderList();
  });

  listEl.addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (!b) return;
    var res = b.getAttribute('data-result'), ed = b.getAttribute('data-edit'), del = b.getAttribute('data-del');
    if (res) editMatch(res, true);
    if (ed) editMatch(ed, false);
    if (del) {
      var m = Store.getMatch(del);
      if (!m || !confirm(m.round + '라운드 ' + teamName(m.home_id) + ' vs ' + teamName(m.away_id) + ' 경기를 삭제할까요?\n카드 기록도 함께 지워지고, 순위가 다시 계산됩니다.')) return;
      Store.deleteMatch(del).then(function () {
        if (field('id').value === del) resetForm(false);
        renderList();
      }, function (err) { alert(err.message); });
    }
  });

  fillTeams();
  resetForm(false);
  renderList();

  // 운영 홈에서 [결과 입력]/[수정]을 누르고 온 경우
  var qs = new URLSearchParams(location.search);
  if (qs.get('result')) editMatch(qs.get('result'), true);
  else if (qs.get('edit')) editMatch(qs.get('edit'), false);
});
