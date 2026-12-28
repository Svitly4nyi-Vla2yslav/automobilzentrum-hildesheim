import type {Inquiry} from './types';
export const inquiryKindLabels:Record<string,string>={ankauf:'Ankauf',suchauftrag:'Suchauftrag',kontakt:'Kontakt / Kauf'};
export const inquiryStatusLabels:Record<string,string>={new:'Neu',processing:'In Bearbeitung',closed:'Abgeschlossen'};
const labels:Record<string,string>={make:'Marke',model:'Modell',year:'Baujahr / Erstzulassung',mileage:'Kilometerstand',fuel:'Kraftstoff',transmission:'Getriebe',message:'Nachricht',budget:'Budget (€)',price:'Preis (€)',condition:'Zustand',subject:'Anliegen',topic:'Anliegen',firstName:'Vorname',lastName:'Nachname',vehicle:'Fahrzeug',date:'Wunschtermin',desiredPrice:'Wunschpreis (€)'};
export const inquiryDetails=(i:Inquiry)=>Object.entries(i.data||{}).filter(([k,v])=>!['name','email','phone'].includes(k)&&v.trim()).map(([k,v])=>[labels[k]||k,v] as const);
export function inquiryDate(value:string){
 const d=new Date(value);
 return Number.isNaN(d.getTime())?'Nicht angegeben':d.toLocaleString('de-DE',{dateStyle:'medium',timeStyle:'short',timeZone:'Europe/Berlin'});
}
