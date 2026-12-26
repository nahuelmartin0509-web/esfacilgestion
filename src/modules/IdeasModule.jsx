import React, { useMemo, useState } from 'react';
import {
  Building2,
  Edit3,
  ExternalLink,
  Lightbulb,
  Link2,
  Plus,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useAppData } from '../context/AppDataContext';
import { formatDateShortES } from '../utils/dateUtils';
import { Modal } from '../components/ui/Modal';
import { EmptyState } from '../components/ui/EmptyState';

const CATEGORIES = ['Diseño Web', 'Reels / Contenido', 'Referencia UI', 'Ads / Ventas', 'Branding'];

function detectSourceMeta(url = '') {
  const lower = url.toLowerCase();
  if (lower.includes('instagram.com')) {
    return { label: 'Instagram / Reel', bar: 'from-pink-500 via-orange-400 to-amber-400', domain: 'instagram.com' };
  }
  if (lower.includes('pinterest.')) {
    return { label: 'Pinterest', bar: 'from-red-500 to-rose-400', domain: 'pinterest.com' };
  }
  if (lower.includes('dribbble.com')) {
    return { label: 'Dribbble', bar: 'from-pink-500 to-rose-500', domain: 'dribbble.com' };
  }
  if (lower.includes('behance.net')) {
    return { label: 'Behance', bar: 'from-[#1D4ED8] to-[#3B82F6]', domain: 'behance.net' };
  }
  if (lower.includes('awwwards.com')) {
    return { label: 'Awwwards', bar: 'from-slate-800 to-slate-600', domain: 'awwwards.com' };
  }
  if (lower.includes('youtube.com') || lower.includes('youtu.be')) {
    return { label: 'YouTube', bar: 'from-red-600 to-orange-500', domain: 'youtube.com' };
  }
  let host = 'Enlace web';
  try {
    host = new URL(url.startsWith('http') ? url : `https://${url}`).hostname.replace(/^www\./, '');
  } catch {
    host = 'Enlace web';
  }
  return { label: 'Referencia Web', bar: 'from-[#1D4ED8] to-[#60A5FA]', domain: host };
}

function normalizeUrl(url = '') {
  if (!url) return '#';
  return /^https?:\/\//i.test(url) ? url : `https://${url}`;
}

export function IdeasModule() {
  const { ideas, clients, createIdea, updateIdea, deleteIdea } = useAppData();

  const [scopeFilter, setScopeFilter] = useState('all'); // 'all' | 'agencia' | 'cliente'
  const [clientFilter, setClientFilter] = useState('');
  const [search, setSearch] = useState('');

  // Formulario rápido inline arriba
  const [quickUrl, setQuickUrl] = useState('');
  const [quickTitle, setQuickTitle] = useState('');
  const [quickScope, setQuickScope] = useState('agencia');
  const [quickClientId, setQuickClientId] = useState('');

  // Modal edición / alta detallada
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({
    title: '',
    url: '',
    notes: '',
    scope: 'agencia',
    clientId: '',
    category: 'Diseño Web',
  });

  const clientMap = useMemo(() => new Map(clients.map((c) => [c.id, c.name])), [clients]);

  const filteredIdeas = useMemo(() => {
    return ideas.filter((idea) => {
      if (scopeFilter === 'agencia' && idea.scope !== 'agencia') return false;
      if (scopeFilter === 'cliente') {
        if (idea.scope !== 'cliente') return false;
        if (clientFilter && idea.clientId !== clientFilter) return false;
      }
      const q = search.trim().toLowerCase();
      if (!q) return true;
      const clientName = clientMap.get(idea.clientId) || '';
      return (
        idea.title.toLowerCase().includes(q) ||
        (idea.notes || '').toLowerCase().includes(q) ||
        (idea.url || '').toLowerCase().includes(q) ||
        clientName.toLowerCase().includes(q)
      );
    });
  }, [ideas, scopeFilter, clientFilter, search, clientMap]);

  const handleQuickAdd = async (e) => {
    e.preventDefault();
    if (!quickUrl.trim() || !quickTitle.trim()) return;
    await createIdea({
      title: quickTitle,
      url: quickUrl,
      scope: quickScope,
      clientId: quickScope === 'cliente' ? quickClientId || clients[0]?.id || '' : '',
      category: 'Referencia UI',
      notes: '',
    });
    setQuickUrl('');
    setQuickTitle('');
  };

  const openNewModal = () => {
    setEditing(null);
    setForm({
      title: '',
      url: '',
      notes: '',
      scope: 'agencia',
      clientId: clients[0]?.id || '',
      category: 'Diseño Web',
    });
    setModalOpen(true);
  };

  const openEditModal = (idea) => {
    setEditing(idea);
    setForm({
      title: idea.title || '',
      url: idea.url || '',
      notes: idea.notes || '',
      scope: idea.scope || 'agencia',
      clientId: idea.clientId || clients[0]?.id || '',
      category: idea.category || 'Diseño Web',
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.url.trim()) return;
    const payload = {
      ...form,
      clientId: form.scope === 'cliente' ? form.clientId : '',
    };
    if (editing) {
      await updateIdea(editing.id, payload);
    } else {
      await createIdea(payload);
    }
    setModalOpen(false);
  };

  const handleDelete = async (idea) => {
    if (window.confirm(`¿Eliminar la idea "${idea.title}"?`)) {
      await deleteIdea(idea.id);
    }
  };

  return (
    <div className="space-y-6">
      {/* Barra de guardado rápido de enlaces */}
      <section className="card-surface p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="flex items-center gap-2 text-base font-extrabold text-[#0F172A]">
              <Sparkles className="h-4 w-4 text-[#2563EB]" />
              Guardar referencia rápida
            </h2>
            <p className="text-xs text-[#64748B]">
              Pegá un link de web, Reel o Pinterest y etiquetalo para EsFácil o para un cliente específico.
            </p>
          </div>
          <button type="button" onClick={openNewModal} className="btn-secondary py-1.5 text-xs">
            <Plus className="h-3.5 w-3.5" />
            Carga con notas
          </button>
        </div>

        <form onSubmit={handleQuickAdd} className="grid grid-cols-1 gap-2.5 lg:grid-cols-12">
          <div className="relative lg:col-span-4">
            <Link2 className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              required
              value={quickUrl}
              onChange={(e) => setQuickUrl(e.target.value)}
              placeholder="Pegá el link (Reel, web, Pinterest...)"
              className="input-field py-2 pl-10 text-xs"
            />
          </div>

          <div className="lg:col-span-3">
            <input
              type="text"
              required
              value={quickTitle}
              onChange={(e) => setQuickTitle(e.target.value)}
              placeholder="Título o nota breve..."
              className="input-field py-2 text-xs"
            />
          </div>

          <div className="flex gap-2 lg:col-span-3">
            <select
              value={quickScope}
              onChange={(e) => {
                setQuickScope(e.target.value);
                if (e.target.value === 'cliente' && !quickClientId && clients[0]) {
                  setQuickClientId(clients[0].id);
                }
              }}
              aria-label="Destino de la idea"
              className="input-field py-2 text-xs font-semibold"
            >
              <option value="agencia">Agencia (EsFácil)</option>
              <option value="cliente">Cliente específico</option>
            </select>

            {quickScope === 'cliente' && (
              <select
                value={quickClientId}
                onChange={(e) => setQuickClientId(e.target.value)}
                aria-label="Seleccionar cliente"
                className="input-field py-2 text-xs font-semibold"
              >
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div className="lg:col-span-2">
            <button type="submit" className="btn-primary w-full py-2 text-xs">
              <Plus className="h-4 w-4" />
              Guardar idea
            </button>
          </div>
        </form>
      </section>

      {/* Filtros rápidos arriba */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 rounded-xl border border-[#E2E8F0] bg-white p-1 shadow-card">
            <button
              type="button"
              onClick={() => {
                setScopeFilter('all');
                setClientFilter('');
              }}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                scopeFilter === 'all'
                  ? 'bg-blue-50 text-[#1D4ED8]'
                  : 'text-[#64748B] hover:text-[#0F172A]'
              }`}
            >
              Todas ({ideas.length})
            </button>
            <button
              type="button"
              onClick={() => {
                setScopeFilter('agencia');
                setClientFilter('');
              }}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                scopeFilter === 'agencia'
                  ? 'bg-blue-50 text-[#1D4ED8]'
                  : 'text-[#64748B] hover:text-[#0F172A]'
              }`}
            >
              Solo Agencia ({ideas.filter((i) => i.scope === 'agencia').length})
            </button>
            <button
              type="button"
              onClick={() => setScopeFilter('cliente')}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                scopeFilter === 'cliente'
                  ? 'bg-orange-50 text-[#EA580C]'
                  : 'text-[#64748B] hover:text-[#0F172A]'
              }`}
            >
              Por Cliente ({ideas.filter((i) => i.scope === 'cliente').length})
            </button>
          </div>

          {scopeFilter === 'cliente' && (
            <select
              value={clientFilter}
              onChange={(e) => setClientFilter(e.target.value)}
              aria-label="Filtrar ideas por cliente"
              className="rounded-xl border border-orange-200 bg-white px-3 py-2 text-xs font-bold text-[#0F172A] shadow-card focus:border-[#F97316] focus:outline-none"
            >
              <option value="">Todos los clientes</option>
              {clients.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          )}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar inspiración..."
            className="input-field py-2 pl-10 text-xs"
          />
        </div>
      </div>

      {/* Grid visual de tarjetas */}
      {filteredIdeas.length === 0 ? (
        <EmptyState
          icon={Lightbulb}
          title="Todavía no hay ideas en este filtro"
          description="Guardá referencias de webs, Reels o inspiración visual desde la barra superior."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filteredIdeas.map((idea) => {
            const source = detectSourceMeta(idea.url);
            const isAgency = idea.scope === 'agencia';
            const clientName = clientMap.get(idea.clientId) || 'Cliente';

            return (
              <article
                key={idea.id}
                className="card-surface group flex flex-col justify-between overflow-hidden transition-all hover:border-blue-200 hover:shadow-soft"
              >
                <div>
                  {/* Franja superior visual por plataforma */}
                  <div className={`h-2 w-full bg-gradient-to-r ${source.bar}`} />

                  <div className="p-5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {isAgency ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-bold text-[#1D4ED8]">
                            <Sparkles className="h-3 w-3" />
                            Agencia (EsFácil)
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full bg-orange-50 px-2.5 py-0.5 text-[11px] font-bold text-[#EA580C]">
                            <Building2 className="h-3 w-3" />
                            {clientName}
                          </span>
                        )}

                        {idea.category && (
                          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-[#64748B]">
                            {idea.category}
                          </span>
                        )}
                      </div>

                      <div className="flex shrink-0 items-center gap-1 opacity-100 sm:opacity-0 sm:group-hover:opacity-100">
                        <button
                          type="button"
                          onClick={() => openEditModal(idea)}
                          title="Editar idea"
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-[#1D4ED8]"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(idea)}
                          title="Eliminar idea"
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    <h3 className="mt-3 text-base font-extrabold leading-snug text-[#0F172A]">
                      {idea.title}
                    </h3>

                    {idea.notes && (
                      <p className="mt-2 text-xs leading-relaxed text-[#64748B]">{idea.notes}</p>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between border-t border-[#E2E8F0] bg-[#F8FAFC]/70 px-5 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-[11px] font-bold text-slate-600">{source.label}</p>
                    <p className="truncate text-[10px] text-slate-400">
                      {source.domain}
                      {idea.createdAtDate || typeof idea.createdAt === 'string'
                        ? ` · ${formatDateShortES(idea.createdAtDate || idea.createdAt)}`
                        : ''}
                    </p>
                  </div>

                  <a
                    href={normalizeUrl(idea.url)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-bold text-[#1D4ED8] shadow-card transition-all hover:border-blue-200 hover:bg-blue-50"
                  >
                    Abrir link
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Modal: Crear / Editar Idea */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Editar referencia' : 'Nueva idea / referencia'}
        subtitle="Centralizá inspiración visual, Reels y ejemplos web para tu equipo."
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="label-text">Link de referencia *</label>
            <input
              type="text"
              required
              value={form.url}
              onChange={(e) => setForm({ ...form, url: e.target.value })}
              placeholder="https://..."
              className="input-field"
            />
          </div>

          <div>
            <label className="label-text">Título breve *</label>
            <input
              type="text"
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="Ej: Animación de galería interactiva para concesionarias"
              className="input-field"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="label-text">¿Para quién es?</label>
              <select
                value={form.scope}
                onChange={(e) => setForm({ ...form, scope: e.target.value })}
                className="input-field"
              >
                <option value="agencia">Agencia (EsFácil)</option>
                <option value="cliente">Cliente específico</option>
              </select>
            </div>

            {form.scope === 'cliente' ? (
              <div>
                <label className="label-text">Seleccionar cliente</label>
                <select
                  value={form.clientId}
                  onChange={(e) => setForm({ ...form, clientId: e.target.value })}
                  className="input-field"
                >
                  {clients.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <div>
                <label className="label-text">Categoría</label>
                <select
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  className="input-field"
                >
                  {CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {form.scope === 'cliente' && (
            <div>
              <label className="label-text">Categoría</label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="input-field"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="label-text">Nota / Qué nos gustó de esta referencia</label>
            <textarea
              rows={3}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder="Ej: Muy buena estructura de CTA y velocidad en celular..."
              className="input-field resize-none"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">
              Cancelar
            </button>
            <button type="submit" className="btn-primary">
              {editing ? 'Guardar cambios' : 'Guardar idea'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
