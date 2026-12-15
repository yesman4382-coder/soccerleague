/* 운영진: 문의·참가신청 확인과 관리 */
Store.requireAdmin(function () {
  var esc = UI.esc;
  var STATUS = [
    ['new', '새 신청'],
    ['review', '확인 중'],
    ['done', '처리 완료'],
    ['rejected', '반려']
  ];
  var STATUS_LABEL = {};
  STATUS.forEach(function (s) { STATUS_LABEL[s[0]] = s[1]; });
  var TYPE_LABEL = { join: '참가신청', inquiry: '문의' };
  var view = { type: '', status: '', q: '' };

  function pad2(n) { return String(n).padStart(2, '0'); }
  function when(iso) {
    var d = new Date(iso);
    return d.getFullYear() + '.' + pad2(d.getMonth() + 1) + '.' + pad2(d.getDate()) + ' ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes());
  }
  function ago(iso) {
    var m = Math.floor((Date.now() - new Date(iso).getTime()) / 60000);
    if (m < 1) return '방금';
    if (m < 60) return m + '분 전';
    if (m < 1440) return Math.floor(m / 60) + '시간 전';
    return Math.floor(m / 1440) + '일 전';
  }

  /* ---------- 숫자 요약 ---------- */
  function renderStats(all) {
    var c = function (f) { return all.filter(f).length; };
    var cards = [
      ['전체', all.length, ''],
      ['새 신청', c(function (a) { return a.status === 'new'; }), 'is-new'],
      ['확인 중', c(function (a) { return a.status === 'review'; }), ''],
      ['참가신청', c(function (a) { return a.type === 'join'; }), ''],
      ['문의', c(function (a) { return a.type === 'inquiry'; }), '']
    ];
    document.getElementById('aa-stats').innerHTML = cards.map(function (x) {
      return '<div class="aa-stat ' + x[2] + '"><span>' + x[0] + '</span><b class="num">' + x[1] + '</b></div>';
    }).join('');
  }

  /* ---------- 거르기 ---------- */
  function chips(el, list, key) {
    el.innerHTML = list.map(function (x) {
      return '<button type="button" data-v="' + x[0] + '" class="' + (view[key] === x[0] ? 'is-on' : '') + '">' + x[1] + '</button>';
    }).join('');
  }
  var typeEl = document.getElementById('aa-type'), statusEl = document.getElementById('aa-status');
  function renderChips() {
    chips(typeEl, [['', '전체'], ['join', '참가신청'], ['inquiry', '문의']], 'type');
    chips(statusEl, [['', '모든 상태']].concat(STATUS), 'status');
  }
  typeEl.addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) { view.type = b.getAttribute('data-v'); render(); } });
  statusEl.addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) { view.status = b.getAttribute('data-v'); render(); } });
  var search = document.getElementById('aa-search');
  search.addEventListener('submit', function (e) { e.preventDefault(); view.q = search.elements.q.value.trim(); render(); });
  search.elements.q.addEventListener('input', function () { view.q = this.value.trim(); render(); });

  /* ---------- 목록 ---------- */
  function card(a) {
    var digits = a.phone.replace(/\D/g, '');
    return '<article class="aa-card st-' + esc(a.status) + '" data-id="' + esc(a.id) + '">' +
      '<div class="aa-main">' +
        '<div class="aa-tags">' +
          '<span class="aa-type t-' + esc(a.type) + '">' + TYPE_LABEL[a.type] + '</span>' +
          '<span class="aa-status">' + STATUS_LABEL[a.status] + '</span>' +
          (a.sample ? '<span class="sample-tag">샘플</span>' : '') +
        '</div>' +
        '<h3>' + esc(a.team_name) + '<small>' + esc(a.university) + '</small></h3>' +
        '<p class="aa-phone"><a href="tel:' + esc(digits) + '" class="num">' + esc(a.phone) + '</a>' +
          '<button type="button" class="btn-text" data-copy="' + esc(a.phone) + '">복사</button></p>' +
        (a.message ? '<p class="aa-msg">' + esc(a.message) + '</p>' : '<p class="aa-msg is-none">남긴 말 없음</p>') +
        '<p class="aa-meta"><span class="num">' + esc(a.code || '') + '</span><span>' + when(a.created_at) + ' · ' + ago(a.created_at) + '</span>' +
          (a.updated_at ? '<span>최근 처리 ' + when(a.updated_at) + '</span>' : '') + '</p>' +
      '</div>' +
      '<div class="aa-side form">' +
        '<label>처리 상태' +
          '<select data-act="status">' + STATUS.map(function (s) {
            return '<option value="' + s[0] + '"' + (a.status === s[0] ? ' selected' : '') + '>' + s[1] + '</option>';
          }).join('') + '</select>' +
        '</label>' +
        '<label>운영진 메모' +
          '<textarea data-act="memo" rows="3" maxlength="300" placeholder="예: 12/15 통화 완료, 회비 안내함">' + esc(a.memo || '') + '</textarea>' +
        '</label>' +
        '<div class="aa-actions">' +
          (a.type === 'join'
            ? '<a class="btn-text" href="' + UI.page('admin-teams.html') + '?name=' + encodeURIComponent(a.team_name) + '&univ=' + encodeURIComponent(a.university) + '" title="이 신청 내용으로 팀 등록 화면 열기">참가팀으로 등록 →</a>'
            : '') +
          '<button type="button" class="btn-text danger" data-act="del">삭제</button>' +
        '</div>' +
        '<span class="aa-saved" aria-live="polite"></span>' +
      '</div>' +
    '</article>';
  }

  function render() {
    var all = Store.getApplications();
    renderStats(all);
    renderChips();
    var q = view.q.toLowerCase(), qd = view.q.replace(/\D/g, '');
    var list = all.filter(function (a) {
      if (view.type && a.type !== view.type) return false;
      if (view.status && a.status !== view.status) return false;
      if (q && (a.team_name + ' ' + a.university).toLowerCase().indexOf(q) < 0 && !(qd && a.phone.replace(/\D/g, '').indexOf(qd) > -1)) return false;
      return true;
    });
    document.getElementById('aa-list').innerHTML = list.length
      ? list.map(card).join('')
      : '<p class="empty">' + (all.length ? '조건에 맞는 신청서가 없습니다.' : '아직 들어온 신청서가 없습니다.') + '</p>';
  }

  var listEl = document.getElementById('aa-list');
  function flash(cardEl, msg) {
    var s = cardEl.querySelector('.aa-saved');
    s.textContent = msg;
    clearTimeout(s._t);
    s._t = setTimeout(function () { s.textContent = ''; }, 1600);
  }
  listEl.addEventListener('change', function (e) {
    if (e.target.getAttribute('data-act') !== 'status') return;
    var c = e.target.closest('.aa-card');
    var id = c.getAttribute('data-id');
    Store.updateApplication(id, { status: e.target.value }).then(function () {
      var again = listEl.querySelector('[data-id="' + id + '"]');
      if (again) flash(again, '상태를 바꿨습니다');
    }, function (err) { alert('저장하지 못했습니다: ' + err.message); });
    render(); // 화면은 바로 바꿈
    UI.refreshAppCount();
  });
  // 메모는 입력을 멈추면 자동 저장
  listEl.addEventListener('input', function (e) {
    if (e.target.getAttribute('data-act') !== 'memo') return;
    var c = e.target.closest('.aa-card'), t = e.target;
    clearTimeout(t._t);
    t._t = setTimeout(function () {
      Store.updateApplication(c.getAttribute('data-id'), { memo: t.value.trim() }).then(function () {
        flash(c, '메모 저장됨');
      }, function (err) { flash(c, '메모 저장 실패: ' + err.message); });
    }, 600);
  });
  listEl.addEventListener('click', function (e) {
    var copy = e.target.closest('[data-copy]');
    if (copy) {
      var v = copy.getAttribute('data-copy');
      (navigator.clipboard ? navigator.clipboard.writeText(v) : Promise.reject()).then(function () {
        copy.textContent = '복사됨'; setTimeout(function () { copy.textContent = '복사'; }, 1200);
      }, function () { prompt('전화번호를 복사하세요', v); });
      return;
    }
    var del = e.target.closest('[data-act="del"]');
    if (del) {
      var c = del.closest('.aa-card');
      var a = Store.getApplication(c.getAttribute('data-id'));
      if (!a || !confirm('"' + a.team_name + '"의 ' + TYPE_LABEL[a.type] + '을(를) 삭제할까요?\n삭제하면 되돌릴 수 없습니다.')) return;
      Store.deleteApplication(a.id).catch(function (err) { alert('삭제하지 못했습니다: ' + err.message); location.reload(); });
      render();
      UI.refreshAppCount();
    }
  });

  render();
});
