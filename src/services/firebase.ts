import { initializeApp } from 'firebase/app';
import { getDatabase, type Database } from 'firebase/database';

// ============================================================
// 🔥 FIREBASE CONFIGURATION
// Replace these values with your own Firebase project config.
// The app works in LOCAL-ONLY mode when these are placeholders.
//
// HOW TO SETUP:
// 1. Go to https://console.firebase.google.com
// 2. Create a new project (free tier is enough)
// 3. Add a Web App → copy the config object
// 4. Enable Realtime Database (set rules to allow read/write)
// 5. Paste your config below
// ============================================================
const firebaseConfig = {
  apiKey: "AIzaSyD_example-placeholder-replace-me",
  authDomain: "mybudget-app.firebaseapp.com",
  databaseURL: "https://mybudget-app-default-rtdb.firebaseio.com",
  projectId: "mybudget-app",
  storageBucket: "mybudget-app.appspot.com",
  messagingSenderId: "000000000000",
  appId: "1:000000000000:web:0000000000000000"
};

// Auto-detect if Firebase is properly configured
const isConfigured = !firebaseConfig.apiKey.includes("placeholder");

let app: ReturnType<typeof initializeApp> | null = null;
let db: Database | null = null;

try {
  if (isConfigured) {
    app = initializeApp(firebaseConfig);
    db = getDatabase(app);
  }
} catch (err) {
  console.warn('Firebase init failed, running in local-only mode:', err);
}

export { db, isConfigured };
