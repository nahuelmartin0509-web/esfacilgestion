import React, { createContext, useContext, useEffect, useState } from 'react';
import { authService } from '../services/authService';
import { isFirebaseConfigured } from '../firebase/config';

const AuthContext = createContext(null);

function buildInitials(name, email) {
  const source = (name || email || 'EF').trim();
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

export function AuthProvider({ children }) {
  const [firebaseUser, setFirebaseUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [status, setStatus] = useState(isFirebaseConfigured ? 'loading' : 'unauthenticated');
  // status: 'loading' | 'unauthenticated' | 'unauthorized' | 'authorized'
  const [denyReason, setDenyReason] = useState('');
  const [authError, setAuthError] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    if (!isFirebaseConfigured) {
      setStatus('unauthenticated');
      return undefined;
    }

    let cancelled = false;

    const unsubscribe = authService.subscribeAuthState(async (fbUser) => {
      if (cancelled) return;

      if (!fbUser) {
        setFirebaseUser(null);
        setProfile(null);
        setDenyReason('');
        setStatus('unauthenticated');
        return;
      }

      setFirebaseUser(fbUser);
      setStatus('loading');
      setDenyReason('');

      const result = await authService.fetchUserProfile(fbUser.uid);
      if (cancelled) return;

      if (result.error) {
        setProfile(null);
        setDenyReason(result.error);
        setStatus('unauthorized');
        return;
      }

      if (!result.exists) {
        setProfile(null);
        setDenyReason(
          'Tu cuenta inició sesión correctamente, pero no existe un documento en Firestore para este usuario (users/{uid}).'
        );
        setStatus('unauthorized');
        return;
      }

      if (result.role !== 'admin') {
        setProfile(result.data);
        setDenyReason(
          `Tu usuario tiene el rol "${result.role || 'sin rol'}". Solo las cuentas con role === "admin" pueden acceder a este panel.`
        );
        setStatus('unauthorized');
        return;
      }

      setProfile(result.data);
      setDenyReason('');
      setStatus('authorized');
    });

    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, []);

  const loginWithEmail = async (email, password) => {
    setAuthError('');
    setActionLoading(true);
    try {
      await authService.loginWithEmail(email, password);
    } catch (err) {
      setAuthError(err.message || 'No se pudo iniciar sesión.');
      throw err;
    } finally {
      setActionLoading(false);
    }
  };

  const logout = async () => {
    setActionLoading(true);
    setAuthError('');
    try {
      await authService.logout();
      setFirebaseUser(null);
      setProfile(null);
      setDenyReason('');
      setStatus('unauthenticated');
    } catch (err) {
      setAuthError(err.message || 'No se pudo cerrar la sesión.');
    } finally {
      setActionLoading(false);
    }
  };

  const user = firebaseUser
    ? {
        uid: firebaseUser.uid,
        email: firebaseUser.email || '',
        name: profile?.name || firebaseUser.displayName || 'Administrador EsFácil',
        role: profile?.role || null,
        avatarInitials: buildInitials(
          profile?.name || firebaseUser.displayName,
          firebaseUser.email
        ),
      }
    : null;

  return (
    <AuthContext.Provider
      value={{
        user,
        firebaseUser,
        profile,
        status,
        denyReason,
        authError,
        actionLoading,
        isConfigured: isFirebaseConfigured,
        isLoadingAuth: status === 'loading',
        isAuthenticated: Boolean(firebaseUser),
        isAdmin: status === 'authorized',
        loginWithEmail,
        logout,
        clearError: () => setAuthError(''),
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth debe usarse dentro de AuthProvider');
  return ctx;
}
