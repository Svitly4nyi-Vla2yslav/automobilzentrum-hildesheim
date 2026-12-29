import PhotoUpload from './PhotoUpload';
import {useEffect, useRef, useState} from 'react';
import {Link} from 'react-router-dom';
import {ArrowUpRight, ArrowRight, ArrowLeft, Phone, EnvelopeSimple, MapPin, Clock, Star, Check, WhatsappLogo, InstagramLogo, ClipboardText, CreditCard, ArrowsLeftRight, Wrench, Truck} from '@phosphor-icons/react';
import {useReducedMotion} from 'motion/react';
import {api} from './types';
import {dealer, openingHours, brandLogos} from './dealer';

export function Hours() {
  return <dl className="hours-list">{openingHours.map(([day, hours]) => <div key={day}><dt>{day}</dt><dd>{hours}</dd></div>)}</dl>;
}

export function SocialLinks({header=false, disabled=false}:{header?:boolean;disabled?:boolean}) {
  return <div className={'social-links'+(header?' header-social':'')} aria-label="Kontakt und soziale Medien">
    <a href={dealer.tel} aria-label="Anrufen" title="Anrufen" tabIndex={disabled?-1:undefined}><Phone size={20}/></a>
    <a href={dealer.whatsapp} target="_blank" rel="noreferrer" aria-label="WhatsApp" title="WhatsApp" tabIndex={disabled?-1:undefined}><WhatsappLogo size={21}/></a>
    <a href={dealer.instagram} target="_blank" rel="noreferrer" aria-label="Instagram" title="Instagram" tabIndex={disabled?-1:undefined}><InstagramLogo size={21}/></a>
  </div>;
}

export function BrandMarquee() {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const [visible,setVisible] = useState(true);
  useEffect(()=>{
    const el=ref.current;if(!el)return;
    const obs=new IntersectionObserver(([entry])=>setVisible(entry.isIntersecting));
    obs.observe(el);return()=>obs.disconnect();
  },[]);
  return <div ref={ref} className="marquee-wrap">
    <div className={'marquee '+(!visible||reduced?'paused':'')} aria-label="Fahrzeugmarken im Angebot und auf Anfrage">
      <div className="brand-track">{[0,1].map(copy=><div className="brand-group" key={copy} aria-hidden={copy===1}>{brandLogos.map(([name,slug])=><span key={slug} className="brand-item"><img src={'/media/brands/'+slug+'.svg'} alt="" loading="lazy" decoding="async"/><span>{name}</span></span>)}</div>)}</div>
    </div>

  </div>;
}

const purchaseServices = [
  [CreditCard,'Finanzierung','Wir besprechen passende Finanzierungsmöglichkeiten für Ihr Wunschfahrzeug.','/kontakt?art=Finanzierung'],
  [ArrowsLeftRight,'Inzahlungnahme','Wir bewerten Ihr bisheriges Auto und besprechen die Verrechnung.','/ankauf'],
  [ClipboardText,'Zulassung & Formalitäten','Unterstützung bei Fragen zur Anmeldung und den Fahrzeugpapieren.','/kontakt?art=Zulassung'],
  [Truck,'Fahrzeuganlieferung','Fragen Sie nach den Möglichkeiten und Kosten einer Anlieferung.','/kontakt?art=Anlieferung'],
  [Wrench,'Aufbereitung & Service','Wir beraten Sie zu Pflege, Fahrzeugzustand und weiteren Leistungen.','/leistungen'],
] as const;

export function PurchaseServices() {
  return <section className="section purchase-services" id="leistungen">
    <div className="section-head"><div><h2 data-reveal="headline">Alles rund um den Autokauf.</h2><p data-reveal="copy" data-reveal-delay="1">Von der ersten Beratung bis zur Übergabe – wir helfen Ihnen bei den nächsten Schritten.</p></div><Link className="button outline" data-reveal="right" to="/leistungen">Alle Leistungen <ArrowUpRight size={20}/></Link></div>
    <div className="purchase-layout">
      <figure className="purchase-image" data-reveal="wipe"><img src="/media/branded-purchase.webp" alt="Autoschlüssel mit AMZ-Markenzeichen" loading="lazy"/></figure>
      <div className="purchase-list">{purchaseServices.map(([Icon,title,desc,to],i)=><Link className="purchase-row" data-reveal="right" data-reveal-delay={i%3} to={to} key={title}><Icon className="purchase-icon" size={27} weight="light"/><div><h3>{title}</h3><p>{desc}</p></div><ArrowUpRight size={22} className="purchase-arrow"/></Link>)}</div>
    </div>
  </section>;
}

const reviewTopics = [
  ['E. A.','12.06.2026','Das Fahrzeug entsprach genau der Beschreibung'],
  ['K. F.','08.05.2026','Fahrzeug wurde für uns zugelassen und geliefert'],
  ['S. T.','17.03.2026','War sehr freundlich und sehr sympathisch'],
  ['M. B.','26.01.2026','Transparenz, Beratung, Zeit, Ehrlichkeit'],
] as const;
export function Reviews() {
  const track=useRef<HTMLDivElement>(null),group=useRef<HTMLDivElement>(null);
  const reduced=useReducedMotion();
  const interacting=useRef(false),resumeAt=useRef(0),position=useRef(0);
  const drag=useRef<{x:number,left:number}|null>(null);
  const offset=(value:number)=>{
    const el=track.current,width=group.current?.offsetWidth||0;if(!el)return;
    const next=!reduced&&width>0?((value%width)+width)%width:value;
    el.scrollLeft=next;position.current=el.scrollLeft;
  };
  const scroll=(direction:number)=>{
    const el=track.current;if(!el)return;
    resumeAt.current=performance.now()+2200;
    offset(el.scrollLeft+direction*((group.current?.firstElementChild?.getBoundingClientRect().width||300)+18));
  };
  useEffect(()=>{
    const el=track.current;if(!el||reduced)return;
    let visible=false,frame=0,last=0;
    const observer=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting});
    observer.observe(el);
    const tick=(time:number)=>{
      const dt=last?Math.min(time-last,48):0;last=time;
      if(visible&&!document.hidden&&!interacting.current&&time>=resumeAt.current&&!el.contains(document.activeElement)){
        const width=group.current?.offsetWidth||0;
        if(width){position.current=(position.current+dt*.026)%width;el.scrollLeft=position.current}
      } else position.current=el.scrollLeft;
      frame=requestAnimationFrame(tick);
    };
    frame=requestAnimationFrame(tick);
    return()=>{cancelAnimationFrame(frame);observer.disconnect()};
  },[reduced]);
  const endDrag=(event:React.PointerEvent<HTMLDivElement>)=>{
    if(event.currentTarget.hasPointerCapture(event.pointerId))event.currentTarget.releasePointerCapture(event.pointerId);
    drag.current=null;interacting.current=false;resumeAt.current=performance.now()+1800;
    position.current=event.currentTarget.scrollLeft;
  };
  return <section className="section reviews" id="bewertungen">
    <div className="section-head"><div><h2 data-reveal="headline">Was unsere Kunden sagen.</h2><p data-reveal="copy" data-reveal-delay="1">Ausgewählte Stimmen von Fahrzeugkäufern auf mobile.de.</p></div>
      <a className="google-rating" data-reveal="right" href={dealer.maps} target="_blank" rel="noreferrer"><img src="/media/brands/google.svg" alt="Google"/><div><strong>{dealer.rating.toLocaleString('de-DE',{minimumFractionDigits:1})} <span className="rating-stars" aria-label="Bewertung 4,9 von 5">{Array.from({length:5},(_,i)=><Star key={i} size={16} weight="fill"/>)}</span></strong><span>{dealer.reviewCount} Google-Bewertungen <ArrowUpRight size={14}/></span><small>Stand {dealer.reviewDate}</small></div></a>
    </div>
    <div className="review-track" data-reveal="rise" ref={track} role="region" aria-label="Kundenbewertungen – horizontal verschieben" tabIndex={0}
      onKeyDown={e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();scroll(e.key==='ArrowRight'?1:-1)}}}
      onPointerDown={e=>{interacting.current=true;resumeAt.current=performance.now()+1800;if(e.pointerType==='mouse'&&e.button===0){e.preventDefault();drag.current={x:e.clientX,left:e.currentTarget.scrollLeft};e.currentTarget.setPointerCapture(e.pointerId)}}}
      onPointerMove={e=>{const state=drag.current;if(!state)return;const delta=e.clientX-state.x;if(Math.abs(delta)>3)offset(state.left-delta)}}
      onPointerUp={endDrag} onPointerCancel={endDrag} onLostPointerCapture={()=>{drag.current=null;interacting.current=false;resumeAt.current=performance.now()+1800}}
      onWheel={()=>{resumeAt.current=performance.now()+1500}}>
      {(reduced?[0]:[0,1]).map(copy=><div key={copy} ref={copy===0?group:undefined} className="review-group" aria-hidden={copy===1}>{reviewTopics.map(([name,date,quote])=><article className="review-card" key={name}><span className="rating-stars" aria-label="5 von 5 Sternen">{Array.from({length:5},(_,i)=><Star key={i} size={16} weight="fill"/>)}</span><blockquote>„{quote}“</blockquote><div className="review-byline"><strong>{name}</strong><span>mobile.de · {date}</span></div></article>)}</div>)}
    </div>
    <div className="review-footer" data-reveal="rise"><a href={dealer.reviews} target="_blank" rel="noreferrer">Ausgewählte Rezensionen (Auszüge) · Alle Bewertungen auf mobile.de <ArrowUpRight size={16}/></a><div className="carousel-actions"><button aria-label="Vorherige Bewertung" onClick={()=>scroll(-1)}><ArrowLeft/></button><button aria-label="Nächste Bewertung" onClick={()=>scroll(1)}><ArrowRight/></button></div></div>
  </section>;
}

export function ContactDetails() {
  return <div className="contact-details" data-reveal="right">
    <div className="contact-methods">
      <a href={dealer.tel}><Phone size={23}/><span><small>Telefon</small><strong>{dealer.phone}</strong></span><ArrowUpRight size={17}/></a>
      <a href={dealer.whatsapp} target="_blank" rel="noreferrer"><WhatsappLogo size={23}/><span><small>Mobil / WhatsApp</small><strong>{dealer.mobile}</strong></span><ArrowUpRight size={17}/></a>
      <a href={'mailto:'+dealer.email}><EnvelopeSimple size={23}/><span><small>E-Mail</small><strong>{dealer.email}</strong></span><ArrowUpRight size={17}/></a>
    </div>
    <div className="contact-location"><MapPin size={24}/><div><h3>Unser Standort</h3><p>{dealer.address}<br/>{dealer.city}</p><a className="text-button" href={dealer.directions} target="_blank" rel="noreferrer">Route planen <ArrowUpRight size={16}/></a></div></div>
    <div className="contact-location"><Clock size={24}/><div><h3>Öffnungszeiten</h3><Hours/><p className="hours-note">Termine und Feiertagszeiten bitte vorab telefonisch abstimmen.</p></div></div>
  </div>;
}

export function HomeContact() {
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState('');
  const [done,setDone]=useState(false);
  const [photos,setPhotos]=useState<File[]>([]);
  async function submit(event:React.FormEvent<HTMLFormElement>) {
    event.preventDefault();if(busy)return;
    const form=event.currentTarget, values=new FormData(form);
    const data={name:[values.get('firstName'),values.get('lastName')].join(' ').trim(),email:String(values.get('email')||''),phone:String(values.get('phone')||''),topic:String(values.get('topic')||''),message:String(values.get('message')||'')};
    setBusy(true);setMessage('');
    try {
      const body=new FormData();body.append('payload',JSON.stringify({kind:'kontakt',data,consent:values.get('consent')==='on'}));
      photos.forEach(photo=>body.append('photos',photo));
      await api('/inquiries',{method:'POST',body});
      form.reset();setPhotos([]);setDone(true);
    } catch(error) {setMessage((error as Error).message)} finally {setBusy(false)}
  }
  return <section className="contact-section" id="kontakt">
    <div className="section contact-grid">
      <div><h2 data-reveal="headline">Kontakt zu uns.</h2><p className="contact-intro" data-reveal="copy" data-reveal-delay="1">Besichtigung, Probefahrt oder eine Frage? Wir freuen uns auf Ihre Nachricht.</p>
        <div className="home-contact-form" data-reveal="left">{done?<div role="status" className="contact-success"><Check size={40}/><h3>Vielen Dank!</h3><p>Ihre Anfrage ist eingegangen.</p><button className="button outline" onClick={()=>setDone(false)}>Weitere Nachricht <ArrowRight size={18}/></button></div>:<form onSubmit={submit}>
          <div className="form-fields"><label>Vorname *<input name="firstName" required autoComplete="given-name" maxLength={80}/></label><label>Nachname *<input name="lastName" required autoComplete="family-name" maxLength={80}/></label><label>E-Mail *<input name="email" type="email" required autoComplete="email" maxLength={160}/></label><label>Telefon (optional)<input name="phone" type="tel" autoComplete="tel" maxLength={50}/></label><label className="contact-wide">Ihr Anliegen<select name="topic" defaultValue="Allgemeine Anfrage"><option>Allgemeine Anfrage</option><option>Probefahrt / Termin</option><option>Fahrzeugkauf</option><option>Fahrzeugverkauf</option><option>Finanzierung</option><option>Service</option></select></label><label className="contact-wide">Nachricht *<textarea name="message" rows={4} required maxLength={3000}/></label></div>
          <PhotoUpload files={photos} onChange={setPhotos}/><label className="consent"><input name="consent" type="checkbox" required/><span>Ich habe die <Link to="/datenschutz" target="_blank">Datenschutzhinweise</Link> zur Bearbeitung meiner Anfrage gelesen.</span></label>
          {message&&<p role="alert" className="error">{message}</p>}<button disabled={busy} className="button">{busy?'Wird gesendet …':'Nachricht senden'} <ArrowRight size={20}/></button>
        </form>}</div>
      </div>
      <ContactDetails/>
    </div>
  </section>;
}

