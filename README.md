# Automobilzentrum Hildesheim

Eigenständiges Autohaus-Portal, React + TypeScript + Vite, Motion, Express/MongoDB. Entwicklungsstand: nicht zur produktiven Verarbeitung personenbezogener Daten freigegeben.

## Start – Firebase (Standard für die Netlify-Website)

```bash
npm ci
cp .env.example .env.local
# VITE_DATA_MODE=firebase und alle VITE_FIREBASE_*-Werte privat aus der Firebase Console eintragen.
npm run dev
```

Die Vorlage enthält ausschließlich Variablennamen ohne Werte. `.env.local` und `.env` bleiben unversioniert. Auf Netlify werden die VITE-Werte über Project configuration → Environment variables (Production, Builds) gesetzt. VITE-Werte sind im Browser-Bundle sichtbar; keine Server-Secrets verwenden. Siehe [Firebase-Anleitung](docs/firebase-guide-uk.md).

Einmalig den lokalen Schutz vor versehentlich eingecheckten Konfigurationswerten aktivieren:
```bash
git config core.hooksPath .githooks
npm run check:secrets
```

## Alternative: Express/MongoDB

Node 24+, MongoDB, npm:

```bash
npm ci
cp .env.example .env
node server/password.js
# VITE_DATA_MODE=express, ADMIN_USERNAME, ADMIN_PASSWORD_HASH, MONGODB_URI, SESSION_SECRET und APP_ORIGIN in .env setzen.
# Zufälliges SESSION_SECRET: node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
npm run server
# zweites Terminal
npm run dev
```

Admin: /admin. Die erste Benutzeridentität wird über die Umgebungsvariablen angelegt, keine Standardpasswörter. Für Mitarbeiter sind weitere persönliche Konten vor Produktivbetrieb einzurichten. Passwort-Hash und Datenbank ausschließlich serverseitig. Im Express-Modus speichert die App Daten in MongoDB und Medien auf dem Host. Kein Autaxo erforderlich.

```bash
npm run build
npm test
```

Für den produktiven Server APP_ORIGIN auf die tatsächliche HTTPS-Origin setzen, NODE_ENV=production, MongoDB und MEDIA_DIR persistent sichern. TLS über Reverse Proxy; Session-Cookie ist dann Secure. Vor Freigabe: Rollenverwaltung, Audit, Upload-Härtung (Bilddekodierung/Re-encoding), E-Mail, Lösch- und Aufbewahrungskonzept, Backup/Restore, End-to-End-Tests, Hosting-/Datenschutzprüfung. Die Website ist absichtlich noindex; erst nach Freigabe auf Indexierung umstellen.

## Medien

Mobile Hero: vom Auftraggeber bereitgestelltes vertikales MP4. Desktop Hero: bereitgestellte `public/media/automotive-loop.webm` (VP9, 1920 × 1080, 10,92 s). Beide Videos sind stumm, stoppbar und werden außerhalb des Viewports pausiert. Das Titelbild bleibt als Fallback erhalten. Bei reduzierter Bewegung werden keine Hintergrundvideos abgespielt.

Logo: neues vom Auftraggeber bereitgestelltes transparentes AMZ-WebP. Die 3,6-Sekunden-Introanimation nutzt dieselbe Grafik für die Scheinwerfer, das Emblem und die wachsende Aussparung, durch die die bereits gerenderte Website sichtbar wird. Klick, Escape oder Tab überspringen sie; reduzierte Bewegung deaktiviert sie. Rechte vor öffentlichem Rollout bestätigen.

Das früher lizenzierte Adobe-Stock-Video wird nicht im Repository bereitgestellt oder aktuell verwendet.

## Stand

Öffentliche Route: Homepage, Fahrzeugbestand und Detail, Ankauf-Wizard (4 Schritte), Suchauftrag, Kontakt/Terminanfrage, Leistungen, Über uns, Impressum und vorläufiger Datenschutz. Fahrzeuge werden nur aus eigener Datenbank angezeigt; kein erfundener Bestand. Anfragen inklusive Bildern werden serverseitig gespeichert. Admin zeigt Bestand, Anfragen, Bestandskennzahlen, Fahrzeugbearbeitung und Status. Verkaufte Autos werden archiviert. Integrationen sind als nicht verbunden gekennzeichnet.

Siehe [Referenzanalyse](docs/reference-analysis.md), [DESIGN.md](DESIGN.md) und [Produktions-Roadmap](docs/roadmap.md).
