// Display-only fallback: never persist this URL in a vehicle's photos array.
export const VEHICLE_PLACEHOLDER='/media/vehicle-photos-coming-soon.webp';
export const VEHICLE_PLACEHOLDER_ALT='Fahrzeugfotos folgen in Kürze.';

export function vehiclePhotoSources(photos:readonly string[]|null|undefined):string[]{
 return (photos??[]).filter(photo=>typeof photo==='string'&&photo.trim().length>0&&photo!==VEHICLE_PLACEHOLDER);
}

export function vehiclePhotoSource(photos:readonly string[]|null|undefined,failed:ReadonlySet<string>=new Set<string>()):string {
 return vehiclePhotoSources(photos).find(source=>!failed.has(source))??VEHICLE_PLACEHOLDER;
}
