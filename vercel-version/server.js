'use strict';
/* Lokal starten: node server.js  ->  http://localhost:8095
   Liefert Dateien aus public/ und alles andere über src/app.js. */
const http = require('http');
const fs = require('fs');
const path = require('path');
const handle = require('./src/zentral');

const PORT = Number(process.env.PORT) || 8095;
const PUB = path.join(__dirname, 'public');
const TYPES = { '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.ico': 'image/x-icon', '.woff2': 'font/woff2' };

http.createServer((req, res) => {
  let p;
  try { p = decodeURIComponent(new URL(req.url, 'http://x').pathname); } catch { p = ''; } // kaputte Adresse beantwortet src/app.js
  const file = path.join(PUB, path.normalize(p).replace(/^(\.\.[/\\])+/, ''));
  if (req.method === 'GET' && file.startsWith(PUB + path.sep) && TYPES[path.extname(file)] && fs.existsSync(file) && fs.statSync(file).isFile()) {
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)], 'Cache-Control': 'no-cache', 'X-Content-Type-Options': 'nosniff' });
    return fs.createReadStream(file).pipe(res);
  }
  handle(req, res);
}).listen(PORT, () => console.log(`Ayvo Partner läuft: http://localhost:${PORT}  (Admin: /admin)`));
