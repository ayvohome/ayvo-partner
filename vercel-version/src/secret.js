'use strict';
/* Gemeinsames Geheimnis für Verschlüsselung und Login-Cookies.
   Auf Vercel: Umgebungsvariable APP_SECRET. Lokal: data/secret.key (wird erzeugt). */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

let cached = null;
module.exports = function secret() {
  if (process.env.APP_SECRET) return process.env.APP_SECRET;
  if (cached) return cached;
  const dir = process.env.DATA_DIR || path.join(__dirname, '..', 'data');
  const f = path.join(dir, 'secret.key');
  try { cached = fs.readFileSync(f, 'utf8').trim(); if (cached) return cached; } catch { }
  fs.mkdirSync(dir, { recursive: true });
  cached = crypto.randomBytes(32).toString('hex');
  fs.writeFileSync(f, cached, { mode: 0o600 });
  return cached;
};
