export const germanMonths=['Januar','Februar','März','April','Mai','Juni','Juli','August','September','Oktober','November','Dezember'] as const;
export type RegistrationParts={month:string;year:string};
export function splitRegistration(value:string):RegistrationParts{
 const match=/^((?:19|20)\d{2}|2100)-(0[1-9]|1[0-2])$/.exec(value);
 return match?{year:match[1],month:match[2]}:{year:'',month:''};
}
export function joinRegistration({year,month}:RegistrationParts):string{
 return /^(?:(?:19|20)\d{2}|2100)$/.test(year)&&/^(?:0[1-9]|1[0-2])$/.test(month)?`${year}-${month}`:'';
}
export function registrationYears(currentYear:number,selectedYear:string):number[]{
 const end=Math.min(2100,Math.max(1900,currentYear+1,Number(selectedYear)||0));
 return Array.from({length:end-1900+1},(_,i)=>end-i);
}
