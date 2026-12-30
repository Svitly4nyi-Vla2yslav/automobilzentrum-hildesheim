import {useState,useRef,type Dispatch,type SetStateAction} from 'react';
import {ArrowLeft,ArrowRight,ArrowsOutCardinal,Star,Trash} from '@phosphor-icons/react';
import PhotoUpload,{PhotoThumb} from './PhotoUpload';
import {VehiclePhoto} from './VehicleImage';
import {MAX_VEHICLE_PHOTOS} from './imageFiles';
import {movePhoto,type VehiclePhotoEntry} from './vehiclePhotoOrder.js';

type Props={entries:VehiclePhotoEntry[];onChange:Dispatch<SetStateAction<VehiclePhotoEntry[]>>;disabled:boolean;checking:boolean;onBusyChange:(busy:boolean)=>void};
export default function VehiclePhotoManager({entries,onChange,disabled,checking,onBusyChange}:Props){
 const [target,setTarget]=useState<string|null>(null),[dragging,setDragging]=useState<string|null>(null),[announcement,setAnnouncement]=useState('');
 const source=useRef<string|null>(null);
 const locked=disabled||checking;
 const pending=entries.filter(e=>e.kind==='new').map(e=>e.file);
 const existing=entries.length-pending.length;
 function move(id:string,position:number){
  if(locked)return;
  onChange(old=>movePhoto(old,old.findIndex(e=>e.id===id),position));
  setAnnouncement('Foto auf Position '+(position+1)+(position===0?' – Titelbild.':'.'));
 }
 function resetDrag(){source.current=null;setTarget(null);setDragging(null)}
 return <>
  {entries.length>0&&<>
   <p className="admin-helper photo-order-instructions"><ArrowsOutCardinal size={18} aria-hidden="true"/> Reihenfolge per Drag &amp; Drop oder mit den Pfeilen ändern. Foto 1 ist das Titelbild.</p>
   <div className="vehicle-photo-order-grid" role="list" aria-label="Fotoreihenfolge">
    {entries.map((entry,i)=><div key={entry.id} role="listitem" className={'vehicle-photo-order-card'+(i===0?' is-cover':'')+(target===entry.id?' is-drop-target':'')+(dragging===entry.id?' is-dragging':'')}
      onDragOver={e=>{if(locked||!source.current||source.current===entry.id)return;e.preventDefault();e.dataTransfer.dropEffect='move';setTarget(entry.id)}}
      onDrop={e=>{if(!source.current)return;e.preventDefault();if(!locked)move(source.current,i);resetDrag()}}>
     <div className="vehicle-photo-order-image">
      {entry.kind==='new'?<PhotoThumb file={entry.file}/>:<VehiclePhoto photos={[entry.url]} alt={'Fahrzeugfoto '+(i+1)}/>}
      <span className="vehicle-photo-order-number">{i+1}</span>
      {i===0&&<span className="vehicle-photo-cover-label"><Star weight="fill" size={14} aria-hidden="true"/> Titelbild</span>}
      <button type="button" className="vehicle-photo-drag" disabled={locked||entries.length<2} draggable={!locked&&entries.length>1}
       aria-label={'Foto '+(i+1)+' ziehen'} title="Foto ziehen"
       onDragStart={e=>{if(locked){e.preventDefault();return}source.current=entry.id;setDragging(entry.id);e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('application/x-amz-vehicle-photo',entry.id);const card=e.currentTarget.closest('.vehicle-photo-order-card');if(card)e.dataTransfer.setDragImage(card,32,32)}}
       onDragEnd={resetDrag}><ArrowsOutCardinal size={19}/></button>
     </div>
     <div className="vehicle-photo-order-meta"><span title={entry.kind==='new'?entry.file.name:undefined}>{entry.kind==='new'?entry.file.name:'Gespeichertes Foto'}</span>{entry.kind==='new'&&<small>Neu</small>}</div>
     <div className="vehicle-photo-order-tools">
      <button type="button" className="admin-action" aria-label={'Foto '+(i+1)+' nach vorne'} title="Nach vorne" disabled={locked||i===0} onClick={()=>move(entry.id,i-1)}><ArrowLeft size={17}/></button>
      <button type="button" className="admin-action" aria-label={'Foto '+(i+1)+' nach hinten'} title="Nach hinten" disabled={locked||i===entries.length-1} onClick={()=>move(entry.id,i+1)}><ArrowRight size={17}/></button>
      <button type="button" className="admin-action cover-choice" aria-label={'Foto '+(i+1)+' als Titelbild'} disabled={locked||i===0} onClick={()=>move(entry.id,0)}><Star size={16}/> <span>Als Titelbild</span></button>
      <button type="button" className="admin-action danger" aria-label={'Foto '+(i+1)+' entfernen'} title="Entfernen" disabled={locked} onClick={()=>{onChange(old=>old.filter(e=>e.id!==entry.id));setAnnouncement('Foto '+(i+1)+' entfernt.')}}><Trash size={17}/></button>
     </div>
    </div>)}
   </div>
   <p className="photo-order-sr" role="status" aria-live="polite">{announcement}</p>
  </>}
  <PhotoUpload maxPhotos={MAX_VEHICLE_PHOTOS} files={pending} existing={existing} label="Fahrzeugbilder hochladen" showPreviews={false} disabled={disabled}
   onBusyChange={onBusyChange} onAdd={files=>{const added:VehiclePhotoEntry[]=files.map(file=>({id:crypto.randomUUID(),kind:'new',file}));onChange(old=>[...old,...added])}}/>
 </>;
}
