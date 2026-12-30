import type {Vehicle} from './types';

// The overview and inventory table describe the same stored records. Preview
// records count toward the catalogue, never toward real offer valuations.
export function summarizeInventory(vehicles: readonly Pick<Vehicle,'status'|'demo'|'price'>[]){
 const counts={draft:0,available:0,reserved:0,sold:0};
 const previews={draft:0,available:0,reserved:0,sold:0};
 let catalogValue=0,offerValue=0,unpricedCount=0;
 for(const vehicle of vehicles){
  if(!Object.hasOwn(counts,vehicle.status))continue;
  counts[vehicle.status]++;
  if(vehicle.demo)previews[vehicle.status]++;
  if(vehicle.status==='available'){
   const price=Number.isFinite(vehicle.price)&&vehicle.price>=0?vehicle.price:0;
   if(price===0)unpricedCount++;
   catalogValue+=price;
   if(!vehicle.demo)offerValue+=price;
  }
 }
 return {counts,previews,catalogValue,offerValue,unpricedCount,previewCount:Object.values(previews).reduce((sum,n)=>sum+n,0)};
}
