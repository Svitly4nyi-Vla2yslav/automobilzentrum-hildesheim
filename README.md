# Automobilzentrum Hildesheim

Eigenständiges Autohaus-Portal, React + TypeScript + Vite, Motion, Express/MongoDB. Entwicklungsstand: nicht zur produktiven Verarbeitung personenbezogener Daten freigegeben.

## Start

Node 24+, MongoDB, npm:

```bash
npm ci
cp .env.example .env
node server/password.js
# ADMIN_USERNAME, ADMIN_PASSWORD_HASH, MONGODB_URI und SESSION_SECRET in .env setzen.
# Zufälliges SESSION_SECRET: node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
npm run server
# zweites Terminal
npm run dev
```

Admin: /admin. Die erste Benutzeridentität wird über die Umgebungsvariablen angelegt, keine Standardpasswörter. Für Mitarbeiter sind weitere persönliche Konten vor Produktivbetrieb einzurichten. Passwort-Hash und Datenbank ausschließlich serverseitig. Die App speichert ausschließlich Daten in MongoDB und Medien auf dem Host. Kein Autaxo erforderlich.

```bash
npm run build
npm test
```

Für den produktiven Server APP_ORIGIN auf die tatsächliche HTTPS-Origin setzen, NODE_ENV=production, MongoDB und MEDIA_DIR persistent sichern. TLS über Reverse Proxy; Session-Cookie ist dann Secure. Vor Freigabe: Rollenverwaltung, Audit, Upload-Härtung (Bilddekodierung/Re-encoding), E-Mail, Lösch- und Aufbewahrungskonzept, Backup/Restore, End-to-End-Tests, Hosting-/Datenschutzprüfung. Die Website ist absichtlich noindex; erst nach Freigabe auf Indexierung umstellen.

## Medien

Mobile Hero: vom Auftraggeber in diesem Gespräch bereitgestelltes MP4, 480 × 848, 17,53 s. Logo, Hero-Fallback und About-Foto aus dem bisherigen AMZ-Auftritt. Rechte vor öffentlichem Rollout bestätigen.

Desktop Hero: Adobe Stock 466102050, HD erworben; Original in der privaten Medienablage halten, nicht als frei redistributierbare Datei im öffentlichen Git-Repository. Für die eigene lizenzierte Website eine weboptimierte MP4-Datei als `public/media/hero-desktop.mp4` bereitstellen und `VITE_DESKTOP_VIDEO=/media/hero-desktop.mp4` in .env.local setzen. Ohne Variable erscheint das eigene Titelbild. Beim Wechsel der Bildschirmgröße wird nur die passende Videoquelle verwendet. Video ist stumm, stoppbar und wird außerhalb des Viewports pausiert.

## Stand

Öffentliche Route: Homepage, Fahrzeugbestand und Detail, Ankauf-Wizard (4 Schritte), Suchauftrag, Kontakt/Terminanfrage, Leistungen, Über uns, Impressum und vorläufiger Datenschutz. Fahrzeuge werden nur aus eigener Datenbank angezeigt; kein erfundener Bestand. Anfragen inklusive Bildern werden serverseitig gespeichert. Admin zeigt Bestand, Anfragen, Bestandskennzahlen, Fahrzeugbearbeitung und Status. Verkaufte Autos werden archiviert. Integrationen sind als nicht verbunden gekennzeichnet.

Siehe [Referenzanalyse](docs/reference-analysis.md), [DESIGN.md](DESIGN.md) und [Produktions-Roadmap](docs/roadmap.md).
