import {test} from 'node:test';
import assert from 'node:assert/strict';
import {makeNotice,sendNotice} from './notice.js';

const config={kind:'ankauf',eventId:'fixture-event',eventTime:'2026-12-29T00:00:00Z',now:Date.parse('2026-12-29T00:00:01Z'),from:'AMZ <notice@example.com>',to:'staff@example.com',key:'fixture-not-a-real-key'};
test('all supported inquiry kinds have a fixed notification body',()=>{
  for(const kind of ['ankauf','kontakt','suchauftrag']){
    const notice=makeNotice(kind,config.from,config.to);
    assert.deepEqual(notice.to,[config.to]);
    assert.match(notice.text,/https:\/\/automobilzentrum-hildesheim.netlify.app\/admin/);
    assert.equal(Object.keys(notice).length,4);
  }
  assert.equal(makeNotice('unknown',config.from,config.to),null);
});
test('request is minimal and duplicate deliveries reuse the same idempotency key',async()=>{
  const requests=[];
  const send=async(url,request)=>{requests.push({url,request});return {ok:true,status:200}};
  await sendNotice({...config,send,personalData:'must not be forwarded',photos:['private']});
  await sendNotice({...config,send});
  assert.equal(requests[0].request.headers['Idempotency-Key'],requests[1].request.headers['Idempotency-Key']);
  assert.doesNotMatch(requests[0].request.body,/personalData|private|fixture-event|fixture-not-a-real-key/);
  assert.equal(requests[0].url,'https://api.resend.com/emails');
});
test('transient errors retry, permanent errors are not retried',async()=>{
  await assert.rejects(sendNotice({...config,send:async()=>({ok:false,status:503})}),/Temporary/);
  assert.equal(await sendNotice({...config,send:async()=>({ok:false,status:401})}),'rejected:401');
});
test('expired events do not send',async()=>{
  assert.equal(await sendNotice({...config,now:config.now+24*60*60*1000,send:async()=>{throw Error('must not send')}}),'expired');
});
