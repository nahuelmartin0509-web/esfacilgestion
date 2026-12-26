import React, { useState } from 'react';
import { Check, Copy, LogOut, ShieldAlert } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { BrandLogo } from '../ui/BrandLogo';

export function AccessDeniedScreen() {
  const { user, denyReason, logout, actionLoading } = useAuth();
  const [copied, setCopied] = useState(false);

  const handleCopyUid = async () => {
    if (!user?.uid) return;
    try {
      await navigator.clipboard.writeText(user.uid);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // noop
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#F8FAFC] px-4 py-10">
      <div className="w-full max-w-md rounded-3xl border border-[#E2E8F0] bg-white p-7 text-center shadow-soft sm:p-9">
        <div className="flex justify-center">
          <BrandLogo size="md" showWordmark={false} />
        </div>

        <div className="mx-auto mt-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-50 text-[#EA580C]">
          <ShieldAlert className="h-6 w-6" />
        </div>

        <h1 className="mt-4 text-xl font-extrabold tracking-tight text-[#0F172A]">
          Acceso restringido a administradores
        </h1>

        <p className="mt-2 text-sm leading-relaxed text-[#64748B]">
          {denyReason ||
            'Tu cuenta no cuenta con permisos de administrador para ingresar al panel interno de EsFácil.'}
        </p>

        {user && (
          <div className="mt-5 rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 text-left text-xs">
            <p className="font-semibold text-[#64748B]">Sesión iniciada como:</p>
            <p className="mt-0.5 font-bold text-[#0F172A]">{user.email}</p>

            <div className="mt-3 border-t border-[#E2E8F0] pt-3">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-[#64748B]">UID de Firebase:</span>
                <button
                  type="button"
                  onClick={handleCopyUid}
                  className="inline-flex items-center gap-1 rounded-lg bg-white px-2 py-1 text-[11px] font-bold text-[#1D4ED8] shadow-card hover:bg-blue-50"
                >
                  {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                  {copied ? 'Copiado' : 'Copiar UID'}
                </button>
              </div>
              <code className="mt-1 block break-all rounded-lg bg-white px-2.5 py-1.5 font-mono text-[11px] text-slate-700">
                {user.uid}
              </code>
              <p className="mt-2 text-[11px] text-[#64748B]">
                Para habilitar el acceso, creá el documento{' '}
                <code className="rounded bg-white px-1 font-mono text-[#0F172A]">
                  users/{'{uid}'}
                </code>{' '}
                en Firestore con el campo{' '}
                <code className="rounded bg-white px-1 font-mono text-[#1D4ED8]">
                  role: "admin"
                </code>
                .
              </p>
            </div>
          </div>
        )}

        <button
          type="button"
          disabled={actionLoading}
          onClick={logout}
          className="btn-orange mt-6 w-full py-3"
        >
          <LogOut className="h-4 w-4" />
          Cerrar sesión
        </button>
      </div>
    </div>
  );
}
