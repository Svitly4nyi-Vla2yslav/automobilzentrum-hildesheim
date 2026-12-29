import {onDocumentCreated} from 'firebase-functions/v2/firestore';
import {defineSecret,defineString} from 'firebase-functions/params';
import {logger} from 'firebase-functions';
import {sendNotice} from './notice.js';

const resendKey=defineSecret('RESEND_API_KEY');
const sender=defineString('INQUIRY_NOTIFY_FROM');
const recipient=defineString('INQUIRY_NOTIFY_TO');

export const notifyNewInquiry=onDocumentCreated({
  document:'inquiries/{inquiryId}',
  region:'europe-west3',
  secrets:[resendKey],
  retry:true,
  maxInstances:1,
  concurrency:1,
  timeoutSeconds:30,
  memory:'256MiB'
},async event=>{
  if (!event.data?.exists) return;
  const from=sender.value(),to=recipient.value(),key=resendKey.value();
  if (!from?.trim()||!to?.trim()||!key?.trim()) {
    logger.error('Inquiry notification not configured.');
    return;
  }
  const result=await sendNotice({
    kind:event.data.get('kind'),
    eventId:event.id,eventTime:event.time,from,to,key
  });
  if (result==='sent') logger.info('Inquiry notification accepted by provider.');
  else if (result.startsWith('rejected:')) logger.error('Inquiry notification rejected by provider.',{status:result.split(':')[1]});
  else logger.info('Inquiry notification skipped.',{reason:result});
});
