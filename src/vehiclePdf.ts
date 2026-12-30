import {jsPDF} from 'jspdf';
import {type Vehicle,money} from './types';
import {vehicleFacts,vehicleName,equipmentList,currencyCents,financing} from './vehicleData';
import {VEHICLE_PLACEHOLDER,vehiclePhotoSources} from './vehiclePhoto';
import {dealer} from './dealer';
import {hasVehiclePrice,vehiclePriceLabel} from './vehiclePrice';
export async function imageData(url:string,transparent=false){
 const result=await fetch(url,{signal:AbortSignal.timeout(7000)});
 if(!result.ok)throw Error('Image unavailable');
 const bitmap=await createImageBitmap(await result.blob());
 try{const canvas=document.createElement('canvas'),s=Math.min(1,1400/bitmap.width);canvas.width=Math.round(bitmap.width*s);canvas.height=Math.round(bitmap.height*s);const ctx=canvas.getContext('2d');if(!ctx)throw Error('Canvas');if(transparent){ctx.fillStyle='#0d1b2a';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.globalCompositeOperation='screen'}ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);return {data:transparent?canvas.toDataURL('image/png'):canvas.toDataURL('image/jpeg',.84),width:canvas.width,height:canvas.height,format:transparent?'PNG':'JPEG'}}finally{bitmap.close()}
}
export async function downloadVehiclePDF(v:Vehicle){
 const pdf=new jsPDF({unit:'mm',format:'a4',compress:true});
 pdf.setProperties({title:vehicleName(v)+' - Automobilzentrum Hildesheim',author:'Automobilzentrum Hildesheim',subject:'Fahrzeugexposé'});
 const navy=[13,27,42] as const,blue=[19,107,169] as const,gold=[255,196,33] as const,muted=[84,101,120] as const;
 let y=32;
 const write=(s:string,x:number,yy:number,size=10,bold=false,color:readonly[number,number,number]=navy)=>{pdf.setFont('helvetica',bold?'bold':'normal');pdf.setFontSize(size);pdf.setTextColor(...color);pdf.text(s,x,yy)};
 const lines=(s:string,w:number,size:number,bold=false)=>{pdf.setFont('helvetica',bold?'bold':'normal');pdf.setFontSize(size);return pdf.splitTextToSize(s,w) as string[]};
 const header=(cover=false)=>{pdf.setFillColor(...navy);pdf.rect(0,0,210,25,'F');pdf.setFillColor(...gold);pdf.rect(0,25,210,1.3,'F');write(cover?'FAHRZEUGEXPOSÉ':'AUTOMOBILZENTRUM HILDESHEIM',14,16,cover?13:10,true,[255,255,255]);if(!cover){pdf.setFont('helvetica','normal');pdf.setFontSize(9);pdf.setTextColor(255,255,255);pdf.text(lines(vehicleName(v),84,9)[0],195,16,{align:'right'})}y=35};
 const page=()=>{pdf.addPage();header()};
 const space=(h:number)=>{if(y+h>275)page()};
 const paragraph=(s:string,size=10,bold=false)=>{for(const part of s.split(/\r?\n/)){if(!part.trim()){y+=3;continue}for(const line of lines(part,182,size,bold)){const lh=Math.max(5.2,size*.43);space(lh);write(line,14,y,size,bold);y+=lh}}};
 const heading=(s:string)=>{space(14);pdf.setFillColor(...gold);pdf.rect(14,y-4,2,7,'F');write(s,20,y+1,15,true);y+=10};
 const fit=(im:Awaited<ReturnType<typeof imageData>>,x:number,top:number,w:number,h:number)=>{const scale=Math.min(w/im.width,h/im.height),dw=im.width*scale,dh=im.height*scale;pdf.addImage(im.data,im.format,x+(w-dw)/2,top+(h-dh)/2,dw,dh)};
 // Fetch actual listing photos once; inaccessible images get an explicit caption.
 const sources=vehiclePhotoSources(v.photos);
 const pictures=await Promise.all(sources.map(p=>imageData(p).catch(()=>null)));
 const original=pictures.find(p=>p!==null);
 const lead=original||await imageData(VEHICLE_PLACEHOLDER).catch(()=>null);
 const logo=await imageData('/media/logo.webp',true).catch(()=>null);
 header(true);
 if(logo)fit(logo,117,1,80,23);
 paragraph(vehicleName(v),23,true);if(v.trim){paragraph(v.trim,11);y+=3}
 if(v.demo){paragraph('Katalogvorschau - kein Verkaufsangebot.',11,true);y+=3}
 pdf.setFillColor(232,239,246);pdf.roundedRect(14,y,182,89,3,3,'F');
 if(lead)fit(lead,17,y+3,176,83);y+=94;
 if(!original){write('Fahrzeugfotos folgen in Kürze.',14,y,8,false,muted);y+=7}
 pdf.setFillColor(...navy);pdf.roundedRect(14,y,182,20,3,3,'F');write('KAUFPREIS',20,y+8,8,true,[255,255,255]);if(hasVehiclePrice(v.price)&&v.taxLabel){const tax=lines(v.taxLabel,90,8);write(tax[0]||'',20,y+14,8,false,[255,255,255])}
 pdf.setFont('helvetica','bold');pdf.setFontSize(hasVehiclePrice(v.price)?23:19);pdf.setTextColor(...gold);pdf.text(vehiclePriceLabel(v.price),190,y+13,{align:'right'});y+=29;
 heading('Fahrzeugdaten');
 const facts=vehicleFacts(v);
 for(let i=0;i<facts.length;i+=2){const row=facts.slice(i,i+2),heights=row.map(([,val])=>lines(val,80,10,true).length);const h=8+Math.max(...heights)*4;space(h);row.forEach(([key,val],j)=>{const x=14+j*94;write(key.toUpperCase(),x,y,7.5,false,muted);lines(val,80,10,true).forEach((l,k)=>write(l,x,y+5+k*4,10,true));pdf.setDrawColor(212,222,230);pdf.line(x,y+h-2,x+88,y+h-2)});y+=h}
 // Full equipment and description flow across as many pages as needed.
 page();heading('Ausstattung');
 const eq=equipmentList(v);
 if(eq.length){for(let i=0;i<eq.length;i+=2){const row=eq.slice(i,i+2),heights=row.map(s=>lines(s,80,9).length);const h=Math.max(...heights)*4.5+3;space(h);row.forEach((s,j)=>{const x=14+j*94;pdf.setFillColor(...blue);pdf.circle(x+1.5,y-1.5,.9,'F');lines(s,80,9).forEach((l,k)=>write(l,x+5,y+k*4.5,9))});y+=h}}else paragraph('Ausstattungsdetails werden auf Anfrage ergänzt.');
 y+=6;heading('Beschreibung');paragraph(v.description||'Eine ausführliche Fahrzeugbeschreibung folgt. Für weitere Informationen sprechen Sie uns bitte an.');
 if(hasVehiclePrice(v.price)&&v.financeMode!=='none'){y+=6;heading('Finanzierung & Leasing');if(v.financeMode!=='leasing'){const down=Math.round(v.price*(v.financeDownPct??20)/100),balloon=Math.round(v.price*Math.min(v.financeBalloonPct??0,100-(v.financeDownPct??20))/100),months=v.financeMonths??60,annual=v.financeAnnual??0;const r=financing(v.price,down,balloon,months,annual);paragraph('Rechenannahme: '+months+' Monate, '+annual+' % Sollzins p. a., Anzahlung '+money(down)+', Schlussrate '+money(balloon)+'. Rechnerische Rate '+currencyCents(r.payment)+' pro Monat.');}
 if(v.financeMode==='leasing'||v.financeMode==='both')paragraph('Leasing-Orientierungswerte: '+(v.leaseMonthly!=null?currencyCents(v.leaseMonthly)+' monatlich':'auf Anfrage')+(v.leaseMonths?' · '+v.leaseMonths+' Monate':'')+(v.leaseDown!=null?' · Sonderzahlung '+money(v.leaseDown):'')+(v.leaseKmYear!=null?' · '+v.leaseKmYear.toLocaleString('de-DE')+' km/Jahr':''));
 if(v.financeNote)paragraph(v.financeNote);paragraph('Unverbindliche Rechenhilfe, kein Kredit- oder Leasingangebot. Tatsächliche Konditionen auf Anfrage.',9)}
 y+=5;heading('Ihr Kontakt');paragraph('Automobilzentrum Hildesheim');paragraph(dealer.address+', '+dealer.city);paragraph('Telefon: '+dealer.phone+'  |  E-Mail: '+dealer.email);paragraph('Instagram: @amz.hildesheim');
 if(sources.length){page();heading('Fahrzeugfotos');for(let i=0;i<sources.length;i+=2){space(70);pictures.slice(i,i+2).forEach((im,j)=>{const x=14+j*94;pdf.setFillColor(232,239,246);pdf.roundedRect(x,y,88,60,2,2,'F');if(im)fit(im,x+2,y+2,84,56);else write('Foto nicht verfügbar',x+4,y+29,9,false,muted);write('Foto '+(i+j+1)+' / '+sources.length,x,y+65,8,false,muted)});y+=70}}
 const total=pdf.getNumberOfPages();for(let i=1;i<=total;i++){pdf.setPage(i);pdf.setDrawColor(208,219,229);pdf.line(14,282,196,282);write('AMZ Hildesheim · '+new Date().toLocaleDateString('de-DE'),14,288,8,false,muted);pdf.setFontSize(8);pdf.setTextColor(...muted);pdf.text('Seite '+i+' / '+total,196,288,{align:'right'})}
 pdf.save(vehicleName(v).replace(/[^\p{L}\p{N}-]+/gu,'-')+'-Expose.pdf');
}
