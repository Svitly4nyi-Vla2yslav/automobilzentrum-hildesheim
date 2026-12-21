export type Vehicle = { _id:string; make:string; model:string; year:number; mileage:number; fuel:string; transmission:string; price:number; power:number; color:string; body:string; description:string; photos:string[]; status:'available'|'reserved'|'sold'|'draft' };
export type Inquiry = { _id:string; kind:string; name:string; email:string; phone?:string; data:Record<string,string>; status:string; createdAt:string; photos:string[] };
export const makes=['Audi','BMW','Mercedes-Benz','Volkswagen','Škoda','SEAT','Ford','Opel','Toyota','Hyundai','Kia','Volvo','Porsche','Renault','Peugeot','Fiat','Mazda','Nissan','Sonstige'];
export const fuels=['Benzin','Diesel','Hybrid','Elektro','Sonstige'];
export const gears=['Automatik','Schaltgetriebe'];
export const bodies=['Limousine','Kombi','SUV','Kleinwagen','Coupé','Cabrio','Van','Transporter'];
export const money=(n:number)=>new Intl.NumberFormat('de-DE',{style:'currency',currency:'EUR',maximumFractionDigits:0}).format(n);
export async function api<T>(url:string, init?:RequestInit):Promise<T>{const r=await fetch('/api'+url,{...init,credentials:'same-origin'});if(!r.ok){const error=await r.json().catch(()=>({error:'Server nicht erreichbar'}));throw Error(error.error||'Anfrage fehlgeschlagen');}return r.json();}
