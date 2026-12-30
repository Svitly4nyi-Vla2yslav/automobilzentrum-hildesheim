import {useEffect,useRef,useState} from 'react';
import {Camera,X,UploadSimple} from '@phosphor-icons/react';
import {validatePhotos,assertImageBytes,MAX_PHOTOS} from './imageFiles';
export function PhotoThumb({file}:{file:File}){
  const [url,setUrl]=useState('');
  useEffect(()=>{const u=URL.createObjectURL(file);setUrl(u);return()=>URL.revokeObjectURL(u)},[file]);
  return url?<img src={url} alt={file.name} draggable={false}/>:null;
}
export default function PhotoUpload({files,onChange,existing=0,maxPhotos=MAX_PHOTOS,label='Fahrzeugfotos hinzufügen (optional)',showPreviews=true,onAdd,onBusyChange,disabled=false}:{files:File[];onChange?:(files:File[])=>void;existing?:number;maxPhotos?:number;label?:string;showPreviews?:boolean;onAdd?:(files:File[])=>void;onBusyChange?:(busy:boolean)=>void;disabled?:boolean}){
 const [error,setError]=useState(''),[dragging,setDragging]=useState(false),[busy,setBusy]=useState(false);
 const input=useRef<HTMLInputElement>(null),checking=useRef(false),blocked=disabled||busy||files.length+existing>=maxPhotos;
 async function add(incoming:File[]){
  if(!incoming.length||blocked||checking.current)return;
  checking.current=true;setBusy(true);onBusyChange?.(true);setError('');try{const merged=[...files,...incoming];validatePhotos(merged,existing,maxPhotos);await Promise.all(incoming.map(assertImageBytes));if(onAdd)onAdd(incoming);else onChange?.(merged)}catch(e){setError((e as Error).message)}finally{checking.current=false;setBusy(false);onBusyChange?.(false)}
 }
 return <div className="photo-upload">
  <div className={'upload styled-uploader '+(dragging?'drag-active':'')} onDragOver={e=>{e.preventDefault();if(!blocked)setDragging(true)}} onDragLeave={()=>setDragging(false)} onDrop={e=>{e.preventDefault();setDragging(false);if(!blocked)void add(Array.from(e.dataTransfer.files))}}>
   <Camera size={30}/><strong>{label}</strong><span>JPG, PNG, WebP, AVIF · bis zu {maxPhotos} Fotos · je max. 5 MB</span>
   <input ref={input} className="visually-hidden-upload" aria-label="Fahrzeugfotos auswählen" type="file" multiple accept="image/jpeg,image/png,image/webp,image/avif,.avif" disabled={blocked} onChange={e=>{const incoming=Array.from(e.target.files||[]);e.target.value='';void add(incoming)}}/>
   <button type="button" className="upload-choose" onClick={()=>input.current?.click()} disabled={blocked}><UploadSimple size={19}/>{busy?'Fotos werden geprüft …':'Fotos auswählen'}</button>
   <small>oder hierher ziehen</small>
  </div>
  {error&&<p role="alert" className="error">{error}</p>}
  {showPreviews&&files.length>0&&<div className="photo-previews">{files.map((file,i)=><div key={file.name+i}><PhotoThumb file={file}/><button type="button" aria-label={'Foto '+(i+1)+' entfernen'} onClick={()=>{onChange?.(files.filter((_,n)=>n!==i));setError('')}}><X size={15}/></button><small>{file.name}</small></div>)}</div>}
  <small>{files.length+existing} / {maxPhotos} Fotos</small>
 </div>;
}
