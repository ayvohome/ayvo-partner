'use strict';
/* Neues Admin-Passwort: node scripts/passwort-hash.js "neues-passwort"
   Ausgabe als ADMIN_PASSWORD_HASH in Vercel (Umgebungsvariablen) eintragen. */
const { hashPassword } = require('../src/auth');
const pw = process.argv[2];
if (!pw || pw.length < 8) { console.error('Bitte ein Passwort mit mindestens 8 Zeichen angeben.'); process.exit(1); }
console.log(hashPassword(pw));
