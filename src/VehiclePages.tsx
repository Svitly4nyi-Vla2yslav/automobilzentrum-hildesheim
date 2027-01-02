import {useEffect,useLayoutEffect,useRef,useState,type CSSProperties,type FormEvent,type ReactNode} from 'react';
import {Link,useLocation,useNavigate,useParams,useViewTransitionState,type Location} from 'react-router-dom';
import {ArrowUpRight,ArrowLeft,ArrowRight,Car,SlidersHorizontal,Phone,WhatsappLogo,FilePdf,Images,X,CaretLeft,CaretRight,Check,SteeringWheel} from '@phosphor-icons/react';
import {api,money,makes,fuels,gears,firebaseEnabled,type Vehicle} from './types';
import {dealer} from './dealer';
import VehicleImage,{VehiclePhoto} from './VehicleImage';
import {vehiclePhotoSources} from './vehiclePhoto';
import {vehicleActivityBadge,vehicleActivityLabels} from './vehicleActivity';
import {vehiclePriceLabel,hasVehiclePrice,matchesVehiclePrice,compareVehiclePrices,PRICE_ON_REQUEST} from './vehiclePrice';
import {vehicleName,registration,km,power,vehicleFacts,equipmentList,visibleStock,currencyCents,financing} from './vehicleData';

// Keep the last public inventory in memory so returning to a card never waits for a new subscription.
let cachedStock:Vehicle[]|undefined;
export function useStock(){
 const [vehicles,setVehicles]=useState<Vehicle[]>(()=>cachedStock??[]),[error,setError]=useState(''),[loading,setLoading]=useState(cachedStock===undefined);
 useEffect(()=>{
  let mounted=true,stop:undefined|(()=>void);
  const loaded=(rows:Vehicle[])=>{if(mounted){cachedStock=visibleStock(rows);setVehicles(cachedStock);setError('');setLoading(false)}};
  const failed=()=>{if(mounted){setError('Der Fahrzeugbestand ist zurzeit nicht verfügbar.');setLoading(false)}};
  if(firebaseEnabled){
   void import('./firebaseApi').then(({watchPublicVehicles})=>{if(mounted)stop=watchPublicVehicles(loaded,failed)}).catch(failed);
  }else{
   const refresh=()=>void api<Vehicle[]>('/vehicles').then(loaded).catch(failed);
   refresh();window.addEventListener('focus',refresh);
   stop=()=>window.removeEventListener('focus',refresh);
  }
  return()=>{mounted=false;stop?.()};
 },[]);
 return {vehicles,error,loading};
}
export function PreviewNotice({vehicles}:{vehicles:Vehicle[]}){
 return vehicles.some(v=>v.demo)?<p className="stock-preview-notice" role="note">Katalogvorschau – Fahrzeugdaten und Preise dienen der Darstellung, keine Verkaufsangebote.</p>:null;
}
const vehiclePath=(id:string)=>'/fahrzeuge/'+encodeURIComponent(id);
const vehicleNames=(id:string,active:boolean):CSSProperties=>{
 // CSS custom identifiers cannot contain arbitrary vehicle-id punctuation.
 const token=Array.from(id,c=>c.codePointAt(0)!.toString(16)).join('-');
 return {'--vehicle-photo-transition':active?'amz-photo-'+token:'none','--vehicle-info-transition':active?'amz-info-'+token:'none'} as CSSProperties;
};
type VehicleOrigin=Pick<Location,'pathname'|'search'|'hash'|'key'>;
const returnFocus=new Map<string,string>();
function sourceLocation(location:Location):VehicleOrigin|undefined{
 const source=location.state?.vehicleOrigin;
 if(source&&typeof source.key==='string'&&typeof source.pathname==='string'&&typeof source.search==='string'&&typeof source.hash==='string'&&
   (source.pathname==='/'||source.pathname==='/fahrzeuge'||/^\/fahrzeuge\/[^/]+$/.test(source.pathname)))return source;
}
function VehicleBack(){
 const location=useLocation(),navigate=useNavigate(),source=sourceLocation(location);
 const back=useRef<HTMLAnchorElement>(null);
 useLayoutEffect(()=>{if(source)back.current?.focus({preventScroll:true})},[location.key]);
 return <Link ref={back} to={source?source.pathname+source.search+source.hash:'/fahrzeuge'} className="vehicle-back"
  onClick={e=>{if(source&&e.button===0&&!e.metaKey&&!e.ctrlKey&&!e.shiftKey&&!e.altKey&&!e.defaultPrevented){e.preventDefault();navigate(-1)}}}>
   <ArrowLeft size={18}/>{source?(source.pathname.startsWith('/fahrzeuge/')?'Zurück zum vorherigen Fahrzeug':'Zurück zum Fahrzeugbestand'):'Alle Fahrzeuge'}
 </Link>;
}
export function VehicleCard({v}:{v:Vehicle}){
 const loc=useLocation(),path=vehiclePath(v._id),transitioning=useViewTransitionState(path),card=useRef<HTMLAnchorElement>(null);
 useLayoutEffect(()=>{if(returnFocus.get(loc.key)===v._id){card.current?.focus({preventScroll:true});returnFocus.delete(loc.key)}},[loc.key,v._id]);
 const activity=vehicleActivityBadge(v);
 const label=activity?vehicleActivityLabels[activity]:'';
 return <Link ref={card} className="vehicle-card" data-reveal="card" to={path} viewTransition={!matchMedia('(prefers-reduced-motion: reduce)').matches}
   state={{vehicleOrigin:{pathname:loc.pathname,search:loc.search,hash:loc.hash,key:loc.key}}}
   style={vehicleNames(v._id,transitioning)}
   onClick={e=>{if(e.button===0&&!e.metaKey&&!e.ctrlKey&&!e.shiftKey&&!e.altKey){returnFocus.set(loc.key,v._id);if(returnFocus.size>30)returnFocus.delete(returnFocus.keys().next().value!)}}}
   aria-label={vehicleName(v)+' – Details'+(label?' · '+label:'')}>
  <VehicleImage vehicle={v}/>
  {activity&&<span className="vehicle-activity-ribbon" data-activity={activity} aria-hidden="true"><span>{label}</span></span>}
  <div className="vehicle-card-body">
   <h3>{vehicleName(v)}</h3>
   <p className="vehicle-card-trim">{v.trim||v.fuel+' · '+v.body}</p>
   <dl className="vehicle-card-facts">
    <div><dt>Erstzulassung</dt><dd>{registration(v)}</dd></div><div><dt>Kilometer</dt><dd>{km(v.mileage)}</dd></div>
    <div><dt>Leistung</dt><dd>{v.power?v.power+' PS':'–'}</dd></div><div><dt>Getriebe</dt><dd>{v.transmission}</dd></div>
   </dl>
   <div className="vehicle-card-end"><span className="vehicle-details-link">Details <ArrowUpRight size={17}/></span><strong className={!hasVehiclePrice(v.price)?'price-on-request':undefined}>{vehiclePriceLabel(v.price)}</strong></div>
   {v.demo&&<span className="sr-only">Katalogvorschau, kein Angebot.</span>}
  </div>
 </Link>;
}
export function StockState({loading,error}:{loading:boolean;error:string}){
 return <div className="empty"><Car size={44} weight="thin"/><h3>{loading?'Fahrzeuge werden geladen …':error?'Bestand wird aktualisiert':'Keine passenden Fahrzeuge'}</h3><p>{error||(!loading?'Ändern Sie Ihre Filter oder teilen Sie uns Ihren Fahrzeugwunsch mit.':'')}</p>{!loading&&<Link className="button outline" to="/suchauftrag">Suchauftrag erstellen <ArrowUpRight size={18}/></Link>}</div>;
}
function CTA({sell=false}:{sell?:boolean}){
 return <section className="vehicle-cta"><div className="vehicle-cta-inner"><div><h2 data-reveal="headline">{sell?'Zeit für einen Fahrzeugwechsel?':'Noch nicht Ihr Wunschfahrzeug gefunden?'}</h2><p data-reveal="copy" data-reveal-delay="1">{sell?'Wir bewerten Ihr bisheriges Auto persönlich und besprechen Ankauf oder Inzahlungnahme.':'Nennen Sie uns Marke, Modell, Budget und Ihre Wünsche. Wir unterstützen Sie bei der Suche nach einem passenden Fahrzeug.'}</p></div><div className="vehicle-cta-actions" data-reveal="right"><Link className="button gold-button" to={sell?'/ankauf':'/suchauftrag'}>{sell?'Fahrzeug verkaufen':'Suchauftrag aufgeben'} <ArrowUpRight size={20}/></Link>{!sell&&<a className="button outline" href={dealer.whatsapp} target="_blank" rel="noreferrer"><WhatsappLogo size={20}/> WhatsApp schreiben</a>}</div></div></section>;
}
const emptyFilters={make:'',model:'',price:'',fuel:'',transmission:''};
const catalogViews=new Map<string,{filters:typeof emptyFilters;sort:string;expanded:boolean}>();
const priceOptions=[10000,15000,20000,25000,30000,40000,50000,75000,100000];
export function Catalog(){
 const {vehicles,loading,error}=useStock();
 const {key}=useLocation(),saved=catalogViews.get(key);
 const [f,setF]=useState(saved?.filters??emptyFilters),[sort,setSort]=useState(saved?.sort??'new'),[expanded,setExpanded]=useState(saved?.expanded??false);
 useLayoutEffect(()=>{catalogViews.set(key,{filters:f,sort,expanded});if(catalogViews.size>30)catalogViews.delete(catalogViews.keys().next().value!)},[key,f,sort,expanded]);
 const filtered=vehicles.filter(v=>(!f.make||v.make===f.make)&&(!f.model||v.model.toLowerCase().includes(f.model.toLowerCase()))&&(!f.fuel||v.fuel===f.fuel)&&(!f.transmission||v.transmission===f.transmission)&&matchesVehiclePrice(v.price,f.price)).sort((a,b)=>sort==='price'?compareVehiclePrices(a.price,b.price):sort==='price-desc'?compareVehiclePrices(a.price,b.price,true):sort==='mileage'?a.mileage-b.mileage:sort==='year'?b.year-a.year:0);
 const set=(key:keyof typeof f,val:string)=>setF(x=>({...x,[key]:val}));
 const chosen=Object.values(f).filter(Boolean).length;
 return <>
  <section className="catalog-intro"><div className="catalog-intro-copy"><p className="vehicle-kicker">Automobilzentrum Hildesheim</p><h1>Finden Sie Ihr<br/>nächstes <span>Fahrzeug.</span></h1><p>Entdecken Sie unseren Bestand und finden Sie das Auto, das zu Ihnen passt.</p><a href="#fahrzeugsuche" className="catalog-jump">Zum Fahrzeugbestand <ArrowRight size={18}/></a></div><div className="catalog-intro-media" aria-hidden="true"/></section>
  <section className="section catalog-section" id="fahrzeugsuche">
   <div className="catalog-results-head"><p aria-live="polite"><strong>{loading?'–':filtered.length}</strong> {filtered.length===1?'Fahrzeug':'Fahrzeuge'}</p><label>Sortieren nach<select value={sort} onChange={e=>setSort(e.target.value)}><option value="new">Neueste / aktualisierte zuerst</option><option value="price">Preis aufsteigend</option><option value="price-desc">Preis absteigend</option><option value="mileage">Geringster Kilometerstand</option><option value="year">Neueste Zulassung</option></select></label></div>
   <PreviewNotice vehicles={vehicles}/>
   <div className="catalog-layout">
    <aside className="catalog-filters">
      <button className="filter-toggle" onClick={()=>setExpanded(!expanded)} aria-expanded={expanded} aria-controls="vehicle-filters"><SlidersHorizontal size={22}/> Filter {chosen>0&&<span>{chosen}</span>}<span>{expanded?'−':'+'}</span></button>
      <div id="vehicle-filters" className={'filters-panel '+(expanded?'expanded':'')}>
       <div className="filters-heading"><h2><SlidersHorizontal size={19}/> Filter</h2><button className="text-button" type="button" onClick={()=>{setF(emptyFilters);setSort('new')}}>Zurücksetzen</button></div>
       <div className="filters">
        <label>Marke<select value={f.make} onChange={e=>set('make',e.target.value)}><option value="">Alle Marken</option>{Array.from(new Set([...makes,...vehicles.map(v=>v.make)])).map(x=><option key={x}>{x}</option>)}</select></label>
        <label>Modell<input value={f.model} placeholder="z. B. A4" onChange={e=>set('model',e.target.value)}/></label>
        <label>Preis<select value={f.price} onChange={e=>set('price',e.target.value)}><option value="">Alle Preise</option><option value="on-request">{PRICE_ON_REQUEST}</option>{priceOptions.map(n=><option key={n} value={n}>Bis {money(n)}</option>)}</select></label>
        <label>Kraftstoff<select value={f.fuel} onChange={e=>set('fuel',e.target.value)}><option value="">Alle Kraftstoffe</option>{Array.from(new Set([...fuels,...vehicles.map(v=>v.fuel)])).map(x=><option key={x}>{x}</option>)}</select></label>
        <label>Getriebe<select value={f.transmission} onChange={e=>set('transmission',e.target.value)}><option value="">Alle Getriebe</option>{gears.map(x=><option key={x}>{x}</option>)}</select></label>
       </div>
       <button className="button gold-button filter-done" onClick={()=>setExpanded(false)}>{filtered.length} Fahrzeuge anzeigen <ArrowRight size={18}/></button>
      </div>
    </aside>
    <div className="catalog-content">{filtered.length?<div className="car-grid">{filtered.map(v=><VehicleCard key={v._id} v={v}/>)}</div>:<StockState loading={loading} error={error}/>}</div>
   </div>
  </section><CTA/>
 </>;
}
function Gallery({v}:{v:Vehicle}){
 const photos=vehiclePhotoSources(v.photos),count=photos.length;
 const [index,setIndex]=useState(0),dialog=useRef<HTMLDialogElement>(null);
 const open=(i:number)=>{setIndex(i);dialog.current?.showModal()};
 const step=(delta:number)=>setIndex(i=>(i+delta+count)%count);
 useEffect(()=>{const d=dialog.current;if(!d)return;const fn=(e:KeyboardEvent)=>{if(!d.open)return;if(e.key==='ArrowLeft'){e.preventDefault();step(-1)}if(e.key==='ArrowRight'){e.preventDefault();step(1)}};d.addEventListener('keydown',fn);return()=>d.removeEventListener('keydown',fn)},[count]);
 if(!count)return <div className="detail-gallery-single"><VehicleImage vehicle={v} className="vehicle-detail-image"/></div>;
 return <div className="detail-gallery">
  <div className={'gallery-layout '+(count===1?'gallery-one':'')}>
   <button className="gallery-main" onClick={()=>open(0)} aria-label="Erstes Foto vergrößern"><VehicleImage vehicle={{...v,photos}} photo={0} className="gallery-picture"/><span className="gallery-count"><Images size={17}/> {count} {count===1?'Foto':'Fotos'}</span></button>
   {count>1&&<div className="gallery-thumbs">{photos.slice(1,5).map((_,i)=><button key={i} className="gallery-thumb" onClick={()=>open(i+1)} aria-label={'Foto '+(i+2)+' vergrößern'}><VehicleImage vehicle={{...v,photos}} photo={i+1} className="gallery-picture"/>{i===3&&count>5&&<span className="gallery-more">+{count-5} Fotos</span>}</button>)}</div>}
  </div>
  <button className="gallery-all" onClick={()=>open(0)}><Images size={18}/> Alle {count} Fotos ansehen <ArrowUpRight size={17}/></button>
  <dialog ref={dialog} className="gallery-dialog" onClick={e=>{if(e.target===e.currentTarget)dialog.current?.close()}}>
   <div className="gallery-dialog-inner"><button className="gallery-close" aria-label="Galerie schließen" onClick={()=>dialog.current?.close()}><X size={25}/></button><div className="gallery-full"><button onClick={()=>step(-1)} aria-label="Vorheriges Foto" disabled={count<2}><CaretLeft size={30}/></button><VehiclePhoto photos={photos.slice(index,index+1)} alt={vehicleName(v)+' – Foto '+(index+1)} loading="eager"/><button onClick={()=>step(1)} aria-label="Nächstes Foto" disabled={count<2}><CaretRight size={30}/></button></div><p>{index+1} / {count}</p><div className="dialog-thumbs">{photos.map((p,i)=><button key={i} onClick={()=>setIndex(i)} aria-label={'Foto '+(i+1)} aria-current={index===i}><VehiclePhoto photos={[p]} alt=""/></button>)}</div></div>
  </dialog>
 </div>;
}
function Finance({v,onRate}:{v:Vehicle;onRate:(n:number)=>void}){
 const price=v.price;
 const [downPct,setDownPct]=useState(v.financeDownPct??20),[lastPct,setLastPct]=useState(v.financeBalloonPct??0),[months,setMonths]=useState(v.financeMonths??60),[annual,setAnnual]=useState(v.financeAnnual??0);
 const down=Math.round(price*downPct/100),last=Math.round(price*Math.min(lastPct,100-downPct)/100);
 const res=financing(price,down,last,months,annual);
 useEffect(()=>onRate(res.payment),[res.payment,onRate]);
 return <section className="detail-block financing-section" id="finanzierung"><h2 data-reveal="headline">Finanzierung planen</h2><p className="detail-muted" data-reveal="copy">Berechnen Sie eine mögliche monatliche Rate mit Ihren eigenen Annahmen.</p><div className="finance-box" data-reveal="rise">
  <div className="finance-result"><span>Monatliche Rate (rechnerisch)</span><strong>{currencyCents(res.payment)}</strong><small>{months} Monate · {annual.toLocaleString('de-DE')} % Sollzins p. a.</small></div>
  <div className="finance-inputs">
   <label>Anzahlung <strong>{money(down)}</strong><input type="range" min="0" max="90" value={downPct} onChange={e=>setDownPct(+e.target.value)}/><small>{downPct} % vom Fahrzeugpreis</small></label>
   <label>Schlussrate <strong>{money(last)}</strong><input type="range" min="0" max={Math.min(50,100-downPct)} value={Math.min(lastPct,100-downPct)} onChange={e=>setLastPct(+e.target.value)}/><small>Optionale Schlusszahlung</small></label>
  </div>
  <div className="finance-controls"><div><span>Laufzeit in Monaten</span><div className="finance-periods">{Array.from(new Set([12,24,36,48,60,72,84,96,120,v.financeMonths??60])).sort((a,b)=>a-b).map(n=><button type="button" className={months===n?'selected':''} key={n} aria-pressed={months===n} onClick={()=>setMonths(n)}>{n}</button>)}</div></div><label>Angenommener Sollzins p. a. (%)<input type="number" min="0" max="30" step=".1" value={annual} onChange={e=>setAnnual(Math.min(30,Math.max(0,Number(e.target.value)||0)))}/></label></div>
  <div className="finance-breakdown"><div className="finance-bar" aria-hidden="true"><i style={{flex:down||0}}/><i style={{flex:res.payment*months||0}}/><i style={{flex:last||0}}/></div><dl><div><dt>Anzahlung</dt><dd>{money(down)}</dd></div><div><dt>{months} Monatsraten</dt><dd>{currencyCents(res.payment*months)}</dd></div><div><dt>Schlussrate</dt><dd>{money(last)}</dd></div><div><dt>Gesamtbetrag</dt><dd>{currencyCents(res.total)}</dd></div><div><dt>Nettodarlehen</dt><dd>{money(res.principal)}</dd></div><div><dt>Rechnerische Zinskosten</dt><dd>{currencyCents(res.interest)}</dd></div></dl></div>
  <p className="finance-disclaimer">Unverbindliche Rechenhilfe mit frei wählbarem Zinssatz; keine Bankkonditionen, kein Kreditangebot. Gebühren und weitere Kosten sind nicht berücksichtigt. Tatsächliche Konditionen müssen individuell angefragt werden.</p>
 </div></section>;
}
function InquiryForm({v}:{v:Vehicle}){
 const [busy,setBusy]=useState(false),[done,setDone]=useState(false),[error,setError]=useState('');
 async function submit(e:FormEvent<HTMLFormElement>){
  e.preventDefault();setError('');setBusy(true);const form=e.currentTarget,d=new FormData(form);
  const payload={kind:v.demo?'suchauftrag':'kontakt',consent:d.get('consent')==='on',data:{name:[d.get('firstName'),d.get('lastName')].join(' ').trim(),email:String(d.get('email')),phone:String(d.get('phone')||''),topic:v.demo?'Wunschfahrzeug':hasVehiclePrice(v.price)?'Fahrzeuganfrage':'Preisanfrage',vehicle:v.demo?vehicleName(v):v._id,message:String(d.get('message'))}};
  try{const fd=new FormData();fd.append('payload',JSON.stringify(payload));await api('/inquiries',{method:'POST',body:fd});form.reset();setDone(true)}catch(e){setError((e as Error).message)}finally{setBusy(false)}
 }
 return <section id="fahrzeuganfrage" className="vehicle-inquiry" data-reveal="rise"><div><p className="vehicle-kicker">Wir helfen gerne</p><h2>{v.demo?'Ihr Wunschfahrzeug anfragen':hasVehiclePrice(v.price)?'Anfrage zum Fahrzeug':'Preis zum Fahrzeug anfragen'}</h2><p>{vehicleName(v)}. Fragen zu Preis, Besichtigung, Inzahlungnahme oder Finanzierung beantworten wir persönlich.</p></div>{done?<div role="status" className="contact-success"><Check size={32}/><h3>Vielen Dank!</h3><p>Ihre Anfrage ist eingegangen.</p><button className="button outline" onClick={()=>setDone(false)}>Weitere Anfrage</button></div>:<form className="vehicle-inquiry-form" onSubmit={submit}><div className="vehicle-inquiry-fields"><label>Vorname *<input name="firstName" required autoComplete="given-name" maxLength={70}/></label><label>Nachname *<input name="lastName" required autoComplete="family-name" maxLength={70}/></label><label>E-Mail *<input name="email" type="email" required autoComplete="email" maxLength={160}/></label><label>Telefon (optional)<input name="phone" type="tel" autoComplete="tel" maxLength={50}/></label><label className="vehicle-message">Nachricht *<textarea name="message" rows={4} required maxLength={3000} placeholder={v.demo?'Ich suche ein Fahrzeug wie dieses …':hasVehiclePrice(v.price)?'Ich interessiere mich für dieses Fahrzeug …':'Ich möchte den Preis dieses Fahrzeugs erfahren …'}/></label></div><label className="consent"><input name="consent" type="checkbox" required/><span>Ich habe die <Link to="/datenschutz" target="_blank">Datenschutzhinweise</Link> zur Kenntnis genommen.</span></label>{error&&<p role="alert" className="error">{error}</p>}<button className="button gold-button" disabled={busy}>{busy?'Wird gesendet …':'Anfrage senden'} <ArrowRight size={20}/></button></form>}</section>;
}
function DetailLoaded({v}:{v:Vehicle}){
 const transitioning=useViewTransitionState(vehiclePath(v._id));
 const {vehicles}=useStock();
 const [rate,setRate]=useState(0),[pdfBusy,setPdfBusy]=useState(false),[pdfError,setPdfError]=useState('');
 const priced=hasVehiclePrice(v.price);
 const showFinance=priced&&(v.financeMode===undefined||v.financeMode==='finance'||v.financeMode==='both');
 const showLeasing=priced&&(v.financeMode==='leasing'||v.financeMode==='both');
 const equipment=equipmentList(v),related=vehicles.filter(c=>c._id!==v._id&&Boolean(c.demo)===Boolean(v.demo)).slice(0,3);
 const whatsapp=dealer.whatsapp+'?text='+encodeURIComponent(v.demo?'Guten Tag, ich suche ein Fahrzeug wie '+vehicleName(v)+'.':priced?'Guten Tag, ich interessiere mich für '+vehicleName(v)+'.':'Guten Tag, ich möchte den Preis für '+vehicleName(v)+' erfahren.');
 async function download(){setPdfBusy(true);setPdfError('');try{const {downloadVehiclePDF}=await import('./vehiclePdf');await downloadVehiclePDF(v)}catch{setPdfError('PDF konnte nicht erstellt werden. Bitte erneut versuchen.')}finally{setPdfBusy(false)}}
 return <>
  <section className="section vehicle-detail-page" style={vehicleNames(v._id,transitioning)}><VehicleBack/><PreviewNotice vehicles={[v]}/>
    <div className="vehicle-detail-layout">
     <div className="vehicle-detail-main">
      <h1 className="detail-mobile-title">{vehicleName(v)}</h1>
      <Gallery v={v}/>
      <section className="detail-block"><h2 data-reveal="headline">Fahrzeugdaten</h2><dl className="vehicle-data" data-reveal="rise">{vehicleFacts(v).map(([k,x])=><div key={k}><dt>{k}</dt><dd>{x}</dd></div>)}</dl></section>
      {showFinance&&<Finance v={v} onRate={setRate}/>}
      {showLeasing&&<section className="detail-block" id="leasing"><h2 data-reveal="headline">Leasing anfragen</h2><p className="detail-muted" data-reveal="copy">Unverbindliche Orientierungswerte; tatsächliche Konditionen auf Anfrage.</p><dl className="vehicle-data" data-reveal="rise">{[['Monatsrate',v.leaseMonthly!=null?currencyCents(v.leaseMonthly):'Auf Anfrage'],['Laufzeit',v.leaseMonths?v.leaseMonths+' Monate':'Auf Anfrage'],['Sonderzahlung',v.leaseDown!=null?money(v.leaseDown):'Auf Anfrage'],['Kilometer / Jahr',v.leaseKmYear!=null?km(v.leaseKmYear):'Auf Anfrage']].map(([k,x])=><div key={k}><dt>{k}</dt><dd>{x}</dd></div>)}</dl></section>}
      {priced&&v.financeNote&&<p className="detail-muted">{v.financeNote}</p>}
      <section className="detail-block"><h2 data-reveal="headline">Ausstattung</h2>{equipment.length?<ul className="equipment-list" data-reveal="rise">{equipment.map(x=><li key={x}><Check size={16}/>{x}</li>)}</ul>:<p className="detail-muted">Ausstattungsdetails sind noch nicht hinterlegt. Fragen Sie uns gerne danach.</p>}</section>
      <section className="detail-block"><h2 data-reveal="headline">Beschreibung</h2><p className="vehicle-description" data-reveal="copy">{v.description||'Eine ausführliche Fahrzeugbeschreibung folgt. Für weitere Informationen sprechen Sie uns bitte an.'}</p></section>
     </div>
     <aside className="vehicle-summary"><h1>{vehicleName(v)}</h1>{v.trim&&<p className="summary-trim">{v.trim}</p>}<div className={'summary-price'+(!priced?' price-on-request':'')}>{vehiclePriceLabel(v.price)}</div>{priced&&v.taxLabel&&<p className="summary-trim">{v.taxLabel}</p>}{showFinance&&<a href="#finanzierung" className="summary-finance">Rechnerische Rate <strong>{currencyCents(rate)}</strong> / Monat <ArrowUpRight size={15}/></a>}{showLeasing&&<a href="#leasing" className="summary-finance">Leasing {v.leaseMonthly!=null?<strong>{currencyCents(v.leaseMonthly)} / Monat</strong>:'auf Anfrage'} <ArrowUpRight size={15}/></a>}<dl className="summary-facts">{[['Erstzulassung',registration(v)],['Kilometer',km(v.mileage)],['Leistung',power(v)],['Getriebe',v.transmission]].map(([k,x])=><div key={k}><dt>{k}</dt><dd>{x}</dd></div>)}</dl><div className="summary-actions"><a className="button gold-button" href="#fahrzeuganfrage"><SteeringWheel size={21}/>{v.demo?'Wunschfahrzeug anfragen':priced?'Probefahrt / Fahrzeug anfragen':'Preis anfragen'}</a><a href={whatsapp} target="_blank" rel="noreferrer" className="button outline"><WhatsappLogo size={20}/> Per WhatsApp anfragen</a><a href={dealer.tel} className="button outline"><Phone size={20}/> {dealer.phone}</a></div><button className="summary-pdf" disabled={pdfBusy} onClick={download}><FilePdf size={23}/>{pdfBusy?'PDF wird erstellt …':'Exposé als PDF herunterladen'}<ArrowUpRight size={17}/></button>{pdfError&&<p role="alert" className="error">{pdfError}</p>}</aside>
    </div>
    <InquiryForm v={v}/>
    {related.length>0&&<section className="related-stock"><div className="related-heading"><h2 data-reveal="headline">Weitere Fahrzeuge</h2><Link data-reveal="right" to="/fahrzeuge">Zum Fahrzeugbestand <ArrowUpRight size={18}/></Link></div><div className="car-grid">{related.map(c=><VehicleCard key={c._id} v={c}/>)}</div></section>}
   </section><CTA sell/>
  <div className="vehicle-mobile-dock"><strong className={!hasVehiclePrice(v.price)?'price-on-request':undefined}>{vehiclePriceLabel(v.price)}</strong><a href={dealer.tel} aria-label="Autohaus anrufen"><Phone size={20}/></a><a href="#fahrzeuganfrage" className="button gold-button">{priced?'Anfrage':'Preis anfragen'} <ArrowRight size={17}/></a></div>
 </>;
}
export function Detail(){
 const {id}=useParams();
 return <VehicleDetail key={id} id={id??''}/>;
}
function VehicleDetail({id}:{id:string}){
 const [v,setV]=useState<Vehicle|undefined>(()=>cachedStock?.find(car=>car._id===id)),[error,setError]=useState(false);
 // Render the exact selected listing immediately, then revalidate against the public API.
 useEffect(()=>{let active=true;api<Vehicle>('/vehicles/'+encodeURIComponent(id)).then(r=>{if(active)setV(r)}).catch(()=>{if(active){setV(undefined);setError(true)}});return()=>{active=false}},[id]);
 return v?<DetailLoaded v={v} key={v._id}/>:<section className="section vehicle-detail-page"><VehicleBack/><StockState loading={!error} error={error?'Fahrzeug nicht verfügbar.':''}/></section>;
}

