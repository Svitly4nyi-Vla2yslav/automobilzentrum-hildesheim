// A policy version change invalidates previous consent. Future optional providers
// must be gated on a new, specific consent version before any request or storage.
export type ConsentChoice='necessary'|'all';
export const CONSENT_KEY='amz-cookie-choice';
export const CONSENT_VERSION=1;
export const CONSENT_TTL=180*24*60*60*1000;

export function readConsent(storage?:Pick<Storage,'getItem'>,now=Date.now()):ConsentChoice|null {
  try {
    const raw=(storage??localStorage).getItem(CONSENT_KEY);
    if(!raw)return null;
    const data=JSON.parse(raw);
    if(data?.version!==CONSENT_VERSION||!Number.isFinite(data.savedAt)||data.savedAt>now||now-data.savedAt>=CONSENT_TTL)return null;
    return data.choice==='all'||data.choice==='necessary'?data.choice:null;
  }catch{return null;}
}
export function saveConsent(choice:ConsentChoice,storage?:Pick<Storage,'setItem'>,now=Date.now()) {
  try{(storage??localStorage).setItem(CONSENT_KEY,JSON.stringify({version:CONSENT_VERSION,choice,savedAt:now}));}
  catch{/* Browser storage can be disabled. The current page still honors the choice. */}
}
