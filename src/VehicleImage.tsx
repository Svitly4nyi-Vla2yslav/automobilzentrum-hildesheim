import {useState} from 'react';
import {VEHICLE_PLACEHOLDER,VEHICLE_PLACEHOLDER_ALT,vehiclePhotoSource,vehiclePhotoSources} from './vehiclePhoto';
import type {Vehicle} from './types';

export function VehiclePhoto({photos,alt,loading='lazy'}:{
 photos:readonly string[]|null|undefined;alt:string;loading?:'lazy'|'eager';
}){
 const [failed,setFailed]=useState<ReadonlySet<string>>(()=>new Set<string>());
 const source=vehiclePhotoSource(photos,failed);
 const fallback=source===VEHICLE_PLACEHOLDER;
 return <img src={source} alt={fallback?VEHICLE_PLACEHOLDER_ALT:alt} loading={loading}
  data-vehicle-placeholder={fallback?'true':undefined}
  onError={()=>{if(!fallback)setFailed(previous=>new Set([...previous,source]))}}/>;
}

export default function VehicleImage({vehicle,photo,className=''}:{vehicle:Vehicle;photo?:number;className?:string}){
 const photos=vehiclePhotoSources(vehicle.photos);
 return <div className={className||'car-picture'}><VehiclePhoto photos={photo===undefined?photos:photos.slice(photo,photo+1)} alt={vehicle.make+' '+vehicle.model}/></div>;
}
