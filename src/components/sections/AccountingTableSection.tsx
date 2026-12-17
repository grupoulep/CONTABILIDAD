import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Calendar,
  Check,
  Download,
  Printer,
  RotateCcw,
  Search,
  Table2,
  X,
} from 'lucide-react';
import {
  BLUEPRINT_RULES,
  DEFAULT_ENTITY,
  downloadCsv,
  formatCurrency,
  formatDateShort,
  todayIsoDate,
  type Account,
  type CurrencyCode,
  type Transaction,
  type TransactionType,
  type WorkspaceProfile,
} from '../../types/accounting';
import type { TransactionInput } from '../../hooks/useAccountingWorkspace';

type PeriodMode = 'todos' | 'dia' | 'mes' | 'anio' | 'rango';
type EditFocusField = 'concepto' | 'debito' | 'credito';

interface AccountingTableSectionProps {
  profile: WorkspaceProfile | null;
  currency: CurrencyCode;
  accounts: Account[];
  transactions: Transaction[];
  busy: boolean;
  onUpdate: (id: string, input: TransactionInput) => Promise<void>;
  onNavigateToLedger: () => void;
}

const MONTH_NAMES = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
];

function currentYearMonth(): string {
  const today = todayIsoDate();
  return today.slice(0, 7);
}

function currentYearStr(): string {
  return todayIsoDate().slice(0, 4);
}

function firstDayOfCurrentMonth(): string {
  return `${currentYearMonth()}-01`;
}

export function AccountingTableSection({
  profile,
  currency,
  accounts,
  transactions,
  busy,
  onUpdate,
  onNavigateToLedger,
}: AccountingTableSectionProps) {
  const [periodMode, setPeriodMode] = useState<PeriodMode>('todos');
  const [selectedDay, setSelectedDay] = useState<string>(todayIsoDate());
  const [selectedMonth, setSelectedMonth] = useState<string>(currentYearMonth());
  const [selectedYear, setSelectedYear] = useState<string>(currentYearStr());
  const [rangeStart, setRangeStart] = useState<string>(firstDayOfCurrentMonth());
  const [rangeEnd, setRangeEnd] = useState<string>(todayIsoDate());
  const [searchTerm, setSearchTerm] = useState<string>('');

  // Inline double-click edit state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDate, setEditDate] = useState<string>('');
  const [editDescription, setEditDescription] = useState<string>('');
  const [editDebit, setEditDebit] = useState<string>('');
  const [editCredit, setEditCredit] = useState<string>('');
  const [editType, setEditType] = useState<TransactionType>('ingreso');
  const [editError, setEditError] = useState<string | null>(null);
  const [pendingFocus, setPendingFocus] = useState<EditFocusField | null>(null);

  const conceptoInputRef = useRef<HTMLInputElement | null>(null);
  const debitoInputRef = useRef<HTMLInputElement | null>(null);
  const creditoInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!editingId || !pendingFocus) return;
    const target =
      pendingFocus === 'debito'
        ? debitoInputRef.current
        : pendingFocus === 'credito'
        ? creditoInputRef.current
        : conceptoInputRef.current;
    if (target) {
      target.focus();
      target.select();
    }
    setPendingFocus(null);
  }, [editingId, pendingFocus]);

  const availableYears = useMemo(() => {
    const yearSet = new Set<string>([currentYearStr()]);
    for (const tx of transactions) {
      if (tx.date && tx.date.length >= 4) {
        yearSet.add(tx.date.slice(0, 4));
      }
    }
    return Array.from(yearSet).sort((a, b) => b.localeCompare(a));
  }, [transactions]);

  const filteredTransactions = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    const sorted = [...transactions].sort((a, b) => b.date.localeCompare(a.date));

    return sorted.filter((tx) => {
      if (periodMode === 'dia' && selectedDay) {
        if (tx.date !== selectedDay) return false;
      } else if (periodMode === 'mes' && selectedMonth) {
        if (!tx.date.startsWith(selectedMonth)) return false;
      } else if (periodMode === 'anio' && selectedYear) {
        if (!tx.date.startsWith(selectedYear)) return false;
      } else if (periodMode === 'rango') {
        const start = rangeStart && rangeEnd && rangeStart > rangeEnd ? rangeEnd : rangeStart;
        const end = rangeStart && rangeEnd && rangeStart > rangeEnd ? rangeStart : rangeEnd;
        if (start && tx.date < start) return false;
        if (end && tx.date > end) return false;
      }

      if (!q) return true;
      return (
        tx.description.toLowerCase().includes(q) ||
        tx.accountName.toLowerCase().includes(q) ||
        tx.category.toLowerCase().includes(q) ||
        tx.reference.toLowerCase().includes(q) ||
        tx.contactName.toLowerCase().includes(q)
      );
    });
  }, [
    transactions,
    periodMode,
    selectedDay,
    selectedMonth,
    selectedYear,
    rangeStart,
    rangeEnd,
    searchTerm,
  ]);

  const totals = useMemo(() => {
    const valid = filteredTransactions.filter((t) => t.status !== 'anulado');
    const debito = valid
      .filter((t) => t.type === 'ingreso')
      .reduce((sum, t) => sum + t.amount, 0);
    const credito = valid
      .filter((t) => t.type === 'gasto')
      .reduce((sum, t) => sum + t.amount, 0);
    return {
      debito,
      credito,
      neto: debito - credito,
      validCount: valid.length,
    };
  }, [filteredTransactions]);

  const periodDescription = useMemo(() => {
    if (periodMode === 'todos') return 'Todos los registros';
    if (periodMode === 'dia') return selectedDay ? `Día ${formatDateShort(selectedDay)}` : 'Por día';
    if (periodMode === 'mes' && selectedMonth) {
      const [y, m] = selectedMonth.split('-').map(Number);
      const monthName = MONTH_NAMES[(m || 1) - 1] ?? selectedMonth;
      return `${monthName} ${y}`;
    }
    if (periodMode === 'anio') return `Año ${selectedYear}`;
    if (periodMode === 'rango') {
      const start = rangeStart && rangeEnd && rangeStart > rangeEnd ? rangeEnd : rangeStart;
      const end = rangeStart && rangeEnd && rangeStart > rangeEnd ? rangeStart : rangeEnd;
      if (start && end) return `Del ${formatDateShort(start)} al ${formatDateShort(end)}`;
      if (start) return `Desde ${formatDateShort(start)}`;
      if (end) return `Hasta ${formatDateShort(end)}`;
      return 'Rango de fechas';
    }
    return 'Todos los registros';
  }, [periodMode, selectedDay, selectedMonth, selectedYear, rangeStart, rangeEnd]);

  const startInlineEdit = (tx: Transaction, focusField: EditFocusField) => {
    setEditingId(tx.id);
    setEditDate(tx.date);
    setEditDescription(tx.description);
    setEditType(tx.type);
    setEditDebit(tx.type === 'ingreso' ? String(tx.amount) : '');
    setEditCredit(tx.type === 'gasto' ? String(tx.amount) : '');
    setEditError(null);
    setPendingFocus(focusField);
  };

  const cancelInlineEdit = () => {
    setEditingId(null);
    setEditError(null);
    setPendingFocus(null);
  };

  const handleDebitChange = (value: string) => {
    setEditDebit(value);
    const parsed = Number(value);
    if (value.trim() !== '' && Number.isFinite(parsed) && parsed > 0) {
      setEditType('ingreso');
      setEditCredit('');
    }
  };

  const handleCreditChange = (value: string) => {
    setEditCredit(value);
    const parsed = Number(value);
    if (value.trim() !== '' && Number.isFinite(parsed) && parsed > 0) {
      setEditType('gasto');
      setEditDebit('');
    }
  };

  const saveInlineEdit = async (tx: Transaction) => {
    setEditError(null);
    const cleanDescription = editDescription.trim();
    if (cleanDescription.length < 2) {
      setEditError('El concepto debe tener al menos 2 caracteres.');
      return;
    }
    if (!BLUEPRINT_RULES.datePattern.test(editDate)) {
      setEditError('Ingresa una fecha válida.');
      return;
    }

    const debitVal = Number(editDebit);
    const creditVal = Number(editCredit);
    let nextType: TransactionType = editType;
    let nextAmount = 0;

    if (editDebit.trim() !== '' && Number.isFinite(debitVal) && debitVal > 0) {
      nextType = 'ingreso';
      nextAmount = debitVal;
    } else if (editCredit.trim() !== '' && Number.isFinite(creditVal) && creditVal > 0) {
      nextType = 'gasto';
      nextAmount = creditVal;
    } else {
      setEditError('Ingresa un valor mayor a 0 en Débito o en Crédito.');
      return;
    }

    const resolvedAccountId = accounts.some((a) => a.id === tx.accountId)
      ? tx.accountId
      : accounts[0]?.id ?? tx.accountId;

    if (!resolvedAccountId) {
      setEditError('No hay una cuenta contable asociada disponible para actualizar.');
      return;
    }

    try {
      await onUpdate(tx.id, {
        date: editDate,
        type: nextType,
        description: cleanDescription,
        category: tx.category,
        accountId: resolvedAccountId,
        contactId: tx.contactId,
        amount: nextAmount,
        taxAmount: tx.taxAmount,
        reference: tx.reference,
        status: tx.status,
      });
      setEditingId(null);
      setEditError(null);
    } catch (error) {
      setEditError(
        error instanceof Error ? error.message : 'No se pudo actualizar el movimiento.'
      );
    }
  };

  const handleEditKeyDown = (e: React.KeyboardEvent, tx: Transaction) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      void saveInlineEdit(tx);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      cancelInlineEdit();
    }
  };

  const handleDownloadCsv = () => {
    const periodSlug =
      periodMode === 'dia'
        ? `dia-${selectedDay}`
        : periodMode === 'mes'
        ? `mes-${selectedMonth}`
        : periodMode === 'anio'
        ? `anio-${selectedYear}`
        : periodMode === 'rango'
        ? `rango-${rangeStart || 'inicio'}-a-${rangeEnd || 'fin'}`
        : 'todos';

    const rows: (string | number)[][] = filteredTransactions.map((tx) => [
      tx.date,
      tx.status === 'anulado' ? `${tx.description} (Anulado)` : tx.description,
      tx.type === 'ingreso' ? tx.amount.toFixed(2) : '',
      tx.type === 'gasto' ? tx.amount.toFixed(2) : '',
    ]);

    rows.push(['TOTALES', periodDescription, totals.debito.toFixed(2), totals.credito.toFixed(2)]);
    rows.push([
      'SALDO NETO',
      `${totals.validCount} movimientos vigentes`,
      totals.neto >= 0 ? totals.neto.toFixed(2) : '',
      totals.neto < 0 ? Math.abs(totals.neto).toFixed(2) : '',
    ]);

    downloadCsv(
      `balanza-ulep-cuadro-contable-${periodSlug}.csv`,
      ['Fecha', 'Concepto', 'Débito (Ingresa)', 'Crédito (Sale)'],
      rows
    );
  };

  const handleResetFilters = () => {
    setPeriodMode('todos');
    setSearchTerm('');
  };

  return (
    <div className="space-y-6">
      {/* Print-only Formal Header */}
      <div className="hidden print:block pb-4 border-b border-slate-300">
        <div className="flex items-baseline justify-between">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900">
              {profile?.companyName || DEFAULT_ENTITY.companyName}
            </h2>
            <p className="text-xs text-slate-600">
              NIT {profile?.taxId || DEFAULT_ENTITY.taxId} · Cuadro Contable
            </p>
          </div>
          <div className="text-right text-xs text-slate-600">
            <p className="font-medium text-slate-900">{periodDescription}</p>
            <p>Generado: {formatDateShort(todayIsoDate())}</p>
          </div>
        </div>
      </div>

      {/* Summary Strip */}
      <section className="glass-card rounded-2xl grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
        <div className="p-5">
          <p className="text-xs font-medium text-slate-500">Total Débito (Ingresa)</p>
          <p className="font-mono text-xl font-semibold text-emerald-700 tabular-nums mt-1">
            {formatCurrency(totals.debito, currency)}
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs font-medium text-slate-500">Total Crédito (Sale)</p>
          <p className="font-mono text-xl font-semibold text-slate-900 tabular-nums mt-1">
            {formatCurrency(totals.credito, currency)}
          </p>
        </div>
        <div className="p-5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-medium text-slate-500">Saldo neto</p>
            <span className="text-[11px] text-slate-400 font-mono tabular-nums">
              {totals.validCount} {totals.validCount === 1 ? 'registro' : 'registros'}
            </span>
          </div>
          <p
            className={`font-mono text-xl font-semibold tabular-nums mt-1 ${
              totals.neto >= 0 ? 'text-[#1D4ED8]' : 'text-red-700'
            }`}
          >
            {formatCurrency(totals.neto, currency)}
          </p>
        </div>
      </section>

      {/* Filters, Actions & 3-Column Accounting Table */}
      <section className="glass-card rounded-2xl overflow-hidden">
        {/* Toolbar */}
        <div className="p-4 sm:px-6 border-b border-slate-200 space-y-3 no-print">
          <div className="flex flex-wrap items-center justify-between gap-3">
            {/* Period Mode Selector */}
            <div className="inline-flex flex-wrap items-center p-1 bg-slate-100 rounded-xl gap-0.5">
              {(
                [
                  { id: 'todos', label: 'Todos' },
                  { id: 'dia', label: 'Día' },
                  { id: 'mes', label: 'Mes' },
                  { id: 'anio', label: 'Año' },
                  { id: 'rango', label: 'De fecha a fecha' },
                ] as { id: PeriodMode; label: string }[]
              ).map((mode) => (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => setPeriodMode(mode.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                    periodMode === mode.id
                      ? 'bg-[#1D4ED8] text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {mode.label}
                </button>
              ))}
            </div>

            {/* Download / Print Controls */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleDownloadCsv}
                disabled={filteredTransactions.length === 0}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-xl transition-colors disabled:opacity-45 cursor-pointer whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                Descargar CSV
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                disabled={filteredTransactions.length === 0}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-xl transition-colors disabled:opacity-45 cursor-pointer whitespace-nowrap"
              >
                <Printer className="w-3.5 h-3.5" />
                Imprimir / PDF
              </button>
            </div>
          </div>

          {/* Date Input(s) + Search Row */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              {periodMode === 'dia' && (
                <label className="inline-flex items-center gap-2 text-xs text-slate-600">
                  <Calendar className="w-3.5 h-3.5 text-slate-400" />
                  <span>Fecha:</span>
                  <input
                    type="date"
                    value={selectedDay}
                    onChange={(e) => setSelectedDay(e.target.value)}
                    className="px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:border-[#1D4ED8] focus:bg-white"
                  />
                </label>
              )}

              {periodMode === 'mes' && (
                <label className="inline-flex items-center gap-2 text-xs text-slate-600">
                  <Calendar className="w-3.5 h-3.5 text-slate-400" />
                  <span>Mes:</span>
                  <input
                    type="month"
                    value={selectedMonth}
                    onChange={(e) => setSelectedMonth(e.target.value)}
                    className="px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:border-[#1D4ED8] focus:bg-white"
                  />
                </label>
              )}

              {periodMode === 'anio' && (
                <label className="inline-flex items-center gap-2 text-xs text-slate-600">
                  <Calendar className="w-3.5 h-3.5 text-slate-400" />
                  <span>Año:</span>
                  <select
                    value={selectedYear}
                    onChange={(e) => setSelectedYear(e.target.value)}
                    className="px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:border-[#1D4ED8] focus:bg-white"
                  >
                    {availableYears.map((yr) => (
                      <option key={yr} value={yr}>
                        {yr}
                      </option>
                    ))}
                  </select>
                </label>
              )}

              {periodMode === 'rango' && (
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
                  <Calendar className="w-3.5 h-3.5 text-slate-400" />
                  <label className="inline-flex items-center gap-1.5">
                    <span>Desde:</span>
                    <input
                      type="date"
                      value={rangeStart}
                      onChange={(e) => setRangeStart(e.target.value)}
                      className="px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:border-[#1D4ED8] focus:bg-white"
                    />
                  </label>
                  <label className="inline-flex items-center gap-1.5">
                    <span>Hasta:</span>
                    <input
                      type="date"
                      value={rangeEnd}
                      onChange={(e) => setRangeEnd(e.target.value)}
                      className="px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:border-[#1D4ED8] focus:bg-white"
                    />
                  </label>
                </div>
              )}

              <div className="relative min-w-[220px] sm:w-72">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Buscar concepto o cuenta..."
                  className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:border-[#1D4ED8] focus:bg-white"
                />
              </div>

              {(periodMode !== 'todos' || searchTerm.trim() !== '') && (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs text-slate-500 hover:text-slate-900 rounded-xl hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Limpiar
                </button>
              )}
            </div>

            <p className="text-[11px] text-slate-500">
              Doble clic en cualquier registro para editar directamente
            </p>
          </div>
        </div>

        {/* 3-Column Table */}
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="bg-slate-50/90 border-b border-slate-200">
                <th className="py-3.5 px-5 sm:px-6 text-xs font-semibold uppercase tracking-wide text-slate-600 w-[56%]">
                  Concepto
                </th>
                <th className="py-3.5 px-5 sm:px-6 text-xs font-semibold uppercase tracking-wide text-emerald-700 text-right w-[22%] border-l border-slate-200/70">
                  Débito (Ingresa)
                </th>
                <th className="py-3.5 px-5 sm:px-6 text-xs font-semibold uppercase tracking-wide text-slate-700 text-right w-[22%] border-l border-slate-200/70">
                  Crédito (Sale)
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/80">
              {filteredTransactions.length === 0 ? (
                <tr>
                  <td colSpan={3} className="py-14 px-6 text-center">
                    <Table2 className="w-8 h-8 text-slate-300 mx-auto mb-2.5" />
                    <p className="text-sm font-medium text-slate-700">
                      {transactions.length === 0
                        ? 'Aún no hay movimientos contables registrados'
                        : 'No se encontraron movimientos para el periodo seleccionado'}
                    </p>
                    <p className="text-xs text-slate-500 mt-1">
                      {transactions.length === 0
                        ? 'Los registros que agregues en el Libro Diario se reflejarán automáticamente aquí.'
                        : 'Prueba con otra fecha, mes, año o rango.'}
                    </p>
                    <div className="mt-4 flex items-center justify-center gap-2 no-print">
                      {transactions.length === 0 ? (
                        <button
                          type="button"
                          onClick={onNavigateToLedger}
                          className="px-3.5 py-2 text-xs font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-xl transition-colors cursor-pointer"
                        >
                          Ir a Libro Diario
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={handleResetFilters}
                          className="px-3.5 py-2 text-xs font-medium text-[#1D4ED8] bg-blue-50 hover:bg-blue-100 rounded-xl transition-colors cursor-pointer"
                        >
                          Ver todos los registros
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ) : (
                filteredTransactions.map((tx) => {
                  const isEditing = editingId === tx.id;
                  const isAnnulled = tx.status === 'anulado';

                  if (isEditing) {
                    return (
                      <tr key={tx.id} className="bg-blue-50/45">
                        {/* Concepto Edit Cell */}
                        <td className="py-3 px-5 sm:px-6 align-top">
                          <div className="space-y-2">
                            <input
                              ref={conceptoInputRef}
                              type="text"
                              value={editDescription}
                              maxLength={BLUEPRINT_RULES.descriptionMax}
                              onChange={(e) => setEditDescription(e.target.value)}
                              onKeyDown={(e) => handleEditKeyDown(e, tx)}
                              placeholder="Concepto del movimiento"
                              className="w-full px-3 py-1.5 text-sm bg-white border border-[#1D4ED8] rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-200"
                            />
                            <div className="flex flex-wrap items-center gap-2">
                              <input
                                type="date"
                                value={editDate}
                                onChange={(e) => setEditDate(e.target.value)}
                                onKeyDown={(e) => handleEditKeyDown(e, tx)}
                                className="px-2.5 py-1 text-xs bg-white border border-slate-300 rounded-lg text-slate-700 focus:outline-none focus:border-[#1D4ED8]"
                              />
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => void saveInlineEdit(tx)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg transition-colors disabled:opacity-50 cursor-pointer"
                              >
                                <Check className="w-3.5 h-3.5" />
                                Guardar
                              </button>
                              <button
                                type="button"
                                disabled={busy}
                                onClick={cancelInlineEdit}
                                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-600 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer"
                              >
                                <X className="w-3.5 h-3.5" />
                                Cancelar
                              </button>
                            </div>
                            {editError && (
                              <p className="text-xs text-red-600 font-medium">{editError}</p>
                            )}
                          </div>
                        </td>

                        {/* Débito Edit Cell */}
                        <td className="py-3 px-5 sm:px-6 align-top border-l border-slate-200/70">
                          <input
                            ref={debitoInputRef}
                            type="number"
                            min="0"
                            step="0.01"
                            value={editDebit}
                            onChange={(e) => handleDebitChange(e.target.value)}
                            onKeyDown={(e) => handleEditKeyDown(e, tx)}
                            placeholder="0"
                            aria-label="Débito (Ingresa)"
                            className="w-full px-3 py-1.5 text-sm font-mono tabular-nums text-right bg-white border border-emerald-400 rounded-xl text-emerald-800 focus:outline-none focus:ring-2 focus:ring-emerald-200"
                          />
                        </td>

                        {/* Crédito Edit Cell */}
                        <td className="py-3 px-5 sm:px-6 align-top border-l border-slate-200/70">
                          <input
                            ref={creditoInputRef}
                            type="number"
                            min="0"
                            step="0.01"
                            value={editCredit}
                            onChange={(e) => handleCreditChange(e.target.value)}
                            onKeyDown={(e) => handleEditKeyDown(e, tx)}
                            placeholder="0"
                            aria-label="Crédito (Sale)"
                            className="w-full px-3 py-1.5 text-sm font-mono tabular-nums text-right bg-white border border-slate-400 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-200"
                          />
                        </td>
                      </tr>
                    );
                  }

                  return (
                    <tr
                      key={tx.id}
                      onDoubleClick={() => startInlineEdit(tx, 'concepto')}
                      title="Doble clic para editar este movimiento"
                      className={`group transition-colors hover:bg-blue-50/35 cursor-pointer select-none ${
                        isAnnulled ? 'opacity-50' : ''
                      }`}
                    >
                      <td
                        className="py-3.5 px-5 sm:px-6"
                        onDoubleClick={(e) => {
                          e.stopPropagation();
                          startInlineEdit(tx, 'concepto');
                        }}
                      >
                        <p
                          className={`text-sm font-medium text-slate-900 ${
                            isAnnulled ? 'line-through' : ''
                          }`}
                        >
                          {tx.description}
                        </p>
                        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 mt-0.5 text-[11px] text-slate-500">
                          <span className="font-mono tabular-nums">
                            {formatDateShort(tx.date)}
                          </span>
                          {tx.accountName && (
                            <>
                              <span className="text-slate-300">·</span>
                              <span className="truncate max-w-[260px]">{tx.accountName}</span>
                            </>
                          )}
                          {tx.reference && (
                            <>
                              <span className="text-slate-300">·</span>
                              <span className="font-mono">Ref. {tx.reference}</span>
                            </>
                          )}
                          {isAnnulled && (
                            <>
                              <span className="text-slate-300">·</span>
                              <span className="text-red-600 font-medium">Anulado</span>
                            </>
                          )}
                        </div>
                      </td>

                      <td
                        className="py-3.5 px-5 sm:px-6 text-right font-mono text-sm tabular-nums border-l border-slate-200/70 whitespace-nowrap"
                        onDoubleClick={(e) => {
                          e.stopPropagation();
                          startInlineEdit(tx, 'debito');
                        }}
                      >
                        {tx.type === 'ingreso' ? (
                          <span
                            className={`font-medium ${
                              isAnnulled ? 'text-slate-400 line-through' : 'text-emerald-700'
                            }`}
                          >
                            {formatCurrency(tx.amount, currency)}
                          </span>
                        ) : (
                          <span className="text-slate-300">—</span>
                        )}
                      </td>

                      <td
                        className="py-3.5 px-5 sm:px-6 text-right font-mono text-sm tabular-nums border-l border-slate-200/70 whitespace-nowrap"
                        onDoubleClick={(e) => {
                          e.stopPropagation();
                          startInlineEdit(tx, 'credito');
                        }}
                      >
                        {tx.type === 'gasto' ? (
                          <span
                            className={`font-medium ${
                              isAnnulled ? 'text-slate-400 line-through' : 'text-slate-900'
                            }`}
                          >
                            {formatCurrency(tx.amount, currency)}
                          </span>
                        ) : (
                          <span className="text-slate-300">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>

            {filteredTransactions.length > 0 && (
              <tfoot>
                <tr className="bg-slate-50/95 border-t-2 border-slate-200">
                  <td className="py-3.5 px-5 sm:px-6">
                    <span className="text-xs font-semibold uppercase tracking-wide text-slate-700">
                      Totales ({periodDescription})
                    </span>
                  </td>
                  <td className="py-3.5 px-5 sm:px-6 text-right font-mono text-sm font-semibold tabular-nums text-emerald-700 border-l border-slate-200/70 whitespace-nowrap">
                    {formatCurrency(totals.debito, currency)}
                  </td>
                  <td className="py-3.5 px-5 sm:px-6 text-right font-mono text-sm font-semibold tabular-nums text-slate-900 border-l border-slate-200/70 whitespace-nowrap">
                    {formatCurrency(totals.credito, currency)}
                  </td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </section>
    </div>
  );
}
