import React, { useMemo, useState } from 'react';
import {
  Award,
  CheckCircle2,
  Clock,
  DollarSign,
  Edit3,
  MessageSquare,
  Plus,
  Send,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react';
import { useAppData } from '../context/AppDataContext';
import { useAuth } from '../context/AuthContext';
import { formatCurrencyARS, formatDateNumericES, getTodayISO } from '../utils/dateUtils';
import { Modal } from '../components/ui/Modal';
import { EmptyState } from '../components/ui/EmptyState';

function calcClosingCommission(seller, closing) {
  if (seller.commissionType === 'fixed') {
    return Number(seller.commissionValue) || 0;
  }
  const pct = Number(seller.commissionValue) || 0;
  return Math.round(((Number(closing.saleAmount) || 0) * pct) / 100);
}

function getSellerStats(seller) {
  const closings = seller.closings || [];
  let totalCommission = 0;
  let paidCommission = 0;
  let pendingCommission = 0;
  let totalSalesVolume = 0;

  closings.forEach((c) => {
    const comm = calcClosingCommission(seller, c);
    totalCommission += comm;
    totalSalesVolume += Number(c.saleAmount) || 0;
    if (c.status === 'Pagado') paidCommission += comm;
    else pendingCommission += comm;
  });

  const msgs = Number(seller.messagesSent) || 0;
  const conversion = msgs > 0 ? ((closings.length / msgs) * 100).toFixed(1) : '0.0';

  return {
    closingsCount: closings.length,
    totalCommission,
    paidCommission,
    pendingCommission,
    totalSalesVolume,
    conversion,
  };
}

export function VendedoresModule() {
  const { user, isAdmin } = useAuth();
  const {
    sellers,
    createSeller,
    updateSeller,
    incrementSellerMessages,
    addSellerClosing,
    toggleSellerClosingStatus,
    deleteSellerClosing,
    deleteSeller,
  } = useAppData();

  const [sellerModalOpen, setSellerModalOpen] = useState(false);
  const [editingSeller, setEditingSeller] = useState(null);
  const [sellerForm, setSellerForm] = useState({
    name: '',
    roleLabel: 'Ejecutivo Comercial',
    messagesSent: '0',
    commissionType: 'percentage',
    commissionValue: '15',
    notes: '',
  });

  const [closingModalSeller, setClosingModalSeller] = useState(null);
  const [closingForm, setClosingForm] = useState({
    clientName: '',
    saleAmount: '',
    date: getTodayISO(),
    status: 'Pendiente de pago',
  });

  // Si está logueado como rol Vendedor demo, priorizamos mostrar su propia tarjeta
  const visibleSellers = useMemo(() => {
    if (isAdmin || !user?.sellerId) return sellers;
    const own = sellers.filter((s) => s.id === user.sellerId);
    return own.length > 0 ? own : sellers;
  }, [sellers, isAdmin, user]);

  const globalStats = useMemo(() => {
    let messages = 0;
    let closings = 0;
    let pendingComm = 0;
    let paidComm = 0;

    visibleSellers.forEach((s) => {
      messages += Number(s.messagesSent) || 0;
      const st = getSellerStats(s);
      closings += st.closingsCount;
      pendingComm += st.pendingCommission;
      paidComm += st.paidCommission;
    });

    return { messages, closings, pendingComm, paidComm };
  }, [visibleSellers]);

  const openNewSeller = () => {
    setEditingSeller(null);
    setSellerForm({
      name: '',
      roleLabel: 'Closer & Outbound IG',
      messagesSent: '0',
      commissionType: 'percentage',
      commissionValue: '15',
      notes: '',
    });
    setSellerModalOpen(true);
  };

  const openEditSeller = (seller) => {
    setEditingSeller(seller);
    setSellerForm({
      name: seller.name || '',
      roleLabel: seller.roleLabel || 'Ejecutivo Comercial',
      messagesSent: String(seller.messagesSent || 0),
      commissionType: seller.commissionType || 'percentage',
      commissionValue: String(seller.commissionValue || 0),
      notes: seller.notes || '',
    });
    setSellerModalOpen(true);
  };

  const handleSaveSeller = async (e) => {
    e.preventDefault();
    if (!sellerForm.name.trim()) return;
    const payload = {
      ...sellerForm,
      messagesSent: Math.max(0, Number(sellerForm.messagesSent) || 0),
      commissionValue: Math.max(0, Number(sellerForm.commissionValue) || 0),
    };
    if (editingSeller) {
      await updateSeller(editingSeller.id, payload);
    } else {
      await createSeller(payload);
    }
    setSellerModalOpen(false);
  };

  const openClosingModal = (seller) => {
    setClosingModalSeller(seller);
    setClosingForm({
      clientName: '',
      saleAmount: '',
      date: getTodayISO(),
      status: 'Pendiente de pago',
    });
  };

  const handleAddClosing = async (e) => {
    e.preventDefault();
    if (!closingModalSeller || !closingForm.clientName.trim()) return;
    await addSellerClosing(closingModalSeller.id, {
      ...closingForm,
      saleAmount: Number(closingForm.saleAmount) || 0,
    });
    setClosingModalSeller(null);
  };

  const handleDeleteSeller = async (seller) => {
    if (window.confirm(`¿Eliminar a "${seller.name}" del equipo comercial?`)) {
      await deleteSeller(seller.id);
    }
  };

  const previewNewClosingCommission = closingModalSeller
    ? calcClosingCommission(closingModalSeller, { saleAmount: Number(closingForm.saleAmount) || 0 })
    : 0;

  return (
    <div className="space-y-6">
      {/* KPIs Equipo Comercial */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="card-surface p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#64748B]">Mensajes enviados</span>
            <MessageSquare className="h-4 w-4 text-[#2563EB]" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-[#0F172A]">{globalStats.messages}</p>
        </div>

        <div className="card-surface p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#64748B]">Cierres logrados</span>
            <Award className="h-4 w-4 text-[#1D4ED8]" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-[#1D4ED8]">{globalStats.closings}</p>
        </div>

        <div className="card-surface border-orange-200/80 bg-orange-50/40 p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#EA580C]">Comisiones pendientes</span>
            <Clock className="h-4 w-4 text-[#EA580C]" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-[#EA580C]">
            {formatCurrencyARS(globalStats.pendingComm)}
          </p>
        </div>

        <div className="card-surface p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#64748B]">Comisiones pagadas</span>
            <DollarSign className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-emerald-600">
            {formatCurrencyARS(globalStats.paidComm)}
          </p>
        </div>
      </div>

      {/* Header acción */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-extrabold text-[#0F172A]">
            {isAdmin ? 'Equipo comercial de EsFácil' : 'Mi tablero de mensajes y cierres'}
          </h2>
          <p className="text-xs text-[#64748B]">
            Sumá mensajes con un clic, cargá cierres y controlá comisiones pendientes o pagadas.
          </p>
        </div>

        {isAdmin && (
          <button type="button" onClick={openNewSeller} className="btn-primary">
            <UserPlus className="h-4 w-4" />
            Nuevo vendedor
          </button>
        )}
      </div>

      {/* Tarjetas por Vendedor */}
      {visibleSellers.length === 0 ? (
        <EmptyState
          icon={Users}
          title="Todavía no hay vendedores cargados"
          description="Agregá a los integrantes de tu equipo comercial para medir mensajes, cierres y comisiones."
          action={
            isAdmin && (
              <button type="button" onClick={openNewSeller} className="btn-primary text-xs">
                <UserPlus className="h-4 w-4" /> Agregar vendedor
              </button>
            )
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2 xl:grid-cols-3">
          {visibleSellers.map((seller) => {
            const st = getSellerStats(seller);
            const initials = (seller.name || 'V')
              .split(' ')
              .filter(Boolean)
              .slice(0, 2)
              .map((p) => p[0].toUpperCase())
              .join('');

            return (
              <article key={seller.id} className="card-surface flex flex-col justify-between p-5">
                <div>
                  {/* Cabecera */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-[#1D4ED8] to-[#60A5FA] text-sm font-extrabold text-white shadow-card">
                        {initials}
                      </div>
                      <div>
                        <h3 className="text-base font-extrabold text-[#0F172A]">{seller.name}</h3>
                        <p className="text-xs text-[#64748B]">{seller.roleLabel}</p>
                      </div>
                    </div>

                    {isAdmin && (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditSeller(seller)}
                          title="Editar vendedor y comisión"
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-[#1D4ED8]"
                        >
                          <Edit3 className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteSeller(seller)}
                          title="Eliminar vendedor"
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Contador de Mensajes con +1 rápido */}
                  <div className="mt-4 flex items-center justify-between rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5">
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                        Mensajes enviados
                      </p>
                      <div className="mt-0.5 flex items-baseline gap-2">
                        <span className="text-2xl font-extrabold text-[#0F172A]">
                          {seller.messagesSent}
                        </span>
                        <span className="text-[11px] font-semibold text-[#64748B]">
                          ({st.conversion}% conv.)
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => incrementSellerMessages(seller.id, 1)}
                        className="inline-flex items-center gap-1 rounded-xl bg-gradient-to-r from-[#1D4ED8] to-[#2563EB] px-3 py-2 text-xs font-extrabold text-white shadow-sm transition-all hover:shadow-glow active:scale-95"
                      >
                        <Send className="h-3.5 w-3.5" />
                        +1
                      </button>
                      <button
                        type="button"
                        onClick={() => incrementSellerMessages(seller.id, 5)}
                        title="Sumar 5 mensajes"
                        className="rounded-xl border border-[#E2E8F0] bg-white px-2.5 py-2 text-xs font-bold text-[#1D4ED8] hover:bg-blue-50 active:scale-95"
                      >
                        +5
                      </button>
                    </div>
                  </div>

                  {/* Métricas de Comisión */}
                  <div className="mt-3 grid grid-cols-2 gap-2.5">
                    <div className="rounded-xl border border-orange-200/70 bg-orange-50/40 p-3">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-[#EA580C]">
                        Pendiente de pago
                      </p>
                      <p className="mt-1 text-base font-extrabold text-[#EA580C]">
                        {formatCurrencyARS(st.pendingCommission)}
                      </p>
                    </div>

                    <div className="rounded-xl border border-blue-100 bg-blue-50/40 p-3">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-[#1D4ED8]">
                        Pagado ({seller.commissionType === 'fixed' ? `${formatCurrencyARS(seller.commissionValue)}/cierre` : `${seller.commissionValue}%`})
                      </p>
                      <p className="mt-1 text-base font-extrabold text-[#1D4ED8]">
                        {formatCurrencyARS(st.paidCommission)}
                      </p>
                    </div>
                  </div>

                  {/* Listado de cierres del vendedor */}
                  <div className="mt-4">
                    <div className="mb-2 flex items-center justify-between">
                      <span className="text-xs font-bold text-[#0F172A]">
                        Cierres logrados ({st.closingsCount})
                      </span>
                      <button
                        type="button"
                        onClick={() => openClosingModal(seller)}
                        className="inline-flex items-center gap-1 text-xs font-bold text-[#2563EB] hover:underline"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Cargar cierre
                      </button>
                    </div>

                    {(seller.closings || []).length === 0 ? (
                      <p className="rounded-xl border border-dashed border-[#E2E8F0] py-4 text-center text-xs text-slate-400">
                        Sin cierres registrados aún
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {(seller.closings || []).map((closing) => {
                          const comm = calcClosingCommission(seller, closing);
                          const isPaid = closing.status === 'Pagado';
                          return (
                            <div
                              key={closing.id}
                              className="flex items-center justify-between gap-2 rounded-xl border border-[#E2E8F0] bg-white px-3 py-2.5"
                            >
                              <div className="min-w-0">
                                <p className="truncate text-xs font-bold text-[#0F172A]">
                                  {closing.clientName}
                                </p>
                                <p className="text-[11px] text-[#64748B]">
                                  Venta: {formatCurrencyARS(closing.saleAmount)} ·{' '}
                                  <strong className="text-[#0F172A]">
                                    Com: {formatCurrencyARS(comm)}
                                  </strong>
                                </p>
                              </div>

                              <div className="flex shrink-0 items-center gap-1.5">
                                <button
                                  type="button"
                                  disabled={!isAdmin}
                                  onClick={() => toggleSellerClosingStatus(seller.id, closing.id)}
                                  title={
                                    isAdmin
                                      ? 'Clic para cambiar entre Pendiente y Pagado'
                                      : 'Estado de liquidación'
                                  }
                                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-bold transition-all ${
                                    isPaid
                                      ? 'bg-blue-50 text-[#1D4ED8] hover:bg-blue-100'
                                      : 'bg-orange-100 text-[#EA580C] hover:bg-orange-200'
                                  } disabled:cursor-default`}
                                >
                                  {isPaid ? (
                                    <CheckCircle2 className="h-3 w-3" />
                                  ) : (
                                    <Clock className="h-3 w-3" />
                                  )}
                                  {closing.status}
                                </button>

                                {isAdmin && (
                                  <button
                                    type="button"
                                    onClick={() => deleteSellerClosing(seller.id, closing.id)}
                                    title="Quitar cierre"
                                    className="rounded-md p-1 text-slate-300 hover:bg-red-50 hover:text-red-500"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>

                {seller.notes && (
                  <p className="mt-4 border-t border-[#E2E8F0] pt-3 text-xs text-[#64748B]">
                    {seller.notes}
                  </p>
                )}
              </article>
            );
          })}
        </div>
      )}

      {/* Tabla comparativa de vendedores (visible para Admin) */}
      {isAdmin && visibleSellers.length > 0 && (
        <section className="card-surface overflow-hidden">
          <div className="border-b border-[#E2E8F0] px-5 py-3.5">
            <h3 className="text-sm font-extrabold text-[#0F172A]">Resumen general de comisiones</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
                <tr>
                  <th className="px-5 py-3">Vendedor</th>
                  <th className="px-4 py-3">Mensajes</th>
                  <th className="px-4 py-3">Cierres</th>
                  <th className="px-4 py-3">Esquema comisión</th>
                  <th className="px-4 py-3">Pendiente</th>
                  <th className="px-5 py-3 text-right">Total liquidado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {visibleSellers.map((s) => {
                  const st = getSellerStats(s);
                  return (
                    <tr key={s.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3">
                        <p className="font-bold text-[#0F172A]">{s.name}</p>
                        <p className="text-xs text-[#64748B]">{s.roleLabel}</p>
                      </td>
                      <td className="px-4 py-3 font-bold text-[#0F172A]">{s.messagesSent}</td>
                      <td className="px-4 py-3 font-bold text-[#1D4ED8]">{st.closingsCount}</td>
                      <td className="px-4 py-3 text-xs font-semibold text-[#64748B]">
                        {s.commissionType === 'fixed'
                          ? `${formatCurrencyARS(s.commissionValue)} fijo por venta`
                          : `${s.commissionValue}% por venta`}
                      </td>
                      <td className="px-4 py-3 font-bold text-[#EA580C]">
                        {formatCurrencyARS(st.pendingCommission)}
                      </td>
                      <td className="px-5 py-3 text-right font-bold text-emerald-600">
                        {formatCurrencyARS(st.paidCommission)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Modal: Nuevo / Editar Vendedor */}
      <Modal
        isOpen={sellerModalOpen}
        onClose={() => setSellerModalOpen(false)}
        title={editingSeller ? 'Editar vendedor' : 'Agregar vendedor'}
        subtitle="Configurá su esquema de comisión (% por venta o monto fijo por cierre)."
      >
        <form onSubmit={handleSaveSeller} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="label-text">Nombre completo *</label>
              <input
                type="text"
                required
                value={sellerForm.name}
                onChange={(e) => setSellerForm({ ...sellerForm, name: e.target.value })}
                placeholder="Ej: Tomás Herrera"
                className="input-field"
              />
            </div>
            <div>
              <label className="label-text">Rol / Especialidad</label>
              <input
                type="text"
                value={sellerForm.roleLabel}
                onChange={(e) => setSellerForm({ ...sellerForm, roleLabel: e.target.value })}
                placeholder="Ej: Closer & Outbound IG"
                className="input-field"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="label-text">Mensajes enviados</label>
              <input
                type="number"
                min="0"
                value={sellerForm.messagesSent}
                onChange={(e) => setSellerForm({ ...sellerForm, messagesSent: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="label-text">Tipo de comisión</label>
              <select
                value={sellerForm.commissionType}
                onChange={(e) => setSellerForm({ ...sellerForm, commissionType: e.target.value })}
                className="input-field"
              >
                <option value="percentage">Porcentaje (%)</option>
                <option value="fixed">Monto fijo (ARS)</option>
              </select>
            </div>
            <div>
              <label className="label-text">
                {sellerForm.commissionType === 'fixed' ? 'Monto por cierre' : 'Porcentaje (%)'}
              </label>
              <input
                type="number"
                min="0"
                value={sellerForm.commissionValue}
                onChange={(e) => setSellerForm({ ...sellerForm, commissionValue: e.target.value })}
                placeholder={sellerForm.commissionType === 'fixed' ? '120000' : '15'}
                className="input-field font-bold"
              />
            </div>
          </div>

          <div>
            <label className="label-text">Notas</label>
            <textarea
              rows={2}
              value={sellerForm.notes}
              onChange={(e) => setSellerForm({ ...sellerForm, notes: e.target.value })}
              placeholder="Ej: Especializado en concesionarias y rubro automotor..."
              className="input-field resize-none"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setSellerModalOpen(false)}
              className="btn-secondary"
            >
              Cancelar
            </button>
            <button type="submit" className="btn-primary">
              {editingSeller ? 'Guardar cambios' : 'Crear vendedor'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal: Cargar Cierre a Vendedor */}
      <Modal
        isOpen={Boolean(closingModalSeller)}
        onClose={() => setClosingModalSeller(null)}
        title={`Registrar cierre · ${closingModalSeller?.name || ''}`}
        subtitle="La comisión se calcula automáticamente según el esquema configurado del vendedor."
        maxWidth="max-w-md"
      >
        <form onSubmit={handleAddClosing} className="space-y-4">
          <div>
            <label className="label-text">Cliente cerrado *</label>
            <input
              type="text"
              required
              value={closingForm.clientName}
              onChange={(e) => setClosingForm({ ...closingForm, clientName: e.target.value })}
              placeholder="Ej: Vortex Detailing"
              className="input-field"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label-text">Monto de la venta (ARS) *</label>
              <input
                type="number"
                required
                min="0"
                step="1"
                value={closingForm.saleAmount}
                onChange={(e) => setClosingForm({ ...closingForm, saleAmount: e.target.value })}
                placeholder="1000000"
                className="input-field font-bold"
              />
            </div>
            <div>
              <label className="label-text">Fecha</label>
              <input
                type="date"
                value={closingForm.date}
                onChange={(e) => setClosingForm({ ...closingForm, date: e.target.value })}
                className="input-field"
              />
            </div>
          </div>

          <div>
            <label className="label-text">Estado de comisión</label>
            <select
              value={closingForm.status}
              onChange={(e) => setClosingForm({ ...closingForm, status: e.target.value })}
              className="input-field"
            >
              <option value="Pendiente de pago">Pendiente de pago</option>
              <option value="Pagado">Pagado</option>
            </select>
          </div>

          {/* Preview comisión calculada */}
          <div className="rounded-xl border border-blue-100 bg-blue-50/50 p-3.5 text-center">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#1D4ED8]">
              Comisión calculada automáticamente
            </p>
            <p className="mt-1 text-2xl font-extrabold text-[#1D4ED8]">
              {formatCurrencyARS(previewNewClosingCommission)}
            </p>
            <p className="text-[11px] text-[#64748B]">
              Fecha de registro: {formatDateNumericES(closingForm.date)}
            </p>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setClosingModalSeller(null)}
              className="btn-secondary"
            >
              Cancelar
            </button>
            <button type="submit" className="btn-primary">
              Guardar cierre
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
