import React from 'react';
import { AlertCircle, CheckCircle2, Info, Sparkles } from 'lucide-react';

export function Toast({ toast }) {
  if (!toast) return null;

  const tones = {
    blue: 'border-blue-200 bg-white text-[#0F172A]',
    orange: 'border-orange-200 bg-white text-[#0F172A]',
    slate: 'border-slate-200 bg-white text-[#0F172A]',
    error: 'border-red-200 bg-red-50 text-red-900',
  };

  const iconTones = {
    blue: 'bg-blue-50 text-[#2563EB]',
    orange: 'bg-orange-50 text-[#F97316]',
    slate: 'bg-slate-100 text-slate-600',
    error: 'bg-red-100 text-red-600',
  };

  const Icon =
    toast.tone === 'error'
      ? AlertCircle
      : toast.tone === 'orange'
      ? Sparkles
      : toast.tone === 'slate'
      ? Info
      : CheckCircle2;

  return (
    <div className="pointer-events-none fixed bottom-5 right-5 z-50 flex max-w-md items-center justify-end">
      <div
        className={`flex items-center gap-3 rounded-2xl border px-4 py-3 shadow-lg ${
          tones[toast.tone] || tones.blue
        }`}
      >
        <span
          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${
            iconTones[toast.tone] || iconTones.blue
          }`}
        >
          <Icon className="h-4 w-4" />
        </span>
        <span className="text-sm font-medium leading-snug">{toast.message}</span>
      </div>
    </div>
  );
}
