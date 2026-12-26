import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

/**
 * Configuración de Firebase para EsFácil Gestión (Plan gratuito Spark).
 * Solo inicializa Firebase App, Authentication (`auth`) y Cloud Firestore (`db`).
 * No inicializa Firebase Storage.
 *
 * Blindado contra variables de entorno faltantes (por ejemplo en un primer deploy
 * en Vercel antes de configurar Environment Variables) para evitar pantalla en blanco.
 */
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

function isValidEnvValue(val) {
  if (!val || typeof val !== 'string') return false;
  const trimmed = val.trim();
  return trimmed.length > 0 && trimmed !== '...' && !trimmed.startsWith('TU_');
}

export const isFirebaseConfigured =
  isValidEnvValue(firebaseConfig.apiKey) &&
  isValidEnvValue(firebaseConfig.authDomain) &&
  isValidEnvValue(firebaseConfig.projectId) &&
  isValidEnvValue(firebaseConfig.appId);

let app = null;
let auth = null;
let db = null;
let firebaseInitError = null;

if (isFirebaseConfigured) {
  try {
    app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
    auth = getAuth(app);
    db = getFirestore(app);
  } catch (err) {
    firebaseInitError = err?.message || 'Error al inicializar Firebase.';
    console.error('Error inicializando Firebase:', err);
  }
}

export { auth, db, firebaseInitError };
export default app;
