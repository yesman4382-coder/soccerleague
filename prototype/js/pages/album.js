/* 리그 앨범 페이지: 앨범 목록 (첫 앨범은 크게) + 사진 보기 */
Store.ready(function () {
  var esc = UI.esc;
  var albums = Store.getAlbums();
  var grid = document.getElementById('album-grid');
  var total = albums.reduce(function (s, a) { return s + a.photos.length; }, 0);

  document.getElementById('al-sum').innerHTML = albums.length
    ? '앨범 <b class="num">' + albums.length + '</b><span></span>사진 <b class="num">' + total + '</b>'
    : '';

  if (!albums.length) {
    grid.innerHTML =
      '<div class="al-empty">' +
        '<span class="sa-empty-icon">' + Gallery.ICON_CAM.replace(/16/g, '32') + '</span>' +
        '<strong>아직 올라온 앨범이 없습니다</strong>' +
        '<p>경기가 시작되면 현장 사진이 이곳에 차곡차곡 쌓입니다.</p>' +
      '</div>';
    return;
  }

  grid.innerHTML = '<div class="al-grid">' + albums.map(function (a, i) {
    var strip = a.photos.slice(0, 4).map(function (p) {
      return '<span><img src="' + esc(p.src) + '" alt="" loading="lazy"></span>';
    }).join('');
    return '<button type="button" class="al-card' + (i === 0 ? ' is-lead' : '') + '" data-id="' + esc(a.id) + '">' +
      '<span class="al-cover">' +
        '<img src="' + esc(Gallery.cover(a)) + '" alt="" loading="lazy">' +
        '<span class="sa-shade"></span>' +
        '<span class="sa-count">' + Gallery.ICON_CAM + '<b class="num">' + a.photos.length + '</b></span>' +
        (i === 0 ? '<span class="sa-tag al-tag">최신 앨범</span>' : '') +
        '<span class="al-view">사진 보기 <i aria-hidden="true">→</i></span>' +
      '</span>' +
      '<span class="al-info">' +
        '<small class="num">' + Gallery.dateText(a.date) + '</small>' +
        '<strong>' + esc(a.title) + '</strong>' +
        (a.description ? '<span class="al-desc">' + esc(a.description) + '</span>' : '') +
        (i === 0 && a.photos.length > 1 ? '<span class="al-strip">' + strip + '</span>' : '') +
      '</span>' +
    '</button>';
  }).join('') + '</div>';

  var byId = {};
  albums.forEach(function (a) { byId[a.id] = a; });
  grid.addEventListener('click', function (e) {
    var c = e.target.closest('.al-card');
    if (c) {
      Gallery.open(byId[c.getAttribute('data-id')], 0);
      history.replaceState(null, '', '?album=' + encodeURIComponent(c.getAttribute('data-id')));
    }
  });

  // 링크로 들어온 경우 (?album=...) 바로 열기
  var want = new URLSearchParams(location.search).get('album');
  if (want && byId[want]) Gallery.open(byId[want], 0);
});
