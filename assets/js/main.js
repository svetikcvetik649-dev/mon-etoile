/* Mon Etoile Show Ballet - общие скрипты: шапка, меню, появление блоков, видео и модальное окно */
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

  /* ---------- Шапка: фон при прокрутке ---------- */
  var header = qs('.site-header');
  function onScroll() {
    if (!header) return;
    header.classList.toggle('is-scrolled', window.scrollY > 24);
  }
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  /* ---------- Мобильное меню ---------- */
  var burger = qs('[data-burger]');
  var drawer = qs('[data-drawer]');
  function openDrawer() {
    if (!drawer || !burger) return;
    drawer.classList.add('is-open');
    drawer.setAttribute('aria-hidden', 'false');
    burger.classList.add('is-open');
    burger.setAttribute('aria-expanded', 'true');
    burger.setAttribute('aria-label', 'Закрыть меню');
    lock(true);
    var first = qs('a', drawer);
    if (first) window.setTimeout(function () { first.focus(); }, 80);
  }
  function closeDrawer(returnFocus) {
    if (!drawer || !burger) return;
    var wasOpen = drawer.classList.contains('is-open');
    drawer.classList.remove('is-open');
    drawer.setAttribute('aria-hidden', 'true');
    burger.classList.remove('is-open');
    burger.setAttribute('aria-expanded', 'false');
    burger.setAttribute('aria-label', 'Открыть меню');
    lock(false);
    if (wasOpen && returnFocus) burger.focus();
  }
  if (burger && drawer) {
    burger.addEventListener('click', function () {
      if (drawer.classList.contains('is-open')) closeDrawer(true); else openDrawer();
    });
    qsa('a', drawer).forEach(function (a) {
      a.addEventListener('click', function () { closeDrawer(false); });
    });
    doc.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && drawer.classList.contains('is-open')) closeDrawer(true);
    });
    window.addEventListener('resize', function () {
      if (window.innerWidth > 1080 && drawer.classList.contains('is-open')) closeDrawer(false);
    });
  }

  /* ---------- Появление блоков при прокрутке ---------- */
  var reveals = qsa('.reveal');
  if (reveals.length) {
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) {
            en.target.classList.add('is-in');
            io.unobserve(en.target);
          }
        });
      }, { threshold: 0.1, rootMargin: '0px 0px -5% 0px' });
      reveals.forEach(function (el) { io.observe(el); });
    } else {
      reveals.forEach(function (el) { el.classList.add('is-in'); });
    }
  }

  /* ---------- Год в подвале ---------- */
  qsa('[data-year]').forEach(function (el) { el.textContent = String(new Date().getFullYear()); });

  /* Первый экран главной - статичный кадр (см. index.html), видео там не загружается. */

  /* ---------- Лента фото на главной: стрелки ---------- */
  var strip = qs('#home-strip');
  if (strip) {
    var stripPrev = qs('[data-strip-prev]');
    var stripNext = qs('[data-strip-next]');
    var stripStep = function () {
      var first = qs('.strip__item', strip);
      return first ? (first.offsetWidth + 16) * 2 : 640;
    };
    var updateStripNav = function () {
      if (!stripPrev || !stripNext) return;
      var max = strip.scrollWidth - strip.clientWidth - 2;
      stripPrev.disabled = strip.scrollLeft <= 2;
      stripNext.disabled = strip.scrollLeft >= max;
    };
    if (stripPrev) stripPrev.addEventListener('click', function () { strip.scrollBy({ left: -stripStep(), behavior: 'smooth' }); });
    if (stripNext) stripNext.addEventListener('click', function () { strip.scrollBy({ left: stripStep(), behavior: 'smooth' }); });
    strip.addEventListener('scroll', updateStripNav, { passive: true });
    window.addEventListener('resize', updateStripNav);
    window.addEventListener('load', updateStripNav);
    updateStripNav();
  }

  /* ---------- Видео: карточки, фильтры, плеер ---------- */
  var VIDEOS = window.MONETOILE_VIDEOS || [];
  if (!VIDEOS.length) return;

  var CAT_ORDER = ['carnival', 'folk', 'cabaret', 'swans', 'newyear', 'led', 'special'];
  var byId = {};
  VIDEOS.forEach(function (v) { byId[v.id] = v; });

  function fmtDur(sec) {
    sec = Math.max(0, Math.round(sec));
    var m = Math.floor(sec / 60);
    var r = sec % 60;
    return m + ':' + (r < 10 ? '0' : '') + r;
  }
  var ICON_PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.6v14.8L20 12z" fill="currentColor"/></svg>';

  function renderVideoCard(v, i) {
    return '<article class="vcard card-enter" style="--i:' + Math.min(i, 12) + '">' +
      '<button type="button" class="vcard__btn" data-video="' + v.id + '" aria-label="Смотреть видео: ' + esc(v.title) + '">' +
        '<img src="' + v.poster + '" alt="" loading="lazy" decoding="async">' +
        '<span class="vcard__dur">' + fmtDur(v.dur) + '</span>' +
        (v.orient === 'v' ? '<span class="vcard__orient">Вертикальное</span>' : '') +
        '<span class="vcard__play">' + ICON_PLAY + '</span>' +
      '</button>' +
      '<h3 class="vcard__title">' + esc(v.title) + '</h3>' +
      '<p class="vcard__meta"><span>' + esc(v.catName) + '</span>' + (v.orient === 'v' ? '<i></i><span>9:16</span>' : '') + '</p>' +
    '</article>';
  }

  /* Подборка на главной */
  var homeBox = qs('#home-videos');
  if (homeBox) {
    var homeOrder = ['18', '10', '13', '04', '22'];
    homeBox.innerHTML = homeOrder.map(function (id) { return byId[id]; }).filter(Boolean).map(renderVideoCard).join('');
  }

  /* Страница «Видео» */
  var videoGrid = qs('#video-grid');
  var videoFilters = qs('#video-filters');
  var videoCount = qs('#video-count');
  var CATS = CAT_ORDER.map(function (c) {
    return { id: c, name: (VIDEOS.filter(function (v) { return v.cat === c; })[0] || {}).catName || c, count: VIDEOS.filter(function (v) { return v.cat === c; }).length };
  }).filter(function (c) { return c.count > 0; });

  var sortedVideos = VIDEOS.slice().sort(function (a, b) {
    var fa = a.featured ? 0 : 1, fb = b.featured ? 0 : 1;
    if (fa !== fb) return fa - fb;
    return CAT_ORDER.indexOf(a.cat) - CAT_ORDER.indexOf(b.cat);
  });

  if (videoGrid) {
    var currentCat = 'all';
    var renderVideos = function () {
      var list = currentCat === 'all' ? sortedVideos : sortedVideos.filter(function (v) { return v.cat === currentCat; });
      videoGrid.innerHTML = list.map(renderVideoCard).join('');
      if (videoCount) videoCount.textContent = 'Показано ' + list.length + ' из ' + VIDEOS.length;
    };
    if (videoFilters) {
      videoFilters.innerHTML =
        '<button type="button" class="chip is-active" data-cat="all">Все <sup>' + VIDEOS.length + '</sup></button>' +
        CATS.map(function (c) { return '<button type="button" class="chip" data-cat="' + c.id + '">' + esc(c.name) + ' <sup>' + c.count + '</sup></button>'; }).join('');
      videoFilters.addEventListener('click', function (e) {
        var btn = e.target.closest('.chip');
        if (!btn || btn.classList.contains('is-active')) return;
        qsa('.chip', videoFilters).forEach(function (b) { b.classList.remove('is-active'); });
        btn.classList.add('is-active');
        currentCat = btn.getAttribute('data-cat');
        renderVideos();
      });
    }
    renderVideos();
  }

  /* Модальное окно плеера */
  var modal = qs('#video-modal');
  var player = qs('#modal-video');
  var lastFocus = null;
  if (!modal || !player) return;

  var mTitle = qs('#video-modal-title', modal);
  var mCat = qs('#modal-cat', modal);
  var mDur = qs('#modal-dur', modal);
  var mClose = qs('.modal__close', modal);

  function openVideo(id) {
    var v = byId[id];
    if (!v) return;
    lastFocus = doc.activeElement;
    mTitle.textContent = v.title;
    mCat.textContent = v.catName;
    mDur.textContent = fmtDur(v.dur) + (v.orient === 'v' ? ' · вертикальное' : '');
    player.setAttribute('poster', v.poster);
    player.setAttribute('src', v.src);
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    lock(true);
    var p = player.play();
    if (p && typeof p.catch === 'function') p.catch(function () { /* пользователь сам нажмёт Play */ });
    window.setTimeout(function () { if (mClose) mClose.focus(); }, 60);
  }
  function getFocusable(container) {
    var sel = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), video[controls], [tabindex]:not([tabindex="-1"])';
    return qsa(sel, container).filter(function (el) {
      return el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden';
    });
  }
  function closeVideo() {
    if (!modal.classList.contains('is-open')) return;
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    try { player.pause(); } catch (err) {}
    player.removeAttribute('src');
    player.removeAttribute('poster');
    player.load();
    lock(false);
    if (lastFocus && typeof lastFocus.focus === 'function') lastFocus.focus();
  }

  doc.addEventListener('click', function (e) {
    var trigger = e.target.closest('[data-video]');
    if (trigger) {
      openVideo(trigger.getAttribute('data-video'));
      return;
    }
    if (e.target.closest('[data-close]')) closeVideo();
  });

  doc.addEventListener('keydown', function (e) {
    if (!modal.classList.contains('is-open')) return;
    if (e.key === 'Escape') { closeVideo(); return; }
    if (e.key === 'Tab') {
      // Фокус ходит по всем доступным элементам окна: кнопка закрытия и плеер
      var items = getFocusable(modal);
      if (!items.length) { e.preventDefault(); return; }
      var first = items[0], last = items[items.length - 1];
      var active = doc.activeElement;
      if (e.shiftKey) {
        if (active === first || !modal.contains(active)) { e.preventDefault(); last.focus(); }
      } else if (active === last || !modal.contains(active)) {
        e.preventDefault(); first.focus();
      }
    }
  });
})();
