/*
 * 순위표 계산
 * 규칙: 승점(승3·무1·패0) → 골득실 → 다득점 → 맞대결 → 페어플레이(경고 1점, 퇴장 3점, 적을수록 우선) → 팀명
 */
(function () {
  var CARD_POINT = { Y: 1, R: 3 };

  function isPlayed(m) {
    return m.status === 'finished' && m.home_score != null && m.away_score != null;
  }

  function blankRow(team) {
    return { team: team, p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, gd: 0, pts: 0, fp: 0, form: [] };
  }

  function applyResult(rows, m) {
    var h = rows[m.home_id], a = rows[m.away_id];
    if (!h || !a) return;
    var hs = Number(m.home_score), as = Number(m.away_score);
    h.p++; a.p++;
    h.gf += hs; h.ga += as; a.gf += as; a.ga += hs;
    if (hs > as) { h.w++; a.l++; h.pts += 3; h.form.push('W'); a.form.push('L'); }
    else if (hs < as) { a.w++; h.l++; a.pts += 3; h.form.push('L'); a.form.push('W'); }
    else { h.d++; a.d++; h.pts++; a.pts++; h.form.push('D'); a.form.push('D'); }
    h.gd = h.gf - h.ga; a.gd = a.gf - a.ga;
  }

  // 동점 팀끼리 치른 경기만으로 승점·골득실 계산
  function headToHead(group, played) {
    var ids = {};
    group.forEach(function (r) { ids[r.team.id] = { pts: 0, gd: 0 }; });
    played.forEach(function (m) {
      var h = ids[m.home_id], a = ids[m.away_id];
      if (!h || !a) return;
      var hs = Number(m.home_score), as = Number(m.away_score);
      h.gd += hs - as; a.gd += as - hs;
      if (hs > as) h.pts += 3; else if (hs < as) a.pts += 3; else { h.pts++; a.pts++; }
    });
    return ids;
  }

  function compute(teams, matches) {
    var rows = {};
    teams.forEach(function (t) { rows[t.id] = blankRow(t); });
    var played = matches.filter(isPlayed).sort(function (a, b) { return a.date < b.date ? -1 : 1; });
    played.forEach(function (m) { applyResult(rows, m); });
    matches.forEach(function (m) {
      (m.cards || []).forEach(function (c) {
        if (rows[c.team_id]) rows[c.team_id].fp += CARD_POINT[c.type] || 0;
      });
    });

    var list = Object.keys(rows).map(function (k) { return rows[k]; });
    list.forEach(function (r) { r.form = r.form.slice(-5); });
    list.sort(function (a, b) {
      return b.pts - a.pts || b.gd - a.gd || b.gf - a.gf;
    });

    // 승점·골득실·다득점이 모두 같은 팀 묶음은 맞대결 → 페어플레이 → 팀명으로 다시 정렬
    var out = [], i = 0;
    while (i < list.length) {
      var j = i + 1;
      while (j < list.length && list[j].pts === list[i].pts && list[j].gd === list[i].gd && list[j].gf === list[i].gf) j++;
      var group = list.slice(i, j);
      if (group.length > 1) {
        var h2h = headToHead(group, played);
        group.sort(function (a, b) {
          var x = h2h[a.team.id], y = h2h[b.team.id];
          return y.pts - x.pts || y.gd - x.gd || a.fp - b.fp || a.team.name.localeCompare(b.team.name, 'ko');
        });
      }
      out = out.concat(group);
      i = j;
    }
    out.forEach(function (r, idx) { r.rank = idx + 1; });
    return out;
  }

  window.Standings = { compute: compute };
})();
