import React, { useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { BrandLogo } from '../ui/BrandLogo';

export function LoginScreen() {
  const { loginWithEmail, actionLoading, authError, isConfigured, clearError } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email.trim() || !password) return;
    try {
      await loginWithEmail(email, password);
    } catch {
      // El error queda expuesto en authError desde AuthContext
    }
  };

  return (
    <div className="relative flex min-h-screen flex-col justify-between overflow-hidden bg-[#F8FAFC] px-4 py-8 sm:px-6">
      {/* Decoración sutil de marca */}
      <div className="pointer-events-none absolute -left-32 -top-32 h-96 w-96 rounded-full bg-blue-500/10 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-32 -right-32 h-96 w-96 rounded-full bg-orange-400/10 blur-3xl" />

      <div className="relative mx-auto flex w-full max-w-5xl items-center justify-between">
        <BrandLogo size="sm" subtitle="esfacil.online" />
        <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-[#64748B] shadow-card">
          <span
            className={`h-2 w-2 rounded-full ${
              isConfigured ? 'bg-emerald-500' : 'bg-[#F97316]'
            }`}
          />
          {isConfigured ? 'Firebase conectado' : 'Faltan variables VITE_FIREBASE_*'}
        </span>
      </div>

      <main className="relative mx-auto my-8 grid w-full max-w-5xl items-center gap-10 lg:grid-cols-12">
        {/* Columna izquierda: Presentación minimalista */}
        <div className="hidden space-y-6 lg:col-span-6 lg:block">
          <div className="inline-flex items-center gap-2 rounded-full border border-blue-100 bg-blue-50/80 px-3.5 py-1.5 text-xs font-semibold text-[#1D4ED8]">
            <Sparkles className="h-3.5 w-3.5" />
            Gestión Operativa, Ventas y Finanzas
          </div>

          <h1 className="text-4xl font-extrabold leading-[1.12] tracking-tight text-[#0F172A]">
            Todo el pulso de{' '}
            <span className="bg-gradient-to-r from-[#1D4ED8] via-[#2563EB] to-[#60A5FA] bg-clip-text text-transparent">
              EsFácil
            </span>{' '}
            en tiempo real.
          </h1>

          <p className="max-w-md text-base leading-relaxed text-[#64748B]">
            Organizá tus tareas diarias por cliente, controlá el esquema de cobros 60% / 40% sincronizado en el calendario y seguí cada cierre comercial desde Firestore en la nube.
          </p>

          <div className="grid grid-cols-2 gap-3 pt-2">
            {[
              { label: 'Cobros 60% / 40%', desc: 'Sincronizados al calendario' },
              { label: 'Pipeline por cliente', desc: 'Propuesta a Venta en 1 clic' },
              { label: 'CRM de Cierres', desc: 'Reemplazo directo de IG' },
              { label: 'Firebase Spark', desc: 'Auth + Firestore en tiempo real' },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-2xl border border-[#E2E8F0] bg-white/90 p-4 shadow-card"
              >
                <p className="text-sm font-bold text-[#0F172A]">{item.label}</p>
                <p className="mt-0.5 text-xs text-[#64748B]">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Columna derecha: Tarjeta de Login Firebase */}
        <div className="lg:col-span-6">
          <div className="mx-auto w-full max-w-md rounded-3xl border border-[#E2E8F0] bg-white p-7 shadow-soft sm:p-9">
            <div className="mb-7 flex flex-col items-center text-center">
              <BrandLogo size="lg" showWordmark={false} />
              <h2 className="mt-4 text-2xl font-extrabold tracking-tight text-[#0F172A]">
                Iniciar sesión
              </h2>
              <p className="mt-1 text-sm text-[#64748B]">
                Acceso exclusivo para administradores de{' '}
                <span className="font-semibold text-[#1D4ED8]">esfacil.online</span>
              </p>
            </div>

            {!isConfigured && (
              <div className="mb-5 flex items-start gap-2.5 rounded-2xl border border-orange-200 bg-orange-50/80 p-3.5 text-left text-xs text-[#9A3412]">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#EA580C]" />
                <div>
                  <p className="font-bold text-[#EA580C]">
                    Faltan variables de entorno de Firebase
                  </p>
                  <p className="mt-0.5 leading-relaxed">
                    Si estás en <strong>Vercel</strong>, agregá las 6 variables{' '}
                    <code className="rounded bg-white px-1 font-mono">VITE_FIREBASE_*</code> en{' '}
                    <strong>Settings → Environment Variables</strong> y hacé <strong>Redeploy</strong>. En local, revisá <code className="rounded bg-white px-1 font-mono">.env.local</code>.
                  </p>
                </div>
              </div>
            )}

            {authError && (
              <div
                role="alert"
                className="mb-5 flex items-start gap-2.5 rounded-2xl border border-red-200 bg-red-50/80 p-3.5 text-left text-xs font-medium text-red-700"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                <span>{authError}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="label-text" htmlFor="login-email">
                  Correo electrónico
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="login-email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (authError) clearError();
                    }}
                    placeholder="admin@esfacil.online"
                    className="input-field pl-10"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="label-text" htmlFor="login-pass">
                  Contraseña
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="login-pass"
                    type="password"
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (authError) clearError();
                    }}
                    placeholder="••••••••"
                    className="input-field pl-10"
                    required
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={actionLoading}
                className="btn-primary mt-2 w-full py-3 text-sm"
              >
                {actionLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Verificando credenciales...
                  </>
                ) : (
                  <>
                    <ShieldCheck className="h-4 w-4" />
                    Ingresar al panel
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </form>

            <p className="mt-6 text-center text-[11px] leading-relaxed text-[#64748B]">
              Protegido por <span className="font-semibold text-slate-700">Firebase Authentication</span> y verificación de rol <code className="rounded bg-slate-100 px-1 font-mono text-[#1D4ED8]">admin</code> en Firestore.
            </p>
          </div>
        </div>
      </main>

      <footer className="relative mx-auto flex w-full max-w-5xl items-center justify-between text-xs text-[#64748B]">
        <span>© {new Date().getFullYear()} EsFácil Agencia Digital</span>
        <span>Cloud Firestore · Plan Spark</span>
      </footer>
    </div>
  );
}
