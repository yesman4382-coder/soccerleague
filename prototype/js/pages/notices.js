/*
 * 공지사항 게시판
 *   notices.html            → 목록 (중요 공지 상단 고정, 검색, 10개씩 페이지)
 *   notices.html?id=...     → 글 보기 (이전·다음 글)
 */
Store.ready(function () {
  var esc = UI.esc;
  var PER_PAGE = 10;
  var board = document.getElementById('board');
  var params = new URLSearchParams(location.search);
  var all = Store.getNotices();                       // 고정 먼저, 최신순
  var byDate = all.slice().sort(function (a, b) { return a.created_at < b.created_at ? 1 : -1; });

  function pad2(n) { return String(n).padStart(2, '0'); }
  function dateText(iso) {
    var d = new Date(iso);
    return d.getFullYear() + '.' + pad2(d.getMonth() + 1) + '.' + pad2(d.getDate());
  }
  function isNew(iso) { return Date.now() - new Date(iso).getTime() < 3 * 24 * 3600 * 1000; }
  function newTag(n) { return isNew(n.created_at) ? '<span class="nb-new" title="최근 3일 이내">N</span>' : ''; }

  // 내용: 글자 그대로 보여주고 https:// 링크만 자동 연결
  function bodyHtml(text) {
    return esc(text || '').replace(/(https?:\/\/[^\s<]+[^\s<.,;:!?)\]'"])/g, function (u) {
      return '<a href="' + u + '" target="_blank" rel="noopener noreferrer">' + u + '</a>';
    });
  }

  /* ---------- 글 보기 ---------- */
  var id = params.get('id');
  if (id) {
    var n = Store.getNotice(id);
    if (!n) {
      board.innerHTML = '<div class="nb-missing"><strong>글을 찾을 수 없습니다</strong><p>삭제되었거나 주소가 잘못되었습니다.</p>' +
        '<a class="btn btn-line" href="' + UI.page('notices.html') + '">목록으로</a></div>';
      return;
    }
    document.title = n.title + ' | 공지사항 | ' + LEAGUE.name;
    var i = byDate.findIndex(function (x) { return x.id === n.id; });
    var newer = byDate[i - 1], older = byDate[i + 1];
    function navRow(label, x) {
      return '<li>' + '<span class="nb-nav-label">' + label + '</span>' +
        (x ? '<a href="' + UI.page('notices.html') + '?id=' + encodeURIComponent(x.id) + '">' + esc(x.title) + '</a><time class="num">' + dateText(x.created_at) + '</time>'
           : '<span class="nb-nav-none">' + label + '이 없습니다.</span>') + '</li>';
    }
    board.innerHTML =
      '<article class="nb-post">' +
        '<header class="nb-post-head">' +
          (n.pinned ? '<span class="nb-pin">중요 공지</span>' : '<span class="nb-cat">공지</span>') +
          '<h2>' + esc(n.title) + '</h2>' +
          '<p class="nb-meta"><span>운영진</span><time class="num">' + dateText(n.created_at) + '</time>' +
            (n.updated_at ? '<span class="nb-edited">수정 ' + dateText(n.updated_at) + '</span>' : '') + '</p>' +
        '</header>' +
        '<div class="nb-content">' + bodyHtml(n.body) + '</div>' +
      '</article>' +
      '<ul class="nb-nav">' + navRow('다음 글', newer) + navRow('이전 글', older) + '</ul>' +
      '<div class="nb-actions"><a class="btn btn-line" href="' + UI.page('notices.html') + '">목록으로</a></div>';
    return;
  }

  /* ---------- 목록 ---------- */
  var q = (params.get('q') || '').trim();
  var page = Math.max(1, parseInt(params.get('page'), 10) || 1);
  var match = function (x) { return !q || (x.title + ' ' + (x.body || '')).toLowerCase().indexOf(q.toLowerCase()) > -1; };
  var pinned = all.filter(function (x) { return x.pinned && match(x); });
  var normal = byDate.filter(function (x) { return !x.pinned && match(x); });
  var pages = Math.max(1, Math.ceil(normal.length / PER_PAGE));
  if (page > pages) page = pages;
  var slice = normal.slice((page - 1) * PER_PAGE, page * PER_PAGE);

  function row(x, numCell) {
    return '<li class="nb-row' + (x.pinned ? ' is-pinned' : '') + '">' +
      '<a href="' + UI.page('notices.html') + '?id=' + encodeURIComponent(x.id) + '">' +
        '<span class="nb-no">' + numCell + '</span>' +
        '<span class="nb-title"><span class="nb-t">' + esc(x.title) + '</span>' + newTag(x) + '</span>' +
        '<time class="nb-date num">' + dateText(x.created_at) + '</time>' +
      '</a></li>';
  }
  function link(p, label, cls) {
    var u = new URLSearchParams();
    if (q) u.set('q', q);
    if (p > 1) u.set('page', p);
    var s = u.toString();
    return '<a class="' + (cls || '') + '" href="' + UI.page('notices.html') + (s ? '?' + s : '') + '">' + label + '</a>';
  }

  var pager = '';
  if (pages > 1) {
    pager = '<nav class="nb-pager" aria-label="페이지">' +
      (page > 1 ? link(page - 1, '←', 'nb-pg') : '<span class="nb-pg is-off">←</span>');
    for (var p = 1; p <= pages; p++) pager += link(p, p, 'nb-pg num' + (p === page ? ' is-on' : ''));
    pager += (page < pages ? link(page + 1, '→', 'nb-pg') : '<span class="nb-pg is-off">→</span>') + '</nav>';
  }

  var total = all.filter(match).length;
  board.innerHTML =
    '<div class="nb-bar">' +
      '<p class="nb-total">' + (q ? '‘' + esc(q) + '’ 검색 결과 ' : '전체 ') + '<b class="num">' + total + '</b>건</p>' +
      '<form class="nb-search" role="search" action="notices.html">' +
        '<input type="search" name="q" value="' + esc(q) + '" placeholder="제목·내용 검색" aria-label="공지 검색">' +
        '<button type="submit" aria-label="검색"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="m16 16 4.5 4.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button>' +
      '</form>' +
    '</div>' +
    '<div class="nb-head" aria-hidden="true"><span>번호</span><span>제목</span><span>작성일</span></div>' +
    (total
      ? '<ul class="nb-list">' +
          pinned.map(function (x) { return row(x, '<span class="nb-pin">중요</span>'); }).join('') +
          slice.map(function (x, k) { return row(x, '<span class="num">' + (normal.length - ((page - 1) * PER_PAGE + k)) + '</span>'); }).join('') +
        '</ul>'
      : '<p class="empty">' + (q ? '검색 결과가 없습니다.' : '등록된 공지사항이 없습니다.') + '</p>') +
    pager +
    (q ? '<div class="nb-actions">' + '<a class="btn btn-line" href="' + UI.page('notices.html') + '">전체 목록</a></div>' : '');
});
