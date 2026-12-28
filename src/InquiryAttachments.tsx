import {useEffect,useRef,useState} from 'react';
import {ArrowClockwise,DownloadSimple,Eye,FilePdf,X,ImageBroken} from '@phosphor-icons/react';
import {readInquiryPhoto,type Inquiry} from './types';
type Photo={url:string,extension:string}|{error:string}|null;
const errorText=(e:unknown)=>{
 const code=(e as {code?:string})?.code;
 if(code==='storage/unauthorized'||code==='permission-denied')return 'Keine Fotofreigabe. Bitte erneut anmelden.';
 if(code==='storage/object-not-found')return 'Datei nicht mehr vorhanden.';
 return 'Foto konnte nicht geladen werden.';
};
export default function InquiryAttachments({inquiry,demo}:{inquiry:Inquiry,demo:boolean}){
 const slotsKey=JSON.stringify(demo?[]:inquiry.photos||[]);
 const [photos,setPhotos]=useState<Photo[]>([]),[attempt,setAttempt]=useState(0),[selected,setSelected]=useState<number|null>(null),[exporting,setExporting]=useState(false),[pdfError,setPdfError]=useState('');
 const dialog=useRef<HTMLDialogElement>(null);
 const count=(demo?[]:inquiry.photos||[]).length;
 useEffect(()=>{
  let active=true;const urls:string[]=[];
  const slots=JSON.parse(slotsKey) as string[];
  setPhotos(slots.map(()=>null));setSelected(null);setPdfError('');
  dialog.current?.close();
  // Sequential requests limit peak memory and avoid hammering the private bucket.
  void (async()=>{
   for(let index=0;index<slots.length&&active;index++){
    try{
     const {blob,extension}=await readInquiryPhoto(inquiry._id,slots[index],index);
     if(!active)return;
     const url=URL.createObjectURL(blob);urls.push(url);
     setPhotos(old=>old.map((p,n)=>n===index?{url,extension}:p));
    }catch(e){if(active)setPhotos(old=>old.map((p,n)=>n===index?{error:errorText(e)}:p))}
   }
  })();
  return()=>{active=false;urls.forEach(url=>URL.revokeObjectURL(url))};
 },[inquiry._id,slotsKey,attempt]);
 const loading=photos.length!==count||photos.some(p=>p===null);
 const failed=photos.some(p=>p&&'error' in p);
 const shown=selected===null?null:photos[selected];
 function open(index:number){setSelected(index);dialog.current?.showModal()}
 async function exportPdf(){
  setExporting(true);setPdfError('');
  try{
   const {downloadInquiryPDF}=await import('./inquiryPdf');
   await downloadInquiryPDF(inquiry,photos.map(p=>p&&'url' in p?p.url:null),demo);
  }catch{setPdfError('PDF konnte nicht vollständig erstellt werden. Bitte erneut versuchen.')}
  finally{setExporting(false)}
 }
 return <section className="inquiry-attachments">
  <div className="inquiry-attachment-head"><h4>Fotos ({count})</h4>{failed&&<button type="button" className="admin-action" onClick={()=>setAttempt(n=>n+1)} disabled={loading||exporting}><ArrowClockwise size={16}/> Erneut laden</button>}</div>
  {count===0?<p className="inquiry-photo-empty">Keine Fotos angehängt.</p>:<div className="inquiry-photo-grid">{Array.from({length:count},(_,index)=>{
   const photo=photos[index];
   return <div key={index} className="inquiry-photo">
    {photo&&'url' in photo?<><button type="button" className="inquiry-thumbnail" aria-label={'Foto '+(index+1)+' ansehen'} onClick={()=>open(index)}><img src={photo.url} alt={'Anfragefoto '+(index+1)} onError={()=>setPhotos(old=>old.map((p,n)=>n===index?{error:'Bilddatei kann nicht angezeigt werden.'}:p))}/><span><Eye size={16}/></span></button><a className="admin-action inquiry-download" href={photo.url} download={'Anfrage-Foto-'+(index+1)+'.'+photo.extension} aria-label={'Foto '+(index+1)+' herunterladen'}><DownloadSimple size={16}/> Foto {index+1}</a></>:<div className="inquiry-photo-state" role="status">{photo&&'error' in photo?<><ImageBroken size={24}/><span>{photo.error}</span></>:<span>Foto {index+1} wird geladen …</span>}</div>}
   </div>
  })}</div>}
  {failed&&<p role="status" className="inquiry-photo-note">Fehlende Fotos bitte erneut laden. Das PDF ist erst mit allen Fotos verfügbar.</p>}
  {pdfError&&<p role="alert" className="inquiry-photo-note">{pdfError}</p>}
  <button type="button" className="admin-action publish-action inquiry-pdf" disabled={loading||failed||exporting} onClick={()=>void exportPdf()}><FilePdf size={19}/>{exporting?'PDF wird erstellt …':'Anfrage als PDF herunterladen'}</button>
  <dialog ref={dialog} className="inquiry-lightbox" aria-label="Anfragefoto" onClose={()=>setSelected(null)}>
   {shown&&'url' in shown&&selected!==null&&<><div className="inquiry-lightbox-head"><strong>Foto {selected+1} / {count}</strong><button className="admin-action" type="button" aria-label="Foto schließen" onClick={()=>dialog.current?.close()}><X size={21}/></button></div><img src={shown.url} alt={'Anfragefoto '+(selected+1)+' in Originalansicht'}/><a className="admin-action" href={shown.url} download={'Anfrage-Foto-'+(selected+1)+'.'+shown.extension}><DownloadSimple size={18}/> Original herunterladen</a></>}
  </dialog>
 </section>
}
