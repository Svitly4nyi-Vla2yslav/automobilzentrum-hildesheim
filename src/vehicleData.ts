import {money,type Vehicle} from './types';
import {newestVehicleActivity} from './vehicleActivity';
export const vehicleName=(v:Vehicle)=>v.make+' '+v.model;
export const registration=(v:Vehicle)=>v.registration&&/^\d{4}-\d{2}$/.test(v.registration)?v.registration.slice(5)+'/'+v.registration.slice(0,4):String(v.year);
export const km=(n:number)=>n.toLocaleString('de-DE')+' km';
export const power=(v:Vehicle)=>v.power?Math.round(v.power*.735499)+' kW / '+v.power+' PS':'Nicht angegeben';
export const vehicleFacts=(v:Vehicle):[string,string][]=>[
 ['Erstzulassung',registration(v)],['Kilometerstand',km(v.mileage)],['Leistung',power(v)],
 ['Getriebe',v.transmission],['Kraftstoff',v.fuel],['Karosserie',v.body],['Farbe',v.color],
 ['Türen',v.doors!=null?String(v.doors):''],['Sitzplätze',v.seats!=null?String(v.seats):''],
 ['Vorbesitzer',v.owners!=null?String(v.owners):''],['Schadstoffklasse',v.emissionClass||''],['Antrieb',v.drive||''],['Zustand',v.vehicleCondition||''],['Fahrzeug-Nr.',v.stockNumber||'']
].filter(([,value])=>Boolean(value)) as [string,string][];
export const equipmentList=(v:Vehicle)=>Array.from(new Set((v.equipment||'').split(/\r?\n/).map(x=>x.trim()).filter(Boolean)));
export const newest=(vehicles:Vehicle[])=>newestVehicleActivity(vehicles);
export const visibleStock=(vehicles:Vehicle[])=>{
  const real=vehicles.filter(v=>!v.demo);
  return newest(real.length?real:vehicles);
};
export const currencyCents=(n:number)=>n.toLocaleString('de-DE',{style:'currency',currency:'EUR',minimumFractionDigits:2,maximumFractionDigits:2});
export function financing(price:number,down:number,balloon:number,months:number,annual:number){
 const principal=Math.max(0,price-down),last=Math.max(0,Math.min(balloon,principal)),rate=annual/1200;
 const payment=rate===0?(principal-last)/months:(principal-last/Math.pow(1+rate,months))*rate/(1-Math.pow(1+rate,-months));
 const total=down+last+payment*months;
 return {principal,last,payment,total,interest:Math.max(0,total-price)};
}
export {money};
