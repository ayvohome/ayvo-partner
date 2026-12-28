'use strict';
/* Baut einen kleinen Upload-Ordner für Vercel (ohne Git-Anbindung):
   alle Dateien gepackt in api/pack.js + Lader api/index.js.
   node scripts/vercel-pack.js <zielordner> */
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const root = path.join(__dirname, '..');
const out = process.argv[2];
if (!out) { console.error('Zielordner fehlt'); process.exit(1); }
const files = {};
(function walk(d) { for (const f of fs.readdirSync(d)) { const p = path.join(d, f); if (fs.statSync(p).isDirectory()) walk(p); else files[path.relative(root, p).split(path.sep).join('/')] = fs.readFileSync(p, 'utf8'); } })(path.join(root, 'src'));
(function walk(d) { for (const f of fs.readdirSync(d)) { const p = path.join(d, f); if (fs.statSync(p).isDirectory()) walk(p); else files[path.relative(root, p).split(path.sep).join('/')] = fs.readFileSync(p, 'utf8'); } })(path.join(root, 'public'));
files['package.json'] = fs.readFileSync(path.join(root, 'package.json'), 'utf8');
const packed = zlib.brotliCompressSync(Buffer.from(JSON.stringify(files)), { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 11 } }).toString('base64');
fs.mkdirSync(path.join(out, 'api'), { recursive: true });
fs.mkdirSync(path.join(out, 'public'), { recursive: true });
fs.writeFileSync(path.join(out, 'api', 'pack.js'), `module.exports=${JSON.stringify(packed)};\n`);
fs.writeFileSync(path.join(out, 'api', 'index.js'), `'use strict';
/* Lader: entpackt die Ayvo-Partner-Dateien nach /tmp und startet src/app.js. */
const fs = require('fs'), path = require('path'), zlib = require('zlib');
global.__ayvoBlob = require('@vercel/blob');
const DIR = '/tmp/ayvo-partner-' + require('./pack.js').length;
let files = null, app = null;
function boot() {
  if (app) return;
  files = JSON.parse(zlib.brotliDecompressSync(Buffer.from(require('./pack.js'), 'base64')).toString('utf8'));
  for (const [rel, txt] of Object.entries(files)) { const p = path.join(DIR, rel); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, txt); }
  app = require(path.join(DIR, 'src', 'app.js'));
}
const TYPES = { '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml' };
module.exports = (req, res) => {
  boot();
  const p = new URL(req.url, 'http://x').pathname;
  const key = 'public' + p, type = TYPES[path.extname(p)];
  if (req.method === 'GET' && type && Object.prototype.hasOwnProperty.call(files, key)) {
    res.statusCode = 200; res.setHeader('Content-Type', type); res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', p.startsWith('/assets/') ? 'public, max-age=604800' : 'public, max-age=300');
    return res.end(files[key]);
  }
  return app.handle(req, res);
};
`);
fs.writeFileSync(path.join(out, 'public', 'robots.txt'), 'User-agent: *\nDisallow: /admin\nDisallow: /p/\n');
fs.writeFileSync(path.join(out, 'vercel.json'), JSON.stringify({ outputDirectory: 'public', rewrites: [{ source: '/(.*)', destination: '/api/index' }] }) + '\n');
fs.writeFileSync(path.join(out, 'package.json'), JSON.stringify({ name: 'ayvo-partner', private: true, engines: { node: '>=20' }, dependencies: { '@vercel/blob': '^3.0.0' } }) + '\n');
console.log('Pack:', packed.length, 'Zeichen,', Object.keys(files).length, 'Dateien');
