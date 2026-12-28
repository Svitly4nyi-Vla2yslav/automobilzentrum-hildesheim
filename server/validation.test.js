import assert from 'node:assert/strict';
import {test} from 'node:test';
import {inquirySchema,imageExtension,vehicleSchema} from './validation.js';
test('rejects invalid requests, invalid photos and negative prices',()=>{assert.equal(inquirySchema.safeParse({kind:'kontakt',consent:false,data:{name:'Test',email:'bad'}}).success,false);assert.equal(inquirySchema.safeParse({kind:'kontakt',consent:true,data:{name:'Test',email:'test@example.com'}}).success,true);assert.equal(imageExtension(Buffer.from('<html>fake image</html>')),null);assert.equal(vehicleSchema.safeParse({price:-10}).success,false)});

test('AVIF file type and 24-photo vehicle schema',()=>{
 const signature=(major,compatible)=>Buffer.concat([Buffer.from([0,0,0,20]),Buffer.from('ftyp'+major),Buffer.alloc(4),Buffer.from(compatible)]);
 assert.equal(imageExtension(signature('avif','mif1')),'avif');
 assert.equal(imageExtension(signature('mif1','avif')),'avif');
 assert.equal(imageExtension(signature('heic','mif1')),null);
 const vehicle={make:'Audi',model:'A4',year:2021,mileage:1000,fuel:'Benzin',transmission:'Automatik',price:10000,power:100,color:'Schwarz',body:'Kombi',description:'',status:'draft'};
 const photos=Array.from({length:25},(_,i)=>'/vehicle-media/'+String(i).padStart(36,'0')+'.avif');
 assert.equal(vehicleSchema.safeParse({...vehicle,photos:photos.slice(0,24)}).success,true);
 assert.equal(vehicleSchema.safeParse({...vehicle,photos}).success,false);
});
