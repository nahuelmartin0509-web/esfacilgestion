/**
 * Servicio de datos en tiempo real sobre Cloud Firestore (Plan Spark).
 * Colecciones: clients, tasks, projects, sales, leads, ideas, sellers.
 *
 * Incluye `cleanPayload(obj)` para eliminar valores `undefined` y normalizar
 * strings vacíos opcionales a `null` antes de persistir en Firestore.
 */

import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  increment,
  onSnapshot,
  serverTimestamp,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { db } from '../firebase/config';
import { generateId, getTodayISO } from '../utils/dateUtils';
import { createEmptyPipeline } from './seedData';

export const COLLECTIONS = [
  'clients',
  'tasks',
  'projects',
  'sales',
  'leads',
  'ideas',
  'sellers',
];

export const HABITUAL_CLIENTS_PRESET = [
  { name: 'Layus Motors', category: 'Concesionaria Automotriz', contact: 'Martín Layus' },
  { name: 'Bianchi Automotores', category: 'Agencia Multimarca', contact: 'Sofía Bianchi' },
  { name: 'Importado Multimedia', category: 'Car Audio & Pantallas', contact: 'Diego Ferreyra' },
  { name: 'Pepo Car Audio', category: 'Equipamiento Vehicular', contact: 'Esteban "Pepo" Ruiz' },
  { name: 'Portal del Norte', category: 'Desarrollos & Inmobiliaria', contact: 'Carolina Méndez' },
  { name: 'Autos del Sur', category: 'Concesionaria Usados Seleccionados', contact: 'Gonzalo Pereyra' },
];

function isPlainObject(value) {
  if (value === null || typeof value !== 'object') return false;
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

/**
 * Limpia un objeto antes de enviarlo a Firestore:
 * - Elimina cualquier clave cuyo valor sea `undefined`.
 * - Convierte strings vacíos (o solo espacios) a `null` (respetando claves excluidas si hiciera falta).
 * - Preserva tipos especiales de Firestore (serverTimestamp, increment, Timestamp, Date).
 */
export function cleanPayload(obj, { preserveEmptyStringKeys = [] } = {}) {
  if (Array.isArray(obj)) {
    return obj
      .filter((item) => item !== undefined)
      .map((item) =>
        isPlainObject(item) || Array.isArray(item)
          ? cleanPayload(item, { preserveEmptyStringKeys })
          : typeof item === 'string' && item.trim() === ''
          ? null
          : item
      );
  }

  if (!isPlainObject(obj)) {
    return obj;
  }

  const preserveSet = new Set(preserveEmptyStringKeys);
  const cleaned = {};

  for (const [key, value] of Object.entries(obj)) {
    if (value === undefined) continue;

    if (typeof value === 'string') {
      const trimmed = value.trim();
      if (trimmed === '' && !preserveSet.has(key)) {
        cleaned[key] = null;
      } else {
        cleaned[key] = trimmed;
      }
      continue;
    }

    if (Array.isArray(value) || isPlainObject(value)) {
      cleaned[key] = cleanPayload(value, { preserveEmptyStringKeys });
      continue;
    }

    cleaned[key] = value;
  }

  return cleaned;
}

export function formatFirestoreError(error, contextLabel = 'operación en Firestore') {
  const code = error?.code || '';
  if (code === 'permission-denied') {
    return `Permiso denegado en Firestore (${contextLabel}). Verificá las reglas de seguridad y que tu usuario tenga role: "admin".`;
  }
  if (code === 'unavailable') {
    return `Firestore no está disponible en este momento (${contextLabel}). Revisá tu conexión a internet.`;
  }
  if (code === 'not-found') {
    return `El registro solicitado ya no existe en Firestore (${contextLabel}).`;
  }
  if (code === 'resource-exhausted') {
    return `Se alcanzó el límite temporal de cuota en Firestore (${contextLabel}).`;
  }
  return `Error en ${contextLabel}: ${error?.message || 'Intentá nuevamente.'}`;
}

function normalizeSnapshotDocs(snapshot) {
  const docs = snapshot.docs.map((d) => ({
    id: d.id,
    ...d.data(),
  }));
  // Orden descendente por fecha de creación local/timestamp (sin requerir índices compuestos)
  docs.sort((a, b) => {
    const aMs = a.createdAtMs || a.createdAt?.toMillis?.() || 0;
    const bMs = b.createdAtMs || b.createdAt?.toMillis?.() || 0;
    return bMs - aMs;
  });
  return docs;
}

export const dataService = {
  /**
   * Suscribe en tiempo real las 7 colecciones de Firestore.
   * Debe invocarse únicamente cuando el usuario autenticado fue confirmado como `admin`.
   */
  subscribeAllCollections({ onCollectionUpdate, onCollectionError }) {
    if (!db) {
      return () => {};
    }
    const unsubscribers = COLLECTIONS.map((colName) => {
      const colRef = collection(db, colName);
      return onSnapshot(
        colRef,
        (snapshot) => {
          onCollectionUpdate(colName, normalizeSnapshotDocs(snapshot));
        },
        (error) => {
          onCollectionError(colName, formatFirestoreError(error, `lectura de ${colName}`));
        }
      );
    });

    return () => {
      unsubscribers.forEach((unsub) => {
        try {
          unsub();
        } catch {
          // noop
        }
      });
    };
  },

  // --- CLIENTES Y PIPELINE RÁPIDO (5 ETAPAS) ---
  async createClient(payload) {
    const data = cleanPayload({
      name: payload.name,
      category: payload.category || 'Cliente EsFácil',
      contact: payload.contact,
      pipeline: payload.pipeline || createEmptyPipeline(),
      createdAt: serverTimestamp(),
      createdAtMs: Date.now(),
    });
    const ref = await addDoc(collection(db, 'clients'), data);
    return { id: ref.id, ...data };
  },

  async seedHabitualClients() {
    const batch = writeBatch(db);
    const now = Date.now();
    HABITUAL_CLIENTS_PRESET.forEach((preset, idx) => {
      const ref = doc(collection(db, 'clients'));
      batch.set(
        ref,
        cleanPayload({
          name: preset.name,
          category: preset.category,
          contact: preset.contact,
          pipeline: createEmptyPipeline(),
          createdAt: serverTimestamp(),
          createdAtMs: now - idx * 1000,
        })
      );
    });
    await batch.commit();
  },

  async updateClientPipeline(clientId, stageKey, patch) {
    const updates = { updatedAt: serverTimestamp() };
    if (patch.done !== undefined) {
      updates[`pipeline.${stageKey}.done`] = Boolean(patch.done);
    }
    if (patch.note !== undefined) {
      updates[`pipeline.${stageKey}.note`] =
        typeof patch.note === 'string' && patch.note.trim() === '' ? null : patch.note.trim();
    }
    await updateDoc(doc(db, 'clients', clientId), cleanPayload(updates));
  },

  // --- TAREAS DIARIAS ---
  async createTask(payload) {
    const data = cleanPayload({
      title: payload.title,
      clientId: payload.clientId,
      dueDate: payload.dueDate || getTodayISO(),
      completed: Boolean(payload.completed),
      priority: payload.priority || 'media',
      notes: payload.notes,
      createdAt: serverTimestamp(),
      createdAtMs: Date.now(),
    });
    const ref = await addDoc(collection(db, 'tasks'), data);
    return { id: ref.id, ...data };
  },

  async updateTask(taskId, patch) {
    await updateDoc(
      doc(db, 'tasks', taskId),
      cleanPayload({
        ...patch,
        updatedAt: serverTimestamp(),
      })
    );
  },

  async toggleTask(taskId, nextCompleted) {
    await updateDoc(
      doc(db, 'tasks', taskId),
      cleanPayload({
        completed: Boolean(nextCompleted),
        updatedAt: serverTimestamp(),
      })
    );
  },

  async moveTaskToToday(taskId) {
    await updateDoc(
      doc(db, 'tasks', taskId),
      cleanPayload({
        dueDate: getTodayISO(),
        updatedAt: serverTimestamp(),
      })
    );
  },

  async moveAllOverdueToToday(overdueTaskIds) {
    if (!overdueTaskIds.length) return;
    const batch = writeBatch(db);
    const today = getTodayISO();
    overdueTaskIds.forEach((id) => {
      batch.update(
        doc(db, 'tasks', id),
        cleanPayload({ dueDate: today, updatedAt: serverTimestamp() })
      );
    });
    await batch.commit();
  },

  async deleteTask(taskId) {
    await deleteDoc(doc(db, 'tasks', taskId));
  },

  // --- PROYECTOS WEBS ACTIVOS ---
  async createProject(payload) {
    const data = cleanPayload({
      clientId: payload.clientId,
      clientName: payload.clientName,
      projectName: payload.projectName || 'Sitio Web',
      status: payload.status || 'En diseño',
      url: payload.url,
      startDate: payload.startDate || getTodayISO(),
      nextPaymentDate: payload.nextPaymentDate,
      monthlyDay: payload.monthlyDay ? Number(payload.monthlyDay) : null,
      monthlyAmount: Number(payload.monthlyAmount) || 0,
      notes: payload.notes,
      createdAt: serverTimestamp(),
      createdAtMs: Date.now(),
    });
    const ref = await addDoc(collection(db, 'projects'), data);
    return { id: ref.id, ...data };
  },

  async updateProject(projectId, patch) {
    await updateDoc(
      doc(db, 'projects', projectId),
      cleanPayload({
        ...patch,
        monthlyDay: patch.monthlyDay ? Number(patch.monthlyDay) : null,
        monthlyAmount:
          patch.monthlyAmount !== undefined ? Number(patch.monthlyAmount) || 0 : undefined,
        updatedAt: serverTimestamp(),
      })
    );
  },

  async deleteProject(projectId) {
    await deleteDoc(doc(db, 'projects', projectId));
  },

  // --- VENTAS, FINANZAS Y CONTRATOS (60% / 40% - SOLO LINKS, SIN STORAGE) ---
  async createSale(payload) {
    const data = cleanPayload({
      clientId: payload.clientId,
      clientName: payload.clientName,
      description: payload.description || 'Desarrollo Web',
      totalAmount: Number(payload.totalAmount) || 0,
      initialPaid: Boolean(payload.initialPaid),
      initialPaymentDate: payload.initialPaymentDate || getTodayISO(),
      finalPaymentDays: Number(payload.finalPaymentDays) || 15,
      finalPaymentDate: payload.finalPaymentDate,
      finalPaid: Boolean(payload.finalPaid),
      isRecurring: Boolean(payload.isRecurring),
      recurringAmount: payload.isRecurring ? Number(payload.recurringAmount) || 0 : 0,
      recurringDay: payload.isRecurring ? Number(payload.recurringDay) || 10 : null,
      recurringConcept: payload.isRecurring ? payload.recurringConcept || 'Mantenimiento mensual' : null,
      contractUrl: payload.contractUrl,
      contractName: payload.contractName,
      notes: payload.notes,
      createdAt: serverTimestamp(),
      createdAtMs: Date.now(),
    });
    const ref = await addDoc(collection(db, 'sales'), data);
    return { id: ref.id, ...data };
  },

  async updateSale(saleId, patch) {
    await updateDoc(
      doc(db, 'sales', saleId),
      cleanPayload({
        ...patch,
        totalAmount: patch.totalAmount !== undefined ? Number(patch.totalAmount) || 0 : undefined,
        finalPaymentDays:
          patch.finalPaymentDays !== undefined ? Number(patch.finalPaymentDays) || 0 : undefined,
        recurringAmount:
          patch.recurringAmount !== undefined ? Number(patch.recurringAmount) || 0 : undefined,
        recurringDay:
          patch.isRecurring === false
            ? null
            : patch.recurringDay !== undefined
            ? patch.recurringDay
              ? Number(patch.recurringDay)
              : null
            : undefined,
        updatedAt: serverTimestamp(),
      })
    );
  },

  async deleteSale(saleId) {
    await deleteDoc(doc(db, 'sales', saleId));
  },

  // --- SEGUIMIENTO DE CIERRES (REEMPLAZO INSTAGRAM - LOGO BASE64 / URL) ---
  async createLead(payload) {
    const data = cleanPayload({
      businessName: payload.businessName,
      instagramHandle: (payload.instagramHandle || '').replace(/^@/, ''),
      status: payload.status || 'Contactado',
      lastContactDate: payload.lastContactDate || getTodayISO(),
      notes: payload.notes,
      logoDataUrl: payload.logoDataUrl,
      logoUrl: payload.logoUrl,
      estimatedValue: Number(payload.estimatedValue) || 0,
      createdAt: serverTimestamp(),
      createdAtMs: Date.now(),
    });
    const ref = await addDoc(collection(db, 'leads'), data);
    return { id: ref.id, ...data };
  },

  async updateLead(leadId, patch) {
    await updateDoc(
      doc(db, 'leads', leadId),
      cleanPayload({
        ...patch,
        instagramHandle:
          patch.instagramHandle !== undefined
            ? (patch.instagramHandle || '').replace(/^@/, '')
            : undefined,
        estimatedValue:
          patch.estimatedValue !== undefined ? Number(patch.estimatedValue) || 0 : undefined,
        updatedAt: serverTimestamp(),
      })
    );
  },

  async deleteLead(leadId) {
    await deleteDoc(doc(db, 'leads', leadId));
  },

  // --- TABLERO DE IDEAS ---
  async createIdea(payload) {
    const scope = payload.scope || 'agencia';
    const data = cleanPayload({
      title: payload.title,
      url: payload.url,
      notes: payload.notes,
      scope,
      clientId: scope === 'cliente' ? payload.clientId : null,
      category: payload.category || 'Referencia UI',
      createdAtDate: getTodayISO(),
      createdAt: serverTimestamp(),
      createdAtMs: Date.now(),
    });
    const ref = await addDoc(collection(db, 'ideas'), data);
    return { id: ref.id, ...data };
  },

  async updateIdea(ideaId, patch) {
    const nextScope = patch.scope;
    await updateDoc(
      doc(db, 'ideas', ideaId),
      cleanPayload({
        ...patch,
        clientId: nextScope === 'agencia' ? null : patch.clientId,
        updatedAt: serverTimestamp(),
      })
    );
  },

  async deleteIdea(ideaId) {
    await deleteDoc(doc(db, 'ideas', ideaId));
  },

  // --- SEGUIMIENTO DE VENDEDORES ---
  async createSeller(payload) {
    const data = cleanPayload({
      name: payload.name,
      roleLabel: payload.roleLabel || 'Ejecutivo Comercial',
      messagesSent: Math.max(0, Number(payload.messagesSent) || 0),
      commissionType: payload.commissionType || 'percentage',
      commissionValue: Math.max(0, Number(payload.commissionValue) || 10),
      notes: payload.notes,
      closings: Array.isArray(payload.closings) ? payload.closings : [],
      createdAt: serverTimestamp(),
      createdAtMs: Date.now(),
    });
    const ref = await addDoc(collection(db, 'sellers'), data);
    return { id: ref.id, ...data };
  },

  async updateSeller(sellerId, patch) {
    await updateDoc(
      doc(db, 'sellers', sellerId),
      cleanPayload({
        ...patch,
        messagesSent:
          patch.messagesSent !== undefined
            ? Math.max(0, Number(patch.messagesSent) || 0)
            : undefined,
        commissionValue:
          patch.commissionValue !== undefined
            ? Math.max(0, Number(patch.commissionValue) || 0)
            : undefined,
        updatedAt: serverTimestamp(),
      })
    );
  },

  async incrementSellerMessages(sellerId, delta = 1) {
    await updateDoc(doc(db, 'sellers', sellerId), {
      messagesSent: increment(delta),
      updatedAt: serverTimestamp(),
    });
  },

  async addSellerClosing(sellerId, currentClosings = [], closingPayload) {
    const closing = cleanPayload({
      id: generateId('close'),
      clientName: closingPayload.clientName,
      saleAmount: Number(closingPayload.saleAmount) || 0,
      date: closingPayload.date || getTodayISO(),
      status: closingPayload.status || 'Pendiente de pago',
    });
    await updateDoc(doc(db, 'sellers', sellerId), {
      closings: [closing, ...currentClosings],
      updatedAt: serverTimestamp(),
    });
  },

  async toggleSellerClosingStatus(sellerId, currentClosings = [], closingId) {
    const nextClosings = currentClosings.map((c) =>
      c.id === closingId
        ? { ...c, status: c.status === 'Pagado' ? 'Pendiente de pago' : 'Pagado' }
        : c
    );
    await updateDoc(doc(db, 'sellers', sellerId), {
      closings: nextClosings,
      updatedAt: serverTimestamp(),
    });
  },

  async deleteSellerClosing(sellerId, currentClosings = [], closingId) {
    const nextClosings = currentClosings.filter((c) => c.id !== closingId);
    await updateDoc(doc(db, 'sellers', sellerId), {
      closings: nextClosings,
      updatedAt: serverTimestamp(),
    });
  },

  async deleteSeller(sellerId) {
    await deleteDoc(doc(db, 'sellers', sellerId));
  },
};
