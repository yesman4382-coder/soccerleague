/* 문의·참가신청: 방문자가 신청서를 보내는 화면 (apply.html, apply.html?type=inquiry) */
Store.ready(function () {
  var esc = UI.esc;
  var form = document.getElementById('ap-form');
  var errorEl = document.getElementById('form-error');
  var main = document.getElementById('ap-main');
  var type = new URLSearchParams(location.search).get('type') === 'inquiry' ? 'inquiry' : 'join';

  var COPY = {
    join: {
      label: '하고 싶은 말 (선택)',
      placeholder: '예: 선수 인원, 주 훈련 장소, 희망하는 경기 시간 등',
      submit: '참가신청 보내기',
      steps: [['신청서 제출', '팀명·대학·연락처를 보내 주세요.'], ['운영진 확인', '신청 내용을 검토합니다.'], ['전화 안내', '참가 조건과 일정을 안내드립니다.'], ['참가 확정', '참가팀 페이지에 팀이 소개됩니다.']]
    },
    inquiry: {
      label: '문의 내용',
      placeholder: '궁금한 점을 자세히 적어 주세요.',
      submit: '문의 보내기',
      steps: [['문의 제출', '궁금한 점을 적어 보내 주세요.'], ['운영진 확인', '문의 내용을 확인합니다.'], ['답변 연락', '입력하신 번호로 답변드립니다.']]
    }
  };

  function field(n) { return form.elements[n]; }

  function setType(t) {
    type = t;
    document.querySelectorAll('.ap-tab').forEach(function (b) {
      var on = b.getAttribute('data-type') === t;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    var c = COPY[t];
    document.getElementById('msg-label').innerHTML = t === 'inquiry' ? c.label + ' <em>*</em>' : c.label;
    field('message').placeholder = c.placeholder;
    document.getElementById('ap-submit').innerHTML = c.submit + ' <span aria-hidden="true">→</span>';
    document.getElementById('ap-steps').innerHTML = c.steps.map(function (s, i) {
      return '<li><span class="num">' + String(i + 1).padStart(2, '0') + '</span><div><strong>' + s[0] + '</strong><small>' + s[1] + '</small></div></li>';
    }).join('');
    errorEl.textContent = '';
    history.replaceState(null, '', t === 'inquiry' ? '?type=inquiry' : location.pathname.split('/').pop());
  }

  document.querySelectorAll('.ap-tab').forEach(function (b) {
    b.addEventListener('click', function () { setType(b.getAttribute('data-type')); });
  });

  // 전화번호: 숫자만 받아서 010-1234-5678 모양으로
  function formatPhone(v) {
    var d = v.replace(/\D/g, '').slice(0, 11);
    if (d.length < 4) return d;
    if (d.startsWith('02')) return d.length < 6 ? d.slice(0, 2) + '-' + d.slice(2) : d.slice(0, 2) + '-' + d.slice(2, d.length - 4) + '-' + d.slice(-4);
    if (d.length < 8) return d.slice(0, 3) + '-' + d.slice(3);
    return d.slice(0, 3) + '-' + d.slice(3, d.length - 4) + '-' + d.slice(-4);
  }
  field('phone').addEventListener('input', function () { this.value = formatPhone(this.value); });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var team = field('team_name').value.trim();
    var univ = field('university').value.trim();
    var phone = field('phone').value.trim();
    var msg = field('message').value.trim();
    var fail = function (m, f) { errorEl.textContent = m; if (f) field(f).focus(); };
    if (!team) return fail('팀명을 입력하세요.', 'team_name');
    if (!univ) return fail('대학을 입력하세요.', 'university');
    if (!/^0\d{1,2}-\d{3,4}-\d{4}$/.test(phone)) return fail('연락 가능한 전화번호를 정확히 입력하세요. (예: 010-1234-5678)', 'phone');
    if (type === 'inquiry' && !msg) return fail('문의 내용을 입력하세요.', 'message');
    if (!field('agree').checked) return fail('개인정보 수집에 동의해 주세요.', 'agree');

    var btn = form.querySelector('[type=submit]'), label = btn.innerHTML;
    btn.disabled = true;
    btn.textContent = '보내는 중…';
    errorEl.textContent = '';
    Store.submitApplication({ type: type, team_name: team, university: univ, phone: phone, message: msg }).then(done, function (err) {
      btn.disabled = false;
      btn.innerHTML = label;
      fail(err.message);
    });
  });

  function done(a) {
    var isJoin = a.type === 'join';
    main.innerHTML =
      '<div class="ap-done">' +
        '<span class="ap-check" aria-hidden="true"><svg viewBox="0 0 24 24" width="34" height="34"><path d="M5 12.5 10 17.5 19 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></span>' +
        '<h2>' + (isJoin ? '참가신청이 접수되었습니다' : '문의가 접수되었습니다') + '</h2>' +
        '<p>운영진이 확인한 뒤 <b>' + esc(a.phone) + '</b> 번호로 연락드립니다.</p>' +
        '<dl class="ap-receipt">' +
          '<div><dt>접수번호</dt><dd class="num">' + esc(a.code) + '</dd></div>' +
          '<div><dt>구분</dt><dd>' + (isJoin ? '참가신청' : '문의') + '</dd></div>' +
          '<div><dt>팀명</dt><dd>' + esc(a.team_name) + '</dd></div>' +
          '<div><dt>대학</dt><dd>' + esc(a.university) + '</dd></div>' +
        '</dl>' +
        '<div class="ap-done-actions">' +
          '<a class="btn btn-accent" href="' + UI.page('index.html') + '">메인으로</a>' +
          '<a class="btn btn-line" href="' + UI.page('apply.html') + (isJoin ? '?type=inquiry' : '') + '">' + (isJoin ? '문의도 남기기' : '다른 문의 남기기') + '</a>' +
        '</div>' +
      '</div>';
    main.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  setType(type);
});
