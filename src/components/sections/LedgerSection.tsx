import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Download,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
  Ban,
} from 'lucide-react';
import {
  BLUEPRINT_RULES,
  downloadCsv,
  formatCurrency,
  formatDateShort,
  todayIsoDate,
  TRANSACTION_CATEGORIES,
  type Account,
  type Contact,
  type CurrencyCode,
  type Transaction,
  type TransactionStatus,
  type TransactionType,
} from '../../types/accounting';
import type { TransactionInput } from '../../hooks/useAccountingWorkspace';

interface LedgerSectionProps {
  currency: CurrencyCode;
  defaultTaxRate: number;
  accounts: Account[];
  contacts: Contact[];
  transactions: Transaction[];
  busy: boolean;
  openCreateSignal: number;
  onCreate: (input: TransactionInput) => Promise<void>;
  onUpdate: (id: string, input: TransactionInput) => Promise<void>;
  onUpdateStatus: (id: string, status: 'conciliado' | 'anulado') => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onNavigateToAccounts: () => void;
}

export function LedgerSection({
  currency,
  defaultTaxRate,
  accounts,
  contacts,
  transactions,
  busy,
  openCreateSignal,
  onCreate,
  onUpdate,
  onUpdateStatus,
  onDelete,
  onNavigateToAccounts,
}: LedgerSectionProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState<'todos' | TransactionType>('todos');
  const [statusFilter, setStatusFilter] = useState<'todos' | TransactionStatus>('todos');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const activeAccounts = useMemo(() => accounts.filter((a) => a.active), [accounts]);

  const [form, setForm] = useState<TransactionInput>({
    date: todayIsoDate(),
    type: 'ingreso',
    description: '',
    category: TRANSACTION_CATEGORIES.ingreso[0],
    accountId: '',
    contactId: '',
    amount: 0,
    taxAmount: 0,
    reference: '',
    status: 'registrado',
  });

  const openCreateModal = () => {
    setEditingTx(null);
    setFormError(null);
    setForm({
      date: todayIsoDate(),
      type: 'ingreso',
      description: '',
      category: TRANSACTION_CATEGORIES.ingreso[0],
      accountId: activeAccounts[0]?.id ?? accounts[0]?.id ?? '',
      contactId: '',
      amount: 0,
      taxAmount: 0,
      reference: '',
      status: 'registrado',
    });
    setModalOpen(true);
  };

  useEffect(() => {
    if (openCreateSignal > 0) {
      openCreateModal();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openCreateSignal]);

  const openEditModal = (tx: Transaction) => {
    setEditingTx(tx);
    setFormError(null);
    setForm({
      date: tx.date,
      type: tx.type,
      description: tx.description,
      category: tx.category,
      accountId: tx.accountId,
      contactId: tx.contactId,
      amount: tx.amount,
      taxAmount: tx.taxAmount,
      reference: tx.reference,
      status: tx.status,
    });
    setModalOpen(true);
  };

  const filtered = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return transactions.filter((tx) => {
      if (typeFilter !== 'todos' && tx.type !== typeFilter) return false;
      if (statusFilter !== 'todos' && tx.status !== statusFilter) return false;
      if (!q) return true;
      return (
        tx.description.toLowerCase().includes(q) ||
        tx.category.toLowerCase().includes(q) ||
        tx.accountName.toLowerCase().includes(q) ||
        tx.contactName.toLowerCase().includes(q) ||
        tx.reference.toLowerCase().includes(q)
      );
    });
  }, [transactions, searchTerm, typeFilter, statusFilter]);

  const totals = useMemo(() => {
    const valid = filtered.filter((t) => t.status !== 'anulado');
    const ingresos = valid
      .filter((t) => t.type === 'ingreso')
      .reduce((s, t) => s + t.amount, 0);
    const gastos = valid
      .filter((t) => t.type === 'gasto')
      .reduce((s, t) => s + t.amount, 0);
    return { ingresos, gastos, neto: ingresos - gastos };
  }, [filtered]);

  const handleTypeChange = (nextType: TransactionType) => {
    const defaultCat = TRANSACTION_CATEGORIES[nextType][0];
    setForm((prev) => ({ ...prev, type: nextType, category: defaultCat }));
  };

  const handleCalculateTax = () => {
    if (form.amount <= 0 || defaultTaxRate <= 0) return;
    const base = form.amount / (1 + defaultTaxRate / 100);
    const extractedTax = Math.round((form.amount - base) * 100) / 100;
    setForm((prev) => ({ ...prev, taxAmount: extractedTax }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    try {
      if (editingTx) {
        await onUpdate(editingTx.id, form);
      } else {
        await onCreate(form);
      }
      setModalOpen(false);
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'No se pudo guardar el asiento.');
    }
  };

  const handleExportCsv = () => {
    downloadCsv(
      `balanza-ulep-libro-diario-${todayIsoDate()}.csv`,
      [
        'Fecha',
        'Tipo',
        'Descripción',
        'Categoría',
        'Cuenta',
        'Contacto',
        'Referencia',
        'Estado',
        'Importe',
        'IVA',
      ],
      filtered.map((tx) => [
        tx.date,
        tx.type,
        tx.description,
        tx.category,
        tx.accountName,
        tx.contactName,
        tx.reference,
        tx.status,
        tx.amount.toFixed(2),
        tx.taxAmount.toFixed(2),
      ])
    );
  };

  return (
    <div className="space-y-6">
      {/* Summary Strip */}
      <section className="glass-card rounded-2xl grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
        <div className="p-5">
          <p className="text-xs font-medium text-slate-500">Ingresos filtrados</p>
          <p className="font-mono text-xl font-semibold text-emerald-700 tabular-nums mt-1">
            {formatCurrency(totals.ingresos, currency)}
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs font-medium text-slate-500">Gastos filtrados</p>
          <p className="font-mono text-xl font-semibold text-slate-900 tabular-nums mt-1">
            {formatCurrency(totals.gastos, currency)}
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs font-medium text-slate-500">Saldo neto</p>
          <p
            className={`font-mono text-xl font-semibold tabular-nums mt-1 ${
              totals.neto >= 0 ? 'text-slate-900' : 'text-red-700'
            }`}
          >
            {formatCurrency(totals.neto, currency)}
          </p>
        </div>
      </section>

      {/* Toolbar */}
      <section className="glass-card rounded-2xl overflow-hidden">
        <div className="p-4 sm:px-6 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3 flex-1 min-w-[240px]">
            <div className="relative flex-1 max-w-xs">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Buscar concepto, referencia o cuenta..."
                className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-[#1D4ED8] focus:bg-white"
              />
            </div>

            <div className="inline-flex items-center p-1 bg-slate-100 rounded-xl">
              {(['todos', 'ingreso', 'gasto'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setTypeFilter(tab)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    typeFilter === tab
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab === 'todos' ? 'Todos' : tab === 'ingreso' ? 'Ingresos' : 'Gastos'}
                </button>
              ))}
            </div>

            <select
              aria-label="Filtrar por estado"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'todos' | TransactionStatus)}
              className="px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-[#1D4ED8]"
            >
              <option value="todos">Todos los estados</option>
              <option value="registrado">Registrado</option>
              <option value="conciliado">Conciliado</option>
              <option value="anulado">Anulado</option>
            </select>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleExportCsv}
              disabled={filtered.length === 0}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 disabled:opacity-40 border border-slate-200 rounded-xl transition-colors whitespace-nowrap cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Exportar CSV
            </button>
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-xl transition-colors whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Nuevo asiento
            </button>
          </div>
        </div>

        {/* Table */}
        {filtered.length === 0 ? (
          <div className="p-12 text-center">
            <p className="text-sm font-medium text-slate-900 mb-1">
              {transactions.length === 0
                ? 'El Libro Diario está vacío'
                : 'No hay asientos que coincidan con el filtro'}
            </p>
            <p className="text-xs text-slate-500 mb-5">
              {accounts.length === 0
                ? 'Primero crea al menos una cuenta contable en el Plan de Cuentas.'
                : 'Registra ingresos y egresos para mantener tu contabilidad al día.'}
            </p>
            {accounts.length === 0 ? (
              <button
                type="button"
                onClick={onNavigateToAccounts}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-xl transition-colors cursor-pointer"
              >
                Ir a Plan de Cuentas
              </button>
            ) : (
              <button
                type="button"
                onClick={openCreateModal}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-xl transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Registrar asiento
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="py-3 px-6">Fecha</th>
                  <th className="py-3 px-4">Concepto y categoría</th>
                  <th className="py-3 px-4">Cuenta</th>
                  <th className="py-3 px-4">Referencia</th>
                  <th className="py-3 px-4">Estado</th>
                  <th className="py-3 px-4 text-right">IVA</th>
                  <th className="py-3 px-4 text-right">Importe</th>
                  <th className="py-3 px-6 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filtered.map((tx) => (
                  <tr key={tx.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3 px-6 font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                      {formatDateShort(tx.date)}
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-medium text-slate-900 max-w-xs truncate">
                        {tx.description}
                      </p>
                      <p className="text-xs text-slate-500">
                        {tx.type === 'ingreso' ? 'Ingreso' : 'Gasto'} · {tx.category}
                        {tx.contactName ? ` · ${tx.contactName}` : ''}
                      </p>
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600 whitespace-nowrap">
                      {tx.accountName}
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-slate-500 whitespace-nowrap">
                      {tx.reference || '—'}
                    </td>
                    <td className="py-3 px-4 text-xs whitespace-nowrap">
                      <span
                        className={
                          tx.status === 'conciliado'
                            ? 'text-emerald-700 font-medium'
                            : tx.status === 'anulado'
                            ? 'text-red-700 font-medium'
                            : 'text-amber-700 font-medium'
                        }
                      >
                        {tx.status === 'conciliado'
                          ? 'Conciliado'
                          : tx.status === 'anulado'
                          ? 'Anulado'
                          : 'Registrado'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs text-slate-500 tabular-nums whitespace-nowrap">
                      {formatCurrency(tx.taxAmount, currency)}
                    </td>
                    <td
                      className={`py-3 px-4 text-right font-mono text-sm font-medium tabular-nums whitespace-nowrap ${
                        tx.status === 'anulado'
                          ? 'text-slate-400 line-through'
                          : tx.type === 'ingreso'
                          ? 'text-emerald-700'
                          : 'text-slate-900'
                      }`}
                    >
                      {tx.type === 'ingreso' ? '+' : '-'}
                      {formatCurrency(tx.amount, currency)}
                    </td>
                    <td className="py-3 px-6 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        {tx.status === 'registrado' && (
                          <>
                            <button
                              type="button"
                              onClick={() => openEditModal(tx)}
                              title="Editar asiento"
                              aria-label="Editar asiento"
                              className="p-1.5 text-slate-500 hover:text-slate-900 rounded-md hover:bg-slate-100 cursor-pointer"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => void onUpdateStatus(tx.id, 'conciliado')}
                              title="Marcar como conciliado"
                              aria-label="Marcar como conciliado"
                              className="p-1.5 text-emerald-700 hover:bg-emerald-50 rounded-md cursor-pointer"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                            </button>
                          </>
                        )}
                        {tx.status !== 'anulado' && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void onUpdateStatus(tx.id, 'anulado')}
                            title="Anular asiento"
                            aria-label="Anular asiento"
                            className="p-1.5 text-amber-700 hover:bg-amber-50 rounded-md cursor-pointer"
                          >
                            <Ban className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void onDelete(tx.id)}
                          title="Eliminar asiento"
                          aria-label="Eliminar asiento"
                          className="p-1.5 text-slate-400 hover:text-red-700 hover:bg-red-50 rounded-md cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Modal Create / Edit Transaction */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 glass-backdrop flex items-center justify-center p-4">
          <div className="glass-modal rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="font-display text-base font-semibold text-slate-900">
                {editingTx ? 'Editar asiento contable' : 'Nuevo asiento contable'}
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

            {accounts.length === 0 ? (
              <div className="p-6 text-center">
                <p className="text-sm text-slate-700 mb-4">
                  Necesitas crear al menos una cuenta en el Plan de Cuentas antes de registrar un
                  asiento.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setModalOpen(false);
                    onNavigateToAccounts();
                  }}
                  className="px-4 py-2 text-xs font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-xl cursor-pointer"
                >
                  Ir a Plan de Cuentas
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="p-6 space-y-4">
                {formError && (
                  <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
                    {formError}
                  </div>
                )}

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Tipo de movimiento
                    </label>
                    <div className="grid grid-cols-2 p-1 bg-slate-100 rounded-xl">
                      {(['ingreso', 'gasto'] as const).map((t) => (
                        <button
                          key={t}
                          type="button"
                          onClick={() => handleTypeChange(t)}
                          className={`py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                            form.type === t
                              ? 'bg-white text-slate-900 shadow-xs'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          {t === 'ingreso' ? 'Ingreso' : 'Gasto'}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Fecha
                    </label>
                    <input
                      type="date"
                      required
                      value={form.date}
                      onChange={(e) => setForm({ ...form, date: e.target.value })}
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-[#1D4ED8] font-mono"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Concepto / Descripción
                  </label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={BLUEPRINT_RULES.descriptionMax}
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                    placeholder="Ej. Pago de consultoría mensual"
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-[#1D4ED8]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Cuenta contable
                    </label>
                    <select
                      required
                      value={form.accountId}
                      onChange={(e) => setForm({ ...form, accountId: e.target.value })}
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-[#1D4ED8]"
                    >
                      <option value="">Seleccionar cuenta...</option>
                      {accounts.map((acc) => (
                        <option key={acc.id} value={acc.id}>
                          {acc.code} · {acc.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Categoría
                    </label>
                    <select
                      required
                      value={form.category}
                      onChange={(e) => setForm({ ...form, category: e.target.value })}
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-[#1D4ED8]"
                    >
                      {TRANSACTION_CATEGORIES[form.type].map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Importe total ({currency})
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0.01"
                      required
                      value={form.amount || ''}
                      onChange={(e) => setForm({ ...form, amount: Number(e.target.value) })}
                      className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-200 rounded-xl focus:outline-none focus:border-[#1D4ED8]"
                    />
                  </div>
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-xs font-medium text-slate-700">
                        IVA incluido ({currency})
                      </label>
                      <button
                        type="button"
                        onClick={handleCalculateTax}
                        className="text-[11px] font-medium text-[#1D4ED8] hover:underline cursor-pointer"
                      >
                        Desglosar {defaultTaxRate}%
                      </button>
                    </div>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={form.taxAmount}
                      onChange={(e) => setForm({ ...form, taxAmount: Number(e.target.value) })}
                      className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-200 rounded-xl focus:outline-none focus:border-[#1D4ED8]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Cliente o proveedor (opcional)
                    </label>
                    <select
                      value={form.contactId}
                      onChange={(e) => setForm({ ...form, contactId: e.target.value })}
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-[#1D4ED8]"
                    >
                      <option value="">Sin asignar</option>
                      {contacts.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name} ({c.type === 'cliente' ? 'Cliente' : 'Proveedor'})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Referencia / Póliza
                    </label>
                    <input
                      type="text"
                      maxLength={BLUEPRINT_RULES.referenceMax}
                      value={form.reference}
                      onChange={(e) => setForm({ ...form, reference: e.target.value })}
                      placeholder="Ej. POL-2026-014"
                      className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-xl focus:outline-none focus:border-[#1D4ED8]"
                    />
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-2">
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
                    {busy ? 'Guardando...' : editingTx ? 'Guardar cambios' : 'Registrar asiento'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
