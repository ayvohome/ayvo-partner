'use strict';
/* =====================================================================
   Speicher für alle Daten (Bewerbungen, Einladungslinks, Texte, Zähler).
   - Auf Vercel: privater Vercel-Blob-Speicher (BLOB_READ_WRITE_TOKEN).
   - Lokal: Datei data/partner.json.
   Die Daten werden immer verschlüsselt abgelegt (AES-256-GCM).
   Schlüssel = aus APP_SECRET abgeleitet. APP_SECRET nie ändern, sonst
   sind alte Daten nicht mehr lesbar.
   ===================================================================== */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const BLOB_PATH = 'ayvo-partner/daten.enc';
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, '..', 'data');
const FILE = path.join(DATA_DIR, 'partner.enc');

const secret = require('./secret');
const KEY = () => crypto.createHash('sha256').update('ayvo-partner-daten|' + secret()).digest();

function encrypt(obj) {
  const iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv('aes-256-gcm', KEY(), iv);
  const data = Buffer.concat([c.update(JSON.stringify(obj), 'utf8'), c.final()]);
  return Buffer.concat([Buffer.from('AYP1'), iv, c.getAuthTag(), data]);
}
function decrypt(buf) {
  if (!buf || buf.length < 32 || buf.subarray(0, 4).toString() !== 'AYP1') throw new Error('Datenformat unbekannt');
  const iv = buf.subarray(4, 16), tag = buf.subarray(16, 32), data = buf.subarray(32);
  const d = crypto.createDecipheriv('aes-256-gcm', KEY(), iv);
  d.setAuthTag(tag);
  return JSON.parse(Buffer.concat([d.update(data), d.final()]).toString('utf8'));
}

const useBlob = () => !!process.env.BLOB_READ_WRITE_TOKEN;
let blobLib = null;
const blob = () => (blobLib = blobLib || global.__ayvoBlob || require('@vercel/blob'));

async function readRaw() {
  if (useBlob()) {
    const r = await blob().get(BLOB_PATH, { access: 'private', useCache: false });
    if (!r || r.statusCode !== 200) return null;
    return Buffer.from(await new Response(r.stream).arrayBuffer());
  }
  try { return fs.readFileSync(FILE); } catch { return null; }
}
async function writeRaw(buf) {
  if (useBlob()) {
    await blob().put(BLOB_PATH, buf, { access: 'private', addRandomSuffix: false, allowOverwrite: true, contentType: 'application/octet-stream', cacheControlMaxAge: 60 });
    return;
  }
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const tmp = FILE + '.tmp';
  fs.writeFileSync(tmp, buf, { mode: 0o600 });
  fs.renameSync(tmp, FILE);
}

const empty = () => ({ v: 1, content: {}, applications: [], invites: [], views: {}, log: [] });

/* Kurzer Zwischenspeicher pro Server-Instanz, damit nicht jeder Seitenaufruf
   den Blob liest. Schreiben geht immer sofort durch. */
let cache = null, cacheAt = 0;
const CACHE_MS = 5000;

async function load({ fresh = false } = {}) {
  if (!fresh && cache && Date.now() - cacheAt < CACHE_MS) return structuredClone(cache);
  const raw = await readRaw();
  let d = empty();
  if (raw) {
    try { d = { ...empty(), ...decrypt(raw) }; }
    catch (e) { console.error('[store] Daten nicht lesbar:', e.message); throw new Error('Daten nicht lesbar (APP_SECRET geändert?)'); }
  }
  cache = d; cacheAt = Date.now();
  return structuredClone(d);
}

/* Ändern: frisch lesen, Funktion anwenden, speichern. Nacheinander pro Instanz. */
let queue = Promise.resolve();
function update(fn) {
  const run = queue.then(async () => {
    const d = await load({ fresh: true });
    const result = await fn(d);
    if (d.log.length > 300) d.log = d.log.slice(-300);
    await writeRaw(encrypt(d));
    cache = d; cacheAt = Date.now();
    return result;
  });
  queue = run.catch(() => { });
  return run;
}

module.exports = { load, update, encrypt, decrypt, useBlob };
