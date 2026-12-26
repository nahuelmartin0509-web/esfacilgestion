import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  Edit3,
  ExternalLink,
  FileText,
  Link2,
  Plus,
  Repeat,
  Trash2,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAppData } from '../context/AppDataContext';
import {
  addDaysISO,
  diffDaysISO,
  formatCurrencyARS,
  formatDateNumericES,
  formatRelativeDaysES,
  getTodayISO,
} from '../utils/dateUtils';
import { Modal } from '../components/ui/Modal';
import { EmptyState } from '../components/ui/EmptyState';

function normalizeUrl(url = '') {
  if (!url) return '';
  return /^https?:\/\//i.test(url) ? url : `https://${url}`;
}

export function FinanzasModule() {
  const { sales, clients, createSale, updateSale, toggleSaleFinalPaid, deleteSale } = useAppData();

  const [filterTab, setFilterTab] = useState('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const today = getTodayISO();

  const [form, setForm] = useState({
    clientId: '',
    clientName: '',
    description: '',
    totalAmount: '',
    initialPaid: true,
    initialPaymentDate: today,
    finalPaymentDays: 15,
    finalPaymentDate: addDaysISO(today, 15),
    finalPaid: false,
    isRecurring: false,
    recurringAmount: '',
    recurringDay: 10,
    recurringConcept: 'Mantenimiento mensual',
    contractUrl: '',
    contractName: '',
    notes: '',
  });

  // Cálculos KPI superiores
  const metrics = useMemo(() => {
    let totalBilled = 0;
    let totalCollected = 0;
    let totalPending = 0;
    let monthlyRecurring = 0;

    sales.forEach((s) => {
      const total = Number(s.totalAmount) || 0;
      const part60 = Math.round(total * 0.6);
      const part40 = total - part60;

      totalBilled += total;
      if (s.initialPaid) totalCollected += part60;
      else totalPending += part60;

      if (s.finalPaid) totalCollected += part40;
      else totalPending += part40;

      if (s.isRecurring) monthlyRecurring += Number(s.recurringAmount) || 0;
    });

    return { totalBilled, totalCollected, totalPending, monthlyRecurring };
  }, [sales]);

  // Datos para gráfico limpio Cobrado vs Pendiente por cliente
  const chartData = useMemo(() => {
    return sales.slice(0, 7).map((s) => {
      const total = Number(s.totalAmount) || 0;
      const part60 = Math.round(total * 0.6);
      const part40 = total - part60;
      const cobrado = (s.initialPaid ? part60 : 0) + (s.finalPaid ? part40 : 0);
      const pendiente = total - cobrado;
      const label = s.clientName || 'Cliente';
      return {
        name: label.length > 14 ? `${label.slice(0, 13)}…` : label,
        Cobrado: cobrado,
        Pendiente: pendiente,
      };
    });
  }, [sales]);

  const filteredSales = useMemo(() => {
    return sales.filter((s) => {
      if (filterTab === 'pending') return !s.finalPaid || !s.initialPaid;
      if (filterTab === 'paid') return s.initialPaid && s.finalPaid;
      if (filterTab === 'recurring') return Boolean(s.isRecurring);
      return true;
    });
  }, [sales, filterTab]);

  // Cálculos en vivo dentro del modal 60% / 40%
  const formTotal = Number(form.totalAmount) || 0;
  const formPart60 = Math.round(formTotal * 0.6);
  const formPart40 = formTotal - formPart60;

  const openNewSale = () => {
    const now = getTodayISO();
    setEditing(null);
    setForm({
      clientId: '',
      clientName: '',
      description: '',
      totalAmount: '',
      initialPaid: true,
      initialPaymentDate: now,
      finalPaymentDays: 15,
      finalPaymentDate: addDaysISO(now, 15),
      finalPaid: false,
      isRecurring: false,
      recurringAmount: '',
      recurringDay: 10,
      recurringConcept: 'Mantenimiento mensual',
      contractUrl: '',
      contractName: '',
      notes: '',
    });
    setModalOpen(true);
  };

  const openEditSale = (sale) => {
    setEditing(sale);
    setForm({
      clientId: sale.clientId || '',
      clientName: sale.clientName || '',
      description: sale.description || '',
      totalAmount: String(sale.totalAmount || ''),
      initialPaid: Boolean(sale.initialPaid),
      initialPaymentDate: sale.initialPaymentDate || today,
      finalPaymentDays: sale.finalPaymentDays ?? 15,
      finalPaymentDate: sale.finalPaymentDate || addDaysISO(sale.initialPaymentDate || today, 15),
      finalPaid: Boolean(sale.finalPaid),
      isRecurring: Boolean(sale.isRecurring),
      recurringAmount: sale.recurringAmount ? String(sale.recurringAmount) : '',
      recurringDay: sale.recurringDay || 10,
      recurringConcept: sale.recurringConcept || 'Mantenimiento mensual',
      contractUrl: sale.contractUrl || sale.contract?.url || '',
      contractName: sale.contractName || sale.contract?.name || '',
      notes: sale.notes || '',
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

  const handleInitialDateChange = (newDate) => {
    setForm((prev) => ({
      ...prev,
      initialPaymentDate: newDate,
      finalPaymentDate: addDaysISO(newDate, prev.finalPaymentDays || 15),
    }));
  };

  const handleFinalDaysChange = (daysVal) => {
    const num = Math.max(0, Number(daysVal) || 0);
    setForm((prev) => ({
      ...prev,
      finalPaymentDays: num,
      finalPaymentDate: addDaysISO(prev.initialPaymentDate || today, num),
    }));
  };

  const handleFinalExactDateChange = (exactDate) => {
    setForm((prev) => ({
      ...prev,
      finalPaymentDate: exactDate,
      finalPaymentDays: Math.max(0, diffDaysISO(prev.initialPaymentDate || today, exactDate)),
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.clientName.trim() || !formTotal) return;
    setSubmitting(true);
    try {
      const payload = {
        ...form,
        totalAmount: formTotal,
        recurringAmount: form.isRecurring ? Number(form.recurringAmount) || 0 : 0,
        recurringDay: form.isRecurring ? Number(form.recurringDay) || 10 : null,
      };
      if (editing) {
        await updateSale(editing.id, payload);
      } else {
        await createSale(payload);
      }
      setModalOpen(false);
    } catch {
      // El error queda visible en el banner global y toast
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (sale) => {
    if (window.confirm(`¿Eliminar la venta de "${sale.clientName}"?`)) {
      try {
        await deleteSale(sale.id);
      } catch {
        // Error mostrado por AppDataContext
      }
    }
  };

  return (
    <div className="space-y-6">
      {/* Tarjetas de resumen superior */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="card-surface p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#64748B]">Total facturado</span>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
              <Wallet className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-3 text-2xl font-extrabold tracking-tight text-[#0F172A]">
            {formatCurrencyARS(metrics.totalBilled)}
          </p>
          <p className="mt-1 text-xs text-[#64748B]">{sales.length} cierres registrados</p>
        </div>

        <div className="card-surface border-blue-100 p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#64748B]">Cobrado (60% + finales)</span>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-[#1D4ED8]">
              <CheckCircle2 className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-3 text-2xl font-extrabold tracking-tight text-[#1D4ED8]">
            {formatCurrencyARS(metrics.totalCollected)}
          </p>
          <p className="mt-1 text-xs font-medium text-[#2563EB]">
            {metrics.totalBilled > 0
              ? `${Math.round((metrics.totalCollected / metrics.totalBilled) * 100)}% del total acreditado`
              : 'Sin cobros aún'}
          </p>
        </div>

        <div className="card-surface border-orange-200/80 bg-gradient-to-br from-orange-50/50 to-white p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#64748B]">
              Pendiente de cobro (40%)
            </span>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-100 text-[#EA580C]">
              <AlertTriangle className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-3 text-2xl font-extrabold tracking-tight text-[#EA580C]">
            {formatCurrencyARS(metrics.totalPending)}
          </p>
          <p className="mt-1 text-xs font-medium text-[#64748B]">
            {sales.filter((s) => !s.finalPaid).length} saldos 40% por ingresar
          </p>
        </div>

        <div className="card-surface p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#64748B]">
              Recurrente mensual estimado
            </span>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
              <Repeat className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-3 text-2xl font-extrabold tracking-tight text-[#0F172A]">
            {formatCurrencyARS(metrics.monthlyRecurring)}
          </p>
          <p className="mt-1 text-xs text-[#64748B]">
            {sales.filter((s) => s.isRecurring).length} abonos activos por mes
          </p>
        </div>
      </div>

      {/* Gráfico simple de flujo Cobrado vs Pendiente */}
      {chartData.length > 0 && (
        <section className="card-surface p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="flex items-center gap-2 text-sm font-extrabold text-[#0F172A]">
                <TrendingUp className="h-4 w-4 text-[#2563EB]" />
                Estado de cobros 60% / 40% por proyecto
              </h3>
              <p className="text-xs text-[#64748B]">
                Comparativa rápida entre saldo acreditado y saldo pendiente de ingreso.
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs font-semibold">
              <span className="inline-flex items-center gap-1.5 text-[#1D4ED8]">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#2563EB]" /> Cobrado
              </span>
              <span className="inline-flex items-center gap-1.5 text-[#EA580C]">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#F97316]" /> Pendiente (40%)
              </span>
            </div>
          </div>

          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} barGap={6} margin={{ top: 6, right: 8, left: 4, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis
                  dataKey="name"
                  tick={{ fill: '#64748B', fontSize: 11, fontWeight: 600 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: '#64748B', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => `$${Math.round(v / 1000)}k`}
                />
                <Tooltip
                  formatter={(value) => formatCurrencyARS(value)}
                  contentStyle={{
                    borderRadius: '14px',
                    border: '1px solid #E2E8F0',
                    boxShadow: '0 8px 24px rgba(15,23,42,0.08)',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="Cobrado" fill="#2563EB" radius={[6, 6, 0, 0]} maxBarSize={36} />
                <Bar dataKey="Pendiente" fill="#F97316" radius={[6, 6, 0, 0]} maxBarSize={36} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      )}

      {/* Barra de filtros y botón nueva venta */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-1 rounded-xl border border-[#E2E8F0] bg-white p-1 shadow-card">
          {[
            { id: 'all', label: `Todas (${sales.length})` },
            { id: 'pending', label: `40% Pendiente (${sales.filter((s) => !s.finalPaid).length})` },
            {
              id: 'paid',
              label: `Cobradas 100% (${sales.filter((s) => s.initialPaid && s.finalPaid).length})`,
            },
            { id: 'recurring', label: `Con mensual (${sales.filter((s) => s.isRecurring).length})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilterTab(tab.id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                filterTab === tab.id
                  ? 'bg-blue-50 text-[#1D4ED8]'
                  : 'text-[#64748B] hover:text-[#0F172A]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <button type="button" onClick={openNewSale} className="btn-primary">
          <Plus className="h-4 w-4" />
          Registrar venta 60/40
        </button>
      </div>

      {/* Lista de Ventas y Contratos */}
      {filteredSales.length === 0 ? (
        <EmptyState
          icon={Wallet}
          title="No hay ventas en esta categoría"
          description="Registrá un cierre con cálculo automático 60% / 40% y se sincronizará con tu calendario."
          action={
            <button type="button" onClick={openNewSale} className="btn-primary text-xs">
              <Plus className="h-4 w-4" /> Registrar venta
            </button>
          }
        />
      ) : (
        <div className="space-y-4">
          {filteredSales.map((sale) => {
            const total = Number(sale.totalAmount) || 0;
            const part60 = Math.round(total * 0.6);
            const part40 = total - part60;
            const fullyPaid = sale.initialPaid && sale.finalPaid;
            const contractUrl = sale.contractUrl || sale.contract?.url || '';
            const contractLabel =
              sale.contractName || sale.contract?.name || 'Contrato en la nube';

            return (
              <article
                key={sale.id}
                className="card-surface overflow-hidden p-5 transition-all hover:border-blue-200"
              >
                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                  {/* Info principal */}
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-extrabold text-[#0F172A]">{sale.clientName}</h3>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                          fullyPaid
                            ? 'bg-blue-50 text-[#1D4ED8]'
                            : 'bg-orange-50 text-[#EA580C]'
                        }`}
                      >
                        {fullyPaid ? 'Cobrado 100%' : '60% Cobrado · 40% Pendiente'}
                      </span>
                      {sale.isRecurring && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-sky-50 px-2.5 py-0.5 text-[11px] font-bold text-sky-700">
                          <Repeat className="h-3 w-3" />
                          {formatCurrencyARS(sale.recurringAmount)}/mes · Día {sale.recurringDay}
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-[#64748B]">{sale.description}</p>
                    {sale.notes && <p className="text-xs text-slate-400">{sale.notes}</p>}
                  </div>

                  {/* Monto total + acciones */}
                  <div className="flex items-center justify-between gap-4 lg:justify-end">
                    <div className="text-left lg:text-right">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                        Total proyecto
                      </p>
                      <p className="text-xl font-extrabold text-[#0F172A]">
                        {formatCurrencyARS(total)}
                      </p>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEditSale(sale)}
                        title="Editar venta"
                        className="rounded-xl p-2 text-slate-400 hover:bg-slate-100 hover:text-[#1D4ED8]"
                      >
                        <Edit3 className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(sale)}
                        title="Eliminar venta"
                        className="rounded-xl p-2 text-slate-400 hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Desglose 60% / 40% + Contrato (Link Drive/externo) */}
                <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3">
                  {/* Bloque 60% */}
                  <div className="rounded-xl border border-blue-100 bg-blue-50/40 p-3.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-[#1D4ED8]">60% Inicial</span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          sale.initialPaid
                            ? 'bg-blue-100 text-[#1D4ED8]'
                            : 'bg-orange-100 text-[#EA580C]'
                        }`}
                      >
                        {sale.initialPaid ? 'Cobrado' : 'Pendiente'}
                      </span>
                    </div>
                    <p className="mt-1 text-lg font-extrabold text-[#0F172A]">
                      {formatCurrencyARS(part60)}
                    </p>
                    <p className="mt-0.5 text-xs text-[#64748B]">
                      Fecha:{' '}
                      <strong className="text-slate-700">
                        {formatDateNumericES(sale.initialPaymentDate)}
                      </strong>
                    </p>
                  </div>

                  {/* Bloque 40% */}
                  <div
                    className={`rounded-xl border p-3.5 ${
                      sale.finalPaid
                        ? 'border-blue-100 bg-blue-50/40'
                        : 'border-orange-200 bg-orange-50/50'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className={`text-xs font-bold ${
                          sale.finalPaid ? 'text-[#1D4ED8]' : 'text-[#EA580C]'
                        }`}
                      >
                        40% Final
                      </span>
                      <button
                        type="button"
                        onClick={() => toggleSaleFinalPaid(sale)}
                        className={`rounded-lg px-2 py-0.5 text-[11px] font-bold transition-all ${
                          sale.finalPaid
                            ? 'bg-blue-100 text-[#1D4ED8] hover:bg-blue-200'
                            : 'bg-[#F97316] text-white shadow-sm hover:bg-[#EA580C]'
                        }`}
                      >
                        {sale.finalPaid ? 'Cobrado ✓' : 'Marcar cobrado'}
                      </button>
                    </div>
                    <p className="mt-1 text-lg font-extrabold text-[#0F172A]">
                      {formatCurrencyARS(part40)}
                    </p>
                    <p className="mt-0.5 flex items-center gap-1 text-xs text-[#64748B]">
                      <CalendarClock className="h-3.5 w-3.5 text-[#F97316]" />
                      {formatDateNumericES(sale.finalPaymentDate)} (
                      {formatRelativeDaysES(sale.finalPaymentDate)})
                    </p>
                  </div>

                  {/* Bloque Contrato (Link externo sin Storage) */}
                  <div className="flex flex-col justify-between rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-[#64748B]">Contrato (Link)</span>
                      <FileText className="h-4 w-4 text-slate-400" />
                    </div>

                    {contractUrl ? (
                      <div className="mt-2">
                        <p
                          className="truncate text-xs font-bold text-[#0F172A]"
                          title={contractLabel}
                        >
                          {contractLabel}
                        </p>
                        <div className="mt-2 flex items-center gap-2">
                          <a
                            href={normalizeUrl(contractUrl)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-white px-3 py-1.5 text-[11px] font-bold text-[#1D4ED8] shadow-card transition-colors hover:bg-blue-50"
                          >
                            Abrir contrato
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        </div>
                      </div>
                    ) : (
                      <div className="mt-2 flex items-center justify-between">
                        <span className="text-xs text-slate-400">Sin link cargado</span>
                        <button
                          type="button"
                          onClick={() => openEditSale(sale)}
                          className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1 text-[11px] font-bold text-[#2563EB] shadow-card hover:bg-blue-50"
                        >
                          <Link2 className="h-3 w-3" />
                          Pegar link
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Modal: Registrar / Editar Venta 60% / 40% */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Editar venta / finanzas' : 'Registrar nueva venta (60% / 40%)'}
        subtitle="El sistema calcula los montos y sincroniza los cobros automáticamente con el Calendario."
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Cliente y descripción */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="label-text">Cliente habitual (opcional)</label>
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
              <label className="label-text">Servicio / Proyecto</label>
              <input
                type="text"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Ej: Desarrollo Web Catálogo"
                className="input-field"
              />
            </div>
            <div>
              <label className="label-text">Monto total del proyecto (ARS) *</label>
              <input
                type="number"
                required
                min="1"
                step="1"
                value={form.totalAmount}
                onChange={(e) => setForm({ ...form, totalAmount: e.target.value })}
                placeholder="Ej: 1200000"
                className="input-field font-bold"
              />
            </div>
          </div>

          {/* Vista previa automática 60% / 40% */}
          <div className="grid grid-cols-1 gap-3 rounded-2xl border border-blue-100 bg-gradient-to-r from-blue-50/70 via-white to-orange-50/70 p-4 sm:grid-cols-2">
            <div className="rounded-xl border border-blue-200/70 bg-white p-3.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-[#1D4ED8]">
                  60% Inicial
                </span>
                <label className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 text-xs font-semibold text-slate-700">
                  <input
                    type="checkbox"
                    checked={form.initialPaid}
                    onChange={(e) => setForm({ ...form, initialPaid: e.target.checked })}
                    className="h-4 w-4 rounded border-slate-300 text-[#2563EB] focus:ring-[#2563EB]"
                  />
                  Cobrado
                </label>
              </div>
              <p className="mt-1.5 text-2xl font-extrabold text-[#1D4ED8]">
                {formatCurrencyARS(formPart60)}
              </p>
              <div className="mt-3">
                <label className="mb-1 block text-[11px] font-semibold text-[#64748B]">
                  Fecha pago del 60%
                </label>
                <input
                  type="date"
                  value={form.initialPaymentDate}
                  onChange={(e) => handleInitialDateChange(e.target.value)}
                  className="input-field py-1.5 text-xs"
                />
              </div>
            </div>

            <div className="rounded-xl border border-orange-200/80 bg-white p-3.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-[#EA580C]">
                  40% Final
                </span>
                <label className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 text-xs font-semibold text-slate-700">
                  <input
                    type="checkbox"
                    checked={form.finalPaid}
                    onChange={(e) => setForm({ ...form, finalPaid: e.target.checked })}
                    className="h-4 w-4 rounded border-slate-300 text-[#F97316] focus:ring-[#F97316]"
                  />
                  Cobrado
                </label>
              </div>
              <p className="mt-1.5 text-2xl font-extrabold text-[#EA580C]">
                {formatCurrencyARS(formPart40)}
              </p>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-[#64748B]">
                    ¿En cuántos días?
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="365"
                    value={form.finalPaymentDays}
                    onChange={(e) => handleFinalDaysChange(e.target.value)}
                    className="input-field py-1.5 text-xs font-bold"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-[#64748B]">
                    O fecha exacta
                  </label>
                  <input
                    type="date"
                    value={form.finalPaymentDate}
                    onChange={(e) => handleFinalExactDateChange(e.target.value)}
                    className="input-field py-1.5 text-xs"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Cobro recurrente mensual */}
          <div className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
            <label className="flex cursor-pointer items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <input
                  type="checkbox"
                  checked={form.isRecurring}
                  onChange={(e) => setForm({ ...form, isRecurring: e.target.checked })}
                  className="h-4 w-4 rounded border-slate-300 text-[#2563EB] focus:ring-[#2563EB]"
                />
                <div>
                  <p className="text-sm font-bold text-[#0F172A]">
                    Incluir cobro recurrente / mensual
                  </p>
                  <p className="text-xs text-[#64748B]">
                    Ej. mantenimiento web, hosting o gestión de pauta. Se proyecta cada mes en el calendario.
                  </p>
                </div>
              </div>
              <Repeat className="h-4 w-4 text-[#2563EB]" />
            </label>

            {form.isRecurring && (
              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className="label-text">Monto mensual (ARS)</label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={form.recurringAmount}
                    onChange={(e) => setForm({ ...form, recurringAmount: e.target.value })}
                    placeholder="Ej: 150000"
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="label-text">Día de cobro (1-31)</label>
                  <input
                    type="number"
                    min="1"
                    max="31"
                    value={form.recurringDay}
                    onChange={(e) => setForm({ ...form, recurringDay: e.target.value })}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="label-text">Concepto</label>
                  <input
                    type="text"
                    value={form.recurringConcept}
                    onChange={(e) => setForm({ ...form, recurringConcept: e.target.value })}
                    placeholder="Mantenimiento / Pauta"
                    className="input-field"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Contrato por link (Google Drive / PDF externo — sin Firebase Storage) */}
          <div className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
            <div className="mb-3 flex items-center justify-between gap-2">
              <div>
                <p className="text-sm font-bold text-[#0F172A]">Link del contrato</p>
                <p className="text-xs text-[#64748B]">
                  Pegá el enlace de Google Drive, Dropbox o PDF online (100% gratis, sin Storage).
                </p>
              </div>
              <Link2 className="h-4 w-4 text-[#2563EB]" />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="label-text">URL del contrato</label>
                <input
                  type="text"
                  value={form.contractUrl}
                  onChange={(e) => setForm({ ...form, contractUrl: e.target.value })}
                  placeholder="https://drive.google.com/file/d/..."
                  className="input-field"
                />
              </div>
              <div>
                <label className="label-text">Nombre / etiqueta (opcional)</label>
                <input
                  type="text"
                  value={form.contractName}
                  onChange={(e) => setForm({ ...form, contractName: e.target.value })}
                  placeholder="Ej: Contrato Layus Motors 2026"
                  className="input-field"
                />
              </div>
            </div>

            {form.contractUrl.trim() && (
              <div className="mt-2.5 flex justify-end">
                <a
                  href={normalizeUrl(form.contractUrl.trim())}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1D4ED8] hover:underline"
                >
                  Probar enlace en nueva pestaña
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            )}
          </div>

          <div>
            <label className="label-text">Notas adicionales</label>
            <textarea
              rows={2}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder="Ej: Factura C emitida, transferencia a cuenta Galicia..."
              className="input-field resize-none"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">
              Cancelar
            </button>
            <button type="submit" disabled={submitting} className="btn-primary">
              {submitting
                ? 'Guardando...'
                : editing
                ? 'Guardar cambios'
                : 'Guardar venta y sincronizar'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
