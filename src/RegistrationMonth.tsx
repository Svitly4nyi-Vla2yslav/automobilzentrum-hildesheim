import {useState} from 'react';
import {germanMonths,joinRegistration,splitRegistration,registrationYears} from './registrationDate';

// Native month pickers follow the device language, even with lang="de".
// Explicit German labels guarantee the same choices on every device.
export default function RegistrationMonth({value,onChange}:{value:string;onChange:(value:string)=>void}){
 const [selection,setSelection]=useState(()=>splitRegistration(value));
 function update(part:'month'|'year',next:string){
  const updated={...selection,[part]:next};
  setSelection(updated);onChange(joinRegistration(updated));
 }
 return <fieldset className="registration-month" lang="de">
  <legend>Erstzulassung (Monat / Jahr)</legend>
  <div className="registration-month-fields">
   <select aria-label="Erstzulassung – Monat" value={selection.month} onChange={e=>update('month',e.target.value)}><option value="">Monat</option>{germanMonths.map((name,i)=><option key={name} value={String(i+1).padStart(2,'0')}>{name}</option>)}</select>
   <select aria-label="Erstzulassung – Jahr" value={selection.year} onChange={e=>update('year',e.target.value)}><option value="">Jahr</option>{registrationYears(new Date().getFullYear(),selection.year).map(year=><option key={year} value={year}>{year}</option>)}</select>
  </div>
 </fieldset>;
}
