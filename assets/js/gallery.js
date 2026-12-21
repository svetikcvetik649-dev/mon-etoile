/* Mon Etoile - галерея: фильтры, сетка и просмотрщик фотографий */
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
  var grid = qs('#gallery-grid');
  if (!grid || !PHOTOS.length) return;

  var filtersEl = qs('#gallery-filters');
  var foldersEl = qs('#gallery-folders');
  var backEl = qs('#gallery-back');
  var countEl = qs('#gallery-count');
  var CAT_ORDER = ['antre', 'carnival', 'east', 'brazil', 'cancan', 'latin', 'wild', 'boogie', 'khokhloma', 'gypsy', 'russian', 'gatsby', 'swans', 'newyear', 'snegurochki', 'sinatra', 'led'];
  var CAT_NAMES = {
    antre: 'Антре',
    carnival: 'Бразильский карнавал',
    east: 'Восток',
    brazil: 'Бразилия',
    cancan: 'Кан-кан',
    latin: 'Латина',
    wild: 'Дикие танцы',
    boogie: 'Буги-вуги',
    khokhloma: 'Хохлома',
    gypsy: 'Цыганский',
    russian: 'Русский',
    gatsby: 'Гетсби',
    swans: 'Лебеди',
    newyear: 'Новогодний',
    snegurochki: 'Снегурочки',
    sinatra: '9 Мая',
    led: 'LED-шоу'
  };
  var CATS = CAT_ORDER.map(function (c) {
    return { id: c, name: CAT_NAMES[c], count: PHOTOS.filter(function (p) { return p.cat === c; }).length };
  }).filter(function (c) { return c.count > 0; });

  var current = 'all';
  var visible = [];
  var ICON_PLUS = '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>';

  /* Категория из ссылки вида gallery.html?cat=carnival */
  try {
    var wanted = new URLSearchParams(window.location.search).get('cat');
    if (wanted && CATS.some(function (c) { return c.id === wanted; })) current = wanted;
  } catch (err) {}

  function itemHTML(p, i) {
    return '<button type="button" class="pitem card-enter" style="--i:' + Math.min(i, 14) + '" data-idx="' + i + '" aria-label="Открыть фото: ' + esc(p.alt) + '">' +
      '<img src="' + p.sm + '" srcset="' + p.sm + ' ' + p.sw + 'w, ' + p.lg + ' ' + p.w + 'w" sizes="(max-width: 760px) 48vw, (max-width: 1100px) 31vw, 23vw" alt="' + esc(p.alt) + '" loading="lazy" decoding="async" width="' + p.sw + '" height="' + p.sh + '">' +
      '<span class="pitem__zoom" aria-hidden="true">' + ICON_PLUS + '</span>' +
      '<span class="pitem__cap">' + esc(p.alt) + '</span>' +
    '</button>';
  }

  function folderHTML(c, idx) {
    var list = PHOTOS.filter(function (p) { return p.cat === c.id; });
    var covers = list.slice(0, 3);
    return '<a class="gfolder card-enter" style="--i:' + idx + '" href="gallery.html?cat=' + c.id + '" data-folder="' + c.id + '" aria-label="Открыть папку: ' + esc(c.name) + ', ' + c.count + ' фото">' +
      '<span class="gfolder__preview">' +
        covers.map(function (p, i) {
          return '<img src="' + p.sm + '" srcset="' + p.sm + ' ' + p.sw + 'w, ' + p.lg + ' ' + p.w + 'w" sizes="(max-width: 640px) 90vw, (max-width: 1000px) 45vw, 30vw" alt="" loading="lazy" decoding="async"' + (i === 0 ? '' : ' class="gfolder__extra"') + '>';
        }).join('') +
      '</span>' +
      '<span class="gfolder__body">' +
        '<span class="gfolder__name">' + esc(c.name) + '</span>' +
        '<span class="gfolder__meta"><span>' + c.count + ' фото</span><span class="gfolder__open">Открыть →</span></span>' +
      '</span>' +
    '</a>';
  }

  function syncChips() {
    if (!filtersEl) return;
    qsa('.chip', filtersEl).forEach(function (b) {
      b.classList.toggle('is-active', b.getAttribute('data-cat') === current);
    });
  }

  function pushUrl(cat) {
    try {
      var url = window.location.pathname + (cat === 'all' ? '' : '?cat=' + encodeURIComponent(cat));
      window.history.pushState({ cat: cat }, '', url);
    } catch (err) {}
  }

  function render() {
    if (current === 'all') {
      visible = [];
      if (foldersEl) {
        foldersEl.innerHTML = CATS.map(folderHTML).join('');
        foldersEl.hidden = false;
      }
      grid.hidden = true;
      grid.innerHTML = '';
      if (backEl) backEl.hidden = true;
      if (countEl) countEl.textContent = CATS.length + ' папок · ' + PHOTOS.length + ' фото';
    } else {
      visible = PHOTOS.filter(function (p) { return p.cat === current; });
      if (foldersEl) {
        foldersEl.hidden = true;
        foldersEl.innerHTML = '';
      }
      grid.hidden = false;
      grid.innerHTML = visible.map(itemHTML).join('');
      if (backEl) backEl.hidden = false;
      if (countEl) countEl.textContent = CAT_NAMES[current] + ': ' + visible.length + ' фото';
    }
    syncChips();
  }

  function openFolder(cat, push) {
    if (cat !== 'all' && !CATS.some(function (c) { return c.id === cat; })) return;
    current = cat;
    if (push) pushUrl(cat);
    render();
    var section = qs('.gallery-page');
    if (section && push) {
      var top = section.getBoundingClientRect().top + window.scrollY - 130;
      try { window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' }); } catch (err) { window.scrollTo(0, Math.max(0, top)); }
    }
  }

  if (filtersEl) {
    filtersEl.innerHTML =
      '<button type="button" class="chip' + (current === 'all' ? ' is-active' : '') + '" data-cat="all">Все папки <sup>' + PHOTOS.length + '</sup></button>' +
      CATS.map(function (c) {
        return '<button type="button" class="chip' + (current === c.id ? ' is-active' : '') + '" data-cat="' + c.id + '">' + esc(c.name) + ' <sup>' + c.count + '</sup></button>';
      }).join('');
    filtersEl.addEventListener('click', function (e) {
      var btn = e.target.closest('.chip');
      if (!btn || btn.classList.contains('is-active')) return;
      openFolder(btn.getAttribute('data-cat'), true);
    });
  }

  if (foldersEl) {
    foldersEl.addEventListener('click', function (e) {
      var link = e.target.closest('[data-folder]');
      if (!link || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      openFolder(link.getAttribute('data-folder'), true);
    });
  }
  if (backEl) {
    backEl.addEventListener('click', function (e) {
      e.preventDefault();
      openFolder('all', true);
    });
  }
  window.addEventListener('popstate', function () {
    var cat = 'all';
    try {
      var wanted = new URLSearchParams(window.location.search).get('cat');
      if (wanted && CATS.some(function (c) { return c.id === wanted; })) cat = wanted;
    } catch (err) {}
    openFolder(cat, false);
  });

  render();

  /* ---------- Просмотрщик ---------- */
  var lb = qs('#lightbox');
  if (!lb) return;
  var lbImg = qs('#lightbox-img', lb);
  var lbCap = qs('#lightbox-cap', lb);
  var lbCount = qs('#lightbox-count', lb);
  var lbClose = qs('.lightbox__close', lb);
  var idx = -1;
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
    // Предзагрузка соседних кадров: на телефонах - облегчённые версии
    var preloadFull = window.innerWidth > 760;
    [idx - 1, idx + 1].forEach(function (n) {
      var q = visible[(n + visible.length) % visible.length];
      if (q) { var im = new Image(); im.src = preloadFull ? q.lg : q.sm; }
    });
  }
  function openLB(i) {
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

  grid.addEventListener('click', function (e) {
    var item = e.target.closest('.pitem');
    if (!item) return;
    openLB(parseInt(item.getAttribute('data-idx'), 10) || 0);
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
