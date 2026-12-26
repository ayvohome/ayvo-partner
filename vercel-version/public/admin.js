/* =====================================================================
   Ayvo Partner – Admin-Menü
   Übersicht, Bewerbungen, Einladungslinks, Texte, Protokoll.
   Kein Inline-CSS/JS. Alle Texte werden vor dem Einsetzen entschärft.
   ===================================================================== */
(function () {
  'use strict';
  var app = document.getElementById('app');
  var S = { view: 'start', data: null, filter: 'alle', q: '', group: 'hero', draft: null, dirty: false };

  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* Linien-Icons (wie auf der Seite) */
  var P = {
    home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V20h14V9.5"/><path d="M10 20v-6h4v6"/>',
    inbox: '<path d="M3.5 13 6 5h12l2.5 8"/><path d="M3.5 13v6.5h17V13h-5a3.5 3.5 0 0 1-7 0z"/>',
    link: '<path d="M10 14a4.5 4.5 0 0 0 6.4 0l3.2-3.2a4.5 4.5 0 0 0-6.4-6.4L12 5.6"/><path d="M14 10a4.5 4.5 0 0 0-6.4 0l-3.2 3.2a4.5 4.5 0 0 0 6.4 6.4l1.2-1.2"/>',
    text: '<path d="M4 6h16M4 12h16M4 18h10"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>',
    logout: '<path d="M15 4h3.5A1.5 1.5 0 0 1 20 5.5v13a1.5 1.5 0 0 1-1.5 1.5H15"/><path d="M10 16.5 5.5 12 10 7.5"/><path d="M5.5 12H15"/>',
    external: '<path d="M14 4h6v6"/><path d="M20 4 11 13"/><path d="M18 14v5a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 4 19V7.5A1.5 1.5 0 0 1 5.5 6H10"/>',
    copy: '<rect x="8.5" y="8.5" width="12" height="12" rx="2.5"/><path d="M15.5 8.5V5a1.5 1.5 0 0 0-1.5-1.5H5A1.5 1.5 0 0 0 3.5 5v9A1.5 1.5 0 0 0 5 15.5h3.5"/>',
    chat: '<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20.5l1.4-4.8A8 8 0 1 1 21 12z"/>',
    trash: '<path d="M4 7h16"/><path d="M9 7V4.5h6V7"/><path d="M6 7l1 13.5h10L18 7"/>',
    eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',
    star: '<path d="m12 3 2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 16.8l-5.4 2.9 1.1-6.1-4.5-4.2 6.1-.8z"/>',
    check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
    download: '<path d="M12 3.5v12"/><path d="m7 11 5 5 5-5"/><path d="M4 20.5h16"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/>',
    moon: '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>',
    lock: '<rect x="4.5" y="10.5" width="15" height="10.5" rx="2.5"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="m3.5 6.5 8.5 6.5 8.5-6.5"/>'
  };
  var ICONS_SITE = null; // Symbol-Auswahl für Texte kommt vom Server (Namen)
  function ic(n, cls) { return '<svg class="' + (cls || 'ic') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (P[n] || P.star) + '</svg>'; }

  function api(method, path, body) {
    return fetch('/api/admin/' + path, {
      method: method, credentials: 'same-origin',
      headers: body ? { 'Content-Type': 'application/json' } : {},
      body: body ? JSON.stringify(body) : undefined
    }).then(function (r) {
      return r.json().catch(function () { return { ok: false, error: 'Serverfehler (' + r.status + ')' }; }).then(function (d) {
        if (r.status === 401 && path !== 'login') { S.data = null; renderLogin('Bitte neu anmelden.'); throw new Error('login'); }
        if (!d.ok) throw new Error(d.error || 'Fehler');
        return d;
      });
    });
  }

  var toastT;
  function toast(text, err) {
    var t = $('.toast') || document.body.appendChild(document.createElement('div'));
    t.className = 'toast' + (err ? ' err' : ''); t.setAttribute('role', 'status'); t.textContent = text; t.hidden = false;
    clearTimeout(toastT); toastT = setTimeout(function () { t.hidden = true; }, 2600);
  }
  function fail(e) { if (e && e.message !== 'login') toast(e.message || 'Fehler', true); }

  function ask(title, text, okLabel) {
    return new Promise(function (resolve) {
      var m = document.createElement('div');
      m.className = 'modal';
      m.innerHTML = '<div class="modal-card" role="dialog" aria-modal="true" aria-labelledby="mt"><h2 id="mt">' + esc(title) + '</h2><p>' + esc(text) + '</p><div class="row"><button class="btn btn-ghost btn-sm" data-no>Abbrechen</button><button class="btn btn-primary btn-sm" data-yes>' + esc(okLabel || 'OK') + '</button></div></div>';
      document.body.appendChild(m);
      var done = function (v) { m.remove(); document.removeEventListener('keydown', key); resolve(v); };
      var key = function (e) { if (e.key === 'Escape') done(false); };
      document.addEventListener('keydown', key);
      $('[data-no]', m).onclick = function () { done(false); };
      $('[data-yes]', m).onclick = function () { done(true); };
      m.addEventListener('click', function (e) { if (e.target === m) done(false); });
      $('[data-yes]', m).focus();
    });
  }

  function copy(text) {
    var ok = function () { toast('Kopiert'); };
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text).then(ok, function () { fallback(); });
    fallback();
    function fallback() {
      var ta = document.createElement('textarea'); ta.value = text; ta.setAttribute('readonly', ''); ta.className = 'hp';
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); ok(); } catch (e) { toast('Kopieren ging nicht. Bitte von Hand markieren.', true); }
      ta.remove();
    }
  }

  var fmt = function (iso) { if (!iso) return ''; var d = new Date(iso); return d.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' }) + ' ' + d.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' }); };
  var stCls = function (s) { return s === 'angenommen' ? 'st-ok' : s === 'abgelehnt' ? 'st-off' : s === 'in Prüfung' ? 'st-warn' : 'st-info'; };
  var link = function (inv) { return S.data.base + '/p/' + inv.code; };
  var fill = function (s, inv) { return String(s || '').replace(/\{name\}/g, inv.name).replace(/\{link\}/g, link(inv)); };

  /* ---------- Login ---------- */
  function renderLogin(msg) {
    app.innerHTML = '<div class="login"><div class="login-card">' +
      '<div class="login-brand"><img class="logo logo-on-dark" src="/assets/logo-hell.svg" alt="Ayvo" width="70" height="26"><img class="logo logo-on-light" src="/assets/logo.svg" alt="Ayvo" width="70" height="26"><span class="tag">PARTNER</span></div>' +
      '<h1>Admin</h1><p class="lead">Melde dich an, um Bewerbungen, Einladungslinks und Texte zu verwalten.</p>' +
      '<form class="form" id="lf" novalidate><label class="field"><span>Passwort</span><input type="password" name="password" autocomplete="current-password" required maxlength="200"></label>' +
      '<button class="btn btn-primary" type="submit">' + ic('lock', 'ic ic-sm') + 'Anmelden</button><p class="form-msg err" role="alert" data-msg>' + esc(msg || '') + '</p></form>' +
      '<a class="back" href="/">Zur Partner-Seite</a></div></div>';
    var f = $('#lf'), inp = $('input', f), btn = $('button', f);
    inp.focus();
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!inp.value) { $('[data-msg]', f).textContent = 'Bitte Passwort eingeben.'; return; }
      btn.disabled = true;
      api('POST', 'login', { password: inp.value }).then(load).catch(function (err) {
        $('[data-msg]', f).textContent = err.message; btn.disabled = false; inp.select();
      });
    });
  }

  function load() {
    return api('GET', 'data').then(function (d) { S.data = d; ICONS_SITE = d.icons; Object.keys(d.iconPaths || {}).forEach(function (k) { if (!P[k]) P[k] = d.iconPaths[k]; }); render(); }).catch(fail);
  }

  /* ---------- Rahmen ---------- */
  var NAV = [['start', 'Übersicht', 'home'], ['bewerbungen', 'Bewerbungen', 'inbox'], ['links', 'Einladungslinks', 'link'], ['texte', 'Texte', 'text'], ['protokoll', 'Protokoll', 'clock']];
  function render() {
    var d = S.data, nNew = d.applications.filter(function (a) { return a.status === 'neu'; }).length;
    app.innerHTML = '<div class="mob-bar"><img class="logo logo-on-dark" src="/assets/logo-hell.svg" alt="Ayvo" width="64" height="24"><img class="logo logo-on-light" src="/assets/logo.svg" alt="Ayvo" width="64" height="24"><button class="icon-btn" data-menu aria-label="Menü">' + ic('menu') + '</button></div>' +
      '<div class="shell"><aside class="side" id="side">' +
      '<div class="side-brand"><img class="logo logo-on-dark" src="/assets/logo-hell.svg" alt="Ayvo" width="70" height="26"><img class="logo logo-on-light" src="/assets/logo.svg" alt="Ayvo" width="70" height="26"><span class="tag">PARTNER</span></div>' +
      NAV.map(function (n) { return '<a class="nav" href="#' + n[0] + '"' + (S.view === n[0] ? ' aria-current="page"' : '') + '>' + ic(n[2]) + n[1] + (n[0] === 'bewerbungen' && nNew ? '<span class="badge">' + nNew + '</span>' : '') + '</a>'; }).join('') +
      '<div class="side-foot"><a class="nav" href="/" target="_blank" rel="noopener">' + ic('external') + 'Seite ansehen</a>' +
      '<a class="nav" href="#" data-theme-btn>' + ic('sun', 'ic only-dark') + ic('moon', 'ic only-light') + 'Hell / Dunkel</a>' +
      '<a class="nav" href="#" data-logout>' + ic('logout') + 'Abmelden</a></div></aside>' +
      '<main class="main" id="main">' + view() + '</main></div>';
    bind();
  }

  function view() {
    switch (S.view) {
      case 'bewerbungen': return vApps();
      case 'links': return vLinks();
      case 'texte': return vTexts();
      case 'protokoll': return vLog();
      default: return vStart();
    }
  }

  /* ---------- Übersicht ---------- */
  function vStart() {
    var d = S.data, A = d.applications;
    var opens = d.invites.reduce(function (s, i) { return s + (i.opens || 0); }, 0);
    var cnt = function (st) { return A.filter(function (a) { return a.status === st; }).length; };
    var stat = function (n, label, icn) { return '<div class="box stat">' + ic(icn) + '<strong>' + n + '</strong><span>' + label + '</span></div>'; };
    return '<div class="top"><div><h1>Übersicht</h1><p>Partnerprogramm auf einen Blick.</p></div><div class="top-tools"><a class="btn btn-primary btn-sm" href="#links">' + ic('link', 'ic ic-sm') + 'Neuer Einladungslink</a></div></div>' +
      '<div class="grid g4">' + stat(A.length, 'Bewerbungen', 'inbox') + stat(cnt('neu'), 'neu, noch nicht angesehen', 'star') + stat(cnt('angenommen'), 'Partner angenommen', 'check') + stat(opens, 'Aufrufe über Einladungslinks', 'eye') + '</div>' +
      '<div class="grid g2"><div class="box"><h2>Neueste Bewerbungen</h2>' +
      (A.length ? '<ul class="log">' + A.slice(0, 6).map(function (a) { return '<li><time>' + fmt(a.createdAt) + '</time><span><b>' + esc(a.name) + '</b> · ' + esc(a.platform) + ' <span class="st ' + stCls(a.status) + '">' + esc(a.status) + '</span></span></li>'; }).join('') + '</ul><p><a href="#bewerbungen">Alle ansehen</a></p>' : '<p class="hint">Noch keine Bewerbungen. Sobald jemand das Formular abschickt, steht es hier.</p>') +
      '</div><div class="box"><h2>So nutzt du die Einladungslinks</h2><p class="hint">Für jeden Creator einen eigenen Link erstellen, dann siehst du, wer ihn geöffnet und sich beworben hat.</p>' +
      '<ol class="log"><li><b>1</b><span>Unter Einladungslinks Namen eintragen und Link erstellen.</span></li><li><b>2</b><span>„Nachricht kopieren“ drücken und dem Creator per DM schicken.</span></li><li><b>3</b><span>Die Seite begrüßt ihn mit Namen. Aufrufe und Bewerbungen siehst du hier.</span></li></ol>' +
      '<p class="hint">Speicher: ' + esc(d.storage) + '</p></div></div>';
  }

  /* ---------- Bewerbungen ---------- */
  function vApps() {
    var d = S.data, q = S.q.toLowerCase();
    var list = d.applications.filter(function (a) {
      return (S.filter === 'alle' || a.status === S.filter) && (!q || [a.name, a.email, a.channel, a.platform, a.inviteName].join(' ').toLowerCase().indexOf(q) >= 0);
    });
    var segs = ['alle'].concat(d.statuses);
    return '<div class="top"><div><h1>Bewerbungen</h1><p>' + d.applications.length + ' insgesamt</p></div><div class="top-tools"><a class="btn btn-ghost btn-sm" href="/api/admin/bewerbungen.csv">' + ic('download', 'ic ic-sm') + 'Als Tabelle (CSV)</a></div></div>' +
      '<div class="tools"><div class="seg" role="group" aria-label="Filter">' + segs.map(function (s) { return '<button type="button" data-filter="' + esc(s) + '" aria-pressed="' + (S.filter === s) + '">' + esc(s.charAt(0).toUpperCase() + s.slice(1)) + '</button>'; }).join('') + '</div>' +
      '<label class="field"><span class="hp">Suchen</span><input type="search" data-q placeholder="Suchen: Name, Mail, Kanal …" value="' + esc(S.q) + '"></label></div>' +
      (list.length ? '<div class="app-list">' + list.map(appCard).join('') + '</div>' : '<div class="box empty">' + (d.applications.length ? 'Keine Bewerbung passt zu diesem Filter.' : 'Noch keine Bewerbungen.') + '</div>');
  }
  function appCard(a) {
    var ch = /^https?:\/\//i.test(a.channel) ? a.channel : 'https://' + a.channel;
    return '<article class="box app-card" data-app="' + esc(a.id) + '">' +
      '<div class="app-head"><div><h3>' + esc(a.name) + '</h3><p class="meta-line">' + fmt(a.createdAt) + (a.inviteName ? ' · über Einladung „' + esc(a.inviteName) + '“' : '') + '</p></div><span class="spacer"></span><span class="st ' + stCls(a.status) + '">' + esc(a.status) + '</span></div>' +
      '<dl class="app-grid"><dt>E-Mail</dt><dd><a href="mailto:' + esc(a.email) + '">' + esc(a.email) + '</a></dd><dt>Plattform</dt><dd>' + esc(a.platform) + (a.followers ? ' · ' + esc(a.followers) + ' Follower' : '') + '</dd><dt>Kanal</dt><dd><a href="' + esc(ch) + '" target="_blank" rel="noopener noreferrer nofollow">' + esc(a.channel) + '</a></dd></dl>' +
      (a.message ? '<div class="app-msg">' + esc(a.message) + '</div>' : '') +
      '<div class="app-tools"><label class="field"><span>Status</span><select class="small" data-status>' + S.data.statuses.map(function (s) { return '<option' + (s === a.status ? ' selected' : '') + '>' + esc(s) + '</option>'; }).join('') + '</select></label>' +
      '<label class="field"><span>Interne Notiz</span><textarea data-note maxlength="2000" rows="1">' + esc(a.note) + '</textarea></label>' +
      '<button class="btn btn-primary btn-sm" data-save-app>Speichern</button><a class="btn btn-ghost btn-sm" href="mailto:' + esc(a.email) + '?subject=' + encodeURIComponent('Dein Ayvo Partnerprogramm') + '">' + ic('mail', 'ic ic-sm') + 'Antworten</a><button class="btn btn-danger btn-sm" data-del-app aria-label="Bewerbung löschen">' + ic('trash', 'ic ic-sm') + '</button></div></article>';
  }

  /* ---------- Einladungslinks ---------- */
  function vLinks() {
    var d = S.data;
    return '<div class="top"><div><h1>Einladungslinks</h1><p>Ein Link pro Creator. Die Seite begrüßt ihn mit Namen und zählt, ob er sie öffnet.</p></div></div>' +
      '<form class="box inv-new" id="invf" novalidate>' +
      '<label class="field"><span>Name des Creators</span><input name="name" required maxlength="60" placeholder="z. B. Lisa"></label>' +
      '<label class="field"><span>Plattform</span><select name="platform"><option>TikTok</option><option>YouTube</option><option>Instagram</option><option>Twitch</option><option>Andere</option></select></label>' +
      '<label class="field"><span>Kanal <em>optional</em></span><input name="handle" maxlength="200" placeholder="@name oder Link"></label>' +
      '<button class="btn btn-primary" type="submit">' + ic('link', 'ic ic-sm') + 'Link erstellen</button></form>' +
      (d.invites.length ? '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Creator</th><th>Link</th><th>Aufrufe</th><th>Bewerbung</th><th>Aktiv</th><th></th></tr></thead><tbody>' +
        d.invites.map(function (i) {
          return '<tr data-inv="' + esc(i.code) + '"><td><b>' + esc(i.name) + '</b><br><small class="hint">' + esc(i.platform) + (i.handle ? ' · ' + esc(i.handle) : '') + '</small></td>' +
            '<td><div class="inv-link"><code>' + esc(link(i)) + '</code><button class="icon-btn sm" data-copy-link aria-label="Link kopieren" title="Link kopieren">' + ic('copy') + '</button><button class="icon-btn sm" data-copy-dm aria-label="Nachricht mit Link kopieren" title="Nachricht mit Link kopieren">' + ic('chat') + '</button><a class="icon-btn sm" href="' + esc(link(i)) + '" target="_blank" rel="noopener" aria-label="Öffnen" title="Öffnen (zählt nicht mit, wenn schon geöffnet)">' + ic('external') + '</a></div></td>' +
            '<td class="num-cell">' + (i.opens || 0) + (i.lastOpen ? '<br><small class="hint">zuletzt ' + fmt(i.lastOpen) + '</small>' : '') + '</td>' +
            '<td>' + (i.applications ? '<span class="st st-ok">ja</span>' : '<span class="st st-off">noch nicht</span>') + '</td>' +
            '<td><input type="checkbox" class="switch" data-active aria-label="Link aktiv"' + (i.active !== false ? ' checked' : '') + '></td>' +
            '<td><button class="btn btn-danger btn-sm" data-del-inv aria-label="Link löschen">' + ic('trash', 'ic ic-sm') + '</button></td></tr>';
        }).join('') + '</tbody></table></div>' : '<div class="box empty">Noch keine Einladungslinks. Trag oben einen Namen ein.</div>') +
      '<div class="box"><h2>Nachricht zum Kopieren</h2><p class="hint">Diesen Text kopiert der Sprechblasen-Knopf, mit Name und Link schon eingesetzt. Ändern kannst du ihn unter Texte › Persönlicher Einladungslink.</p><div class="app-msg">' + esc(S.data.content.invite.dm) + '</div></div>';
  }

  /* ---------- Texte ---------- */
  function vTexts() {
    var d = S.data, g = S.group, sch = d.schema[g];
    if (!S.draft) S.draft = JSON.parse(JSON.stringify(d.content[g]));
    return '<div class="top"><div><h1>Texte</h1><p>Alles, was auf der Partner-Seite steht. Speichern, dann ist es sofort live.</p></div><div class="top-tools"><a class="btn btn-ghost btn-sm" href="/" target="_blank" rel="noopener">' + ic('external', 'ic ic-sm') + 'Seite ansehen</a></div></div>' +
      '<div class="ed"><nav class="ed-list" aria-label="Bereiche">' + Object.keys(d.schema).map(function (k) { return '<button type="button" data-group="' + k + '" aria-current="' + (k === g) + '">' + esc(d.schema[k].label) + '</button>'; }).join('') + '</nav>' +
      '<form class="box" id="tf" novalidate><h2>' + esc(sch.label) + '</h2><div class="fields">' +
      Object.keys(sch.fields).map(function (k) { return fieldHtml(k, sch.fields[k], S.draft[k], k); }).join('') +
      '</div><div class="save-bar"><button class="btn btn-primary btn-sm" type="submit">Speichern</button><button class="btn btn-ghost btn-sm" type="button" data-reset>Auf Start-Text zurücksetzen</button><span class="form-msg" data-msg></span></div></form></div>';
  }
  function fieldHtml(key, f, val, path) {
    var help = f.help ? '<small>' + esc(f.help) + '</small>' : '';
    if (f.type === 'bool') return '<label class="field"><span class="bool"><input type="checkbox" class="switch" data-path="' + path + '"' + (val ? ' checked' : '') + '>' + esc(f.label) + '</span>' + help + '</label>';
    if (f.type === 'textarea') return '<label class="field"><span>' + esc(f.label) + '</span><textarea data-path="' + path + '" maxlength="' + f.max + '" rows="3">' + esc(val) + '</textarea>' + help + '</label>';
    if (f.type === 'icon') return '<div class="field"><span>' + esc(f.label) + '</span><div class="icon-pick" role="group">' + (ICONS_SITE || []).map(function (n) { return '<button type="button" data-icon="' + n + '" data-path="' + path + '" aria-pressed="' + (n === val) + '" title="' + n + '">' + (P[n] ? ic(n) : '<small>' + n + '</small>') + '</button>'; }).join('') + '</div></div>';
    if (f.type === 'list') {
      var items = Array.isArray(val) ? val : [];
      return '<div class="field"><span>' + esc(f.label) + ' <em>(höchstens ' + f.maxItems + ')</em></span><div class="list-ed">' + items.map(function (it, i) {
        return '<div class="list-item"><div class="list-head"><b>' + (i + 1) + '.</b><button type="button" class="icon-btn sm" data-move="' + path + ':' + i + ':-1" aria-label="Nach oben"' + (i === 0 ? ' disabled' : '') + '>↑</button><button type="button" class="icon-btn sm" data-move="' + path + ':' + i + ':1" aria-label="Nach unten"' + (i === items.length - 1 ? ' disabled' : '') + '>↓</button><button type="button" class="icon-btn sm" data-remove="' + path + ':' + i + '" aria-label="Entfernen">' + ic('trash') + '</button></div>' +
          Object.keys(f.fields).map(function (k) { return fieldHtml(k, f.fields[k], it[k], path + '.' + i + '.' + k); }).join('') + '</div>';
      }).join('') + (items.length < f.maxItems ? '<button type="button" class="btn btn-ghost btn-sm" data-add="' + path + '">+ Eintrag hinzufügen</button>' : '') + '</div></div>';
    }
    return '<label class="field"><span>' + esc(f.label) + '</span><input data-path="' + path + '" maxlength="' + f.max + '" value="' + esc(val) + '">' + help + '</label>';
  }
  function setPath(obj, path, v) {
    var parts = path.split('.'), o = obj;
    for (var i = 0; i < parts.length - 1; i++) o = o[parts[i]];
    o[parts[parts.length - 1]] = v;
  }
  function getPath(obj, path) { return path.split('.').reduce(function (o, k) { return o == null ? o : o[k]; }, obj); }

  /* ---------- Protokoll ---------- */
  function vLog() {
    var L = S.data.log;
    return '<div class="top"><div><h1>Protokoll</h1><p>Die letzten 50 Änderungen.</p></div></div><div class="box">' +
      (L.length ? '<ul class="log">' + L.map(function (l) { return '<li><time>' + fmt(l.at) + '</time><span>' + esc(l.what) + '</span></li>'; }).join('') + '</ul>' : '<p class="hint">Noch nichts passiert.</p>') + '</div>';
  }

  /* ---------- Ereignisse ---------- */
  function bind() {
    var side = $('#side');
    $('[data-menu]').onclick = function () { side.classList.toggle('open'); };
    $('[data-theme-btn]').onclick = function (e) {
      e.preventDefault();
      var next = document.documentElement.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
      document.documentElement.setAttribute('data-theme', next);
      try { localStorage.setItem('ayvo.theme', next); } catch (er) { }
    };
    $('[data-logout]').onclick = function (e) { e.preventDefault(); api('POST', 'logout').then(function () { S.data = null; renderLogin(); }).catch(fail); };

    if (S.view === 'bewerbungen') {
      $$('[data-filter]').forEach(function (b) { b.onclick = function () { S.filter = b.dataset.filter; render(); }; });
      var q = $('[data-q]');
      q.oninput = function () { S.q = q.value; var pos = q.selectionStart; render(); var nq = $('[data-q]'); nq.focus(); nq.setSelectionRange(pos, pos); };
      $$('[data-app]').forEach(function (card) {
        var aid = card.dataset.app;
        $('[data-save-app]', card).onclick = function () {
          var btn = this; btn.disabled = true;
          var body = { status: $('[data-status]', card).value, note: $('[data-note]', card).value };
          api('PATCH', 'bewerbung/' + aid, body).then(function () {
            var a = S.data.applications.find(function (x) { return x.id === aid; }); a.status = body.status; a.note = body.note;
            toast('Gespeichert'); render();
          }).catch(function (e) { btn.disabled = false; fail(e); });
        };
        $('[data-del-app]', card).onclick = function () {
          var a = S.data.applications.find(function (x) { return x.id === aid; });
          ask('Bewerbung löschen?', 'Die Bewerbung von ' + a.name + ' wird endgültig gelöscht.', 'Löschen').then(function (yes) {
            if (!yes) return;
            api('DELETE', 'bewerbung/' + aid).then(function () { S.data.applications = S.data.applications.filter(function (x) { return x.id !== aid; }); toast('Gelöscht'); render(); }).catch(fail);
          });
        };
      });
    }

    if (S.view === 'links') {
      var f = $('#invf');
      f.onsubmit = function (e) {
        e.preventDefault();
        var el = f.elements, name = el.namedItem('name').value.trim();
        if (!name) { el.namedItem('name').setAttribute('aria-invalid', 'true'); el.namedItem('name').focus(); return; }
        var btn = $('button[type=submit]', f); btn.disabled = true;
        api('POST', 'einladung', { name: name, platform: el.namedItem('platform').value, handle: el.namedItem('handle').value }).then(function (r) {
          S.data.invites.unshift(r.invite); render(); copy(link(r.invite));
        }).catch(function (er) { btn.disabled = false; fail(er); });
      };
      $$('[data-inv]').forEach(function (row) {
        var code = row.dataset.inv, inv = S.data.invites.find(function (x) { return x.code === code; });
        $('[data-copy-link]', row).onclick = function () { copy(link(inv)); };
        $('[data-copy-dm]', row).onclick = function () { copy(fill(S.data.content.invite.dm, inv)); };
        $('[data-active]', row).onchange = function () {
          var v = this.checked;
          api('PATCH', 'einladung/' + code, { active: v }).then(function () { inv.active = v; toast(v ? 'Link aktiv' : 'Link deaktiviert'); }).catch(fail);
        };
        $('[data-del-inv]', row).onclick = function () {
          ask('Link löschen?', 'Der Link für ' + inv.name + ' funktioniert danach nicht mehr.', 'Löschen').then(function (yes) {
            if (!yes) return;
            api('DELETE', 'einladung/' + code).then(function () { S.data.invites = S.data.invites.filter(function (x) { return x.code !== code; }); toast('Gelöscht'); render(); }).catch(fail);
          });
        };
      });
    }

    if (S.view === 'texte') {
      var tf = $('#tf'), sch = S.data.schema[S.group];
      var listDef = function (path) { return sch.fields[path.split('.')[0]]; };
      $$('[data-group]').forEach(function (b) {
        b.onclick = function () {
          if (S.dirty) { ask('Änderungen verwerfen?', 'Du hast in diesem Bereich noch nicht gespeichert.', 'Verwerfen').then(function (y) { if (y) go(); }); } else go();
          function go() { S.group = b.dataset.group; S.draft = null; S.dirty = false; render(); }
        };
      });
      tf.addEventListener('input', function (e) {
        var el = e.target; if (!el.dataset.path) return;
        setPath(S.draft, el.dataset.path, el.type === 'checkbox' ? el.checked : el.value); S.dirty = true;
      });
      tf.addEventListener('change', function (e) {
        var el = e.target; if (el.type === 'checkbox' && el.dataset.path) { setPath(S.draft, el.dataset.path, el.checked); S.dirty = true; }
      });
      tf.addEventListener('click', function (e) {
        var b = e.target.closest('button'); if (!b) return;
        if (b.dataset.icon) { setPath(S.draft, b.dataset.path, b.dataset.icon); S.dirty = true; $$('[data-path="' + b.dataset.path + '"]', tf).forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); }); return; }
        if (b.dataset.add) {
          var def = listDef(b.dataset.add), it = {};
          Object.keys(def.fields).forEach(function (k) { var t = def.fields[k].type; it[k] = t === 'bool' ? false : t === 'icon' ? 'star' : ''; });
          getPath(S.draft, b.dataset.add).push(it); S.dirty = true; render(); return;
        }
        if (b.dataset.remove) { var r = b.dataset.remove.split(':'); getPath(S.draft, r[0]).splice(+r[1], 1); S.dirty = true; render(); return; }
        if (b.dataset.move) {
          var m = b.dataset.move.split(':'), arr = getPath(S.draft, m[0]), i = +m[1], j = i + (+m[2]);
          var tmp = arr[i]; arr[i] = arr[j]; arr[j] = tmp; S.dirty = true; render(); return;
        }
        if (b.hasAttribute('data-reset')) {
          ask('Auf Start-Text zurücksetzen?', 'Der Bereich „' + sch.label + '“ bekommt wieder die ursprünglichen Texte.', 'Zurücksetzen').then(function (y) {
            if (!y) return;
            api('DELETE', 'texte/' + S.group).then(function () { S.draft = null; S.dirty = false; return load(); }).then(function () { toast('Zurückgesetzt'); }).catch(fail);
          });
        }
      });
      tf.onsubmit = function (e) {
        e.preventDefault();
        var btn = $('button[type=submit]', tf); btn.disabled = true;
        api('PUT', 'texte/' + S.group, S.draft).then(function (r) {
          S.data.content[S.group] = r.value; S.draft = JSON.parse(JSON.stringify(r.value)); S.dirty = false; btn.disabled = false; toast('Gespeichert. Ist jetzt live.');
        }).catch(function (er) { btn.disabled = false; fail(er); });
      };
    }
  }

  window.addEventListener('hashchange', function () {
    var v = location.hash.slice(1) || 'start';
    if (!S.data) return;
    if (S.view === 'texte' && v !== 'texte' && S.dirty) { S.dirty = false; S.draft = null; }
    if (v !== 'texte') S.draft = null;
    S.view = NAV.some(function (n) { return n[0] === v; }) ? v : 'start';
    render(); window.scrollTo(0, 0);
  });
  window.addEventListener('beforeunload', function (e) { if (S.dirty) { e.preventDefault(); e.returnValue = ''; } });

  S.view = (location.hash.slice(1)) || 'start';
  if (!NAV.some(function (n) { return n[0] === S.view; })) S.view = 'start';
  api('GET', 'me').then(function (r) { if (r.loggedIn) load(); else renderLogin(); }).catch(function () { renderLogin(); });
})();
