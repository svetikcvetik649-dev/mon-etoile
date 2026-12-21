/* Mon Etoile - галерея: видеоряды фотографий по номерам и просмотрщик */
(function () {
  'use strict';

  var doc = document;
  function qs(s, c) { return (c || doc).querySelector(s); }
  function qsa(s, c) { return Array.prototype.slice.call((c || doc).querySelectorAll(s)); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  }
  function lock(on) { doc.body.classList.toggle('is-locked', on); }

  var PHOTOS = window.MONETOILE_PHOTOS || [];
  var rowsEl = qs('#gallery-rows');
  if (!rowsEl || !PHOTOS.length) return;

  var filtersEl = qs('#gallery-filters');
  var countEl = qs('#gallery-count');
  var CAT_ORDER = ['antre', 'swans', 'carnival', 'samba', 'brazil', 'east', 'khokhloma', 'cancan', 'latin', 'wild', 'boogie', 'gypsy', 'russian', 'gatsby', 'newyear', 'sinatra', 'led', 'snegurochki', 'snowbirds'];
  var CAT_NAMES = {
    antre: 'Антре',
    swans: 'Лебеди',
    carnival: 'Бразильский карнавал',
    samba: 'Бразильская самба',
    cancan: 'Кан-кан',
    latin: 'Латина',
    brazil: 'Бразилия',
    east: 'Восток',
    khokhloma: 'Хохлома',
    wild: 'Дикие танцы',
    boogie: 'Буги-вуги',
    gypsy: 'Цыганский',
    russian: 'Русский',
    gatsby: 'Гетсби',
    newyear: 'Новогодний',
    sinatra: '9 Мая',
    led: 'LED-шоу',
    snegurochki: 'Снегурочки',
    snowbirds: 'Снежные птицы'
  };
  var photosByCat = {};
  PHOTOS.forEach(function (p) { (photosByCat[p.cat] = photosByCat[p.cat] || []).push(p); });
  var CATS = CAT_ORDER.map(function (c) {
    return { id: c, name: CAT_NAMES[c], count: (photosByCat[c] || []).length };
  }).filter(function (c) { return c.count > 0; });

  var ICON_PREV = '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var ICON_NEXT = '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var ICON_PLUS = '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>';
  function pad(n) { return (n < 10 ? '0' : '') + n; }

  function photoHTML(p, cat, i) {
    var ar = (p.sw / p.sh).toFixed(4);
    return '<button type="button" class="gphoto" style="--ar:' + ar + ';--i:' + Math.min(i, 12) + '" data-photo="' + esc(cat) + '" data-idx="' + i + '" aria-label="Открыть фото: ' + esc(p.alt) + '">' +
      '<img src="' + p.sm + '" srcset="' + p.sm + ' ' + p.sw + 'w, ' + p.lg + ' ' + p.w + 'w" sizes="(max-width: 760px) 46vw, 32vw" alt="' + esc(p.alt) + '" loading="lazy" decoding="async" width="' + p.sw + '" height="' + p.sh + '">' +
      '<span class="gphoto__zoom" aria-hidden="true">' + ICON_PLUS + '</span>' +
      '<span class="gphoto__cap">' + esc(p.alt) + '</span>' +
    '</button>';
  }

  rowsEl.innerHTML = CATS.map(function (c, idx) {
    var list = photosByCat[c.id] || [];
    return '<section class="vrow grow" id="gallery-row-' + c.id + '" aria-label="' + esc(c.name) + '">' +
      '<header class="vrow__head">' +
        '<div class="vrow__title-wrap">' +
          '<span class="vrow__num" aria-hidden="true">' + pad(idx + 1) + '</span>' +
          '<h2 class="vrow__title">' + esc(c.name) + '</h2>' +
          '<span class="vrow__count">' + c.count + ' фото</span>' +
        '</div>' +
        '<div class="vrow__nav">' +
          '<button type="button" class="strip-btn" data-grow-prev aria-label="Предыдущие фото: ' + esc(c.name) + '">' + ICON_PREV + '</button>' +
          '<button type="button" class="strip-btn" data-grow-next aria-label="Следующие фото: ' + esc(c.name) + '">' + ICON_NEXT + '</button>' +
        '</div>' +
      '</header>' +
      '<div class="grow__track" tabindex="0" aria-label="Фото: ' + esc(c.name) + '">' +
        list.map(function (p, i) { return photoHTML(p, c.id, i); }).join('') +
      '</div>' +
    '</section>';
  }).join('');

  if (countEl) countEl.textContent = PHOTOS.length + ' фото · ' + CATS.length + ' номеров';
  if (filtersEl) {
    filtersEl.innerHTML = CATS.map(function (c) {
      return '<a class="chip" href="#gallery-row-' + c.id + '">' + esc(c.name) + ' <sup>' + c.count + '</sup></a>';
    }).join('');
  }

  qsa('.grow', rowsEl).forEach(function (row) {
    var track = qs('.grow__track', row);
    var prevBtn = qs('[data-grow-prev]', row);
    var nextBtn = qs('[data-grow-next]', row);
    if (!track) return;
    var step = function () {
      var first = qs('.gphoto', track);
      return first ? first.offsetWidth + 16 : 380;
    };
    var updateNav = function () {
      if (!prevBtn || !nextBtn) return;
      var max = track.scrollWidth - track.clientWidth - 2;
      prevBtn.disabled = track.scrollLeft <= 2;
      nextBtn.disabled = track.scrollLeft >= max;
    };
    if (prevBtn) prevBtn.addEventListener('click', function () { track.scrollBy({ left: -step(), behavior: 'smooth' }); });
    if (nextBtn) nextBtn.addEventListener('click', function () { track.scrollBy({ left: step(), behavior: 'smooth' }); });
    track.addEventListener('scroll', updateNav, { passive: true });
    window.addEventListener('resize', updateNav);
    updateNav();
  });

  /* ---------- Просмотрщик ---------- */
  var lb = qs('#lightbox');
  if (!lb) return;
  var lbImg = qs('#lightbox-img', lb);
  var lbCap = qs('#lightbox-cap', lb);
  var lbCount = qs('#lightbox-count', lb);
  var lbClose = qs('.lightbox__close', lb);
  var idx = -1;
  var visible = [];
  var lastFocus = null;
  var touchX = null;

  function getFocusable(container) {
    var sel = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
    return qsa(sel, container).filter(function (el) {
      return el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden';
    });
  }

  function show(i) {
    if (!visible.length) return;
    idx = (i % visible.length + visible.length) % visible.length;
    var p = visible[idx];
    lb.classList.add('is-switching');
    lbImg.onload = function () { lb.classList.remove('is-switching'); };
    lbImg.src = p.lg;
    lbImg.alt = p.alt;
    lbCap.textContent = p.alt;
    lbCount.textContent = (idx + 1) + ' / ' + visible.length + ' · ' + CAT_NAMES[p.cat];
    var preloadFull = window.innerWidth > 760;
    [idx - 1, idx + 1].forEach(function (n) {
      var q = visible[(n + visible.length) % visible.length];
      if (q) { var im = new Image(); im.src = preloadFull ? q.lg : q.sm; }
    });
  }
  function openLB(cat, i) {
    visible = photosByCat[cat] || [];
    if (!visible.length) return;
    lastFocus = doc.activeElement;
    lb.classList.add('is-open');
    lb.setAttribute('aria-hidden', 'false');
    lock(true);
    show(i);
    if (lbClose) window.setTimeout(function () { lbClose.focus(); }, 60);
  }
  function closeLB() {
    if (!lb.classList.contains('is-open')) return;
    lb.classList.remove('is-open');
    lb.setAttribute('aria-hidden', 'true');
    lock(false);
    if (lastFocus && typeof lastFocus.focus === 'function') lastFocus.focus();
  }

  rowsEl.addEventListener('click', function (e) {
    var item = e.target.closest('[data-photo]');
    if (!item) return;
    openLB(item.getAttribute('data-photo'), parseInt(item.getAttribute('data-idx'), 10) || 0);
  });

  qsa('[data-lb-close]', lb).forEach(function (el) { el.addEventListener('click', closeLB); });
  var prev = qs('[data-lb-prev]', lb);
  var next = qs('[data-lb-next]', lb);
  if (prev) prev.addEventListener('click', function () { show(idx - 1); });
  if (next) next.addEventListener('click', function () { show(idx + 1); });

  doc.addEventListener('keydown', function (e) {
    if (!lb.classList.contains('is-open')) return;
    if (e.key === 'Escape') { closeLB(); return; }
    if (e.key === 'ArrowLeft') { show(idx - 1); return; }
    if (e.key === 'ArrowRight') { show(idx + 1); return; }
    if (e.key === 'Tab') {
      var items = getFocusable(lb);
      if (!items.length) { e.preventDefault(); return; }
      var first = items[0], last = items[items.length - 1];
      var active = doc.activeElement;
      if (e.shiftKey) {
        if (active === first || !lb.contains(active)) { e.preventDefault(); last.focus(); }
      } else if (active === last || !lb.contains(active)) {
        e.preventDefault(); first.focus();
      }
    }
  });

  lb.addEventListener('touchstart', function (e) {
    touchX = e.changedTouches[0].clientX;
  }, { passive: true });
  lb.addEventListener('touchend', function (e) {
    if (touchX === null) return;
    var dx = e.changedTouches[0].clientX - touchX;
    touchX = null;
    if (Math.abs(dx) > 50) show(dx < 0 ? idx + 1 : idx - 1);
  }, { passive: true });
})();
