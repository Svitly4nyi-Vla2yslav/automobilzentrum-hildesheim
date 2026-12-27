/** Both identity providers must pass the same Firestore staff authorization. */
export async function completeStaffLogin<T>(authorize:()=>Promise<T>, logout:()=>Promise<void>):Promise<T>{
 try{return await authorize()}catch(error){await logout().catch(()=>{});throw error}
}
