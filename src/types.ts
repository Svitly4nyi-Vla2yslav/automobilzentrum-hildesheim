import {firebaseEnabled,firebaseRequested,expressOnly} from './firebaseConfig';
import {demoVehicles} from './demoVehicles';
export type Vehicle = { _id:string; make:string; model:string; year:number; mileage:number; fuel:string; transmission:string; price:number; power:number; color:string; body:string; description:string; registration?:string; trim?:string; equipment?:string; doors?:number; seats?:number; owners?:number; stockNumber?:string; emissionClass?:string; drive?:string; vehicleCondition?:string; taxLabel?:string; financeMode?:'none'|'finance'|'leasing'|'both'; financeAnnual?:number; financeMonths?:number; financeDownPct?:number; financeBalloonPct?:number; leaseMonthly?:number; leaseMonths?:number; leaseDown?:number; leaseKmYear?:number; financeNote?:string; photos:string[]; photoPaths?:string[]; demo?:boolean; createdAt?:string; status:'available'|'reserved'|'sold'|'draft' };
export type Inquiry = { _id:string; kind:string; name:string; email:string; phone?:string; data:Record<string,string>; status:string; createdAt:string; photos:string[] };
export const makes=['Audi','BMW','Mercedes-Benz','Volkswagen','Škoda','SEAT','Ford','Opel','Toyota','Hyundai','Kia','Volvo','Porsche','Renault','Peugeot','Fiat','Mazda','Nissan','Sonstige'];
export const fuels=['Benzin','Diesel','Hybrid','Elektro','Sonstige'];
export const gears=['Automatik','Schaltgetriebe'];
export const bodies=['Limousine','Kombi','SUV','Kleinwagen','Coupé','Cabrio','Van','Transporter'];
export const money=(n:number)=>new Intl.NumberFormat('de-DE',{style:'currency',currency:'EUR',maximumFractionDigits:0}).format(n);
export {firebaseEnabled,firebaseRequested,expressOnly};
export async function api<T>(url:string, init?:RequestInit):Promise<T>{
  if(firebaseEnabled){
    const {firebaseApi}=await import('./firebaseApi');
    try{return await firebaseApi(url,init) as T}catch(e){
      const code=(e as {code?:string})?.code;
      if(code?.startsWith('auth/'))throw Error('Anmeldung fehlgeschlagen. Bitte prüfen Sie Ihre Angaben und Freigabe.');
      if(code==='permission-denied'||code==='storage/unauthorized')throw Error('Zugriff verweigert. Bitte prüfen Sie die Firebase-Freigaben.');
      throw e;
    }
  }
  if(firebaseRequested)throw Error('Firebase-Konfiguration unvollständig. Bitte wenden Sie sich an die Verwaltung.');
  try{
    const r=await fetch('/api'+url,{...init,credentials:'same-origin'});
    if(!r.ok)throw Error((await r.json().catch(()=>({error:'Server nicht erreichbar'}))).error||'Anfrage fehlgeschlagen');
    return await r.json();
  } catch(e){
    // Netlify previews without a configured backend show labelled examples only.
    // No inquiry, login, update or deletion is simulated or silently saved locally.
    if(!expressOnly&&(!init?.method||init.method==='GET')){
      if(url==='/vehicles')return demoVehicles as T;
      const example=demoVehicles.find(v=>url==='/vehicles/'+v._id);
      if(example)return example as T;
    }
    throw e instanceof SyntaxError?Error('Datenbank noch nicht verbunden. Bitte kontaktieren Sie uns telefonisch.'):e;
  }
}
export async function downloadInquiryPhoto(id:string,slot:string,index:number){
  if(firebaseEnabled){const {downloadFirebaseInquiryPhoto}=await import('./firebaseApi');return downloadFirebaseInquiryPhoto(id,slot)}
  window.open('/api/admin/inquiries/'+encodeURIComponent(id)+'/photos/'+index,'_blank','noopener,noreferrer');
}
