import {useEffect, useRef, useState} from 'react';
import {Link} from 'react-router-dom';
import {ArrowDown, ArrowUpRight, MapPin, X, ArrowsOut, ArrowLeft, ArrowRight} from '@phosphor-icons/react';
import {dealer} from './dealer';
import './about.css';

const facebook = 'https://www.facebook.com/amzhildesheim';
const historyPost = 'https://www.facebook.com/reel/2178970899660698/';
const awardsSource = 'https://www.auto1-group.com/de/press/pressrelease/dealer-awards-2026/';
type Photo = {file: string; alt: string; caption: string; width: number; height: number};
const photos: Photo[] = [
  {file:'workshop-night', alt:'Beleuchteter Schriftzug des Automobilzentrums über der geöffneten Werkstatt', caption:'AMZ in der Max-Planck-Straße', width:1536, height:2048},
  {file:'dealer-awards', alt:'Vier Teilnehmer der AUTO1.com Dealer Awards in Berlin mit ihren Veranstaltungsausweisen', caption:'Dealer Awards · Berlin, März 2026', width:1200, height:1600},
  {file:'sign-installation', alt:'Montage des AMZ-Schriftzugs am Gebäude bei Tageslicht', caption:'Montage des neuen Firmenschriftzugs', width:1536, height:2048},
  {file:'pylon-installation', alt:'Montageteam enthüllt die AMZ-Werbeanlage am Abend', caption:'Montage der Werbeanlage', width:1536, height:2048},
  {file:'pylon-night', alt:'Fertig montierte, beleuchtete AMZ-Werbeanlage bei Nacht', caption:'Die beleuchtete Werbeanlage', width:1536, height:2048},
  {file:'showroom-vision', alt:'Entwurf des zukünftigen AMZ-Ausstellungsgebäudes mit beleuchteter Glasfassade und Fahrzeugen', caption:'Visualisierung des geplanten Autozentrums', width:1024, height:682},
  {file:'showroom-day', alt:'Ansicht der Halle mit Glasfassade bei Tageslicht aus den Projektunterlagen', caption:'Hallenansicht · Projektmaterial', width:1024, height:682},
  {file:'showroom-evening', alt:'Entwurf der künftigen Halle mit beleuchtetem AMZ-Schriftzug bei Abendlicht', caption:'Abendansicht · Visualisierung', width:1024, height:682},
];
const src = (photo: Photo) => '/media/about/' + photo.file + '.webp';

function StoryPhoto({photo, onOpen, className='', priority=false, reveal='film'}: {
  photo: Photo; onOpen: (photo: Photo) => void; className?: string; priority?: boolean; reveal?: string;
}) {
  return <figure className={'about-photo '+className} data-reveal={priority?undefined:reveal}>
    <button className="about-photo-trigger" type="button" onClick={()=>onOpen(photo)} aria-label={'Foto vergrößern: '+photo.caption}>
      <img src={src(photo)} alt={photo.alt} width={photo.width} height={photo.height} loading={priority?'eager':'lazy'} fetchPriority={priority?'high':undefined} decoding="async" />
      <span className="about-photo-expand" aria-hidden="true"><ArrowsOut size={21}/></span>
    </button>
    <figcaption>{photo.caption}</figcaption>
  </figure>;
}

export default function AboutPage() {
  const [selected, setSelected] = useState<Photo|null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const previousFocus = useRef<HTMLElement|null>(null);

  function openPhoto(photo: Photo) {
    previousFocus.current = document.activeElement as HTMLElement;
    setSelected(photo);
  }
  useEffect(()=>{
    if(!selected || !dialog.current) return;
    if(!dialog.current.open) {
      dialog.current.showModal();
      closeButton.current?.focus();
    }
  },[selected]);
  function closePhoto() {dialog.current?.close();}
  function onClose() {
    setSelected(null);
    previousFocus.current?.focus({preventScroll:true});
  }
  function stepPhoto(step: number) {
    setSelected(current=>current?photos[(photos.indexOf(current)+step+photos.length)%photos.length]:current);
  }
  useEffect(()=>{
    if(!selected) return;
    const original = document.body.style.overflow;
    document.body.style.overflow='hidden';
    return ()=>{document.body.style.overflow=original};
  },[Boolean(selected)]);

  return <article className="amz-about">
    <section className="hero sub-hero about-hero" aria-labelledby="about-title">
      <div className="hero-media"><img src="/media/about/about-hero.webp" alt="" fetchPriority="high" width={1672} height={941}/></div>
      <div className="hero-shade"/>
      <div className="hero-copy about-opening-copy">
        <h1 id="about-title"><span>Alles begann</span><span>mit einem Auto.</span></h1>
        <p>Seit 2012 wächst aus der Begeisterung für Automobile eine Geschichte, die in Hildesheim zu Hause ist. Heute verbinden wir Fahrzeughandel und persönlichen Service – mit dem Blick nach vorn.</p>
        <a className="about-jump" href="#geschichte">Unsere Geschichte entdecken <ArrowDown size={20}/></a>
      </div>
      <div className="hero-bottom"><span><MapPin size={18}/> {dealer.address} · {dealer.city}</span><small>KI-Illustration · Symbolbild</small></div>
    </section>

    <section id="geschichte" className="about-origin about-shell" aria-labelledby="origin-title">
      <div className="about-year" data-reveal="wipe">2012<span>Der Anfang</span></div>
      <StoryPhoto photo={photos[0]} onOpen={openPhoto} className="about-origin-photo" reveal="left"/>
      <div className="about-origin-text">
        <h2 id="origin-title" data-reveal="headline">Vom ersten Fahrzeug zur eigenen automobilen Geschichte.</h2>
        <p data-reveal="copy">Für den Hildesheimer Unternehmer Idris Yusufzei begann alles ganz unspektakulär: mit einem einzigen Auto auf einem Parkplatz in Itzum, in der Nähe seiner damaligen Studentenwohnung. Seine Zeit als Taxifahrer führte ihn in die Automobilbranche. Schritt für Schritt baute er seit 2012 sein Geschäft auf.</p>
        <p data-reveal="copy" data-reveal-delay="1">Aus diesem Weg entwickelte sich ein vielseitiges Engagement rund um Mobilität: vom Taxiunternehmen Bernhardt Taxen bis zum Fahrzeughandel, zur Werkstatt und zur Fahrzeugaufbereitung AMZ Autoglanz. Gemeinsam mit dem Autoforum Münchewiese entstand ein breiteres automobiles Angebot. Zum Zeitpunkt des Presseberichts beschäftigte Yusufzei in seinen Betrieben insgesamt mehr als 20 Menschen.</p>
        <p data-reveal="copy" data-reveal-delay="2">Heute reicht die Auswahl vom alltagstauglichen Gebrauchtwagen bis zum besonderen Sport- oder Luxusfahrzeug. In einem Rückblick vom November 2026 bedankte sich Yusufzei ausdrücklich bei seinem Team und den Menschen, die ihn auf diesem Weg begleitet haben.</p>
        <Link className="about-inline-link" to="/fahrzeuge" data-reveal="copy" data-reveal-delay="2">Unseren Fahrzeugbestand entdecken <ArrowUpRight size={19}/></Link>
      </div>
    </section>

    <section className="about-milestones" aria-labelledby="milestones-title">
      <div className="about-shell">
        <h2 id="milestones-title" data-reveal="headline">Einblicke in unseren Weg.</h2>
        <div className="about-awards">
          <StoryPhoto photo={photos[1]} onOpen={openPhoto} className="about-awards-photo" reveal="left"/>
          <div className="about-awards-copy">
            <time dateTime="2026-03" data-reveal="copy">März 2026 · EUREF-Campus Berlin</time>
            <h3 data-reveal="headline">Im Austausch mit der Branche.</h3>
            <p data-reveal="copy">Bei den AUTO1.com Dealer Awards kamen erfolgreiche Händler und Partner der Plattform in Berlin zusammen. AMZ teilte Eindrücke von der Veranstaltung unter dem Motto „Dealer Awards Top 100“. Der persönliche Austausch mit anderen Händlern eröffnet neue Perspektiven – auch für unseren Standort in Hildesheim.</p>
            <a className="about-inline-link" href={awardsSource} target="_blank" rel="noreferrer" data-reveal="copy" data-reveal-delay="1">Über die Dealer Awards <ArrowUpRight size={19}/></a>
          </div>
        </div>
        <div className="about-sign-copy">
          <div>
            <time dateTime="2026-09-25" data-reveal="copy">25. September · Hildesheim</time>
            <h3 data-reveal="headline">Ein neues Zeichen für AMZ.</h3>
          </div>
          <p data-reveal="copy" data-reveal-delay="1">Mit der beleuchteten Werbeanlage und dem neuen Firmenschriftzug erhielt unser Standort einen sichtbaren Wiedererkennungswert. Die Umsetzung durch Sukkar Werbung dokumentiert den Weg von der Montage bis zum fertigen Lichtauftritt.</p>
        </div>
        <div className="about-sign-gallery">
          {photos.slice(2,5).map((photo,index)=><StoryPhoto key={photo.file} photo={photo} onOpen={openPhoto} reveal={index===0?'left':index===1?'film':'right'}/>)}
        </div>
        <a className="about-inline-link about-social-link" href={facebook} target="_blank" rel="noreferrer" data-reveal="copy">Weitere Einblicke auf Facebook <ArrowUpRight size={19}/></a>
      </div>
    </section>

    <section className="about-future about-shell" aria-labelledby="future-title">
      <div className="about-future-head">
        <div>
          <h2 id="future-title" data-reveal="headline">Raum für die nächste Etappe.</h2>
          <p data-reveal="copy">An der Max-Planck-Straße und der Albert-Einstein-Straße soll die automobile Geschichte weitergehen. Ein zusätzliches Grundstück mit einer zu renovierenden Halle bietet Platz für neue Ideen.</p>
        </div>
        <div className="about-future-number" data-reveal="right">ca. 4.000 <span>m²</span><small>zusätzliches Grundstück laut Pressebericht</small></div>
      </div>
      <StoryPhoto photo={photos[5]} onOpen={openPhoto} className="about-future-lead" reveal="wipe"/>
      <div className="about-future-caption">
        <p data-reveal="copy"><strong>In Planung:</strong> Die gezeigten Entwürfe visualisieren die mögliche Zukunft des Standortes. Sie zeigen nicht das bereits fertiggestellte Autohaus.</p>
        <p data-reveal="copy" data-reveal-delay="1">Auch die Vermietung ausgewählter Sport- und Luxusfahrzeuge gehört zu den Plänen – etwa für besondere Anlässe oder ein außergewöhnliches Wochenende. Das Angebot ist noch nicht verfügbar; ein Starttermin steht hier noch nicht fest.</p>
      </div>
      <div className="about-plan-gallery">
        {photos.slice(6).map((photo,index)=><StoryPhoto key={photo.file} photo={photo} onOpen={openPhoto} reveal={index===0?'left':'right'}/>)}
      </div>
      <div className="about-press" data-reveal="copy">
        <div><h3>In der Presse</h3><p>Die Journalistin Kathi Flau berichtete über Idris Yusufzeis Anfänge und die geplante Erweiterung des Autozentrums. Am 17. November 2026 blickte AMZ in einem eigenen Beitrag auf diese Geschichte zurück.</p></div>
        <a className="about-inline-link" href={historyPost} target="_blank" rel="noreferrer">Zum Originalbeitrag vom 17.11.2026 <ArrowUpRight size={19}/></a>
      </div>
    </section>
    <section className="about-closing about-shell">
      <div>
        <h2 data-reveal="headline">Lernen wir uns persönlich kennen.</h2>
        <p data-reveal="copy">Besuchen Sie uns in Hildesheim. Wir freuen uns auf Ihre Fragen, Ihre Wünsche und Ihr nächstes Fahrzeug.</p>
      </div>
      <div className="about-closing-actions" data-reveal="right">
        <Link to="/kontakt" className="button gold-button">Kontakt aufnehmen <ArrowUpRight size={20}/></Link>
        <a className="button outline" href={dealer.directions} target="_blank" rel="noreferrer">Route planen <MapPin size={20}/></a>
      </div>
    </section>

    <dialog ref={dialog} className="about-lightbox" onClose={onClose} aria-label="Fotogalerie" onClick={event=>{if(event.target===event.currentTarget)closePhoto()}} onKeyDown={event=>{if(event.key==='ArrowLeft'){event.preventDefault();stepPhoto(-1)} else if(event.key==='ArrowRight'){event.preventDefault();stepPhoto(1)}}}>
      {selected&&<div className="about-lightbox-content">
        <button ref={closeButton} className="about-lightbox-close" onClick={closePhoto} aria-label="Foto schließen"><X size={25}/></button>
        <img src={src(selected)} alt={selected.alt} width={selected.width} height={selected.height}/>
        <div className="about-lightbox-controls">
          <button onClick={()=>stepPhoto(-1)} aria-label="Vorheriges Foto"><ArrowLeft size={22}/></button>
          <span aria-live="polite">{photos.indexOf(selected)+1} / {photos.length} · {selected.caption}</span>
          <button onClick={()=>stepPhoto(1)} aria-label="Nächstes Foto"><ArrowRight size={22}/></button>
        </div>
      </div>}
    </dialog>
  </article>;
}
