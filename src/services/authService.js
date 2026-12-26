import { onAuthStateChanged, signInWithEmailAndPassword, signOut } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { auth, db, isFirebaseConfigured } from '../firebase/config';

/**
 * Traduce códigos de error de Firebase Auth y Firestore a español natural (Argentina).
 */
export function mapFirebaseAuthError(error) {
  const code = error?.code || '';
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'El correo o la contraseña son incorrectos. Verificá tus datos e intentá nuevamente.';
    case 'auth/invalid-email':
      return 'El formato del correo electrónico no es válido.';
    case 'auth/user-disabled':
      return 'Esta cuenta se encuentra deshabilitada en Firebase Authentication.';
    case 'auth/too-many-requests':
      return 'Demasiados intentos fallidos. Esperá unos minutos antes de volver a intentar.';
    case 'auth/network-request-failed':
      return 'Error de conexión. Verificá tu acceso a internet e intentá de nuevo.';
    case 'auth/api-key-not-valid':
    case 'auth/invalid-api-key':
    case 'auth/configuration-not-found':
      return 'Las credenciales de Firebase en .env.local no son válidas o están incompletas. Completalas y reiniciá el servidor.';
    case 'permission-denied':
      return 'Firestore bloqueó la lectura del perfil de usuario (permission-denied). Revisá las reglas de seguridad de la colección users.';
    case 'unavailable':
      return 'No se pudo conectar con Firestore en este momento. Verificá tu conexión.';
    default:
      return error?.message || 'Ocurrió un error al iniciar sesión. Intentá nuevamente.';
  }
}

export const authService = {
  subscribeAuthState(callback) {
    if (!auth) {
      callback(null);
      return () => {};
    }
    return onAuthStateChanged(auth, callback);
  },

  async loginWithEmail(email, password) {
    if (!isFirebaseConfigured || !auth) {
      throw new Error(
        'Faltan las variables VITE_FIREBASE_* en este entorno. Cargalas en Vercel (Settings → Environment Variables) y hacé Redeploy, o revisá .env.local en local.'
      );
    }
    try {
      const credential = await signInWithEmailAndPassword(auth, email.trim(), password);
      return credential.user;
    } catch (error) {
      throw new Error(mapFirebaseAuthError(error));
    }
  },

  async fetchUserProfile(uid) {
    if (!db) {
      return {
        exists: false,
        data: null,
        role: null,
        error: 'Firestore no está inicializado por falta de variables de entorno.',
      };
    }
    try {
      const ref = doc(db, 'users', uid);
      const snap = await getDoc(ref);
      if (!snap.exists()) {
        return { exists: false, data: null, role: null, error: null };
      }
      const data = snap.data() || {};
      return {
        exists: true,
        data,
        role: data.role || null,
        error: null,
      };
    } catch (error) {
      return {
        exists: false,
        data: null,
        role: null,
        error: mapFirebaseAuthError(error),
      };
    }
  },

  async logout() {
    if (!auth) return;
    await signOut(auth);
  },
};
