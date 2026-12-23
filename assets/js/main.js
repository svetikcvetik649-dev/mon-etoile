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

  /* ---------- Первый экран главной: живое видео поверх сильного кадра ----------
     Кадр-подложка виден сразу, видео плавно проявляется, когда пошло воспроизведение.
     При отключённой анимации остаётся статичный кадр. */
  var heroVideo = qs('#hero-video');
  if (heroVideo) {
    var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduceMotion) {
      heroVideo.style.display = 'none';
      heroVideo.setAttribute('preload', 'none');
    } else {
      heroVideo.addEventListener('playing', function () { heroVideo.classList.add('is-playing'); });
      heroVideo.preload = 'auto';
      try { heroVideo.load(); } catch (err) {}
      var heroPlay = heroVideo.play();
      if (heroPlay && typeof heroPlay.then === 'function') {
        heroPlay.then(function () { heroVideo.classList.add('is-playing'); }).catch(function () { /* останется кадр-подложка */ });
      }
    }
  }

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

  var CAT_ORDER = ['antre', 'swans', 'carnival', 'samba', 'east', 'khokhloma', 'cancan', 'latin', 'wild', 'boogie', 'gypsy', 'russian', 'gatsby', 'newyear', 'snowbirds', 'actual'];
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
        '<img src="' + v.poster + '" alt="" loading="lazy" decoding="async"' + (v.posterPos ? ' style="object-position:' + v.posterPos + '"' : '') + '>' +
        '<span class="vcard__dur">' + fmtDur(v.dur) + '</span>' +
        (v.orient === 'v' ? '<span class="vcard__orient">Вертикальное</span>' : '') +
        '<span class="vcard__play">' + ICON_PLAY + '</span>' +
      '</button>' +
      '<h3 class="vcard__title">' + esc(v.title) + '</h3>' +
      '<p class="vcard__meta"><span>' + esc(v.catName) + '</span>' + (v.orient === 'v' ? '<i></i><span>9:16</span>' : '') + '</p>' +
    '</article>';
  }

  /* Подборка на главной: по одному яркому ролику из разных жанров */
  var homeBox = qs('#home-videos');
  if (homeBox) {
    var homeOrder = ['38', '04', '13', '36', '06'];
    homeBox.innerHTML = homeOrder.map(function (id) { return byId[id]; }).filter(Boolean).map(renderVideoCard).join('');
  }

  /* Страница «Видео»: все ролики одного жанра собраны в один видеоряд */
  var videoRows = qs('#video-rows');
  var videoJump = qs('#video-jump');
  var videoCount = qs('#video-count');
  var CATS = CAT_ORDER.map(function (c) {
    return { id: c, name: (VIDEOS.filter(function (v) { return v.cat === c; })[0] || {}).catName || c, count: VIDEOS.filter(function (v) { return v.cat === c; }).length };
  }).filter(function (c) { return c.count > 0; });

  var sortedVideos = VIDEOS.slice().sort(function (a, b) {
    var fa = a.featured ? 0 : 1, fb = b.featured ? 0 : 1;
    if (fa !== fb) return fa - fb;
    return CAT_ORDER.indexOf(a.cat) - CAT_ORDER.indexOf(b.cat);
  });

  var ICON_PREV = '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var ICON_NEXT = '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  if (videoRows) {
    videoRows.innerHTML = CATS.map(function (c, idx) {
      var list = sortedVideos.filter(function (v) { return v.cat === c.id; });
      return '<section class="vrow" id="row-' + c.id + '" aria-label="' + esc(c.name) + '">' +
        '<header class="vrow__head">' +
          '<div class="vrow__title-wrap">' +
            '<span class="vrow__num" aria-hidden="true">' + (idx < 9 ? '0' : '') + (idx + 1) + '</span>' +
            '<h2 class="vrow__title">' + esc(c.name) + '</h2>' +
            '<span class="vrow__count">' + c.count + ' видео</span>' +
          '</div>' +
          '<div class="vrow__nav">' +
            '<button type="button" class="strip-btn" data-row-prev aria-label="Предыдущие видео: ' + esc(c.name) + '">' + ICON_PREV + '</button>' +
            '<button type="button" class="strip-btn" data-row-next aria-label="Следующие видео: ' + esc(c.name) + '">' + ICON_NEXT + '</button>' +
          '</div>' +
        '</header>' +
        '<div class="vrow__track" tabindex="0" aria-label="Видеоряд: ' + esc(c.name) + '">' +
          list.map(function (v, i) { return renderVideoCard(v, i); }).join('') +
        '</div>' +
      '</section>';
    }).join('');

    var rowVideosCount = VIDEOS.filter(function (v) { return CAT_ORDER.indexOf(v.cat) !== -1; }).length;
    if (videoCount) {
      var vLast = rowVideosCount % 10, vLast2 = rowVideosCount % 100;
      var vWord = (vLast === 1 && vLast2 !== 11) ? 'ролик' : ((vLast >= 2 && vLast <= 4 && (vLast2 < 12 || vLast2 > 14)) ? 'ролика' : 'роликов');
      var rLast = CATS.length % 10, rLast2 = CATS.length % 100;
      var rWord = (rLast === 1 && rLast2 !== 11) ? 'видеоряде' : ((rLast >= 2 && rLast <= 4 && (rLast2 < 12 || rLast2 > 14)) ? 'видеорядах' : 'видеорядах');
      videoCount.textContent = rowVideosCount + ' ' + vWord + ' в ' + CATS.length + ' ' + rWord;
    }
    if (videoJump) {
      videoJump.innerHTML = CATS.map(function (c) {
        return '<a class="chip" href="#row-' + c.id + '">' + esc(c.name) + ' <sup>' + c.count + '</sup></a>';
      }).join('');
    }

    qsa('.vrow', videoRows).forEach(function (row) {
      var track = qs('.vrow__track', row);
      var prevBtn = qs('[data-row-prev]', row);
      var nextBtn = qs('[data-row-next]', row);
      if (!track) return;
      var step = function () {
        var card = qs('.vcard', track);
        return card ? card.offsetWidth + 24 : 420;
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
