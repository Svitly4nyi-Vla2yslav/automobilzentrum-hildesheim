export const MAX_PHOTOS=8, MAX_VEHICLE_PHOTOS=24, MAX_PHOTO_BYTES=5*1024*1024;
export const validPhotoType=(file:File)=>['image/jpeg','image/png','image/webp','image/avif'].includes(file.type);
export function validatePhotos(files:File[],existing=0,maxPhotos=MAX_PHOTOS){
  if(files.length+existing>maxPhotos)throw Error('Maximal '+maxPhotos+' Fotos insgesamt.');
  if(files.some(f=>!validPhotoType(f)||f.size<12||f.size>MAX_PHOTO_BYTES))throw Error('Nur JPG, PNG, WebP oder AVIF mit maximal 5 MB pro Foto.');
}
export async function assertImageBytes(file:Blob){
  const b=new Uint8Array(await file.slice(0,4096).arrayBuffer());
  const jpg=b[0]===255&&b[1]===216&&b[2]===255;
  const png=[137,80,78,71,13,10,26,10].every((x,i)=>b[i]===x);
  const webp=String.fromCharCode(...b.slice(0,4))==='RIFF'&&String.fromCharCode(...b.slice(8,12))==='WEBP';
  // AVIF is an ISO BMFF file with an avif or avis brand in its ftyp box.
  const brand=(i:number)=>String.fromCharCode(...b.slice(i,i+4));
  const size=b.length>=16?new DataView(b.buffer,b.byteOffset,b.byteLength).getUint32(0):0;
  let avif=false;
  if(brand(4)==='ftyp'&&size>=16&&size<=b.length&&size%4===0){
    avif=['avif','avis'].includes(brand(8));
    for(let i=16;i<size&&!avif;i+=4)avif=['avif','avis'].includes(brand(i));
  }
  if(!(b.length>=12&&((jpg&&file.type==='image/jpeg')||(png&&file.type==='image/png')||(webp&&file.type==='image/webp')||(avif&&file.type==='image/avif'))))throw Error('Ungültige Bilddatei.');
  return jpg?'jpg':png?'png':webp?'webp':'avif';
}
