import { clampDayToMonth, formatCurrencyARS } from './dateUtils';

/**
 * Motor del Calendario Dinámico Automatizado.
 *
 * Genera automáticamente en tiempo real todos los eventos del mes visualizado
 * (y los meses adyacentes visibles en la grilla) a partir de:
 * - Ventas 60% / 40% (pagos recibidos en azul, vencimientos pendientes en naranja/coral)
 * - Abonos / pagos recurrentes mensuales proyectados al día X del mes
 * - Fechas de próximo cobro de Proyectos Webs Activos
 * - Tareas con fecha asignada
 */
export function buildCalendarEventsForMonth({ year, monthIndex, sales = [], projects = [], tasks = [], clients = [] }) {
  const events = [];
  const clientMap = new Map(clients.map((c) => [c.id, c.name]));

  // Proyectamos sobre el mes anterior, actual y siguiente para cubrir los días visibles en bordes de la grilla
  const monthTargets = [
    new Date(year, monthIndex - 1, 1),
    new Date(year, monthIndex, 1),
    new Date(year, monthIndex + 1, 1),
  ];

  // 1. Eventos derivados de Ventas (60% / 40% + Recurrentes)
  const recurringKeysSeen = new Set();

  sales.forEach((sale) => {
    const total = Number(sale.totalAmount) || 0;
    const amount60 = Math.round(total * 0.6);
    const amount40 = total - amount60;

    if (sale.initialPaymentDate) {
      events.push({
        id: `ev_sale60_${sale.id}`,
        date: sale.initialPaymentDate,
        kind: sale.initialPaid ? 'payment_received' : 'payment_due',
        color: sale.initialPaid ? 'blue' : 'orange',
        badge: sale.initialPaid ? 'Cobro 60%' : '60% Pendiente',
        title: `${sale.clientName} · 60% inicial`,
        subtitle: sale.description,
        amount: amount60,
        formattedAmount: formatCurrencyARS(amount60),
        sourceType: 'sale',
        sourceId: sale.id,
        stage: 'initial',
        paid: Boolean(sale.initialPaid),
      });
    }

    if (sale.finalPaymentDate) {
      events.push({
        id: `ev_sale40_${sale.id}`,
        date: sale.finalPaymentDate,
        kind: sale.finalPaid ? 'payment_received' : 'payment_due',
        color: sale.finalPaid ? 'blue' : 'orange',
        badge: sale.finalPaid ? 'Cobro 40%' : 'Vence 40%',
        title: `${sale.clientName} · 40% final`,
        subtitle: sale.description,
        amount: amount40,
        formattedAmount: formatCurrencyARS(amount40),
        sourceType: 'sale',
        sourceId: sale.id,
        stage: 'final',
        paid: Boolean(sale.finalPaid),
      });
    }

    if (sale.isRecurring && sale.recurringDay) {
      monthTargets.forEach((mDate) => {
        const iso = clampDayToMonth(mDate.getFullYear(), mDate.getMonth(), sale.recurringDay);
        const dedupKey = `${(sale.clientName || '').toLowerCase()}_${iso}`;
        recurringKeysSeen.add(dedupKey);
        events.push({
          id: `ev_rec_sale_${sale.id}_${iso}`,
          date: iso,
          kind: 'recurring',
          color: 'sky',
          badge: 'Mensual',
          title: `${sale.clientName} · ${sale.recurringConcept || 'Abono mensual'}`,
          subtitle: `Cobro recurrente día ${sale.recurringDay} de cada mes`,
          amount: Number(sale.recurringAmount) || 0,
          formattedAmount: sale.recurringAmount ? formatCurrencyARS(sale.recurringAmount) : '',
          sourceType: 'sale_recurring',
          sourceId: sale.id,
        });
      });
    }
  });

  // 2. Eventos derivados de Proyectos Webs Activos (próximo cobro / mensual)
  projects.forEach((proj) => {
    if (proj.monthlyDay) {
      monthTargets.forEach((mDate) => {
        const iso = clampDayToMonth(mDate.getFullYear(), mDate.getMonth(), proj.monthlyDay);
        const dedupKey = `${(proj.clientName || '').toLowerCase()}_${iso}`;
        if (recurringKeysSeen.has(dedupKey)) return;
        recurringKeysSeen.add(dedupKey);

        events.push({
          id: `ev_rec_proj_${proj.id}_${iso}`,
          date: iso,
          kind: 'recurring',
          color: 'sky',
          badge: 'Abono Web',
          title: `${proj.clientName} · Pago mensual`,
          subtitle: `${proj.projectName} (${proj.status})`,
          amount: Number(proj.monthlyAmount) || 0,
          formattedAmount: proj.monthlyAmount ? formatCurrencyARS(proj.monthlyAmount) : '',
          sourceType: 'project',
          sourceId: proj.id,
        });
      });
    } else if (proj.nextPaymentDate) {
      events.push({
        id: `ev_proj_next_${proj.id}`,
        date: proj.nextPaymentDate,
        kind: 'recurring',
        color: 'sky',
        badge: 'Próx. cobro',
        title: `${proj.clientName} · Cobro proyecto`,
        subtitle: proj.projectName,
        amount: Number(proj.monthlyAmount) || 0,
        formattedAmount: proj.monthlyAmount ? formatCurrencyARS(proj.monthlyAmount) : '',
        sourceType: 'project',
        sourceId: proj.id,
      });
    }
  });

  // 3. Tareas con fecha asignada
  tasks.forEach((task) => {
    if (!task.dueDate) return;
    const clientName = clientMap.get(task.clientId) || 'EsFácil';
    events.push({
      id: `ev_task_${task.id}`,
      date: task.dueDate,
      kind: 'task',
      color: task.completed ? 'slate' : 'indigo',
      badge: task.completed ? 'Lista' : 'Tarea',
      title: task.title,
      subtitle: clientName,
      completed: Boolean(task.completed),
      priority: task.priority,
      sourceType: 'task',
      sourceId: task.id,
    });
  });

  // Orden: vencimientos primero, pagos recibidos, recurrentes, tareas
  const orderWeight = {
    payment_due: 1,
    payment_received: 2,
    recurring: 3,
    task: 4,
  };

  events.sort((a, b) => {
    if (a.date !== b.date) return a.date.localeCompare(b.date);
    return (orderWeight[a.kind] || 9) - (orderWeight[b.kind] || 9);
  });

  // Agrupado por fecha ISO
  const byDate = {};
  for (const ev of events) {
    if (!byDate[ev.date]) byDate[ev.date] = [];
    byDate[ev.date].push(ev);
  }

  return { events, byDate };
}
