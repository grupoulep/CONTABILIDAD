import { useEffect, useMemo, useState } from 'react';
import { Pencil, Plus, Trash2, X } from 'lucide-react';
import {
  BLUEPRINT_RULES,
  formatCurrency,
  TRANSACTION_CATEGORIES,
  type Budget,
  type CurrencyCode,
  type Transaction,
} from '../../types/accounting';

export interface BudgetInput {
  category: string;
  monthlyLimit: number;
  notes: string;
  active: boolean;
}

interface BudgetsSectionProps {
  currency: CurrencyCode;
  budgets: Budget[];
  transactions: Transaction[];
  busy: boolean;
  openCreateSignal: number;
  onCreate: (input: BudgetInput) => Promise<void>;
  onUpdate: (id: string, input: BudgetInput) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

export function BudgetsSection({
  currency,
  budgets,
  transactions,
  busy,
  openCreateSignal,
  onCreate,
  onUpdate,
  onDelete,
}: BudgetsSectionProps) {
  const [statusFilter, setStatusFilter] = useState<'todos' | 'activos' | 'inactivos'>('todos');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Budget | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [form, setForm] = useState<BudgetInput>({
    category: TRANSACTION_CATEGORIES.gasto[0],
    monthlyLimit: 1000000,
    notes: '',
    active: true,
  });

  const openCreateModal = () => {
    setEditing(null);
    setErrorMsg(null);
    setForm({
      category: TRANSACTION_CATEGORIES.gasto[0],
      monthlyLimit: 1000000,
      notes: '',
      active: true,
    });
    setModalOpen(true);
  };

  useEffect(() => {
    if (openCreateSignal > 0) {
      openCreateModal();
    }
  }, [openCreateSignal]);

  const openEditModal = (budget: Budget) => {
    setEditing(budget);
    setErrorMsg(null);
    setForm({
      category: budget.category,
      monthlyLimit: budget.monthlyLimit,
      notes: budget.notes,
      active: budget.active,
    });
    setModalOpen(true);
  };

  // Compute current month expense per category from transactions
  const spentByCategory = useMemo(() => {
    const now = new Date();
    const ymPrefix = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    const map = new Map<string, number>();

    for (const tx of transactions) {
      if (tx.type !== 'gasto' || tx.status === 'anulado') continue;
      if (tx.date.startsWith(ymPrefix)) {
        map.set(tx.category, (map.get(tx.category) ?? 0) + tx.amount);
      }
    }

    // Fallback: if current calendar month has zero expenses, aggregate active historical expenses for comparison
    if (map.size === 0) {
      for (const tx of transactions) {
        if (tx.type !== 'gasto' || tx.status === 'anulado') continue;
        map.set(tx.category, (map.get(tx.category) ?? 0) + tx.amount);
      }
    }
    return map;
  }, [transactions]);

  const filtered = useMemo(() => {
    return budgets.filter((b) => {
      if (statusFilter === 'activos') return b.active;
      if (statusFilter === 'inactivos') return !b.active;
      return true;
    });
  }, [budgets, statusFilter]);

  const totals = useMemo(() => {
    const activeBudgets = budgets.filter((b) => b.active);
    const totalLimit = activeBudgets.reduce((s, b) => s + b.monthlyLimit, 0);
    const totalSpent = activeBudgets.reduce(
      (s, b) => s + (spentByCategory.get(b.category) ?? 0),
      0
    );
    const remaining = totalLimit - totalSpent;
    const exceededCount = activeBudgets.filter(
      (b) => (spentByCategory.get(b.category) ?? 0) > b.monthlyLimit
    ).length;
    return { totalLimit, totalSpent, remaining, exceededCount };
  }, [budgets, spentByCategory]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    try {
      if (editing) {
        await onUpdate(editing.id, form);
      } else {
        await onCreate(form);
      }
      setModalOpen(false);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Error al guardar el presupuesto.');
    }
  };

  return (
    <div className="space-y-6">
      {/* KPI Strip */}
      <section className="glass-card rounded-2xl grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
        <div className="p-5">
          <p className="text-xs font-medium text-slate-500">Presupuesto asignado</p>
          <p className="font-mono text-xl font-semibold text-slate-900 tabular-nums mt-1">
            {formatCurrency(totals.totalLimit, currency)}
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs font-medium text-slate-500">Ejercido en categorías</p>
          <p className="font-mono text-xl font-semibold text-slate-900 tabular-nums mt-1">
            {formatCurrency(totals.totalSpent, currency)}
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs font-medium text-slate-500">Disponible neto</p>
          <p
            className={`font-mono text-xl font-semibold tabular-nums mt-1 ${
              totals.remaining >= 0 ? 'text-emerald-700' : 'text-red-700'
            }`}
          >
            {formatCurrency(totals.remaining, currency)}
          </p>
        </div>
      </section>

      <section className="glass-card rounded-2xl overflow-hidden">
        <div className="p-4 sm:px-6 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center p-1 bg-slate-100 rounded-xl">
            {(['todos', 'activos', 'inactivos'] as const).map((tab) => (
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
                {tab === 'todos' ? 'Todos' : tab === 'activos' ? 'Activos' : 'Pausados'}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-xl transition-colors whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Nuevo presupuesto
          </button>
        </div>

        {filtered.length === 0 ? (
          <div className="p-12 text-center">
            <p className="text-sm font-medium text-slate-900 mb-1">
              Sin límites presupuestales configurados
            </p>
            <p className="text-xs text-slate-500 max-w-md mx-auto mb-5">
              Define topes mensuales por rubro de gasto para monitorear desviaciones en tiempo real
              contra tu Libro Diario.
            </p>
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-xl cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Crear primer presupuesto
            </button>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filtered.map((budget) => {
              const spent = spentByCategory.get(budget.category) ?? 0;
              const pct = budget.monthlyLimit > 0 ? (spent / budget.monthlyLimit) * 100 : 0;
              const isOver = spent > budget.monthlyLimit;
              const isNear = !isOver && pct >= 80;

              return (
                <div
                  key={budget.id}
                  className="p-5 sm:px-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors"
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-baseline gap-2 mb-1">
                      <h3 className="text-sm font-semibold text-slate-900">{budget.category}</h3>
                      <span className="text-xs text-slate-400" aria-hidden="true">
                        ·
                      </span>
                      <span
                        className={`text-xs font-medium ${
                          !budget.active
                            ? 'text-slate-400'
                            : isOver
                            ? 'text-red-700'
                            : isNear
                            ? 'text-amber-700'
                            : 'text-emerald-700'
                        }`}
                      >
                        {!budget.active
                          ? 'Pausado'
                          : isOver
                          ? 'Excedido'
                          : isNear
                          ? 'Cerca del límite'
                          : 'Dentro de presupuesto'}
                      </span>
                    </div>
                    {budget.notes && (
                      <p className="text-xs text-slate-500 truncate mb-2.5">{budget.notes}</p>
                    )}

                    <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden max-w-xl">
                      <div
                        className={`h-full rounded-full transition-all ${
                          isOver ? 'bg-red-600' : isNear ? 'bg-amber-500' : 'bg-[#1D4ED8]'
                        }`}
                        style={{ width: `${Math.min(100, Math.max(2, pct))}%` }}
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between lg:justify-end gap-6 shrink-0">
                    <div className="text-left lg:text-right">
                      <p className="font-mono text-sm font-semibold text-slate-900 tabular-nums">
                        {formatCurrency(spent, currency)}{' '}
                        <span className="text-xs font-normal text-slate-400">
                          / {formatCurrency(budget.monthlyLimit, currency)}
                        </span>
                      </p>
                      <p className="font-mono text-xs text-slate-500 tabular-nums mt-0.5">
                        {pct.toFixed(1)}% ejercido
                      </p>
                    </div>

                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEditModal(budget)}
                        aria-label="Editar presupuesto"
                        className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-md cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void onDelete(budget.id)}
                        aria-label="Eliminar presupuesto"
                        className="p-1.5 text-slate-400 hover:text-red-700 hover:bg-red-50 rounded-md cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {modalOpen && (
        <div className="fixed inset-0 z-50 glass-backdrop flex items-center justify-center p-4">
          <div className="glass-modal rounded-2xl w-full max-w-md">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="font-display text-base font-semibold text-slate-900">
                {editing ? 'Editar presupuesto' : 'Nuevo presupuesto mensual'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {errorMsg && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
                  {errorMsg}
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Categoría de gasto
                </label>
                <select
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-[#1D4ED8]"
                >
                  {TRANSACTION_CATEGORIES.gasto.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Tope mensual ({currency})
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="1"
                  required
                  value={form.monthlyLimit || ''}
                  onChange={(e) => setForm({ ...form, monthlyLimit: Number(e.target.value) })}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-200 rounded-xl focus:outline-none focus:border-[#1D4ED8]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Criterio o notas (opcional)
                </label>
                <input
                  type="text"
                  maxLength={BLUEPRINT_RULES.budgetNotesMax}
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  placeholder="Ej. Incluye licencias SaaS e infraestructura"
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-[#1D4ED8]"
                />
              </div>

              <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.active}
                  onChange={(e) => setForm({ ...form, active: e.target.checked })}
                  className="rounded border-slate-300 text-[#1D4ED8]"
                />
                Presupuesto activo en el monitoreo
              </label>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-xs font-medium text-slate-700 border border-slate-200 rounded-xl cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="px-4 py-2 text-xs font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] disabled:opacity-60 rounded-xl cursor-pointer"
                >
                  {busy ? 'Guardando...' : editing ? 'Guardar cambios' : 'Crear presupuesto'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
