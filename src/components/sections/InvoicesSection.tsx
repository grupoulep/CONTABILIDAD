import { useEffect, useMemo, useState } from 'react';
import {
  Ban,
  CheckCircle2,
  Eye,
  Pencil,
  Plus,
  Printer,
  Send,
  Trash2,
  X,
} from 'lucide-react';
import {
  addDaysIsoDate,
  BLUEPRINT_RULES,
  DEFAULT_ENTITY,
  formatCurrency,
  formatDateShort,
  todayIsoDate,
  type Account,
  type Contact,
  type CurrencyCode,
  type Invoice,
  type InvoiceItem,
  type InvoiceStatus,
  type WorkspaceProfile,
} from '../../types/accounting';
import type { InvoiceInput } from '../../hooks/useAccountingWorkspace';

interface InvoicesSectionProps {
  profile: WorkspaceProfile | null;
  accounts: Account[];
  contacts: Contact[];
  invoices: Invoice[];
  busy: boolean;
  openCreateSignal: number;
  onCreate: (input: InvoiceInput) => Promise<void>;
  onUpdate: (id: string, input: InvoiceInput) => Promise<void>;
  onTransitionStatus: (
    invoice: Invoice,
    nextStatus: InvoiceStatus,
    options?: { recordLedgerIncome?: boolean; accountId?: string }
  ) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onNavigateToContacts: () => void;
}

const STATUS_LABELS: Record<InvoiceStatus, string> = {
  borrador: 'Borrador',
  enviada: 'Enviada',
  pagada: 'Pagada',
  vencida: 'Vencida',
  anulada: 'Anulada',
};

const STATUS_CLASSES: Record<InvoiceStatus, string> = {
  borrador: 'text-slate-600 font-medium',
  enviada: 'text-amber-700 font-medium',
  pagada: 'text-emerald-700 font-medium',
  vencida: 'text-red-700 font-medium',
  anulada: 'text-slate-400 font-medium',
};

export function InvoicesSection({
  profile,
  accounts,
  contacts,
  invoices,
  busy,
  openCreateSignal,
  onCreate,
  onUpdate,
  onTransitionStatus,
  onDelete,
  onNavigateToContacts,
}: InvoicesSectionProps) {
  const currency: CurrencyCode = profile?.currency ?? DEFAULT_ENTITY.currency;
  const defaultTaxRate = profile?.defaultTaxRate ?? DEFAULT_ENTITY.defaultTaxRate;

  const [statusFilter, setStatusFilter] = useState<'todas' | InvoiceStatus>('todas');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingInvoice, setEditingInvoice] = useState<Invoice | null>(null);
  const [previewInvoice, setPreviewInvoice] = useState<Invoice | null>(null);
  const [payModalInvoice, setPayModalInvoice] = useState<Invoice | null>(null);
  const [payRecordLedger, setPayRecordLedger] = useState(true);
  const [payAccountId, setPayAccountId] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const clientContacts = useMemo(
    () => contacts.filter((c) => c.type === 'cliente'),
    [contacts]
  );
  const incomeAccounts = useMemo(
    () => accounts.filter((a) => a.active && (a.type === 'ingreso' || a.type === 'activo')),
    [accounts]
  );

  const nextInvoiceNumber = useMemo(() => {
    const year = profile?.fiscalYear ?? new Date().getFullYear();
    const seq = String(invoices.length + 1).padStart(3, '0');
    return `FAC-${year}-${seq}`;
  }, [invoices.length, profile?.fiscalYear]);

  const [form, setForm] = useState<InvoiceInput>({
    invoiceNumber: '',
    contactId: '',
    issueDate: todayIsoDate(),
    dueDate: addDaysIsoDate(todayIsoDate(), 15),
    status: 'borrador',
    taxRate: defaultTaxRate,
    notes: '',
    items: [{ description: '', quantity: 1, unitPrice: 0, total: 0 }],
  });

  const openCreateModal = () => {
    const today = todayIsoDate();
    const firstClient = clientContacts[0] ?? contacts[0];
    setEditingInvoice(null);
    setFormError(null);
    setForm({
      invoiceNumber: nextInvoiceNumber,
      contactId: firstClient?.id ?? '',
      issueDate: today,
      dueDate: addDaysIsoDate(today, firstClient?.paymentTermsDays ?? 15),
      status: 'borrador',
      taxRate: defaultTaxRate,
      notes: '',
      items: [{ description: '', quantity: 1, unitPrice: 0, total: 0 }],
    });
    setModalOpen(true);
  };

  useEffect(() => {
    if (openCreateSignal > 0) {
      openCreateModal();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openCreateSignal]);

  const openEditModal = (inv: Invoice) => {
    setEditingInvoice(inv);
    setFormError(null);
    setForm({
      invoiceNumber: inv.invoiceNumber,
      contactId: inv.contactId,
      issueDate: inv.issueDate,
      dueDate: inv.dueDate,
      status: inv.status,
      taxRate: inv.taxRate,
      notes: inv.notes,
      items: inv.items.map((it) => ({ ...it })),
    });
    setModalOpen(true);
  };

  const openPayModal = (inv: Invoice) => {
    setPayModalInvoice(inv);
    setPayAccountId(incomeAccounts[0]?.id ?? accounts[0]?.id ?? '');
    setPayRecordLedger(incomeAccounts.length > 0 || accounts.length > 0);
  };

  const filtered = useMemo(() => {
    if (statusFilter === 'todas') return invoices;
    return invoices.filter((inv) => inv.status === statusFilter);
  }, [invoices, statusFilter]);

  const summary = useMemo(() => {
    const billed = invoices
      .filter((i) => i.status !== 'anulada' && i.status !== 'borrador')
      .reduce((s, i) => s + i.total, 0);
    const collected = invoices
      .filter((i) => i.status === 'pagada')
      .reduce((s, i) => s + i.total, 0);
    const pending = invoices
      .filter((i) => i.status === 'enviada')
      .reduce((s, i) => s + i.total, 0);
    const overdue = invoices
      .filter((i) => i.status === 'vencida')
      .reduce((s, i) => s + i.total, 0);
    return { billed, collected, pending, overdue };
  }, [invoices]);

  const computedTotals = useMemo(() => {
    const subtotal = form.items.reduce(
      (sum, item) => sum + Number(item.quantity || 0) * Number(item.unitPrice || 0),
      0
    );
    const taxAmount = (subtotal * Number(form.taxRate || 0)) / 100;
    return { subtotal, taxAmount, total: subtotal + taxAmount };
  }, [form.items, form.taxRate]);

  const updateLineItem = (index: number, patch: Partial<InvoiceItem>) => {
    setForm((prev) => {
      const nextItems = prev.items.map((item, idx) => {
        if (idx !== index) return item;
        const merged = { ...item, ...patch };
        merged.total = Math.round(merged.quantity * merged.unitPrice * 100) / 100;
        return merged;
      });
      return { ...prev, items: nextItems };
    });
  };

  const addLineItem = () => {
    if (form.items.length >= BLUEPRINT_RULES.maxInvoiceItems) return;
    setForm((prev) => ({
      ...prev,
      items: [...prev.items, { description: '', quantity: 1, unitPrice: 0, total: 0 }],
    }));
  };

  const removeLineItem = (index: number) => {
    if (form.items.length <= 1) return;
    setForm((prev) => ({
      ...prev,
      items: prev.items.filter((_, idx) => idx !== index),
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    try {
      if (editingInvoice) {
        await onUpdate(editingInvoice.id, form);
      } else {
        await onCreate(form);
      }
      setModalOpen(false);
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'No se pudo guardar la factura.');
    }
  };

  const handleConfirmPayment = async () => {
    if (!payModalInvoice) return;
    try {
      await onTransitionStatus(payModalInvoice, 'pagada', {
        recordLedgerIncome: payRecordLedger && Boolean(payAccountId),
        accountId: payAccountId,
      });
      setPayModalInvoice(null);
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'Error al registrar cobro.');
    }
  };

  return (
    <div className="space-y-6">
      {/* KPI Summary */}
      <section className="glass-card rounded-2xl grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
        <div className="p-5">
          <p className="text-xs font-medium text-slate-500">Total facturado</p>
          <p className="font-mono text-xl font-semibold text-slate-900 tabular-nums mt-1">
            {formatCurrency(summary.billed, currency)}
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs font-medium text-slate-500">Cobrado</p>
          <p className="font-mono text-xl font-semibold text-emerald-700 tabular-nums mt-1">
            {formatCurrency(summary.collected, currency)}
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs font-medium text-slate-500">Por cobrar</p>
          <p className="font-mono text-xl font-semibold text-amber-700 tabular-nums mt-1">
            {formatCurrency(summary.pending, currency)}
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs font-medium text-slate-500">Vencido</p>
          <p className="font-mono text-xl font-semibold text-red-700 tabular-nums mt-1">
            {formatCurrency(summary.overdue, currency)}
          </p>
        </div>
      </section>

      {/* Main Card */}
      <section className="glass-card rounded-2xl overflow-hidden">
        <div className="p-4 sm:px-6 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex flex-wrap items-center p-1 bg-slate-100 rounded-xl gap-0.5">
            {(['todas', 'borrador', 'enviada', 'pagada', 'vencida', 'anulada'] as const).map(
              (tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setStatusFilter(tab)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    statusFilter === tab
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab === 'todas' ? 'Todas' : STATUS_LABELS[tab]}
                </button>
              )
            )}
          </div>

          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-xl transition-colors whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Nueva factura
          </button>
        </div>

        {filtered.length === 0 ? (
          <div className="p-12 text-center">
            <p className="text-sm font-medium text-slate-900 mb-1">
              {invoices.length === 0
                ? 'Todavía no has emitido facturas'
                : 'No hay facturas con este estado'}
            </p>
            <p className="text-xs text-slate-500 mb-5">
              {contacts.length === 0
                ? 'Primero registra un cliente en el Directorio para emitir facturas.'
                : 'Crea facturas con cálculo automático de impuestos y control de cobranza.'}
            </p>
            {contacts.length === 0 ? (
              <button
                type="button"
                onClick={onNavigateToContacts}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-xl cursor-pointer"
              >
                Ir a Directorio
              </button>
            ) : (
              <button
                type="button"
                onClick={openCreateModal}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-xl cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Crear factura
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="py-3 px-6">Folio</th>
                  <th className="py-3 px-4">Cliente</th>
                  <th className="py-3 px-4">Emisión / Vence</th>
                  <th className="py-3 px-4">Estado</th>
                  <th className="py-3 px-4 text-right">Subtotal</th>
                  <th className="py-3 px-4 text-right">Total</th>
                  <th className="py-3 px-6 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filtered.map((inv) => {
                  const isTerminal = inv.status === 'pagada' || inv.status === 'anulada';
                  return (
                    <tr key={inv.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3 px-6 font-mono text-xs font-semibold text-slate-900 whitespace-nowrap">
                        {inv.invoiceNumber}
                      </td>
                      <td className="py-3 px-4">
                        <p className="font-medium text-slate-900 truncate max-w-xs">
                          {inv.contactName}
                        </p>
                        <p className="text-xs text-slate-500">
                          {inv.items.length} {inv.items.length === 1 ? 'partida' : 'partidas'} · IVA{' '}
                          {inv.taxRate}%
                        </p>
                      </td>
                      <td className="py-3 px-4 font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                        {formatDateShort(inv.issueDate)} · {formatDateShort(inv.dueDate)}
                      </td>
                      <td className="py-3 px-4 text-xs whitespace-nowrap">
                        <span className={STATUS_CLASSES[inv.status]}>
                          {STATUS_LABELS[inv.status]}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs text-slate-500 tabular-nums whitespace-nowrap">
                        {formatCurrency(inv.subtotal, currency)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-sm font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                        {formatCurrency(inv.total, currency)}
                      </td>
                      <td className="py-3 px-6 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setPreviewInvoice(inv)}
                            title="Ver factura"
                            aria-label="Ver factura"
                            className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-md cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          {inv.status === 'borrador' && (
                            <>
                              <button
                                type="button"
                                onClick={() => openEditModal(inv)}
                                title="Editar borrador"
                                aria-label="Editar borrador"
                                className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-md cursor-pointer"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => void onTransitionStatus(inv, 'enviada')}
                                title="Marcar como enviada"
                                aria-label="Marcar como enviada"
                                className="p-1.5 text-[#1D4ED8] hover:bg-blue-50 rounded-md cursor-pointer"
                              >
                                <Send className="w-3.5 h-3.5" />
                              </button>
                            </>
                          )}
                          {!isTerminal && (
                            <>
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => openPayModal(inv)}
                                title="Registrar cobro"
                                aria-label="Registrar cobro"
                                className="p-1.5 text-emerald-700 hover:bg-emerald-50 rounded-md cursor-pointer"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => void onTransitionStatus(inv, 'anulada')}
                                title="Anular factura"
                                aria-label="Anular factura"
                                className="p-1.5 text-amber-700 hover:bg-amber-50 rounded-md cursor-pointer"
                              >
                                <Ban className="w-3.5 h-3.5" />
                              </button>
                            </>
                          )}
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void onDelete(inv.id)}
                            title="Eliminar factura"
                            aria-label="Eliminar factura"
                            className="p-1.5 text-slate-400 hover:text-red-700 hover:bg-red-50 rounded-md cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Modal Create / Edit Draft Invoice */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 glass-backdrop flex items-center justify-center p-4">
          <div className="glass-modal rounded-2xl w-full max-w-2xl max-h-[92vh] overflow-y-auto">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="font-display text-base font-semibold text-slate-900">
                {editingInvoice ? 'Editar borrador de factura' : 'Nueva factura comercial'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Cerrar"
                className="p-1 text-slate-400 hover:text-slate-700 rounded-md cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {contacts.length === 0 ? (
              <div className="p-6 text-center">
                <p className="text-sm text-slate-700 mb-4">
                  Necesitas registrar al menos un cliente en el Directorio antes de facturar.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setModalOpen(false);
                    onNavigateToContacts();
                  }}
                  className="px-4 py-2 text-xs font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-xl cursor-pointer"
                >
                  Ir a Directorio
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="p-6 space-y-5">
                {formError && (
                  <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
                    {formError}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Folio
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={BLUEPRINT_RULES.invoiceNumberMax}
                      value={form.invoiceNumber}
                      onChange={(e) =>
                        setForm({ ...form, invoiceNumber: e.target.value.toUpperCase() })
                      }
                      placeholder="FAC-2026-001"
                      className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-xl focus:outline-none focus:border-[#1D4ED8]"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Cliente
                    </label>
                    <select
                      required
                      value={form.contactId}
                      onChange={(e) => {
                        const selected = contacts.find((c) => c.id === e.target.value);
                        setForm((prev) => ({
                          ...prev,
                          contactId: e.target.value,
                          dueDate: selected
                            ? addDaysIsoDate(prev.issueDate, selected.paymentTermsDays)
                            : prev.dueDate,
                        }));
                      }}
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-[#1D4ED8]"
                    >
                      <option value="">Seleccionar cliente...</option>
                      {contacts.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name} {c.taxId ? `(${c.taxId})` : ''}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Fecha de emisión
                    </label>
                    <input
                      type="date"
                      required
                      value={form.issueDate}
                      onChange={(e) => setForm({ ...form, issueDate: e.target.value })}
                      className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-xl focus:outline-none focus:border-[#1D4ED8]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Fecha de vencimiento
                    </label>
                    <input
                      type="date"
                      required
                      value={form.dueDate}
                      onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
                      className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-xl focus:outline-none focus:border-[#1D4ED8]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Tasa IVA (%)
                    </label>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      step="0.5"
                      value={form.taxRate}
                      onChange={(e) => setForm({ ...form, taxRate: Number(e.target.value) })}
                      className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-200 rounded-xl focus:outline-none focus:border-[#1D4ED8]"
                    />
                  </div>
                </div>

                {/* Line Items */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-xs font-semibold text-slate-800">
                      Partidas ({form.items.length}/{BLUEPRINT_RULES.maxInvoiceItems})
                    </label>
                    <button
                      type="button"
                      onClick={addLineItem}
                      disabled={form.items.length >= BLUEPRINT_RULES.maxInvoiceItems}
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#1D4ED8] hover:underline disabled:opacity-40 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Agregar partida
                    </button>
                  </div>

                  <div className="space-y-2 border border-slate-200 rounded-xl p-3 bg-slate-50/50">
                    {form.items.map((item, idx) => (
                      <div
                        key={idx}
                        className="grid grid-cols-12 gap-2 items-center"
                      >
                        <input
                          type="text"
                          required
                          maxLength={BLUEPRINT_RULES.itemDescriptionMax}
                          value={item.description}
                          onChange={(e) =>
                            updateLineItem(idx, { description: e.target.value })
                          }
                          placeholder="Descripción del servicio o producto"
                          className="col-span-12 sm:col-span-6 px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-md focus:outline-none focus:border-[#1D4ED8]"
                        />
                        <input
                          type="number"
                          min="0.01"
                          step="0.01"
                          required
                          value={item.quantity}
                          onChange={(e) =>
                            updateLineItem(idx, { quantity: Number(e.target.value) })
                          }
                          aria-label="Cantidad"
                          className="col-span-4 sm:col-span-2 px-2.5 py-1.5 text-xs font-mono tabular-nums bg-white border border-slate-200 rounded-md focus:outline-none focus:border-[#1D4ED8]"
                        />
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          required
                          value={item.unitPrice || ''}
                          onChange={(e) =>
                            updateLineItem(idx, { unitPrice: Number(e.target.value) })
                          }
                          placeholder="Precio"
                          aria-label="Precio unitario"
                          className="col-span-6 sm:col-span-3 px-2.5 py-1.5 text-xs font-mono tabular-nums bg-white border border-slate-200 rounded-md focus:outline-none focus:border-[#1D4ED8]"
                        />
                        <button
                          type="button"
                          onClick={() => removeLineItem(idx)}
                          disabled={form.items.length <= 1}
                          aria-label="Quitar partida"
                          className="col-span-2 sm:col-span-1 flex justify-center p-1.5 text-slate-400 hover:text-red-700 disabled:opacity-30 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Totals + Notes */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Notas o instrucciones de pago
                    </label>
                    <textarea
                      rows={3}
                      maxLength={BLUEPRINT_RULES.notesMax}
                      value={form.notes}
                      onChange={(e) => setForm({ ...form, notes: e.target.value })}
                      placeholder="Cuenta bancaria, referencia o condiciones..."
                      className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:border-[#1D4ED8]"
                    />
                  </div>
                  <div className="border border-slate-200 rounded-xl p-4 space-y-2 text-xs">
                    <div className="flex justify-between text-slate-600">
                      <span>Subtotal</span>
                      <span className="font-mono tabular-nums">
                        {formatCurrency(computedTotals.subtotal, currency)}
                      </span>
                    </div>
                    <div className="flex justify-between text-slate-600">
                      <span>IVA ({form.taxRate}%)</span>
                      <span className="font-mono tabular-nums">
                        {formatCurrency(computedTotals.taxAmount, currency)}
                      </span>
                    </div>
                    <div className="pt-2 border-t border-slate-200 flex justify-between text-sm font-semibold text-slate-900">
                      <span>Total</span>
                      <span className="font-mono tabular-nums">
                        {formatCurrency(computedTotals.total, currency)}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-2">
                  <select
                    aria-label="Estado inicial"
                    value={form.status}
                    onChange={(e) =>
                      setForm({ ...form, status: e.target.value as InvoiceStatus })
                    }
                    className="px-3 py-2 text-xs border border-slate-200 rounded-xl"
                  >
                    <option value="borrador">Guardar como borrador</option>
                    <option value="enviada">Emitir como enviada</option>
                  </select>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setModalOpen(false)}
                      className="px-4 py-2 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl cursor-pointer"
                    >
                      Cancelar
                    </button>
                    <button
                      type="submit"
                      disabled={busy}
                      className="px-4 py-2 text-xs font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] disabled:opacity-60 rounded-xl cursor-pointer"
                    >
                      {busy ? 'Guardando...' : editingInvoice ? 'Guardar cambios' : 'Crear factura'}
                    </button>
                  </div>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Confirm Payment Modal */}
      {payModalInvoice && (
        <div className="fixed inset-0 z-50 glass-backdrop flex items-center justify-center p-4">
          <div className="glass-modal rounded-2xl w-full max-w-md p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-semibold text-slate-900">
                Registrar cobro de factura
              </h3>
              <button
                type="button"
                onClick={() => setPayModalInvoice(null)}
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              La factura <span className="font-mono font-semibold">{payModalInvoice.invoiceNumber}</span>{' '}
              por <span className="font-mono font-semibold">{formatCurrency(payModalInvoice.total, currency)}</span>{' '}
              pasará a estado <strong>Pagada</strong> (estado definitivo).
            </p>

            {accounts.length > 0 && (
              <div className="space-y-3 pt-2 border-t border-slate-100">
                <label className="flex items-center gap-2 text-xs font-medium text-slate-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={payRecordLedger}
                    onChange={(e) => setPayRecordLedger(e.target.checked)}
                    className="rounded border-slate-300 text-[#1D4ED8]"
                  />
                  Registrar ingreso automáticamente en Libro Diario
                </label>

                {payRecordLedger && (
                  <div>
                    <label className="block text-xs text-slate-600 mb-1">Cuenta destino</label>
                    <select
                      value={payAccountId}
                      onChange={(e) => setPayAccountId(e.target.value)}
                      className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl"
                    >
                      {accounts.map((acc) => (
                        <option key={acc.id} value={acc.id}>
                          {acc.code} · {acc.name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setPayModalInvoice(null)}
                className="px-4 py-2 text-xs font-medium text-slate-700 border border-slate-200 rounded-xl cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleConfirmPayment()}
                className="px-4 py-2 text-xs font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] disabled:opacity-60 rounded-xl cursor-pointer"
              >
                {busy ? 'Procesando...' : 'Confirmar cobro'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Printable Invoice Preview Drawer */}
      {previewInvoice && (
        <div className="fixed inset-0 z-50 glass-backdrop flex items-center justify-center p-4">
          <div className="glass-modal rounded-2xl w-full max-w-2xl max-h-[92vh] overflow-y-auto p-8">
            <div className="flex items-center justify-between pb-6 border-b border-slate-200 no-print">
              <span className="text-xs font-medium text-slate-500">
                Vista previa de comprobante
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 border border-slate-200 rounded-xl hover:bg-slate-50 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  Imprimir
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewInvoice(null)}
                  className="p-1.5 text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="pt-6 space-y-6">
              <div className="flex flex-wrap justify-between gap-4">
                <div>
                  <h2 className="font-display text-xl font-bold text-slate-900">
                    {profile?.companyName || DEFAULT_ENTITY.companyName}
                  </h2>
                  <p className="font-mono text-xs text-slate-500 mt-0.5">
                    NIT: {profile?.taxId || DEFAULT_ENTITY.taxId}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-mono text-lg font-semibold text-slate-900">
                    {previewInvoice.invoiceNumber}
                  </p>
                  <p className={`text-xs mt-0.5 ${STATUS_CLASSES[previewInvoice.status]}`}>
                    {STATUS_LABELS[previewInvoice.status]}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 py-4 border-y border-slate-200 text-xs">
                <div>
                  <p className="text-slate-500 mb-1">Facturado a</p>
                  <p className="font-semibold text-slate-900">{previewInvoice.contactName}</p>
                </div>
                <div className="text-right font-mono tabular-nums">
                  <p className="text-slate-600">Emisión: {formatDateShort(previewInvoice.issueDate)}</p>
                  <p className="text-slate-600 mt-1">
                    Vencimiento: {formatDateShort(previewInvoice.dueDate)}
                  </p>
                </div>
              </div>

              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="py-2">Concepto</th>
                    <th className="py-2 text-right">Cant.</th>
                    <th className="py-2 text-right">P. Unitario</th>
                    <th className="py-2 text-right">Importe</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {previewInvoice.items.map((item, idx) => (
                    <tr key={idx}>
                      <td className="py-2.5 text-slate-900">{item.description}</td>
                      <td className="py-2.5 text-right font-mono tabular-nums text-slate-600">
                        {item.quantity}
                      </td>
                      <td className="py-2.5 text-right font-mono tabular-nums text-slate-600">
                        {formatCurrency(item.unitPrice, currency)}
                      </td>
                      <td className="py-2.5 text-right font-mono tabular-nums font-medium text-slate-900">
                        {formatCurrency(item.total, currency)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className="flex justify-end">
                <div className="w-64 space-y-1.5 text-xs">
                  <div className="flex justify-between text-slate-600">
                    <span>Subtotal</span>
                    <span className="font-mono tabular-nums">
                      {formatCurrency(previewInvoice.subtotal, currency)}
                    </span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>IVA ({previewInvoice.taxRate}%)</span>
                    <span className="font-mono tabular-nums">
                      {formatCurrency(previewInvoice.taxAmount, currency)}
                    </span>
                  </div>
                  <div className="pt-2 border-t border-slate-200 flex justify-between text-sm font-semibold text-slate-900">
                    <span>Total</span>
                    <span className="font-mono tabular-nums">
                      {formatCurrency(previewInvoice.total, currency)}
                    </span>
                  </div>
                </div>
              </div>

              {previewInvoice.notes && (
                <div className="pt-4 border-t border-slate-100 text-xs text-slate-600">
                  <p className="font-medium text-slate-800 mb-1">Notas</p>
                  <p>{previewInvoice.notes}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
