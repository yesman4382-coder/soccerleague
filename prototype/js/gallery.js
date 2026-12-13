/*
 * 앨범 공용: 대표 사진 찾기 + 전체 화면 사진 보기(라이트박스)
 * 사용: Gallery.open(album, 시작번호)
 * 키보드 ← → 로 이동, Esc 로 닫기, 휴대폰은 좌우로 밀어서 이동
 */
(function () {
  var esc = UI.esc;
  var el, imgEl, capEl, countEl, titleEl, metaEl, thumbsEl, album, idx = 0, lastFocus = null;

  function cover(a) {
    if (!a || !a.photos || !a.photos.length) return '';
    var c = a.photos.find(function (p) { return p.id === a.cover_id; }) || a.photos[0];
    return c.src;
  }

  function dateText(iso) {
    var d = new Date(iso);
    return d.getFullYear() + '.' + String(d.getMonth() + 1).padStart(2, '0') + '.' + String(d.getDate()).padStart(2, '0');
  }

  var ICON_CAM = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" d="M4 7.5h3.2L9 5h6l1.8 2.5H20a1 1 0 0 1 1 1V18a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V8.5a1 1 0 0 1 1-1z"/><circle cx="12" cy="13" r="3.6" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>';

  function build() {
    el = document.createElement('div');
    el.className = 'gl';
    el.hidden = true;
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    el.setAttribute('aria-label', '앨범 사진 보기');
    el.innerHTML =
      '<div class="gl-top">' +
        '<div class="gl-title"><strong></strong><small></small></div>' +
        '<span class="gl-count num"></span>' +
        '<button type="button" class="gl-close" aria-label="닫기"><span></span><span></span></button>' +
      '</div>' +
      '<div class="gl-stage">' +
        '<button type="button" class="gl-nav prev" aria-label="이전 사진">←</button>' +
        '<figure class="gl-figure"><img alt=""><figcaption></figcaption></figure>' +
        '<button type="button" class="gl-nav next" aria-label="다음 사진">→</button>' +
      '</div>' +
      '<div class="gl-thumbs"></div>';
    document.body.appendChild(el);
    imgEl = el.querySelector('.gl-figure img');
    capEl = el.querySelector('figcaption');
    countEl = el.querySelector('.gl-count');
    titleEl = el.querySelector('.gl-title strong');
    metaEl = el.querySelector('.gl-title small');
    thumbsEl = el.querySelector('.gl-thumbs');

    el.querySelector('.gl-close').addEventListener('click', close);
    el.querySelector('.prev').addEventListener('click', function () { go(idx - 1); });
    el.querySelector('.next').addEventListener('click', function () { go(idx + 1); });
    el.querySelector('.gl-stage').addEventListener('click', function (e) { if (e.target === e.currentTarget) close(); });
    thumbsEl.addEventListener('click', function (e) {
      var b = e.target.closest('button');
      if (b) go(Number(b.getAttribute('data-i')));
    });
    document.addEventListener('keydown', function (e) {
      if (el.hidden) return;
      if (e.key === 'Escape') close();
      else if (e.key === 'ArrowLeft') go(idx - 1);
      else if (e.key === 'ArrowRight') go(idx + 1);
      else if (e.key === 'Tab') { // 포커스를 창 안에 가둠
        var f = el.querySelectorAll('button');
        if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
        else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
      }
    });
    var tx = null;
    el.addEventListener('touchstart', function (e) { tx = e.touches[0].clientX; }, { passive: true });
    el.addEventListener('touchend', function (e) {
      if (tx == null) return;
      var dx = e.changedTouches[0].clientX - tx;
      if (Math.abs(dx) > 50) go(idx + (dx < 0 ? 1 : -1));
      tx = null;
    });
  }

  function go(i) {
    var n = album.photos.length;
    idx = (i + n) % n;
    var p = album.photos[idx];
    imgEl.classList.remove('is-in');
    imgEl.src = p.src;
    imgEl.alt = p.caption || album.title + ' 사진 ' + (idx + 1);
    void imgEl.offsetWidth;
    imgEl.classList.add('is-in');
    capEl.textContent = p.caption || '';
    capEl.hidden = !p.caption;
    countEl.innerHTML = '<b>' + String(idx + 1).padStart(2, '0') + '</b> / ' + String(n).padStart(2, '0');
    thumbsEl.querySelectorAll('button').forEach(function (b, k) {
      b.classList.toggle('is-active', k === idx);
      if (k === idx && b.scrollIntoView) b.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
    });
    // 다음·이전 사진 미리 불러오기
    [idx + 1, idx - 1].forEach(function (k) { var q = album.photos[(k + n) % n]; if (q) new Image().src = q.src; });
  }

  function open(a, start) {
    if (!a || !a.photos || !a.photos.length) return;
    if (!el) build();
    album = a;
    lastFocus = document.activeElement;
    titleEl.textContent = a.title;
    metaEl.textContent = dateText(a.date) + ' · 사진 ' + a.photos.length + '장';
    thumbsEl.innerHTML = a.photos.map(function (p, i) {
      return '<button type="button" data-i="' + i + '" aria-label="' + (i + 1) + '번 사진"><img src="' + esc(p.src) + '" alt="" loading="lazy"></button>';
    }).join('');
    el.classList.toggle('single', a.photos.length < 2);
    el.hidden = false;
    document.body.classList.add('gl-open');
    go(start || 0);
    el.querySelector('.gl-close').focus();
  }

  function close() {
    el.hidden = true;
    document.body.classList.remove('gl-open');
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  window.Gallery = { open: open, cover: cover, dateText: dateText, ICON_CAM: ICON_CAM };
})();
