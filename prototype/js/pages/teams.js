/* 참가팀 페이지: 왼쪽 로고·팀명·학교, 오른쪽 팀 단체 사진, 그 아래 각오 */
Store.ready(function () {
  var esc = UI.esc, badge = UI.badge;
  var teams = Store.getTeams();
  var matches = Store.getMatches();
  var rows = {};
  Standings.compute(teams, matches).forEach(function (r) { rows[r.team.id] = r; });

  var picker = document.getElementById('team-picker');
  var profile = document.getElementById('team-profile');

  if (!teams.length) {
    document.querySelector('.team-filter').hidden = true;
    profile.innerHTML = '<p class="empty">참가팀이 등록되면 이곳에서 팀을 소개합니다.</p>';
    return;
  }

  var want = new URLSearchParams(location.search).get('team');
  var at = Math.max(0, teams.findIndex(function (t) { return t.id === want; }));

  picker.innerHTML = teams.map(function (t, i) {
    return '<button type="button" class="tf-item" role="tab" data-i="' + i + '" title="' + esc(t.name + (t.university ? ' · ' + t.university : '')) + '">' +
      '<span class="tf-logo">' + badge(t, 52) + '</span><span class="tf-name">' + esc(t.name) + '</span></button>';
  }).join('');
  picker.addEventListener('click', function (e) {
    var b = e.target.closest('.tf-item');
    if (b) show(Number(b.getAttribute('data-i')));
  });

  function nextMatch(t) {
    var now = new Date();
    return matches.find(function (m) {
      return m.status === 'scheduled' && new Date(m.date) >= now && (m.home_id === t.id || m.away_id === t.id);
    });
  }

  function render(t) {
    var r = rows[t.id];
    var nm = nextMatch(t);
    var opp = nm ? Store.getTeam(nm.home_id === t.id ? nm.away_id : nm.home_id) : null;
    var prev = teams[(at - 1 + teams.length) % teams.length], next = teams[(at + 1) % teams.length];

    profile.innerHTML =
      '<article class="tp" style="--team:' + esc(t.color_primary || '#2B302C') + '">' +
        // 왼쪽: 로고, 팀명, 학교
        '<div class="tp-id">' +
          '<div class="tp-logo">' + badge(t, 220) + '</div>' +
          '<h2 class="tp-name">' + esc(t.name) + '</h2>' +
          '<p class="tp-univ">' + esc(t.university || '') + '</p>' +
          (r ? '<dl class="tp-stats">' +
              '<div><dt>순위</dt><dd class="num">' + (r.p ? r.rank : '-') + '</dd></div>' +
              '<div><dt>승점</dt><dd class="num">' + r.pts + '</dd></div>' +
              '<div><dt>전적</dt><dd class="num">' + r.w + '-' + r.d + '-' + r.l + '</dd></div>' +
            '</dl>' : '') +
          (nm ? '<p class="tp-next"><span>다음 경기</span>' + UI.formatShort(nm.date) + ' vs ' + esc(opp ? opp.name : '미정') + '</p>' : '') +
          '<a class="btn btn-line tp-sched" href="' + UI.page('matches.html') + '?team=' + encodeURIComponent(t.id) + '">경기 일정 보기 <span aria-hidden="true">→</span></a>' +
        '</div>' +
        // 오른쪽: 팀 단체 사진 + 각오
        '<div class="tp-main">' +
          '<figure class="tp-photo">' +
            (t.photo
              ? '<img src="' + esc(t.photo) + '" alt="' + esc(t.name) + ' 단체 사진">'
              : '<div class="tp-nophoto"><span>' + badge(t, 72) + '</span><p>팀 단체 사진이 곧 올라옵니다.</p></div>') +
          '</figure>' +
          '<blockquote class="tp-motto">' +
            '<span class="tp-q" aria-hidden="true">“</span>' +
            '<p>' + (t.motto ? esc(t.motto) : '<em>아직 등록된 각오가 없습니다.</em>') + '</p>' +
            '<footer>' + esc(t.name) + ' 각오 한마디</footer>' +
          '</blockquote>' +
        '</div>' +
      '</article>' +
      (teams.length > 1
        ? '<nav class="tp-pager" aria-label="다른 팀 보기">' +
            '<button type="button" data-go="-1">← <span>' + esc(prev.name) + '</span></button>' +
            '<span class="num">' + String(at + 1).padStart(2, '0') + ' / ' + String(teams.length).padStart(2, '0') + '</span>' +
            '<button type="button" data-go="1"><span>' + esc(next.name) + '</span> →</button>' +
          '</nav>'
        : '');
  }

  function show(i) {
    at = (i + teams.length) % teams.length;
    var t = teams[at];
    picker.querySelectorAll('.tf-item').forEach(function (b, k) {
      b.classList.toggle('is-active', k === at);
      b.setAttribute('aria-selected', k === at ? 'true' : 'false');
    });
    render(t);
    profile.firstChild.classList.add('is-in');
    history.replaceState(null, '', '?team=' + encodeURIComponent(t.id));
    var b = picker.querySelector('.tf-item.is-active');
    if (b && b.scrollIntoView) b.scrollIntoView({ block: 'nearest', inline: 'center' });
  }

  profile.addEventListener('click', function (e) {
    var b = e.target.closest('[data-go]');
    if (b) show(at + Number(b.getAttribute('data-go')));
  });
  document.addEventListener('keydown', function (e) {
    if (e.target.closest('input, textarea')) return;
    if (e.key === 'ArrowLeft') show(at - 1);
    if (e.key === 'ArrowRight') show(at + 1);
  });

  show(at);
});
