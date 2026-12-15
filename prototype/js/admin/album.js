/* 운영진: 앨범 만들기·수정·삭제, 사진 올리기 */
Store.requireAdmin(function () {
  var esc = UI.esc;
  var MAX_EDGE = 1600;     // 사진 긴 변을 이 크기로 줄여서 저장
  var QUALITY = 0.8;       // JPEG 품질
  var LIMIT_MB = 5;        // 브라우저 저장 공간 (대략)

  var form = document.getElementById('album-form');
  var errorEl = document.getElementById('form-error');
  var statusEl = document.getElementById('drop-status');
  var gridEl = document.getElementById('ph-grid');
  var photos = [];         // 지금 편집 중인 사진 [{id, src, caption}]
  var coverId = '';
  var busy = 0;

  function field(n) { return form.elements[n]; }
  function tmpId() { return 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function todayStr() {
    var d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  /* ---------- 사진 줄이기 ---------- */
  function shrink(file, cb) {
    var reader = new FileReader();
    reader.onload = function () {
      var img = new Image();
      img.onload = function () {
        var scale = Math.min(1, MAX_EDGE / Math.max(img.width, img.height));
        var c = document.createElement('canvas');
        c.width = Math.round(img.width * scale);
        c.height = Math.round(img.height * scale);
        var ctx = c.getContext('2d');
        ctx.fillStyle = '#000';
        ctx.fillRect(0, 0, c.width, c.height);
        ctx.drawImage(img, 0, 0, c.width, c.height);
        cb(c.toDataURL('image/jpeg', QUALITY));
      };
      img.onerror = function () { cb(null); };
      img.src = reader.result;
    };
    reader.onerror = function () { cb(null); };
    reader.readAsDataURL(file);
  }

  function addFiles(list) {
    var files = Array.prototype.filter.call(list, function (f) { return /^image\//.test(f.type); });
    if (!files.length) { statusEl.textContent = '이미지 파일만 올릴 수 있습니다.'; return; }
    var skipped = 0;
    files.forEach(function (f) {
      if (f.size > 15 * 1024 * 1024) { skipped++; return; }
      busy++;
      shrink(f, function (src) {
        busy--;
        if (src) {
          var p = { id: tmpId(), src: src, caption: '' };
          photos.push(p);
          if (!coverId) coverId = p.id;
        } else skipped++;
        statusEl.textContent = busy ? '사진 처리 중… (' + busy + '장 남음)' : (skipped ? skipped + '장은 읽을 수 없거나 너무 커서 건너뛰었습니다.' : '');
        renderPhotos();
      });
    });
    if (busy) statusEl.textContent = '사진 처리 중… (' + busy + '장 남음)';
  }

  /* ---------- 사진 목록 ---------- */
  function renderPhotos() {
    document.getElementById('ph-hint').hidden = !photos.length;
    gridEl.innerHTML = photos.map(function (p, i) {
      var isCover = p.id === coverId;
      return '<div class="ph' + (isCover ? ' is-cover' : '') + '" data-id="' + esc(p.id) + '">' +
        '<div class="ph-img"><img src="' + esc(p.src) + '" alt="">' +
          (isCover ? '<span class="ph-badge">대표</span>' : '') +
          '<div class="ph-tools">' +
            '<button type="button" data-act="cover" title="대표 사진으로" aria-label="대표 사진으로">★</button>' +
            '<button type="button" data-act="left" title="앞으로" aria-label="앞으로"' + (i === 0 ? ' disabled' : '') + '>←</button>' +
            '<button type="button" data-act="right" title="뒤로" aria-label="뒤로"' + (i === photos.length - 1 ? ' disabled' : '') + '>→</button>' +
            '<button type="button" data-act="del" class="danger" title="빼기" aria-label="사진 빼기">✕</button>' +
          '</div>' +
        '</div>' +
        '<input class="ph-cap" data-act="cap" maxlength="60" placeholder="사진 설명 (선택)" value="' + esc(p.caption) + '">' +
      '</div>';
    }).join('');
  }

  gridEl.addEventListener('click', function (e) {
    var b = e.target.closest('button[data-act]');
    if (!b) return;
    var id = b.closest('.ph').getAttribute('data-id');
    var i = photos.findIndex(function (p) { return p.id === id; });
    var act = b.getAttribute('data-act');
    if (act === 'cover') coverId = id;
    if (act === 'del') {
      photos.splice(i, 1);
      if (coverId === id) coverId = photos[0] ? photos[0].id : '';
    }
    if (act === 'left' && i > 0) photos.splice(i - 1, 0, photos.splice(i, 1)[0]);
    if (act === 'right' && i < photos.length - 1) photos.splice(i + 1, 0, photos.splice(i, 1)[0]);
    renderPhotos();
  });
  gridEl.addEventListener('input', function (e) {
    if (e.target.getAttribute('data-act') !== 'cap') return;
    var id = e.target.closest('.ph').getAttribute('data-id');
    var p = photos.find(function (x) { return x.id === id; });
    if (p) p.caption = e.target.value;
  });

  /* ---------- 끌어다 놓기 ---------- */
  var drop = document.getElementById('drop');
  var input = document.getElementById('photo-input');
  input.addEventListener('change', function () { addFiles(this.files); this.value = ''; });
  ['dragenter', 'dragover'].forEach(function (t) {
    drop.addEventListener(t, function (e) { e.preventDefault(); drop.classList.add('is-over'); });
  });
  ['dragleave', 'drop'].forEach(function (t) {
    drop.addEventListener(t, function (e) { e.preventDefault(); drop.classList.remove('is-over'); });
  });
  drop.addEventListener('drop', function (e) { addFiles(e.dataTransfer.files); });

  /* ---------- 폼 ---------- */
  function resetForm() {
    form.reset();
    field('id').value = '';
    field('date').value = todayStr();
    photos = []; coverId = '';
    errorEl.textContent = ''; statusEl.textContent = '';
    document.getElementById('form-title').textContent = '새 앨범 만들기';
    document.getElementById('submit-btn').textContent = '앨범 올리기';
    document.getElementById('cancel-btn').hidden = true;
    renderPhotos();
  }

  function editAlbum(id) {
    var a = Store.getAlbum(id);
    if (!a) return;
    field('id').value = a.id;
    field('title').value = a.title;
    field('date').value = a.date.slice(0, 10);
    field('description').value = a.description || '';
    photos = a.photos.map(function (p) { return { id: p.id, src: p.src, caption: p.caption || '' }; });
    coverId = a.cover_id;
    errorEl.textContent = ''; statusEl.textContent = '';
    document.getElementById('form-title').textContent = '앨범 수정';
    document.getElementById('submit-btn').textContent = '수정 저장';
    document.getElementById('cancel-btn').hidden = false;
    renderPhotos();
    form.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var title = field('title').value.trim();
    var date = field('date').value;
    if (!title) { errorEl.textContent = '앨범 제목을 입력하세요.'; field('title').focus(); return; }
    if (!date) { errorEl.textContent = '날짜를 선택하세요.'; field('date').focus(); return; }
    if (busy) { errorEl.textContent = '사진 처리가 끝날 때까지 잠시 기다려 주세요.'; return; }
    if (!photos.length) { errorEl.textContent = '사진을 한 장 이상 올려 주세요.'; return; }
    var album = {
      title: title,
      date: new Date(date + 'T12:00:00').toISOString(),
      description: field('description').value.trim(),
      photos: photos.map(function (p) { return { id: p.id, src: p.src, caption: p.caption.trim() }; }),
      cover_id: coverId
    };
    var id = field('id').value;
    if (id) album.id = id;
    var btn = document.getElementById('submit-btn'), label = btn.textContent;
    btn.disabled = true;
    btn.textContent = Store.isRemote() ? '사진 올리는 중…' : '저장 중…';
    errorEl.textContent = '';
    Store.saveAlbum(album).then(function () {
      btn.disabled = false;
      resetForm();
      renderList();
    }, function (err) {
      btn.disabled = false;
      btn.textContent = label;
      errorEl.textContent = err.message;
    });
  });

  document.getElementById('cancel-btn').addEventListener('click', resetForm);

  /* ---------- 올라간 앨범 목록 ---------- */
  function renderList() {
    var albums = Store.getAlbums();
    document.getElementById('album-count').textContent = albums.length + '개';
    document.getElementById('usage').hidden = Store.isRemote(); // Supabase 연결 시에는 브라우저 저장 공간 제한 없음
    var used = Store.usageMB();
    var pct = Math.min(100, used / LIMIT_MB * 100);
    document.getElementById('usage').innerHTML =
      '<div class="usage-top"><span>저장 공간</span><span class="num">' + used.toFixed(1) + ' / 약 ' + LIMIT_MB + ' MB</span></div>' +
      '<div class="usage-bar"><i style="width:' + pct.toFixed(1) + '%" class="' + (pct > 85 ? 'is-full' : '') + '"></i></div>';
    document.getElementById('admin-album-list').innerHTML = albums.length
      ? '<ul class="admin-list">' + albums.map(function (a) {
          return '<li><span class="al-thumb"><img src="' + esc(Gallery.cover(a)) + '" alt=""></span>' +
            '<div class="info"><strong>' + esc(a.title) + (a.sample ? ' <span class="sample-tag">샘플</span>' : '') + '</strong>' +
            '<small>' + Gallery.dateText(a.date) + ' · 사진 ' + a.photos.length + '장</small></div>' +
            '<div class="actions">' +
              '<button type="button" class="btn-text" data-view="' + esc(a.id) + '">보기</button>' +
              '<button type="button" class="btn-text" data-edit="' + esc(a.id) + '">수정</button>' +
              '<button type="button" class="btn-text danger" data-del="' + esc(a.id) + '">삭제</button>' +
            '</div></li>';
        }).join('') + '</ul>'
      : '<p class="empty">아직 올라간 앨범이 없습니다. 왼쪽에서 첫 앨범을 만들어 보세요.</p>';
  }

  document.getElementById('admin-album-list').addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (!b) return;
    var v = b.getAttribute('data-view'), ed = b.getAttribute('data-edit'), del = b.getAttribute('data-del');
    if (v) Gallery.open(Store.getAlbum(v), 0);
    if (ed) editAlbum(ed);
    if (del) {
      var a = Store.getAlbum(del);
      if (!a || !confirm('"' + a.title + '" 앨범과 사진 ' + a.photos.length + '장을 삭제할까요?')) return;
      Store.deleteAlbum(del).then(function () {
        if (field('id').value === del) resetForm();
        renderList();
      }, function (err) { alert(err.message); });
    }
  });

  resetForm();
  renderList();
});
