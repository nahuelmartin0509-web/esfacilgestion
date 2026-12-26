import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { COLLECTIONS, dataService, formatFirestoreError } from '../services/dataService';
import { useAuth } from './AuthContext';
import { getTodayISO } from '../utils/dateUtils';

const AppDataContext = createContext(null);

const EMPTY_DB = {
  clients: [],
  tasks: [],
  projects: [],
  sales: [],
  leads: [],
  ideas: [],
  sellers: [],
};

export function AppDataProvider({ children }) {
  const { isAdmin } = useAuth();

  const [db, setDb] = useState(EMPTY_DB);
  const [loadedMap, setLoadedMap] = useState({});
  const [loading, setLoading] = useState(false);
  const [dataError, setDataError] = useState(null);
  const [toast, setToast] = useState(null);

  const showToast = useCallback((message, tone = 'blue') => {
    const id = Date.now();
    setToast({ id, message, tone });
    setTimeout(() => {
      setToast((prev) => (prev?.id === id ? null : prev));
    }, 3500);
  }, []);

  // Activar suscripciones en tiempo real (`onSnapshot`) SOLO cuando el usuario fue confirmado como admin
  useEffect(() => {
    if (!isAdmin) {
      setDb(EMPTY_DB);
      setLoadedMap({});
      setLoading(false);
      setDataError(null);
      return undefined;
    }

    setLoading(true);
    setDataError(null);
    const received = {};

    const unsubscribeAll = dataService.subscribeAllCollections({
      onCollectionUpdate: (colName, items) => {
        setDb((prev) => ({ ...prev, [colName]: items }));
        received[colName] = true;
        setLoadedMap({ ...received });
        if (COLLECTIONS.every((c) => received[c])) {
          setLoading(false);
        }
      },
      onCollectionError: (colName, errMessage) => {
        received[colName] = true;
        setLoadedMap({ ...received });
        setLoading(false);
        setDataError(errMessage);
        showToast(errMessage, 'error');
      },
    });

    return () => {
      unsubscribeAll();
    };
  }, [isAdmin, showToast]);

  const runMutation = useCallback(
    async (actionLabel, fn, successMessage, successTone = 'blue') => {
      try {
        setDataError(null);
        const result = await fn();
        if (successMessage) showToast(successMessage, successTone);
        return result;
      } catch (err) {
        const msg = formatFirestoreError(err, actionLabel);
        setDataError(msg);
        showToast(msg, 'error');
        throw err;
      }
    },
    [showToast]
  );

  // --- Clientes ---
  const createClient = (payload) =>
    runMutation(
      'crear cliente',
      () => dataService.createClient(payload),
      `Cliente "${payload.name}" guardado en Firestore`
    );

  const seedHabitualClients = () =>
    runMutation(
      'cargar clientes habituales',
      () => dataService.seedHabitualClients(),
      'Clientes habituales cargados en Firestore'
    );

  const updateClientPipeline = (clientId, stageKey, patch) =>
    runMutation('actualizar pipeline del cliente', () =>
      dataService.updateClientPipeline(clientId, stageKey, patch)
    );

  // --- Tareas ---
  const createTask = (payload) =>
    runMutation('crear tarea', () => dataService.createTask(payload), 'Tarea creada');

  const updateTask = (taskId, patch) =>
    runMutation('actualizar tarea', () => dataService.updateTask(taskId, patch), 'Tarea actualizada');

  const toggleTask = (taskId) => {
    const current = db.tasks.find((t) => t.id === taskId);
    const nextCompleted = current ? !current.completed : true;
    return runMutation('actualizar estado de tarea', () =>
      dataService.toggleTask(taskId, nextCompleted)
    );
  };

  const moveTaskToToday = (taskId) =>
    runMutation(
      'mover tarea a hoy',
      () => dataService.moveTaskToToday(taskId),
      'Tarea pasada para hoy',
      'orange'
    );

  const moveAllOverdueToToday = () => {
    const today = getTodayISO();
    const ids = db.tasks
      .filter((t) => !t.completed && t.dueDate && t.dueDate < today)
      .map((t) => t.id);
    if (!ids.length) return Promise.resolve();
    return runMutation(
      'mover tareas pendientes a hoy',
      () => dataService.moveAllOverdueToToday(ids),
      'Todos los pendientes pasaron para hoy',
      'orange'
    );
  };

  const deleteTask = (taskId) =>
    runMutation('eliminar tarea', () => dataService.deleteTask(taskId), 'Tarea eliminada', 'slate');

  // --- Proyectos Webs ---
  const createProject = (payload) =>
    runMutation(
      'crear proyecto web',
      () => dataService.createProject(payload),
      `Proyecto "${payload.clientName}" creado`
    );

  const updateProject = (projectId, patch) =>
    runMutation(
      'actualizar proyecto web',
      () => dataService.updateProject(projectId, patch),
      'Proyecto actualizado y sincronizado con el calendario'
    );

  const deleteProject = (projectId) =>
    runMutation(
      'eliminar proyecto web',
      () => dataService.deleteProject(projectId),
      'Proyecto eliminado',
      'slate'
    );

  // --- Ventas & Finanzas ---
  const createSale = (payload) =>
    runMutation(
      'registrar venta',
      () => dataService.createSale(payload),
      'Venta registrada y fechas sincronizadas en el calendario'
    );

  const updateSale = (saleId, patch) =>
    runMutation(
      'actualizar venta',
      () => dataService.updateSale(saleId, patch),
      'Registro financiero actualizado'
    );

  const toggleSaleFinalPaid = (sale) => {
    const nextPaid = !sale.finalPaid;
    return runMutation(
      'actualizar cobro 40%',
      () => dataService.updateSale(sale.id, { finalPaid: nextPaid }),
      nextPaid
        ? `40% de ${sale.clientName} marcado como cobrado`
        : `40% de ${sale.clientName} vuelto a pendiente`,
      nextPaid ? 'blue' : 'orange'
    );
  };

  const deleteSale = (saleId) =>
    runMutation(
      'eliminar venta',
      () => dataService.deleteSale(saleId),
      'Registro de venta eliminado',
      'slate'
    );

  // --- Seguimiento de Cierres (Leads IG) ---
  const createLead = (payload) =>
    runMutation(
      'crear prospecto',
      () => dataService.createLead(payload),
      `Prospecto "${payload.businessName}" guardado`
    );

  const updateLead = (leadId, patch) =>
    runMutation('actualizar prospecto', () => dataService.updateLead(leadId, patch));

  const logLeadContactToday = (leadId) =>
    runMutation(
      'registrar contacto de hoy',
      () => dataService.updateLead(leadId, { lastContactDate: getTodayISO() }),
      'Contacto registrado con fecha de hoy'
    );

  const deleteLead = (leadId) =>
    runMutation(
      'eliminar prospecto',
      () => dataService.deleteLead(leadId),
      'Prospecto eliminado',
      'slate'
    );

  // --- Tablero de Ideas ---
  const createIdea = (payload) =>
    runMutation('guardar idea', () => dataService.createIdea(payload), 'Idea guardada en el tablero');

  const updateIdea = (ideaId, patch) =>
    runMutation('actualizar idea', () => dataService.updateIdea(ideaId, patch), 'Idea actualizada');

  const deleteIdea = (ideaId) =>
    runMutation('eliminar idea', () => dataService.deleteIdea(ideaId), 'Idea eliminada', 'slate');

  // --- Seguimiento de Vendedores ---
  const createSeller = (payload) =>
    runMutation(
      'agregar vendedor',
      () => dataService.createSeller(payload),
      `Vendedor "${payload.name}" agregado`
    );

  const updateSeller = (sellerId, patch) =>
    runMutation(
      'actualizar vendedor',
      () => dataService.updateSeller(sellerId, patch),
      'Vendedor actualizado'
    );

  const incrementSellerMessages = (sellerId, delta = 1) =>
    runMutation('sumar mensajes del vendedor', () =>
      dataService.incrementSellerMessages(sellerId, delta)
    );

  const addSellerClosing = (sellerId, closingPayload) => {
    const seller = db.sellers.find((s) => s.id === sellerId);
    return runMutation(
      'cargar cierre del vendedor',
      () => dataService.addSellerClosing(sellerId, seller?.closings || [], closingPayload),
      'Cierre cargado al vendedor'
    );
  };

  const toggleSellerClosingStatus = (sellerId, closingId) => {
    const seller = db.sellers.find((s) => s.id === sellerId);
    return runMutation(
      'cambiar estado de comisión',
      () => dataService.toggleSellerClosingStatus(sellerId, seller?.closings || [], closingId),
      'Estado de comisión actualizado'
    );
  };

  const deleteSellerClosing = (sellerId, closingId) => {
    const seller = db.sellers.find((s) => s.id === sellerId);
    return runMutation(
      'eliminar cierre del vendedor',
      () => dataService.deleteSellerClosing(sellerId, seller?.closings || [], closingId),
      'Cierre eliminado',
      'slate'
    );
  };

  const deleteSeller = (sellerId) =>
    runMutation(
      'eliminar vendedor',
      () => dataService.deleteSeller(sellerId),
      'Vendedor eliminado',
      'slate'
    );

  const ready = isAdmin && COLLECTIONS.every((c) => loadedMap[c]);

  return (
    <AppDataContext.Provider
      value={{
        ...db,
        loading,
        ready,
        dataError,
        clearDataError: () => setDataError(null),
        toast,
        showToast,
        createClient,
        seedHabitualClients,
        updateClientPipeline,
        createTask,
        updateTask,
        toggleTask,
        moveTaskToToday,
        moveAllOverdueToToday,
        deleteTask,
        createProject,
        updateProject,
        deleteProject,
        createSale,
        updateSale,
        toggleSaleFinalPaid,
        deleteSale,
        createLead,
        updateLead,
        logLeadContactToday,
        deleteLead,
        createIdea,
        updateIdea,
        deleteIdea,
        createSeller,
        updateSeller,
        incrementSellerMessages,
        addSellerClosing,
        toggleSellerClosingStatus,
        deleteSellerClosing,
        deleteSeller,
      }}
    >
      {children}
    </AppDataContext.Provider>
  );
}

export function useAppData() {
  const ctx = useContext(AppDataContext);
  if (!ctx) throw new Error('useAppData debe usarse dentro de AppDataProvider');
  return ctx;
}
