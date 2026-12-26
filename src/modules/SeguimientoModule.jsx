import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  CalendarCheck,
  Clock,
  Edit3,
  ExternalLink,
  Flame,
  ImagePlus,
  Instagram,
  Link2,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { useAppData } from '../context/AppDataContext';
import { compressImageToBase64 } from '../utils/imageCompressor';
import {
  diffDaysISO,
  formatCurrencyARS,
  formatDateNumericES,
  formatRelativeDaysES,
  getTodayISO,
} from '../utils/dateUtils';
import { Modal } from '../components/ui/Modal';
import { EmptyState } from '../components/ui/EmptyState';

const LEAD_STATUSES = [
  'Caliente',
  'Vio propuesta',
  'Seguimiento pendiente',
  'Contactado',
  'Frío',
];

const LEAD_STATUS_STYLE = {
  Caliente: 'bg-orange-100 text-[#EA580C] border-orange-200',
  'Vio propuesta': 'bg-blue-50 text-[#1D4ED8] border-blue-200',
  'Seguimiento pendiente': 'bg-amber-50 text-amber-700 border-amber-200',
  Contactado: 'bg-sky-50 text-sky-700 border-sky-200',
  Frío: 'bg-slate-100 text-slate-600 border-slate-200',
};

function getInitials(name = '') {
  return (name || '')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');
}

export function SeguimientoModule() {
  const { leads, createLead, updateLead, logLeadContactToday, deleteLead } = useAppData();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('Todos');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const [compressing, setCompressing] = useState(false);
  const [compressionInfo, setCompressionInfo] = useState('');
  const [imageError, setImageError] = useState('');

  const today = getTodayISO();

  const [form, setForm] = useState({
    businessName: '',
    instagramHandle: '',
    status: 'Contactado',
    lastContactDate: today,
    estimatedValue: '',
    notes: '',
    logoDataUrl: '',
    logoUrl: '',
  });

  const filteredLeads = useMemo(() => {
    return leads.filter((l) => {
      const matchStatus = statusFilter === 'Todos' || l.status === statusFilter;
      const q = search.trim().toLowerCase();
      const matchQuery =
        !q ||
        (l.businessName || '').toLowerCase().includes(q) ||
        (l.instagramHandle || '').toLowerCase().includes(q) ||
        (l.notes || '').toLowerCase().includes(q);
      return matchStatus && matchQuery;
    });
  }, [leads, statusFilter, search]);

  const metrics = useMemo(() => {
    const hot = leads.filter((l) => l.status === 'Caliente').length;
    const needsTouch = leads.filter(
      (l) => l.lastContactDate && diffDaysISO(l.lastContactDate, today) >= 4
    ).length;
    const estimatedTotal = leads.reduce((acc, l) => acc + (Number(l.estimatedValue) || 0), 0);
    return { total: leads.length, hot, needsTouch, estimatedTotal };
  }, [leads, today]);

  const openNewModal = () => {
    setEditing(null);
    setCompressionInfo('');
    setImageError('');
    setForm({
      businessName: '',
      instagramHandle: '',
      status: 'Contactado',
      lastContactDate: getTodayISO(),
      estimatedValue: '',
      notes: '',
      logoDataUrl: '',
      logoUrl: '',
    });
    setModalOpen(true);
  };

  const openEditModal = (lead) => {
    setEditing(lead);
    setCompressionInfo('');
    setImageError('');
    setForm({
      businessName: lead.businessName || '',
      instagramHandle: lead.instagramHandle || '',
      status: lead.status || 'Contactado',
      lastContactDate: lead.lastContactDate || getTodayISO(),
      estimatedValue: lead.estimatedValue ? String(lead.estimatedValue) : '',
      notes: lead.notes || '',
      logoDataUrl: lead.logoDataUrl || '',
      logoUrl: lead.logoUrl || '',
    });
    setModalOpen(true);
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageError('');
    setCompressionInfo('');
    setCompressing(true);
    try {
      const compressed = await compressImageToBase64(file, { maxSize: 200, quality: 0.7 });
      setForm((prev) => ({
        ...prev,
        logoDataUrl: compressed.dataUrl,
        logoUrl: '',
      }));
      setCompressionInfo(
        `Comprimida automáticamente a ${compressed.width}×${compressed.height}px (~${compressed.approxKB} KB) lista para Firestore.`
      );
    } catch (err) {
      setImageError(err.message || 'No se pudo procesar la imagen.');
    } finally {
      setCompressing(false);
      e.target.value = '';
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.businessName.trim()) return;
    setSubmitting(true);
    try {
      const payload = {
        ...form,
        instagramHandle: (form.instagramHandle || '').replace(/^@/, '').trim(),
        estimatedValue: Number(form.estimatedValue) || 0,
      };
      if (editing) {
        await updateLead(editing.id, payload);
      } else {
        await createLead(payload);
      }
      setModalOpen(false);
    } catch {
      // Error mostrado por AppDataContext
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (lead) => {
    if (window.confirm(`¿Eliminar el prospecto "${lead.businessName}"?`)) {
      try {
        await deleteLead(lead.id);
      } catch {
        // Error mostrado por AppDataContext
      }
    }
  };

  const previewLogoSrc = form.logoDataUrl || form.logoUrl || '';

  return (
    <div className="space-y-6">
      {/* KPIs */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="card-surface p-4">
          <p className="text-xs font-semibold text-[#64748B]">Cierres en seguimiento</p>
          <p className="mt-1 text-2xl font-extrabold text-[#0F172A]">{metrics.total}</p>
        </div>
        <div className="card-surface border-orange-200/80 bg-orange-50/40 p-4">
          <p className="flex items-center gap-1.5 text-xs font-semibold text-[#EA580C]">
            <Flame className="h-3.5 w-3.5" /> Leads calientes
          </p>
          <p className="mt-1 text-2xl font-extrabold text-[#EA580C]">{metrics.hot}</p>
        </div>
        <div className="card-surface p-4">
          <p className="text-xs font-semibold text-[#64748B]">Sin contacto (+4 días)</p>
          <p className="mt-1 text-2xl font-extrabold text-amber-600">{metrics.needsTouch}</p>
        </div>
        <div className="card-surface p-4">
          <p className="text-xs font-semibold text-[#64748B]">Potencial estimado</p>
          <p className="mt-1 text-2xl font-extrabold text-[#1D4ED8]">
            {formatCurrencyARS(metrics.estimatedTotal)}
          </p>
        </div>
      </div>

      {/* Filtros y acción */}
      <div className="card-surface flex flex-col gap-3 p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-1 flex-wrap items-center gap-2">
          <div className="relative min-w-[220px] flex-1 sm:max-w-xs">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar negocio, @instagram o nota..."
              className="input-field py-2 pl-10 text-xs"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1 rounded-xl bg-slate-100 p-1">
            {['Todos', ...LEAD_STATUSES].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-all ${
                  statusFilter === st
                    ? 'bg-white text-[#1D4ED8] shadow-card'
                    : 'text-[#64748B] hover:text-[#0F172A]'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>

        <button type="button" onClick={openNewModal} className="btn-primary shrink-0 py-2 text-xs">
          <Plus className="h-4 w-4" />
          Nuevo prospecto
        </button>
      </div>

      {/* Grilla CRM Visual */}
      {filteredLeads.length === 0 ? (
        <EmptyState
          icon={Instagram}
          title="No hay prospectos en esta vista"
          description="Cargá los negocios con los que estás conversando por Instagram para no perder ningún cierre."
          action={
            <button type="button" onClick={openNewModal} className="btn-primary text-xs">
              <Plus className="h-4 w-4" /> Agregar prospecto
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filteredLeads.map((lead) => {
            const daysSince = lead.lastContactDate ? diffDaysISO(lead.lastContactDate, today) : 0;
            const stale = daysSince >= 4;
            const logoSrc = lead.logoDataUrl || lead.logoUrl || '';

            return (
              <article
                key={lead.id}
                className={`card-surface flex flex-col justify-between p-5 transition-all hover:shadow-soft ${
                  lead.status === 'Caliente'
                    ? 'border-orange-200 hover:border-orange-300'
                    : 'hover:border-blue-200'
                }`}
              >
                <div>
                  {/* Cabecera: Logo (Base64 / URL) + Nombre + IG */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      {logoSrc ? (
                        <img
                          src={logoSrc}
                          alt={lead.businessName}
                          className="h-12 w-12 shrink-0 rounded-2xl border border-[#E2E8F0] bg-white object-cover"
                        />
                      ) : (
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#1D4ED8] to-[#60A5FA] text-sm font-extrabold text-white shadow-card">
                          {getInitials(lead.businessName)}
                        </div>
                      )}

                      <div className="min-w-0">
                        <h3 className="truncate text-base font-extrabold text-[#0F172A]">
                          {lead.businessName}
                        </h3>
                        {lead.instagramHandle ? (
                          <a
                            href={`https://instagram.com/${lead.instagramHandle.replace(/^@/, '')}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] hover:underline"
                          >
                            <Instagram className="h-3.5 w-3.5" />@
                            {lead.instagramHandle.replace(/^@/, '')}
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        ) : (
                          <span className="text-xs text-slate-400">Sin usuario de IG</span>
                        )}
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEditModal(lead)}
                        title="Editar"
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-[#1D4ED8]"
                      >
                        <Edit3 className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(lead)}
                        title="Eliminar"
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  {/* Selector rápido de estado + valor estimado */}
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                    <select
                      value={lead.status}
                      onChange={(e) => updateLead(lead.id, { status: e.target.value })}
                      aria-label={`Estado de ${lead.businessName}`}
                      className={`cursor-pointer rounded-full border px-3 py-1 text-xs font-bold focus:outline-none ${
                        LEAD_STATUS_STYLE[lead.status] || LEAD_STATUS_STYLE.Contactado
                      }`}
                    >
                      {LEAD_STATUSES.map((st) => (
                        <option key={st} value={st} className="bg-white text-[#0F172A]">
                          {st}
                        </option>
                      ))}
                    </select>

                    {lead.estimatedValue > 0 && (
                      <span className="text-xs font-extrabold text-[#0F172A]">
                        {formatCurrencyARS(lead.estimatedValue)}
                      </span>
                    )}
                  </div>

                  {/* Notas para no perder el hilo */}
                  <div className="mt-3.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3">
                    <p className="text-xs leading-relaxed text-slate-700">
                      {lead.notes || 'Sin notas cargadas todavía.'}
                    </p>
                  </div>
                </div>

                {/* Pie: Último contacto + botón rápido */}
                <div className="mt-4 flex items-center justify-between gap-2 border-t border-[#E2E8F0] pt-3.5">
                  <div className="flex items-center gap-1.5 text-xs">
                    <Clock
                      className={`h-3.5 w-3.5 ${stale ? 'text-[#EA580C]' : 'text-slate-400'}`}
                    />
                    <span className={stale ? 'font-bold text-[#EA580C]' : 'text-[#64748B]'}>
                      {formatRelativeDaysES(lead.lastContactDate)}
                    </span>
                    <span className="text-[11px] text-slate-400">
                      ({formatDateNumericES(lead.lastContactDate)})
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => logLeadContactToday(lead.id)}
                    className="inline-flex items-center gap-1 rounded-xl bg-blue-50 px-2.5 py-1.5 text-[11px] font-bold text-[#1D4ED8] transition-colors hover:bg-blue-100"
                  >
                    <CalendarCheck className="h-3.5 w-3.5" />
                    Contacté hoy
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Modal: Nuevo / Editar Prospecto */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Editar prospecto' : 'Nuevo cierre pendiente'}
        subtitle="Subí una foto (se comprime automáticamente a máx. 200×200px para Firestore) o pegá una URL."
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Subida con compresión Canvas Base64 + campo URL opcional */}
          <div className="space-y-3 rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5">
            <div className="flex items-center gap-4">
              {previewLogoSrc ? (
                <img
                  src={previewLogoSrc}
                  alt="Logo del negocio"
                  className="h-14 w-14 shrink-0 rounded-2xl border border-slate-200 bg-white object-cover"
                />
              ) : (
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white text-slate-400">
                  <ImagePlus className="h-6 w-6" />
                </div>
              )}

              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-[#0F172A]">Foto / Logo del negocio</p>
                <p className="text-[11px] text-[#64748B]">
                  Compresión local WebP/JPEG (máx. 200×200px) guardada directo en Firestore sin Storage.
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <label className="cursor-pointer rounded-lg border border-[#E2E8F0] bg-white px-3 py-1 text-xs font-bold text-[#1D4ED8] shadow-card hover:bg-blue-50">
                    {compressing ? 'Comprimiendo...' : 'Subir desde PC / Celular'}
                    <input
                      type="file"
                      accept="image/*"
                      disabled={compressing}
                      onChange={handleImageUpload}
                      className="hidden"
                    />
                  </label>
                  {previewLogoSrc && (
                    <button
                      type="button"
                      onClick={() => {
                        setForm({ ...form, logoDataUrl: '', logoUrl: '' });
                        setCompressionInfo('');
                      }}
                      className="text-xs font-semibold text-slate-400 hover:text-red-600"
                    >
                      Quitar imagen
                    </button>
                  )}
                </div>
              </div>
            </div>

            {compressionInfo && (
              <p className="rounded-lg bg-blue-50 px-2.5 py-1.5 text-[11px] font-medium text-[#1D4ED8]">
                {compressionInfo}
              </p>
            )}

            {imageError && (
              <p className="flex items-center gap-1.5 rounded-lg bg-red-50 px-2.5 py-1.5 text-[11px] font-medium text-red-700">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                {imageError}
              </p>
            )}

            <div className="border-t border-[#E2E8F0] pt-2.5">
              <label className="mb-1 flex items-center gap-1 text-[11px] font-semibold text-[#64748B]">
                <Link2 className="h-3 w-3" />O pegar URL directa de imagen (opcional)
              </label>
              <input
                type="text"
                value={form.logoUrl}
                onChange={(e) => {
                  const val = e.target.value;
                  setForm((prev) => ({
                    ...prev,
                    logoUrl: val,
                    logoDataUrl: val.trim() ? '' : prev.logoDataUrl,
                  }));
                  if (val.trim()) setCompressionInfo('');
                }}
                placeholder="https://ejemplo.com/logo.png"
                className="input-field py-1.5 text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="label-text">Nombre del negocio *</label>
              <input
                type="text"
                required
                value={form.businessName}
                onChange={(e) => setForm({ ...form, businessName: e.target.value })}
                placeholder="Ej: Vortex Detailing"
                className="input-field"
              />
            </div>
            <div>
              <label className="label-text">Usuario de Instagram</label>
              <div className="relative">
                <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-bold text-slate-400">
                  @
                </span>
                <input
                  type="text"
                  value={form.instagramHandle}
                  onChange={(e) => setForm({ ...form, instagramHandle: e.target.value })}
                  placeholder="negocio.ok"
                  className="input-field pl-8"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="label-text">Estado</label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
                className="input-field"
              >
                {LEAD_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label-text">Último contacto</label>
              <input
                type="date"
                value={form.lastContactDate}
                onChange={(e) => setForm({ ...form, lastContactDate: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="label-text">Valor estimado (ARS)</label>
              <input
                type="number"
                min="0"
                step="1"
                value={form.estimatedValue}
                onChange={(e) => setForm({ ...form, estimatedValue: e.target.value })}
                placeholder="950000"
                className="input-field"
              />
            </div>
          </div>

          <div>
            <label className="label-text">Notas rápidas (para no perder el hilo)</label>
            <textarea
              rows={3}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder="Ej: Vio la propuesta, le gustó el plan catálogo, volver a escribirle el martes..."
              className="input-field resize-none"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">
              Cancelar
            </button>
            <button type="submit" disabled={submitting || compressing} className="btn-primary">
              {submitting ? 'Guardando...' : editing ? 'Guardar cambios' : 'Guardar prospecto'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
