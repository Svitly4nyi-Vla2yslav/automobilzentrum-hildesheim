import {jsPDF} from 'jspdf';
import {type Vehicle,money} from './types';
import {vehicleFacts,vehicleName,equipmentList} from './vehicleData';
import {dealer} from './dealer';
async function imageData(url:string){
 const signal=AbortSignal.timeout(7000);
 const result=await fetch(url,{signal});
 if(!result.ok)throw Error('Image unavailable');
 const blob=await result.blob(),bitmap=await createImageBitmap(blob);
 try{const canvas=document.createElement('canvas'),s=Math.min(1,1100/bitmap.width);canvas.width=Math.round(bitmap.width*s);canvas.height=Math.round(bitmap.height*s);const ctx=canvas.getContext('2d');if(!ctx)throw Error('Canvas');ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);return {data:canvas.toDataURL('image/jpeg',.86),width:canvas.width,height:canvas.height}}finally{bitmap.close()}
}
export async function downloadVehiclePDF(v:Vehicle){
 const pdf=new jsPDF({unit:'mm',format:'a4',compress:true});
 pdf.setProperties({title:vehicleName(v)+' – Automobilzentrum Hildesheim',author:'Automobilzentrum Hildesheim'});
 let y=17;
 const page=()=>{pdf.addPage();y=17};
 const space=(h:number)=>{if(y+h>275)page()};
 const text=(s:string,size=10,bold=false)=>{pdf.setFont('helvetica',bold?'bold':'normal');pdf.setFontSize(size);pdf.setTextColor(25,34,44);const lines=pdf.splitTextToSize(s,180) as string[];for(const line of lines){space(size*.45+1);pdf.text(line,15,y);y+=size*.45+1}};
 const heading=(s:string)=>{space(15);y+=4;text(s,14,true);pdf.setDrawColor(224,175,25);pdf.line(15,y,195,y);y+=6};
 pdf.setFillColor(12,21,32);pdf.rect(0,0,210,10,'F');pdf.setFillColor(255,201,40);pdf.rect(15,9,65,1.1,'F');
 text('AUTOMOBILZENTRUM HILDESHEIM',11,true);y+=2;text(vehicleName(v),21,true);if(v.trim)text(v.trim,11);
 text(money(v.price),19,true);if(v.demo)text('Katalogvorschau – kein Verkaufsangebot.',11,true);
 if(v.photos[0]){try{const photo=await imageData(v.photos[0]);const h=Math.min(92,180*photo.height/photo.width),w=h*photo.width/photo.height;space(h+6);pdf.addImage(photo.data,'JPEG',15,y,w,h);y+=h+5}catch{text('Originalfoto konnte nicht geladen werden.')}}else{text('Originalfotos folgen.')}
 heading('Fahrzeugdaten');
 for(const [k,val] of vehicleFacts(v))text(k+': '+val,10);
 heading('Ausstattung');const eq=equipmentList(v);if(eq.length)for(const item of eq)text('• '+item);else text('Ausstattungsdetails auf Anfrage.');
 heading('Beschreibung');text(v.description||'Weitere Informationen auf Anfrage.');
 heading('Kontakt');text('Automobilzentrum Hildesheim');text(dealer.address+', '+dealer.city);text('Telefon: '+dealer.phone);text('E-Mail: '+dealer.email);
 for(let i=1;i<=pdf.getNumberOfPages();i++){pdf.setPage(i);pdf.setDrawColor(210);pdf.line(15,283,195,283);pdf.setFont('helvetica','normal');pdf.setFontSize(8);pdf.setTextColor(90);pdf.text('Automobilzentrum Hildesheim · '+new Date().toLocaleDateString('de-DE'),15,289);pdf.text(String(i)+' / '+pdf.getNumberOfPages(),195,289,{align:'right'})}
 pdf.save(vehicleName(v).replace(/[^\p{L}\p{N}-]+/gu,'-')+'-Expose.pdf');
}
