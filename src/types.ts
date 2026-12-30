import {firebaseEnabled,firebaseRequested,expressOnly} from './firebaseConfig';
import {demoVehicles} from './demoVehicles';
import {normalizeDownloadedImage} from './imageFiles';
export type Vehicle = { _id:string; make:string; model:string; year:number; mileage:number; fuel:string; transmission:string; price:number; power:number; color:string; body:string; description:string; registration?:string; trim?:string; equipment?:string; doors?:number; seats?:number; owners?:number; stockNumber?:string; emissionClass?:string; drive?:string; vehicleCondition?:string; taxLabel?:string; financeMode?:'none'|'finance'|'leasing'|'both'; financeAnnual?:number; financeMonths?:number; financeDownPct?:number; financeBalloonPct?:number; leaseMonthly?:number; leaseMonths?:number; leaseDown?:number; leaseKmYear?:number; financeNote?:string; photos:string[]; photoPaths?:string[]; demo?:boolean; createdAt?:string; updatedAt?:string; status:'available'|'reserved'|'sold'|'draft' };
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
      if(code?.startsWith('auth/')){
        // Do not distinguish nonexistent accounts from incorrect credentials.
        const message:Record<string,string>={
          'auth/invalid-credential':'E-Mail-Adresse oder Passwort ist ungültig.',
          'auth/invalid-login-credentials':'E-Mail-Adresse oder Passwort ist ungültig.',
          'auth/wrong-password':'E-Mail-Adresse oder Passwort ist ungültig.',
          'auth/user-not-found':'E-Mail-Adresse oder Passwort ist ungültig.',
          'auth/invalid-email':'Bitte geben Sie eine gültige E-Mail-Adresse ein.',
          'auth/too-many-requests':'Zu viele Anfragen. Bitte versuchen Sie es später erneut.',
          'auth/quota-exceeded':'Das E-Mail-Limit ist erreicht. Bitte versuchen Sie es später erneut.',
          'auth/network-request-failed':'Firebase ist nicht erreichbar. Bitte prüfen Sie die Internetverbindung.',
          'auth/invalid-api-key':'Firebase-Konfiguration ungültig. Bitte wenden Sie sich an die Verwaltung.',
          'auth/api-key-not-valid':'Firebase-Konfiguration ungültig. Bitte wenden Sie sich an die Verwaltung.',
          'auth/app-not-authorized':'Firebase-Anwendung nicht autorisiert. Bitte wenden Sie sich an die Verwaltung.',
          'auth/unauthorized-domain':'Diese Website ist für Firebase nicht freigegeben. Bitte wenden Sie sich an die Verwaltung.',
          'auth/popup-blocked':'Das Anmeldefenster wurde blockiert. Erlauben Sie Pop-ups oder melden Sie sich mit E-Mail an.',
          'auth/popup-closed-by-user':'Google-Anmeldung abgebrochen. Bitte versuchen Sie es erneut.',
          'auth/cancelled-popup-request':'Google-Anmeldung abgebrochen. Bitte versuchen Sie es erneut.',
          'auth/account-exists-with-different-credential':'Für dieses Konto ist bereits eine andere Anmeldemethode hinterlegt. Bitte verwenden Sie E-Mail und Passwort.',
          'auth/operation-not-allowed':'Diese Anmeldemethode ist nicht aktiviert. Bitte wenden Sie sich an die Verwaltung.',
        };
        throw Error(message[code]||(url==='/password-reset'?'Der Link konnte nicht gesendet werden. Bitte versuchen Sie es später erneut.':'Anmeldung fehlgeschlagen. Bitte prüfen Sie Ihre Angaben und Freigabe.'));
      }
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
export async function readInquiryPhoto(id:string,slot:string,index:number){
  if(firebaseEnabled){const {readFirebaseInquiryPhoto}=await import('./firebaseApi');return readFirebaseInquiryPhoto(id,slot)}
  const response=await fetch('/api/admin/inquiries/'+encodeURIComponent(id)+'/photos/'+index,{credentials:'same-origin',cache:'no-store',signal:AbortSignal.timeout(20000)});
  if(!response.ok)throw Error('Foto konnte nicht geladen werden.');
  return normalizeDownloadedImage(await response.blob());
}
