import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Loader2,
  LogOut,
  Menu,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useAppData } from '../../context/AppDataContext';
import { getAllowedModules } from '../../config/navigation';
import { formatDateLongES, getTodayISO } from '../../utils/dateUtils';
import { BrandLogo } from '../ui/BrandLogo';
import { Toast } from '../ui/Toast';

export function AppLayout({ activeModule, onSelectModule, children }) {
  const { user, logout, actionLoading } = useAuth();
  const { tasks, sales, leads, loading, dataError, clearDataError, toast } = useAppData();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  const allowedModules = useMemo(() => getAllowedModules(user?.role || 'admin'), [user?.role]);
  const currentMod = allowedModules.find((m) => m.id === activeModule) || allowedModules[0];

  const badges = useMemo(() => {
    const today = getTodayISO();
    const overdueTasks = tasks.filter((t) => !t.completed && t.dueDate && t.dueDate < today).length;
    const pendingFinals = sales.filter((s) => !s.finalPaid).length;
    const hotLeads = leads.filter(
      (l) => l.status === 'Caliente' || l.status === 'Seguimiento pendiente'
    ).length;
    return {
      hoy: overdueTasks > 0 ? { count: overdueTasks, tone: 'orange' } : null,
      finanzas: pendingFinals > 0 ? { count: pendingFinals, tone: 'blue' } : null,
      seguimiento: hotLeads > 0 ? { count: hotLeads, tone: 'orange' } : null,
    };
  }, [tasks, sales, leads]);

  const groupedSections = useMemo(() => {
    const order = ['Operación', 'Finanzas', 'Comercial', 'Creativo'];
    return order
      .map((section) => ({
        section,
        items: allowedModules.filter((m) => m.section === section),
      }))
      .filter((g) => g.items.length > 0);
  }, [allowedModules]);

  const handleNavClick = (modId) => {
    onSelectModule(modId);
    setMobileOpen(false);
  };

  const sidebarContent = (isMobile = false) => {
    const compact = !isMobile && sidebarCollapsed;
    return (
      <div className="flex h-full flex-col bg-white">
        {/* Brand Header */}
        <div className="flex h-16 items-center justify-between border-b border-[#E2E8F0] px-4">
          <BrandLogo size="sm" compact={compact} subtitle="esfacil.online" />
          {isMobile ? (
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="rounded-xl p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              aria-label="Cerrar menú"
            >
              <X className="h-5 w-5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setSidebarCollapsed((v) => !v)}
              title={compact ? 'Expandir menú' : 'Colapsar menú'}
              className="hidden rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 lg:inline-flex"
            >
              {compact ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
            </button>
          )}
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-5">
          {groupedSections.map(({ section, items }) => (
            <div key={section}>
              {!compact && (
                <p className="mb-2 px-3 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  {section}
                </p>
              )}
              <div className="space-y-1">
                {items.map((item) => {
                  const Icon = item.icon;
                  const active = item.id === activeModule;
                  const badge = badges[item.id];
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleNavClick(item.id)}
                      title={compact ? item.label : undefined}
                      className={`group relative flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-all ${
                        active
                          ? 'bg-gradient-to-r from-[#1D4ED8] to-[#2563EB] text-white shadow-sm'
                          : 'text-[#64748B] hover:bg-slate-100/80 hover:text-[#0F172A]'
                      } ${compact ? 'justify-center px-2' : ''}`}
                    >
                      <Icon
                        className={`h-[18px] w-[18px] shrink-0 transition-transform group-hover:scale-105 ${
                          active ? 'text-white' : 'text-slate-400 group-hover:text-[#2563EB]'
                        }`}
                      />
                      {!compact && <span className="truncate">{item.label}</span>}
                      {!compact && badge && (
                        <span
                          className={`ml-auto inline-flex min-w-[20px] items-center justify-center rounded-full px-1.5 py-0.5 text-[11px] font-bold ${
                            active
                              ? 'bg-white/20 text-white'
                              : badge.tone === 'orange'
                              ? 'bg-orange-100 text-[#EA580C]'
                              : 'bg-blue-50 text-[#1D4ED8]'
                          }`}
                        >
                          {badge.count}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        {/* Footer de cuenta + Cerrar sesión */}
        <div className="border-t border-[#E2E8F0] p-3">
          {!compact && (
            <div className="mb-3 flex items-center justify-between rounded-xl border border-blue-100 bg-blue-50/50 px-3 py-2">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#1D4ED8]">
                <ShieldCheck className="h-3.5 w-3.5" />
                Administrador
              </span>
              <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-700">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                Firestore
              </span>
            </div>
          )}

          <div className={`flex items-center gap-2.5 ${compact ? 'flex-col' : 'justify-between'}`}>
            <div className="flex min-w-0 items-center gap-2.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#1D4ED8] to-[#60A5FA] text-xs font-bold text-white shadow-card">
                {user?.avatarInitials || 'EF'}
              </div>
              {!compact && (
                <div className="min-w-0">
                  <p className="truncate text-xs font-bold text-[#0F172A]">{user?.name}</p>
                  <p className="truncate text-[11px] text-[#64748B]">{user?.email}</p>
                </div>
              )}
            </div>
          </div>

          <button
            type="button"
            disabled={actionLoading}
            onClick={logout}
            title="Cerrar sesión"
            className={`mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-xs font-bold text-[#64748B] transition-all hover:border-orange-200 hover:bg-orange-50 hover:text-[#EA580C] ${
              compact ? 'px-2' : ''
            }`}
          >
            <LogOut className="h-3.5 w-3.5 shrink-0" />
            {!compact && <span>Cerrar sesión</span>}
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="flex min-h-screen bg-[#F8FAFC] text-[#0F172A]">
      {/* Desktop Sidebar */}
      <aside
        className={`sticky top-0 hidden h-screen shrink-0 border-r border-[#E2E8F0] transition-all duration-200 lg:block ${
          sidebarCollapsed ? 'w-[76px]' : 'w-64'
        }`}
      >
        {sidebarContent(false)}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-[2px]"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative z-10 h-full w-72 max-w-[85vw] shadow-2xl">
            {sidebarContent(true)}
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Header */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-[#E2E8F0] bg-white/90 px-4 backdrop-blur-md sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Abrir menú"
              className="rounded-xl border border-[#E2E8F0] bg-white p-2 text-slate-600 shadow-card hover:bg-slate-50 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>

            <div className="sm:hidden">
              <BrandLogo size="sm" showWordmark={false} />
            </div>

            <div className="min-w-0">
              <h1 className="truncate text-base font-extrabold tracking-tight text-[#0F172A] sm:text-lg">
                {currentMod?.label}
              </h1>
              <p className="hidden truncate text-xs text-[#64748B] sm:block">
                {currentMod?.description}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2.5">
            <div className="hidden items-center gap-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1.5 text-xs font-medium text-[#64748B] md:flex">
              <span className="h-2 w-2 rounded-full bg-[#2563EB]" />
              <span>{formatDateLongES(getTodayISO())}</span>
            </div>

            <div className="hidden items-center gap-2 rounded-xl border border-slate-200/80 bg-white px-2.5 py-1.5 shadow-card sm:flex">
              <BrandLogo size="xs" showWordmark={false} />
              <div className="pr-1 leading-tight">
                <p className="text-xs font-bold text-[#0F172A]">EsFácil</p>
                <p className="text-[10px] font-medium text-[#64748B]">Admin</p>
              </div>
            </div>

            <button
              type="button"
              disabled={actionLoading}
              onClick={logout}
              title="Cerrar sesión"
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-white px-3 py-2 text-xs font-bold text-[#64748B] shadow-card transition-all hover:border-orange-200 hover:bg-orange-50 hover:text-[#EA580C]"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Salir</span>
            </button>
          </div>
        </header>

        {/* Page View Container */}
        <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {/* Banner de error de lectura/escritura en Firestore */}
          {dataError && (
            <div
              role="alert"
              className="mb-5 flex items-start justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 shadow-card"
            >
              <div className="flex items-start gap-2.5">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-red-700">
                    Error de sincronización con Firestore
                  </p>
                  <p className="mt-0.5 text-xs leading-relaxed">{dataError}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={clearDataError}
                aria-label="Ocultar aviso"
                className="rounded-lg p-1 text-red-500 hover:bg-red-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          )}

          {/* Indicador de carga inicial desde Firestore */}
          {loading ? (
            <div className="flex min-h-[55vh] flex-col items-center justify-center rounded-3xl border border-[#E2E8F0] bg-white p-10 text-center shadow-card">
              <Loader2 className="h-7 w-7 animate-spin text-[#2563EB]" />
              <p className="mt-3 text-sm font-bold text-[#0F172A]">
                Sincronizando datos en tiempo real...
              </p>
              <p className="mt-1 text-xs text-[#64748B]">
                Conectando colecciones de EsFácil desde Cloud Firestore.
              </p>
            </div>
          ) : (
            children
          )}
        </main>
      </div>

      <Toast toast={toast} />
    </div>
  );
}
