export const MAX_PHOTOS=8, MAX_PHOTO_BYTES=5*1024*1024;
export const validPhotoType=(file:File)=>['image/jpeg','image/png','image/webp'].includes(file.type);
export function validatePhotos(files:File[],existing=0){
  if(files.length+existing>MAX_PHOTOS)throw Error('Maximal 8 Fotos insgesamt.');
  if(files.some(f=>!validPhotoType(f)||f.size<12||f.size>MAX_PHOTO_BYTES))throw Error('Nur JPG, PNG oder WebP mit maximal 5 MB pro Foto.');
}
export async function assertImageBytes(file:Blob){
  const b=new Uint8Array(await file.slice(0,12).arrayBuffer());
  const jpg=b[0]===255&&b[1]===216&&b[2]===255;
  const png=[137,80,78,71,13,10,26,10].every((x,i)=>b[i]===x);
  const webp=String.fromCharCode(...b.slice(0,4))==='RIFF'&&String.fromCharCode(...b.slice(8,12))==='WEBP';
  if(!(b.length>=12&&((jpg&&file.type==='image/jpeg')||(png&&file.type==='image/png')||(webp&&file.type==='image/webp'))))throw Error('Ungültige Bilddatei.');
  return jpg?'jpg':png?'png':'webp';
}
