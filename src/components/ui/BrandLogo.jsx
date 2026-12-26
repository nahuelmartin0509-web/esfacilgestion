import React from 'react';
import esfacilIcon from '../../../LOGO/ÍCONO Esfácil_PNG.png';

export function BrandLogo({ size = 'md', showWordmark = true, subtitle = 'esfacil.online', compact = false }) {
  const boxSizes = {
    xs: 'h-7 w-7 rounded-lg',
    sm: 'h-9 w-9 rounded-xl',
    md: 'h-10 w-10 rounded-xl',
    lg: 'h-14 w-14 rounded-2xl',
  };

  return (
    <div className="flex items-center gap-3 select-none">
      <div
        className={`${boxSizes[size] || boxSizes.md} relative flex shrink-0 items-center justify-center overflow-hidden border border-slate-200/80 bg-white shadow-card`}
      >
        <img
          src={esfacilIcon}
          alt="Logo EsFácil"
          className="h-full w-full scale-[1.55] object-contain"
        />
      </div>

      {showWordmark && !compact && (
        <div className="flex flex-col leading-tight">
          <div className="flex items-center gap-1.5">
            <span className="text-lg font-extrabold tracking-tight text-[#0F172A]">
              Es<span className="bg-gradient-to-r from-[#1D4ED8] to-[#2563EB] bg-clip-text text-transparent">Fácil</span>
            </span>
            <span className="rounded-md bg-blue-50 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#1D4ED8]">
              OS
            </span>
          </div>
          {subtitle && (
            <span className="text-[11px] font-medium text-[#64748B]">{subtitle}</span>
          )}
        </div>
      )}
    </div>
  );
}
