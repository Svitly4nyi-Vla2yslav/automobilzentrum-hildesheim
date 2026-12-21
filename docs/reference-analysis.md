# Analyse – Continental Motors / AMZ
Stand: 21.12.2026. Grundlage: öffentlich abrufbare Seiten, ausgelieferte CSS- und JS-Bundles; kein interner Quellcode. Darstellung und Laufzeitverhalten sind getrennt von belegten Implementierungsmerkmalen.

## Continental Motor – was belegt ist
- Next.js App Router, CSS mit Utility-Klassen (Tailwind-Stil), Motion/Framer-Motion-artige Komponenten mit initial/animate/whileInView; Embla-Carousel-Logik (Drag, scroll body, IntersectionObserver, requestAnimationFrame).
- Hero: lokales Poster, externe Videoquelle, object-fit cover, rechts gewichtetes Motiv, dunkle Überlagerungen.
- Logo-Intro: CSS mask-image mit eigenem logo-mark.png plus vollflächigem Verlauf, transform-origin an Emblemzentrum, Scale 1 → 0.94 → 90; 1.45 s Animation + 0.5 s Delay, Fade ab 58%. Kein Continental-Logo oder deren CSS übernommen.
- Logo-/Markenband: CSS marquee 86 s linear, doppelte Inhalte, -50% Translation, Hover-Pause und reduced motion.
- Scroll-Reveal: opacity 0 und y-Offset → 1/0, 0.9 s, ease [0.16,1,0.3,1], viewport once; verschachtelte Bild-Hover: 1.05 Zoom innerhalb von overflow-hidden bei 1200 ms.
- Navigation: Scrollzustand wechselt Hintergrund, backdrop blur und feine Unterkante über 500ms; Menü clip-path inset vertical wipe mit ~0.7s. Textlink zeichnet Unterstrich 360ms.
- Design: canvas #0a0d13, surface #0e1219, raised #181e2a, beige accent #c1b09f, fg #f4f1ec, muted #a3abb8, subtile helle Linien mit Alpha 8%/16%; Sora/Manrope; wenig Schatten, harte Kanten. Für AMZ eigenständig: marine/chrome/ice-blue passend zu AMZ-Logo.
- Struktur: Home (Hero, Markenband, aktuelle Fahrzeuge, Ankauf, Leistungen, Standorte, Bewertungen, Kontakt, Footer), Fahrzeuge/Details, Ankauf, Services, Über uns, Kontakt, rechtliche Seiten. Ankauf 4 Schritte: Fahrzeug, Zustand, Fotos, Kontakt. Suchauftrag im Kontakt-/Servicekontext. Mobile Navigation als Overlay; AMZ Menü auf allen Bildschirmgrößen gewünscht.
- Keine verifizierte GSAP-/ScrollTrigger-Abhängigkeit, daher nicht als Referenztechnologie behauptet; Parallax für AMZ als eigene Motion-Lösung umgesetzt.

## AMZ – bestehende Inhalte
Adresse, Kontakt, Öffnungszeiten, Logo und Texte aus https://automobilzentrum-hildesheim.autaxo.website/. Der Fahrzeugbestand wird dort über eine Autaxo-Webcomponent geladen und ist im statischen HTML nicht enthalten. Eigentümerangaben aus /impressum/. Die alte Datenschutzerklärung beschreibt Autaxo/Google Cloud und ist deshalb nicht übertragbar; neue Erklärung nach dem tatsächlichen Setup erstellen. Bewertungen und Inventar des Referenzhändlers nicht verwenden.

## Quellen
- https://www.continental-motor.de/
- https://www.continental-motor.de/ankauf
- https://www.continental-motor.de/fahrzeuge
- https://automobilzentrum-hildesheim.autaxo.website/
- https://automobilzentrum-hildesheim.autaxo.website/impressum/
- https://automobilzentrum-hildesheim.autaxo.website/datenschutz/
