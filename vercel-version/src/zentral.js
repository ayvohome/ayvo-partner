'use strict';
/* Was das zentrale Ayvo-Panel (https://ayvo-panel.vercel.app) auf der Partnerseite darf. Braucht AYVO_PANEL_KEY. */
const auth = require('./auth'), { handle } = require('./app');
module.exports = require('./anbinden')({
  ziel: 'partner', app: handle,
  cookie: (req, browser) => `${auth.COOKIE}=${encodeURIComponent(auth.makeSession())}${browser ? `; Path=/; HttpOnly; SameSite=Lax; Max-Age=${auth.MAX_AGE}${process.env.VERCEL ? '; Secure' : ''}` : ''}`,
  darf: [
    ['GET', /^\/(data|bewerbungen\.csv)$/], ['PATCH', /^\/bewerbung\/[\w-]{6,20}$/], ['DELETE', /^\/bewerbung\/[\w-]{6,20}$/],
    ['POST', /^\/einladung$/], ['PATCH', /^\/einladung\/[a-z0-9-]{3,40}$/], ['DELETE', /^\/einladung\/[a-z0-9-]{3,40}$/], ['PUT', /^\/texte\/\w+$/], ['DELETE', /^\/texte\/\w+$/],
  ],
});
