import {useState,useEffect} from 'react';
import {placeholderFor} from './demoVehicles';
import type {Vehicle} from './types';
export default function VehicleImage({vehicle,photo=0,className=''}:{vehicle:Vehicle;photo?:number;className?:string}){
 const source=vehicle.photos[photo];
 const [failed,setFailed]=useState(false);
 useEffect(()=>setFailed(false),[source]);
 const fallback=!source||failed;
 return <div className={className||'car-picture'}><img src={fallback?placeholderFor(vehicle.body):source} alt={fallback?'KI-Symbolbild – kein Originalfoto':vehicle.make+' '+vehicle.model} loading="lazy" onError={()=>setFailed(true)}/>{fallback&&<span className="vehicle-image-label">KI-Symbolbild · kein Originalfoto</span>}</div>;
}
