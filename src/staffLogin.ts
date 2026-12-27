/** Both identity providers must pass the same Firestore staff authorization. */
export async function completeStaffLogin<T>(authorize:()=>Promise<T>, logout:()=>Promise<void>):Promise<T>{
 try{return await authorize()}catch(error){await logout().catch(()=>{});throw error}
}

export type StaffRequestRole='pending'|'employee'|'rejected'|'revoked';
export type StaffDecision='approve'|'reject'|'revoke';
export type StaffUser={username:string;role:string;uid?:string};
export type GoogleStaffResult={kind:'approved';user:StaffUser}|{kind:'request';role:'pending'|'rejected'|'revoked'};
export type StaffRequest={uid:string;email:string;role:StaffRequestRole;requestedAt:string;decidedAt?:string};
export const isStaffRole=(role:unknown):role is 'owner'|'employee'=>role==='owner'||role==='employee';
export const isRequestRole=(role:unknown):role is StaffRequestRole=>role==='pending'||role==='employee'||role==='rejected'||role==='revoked';
export function decisionRole(current:unknown,decision:unknown):StaffRequestRole|null{
 if(decision==='approve'&&(current==='pending'||current==='rejected'||current==='revoked'))return 'employee';
 if(decision==='reject'&&current==='pending')return 'rejected';
 if(decision==='revoke'&&current==='employee')return 'revoked';
 return null;
}
export function requestStatusMessage(role:'pending'|'rejected'|'revoked'){
 return role==='pending'?'Ihre Zugriffsanfrage wartet auf die Freigabe durch den Inhaber. Melden Sie sich nach der Bestätigung erneut mit Google an.':role==='rejected'?'Ihre Zugriffsanfrage wurde abgelehnt. Bitte wenden Sie sich an die Geschäftsleitung.':'Ihr Zugang wurde entzogen. Bitte wenden Sie sich an die Geschäftsleitung.';
}
