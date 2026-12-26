const env=import.meta.env;
export const firebaseConfig={
  apiKey:env.VITE_FIREBASE_API_KEY||'',authDomain:env.VITE_FIREBASE_AUTH_DOMAIN||'',
  projectId:env.VITE_FIREBASE_PROJECT_ID||'',storageBucket:env.VITE_FIREBASE_STORAGE_BUCKET||'',
  appId:env.VITE_FIREBASE_APP_ID||'',messagingSenderId:env.VITE_FIREBASE_MESSAGING_SENDER_ID||'',
};
export const firebaseEnabled=env.VITE_DATA_MODE!=='express' && [
  firebaseConfig.apiKey,firebaseConfig.authDomain,firebaseConfig.projectId,firebaseConfig.storageBucket,firebaseConfig.appId
].every(Boolean);
export const firebaseRequested=env.VITE_DATA_MODE==='firebase'||(env.VITE_DATA_MODE!=='express'&&Boolean(firebaseConfig.projectId));
export const expressOnly=env.VITE_DATA_MODE==='express';
