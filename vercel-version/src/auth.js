'use strict';
/* =====================================================================
   Admin-Login: ein Passwort (für alle Ayvo-Seiten gleich).
   Gespeichert ist nur der scrypt-Hash, nie das Passwort selbst.
   Der Hash kommt nur aus der Umgebungsvariable ADMIN_PASSWORD_HASH
   (erzeugen: node scripts/passwort-hash.js "passwort"). Fehlt sie, ist der
   Admin-Login gesperrt. Der Hash gehört nie in dieses Repository.
   Sitzung = signiertes Cookie (HMAC mit APP_SECRET), 12 Stunden gültig.
   ===================================================================== */
const crypto = require('crypto');

const COOKIE = 'ayvo_partner_admin';
const MAX_AGE = 12 * 3600;

function hashPassword(pw) {
  const salt = crypto.randomBytes(16);
  return 'scrypt$' + salt.toString('hex') + '$' + crypto.scryptSync(String(pw), salt, 32).toString('hex');
}
function checkPassword(pw) {
  const [kind, saltHex, hashHex] = String(process.env.ADMIN_PASSWORD_HASH || '').split('$');
  if (kind !== 'scrypt' || !saltHex || !hashHex) return false;
  const want = Buffer.from(hashHex, 'hex');
  const got = crypto.scryptSync(String(pw || '').slice(0, 200), Buffer.from(saltHex, 'hex'), want.length);
  return crypto.timingSafeEqual(want, got);
}

const secret = require('./secret');
const sign = s => crypto.createHmac('sha256', 'ayvo-partner-sitzung|' + secret()).update(s).digest('base64url');

function makeSession() {
  const payload = Buffer.from(JSON.stringify({ u: 'admin', exp: Math.floor(Date.now() / 1000) + MAX_AGE, n: crypto.randomBytes(8).toString('hex') })).toString('base64url');
  return payload + '.' + sign(payload);
}
function readSession(token) {
  if (!token || typeof token !== 'string') return null;
  const [payload, sig] = token.split('.');
  if (!payload || !sig) return null;
  const want = Buffer.from(sign(payload)), got = Buffer.from(sig);
  if (want.length !== got.length || !crypto.timingSafeEqual(want, got)) return null;
  try {
    const d = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    return d.exp > Date.now() / 1000 ? d : null;
  } catch { return null; }
}

/* Zu viele Fehlversuche bremsen (pro IP, pro Server-Instanz) */
const tries = new Map();
function tooMany(ip) {
  const now = Date.now(), t = tries.get(ip);
  if (!t || now - t.first > 15 * 60e3) return false;
  return t.n >= 8;
}
function failed(ip) {
  const now = Date.now(), t = tries.get(ip);
  if (!t || now - t.first > 15 * 60e3) tries.set(ip, { first: now, n: 1 });
  else t.n++;
  if (tries.size > 5000) tries.clear();
}
const reset = ip => tries.delete(ip);

module.exports = { COOKIE, MAX_AGE, hashPassword, checkPassword, makeSession, readSession, tooMany, failed, reset };
