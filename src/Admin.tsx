import {useEffect,useRef,useState,type FormEvent} from 'react';
import {Link} from 'react-router-dom';
import {Car,House,Tray,Images,Coins,Plug,SignOut,ArrowUpRight,Plus,MagnifyingGlass,FilePdf,PencilSimple,Trash,ArrowClockwise,Eye,EyeSlash,ArrowLeft,CaretDown,Users,ShieldCheck,Check,CheckCircle} from '@phosphor-icons/react';
import BrandLogo from './BrandLogo';
import VehicleEditor,{blankVehicle,statusLabels} from './VehicleEditor';
import {api,money,firebaseEnabled,firebaseRequested,expressOnly,type Vehicle,type Inquiry} from './types';
import {demoVehicles} from './demoVehicles';
import {VehiclePhoto} from './VehicleImage';
import {vehicleName,km} from './vehicleData';
import {newestVehicleActivity} from './vehicleActivity';
import {hasVehiclePrice,vehiclePriceLabel} from './vehiclePrice';
import {vehicleSaveIssue} from './vehicleEditorLogic';
import {applyPhotoOrder} from './vehiclePhotoOrder.js';
import {summarizeInventory} from './adminInventory';
import StaffAccessPanel from './StaffAccessPanel';
import InquiryAttachments from './InquiryAttachments';
import IntegrationsPanel from './IntegrationsPanel';
import {inquiryKindLabels as kindLabel,inquiryDetails,inquiryDate,inquiryStatusLabel,newInquiries,filterInquiries,updateInquiryStatus,type InquiryStatus} from './inquiryData';
import {requestStatusMessage,type StaffUser as User,type StaffRequest,type StaffDecision,type GoogleStaffResult} from './staffLogin';
const pages=[['Übersicht',House],['Fahrzeuge',Car],['Anfragen',Tray],['Medien',Images],['Finanzierung',Coins],['Integrationen',Plug]] as const;
const previewAllowed=!firebaseEnabled&&!expressOnly;
const demoInquiries:Inquiry[]=[
 {_id:'preview-1',kind:'ankauf',name:'Demo · Fahrzeugankauf',email:'demo@example.invalid',status:'new',data:{make:'Audi',model:'A4',message:'Ich möchte den Wagen bewerten lassen.'},photos:[],createdAt:new Date().toISOString()},
 {_id:'preview-2',kind:'suchauftrag',name:'Demo · Fahrzeugsuche',email:'demo@example.invalid',status:'new',data:{make:'Volkswagen',model:'Golf',budget:'18000',message:'Suche ein Automatikfahrzeug.'},photos:[],createdAt:new Date().toISOString()},
 {_id:'preview-3',kind:'kontakt',name:'Demo · Besichtigung',email:'demo@example.invalid',status:'processing',data:{message:'Interesse an einer Probefahrt.'},photos:[],createdAt:new Date().toISOString()}
];
export default function Admin(){
 const [user,setUser]=useState<User|null>(null),[checking,setChecking]=useState(true),[error,setError]=useState(''),[info,setInfo]=useState(''),[page,setPage]=useState<string>('Übersicht'),[cars,setCars]=useState<Vehicle[]>([]),[inquiries,setInquiries]=useState<Inquiry[]>([]),[editing,setEditing]=useState<Partial<Vehicle>|null>(null),[editStep,setEditStep]=useState(0),[busy,setBusy]=useState(false),[search,setSearch]=useState(''),[statusFilter,setStatusFilter]=useState('all'),[inquiryFilter,setInquiryFilter]=useState('all');
 const [email,setEmail]=useState(''),[showPassword,setShowPassword]=useState(false),[resetMode,setResetMode]=useState(false),[authMessage,setAuthMessage]=useState(''),[emailExpanded,setEmailExpanded]=useState(!firebaseEnabled),[googleBusy,setGoogleBusy]=useState(false);
 const [inquirySaving,setInquirySaving]=useState<string|null>(null),[inquiryDeleteConfirm,setInquiryDeleteConfirm]=useState<string|null>(null);
 const inquirySession=useRef(0);
 const [vehicleLoad,setVehicleLoad]=useState<'loading'|'ready'|'error'>('loading'),[inquiryLoad,setInquiryLoad]=useState<'loading'|'ready'|'error'>('loading');
 const [staffRequests,setStaffRequests]=useState<StaffRequest[]>([]),[staffLoading,setStaffLoading]=useState(true),[staffError,setStaffError]=useState(''),[staffCapped,setStaffCapped]=useState(false),[reviewing,setReviewing]=useState<string|null>(null);
 const reloadSequence=useRef(0);
 const objectUrls=useRef<string[]>([]);
 const demo=user?.role==='preview';
 const canReview=firebaseEnabled&&user?.role==='owner';
 const pendingStaff=staffRequests.filter(r=>r.role==='pending').length;
 const clearUrls=()=>{objectUrls.current.forEach(URL.revokeObjectURL);objectUrls.current=[]};
 useEffect(()=>()=>clearUrls(),[]);
 async function reload(){
  const sequence=++reloadSequence.current;setVehicleLoad('loading');setInquiryLoad('loading');
  await Promise.all([
   api<Vehicle[]>('/admin/vehicles').then(rows=>{if(sequence===reloadSequence.current){setCars(rows);setVehicleLoad('ready')}}).catch(e=>{if(sequence===reloadSequence.current){setVehicleLoad('error');setError(e.message)}}),
   api<Inquiry[]>('/admin/inquiries').then(rows=>{if(sequence===reloadSequence.current){setInquiries(rows);setInquiryLoad('ready')}}).catch(e=>{if(sequence===reloadSequence.current){setInquiryLoad('error');setError(e.message)}})
  ]);
 }
 useEffect(()=>{let alive=true;api<User>('/session').then(u=>{if(alive)setUser(u)}).catch(()=>{}).finally(()=>{if(alive)setChecking(false)});return()=>{alive=false}},[]);
 useEffect(()=>{if(user&&!demo)void reload()},[user]);
 useEffect(()=>{
  if(!canReview){setStaffRequests([]);setStaffLoading(true);setStaffError('');setStaffCapped(false);return}
  let active=true,stop:undefined|(()=>void);setStaffLoading(true);setStaffError('');
  void import('./firebaseApi').then(({watchStaffRequests})=>watchStaffRequests((rows,capped)=>{if(active){setStaffRequests(rows);setStaffCapped(capped);setStaffLoading(false);setStaffError('')}},message=>{if(active){setStaffError(message);setStaffLoading(false)}})).then(unsubscribe=>{if(active)stop=unsubscribe;else unsubscribe()}).catch(()=>{if(active){setStaffError('Mitarbeiterzugänge konnten nicht geladen werden.');setStaffLoading(false)}});
  return ()=>{active=false;stop?.()};
 },[canReview,user?.uid]);
 useEffect(()=>{
  if(!firebaseEnabled||!user?.uid)return;
  let active=true,stop:undefined|(()=>void);
  void import('./firebaseApi').then(({watchOwnStaffAccess})=>watchOwnStaffAccess(user.uid!,()=>{
   if(!active)return;clearSession();setAuthMessage('Ihr Zugang ist nicht mehr freigegeben. Bitte wenden Sie sich an die Geschäftsleitung.');void api('/logout',{method:'POST'}).catch(()=>{});
  })).then(unsubscribe=>{if(active)stop=unsubscribe;else unsubscribe()}).catch(()=>{});
  return ()=>{active=false;stop?.()};
 },[user?.uid]);
 async function reviewRequest(request:StaffRequest,decision:StaffDecision){
  if(!canReview||reviewing)return;
  const question=decision==='approve'?`Zugang für ${request.email} als Mitarbeiter freigeben? Die Person kann Fahrzeuge, Fotos und Kundenanfragen verwalten.`:decision==='revoke'?`Zugang für ${request.email} entziehen?`:`Anfrage von ${request.email} ablehnen?`;
  if(!confirm(question))return;setReviewing(request.uid);setStaffError('');setInfo('');
  try{await api('/admin/staff/'+encodeURIComponent(request.uid),{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({decision})});setInfo(decision==='approve'?'Mitarbeiterzugang freigegeben.':decision==='revoke'?'Mitarbeiterzugang entzogen.':'Zugriffsanfrage abgelehnt.')}catch(e){setStaffError((e as Error).message)}finally{setReviewing(null)}
 }
 function enterPreview(){if(!previewAllowed)return;setUser({username:'Demo',role:'preview'});setCars(demoVehicles.map(v=>({...v,photos:[...v.photos]})));setInquiries(demoInquiries.map(i=>({...i})));setVehicleLoad('ready');setInquiryLoad('ready');setPage('Übersicht');setError('')}
 async function googleLogin(){
  if(busy||!firebaseEnabled)return;
  setError('');setAuthMessage('');setBusy(true);setGoogleBusy(true);
  try{const result=await api<GoogleStaffResult>('/login/google',{method:'POST'});if(result.kind==='approved')setUser(result.user);else if(result.role==='pending')setAuthMessage(requestStatusMessage(result.role));else setError(requestStatusMessage(result.role));setShowPassword(false)}catch(e){setError((e as Error).message)}finally{setBusy(false);setGoogleBusy(false)}
 }
 function switchAuthMode(reset:boolean){setResetMode(reset);setShowPassword(false);setError('');setAuthMessage('')}
 async function login(e:FormEvent<HTMLFormElement>){e.preventDefault();if(busy)return;const fd=new FormData(e.currentTarget);setError('');setAuthMessage('');if(previewAllowed&&fd.get('username')===' '&&fd.get('password')===' '){enterPreview();return}setBusy(true);try{setUser(await api<User>('/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(Object.fromEntries(fd))}));setShowPassword(false)}catch(e){setError((e as Error).message)}finally{setBusy(false)}}
 async function resetPassword(e:FormEvent<HTMLFormElement>){e.preventDefault();if(busy||!firebaseEnabled)return;setError('');setAuthMessage('');setBusy(true);try{await api('/password-reset',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:email.trim()})});setAuthMessage('Falls ein Konto mit dieser E-Mail-Adresse existiert, erhalten Sie einen Link zum Zurücksetzen Ihres Passworts. Bitte prüfen Sie auch Ihren Spam-Ordner.')}catch(e){setError((e as Error).message)}finally{setBusy(false)}}
 function navigate(p:string){setPage(p);setInquiryDeleteConfirm(null);if(p==='Anfragen')setInquiryFilter('all');setEditing(null);setSearch('');setStatusFilter('all');setError('');setInfo('')}
 function edit(v:Partial<Vehicle>,step=0){setPage('Fahrzeuge');setEditing({...v,photos:[...(v.photos||[])],photoPaths:v.photoPaths?[...v.photoPaths]:undefined});setEditStep(step);setError('');setInfo('')}
 async function save(v:Partial<Vehicle>,files:File[],photoOrder?:number[]){
  if(busy)return;setBusy(true);setError('');setInfo('');
  try{
   const issue=vehicleSaveIssue(v);if(issue)throw Error(issue.message);
   if(demo){const added=files.map(f=>{const u=URL.createObjectURL(f);objectUrls.current.push(u);return u});const car={...blankVehicle,...v,_id:v._id||'preview-'+crypto.randomUUID(),demo:true,photos:applyPhotoOrder([...(v.photos||[]),...added],photoOrder),photoPaths:undefined,createdAt:v.createdAt||new Date().toISOString(),updatedAt:new Date().toISOString()} as Vehicle;setCars(old=>v._id?old.map(x=>x._id===v._id?car:x):[car,...old]);setInfo('In dieser Demo gespeichert. Keine Veröffentlichung.')}
   else{const fd=new FormData();fd.append('payload',JSON.stringify({...v,photoOrder}));files.forEach(f=>fd.append('photos',f));await api('/admin/vehicles'+(v._id?'/'+encodeURIComponent(v._id):''),{method:v._id?'PATCH':'POST',body:fd});setInfo(v.status==='available'?(v.demo?'Katalogvorschau veröffentlicht.':'Fahrzeug veröffentlicht. Jetzt im Fahrzeugbestand sichtbar.'):v.status==='draft'?'Entwurf gespeichert.':'Fahrzeugstatus gespeichert.');await reload();if(v.status==='available')setStatusFilter('all')}
   setEditing(null);
  }catch(e){setError((e as Error).message)}finally{setBusy(false)}
 }
 function publishDraft(v:Vehicle){
  const candidate={...v,status:'available'} as Vehicle;
  const issue=vehicleSaveIssue(candidate);
  if(issue){edit(v,issue.step);setError(issue.message);return}
  void save(candidate,[]);
 }
 async function remove(v:Vehicle){if(busy||!confirm('Fahrzeug „'+vehicleName(v)+'“ dauerhaft löschen? Für Verkäufe bitte den Status Verkauft verwenden.'))return;setBusy(true);setError('');try{if(demo)setCars(c=>c.filter(x=>x._id!==v._id));else{await api('/admin/vehicles/'+encodeURIComponent(v._id),{method:'DELETE'});await reload()}setInfo('Fahrzeug gelöscht.')}catch(e){setError((e as Error).message)}finally{setBusy(false)}}
 async function changeInquiry(id:string,status:InquiryStatus){
  if(inquirySaving)return;
  const session=inquirySession.current;setInquirySaving(id);setError('');setInfo('');
  try{
   if(!demo)await api('/admin/inquiries/'+encodeURIComponent(id),{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({status})});
   if(session!==inquirySession.current)return;
   setInquiries(rows=>updateInquiryStatus(rows,id,status));
   setInfo(status==='closed'?'Anfrage abgeschlossen. Sie bleibt im Archiv erhalten.':status==='new'?'Anfrage als ungelesen markiert.':'Anfrage als gelesen / in Bearbeitung gespeichert.');
  }catch(e){if(session===inquirySession.current)setError((e as Error).message)}
  finally{if(session===inquirySession.current)setInquirySaving(null)}
 }
 async function deleteInquiry(id:string){
  if(inquirySaving||(!demo&&user?.role!=='owner')||inquiryDeleteConfirm!==id)return;
  const session=inquirySession.current;setInquirySaving(id);setError('');setInfo('');
  try{
   if(!demo)await api('/admin/inquiries/'+encodeURIComponent(id),{method:'DELETE'});
   if(session!==inquirySession.current)return;
   setInquiries(rows=>rows.filter(i=>i._id!==id));setInquiryDeleteConfirm(null);
   setInfo('Anfrage und zugehörige Fotos gelöscht.');
  }catch(e){if(session===inquirySession.current)setError((e as Error).message)}
  finally{if(session===inquirySession.current)setInquirySaving(null)}
 }
 function clearSession(){++reloadSequence.current;++inquirySession.current;setInquirySaving(null);setInquiryDeleteConfirm(null);clearUrls();setUser(null);setCars([]);setInquiries([]);setStaffRequests([]);setStaffLoading(true);setStaffError('');setReviewing(null);setVehicleLoad('loading');setInquiryLoad('loading');setEditing(null);setInfo('');setError('');setAuthMessage('');setResetMode(false);setShowPassword(false);setEmailExpanded(!firebaseEnabled);setPage('Übersicht')}
 async function logout(){try{if(!demo)await api('/logout',{method:'POST'});clearSession()}catch(e){setError((e as Error).message)}}
 async function exportPDF(v:Vehicle){try{const {downloadVehiclePDF}=await import('./vehiclePdf');await downloadVehiclePDF(v)}catch{setError('PDF konnte nicht erstellt werden.')}}
 if(checking)return <div className="admin-login">Wird geladen …</div>;
 if(!user)return <div className="admin-login"><form key={resetMode?'reset':'login'} onSubmit={resetMode?resetPassword:login} lang="de"><Link to="/" className="brand wordmark" aria-label="Automobilzentrum Hildesheim – Startseite"><BrandLogo/></Link><h1>{resetMode?'Passwort zurücksetzen':'Mitarbeiterbereich'}</h1><p>{resetMode?'Geben Sie die E-Mail-Adresse Ihres Mitarbeiterkontos ein.':'Willkommen in Ihrer Fahrzeugverwaltung.'}</p>{previewAllowed&&<p className="admin-notice">{firebaseRequested?'Firebase-Konfiguration unvollständig.':'Firebase ist noch nicht verbunden.'} Die isolierte Demo enthält ausschließlich Testdaten.</p>}
 {firebaseEnabled&&!resetMode&&<>
  <button type="button" className="button google-login-button" disabled={busy} onClick={()=>void googleLogin()}><img src="/media/brands/google-signin.svg" alt="" width="21" height="21"/>{googleBusy?'Google-Anmeldung …':'Mit Google anmelden'}</button>
  <p className="staff-login-hint">Beim ersten Google-Login wird automatisch eine Freigabe beim Inhaber beantragt.</p>
  <button type="button" className="email-login-toggle" disabled={busy} aria-expanded={emailExpanded} aria-controls="admin-email-panel" onClick={()=>{setEmailExpanded(v=>!v);setShowPassword(false);setError('');setAuthMessage('')}}>Mit E-Mail und Passwort anmelden <CaretDown size={18} aria-hidden="true"/></button>
 </>}
 {error&&<p role="alert" className="error">{error}</p>}{authMessage&&<p role="status" className="auth-success" aria-live="polite">{authMessage}</p>}
 {(resetMode||emailExpanded||!firebaseEnabled)&&<div className="admin-email-panel" id="admin-email-panel">
  <label htmlFor="admin-username">{firebaseEnabled?'E-Mail-Adresse':'Benutzername'}<input id="admin-username" name="username" type={firebaseEnabled?'email':'text'} autoComplete="username" required value={email} onChange={e=>{setEmail(e.target.value);setAuthMessage('')}}/></label>
  {!resetMode&&<div className="admin-password-field"><label htmlFor="admin-password">Passwort</label><div className="admin-password-input"><input id="admin-password" name="password" type={showPassword?'text':'password'} autoComplete="current-password" required/><button type="button" className="password-visibility" aria-label={showPassword?'Passwort ausblenden':'Passwort anzeigen'} title={showPassword?'Passwort ausblenden':'Passwort anzeigen'} onClick={()=>setShowPassword(x=>!x)}>{showPassword?<EyeSlash size={22} aria-hidden="true"/>:<Eye size={22} aria-hidden="true"/>}</button></div>{firebaseEnabled&&<button type="button" className="password-reset-link" disabled={busy} onClick={()=>switchAuthMode(true)}>Passwort vergessen?</button>}</div>}
  <button disabled={busy} type="submit" className="button gold-button">{resetMode?(busy?'Wird gesendet …':'Link zum Zurücksetzen senden'):(busy?'Anmeldung …':'Anmelden')} <ArrowUpRight size={18}/></button>
  {resetMode&&<button type="button" className="password-reset-link back-to-login" disabled={busy} onClick={()=>switchAuthMode(false)}><ArrowLeft size={17}/> Zurück zur Anmeldung</button>}
 </div>}
 {previewAllowed&&!resetMode&&<button type="button" className="button outline" onClick={enterPreview}>Demo öffnen</button>}<p><Link to="/">Zur Website</Link></p></form></div>;

 const inventory=summarizeInventory(cars),newLeads=newInquiries(inquiries);
 const vehicleReady=vehicleLoad==='ready',inquiryReady=inquiryLoad==='ready';
 const previewLabel=(count:number)=>count?`Davon ${count} Vorschau${count===1?'':'en'}`:'';
 const metrics=[
  {label:'Verfügbar',value:vehicleReady?inventory.counts.available:'–',detail:vehicleReady?previewLabel(inventory.previews.available):'',page:'Fahrzeuge',filter:'available'},
  {label:'Neue Anfragen',value:inquiryReady?newLeads.length:'–',detail:'',page:'Anfragen',filter:'new'},
  {label:'Verkauft',value:vehicleReady?inventory.counts.sold:'–',detail:vehicleReady?previewLabel(inventory.previews.sold):'',page:'Fahrzeuge',filter:'sold'},
  {label:vehicleReady&&inventory.previews.available?'Katalogwert':'Angebotswert',value:vehicleReady&&!(inventory.unpricedCount>0&&inventory.unpricedCount===inventory.counts.available)?money(inventory.catalogValue):'–',detail:vehicleReady?[inventory.previews.available?`Echte Angebote: ${money(inventory.offerValue)}`:'',inventory.unpricedCount?`${inventory.unpricedCount} ohne Preis (nicht eingerechnet)`:''].filter(Boolean).join(' · '):'',page:'Fahrzeuge',filter:'available'},
 ];
 const filtered=newestVehicleActivity(cars).filter(c=>(statusFilter==='all'||c.status===statusFilter)&&(!search||[c.make,c.model,c.trim,c.stockNumber].join(' ').toLowerCase().includes(search.toLowerCase())));
 const shownInquiries=filterInquiries(inquiries,inquiryFilter);
 return <div className="admin crm">
  <aside className="crm-sidebar"><Link to="/" className="brand wordmark" aria-label="Automobilzentrum Hildesheim – Startseite"><BrandLogo/></Link><div className="crm-workspace"><span className="crm-user-dot">{demo?'D':'A'}</span><div><strong>AMZ Verwaltung</strong><small>{demo?'Isolierte Vorschau':user.role==='owner'?'Inhaber':'Mitarbeiter'}</small></div></div><nav aria-label="Verwaltung">{(canReview?[...pages,['Mitarbeiter',Users] as const]:pages).map(([p,Icon])=><button key={p} className={p===page?'active':''} onClick={()=>navigate(p)}><Icon size={20}/>{p}{p==='Anfragen'&&newLeads.length>0&&<span className="crm-count">{newLeads.length}</span>}{p==='Mitarbeiter'&&pendingStaff>0&&<span className="crm-count" aria-label={`${pendingStaff} offene Zugriffsanfragen`}>{pendingStaff}</span>}</button>)}</nav><div className="crm-side-bottom"><Link to="/"><ArrowUpRight size={18}/> Zur Website</Link><button onClick={logout}><SignOut size={18}/> Abmelden</button></div></aside>
  <main className="admin-content crm-main">
   <div className="crm-heading"><div><p>{demo?'DEMO · KEINE ECHTEN DATEN':firebaseEnabled?'FIREBASE · PERSONALZUGANG':'EXPRESS · PERSONALZUGANG'}</p><h1>{page}</h1></div>{page!=='Mitarbeiter'&&<button className="button gold-button" onClick={()=>edit({...blankVehicle})}><Plus size={21}/> Fahrzeug anlegen</button>}</div>
   {demo&&<div className="crm-demo-banner">Demo-Modus: Änderungen gelten nur in diesem geöffneten Browser-Tab, werden nicht an Firebase gesendet und beim Neuladen verworfen. Keine Kundendaten eingeben.</div>}
   {error&&!editing&&<p className="error" role="alert">{error}</p>}{info&&<p role="status" className="crm-success">{info}</p>}
   {canReview&&pendingStaff>0&&page!=='Mitarbeiter'&&<button type="button" className="staff-notification" onClick={()=>navigate('Mitarbeiter')}><ShieldCheck size={24}/><span aria-live="polite"><strong>{pendingStaff} {pendingStaff===1?'neue Zugriffsanfrage':'neue Zugriffsanfragen'}</strong><small>Mitarbeiterzugänge prüfen und freigeben</small></span><ArrowUpRight size={20}/></button>}
   {page==='Mitarbeiter'&&canReview&&<StaffAccessPanel requests={staffRequests} loading={staffLoading} error={staffError} capped={staffCapped} reviewing={reviewing} onReview={reviewRequest}/>}
   {page==='Übersicht'&&<>
    {!demo&&<div className="crm-overview-tools"><span role="status">{vehicleLoad==='loading'||inquiryLoad==='loading'?'Daten werden geladen …':vehicleLoad==='error'||inquiryLoad==='error'?'Daten konnten nicht vollständig geladen werden.':'Aktuelle Bestandsübersicht'}</span><button className="admin-action" onClick={()=>{setError('');void reload()}} disabled={vehicleLoad==='loading'||inquiryLoad==='loading'}><ArrowClockwise size={18}/> Aktualisieren</button></div>}
    <div className="admin-grid crm-metrics">{metrics.map(m=><button key={m.label} className="metric" onClick={()=>{navigate(m.page);if(m.page==='Anfragen')setInquiryFilter(m.filter);else setStatusFilter(m.filter)}}><span>{m.label}</span><strong>{m.value}</strong>{m.detail&&<small>{m.detail}</small>}<ArrowUpRight size={19}/></button>)}</div>
    {vehicleReady&&inventory.previewCount>0&&!demo&&<p className="crm-preview-note">Katalogvorschauen werden in den Statuszahlen mitgezählt. Sie sind keine Verkaufsangebote.</p>}
    <div className="crm-dashboard-columns"><section className="crm-panel"><div className="crm-panel-head"><h2>Neue Anfragen</h2><button className="admin-action" onClick={()=>navigate('Anfragen')}>Alle anzeigen</button></div>{inquiryReady? <>{newLeads.slice(0,5).map(i=><button key={i._id} className="crm-lead-row" onClick={()=>{navigate('Anfragen');setInquiryFilter('new')}}><span className={'lead-dot '+i.status}/><span><strong>{i.name}</strong><small>{kindLabel[i.kind]||i.kind}</small></span><ArrowUpRight size={18}/></button>)}{!newLeads.length&&<p>Keine neuen Anfragen.</p>}</>:<p>{inquiryLoad==='loading'?'Anfragen werden geladen …':'Anfragen konnten nicht geladen werden.'}</p>}</section>
    <section className="crm-panel"><div className="crm-panel-head"><h2>Fahrzeugverwaltung</h2><button className="admin-action" onClick={()=>navigate('Fahrzeuge')}>Bestand öffnen</button></div>{Object.entries(statusLabels).map(([k,l])=>{const key=k as Vehicle['status'],count=inventory.counts[key],preview=inventory.previews[key];return <button key={k} className="crm-lead-row" onClick={()=>{navigate('Fahrzeuge');setStatusFilter(k)}}><Car size={20}/><span><strong>{l}</strong><small>{vehicleReady?`${count} Fahrzeug${count===1?'':'e'}${preview?` · ${previewLabel(preview)}`:''}`:'– Fahrzeuge'}</small></span><ArrowUpRight size={18}/></button>})}</section></div></>}

   {page==='Fahrzeuge'&&<>{editing?<VehicleEditor key={editing._id||'new'} initial={editing} startStep={editStep} demoMode={demo} busy={busy} saveError={error} onSave={save} onCancel={()=>setEditing(null)}/>:<><div className="crm-toolbar"><div className="crm-search"><MagnifyingGlass size={19}/><input aria-label="Fahrzeuge suchen" placeholder="Marke, Modell oder Fahrzeugnummer" value={search} onChange={e=>setSearch(e.target.value)}/></div><select aria-label="Fahrzeugstatus filtern" value={statusFilter} onChange={e=>setStatusFilter(e.target.value)}><option value="all">Alle Status</option>{Object.entries(statusLabels).map(([k,l])=><option value={k} key={k}>{l}</option>)}</select>{!demo&&<button className="admin-action" onClick={()=>void reload()}><ArrowClockwise size={18}/> Aktualisieren</button>}</div>
    <div className="admin-table crm-table"><table><thead><tr><th>Fahrzeug</th><th>Preis</th><th>Status</th><th>Fotos</th><th>Aktionen</th></tr></thead><tbody>{filtered.map(v=><tr key={v._id}><td><div className="admin-vehicle-cell"><VehiclePhoto photos={v.photos} alt=""/><div><strong>{vehicleName(v)}</strong><small>{v.year} · {km(v.mileage)} {v.demo&&!demo?' · Vorschau':''}</small></div></div></td><td><strong>{vehiclePriceLabel(v.price)}</strong></td><td><span className={'crm-status '+v.status}>{statusLabels[v.status]}</span></td><td>{v.photos.length}</td><td><div className="admin-actions">{v.status==='draft'&&(!v.demo||demo)&&<button type="button" className="admin-action publish-action" disabled={busy} onClick={()=>publishDraft(v)} aria-label={'Veröffentlichen '+vehicleName(v)}><ArrowUpRight size={17}/> Veröffentlichen</button>}<button title="Bearbeiten" aria-label={'Bearbeiten '+vehicleName(v)} className="admin-action" onClick={()=>edit(v)}><PencilSimple size={17}/> Bearbeiten</button><button className="admin-action" title="PDF" aria-label={'PDF '+vehicleName(v)} onClick={()=>void exportPDF(v)}><FilePdf size={18}/></button>{(demo||user.role==='owner')&&<button title="Löschen" aria-label={'Löschen '+vehicleName(v)} className="admin-action danger" onClick={()=>void remove(v)}><Trash size={17}/></button>}</div></td></tr>)}</tbody></table>{!filtered.length&&<p className="crm-empty">{vehicleLoad==='loading'?'Fahrzeuge werden geladen …':vehicleLoad==='error'?'Fahrzeuge konnten nicht geladen werden.':'Keine Fahrzeuge gefunden.'}</p>}</div></>}</>}
   {page==='Anfragen'&&<><div className="crm-toolbar"><label>Art / Status<select value={inquiryFilter} onChange={e=>setInquiryFilter(e.target.value)}><option value="all">Alle Anfragen</option><option value="new">Neu</option><option value="ankauf">Ankauf</option><option value="suchauftrag">Suchauftrag</option><option value="kontakt">Kontakt / Kauf</option><option value="processing">Gelesen / in Bearbeitung</option><option value="closed">Abgeschlossen</option></select></label></div><div className="crm-inquiries">{shownInquiries.map(i=><article className="crm-panel inquiry-panel" key={i._id}><div className="crm-panel-head"><div><small>{kindLabel[i.kind]||i.kind}</small><h3>{i.name}</h3></div><span className={'inquiry-status-label '+i.status}>{inquiryStatusLabel(i.status)}</span></div><p>{i.email}{i.phone&&' · '+i.phone}</p><small className="inquiry-date">{inquiryDate(i.createdAt)}</small><dl>{inquiryDetails(i).map(([label,v],n)=><div key={n}><dt>{label}</dt><dd>{v}</dd></div>)}</dl><div className="inquiry-status-actions" aria-label="Anfrage bearbeiten">
    {i.status==='new'&&<button type="button" className="admin-action publish-action" disabled={!!inquirySaving} onClick={()=>void changeInquiry(i._id,'processing')}><Check size={18}/>{inquirySaving===i._id?'Wird gespeichert …':'Als gelesen markieren'}</button>}
    {i.status!=='closed'?<><button type="button" className="admin-action" disabled={!!inquirySaving} onClick={()=>void changeInquiry(i._id,'closed')}><CheckCircle size={18}/> Anfrage abschließen</button>{i.status==='processing'&&<button type="button" className="admin-action" disabled={!!inquirySaving} onClick={()=>void changeInquiry(i._id,'new')}>Als ungelesen markieren</button>}</>:<button type="button" className="admin-action" disabled={!!inquirySaving} onClick={()=>void changeInquiry(i._id,'processing')}><ArrowClockwise size={18}/> Wieder öffnen</button>}
    {(user.role==='owner'||demo)&&inquiryDeleteConfirm!==i._id&&<button type="button" className="admin-action danger" disabled={!!inquirySaving} onClick={()=>setInquiryDeleteConfirm(i._id)}><Trash size={18}/> Anfrage löschen</button>}
   </div>{inquiryDeleteConfirm===i._id&&<div className="inquiry-delete-confirm"><strong>Anfrage dauerhaft löschen?</strong><p>Alle Angaben und Fotos werden gelöscht. Diese Aktion kann nicht rückgängig gemacht werden.</p><div className="inquiry-status-actions"><button type="button" className="admin-action danger" disabled={!!inquirySaving} onClick={()=>void deleteInquiry(i._id)}><Trash size={18}/>{inquirySaving===i._id?'Wird gelöscht …':'Endgültig löschen'}</button><button type="button" className="admin-action" disabled={!!inquirySaving} onClick={()=>setInquiryDeleteConfirm(null)}>Abbrechen</button></div></div>}<InquiryAttachments inquiry={i} demo={demo}/></article>)}{!shownInquiries.length&&<p>{inquiryFilter==='new'?'Keine neuen Anfragen.':'Keine Anfragen für diesen Filter.'}</p>}</div></>}
   {page==='Medien'&&<div className="crm-media-grid">{cars.map(v=><article className="crm-panel" key={v._id}><VehiclePhoto photos={v.photos} alt={vehicleName(v)}/><h3>{vehicleName(v)}</h3><p>{v.photos.length} Fotos</p><button className="admin-action" onClick={()=>edit(v,2)}><Images size={18}/> Fotos verwalten</button><button className="admin-action" onClick={()=>void exportPDF(v)}><FilePdf size={18}/> Exposé herunterladen</button></article>)}</div>}
   {page==='Finanzierung'&&<><p className="admin-helper">Kaufpreis, Rechenannahmen und Leasing-Orientierungswerte je Fahrzeug verwalten. Keine Bankkonditionen ohne Bestätigung veröffentlichen.</p><div className="admin-table crm-table"><table><thead><tr><th>Fahrzeug</th><th>Kaufpreis</th><th>Option</th><th>Sollzins-Annahme</th><th>Leasing / Monat</th><th></th></tr></thead><tbody>{cars.map(v=><tr key={v._id}><td>{vehicleName(v)}</td><td>{vehiclePriceLabel(v.price)}</td><td>{hasVehiclePrice(v.price)?({none:'Keine',finance:'Finanzierung',leasing:'Leasing',both:'Beides'})[v.financeMode||'finance']:'Auf Anfrage'}</td><td>{hasVehiclePrice(v.price)?(v.financeAnnual??0)+' %':'–'}</td><td>{hasVehiclePrice(v.price)&&v.leaseMonthly!=null?money(v.leaseMonthly):'–'}</td><td><button className="admin-action" onClick={()=>edit(v,3)}><PencilSimple size={17}/> Konditionen bearbeiten</button></td></tr>)}</tbody></table></div></>}
   {page==='Integrationen'&&<IntegrationsPanel database={firebaseEnabled?'Firebase-Konfiguration vorhanden':demo?'Demo – keine Verbindung':'Express'}/>}
  </main>
 </div>;
}
