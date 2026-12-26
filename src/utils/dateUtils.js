/**
 * Utilidades de fecha y moneda en horario local (sin desfases UTC).
 * Formato estándar interno: YYYY-MM-DD
 */

export function toISODate(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getTodayISO() {
  return toISODate(new Date());
}

export function parseISODate(isoStr) {
  if (!isoStr) return null;
  const [y, m, d] = isoStr.split('-').map(Number);
  if (!y || !m || !d) return null;
  return new Date(y, m - 1, d);
}

export function addDaysISO(isoStr, days) {
  const date = parseISODate(isoStr) || new Date();
  date.setDate(date.getDate() + Number(days || 0));
  return toISODate(date);
}

export function diffDaysISO(fromISO, toISO) {
  const a = parseISODate(fromISO);
  const b = parseISODate(toISO);
  if (!a || !b) return 0;
  const msPerDay = 1000 * 60 * 60 * 24;
  return Math.round((b.getTime() - a.getTime()) / msPerDay);
}

export function clampDayToMonth(year, monthIndex, dayOfMonth) {
  const lastDay = new Date(year, monthIndex + 1, 0).getDate();
  const clamped = Math.min(Math.max(1, Number(dayOfMonth) || 1), lastDay);
  return toISODate(new Date(year, monthIndex, clamped));
}

export function formatDateLongES(isoStr) {
  const date = parseISODate(isoStr);
  if (!date) return '';
  const formatted = new Intl.DateTimeFormat('es-AR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);
  return formatted.charAt(0).toUpperCase() + formatted.slice(1);
}

export function formatDateShortES(isoStr) {
  const date = parseISODate(isoStr);
  if (!date) return 'Sin fecha';
  return new Intl.DateTimeFormat('es-AR', {
    day: '2-digit',
    month: 'short',
  })
    .format(date)
    .replace('.', '');
}

export function formatDateNumericES(isoStr) {
  const date = parseISODate(isoStr);
  if (!date) return '-';
  return new Intl.DateTimeFormat('es-AR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(date);
}

export function formatMonthYearES(year, monthIndex) {
  const date = new Date(year, monthIndex, 1);
  const formatted = new Intl.DateTimeFormat('es-AR', {
    month: 'long',
    year: 'numeric',
  }).format(date);
  return formatted.charAt(0).toUpperCase() + formatted.slice(1);
}

export function formatRelativeDaysES(isoStr) {
  if (!isoStr) return 'Sin registro';
  const diff = diffDaysISO(getTodayISO(), isoStr);
  if (diff === 0) return 'Hoy';
  if (diff === -1) return 'Ayer';
  if (diff === 1) return 'Mañana';
  if (diff < -1) return `Hace ${Math.abs(diff)} días`;
  return `En ${diff} días`;
}

export function formatCurrencyARS(amount) {
  const num = Number(amount) || 0;
  return new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
    maximumFractionDigits: 0,
  }).format(num);
}

/**
 * Devuelve una matriz de 42 días (6 semanas, comenzando en Lunes) para renderizar
 * un calendario mensual limpio al estilo Argentina.
 */
export function getMonthCalendarCells(year, monthIndex) {
  const firstDay = new Date(year, monthIndex, 1);
  // getDay(): 0 = Dom, 1 = Lun ... -> transformamos a 0 = Lun, 6 = Dom
  const startWeekday = (firstDay.getDay() + 6) % 7;
  const startDate = new Date(year, monthIndex, 1 - startWeekday);

  const cells = [];
  for (let i = 0; i < 42; i++) {
    const d = new Date(startDate);
    d.setDate(startDate.getDate() + i);
    cells.push({
      iso: toISODate(d),
      dayNumber: d.getDate(),
      monthIndex: d.getMonth(),
      year: d.getFullYear(),
      isCurrentMonth: d.getMonth() === monthIndex,
      isToday: toISODate(d) === getTodayISO(),
    });
  }
  return cells;
}

export function generateId(prefix = 'id') {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}
