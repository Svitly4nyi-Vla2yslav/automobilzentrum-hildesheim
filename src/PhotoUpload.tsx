import {useEffect,useRef,useState} from 'react';
import {Camera,X,UploadSimple} from '@phosphor-icons/react';
import {validatePhotos,assertImageBytes,MAX_PHOTOS} from './imageFiles';
function Thumb({file}:{file:File}){
  const [url,setUrl]=useState('');
  useEffect(()=>{const u=URL.createObjectURL(file);setUrl(u);return()=>URL.revokeObjectURL(u)},[file]);
  return url?<img src={url} alt={file.name}/>:null;
}
export default function PhotoUpload({files,onChange,existing=0,maxPhotos=MAX_PHOTOS,label='Fahrzeugfotos hinzufügen (optional)'}:{files:File[];onChange:(files:File[])=>void;existing?:number;maxPhotos?:number;label?:string}){
 const [error,setError]=useState(''),[dragging,setDragging]=useState(false),[busy,setBusy]=useState(false);
 const input=useRef<HTMLInputElement>(null),blocked=busy||files.length+existing>=maxPhotos;
 async function add(incoming:File[]){
  if(!incoming.length)return;
  setBusy(true);setError('');try{const merged=[...files,...incoming];validatePhotos(merged,existing,maxPhotos);await Promise.all(incoming.map(assertImageBytes));onChange(merged)}catch(e){setError((e as Error).message)}finally{setBusy(false)}
 }
 return <div className="photo-upload">
  <div className={'upload styled-uploader '+(dragging?'drag-active':'')} onDragOver={e=>{e.preventDefault();if(!blocked)setDragging(true)}} onDragLeave={()=>setDragging(false)} onDrop={e=>{e.preventDefault();setDragging(false);if(!blocked)void add(Array.from(e.dataTransfer.files))}}>
   <Camera size={30}/><strong>{label}</strong><span>JPG, PNG, WebP, AVIF · bis zu {maxPhotos} Fotos · je max. 5 MB</span>
   <input ref={input} className="visually-hidden-upload" aria-label="Fahrzeugfotos auswählen" type="file" multiple accept="image/jpeg,image/png,image/webp,image/avif,.avif" disabled={blocked} onChange={e=>{const incoming=Array.from(e.target.files||[]);e.target.value='';void add(incoming)}}/>
   <button type="button" className="upload-choose" onClick={()=>input.current?.click()} disabled={blocked}><UploadSimple size={19}/>{busy?'Fotos werden geprüft …':'Fotos auswählen'}</button>
   <small>oder hierher ziehen</small>
  </div>
  {error&&<p role="alert" className="error">{error}</p>}
  {files.length>0&&<div className="photo-previews">{files.map((file,i)=><div key={file.name+i}><Thumb file={file}/><button type="button" aria-label={'Foto '+(i+1)+' entfernen'} onClick={()=>{onChange(files.filter((_,n)=>n!==i));setError('')}}><X size={15}/></button><small>{file.name}</small></div>)}</div>}
  <small>{files.length+existing} / {maxPhotos} Fotos</small>
 </div>;
}
