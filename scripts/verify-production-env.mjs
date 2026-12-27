// Netlify previews can use the isolated demo; never silently deploy it as production.
if (process.env.CONTEXT === 'production') {
  const required = [
    'VITE_DATA_MODE', 'VITE_FIREBASE_API_KEY', 'VITE_FIREBASE_AUTH_DOMAIN',
    'VITE_FIREBASE_PROJECT_ID', 'VITE_FIREBASE_STORAGE_BUCKET',
    'VITE_FIREBASE_APP_ID', 'VITE_FIREBASE_MESSAGING_SENDER_ID',
  ];
  const missing = required.filter(name => !process.env[name]?.trim());
  if (missing.length || process.env.VITE_DATA_MODE !== 'firebase' || process.env.VITE_FIREBASE_EMULATORS === 'true') {
    console.error('Production requires valid Firebase environment variables in Netlify. Missing:', missing.join(', ') || 'none', 'Check Firebase mode and disable emulators.');
    process.exit(1);
  }
  console.log('Firebase production environment: all required variable names present.');
}
