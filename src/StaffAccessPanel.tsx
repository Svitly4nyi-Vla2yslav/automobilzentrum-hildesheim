import {Check,ShieldCheck,UserCircle,UserMinus,X} from '@phosphor-icons/react';
import type {StaffDecision,StaffRequest} from './staffLogin';
const labels={pending:'Wartet auf Freigabe',employee:'Freigegeben',rejected:'Abgelehnt',revoked:'Zugang entzogen'};
const date=(value:string)=>new Intl.DateTimeFormat('de-DE',{dateStyle:'medium',timeStyle:'short'}).format(new Date(value));
type Props={requests:StaffRequest[];loading:boolean;error:string;capped:boolean;reviewing:string|null;onReview:(request:StaffRequest,decision:StaffDecision)=>void};
export default function StaffAccessPanel({requests,loading,error,capped,reviewing,onReview}:Props){
 const pending=requests.filter(r=>r.role==='pending'),decided=requests.filter(r=>r.role!=='pending');
 function row(r:StaffRequest){return <article className="staff-request-row" key={r.uid}><span className="staff-avatar"><UserCircle size={25}/></span><div className="staff-request-id"><strong>{r.email}</strong><small>Beantragt am {date(r.requestedAt)}{r.decidedAt?` · Entscheidung ${date(r.decidedAt)}`:''}</small><span className={'crm-status '+(r.role==='pending'?'reserved':r.role==='employee'?'available':'')}>{labels[r.role]}</span></div><div className="staff-review-actions">
 {r.role!=='employee'&&<button type="button" className="admin-action staff-approve" disabled={!!reviewing} onClick={()=>onReview(r,'approve')}><Check size={18}/>{r.role==='pending'?'Freigeben':'Erneut freigeben'}</button>}
 {r.role==='pending'&&<button type="button" className="admin-action danger" disabled={!!reviewing} onClick={()=>onReview(r,'reject')}><X size={18}/> Ablehnen</button>}
 {r.role==='employee'&&<button type="button" className="admin-action danger" disabled={!!reviewing} onClick={()=>onReview(r,'revoke')}><UserMinus size={18}/> Zugang entziehen</button>}
 </div></article>}
 return <div className="staff-access"><p className="admin-helper staff-access-intro"><ShieldCheck size={23}/> Neue Google-Konten haben zunächst keinen Zugriff. Nur der Inhaber kann Mitarbeiter freigeben oder ihren Zugang entziehen.</p>{error&&<p role="alert" className="error">{error}</p>}{loading?<p role="status">Mitarbeiterzugänge werden geladen …</p>:<>
 <section className="crm-panel"><div className="crm-panel-head"><h2>Offene Zugriffsanfragen</h2><span className="crm-count">{pending.length}{pending.length===100?'+':''}</span></div>{pending.length?pending.map(row):<p>Keine offenen Zugriffsanfragen.</p>}</section>
 <section className="crm-panel"><div className="crm-panel-head"><h2>Entschiedene Anfragen</h2></div>{decided.length?decided.map(row):<p>Noch keine entschiedenen Anfragen.</p>}</section>
 {capped&&<p className="admin-helper">Je Liste werden bis zu 100 Einträge angezeigt. Weitere offene Anfragen erscheinen, sobald Einträge bearbeitet werden.</p>}
 </>}</div>;
}
