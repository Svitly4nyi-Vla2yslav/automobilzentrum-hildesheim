import { useId, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, MapPin, Phone, Plus } from '@phosphor-icons/react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { dealer } from './dealer';
import { Hours } from './HomeSections';

const questions = [
  ['Welche Fahrzeuge kommen für den Ankauf infrage?', 'Wir prüfen Ihre Anfrage individuell. Teilen Sie uns Marke, Modell, Erstzulassung, Kilometerstand und Zustand mit. Fotos helfen uns bei der ersten Einschätzung.'],
  ['Wie läuft die Fahrzeugbewertung ab?', 'Senden Sie uns Ihre Fahrzeugdaten. Wir prüfen die Angaben und besprechen anschließend die Bewertung und einen möglichen Besichtigungstermin mit Ihnen.'],
  ['Ist meine Anfrage verbindlich?', 'Nein, die Anfrage dient zunächst der Kontaktaufnahme. Ob und zu welchen Konditionen Sie Ihr Fahrzeug verkaufen, entscheiden Sie erst nach der persönlichen Abstimmung.'],
  ['Welche Unterlagen sollte ich bereithalten?', 'Für die weitere Abstimmung sind Zulassungsbescheinigung Teil I und II, vorhandene Serviceunterlagen, HU-Bericht und Fahrzeugschlüssel hilfreich. Bitte senden Sie keine persönlichen Dokumente über das Fotoformular.'],
  ['Kann ich mein bisheriges Auto in Zahlung geben?', 'Ja. Wenn Sie sich für ein Fahrzeug aus unserem Bestand interessieren, sprechen wir über die Bewertung Ihres bisherigen Autos und eine mögliche Verrechnung.'],
  ['Muss ich für die Bewertung nach Hildesheim kommen?', 'Die erste Anfrage können Sie online stellen. Einen Termin zur Besichtigung oder Übergabe vereinbaren wir anschließend persönlich.'],
  ['Wie wird die Zahlung abgewickelt?', 'Zahlungsweise, Zeitpunkt und Übergabe stimmen wir vor dem Vertragsabschluss individuell mit Ihnen ab.'],
] as const;

export function AnkaufFaq() {
  const [open, setOpen] = useState<number | null>(null);
  const uid = useId();
  const reduced = useReducedMotion();
  return <section className="section ankauf-faq" aria-labelledby={uid+'-title'}>
    <div className="faq-intro">
      <h2 id={uid+'-title'} data-reveal="headline">Häufige Fragen zum <span className="gold-text">Autoankauf.</span></h2>
      <p data-reveal="copy">Noch Fragen zum Ablauf? Hier finden Sie Antworten, bevor Sie Ihr Fahrzeug anbieten.</p>
      <a className="faq-contact" href={dealer.tel} data-reveal="copy"><Phone size={19}/> Persönlich nachfragen <ArrowUpRight size={17}/></a>
    </div>
    <div className="faq-list">
      {questions.map(([question, answer], i) => <div className={'faq-item'+(open===i?' is-open':'')} key={question} data-reveal="right" data-reveal-delay={i%3}>
        <h3><button type="button" id={uid+'-q-'+i} aria-expanded={open===i} aria-controls={uid+'-a-'+i} onClick={()=>setOpen(current=>current===i?null:i)}>
          <span>{question}</span><Plus size={23} className="faq-icon" aria-hidden="true"/>
        </button></h3>
        <div id={uid+'-a-'+i} role="region" aria-labelledby={uid+'-q-'+i}>
          <AnimatePresence initial={false}>
            {open===i&&<motion.div initial={reduced?false:{height:0,opacity:0}} animate={{height:'auto',opacity:1}} exit={reduced?{opacity:0}:{height:0,opacity:0}} transition={{duration:reduced?0:.32,ease:[.16,1,.3,1]}} className="faq-answer"><p>{answer}</p></motion.div>}
          </AnimatePresence>
        </div>
      </div>)}
    </div>
  </section>;
}

const steps = [
  ['Auswahl','Entdecken Sie unseren Fahrzeugbestand oder teilen Sie uns mit, wonach Sie suchen.'],
  ['Besichtigung','Wir vereinbaren einen Termin für Ihre Fragen, die Fahrzeugbesichtigung und eine mögliche Probefahrt.'],
  ['Konditionen','Preis, mögliche Inzahlungnahme und Finanzierung besprechen wir persönlich und nachvollziehbar.'],
  ['Übergabe','Wir stimmen die Formalitäten und den Übergabetermin mit Ihnen ab.'],
] as const;

export function ServiceProcess() {
  return <section className="section service-process" aria-labelledby="process-title">
    <div className="service-intro"><h2 id="process-title" data-reveal="headline">In vier Schritten zu <span className="gold-text">Ihrem Fahrzeug.</span></h2><p data-reveal="copy">Ein klarer Ablauf – vom ersten Interesse bis zur Fahrzeugübergabe.</p></div>
    <ol className="process-list">
      {steps.map(([title,desc],i)=><li key={title} className="process-step" data-reveal="right" data-reveal-delay={i%3}><span className="process-number" aria-hidden="true">{String(i+1).padStart(2,'0')}</span><h3>{title}</h3><p>{desc}</p></li>)}
    </ol>
  </section>;
}

export function ServiceVisit() {
  return <section className="section service-visit">
    <div className="visit-copy">
      <h2 data-reveal="headline">Besuchen Sie uns in Hildesheim.</h2>
      <p data-reveal="copy">Vereinbaren Sie eine Besichtigung oder Probefahrt. Wir nehmen uns Zeit für Ihre Fragen rund um Ihr Wunschfahrzeug.</p>
      <a className="visit-address" href={dealer.directions} target="_blank" rel="noreferrer" data-reveal="copy"><MapPin size={22}/><span>{dealer.address}<br/>{dealer.city}</span><ArrowUpRight size={18}/></a>
    </div>
    <div className="visit-hours" data-reveal="right"><h3>Öffnungszeiten</h3><Hours/><p>Bitte stimmen Sie Termine und Feiertagszeiten vorab telefonisch ab.</p><Link className="button" to="/kontakt?art=Probefahrt%20%2F%20Termin">Termin vereinbaren <ArrowUpRight size={20}/></Link></div>
  </section>;
}

export function ServiceClosing() {
  return <section className="section service-closing"><div><h2 data-reveal="headline">Fragen zu unseren Leistungen?</h2><p data-reveal="copy">Wir beraten Sie gerne persönlich – telefonisch oder über unser Kontaktformular.</p></div><div className="actions" data-reveal="right"><Link to="/kontakt" className="button gold-button">Kontakt aufnehmen <ArrowRight size={20}/></Link><a className="button outline" href={dealer.tel}><Phone size={19}/> {dealer.phone}</a></div></section>;
}
