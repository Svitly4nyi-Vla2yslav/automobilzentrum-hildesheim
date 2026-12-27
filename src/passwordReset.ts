import {z} from 'zod';

// A successful response must not reveal whether the employee account exists.
export async function requestPasswordReset(email:unknown,send:(email:string)=>Promise<void>):Promise<{ok:true}>{
 const parsed=z.email().safeParse(typeof email==='string'?email.trim():'');
 if(!parsed.success)throw Error('Bitte geben Sie eine gültige E-Mail-Adresse ein.');
 try{await send(parsed.data)}catch(e){if((e as {code?:string})?.code!=='auth/user-not-found')throw e}
 return {ok:true};
}
