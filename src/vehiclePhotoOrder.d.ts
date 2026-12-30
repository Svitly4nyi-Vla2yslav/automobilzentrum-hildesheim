export type VehiclePhotoEntry={id:string;kind:'existing';url:string;path?:string}|{id:string;kind:'new';file:File};
export function validatePhotoOrder(order:unknown,total:number):number[];
export function applyPhotoOrder<T>(items:readonly T[],order?:unknown):T[];
export function movePhoto<T>(items:T[],from:number,to:number):T[];
export function initialVehiclePhotos(vehicle:{photos?:string[];photoPaths?:string[]}):VehiclePhotoEntry[];
export function photoSubmission(entries:VehiclePhotoEntry[],withPaths:boolean):{photos:string[];photoPaths:string[]|undefined;files:File[];order:number[]};
