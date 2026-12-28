'use strict';
/* =====================================================================
   Schaltet das zentrale Ayvo-Panel vor eine Website mit eigenem Admin.
   /api/panel/...   unterschriebene Anfrage des Panels. Was in "darf" steht,
                    läuft als kurz angemeldeter Admin durch die normale
                    Admin-Schnittstelle, alle ihre Prüfungen gelten weiter.
   /admin/zentrale  Knopf "Ganzer Admin": tauscht ein 30-Sekunden-Ticket
                    gegen die normale Admin-Sitzung.
   Ohne AYVO_PANEL_KEY sind beide Wege zu.
   ===================================================================== */
const { createZentrale } = require('./zentrale');
const MAX = 200e3;

/* app: (req, res) der Website. cookie(req): "name=wert; ..." einer frischen Admin-Sitzung.
   wege: Pfade, die woanders liegen als unter /api/admin. */
module.exports = function anbinden({ ziel, app, cookie, darf, wege = {}, schluessel = process.env.AYVO_PANEL_KEY }) {
  const zentrale = createZentrale({ ziel, schluessel }), falsch = new Map();
  const ip = req => String((process.env.VERCEL && req.headers['x-real-ip']) || req.socket?.remoteAddress || '?');
  function zuViel(wer, zaehlen) {
    const t = Date.now(); let e = falsch.get(wer); if (!e || e.bis < t) e = { n: 0, bis: t + 900e3 };
    if (zaehlen) { e.n++; if (falsch.size > 5000) falsch.clear(); falsch.set(wer, e); }
    return e.n >= 30;
  }
  function antwort(res, code, body, typ, extra = {}) {
    const k = { 'Content-Type': typ, 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'DENY', 'Referrer-Policy': 'no-referrer', 'Strict-Transport-Security': 'max-age=63072000; includeSubDomains', 'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'; base-uri 'none'", ...extra };
    for (const n in k) res.setHeader(n, k[n]); res.statusCode = code; res.end(body);
  }
  const nein = (res, code, text) => antwort(res, code, JSON.stringify({ ok: false, error: text }), 'application/json; charset=utf-8');
  /* Vercel hat den Inhalt manchmal schon gelesen und zerlegt. JSON.stringify ergibt wieder genau das, was das Panel geschickt hat. */
  async function roh(req) {
    const v = req.body; if (v !== undefined && v !== null) return Buffer.isBuffer(v) ? v : Buffer.from(typeof v === 'string' ? v : JSON.stringify(v));
    const t = []; let n = 0; for await (const c of req) { if ((n += c.length) > MAX) throw new Error('zu groß'); t.push(c); } return Buffer.concat(t);
  }
  return async (req, res) => {
    let url; try { url = new URL(req.url, 'http://x'); } catch { return app(req, res); }
    const p = url.pathname, panel = p.startsWith('/api/panel/'), knopf = p === '/admin/zentrale' && req.method === 'POST';
    if (!panel && !knopf) return app(req, res);
    const wer = ip(req); if (zuViel(wer)) return nein(res, 429, 'Zu viele Versuche.');
    let b; try { b = await roh(req); if (b.length > MAX) throw 0; } catch { return nein(res, 413, 'Zu viele Daten auf einmal.'); }
    if (knopf) {
      let t = b.toString('utf8'); try { t = t.startsWith('{') ? JSON.parse(t).ticket : new URLSearchParams(t).get('ticket'); } catch { t = ''; }
      if (!zentrale.pruefeTicket(t)) { zuViel(wer, true); return nein(res, 403, 'Der Link ist abgelaufen. Bitte im Panel noch einmal auf „Ganzer Admin“ klicken.'); }
      return antwort(res, 200, '<!doctype html><html lang="de"><meta charset="utf-8"><meta http-equiv="refresh" content="0;url=/admin"><title>Einen Moment</title><p><a href="/admin">Weiter zum Admin</a></p></html>', 'text/html; charset=utf-8', { 'Set-Cookie': cookie(req, true) });
    }
    if (!zentrale.pruefe(req, b)) { zuViel(wer, true); return nein(res, 401, 'Die Unterschrift vom Panel stimmt nicht.'); }
    const rest = p.slice('/api/panel'.length);
    if (!darf.some(([m, re]) => m === req.method && re.test(rest))) return nein(res, 403, 'Das geht nur direkt auf der Website.');
    let body = {}; if (b.length) { try { body = JSON.parse(b.toString('utf8')); } catch { body = null; } if (!body || typeof body !== 'object' || Array.isArray(body)) return nein(res, 400, 'Ungültige Daten.'); }
    req.url = (Object.hasOwn(wege, rest) ? wege[rest] : '/api/admin' + rest) + url.search;
    Object.defineProperty(req, 'body', { value: body, configurable: true, writable: true });
    req.headers.cookie = cookie(req).split(';')[0]; req.headers.origin = 'https://' + req.headers.host;
    return app(req, res);
  };
};
