'use strict';
/* Vercel: alle Seiten, die keine Datei in public/ sind, landen hier. */
const { handle } = require('../src/app');
module.exports = (req, res) => handle(req, res);
