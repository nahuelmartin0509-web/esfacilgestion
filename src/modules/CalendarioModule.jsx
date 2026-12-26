import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Plus,
  Repeat,
  Wallet,
} from 'lucide-react';
import { useAppData } from '../context/AppDataContext';
import { buildCalendarEventsForMonth } from '../utils/calendarEngine';
import {
  formatCurrencyARS,
  formatDateLongES,
  formatMonthYearES,
  getMonthCalendarCells,
  getTodayISO,
} from '../utils/dateUtils';
import { Modal } from '../components/ui/Modal';

const WEEKDAYS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];

const EVENT_PILL_STYLES = {
  blue: 'bg-blue-50 text-[#1D4ED8] border-blue-200',
  orange: 'bg-orange-50 text-[#EA580C] border-orange-200',
  sky: 'bg-sky-50 text-sky-700 border-sky-200',
  indigo: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  slate: 'bg-slate-100 text-slate-500 border-slate-200 line-through',
};

const FILTER_OPTIONS = [
  { id: 'all', label: 'Todos los eventos' },
  { id: 'payment_received', label: 'Pagos recibidos' },
  { id: 'payment_due', label: 'Vencimientos 40%' },
  { id: 'recurring', label: 'Abonos mensuales' },
  { id: 'task', label: 'Tareas' },
];

export function CalendarioModule() {
  const { sales, projects, tasks, clients, toggleSaleFinalPaid, toggleTask, createTask } =
    useAppData();

  const todayISO = getTodayISO();
  const initialDate = new Date();
  const [viewYear, setViewYear] = useState(initialDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(initialDate.getMonth());
  const [selectedDate, setSelectedDate] = useState(todayISO);
  const [kindFilter, setKindFilter] = useState('all');

  // Modal rápido para agendar tarea en el día seleccionado
  const [quickTaskOpen, setQuickTaskOpen] = useState(false);
  const [taskTitle, setTaskTitle] = useState('');
  const [taskClientId, setTaskClientId] = useState('');

  const cells = useMemo(() => getMonthCalendarCells(viewYear, viewMonth), [viewYear, viewMonth]);

  const { events, byDate } = useMemo(() => {
    const built = buildCalendarEventsForMonth({
      year: viewYear,
      monthIndex: viewMonth,
      sales,
      projects,
      tasks,
      clients,
    });
    if (kindFilter === 'all') return built;

    const filteredEvents = built.events.filter((e) => e.kind === kindFilter);
    const filteredByDate = {};
    filteredEvents.forEach((ev) => {
      if (!filteredByDate[ev.date]) filteredByDate[ev.date] = [];
      filteredByDate[ev.date].push(ev);
    });
    return { events: filteredEvents, byDate: filteredByDate };
  }, [viewYear, viewMonth, sales, projects, tasks, clients, kindFilter]);

  // Resumen financiero del mes visible
  const monthSummary = useMemo(() => {
    const prefix = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}`;
    let received = 0;
    let due40 = 0;
    let recurring = 0;
    let tasksCount = 0;

    events.forEach((ev) => {
      if (!ev.date.startsWith(prefix)) return;
      if (ev.kind === 'payment_received') received += ev.amount || 0;
      if (ev.kind === 'payment_due') due40 += ev.amount || 0;
      if (ev.kind === 'recurring') recurring += ev.amount || 0;
      if (ev.kind === 'task') tasksCount += 1;
    });

    return { received, due40, recurring, tasksCount };
  }, [events, viewYear, viewMonth]);

  const selectedDayEvents = byDate[selectedDate] || [];

  const goPrevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const goToday = () => {
    const now = new Date();
    setViewYear(now.getFullYear());
    setViewMonth(now.getMonth());
    setSelectedDate(getTodayISO());
  };

  const handleMarkFinalPaid = async (saleId) => {
    const found = sales.find((s) => s.id === saleId);
    if (found) {
      await toggleSaleFinalPaid(found);
    }
  };

  const handleAddDayTask = async (e) => {
    e.preventDefault();
    if (!taskTitle.trim()) return;
    await createTask({
      title: taskTitle,
      clientId: taskClientId,
      dueDate: selectedDate,
      priority: 'media',
    });
    setTaskTitle('');
    setQuickTaskOpen(false);
  };

  return (
    <div className="space-y-6">
      {/* Resumen mensual sincronizado */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="card-surface p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#64748B]">
            <span className="h-2.5 w-2.5 rounded-full bg-[#2563EB]" />
            Cobros acreditados (mes)
          </div>
          <p className="mt-1.5 text-xl font-extrabold text-[#1D4ED8]">
            {formatCurrencyARS(monthSummary.received)}
          </p>
        </div>

        <div className="card-surface border-orange-200/80 bg-orange-50/30 p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#64748B]">
            <span className="h-2.5 w-2.5 rounded-full bg-[#F97316]" />
            Vencimientos 40% (mes)
          </div>
          <p className="mt-1.5 text-xl font-extrabold text-[#EA580C]">
            {formatCurrencyARS(monthSummary.due40)}
          </p>
        </div>

        <div className="card-surface p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#64748B]">
            <span className="h-2.5 w-2.5 rounded-full bg-sky-500" />
            Mensuales proyectados
          </div>
          <p className="mt-1.5 text-xl font-extrabold text-[#0F172A]">
            {formatCurrencyARS(monthSummary.recurring)}
          </p>
        </div>

        <div className="card-surface p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#64748B]">
            <span className="h-2.5 w-2.5 rounded-full bg-indigo-500" />
            Tareas programadas
          </div>
          <p className="mt-1.5 text-xl font-extrabold text-[#0F172A]">{monthSummary.tasksCount}</p>
        </div>
      </div>

      {/* Controles de navegación y filtros */}
      <div className="card-surface flex flex-col gap-3 p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={goPrevMonth}
            aria-label="Mes anterior"
            className="rounded-xl border border-[#E2E8F0] bg-white p-2 text-slate-600 hover:bg-slate-50"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <h2 className="min-w-[180px] text-center text-base font-extrabold text-[#0F172A]">
            {formatMonthYearES(viewYear, viewMonth)}
          </h2>
          <button
            type="button"
            onClick={goNextMonth}
            aria-label="Mes siguiente"
            className="rounded-xl border border-[#E2E8F0] bg-white p-2 text-slate-600 hover:bg-slate-50"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={goToday}
            className="ml-1 rounded-xl border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-bold text-[#1D4ED8] hover:bg-blue-100"
          >
            Hoy
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1 rounded-xl bg-slate-100 p-1">
          {FILTER_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setKindFilter(opt.id)}
              className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-all ${
                kindFilter === opt.id
                  ? 'bg-white text-[#1D4ED8] shadow-card'
                  : 'text-[#64748B] hover:text-[#0F172A]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Grilla Mensual + Panel Detalle del Día */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Calendario */}
        <section className="card-surface overflow-hidden xl:col-span-8">
          <div className="grid grid-cols-7 border-b border-[#E2E8F0] bg-[#F8FAFC]">
            {WEEKDAYS.map((day) => (
              <div
                key={day}
                className="py-2.5 text-center text-[11px] font-bold uppercase tracking-wider text-[#64748B]"
              >
                {day}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 divide-x divide-y divide-[#E2E8F0]">
            {cells.map((cell) => {
              const dayEvents = byDate[cell.iso] || [];
              const isSelected = cell.iso === selectedDate;
              const visibleEvents = dayEvents.slice(0, 3);
              const overflowCount = dayEvents.length - visibleEvents.length;

              return (
                <button
                  key={cell.iso}
                  type="button"
                  onClick={() => setSelectedDate(cell.iso)}
                  className={`group flex min-h-[88px] flex-col p-1.5 text-left transition-colors sm:min-h-[112px] sm:p-2 ${
                    !cell.isCurrentMonth ? 'bg-slate-50/60 text-slate-400' : 'bg-white'
                  } ${
                    isSelected
                      ? 'ring-2 ring-inset ring-[#2563EB] bg-blue-50/20'
                      : 'hover:bg-slate-50'
                  }`}
                >
                  <div className="mb-1 flex items-center justify-between">
                    <span
                      className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${
                        cell.isToday
                          ? 'bg-gradient-to-br from-[#1D4ED8] to-[#2563EB] text-white shadow-sm'
                          : isSelected
                          ? 'bg-blue-100 text-[#1D4ED8]'
                          : cell.isCurrentMonth
                          ? 'text-[#0F172A]'
                          : 'text-slate-400'
                      }`}
                    >
                      {cell.dayNumber}
                    </span>

                    {dayEvents.length > 0 && (
                      <span className="text-[10px] font-bold text-slate-400 sm:hidden">
                        {dayEvents.length}
                      </span>
                    )}
                  </div>

                  {/* Etiquetas en desktop/tablet */}
                  <div className="hidden w-full space-y-1 sm:block">
                    {visibleEvents.map((ev) => (
                      <div
                        key={ev.id}
                        className={`truncate rounded-md border px-1.5 py-0.5 text-[10px] font-bold leading-tight ${
                          EVENT_PILL_STYLES[ev.color] || EVENT_PILL_STYLES.blue
                        }`}
                        title={`${ev.badge}: ${ev.title} ${ev.formattedAmount || ''}`}
                      >
                        {ev.badge} · {ev.title.split('·')[0].trim()}
                      </div>
                    ))}
                    {overflowCount > 0 && (
                      <div className="px-1 text-[10px] font-bold text-[#64748B]">
                        +{overflowCount} más
                      </div>
                    )}
                  </div>

                  {/* Puntos indicadores en móvil */}
                  <div className="mt-auto flex flex-wrap gap-1 sm:hidden">
                    {dayEvents.slice(0, 4).map((ev) => (
                      <span
                        key={ev.id}
                        className={`h-2 w-2 rounded-full ${
                          ev.color === 'orange'
                            ? 'bg-[#F97316]'
                            : ev.color === 'blue'
                            ? 'bg-[#2563EB]'
                            : ev.color === 'sky'
                            ? 'bg-sky-500'
                            : 'bg-indigo-400'
                        }`}
                      />
                    ))}
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Panel lateral: Detalle del día seleccionado */}
        <aside className="xl:col-span-4">
          <div className="card-surface sticky top-20 p-5">
            <div className="flex items-start justify-between gap-2 border-b border-[#E2E8F0] pb-4">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#2563EB]">
                  Detalle del día
                </p>
                <h3 className="mt-0.5 text-base font-extrabold text-[#0F172A]">
                  {formatDateLongES(selectedDate)}
                </h3>
              </div>

              <button
                type="button"
                onClick={() => setQuickTaskOpen(true)}
                className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-blue-50 px-2.5 py-1.5 text-xs font-bold text-[#1D4ED8] hover:bg-blue-100"
              >
                <Plus className="h-3.5 w-3.5" />
                Tarea
              </button>
            </div>

            <div className="mt-4 space-y-3">
              {selectedDayEvents.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[#E2E8F0] bg-[#F8FAFC] px-4 py-8 text-center">
                  <CalendarDays className="mx-auto h-7 w-7 text-slate-300" />
                  <p className="mt-2 text-sm font-bold text-[#0F172A]">Día despejado</p>
                  <p className="mt-0.5 text-xs text-[#64748B]">
                    No hay cobros, vencimientos ni tareas programadas para esta fecha.
                  </p>
                </div>
              ) : (
                selectedDayEvents.map((ev) => (
                  <div
                    key={ev.id}
                    className={`rounded-xl border p-3.5 ${
                      ev.color === 'orange'
                        ? 'border-orange-200 bg-orange-50/50'
                        : ev.color === 'blue'
                        ? 'border-blue-200 bg-blue-50/40'
                        : ev.color === 'sky'
                        ? 'border-sky-200 bg-sky-50/40'
                        : 'border-[#E2E8F0] bg-white'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold ${
                          EVENT_PILL_STYLES[ev.color] || EVENT_PILL_STYLES.blue
                        }`}
                      >
                        {ev.kind === 'payment_due' && <AlertCircle className="h-3 w-3" />}
                        {ev.kind === 'payment_received' && <Wallet className="h-3 w-3" />}
                        {ev.kind === 'recurring' && <Repeat className="h-3 w-3" />}
                        {ev.badge}
                      </span>

                      {ev.formattedAmount && (
                        <span className="text-sm font-extrabold text-[#0F172A]">
                          {ev.formattedAmount}
                        </span>
                      )}
                    </div>

                    <p
                      className={`mt-2 text-sm font-bold text-[#0F172A] ${
                        ev.completed ? 'text-slate-400 line-through' : ''
                      }`}
                    >
                      {ev.title}
                    </p>
                    {ev.subtitle && <p className="mt-0.5 text-xs text-[#64748B]">{ev.subtitle}</p>}

                    {/* Acciones rápidas contextuales */}
                    {ev.sourceType === 'sale' && ev.stage === 'final' && !ev.paid && (
                      <button
                        type="button"
                        onClick={() => handleMarkFinalPaid(ev.sourceId)}
                        className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#F97316] px-3 py-1.5 text-xs font-bold text-white shadow-sm transition-colors hover:bg-[#EA580C]"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Marcar 40% como cobrado
                      </button>
                    )}

                    {ev.sourceType === 'task' && (
                      <button
                        type="button"
                        onClick={() => toggleTask(ev.sourceId)}
                        className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1 text-[11px] font-bold text-[#1D4ED8] hover:bg-blue-50"
                      >
                        <Check className="h-3 w-3" />
                        {ev.completed ? 'Reabrir tarea' : 'Marcar como lista'}
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>

            {/* Nota de sincronización automática */}
            <div className="mt-5 rounded-xl border border-blue-100 bg-blue-50/50 p-3 text-[11px] leading-relaxed text-[#1D4ED8]">
              <strong>Sincronización en tiempo real:</strong> Cada venta 60% / 40% y cada abono mensual que cargues se proyecta automáticamente en este calendario.
            </div>
          </div>
        </aside>
      </div>

      {/* Modal: Agregar tarea rápida en el día seleccionado */}
      <Modal
        isOpen={quickTaskOpen}
        onClose={() => setQuickTaskOpen(false)}
        title="Programar tarea en el calendario"
        subtitle={`Se agendará para el ${formatDateLongES(selectedDate)}.`}
        maxWidth="max-w-md"
      >
        <form onSubmit={handleAddDayTask} className="space-y-4">
          <div>
            <label className="label-text">Tarea</label>
            <input
              type="text"
              required
              value={taskTitle}
              onChange={(e) => setTaskTitle(e.target.value)}
              placeholder="Ej: Llamar para confirmar pago del 40%..."
              className="input-field"
            />
          </div>
          <div>
            <label className="label-text">Cliente</label>
            <select
              value={taskClientId}
              onChange={(e) => setTaskClientId(e.target.value)}
              className="input-field"
            >
              <option value="">EsFácil Interno</option>
              {clients.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setQuickTaskOpen(false)}
              className="btn-secondary"
            >
              Cancelar
            </button>
            <button type="submit" className="btn-primary">
              Agendar tarea
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
