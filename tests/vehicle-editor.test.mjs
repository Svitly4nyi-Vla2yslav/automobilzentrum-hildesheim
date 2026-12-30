import {test} from 'node:test';
import assert from 'node:assert/strict';
import {germanMonths,splitRegistration,joinRegistration,registrationYears} from '../src/registrationDate.ts';
import {summarizeInventory} from '../src/adminInventory.ts';
import {completeStaffLogin,isStaffRole,isRequestRole,decisionRole,requestStatusMessage} from '../src/staffLogin.ts';
import {requestPasswordReset} from '../src/passwordReset.ts';
import {vehicleSaveIssue, toggleEquipment, editorPrimaryAction} from '../src/vehicleEditorLogic.ts';
const draft={make:'Audi',model:'A4 Avant',year:2021,mileage:65000,power:150,fuel:'Diesel',transmission:'Automatik',body:'Kombi',price:19900,status:'draft',equipment:'ABS\nESP / ESC',demo:false};
test('draft publication does not require confirmation or equipment',()=>{
  const desired=editorPrimaryAction(draft,draft,false);
  assert.deepEqual(desired,{status:'available',label:'Fahrzeug veröffentlichen'});
  assert.equal(vehicleSaveIssue({...draft,status:desired.status}),null);
  assert.equal(vehicleSaveIssue({...draft,status:'available',equipment:''}),null);
  assert.equal(vehicleSaveIssue({...draft,status:'available',equipment:undefined}),null);
});
test('clicking the equipment name toggles exactly that feature',()=>{
  assert.equal(toggleEquipment(['ABS','ESP / ESC'],'ABS'),'ESP / ESC');
  assert.equal(toggleEquipment(['ESP / ESC'],'ABS'),'ESP / ESC\nABS');
});
test('validation still catches missing required data and invalid finance',()=>{
  assert.equal(vehicleSaveIssue({...draft,model:''})?.step,0);
  assert.equal(vehicleSaveIssue({...draft,price:-1})?.step,3);
  assert.equal(vehicleSaveIssue({...draft,financeMode:'finance',financeDownPct:80,financeBalloonPct:30})?.step,3);
  assert.equal(vehicleSaveIssue({...draft,financeMode:'none',financeDownPct:80,financeBalloonPct:30}),null);
});
test('publishing a preview stays a preview; sold and reserved remain explicit',()=>{
  assert.equal(editorPrimaryAction({...draft,demo:true},draft,false).label,'Vorschau veröffentlichen');
  assert.equal(editorPrimaryAction({...draft,status:'sold'},draft,false).status,'sold');
  assert.equal(editorPrimaryAction({...draft,status:'reserved'},draft,false).status,'reserved');
  assert.equal(editorPrimaryAction({...draft,status:'available'},{...draft,status:'available'},false).label,'Änderungen speichern');
});

test('German first registration preserves YYYY-MM without browser locale',()=>{
 assert.equal(germanMonths.length,12);
 assert.equal(germanMonths[2],'März');assert.equal(germanMonths[11],'Dezember');
 assert.deepEqual(splitRegistration('2026-12'),{year:'2026',month:'12'});
 assert.equal(joinRegistration({year:'2026',month:'03'}),'2026-03');
 assert.equal(joinRegistration({year:'2026',month:''}),'');
 assert.equal(joinRegistration({year:'2026',month:'13'}),'');
 assert.deepEqual(splitRegistration(''),{year:'',month:''});
 assert.equal(registrationYears(2026,'2030')[0],2030);
 assert.equal(registrationYears(2026,'').at(-1),1900);
});

test('password reset validates email, masks missing accounts and reports actual errors',async()=>{
 let target='';
 assert.deepEqual(await requestPasswordReset(' staff@example.invalid ',async email=>{target=email}),{ok:true});
 assert.equal(target,'staff@example.invalid');
 assert.deepEqual(await requestPasswordReset('missing@example.invalid',async()=>{throw {code:'auth/user-not-found'}}),{ok:true});
 await assert.rejects(requestPasswordReset('not-an-email',async()=>{assert.fail('invalid email was sent')}),/gültige E-Mail-Adresse/);
 await assert.rejects(requestPasswordReset('staff@example.invalid',async()=>{throw Object.assign(new Error('network'),{code:'auth/network-request-failed'})}),/network/);
});

test('staff login is accepted only after authorization; unauthorized sessions are signed out',async()=>{
 let logouts=0;const logout=async()=>{logouts++};
 const staff={role:'owner',uid:'authorized-test-user'};
 assert.deepEqual(await completeStaffLogin(async()=>staff,logout),staff);
 assert.equal(logouts,0);
 await assert.rejects(completeStaffLogin(async()=>{throw Error('Dieser Zugang ist nicht für die Verwaltung freigegeben.')},logout),/nicht für die Verwaltung freigegeben/);
 assert.equal(logouts,1);
 await assert.rejects(completeStaffLogin(async()=>{throw Error('permission-denied')},async()=>{throw Error('signout failed')}),/permission-denied/);
});

test('a published preview Audi is visible in the overview and catalogue but is not a real offer',()=>{
 const report=summarizeInventory([{status:'available',demo:true,price:22000}]);
 assert.deepEqual(report.counts,{draft:0,available:1,reserved:0,sold:0});
 assert.equal(report.previews.available,1);assert.equal(report.catalogValue,22000);assert.equal(report.offerValue,0);
});
test('overview counts match every stored record and value follows status changes',()=>{
 const cars=[{status:'available',demo:true,price:22000},{status:'available',demo:false,price:17000},{status:'reserved',price:12000},{status:'sold',price:9000},{status:'draft',demo:true,price:10000}];
 const report=summarizeInventory(cars);assert.deepEqual(report.counts,{draft:1,available:2,reserved:1,sold:1});
 assert.equal(report.catalogValue,39000);assert.equal(report.offerValue,17000);assert.equal(report.previewCount,2);
 cars[1].status='sold';const updated=summarizeInventory(cars);assert.equal(updated.counts.sold,2);assert.equal(updated.counts.available,1);assert.equal(updated.offerValue,0);assert.equal(updated.catalogValue,22000);
 assert.deepEqual(summarizeInventory([]).counts,{draft:0,available:0,reserved:0,sold:0});
});

test('only approved employee and owner roles are allowed into the admin area',()=>{
 for(const role of ['pending','rejected','revoked',undefined,null,'admin','OWNER'])assert.equal(isStaffRole(role),false);
 assert.equal(isStaffRole('owner'),true);assert.equal(isStaffRole('employee'),true);
 assert.equal(isRequestRole('owner'),false);assert.equal(isRequestRole('pending'),true);
 assert.match(requestStatusMessage('pending'),/wartet auf die Freigabe/);
});
test('staff approval uses explicit safe transitions with no owner escalation',()=>{
 assert.equal(decisionRole('pending','approve'),'employee');assert.equal(decisionRole('pending','reject'),'rejected');
 assert.equal(decisionRole('employee','revoke'),'revoked');assert.equal(decisionRole('revoked','approve'),'employee');assert.equal(decisionRole('rejected','approve'),'employee');
 for(const role of ['owner','pending','employee','rejected','revoked',undefined])assert.equal(decisionRole(role,'owner'),null);
 for(const action of ['approve','reject','revoke'])assert.equal(decisionRole('owner',action),null);
 assert.equal(decisionRole('pending','revoke'),null);assert.equal(decisionRole('employee','approve'),null);
});

import {MAX_PHOTOS,MAX_VEHICLE_PHOTOS,validatePhotos,assertImageBytes} from '../src/imageFiles.ts';
test('24 vehicle photos are accepted including existing photos; guest uploads stay at 8',()=>{
 const avif=new File([Buffer.from('00000020667479706176696600000000617669666d6966316d6961664d413142','hex')],'car.avif',{type:'image/avif'});
 assert.equal(MAX_VEHICLE_PHOTOS,24);
 assert.equal(MAX_PHOTOS,8);
 assert.doesNotThrow(()=>validatePhotos(Array(24).fill(avif),0,MAX_VEHICLE_PHOTOS));
 assert.doesNotThrow(()=>validatePhotos([avif],23,MAX_VEHICLE_PHOTOS));
 assert.throws(()=>validatePhotos([avif],24,MAX_VEHICLE_PHOTOS),/24 Fotos/);
 assert.throws(()=>validatePhotos(Array(9).fill(avif)),/8 Fotos/);
});
test('AVIF signature accepts major and compatible brands, rejects other HEIF and mismatched MIME',async()=>{
 const file=(major,compatible,mime='image/avif')=>new File([Buffer.concat([Buffer.from([0,0,0,20]),Buffer.from('ftyp'+major),Buffer.alloc(4),Buffer.from(compatible)])],'car.avif',{type:mime});
 assert.equal(await assertImageBytes(file('avif','mif1')),'avif');
 assert.equal(await assertImageBytes(file('mif1','avif')),'avif');
 await assert.rejects(assertImageBytes(file('heic','mif1')),/Ungültige Bilddatei/);
 await assert.rejects(assertImageBytes(file('avif','mif1','image/png')),/Ungültige Bilddatei/);
 await assert.rejects(assertImageBytes(new File(['not a picture'],'car.avif',{type:'image/avif'})),/Ungültige Bilddatei/);
});

test('private Storage download preserves all original bytes even when Blob.slice drops MIME',async()=>{
 const {normalizeDownloadedImage}=await import('../src/imageFiles.ts');
 const bytes=Buffer.from('00000020667479706176696600000000617669666d6966316d6961664d413142','hex');
 const original=new Blob([bytes],{type:'image/avif'});
 const truncatedMime=original.slice(0,MAX_PHOTOS*1024*1024);
 assert.equal(truncatedMime.type,'');
 const {blob,extension}=await normalizeDownloadedImage(truncatedMime);
 assert.equal(extension,'avif');assert.equal(blob.type,'image/avif');
 assert.deepEqual(Buffer.from(await blob.arrayBuffer()),bytes);
 await assert.rejects(normalizeDownloadedImage(new Blob([bytes],{type:'image/png'})),/Ungültige Bilddatei/);
 await assert.rejects(normalizeDownloadedImage(new Blob(['not a picture'])) ,/Ungültige Bild/);
});
test('inquiry labels and date use German and preserve long/Unicode customer messages',async()=>{
 const {inquiryDetails,inquiryDate}=await import('../src/inquiryData.ts');
 assert.deepEqual(inquiryDetails({data:{name:'Customer',email:'test@example.invalid',topic:'Fahrzeugverkauf',message:'тест',vehicle:''}}),[['Anliegen','Fahrzeugverkauf'],['Nachricht','тест']]);
 assert.match(inquiryDate('2026-12-29T08:30:00Z'),/09:30/);
});

test('marking an inquiry read or closed removes it from the new inbox but preserves its photos and data',async()=>{
 const {newInquiries,filterInquiries,updateInquiryStatus,inquiryStatusLabel}=await import('../src/inquiryData.ts');
 const message={_id:'request-1',kind:'ankauf',status:'new',data:{message:'Test'},photos:['0','1','2']};
 const other={_id:'request-2',kind:'kontakt',status:'new',data:{message:'Test 2'},photos:[]};
 const initial=[message,other];
 assert.equal(newInquiries(initial).length,2);
 const read=updateInquiryStatus(initial,message._id,'processing');
 assert.equal(newInquiries(read).length,1);
 assert.equal(filterInquiries(read,'new')[0]._id,other._id);
 assert.equal(filterInquiries(read,'processing')[0].photos,message.photos);
 assert.match(inquiryStatusLabel('processing'),/Gelesen/);
 const closed=updateInquiryStatus(read,message._id,'closed');
 assert.equal(newInquiries(closed).length,1);
 assert.equal(filterInquiries(closed,'closed')[0].data,message.data);
 assert.equal(filterInquiries(closed,'all').length,2);
 assert.equal(filterInquiries(closed,'ankauf')[0].status,'closed');
 const reopened=updateInquiryStatus(closed,message._id,'processing');
 assert.equal(newInquiries(reopened).length,1);
 assert.equal(newInquiries(updateInquiryStatus(reopened,message._id,'new')).length,2);
 assert.equal(initial[0].status,'new');
});

test('inquiry deletion removes attachment slots before the document and is safe to retry',async()=>{
 const {deleteInquiryData}=await import('../src/inquiryDeletion.ts');
 const events=[];
 await deleteInquiryData(['0','1','2'],async slot=>{
  events.push('photo-'+slot);
  if(slot==='1')throw {code:'storage/object-not-found'};
 },async()=>{events.push('document')});
 assert.deepEqual(events,['photo-0','photo-1','photo-2','document']);
 let documentDeleted=false;
 await assert.rejects(deleteInquiryData(['0','1'],async slot=>{if(slot==='1')throw {code:'storage/unauthorized'}},async()=>{documentDeleted=true}),/Anfrage bleibt erhalten/);
 assert.equal(documentDeleted,false);
 await assert.rejects(deleteInquiryData(['../vehicles'],async()=>{assert.fail('invalid path reached storage')},async()=>{assert.fail('invalid record deleted')}),/Ungültige Fotoreferenzen/);
 await deleteInquiryData([],async()=>{assert.fail('no photos to delete')},async()=>{documentDeleted=true});
 assert.equal(documentDeleted,true);
 await assert.rejects(deleteInquiryData(['0'],async()=>{},async()=>{throw Error('offline')}),/Bitte erneut versuchen/);
});

import {VEHICLE_PLACEHOLDER,vehiclePhotoSource,vehiclePhotoSources} from '../src/vehiclePhoto.ts';
test('universal vehicle placeholder is display-only, and real photos take priority',()=>{
  assert.equal(vehiclePhotoSource([]),VEHICLE_PLACEHOLDER);
  assert.equal(vehiclePhotoSource(undefined),VEHICLE_PLACEHOLDER);
  assert.equal(vehiclePhotoSource(['','  ']),VEHICLE_PLACEHOLDER);
  assert.deepEqual(vehiclePhotoSources([VEHICLE_PLACEHOLDER]),[]);
  const actual=['','/vehicle/first.webp','/vehicle/second.webp'];
  assert.equal(vehiclePhotoSource(actual),actual[1]);
  assert.equal(vehiclePhotoSource(actual,new Set([actual[1]])),actual[2]);
  assert.equal(vehiclePhotoSource(actual,new Set(actual)),VEHICLE_PLACEHOLDER);
  assert.equal(vehiclePhotoSource(['/vehicle/new.webp'],new Set(actual)),'/vehicle/new.webp');
  assert.equal(vehicleSaveIssue({...draft,status:'available',photos:[]}),null);
  assert.deepEqual(vehiclePhotoSources(actual),actual.slice(1));
});

import {vehiclePriceLabel,hasVehiclePrice,matchesVehiclePrice,compareVehiclePrices} from '../src/vehiclePrice.ts';
test('unpriced vehicles can be published and never show a zero euro purchase price',()=>{
 assert.equal(vehicleSaveIssue({...draft,price:0,status:'available',photos:[],financeDownPct:90,financeBalloonPct:50}),null);
 assert.equal(vehicleSaveIssue({...draft,price:undefined,status:'available'})?.step,3);
 for(const price of [0,undefined,null,NaN,-1,Infinity]){
  assert.equal(hasVehiclePrice(price),false);
  assert.equal(vehiclePriceLabel(price),'Preis auf Anfrage');
  assert.equal(matchesVehiclePrice(price,'10000'),false);
  assert.equal(matchesVehiclePrice(price,'on-request'),true);
  assert.equal(matchesVehiclePrice(price,''),true);
 }
 assert.equal(hasVehiclePrice(19900),true);
 assert.match(vehiclePriceLabel(19900),/19\.900/);
 assert.match(vehiclePriceLabel(19900.25),/19\.900,25/);
 assert.equal(matchesVehiclePrice(19900,'20000'),true);
 assert.equal(matchesVehiclePrice(19900,'10000'),false);
 assert.equal(matchesVehiclePrice(19900,'on-request'),false);
 assert.deepEqual([0,30000,19900].sort((a,b)=>compareVehiclePrices(a,b)),[19900,30000,0]);
 assert.deepEqual([0,19900,30000].sort((a,b)=>compareVehiclePrices(a,b,true)),[30000,19900,0]);
 const inventory=summarizeInventory([{...draft,status:'available',price:0},{...draft,status:'available'}]);
 assert.equal(inventory.counts.available,2);
 assert.equal(inventory.unpricedCount,1);
 assert.equal(inventory.offerValue,19900);
 assert.equal(inventory.catalogValue,19900);
});

import {newestVehicleActivity,vehicleActivityBadge,vehicleActivityTime,VEHICLE_ACTIVITY_BADGE_MS} from '../src/vehicleActivity.ts';
test('recently updated vehicles precede newer but unchanged listings, without mutating stock',()=>{
 const now=Date.parse('2026-12-30T12:00:00Z');
 const iso=(offset)=>new Date(now-offset).toISOString();
 const old={_id:'old',createdAt:iso(30*86400000),updatedAt:iso(20*86400000)};
 const fresh={_id:'fresh',createdAt:iso(60000),updatedAt:iso(60000)};
 const changed={...old,_id:'changed',updatedAt:iso(1000)};
 const missing={_id:'undated'};
 const cars=[old,fresh,missing,changed];
 assert.deepEqual(newestVehicleActivity(cars).map(v=>v._id),['changed','fresh','old','undated']);
 assert.deepEqual(cars.map(v=>v._id),['old','fresh','undated','changed']);
 assert.equal(vehicleActivityBadge(changed,now),'updated');
 assert.equal(vehicleActivityBadge(fresh,now),'new');
 assert.equal(vehicleActivityBadge(old,now),null);
 assert.equal(vehicleActivityBadge(missing,now),null);
 assert.equal(vehicleActivityBadge({...fresh,demo:true},now),null);
 assert.equal(vehicleActivityBadge({createdAt:iso(1000)},now),'new');
 assert.equal(vehicleActivityBadge({createdAt:iso(VEHICLE_ACTIVITY_BADGE_MS)},now),null);
 assert.equal(vehicleActivityBadge({createdAt:'not a date',updatedAt:'bad'},now),null);
 assert.equal(vehicleActivityTime({createdAt:iso(1000),updatedAt:'invalid'}),now-1000);
 assert.equal(vehicleActivityBadge({createdAt:iso(-86400000)},now),null);
 // A later edit refreshes the badge after it expired.
 assert.equal(vehicleActivityBadge({...old,updatedAt:iso(1000)},now),'updated');
});

import {initialVehiclePhotos,photoSubmission,movePhoto,applyPhotoOrder,validatePhotoOrder} from '../src/vehiclePhotoOrder.js';
test('reordering retained photos keeps URL and Firebase path aligned, even for an unavailable image',()=>{
 const original=initialVehiclePhotos({photos:['https://example.invalid/a','','https://example.invalid/c'],photoPaths:['a.jpg','b.jpg','c.jpg']});
 const entries=movePhoto(original,2,0);
 const payload=photoSubmission(entries,true);
 assert.deepEqual(payload.photoPaths,['c.jpg','a.jpg','b.jpg']);
 assert.deepEqual(payload.photos,['https://example.invalid/c','https://example.invalid/a','']);
 assert.deepEqual(applyPhotoOrder(payload.photoPaths,payload.order),['c.jpg','a.jpg','b.jpg']);
 assert.equal(original[0].path,'a.jpg');
});
test('newly uploaded files can become the cover or be interleaved with retained photos',()=>{
 const stored=initialVehiclePhotos({photos:['a','b','c'],photoPaths:['a.jpg','b.jpg','c.jpg']});
 const front={id:'new-1',kind:'new',file:new File(['front'],'front.jpg')};
 const interior={id:'new-2',kind:'new',file:new File(['interior'],'interior.jpg')};
 const entries=[front,stored[2],interior,stored[0],stored[1]];
 const data=photoSubmission(entries,true);
 assert.deepEqual(data.photos,['c','a','b']);
 assert.deepEqual(data.photoPaths,['c.jpg','a.jpg','b.jpg']);
 assert.deepEqual(data.files.map(f=>f.name),['front.jpg','interior.jpg']);
 assert.deepEqual(data.order,[3,0,4,1,2]);
 assert.deepEqual(applyPhotoOrder([...data.photoPaths,'front.jpg','interior.jpg'],data.order),['front.jpg','c.jpg','interior.jpg','a.jpg','b.jpg']);
 // Demo/Express use the same order against image URLs.
 assert.deepEqual(applyPhotoOrder([...data.photos,'front','interior'],data.order),['front','c','interior','a','b']);
 assert.equal(photoSubmission(entries,false).photoPaths,undefined);
});
test('removing the cover promotes the next photo; removing all photos leaves the display fallback',()=>{
 const entries=initialVehiclePhotos({photos:['a','b'],photoPaths:['a.jpg','b.jpg']});
 assert.deepEqual(photoSubmission(entries.slice(1),true).photoPaths,['b.jpg']);
 assert.deepEqual(photoSubmission([],true),{photos:[],photoPaths:[],files:[],order:[]});
 assert.deepEqual(movePhoto(entries,0,-1),entries);
});
test('a malformed permutation cannot duplicate, skip or reference missing images',()=>{
 for(const bad of [[0,0],[1],[],[0,2],[0,-1],[0,1.5],[0,'1'],null,{},'0,1',Array(2)])
  assert.throws(()=>validatePhotoOrder(bad,2),/Ungültige Fotoreihenfolge/);
 assert.deepEqual(validatePhotoOrder(undefined,2),[0,1]);
 assert.deepEqual(applyPhotoOrder(['a','b'],[1,0]),['b','a']);
});
