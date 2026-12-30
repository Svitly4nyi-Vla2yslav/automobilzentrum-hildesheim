// Canonical order is the persisted photo array; the first item is the cover.
// A permutation refers to the concatenation [retained photos, newly uploaded photos].
export function validatePhotoOrder(order,total){
 const indices=order===undefined?Array.from({length:total},(_,i)=>i):order;
 if(!Array.isArray(indices)||indices.length!==total||Array.from(indices).some(i=>!Number.isInteger(i)||i<0||i>=total)||new Set(indices).size!==total)
  throw Error('Ungültige Fotoreihenfolge.');
 return indices;
}
export function applyPhotoOrder(items,order){
 return validatePhotoOrder(order,items.length).map(i=>items[i]);
}
export function movePhoto(items,from,to){
 if(!Number.isInteger(from)||!Number.isInteger(to)||from<0||to<0||from>=items.length||to>=items.length||from===to)return items;
 const next=[...items];const [item]=next.splice(from,1);next.splice(to,0,item);return next;
}
export function initialVehiclePhotos(vehicle){
 const urls=vehicle.photos??[],paths=vehicle.photoPaths??[];
 // Use the canonical paths when present, preserving even unavailable previews.
 return Array.from({length:paths.length||urls.length},(_,i)=>({id:'stored-'+i,kind:'existing',url:urls[i]??'',path:paths[i]}));
}
export function photoSubmission(entries,withPaths){
 const existing=entries.filter(e=>e.kind==='existing'),added=entries.filter(e=>e.kind==='new');
 let keptIndex=0,newIndex=existing.length;
 const order=entries.map(e=>e.kind==='existing'?keptIndex++:newIndex++);
 if(withPaths&&existing.some(e=>!e.path))throw Error('Ungültiger Fotoverweis.');
 return {photos:existing.map(e=>e.url),photoPaths:withPaths?existing.map(e=>e.path):undefined,files:added.map(e=>e.file),order};
}
