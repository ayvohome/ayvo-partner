'use strict';
/* =====================================================================
   Alle Texte der Partner-Seite. Im Admin-Menü unter "Texte" änderbar.
   SCHEMA beschreibt, welche Felder es gibt (für das Admin-Formular),
   DEFAULTS sind die Start-Texte.
   ===================================================================== */
const { ICONS } = require('./icons');
const ICON_NAMES = Object.keys(ICONS).filter(n => !['arrow', 'sun', 'moon', 'menu', 'close', 'copy', 'trash', 'logout', 'download', 'text'].includes(n));

const t = (label, max, extra = {}) => ({ type: 'text', label, max, ...extra });
const ta = (label, max, extra = {}) => ({ type: 'textarea', label, max, ...extra });
const b = (label, extra = {}) => ({ type: 'bool', label, ...extra });
const list = (label, max, fields) => ({ type: 'list', label, maxItems: max, fields });

const SCHEMA = {
  hero: { label: 'Oben (blaue Fläche)', fields: {
    badge: t('Kleines Schild', 60), title: t('Große Überschrift', 80), text: ta('Text darunter', 400),
    primaryLabel: t('Knopf 1 (zu den Konditionen)', 40), secondaryLabel: t('Knopf 2 (zu "Was ist Ayvo")', 40), note: t('Kleiner Hinweis unter den Knöpfen', 120) } },
  invite: { label: 'Persönlicher Einladungslink', fields: {
    greeting: t('Begrüßung', 80, { help: '{name} wird durch den Namen aus dem Einladungslink ersetzt.' }),
    text: ta('Text unter der Begrüßung', 300, { help: '{name} geht auch hier.' }),
    dm: ta('Nachricht zum Kopieren (für TikTok/YouTube/Instagram)', 1000, { help: 'Im Admin-Menü unter Einladungslinks per Knopf kopierbar. {name} = Name, {link} = persönlicher Link.' }) } },
  terms: { label: 'Eckdaten (die 4 großen Zahlen)', fields: {
    items: list('Eckdaten', 4, { value: t('Zahl/Wert', 20), label: t('Beschreibung', 60) }) } },
  about: { label: 'Was ist Ayvo?', fields: {
    title: t('Überschrift', 80), text: ta('Text', 600),
    items: list('Karten', 9, { icon: { type: 'icon', label: 'Symbol' }, title: t('Titel', 50), text: ta('Text', 200) }) } },
  device: { label: 'Das Gerät', fields: {
    title: t('Überschrift', 80), text: ta('Text', 500),
    items: list('Daten (Tabelle)', 14, { label: t('Was', 50), value: t('Wert', 160) }) } },
  status: { label: 'Wo Ayvo gerade steht', fields: {
    title: t('Überschrift', 80), text: ta('Text', 400),
    items: list('Punkte', 8, { icon: { type: 'icon', label: 'Symbol' }, title: t('Titel', 50), text: ta('Text', 200) }) } },
  conditions: { label: 'Konditionen im Detail', fields: {
    title: t('Überschrift', 80), text: ta('Text', 400),
    items: list('Zeilen', 16, { label: t('Punkt', 50), value: t('Wert', 60), text: ta('Erklärung', 300) }),
    note: ta('Kleiner Hinweis unter der Tabelle', 300) } },
  program: { label: 'Was du bekommst', fields: {
    title: t('Überschrift', 80), text: ta('Text', 300),
    items: list('Vorteile', 9, { icon: { type: 'icon', label: 'Symbol' }, title: t('Titel', 50), text: ta('Text', 200) }) } },
  steps: { label: 'So läuft es ab', fields: {
    title: t('Überschrift', 80),
    items: list('Schritte', 6, { title: t('Titel', 50), text: ta('Text', 200) }) } },
  ideas: { label: 'Content-Ideen', fields: {
    title: t('Überschrift', 80), text: ta('Text', 300),
    items: list('Ideen', 9, { icon: { type: 'icon', label: 'Symbol' }, title: t('Titel', 50), text: ta('Text', 200) }) } },
  rules: { label: 'Was uns wichtig ist', fields: {
    title: t('Überschrift', 80), text: ta('Text', 300),
    items: list('Regeln', 10, { title: t('Regel', 80), text: ta('Erklärung', 240) }) } },
  audience: { label: 'Für wen', fields: {
    title: t('Überschrift', 80), text: ta('Text', 300),
    items: list('Plattformen', 6, { icon: { type: 'icon', label: 'Symbol' }, title: t('Titel', 40), text: ta('Text', 160) }) } },
  faq: { label: 'Fragen und Antworten', fields: {
    title: t('Überschrift', 80),
    items: list('Fragen', 20, { q: t('Frage', 140), a: ta('Antwort', 800) }) } },
  contact: { label: 'Interesse / Kontakt', fields: {
    title: t('Überschrift', 80), text: ta('Text', 500),
    mailLabel: t('Knopf E-Mail', 40), discordLabel: t('Knopf Discord', 40), note: t('Kleiner Hinweis', 160) } },
  apply: { label: 'Bewerbungsformular (aus = nur Infos)', fields: {
    open: b('Formular auf der Seite zeigen und Bewerbungen annehmen'), title: t('Überschrift', 80), text: ta('Text', 400), button: t('Knopf', 40),
    consent: ta('Einwilligungs-Text', 400), thanks: ta('Danke-Meldung nach dem Absenden', 300), closed: ta('Text, wenn geschlossen', 300) } },
  links: { label: 'Links und Kontakt', fields: {
    siteUrl: t('Ayvo-Website', 200, { url: true }), shopUrl: t('Shop', 200, { url: true }), discordUrl: t('Discord', 200, { url: true }),
    partnerUrl: t('Adresse dieser Partner-Seite', 200, { url: true, help: 'Wird für die Einladungslinks benutzt. Leer = automatisch.' }),
    contactEmail: t('Kontakt-Mail für Partner', 200, { email: true }),
    impressumUrl: t('Impressum', 200, { url: true }), datenschutzUrl: t('Datenschutz', 200, { url: true }) } },
};

const DEFAULTS = {
  hero: {
    badge: 'Ayvo Partnerprogramm',
    title: 'Mach Smart Home zu deinem Content.',
    text: 'Ayvo ist die ruhige Oberfläche für dein Zuhause. Hier findest du alles auf einen Blick: was Ayvo ist, was das Gerät kann, was du als Partner bekommst und wie die Zusammenarbeit abläuft.',
    primaryLabel: 'Konditionen ansehen', secondaryLabel: 'Was ist Ayvo?',
    note: 'Kostenlos, unverbindlich, keine Mindestlaufzeit',
  },
  invite: {
    greeting: 'Hey {name}, schön, dass du da bist.',
    text: 'Wir haben dich angeschrieben, weil dein Content richtig gut zu Ayvo passt. Hier siehst du in Ruhe alle Infos zu Ayvo und zum Partnerprogramm. Wenn du Lust hast, antworte einfach auf unsere Nachricht.',
    dm: 'Hey {name}! Ich bin vom Team von Ayvo, einem Smart-Home-System mit eigenem Display für Wand und Tisch. Dein Content passt richtig gut zu uns, deshalb würden wir dich gern als Partner dabeihaben: Gerät zum Testen, eigener Rabattcode für deine Community und Provision auf jeden Verkauf. Alle Infos in Ruhe hier: {link}',
  },
  terms: { items: [
    { value: '10 %', label: 'Provision auf jeden Verkauf' },
    { value: '10 %', label: 'Rabatt für deine Community' },
    { value: '30 Tage', label: 'zählt dein Link nach dem Klick' },
    { value: 'Gratis', label: 'Ayvo-Gerät zum Testen' },
  ] },
  about: {
    title: 'Was ist Ayvo?',
    text: 'Ayvo ist ein eigenes Smart-Home-System mit Display, ähnlich wie eine Home-Zentrale. Licht, Szenen, Raumklima und Automationen laufen auf einer klaren, ruhigen Oberfläche. Lokal bei dir zuhause und unterwegs über die Cloud.',
    items: [
      { icon: 'home', title: 'Alles an einem Ort', text: 'Licht, Szenen, Klima pro Raum, Energie und Automationen in einer Oberfläche statt in fünf Apps.' },
      { icon: 'bulb', title: 'Licht und Szenen', text: 'Morgen, Abend, Kino oder Alles aus: ein Tipp, und das ganze Zuhause stellt sich um.' },
      { icon: 'thermo', title: 'Raumklima', text: 'Temperatur und Licht pro Raum auf einen Blick, direkt auf dem Display.' },
      { icon: 'repeat', title: 'Automationen', text: 'Abläufe, die von selbst passieren, zum Beispiel beim Aufstehen oder beim Verlassen der Wohnung.' },
      { icon: 'cloud', title: 'Lokal und Cloud', text: 'Läuft direkt bei dir zuhause und ist unterwegs trotzdem erreichbar.' },
      { icon: 'headset', title: 'Sprachassistent', text: 'Ein eigener Ayvo-Sprachassistent für Geräte und Alltagsfragen ist in Entwicklung.' },
      { icon: 'shield', title: 'Datenschutz', text: 'Was zuhause passiert, kann auch zuhause bleiben. Lokaler Betrieb ist der Kern von Ayvo.' },
      { icon: 'tablet', title: 'Für die Wand gebaut', text: 'Das Ayvo-Display hängt an der Wand oder steht auf dem Tisch. Große Flächen, klare Schrift.' },
      { icon: 'users', title: 'Community', text: 'Ayvo entsteht zusammen mit der Community auf Discord. Ideen und Feedback fließen direkt ein.' },
    ],
  },
  device: {
    title: 'Das Gerät.',
    text: 'Ayvo ist nicht nur eine App, sondern ein echtes Gerät für dein Zuhause. Das macht es für Content besonders dankbar: Es sieht gut aus, leuchtet und lässt sich gut filmen.',
    items: [
      { label: 'Bauform', value: 'Display mit abgerundeten Ecken' },
      { label: 'Front', value: 'Schwarze Glasfront' },
      { label: 'Licht', value: 'Blaue Lichtleiste unten und rechts' },
      { label: 'Montage', value: 'Wandhalterung oder Tischständer' },
      { label: 'Ausführungen', value: 'Weiß, Sand und Graphit' },
      { label: 'Bedienung', value: 'Touch direkt am Display, dazu Web-Oberfläche' },
      { label: 'Betrieb', value: 'Lokal zuhause, unterwegs über die Cloud' },
      { label: 'Steuert', value: 'Licht, Szenen, Raumklima, Energie, Automationen' },
      { label: 'Erhältlich', value: 'Im Ayvo-Shop (shop.ayvo-home.eu)' },
    ],
  },
  status: {
    title: 'Wo Ayvo gerade steht.',
    text: 'Ayvo ist ein junges Projekt und wächst gerade. Genau deshalb ist jetzt der beste Zeitpunkt, als Creator früh dabei zu sein.',
    items: [
      { icon: 'bag', title: 'Shop ist online', text: 'Gerät und Zubehör gibt es im Ayvo-Shop.' },
      { icon: 'chat', title: 'Discord-Community', text: 'Die Ayvo-Community trifft sich auf Discord. Dort gibt es News, Support und Austausch.' },
      { icon: 'code', title: 'In Entwicklung', text: 'Ayvo wird laufend weiterentwickelt. Neue Funktionen kommen regelmäßig dazu.' },
      { icon: 'spark', title: 'Früh dabei', text: 'Als Partner bist du von Anfang an Teil davon und kannst die Geschichte mit erzählen.' },
    ],
  },
  conditions: {
    title: 'Die Konditionen im Detail.',
    text: 'Alles, was du wissen musst, bevor du dich entscheidest. Offen und ohne Kleingedrucktes.',
    items: [
      { label: 'Provision', value: '10 %', text: 'Vom Warenwert jeder Bestellung, die über deinen Link oder deinen Code kommt.' },
      { label: 'Rabatt für deine Community', value: '10 %', text: 'Mit deinem persönlichen Rabattcode im Ayvo-Shop.' },
      { label: 'Link-Laufzeit', value: '30 Tage', text: 'Kauft jemand innerhalb von 30 Tagen nach dem Klick auf deinen Link, zählt der Verkauf für dich.' },
      { label: 'Testgerät', value: 'Gratis', text: 'Du bekommst ein Ayvo-Gerät zum Testen, bevor du darüber sprichst.' },
      { label: 'Abrechnung', value: 'Monatlich', text: 'Du bekommst jeden Monat eine Übersicht über deine Verkäufe.' },
      { label: 'Auszahlung', value: 'Per Überweisung', text: 'Die genauen Details besprechen wir persönlich mit dir.' },
      { label: 'Kosten für dich', value: '0 €', text: 'Die Teilnahme ist komplett kostenlos.' },
      { label: 'Laufzeit', value: 'Keine Mindestlaufzeit', text: 'Du kannst jederzeit aufhören.' },
      { label: 'Exklusivität', value: 'Keine', text: 'Du darfst weiter mit anderen Marken zusammenarbeiten.' },
      { label: 'Content-Pflicht', value: 'Keine feste Anzahl', text: 'Du entscheidest, wie oft und in welchem Format du Ayvo zeigst.' },
    ],
    note: 'Fragen zu den Konditionen? Schreib uns einfach, wir erklären dir alles persönlich.',
  },
  program: {
    title: 'Was du als Partner bekommst.',
    text: 'Kein kompliziertes Vertragswerk. Du zeigst Ayvo so, wie es zu deinem Kanal passt, und wir kümmern uns um den Rest.',
    items: [
      { icon: 'euro', title: 'Provision', text: 'Für jede Bestellung über deinen Link oder Code bekommst du einen Anteil vom Umsatz.' },
      { icon: 'gift', title: 'Gerät zum Testen', text: 'Du bekommst Ayvo, bevor du darüber sprichst. Ehrliche Meinung ausdrücklich erwünscht.' },
      { icon: 'tag', title: 'Eigener Rabattcode', text: 'Deine Community spart mit deinem Code. So lohnt sich der Kauf für alle.' },
      { icon: 'link', title: 'Persönlicher Link', text: 'Ein eigener Link, über den wir jeden Verkauf sauber dir zuordnen.' },
      { icon: 'chart', title: 'Transparente Zahlen', text: 'Du siehst, wie viele Verkäufe über dich gekommen sind.' },
      { icon: 'flask', title: 'Früher Zugang', text: 'Neue Funktionen und Geräte siehst du vor allen anderen und kannst darüber berichten.' },
      { icon: 'chat', title: 'Direkter Draht', text: 'Eigene Partner-Rolle im Ayvo-Discord und ein fester Ansprechpartner aus dem Team.' },
      { icon: 'tool', title: 'Material von uns', text: 'Logos, Bilder und Infos zum Gerät bekommst du von uns, damit dein Content einfach wird.' },
      { icon: 'heart', title: 'Freiheit', text: 'Kein Skript, keine Vorgaben zum Format. Dein Stil, deine Community.' },
    ],
  },
  steps: {
    title: 'So läuft es ab.',
    items: [
      { title: 'Infos lesen', text: 'Schau dir in Ruhe an, was Ayvo ist und was das Partnerprogramm bietet. Genau dafür ist diese Seite da.' },
      { title: 'Melden', text: 'Wenn du Lust hast, antworte einfach auf unsere Nachricht oder schreib uns eine Mail.' },
      { title: 'Kurzes Kennenlernen', text: 'Wir klären offene Fragen und die Details zur Zusammenarbeit.' },
      { title: 'Ayvo testen', text: 'Du bekommst dein Gerät, deinen Link und deinen Rabattcode.' },
      { title: 'Teilen und verdienen', text: 'Zeig Ayvo in deinem Content. Jeder Verkauf über dich zählt.' },
    ],
  },
  ideas: {
    title: 'Content-Ideen.',
    text: 'Du kennst deine Community am besten. Falls du Inspiration brauchst, hier ein paar Ideen, die mit Ayvo gut funktionieren.',
    items: [
      { icon: 'gift', title: 'Unboxing', text: 'Auspacken, aufbauen, erster Eindruck. Klassiker, der immer läuft.' },
      { icon: 'home', title: 'Room Tour', text: 'Ayvo an der Wand als Mittelpunkt deines Setups oder deiner Wohnung.' },
      { icon: 'film', title: 'Szenen-Wechsel', text: 'Ein Tipp und das Licht geht von hell auf Kino. Perfekt für kurze Clips.' },
      { icon: 'repeat', title: 'Mein Morgen mit Ayvo', text: 'Ein Tag im Leben mit Automationen, vom Aufstehen bis zum Schlafengehen.' },
      { icon: 'play', title: 'Ehrliches Review', text: 'Was ist gut, was fehlt noch? Ehrliche Meinungen sind ausdrücklich erwünscht.' },
      { icon: 'spark', title: 'Vorher, nachher', text: 'Zimmer ohne und mit Smart Home. Starker Effekt für TikTok und Reels.' },
    ],
  },
  rules: {
    title: 'Was uns wichtig ist.',
    text: 'Nur ein paar einfache Regeln, damit es für alle fair bleibt.',
    items: [
      { title: 'Werbung kennzeichnen', text: 'Beiträge mit deinem Link oder Code müssen als Werbung oder Anzeige markiert sein.' },
      { title: 'Ehrlich bleiben', text: 'Erzähl, was du wirklich denkst. Keine Funktionen versprechen, die Ayvo nicht hat.' },
      { title: 'Fair mit dem Code', text: 'Deinen Rabattcode bitte nicht auf Gutschein-Seiten veröffentlichen.' },
      { title: 'Respektvoller Umgang', text: 'Kein Content, der beleidigt, hetzt oder andere schlecht macht.' },
    ],
  },
  audience: {
    title: 'Für wen ist das?',
    text: 'Für alle, die Technik, Wohnen oder Alltag zeigen. Wichtiger als die Follower-Zahl ist, dass deine Community dir vertraut.',
    items: [
      { icon: 'play', title: 'YouTube', text: 'Reviews, Setups, Room Tours und Tech-Videos.' },
      { icon: 'phone', title: 'TikTok', text: 'Kurze Clips, Smart-Home-Hacks, Vorher-Nachher.' },
      { icon: 'star', title: 'Instagram', text: 'Reels, Interior und Wohn-Inspiration.' },
      { icon: 'film', title: 'Twitch', text: 'Streamer-Setups und Live-Steuerung im Stream.' },
    ],
  },
  faq: {
    title: 'Fragen und Antworten',
    items: [
      { q: 'Kostet das Partnerprogramm etwas?', a: 'Nein. Die Teilnahme ist kostenlos und du kannst jederzeit aufhören.' },
      { q: 'Wie viele Follower brauche ich?', a: 'Es gibt keine feste Grenze. Uns ist wichtiger, dass dein Content zu Ayvo passt und deine Community aktiv ist.' },
      { q: 'Muss ich positiv über Ayvo sprechen?', a: 'Nein. Wir wollen deine ehrliche Meinung. Werbung muss natürlich als Werbung gekennzeichnet sein.' },
      { q: 'Wie viele Videos oder Posts muss ich machen?', a: 'Es gibt keine feste Anzahl. Du entscheidest selbst, wie oft und in welchem Format du Ayvo zeigst.' },
      { q: 'Darf ich auch mit anderen Marken arbeiten?', a: 'Ja. Es gibt keine Exklusivität.' },
      { q: 'Muss ich das Testgerät zurückschicken?', a: 'Das besprechen wir persönlich mit dir, bevor du das Gerät bekommst.' },
      { q: 'Wie und wann bekomme ich meine Provision?', a: 'Du bekommst jeden Monat eine Übersicht. Die genauen Details zur Auszahlung besprechen wir persönlich mit dir.' },
      { q: 'Woher weiß Ayvo, dass ein Verkauf von mir kommt?', a: 'Über deinen persönlichen Link und deinen Rabattcode. Beides wird deinem Namen zugeordnet.' },
      { q: 'Was ist, wenn ein Kunde das Gerät zurückschickt?', a: 'Für zurückgeschickte oder stornierte Bestellungen gibt es keine Provision.' },
      { q: 'Wie melde ich mich, wenn ich mitmachen will?', a: 'Antworte einfach auf unsere Nachricht oder schreib uns eine Mail. Die Adresse steht unten auf der Seite.' },
    ],
  },
  contact: {
    title: 'Lust dabei zu sein?',
    text: 'Dann antworte einfach auf unsere Nachricht. Oder schreib uns direkt eine Mail, wir melden uns schnell bei dir.',
    mailLabel: 'E-Mail schreiben', discordLabel: 'Zum Discord',
    note: 'Unverbindlich. Erst reden, dann entscheiden.',
  },
  apply: {
    open: false,
    title: 'Werde Ayvo Partner.',
    text: 'Erzähl uns kurz, wer du bist und wo man dich findet. Wir melden uns per Mail.',
    button: 'Bewerbung senden',
    consent: 'Ich bin einverstanden, dass Ayvo meine Angaben speichert, um meine Bewerbung zu bearbeiten und mich dazu zu kontaktieren. Ich kann das jederzeit widerrufen.',
    thanks: 'Danke! Deine Bewerbung ist bei uns. Wir melden uns per Mail.',
    closed: 'Gerade nehmen wir keine neuen Bewerbungen an. Schau bald wieder vorbei.',
  },
  links: {
    siteUrl: 'https://ayvo-home.eu', shopUrl: 'https://shop.ayvo-home.eu', discordUrl: 'https://team.ayvo-home.eu/community',
    partnerUrl: '', contactEmail: 'co-founder@ayvo-home.eu',
    impressumUrl: 'https://ayvo-home.eu/impressum', datenschutzUrl: 'https://ayvo-home.eu/datenschutz',
  },
};

const EMAIL_RE = /^[^\s@]{1,64}@[^\s@]{1,190}\.[a-z]{2,}$/i;
const okUrl = s => { try { const u = new URL(s); return u.protocol === 'https:' || u.protocol === 'http:'; } catch { return false; } };

/* Einen Wert nach Schema säubern (Länge, Typ). Wirft Fehler mit lesbarer Meldung. */
function cleanField(f, v) {
  if (f.type === 'bool') return !!v;
  if (f.type === 'icon') return ICON_NAMES.includes(v) ? v : 'home';
  if (f.type === 'list') {
    if (!Array.isArray(v)) return [];
    return v.slice(0, f.maxItems).map(it => {
      const o = {};
      for (const [k, sf] of Object.entries(f.fields)) o[k] = cleanField(sf, it && it[k]);
      return o;
    });
  }
  const s = String(v == null ? '' : v).replace(/\r/g, '').slice(0, f.max || 500);
  const flat = s.trim();
  if (f.url && flat && !okUrl(flat)) throw new Error(`${f.label}: bitte eine Adresse mit https:// eingeben.`);
  if (f.email && flat && !EMAIL_RE.test(flat)) throw new Error(`${f.label}: bitte eine gültige E-Mail-Adresse eingeben.`);
  return f.type === 'text' ? flat : s;
}

function cleanGroup(key, value) {
  const g = SCHEMA[key];
  if (!g) throw new Error('Unbekannter Bereich.');
  const out = {};
  for (const [k, f] of Object.entries(g.fields)) out[k] = cleanField(f, value ? value[k] : undefined);
  return out;
}

/* Fehlende Gruppen/Felder mit Start-Texten auffüllen */
function withDefaults(c) {
  const out = {};
  for (const key of Object.keys(DEFAULTS)) {
    out[key] = { ...DEFAULTS[key], ...((c && c[key]) || {}) };
  }
  return out;
}

module.exports = { SCHEMA, DEFAULTS, ICON_NAMES, cleanGroup, withDefaults, EMAIL_RE, okUrl };
