/*
 * 모든 페이지 공통: 참가팀 로고 줄, 헤더(메뉴), 푸터, 공용 함수
 * 페이지에 <header id="site-header"></header>, <footer id="site-footer"></footer> 를 두면 자동으로 채워집니다.
 */
(function () {
  /*
   * 사이트 주소 기준점: 이 파일(prototype/js/common/layout.js)에서 두 단계 위가 prototype 폴더, 메인 index.html 은 그 바깥.
   * 그래서 index.html 에서 열든 html/ 안의 페이지에서 열든, 내 컴퓨터든 실제 주소든 링크가 항상 맞습니다.
   */
  var SCRIPT = document.currentScript && document.currentScript.src;
  var ROOT = SCRIPT ? SCRIPT.replace(/js\/common\/layout\.js(\?.*)?$/, '') : '';

  // 페이지 주소 만들기: page('matches.html') → prototype/html/matches.html, page('index.html') → 저장소 맨 위의 index.html
  function page(name) {
    return name === 'index.html' ? ROOT + '../index.html' : ROOT + 'html/' + name;
  }

  var MENU = [
    { href: 'matches.html', label: '일정·결과' },
    { href: 'standings.html', label: '순위표' },
    { href: 'teams.html', label: '참가팀' },
    { href: 'album.html', label: '앨범' },
    { href: 'notices.html', label: '공지사항' },
    { href: 'apply.html', label: '문의·참가신청' }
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
    return '<a class="' + cls + active + '" href="' + page(item.href) + '"' + (active ? ' aria-current="page"' : '') + '>' + esc(item.label) + '</a>';
  }

  // 리그 엠블럼 (방패 모양)
  function emblem(size) {
    return '<svg class="emblem" width="' + size + '" height="' + Math.round(size * 1.15) + '" viewBox="0 0 40 46" aria-hidden="true">' +
      '<path d="M20 1 38 7v15c0 12-8 19-18 23C10 41 2 34 2 22V7z" fill="#C8FF2E"/>' +
      '<path d="M20 5.2 34 10v12c0 9.5-6 15.5-14 19-8-3.5-14-9.5-14-19V10z" fill="#0D0F0E"/>' +
      '<text x="20" y="27.5" text-anchor="middle" font-size="12.5" font-weight="700" fill="#C8FF2E" font-family="Oswald, Pretendard, sans-serif" letter-spacing=".5">DG</text>' +
    '</svg>';
  }

  /* ---------- 다크 모드 / 화이트 모드 ---------- */
  var THEME_KEY = 'dgleague_theme';
  function applyTheme(t) {
    var root = document.documentElement;
    if (t === 'light') root.setAttribute('data-theme', 'light'); else root.removeAttribute('data-theme');
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', t === 'light' ? '#FFFFFF' : '#0D0F0E');
  }
  function setupTheme(btn) {
    function label() {
      var light = document.documentElement.getAttribute('data-theme') === 'light';
      var txt = light ? '다크 모드로 바꾸기' : '화이트 모드로 바꾸기';
      btn.setAttribute('aria-label', txt);
      btn.title = txt;
    }
    label();
    btn.addEventListener('click', function () {
      var next = document.documentElement.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
      applyTheme(next);
      try { localStorage.setItem(THEME_KEY, next); } catch (e) {}
      label();
    });
  }

  /* ---------- 참가팀 로고 줄 (헤더 위) ---------- */
  function renderClubBar(header) {
    var teams = Store.getTeams();
    var list;
    if (teams.length) {
      list = teams.map(function (t) {
        return '<a class="club-logo" href="' + page('teams.html') + '?team=' + encodeURIComponent(t.id) + '" title="' + esc(t.name + ' 팀 소개') + '">' + badge(t, 38) +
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
          '<a class="clubbar-label" href="' + page('teams.html') + '">참가팀</a>' +
          '<div class="clubbar-list">' + list + '</div>' +
          '<div class="clubbar-util">' +
            '<a href="' + page('admin.html') + '">운영진</a>' +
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
        '<a class="brand" href="' + page('index.html') + '">' + emblem(42) +
          '<span class="brand-text"><strong>' + esc(LEAGUE.name) + '</strong><small>' + esc(LEAGUE.season) + ' SEASON</small></span>' +
        '</a>' +
        '<button class="nav-toggle" type="button" aria-label="메뉴 열기" aria-expanded="false"><span></span><span></span><span></span></button>' +
        '<nav class="main-nav" aria-label="주 메뉴">' +
          MENU.map(function (m) { return link(m, 'nav-link'); }).join('') +
          '<a class="nav-link nav-admin' + (currentPage().indexOf('admin') === 0 ? ' is-active' : '') + '" href="' + page('admin.html') + '">운영진</a>' +
        '</nav>' +
        '<button class="theme-btn" type="button" aria-label="화이트 모드로 바꾸기" title="화이트 모드로 바꾸기">' +
          '<svg class="i-moon" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>' +
          '<svg class="i-sun" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><circle cx="12" cy="12" r="4.2" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>' +
        '</button>' +
      '</div>';
    setupTheme(el.querySelector('.theme-btn'));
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

  window.UI = { page: page, esc: esc, formatDate: formatDate, formatShort: formatShort, formatTime: formatTime, badge: badge, emblem: emblem };

  // 운영진 탭: 아직 확인하지 않은 신청서 수 표시 (Supabase 연결 시에는 로그인 후 다시 계산)
  function refreshAppCount() {
    var appTab = document.querySelector('.admin-tabs a[href="admin-applications.html"]');
    if (!appTab) return;
    var old = appTab.querySelector('.tab-count');
    if (old) old.remove();
    var fresh = Store.getApplications().filter(function (a) { return a.status === 'new'; }).length;
    if (fresh) appTab.insertAdjacentHTML('beforeend', ' <span class="tab-count num">' + fresh + '</span>');
  }
  window.UI.refreshAppCount = refreshAppCount;

  // 데이터를 다 불러온 뒤 위·아래 공통 부분 그리기
  Store.ready(function () {
    // 페이지 위쪽 "2027 시즌" 같은 글자를 지금 시즌으로
    document.querySelectorAll('[data-season]').forEach(function (el) { el.textContent = LEAGUE.season + ' 시즌'; });
    renderHeader();
    refreshAppCount();
    renderFooter();
  });
})();
