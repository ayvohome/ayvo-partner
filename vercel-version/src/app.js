'use strict';
/* =====================================================================
   Ayvo Partner – Server-Logik (läuft lokal mit server.js und auf Vercel
   über api/index.js). Keine Frameworks, nur Node.
   Öffentlich:  /            Partner-Seite
                /p/<code>    persönliche Einladung (zählt Aufrufe)
                POST /api/bewerbung
   Admin:       /admin       Admin-Menü (Passwort)
                /api/admin/* Daten für das Admin-Menü
   ===================================================================== */
const crypto = require('crypto');
const store = require('./store');
const auth = require('./auth');
const render = require('./render');
const { ICONS } = require('./icons');
const { SCHEMA, ICON_NAMES, cleanGroup, withDefaults, EMAIL_RE } = require('./content');

const CSP = "default-src 'self'; img-src 'self' data:; style-src 'self'; script-src 'self'; connect-src 'self'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'; object-src 'none'";

function send(res, status, body, type = 'text/html; charset=utf-8', extra = {}) {
  res.statusCode = status;
  res.setHeader('Content-Type', type);
  res.setHeader('Content-Security-Policy', CSP);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=()');
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
  res.setHeader('Cross-Origin-Resource-Policy', 'same-site');
  res.setHeader('Strict-Transport-Security', 'max-age=31536000');
  for (const [k, v] of Object.entries(extra)) res.setHeader(k, v);
  res.end(body);
}
const json = (res, status, obj, extra = {}) => send(res, status, JSON.stringify(obj), 'application/json; charset=utf-8', { 'Cache-Control': 'no-store', ...extra });

function cookies(req) {
  const out = {};
  String(req.headers.cookie || '').split(';').forEach(p => { const i = p.indexOf('='); if (i > 0) try { out[p.slice(0, i).trim()] = decodeURIComponent(p.slice(i + 1).trim()); } catch { /* kaputtes Cookie ignorieren */ } });
  return out;
}
const isHttps = req => (req.headers['x-forwarded-proto'] || '').split(',')[0] === 'https';
const cookie = (req, name, val, maxAge) => `${name}=${encodeURIComponent(val)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${isHttps(req) ? '; Secure' : ''}`;
/* Letzter Eintrag = vom eigenen Proxy (Vercel). Vorne kann jeder eine Adresse erfinden und so die Login-Bremse umgehen.
   Ohne Proxy zählt nur die echte Verbindung. */
const behindProxy = () => !!process.env.VERCEL || process.env.TRUST_PROXY === '1';
const ip = req => (behindProxy() && String(req.headers['x-forwarded-for'] || '').split(',').pop().trim()) || req.socket.remoteAddress || '?';

function readBody(req, limit = 64 * 1024) {
  return new Promise((resolve, reject) => {
    if (req.body !== undefined) { // Vercel hat den Body evtl. schon gelesen
      if (typeof req.body === 'object' && !Buffer.isBuffer(req.body)) return resolve(req.body || {});
      try { return resolve(JSON.parse(String(req.body) || '{}')); } catch { return reject(new Error('bad json')); }
    }
    let size = 0; const chunks = [];
    req.on('data', c => { size += c.length; if (size > limit) { reject(new Error('too big')); req.destroy(); } else chunks.push(c); });
    req.on('end', () => { try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}')); } catch { reject(new Error('bad json')); } });
    req.on('error', reject);
  });
}

/* Schutz gegen fremde Seiten, die Formulare an uns schicken (CSRF) */
function sameOrigin(req) {
  const o = req.headers.origin;
  if (!o) return true;
  try { return new URL(o).host === req.headers.host; } catch { return false; }
}

const now = () => new Date().toISOString();
const id = () => crypto.randomBytes(9).toString('base64url');
const clip = (s, n) => String(s == null ? '' : s).replace(/\r/g, '').trim().slice(0, n);
const STATUS = ['neu', 'in Prüfung', 'angenommen', 'abgelehnt'];

/* Einfache Bremse für das Bewerbungsformular (pro IP und Instanz) */
const applyHits = new Map();
function limited(hits, addr, max) {
  const t = Date.now(), list = (hits.get(addr) || []).filter(x => t - x < 3600e3);
  if (list.length <= max) list.push(t);
  hits.set(addr, list);
  if (hits.size > 5000) hits.clear();
  return list.length > max;
}
const applyLimited = addr => limited(applyHits, addr, 5);
/* Jeder gezählte Einladungs-Aufruf schreibt in den Speicher, darum auch hier eine Grenze */
const openHits = new Map();
const openLimited = addr => limited(openHits, addr, 30);

function slugCode(name) {
  const base = String(name || '').toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 24);
  return (base || 'creator') + '-' + crypto.randomBytes(2).toString('hex');
}

function partnerBase(req, c) {
  if (c.links.partnerUrl) return c.links.partnerUrl.replace(/\/$/, '');
  return `${isHttps(req) ? 'https' : 'http'}://${req.headers.host}`;
}

async function handle(req, res) {
  let url;
  try { url = new URL(req.url, 'http://x'); } catch { return send(res, 400, 'Ungültige Adresse.', 'text/plain; charset=utf-8'); }
  const p = url.pathname.replace(/\/+$/, '') || '/';
  const method = req.method;

  try {
    /* ---------- Öffentlich ---------- */
    if (method === 'GET' && (p === '/' || p === '/index.html')) {
      const d = await store.load();
      return send(res, 200, render.pageHome(withDefaults(d.content)), undefined, { 'Cache-Control': 'no-store' });
    }

    const inv = p.match(/^\/p\/([a-z0-9-]{3,40})$/);
    if (method === 'GET' && inv) {
      const code = inv[1];
      let d = await store.load();
      const invite = d.invites.find(x => x.code === code && x.active !== false);
      const c = withDefaults(d.content);
      if (!invite) return send(res, 404, render.pageMessage(c, { title: 'Link nicht gefunden', text: 'Dieser Einladungslink ist nicht mehr gültig. Hier geht es zur normalen Partner-Seite.' }));
      // Einmal pro Browser zählen (Cookie), damit Neuladen nicht mitzählt
      const seen = cookies(req)['ayvo_p_' + code];
      const extra = { 'Cache-Control': 'no-store' };
      if (!seen && !openLimited(ip(req))) {
        await store.update(dd => {
          const i = dd.invites.find(x => x.code === code);
          if (i) { i.opens = (i.opens || 0) + 1; i.lastOpen = now(); if (!i.firstOpen) i.firstOpen = i.lastOpen; }
        }).catch(e => console.error('[zaehlen]', e.message));
        extra['Set-Cookie'] = cookie(req, 'ayvo_p_' + code, '1', 30 * 86400);
      }
      return send(res, 200, render.pageHome(c, { invite }), undefined, extra);
    }

    if (method === 'POST' && p === '/api/bewerbung') {
      if (!sameOrigin(req)) return json(res, 403, { ok: false, message: 'Nicht erlaubt.' });
      const b = await readBody(req).catch(() => null);
      if (!b) return json(res, 400, { ok: false, message: 'Ungültige Anfrage.' });
      const d0 = await store.load();
      const c = withDefaults(d0.content);
      if (!c.apply.open) return json(res, 403, { ok: false, message: c.apply.closed });
      if (b.website) return json(res, 200, { ok: true, message: c.apply.thanks }); // Bot-Falle
      const a = {
        name: clip(b.name, 80), email: clip(b.email, 200).toLowerCase(),
        platform: render.PLATFORMS.includes(b.platform) ? b.platform : 'Andere',
        followers: render.FOLLOWERS.includes(b.followers) ? b.followers : '',
        channel: clip(b.channel, 300), message: clip(b.message, 2000), ref: clip(b.ref, 40).replace(/[^a-z0-9-]/g, ''),
      };
      if (!a.name || !a.channel) return json(res, 400, { ok: false, message: 'Bitte füll Name und Kanal aus.' });
      if (!EMAIL_RE.test(a.email)) return json(res, 400, { ok: false, message: 'Bitte gib eine gültige E-Mail-Adresse ein.' });
      if (b.consent !== true && b.consent !== '1' && b.consent !== 'true') return json(res, 400, { ok: false, message: 'Bitte bestätige die Einwilligung.' });
      if (applyLimited(ip(req))) return json(res, 429, { ok: false, message: 'Zu viele Versuche. Bitte probier es später noch mal.' });
      await store.update(d => {
        const dup = d.applications.find(x => x.email === a.email && Date.now() - Date.parse(x.createdAt) < 86400e3);
        if (dup) return;
        const invite = a.ref ? d.invites.find(x => x.code === a.ref) : null;
        if (invite) invite.applications = (invite.applications || 0) + 1;
        d.applications.unshift({ id: id(), createdAt: now(), status: 'neu', note: '', inviteName: invite ? invite.name : '', ...a });
        if (d.applications.length > 5000) d.applications.length = 5000;
      });
      return json(res, 200, { ok: true, message: c.apply.thanks });
    }

    /* ---------- Admin ---------- */
    if (method === 'GET' && p === '/admin') return send(res, 200, render.pageAdmin(), undefined, { 'Cache-Control': 'no-store' });

    if (p.startsWith('/api/admin/')) {
      res.setHeader('Cache-Control', 'no-store');
      const route = p.slice('/api/admin/'.length);
      if (method !== 'GET' && !sameOrigin(req)) return json(res, 403, { ok: false, error: 'Nicht erlaubt.' });

      if (route === 'login' && method === 'POST') {
        const addr = ip(req);
        if (auth.tooMany(addr)) return json(res, 429, { ok: false, error: 'Zu viele Versuche. Bitte warte 15 Minuten.' });
        const b = await readBody(req).catch(() => ({}));
        if (!auth.checkPassword(b.password)) {
          auth.failed(addr);
          await new Promise(r => setTimeout(r, 400));
          return json(res, 401, { ok: false, error: 'Passwort falsch.' });
        }
        auth.reset(addr);
        await store.update(d => { d.log.push({ at: now(), what: 'Login' }); }).catch(() => { });
        return json(res, 200, { ok: true }, { 'Set-Cookie': cookie(req, auth.COOKIE, auth.makeSession(), auth.MAX_AGE) });
      }
      if (route === 'logout' && method === 'POST') return json(res, 200, { ok: true }, { 'Set-Cookie': cookie(req, auth.COOKIE, '', 0) });

      const session = auth.readSession(cookies(req)[auth.COOKIE]);
      if (route === 'me') return json(res, 200, { ok: true, loggedIn: !!session });
      if (!session) return json(res, 401, { ok: false, error: 'Bitte neu anmelden.' });

      if (route === 'data' && method === 'GET') {
        const d = await store.load({ fresh: true });
        const c = withDefaults(d.content);
        return json(res, 200, {
          ok: true, content: c, schema: SCHEMA, icons: ICON_NAMES, iconPaths: Object.fromEntries(ICON_NAMES.map(n => [n, ICONS[n]])), statuses: STATUS,
          applications: d.applications, invites: d.invites, log: d.log.slice(-50).reverse(),
          base: partnerBase(req, c), storage: store.useBlob() ? 'Vercel Blob (dauerhaft)' : 'Lokale Datei',
        });
      }

      const appRoute = route.match(/^bewerbung\/([\w-]{6,20})$/);
      if (appRoute && method === 'PATCH') {
        const b = await readBody(req).catch(() => ({}));
        const ok = await store.update(d => {
          const a = d.applications.find(x => x.id === appRoute[1]);
          if (!a) return false;
          if (b.status !== undefined && STATUS.includes(b.status)) a.status = b.status;
          if (b.note !== undefined) a.note = clip(b.note, 2000);
          a.updatedAt = now();
          d.log.push({ at: now(), what: `Bewerbung ${a.name}: ${a.status}` });
          return true;
        });
        return ok ? json(res, 200, { ok: true }) : json(res, 404, { ok: false, error: 'Nicht gefunden.' });
      }
      if (appRoute && method === 'DELETE') {
        await store.update(d => {
          const a = d.applications.find(x => x.id === appRoute[1]);
          d.applications = d.applications.filter(x => x.id !== appRoute[1]);
          if (a) d.log.push({ at: now(), what: `Bewerbung gelöscht: ${a.name}` });
        });
        return json(res, 200, { ok: true });
      }

      if (route === 'einladung' && method === 'POST') {
        const b = await readBody(req).catch(() => ({}));
        const name = clip(b.name, 60);
        if (!name) return json(res, 400, { ok: false, error: 'Bitte einen Namen eingeben.' });
        const inv = { code: slugCode(name), name, platform: clip(b.platform, 30), handle: clip(b.handle, 200), note: clip(b.note, 500), createdAt: now(), opens: 0, applications: 0, active: true };
        await store.update(d => { d.invites.unshift(inv); d.log.push({ at: now(), what: `Einladungslink erstellt: ${name}` }); });
        return json(res, 200, { ok: true, invite: inv });
      }
      const invRoute = route.match(/^einladung\/([a-z0-9-]{3,40})$/);
      if (invRoute && method === 'PATCH') {
        const b = await readBody(req).catch(() => ({}));
        await store.update(d => { const i = d.invites.find(x => x.code === invRoute[1]); if (i && b.active !== undefined) i.active = !!b.active; });
        return json(res, 200, { ok: true });
      }
      if (invRoute && method === 'DELETE') {
        await store.update(d => {
          const i = d.invites.find(x => x.code === invRoute[1]);
          d.invites = d.invites.filter(x => x.code !== invRoute[1]);
          if (i) d.log.push({ at: now(), what: `Einladungslink gelöscht: ${i.name}` });
        });
        return json(res, 200, { ok: true });
      }

      const txt = route.match(/^texte\/(\w+)$/);
      if (txt && method === 'PUT') {
        const b = await readBody(req).catch(() => null);
        if (!b) return json(res, 400, { ok: false, error: 'Ungültige Anfrage.' });
        let clean;
        try { clean = cleanGroup(txt[1], b); } catch (e) { return json(res, 400, { ok: false, error: e.message }); }
        await store.update(d => { d.content[txt[1]] = clean; d.log.push({ at: now(), what: `Texte geändert: ${SCHEMA[txt[1]].label}` }); });
        return json(res, 200, { ok: true, value: clean });
      }
      if (txt && method === 'DELETE') { // auf Start-Text zurücksetzen
        if (!SCHEMA[txt[1]]) return json(res, 404, { ok: false, error: 'Unbekannt.' });
        await store.update(d => { delete d.content[txt[1]]; d.log.push({ at: now(), what: `Texte zurückgesetzt: ${SCHEMA[txt[1]].label}` }); });
        return json(res, 200, { ok: true });
      }

      if (route === 'bewerbungen.csv' && method === 'GET') {
        const d = await store.load({ fresh: true });
        const cols = ['createdAt', 'status', 'name', 'email', 'platform', 'followers', 'channel', 'inviteName', 'message', 'note'];
        const q = v => { let s = String(v == null ? '' : v); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; };
        const csv = '\ufeff' + [cols.join(';'), ...d.applications.map(a => cols.map(k => q(a[k])).join(';'))].join('\r\n');
        return send(res, 200, csv, 'text/csv; charset=utf-8', { 'Content-Disposition': 'attachment; filename="ayvo-partner-bewerbungen.csv"', 'Cache-Control': 'no-store' });
      }
      return json(res, 404, { ok: false, error: 'Unbekannt.' });
    }

    const c = withDefaults((await store.load().catch(() => ({ content: {} }))).content);
    return send(res, 404, render.pageMessage(c, { title: 'Seite nicht gefunden', text: 'Diese Seite gibt es nicht. Hier geht es zurück zur Partner-Seite.' }));
  } catch (e) {
    console.error('[fehler]', e);
    if (p.startsWith('/api/')) return json(res, 500, { ok: false, error: 'Serverfehler. Bitte später noch mal versuchen.', message: 'Serverfehler. Bitte später noch mal versuchen.' });
    return send(res, 500, '<!doctype html><meta charset="utf-8"><title>Fehler</title><p>Da ist etwas schiefgelaufen. Bitte lade die Seite gleich noch mal.</p>');
  }
}

module.exports = { handle };
