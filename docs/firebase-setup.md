# Firebase – Automobilzentrum Hildesheim

Ukrainische Schritt-für-Schritt-Anleitung: [firebase-guide-uk.md](firebase-guide-uk.md).

## Architektur
- Cloud Firestore: `vehicles/{vehicleId}`, `inquiries/{anonymousUid}`, `staff/{uid}`.
- Firebase Authentication: Google (bevorzugt), E-Mail/Passwort (Alternative) für Mitarbeiter und anonyme Identität für einzelne Kundenanfragen.
- Cloud Storage: `vehicles/{vehicleId}/{photo}` und getrennt `inquiryUploads/{uid}/{slot}`. Kundenbilder werden nur über einen autorisierten Mitarbeiter-Download abgerufen, nicht über öffentlich ausgegebene Download-URLs.
- Die neue Integration verwendet das modulare Web SDK. Express/MongoDB bleibt als alternative Betriebsart erhalten (`VITE_DATA_MODE=express`); keine automatische Datenmigration zwischen den Systemen.
- Ohne Backend-Konfiguration zeigt die statische Vorschau sechs ausdrücklich als Beispiele markierte Fahrzeuge; Eine isolierte Mitarbeiter-Demo mit ausschließlich fiktiven Daten ist verfügbar; Änderungen bleiben im Arbeitsspeicher der Registerkarte und werden weder veröffentlicht noch an das Backend übermittelt.

## Einrichtung durch den Projektinhaber
1. Firebase Console → bestehendes AMZ-Projekt öffnen. Firestore in Production Mode erstellen, sofern noch nicht vorhanden; für neue Ressourcen eine geeignete EU-Region auswählen. Keine vorhandene Datenbank überschreiben oder Region unüberlegt wechseln.
2. Authentication → Sign-in method → Google, Email/Password und Anonymous aktivieren. Unter Settings → Authorised domains den eigenen Produktionsdomain für OAuth eintragen. Verifizierte Google-Konten erzeugen beim ersten Login einen eigenen Antrag (`staff/{uid}`, `role: pending`). Der Inhaber sieht offene Anträge live unter Mitarbeiter und kann nur die Rolle `employee` freigeben, ablehnen oder widerrufen. Kein Zugriff vor der Freigabe. Der Inhaber (`owner`) wird weiterhin ausschließlich durch einen Firebase-Projektadministrator in der Console provisioniert. E-Mail/Passwort bleibt eine alternative Anmeldung für freigegebene Konten. Wird ein Auth-Konto neu erstellt, muss die Rolle der neuen UID zugeordnet werden. Mitarbeitende mit alten manuell angelegten Rollen werden weiterhin über die Console verwaltet.
3. Storage einrichten (Blaze mit Billing-Konto erforderlich; vor Aktivierung Kosten prüfen und Budgetwarnungen setzen, diese sind keine harte Kostengrenze). Bestehenden Bucket nicht ersetzen. Den Bucket-Namen exakt aus der Web-App-Konfiguration übernehmen.
4. Vor öffentlicher Verbindung die Regeln mit einem autorisierten Projektkonto bereitstellen. Projekt-ID sorgfältig prüfen, vorhandene Regeln vergleichen und sichern:
   ```bash
   npm install
   npx firebase-tools login
   npx firebase-tools deploy --project YOUR_PROJECT_ID --only firestore:rules,storage
   ```
   Bei der Storage-Regelbereitstellung die erforderliche IAM-Freigabe für Firestore-Zugriffe bestätigen. Die Regeln sind standardmäßig geschlossen; öffentliche Fahrzeugabfragen nur auf verfügbare Fahrzeuge.
5. Storage-CORS für autorisierte Browser-Downloads: `firebase-cors.json` um den endgültigen Produktions-Origin ergänzen; lokale Origins für Produktion entfernen, falls nicht benötigt. Mit autorisiertem Google Cloud CLI-Konto: `gcloud storage buckets update gs://EXACT_BUCKET --cors-file=firebase-cors.json`.
6. Project settings → Your apps → Web app → SDK configuration. Die folgenden öffentlichen Konfigurationswerte in Netlify Site configuration → Environment variables (Build scope) eintragen und neu deployen. Für lokale Entwicklung die leere `.env.example` nach `.env.local` kopieren und die Werte dort privat eintragen. Im Repository und in netlify.toml bleiben alle Konfigurationswerte aus; Production-Builds werden ohne vollständige Netlify-Umgebungsvariablen abgebrochen.
   - `VITE_DATA_MODE=firebase`
   - `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_STORAGE_BUCKET`, `VITE_FIREBASE_APP_ID`, `VITE_FIREBASE_MESSAGING_SENDER_ID`
   - VITE-Werte sind im Browser-Bundle sichtbar. Keine konkreten Konfigurationswerte committen; niemals Service-Account-Schlüssel, Passwörter oder private Schlüssel als VITE-Variablen verwenden. API-Key auf benötigte Firebase-APIs beschränken.
7. App Check → Web-App mit reCAPTCHA Enterprise registrieren, `VITE_FIREBASE_APPCHECK_SITE_KEY` setzen, Domains korrekt registrieren. Erst nach Funktionsprüfung App Check für Firestore und Storage erzwingen. Anonyme Uploads benötigen zusätzlich eine belastbare Abuse-/Rate-Limit-Strategie (z.B. serverseitiger Endpunkt mit IP-/Nutzerlimits); 8 Fotos und eine Anfrage je UID begrenzen nicht die Zahl neu angelegter anonymer Konten. Keine echte Kundendaten in diese Vorschau laden, bevor Sicherheit, Aufbewahrung, Datenschutzinformationen und Löschprozesse geprüft sind.
8. Auf `/admin` mit dem persönlichen Owner-Konto anmelden. Die Vorschau enthält nur fiktive Daten; reale Fahrzeuge manuell anlegen. Echte Angebote manuell anlegen, Fotos hochladen, Status Verfügbar setzen. Die generierten Symbolbilder sind **keine Originalbilder der angebotenen Autos** und werden entsprechend gekennzeichnet.
9. Vor Freigabe mit Testdaten ausführen: Gast kann nur verfügbare Fahrzeuge lesen; Gast kann keine fremden Anfragen/Fotos lesen oder Fahrzeuge ändern; employee kann Fahrzeuge pflegen, aber nicht endgültig löschen; owner kann löschen; Kundenformular mit und ohne Foto; private Downloads; Status Archiv/Verkauft verschwindet öffentlich; Demo- und Originalfotos korrekt dargestellt. Emulatoren lokal: `npx firebase-tools emulators:start --project demo-amz`; `VITE_FIREBASE_EMULATORS=true` nur im Vite-Dev-Modus verwenden (Projekt-ID und übrige SDK-Werte für Emulatoren passend setzen).
10. Für Produktion Backups, Aufbewahrung und Bereinigung verwaister Uploads, Löschung personenbezogener Daten, Projektzugriffsrollen und Billing-Überwachung einrichten. Die Portale mobile.de/AutoScout24/Kleinanzeigen bleiben noch nicht verbunden.

## Bildregeln
Bis zu 8 JPEG-, PNG- oder WebP-Dateien pro Fahrzeug bzw. Anfrage, je maximal 5 MiB. Dateisignatur wird im Client validiert; Firebase-Regeln prüfen serverseitig Dateigröße und Content-Type. Für ein öffentliches Produktionssystem zusätzlich serverseitige Bilddekodierung/Schadsoftwareprüfung und Metadatenentfernung vorsehen. Keine vertraulichen Dokumente auf Fahrzeugfotos aufnehmen. Öffentliche Katalogbilder sind bestimmungsgemäß öffentlich; bereits ausgegebene Download-Tokens sollten bei Bedarf widerrufen werden.

## Erweiterte Fahrzeugdaten
Die Fahrzeugverwaltung unterstützt Erstzulassungsmonat, Ausstattungslinie, Türen, Sitzplätze, Vorbesitzer und eine zeilenbasierte Ausstattungsliste. Vor dem Speichern dieser zusätzlichen optionalen Felder die aktualisierten Firestore-Regeln bereitstellen; bestehende Datensätze bleiben kompatibel.
Der Finanzierungsrechner ist eine frei parametrierbare, unverbindliche Rechenhilfe und enthält keine bestätigten Bankkonditionen.
