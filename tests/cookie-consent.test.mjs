import test from 'node:test';
import assert from 'node:assert/strict';
import {CONSENT_KEY,CONSENT_VERSION,CONSENT_TTL,readConsent,saveConsent} from '../src/cookiePreference.ts';

const memory=()=>{const map=new Map();return {getItem:key=>map.get(key)??null,setItem:(key,value)=>map.set(key,value)};};
test('cookie preference starts unselected, retains either choice, and can be changed',()=>{
 const storage=memory(),now=1_000_000;
 assert.equal(readConsent(storage,now),null);
 saveConsent('necessary',storage,now);
 assert.equal(readConsent(storage,now+1),'necessary');
 saveConsent('all',storage,now+2);
 assert.equal(readConsent(storage,now+3),'all');
 saveConsent('necessary',storage,now+4);
 assert.equal(readConsent(storage,now+5),'necessary');
});
test('cookie preference expires or is invalidated on a policy change',()=>{
 const storage=memory(),now=1_000_000;
 saveConsent('all',storage,now);
 assert.equal(readConsent(storage,now+CONSENT_TTL-1),'all');
 assert.equal(readConsent(storage,now+CONSENT_TTL),null);
 for(const data of [{version:CONSENT_VERSION-1,choice:'all',savedAt:now},{version:CONSENT_VERSION,choice:'all',savedAt:now+1},{version:CONSENT_VERSION,choice:'invalid',savedAt:now}]){
  storage.setItem(CONSENT_KEY,JSON.stringify(data));
  assert.equal(readConsent(storage,now),null);
 }
 storage.setItem(CONSENT_KEY,'invalid json');
 assert.equal(readConsent(storage,now),null);
});
test('unavailable browser storage fails safely',()=>{
 const blocked={getItem(){throw Error('blocked')},setItem(){throw Error('blocked')}};
 assert.equal(readConsent(blocked),null);
 assert.doesNotThrow(()=>saveConsent('necessary',blocked));
});
