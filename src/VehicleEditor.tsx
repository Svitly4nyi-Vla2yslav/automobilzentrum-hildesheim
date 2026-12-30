import {useState,type FormEvent} from 'react';
import {Check,Plus,X,ArrowRight,ArrowLeft,Car,Camera,Coins,ClipboardText} from '@phosphor-icons/react';
import {makes,fuels,gears,bodies,type Vehicle} from './types';
import {modelsByMake,trimOptions,equipmentGroups,suggestedEquipment,colors,emissionClasses} from './vehicleDirectory';
import VehiclePhotoManager from './VehiclePhotoManager';
import {initialVehiclePhotos,photoSubmission} from './vehiclePhotoOrder.js';
import RegistrationMonth from './RegistrationMonth';
import {equipmentList} from './vehicleData';
import {hasVehiclePrice,PRICE_ON_REQUEST} from './vehiclePrice';
import {vehicleSaveIssue,toggleEquipment,editorPrimaryAction,type VehicleStatus} from './vehicleEditorLogic';

export const blankVehicle:Partial<Vehicle>={make:'Audi',model:'',year:new Date().getFullYear(),mileage:0,fuel:'Benzin',transmission:'Automatik',price:0,power:0,color:'',body:'Limousine',description:'',demo:false,status:'draft',photos:[],photoPaths:[],financeMode:'finance',financeAnnual:0,financeMonths:60,financeDownPct:20,financeBalloonPct:0,leaseMonths:36,leaseKmYear:10000};
const years=Array.from({length:126},(_,i)=>new Date().getFullYear()+1-i);
export const statusLabels={draft:'Entwurf',available:'Verfügbar',reserved:'Reserviert',sold:'Verkauft'};
const steps=['Fahrzeugdaten','Ausstattung','Fotos','Preis & Finanzierung'];
type Props={initial:Partial<Vehicle>;onSave:(v:Partial<Vehicle>,files:File[],photoOrder?:number[])=>Promise<void>;onCancel:()=>void;busy:boolean;startStep?:number;demoMode:boolean;saveError?:string};
export default function VehicleEditor({initial,onSave,onCancel,busy,startStep=0,demoMode,saveError=''}:Props){
 const [v,setV]=useState({...blankVehicle,...initial}),[entries,setEntries]=useState(()=>initialVehiclePhotos(initial)),[checkingPhotos,setCheckingPhotos]=useState(false),[step,setStep]=useState(startStep),[customModel,setCustomModel]=useState(false),[customTrim,setCustomTrim]=useState(false),[newEquip,setNewEquip]=useState(''),[descriptionChoice,setDescriptionChoice]=useState(''),[error,setError]=useState('');
 const [priceOnRequest,setPriceOnRequest]=useState(!hasVehiclePrice(initial.price));
 const selected=equipmentList(v as Vehicle);
 const suggestions=suggestedEquipment(v.make||'',v.model||'',v.year||0,v.trim||'');
 const put=(key:keyof Vehicle,value:unknown)=>setV(old=>({...old,[key]:value}));
 const toggle=(item:string)=>put('equipment',toggleEquipment(selected,item));
 const customSelected=selected.filter(item=>!Object.values(equipmentGroups).some(items=>items.includes(item)));
 const primary=editorPrimaryAction(v,initial,demoMode);
 const number=(k:keyof Vehicle,l:string,min=0,max=2000000,required=false,list?:string)=><label>{l}<input type="number" min={min} max={max} step={k==='price'||k==='financeAnnual'||k==='leaseMonthly'||k==='leaseDown'?'.01':'1'} required={required} value={v[k]==null?'':String(v[k])} list={list} onChange={e=>put(k,e.target.value===''?undefined:+e.target.value)}/></label>;
 const select=(k:keyof Vehicle,l:string,opts:readonly string[],required=false)=><label>{l}<select value={String(v[k]||'')} required={required} onChange={e=>put(k,e.target.value)}><option value="">Bitte auswählen</option>{Array.from(new Set([...opts,...(v[k]?[String(v[k])]:[])])).map(x=><option key={x}>{x}</option>)}</select></label>;
 const modelOptions=Array.from(new Set([...(modelsByMake[v.make||'']||[]),...(v.model?[v.model]:[])]));
 const trim=Array.from(new Set([...trimOptions(v.make||''),...(v.trim?[v.trim]:[])]));
 const templates=['Gepflegtes Fahrzeug. Besichtigung und Probefahrt nach Terminvereinbarung.','Fahrzeug aus unserem Bestand. Gerne beantworten wir Fragen zur Historie und Ausstattung.','Ihr bisheriges Fahrzeug kann nach individueller Bewertung in Zahlung genommen werden.'];
 function next(e:FormEvent<HTMLFormElement>){e.preventDefault();if(busy||checkingPhotos)return;setError('');if(step<3)setStep(step+1);else void save(primary.status)}
 async function save(status:VehicleStatus){
  if(busy||checkingPhotos)return;
  setError('');
  if(!priceOnRequest&&!hasVehiclePrice(v.price)){setError('Bitte geben Sie einen Verkaufspreis größer als 0 ein oder wählen Sie „Preis auf Anfrage“.');setStep(3);return}
  let submission;
  try{submission=photoSubmission(entries,!demoMode&&initial.photoPaths!==undefined)}catch(e){setError((e as Error).message);setStep(2);return}
  const candidate={...v,photos:submission.photos,photoPaths:submission.photoPaths,price:priceOnRequest?0:v.price,status};
  const issue=vehicleSaveIssue(candidate);
  if(issue){setError(issue.message);setStep(issue.step);return}
  await onSave(candidate,submission.files,submission.order);
 }
 return <form className="admin-editor vehicle-editor" onSubmit={next}>
  <div className="editor-heading"><div><h2>{initial._id?'Fahrzeug bearbeiten':'Fahrzeug anlegen'}</h2><p>{v.make} {v.model||'– Modell auswählen'} · {statusLabels[v.status||'draft']}</p></div><button type="button" className="admin-action" disabled={busy||checkingPhotos} onClick={onCancel}><X size={18}/> Schließen</button></div>
  <div className="editor-steps">{steps.map((s,i)=>{const Icon=[Car,ClipboardText,Camera,Coins][i];return <button key={s} type="button" className={step===i?'current':''} aria-current={step===i?'step':undefined} disabled={busy||checkingPhotos} onClick={()=>{setStep(i);setError('')}}><Icon size={20}/><span>{i+1}. {s}</span></button>})}</div>
  {error&&<p role="alert" className="error">{error}</p>}
  {step===0&&<div className="editor-section"><h3>Fahrzeug identifizieren</h3><div className="editor-fields">
   <label>Marke *<select value={v.make||''} required onChange={e=>{setV(old=>({...old,make:e.target.value,model:'',trim:''}));setCustomModel(false);setCustomTrim(false)}}>{Array.from(new Set([...makes,v.make||''])).filter(Boolean).map(x=><option key={x}>{x}</option>)}</select></label>
   <label>Modell *{customModel||!modelOptions.length?<input required value={v.model||''} onChange={e=>put('model',e.target.value)} placeholder="Modell eingeben"/>:<select required value={v.model||''} onChange={e=>{if(e.target.value==='__custom'){setCustomModel(true);put('model','')}else put('model',e.target.value)}}><option value="">Modell auswählen</option>{modelOptions.map(x=><option key={x}>{x}</option>)}<option value="__custom">Anderes Modell eingeben …</option></select>}</label>
   <label>Baujahr *<select value={v.year} onChange={e=>put('year',+e.target.value)}>{Array.from(new Set([...years,v.year||2020])).map(y=><option key={y}>{y}</option>)}</select></label>
   <label>Ausstattungslinie{customTrim?<input value={v.trim||''} maxLength={180} onChange={e=>put('trim',e.target.value)} placeholder="Ausstattungslinie eingeben"/>:<select value={v.trim||''} onChange={e=>{if(e.target.value==='__custom'){setCustomTrim(true);put('trim','')}else put('trim',e.target.value)}}><option value="">Bitte auswählen</option>{trim.map(x=><option key={x}>{x}</option>)}<option value="__custom">Andere Ausstattungslinie …</option></select>}</label>
   <RegistrationMonth value={v.registration||''} onChange={value=>put('registration',value)}/>
   {number('mileage','Kilometerstand *',0,2000000,true,'mileage-choices')}<datalist id="mileage-choices">{[0,10000,25000,50000,75000,100000,125000,150000,200000,250000].map(n=><option key={n} value={n}/>)}</datalist>
   {select('fuel','Kraftstoff *',fuels,true)}{select('transmission','Getriebe *',gears,true)}{select('body','Karosserie *',bodies,true)}{number('power','Leistung (PS) *',0,3000,true,'power-choices')}<datalist id="power-choices">{[60,75,90,100,110,116,122,130,136,140,150,184,190,204,245,286,300,340,400].map(n=><option value={n} key={n}/>)}</datalist>
   {select('color','Außenfarbe',colors)}{select('drive','Antrieb',['Frontantrieb','Heckantrieb','Allradantrieb'])}{select('emissionClass','Schadstoffklasse',emissionClasses)}{select('vehicleCondition','Zustand',['Gebrauchtwagen','Neuwagen','Jahreswagen','Unfallfrei lt. Prüfung','Unfallfahrzeug','Reparaturbedürftig'])}
   {([['doors','Türen',1,10],['seats','Sitzplätze',1,30],['owners','Vorbesitzer',0,100]] as const).map(([k,l,min,max])=><label key={k}>{l}<select value={v[k]??''} onChange={e=>put(k,e.target.value===''?undefined:+e.target.value)}><option value="">Nicht angegeben</option>{Array.from(new Set([...Array.from({length:Math.min(max-min+1,12)},(_,i)=>min+i),...(v[k]!=null?[v[k]]:[])])).map(n=><option key={n} value={n}>{n}</option>)}</select></label>)}
   <label>Fahrzeugnummer<input value={v.stockNumber||''} maxLength={80} onChange={e=>put('stockNumber',e.target.value)}/></label>
  </div></div>}
  {step===1&&<div className="editor-section"><h3>Ausstattung</h3><p className="admin-helper">Merkmale anklicken, um sie auszuwählen oder abzuwählen. Gelb = ausgewählt. Bitte nur vorhandene Ausstattung angeben; Vorschläge sind unverbindlich.</p>
   <div className="suggestion-panel"><div><strong>{v.make} {v.model} {v.trim||''}</strong><p>{suggestions.length? suggestions.length+' mögliche Merkmale':'Bitte Modell auswählen. Die Ausstattungslinie ist optional.'}</p></div><button type="button" className="admin-action" disabled={!suggestions.length} onClick={()=>{put('equipment',Array.from(new Set([...selected,...suggestions])).join('\n'))}}>Vorschläge übernehmen <Plus size={16}/></button></div>
   <p className="equipment-count">{selected.length} Merkmale ausgewählt</p>
   {Object.entries(equipmentGroups).map(([group,items])=><details className="equipment-group" key={group} open={group==='Sicherheit & Assistenz'}><summary>{group} <span>{items.filter(i=>selected.includes(i)).length}/{items.length}</span></summary><div className="equipment-options">{items.map(item=><button type="button" className="equipment-option" key={item} aria-pressed={selected.includes(item)} aria-label={item} onClick={()=>toggle(item)}><span>{item}</span></button>)}</div></details>)}
   <div className="custom-equipment"><input aria-label="Eigenes Ausstattungsmerkmal" placeholder="Eigenes Merkmal hinzufügen" value={newEquip} onChange={e=>setNewEquip(e.target.value)} maxLength={120}/><button type="button" className="admin-action" onClick={()=>{if(newEquip.trim()&&!selected.includes(newEquip.trim())){put('equipment',[...selected,newEquip.trim()].join('\n'));setNewEquip('')}}}><Plus size={18}/> Hinzufügen</button></div>
   {customSelected.length>0&&<div className="selected-equipment" aria-label="Eigene Merkmale">{customSelected.map(item=><button type="button" key={item} aria-label={item+" entfernen"} onClick={()=>toggle(item)}>{item}<X size={13}/></button>)}</div>}
   <h3>Beschreibung</h3><label>Textbausteine<select value={descriptionChoice} onChange={e=>{setDescriptionChoice('');if(e.target.value)put('description',[(v.description||'').trim(),e.target.value].filter(Boolean).join('\n\n'))}}><option value="">Textbaustein hinzufügen …</option>{templates.map(t=><option key={t} value={t}>{t}</option>)}</select></label>
   <label>Individuelle Fahrzeugbeschreibung<textarea rows={8} maxLength={10000} placeholder="Zustand, Wartung, Besonderheiten, bekannte Schäden …" value={v.description||''} onChange={e=>put('description',e.target.value)}/></label>
  </div>}
  {step===2&&<div className="editor-section"><h3>Fahrzeugfotos</h3><p className="admin-helper">Das erste Foto wird als Titelbild verwendet. Nur echte Fotos dieses Fahrzeugs hochladen. Ohne Fotos wird automatisch das AMZ-Platzhalterbild angezeigt. Sie können das Fahrzeug auch ohne Fotos veröffentlichen.</p><VehiclePhotoManager entries={entries} onChange={setEntries} disabled={busy} checking={checkingPhotos} onBusyChange={setCheckingPhotos}/><p className="admin-helper">PDF-Exposé wird automatisch aus Fahrzeugdaten und Fotos erstellt. Personenbezogene Dokumente nicht als Fahrzeugfotos veröffentlichen.</p></div>}
  {step===3&&<div className="editor-section"><h3>Verkauf & Konditionen</h3><div className="editor-fields"><label>Preisangabe<select value={priceOnRequest?'on-request':'fixed'} onChange={e=>{setPriceOnRequest(e.target.value==='on-request');setError('')}}><option value="on-request">{PRICE_ON_REQUEST}</option><option value="fixed">Verkaufspreis festlegen</option></select></label>{!priceOnRequest&&<label>Verkaufspreis (€) *<input type="number" min="0.01" max="10000000" step="0.01" required value={v.price||''} onChange={e=>put('price',e.target.value===''?undefined:+e.target.value)}/></label>}{!priceOnRequest&&<label>Preis-/MwSt.-Hinweis<input maxLength={160} value={v.taxLabel||''} placeholder="Nur bestätigte Angaben" onChange={e=>put('taxLabel',e.target.value)}/></label>}<label>Verkaufsstatus<select value={v.status||'draft'} onChange={e=>put('status',e.target.value)}>{Object.entries(statusLabels).map(([id,name])=><option key={id} value={id}>{name}</option>)}</select></label>{!priceOnRequest&&<label>Finanzierungsoption<select value={v.financeMode||'finance'} onChange={e=>put('financeMode',e.target.value)}><option value="none">Nur Kaufpreis</option><option value="finance">Finanzierungsrechner</option><option value="leasing">Leasing</option><option value="both">Finanzierung & Leasing</option></select></label>}</div>
   {priceOnRequest&&<p className="admin-helper">Das Fahrzeug kann ohne Verkaufspreis veröffentlicht werden. Im Fahrzeugbestand erscheint „Preis auf Anfrage“. Finanzierungs- und Leasingkonditionen werden erst bei festgelegtem Preis angezeigt.</p>}
   {!priceOnRequest&&(v.financeMode==='finance'||v.financeMode==='both'||!v.financeMode)&&<><h3>Voreinstellungen Finanzierungsrechner</h3><div className="editor-fields">{number('financeAnnual','Sollzins-Annahme (% p. a.)',0,30)}{number('financeMonths','Laufzeit (Monate)',12,120)}{number('financeDownPct','Anzahlung (%)',0,90)}{number('financeBalloonPct','Schlussrate (%)',0,50)}</div></>}
   {!priceOnRequest&&(v.financeMode==='leasing'||v.financeMode==='both')&&<><h3>Leasing-Orientierungswerte</h3><div className="editor-fields">{number('leaseMonthly','Monatsrate (€)',0,1000000)}{number('leaseDown','Sonderzahlung (€)',0,10000000)}{number('leaseMonths','Laufzeit (Monate)',12,120)}{number('leaseKmYear','Kilometer pro Jahr',0,200000)}</div></>}
   {!priceOnRequest&&<><label>Hinweise zu Finanzierung / Leasing<textarea rows={3} maxLength={1000} value={v.financeNote||''} onChange={e=>put('financeNote',e.target.value)}/></label><p className="admin-helper">Nur individuelle, bestätigte Konditionen eingeben. Die Website kennzeichnet Berechnungen als unverbindliche Orientierung.</p></>}
   {!demoMode&&<label>Art des Eintrags<select value={v.demo?'preview':'real'} onChange={e=>put('demo',e.target.value==='preview')}><option value="real">Tatsächliches Verkaufsangebot</option><option value="preview">Nur Katalogvorschau – kein Verkaufsangebot</option></select></label>}
  </div>}
  <div className="editor-footer">
    {saveError&&<p role="alert" className="editor-save-error">{saveError}</p>}
    <div className="editor-footer-nav"><button type="button" className="admin-action" disabled={busy||checkingPhotos} onClick={()=>step>0?setStep(step-1):onCancel()}><ArrowLeft size={17}/> {step>0?'Zurück':'Abbrechen'}</button>{step<3&&<button type="submit" className="admin-action" disabled={busy||checkingPhotos}>Weiter <ArrowRight size={17}/></button>}</div>
    <div className="editor-footer-actions">{(v.status==='draft'||initial.status==='draft'||!initial._id)&&<button type="button" className="admin-action" disabled={busy||checkingPhotos} onClick={()=>void save('draft')}>Entwurf speichern</button>}<button type="button" className="button gold-button" disabled={busy||checkingPhotos} onClick={()=>void save(primary.status)}>{busy?'Speichern …':primary.label} <Check size={18}/></button></div>
  </div>
 </form>;
}
