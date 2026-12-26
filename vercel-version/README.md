# Ayvo Partnerprogramm-Website (v1.2.0)

Eigenständige Version für Vercel, mit eigenem Admin-Menü. Die Dateien im Hauptordner dieses Repositorys (partner.ayvo-home.eu am Ayvo-Bot) sind davon unabhängig und unverändert.

Seite für Creator (TikTok, YouTube, Instagram, Twitch): erklärt Ayvo und das Partnerprogramm, nur mit Infos (Gerät, Konditionen, Ablauf, Content-Ideen, Regeln, Kontakt) und Admin-Menü. Bewerbungsformular ist aus und lässt sich im Admin unter Texte > Bewerbungsformular wieder einschalten.

Live: https://ayvo-partner.vercel.app – Admin: /admin

## So funktioniert es
- `src/app.js` = alle Routen (Startseite, /p/<code>, Bewerbung, Admin-API). Läuft lokal über `server.js` und auf Vercel über `api/index.js`.
- `src/content.js` = alle Texte mit Standardwerten. Im Admin unter "Texte" änderbar.
- `src/store.js` = Daten (Bewerbungen, Einladungslinks, Texte, Protokoll), immer AES-256-GCM verschlüsselt. Auf Vercel im privaten Blob-Speicher, lokal in `data/partner.enc`.
- Persönliche Einladungslinks `/p/<code>`: begrüßen den Creator mit Namen, zählen Aufrufe, Bewerbungen darüber werden zugeordnet.
- Admin-Login: Passwort als scrypt-Hash in der Umgebungsvariable `ADMIN_PASSWORD_HASH` (erzeugen mit `node scripts/passwort-hash.js "<pw>"`). Fehlt sie, ist der Login gesperrt. Passwort und Hash gehören nie in dieses Repository.

## Umgebungsvariablen
- `APP_SECRET` – Schlüssel für Verschlüsselung + Login-Cookies. Darf sich NIE ändern, sonst sind die Daten weg.
- `ADMIN_PASSWORD_HASH` – Hash vom Admin-Passwort, Pflicht für den Login.
- `TRUST_PROXY=1` – nur setzen, wenn ein eigener Proxy (Caddy, Nginx) davor läuft. Auf Vercel nicht nötig.
- `BLOB_READ_WRITE_TOKEN` – setzt Vercel automatisch, wenn der Blob-Speicher verbunden ist.
- `AYVO_PANEL_KEY` – öffentlicher Schlüssel vom Ayvo Panel (freiwillig, mehrere mit Komma). Leer = Verbindung aus.

## Zentrales Ayvo Panel (neu in 1.2)
Bewerbungen, Einladungslinks und Texte lassen sich auch über https://ayvo-panel.vercel.app bearbeiten, beide arbeiten mit denselben Daten. Jede Anfrage ist unterschrieben und gilt einmal für 60 Sekunden. Was erlaubt ist, steht fest in `src/zentral.js`.

## Lokal starten / prüfen
    npm install
    npm start          # http://localhost:8095
    npm run check      # Ayvo-Richtlinie (kein Inline-CSS/JS, keine Emojis)
    npm test           # 10 Tests
