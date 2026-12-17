/* Mon Etoile - форма заявки: проверка, сборка текста, копирование.
   ЗАГЛУШКА: здесь нужно подключить отправку (почта, Telegram-бот или сервис форм),
   когда будут указаны настоящие контакты. Сейчас заявка формируется на странице. */
(function () {
  'use strict';

  var doc = document;
  function qs(s, c) { return (c || doc).querySelector(s); }
  function qsa(s, c) { return Array.prototype.slice.call((c || doc).querySelectorAll(s)); }

  var form = qs('#booking-form');
  if (!form) return;

  var successBox = qs('#form-success');
  var summaryEl = qs('#success-summary');
  var copyBtn = qs('#copy-summary');
  var editBtn = qs('#edit-request');

  /* Подстановка направления из ссылки вида contacts.html?program=carnival */
  try {
    var param = new URLSearchParams(window.location.search).get('program');
    var programSelect = qs('#f-program', form);
    if (param && programSelect) {
      var has = qsa('option', programSelect).some(function (o) { return o.value === param; });
      if (has) programSelect.value = param;
    }
  } catch (err) {}

  function fieldWrap(el) { return el.closest('.field') || el.closest('.consent') || el.parentElement; }
  function setError(el, message) {
    var wrap = fieldWrap(el);
    wrap.classList.add('has-error');
    el.setAttribute('aria-invalid', 'true');
    var err = qs('.field__err, .consent__err', wrap);
    if (err) err.textContent = message;
  }
  function clearError(el) {
    var wrap = fieldWrap(el);
    wrap.classList.remove('has-error');
    el.removeAttribute('aria-invalid');
  }

  var nameEl = qs('#f-name', form);
  var phoneEl = qs('#f-phone', form);
  var emailEl = qs('#f-email', form);
  var placeEl = qs('#f-place', form);
  var dateEl = qs('#f-date', form);
  var eventEl = qs('#f-event', form);
  var programEl = qs('#f-program', form);
  var commentEl = qs('#f-comment', form);
  var consentEl = qs('#f-consent', form);

  var checks = [
    { el: nameEl, test: function () { return nameEl.value.trim().length >= 2; }, msg: 'Пожалуйста, укажите имя (хотя бы 2 буквы).' },
    { el: phoneEl, test: function () { return (phoneEl.value.match(/\d/g) || []).length >= 10; }, msg: 'Укажите телефон, чтобы мы могли связаться: например, +7 (900) 000-00-00.' },
    { el: emailEl, test: function () { var v = emailEl.value.trim(); return !v || /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v); }, msg: 'Проверьте, пожалуйста, адрес электронной почты.' }
  ];

  checks.forEach(function (c) {
    if (!c.el) return;
    c.el.addEventListener('input', function () { if (c.test()) clearError(c.el); });
  });
  if (consentEl) {
    consentEl.addEventListener('change', function () {
      if (consentEl.checked) {
        var wrap = consentEl.closest('.consent');
        if (wrap) wrap.classList.remove('has-error');
        consentEl.removeAttribute('aria-invalid');
      }
    });
  }

  function validEmailOrEmpty() { return checks[2].test(); }

  function formatDate(value) {
    if (!value) return '';
    var parts = value.split('-');
    if (parts.length !== 3) return value;
    return parts[2] + '.' + parts[1] + '.' + parts[0];
  }

  function textOf(sel) {
    if (!sel) return '';
    if (sel.options && sel.selectedIndex >= 0) return sel.options[sel.selectedIndex].textContent.trim();
    return '';
  }

  function buildSummary() {
    var lines = ['Заявка на выступление Mon Etoile Show Ballet'];
    lines.push('Имя: ' + nameEl.value.trim());
    lines.push('Телефон: ' + phoneEl.value.trim());
    if (emailEl.value.trim()) lines.push('E-mail: ' + emailEl.value.trim());
    if (placeEl.value.trim()) lines.push('Город, площадка: ' + placeEl.value.trim());
    if (dateEl.value) lines.push('Дата события: ' + formatDate(dateEl.value));
    if (eventEl.value) lines.push('Повод: ' + textOf(eventEl));
    if (programEl.value) lines.push('Направление: ' + textOf(programEl));
    if (commentEl.value.trim()) lines.push('Комментарий: ' + commentEl.value.trim());
    return lines.join('\n');
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var firstInvalid = null;
    checks.forEach(function (c) {
      if (!c.el) return;
      if (c.test()) { clearError(c.el); } else { setError(c.el, c.msg); if (!firstInvalid) firstInvalid = c.el; }
    });
    if (consentEl && !consentEl.checked) {
      var wrap = consentEl.closest('.consent');
      if (wrap) {
        wrap.classList.add('has-error');
        var err = qs('.consent__err', wrap);
        if (err) err.textContent = 'Поставьте, пожалуйста, галочку согласия на обработку персональных данных.';
      }
      consentEl.setAttribute('aria-invalid', 'true');
      if (!firstInvalid) firstInvalid = consentEl;
    }
    if (firstInvalid) {
      firstInvalid.focus();
      firstInvalid.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }

    summaryEl.textContent = buildSummary();
    form.classList.add('is-sent');
    if (successBox) {
      successBox.scrollIntoView({ behavior: 'smooth', block: 'center' });
      var title = qs('.success__title', successBox);
      if (title) { title.setAttribute('tabindex', '-1'); title.focus({ preventScroll: true }); }
    }
    if (copyBtn) copyBtn.textContent = 'Скопировать текст заявки';
  });

  if (copyBtn) {
    copyBtn.addEventListener('click', function () {
      var text = summaryEl.textContent;
      var done = function () {
        copyBtn.textContent = 'Скопировано';
        window.setTimeout(function () { copyBtn.textContent = 'Скопировать текст заявки'; }, 2200);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done, function () { fallbackCopy(text, done); });
      } else {
        fallbackCopy(text, done);
      }
    });
  }

  function fallbackCopy(text, done) {
    var ta = doc.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.left = '-9999px';
    doc.body.appendChild(ta);
    ta.select();
    try { doc.execCommand('copy'); done(); } catch (err) {}
    doc.body.removeChild(ta);
  }

  if (editBtn) {
    editBtn.addEventListener('click', function () {
      form.classList.remove('is-sent');
      if (nameEl) nameEl.focus();
    });
  }
})();
