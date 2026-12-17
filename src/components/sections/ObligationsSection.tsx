import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Clock, Pencil, Plus, Trash2, X } from 'lucide-react';
import {
  addDaysIsoDate,
  BLUEPRINT_RULES,
  formatDateShort,
  OBLIGATION_CATEGORY_LABELS,
  OBLIGATION_PRIORITY_LABELS,
  OBLIGATION_STATUS_LABELS,
  todayIsoDate,
  type ObligationCategory,
  type ObligationPriority,
  type ObligationStatus,
  type TaxObligation,
} from '../../types/accounting';

export interface ObligationInput {
  title: string;
  dueDate: string;
  category: ObligationCategory;
  priority: ObligationPriority;
  status: ObligationStatus;
  notes: string;
}

interface ObligationsSectionProps {
  obligations: TaxObligation[];
  busy: boolean;
  openCreateSignal: number;
  onCreate: (input: ObligationInput) => Promise<void>;
  onUpdate: (id: string, input: ObligationInput) => Promise<void>;
  onUpdateStatus: (id: string, status: ObligationStatus) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

const CATEGORIES: ObligationCategory[] = ['fiscal', 'cierre', 'nomina', 'auditoria', 'otro'];
const PRIORITIES: ObligationPriority[] = ['alta', 'media', 'baja'];

export function ObligationsSection({
  obligations,
  busy,
  openCreateSignal,
  onCreate,
  onUpdate,
  onUpdateStatus,
  onDelete,
}: ObligationsSectionProps) {
  const [statusFilter, setStatusFilter] = useState<'todas' | ObligationStatus>('todas');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<TaxObligation | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [form, setForm] = useState<ObligationInput>({
    title: '',
    dueDate: addDaysIsoDate(todayIsoDate(), 10),
    category: 'fiscal',
    priority: 'alta',
    status: 'pendiente',
    notes: '',
  });

  const openCreateModal = () => {
    setEditing(null);
    setErrorMsg(null);
    setForm({
      title: '',
      dueDate: addDaysIsoDate(todayIsoDate(), 10),
      category: 'fiscal',
      priority: 'alta',
      status: 'pendiente',
      notes: '',
    });
    setModalOpen(true);
  };

  useEffect(() => {
    if (openCreateSignal > 0) {
      openCreateModal();
    }
  }, [openCreateSignal]);

  const openEditModal = (item: TaxObligation) => {
    setEditing(item);
    setErrorMsg(null);
    setForm({
      title: item.title,
      dueDate: item.dueDate,
      category: item.category,
      priority: item.priority,
      status: item.status,
      notes: item.notes,
    });
    setModalOpen(true);
  };

  const today = todayIsoDate();

  const stats = useMemo(() => {
    const pending = obligations.filter((o) => o.status !== 'completada');
    const overdue = pending.filter((o) => o.dueDate < today);
    const completed = obligations.filter((o) => o.status === 'completada');
    return {
      pendingCount: pending.length,
      overdueCount: overdue.length,
      completedCount: completed.length,
    };
  }, [obligations, today]);

  const filtered = useMemo(() => {
    return obligations.filter((o) =>
      statusFilter === 'todas' ? true : o.status === statusFilter
    );
  }, [obligations, statusFilter]);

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
      setErrorMsg(err instanceof Error ? err.message : 'No se pudo guardar la obligación.');
    }
  };

  return (
    <div className="space-y-6">
      {/* KPI Strip */}
      <section className="glass-card rounded-2xl grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
        <div className="p-5">
          <p className="text-xs font-medium text-slate-500">Obligaciones abiertas</p>
          <p className="font-mono text-xl font-semibold text-slate-900 tabular-nums mt-1">
            {stats.pendingCount}
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs font-medium text-slate-500">Vencidas sin atender</p>
          <p
            className={`font-mono text-xl font-semibold tabular-nums mt-1 ${
              stats.overdueCount > 0 ? 'text-red-700' : 'text-slate-900'
            }`}
          >
            {stats.overdueCount}
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs font-medium text-slate-500">Cumplidas</p>
          <p className="font-mono text-xl font-semibold text-emerald-700 tabular-nums mt-1">
            {stats.completedCount}
          </p>
        </div>
      </section>

      <section className="glass-card rounded-2xl overflow-hidden">
        <div className="p-4 sm:px-6 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex flex-wrap items-center p-1 bg-slate-100 rounded-xl">
            {(['todas', 'pendiente', 'en-progreso', 'completada'] as const).map((tab) => (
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
                {tab === 'todas' ? 'Todas' : OBLIGATION_STATUS_LABELS[tab]}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-xl transition-colors whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Nueva obligación
          </button>
        </div>

        {filtered.length === 0 ? (
          <div className="p-12 text-center">
            <p className="text-sm font-medium text-slate-900 mb-1">
              Sin obligaciones registradas en esta vista
            </p>
            <p className="text-xs text-slate-500 max-w-md mx-auto mb-5">
              Programa declaraciones de impuestos, cierres mensuales y revisiones de conciliación
              para mantener el calendario fiscal bajo control.
            </p>
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-xl cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Programar obligación
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="py-3 px-6">Vencimiento</th>
                  <th className="py-3 px-4">Obligación / Tarea</th>
                  <th className="py-3 px-4">Área</th>
                  <th className="py-3 px-4">Prioridad</th>
                  <th className="py-3 px-4">Estado</th>
                  <th className="py-3 px-6 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filtered.map((item) => {
                  const isOverdue = item.status !== 'completada' && item.dueDate < today;
                  return (
                    <tr key={item.id} className="hover:bg-slate-50/70 transition-colors">
                      <td
                        className={`py-3 px-6 font-mono text-xs tabular-nums whitespace-nowrap ${
                          isOverdue ? 'text-red-700 font-semibold' : 'text-slate-600'
                        }`}
                      >
                        {formatDateShort(item.dueDate)}
                        {isOverdue ? ' · Vencida' : ''}
                      </td>
                      <td className="py-3 px-4">
                        <p
                          className={`font-medium max-w-sm truncate ${
                            item.status === 'completada'
                              ? 'text-slate-400 line-through'
                              : 'text-slate-900'
                          }`}
                        >
                          {item.title}
                        </p>
                        {item.notes && (
                          <p className="text-xs text-slate-500 max-w-sm truncate">{item.notes}</p>
                        )}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600 whitespace-nowrap">
                        {OBLIGATION_CATEGORY_LABELS[item.category]}
                      </td>
                      <td className="py-3 px-4 text-xs whitespace-nowrap">
                        <span
                          className={
                            item.priority === 'alta'
                              ? 'text-red-700 font-medium'
                              : item.priority === 'media'
                              ? 'text-amber-700 font-medium'
                              : 'text-slate-600'
                          }
                        >
                          {OBLIGATION_PRIORITY_LABELS[item.priority]}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-xs whitespace-nowrap">
                        <span
                          className={
                            item.status === 'completada'
                              ? 'text-emerald-700 font-medium'
                              : item.status === 'en-progreso'
                              ? 'text-[#1D4ED8] font-medium'
                              : 'text-amber-700 font-medium'
                          }
                        >
                          {OBLIGATION_STATUS_LABELS[item.status]}
                        </span>
                      </td>
                      <td className="py-3 px-6 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          {item.status !== 'completada' && (
                            <>
                              {item.status === 'pendiente' && (
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() => void onUpdateStatus(item.id, 'en-progreso')}
                                  title="Marcar en progreso"
                                  aria-label="Marcar en progreso"
                                  className="p-1.5 text-[#1D4ED8] hover:bg-blue-50 rounded-md cursor-pointer"
                                >
                                  <Clock className="w-3.5 h-3.5" />
                                </button>
                              )}
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => void onUpdateStatus(item.id, 'completada')}
                                title="Marcar completada"
                                aria-label="Marcar completada"
                                className="p-1.5 text-emerald-700 hover:bg-emerald-50 rounded-md cursor-pointer"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => openEditModal(item)}
                                title="Editar obligación"
                                aria-label="Editar obligación"
                                className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-md cursor-pointer"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                            </>
                          )}
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void onDelete(item.id)}
                            title="Eliminar obligación"
                            aria-label="Eliminar obligación"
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

      {modalOpen && (
        <div className="fixed inset-0 z-50 glass-backdrop flex items-center justify-center p-4">
          <div className="glass-modal rounded-2xl w-full max-w-md">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="font-display text-base font-semibold text-slate-900">
                {editing ? 'Editar obligación fiscal' : 'Nueva obligación fiscal'}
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
                  Título de la obligación o cierre
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={BLUEPRINT_RULES.obligationTitleMax}
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="Ej. Presentación de declaración mensual de IVA"
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-[#1D4ED8]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Fecha límite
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
                    Prioridad
                  </label>
                  <select
                    value={form.priority}
                    onChange={(e) =>
                      setForm({ ...form, priority: e.target.value as ObligationPriority })
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-[#1D4ED8]"
                  >
                    {PRIORITIES.map((p) => (
                      <option key={p} value={p}>
                        {OBLIGATION_PRIORITY_LABELS[p]}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Área</label>
                <select
                  value={form.category}
                  onChange={(e) =>
                    setForm({ ...form, category: e.target.value as ObligationCategory })
                  }
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-[#1D4ED8]"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {OBLIGATION_CATEGORY_LABELS[c]}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Notas de cumplimiento (opcional)
                </label>
                <textarea
                  rows={2}
                  maxLength={BLUEPRINT_RULES.obligationNotesMax}
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  placeholder="Documentos requeridos, portal fiscal o responsable..."
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-[#1D4ED8]"
                />
              </div>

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
                  {busy ? 'Guardando...' : editing ? 'Guardar cambios' : 'Programar obligación'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
