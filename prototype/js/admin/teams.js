/* 운영진: 팀 등록·수정·삭제 */
Store.requireAdmin(function () {
  var esc = UI.esc;
  var form = document.getElementById('team-form');
  var errorEl = document.getElementById('form-error');
  var logoData = ''; // 현재 폼의 로고 (data URL)
  var photoData = ''; // 현재 폼의 팀 단체 사진 (data URL)

  function updatePhoto() {
    var box = document.getElementById('photo-preview');
    box.hidden = !photoData;
    box.querySelector('img').src = photoData || '';
  }

  // 단체 사진은 긴 변 1600px JPEG 로 줄여서 저장
  function resizePhoto(file, cb) {
    var reader = new FileReader();
    reader.onload = function () {
      var img = new Image();
      img.onload = function () {
        var scale = Math.min(1, 1600 / Math.max(img.width, img.height));
        var c = document.createElement('canvas');
        c.width = Math.round(img.width * scale); c.height = Math.round(img.height * scale);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        cb(c.toDataURL('image/jpeg', 0.8));
      };
      img.onerror = function () { cb(null); };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  }

  function field(name) { return form.elements[name]; }

  function currentDraft() {
    return {
      name: field('name').value.trim() || '팀 이름',
      short_name: field('short_name').value.trim(),
      color_primary: field('color_primary').value,
      color_secondary: field('color_secondary').value,
      logo: logoData
    };
  }

  function updatePreview() {
    var t = currentDraft();
    document.getElementById('badge-preview').innerHTML = UI.badge(t, 56) + '<span>' + esc(t.name) + '</span>';
    document.getElementById('logo-remove').hidden = !logoData;
  }

  // 로고 이미지를 128px 정사각형으로 줄여서 저장 (용량 절약)
  function resizeImage(file, cb) {
    var reader = new FileReader();
    reader.onload = function () {
      var img = new Image();
      img.onload = function () {
        var size = 128, c = document.createElement('canvas');
        c.width = c.height = size;
        var scale = Math.min(size / img.width, size / img.height);
        var w = img.width * scale, h = img.height * scale;
        c.getContext('2d').drawImage(img, (size - w) / 2, (size - h) / 2, w, h);
        cb(c.toDataURL('image/png'));
      };
      img.onerror = function () { cb(null); };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  }

  function resetForm() {
    form.reset();
    field('id').value = '';
    logoData = '';
    photoData = '';
    updatePhoto();
    errorEl.textContent = '';
    document.getElementById('form-title').textContent = '새 팀 등록';
    document.getElementById('submit-btn').textContent = '등록하기';
    document.getElementById('cancel-btn').hidden = true;
    updatePreview();
  }

  function editTeam(id) {
    var t = Store.getTeam(id);
    if (!t) return;
    field('id').value = t.id;
    field('name').value = t.name;
    field('short_name').value = t.short_name || '';
    field('university').value = t.university || '';
    field('color_primary').value = t.color_primary || '#2B302C';
    field('color_secondary').value = t.color_secondary || '#F4F5F0';
    field('intro').value = t.intro || '';
    field('motto').value = t.motto || '';
    field('photo_file').value = '';
    photoData = t.photo || '';
    updatePhoto();
    field('logo_file').value = '';
    logoData = t.logo || '';
    errorEl.textContent = '';
    document.getElementById('form-title').textContent = '팀 정보 수정';
    document.getElementById('submit-btn').textContent = '수정 저장';
    document.getElementById('cancel-btn').hidden = false;
    updatePreview();
    form.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function renderList() {
    var teams = Store.getTeams();
    document.getElementById('team-count').textContent = teams.length + '팀';
    document.getElementById('admin-team-list').innerHTML = teams.length
      ? '<ul class="admin-list">' + teams.map(function (t) {
          return '<li>' + UI.badge(t, 40) +
            '<div class="info"><strong>' + esc(t.name) + (t.sample ? ' <span class="sample-tag">샘플</span>' : '') + '</strong>' +
            '<small>' + esc(t.university || '') + '</small></div>' +
            '<div class="actions">' +
              '<button type="button" class="btn-text" data-edit="' + esc(t.id) + '">수정</button>' +
              '<button type="button" class="btn-text danger" data-del="' + esc(t.id) + '">삭제</button>' +
            '</div></li>';
        }).join('') + '</ul>'
      : '<p class="empty">아직 등록된 팀이 없습니다. 왼쪽에서 첫 팀을 등록하세요.</p>';
    document.getElementById('sample-clear').disabled = !Store.hasSample();
  }

  /* 이벤트 */
  ['name', 'short_name', 'color_primary', 'color_secondary'].forEach(function (n) {
    field(n).addEventListener('input', updatePreview);
  });

  field('logo_file').addEventListener('change', function () {
    var f = this.files[0];
    if (!f) return;
    if (f.size > 5 * 1024 * 1024) {
      errorEl.textContent = '로고 파일은 5MB 이하만 올릴 수 있습니다.';
      this.value = '';
      return;
    }
    resizeImage(f, function (data) {
      if (!data) { errorEl.textContent = '이미지를 읽을 수 없습니다. 다른 파일을 선택하세요.'; return; }
      logoData = data;
      errorEl.textContent = '';
      updatePreview();
    });
  });

  document.getElementById('logo-remove').addEventListener('click', function () {
    logoData = '';
    field('logo_file').value = '';
    updatePreview();
  });

  field('photo_file').addEventListener('change', function () {
    var f = this.files[0];
    if (!f) return;
    if (f.size > 15 * 1024 * 1024) { errorEl.textContent = '사진은 15MB 이하만 올릴 수 있습니다.'; this.value = ''; return; }
    resizePhoto(f, function (data) {
      if (!data) { errorEl.textContent = '사진을 읽을 수 없습니다. 다른 파일을 선택하세요.'; return; }
      photoData = data;
      errorEl.textContent = '';
      updatePhoto();
    });
  });
  document.getElementById('photo-remove').addEventListener('click', function () {
    photoData = '';
    field('photo_file').value = '';
    updatePhoto();
  });

  document.getElementById('cancel-btn').addEventListener('click', resetForm);

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var name = field('name').value.trim();
    var univ = field('university').value.trim();
    if (!name) { errorEl.textContent = '팀 이름을 입력하세요.'; field('name').focus(); return; }
    if (!univ) { errorEl.textContent = '소속 대학을 입력하세요.'; field('university').focus(); return; }
    var team = {
      name: name,
      short_name: field('short_name').value.trim(),
      university: univ,
      color_primary: field('color_primary').value,
      color_secondary: field('color_secondary').value,
      logo: logoData,
      intro: field('intro').value.trim(),
      motto: field('motto').value.trim(),
      photo: photoData
    };
    var id = field('id').value;
    if (id) team.id = id;
    var btn = document.getElementById('submit-btn'), label = btn.textContent;
    btn.disabled = true;
    btn.textContent = '저장 중…';
    errorEl.textContent = '';
    Store.saveTeam(team).then(function () {
      btn.disabled = false;
      resetForm();
      renderList();
    }, function (err) {
      btn.disabled = false;
      btn.textContent = label;
      errorEl.textContent = err.message;
    });
  });

  document.getElementById('admin-team-list').addEventListener('click', function (e) {
    var editId = e.target.getAttribute('data-edit');
    var delId = e.target.getAttribute('data-del');
    if (editId) editTeam(editId);
    if (delId) {
      var t = Store.getTeam(delId);
      if (!t || !confirm('"' + t.name + '" 팀을 삭제할까요?')) return;
      Store.deleteTeam(delId).then(function () {
        if (field('id').value === delId) resetForm();
        renderList();
      }, function (err) { alert(err.message); });
    }
  });

  /* 샘플 데이터: Supabase 연결 전(미리보기 모드)에만 보임 */
  var sampleBox = document.getElementById('sample-box');
  sampleBox.hidden = Store.isRemote();
  document.getElementById('sample-load').addEventListener('click', function () {
    if (Store.sampleComplete()) { alert('샘플 데이터가 이미 들어 있습니다.'); return; }
    Store.loadSample();
    renderList();
    alert('샘플 데이터를 넣었습니다. 메인 페이지에서 확인해 보세요.');
  });

  document.getElementById('sample-clear').addEventListener('click', function () {
    if (!confirm('샘플 팀·경기·공지·앨범을 모두 지울까요? 직접 등록한 팀은 그대로 남습니다.')) return;
    Store.clearSample();
    renderList();
  });

  /* 이 브라우저에 저장해 둔 데이터를 Supabase 로 옮기기 (남은 데이터가 있을 때만 보임) */
  var moveBox = document.getElementById('move-box');
  var left = Store.leftovers();
  if (left) {
    moveBox.hidden = false;
    document.getElementById('move-summary').textContent =
      '팀 ' + left.teams.length + '개 · 공지 ' + left.notices.length + '건 · 앨범 ' + left.albums.length + '개 · 신청서 ' + left.applications.length + '건 (샘플 제외)';
    document.getElementById('move-run').addEventListener('click', function () {
      if (!confirm('이 브라우저에 저장된 데이터를 Supabase 로 옮길까요?\n이미 같은 이름으로 등록된 팀은 건너뜁니다.')) return;
      var btn = this, st = document.getElementById('move-status');
      btn.disabled = true;
      Store.importLocal(function (msg) { st.textContent = '옮기는 중… ' + msg; }).then(function (n) {
        st.textContent = '완료: 팀 ' + n.teams + '개, 공지 ' + n.notices + '건, 앨범 ' + n.albums + '개, 신청서 ' + n.applications + '건을 옮겼습니다.';
        renderList();
        UI.refreshAppCount();
      }, function (err) {
        st.textContent = '중간에 멈췄습니다: ' + err.message + ' (다시 누르면 남은 것부터 이어서 옮깁니다)';
        btn.disabled = false;
      });
    });
  }

  updatePreview();
  renderList();

  // 신청 관리에서 [참가팀으로 등록]을 누르고 온 경우: 팀명·대학을 미리 채워 둠
  var pre = new URLSearchParams(location.search);
  if (pre.get('edit')) editTeam(pre.get('edit'));
  if (pre.get('name')) {
    field('name').value = pre.get('name');
    field('university').value = pre.get('univ') || '';
    updatePreview();
    errorEl.textContent = '';
    document.getElementById('form-title').textContent = '새 팀 등록 (참가신청에서 가져옴)';
    field('short_name').focus();
  }
});
