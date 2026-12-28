'use strict';
/* Prüft die wichtigsten Wege: Seite, Einladung, Bewerbung, Admin-Login, Texte. */
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const http = require('http');
const fs = require('fs');
const os = require('os');
const path = require('path');

process.env.DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'ayvo-partner-test-'));
delete process.env.BLOB_READ_WRITE_TOKEN;
delete process.env.VERCEL;
const PW = 'test-' + require('crypto').randomBytes(8).toString('hex'); // nur für diesen Testlauf
process.env.ADMIN_PASSWORD_HASH = require('../src/auth').hashPassword(PW);
const { handle } = require('../src/app');
let server, base, cookie = '';

function req(method, p, body, headers = {}) {
  return new Promise((resolve, reject) => {
    const r = http.request(base + p, { method, headers: { 'Content-Type': 'application/json', Cookie: cookie, ...headers } }, res => {
      let d = ''; res.on('data', c => d += c); res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, text: d, json: () => JSON.parse(d) }));
    });
    r.on('error', reject);
    if (body) r.write(JSON.stringify(body));
    r.end();
  });
}

before(() => new Promise(r => { server = http.createServer(handle).listen(0, () => { base = 'http://127.0.0.1:' + server.address().port; r(); }); }));
after(() => { server.close(); fs.rmSync(process.env.DATA_DIR, { recursive: true, force: true }); });

test('Startseite lädt mit Sicherheits-Kopfzeilen', async () => {
  const r = await req('GET', '/');
  assert.equal(r.status, 200);
  assert.match(r.text, /Konditionen ansehen/);
  assert.match(r.headers['content-security-policy'], /script-src 'self'/);
  assert.doesNotMatch(r.text, /style="/);
});

test('Admin-Daten ohne Login gesperrt, falsches Passwort abgelehnt', async () => {
  assert.equal((await req('GET', '/api/admin/data')).status, 401);
  assert.equal((await req('POST', '/api/admin/login', { password: 'falsch' })).status, 401);
});

test('Login mit richtigem Passwort', async () => {
  const r = await req('POST', '/api/admin/login', { password: PW });
  assert.equal(r.status, 200);
  cookie = r.headers['set-cookie'][0].split(';')[0];
  assert.equal((await req('GET', '/api/admin/me')).json().loggedIn, true);
});

let code;
test('Einladungslink erstellen, öffnen zählt einmal', async () => {
  const r = await req('POST', '/api/admin/einladung', { name: 'Lisa Müller', platform: 'TikTok' });
  code = r.json().invite.code;
  assert.match(code, /^lisa-mueller-[0-9a-f]{4}$/);
  const saved = cookie; cookie = '';
  const p1 = await req('GET', '/p/' + code);
  assert.equal(p1.status, 200);
  assert.match(p1.text, /Hey Lisa Müller/);
  cookie = p1.headers['set-cookie'][0].split(';')[0];
  await req('GET', '/p/' + code); // mit Cookie: zählt nicht noch mal
  cookie = saved;
  const d = (await req('GET', '/api/admin/data')).json();
  assert.equal(d.invites[0].opens, 1);
  assert.equal((await req('GET', '/p/gibt-es-nicht')).status, 404);
});

test('Bewerbung: Prüfungen und Speichern mit Einladung', async () => {
  // Standard: nur Infos, kein Formular
  const home = await req('GET', '/');
  assert.ok(!home.text.includes('id="bewerben"'));
  assert.match(home.text, /id="konditionen"/);
  assert.match(home.text, /id="kontakt"/);
  assert.equal((await req('POST', '/api/bewerbung', { name: 'X', email: 'x@y.de', channel: 'a', consent: true })).status, 403);
  const d0 = (await req('GET', '/api/admin/data')).json();
  assert.equal((await req('PUT', '/api/admin/texte/apply', { ...d0.content.apply, open: true })).status, 200);
  assert.match((await req('GET', '/')).text, /id="bewerben"/);
  const saved = cookie; cookie = '';
  assert.equal((await req('POST', '/api/bewerbung', { name: 'X', email: 'kaputt', channel: 'a', consent: true })).status, 400);
  assert.equal((await req('POST', '/api/bewerbung', { name: 'X', email: 'x@y.de', channel: 'a' })).status, 400);
  assert.equal((await req('POST', '/api/bewerbung', { name: 'X', email: 'x@y.de', channel: 'a', consent: true }, { Origin: 'https://boese.example' })).status, 403);
  const ok = await req('POST', '/api/bewerbung', { name: 'Lisa', email: 'Lisa@Example.com', platform: 'TikTok', followers: '1.000 bis 10.000', channel: 'tiktok.com/@lisa', message: 'Room Tour', consent: true, ref: code });
  assert.equal(ok.status, 200);
  cookie = saved;
  const d = (await req('GET', '/api/admin/data')).json();
  assert.equal(d.applications.length, 1);
  assert.equal(d.applications[0].email, 'lisa@example.com');
  assert.equal(d.applications[0].inviteName, 'Lisa Müller');
  assert.equal(d.invites[0].applications, 1);
  const id = d.applications[0].id;
  assert.equal((await req('PATCH', '/api/admin/bewerbung/' + id, { status: 'angenommen', note: 'passt' })).status, 200);
  const csv = await req('GET', '/api/admin/bewerbungen.csv');
  assert.match(csv.text, /angenommen/);
});

test('Texte ändern ist sofort live, falsche Links abgelehnt', async () => {
  const d = (await req('GET', '/api/admin/data')).json();
  const hero = { ...d.content.hero, title: 'Neuer Titel <b>' };
  assert.equal((await req('PUT', '/api/admin/texte/hero', hero)).status, 200);
  const page = await req('GET', '/');
  assert.match(page.text, /Neuer Titel &lt;b&gt;/);
  const links = { ...d.content.links, shopUrl: 'javascript:alert(1)' };
  assert.equal((await req('PUT', '/api/admin/texte/links', links)).status, 400);
  assert.equal((await req('DELETE', '/api/admin/texte/hero')).status, 200);
});

test('Daten liegen verschlüsselt auf der Platte', () => {
  const raw = fs.readFileSync(path.join(process.env.DATA_DIR, 'partner.enc'));
  assert.equal(raw.subarray(0, 4).toString(), 'AYP1');
  assert.ok(!raw.includes(Buffer.from('lisa@example.com')));
});

test('Ohne ADMIN_PASSWORD_HASH ist der Login gesperrt', () => {
  const { checkPassword } = require('../src/auth');
  const h = process.env.ADMIN_PASSWORD_HASH;
  delete process.env.ADMIN_PASSWORD_HASH;
  try { for (const pw of ['', PW, undefined]) assert.equal(checkPassword(pw), false); } finally { process.env.ADMIN_PASSWORD_HASH = h; }
});

test('Kaputte Adressen und Cookies legen den Server nicht lahm', async () => {
  assert.equal((await req('GET', '//')).status, 400);
  assert.equal((await req('GET', '/%ff')).status, 404);
  assert.equal((await req('GET', '/api/admin/me', null, { Cookie: 'x=%ff' })).status, 200);
});

test('Login-Bremse lässt sich nicht mit erfundener Adresse umgehen', async () => {
  let last;
  for (let i = 0; i < 9; i++) last = await req('POST', '/api/admin/login', { password: 'falsch' }, { 'X-Forwarded-For': '10.0.0.' + i });
  assert.equal(last.status, 429);
});
