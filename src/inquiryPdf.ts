import {jsPDF} from 'jspdf';
import type {Inquiry} from './types';
import {inquiryDate,inquiryDetails,inquiryKindLabels,inquiryStatusLabels} from './inquiryData';
import {imageData} from './vehiclePdf';

export async function downloadInquiryPDF(inquiry:Inquiry,sources:(string|null)[],demo=false){
 if(sources.length!==(demo?0:(inquiry.photos||[]).length)||sources.some(p=>!p))throw Error('Fotos fehlen.');
 // Reuse the already authorized, local blob URLs. Never publish or request a token URL.
 const pictures=await Promise.all(sources.map(p=>imageData(p!)));
 const logo=await imageData('/media/logo.webp',true).catch(()=>null);
 const pdf=new jsPDF({unit:'mm',format:'a4',compress:true});
 pdf.setProperties({title:'Kundenanfrage - Automobilzentrum Hildesheim',author:'Automobilzentrum Hildesheim',subject:'Vertrauliche Anfrage'});
 const navy=[13,27,42] as const,gold=[255,196,33] as const,muted=[84,101,120] as const;
 let y=36;
 function fit(im:Awaited<ReturnType<typeof imageData>>,x:number,top:number,w:number,h:number){
  const scale=Math.min(w/im.width,h/im.height),dw=im.width*scale,dh=im.height*scale;
  pdf.addImage(im.data,im.format,x+(w-dw)/2,top+(h-dh)/2,dw,dh);
 }
 function text(s:string,x:number,baseline:number,size=10,bold=false,color:readonly[number,number,number]=navy){
  pdf.setFont('helvetica',bold?'bold':'normal');pdf.setFontSize(size);pdf.setTextColor(...color);
  pdf.text(s,x,baseline);
 }
 function header(cover=false){
  pdf.setFillColor(...navy);pdf.rect(0,0,210,25,'F');pdf.setFillColor(...gold);pdf.rect(0,25,210,1.3,'F');
  text(cover?'KUNDENANFRAGE':'KUNDENANFRAGE · AMZ',14,16,12,true,[255,255,255]);
  if(logo)fit(logo,119,1,77,23);
  y=36;
 }
 function page(){pdf.addPage();header()}
 function space(h:number){if(y+h>275)page()}
 function heading(s:string){space(14);text(s,14,y,14,true);y+=10}
 // Standard PDF fonts support German but not all customer languages. For other
 // scripts, render only the affected lines with the browser's Unicode font.
 const canvas=document.createElement('canvas'),context=canvas.getContext('2d');
 if(!context)throw Error('Canvas nicht verfügbar.');
 const ctx=context;
 function paragraph(value:string,size=10,bold=false,color:readonly[number,number,number]=navy){
  const lineHeight=Math.max(5.2,size*.48),scale=4,pixelsPerMm=scale*96/25.4,fontPx=size*scale*96/72;
  for(const part of value.split(/\r?\n/)){
   if(!part.trim()){space(3);y+=3;continue}
   const unicode=/[^\u0020-\u00ff\u20ac\u2013\u2014]/u.test(part);
   pdf.setFont('helvetica',bold?'bold':'normal');pdf.setFontSize(size);
   let lines:string[];
   if(unicode){
    ctx.font=(bold?'bold ':'')+fontPx+'px Arial, sans-serif';
    const width=182*pixelsPerMm;lines=[];let current='';
    for(const word of part.split(/(\s+)/)){
     if(current&&ctx.measureText(current+word).width>width){lines.push(current.trimEnd());current=''}
     for(const char of word){
      if(current&&ctx.measureText(current+char).width>width){lines.push(current);current=''}
      current+=char;
     }
    }
    if(current)lines.push(current.trimEnd());
   }else lines=pdf.splitTextToSize(part,182) as string[];
   for(const line of lines){
    space(lineHeight);
    if(unicode){
     const font=(bold?'bold ':'')+fontPx+'px Arial, sans-serif';
     ctx.font=font;canvas.width=Math.ceil(182*pixelsPerMm);canvas.height=Math.ceil(lineHeight*pixelsPerMm);
     ctx.font=font;ctx.fillStyle='rgb('+color.join(',')+')';ctx.textBaseline='top';ctx.fillText(line,0,0);
     pdf.addImage(canvas.toDataURL('image/png'),'PNG',14,y-lineHeight+1.5,182,lineHeight);
    }else text(line,14,y,size,bold,color);
    y+=lineHeight;
   }
  }
 }
 function field(label:string,value:string){
  space(15);paragraph(label,8,false,muted);paragraph(value||'Nicht angegeben',11);y+=3;
 }
 header(true);
 paragraph(inquiryKindLabels[inquiry.kind]||inquiry.kind,21,true);
 if(demo)paragraph('Vorschau – Beispieldaten',10,true);
 field('Eingang',inquiryDate(inquiry.createdAt));field('Status',inquiryStatusLabels[inquiry.status]||inquiry.status);
 heading('Kontaktdaten');field('Name',inquiry.name);field('E-Mail',inquiry.email);if(inquiry.phone)field('Telefon',inquiry.phone);
 heading('Anfragedetails');for(const [label,value] of inquiryDetails(inquiry))field(label,value);
 if(pictures.length){
  page();heading('Fahrzeugfotos ('+pictures.length+')');
  for(let i=0;i<pictures.length;i++){
   space(112);pdf.setFillColor(232,239,246);pdf.roundedRect(14,y,182,98,2,2,'F');
   fit(pictures[i],17,y+3,176,92);text('Foto '+(i+1)+' / '+pictures.length,14,y+104,9,false,muted);y+=112;
  }
 }else{space(12);paragraph('Keine Fotos angehängt.',9,false,muted)}
 const total=pdf.getNumberOfPages();
 for(let i=1;i<=total;i++){
  pdf.setPage(i);pdf.setDrawColor(208,219,229);pdf.line(14,282,196,282);
  text('Vertraulich · Nur zur Bearbeitung der Anfrage',14,288,8,false,muted);
  pdf.text('Seite '+i+' / '+total,196,288,{align:'right'});
 }
 const stamp=inquiry.createdAt.slice(0,10).replace(/[^0-9-]/g,'')||'ohne-datum';
 pdf.save('AMZ-Anfrage-'+stamp+'-'+inquiry._id.replace(/[^a-zA-Z0-9-]/g,'')+'.pdf');
}
