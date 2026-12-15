/* 운영진: 공지 쓰기·수정·삭제 */
Store.requireAdmin(function () {
  var esc = UI.esc;
  var form = document.getElementById('notice-form');
  var errorEl = document.getElementById('form-error');
  function field(n) { return form.elements[n]; }
  function dateText(iso) {
    var d = new Date(iso);
    return d.getFullYear() + '.' + String(d.getMonth() + 1).padStart(2, '0') + '.' + String(d.getDate()).padStart(2, '0');
  }

  function resetForm() {
    form.reset();
    field('id').value = '';
    errorEl.textContent = '';
    document.getElementById('form-title').textContent = '새 공지 쓰기';
    document.getElementById('submit-btn').textContent = '등록하기';
    document.getElementById('cancel-btn').hidden = true;
  }

  function editNotice(id) {
    var n = Store.getNotice(id);
    if (!n) return;
    field('id').value = n.id;
    field('title').value = n.title;
    field('body').value = n.body || '';
    field('pinned').checked = !!n.pinned;
    errorEl.textContent = '';
    document.getElementById('form-title').textContent = '공지 수정';
    document.getElementById('submit-btn').textContent = '수정 저장';
    document.getElementById('cancel-btn').hidden = false;
    form.scrollIntoView({ behavior: 'smooth', block: 'start' });
    field('title').focus();
  }

  function renderList() {
    var list = Store.getNotices();
    document.getElementById('notice-count').textContent = list.length + '건';
    document.getElementById('admin-notice-list').innerHTML = list.length
      ? '<ul class="admin-list">' + list.map(function (n) {
          return '<li><div class="info"><strong>' +
              (n.pinned ? '<span class="nb-pin">중요</span> ' : '') + esc(n.title) +
              (n.sample ? ' <span class="sample-tag">샘플</span>' : '') + '</strong>' +
            '<small>' + dateText(n.created_at) + (n.updated_at ? ' · 수정 ' + dateText(n.updated_at) : '') + '</small></div>' +
            '<div class="actions">' +
              '<a class="btn-text" href="' + UI.page('notices.html') + '?id=' + encodeURIComponent(n.id) + '">보기</a>' +
              '<button type="button" class="btn-text" data-edit="' + esc(n.id) + '">수정</button>' +
              '<button type="button" class="btn-text danger" data-del="' + esc(n.id) + '">삭제</button>' +
            '</div></li>';
        }).join('') + '</ul>'
      : '<p class="empty">아직 등록된 공지가 없습니다. 왼쪽에서 첫 공지를 써 보세요.</p>';
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var title = field('title').value.trim();
    var body = field('body').value.replace(/\s+$/, '');
    if (!title) { errorEl.textContent = '제목을 입력하세요.'; field('title').focus(); return; }
    if (!body.trim()) { errorEl.textContent = '내용을 입력하세요.'; field('body').focus(); return; }
    var notice = { title: title, body: body, pinned: field('pinned').checked };
    var id = field('id').value;
    if (id) notice.id = id;
    var btn = document.getElementById('submit-btn'), label = btn.textContent;
    btn.disabled = true;
    btn.textContent = '저장 중…';
    errorEl.textContent = '';
    Store.saveNotice(notice).then(function (saved) {
      btn.disabled = false;
      resetForm();
      renderList();
      if (!id && confirm('공지를 등록했습니다. 공지사항 페이지에서 확인할까요?')) {
        location.href = UI.page('notices.html') + '?id=' + encodeURIComponent(saved.id);
      }
    }, function (err) {
      btn.disabled = false;
      btn.textContent = label;
      errorEl.textContent = err.message;
    });
  });

  document.getElementById('cancel-btn').addEventListener('click', resetForm);

  document.getElementById('admin-notice-list').addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (!b) return;
    var ed = b.getAttribute('data-edit'), del = b.getAttribute('data-del');
    if (ed) editNotice(ed);
    if (del) {
      var n = Store.getNotice(del);
      if (!n || !confirm('"' + n.title + '" 공지를 삭제할까요?')) return;
      Store.deleteNotice(del).then(function () {
        if (field('id').value === del) resetForm();
        renderList();
      }, function (err) { alert(err.message); });
    }
  });

  resetForm();
  renderList();
});
