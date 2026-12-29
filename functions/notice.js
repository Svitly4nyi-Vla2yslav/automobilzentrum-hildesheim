import {createHash} from 'node:crypto';

const kinds = Object.freeze({ankauf:'Fahrzeugankauf', suchauftrag:'Suchauftrag', kontakt:'Kontakt / Kauf'});
const adminUrl = 'https://automobilzentrum-hildesheim.netlify.app/admin';

// Only the fixed subject, kind and dashboard URL leave Firebase. Never forward the
// Firestore snapshot, customer details, messages, file URLs or credentials.
export function makeNotice(kind, from, to) {
  if (!Object.hasOwn(kinds,kind)) return null;
  if (!from?.trim() || !to?.trim()) throw new Error('Notification sender/recipient missing.');
  return {
    from:from.trim(), to:[to.trim()],
    subject:'AMZ – Neue Anfrage: '+kinds[kind],
    text:'Eine neue Anfrage ('+kinds[kind]+') ist eingegangen.\n\nBitte melden Sie sich im geschützten Mitarbeiterbereich an:\n'+adminUrl+'\n\nAutomobilzentrum Hildesheim'
  };
}

export async function sendNotice({kind,eventId,eventTime,from,to,key,send=fetch,now=Date.now()}) {
  const age=now-Date.parse(eventTime);
  // Stay within Resend's 24-hour idempotency window, also for delayed deliveries.
  if (!Number.isFinite(age)||age>=23*60*60*1000||age< -60*1000) return 'expired';
  const notice=makeNotice(kind,from,to);
  if (!notice) return 'ignored';
  if (!key?.trim()) throw new Error('Notification API key missing.');
  const idempotencyKey='amz-inquiry-'+createHash('sha256').update(eventId).digest('hex');
  let response;
  try {
    response=await send('https://api.resend.com/emails',{
      method:'POST',
      headers:{'Authorization':'Bearer '+key,'Content-Type':'application/json','Idempotency-Key':idempotencyKey},
      body:JSON.stringify(notice),
      signal:AbortSignal.timeout(10000)
    });
  } catch {
    // Don't log provider request errors, which may contain secrets.
    throw new Error('Temporary notification transport failure.');
  }
  if (response.ok) return 'sent';
  // Retry only transient rate-limits/conflicts/outages. Never retry invalid credentials,
  // invalid addresses or other permanent errors. No response body goes into logs.
  if ([409,425,429].includes(response.status)||response.status>=500) throw new Error('Temporary notification provider failure ('+response.status+').');
  return 'rejected:'+response.status;
}
