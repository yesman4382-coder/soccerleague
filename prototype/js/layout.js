/*
 * 모든 페이지 공통: 참가팀 로고 줄, 헤더(메뉴), 푸터, 공용 함수
 * 페이지에 <header id="site-header"></header>, <footer id="site-footer"></footer> 를 두면 자동으로 채워집니다.
 */
(function () {
  // ready: false 인 메뉴는 아직 만들지 않은 페이지 (2단계에서 true로 변경)
  var MENU = [
    { href: 'about.html', label: '리그 소개', ready: false },
    { href: 'matches.html', label: '일정·결과', ready: true },
    { href: 'standings.html', label: '순위표', ready: true },
    { href: 'teams.html', label: '참가팀', ready: true },
    { href: 'album.html', label: '앨범', ready: true },
    { href: 'notices.html', label: '공지사항', ready: false },
    { href: 'apply.html', label: '문의·참가신청', ready: false }
  ];

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function currentPage() {
    var p = location.pathname.split('/').pop();
    return p || 'index.html';
  }

  function link(item, cls) {
    var active = currentPage() === item.href ? ' is-active' : '';
    if (!item.ready) {
      return '<a class="' + cls + ' is-soon" href="#" title="준비 중인 페이지입니다" onclick="return false">' +
        esc(item.label) + '<span class="soon-tag">준비 중</span></a>';
    }
    return '<a class="' + cls + active + '" href="' + item.href + '">' + esc(item.label) + '</a>';
  }

  // 리그 엠블럼 (방패 모양)
  function emblem(size) {
    return '<svg class="emblem" width="' + size + '" height="' + Math.round(size * 1.15) + '" viewBox="0 0 40 46" aria-hidden="true">' +
      '<path d="M20 1 38 7v15c0 12-8 19-18 23C10 41 2 34 2 22V7z" fill="#C8FF2E"/>' +
      '<path d="M20 5.2 34 10v12c0 9.5-6 15.5-14 19-8-3.5-14-9.5-14-19V10z" fill="#0D0F0E"/>' +
      '<text x="20" y="27.5" text-anchor="middle" font-size="12.5" font-weight="700" fill="#C8FF2E" font-family="Oswald, Pretendard, sans-serif" letter-spacing=".5">DG</text>' +
    '</svg>';
  }

  /* ---------- 참가팀 로고 줄 (헤더 위) ---------- */
  function renderClubBar(header) {
    var teams = Store.getTeams();
    var list;
    if (teams.length) {
      list = teams.map(function (t) {
        return '<a class="club-logo" href="teams.html?team=' + encodeURIComponent(t.id) + '" title="' + esc(t.name + ' 팀 소개') + '">' + badge(t, 38) +
          '<span class="club-tip">' + esc(t.name) + '</span></a>';
      }).join('');
    } else {
      var ph = '';
      for (var i = 0; i < 8; i++) ph += '<span class="club-ph"></span>';
      list = ph + '<span class="club-empty">' + esc(LEAGUE.season) + ' 시즌 참가팀 모집 중</span>';
    }
    header.insertAdjacentHTML('beforebegin',
      '<div class="clubbar">' +
        '<div class="container clubbar-inner">' +
          '<a class="clubbar-label" href="teams.html">참가팀</a>' +
          '<div class="clubbar-list">' + list + '</div>' +
          '<div class="clubbar-util">' +
            '<a href="admin-teams.html">운영진</a>' +
          '</div>' +
        '</div>' +
      '</div>');
  }

  function renderHeader() {
    var el = document.getElementById('site-header');
    if (!el) return;
    renderClubBar(el);
    el.className = 'site-header';
    el.innerHTML =
      '<div class="container header-inner">' +
        '<a class="brand" href="index.html">' + emblem(42) +
          '<span class="brand-text"><strong>' + esc(LEAGUE.name) + '</strong><small>' + esc(LEAGUE.season) + ' SEASON</small></span>' +
        '</a>' +
        '<button class="nav-toggle" type="button" aria-label="메뉴 열기" aria-expanded="false"><span></span><span></span><span></span></button>' +
        '<nav class="main-nav" aria-label="주 메뉴">' +
          MENU.map(function (m) { return link(m, 'nav-link'); }).join('') +
          '<a class="nav-link nav-admin' + (currentPage().indexOf('admin') === 0 ? ' is-active' : '') + '" href="admin-teams.html">운영진</a>' +
        '</nav>' +
      '</div>';
    var btn = el.querySelector('.nav-toggle');
    btn.addEventListener('click', function () {
      var open = el.classList.toggle('nav-open');
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  }

  function renderFooter() {
    var el = document.getElementById('site-footer');
    if (!el) return;
    el.className = 'site-footer';
    el.innerHTML =
      '<div class="container footer-inner">' +
        '<div class="footer-brand">' + emblem(40) +
          '<div><strong>' + esc(LEAGUE.name) + '</strong><p>' + esc(LEAGUE.region) + ' 대학생 아마추어 축구 리그</p></div>' +
        '</div>' +
        '<div class="footer-links">' +
          MENU.map(function (m) { return link(m, 'footer-link'); }).join('') +
        '</div>' +
        '<p class="copyright">© ' + esc(LEAGUE.season) + ' ' + esc(LEAGUE.nameEn) + '. All rights reserved.</p>' +
      '</div>';
  }

  /* ---------- 공용 함수 ---------- */
  var WEEK = ['일', '월', '화', '수', '목', '금', '토'];

  function pad(n) { return String(n).padStart(2, '0'); }

  function formatDate(iso, withTime) {
    var d = new Date(iso);
    var s = (d.getMonth() + 1) + '월 ' + d.getDate() + '일 (' + WEEK[d.getDay()] + ')';
    if (withTime) s += ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
    return s;
  }

  function formatShort(iso) {
    var d = new Date(iso);
    return pad(d.getMonth() + 1) + '.' + pad(d.getDate()) + ' (' + WEEK[d.getDay()] + ')';
  }

  function formatTime(iso) {
    var d = new Date(iso);
    return pad(d.getHours()) + ':' + pad(d.getMinutes());
  }

  // 팀 엠블럼: 로고 이미지가 있으면 이미지, 없으면 팀 색상 원형 배지
  function badge(team, size) {
    size = size || 36;
    if (!team) return '<span class="badge" style="width:' + size + 'px;height:' + size + 'px">?</span>';
    if (team.logo) {
      return '<img class="badge badge-img" src="' + esc(team.logo) + '" alt="' + esc(team.name) + ' 로고" width="' + size + '" height="' + size + '">';
    }
    var txt = (team.short_name || team.name || '?').slice(0, 2);
    return '<span class="badge" style="width:' + size + 'px;height:' + size + 'px;font-size:' + Math.round(size * 0.36) + 'px;' +
      'background:' + esc(team.color_primary || '#2B302C') + ';color:' + esc(team.color_secondary || '#F4F5F0') + '">' + esc(txt) + '</span>';
  }

  window.UI = { esc: esc, formatDate: formatDate, formatShort: formatShort, formatTime: formatTime, badge: badge, emblem: emblem };

  renderHeader();
  renderFooter();
})();
