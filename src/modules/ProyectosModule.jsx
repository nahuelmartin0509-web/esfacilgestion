import React, { useMemo, useState } from 'react';
import {
  Calendar,
  Edit3,
  ExternalLink,
  Globe,
  LayoutGrid,
  List,
  Plus,
  Search,
  StickyNote,
  Trash2,
} from 'lucide-react';
import { useAppData } from '../context/AppDataContext';
import {
  formatCurrencyARS,
  formatDateNumericES,
  formatRelativeDaysES,
  getTodayISO,
} from '../utils/dateUtils';
import { Modal } from '../components/ui/Modal';
import { EmptyState } from '../components/ui/EmptyState';

const PROJECT_STATUSES = ['En diseño', 'En desarrollo', 'Activo', 'Mantenimiento'];

const STATUS_BADGE = {
  'En diseño': 'bg-amber-50 text-amber-700 border-amber-200',
  'En desarrollo': 'bg-blue-50 text-[#1D4ED8] border-blue-200',
  Activo: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Mantenimiento: 'bg-slate-100 text-slate-700 border-slate-200',
};

function normalizeUrl(url) {
  if (!url) return '';
  if (/^https?:\/\//i.test(url)) return url;
  return `https://${url}`;
}

export function ProyectosModule() {
  const { projects, clients, createProject, updateProject, deleteProject } = useAppData();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('Todos');
  const [viewMode, setViewMode] = useState('grid');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);

  const [form, setForm] = useState({
    clientId: '',
    clientName: '',
    projectName: '',
    status: 'En desarrollo',
    url: '',
    startDate: getTodayISO(),
    nextPaymentDate: '',
    monthlyDay: '',
    monthlyAmount: '',
    notes: '',
  });

  const filtered = useMemo(() => {
    return projects.filter((p) => {
      const matchStatus = statusFilter === 'Todos' || p.status === statusFilter;
      const q = search.trim().toLowerCase();
      const matchQuery =
        !q ||
        (p.clientName || '').toLowerCase().includes(q) ||
        (p.projectName || '').toLowerCase().includes(q) ||
        (p.notes || '').toLowerCase().includes(q);
      return matchStatus && matchQuery;
    });
  }, [projects, statusFilter, search]);

  const stats = useMemo(() => {
    const activeCount = projects.filter((p) => p.status === 'Activo').length;
    const inProgressCount = projects.filter(
      (p) => p.status === 'En diseño' || p.status === 'En desarrollo'
    ).length;
    const monthlySum = projects.reduce((acc, p) => acc + (Number(p.monthlyAmount) || 0), 0);
    return { total: projects.length, activeCount, inProgressCount, monthlySum };
  }, [projects]);

  const openNewModal = () => {
    setEditing(null);
    setForm({
      clientId: '',
      clientName: '',
      projectName: '',
      status: 'En diseño',
      url: '',
      startDate: getTodayISO(),
      nextPaymentDate: '',
      monthlyDay: '10',
      monthlyAmount: '',
      notes: '',
    });
    setModalOpen(true);
  };

  const openEditModal = (project) => {
    setEditing(project);
    setForm({
      clientId: project.clientId || '',
      clientName: project.clientName || '',
      projectName: project.projectName || '',
      status: project.status || 'En desarrollo',
      url: project.url || '',
      startDate: project.startDate || getTodayISO(),
      nextPaymentDate: project.nextPaymentDate || '',
      monthlyDay: project.monthlyDay ? String(project.monthlyDay) : '',
      monthlyAmount: project.monthlyAmount ? String(project.monthlyAmount) : '',
      notes: project.notes || '',
    });
    setModalOpen(true);
  };

  const handleClientPreset = (clientId) => {
    const found = clients.find((c) => c.id === clientId);
    setForm((prev) => ({
      ...prev,
      clientId,
      clientName: found ? found.name : prev.clientName,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.clientName.trim()) return;
    const payload = {
      ...form,
      monthlyDay: form.monthlyDay ? Number(form.monthlyDay) : null,
      monthlyAmount: Number(form.monthlyAmount) || 0,
    };
    if (editing) {
      await updateProject(editing.id, payload);
    } else {
      await createProject(payload);
    }
    setModalOpen(false);
  };

  const handleDelete = async (project) => {
    if (window.confirm(`¿Eliminar el proyecto de "${project.clientName}"?`)) {
      await deleteProject(project.id);
    }
  };

  return (
    <div className="space-y-6">
      {/* KPIs superiores */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="card-surface p-4">
          <p className="text-xs font-semibold text-[#64748B]">Proyectos totales</p>
          <p className="mt-1 text-2xl font-extrabold text-[#0F172A]">{stats.total}</p>
        </div>
        <div className="card-surface p-4">
          <p className="text-xs font-semibold text-[#64748B]">En diseño / desarrollo</p>
          <p className="mt-1 text-2xl font-extrabold text-[#1D4ED8]">{stats.inProgressCount}</p>
        </div>
        <div className="card-surface p-4">
          <p className="text-xs font-semibold text-[#64748B]">Sitios online activos</p>
          <p className="mt-1 text-2xl font-extrabold text-emerald-600">{stats.activeCount}</p>
        </div>
        <div className="card-surface p-4">
          <p className="text-xs font-semibold text-[#64748B]">Abonos mensuales webs</p>
          <p className="mt-1 text-2xl font-extrabold text-[#0F172A]">
            {formatCurrencyARS(stats.monthlySum)}
          </p>
        </div>
      </div>

      {/* Barra de controles */}
      <div className="card-surface flex flex-col gap-3 p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-1 flex-wrap items-center gap-2">
          <div className="relative min-w-[220px] flex-1 sm:max-w-xs">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar cliente, sitio o nota..."
              className="input-field py-2 pl-10 text-xs"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1 rounded-xl bg-slate-100 p-1">
            {['Todos', ...PROJECT_STATUSES].map((st) => (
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

        <div className="flex items-center gap-2">
          <div className="flex items-center rounded-xl border border-[#E2E8F0] bg-white p-1">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              title="Vista tarjetas"
              className={`rounded-lg p-1.5 ${
                viewMode === 'grid' ? 'bg-blue-50 text-[#1D4ED8]' : 'text-slate-400'
              }`}
            >
              <LayoutGrid className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              title="Vista tabla"
              className={`rounded-lg p-1.5 ${
                viewMode === 'list' ? 'bg-blue-50 text-[#1D4ED8]' : 'text-slate-400'
              }`}
            >
              <List className="h-4 w-4" />
            </button>
          </div>

          <button type="button" onClick={openNewModal} className="btn-primary py-2 text-xs">
            <Plus className="h-4 w-4" />
            Nuevo proyecto
          </button>
        </div>
      </div>

      {/* Contenido */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={Globe}
          title="No encontramos proyectos con ese filtro"
          description="Cargá un nuevo proyecto web o limpiá los filtros de búsqueda."
          action={
            <button type="button" onClick={openNewModal} className="btn-primary text-xs">
              <Plus className="h-4 w-4" /> Crear proyecto
            </button>
          }
        />
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((proj) => (
            <article
              key={proj.id}
              className="card-surface flex flex-col justify-between p-5 transition-all hover:border-blue-200 hover:shadow-soft"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span
                      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
                        STATUS_BADGE[proj.status] || STATUS_BADGE['En desarrollo']
                      }`}
                    >
                      {proj.status}
                    </span>
                    <h3 className="mt-2.5 text-base font-extrabold text-[#0F172A]">
                      {proj.clientName}
                    </h3>
                    <p className="text-xs font-medium text-[#64748B]">{proj.projectName}</p>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEditModal(proj)}
                      title="Editar"
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-[#1D4ED8]"
                    >
                      <Edit3 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(proj)}
                      title="Eliminar"
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {/* Fechas */}
                <div className="mt-4 grid grid-cols-2 gap-2.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Inicio
                    </p>
                    <p className="mt-0.5 text-xs font-bold text-[#0F172A]">
                      {formatDateNumericES(proj.startDate)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Próximo cobro
                    </p>
                    <p className="mt-0.5 text-xs font-bold text-[#EA580C]">
                      {proj.nextPaymentDate
                        ? `${formatDateNumericES(proj.nextPaymentDate)}`
                        : proj.monthlyDay
                        ? `Día ${proj.monthlyDay} / mes`
                        : 'Sin definir'}
                    </p>
                    {proj.nextPaymentDate && (
                      <p className="text-[10px] font-medium text-[#64748B]">
                        {formatRelativeDaysES(proj.nextPaymentDate)}
                      </p>
                    )}
                  </div>
                </div>

                {proj.monthlyAmount > 0 && (
                  <div className="mt-2.5 flex items-center justify-between rounded-xl bg-blue-50/70 px-3 py-2 text-xs">
                    <span className="font-medium text-[#1D4ED8]">
                      Abono mensual {proj.monthlyDay ? `(día ${proj.monthlyDay})` : ''}
                    </span>
                    <span className="font-extrabold text-[#1D4ED8]">
                      {formatCurrencyARS(proj.monthlyAmount)}
                    </span>
                  </div>
                )}

                {proj.notes && (
                  <div className="mt-3 flex items-start gap-2 text-xs text-[#64748B]">
                    <StickyNote className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                    <p className="line-clamp-2">{proj.notes}</p>
                  </div>
                )}
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-[#E2E8F0] pt-3.5">
                {proj.url ? (
                  <a
                    href={normalizeUrl(proj.url)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#1D4ED8] to-[#2563EB] px-3.5 py-2 text-xs font-bold text-white shadow-sm transition-all hover:shadow-glow"
                  >
                    <Globe className="h-3.5 w-3.5" />
                    Abrir sitio web
                    <ExternalLink className="h-3 w-3" />
                  </a>
                ) : (
                  <span className="text-xs italic text-slate-400">Sin dominio cargado</span>
                )}

                <button
                  type="button"
                  onClick={() => openEditModal(proj)}
                  className="text-xs font-semibold text-[#64748B] hover:text-[#1D4ED8]"
                >
                  Editar detalle
                </button>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="card-surface overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
                <tr>
                  <th className="px-5 py-3.5">Cliente / Proyecto</th>
                  <th className="px-4 py-3.5">Estado</th>
                  <th className="px-4 py-3.5">Inicio</th>
                  <th className="px-4 py-3.5">Próximo cobro</th>
                  <th className="px-4 py-3.5">Sitio Web</th>
                  <th className="px-5 py-3.5 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {filtered.map((proj) => (
                  <tr key={proj.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5">
                      <p className="font-bold text-[#0F172A]">{proj.clientName}</p>
                      <p className="text-xs text-[#64748B]">{proj.projectName}</p>
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
                          STATUS_BADGE[proj.status] || STATUS_BADGE['En desarrollo']
                        }`}
                      >
                        {proj.status}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-xs font-medium text-[#64748B]">
                      {formatDateNumericES(proj.startDate)}
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-[#0F172A]">
                        <Calendar className="h-3.5 w-3.5 text-[#F97316]" />
                        {proj.nextPaymentDate ? formatDateNumericES(proj.nextPaymentDate) : '-'}
                      </div>
                      {proj.monthlyAmount > 0 && (
                        <p className="text-[11px] text-[#1D4ED8]">
                          {formatCurrencyARS(proj.monthlyAmount)}/mes
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3.5">
                      {proj.url ? (
                        <a
                          href={normalizeUrl(proj.url)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-bold text-[#2563EB] hover:underline"
                        >
                          Visitar web
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      ) : (
                        <span className="text-xs text-slate-400">—</span>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => openEditModal(proj)}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-[#1D4ED8]"
                      >
                        <Edit3 className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(proj)}
                        className="ml-1 rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal Crear / Editar Proyecto */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Editar proyecto web' : 'Nuevo proyecto web'}
        subtitle="Las fechas de cobro mensual se proyectan automáticamente en el Calendario."
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="label-text">Elegir cliente habitual (opcional)</label>
              <select
                value={form.clientId}
                onChange={(e) => handleClientPreset(e.target.value)}
                className="input-field"
              >
                <option value="">Escribir nombre manualmente...</option>
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label-text">Nombre del cliente *</label>
              <input
                type="text"
                required
                value={form.clientName}
                onChange={(e) => setForm({ ...form, clientName: e.target.value })}
                placeholder="Ej: Layus Motors"
                className="input-field"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="label-text">Tipo / Nombre del proyecto</label>
              <input
                type="text"
                value={form.projectName}
                onChange={(e) => setForm({ ...form, projectName: e.target.value })}
                placeholder="Ej: Web Catálogo + WhatsApp"
                className="input-field"
              />
            </div>
            <div>
              <label className="label-text">Estado del proyecto</label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
                className="input-field"
              >
                {PROJECT_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="label-text">Link directo al sitio web</label>
            <input
              type="text"
              value={form.url}
              onChange={(e) => setForm({ ...form, url: e.target.value })}
              placeholder="https://cliente.com.ar"
              className="input-field"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="label-text">Fecha de inicio</label>
              <input
                type="date"
                value={form.startDate}
                onChange={(e) => setForm({ ...form, startDate: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="label-text">Fecha de próximo cobro</label>
              <input
                type="date"
                value={form.nextPaymentDate}
                onChange={(e) => setForm({ ...form, nextPaymentDate: e.target.value })}
                className="input-field"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 rounded-xl border border-blue-100 bg-blue-50/40 p-3.5 sm:grid-cols-2">
            <div>
              <label className="label-text">Día de cobro mensual (1-31)</label>
              <input
                type="number"
                min="1"
                max="31"
                value={form.monthlyDay}
                onChange={(e) => setForm({ ...form, monthlyDay: e.target.value })}
                placeholder="Ej: 10"
                className="input-field"
              />
            </div>
            <div>
              <label className="label-text">Abono mensual ARS (opcional)</label>
              <input
                type="number"
                min="0"
                step="1"
                value={form.monthlyAmount}
                onChange={(e) => setForm({ ...form, monthlyAmount: e.target.value })}
                placeholder="Ej: 140000"
                className="input-field"
              />
            </div>
          </div>

          <div>
            <label className="label-text">Notas rápidas</label>
            <textarea
              rows={3}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder="Accesos, hosting, pendientes de diseño o comentarios del cliente..."
              className="input-field resize-none"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">
              Cancelar
            </button>
            <button type="submit" className="btn-primary">
              {editing ? 'Guardar cambios' : 'Crear proyecto'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
