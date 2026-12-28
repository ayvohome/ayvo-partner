/* =====================================================================
   Ayvo-Website – kleine Helfer im Browser
   Hell/Dunkel, Menü, Uhr, Szenen-Vorschau, Formulare, Discord-Zahlen.
   Alles funktioniert auch ohne dieses Skript (Formulare senden normal).
   ===================================================================== */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Hell / Dunkel ---------- */
  $$('[data-theme-toggle]').forEach(function (b) {
    b.addEventListener('click', function () {
      var next = document.documentElement.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
      document.documentElement.setAttribute('data-theme', next);
      try { localStorage.setItem('ayvo.theme', next); } catch (e) { }
    });
  });

  /* ---------- Menü auf dem Handy ---------- */
  var burger = $('.hd-burger'), nav = $('#hd-nav');
  function setMenu(open) {
    if (!burger || !nav) return;
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Menü schließen' : 'Menü öffnen');
    nav.classList.toggle('open', open);
  }
  if (burger) {
    burger.addEventListener('click', function () { setMenu(burger.getAttribute('aria-expanded') !== 'true'); });
    $$('a', nav).forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setMenu(false); });
  }

  /* ---------- Uhr ---------- */
  var DAYS = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];
  var MONTHS = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
  function tick() {
    var d = new Date(), hh = ('0' + d.getHours()).slice(-2), mm = ('0' + d.getMinutes()).slice(-2);
    $$('[data-clock]').forEach(function (el) { el.textContent = hh + ':' + mm; });
    $$('[data-date]').forEach(function (el) { el.textContent = DAYS[d.getDay()] + ', ' + d.getDate() + '. ' + MONTHS[d.getMonth()]; });
    var h = d.getHours(), g = h < 11 ? 'Guten Morgen' : h < 18 ? 'Guten Tag' : 'Guten Abend';
    $$('[data-greet]').forEach(function (el) { if (!el.dataset.fixed) el.textContent = g; });
  }
  if ($('[data-clock]')) { tick(); setInterval(tick, 15000); }

  /* ---------- Szenen und Räume (alle Vorschauen bleiben gleich) ---------- */
  var SCENES = {
    morgen: { p: [60, 85, 30, 60, 50, 40], t: 'Szene „Morgen“: Küche hell, Flur an, Schlafzimmer sanft.' },
    abend: { p: [55, 35, 20, 15, 0, 0], t: 'Szene „Abend“: warm gedimmt, alles andere leiser.' },
    kino: { p: [8, 0, 0, 0, 0, 0], t: 'Szene „Kino“: fast dunkel, nur ein leichter Schein.' },
    aus: { p: [0, 0, 0, 0, 0, 0], t: 'Alles aus. Bis später.' }
  };
  function setRoom(btn, pct) {
    pct = Math.max(0, Math.min(100, pct | 0));
    btn.dataset.light = pct;
    btn.setAttribute('aria-pressed', String(pct > 0));
    var label = $('[data-pct]', btn), bar = $('[data-bar]', btn);
    if (label) label.textContent = pct > 0 ? pct + ' %' : 'Aus';
    if (bar) bar.style.setProperty('--p', pct + '%');
  }
  function countOn() {
    var dash = $('[data-dash]'); if (!dash) return 0;
    return $$('.room', dash).filter(function (r) { return +r.dataset.light > 0; }).length;
  }
  function applyScene(name) {
    var s = SCENES[name]; if (!s) return;
    $$('[data-dash]').forEach(function (dash) {
      $$('.room', dash).forEach(function (r) { setRoom(r, s.p[+r.dataset.room] || 0); });
      var sub = $('[data-dash-sub]', dash); if (sub) sub.textContent = s.t;
    });
    $$('[data-scene]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.scene === name)); });
  }
  $$('.room').forEach(function (r) { setRoom(r, +r.dataset.light || 0); });
  $$('[data-scene]').forEach(function (b) { b.addEventListener('click', function () { applyScene(b.dataset.scene); }); });
  $$('.room').forEach(function (r) {
    r.addEventListener('click', function () {
      var idx = r.dataset.room, on = +r.dataset.light > 0;
      var next = on ? 0 : (+r.dataset.last || 70);
      if (on) r.dataset.last = r.dataset.light;
      $$('.room[data-room="' + idx + '"]').forEach(function (x) { if (on) x.dataset.last = x.dataset.light; setRoom(x, next); });
      $$('[data-scene]').forEach(function (b) { b.setAttribute('aria-pressed', 'false'); });
      var n = countOn();
      $$('[data-dash-sub]').forEach(function (sub) { sub.textContent = n ? n + (n === 1 ? ' Licht an' : ' Lichter an') : 'Alle Lichter aus.'; });
    });
  });

  /* ---------- Beim Scrollen einblenden ---------- */
  var rev = $$('.reveal');
  if (!reduce && 'IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px' });
    rev.forEach(function (el) { io.observe(el); });
  } else rev.forEach(function (el) { el.classList.add('in'); });

  /* ---------- Formulare ---------- */
  $$('form[data-form]').forEach(function (form) {
    var msg = $('[data-msg]', form), btn = $('button[type=submit]', form);
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var data = {};
      $$('input,select,textarea', form).forEach(function (el) {
        if (!el.name) return;
        data[el.name] = el.type === 'checkbox' ? el.checked : el.value;
        el.removeAttribute('aria-invalid');
      });
      var bad = $$('[required]', form).filter(function (el) { return el.type === 'checkbox' ? !el.checked : !el.value.trim() || (el.type === 'email' && !/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(el.value.trim())); });
      if (bad.length) {
        bad.forEach(function (el) { if (el.type !== 'checkbox') el.setAttribute('aria-invalid', 'true'); });
        show(bad[0].type === 'checkbox' ? 'Bitte bestätige die Einwilligung.' : bad[0].type === 'email' ? 'Bitte gib eine gültige E-Mail-Adresse ein.' : 'Bitte füll alle Felder aus.', false);
        bad[0].focus(); return;
      }
      btn.disabled = true; show('Wird gesendet …', null);
      fetch(form.getAttribute('action'), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })
        .then(function (r) { return r.json().catch(function () { return { ok: false }; }); })
        .then(function (r) {
          show(r.message || (r.ok ? 'Danke!' : 'Das hat leider nicht geklappt. Bitte versuch es noch mal.'), !!r.ok);
          if (r.ok) $$('input:not([type=checkbox]),textarea', form).forEach(function (el) { el.value = ''; });
        })
        .catch(function () { show('Keine Verbindung. Bitte prüf dein Internet und versuch es noch mal.', false); })
        .then(function () { btn.disabled = false; });
    });
    function show(text, ok) { if (!msg) return; msg.textContent = text; msg.className = 'form-msg' + (ok === true ? ' ok' : ok === false ? ' err' : ''); }
  });

  /* ---------- Discord-Zahlen ---------- */
  var stats = $('[data-stats]');
  if (stats && window.fetch) {
    fetch('/api/community/stats').then(function (r) { return r.json(); }).then(function (d) {
      if (!d || !d.ok) return;
      var shown = 0;
      ['members', 'online', 'voice'].forEach(function (k) {
        var el = $('[data-stat="' + k + '"]', stats);
        if (!el) return;
        if (d[k] == null) { el.parentNode.hidden = true; return; }
        el.textContent = Number(d[k]).toLocaleString('de-DE'); shown++;
      });
      if (shown) stats.hidden = false;
    }).catch(function () { });
  }
})();
