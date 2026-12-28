/** Remove registered files before their document, retaining the record for retry on failure. */
export async function deleteInquiryData(
 slots:unknown,
 removePhoto:(slot:string)=>Promise<unknown>,
 removeRecord:()=>Promise<unknown>,
){
 if(!Array.isArray(slots)||slots.length>8||slots.some(s=>typeof s!=='string'||! /^[0-7]$/.test(s)))throw Error('Ungültige Fotoreferenzen. Die Anfrage wurde nicht gelöscht.');
 const results=await Promise.allSettled([...new Set<string>(slots)].map(async slot=>{
  try{await removePhoto(slot)}catch(error){
   // A previous attempt may already have removed this slot.
   if((error as {code?:string})?.code!=='storage/object-not-found')throw error;
  }
 }));
 if(results.some(result=>result.status==='rejected'))throw Error('Nicht alle Fotos konnten gelöscht werden. Die Anfrage bleibt erhalten. Bitte erneut versuchen.');
 try{await removeRecord()}catch{
  throw Error('Die Anfrage konnte nicht gelöscht werden. Bereits entfernte Fotos bleiben gelöscht. Bitte erneut versuchen.');
 }
}
