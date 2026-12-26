import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRightCircle,
  Building2,
  Check,
  CheckCircle2,
  Circle,
  Clock,
  Edit3,
  Layers,
  List,
  Plus,
  Sparkles,
  Trash2,
  UserPlus,
} from 'lucide-react';
import { useAppData } from '../context/AppDataContext';
import { PIPELINE_STAGES } from '../services/seedData';
import {
  formatDateLongES,
  formatDateShortES,
  formatRelativeDaysES,
  getTodayISO,
} from '../utils/dateUtils';
import { Modal } from '../components/ui/Modal';
import { EmptyState } from '../components/ui/EmptyState';

const PRIORITY_STYLES = {
  alta: 'bg-orange-50 text-[#EA580C] border-orange-200',
  media: 'bg-blue-50 text-[#1D4ED8] border-blue-200',
  baja: 'bg-slate-100 text-[#64748B] border-slate-200',
};

export function HoyModule() {
  const {
    clients,
    tasks,
    createClient,
    seedHabitualClients,
    updateClientPipeline,
    createTask,
    updateTask,
    toggleTask,
    moveTaskToToday,
    moveAllOverdueToToday,
    deleteTask,
  } = useAppData();

  const todayISO = getTodayISO();

  // Estado para tareas
  const [quickTitle, setQuickTitle] = useState('');
  const [quickClientId, setQuickClientId] = useState('');
  const [clientFilter, setClientFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [groupByClient, setGroupByClient] = useState(false);

  // Modales
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [taskForm, setTaskForm] = useState({
    title: '',
    clientId: '',
    dueDate: todayISO,
    priority: 'media',
    notes: '',
  });

  const [clientModalOpen, setClientModalOpen] = useState(false);
  const [clientForm, setClientForm] = useState({ name: '', category: '', contact: '' });

  // Pipeline Rápido del Cliente (con borrador local + debounce para cuidar cuota Spark de Firestore)
  const [selectedClientId, setSelectedClientId] = useState('');
  const [noteDrafts, setNoteDrafts] = useState({});
  const [savedIndicator, setSavedIndicator] = useState(false);
  const [seedingClients, setSeedingClients] = useState(false);
  const debounceTimersRef = useRef({});

  useEffect(() => {
    if (!selectedClientId && clients.length > 0) {
      setSelectedClientId(clients[0].id);
    }
    if (!quickClientId && clients.length > 0) {
      setQuickClientId(clients[0].id);
    }
  }, [clients, selectedClientId, quickClientId]);

  const clientMap = useMemo(() => new Map(clients.map((c) => [c.id, c])), [clients]);
  const selectedClient = clientMap.get(selectedClientId) || clients[0] || null;

  // Sincronizar borradores locales cuando cambia el cliente seleccionado o llegan snapshots de Firestore
  useEffect(() => {
    if (!selectedClient) {
      setNoteDrafts({});
      return;
    }
    const nextDrafts = {};
    PIPELINE_STAGES.forEach((stage) => {
      nextDrafts[stage.key] = selectedClient.pipeline?.[stage.key]?.note || '';
    });
    setNoteDrafts(nextDrafts);
  }, [selectedClient?.id, selectedClient?.pipeline]);

  useEffect(() => {
    const timers = debounceTimersRef.current;
    return () => {
      Object.values(timers).forEach((t) => clearTimeout(t));
    };
  }, []);

  // Separar pendientes de ayer (anteriores a hoy sin completar) y tareas de hoy
  const overdueTasks = useMemo(
    () => tasks.filter((t) => !t.completed && t.dueDate && t.dueDate < todayISO),
    [tasks, todayISO]
  );

  const todayTasks = useMemo(() => tasks.filter((t) => t.dueDate === todayISO), [tasks, todayISO]);

  const completedTodayCount = todayTasks.filter((t) => t.completed).length;
  const pendingTodayCount = todayTasks.length - completedTodayCount;
  const completionPct =
    todayTasks.length > 0 ? Math.round((completedTodayCount / todayTasks.length) * 100) : 0;

  const filteredTodayTasks = useMemo(() => {
    return todayTasks
      .filter((t) => (clientFilter === 'all' ? true : t.clientId === clientFilter))
      .filter((t) => {
        if (statusFilter === 'pending') return !t.completed;
        if (statusFilter === 'done') return t.completed;
        return true;
      })
      .sort((a, b) => Number(a.completed) - Number(b.completed));
  }, [todayTasks, clientFilter, statusFilter]);

  const groupedTodayTasks = useMemo(() => {
    const groups = new Map();
    filteredTodayTasks.forEach((task) => {
      const key = task.clientId || '_sin_cliente';
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(task);
    });
    return Array.from(groups.entries()).map(([clientId, items]) => ({
      clientId,
      clientName: clientMap.get(clientId)?.name || 'Agencia EsFácil',
      items,
      doneCount: items.filter((i) => i.completed).length,
    }));
  }, [filteredTodayTasks, clientMap]);

  const handleQuickAdd = async (e) => {
    e.preventDefault();
    if (!quickTitle.trim()) return;
    await createTask({
      title: quickTitle,
      clientId: quickClientId,
      dueDate: todayISO,
      priority: 'media',
    });
    setQuickTitle('');
  };

  const openNewTaskModal = () => {
    setEditingTask(null);
    setTaskForm({
      title: '',
      clientId: clients[0]?.id || '',
      dueDate: todayISO,
      priority: 'media',
      notes: '',
    });
    setTaskModalOpen(true);
  };

  const openEditTaskModal = (task) => {
    setEditingTask(task);
    setTaskForm({
      title: task.title,
      clientId: task.clientId || '',
      dueDate: task.dueDate || todayISO,
      priority: task.priority || 'media',
      notes: task.notes || '',
    });
    setTaskModalOpen(true);
  };

  const handleSaveTask = async (e) => {
    e.preventDefault();
    if (!taskForm.title.trim()) return;
    if (editingTask) {
      await updateTask(editingTask.id, taskForm);
    } else {
      await createTask(taskForm);
    }
    setTaskModalOpen(false);
  };

  const handleCreateClient = async (e) => {
    e.preventDefault();
    if (!clientForm.name.trim()) return;
    const created = await createClient(clientForm);
    setSelectedClientId(created.id);
    setQuickClientId(created.id);
    setClientForm({ name: '', category: '', contact: '' });
    setClientModalOpen(false);
  };

  const handlePipelineChange = async (stageKey, patch) => {
    if (!selectedClient) return;
    try {
      await updateClientPipeline(selectedClient.id, stageKey, patch);
      setSavedIndicator(true);
      setTimeout(() => setSavedIndicator(false), 1200);
    } catch {
      // Error manejado en AppDataContext
    }
  };

  const handlePipelineNoteInput = (stageKey, value) => {
    setNoteDrafts((prev) => ({ ...prev, [stageKey]: value }));
    if (debounceTimersRef.current[stageKey]) {
      clearTimeout(debounceTimersRef.current[stageKey]);
    }
    debounceTimersRef.current[stageKey] = setTimeout(() => {
      handlePipelineChange(stageKey, { note: value });
    }, 450);
  };

  const handlePipelineNoteBlur = (stageKey) => {
    if (debounceTimersRef.current[stageKey]) {
      clearTimeout(debounceTimersRef.current[stageKey]);
      delete debounceTimersRef.current[stageKey];
      handlePipelineChange(stageKey, { note: noteDrafts[stageKey] || '' });
    }
  };

  const handleSeedHabitualClients = async () => {
    setSeedingClients(true);
    try {
      await seedHabitualClients();
    } finally {
      setSeedingClients(false);
    }
  };

  const pipelineCompletedCount = useMemo(() => {
    if (!selectedClient?.pipeline) return 0;
    return PIPELINE_STAGES.filter((s) => selectedClient.pipeline[s.key]?.done).length;
  }, [selectedClient]);

  const renderTaskRow = (task, showClientPill = true) => {
    const client = clientMap.get(task.clientId);
    return (
      <div
        key={task.id}
        className={`group flex items-start gap-3 rounded-xl border p-3.5 transition-all ${
          task.completed
            ? 'border-slate-100 bg-slate-50/70'
            : 'border-[#E2E8F0] bg-white hover:border-blue-200 hover:shadow-card'
        }`}
      >
        <button
          type="button"
          onClick={() => toggleTask(task.id)}
          aria-label={task.completed ? 'Marcar como pendiente' : 'Marcar como completada'}
          className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-all ${
            task.completed
              ? 'border-[#2563EB] bg-gradient-to-br from-[#1D4ED8] to-[#3B82F6] text-white'
              : 'border-slate-300 bg-white text-transparent hover:border-[#2563EB]'
          }`}
        >
          <Check className="h-3.5 w-3.5 stroke-[3]" />
        </button>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <p
              className={`text-sm font-semibold leading-snug ${
                task.completed ? 'text-slate-400 line-through' : 'text-[#0F172A]'
              }`}
            >
              {task.title}
            </p>
          </div>

          <div className="mt-1.5 flex flex-wrap items-center gap-2">
            {showClientPill && (
              <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
                <Building2 className="h-3 w-3 text-[#2563EB]" />
                {client?.name || 'EsFácil Interno'}
              </span>
            )}
            <span
              className={`inline-flex items-center rounded-md border px-1.5 py-0.5 text-[10px] font-bold uppercase ${
                PRIORITY_STYLES[task.priority] || PRIORITY_STYLES.media
              }`}
            >
              {task.priority || 'media'}
            </span>
            {task.notes && (
              <span className="truncate text-xs text-[#64748B]">{task.notes}</span>
            )}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1 opacity-100 transition-opacity sm:opacity-0 sm:group-hover:opacity-100">
          <button
            type="button"
            onClick={() => openEditTaskModal(task)}
            title="Editar tarea"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-[#1D4ED8]"
          >
            <Edit3 className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => deleteTask(task.id)}
            title="Eliminar tarea"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Encabezado de Hoy + Resumen Rápido */}
      <section className="card-surface relative overflow-hidden p-5 sm:p-6">
        <div className="pointer-events-none absolute right-0 top-0 h-40 w-72 bg-gradient-to-bl from-blue-50 via-sky-50/40 to-transparent" />
        <div className="relative flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-[#1D4ED8]">
              <Clock className="h-3.5 w-3.5" />
              {formatDateLongES(todayISO)}
            </div>
            <h2 className="mt-2.5 text-2xl font-extrabold tracking-tight text-[#0F172A]">
              Foco operativo de hoy
            </h2>
            <p className="mt-1 text-sm text-[#64748B]">
              {pendingTodayCount === 0 && overdueTasks.length === 0
                ? '¡Impecable! Tenés el día completamente al día.'
                : `Tenés ${pendingTodayCount} tarea${pendingTodayCount === 1 ? '' : 's'} pendiente${
                    pendingTodayCount === 1 ? '' : 's'
                  } para hoy${
                    overdueTasks.length > 0
                      ? ` y ${overdueTasks.length} arrastrada${overdueTasks.length === 1 ? '' : 's'} de ayer.`
                      : '.'
                  }`}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Mini KPIs */}
            <div className="flex items-center gap-4 rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                  Completadas
                </p>
                <p className="text-xl font-extrabold text-[#1D4ED8]">
                  {completedTodayCount}
                  <span className="text-sm font-semibold text-slate-400">/{todayTasks.length}</span>
                </p>
              </div>
              <div className="h-8 w-px bg-[#E2E8F0]" />
              <div className="w-28">
                <div className="mb-1 flex items-center justify-between text-[11px] font-bold">
                  <span className="text-[#64748B]">Progreso</span>
                  <span className="text-[#1D4ED8]">{completionPct}%</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-slate-200">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#1D4ED8] via-[#2563EB] to-[#93C5FD] transition-all duration-500"
                    style={{ width: `${completionPct}%` }}
                  />
                </div>
              </div>
            </div>

            <button type="button" onClick={openNewTaskModal} className="btn-primary">
              <Plus className="h-4 w-4" />
              Nueva tarea
            </button>
          </div>
        </div>
      </section>

      {/* Grid principal: Tareas (Izq) + Pipeline del Cliente (Der) */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Columna izquierda: Pendientes de ayer + Tareas de hoy */}
        <div className="space-y-6 xl:col-span-7">
          {/* Bloque destacado: Pendientes de ayer */}
          {overdueTasks.length > 0 && (
            <section className="overflow-hidden rounded-2xl border border-orange-200 bg-gradient-to-br from-orange-50/90 via-orange-50/40 to-white p-5 shadow-card">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#F97316] to-[#EA580C] text-white shadow-sm">
                    <AlertCircle className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-base font-extrabold text-[#0F172A]">
                        Pendientes de ayer
                      </h3>
                      <span className="rounded-full bg-orange-100 px-2 py-0.5 text-xs font-bold text-[#EA580C]">
                        {overdueTasks.length}
                      </span>
                    </div>
                    <p className="text-xs text-[#64748B]">
                      Tareas sin completar de días anteriores listas para resolver o reagendar.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={moveAllOverdueToToday}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-orange-200 bg-white px-3 py-1.5 text-xs font-bold text-[#EA580C] shadow-card transition-all hover:bg-orange-50"
                >
                  <ArrowRightCircle className="h-3.5 w-3.5" />
                  Pasar todas a hoy
                </button>
              </div>

              <div className="space-y-2.5">
                {overdueTasks.map((task) => {
                  const client = clientMap.get(task.clientId);
                  return (
                    <div
                      key={task.id}
                      className="flex flex-col justify-between gap-3 rounded-xl border border-orange-200/70 bg-white p-3.5 shadow-card sm:flex-row sm:items-center"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-[#0F172A]">{task.title}</p>
                        <div className="mt-1 flex flex-wrap items-center gap-2 text-xs">
                          <span className="inline-flex items-center gap-1 rounded-md bg-orange-50 px-2 py-0.5 font-semibold text-[#EA580C]">
                            <Building2 className="h-3 w-3" />
                            {client?.name || 'EsFácil'}
                          </span>
                          <span className="font-medium text-slate-400">
                            {formatRelativeDaysES(task.dueDate)} ({formatDateShortES(task.dueDate)})
                          </span>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        <button
                          type="button"
                          onClick={() => moveTaskToToday(task.id)}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-orange-50 px-3 py-1.5 text-xs font-bold text-[#EA580C] transition-colors hover:bg-orange-100"
                        >
                          <ArrowRightCircle className="h-3.5 w-3.5" />
                          Pasar a hoy
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleTask(task.id)}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-blue-50 px-3 py-1.5 text-xs font-bold text-[#1D4ED8] transition-colors hover:bg-blue-100"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Lista
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* Lista de Tareas de Hoy */}
          <section className="card-surface p-5">
            <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h3 className="text-base font-extrabold text-[#0F172A]">Lista de tareas de hoy</h3>
                <p className="text-xs text-[#64748B]">
                  Asociá múltiples tareas al mismo cliente y tachalas a medida que avanzás.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setGroupByClient((v) => !v)}
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-all ${
                    groupByClient
                      ? 'border-blue-200 bg-blue-50 text-[#1D4ED8]'
                      : 'border-[#E2E8F0] bg-white text-[#64748B] hover:text-[#0F172A]'
                  }`}
                >
                  {groupByClient ? <Layers className="h-3.5 w-3.5" /> : <List className="h-3.5 w-3.5" />}
                  {groupByClient ? 'Agrupado por cliente' : 'Agrupar por cliente'}
                </button>
              </div>
            </div>

            {/* Barra de carga rápida inline */}
            <form
              onSubmit={handleQuickAdd}
              className="mb-4 flex flex-col gap-2 rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-2.5 sm:flex-row"
            >
              <input
                type="text"
                value={quickTitle}
                onChange={(e) => setQuickTitle(e.target.value)}
                placeholder="Agregar tarea rápida para hoy..."
                className="flex-1 rounded-xl border border-transparent bg-white px-3.5 py-2 text-sm text-[#0F172A] placeholder:text-slate-400 focus:border-[#2563EB] focus:outline-none"
              />
              <div className="flex gap-2">
                <select
                  value={quickClientId}
                  onChange={(e) => setQuickClientId(e.target.value)}
                  aria-label="Cliente de la tarea"
                  className="max-w-[190px] flex-1 rounded-xl border border-[#E2E8F0] bg-white px-3 py-2 text-xs font-semibold text-[#0F172A] focus:border-[#2563EB] focus:outline-none"
                >
                  <option value="">EsFácil Interno</option>
                  {clients.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
                <button type="submit" className="btn-primary shrink-0 px-3.5 py-2 text-xs">
                  <Plus className="h-4 w-4" />
                  Sumar
                </button>
              </div>
            </form>

            {/* Filtros */}
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1 rounded-xl bg-slate-100 p-1">
                {[
                  { id: 'all', label: `Todas (${todayTasks.length})` },
                  { id: 'pending', label: `Pendientes (${pendingTodayCount})` },
                  { id: 'done', label: `Listas (${completedTodayCount})` },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setStatusFilter(tab.id)}
                    className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-all ${
                      statusFilter === tab.id
                        ? 'bg-white text-[#1D4ED8] shadow-card'
                        : 'text-[#64748B] hover:text-[#0F172A]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <select
                value={clientFilter}
                onChange={(e) => setClientFilter(e.target.value)}
                aria-label="Filtrar tareas por cliente"
                className="rounded-xl border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-semibold text-[#64748B] focus:border-[#2563EB] focus:outline-none"
              >
                <option value="all">Todos los clientes</option>
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Render de tareas */}
            {filteredTodayTasks.length === 0 ? (
              <EmptyState
                icon={CheckCircle2}
                title="No hay tareas en esta vista"
                description="Usá la barra superior para cargar una nueva tarea para hoy o cambiá el filtro."
              />
            ) : groupByClient ? (
              <div className="space-y-4">
                {groupedTodayTasks.map((group) => (
                  <div
                    key={group.clientId}
                    className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC]/60 p-3.5"
                  >
                    <div className="mb-2.5 flex items-center justify-between px-1">
                      <div className="flex items-center gap-2">
                        <Building2 className="h-4 w-4 text-[#2563EB]" />
                        <h4 className="text-sm font-bold text-[#0F172A]">{group.clientName}</h4>
                      </div>
                      <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-bold text-[#64748B] shadow-card">
                        {group.doneCount}/{group.items.length} listas
                      </span>
                    </div>
                    <div className="space-y-2">
                      {group.items.map((t) => renderTaskRow(t, false))}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="space-y-2.5">
                {filteredTodayTasks.map((t) => renderTaskRow(t, true))}
              </div>
            )}
          </section>
        </div>

        {/* Columna derecha: Recuadro de Acción Rápida (Pipeline del Cliente) */}
        <div className="xl:col-span-5">
          <section className="card-surface sticky top-20 overflow-hidden">
            <div className="border-b border-[#E2E8F0] bg-gradient-to-r from-[#1D4ED8] via-[#2563EB] to-[#3B82F6] p-5 text-white">
              <div className="flex items-center justify-between gap-2">
                <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-bold backdrop-blur-sm">
                  <Sparkles className="h-3.5 w-3.5" />
                  Acción Rápida · Pipeline
                </div>
                {savedIndicator && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-white/20 px-2.5 py-0.5 text-[11px] font-semibold text-white">
                    <Check className="h-3 w-3" /> Guardado
                  </span>
                )}
              </div>

              <h3 className="mt-3 text-lg font-extrabold tracking-tight">
                Pipeline del Cliente
              </h3>
              <p className="mt-0.5 text-xs text-blue-100">
                Elegí un cliente habitual y actualizá sus 5 etapas clave al instante.
              </p>

              {/* Selector de cliente habitual + agregar nuevo */}
              <div className="mt-4 flex gap-2">
                <select
                  value={selectedClient?.id || ''}
                  onChange={(e) => setSelectedClientId(e.target.value)}
                  aria-label="Seleccionar cliente habitual"
                  className="flex-1 rounded-xl border border-white/25 bg-white px-3.5 py-2.5 text-sm font-bold text-[#0F172A] shadow-sm focus:outline-none focus:ring-2 focus:ring-white/60"
                >
                  {clients.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => setClientModalOpen(true)}
                  title="Agregar nuevo cliente"
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-white/15 px-3.5 py-2.5 text-xs font-bold text-white backdrop-blur-sm transition-all hover:bg-white/25"
                >
                  <UserPlus className="h-4 w-4" />
                  <span className="hidden sm:inline">Nuevo</span>
                </button>
              </div>
            </div>

            {selectedClient ? (
              <div className="p-5">
                {/* Resumen del cliente seleccionado */}
                <div className="mb-4 flex items-center justify-between rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5">
                  <div>
                    <p className="text-sm font-bold text-[#0F172A]">{selectedClient.name}</p>
                    <p className="text-xs text-[#64748B]">
                      {selectedClient.category}
                      {selectedClient.contact ? ` · ${selectedClient.contact}` : ''}
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="inline-flex items-center rounded-full bg-blue-50 px-2.5 py-1 text-xs font-extrabold text-[#1D4ED8]">
                      {pipelineCompletedCount}/5 listas
                    </span>
                  </div>
                </div>

                {/* Barra de 5 segmentos */}
                <div className="mb-5 grid grid-cols-5 gap-1.5">
                  {PIPELINE_STAGES.map((stage) => {
                    const isDone = Boolean(selectedClient.pipeline?.[stage.key]?.done);
                    return (
                      <div
                        key={stage.key}
                        className={`h-2 rounded-full transition-all duration-300 ${
                          isDone
                            ? 'bg-gradient-to-r from-[#1D4ED8] to-[#60A5FA]'
                            : 'bg-slate-200'
                        }`}
                      />
                    );
                  })}
                </div>

                {/* 5 Espacios editables: Propuesta, Maqueta, Segmento, Cierre, Venta */}
                <div className="space-y-3">
                  {PIPELINE_STAGES.map((stage, idx) => {
                    const state = selectedClient.pipeline?.[stage.key] || { done: false, note: '' };
                    return (
                      <div
                        key={stage.key}
                        className={`rounded-xl border p-3.5 transition-all ${
                          state.done
                            ? 'border-blue-200 bg-blue-50/40'
                            : 'border-[#E2E8F0] bg-white hover:border-slate-300'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => handlePipelineChange(stage.key, { done: !state.done })}
                            className="flex items-center gap-2.5 text-left"
                          >
                            <span
                              className={`flex h-5 w-5 items-center justify-center rounded-md border transition-all ${
                                state.done
                                  ? 'border-[#2563EB] bg-[#2563EB] text-white'
                                  : 'border-slate-300 bg-white text-transparent'
                              }`}
                            >
                              <Check className="h-3.5 w-3.5 stroke-[3]" />
                            </span>
                            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                              0{idx + 1}
                            </span>
                            <span
                              className={`text-sm font-bold ${
                                state.done ? 'text-[#1D4ED8]' : 'text-[#0F172A]'
                              }`}
                            >
                              {stage.label}
                            </span>
                          </button>

                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                              state.done
                                ? 'bg-blue-100 text-[#1D4ED8]'
                                : 'bg-slate-100 text-slate-500'
                            }`}
                          >
                            {state.done ? 'Completado' : 'Pendiente'}
                          </span>
                        </div>

                        <input
                          type="text"
                          value={noteDrafts[stage.key] ?? state.note ?? ''}
                          onChange={(e) => handlePipelineNoteInput(stage.key, e.target.value)}
                          onBlur={() => handlePipelineNoteBlur(stage.key)}
                          placeholder={stage.placeholder}
                          className="mt-2.5 w-full rounded-lg border border-slate-200/80 bg-white px-3 py-1.5 text-xs text-[#0F172A] placeholder:text-slate-400 focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-blue-500/10"
                        />
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="p-6">
                <EmptyState
                  icon={Circle}
                  title="Sin clientes cargados en Firestore"
                  description="Podés crear un cliente manualmente o precargar los 6 clientes habituales de EsFácil en un clic."
                  action={
                    <div className="flex flex-wrap items-center justify-center gap-2">
                      <button
                        type="button"
                        disabled={seedingClients}
                        onClick={handleSeedHabitualClients}
                        className="btn-primary text-xs"
                      >
                        <Sparkles className="h-3.5 w-3.5" />
                        {seedingClients ? 'Cargando...' : 'Cargar 6 clientes habituales'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setClientModalOpen(true)}
                        className="btn-secondary text-xs"
                      >
                        <UserPlus className="h-3.5 w-3.5" />
                        Crear manual
                      </button>
                    </div>
                  }
                />
              </div>
            )}
          </section>
        </div>
      </div>

      {/* Modal: Crear / Editar Tarea */}
      <Modal
        isOpen={taskModalOpen}
        onClose={() => setTaskModalOpen(false)}
        title={editingTask ? 'Editar tarea' : 'Nueva tarea'}
        subtitle="Las tareas con fecha asignada también aparecen automáticamente en el Calendario."
      >
        <form onSubmit={handleSaveTask} className="space-y-4">
          <div>
            <label className="label-text">Descripción de la tarea</label>
            <input
              type="text"
              required
              value={taskForm.title}
              onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })}
              placeholder="Ej: Ajustar formulario de contacto en mobile..."
              className="input-field"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="label-text">Cliente asociado</label>
              <select
                value={taskForm.clientId}
                onChange={(e) => setTaskForm({ ...taskForm, clientId: e.target.value })}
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

            <div>
              <label className="label-text">Fecha</label>
              <input
                type="date"
                value={taskForm.dueDate}
                onChange={(e) => setTaskForm({ ...taskForm, dueDate: e.target.value })}
                className="input-field"
              />
            </div>
          </div>

          <div>
            <label className="label-text">Prioridad</label>
            <div className="grid grid-cols-3 gap-2">
              {['alta', 'media', 'baja'].map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setTaskForm({ ...taskForm, priority: p })}
                  className={`rounded-xl border py-2 text-xs font-bold capitalize transition-all ${
                    taskForm.priority === p
                      ? 'border-[#2563EB] bg-blue-50 text-[#1D4ED8]'
                      : 'border-[#E2E8F0] bg-white text-[#64748B] hover:bg-slate-50'
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="label-text">Notas rápidas (opcional)</label>
            <textarea
              rows={3}
              value={taskForm.notes}
              onChange={(e) => setTaskForm({ ...taskForm, notes: e.target.value })}
              placeholder="Detalles técnicos, links o recordatorios..."
              className="input-field resize-none"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setTaskModalOpen(false)}
              className="btn-secondary"
            >
              Cancelar
            </button>
            <button type="submit" className="btn-primary">
              {editingTask ? 'Guardar cambios' : 'Crear tarea'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal: Nuevo Cliente Habitual */}
      <Modal
        isOpen={clientModalOpen}
        onClose={() => setClientModalOpen(false)}
        title="Agregar nuevo cliente"
        subtitle="Quedará disponible en el pipeline rápido, tareas, proyectos e ideas."
        maxWidth="max-w-md"
      >
        <form onSubmit={handleCreateClient} className="space-y-4">
          <div>
            <label className="label-text">Nombre del cliente / empresa</label>
            <input
              type="text"
              required
              value={clientForm.name}
              onChange={(e) => setClientForm({ ...clientForm, name: e.target.value })}
              placeholder="Ej: Concesionaria del Valle"
              className="input-field"
            />
          </div>
          <div>
            <label className="label-text">Rubro</label>
            <input
              type="text"
              value={clientForm.category}
              onChange={(e) => setClientForm({ ...clientForm, category: e.target.value })}
              placeholder="Ej: Automotores, Estética, Inmobiliaria..."
              className="input-field"
            />
          </div>
          <div>
            <label className="label-text">Contacto principal (opcional)</label>
            <input
              type="text"
              value={clientForm.contact}
              onChange={(e) => setClientForm({ ...clientForm, contact: e.target.value })}
              placeholder="Ej: Juan Pérez"
              className="input-field"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setClientModalOpen(false)}
              className="btn-secondary"
            >
              Cancelar
            </button>
            <button type="submit" className="btn-primary">
              Guardar cliente
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
