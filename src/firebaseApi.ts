import {initializeApp,getApps} from 'firebase/app';
import {getAuth,GoogleAuthProvider,signInWithPopup,signInWithEmailAndPassword,sendPasswordResetEmail,signInAnonymously,signOut,browserSessionPersistence,setPersistence,connectAuthEmulator} from 'firebase/auth';
import {getFirestore,collection,doc,getDoc,getDocFromServer,getDocs,setDoc,runTransaction,onSnapshot,updateDoc,deleteDoc,query,where,limit,startAfter,serverTimestamp,connectFirestoreEmulator,type QueryDocumentSnapshot,type QueryConstraint} from 'firebase/firestore';
import {getStorage,ref,uploadBytes,deleteObject,getDownloadURL,getBlob,connectStorageEmulator} from 'firebase/storage';
import {initializeAppCheck,ReCaptchaEnterpriseProvider} from 'firebase/app-check';
import {z} from 'zod';
import {firebaseConfig} from './firebaseConfig';
import {requestPasswordReset} from './passwordReset';
import {deleteInquiryData} from './inquiryDeletion';
import {completeStaffLogin,isStaffRole,isRequestRole,decisionRole,type StaffRequest,type GoogleStaffResult} from './staffLogin';
import {demoVehicles} from './demoVehicles';
import {newestVehicleActivity} from './vehicleActivity';
import {applyPhotoOrder,validatePhotoOrder} from './vehiclePhotoOrder.js';
import {assertImageBytes,validatePhotos,MAX_VEHICLE_PHOTOS,MAX_PHOTO_BYTES,normalizeDownloadedImage} from './imageFiles';
import type {Vehicle,Inquiry} from './types';

const main=getApps().find(a=>a.name==='amz')||initializeApp(firebaseConfig,'amz');
const guest=getApps().find(a=>a.name==='amz-inquiry')||initializeApp(firebaseConfig,'amz-inquiry');
const auth=getAuth(main),guestAuth=getAuth(guest);
auth.languageCode='de';guestAuth.languageCode='de';
const db=getFirestore(main),guestDb=getFirestore(guest);
const storage=getStorage(main),guestStorage=getStorage(guest);
if(import.meta.env.DEV&&import.meta.env.VITE_FIREBASE_EMULATORS==='true'){
  for(const a of [auth,guestAuth]) connectAuthEmulator(a,'http://127.0.0.1:9099',{disableWarnings:true});
  for(const d of [db,guestDb])connectFirestoreEmulator(d,'127.0.0.1',8080);
  for(const s of [storage,guestStorage])connectStorageEmulator(s,'127.0.0.1',9199);
}else if(import.meta.env.VITE_FIREBASE_APPCHECK_SITE_KEY){
  for(const app of [main,guest])initializeAppCheck(app,{provider:new ReCaptchaEnterpriseProvider(import.meta.env.VITE_FIREBASE_APPCHECK_SITE_KEY),isTokenAutoRefreshEnabled:true});
}
const ready=Promise.all([setPersistence(auth,browserSessionPersistence),setPersistence(guestAuth,browserSessionPersistence)]);
const vehicleSchema=z.object({
  make:z.string().trim().min(1).max(80),model:z.string().trim().min(1).max(120),year:z.number().int().min(1900).max(2100),mileage:z.number().int().min(0).max(2000000),
  fuel:z.string().max(40),transmission:z.string().max(40),price:z.number().min(0).max(10000000),power:z.number().int().min(0).max(3000),color:z.string().max(80),body:z.string().max(80),description:z.string().max(10000),status:z.enum(['available','reserved','sold','draft']),demo:z.boolean().default(false),registration:z.string().regex(/^(?:[0-9]{4}-(?:0[1-9]|1[0-2]))?$/).optional(),trim:z.string().max(180).optional(),equipment:z.string().max(10000).optional(),doors:z.number().int().min(1).max(10).optional(),seats:z.number().int().min(1).max(30).optional(),owners:z.number().int().min(0).max(100).optional(),stockNumber:z.string().max(80).optional(),emissionClass:z.string().max(40).optional(),drive:z.string().max(40).optional(),vehicleCondition:z.string().max(160).optional(),taxLabel:z.string().max(160).optional(),financeMode:z.enum(['none','finance','leasing','both']).optional(),financeAnnual:z.number().min(0).max(30).optional(),financeMonths:z.number().int().min(12).max(120).optional(),financeDownPct:z.number().int().min(0).max(90).optional(),financeBalloonPct:z.number().int().min(0).max(50).optional(),leaseMonthly:z.number().min(0).max(1000000).optional(),leaseMonths:z.number().int().min(12).max(120).optional(),leaseDown:z.number().min(0).max(10000000).optional(),leaseKmYear:z.number().int().min(0).max(200000).optional(),financeNote:z.string().max(1000).optional(),
  photoPaths:z.array(z.string().regex(/^[a-f0-9-]{36}\.(jpg|png|webp|avif)$/)).max(MAX_VEHICLE_PHOTOS).optional(),
});
const inquirySchema=z.object({kind:z.enum(['ankauf','suchauftrag','kontakt']),consent:z.literal(true),data:z.record(z.string().max(50),z.string().max(3000)).refine(d=>Object.keys(d).length<=25&&!!d.name?.trim()&&z.email().safeParse(d.email).success)});
const bodyForm=(init?:RequestInit)=>{if(!(init?.body instanceof FormData))throw Error('Ungültige Eingabe.');const fd=init.body;return {payload:JSON.parse(String(fd.get('payload'))),files:fd.getAll('photos').filter((x):x is File=>x instanceof File)}};
const jsonBody=(init?:RequestInit)=>JSON.parse(String(init?.body||'{}'));
async function staff(){
 await ready;await auth.authStateReady();
 const u=auth.currentUser;if(!u||u.isAnonymous)throw Error('Bitte anmelden.');
 const record=await getDocFromServer(doc(db,'staff',u.uid));
 const role=record.data()?.role;
 if(!isStaffRole(role)){await signOut(auth);throw Error('Dieser Zugang ist nicht für die Verwaltung freigegeben.')}
 return {username:u.email||u.uid,role,uid:u.uid};
}
async function googleStaffLogin():Promise<GoogleStaffResult>{
 await ready;
 const provider=new GoogleAuthProvider();provider.setCustomParameters({prompt:'select_account'});
 const {user}=await signInWithPopup(auth,provider);
 try{
  const target=doc(db,'staff',user.uid);
  const current=await getDocFromServer(target);
  let role:unknown=current.data()?.role;
  if(!current.exists()){
   if(!user.email||!user.emailVerified)throw Error('Bitte verwenden Sie ein bestätigtes Google-Konto.');
   // A concurrent login cannot overwrite a decision or create a second request.
   role=await runTransaction(db,async transaction=>{
    const existing=await transaction.get(target);
    if(existing.exists())return existing.data().role;
    transaction.set(target,{role:'pending',email:user.email,requestedAt:serverTimestamp()});
    return 'pending';
   });
  }
  if(isStaffRole(role))return {kind:'approved',user:{username:user.email||user.uid,role,uid:user.uid}};
  if(role==='pending'||role==='rejected'||role==='revoked'){
   await signOut(auth);return {kind:'request',role};
  }
  throw Error('Dieser Zugang ist nicht für die Verwaltung freigegeben.');
 }catch(error){await signOut(auth).catch(()=>{});throw error}
}
function staffRequest(row:QueryDocumentSnapshot):StaffRequest|null{
 const data=row.data();if(!isRequestRole(data.role)||typeof data.email!=='string'||!data.requestedAt?.toDate)return null;
 return {uid:row.id,email:data.email,role:data.role,requestedAt:data.requestedAt.toDate().toISOString(),decidedAt:data.decidedAt?.toDate?.().toISOString()};
}
export async function watchStaffRequests(report:(requests:StaffRequest[],capped:boolean)=>void,failed:(message:string)=>void):Promise<()=>void>{
 await owner();let pending:StaffRequest[]|null=null,decided:StaffRequest[]|null=null,cappedPending=false,cappedDecided=false;
 const publish=()=>{if(pending&&decided)report([...new Map([...pending,...decided].map(row=>[row.uid,row])).values()].sort((a,b)=>b.requestedAt.localeCompare(a.requestedAt)),cappedPending||cappedDecided)};
 const bad=()=>failed('Mitarbeiterzugänge konnten nicht geladen werden. Bitte aktualisieren Sie die Seite.');
 const pendingStop=onSnapshot(query(collection(db,'staff'),where('role','==','pending'),limit(100)),snapshot=>{pending=snapshot.docs.map(staffRequest).filter((x):x is StaffRequest=>!!x);cappedPending=snapshot.size===100;publish()},bad);
 const decidedStop=onSnapshot(query(collection(db,'staff'),where('role','in',['employee','rejected','revoked']),limit(100)),snapshot=>{decided=snapshot.docs.map(staffRequest).filter((x):x is StaffRequest=>!!x);cappedDecided=snapshot.size===100;publish()},bad);
 return ()=>{pendingStop();decidedStop()};
}
export async function watchOwnStaffAccess(uid:string,revoked:()=>void):Promise<()=>void>{
 await ready;await auth.authStateReady();if(auth.currentUser?.uid!==uid)return ()=>{};
 // Ignore cache-only snapshots: the server's role controls access.
 return onSnapshot(doc(db,'staff',uid),{includeMetadataChanges:true},snapshot=>{if(!snapshot.metadata.fromCache&&!isStaffRole(snapshot.data()?.role))revoked()},()=>{});
}
async function reviewStaffRequest(uid:string,decision:unknown){
 const reviewer=await owner();if(uid===reviewer.uid)throw Error('Der eigene Zugang kann nicht geändert werden.');
 if(!uid||uid.includes('/'))throw Error('Ungültiger Zugang.');
 await runTransaction(db,async transaction=>{
  const target=doc(db,'staff',uid),current=await transaction.get(target),data=current.data();
  const role=decisionRole(data?.role,decision);
  if(!current.exists()||!role||!data?.requestedAt||typeof data.email!=='string')throw Error('Diese Zugriffsanfrage kann nicht mehr geändert werden.');
  transaction.update(target,{role,decidedAt:serverTimestamp(),decidedBy:reviewer.uid});
 });
 return {ok:true};
}
async function owner(){const s=await staff();if(s.role!=='owner')throw Error('Nur der Inhaber darf diesen Vorgang ausführen.');return s}
async function collect(name:string,...constraints:QueryConstraint[]){
  const rows:QueryDocumentSnapshot[]=[];let cursor:QueryDocumentSnapshot|undefined;
  do{const page=await getDocs(query(collection(db,name),...constraints,limit(100),...(cursor?[startAfter(cursor)]:[])));rows.push(...page.docs);cursor=page.size===100?page.docs.at(-1):undefined}while(cursor);
  return rows;
}
async function viewVehicle(id:string,d:Record<string,any>):Promise<Vehicle>{
  const paths:string[]=Array.isArray(d.photoPaths)?d.photoPaths:[];
  // Retain index alignment if an image was lost or access was changed.
  const photos=await Promise.all(paths.map(p=>getDownloadURL(ref(storage,'vehicles/'+id+'/'+p)).catch(()=>'')));
  return {...d,_id:id,photos,photoPaths:paths,createdAt:d.createdAt?.toDate?.().toISOString()||'',updatedAt:d.updatedAt?.toDate?.().toISOString()||''} as Vehicle;
}
// Public reads must remain limited to 100 documents per query (Firestore rules).
// Live pages follow the same document order/cursors as collect(). If a page
// boundary changes, recreate only the subsequent subscriptions.
export function watchPublicVehicles(onStock:(rows:Vehicle[])=>void,onError:()=>void){
  type Page={cursorId:string;stop:()=>void;revision:number;views:Map<string,Promise<Vehicle>>;rows?:Vehicle[]};
  const pages:Page[]=[];
  let active=true;
  const discardAfter=(index:number)=>{
    for(const page of pages.splice(index+1)){page.stop();page.views.clear()}
  };
  const publish=()=>{
    if(!active||pages.some(p=>!p.rows))return;
    const rows=[...new Map(pages.flatMap(p=>p.rows!).map(v=>[v._id,v])).values()];
    onStock(newestVehicleActivity(rows));
  };
  function subscribe(index:number,cursor?:QueryDocumentSnapshot){
    const page:Page={cursorId:cursor?.id||'',stop:()=>{},revision:0,views:new Map()};
    pages[index]=page;
    page.stop=onSnapshot(query(collection(db,'vehicles'),where('status','==','available'),limit(100),...(cursor?[startAfter(cursor)]:[])),snapshot=>{
      if(!active||pages[index]!==page)return;
      const revision=++page.revision;
      page.rows=undefined;
      const last=snapshot.size===100?snapshot.docs.at(-1):undefined;
      if(last&&pages[index+1]?.cursorId!==last.id){discardAfter(index);subscribe(index+1,last)}
      else if(!last)discardAfter(index);
      // Re-resolve photos only for changed documents.
      for(const change of snapshot.docChanges()){
        if(change.type==='removed')page.views.delete(change.doc.id);
        else page.views.set(change.doc.id,viewVehicle(change.doc.id,change.doc.data()));
      }
      const rows=snapshot.docs.map(d=>{
        let view=page.views.get(d.id);
        if(!view){view=viewVehicle(d.id,d.data());page.views.set(d.id,view)}
        return view;
      });
      Promise.all(rows).then(values=>{
        if(active&&pages[index]===page&&revision===page.revision){page.rows=values;publish()}
      }).catch(()=>{if(active&&pages[index]===page&&revision===page.revision)onError()});
    },()=>{++page.revision;if(active&&pages[index]===page)onError()});
  }
  subscribe(0);
  return ()=>{active=false;discardAfter(-1)};
}
async function saveVehicle(id:string|undefined,init?:RequestInit){
  await staff();const {payload,files}=bodyForm(init),parsed=vehicleSchema.parse(payload);
  const target=id?doc(db,'vehicles',id):doc(collection(db,'vehicles'));
  const old=id?await getDoc(target):undefined;
  if(id&&!old?.exists())throw Error('Fahrzeug nicht gefunden.');
  const previous:string[]=old?.data()?.photoPaths||[];
  const kept=parsed.photoPaths??previous;if(kept.some(p=>!previous.includes(p))||new Set(kept).size!==kept.length)throw Error('Ungültige Fotoauswahl.');
  validatePhotos(files,kept.length,MAX_VEHICLE_PHOTOS);
  const order=validatePhotoOrder(payload.photoOrder,kept.length+files.length);
  // A save with unchanged listing data and photos should not promote the card.
  if(old?.exists()&&!files.length){
    const previousFields=vehicleSchema.safeParse(old.data());
    if(previousFields.success&&JSON.stringify({...previousFields.data,photoPaths:previous})===JSON.stringify({...parsed,photoPaths:applyPhotoOrder(kept,order)}))
      return viewVehicle(target.id,old.data());
  }
  const ext=await Promise.all(files.map(assertImageBytes)),uploaded:string[]=[];
  try{
    for(let i=0;i<files.length;i++){const name=crypto.randomUUID()+'.'+ext[i];await uploadBytes(ref(storage,'vehicles/'+target.id+'/'+name),files[i],{contentType:files[i].type});uploaded.push(name)}
    const {photoPaths:_,...fields}=parsed;
    await setDoc(target,{...fields,photoPaths:applyPhotoOrder([...kept,...uploaded],order),createdAt:old?.data()?.createdAt||serverTimestamp(),updatedAt:serverTimestamp()});
  }catch(e){await Promise.allSettled(uploaded.map(p=>deleteObject(ref(storage,'vehicles/'+target.id+'/'+p))));throw e}
  await Promise.allSettled(previous.filter(p=>!kept.includes(p)).map(p=>deleteObject(ref(storage,'vehicles/'+target.id+'/'+p))));
  return viewVehicle(target.id,(await getDoc(target)).data()!);
}
async function submitInquiry(init?:RequestInit){
 const {payload,files}=bodyForm(init),p=inquirySchema.parse(payload),d=p.data;
 if(p.kind==='ankauf'&&(!d.make||!d.model||!d.year||!d.mileage||!d.fuel||!d.condition))throw Error('Bitte vervollständigen Sie die Fahrzeugdaten.');
 if(p.kind!=='ankauf'&&!d.message?.trim())throw Error('Bitte geben Sie Ihre Nachricht ein.');
 validatePhotos(files);await Promise.all(files.map(assertImageBytes));
 await ready;await guestAuth.authStateReady();
 // A separate guest Auth instance leaves the employee's personal session untouched.
 // One document and eight numbered files per anonymous UID. Fresh UID for each request.
 if(guestAuth.currentUser)await signOut(guestAuth);
 const u=(await signInAnonymously(guestAuth)).user,uploaded:string[]=[];
 try{
   for(let i=0;i<files.length;i++){const slot=String(i);await uploadBytes(ref(guestStorage,'inquiryUploads/'+u.uid+'/'+slot),files[i],{contentType:files[i].type,contentDisposition:'attachment'});uploaded.push(slot)}
   await setDoc(doc(guestDb,'inquiries',u.uid),{kind:p.kind,data:d,photos:uploaded,status:'new',consentAt:serverTimestamp(),createdAt:serverTimestamp()});
 }catch(e){await Promise.allSettled(uploaded.map(slot=>deleteObject(ref(guestStorage,'inquiryUploads/'+u.uid+'/'+slot))));throw e}
 finally{await signOut(guestAuth).catch(()=>{})}
 return {ok:true};
}
export async function readFirebaseInquiryPhoto(id:string,slot:string){
 await ready;await auth.authStateReady();
 if(!auth.currentUser||auth.currentUser.isAnonymous)throw Error('Bitte anmelden.');
 if(!id||id.includes('/')||! /^[0-7]$/.test(slot))throw Error('Ungültiger Fotoverweis.');
 // The authenticated Storage request enforces the staff rule. No public download token.
 const blob=await getBlob(ref(storage,'inquiryUploads/'+id+'/'+slot),MAX_PHOTO_BYTES+1);
 return normalizeDownloadedImage(blob);
}
export async function firebaseApi(url:string,init?:RequestInit):Promise<unknown>{
 const method=init?.method||'GET';
 if(url==='/vehicles'&&method==='GET'){
  const rows=await collect('vehicles',where('status','==','available'));
  const data=await Promise.all(rows.map(r=>viewVehicle(r.id,r.data())));return newestVehicleActivity(data);
 }
 if(url.startsWith('/vehicles/')&&method==='GET'){
  const id=decodeURIComponent(url.slice('/vehicles/'.length)),r=await getDoc(doc(db,'vehicles',id));
  if(!r.exists()||r.data().status!=='available')throw Error('Fahrzeug nicht gefunden.');return viewVehicle(id,r.data());
 }
 if(url==='/inquiries'&&method==='POST')return submitInquiry(init);
 if(url==='/session')return staff();
 if(url==='/login'&&method==='POST'){
  await ready;const {username,password}=jsonBody(init);
  await signInWithEmailAndPassword(auth,String(username).trim(),String(password));
  return completeStaffLogin(staff,()=>signOut(auth));
 }
 if(url==='/login/google'&&method==='POST')return googleStaffLogin();
 if(url.startsWith('/admin/staff/')&&method==='PATCH')return reviewStaffRequest(decodeURIComponent(url.slice('/admin/staff/'.length)),jsonBody(init).decision);
 if(url==='/password-reset'&&method==='POST'){
  auth.languageCode='de';
  return requestPasswordReset(jsonBody(init).email,email=>sendPasswordResetEmail(auth,email));
 }
 if(url==='/logout'){await signOut(auth);return {ok:true}}
 if(url==='/admin/seed'&&method==='POST'){
  await owner();let count=0;
  for(const v of demoVehicles){const target=doc(db,'vehicles',v._id);if((await getDoc(target)).exists())continue;const fields=vehicleSchema.parse(v);const {photoPaths:_,...rest}=fields;await setDoc(target,{...rest,photoPaths:[],createdAt:serverTimestamp(),updatedAt:serverTimestamp()});count++}
  return {count};
 }
 if(url==='/admin/vehicles'&&method==='GET'){
  await staff();const rows=await collect('vehicles');return newestVehicleActivity(await Promise.all(rows.map(r=>viewVehicle(r.id,r.data()))));
 }
 if(url==='/admin/vehicles'&&method==='POST')return saveVehicle(undefined,init);
 if(url.startsWith('/admin/vehicles/')){
  const id=decodeURIComponent(url.slice('/admin/vehicles/'.length));
  if(method==='PATCH')return saveVehicle(id,init);
  if(method==='DELETE'){
   await owner();const target=doc(db,'vehicles',id),r=await getDoc(target);if(!r.exists())throw Error('Fahrzeug nicht gefunden.');
   await deleteDoc(target);await Promise.allSettled((r.data().photoPaths||[]).map((p:string)=>deleteObject(ref(storage,'vehicles/'+id+'/'+p))));return {ok:true};
  }
 }
 if(url==='/admin/inquiries'&&method==='GET'){
  await staff();const rows=await collect('inquiries');
  return rows.map(r=>{const d=r.data();return {_id:r.id,kind:d.kind,name:d.data.name,email:d.data.email,phone:d.data.phone,data:d.data,status:d.status,createdAt:d.createdAt?.toDate().toISOString()||'',photos:d.photos} as Inquiry}).sort((a,b)=>b.createdAt.localeCompare(a.createdAt));
 }
 if(url.startsWith('/admin/inquiries/')&&method==='PATCH'){
  await staff();const {status}=jsonBody(init);if(!['new','processing','closed'].includes(status))throw Error('Ungültiger Status.');
  await updateDoc(doc(db,'inquiries',decodeURIComponent(url.slice('/admin/inquiries/'.length))),{status});return {ok:true};
 }
 if(url.startsWith('/admin/inquiries/')&&method==='DELETE'){
  await owner();
  const id=decodeURIComponent(url.slice('/admin/inquiries/'.length));
  if(!id||id.includes('/'))throw Error('Ungültige Anfrage.');
  const target=doc(db,'inquiries',id),record=await getDocFromServer(target);
  if(!record.exists())return {ok:true};
  await deleteInquiryData(record.data().photos,slot=>deleteObject(ref(storage,'inquiryUploads/'+id+'/'+slot)),()=>deleteDoc(target));
  return {ok:true};
 }
 throw Error('Nicht gefunden.');
}
