import { useMemo, useState } from 'react';
import { Download, Printer } from 'lucide-react';
import {
  DEFAULT_ENTITY,
  downloadCsv,
  formatCurrency,
  todayIsoDate,
  type Account,
  type CurrencyCode,
  type Invoice,
  type Transaction,
  type WorkspaceProfile,
} from '../../types/accounting';

interface ReportsSectionProps {
  profile: WorkspaceProfile | null;
  accounts: Account[];
  transactions: Transaction[];
  invoices: Invoice[];
}

type ReportTab = 'resultados' | 'balance' | 'impuestos';
type PeriodFilter = 'mes' | 'trimestre' | 'anio' | 'todo';

export function ReportsSection({
  profile,
  accounts,
  transactions,
  invoices,
}: ReportsSectionProps) {
  const currency: CurrencyCode = profile?.currency ?? DEFAULT_ENTITY.currency;
  const [reportTab, setReportTab] = useState<ReportTab>('resultados');
  const [period, setPeriod] = useState<PeriodFilter>('todo');

  const filteredTransactions = useMemo(() => {
    const valid = transactions.filter((t) => t.status !== 'anulado');
    if (period === 'todo') return valid;

    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth() + 1;

    return valid.filter((tx) => {
      const [y, m] = tx.date.split('-').map(Number);
      if (period === 'anio') return y === currentYear;
      if (period === 'mes') return y === currentYear && m === currentMonth;
      if (period === 'trimestre') {
        const currentQ = Math.floor((currentMonth - 1) / 3);
        const txQ = Math.floor((m - 1) / 3);
        return y === currentYear && txQ === currentQ;
      }
      return true;
    });
  }, [transactions, period]);

  const pnl = useMemo(() => {
    const incomeMap = new Map<string, number>();
    const expenseMap = new Map<string, number>();
    let totalIncome = 0;
    let totalExpense = 0;

    for (const tx of filteredTransactions) {
      if (tx.type === 'ingreso') {
        incomeMap.set(tx.category, (incomeMap.get(tx.category) ?? 0) + tx.amount);
        totalIncome += tx.amount;
      } else {
        expenseMap.set(tx.category, (expenseMap.get(tx.category) ?? 0) + tx.amount);
        totalExpense += tx.amount;
      }
    }

    const netIncome = totalIncome - totalExpense;
    const margin = totalIncome > 0 ? (netIncome / totalIncome) * 100 : 0;
    return {
      incomeRows: Array.from(incomeMap.entries()).sort((a, b) => b[1] - a[1]),
      expenseRows: Array.from(expenseMap.entries()).sort((a, b) => b[1] - a[1]),
      totalIncome,
      totalExpense,
      netIncome,
      margin,
    };
  }, [filteredTransactions]);

  const balance = useMemo(() => {
    const activeTx = transactions.filter((t) => t.status !== 'anulado');
    const cumulativeNet = activeTx.reduce(
      (sum, t) => sum + (t.type === 'ingreso' ? t.amount : -t.amount),
      0
    );

    const activosOpening = accounts
      .filter((a) => a.type === 'activo')
      .reduce((s, a) => s + a.openingBalance, 0);
    const pasivosOpening = accounts
      .filter((a) => a.type === 'pasivo')
      .reduce((s, a) => s + a.openingBalance, 0);
    const patrimonioOpening = accounts
      .filter((a) => a.type === 'patrimonio')
      .reduce((s, a) => s + a.openingBalance, 0);

    const receivables = invoices
      .filter((i) => i.status === 'enviada' || i.status === 'vencida')
      .reduce((s, i) => s + i.total, 0);

    const efectivoBancos = activosOpening + cumulativeNet;
    const totalActivos = efectivoBancos + receivables;
    const totalPasivos = pasivosOpening;
    const totalPatrimonio = patrimonioOpening + (totalActivos - totalPasivos - patrimonioOpening);

    return {
      efectivoBancos,
      receivables,
      totalActivos,
      totalPasivos,
      patrimonioBase: patrimonioOpening,
      resultadoEjercicio: cumulativeNet,
      totalPatrimonio,
    };
  }, [accounts, transactions, invoices]);

  const taxSummary = useMemo(() => {
    const ivaTrasladado = filteredTransactions
      .filter((t) => t.type === 'ingreso')
      .reduce((s, t) => s + t.taxAmount, 0);
    const ivaAcreditable = filteredTransactions
      .filter((t) => t.type === 'gasto')
      .reduce((s, t) => s + t.taxAmount, 0);
    const ivaFacturadoPendiente = invoices
      .filter((i) => i.status === 'enviada' || i.status === 'vencida')
      .reduce((s, i) => s + i.taxAmount, 0);

    return {
      ivaTrasladado,
      ivaAcreditable,
      ivaNeto: ivaTrasladado - ivaAcreditable,
      ivaFacturadoPendiente,
    };
  }, [filteredTransactions, invoices]);

  const handleExportCsv = () => {
    if (reportTab === 'resultados') {
      downloadCsv(
        `balanza-ulep-estado-resultados-${todayIsoDate()}.csv`,
        ['Sección', 'Categoría', 'Importe'],
        [
          ...pnl.incomeRows.map(([cat, amt]) => ['Ingreso', cat, amt.toFixed(2)]),
          ['Total', 'Total Ingresos', pnl.totalIncome.toFixed(2)],
          ...pnl.expenseRows.map(([cat, amt]) => ['Gasto', cat, amt.toFixed(2)]),
          ['Total', 'Total Gastos', pnl.totalExpense.toFixed(2)],
          ['Resultado', 'Utilidad Neta', pnl.netIncome.toFixed(2)],
        ]
      );
    } else if (reportTab === 'balance') {
      downloadCsv(
        `balanza-ulep-balance-general-${todayIsoDate()}.csv`,
        ['Rubro', 'Concepto', 'Saldo'],
        [
          ['Activo', 'Efectivo y Bancos', balance.efectivoBancos.toFixed(2)],
          ['Activo', 'Cuentas por Cobrar', balance.receivables.toFixed(2)],
          ['Activo', 'Total Activos', balance.totalActivos.toFixed(2)],
          ['Pasivo', 'Pasivos Registrados', balance.totalPasivos.toFixed(2)],
          ['Patrimonio', 'Patrimonio y Resultado', balance.totalPatrimonio.toFixed(2)],
        ]
      );
    } else {
      downloadCsv(
        `balanza-ulep-resumen-iva-${todayIsoDate()}.csv`,
        ['Concepto Fiscal', 'Importe'],
        [
          ['IVA Trasladado (Ingresos)', taxSummary.ivaTrasladado.toFixed(2)],
          ['IVA Acreditable (Gastos)', taxSummary.ivaAcreditable.toFixed(2)],
          ['Saldo Neto de IVA', taxSummary.ivaNeto.toFixed(2)],
          ['IVA en Facturas por Cobrar', taxSummary.ivaFacturadoPendiente.toFixed(2)],
        ]
      );
    }
  };

  return (
    <div className="space-y-6">
      {/* Controls Bar */}
      <section className="glass-card rounded-2xl p-4 sm:px-6 flex flex-wrap items-center justify-between gap-3 no-print">
        <div className="inline-flex flex-wrap items-center p-1 bg-slate-100 rounded-xl">
          {[
            { id: 'resultados' as const, label: 'Estado de Resultados' },
            { id: 'balance' as const, label: 'Balance General' },
            { id: 'impuestos' as const, label: 'Resumen de IVA' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setReportTab(tab.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                reportTab === tab.id
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {reportTab !== 'balance' && (
            <select
              aria-label="Seleccionar periodo"
              value={period}
              onChange={(e) => setPeriod(e.target.value as PeriodFilter)}
              className="px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-xl"
            >
              <option value="todo">Todo el histórico</option>
              <option value="anio">Año en curso</option>
              <option value="trimestre">Trimestre actual</option>
              <option value="mes">Mes actual</option>
            </select>
          )}
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl whitespace-nowrap cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Exportar CSV
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-xl whitespace-nowrap cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            Imprimir
          </button>
        </div>
      </section>

      {/* Report Sheet */}
      <section className="glass-card rounded-2xl p-6 sm:p-10">
        <div className="pb-6 mb-6 border-b border-slate-200 flex flex-wrap items-baseline justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-slate-500">
              {profile?.companyName || DEFAULT_ENTITY.companyName} · NIT{' '}
              {profile?.taxId || DEFAULT_ENTITY.taxId}
            </p>
            <h2 className="font-display text-xl font-semibold text-slate-900 mt-1">
              {reportTab === 'resultados'
                ? 'Estado de Resultados'
                : reportTab === 'balance'
                ? 'Balance General Simplificado'
                : 'Determinación de IVA'}
            </h2>
          </div>
          <p className="font-mono text-xs text-slate-500 tabular-nums">
            Moneda: {currency} · Corte: {todayIsoDate()}
          </p>
        </div>

        {reportTab === 'resultados' && (
          <div className="space-y-8 max-w-3xl">
            <div>
              <h3 className="text-xs font-semibold text-slate-500 pb-2 border-b border-slate-200">
                Ingresos operativos
              </h3>
              {pnl.incomeRows.length === 0 ? (
                <p className="py-4 text-xs text-slate-400">Sin ingresos en el periodo seleccionado.</p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {pnl.incomeRows.map(([cat, amt]) => (
                    <div key={cat} className="py-2.5 flex justify-between text-sm">
                      <span className="text-slate-700">{cat}</span>
                      <span className="font-mono tabular-nums text-slate-900">
                        {formatCurrency(amt, currency)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
              <div className="pt-3 border-t border-slate-200 flex justify-between text-sm font-semibold text-slate-900">
                <span>Total ingresos</span>
                <span className="font-mono tabular-nums text-emerald-700">
                  {formatCurrency(pnl.totalIncome, currency)}
                </span>
              </div>
            </div>

            <div>
              <h3 className="text-xs font-semibold text-slate-500 pb-2 border-b border-slate-200">
                Gastos operativos
              </h3>
              {pnl.expenseRows.length === 0 ? (
                <p className="py-4 text-xs text-slate-400">Sin gastos en el periodo seleccionado.</p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {pnl.expenseRows.map(([cat, amt]) => (
                    <div key={cat} className="py-2.5 flex justify-between text-sm">
                      <span className="text-slate-700">{cat}</span>
                      <span className="font-mono tabular-nums text-slate-900">
                        {formatCurrency(amt, currency)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
              <div className="pt-3 border-t border-slate-200 flex justify-between text-sm font-semibold text-slate-900">
                <span>Total gastos</span>
                <span className="font-mono tabular-nums">
                  {formatCurrency(pnl.totalExpense, currency)}
                </span>
              </div>
            </div>

            <div className="pt-4 border-t-2 border-slate-900 flex items-baseline justify-between">
              <div>
                <p className="font-display text-base font-semibold text-slate-900">
                  Utilidad neta del periodo
                </p>
                <p className="text-xs text-slate-500 tabular-nums">
                  Margen neto: {pnl.margin.toFixed(1)}%
                </p>
              </div>
              <p
                className={`font-mono text-2xl font-semibold tabular-nums ${
                  pnl.netIncome >= 0 ? 'text-emerald-700' : 'text-red-700'
                }`}
              >
                {formatCurrency(pnl.netIncome, currency)}
              </p>
            </div>
          </div>
        )}

        {reportTab === 'balance' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 max-w-4xl">
            <div className="space-y-4">
              <h3 className="text-xs font-semibold text-slate-500 pb-2 border-b border-slate-200">
                Activos
              </h3>
              <div className="divide-y divide-slate-100 text-sm">
                <div className="py-2.5 flex justify-between">
                  <span className="text-slate-700">Efectivo y bancos</span>
                  <span className="font-mono tabular-nums text-slate-900">
                    {formatCurrency(balance.efectivoBancos, currency)}
                  </span>
                </div>
                <div className="py-2.5 flex justify-between">
                  <span className="text-slate-700">Cuentas por cobrar (facturas)</span>
                  <span className="font-mono tabular-nums text-slate-900">
                    {formatCurrency(balance.receivables, currency)}
                  </span>
                </div>
              </div>
              <div className="pt-3 border-t-2 border-slate-900 flex justify-between text-sm font-semibold text-slate-900">
                <span>Total activos</span>
                <span className="font-mono tabular-nums">
                  {formatCurrency(balance.totalActivos, currency)}
                </span>
              </div>
            </div>

            <div className="space-y-6">
              <div>
                <h3 className="text-xs font-semibold text-slate-500 pb-2 border-b border-slate-200">
                  Pasivos
                </h3>
                <div className="py-2.5 flex justify-between text-sm">
                  <span className="text-slate-700">Cuentas y obligaciones por pagar</span>
                  <span className="font-mono tabular-nums text-slate-900">
                    {formatCurrency(balance.totalPasivos, currency)}
                  </span>
                </div>
              </div>

              <div>
                <h3 className="text-xs font-semibold text-slate-500 pb-2 border-b border-slate-200">
                  Patrimonio contable
                </h3>
                <div className="divide-y divide-slate-100 text-sm">
                  <div className="py-2.5 flex justify-between">
                    <span className="text-slate-700">Capital / Patrimonio base</span>
                    <span className="font-mono tabular-nums text-slate-900">
                      {formatCurrency(balance.patrimonioBase, currency)}
                    </span>
                  </div>
                  <div className="py-2.5 flex justify-between">
                    <span className="text-slate-700">Resultado acumulado del ejercicio</span>
                    <span className="font-mono tabular-nums text-slate-900">
                      {formatCurrency(balance.resultadoEjercicio, currency)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t-2 border-slate-900 flex justify-between text-sm font-semibold text-slate-900">
                <span>Total pasivo + patrimonio</span>
                <span className="font-mono tabular-nums">
                  {formatCurrency(balance.totalPasivos + balance.totalPatrimonio, currency)}
                </span>
              </div>
            </div>
          </div>
        )}

        {reportTab === 'impuestos' && (
          <div className="space-y-6 max-w-2xl">
            <div className="divide-y divide-slate-100 text-sm">
              <div className="py-3 flex justify-between">
                <div>
                  <p className="font-medium text-slate-900">IVA trasladado (cobrado en ingresos)</p>
                  <p className="text-xs text-slate-500">
                    Suma de impuestos registrados en asientos de ingreso
                  </p>
                </div>
                <span className="font-mono tabular-nums font-medium text-slate-900">
                  {formatCurrency(taxSummary.ivaTrasladado, currency)}
                </span>
              </div>

              <div className="py-3 flex justify-between">
                <div>
                  <p className="font-medium text-slate-900">IVA acreditable (pagado en gastos)</p>
                  <p className="text-xs text-slate-500">
                    Suma de impuestos registrados en asientos de egreso
                  </p>
                </div>
                <span className="font-mono tabular-nums font-medium text-slate-900">
                  {formatCurrency(taxSummary.ivaAcreditable, currency)}
                </span>
              </div>

              <div className="py-3 flex justify-between">
                <div>
                  <p className="font-medium text-slate-900">IVA en facturas emitidas por cobrar</p>
                  <p className="text-xs text-slate-500">
                    Referencia informativa de facturas en estado Enviada o Vencida
                  </p>
                </div>
                <span className="font-mono tabular-nums text-amber-700">
                  {formatCurrency(taxSummary.ivaFacturadoPendiente, currency)}
                </span>
              </div>
            </div>

            <div className="pt-4 border-t-2 border-slate-900 flex items-baseline justify-between">
              <div>
                <p className="font-display text-base font-semibold text-slate-900">
                  {taxSummary.ivaNeto >= 0 ? 'IVA neto por enterar' : 'Saldo a favor de IVA'}
                </p>
                <p className="text-xs text-slate-500">
                  Diferencia entre IVA trasladado e IVA acreditable
                </p>
              </div>
              <span
                className={`font-mono text-2xl font-semibold tabular-nums ${
                  taxSummary.ivaNeto >= 0 ? 'text-slate-900' : 'text-emerald-700'
                }`}
              >
                {formatCurrency(Math.abs(taxSummary.ivaNeto), currency)}
              </span>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
