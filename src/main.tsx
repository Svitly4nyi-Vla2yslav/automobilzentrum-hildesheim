import React,{useEffect,useRef,useState, type ReactNode} from 'react';
import {createRoot} from 'react-dom/client';
import {BrowserRouter,Link,Route,Routes,useLocation,useParams} from 'react-router-dom';
import {motion,AnimatePresence,useReducedMotion,useScroll,useTransform} from 'motion/react';
import {ArrowUpRight,ArrowRight,ArrowDown,ArrowLeft,List,X,Phone,MapPin,Check,Car,SlidersHorizontal,EnvelopeSimple} from '@phosphor-icons/react';
import {api,makes,fuels,gears,bodies,money,type Vehicle} from './types';
import Admin from './Admin';
import BrandLogo,{LogoGlow} from './BrandLogo';
import {Catalog,Detail,VehicleCard,useStock,StockState,PreviewNotice} from './VehiclePages';
import PhotoUpload from './PhotoUpload';
import {placeholderFor} from './demoVehicles';
import {dealer} from './dealer';
import {BrandMarquee, SocialLinks, Hours, ContactDetails, HomeContact, PurchaseServices, Reviews} from './HomeSections';
import {useScrollReveal} from './scrollReveal';
import {AnkaufFaq, ServiceProcess, ServiceVisit, ServiceClosing} from './ServiceContent';
import './style.css';
import './scrollReveal.css';
const nav=[['Fahrzeuge','/fahrzeuge'],['Fahrzeug verkaufen','/ankauf'],['Suchauftrag','/suchauftrag'],['Leistungen','/leistungen'],['Über uns','/ueber-uns'],['Kontakt','/kontakt']];
const services=[['Fahrzeugverkauf','Ausgewählte Gebrauchtwagen mit nachvollziehbarer Historie.','/fahrzeuge'],['Fahrzeugankauf','Wir bewerten Ihr bisheriges Fahrzeug persönlich und fair.','/ankauf'],['Finanzierung','Gemeinsam besprechen wir passende Finanzierungsmöglichkeiten.','/kontakt?art=Finanzierung'],['Beratung & Service','Wir begleiten Sie vor und nach dem Kauf.','/kontakt'],['Fahrzeuggutachten','Zustandsbewertung und Wertermittlung auf Wunsch.','/kontakt'],['Fahrzeugaufbereitung','Innen- und Außenreinigung für Ihren Wagen.','/kontakt'],['Kommissionsverkauf','Wir unterstützen Sie beim Verkauf Ihres Fahrzeugs.','/kontakt'],['Inzahlungnahme','Wir besprechen die Bewertung und Verrechnung Ihres bisherigen Fahrzeugs.','/ankauf'],['Zulassung & Formalitäten','Unterstützung bei Fragen zur Anmeldung und den Fahrzeugpapieren.','/kontakt?art=Zulassung'],['Fahrzeuganlieferung','Fragen Sie nach den Möglichkeiten und Kosten einer Anlieferung.','/kontakt?art=Anlieferung']];
function Brand({inactive=false,glow=false}:{inactive?:boolean;glow?:boolean}) {
  return <Link to="/" className="brand wordmark" aria-label="Automobilzentrum Hildesheim – Startseite" tabIndex={inactive?-1:undefined}>
    <BrandLogo glow={glow}/>
  </Link>;
}
function Btn({to,children,ghost=false}:{to:string;children:ReactNode;ghost?:boolean}){return <Link className={'button '+(ghost?'outline':'')} to={to}>{children}<ArrowUpRight size={20}/></Link>}
function Reveal({children,className='',side=0,effect}:{children:ReactNode;className?:string;side?:number;effect?:'film'|'wipe'}){return <div className={className} data-reveal={effect||(side<0?'left':side>0?'right':'rise')}>{children}</div>}
function Header(){
  const [open,setOpen]=useState(false),[scrolled,setScrolled]=useState(false);
  const loc=useLocation();
  useEffect(()=>setOpen(false),[loc.pathname]);
  useEffect(()=>{const f=()=>setScrolled(scrollY>28);f();addEventListener('scroll',f,{passive:true});return()=>removeEventListener('scroll',f)},[]);
  useEffect(()=>{
    if(!open)return;
    const toggle=document.querySelector<HTMLButtonElement>('.menu-toggle');
    const areas=Array.from(document.querySelectorAll<HTMLElement>('main, footer'));
    areas.forEach(el=>el.inert=true);
    const original=document.body.style.overflow;document.body.style.overflow='hidden';
    const f=(e:KeyboardEvent)=>{
      if(e.key==='Escape')setOpen(false);
      if(e.key==='Tab'){
        const links=Array.from(document.querySelectorAll<HTMLElement>('#navigation a'));
        const items=toggle?[toggle,...links]:links;const first=items[0],last=items.at(-1);
        if(e.shiftKey&&document.activeElement===first){e.preventDefault();last?.focus()}
        else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first?.focus()}
      }
    };
    addEventListener('keydown',f);toggle?.focus();
    return()=>{areas.forEach(el=>el.inert=false);document.body.style.overflow=original;removeEventListener('keydown',f);toggle?.focus()};
  },[open]);
  const topLinks=[['Fahrzeuge','/fahrzeuge'],['Ankauf','/ankauf'],['Leistungen','/leistungen'],['Über uns','/ueber-uns'],['Kontakt','/kontakt']];
  return <>
    <header className={scrolled||open?'solid':''}>
      <div className="header-shell">
        <Brand inactive={open} glow/>
        <nav className="desktop-nav" aria-label="Hauptnavigation" inert={open}>
          {topLinks.map(([title,to])=><Link key={to} to={to} aria-current={loc.pathname===to?'page':undefined}>{title}</Link>)}
        </nav>
        <div className="header-actions"><SocialLinks header disabled={open}/>
          <button className="menu-toggle" onClick={()=>setOpen(!open)} aria-expanded={open} aria-controls="navigation" aria-label={open?'Menü schließen':'Menü öffnen'}>{open?<X size={25}/>:<List size={28}/>}</button>
        </div>
      </div>
    </header>
    <AnimatePresence>{open&&<motion.nav id="navigation" aria-label="Menü" className="menu" initial={{opacity:0,clipPath:'inset(0 0 100% 0)'}} animate={{opacity:1,clipPath:'inset(0 0 0 0)'}} exit={{opacity:0,clipPath:'inset(0 0 100% 0)'}} transition={{duration:.5,ease:[.22,1,.36,1]}}>
      <div className="menu-links">{nav.map(([title,to],i)=><motion.div key={to} initial={{opacity:0,y:20}} animate={{opacity:1,y:0}} transition={{delay:i*.055}}><Link to={to} onClick={()=>setOpen(false)}>{title}<ArrowUpRight/></Link></motion.div>)}</div>
      <div className="menu-contact">{dealer.address}<br/>{dealer.city}<br/><a href={dealer.tel}>{dealer.phone}</a><br/><a href={'mailto:'+dealer.email}>{dealer.email}</a></div>
    </motion.nav>}</AnimatePresence>
  </>;
}
const INTRO_DURATION = 3400;
let introShown = false;

function Intro() {
  const reduced = useReducedMotion();
  const [show, setShow] = useState(() => !introShown && !reduced);

  useEffect(() => {
    introShown = true;
    if (!show || reduced) return;
    const dismiss = () => setShow(false);
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' || event.key === 'Tab') dismiss();
    };
    const timer = window.setTimeout(dismiss, INTRO_DURATION);
    window.addEventListener('keydown', onKey);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', onKey);
    };
  }, [show, reduced]);

  if (!show || reduced) return null;
  return (
    <div className="intro" aria-hidden="true" onPointerDown={() => setShow(false)}>
      <div className="parking-curtain" />
      <div className="parking-art">
        <img className="parking-fixed" src="/media/parking/fixed.webp" alt="" fetchPriority="high"/>
        <span className="parking-text-repair"/>
        <img className="parking-car" src="/media/parking/car.webp" alt="" fetchPriority="high"/>
        <img className="parking-line" src="/media/parking/underline.webp" alt="" fetchPriority="high"/>
        <LogoGlow variant="intro"/>
      </div>
    </div>
  );
}

function Hero({title,description,home=false,children,image='/media/branded-hero.webp',showroom=false}:{title:string;description:string;home?:boolean;children?:ReactNode;image?:string;showroom?:boolean}){const ref=useRef<HTMLElement>(null),video=useRef<HTMLVideoElement>(null);const reduced=useReducedMotion();const [mobile,setMobile]=useState(()=>matchMedia('(max-width: 850px)').matches);useEffect(()=>{const q=matchMedia('(max-width: 850px)');const f=()=>setMobile(q.matches);q.addEventListener('change',f);return()=>q.removeEventListener('change',f)},[]);const film=mobile?'/media/hero-mobile.mp4':'/media/automotive-loop.webm';const {scrollYProgress}=useScroll({target:ref,offset:['start start','end start']});const y=useTransform(scrollYProgress,[0,1],[0,120]);useEffect(()=>{const v=video.current;if(!v)return;let inView=false;const sync=()=>{if(inView&&!reduced&&!document.hidden)v.play().catch(()=>{});else v.pause()};const obs=new IntersectionObserver(([e])=>{inView=e.isIntersecting;sync()});obs.observe(v);document.addEventListener("visibilitychange",sync);return()=>{obs.disconnect();document.removeEventListener("visibilitychange",sync);v.pause()}},[reduced,film]);return <section className={'hero '+(home?'home-hero':'sub-hero')+(showroom?' showroom-hero':'')} ref={ref}><motion.div className="hero-media" style={{y:reduced?0:y}}><img src={image} alt="" fetchPriority="high"/>{home&&!reduced&&film&&<video key={film} ref={video} className="hero-film" src={film} poster={image} muted loop playsInline autoPlay preload="auto" onError={e=>e.currentTarget.style.display='none'}/>}</motion.div><div className="hero-shade"/>{home&&<div className="hero-watermark" aria-hidden="true"><img src="/media/amz-mark.svg" alt=""/></div>}<div className="hero-copy"><motion.h1 initial={reduced?false:{opacity:0,y:35}} animate={{opacity:1,y:0}} transition={{duration:.95,ease:[.16,1,.3,1]}}>{title}</motion.h1><motion.div initial={reduced?false:{opacity:0,y:16}} animate={{opacity:1,y:0}} transition={{delay:.18,duration:.7}}><p>{description}</p><div className="actions">{children}</div></motion.div></div><div className="hero-bottom"><span><MapPin size={18}/> Hildesheim · Niedersachsen</span>{showroom&&<small className="showroom-disclosure">KI-Visualisierung · Symbolbild</small>}{home&&<><a href="#bestand" className="scroll-link">Entdecken <ArrowDown/></a></>}</div></section>}
function Home(){const {vehicles,loading,error}=useStock();const carousel=useRef<HTMLDivElement>(null);const reduced=useReducedMotion();const lastInteraction=useRef(0);useEffect(()=>{if(reduced||vehicles.length<2)return;const id=setInterval(()=>{const el=carousel.current;if(el&&Date.now()-lastInteraction.current>3500&&!el.contains(document.activeElement)&&el.scrollWidth>el.clientWidth&&el.getBoundingClientRect().top<innerHeight&&el.getBoundingClientRect().bottom>0){const step=el.firstElementChild?.getBoundingClientRect().width||350;el.scrollTo({left:el.scrollLeft>=el.scrollWidth-el.clientWidth-4?0:el.scrollLeft+step+18,behavior:'smooth'})}},5500);return()=>clearInterval(id)},[reduced,vehicles.length]);return <><Hero home title="Ihr nächster Wagen. Ihr gutes Gefühl." description="Automobilzentrum Hildesheim – Ihr Partner für hochwertige Gebrauchtwagen und persönliche Beratung."><Btn to="/fahrzeuge">Fahrzeuge entdecken</Btn><Btn ghost to="/ankauf">Auto verkaufen</Btn></Hero><BrandMarquee/><section id="bestand" className="section"><div className="section-head"><div><h2 data-reveal="headline">Aktuelle <span className="gold-text">Fahrzeuge.</span></h2><p data-reveal="copy" data-reveal-delay="1">{loading?'Bestand wird geladen …':error?'Unser Fahrzeugangebot':vehicles.length+' Fahrzeuge entdecken'}</p></div><Link className="button gold-button stock-cta" data-reveal="right" to="/fahrzeuge"><SlidersHorizontal size={21}/> Alle Fahrzeuge filtern <ArrowUpRight size={20}/></Link></div><PreviewNotice vehicles={vehicles}/>{vehicles.length?<><div className="carousel-actions"><button aria-label="Zurück" onClick={()=>carousel.current?.scrollBy({left:-400,behavior:'smooth'})}><ArrowLeft/></button><button aria-label="Weiter" onClick={()=>carousel.current?.scrollBy({left:400,behavior:'smooth'})}><ArrowRight/></button></div><div ref={carousel} className="vehicle-carousel" onPointerDown={()=>{lastInteraction.current=Date.now()}}>{vehicles.slice(0,6).map(v=><VehicleCard v={v} key={v._id}/>)}</div><div className="stock-bottom-cta" data-reveal="rise"><Link to="/fahrzeuge">Zum gesamten Fahrzeugbestand <ArrowRight size={20}/></Link></div></>:<StockState loading={loading} error={error}/>}</section><section className="feature sell-feature"><Reveal className="feature-image" effect="film"><img src="/media/branded-hero.webp" alt="Premiumlimousine" loading="lazy"/></Reveal><div className="feature-text"><h2 data-reveal="headline">Verkaufen Sie Ihr Auto ohne Umwege.</h2><p data-reveal="copy" data-reveal-delay="1">Sie möchten Ihr Fahrzeug verkaufen oder in Zahlung geben? Senden Sie uns die wichtigsten Angaben und Fotos. Wir besprechen eine faire Bewertung mit Ihnen.</p><ul className="feature-points"><li data-reveal="left"><Check size={18}/> Fahrzeugbewertung anfragen</li><li data-reveal="left" data-reveal-delay="1"><Check size={18}/> Persönliche Absprachen zur Übergabe</li><li data-reveal="left" data-reveal-delay="2"><Check size={18}/> Auch eine Inzahlungnahme ist möglich</li></ul><div data-reveal="copy"><Btn to="/ankauf">Fahrzeug anbieten</Btn></div></div></section>
<PurchaseServices/>
<section className="feature reverse about-feature"><div className="feature-text"><h2 data-reveal="headline">Ihr Autohaus. Hier in Hildesheim.</h2><p data-reveal="copy" data-reveal-delay="1">Ein gutes Auto beginnt mit einer ehrlichen Beratung. Wir nehmen uns Zeit für Ihre Fragen und begleiten Sie bei der Fahrzeugauswahl. Lernen Sie uns vor Ort kennen.</p><div data-reveal="copy"><Btn to="/ueber-uns">Uns kennenlernen</Btn></div></div><Reveal className="feature-image" effect="film"><img src="/media/branded-workshop.webp" alt="Fahrzeugservice in einer Werkstatt" loading="lazy"/></Reveal></section>
<Reviews/><HomeContact/></>}

type Field={name:string;label:string;type?:string;options?:string[];required?:boolean};
const contact:Field[]=[{name:'name',label:'Vor- und Nachname',required:true},{name:'email',label:'E-Mail',type:'email',required:true},{name:'phone',label:'Telefon',type:'tel'}];
const flows:Record<string,{title:string;desc:string;steps:{title:string;fields:Field[]}[]}>={
 ankauf:{title:'Ihr Fahrzeug anbieten',desc:'In wenigen Schritten zu Ihrer persönlichen Fahrzeugbewertung.',steps:[{title:'Fahrzeug',fields:[{name:'make',label:'Marke',options:makes,required:true},{name:'model',label:'Modell',required:true},{name:'year',label:'Erstzulassung',type:'number',required:true},{name:'mileage',label:'Kilometerstand',type:'number',required:true},{name:'fuel',label:'Kraftstoff',options:fuels,required:true},{name:'transmission',label:'Getriebe',options:gears}]},{title:'Zustand',fields:[{name:'condition',label:'Fahrzeugzustand',options:['Sehr gut','Gut','Reparaturbedarf','Unfallfahrzeug'],required:true},{name:'price',label:'Preisvorstellung (€)',type:'number'},{name:'message',label:'Weitere Angaben / Schäden',type:'textarea'}]},{title:'Fotos',fields:[]},{title:'Kontakt',fields:contact}]},
 suchauftrag:{title:'Ihr Wunschfahrzeug',desc:'Teilen Sie uns mit, wonach Sie suchen.',steps:[{title:'Wunschfahrzeug',fields:[{name:'make',label:'Marke',options:makes},{name:'model',label:'Modell'},{name:'budget',label:'Maximales Budget (€)',type:'number'},{name:'fuel',label:'Kraftstoff',options:fuels},{name:'message',label:'Ausstattung und Wünsche',type:'textarea',required:true}]},{title:'Kontakt',fields:contact}]},
 kontakt:{title:'Wie können wir helfen?',desc:'Persönliche Beratung beginnt hier.',steps:[{title:'Ihr Anliegen',fields:[{name:'topic',label:'Anliegen',options:['Fahrzeuganfrage','Fahrzeugverkauf','Termin','Finanzierung','Allgemeine Frage'],required:true},{name:'date',label:'Wunschtermin (optional)',type:'date'},{name:'message',label:'Nachricht',type:'textarea',required:true}]},{title:'Kontaktdaten',fields:contact}]}
};
function FormPage({kind}:{kind:string}){const flow=flows[kind];const loc=useLocation();const params=new URLSearchParams(loc.search);const [index,setIndex]=useState(0),[data,setData]=useState<Record<string,string>>({topic:params.get('art')||'',vehicle:params.get('fahrzeug')||''}),[photos,setPhotos]=useState<File[]>([]),[agree,setAgree]=useState(false),[busy,setBusy]=useState(false),[message,setMessage]=useState(''),[done,setDone]=useState(false);const step=flow.steps[index],last=index===flow.steps.length-1;async function submit(e:React.FormEvent){e.preventDefault();setMessage('');if(!last){setIndex(index+1);return}if(!agree)return;setBusy(true);try{const fd=new FormData();fd.append('payload',JSON.stringify({kind,data,consent:true}));photos.forEach(p=>fd.append('photos',p));await api('/inquiries',{method:'POST',body:fd});setDone(true)}catch(e){setMessage((e as Error).message)}finally{setBusy(false)}}return <><Hero title={flow.title} description={flow.desc} image={kind==="ankauf"?"/media/branded-hero.webp":"/media/branded-purchase.webp"}/><section className="section form-layout"><div data-reveal="left"><h2>Ihre Anfrage</h2><p>Füllen Sie die Angaben Schritt für Schritt aus.</p><div className="step-list">{flow.steps.map((s,i)=><div key={s.title} className={i===index?'active':i<index?'complete':''}><span>{i<index?<Check/>:i+1}</span>{s.title}</div>)}</div>{kind==="kontakt"&&<ContactDetails/>}</div><div className="form-panel" data-reveal="right">{done?<div role="status"><Check size={48}/><h2>Vielen Dank!</h2><p>Ihre Anfrage ist eingegangen.</p><Btn to="/">Zur Startseite</Btn></div>:<form onSubmit={submit}><div className="progress"><div style={{width:(index+1)/flow.steps.length*100+'%'}}/></div><div className="step-caption">Schritt {index+1} von {flow.steps.length}</div><AnimatePresence mode="wait"><motion.div key={step.title} initial={{opacity:0,x:12}} animate={{opacity:1,x:0}} exit={{opacity:0,x:-12}} transition={{duration:.22}}><h3>{step.title}</h3><div className="form-fields">{step.fields.map(f=><label key={f.name}>{f.label}{f.required?' *':''}{f.options?<select required={f.required} value={data[f.name]||''} onChange={e=>setData({...data,[f.name]:e.target.value})}><option value="">Bitte auswählen</option>{f.options.map(x=><option key={x}>{x}</option>)}</select>:f.type==='textarea'?<textarea required={f.required} maxLength={3000} value={data[f.name]||''} onChange={e=>setData({...data,[f.name]:e.target.value})}/>:<input required={f.required} type={f.type||'text'} min={f.type==='number'?0:undefined} maxLength={160} value={data[f.name]||''} onChange={e=>setData({...data,[f.name]:e.target.value})}/>}</label>)}</div>{(step.title==='Fotos'||(kind==='kontakt'&&index===0))&&<PhotoUpload files={photos} onChange={setPhotos} label="Fahrzeugfotos hinzufügen (optional)"/>}{last&&<label className="consent"><input type="checkbox" required checked={agree} onChange={e=>setAgree(e.target.checked)}/><span>Ich habe die <Link to="/datenschutz" target="_blank">Datenschutzhinweise</Link> zur Bearbeitung meiner Anfrage gelesen.</span></label>}</motion.div></AnimatePresence>{message&&<p role="alert" className="error">{message}</p>}<div className="form-actions"><button type="button" className="button outline" disabled={!index||busy} onClick={()=>setIndex(index-1)}><ArrowLeft/> Zurück</button><button className="button" disabled={busy}>{busy?'Wird gesendet …':last?'Anfrage senden':'Weiter'}<ArrowRight/></button></div></form>}</div></section>{kind==="ankauf"&&<AnkaufFaq/>}</>}
function Services(){return <>
  <Hero showroom title="Alles rund um Ihr Fahrzeug." description="Persönliche Beratung, individuelle Lösungen und Unterstützung vom Ankauf bis zur Übergabe." image="/media/amz-showroom.webp"><Btn to="/kontakt">Beratung vereinbaren</Btn><Btn ghost to="/fahrzeuge">Fahrzeuge entdecken</Btn></Hero>
  <section className="section service-overview" aria-labelledby="services-title">
    <div className="service-intro"><h2 id="services-title" data-reveal="headline">Unsere <span className="gold-text">Leistungen.</span></h2><p data-reveal="copy">Wählen Sie Ihr Anliegen. Wir besprechen die passenden Möglichkeiten mit Ihnen.</p></div>
    <div className="service-list">{services.map(([name,desc,to],i)=><Link key={name} to={to} className="service-row" data-reveal="right" data-reveal-delay={i%3}><h3>{name}</h3><p>{desc}</p><ArrowUpRight size={23}/></Link>)}</div>
  </section>
  <ServiceProcess/><ServiceVisit/><ServiceClosing/>
</>}
function About(){return <><Hero title="Ihr Autohaus in Hildesheim." description="Faire Beratung und zuverlässiger Service." image="/media/branded-about.webp"/><section className="section feature about-feature"><div className="feature-text"><h2 data-reveal="headline">Bei uns zählt Vertrauen.</h2><p data-reveal="copy" data-reveal-delay="1">Wir nehmen uns Zeit für eine persönliche Beratung und begleiten Sie vor und nach dem Kauf. Wir legen Wert auf nachvollziehbare Fahrzeughistorien und klare Konditionen.</p><Btn to="/kontakt">Termin vereinbaren</Btn></div><div className="feature-image" data-reveal="film"><img src="/media/branded-about.webp" alt="Fahrzeugberatung im Autohaus" loading="lazy"/></div></section></>}
function Legal({privacy=false}:{privacy?:boolean}){return <section className="section inner legal"><h1>{privacy?'Datenschutz':'Impressum'}</h1><p>Automobilzentrum Hildesheim<br/>Max-Planck-Straße 1<br/>31135 Hildesheim<br/><a href="tel:+4951216969611">05121 6969611</a><br/><a href="mailto:info@amz-hi.de">info@amz-hi.de</a></p>{privacy?<><h2>Entwicklungsversion</h2><p>Kontaktdaten und freiwillig übermittelte Fahrzeugdaten werden zur Bearbeitung Ihrer Anfrage verarbeitet. Die endgültige Datenschutzerklärung muss vor Veröffentlichung anhand des tatsächlichen Hostings, der Speicherfristen und Empfänger geprüft werden.</p><p>Diese Entwicklungsversion nutzt keine Analyse- oder Marketing-Cookies.</p></>:<><h2>Vertreten durch</h2><p>Maryam Yusufzei<br/>USt-IdNr.: DE351075387</p><p>Verantwortlich für den Inhalt: Maryam Yusufzei, Max-Planck-Straße 1, 31135 Hildesheim.</p><p>Wir sind nicht bereit und nicht verpflichtet, an Streitbeilegungsverfahren vor einer Verbraucherschlichtungsstelle teilzunehmen.</p></>}<a href={'https://automobilzentrum-hildesheim.autaxo.website/'+(privacy?'datenschutz':'impressum')+'/'}>Bisherige Angaben ansehen <ArrowUpRight/></a></section>}
function Footer(){
return <footer>
  <div className="footer-main">
    <div className="footer-brand"><Brand/><p>Ausgewählte Automobile in Hildesheim. Persönliche Beratung, transparente Fahrzeugangaben und Service rund um Ihren Autokauf.</p><SocialLinks/></div>
    <div><h3>Navigation</h3>{nav.map(([n,to])=><Link key={to} to={to}>{n}</Link>)}<Link to="/impressum">Impressum</Link><Link to="/datenschutz">Datenschutz</Link></div>
    <div><h3>Kontakt</h3><p>Automobilzentrum Hildesheim<br/>{dealer.address}<br/>{dealer.city}</p><a href={dealer.tel}><Phone size={18}/> {dealer.phone}</a><a href={dealer.whatsapp} target="_blank" rel="noreferrer">WhatsApp · {dealer.mobile}</a><a href={'mailto:'+dealer.email}><EnvelopeSimple size={18}/> {dealer.email}</a><a href={dealer.directions} target="_blank" rel="noreferrer">Route planen <ArrowUpRight size={17}/></a></div>
    <div><h3>Öffnungszeiten</h3><Hours/><p>Termine nach Absprache.</p><Link to="/admin">Mitarbeiterbereich</Link></div>
  </div>
  <div className="footer-bottom"><span>© {new Date().getFullYear()} Automobilzentrum Hildesheim. Alle Rechte vorbehalten.</span><a className="studio-credit" href="https://vs-web-studio.de/" target="_blank" rel="noreferrer"><span>Webdesign</span><img src="/media/vs-web-studio.svg" width="32" height="32" alt=""/> VS Web Studio <ArrowUpRight size={13}/></a></div>
</footer>}

function App(){const loc=useLocation();const admin=loc.pathname.startsWith('/admin');useEffect(()=>{window.scrollTo({top:0,behavior:'instant'})},[loc.pathname]);useScrollReveal(loc.pathname,!admin);return admin?<Admin/>:<><Intro/><Header/><main id="main"><Routes><Route path="/" element={<Home/>}/><Route path="/fahrzeuge" element={<Catalog/>}/><Route path="/fahrzeuge/:id" element={<Detail/>}/><Route path="/ankauf" element={<FormPage key="ankauf" kind="ankauf"/>}/><Route path="/suchauftrag" element={<FormPage key="suchauftrag" kind="suchauftrag"/>}/><Route path="/kontakt" element={<FormPage key="kontakt" kind="kontakt"/>}/><Route path="/leistungen" element={<Services/>}/><Route path="/ueber-uns" element={<About/>}/><Route path="/impressum" element={<Legal/>}/><Route path="/datenschutz" element={<Legal privacy/>}/><Route path="*" element={<section className="section inner"><h1>Seite nicht gefunden</h1><Btn to="/">Zur Startseite</Btn></section>}/></Routes></main><Footer/></>}
createRoot(document.getElementById('root')!).render(<BrowserRouter><App/></BrowserRouter>);


