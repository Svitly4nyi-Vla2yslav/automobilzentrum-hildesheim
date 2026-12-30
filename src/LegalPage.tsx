import {dealer} from './dealer';

export default function Legal({privacy=false,onCookieSettings}:{privacy?:boolean;onCookieSettings:()=>void}) {
  return <section className="section inner legal">
    <h1>{privacy?'Datenschutzerklärung':'Impressum'}</h1>
    <h2>{privacy?'1. Verantwortliche Stelle':'Angaben gemäß § 5 DDG'}</h2>
    <p>Automobilzentrum Hildesheim<br/>Inhaberin: Maryam Yusufzei<br/>{dealer.address}<br/>{dealer.city}<br/>Deutschland<br/><a href={dealer.tel}>{dealer.phone}</a><br/><a href={'mailto:'+dealer.email}>{dealer.email}</a></p>
    {privacy?<>

      <h2>2. Bereitstellung und Sicherheit der Website</h2>
      <p>Wir nutzen Netlify, Inc. (USA) zur Bereitstellung dieser Website. Beim Aufruf werden technisch erforderliche Informationen wie IP-Adresse, Zeitpunkt, angeforderte Adresse, Browser und Geräteinformationen verarbeitet, um Inhalte auszuliefern, Störungen zu erkennen und die Website zu schützen. Rechtsgrundlage ist Art. 6 Abs. 1 lit. f DSGVO (berechtigtes Interesse an einem sicheren und zuverlässigen Betrieb). Weitere Informationen: <a href="https://www.netlify.com/privacy/" target="_blank" rel="noreferrer">Netlify – Datenschutz</a>.</p>

      <h2>3. Fahrzeugbestand, Datenbank und Anmeldung</h2>
      <p>Für die Bereitstellung des Fahrzeugbestands, die Übermittlung und Verwaltung von Anfragen sowie die geschützte Anmeldung nutzen wir Google Firebase (Google LLC; Cloud Firestore, Cloud Storage und Firebase Authentication). Dabei können Verbindungsdaten, technische Kennungen, Anmeldedaten und die nachfolgend beschriebenen Anfrageinhalte verarbeitet werden. Die Datenbank und der Speicher für das Projekt werden in der EU betrieben; Firebase Authentication verarbeitet Anmeldedaten in den USA; auch weitere technisch bedingte Verarbeitungen durch den Anbieter können außerhalb der EU stattfinden.</p>
      <p>Für das Absenden einer Anfrage kann eine temporäre anonyme Nutzerkennung erstellt werden. Mitarbeiter können sich über Firebase anmelden, auch mit einem Google-Konto. Die dabei verwendeten Sitzungsdaten dienen der Zugriffskontrolle. Soweit aktiviert, dient Firebase App Check mit reCAPTCHA Enterprise der Abwehr missbräuchlicher Zugriffe. Rechtsgrundlage ist Art. 6 Abs. 1 lit. b DSGVO für vorvertragliche Anfragen bzw. lit. f DSGVO für die technische Bereitstellung und Absicherung. Informationen: <a href="https://firebase.google.com/support/privacy" target="_blank" rel="noreferrer">Firebase – Datenschutz und Sicherheit</a>.</p>

      <h2>4. Kontakt, Fahrzeugankauf und Suchaufträge</h2>
      <p>Wenn Sie uns per Formular, Telefon oder E-Mail kontaktieren, verarbeiten wir Ihre Kontaktdaten (Name, E-Mail, gegebenenfalls Telefonnummer), Ihre Nachricht sowie freiwillig mitgeteilte Fahrzeugdaten und Fotos. Pflichtfelder sind im Formular gekennzeichnet; ohne diese Angaben können wir eine Anfrage unter Umständen nicht bearbeiten. Wir verwenden die Daten zur Beantwortung, Beratung, Fahrzeugbewertung oder Vorbereitung eines Vertrags. Rechtsgrundlage ist Art. 6 Abs. 1 lit. b DSGVO bei vorvertraglichen Maßnahmen bzw. lit. f DSGVO bei sonstigen Anfragen.</p>
      <p>Anfragen und Anhänge werden in der geschützten Verwaltung gespeichert und sind für berechtigte Mitarbeiter zugänglich. Bitte übermitteln Sie keine unnötigen personenbezogenen Daten oder Dokumente auf Fahrzeugfotos. Bei aktivierter E-Mail-Benachrichtigung kann Plus Five Five, Inc. (Resend, USA) eine kurze interne Meldung über die Anfrageart versenden; Kundenname, Kontaktangaben, Nachricht und Fotos werden in dieser Meldung nicht übermittelt. <a href="https://resend.com/legal/privacy-policy" target="_blank" rel="noreferrer">Resend – Datenschutz</a>.</p>

      <h2>5. Cookies und lokale Speicherung</h2>
      <p>Für notwendige Funktionen, insbesondere die sichere Anmeldung und Speicherung Ihrer Cookie-Auswahl, verwenden wir technisch erforderliche Speicherungen im Browser. Diese sind nach § 25 Abs. 2 Nr. 2 TDDDG zulässig, soweit sie für den ausdrücklich gewünschten Dienst unbedingt erforderlich sind. Die Cookie-Auswahl wird lokal im Browser für bis zu 180 Tage gespeichert. Eine etwaige personenbezogene Verarbeitung zur Dokumentation und Wahrung Ihrer Auswahl erfolgt auf Grundlage von Art. 6 Abs. 1 lit. f DSGVO.</p>
      <p>Derzeit verwenden wir keine optionalen Analyse-, Marketing- oder Trackingdienste. Für künftig eingesetzte, nicht erforderliche Speicherungen ist zuvor eine informierte Einwilligung nach § 25 Abs. 1 TDDDG und, soweit personenbezogene Daten verarbeitet werden, Art. 6 Abs. 1 lit. a DSGVO erforderlich. Eine Einwilligung kann jederzeit für die Zukunft widerrufen werden.</p>
      <button type="button" className="cookie-choice" onClick={onCookieSettings}>Cookie-Einstellungen öffnen</button>

      <h2>6. Externe Links</h2>
      <p>Links zu Google Maps, WhatsApp, Instagram, Facebook, mobile.de und weiteren externen Seiten führen Sie bei einem Klick zum jeweiligen Anbieter. Wir binden diese Dienste auf der öffentlichen Website nicht als automatische Social-Media- oder Karten-Widgets ein. Auf den Zielseiten gelten die Datenschutzbestimmungen des jeweiligen Anbieters.</p>

      <h2>7. Empfänger und internationale Datenübermittlungen</h2>
      <p>Je nach Verarbeitung erhalten berechtigte Mitarbeiter und die zur technischen Bereitstellung, Speicherung oder Benachrichtigung eingesetzten Dienstleister Zugriff auf die hierfür erforderlichen Daten. Gesetzlich vorgeschriebene Übermittlungen an Behörden bleiben vorbehalten. Soweit Dienstleister Daten außerhalb des Europäischen Wirtschaftsraums verarbeiten, sind die Voraussetzungen der Art. 44 ff. DSGVO einzuhalten, etwa durch einen anwendbaren Angemessenheitsbeschluss oder geeignete Garantien wie EU-Standardvertragsklauseln. Informationen zu den Datenschutzbedingungen der Anbieter finden Sie bei den oben verlinkten Stellen; Auskunft über die konkret anwendbaren Garantien können Sie bei uns anfordern.</p>

      <h2>8. Speicherdauer</h2>
      <p>Wir speichern personenbezogene Daten nur so lange, wie dies für den jeweiligen Zweck erforderlich ist. Anfragen und Anhänge werden nach Abschluss der Bearbeitung gelöscht, sofern keine gesetzlichen Aufbewahrungspflichten oder berechtigte Gründe zur Geltendmachung, Ausübung oder Verteidigung von Rechtsansprüchen entgegenstehen. Technische Protokolle werden für Betrieb und Sicherheit zweckgebunden gespeichert. Die lokale Cookie-Auswahl läuft nach 180 Tagen ab und kann jederzeit geändert werden.</p>

      <h2>9. Ihre Rechte</h2>
      <p>Sie haben im Rahmen der gesetzlichen Voraussetzungen das Recht auf Auskunft (Art. 15 DSGVO), Berichtigung (Art. 16), Löschung (Art. 17), Einschränkung (Art. 18), Datenübertragbarkeit (Art. 20) und Widerspruch gegen Verarbeitungen auf Grundlage berechtigter Interessen (Art. 21). Einwilligungen können Sie jederzeit mit Wirkung für die Zukunft widerrufen. Bitte wenden Sie sich über die oben angegebenen Kontaktdaten an uns.</p>
      <p>Sie haben zudem das Recht, sich bei einer Datenschutzaufsichtsbehörde zu beschweren, beispielsweise beim <a href="https://www.lfd.niedersachsen.de/" target="_blank" rel="noreferrer">Landesbeauftragten für den Datenschutz Niedersachsen</a>.</p>
      <p>Eine ausschließlich automatisierte Entscheidung mit rechtlicher oder vergleichbar erheblicher Wirkung im Sinne von Art. 22 DSGVO findet auf dieser Website nicht statt.</p>
    </>:<>
      <h2>Umsatzsteuer-Identifikationsnummer</h2><p>USt-IdNr. gemäß § 27a UStG: DE351075387</p>
      <h2>Verantwortlich für den Inhalt</h2><p>Maryam Yusufzei, {dealer.address}, {dealer.city}.</p>
      <h2>Verbraucherstreitbeilegung</h2><p>Wir sind nicht bereit und nicht verpflichtet, an Streitbeilegungsverfahren vor einer Verbraucherschlichtungsstelle teilzunehmen.</p>
      <h2>Bild- und Urheberrechte</h2><p>Die Inhalte dieser Website unterliegen den jeweils geltenden Urheber- und Nutzungsrechten. Rechte Dritter, insbesondere an Marken und Bildmaterial, bleiben unberührt. Einzelne illustrative Motive sind computergeneriert und dienen der Gestaltung. Sie sind keine Dokumentation realer Betriebsräume oder Mitarbeitender. Entwürfe des zukünftigen Autozentrums sind als Planungsvisualisierungen gekennzeichnet.</p>
      <p>© {new Date().getFullYear()} Automobilzentrum Hildesheim. Alle Rechte vorbehalten.</p>
    </>}
  </section>;
}
