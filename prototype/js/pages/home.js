/* 메인 페이지: 메인 슬라이드, 경기 스코어 띠, 공지, 시즌 기록, 순위표 */
Store.ready(function () {
  var esc = UI.esc, badge = UI.badge;
  var teams = Store.getTeams();
  var matches = Store.getMatches();
  var notices = Store.getNotices();
  var albums = Store.getAlbums();
  var teamById = {};
  teams.forEach(function (t) { teamById[t.id] = t; });

  var today = new Date(new Date().toDateString());
  var finished = matches.filter(function (m) { return m.status === 'finished'; });
  var upcoming = matches.filter(function (m) { return m.status === 'scheduled' && new Date(m.date) >= today; });
  var table = Standings.compute(teams, matches);

  function tname(id) { var t = teamById[id]; return t ? t.name : '미정'; }
  function tshort(id) { var t = teamById[id]; return t ? (t.short_name || t.name) : '미정'; }
  function empty(msg) { return '<p class="empty">' + msg + '</p>'; }
  function pad2(n) { return String(n).padStart(2, '0'); }

  /* =====================================================
     1. 메인 슬라이드
     ===================================================== */
  var PITCH =
    '<svg class="pitch" viewBox="0 0 600 400" aria-hidden="true">' +
      '<g fill="none" stroke="currentColor" stroke-width="1.5">' +
        '<rect x="10" y="10" width="580" height="380"/>' +
        '<line x1="300" y1="10" x2="300" y2="390"/>' +
        '<circle cx="300" cy="200" r="58"/>' +
        '<rect x="10" y="110" width="90" height="180"/><rect x="10" y="155" width="34" height="90"/>' +
        '<rect x="500" y="110" width="90" height="180"/><rect x="556" y="155" width="34" height="90"/>' +
        '<path d="M100 168a40 40 0 0 1 0 64M500 168a40 40 0 0 0 0 64"/>' +
      '</g>' +
    '</svg>';

  function slideShell(cls, label, inner) {
    return '<article class="slide ' + cls + '" aria-roledescription="slide" aria-label="' + esc(label) + '">' +
      '<div class="slide-bg">' + PITCH + '</div>' +
      '<div class="container slide-inner">' + inner + '</div>' +
    '</article>';
  }

  function matchSlide(m, kind) {
    var isResult = kind === 'result';
    var center = isResult
      ? '<span class="s-score">' + esc(m.home_score) + '<i>:</i>' + esc(m.away_score) + '</span>' +
        '<span class="s-state">경기 종료</span>'
      : '<span class="s-kick">' + UI.formatTime(m.date) + '</span>' +
        '<span class="s-state">킥오프</span>';
    return slideShell('slide-match', isResult ? '최근 결과' : '다음 경기',
      '<div class="s-match">' +
        '<p class="s-label">' + (isResult ? '최근 결과' : '다음 경기') + '<span>' + esc(m.round) + '라운드</span></p>' +
        '<div class="s-vs">' +
          '<div class="s-team">' + badge(teamById[m.home_id], 104) + '<strong>' + esc(tname(m.home_id)) + '</strong><small>홈</small></div>' +
          '<div class="s-center">' + center + '</div>' +
          '<div class="s-team">' + badge(teamById[m.away_id], 104) + '<strong>' + esc(tname(m.away_id)) + '</strong><small>원정</small></div>' +
        '</div>' +
        '<p class="s-meta">' + UI.formatDate(m.date) + '<span></span>' + esc(m.venue || '장소 미정') + '</p>' +
      '</div>');
  }

  /* 리그 앨범 패널 (첫 화면 오른쪽) */
  function albumPanel() {
    if (!albums.length) {
      return '<div class="s-album is-empty">' +
        '<div class="sa-empty">' +
          '<span class="sa-empty-icon">' + Gallery.ICON_CAM.replace(/16/g, '28') + '</span>' +
          '<strong>리그 앨범</strong>' +
          '<p>경기 현장 사진이 곧 이곳에 올라옵니다.</p>' +
        '</div>' +
      '</div>';
    }
    var a = albums[0];
    var side = albums.slice(0, 4);
    return '<div class="s-album">' +
      '<button type="button" class="sa-feature" data-album="' + esc(a.id) + '" aria-label="' + esc(a.title) + ' 앨범 보기">' +
        // 뒤: 같은 사진을 흐리게 깔아 빈 곳을 채움 / 앞: 사진 전체가 잘리지 않게
        '<img class="sa-bg" src="' + esc(Gallery.cover(a)) + '" alt="" aria-hidden="true">' +
        '<img class="sa-photo" src="' + esc(Gallery.cover(a)) + '" alt="">' +
        '<span class="sa-shade"></span>' +
        '<span class="sa-count">' + Gallery.ICON_CAM + '<b class="num">' + a.photos.length + '</b></span>' +
        '<span class="sa-cap">' +
          '<span class="sa-tag">최신 앨범</span>' +
          '<strong>' + esc(a.title) + '</strong>' +
          '<small>' + Gallery.dateText(a.date) + ' · 사진 ' + a.photos.length + '장</small>' +
        '</span>' +
      '</button>' +
      '<div class="sa-side">' +
        '<div class="sa-head"><h3>리그 앨범</h3><a href="' + UI.page('album.html') + '" class="link-arrow">전체</a></div>' +
        '<ul class="sa-list">' + side.map(function (x, i) {
          return '<li><button type="button" class="sa-item' + (i === 0 ? ' is-active' : '') + '" data-album="' + esc(x.id) + '">' +
            '<span class="sa-thumb"><img src="' + esc(Gallery.cover(x)) + '" alt="" loading="lazy"></span>' +
            '<span class="sa-text"><strong>' + esc(x.title) + '</strong><small>' + Gallery.dateText(x.date) + ' · ' + x.photos.length + '장</small></span>' +
          '</button></li>';
        }).join('') + '</ul>' +
      '</div>' +
    '</div>';
  }

  var slides = [];

  // (1) 시즌 대표 화면 — 항상 표시
  slides.push(slideShell('slide-key', '시즌 소개',
    '<div class="slide-copy">' +
      '<p class="s-label">' + esc(LEAGUE.season) + ' 시즌<span>' + esc(LEAGUE.region) + '</span></p>' +
      '<h1>' + esc(LEAGUE.name).replace(' 축구리그', '<br>축구리그') + '</h1>' +
      '<p class="s-desc">대구·경산권 대학생들이 함께 만드는 아마추어 축구 리그. <br>모든 경기의 결과와 순위를 가장 빠르게 확인하세요.</p>' +
      '<div class="s-actions">' +
        '<a class="btn btn-accent" href="' + UI.page('matches.html') + '">경기 일정 <span aria-hidden="true">→</span></a>' +
        '<a class="btn btn-outline" href="' + UI.page('standings.html') + '">리그 순위</a>' +
      '</div>' +
    '</div>' +
    albumPanel()));

  // (2) 다음 경기, (3) 최근 결과
  if (upcoming.length) slides.push(matchSlide(upcoming[0], 'next'));
  if (finished.length) slides.push(matchSlide(finished[finished.length - 1], 'result'));

  // (4) 참가팀 소개 / 모집
  slides.push(slideShell('slide-recruit', '참가팀',
    '<div class="slide-copy">' +
      '<p class="s-label">' + (teams.length ? '참가팀' : '참가팀 모집') + '<span>' + esc(LEAGUE.season) + ' 시즌</span></p>' +
      '<h2 class="s-title">' + (teams.length
        ? '각 대학<br>별들의 전쟁'
        : '함께 뛸 팀을<br>찾습니다') + '</h2>' +
      '<p class="s-desc">' + (teams.length
        ? '대구·경산권 축구 최강이 되어보세요!'
        : '대구·경산권 대학 축구팀이라면 누구나 참가할 수 있습니다.') + '</p>' +
      '<div class="s-actions">' + (teams.length
        ? '<a class="btn btn-accent" href="' + UI.page('teams.html') + '">참가팀 보기 <span aria-hidden="true">→</span></a>'
        : '<a class="btn btn-accent" href="' + UI.page('apply.html') + '">참가신청 <span aria-hidden="true">→</span></a>') + '</div>' +
    '</div>' +
    (teams.length
      ? '<div class="s-orbit" aria-roledescription="carousel" aria-label="참가팀 소개">' +
          '<div class="so-stage">' + teams.map(function (t, i) {
            return '<button type="button" class="so-item" data-i="' + i + '" tabindex="-1" aria-label="' + esc(t.name) + '">' + badge(t, 168) + '</button>';
          }).join('') + '</div>' +
          (teams.length > 1
            ? '<button type="button" class="so-arrow prev" aria-label="이전 팀">←</button>' +
              '<button type="button" class="so-arrow next" aria-label="다음 팀">→</button>'
            : '') +
          '<div class="so-info" aria-live="polite"><strong></strong><small></small></div>' +
          (teams.length > 1 ? '<div class="so-dots" aria-hidden="true">' + teams.map(function () { return '<i></i>'; }).join('') + '</div>' : '') +
        '</div>'
      : '')));

  var track = document.getElementById('hero-track');
  var segs = document.getElementById('hero-segs');
  var count = document.getElementById('hero-count');
  var hero = document.querySelector('.hero');
  track.innerHTML = slides.join('');
  segs.innerHTML = slides.map(function (html, i) {
    // 참가팀 화면은 팀이 한 바퀴 돌 수 있도록 더 오래 보여줌 (최대 24초)
    var dur = html.indexOf('slide-recruit') > -1 && teams.length > 2 ? Math.min(24, Math.max(7, teams.length * 2.6)) : 7;
    return '<button type="button" aria-label="' + (i + 1) + '번 슬라이드" style="--dur:' + dur + 's"><i></i></button>';
  }).join('');

  var slideEls = track.children, segEls = segs.children, cur = 0;

  function go(i) {
    cur = (i + slideEls.length) % slideEls.length;
    for (var k = 0; k < slideEls.length; k++) {
      var on = k === cur;
      slideEls[k].classList.toggle('is-active', on);
      slideEls[k].setAttribute('aria-hidden', on ? 'false' : 'true');
      segEls[k].classList.remove('is-active');
      segEls[k].classList.toggle('is-done', k < cur);
    }
    void segEls[cur].offsetWidth; // 진행 막대 애니메이션 다시 시작
    segEls[cur].classList.add('is-active');
    count.innerHTML = '<b>' + pad2(cur + 1) + '</b> / ' + pad2(slideEls.length);
  }

  // 진행 막대가 끝까지 차면 다음 슬라이드 (마우스를 올리면 멈춤)
  segs.addEventListener('animationend', function () { go(cur + 1); });
  segs.addEventListener('click', function (e) {
    var btn = e.target.closest('button');
    var i = Array.prototype.indexOf.call(segEls, btn);
    if (i > -1) go(i);
  });
  document.querySelector('.hero-arrow.prev').addEventListener('click', function () { go(cur - 1); });
  document.querySelector('.hero-arrow.next').addEventListener('click', function () { go(cur + 1); });
  hero.addEventListener('mouseenter', function () { hero.classList.add('is-paused'); });
  hero.addEventListener('mouseleave', function () { hero.classList.remove('is-paused'); });
  var touchX = null;
  hero.addEventListener('touchstart', function (e) { touchX = e.touches[0].clientX; }, { passive: true });
  hero.addEventListener('touchend', function (e) {
    if (touchX == null) return;
    var dx = e.changedTouches[0].clientX - touchX;
    if (Math.abs(dx) > 50) go(cur + (dx < 0 ? 1 : -1));
    touchX = null;
  });
  if (slideEls.length < 2) hero.classList.add('single');

  /* 참가팀 회전 소개: 가운데 팀이 크게, 양옆 팀은 작아지며 위로 휘어짐. 시간이 지나면 자동으로 다음 팀 */
  var orbit = track.querySelector('.s-orbit');
  if (orbit) {
    var items = orbit.querySelectorAll('.so-item');
    var dots = orbit.querySelectorAll('.so-dots i');
    var infoName = orbit.querySelector('.so-info strong');
    var infoUniv = orbit.querySelector('.so-info small');
    var n = items.length, at = 0, orbitTimer = null;
    // 가운데에서 몇 칸 떨어졌는지에 따른 위치·크기 (0 = 가운데)
    var X = [0, 1, 1.78, 2.4], LIFT = [0, 22, 58, 100], SCALE = [1, .66, .48, .34], ALPHA = [1, .8, .45, .18];

    var place = function () {
      for (var i = 0; i < n; i++) {
        var d = i - at;
        if (d > n / 2) d -= n;
        if (d < -n / 2) d += n;
        var a = Math.abs(d), k = Math.min(a, 3), side = d < 0 ? -1 : 1;
        var el = items[i];
        el.style.transform = 'translate(calc(-50% + ' + (side * X[k]) + ' * var(--so-gap)), ' + (-LIFT[k]) + 'px) scale(' + SCALE[k] + ')';
        el.style.opacity = a > 3 ? 0 : ALPHA[k];
        el.style.zIndex = 10 - a;
        el.classList.toggle('is-center', a === 0);
        el.style.pointerEvents = a > 3 ? 'none' : '';
      }
      dots.forEach(function (dt, i) { dt.classList.toggle('is-on', i === at); });
      var t = teams[at];
      orbit.querySelector('.so-info').classList.remove('is-in');
      void orbit.offsetWidth;
      orbit.querySelector('.so-info').classList.add('is-in');
      infoName.textContent = t.name;
      infoUniv.textContent = t.university || '';
    };
    var turn = function (step) { at = (at + step + n) % n; place(); };
    var startOrbit = function () { stopOrbit(); if (n > 1) orbitTimer = setInterval(function () { turn(1); }, 2600); };
    var stopOrbit = function () { clearInterval(orbitTimer); orbitTimer = null; };

    orbit.addEventListener('click', function (e) {
      var arrow = e.target.closest('.so-arrow');
      if (arrow) { turn(arrow.classList.contains('prev') ? -1 : 1); startOrbit(); return; }
      var it = e.target.closest('.so-item');
      if (!it) return;
      var i = Number(it.getAttribute('data-i'));
      location.href = UI.page('teams.html') + '?team=' + encodeURIComponent(teams[i].id); // 팀을 누르면 참가팀 페이지로
    });
    // 팀 로고 위에 마우스를 올리면 잠시 멈춤
    orbit.addEventListener('mouseenter', stopOrbit);
    orbit.addEventListener('mouseleave', startOrbit);
    var ox = null;
    orbit.addEventListener('touchstart', function (e) { ox = e.touches[0].clientX; e.stopPropagation(); }, { passive: true });
    orbit.addEventListener('touchend', function (e) {
      e.stopPropagation(); // 메인 슬라이드가 같이 넘어가지 않도록
      if (ox == null) return;
      var dx = e.changedTouches[0].clientX - ox;
      if (Math.abs(dx) > 40) { turn(dx < 0 ? 1 : -1); startOrbit(); }
      ox = null;
    });
    place();
    startOrbit();
  }

  // 앨범 패널: 목록에 마우스를 올리면 큰 사진이 바뀌고, 누르면 사진 보기 창이 열림
  var albumById = {};
  albums.forEach(function (x) { albumById[x.id] = x; });
  var panel = track.querySelector('.s-album');
  if (panel && albums.length) {
    var feat = panel.querySelector('.sa-feature');
    var showFeature = function (id) {
      var x = albumById[id];
      if (!x || feat.getAttribute('data-album') === id) return;
      feat.setAttribute('data-album', id);
      feat.setAttribute('aria-label', x.title + ' 앨범 보기');
      feat.querySelectorAll('img').forEach(function (im) { im.src = Gallery.cover(x); });
      feat.querySelector('.sa-count b').textContent = x.photos.length;
      feat.querySelector('.sa-tag').textContent = x === albums[0] ? '최신 앨범' : '앨범';
      feat.querySelector('.sa-cap strong').textContent = x.title;
      feat.querySelector('.sa-cap small').textContent = Gallery.dateText(x.date) + ' · 사진 ' + x.photos.length + '장';
      feat.classList.remove('is-swap'); void feat.offsetWidth; feat.classList.add('is-swap');
      panel.querySelectorAll('.sa-item').forEach(function (b) { b.classList.toggle('is-active', b.getAttribute('data-album') === id); });
    };
    panel.addEventListener('mouseover', function (e) {
      var b = e.target.closest('.sa-item');
      if (b) showFeature(b.getAttribute('data-album'));
    });
    panel.addEventListener('focusin', function (e) {
      var b = e.target.closest('.sa-item');
      if (b) showFeature(b.getAttribute('data-album'));
    });
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-album]');
    if (b && albumById[b.getAttribute('data-album')]) Gallery.open(albumById[b.getAttribute('data-album')], 0);
  });
  var startAt = /slide=(\d+)/.exec(location.hash);
  go(startAt ? Number(startAt[1]) - 1 : 0);

  /* =====================================================
     2. 경기 스코어 띠
     ===================================================== */
  var tickerEl = document.getElementById('ticker');
  if (!matches.length) {
    tickerEl.innerHTML = '<div class="tk-empty">경기 일정이 등록되면 이곳에 표시됩니다.</div>';
    document.querySelectorAll('.tk-btn').forEach(function (b) { b.disabled = true; });
  } else {
    var html = '', lastRound = null;
    matches.forEach(function (m) {
      if (m.round !== lastRound) {
        html += '<div class="tk-round" data-round="' + esc(m.round) + '"><span>라운드</span><strong>' + esc(m.round) + '</strong></div>';
        lastRound = m.round;
      }
      var done = m.status === 'finished';
      var hs = Number(m.home_score), as = Number(m.away_score);
      var status = done ? '<span class="tk-st">종료</span>'
        : m.status === 'postponed' ? '<span class="tk-st st-pp">연기</span>'
        : '<span class="tk-st st-up">' + UI.formatTime(m.date) + '</span>';
      function line(id, score, win) {
        return '<div class="tk-team' + (done && !win ? ' is-lose' : '') + '">' + badge(teamById[id], 22) +
          '<span class="tk-name">' + esc(tshort(id)) + '</span><b>' + (done ? esc(score) : '') + '</b></div>';
      }
      html += '<div class="tk-card' + (m.status === 'scheduled' ? ' is-up' : '') + '">' +
        '<div class="tk-top">' + status + '<span class="tk-date">' + UI.formatShort(m.date) + '</span></div>' +
        line(m.home_id, m.home_score, !done || hs >= as) +
        line(m.away_id, m.away_score, !done || as >= hs) +
        '<div class="tk-foot">' + esc(m.venue || '장소 미정') + '</div>' +
      '</div>';
    });
    tickerEl.innerHTML = html;

    // 가장 최근에 치른 라운드부터 보이도록 스크롤 (최근 결과 + 다음 경기가 함께 보임)
    var lastDone = finished.length ? finished[finished.length - 1].round : (upcoming.length ? upcoming[0].round : null);
    var target = lastDone != null ? tickerEl.querySelector('.tk-round[data-round="' + esc(lastDone) + '"]') : null;
    if (target) {
      var padLeft = parseFloat(getComputedStyle(tickerEl).paddingLeft) || 0;
      tickerEl.style.scrollBehavior = 'auto';
      tickerEl.scrollLeft = Math.max(0, target.offsetLeft - tickerEl.offsetLeft - padLeft);
      tickerEl.style.scrollBehavior = '';
    }
    document.querySelectorAll('.tk-btn').forEach(function (b) {
      b.addEventListener('click', function () {
        tickerEl.scrollBy({ left: Number(b.getAttribute('data-dir')) * tickerEl.clientWidth * 0.7, behavior: 'smooth' });
      });
    });
  }

  /* =====================================================
     3. 공지사항
     ===================================================== */
  var newsEl = document.getElementById('news');
  if (!notices.length) {
    newsEl.innerHTML = empty('등록된 공지사항이 없습니다.');
  } else {
    var f = notices[0];
    var fd = new Date(f.created_at);
    newsEl.innerHTML =
      '<div class="news-grid">' +
        '<a class="news-feature" href="' + UI.page('notices.html') + '?id=' + encodeURIComponent(f.id) + '">' +
          '<div class="news-date"><strong>' + pad2(fd.getDate()) + '</strong><span>' + fd.getFullYear() + '.' + pad2(fd.getMonth() + 1) + '</span></div>' +
          '<div class="news-body">' +
            '<span class="news-label">' + (f.pinned ? '중요 공지' : '공지') + '</span>' +
            '<h3>' + esc(f.title) + '</h3>' +
            (f.body ? '<p>' + esc(f.body) + '</p>' : '') +
          '</div>' +
        '</a>' +
        '<ul class="news-list">' + notices.slice(1, 6).map(function (n) {
          return '<li><a href="' + UI.page('notices.html') + '?id=' + encodeURIComponent(n.id) + '"><span class="ntitle">' + esc(n.title) + '</span><time>' + UI.formatShort(n.created_at) + '</time></a></li>';
        }).join('') + (notices.length < 2 ? '<li class="news-none">다른 공지가 없습니다.</li>' : '') + '</ul>' +
      '</div>';
  }

  /* =====================================================
     4. 시즌 기록
     ===================================================== */
  var playedRows = table.filter(function (r) { return r.p > 0; });
  function best(key, dir) {
    if (!playedRows.length) return null;
    return playedRows.slice().sort(function (a, b) { return dir * (b[key] - a[key]); })[0];
  }
  var goals = finished.reduce(function (s, m) { return s + Number(m.home_score) + Number(m.away_score); }, 0);
  var topScore = best('gf', 1), bestDef = best('ga', -1), fair = best('fp', -1);

  function numRec(label, num, unit) {
    return '<div class="rec"><span class="rec-label">' + label + '</span><strong class="rec-num">' + num + '<small>' + unit + '</small></strong></div>';
  }
  function teamRec(label, row, value) {
    return '<div class="rec"><span class="rec-label">' + label + '</span>' +
      (row ? '<div class="rec-who">' + badge(row.team, 32) + '<div><strong>' + esc(row.team.name) + '</strong><small>' + value + '</small></div></div>'
           : '<div class="rec-who rec-none">—</div>') + '</div>';
  }
  document.getElementById('records').innerHTML =
    '<div class="rec-grid">' +
      numRec('진행 경기', finished.length, ' / ' + matches.length) +
      numRec('총 득점', goals, '골') +
      numRec('경기당 평균 득점', finished.length ? (goals / finished.length).toFixed(1) : '0.0', '골') +
      teamRec('최다 득점', topScore, topScore ? topScore.gf + '골' : '') +
      teamRec('최소 실점', bestDef, bestDef ? bestDef.ga + '실점' : '') +
      teamRec('페어플레이', fair, fair ? '벌점 ' + fair.fp + '점' : '') +
    '</div>';

  /* =====================================================
     5. 순위표
     ===================================================== */
  document.getElementById('standings').innerHTML = table.length
    ? '<table class="sw-table">' +
        '<thead><tr><th>#</th><th class="left">팀</th><th>경기</th><th>득실</th><th>승점</th></tr></thead><tbody>' +
        table.slice(0, 10).map(function (r) {
          return '<tr class="' + (r.rank === 1 ? 'is-first' : '') + '">' +
            '<td class="sw-rank">' + r.rank + '</td>' +
            '<td class="left"><span class="sw-team">' + badge(r.team, 22) + '<span>' + esc(r.team.name) + '</span></span></td>' +
            '<td>' + r.p + '</td>' +
            '<td>' + (r.gd > 0 ? '+' : '') + r.gd + '</td>' +
            '<td class="sw-pts">' + r.pts + '</td></tr>';
        }).join('') +
      '</tbody></table>' +
      '<p class="sw-note">승점 › 골득실 › 다득점 › 맞대결 › 페어플레이</p>'
    : empty('참가팀이 등록되면 순위표가 표시됩니다.');

  /* 리그 앨범 (태블릿·휴대폰에서는 첫 화면 대신 본문에 표시) */
  var homeAlbum = document.getElementById('home-album');
  if (homeAlbum) {
    homeAlbum.innerHTML = albums.length
      ? '<div class="ha-scroll">' + albums.slice(0, 8).map(function (x) {
          return '<button type="button" class="ha-card" data-album="' + esc(x.id) + '">' +
            '<span class="ha-img"><img src="' + esc(Gallery.cover(x)) + '" alt="" loading="lazy"><span class="sa-count">' + Gallery.ICON_CAM + '<b class="num">' + x.photos.length + '</b></span></span>' +
            '<strong>' + esc(x.title) + '</strong><small>' + Gallery.dateText(x.date) + '</small>' +
          '</button>';
        }).join('') + '</div>'
      : empty('경기 현장 사진이 곧 이곳에 올라옵니다.');
  }

  /* 참가신청 배너 */
  document.getElementById('cta-title').innerHTML = teams.length
    ? esc(LEAGUE.season) + ' 시즌,<br>다음 주인공은 우리 팀'
    : esc(LEAGUE.season) + ' 시즌<br>참가팀 모집 중';
});
