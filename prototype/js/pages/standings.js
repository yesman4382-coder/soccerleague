/* 리그 순위 페이지: 전체 순위표 */
Store.ready(function () {
  var esc = UI.esc, badge = UI.badge;

  /*
   * 순위 구간 표시 (표 왼쪽 색 막대)
   * 리그 규정이 정해지면 여기만 바꾸면 됩니다. 예) 상위 4팀 플레이오프:
   *   { from: 2, to: 4, label: '플레이오프', color: '#6aa8ff' }
   */
  var ZONES = [
    { from: 1, to: 1, label: '선두', color: '#C8FF2E' }
  ];

  var teams = Store.getTeams();
  var matches = Store.getMatches();
  var table = Standings.compute(teams, matches);
  var finished = matches.filter(function (m) { return m.status === 'finished'; });

  // 순위 변동: 마지막으로 치른 라운드 이전 순위와 비교
  var move = {};
  var lastRound = finished.length ? Math.max.apply(null, finished.map(function (m) { return Number(m.round) || 0; })) : null;
  if (lastRound != null) {
    var before = matches.filter(function (m) { return !(m.status === 'finished' && Number(m.round) === lastRound); });
    var hadPlayed = before.some(function (m) { return m.status === 'finished'; });
    if (hadPlayed) {
      Standings.compute(teams, before).forEach(function (r) { move[r.team.id] = r.rank; });
    }
  }

  function zoneOf(rank) {
    return ZONES.find(function (z) { return rank >= z.from && rank <= z.to; }) || null;
  }

  function moveMark(r) {
    var prev = move[r.team.id];
    if (prev == null || !r.p) return '';
    if (prev > r.rank) return '<span class="lt-mv up" title="' + (prev - r.rank) + '계단 상승">▲</span>';
    if (prev < r.rank) return '<span class="lt-mv down" title="' + (r.rank - prev) + '계단 하락">▼</span>';
    return '';
  }

  function formDots(form) {
    var label = { W: '승', D: '무', L: '패' };
    var cells = form.map(function (f) { return '<span class="fm fm-' + f + '" title="' + label[f] + '">' + label[f] + '</span>'; });
    while (cells.length < 5) cells.unshift('<span class="fm fm-none"></span>');
    return '<span class="lt-form">' + cells.join('') + '</span>';
  }

  var el = document.getElementById('league-table');

  if (!table.length) {
    el.innerHTML = '<p class="empty">참가팀이 등록되면 순위표가 표시됩니다.</p>';
  } else {
    el.innerHTML =
      '<table class="lt">' +
        '<thead><tr>' +
          '<th class="c-rank"><span class="sr-only">순위</span></th>' +
          '<th class="c-club">팀</th>' +
          '<th title="경기 수">경기</th>' +
          '<th class="c-wdl" title="승-무-패">승-무-패</th>' +
          '<th class="c-g" title="득점:실점">득실</th>' +
          '<th title="골득실">+/-</th>' +
          '<th class="c-pts">승점</th>' +
          '<th class="c-form">최근 5경기</th>' +
        '</tr></thead>' +
        '<tbody>' + table.map(function (r) {
          var z = zoneOf(r.rank);
          var gdCls = r.gd > 0 ? 'pos' : r.gd < 0 ? 'neg' : '';
          return '<tr' + (z ? ' style="--zone:' + esc(z.color) + '"' : '') + '>' +
            '<td class="c-rank"><span class="lt-rank">' + moveMark(r) + '<b class="num">' + r.rank + '</b></span></td>' +
            '<td class="c-club"><a class="lt-club" href="' + UI.page('matches.html') + '?team=' + encodeURIComponent(r.team.id) + '" title="' + esc(r.team.name) + ' 경기 일정">' +
              badge(r.team, 36) + '<span class="lt-name"><strong>' + esc(r.team.name) + '</strong>' +
              (r.team.university ? '<small>' + esc(r.team.university) + '</small>' : '') + '</span></a></td>' +
            '<td class="num">' + r.p + '</td>' +
            '<td class="c-wdl num">' + r.w + '-' + r.d + '-' + r.l + '</td>' +
            '<td class="c-g num">' + r.gf + ':' + r.ga + '</td>' +
            '<td class="num gd ' + gdCls + '">' + (r.gd > 0 ? '+' : '') + r.gd + '</td>' +
            '<td class="c-pts num">' + r.pts + '</td>' +
            '<td class="c-form">' + formDots(r.form) + '</td>' +
          '</tr>';
        }).join('') + '</tbody>' +
      '</table>';
  }

  document.getElementById('lt-meta').innerHTML = finished.length
    ? '<b class="num">' + lastRound + '</b>라운드까지 · 전체 ' + matches.length + '경기 중 ' + finished.length + '경기 종료'
    : '아직 치른 경기가 없습니다.';

  document.getElementById('lt-legend').innerHTML = ZONES.map(function (z) {
    return '<li><i style="background:' + esc(z.color) + '"></i>' + esc(z.label) + '</li>';
  }).join('') + '<li><span class="lt-mv up">▲</span><span class="lt-mv down">▼</span> 지난 라운드 대비 순위 변동</li>';
});
