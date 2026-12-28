import type {Inquiry} from './types';
export const inquiryKindLabels:Record<string,string>={ankauf:'Ankauf',suchauftrag:'Suchauftrag',kontakt:'Kontakt / Kauf'};
export type InquiryStatus='new'|'processing'|'closed';
// 'processing' is the existing persisted status for a read/acknowledged inquiry.
export const inquiryStatusLabels:Record<InquiryStatus,string>={new:'Neu',processing:'Gelesen / in Bearbeitung',closed:'Abgeschlossen'};
export const inquiryStatusLabel=(status:string)=>inquiryStatusLabels[status as InquiryStatus]||status;
export function newInquiries<T extends {status:string}>(rows:readonly T[]){return rows.filter(i=>i.status==='new')}
export function filterInquiries<T extends {status:string;kind:string}>(rows:readonly T[],filter:string){return rows.filter(i=>filter==='all'||i.kind===filter||i.status===filter)}
export function updateInquiryStatus<T extends {_id:string;status:string}>(rows:readonly T[],id:string,status:InquiryStatus){return rows.map(i=>i._id===id?{...i,status}:i)}

const labels:Record<string,string>={make:'Marke',model:'Modell',year:'Baujahr / Erstzulassung',mileage:'Kilometerstand',fuel:'Kraftstoff',transmission:'Getriebe',message:'Nachricht',budget:'Budget (€)',price:'Preis (€)',condition:'Zustand',subject:'Anliegen',topic:'Anliegen',firstName:'Vorname',lastName:'Nachname',vehicle:'Fahrzeug',date:'Wunschtermin',desiredPrice:'Wunschpreis (€)'};
export const inquiryDetails=(i:Inquiry)=>Object.entries(i.data||{}).filter(([k,v])=>!['name','email','phone'].includes(k)&&v.trim()).map(([k,v])=>[labels[k]||k,v] as const);
export function inquiryDate(value:string){
 const d=new Date(value);
 return Number.isNaN(d.getTime())?'Nicht angegeben':d.toLocaleString('de-DE',{dateStyle:'medium',timeStyle:'short',timeZone:'Europe/Berlin'});
}
