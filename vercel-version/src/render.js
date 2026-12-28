'use strict';
/* =====================================================================
   Baut die Partner-Seite als fertiges HTML auf dem Server.
   Alle Texte aus dem Admin-Menü werden mit esc() entschärft.
   Kein Inline-CSS und kein Inline-Script (Content-Security-Policy).
   ===================================================================== */
const { icon } = require('./icons');
const VERSION = require('../package.json').version;

const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const nl2p = s => String(s || '').split(/\n{2,}/).map(p => `<p>${esc(p).replace(/\n/g, '<br>')}</p>`).join('');
const fill = (s, name) => String(s || '').replace(/\{name\}/g, name || '');
const sticker = (name, cls = '') => `<span class="sticker ${cls}">${icon(name)}</span>`;

const PLATFORMS = ['TikTok', 'YouTube', 'Instagram', 'Twitch', 'Andere'];
const FOLLOWERS = ['unter 1.000', '1.000 bis 10.000', '10.000 bis 100.000', '100.000 bis 1 Mio.', 'über 1 Mio.'];

function head(title, description, { noindex = false, css = [] } = {}) {
  return `<!doctype html>
<html lang="de" data-theme="dark">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
${noindex ? '<meta name="robots" content="noindex, nofollow">' : ''}
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:type" content="website">
<meta name="theme-color" content="#000000">
<link rel="icon" href="/assets/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="/site.css?v=${VERSION}">
${css.map(c => `<link rel="stylesheet" href="/${c}?v=${VERSION}">`).join('\n')}
<script src="/theme.js?v=${VERSION}"></script>`;
}

function header(c) {
  const nav = [['#ayvo', 'Was ist Ayvo'], ['#geraet', 'Gerät'], ['#konditionen', 'Konditionen'], ['#ablauf', 'Ablauf'], ['#fragen', 'Fragen']];
  const cta = c.apply.open ? ['#bewerben', 'Bewerben'] : ['#kontakt', 'Kontakt'];
  return `<header class="hd" id="top">
  <div class="hd-in">
    <a class="brand" href="/" aria-label="Ayvo Partner Startseite">
      <img class="logo logo-on-dark" src="/assets/logo-hell.svg" alt="Ayvo" width="86" height="32">
      <img class="logo logo-on-light" src="/assets/logo.svg" alt="Ayvo" width="86" height="32">
      <span class="brand-tag">Partner</span>
    </a>
    <nav class="hd-nav" id="hd-nav" aria-label="Hauptmenü">
      ${nav.map(([h, t]) => `<a href="${h}">${t}</a>`).join('')}
      <a class="hd-nav-shop" href="${cta[0]}">${cta[1]}</a>
    </nav>
    <div class="hd-tools">
      <button class="icon-btn" type="button" data-theme-toggle aria-label="Hell oder dunkel">${icon('sun', 'ic only-dark')}${icon('moon', 'ic only-light')}</button>
      <a class="pill pill-sm hd-shop" href="${cta[0]}">${icon(c.apply.open ? 'star' : 'mail', 'ic ic-sm')}${cta[1]}</a>
      <button class="icon-btn hd-burger" type="button" aria-controls="hd-nav" aria-expanded="false" aria-label="Menü öffnen">${icon('menu', 'ic only-closed')}${icon('close', 'ic only-open')}</button>
    </div>
  </div>
</header>`;
}

function footer(c) {
  const L = c.links;
  const col = (h, links) => `<div><h2>${h}</h2>${links.filter(([href]) => href).map(([href, t]) => `<a href="${esc(href)}">${t}</a>`).join('')}</div>`;
  return `<footer class="ft">
  <div class="ft-panel">
    <div class="ft-top">
      <a class="ft-brand" href="/"><span class="plate"><img src="/assets/geist.svg" alt="" width="32" height="29"></span>AYVO PARTNER</a>
      <p>Das Partnerprogramm für Creator, die Smart Home zeigen wollen.</p>
    </div>
    <div class="ft-cols">
      ${col('Partnerprogramm', [['#konditionen', 'Konditionen'], ['#vorteile', 'Vorteile'], ['#ablauf', 'Ablauf'], [c.apply.open ? '#bewerben' : '#kontakt', c.apply.open ? 'Bewerben' : 'Kontakt'], ['#fragen', 'Fragen']])}
      ${col('Ayvo', [[L.siteUrl, 'Website'], [L.shopUrl, 'Shop'], [L.discordUrl, 'Discord'], [L.contactEmail ? 'mailto:' + L.contactEmail : '', 'Kontakt']])}
      ${col('Rechtliches', [[L.impressumUrl, 'Impressum'], [L.datenschutzUrl, 'Datenschutz']])}
    </div>
    <p class="ft-word" aria-hidden="true">AYVO</p>
    <div class="ft-bottom"><span>© ${new Date().getFullYear()} Ayvo</span><a href="/admin" rel="nofollow">Admin-Login</a></div>
  </div>
</footer>`;
}

/* Mini-Oberfläche (zeigt, wie Ayvo aussieht) */
const ROOMS = [['Wohnzimmer', '21,5', 72], ['Küche', '19,8', 0], ['Schlafzimmer', '18,4', 20], ['Flur', '20,1', 40], ['Bad', '22,0', 0], ['Büro', '21,0', 0]];
function dashboard({ big = false } = {}) {
  const rooms = ROOMS.slice(0, big ? 6 : 4);
  const scenes = [['morgen', 'Morgen'], ['abend', 'Abend'], ['kino', 'Kino'], ['aus', 'Alles aus']];
  return `<div class="dash${big ? ' dash-big' : ''}" data-dash>
  <div class="dash-head">
    <div><p class="dash-greet" data-greet>Guten Tag</p><p class="dash-sub" data-dash-sub>Im Wohnzimmer ist das Licht abends gedimmt.</p></div>
    <div class="dash-clock"><span class="dash-time" data-clock>18:42</span><span class="dash-date" data-date>Montag, 7. Dezember</span></div>
  </div>
  <div class="dash-scenes" role="group" aria-label="Szenen">
    ${scenes.map(([k, t]) => `<button type="button" class="scene" data-scene="${k}" aria-pressed="false">${t}</button>`).join('')}
  </div>
  <div class="dash-rooms">
    ${rooms.map(([name, temp, light], i) => `<button type="button" class="room" data-room="${i}" data-light="${light}" aria-pressed="${light > 0}">
      ${icon('bulb', 'ic room-ic')}
      <span class="room-name">${name}</span>
      <span class="room-meta"><span>${temp} °C</span><span class="room-pct" data-pct>${light > 0 ? light + ' %' : 'Aus'}</span></span>
      <span class="room-bar"><span data-bar></span></span>
    </button>`).join('')}
  </div>
</div>`;
}

function applyForm(c, ref) {
  const a = c.apply;
  if (!a.open) return `<p class="form-closed">${esc(a.closed)}</p>`;
  return `<form class="form" action="/api/bewerbung" method="post" data-form="bewerbung" novalidate>
  <div class="row2">
    <label class="field"><span>Name oder Künstlername</span><input name="name" autocomplete="name" required maxlength="80"></label>
    <label class="field"><span>E-Mail-Adresse</span><input name="email" type="email" autocomplete="email" required maxlength="200" inputmode="email"></label>
  </div>
  <div class="row2">
    <label class="field"><span>Hauptplattform</span><select name="platform">${PLATFORMS.map(p => `<option>${p}</option>`).join('')}</select></label>
    <label class="field"><span>Follower ungefähr</span><select name="followers">${FOLLOWERS.map(p => `<option>${p}</option>`).join('')}</select></label>
  </div>
  <label class="field"><span>Link zu deinem Kanal</span><input name="channel" required maxlength="300" placeholder="z. B. tiktok.com/@deinname" autocomplete="url"></label>
  <label class="field"><span>Was würdest du mit Ayvo zeigen? <em>optional</em></span><textarea name="message" rows="4" maxlength="2000"></textarea></label>
  <input type="hidden" name="ref" value="${esc(ref || '')}">
  <label class="hp" aria-hidden="true">Website<input name="website" tabindex="-1" autocomplete="off"></label>
  <label class="check"><input type="checkbox" name="consent" value="1" required><span>${esc(a.consent)}${c.links.datenschutzUrl ? ` <a href="${esc(c.links.datenschutzUrl)}">Datenschutz</a>` : ''}</span></label>
  <div class="form-foot"><button class="btn btn-primary" type="submit">${esc(a.button)}</button><p class="form-msg" role="status" aria-live="polite" data-msg></p></div>
</form>`;
}

const cardGrid = items => `<div class="cards">${items.map((f, i) => `<article class="card reveal"><span class="sticker sticker-sm t${i % 3}">${icon(f.icon)}</span><h3>${esc(f.title)}</h3><p>${esc(f.text)}</p></article>`).join('')}</div>`;

function contactBox(c) {
  const k = c.contact, L = c.links;
  return `<section class="sec" id="kontakt">
  <div class="wl-card contact-card reveal">
    <div class="wl-text">${sticker('chat', 't2')}<h2 class="title">${esc(k.title)}</h2><p class="lead">${esc(k.text)}</p>
      ${k.note ? `<p class="apply-contact">${icon('check', 'ic ic-sm')}${esc(k.note)}</p>` : ''}
    </div>
    <div class="contact-actions">
      ${L.contactEmail ? `<a class="btn btn-primary" href="mailto:${esc(L.contactEmail)}?subject=${encodeURIComponent('Ayvo Partnerprogramm')}">${icon('mail', 'ic ic-sm')}${esc(k.mailLabel)}</a><p class="contact-mail">${esc(L.contactEmail)}</p>` : ''}
      ${L.discordUrl ? `<a class="btn btn-ghost" href="${esc(L.discordUrl)}">${icon('chat', 'ic ic-sm')}${esc(k.discordLabel)}</a>` : ''}
    </div>
  </div>
</section>`;
}

function pageHome(c, { invite = null } = {}) {
  const h = c.hero;
  const name = invite ? invite.name : '';
  const greet = invite ? `<div class="invite-card"><span class="invite-av" aria-hidden="true">${esc((name || 'A').trim().charAt(0).toUpperCase())}</span><div><p class="invite-title">${esc(fill(c.invite.greeting, name))}</p><p class="invite-text">${esc(fill(c.invite.text, name))}</p></div></div>` : '';
  const chips = ['Licht', 'Szenen', 'Raumklima', 'Energie', 'Automationen', 'Lokal', 'Cloud', 'Display', 'Discord-Community'].map(x => `<span class="chip">${icon('check', 'ic ic-sm')}${x}</span>`).join('');
  const body = `
<section class="hero">
  <div class="hero-panel">
    <div class="hero-text">
      <p class="hero-badge"><span class="dot"></span>${esc(invite ? 'Persönliche Einladung für ' + name : h.badge)}</p>
      <h1 class="hero-title">${esc(h.title)}</h1>
      <p class="hero-lead">${esc(h.text)}</p>
      <div class="hero-cta">
        <a class="btn btn-white" href="#konditionen">${esc(h.primaryLabel)}</a>
        <a class="btn btn-dark" href="#ayvo">${esc(h.secondaryLabel)}</a>
      </div>
      ${h.note ? `<p class="hero-note">${icon('check', 'ic ic-sm')}${esc(h.note)}</p>` : ''}
    </div>
    <div class="hero-visual">${dashboard()}</div>
    <img class="hero-geist" src="/assets/geist.svg" alt="" width="150" height="134">
  </div>
</section>
${greet ? `<div class="invite-wrap">${greet}</div>` : ''}
<div class="marquee" aria-label="Was Ayvo kann">
  <span class="marquee-label">Ayvo:</span>
  <div class="marquee-track"><div class="marquee-row">${chips}</div><div class="marquee-row" aria-hidden="true">${chips}</div></div>
</div>

${c.terms.items.length ? `<section class="sec sec-terms" aria-label="Eckdaten">
  <div class="terms">${c.terms.items.map((t, i) => `<div class="term reveal t${i % 4}"><strong>${esc(t.value)}</strong><span>${esc(t.label)}</span></div>`).join('')}</div>
</section>` : ''}

<section class="sec" id="ayvo">
  <div class="sec-head">${sticker('home')}<h2 class="title">${esc(c.about.title)}</h2><p class="lead">${esc(c.about.text)}</p></div>
  ${cardGrid(c.about.items)}
  <div class="demo reveal">
    <div class="demo-list" role="group" aria-label="Szenen ausprobieren">
      <button type="button" class="demo-item" data-scene="morgen">${icon('sunrise')}<span><strong>Guten Morgen.</strong><small>Küche hell, Flur an, Schlafzimmer sanft.</small></span></button>
      <button type="button" class="demo-item" data-scene="abend">${icon('moon')}<span><strong>Warm gedimmt.</strong><small>Wohnzimmer gemütlich, alles andere leiser.</small></span></button>
      <button type="button" class="demo-item" data-scene="kino">${icon('film')}<span><strong>Licht runter.</strong><small>Fast dunkel, nur ein leichter Schein.</small></span></button>
      <button type="button" class="demo-item" data-scene="aus">${icon('power')}<span><strong>Alles aus.</strong><small>Beim Gehen einmal tippen.</small></span></button>
    </div>
    <div class="demo-screen">${dashboard({ big: true })}</div>
  </div>
  <p class="demo-hint">Probier es aus: Tipp auf eine Szene oder einen Raum. So sieht Ayvo auf dem Display aus.</p>
</section>

${c.device.items.length ? `<section class="sec" id="geraet">
  <div class="sec-head">${sticker('tablet', 't1')}<h2 class="title">${esc(c.device.title)}</h2><p class="lead">${esc(c.device.text)}</p></div>
  <dl class="specs reveal">${c.device.items.map(d => `<div><dt>${esc(d.label)}</dt><dd>${esc(d.value)}</dd></div>`).join('')}</dl>
</section>` : ''}

${c.status.items.length ? `<section class="sec" id="stand">
  <div class="sec-head">${sticker('spark')}<h2 class="title">${esc(c.status.title)}</h2><p class="lead">${esc(c.status.text)}</p></div>
  <div class="roles">${c.status.items.map(r => `<div class="role reveal">${icon(r.icon)}<h4>${esc(r.title)}</h4><p>${esc(r.text)}</p></div>`).join('')}</div>
</section>` : ''}

<section class="sec" id="konditionen">
  <div class="sec-head">${sticker('euro', 't2')}<h2 class="title">${esc(c.conditions.title)}</h2><p class="lead">${esc(c.conditions.text)}</p></div>
  <div class="cond reveal">${c.conditions.items.map(r => `<div class="cond-row"><span class="cond-label">${esc(r.label)}</span><strong class="cond-value">${esc(r.value)}</strong><p class="cond-text">${esc(r.text)}</p></div>`).join('')}</div>
  ${c.conditions.note ? `<p class="demo-hint">${esc(c.conditions.note)}</p>` : ''}
</section>

<section class="sec" id="vorteile">
  <div class="sec-head">${sticker('gift', 't2')}<h2 class="title">${esc(c.program.title)}</h2><p class="lead">${esc(c.program.text)}</p></div>
  ${cardGrid(c.program.items)}
</section>

<section class="sec" id="ablauf">
  <div class="sec-head">${sticker('repeat', 't1')}<h2 class="title">${esc(c.steps.title)}</h2></div>
  <ol class="steps">${c.steps.items.map((st, i) => `<li class="reveal"><span class="num">${i + 1}</span><div><h3>${esc(st.title)}</h3><p>${esc(st.text)}</p></div></li>`).join('')}</ol>
</section>

${c.ideas.items.length ? `<section class="sec" id="ideen">
  <div class="sec-head">${sticker('play', 't1')}<h2 class="title">${esc(c.ideas.title)}</h2><p class="lead">${esc(c.ideas.text)}</p></div>
  ${cardGrid(c.ideas.items)}
</section>` : ''}

<section class="sec" id="fuer-wen">
  <div class="sec-head">${sticker('users')}<h2 class="title">${esc(c.audience.title)}</h2><p class="lead">${esc(c.audience.text)}</p></div>
  <div class="roles">${c.audience.items.map(r => `<div class="role reveal">${icon(r.icon)}<h4>${esc(r.title)}</h4><p>${esc(r.text)}</p></div>`).join('')}</div>
</section>

${c.rules.items.length ? `<section class="sec" id="regeln">
  <div class="sec-head">${sticker('shield', 't3')}<h2 class="title">${esc(c.rules.title)}</h2><p class="lead">${esc(c.rules.text)}</p></div>
  <ol class="steps">${c.rules.items.map((st, i) => `<li class="reveal"><span class="num">${i + 1}</span><div><h3>${esc(st.title)}</h3><p>${esc(st.text)}</p></div></li>`).join('')}</ol>
</section>` : ''}

${c.apply.open ? `<section class="sec" id="bewerben">
  <div class="wl-card reveal">
    <div class="wl-text">${sticker('star', 't2')}<h2 class="title">${esc(c.apply.title)}</h2><p class="lead">${esc(c.apply.text)}</p>
      ${c.links.contactEmail ? `<p class="apply-contact">${icon('mail', 'ic ic-sm')}Fragen vorab? <a href="mailto:${esc(c.links.contactEmail)}">${esc(c.links.contactEmail)}</a></p>` : ''}
    </div>
    ${applyForm(c, invite ? invite.code : '')}
  </div>
</section>` : ''}

<section class="sec sec-tight" id="fragen">
  <h2 class="sub">${esc(c.faq.title)}</h2>
  <div class="faq">${c.faq.items.map(f => `<details><summary>${esc(f.q)}<span class="plus" aria-hidden="true"></span></summary><div>${nl2p(f.a)}</div></details>`).join('')}</div>
</section>

${contactBox(c)}

${c.links.shopUrl ? `<section class="sec">
  <div class="shop-card reveal">
    <div><h2 class="title">Schau dir Ayvo an.</h2><p class="lead">Display, Box und Zubehör findest du im Ayvo-Shop.</p><a class="btn btn-white" href="${esc(c.links.shopUrl)}">Zum Shop ${icon('arrow', 'ic ic-sm')}</a></div>
    <img src="/assets/geist.svg" alt="" width="220" height="196" class="shop-geist">
  </div>
</section>` : ''}`;

  const title = invite ? `${fill(c.invite.greeting, name)} · Ayvo Partner` : 'Ayvo Partnerprogramm für Creator';
  return `${head(title, h.text, { noindex: !!invite, css: ['partner.css'] })}
<script src="/site.js?v=${VERSION}" defer></script>
</head>
<body class="p-home p-partner">
<a class="skip" href="#main">Zum Inhalt springen</a>
${header(c)}
<main id="main">
${body}
</main>
${footer(c)}
</body>
</html>`;
}

function pageMessage(c, { title, text, status = 404 }) {
  return `${head(title + ' · Ayvo Partner', text, { noindex: true, css: ['partner.css'] })}
<script src="/site.js?v=${VERSION}" defer></script>
</head>
<body class="p-msg">
${header(c)}
<main id="main"><section class="msg"><div class="msg-card">${sticker(status >= 400 ? 'close' : 'check', status >= 400 ? 't3' : 't1')}<h1 class="ptitle">${esc(title)}</h1>${nl2p(text)}<a class="btn btn-primary" href="/">Zur Partner-Seite</a></div></section></main>
${footer(c)}
</body>
</html>`;
}

function pageAdmin() {
  return `${head('Admin · Ayvo Partner', 'Admin-Bereich', { noindex: true, css: ['admin.css', 'partner.css'] })}
<script src="/admin.js?v=${VERSION}" defer></script>
</head>
<body class="p-admin">
<div id="app" class="adm"><p class="adm-loading">Lädt …</p></div>
</body>
</html>`;
}

module.exports = { pageHome, pageMessage, pageAdmin, esc, PLATFORMS, FOLLOWERS };
