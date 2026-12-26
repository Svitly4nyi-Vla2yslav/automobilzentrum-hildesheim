import {useEffect,useState} from 'react';
import {Camera,X} from '@phosphor-icons/react';
import {validatePhotos,MAX_PHOTOS} from './imageFiles';
function Thumb({file}:{file:File}){
  const [url,setUrl]=useState('');
  useEffect(()=>{const u=URL.createObjectURL(file);setUrl(u);return()=>URL.revokeObjectURL(u)},[file]);
  return url?<img src={url} alt={file.name}/>:null;
}
export default function PhotoUpload({files,onChange,existing=0,label='Fahrzeugfotos hinzufügen (optional)'}:{files:File[];onChange:(files:File[])=>void;existing?:number;label?:string}){
 const [error,setError]=useState('');
 return <div className="photo-upload">
  <label className="upload"><Camera size={28}/><strong>{label}</strong><span>JPG, PNG, WebP · bis zu 8 Fotos · je max. 5 MB</span>
   <input type="file" multiple accept="image/jpeg,image/png,image/webp" disabled={files.length+existing>=MAX_PHOTOS} onChange={e=>{
    const incoming=Array.from(e.target.files||[]);e.target.value='';
    try{const merged=[...files,...incoming];validatePhotos(merged,existing);onChange(merged);setError('')}catch(e){setError((e as Error).message)}
   }}/>
  </label>
  {error&&<p role="alert" className="error">{error}</p>}
  {files.length>0&&<div className="photo-previews">{files.map((file,i)=><div key={file.name+i}><Thumb file={file}/><button type="button" aria-label={'Foto '+(i+1)+' entfernen'} onClick={()=>{onChange(files.filter((_,n)=>n!==i));setError('')}}><X size={15}/></button><small>{file.name}</small></div>)}</div>}
  <small>{files.length+existing} / {MAX_PHOTOS} Fotos</small>
 </div>;
}
