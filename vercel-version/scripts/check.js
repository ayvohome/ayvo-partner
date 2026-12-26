'use strict';
/* Schnelle Prüfung vor dem Hochladen: Syntax, kein Inline-CSS/JS, keine Emojis in der Oberfläche. */
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const root = path.join(__dirname, '..');
let bad = 0;
const files = [];
(function walk(d) { for (const f of fs.readdirSync(d)) { if (['node_modules', 'data', '.git', '.vercel'].includes(f)) continue; const p = path.join(d, f); fs.statSync(p).isDirectory() ? walk(p) : files.push(p); } })(root);
for (const f of files) {
  const rel = path.relative(root, f);
  if (f.endsWith('.js')) { try { execFileSync(process.execPath, ['--check', f]); } catch { console.error('Syntaxfehler:', rel); bad++; } }
  if (/\.(js|html)$/.test(f) && !rel.startsWith('test')) {
    const s = fs.readFileSync(f, 'utf8');
    if (/\sstyle="/.test(s)) { console.error('Inline-Style in', rel); bad++; }
    if (!rel.startsWith("scripts") && /<script>(?!<\/script>)/.test(s)) { console.error('Inline-Script in', rel); bad++; }
    if (/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u.test(s)) { console.error('Emoji in', rel); bad++; }
  }
}
console.log(bad ? `${bad} Problem(e) gefunden.` : `Alles gut (${files.length} Dateien geprüft).`);
process.exit(bad ? 1 : 0);
