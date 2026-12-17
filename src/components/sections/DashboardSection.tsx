import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ArrowRight,
  CheckCircle2,
  FilePlus2,
  Plus,
} from 'lucide-react';
import { PlatformGuideCard } from './PlatformGuideCard';
import {
  DEFAULT_ENTITY,
  formatCurrency,
  formatDateShort,
  OBLIGATION_CATEGORY_LABELS,
  OBLIGATION_PRIORITY_LABELS,
  OBLIGATION_STATUS_LABELS,
  todayIsoDate,
  type Account,
  type Budget,
  type CurrencyCode,
  type Invoice,
  type ObligationStatus,
  type SectionId,
  type TaxObligation,
  type Transaction,
  type WorkspaceProfile,
} from '../../types/accounting';

interface DashboardSectionProps {
  profile: WorkspaceProfile | null;
  accounts: Account[];
  transactions: Transaction[];
  invoices: Invoice[];
  budgets: Budget[];
  obligations: TaxObligation[];
  isAdmin: boolean;
  loading: boolean;
  busyAction: string | null;
  onNavigate: (section: SectionId) => void;
  onQuickNewTransaction: () => void;
  onQuickNewInvoice: () => void;
  onQuickNewBudget: () => void;
  onQuickNewObligation: () => void;
  onReconcileTransaction: (id: string) => Promise<void>;
  onUpdateObligationStatus: (id: string, status: ObligationStatus) => Promise<void>;
}

type AdminHubTab = 'asientos' | 'presupuestos' | 'obligaciones';

export function DashboardSection({
  profile,
  accounts,
  transactions,
  invoices,
  budgets,
  obligations,
  isAdmin,
  loading,
  busyAction,
  onNavigate,
  onQuickNewTransaction,
  onQuickNewInvoice,
  onQuickNewBudget,
  onQuickNewObligation,
  onReconcileTransaction,
  onUpdateObligationStatus,
}: DashboardSectionProps) {
  const currency: CurrencyCode = profile?.currency ?? DEFAULT_ENTITY.currency;
  const [adminTab, setAdminTab] = useState<AdminHubTab>('asientos');
  const today = todayIsoDate();

  const metrics = useMemo(() => {
    const activeTx = transactions.filter((t) => t.status !== 'anulado');
    const totalIncome = activeTx
      .filter((t) => t.type === 'ingreso')
      .reduce((acc, t) => acc + t.amount, 0);
    const totalExpense = activeTx
      .filter((t) => t.type === 'gasto')
      .reduce((acc, t) => acc + t.amount, 0);
    const netProfit = totalIncome - totalExpense;
    const receivables = invoices
      .filter((i) => i.status === 'enviada' || i.status === 'vencida')
      .reduce((acc, i) => acc + i.total, 0);
    const pendingInvoiceCount = invoices.filter(
      (i) => i.status === 'enviada' || i.status === 'vencida'
    ).length;

    const bankOpening = accounts
      .filter((a) => a.type === 'activo' && a.active)
      .reduce((acc, a) => acc + a.openingBalance, 0);
    const estimatedCash = bankOpening + netProfit;

    return {
      totalIncome,
      totalExpense,
      netProfit,
      receivables,
      pendingInvoiceCount,
      estimatedCash,
      marginPct: totalIncome > 0 ? (netProfit / totalIncome) * 100 : 0,
    };
  }, [transactions, invoices, accounts]);

  const monthlySeries = useMemo(() => {
    const map = new Map<string, { month: string; ingresos: number; gastos: number }>();
    const activeTx = transactions.filter((t) => t.status !== 'anulado');
    for (const tx of activeTx) {
      const ym = tx.date.slice(0, 7);
      const [year, m] = ym.split('-').map(Number);
      const label = new Intl.DateTimeFormat('es-CO', {
        month: 'short',
        year: '2-digit',
      }).format(new Date(year, m - 1, 1));
      const existing = map.get(ym) ?? { month: label, ingresos: 0, gastos: 0 };
      if (tx.type === 'ingreso') existing.ingresos += tx.amount;
      else existing.gastos += tx.amount;
      map.set(ym, existing);
    }
    return Array.from(map.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-6)
      .map(([, val]) => val);
  }, [transactions]);

  const spentByCategory = useMemo(() => {
    const map = new Map<string, number>();
    for (const tx of transactions) {
      if (tx.type !== 'gasto' || tx.status === 'anulado') continue;
      map.set(tx.category, (map.get(tx.category) ?? 0) + tx.amount);
    }
    return map;
  }, [transactions]);

  const expenseCategories = useMemo(() => {
    let grandTotal = 0;
    for (const amt of spentByCategory.values()) grandTotal += amt;
    return Array.from(spentByCategory.entries())
      .map(([category, amount]) => ({
        category,
        amount,
        share: grandTotal > 0 ? (amount / grandTotal) * 100 : 0,
      }))
      .sort((a, b) => b.amount - a.amount)
      .slice(0, 5);
  }, [spentByCategory]);

  const recentTransactions = useMemo(() => transactions.slice(0, 6), [transactions]);
  const openObligations = useMemo(
    () => obligations.filter((o) => o.status !== 'completada'),
    [obligations]
  );

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {[0, 1, 2, 3].map((idx) => (
            <div
              key={idx}
              className="h-28 glass-card rounded-2xl p-5 animate-pulse"
            >
              <div className="h-3 w-24 bg-slate-200 rounded mb-4" />
              <div className="h-7 w-36 bg-slate-200 rounded" />
            </div>
          ))}
        </div>
        <div className="h-72 glass-card rounded-2xl animate-pulse" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* 4-Column Flat KPI Grid */}
      <section className="glass-card rounded-2xl grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
        <div className="p-6">
          <p className="text-xs font-medium text-slate-500 mb-2">Ingresos acumulados</p>
          <p className="font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {formatCurrency(metrics.totalIncome, currency)}
          </p>
          <p className="text-xs text-[#1D4ED8] mt-2">
            Flujo positivo ·{' '}
            {transactions.filter((t) => t.type === 'ingreso' && t.status !== 'anulado').length}{' '}
            asientos
          </p>
        </div>

        <div className="p-6">
          <p className="text-xs font-medium text-slate-500 mb-2">Gastos acumulados</p>
          <p className="font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {formatCurrency(metrics.totalExpense, currency)}
          </p>
          <p className="text-xs text-slate-500 mt-2">
            Egresos operativos ·{' '}
            {transactions.filter((t) => t.type === 'gasto' && t.status !== 'anulado').length}{' '}
            asientos
          </p>
        </div>

        <div className="p-6">
          <p className="text-xs font-medium text-slate-500 mb-2">Resultado neto</p>
          <p
            className={`font-mono text-2xl font-semibold tabular-nums ${
              metrics.netProfit >= 0 ? 'text-slate-900' : 'text-red-700'
            }`}
          >
            {formatCurrency(metrics.netProfit, currency)}
          </p>
          <p className="text-xs text-slate-500 mt-2 tabular-nums">
            Margen {metrics.marginPct.toFixed(1)}% · Liquidez est.{' '}
            {formatCurrency(metrics.estimatedCash, currency)}
          </p>
        </div>

        <div className="p-6">
          <p className="text-xs font-medium text-slate-500 mb-2">Cuentas por cobrar</p>
          <p className="font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {formatCurrency(metrics.receivables, currency)}
          </p>
          <p className="text-xs text-amber-700 mt-2 tabular-nums">
            {metrics.pendingInvoiceCount}{' '}
            {metrics.pendingInvoiceCount === 1 ? 'factura pendiente' : 'facturas pendientes'}
          </p>
        </div>
      </section>

      {/* Main Analytics Row */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
        <div className="xl:col-span-8 glass-card rounded-2xl p-6 flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900">
                Flujo de efectivo por periodo
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Comparativa mensual entre ingresos y gastos vigentes
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs text-slate-600">
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-[#1D4ED8]" aria-hidden="true" />
                Ingresos
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-slate-400" aria-hidden="true" />
                Gastos
              </span>
            </div>
          </div>

          {monthlySeries.length === 0 ? (
            <div className="flex-1 min-h-[240px] flex flex-col items-center justify-center text-center border border-dashed border-slate-200 rounded-xl p-6">
              <p className="text-sm font-medium text-slate-900 mb-1">
                Sin movimientos registrados
              </p>
              <p className="text-xs text-slate-500 max-w-sm mb-4">
                Registra tus cuentas y primeros asientos en el Libro Diario para visualizar la
                evolución mensual del flujo de efectivo.
              </p>
              <button
                type="button"
                onClick={onQuickNewTransaction}
                className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-xl transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Registrar primer asiento
              </button>
            </div>
          ) : (
            <div className="h-[250px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthlySeries} barGap={6}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E7EB" />
                  <XAxis
                    dataKey="month"
                    tick={{ fontSize: 12, fill: '#64748B' }}
                    axisLine={{ stroke: '#E5E7EB' }}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: '#64748B' }}
                    axisLine={false}
                    tickLine={false}
                    width={78}
                    tickFormatter={(val: number) =>
                      val >= 1_000_000
                        ? `${(val / 1_000_000).toFixed(1)}M`
                        : val >= 1000
                        ? `${(val / 1000).toFixed(0)}k`
                        : String(val)
                    }
                  />
                  <Tooltip
                    cursor={{ fill: '#EFF6FF' }}
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      borderColor: '#E5E7EB',
                      borderRadius: '8px',
                      fontSize: '12px',
                    }}
                    formatter={(value: unknown, name: unknown) => [
                      formatCurrency(Number(value ?? 0), currency),
                      name === 'ingresos' ? 'Ingresos' : 'Gastos',
                    ]}
                  />
                  <Bar dataKey="ingresos" fill="#1D4ED8" radius={[4, 4, 0, 0]} maxBarSize={36} />
                  <Bar dataKey="gastos" fill="#94A3B8" radius={[4, 4, 0, 0]} maxBarSize={36} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Expense Breakdown */}
        <div className="xl:col-span-4 glass-card rounded-2xl p-6 flex flex-col justify-between">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900">
              Distribución de gastos
            </h2>
            <p className="text-xs text-slate-500 mt-0.5 mb-6">
              Principales rubros de egreso operativo
            </p>

            {expenseCategories.length === 0 ? (
              <div className="py-10 text-center text-xs text-slate-500">
                No hay gastos registrados en este periodo.
              </div>
            ) : (
              <div className="space-y-4">
                {expenseCategories.map((item) => (
                  <div key={item.category}>
                    <div className="flex items-baseline justify-between gap-2 text-xs mb-1.5">
                      <span className="font-medium text-slate-800 truncate">{item.category}</span>
                      <span className="font-mono text-slate-700 tabular-nums shrink-0">
                        {formatCurrency(item.amount, currency)} · {item.share.toFixed(0)}%
                      </span>
                    </div>
                    <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#1D4ED8] rounded-full"
                        style={{ width: `${Math.max(4, Math.min(100, item.share))}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="pt-6 mt-6 border-t border-slate-100 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={onQuickNewInvoice}
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-50 hover:bg-blue-50 hover:text-[#1D4ED8] border border-slate-200 rounded-xl transition-colors whitespace-nowrap cursor-pointer"
            >
              <FilePlus2 className="w-3.5 h-3.5" />
              Nueva factura
            </button>
            <button
              type="button"
              onClick={() => onNavigate('reportes')}
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-50 hover:bg-blue-50 hover:text-[#1D4ED8] border border-slate-200 rounded-xl transition-colors whitespace-nowrap cursor-pointer"
            >
              Ver estados
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </section>

      {/* 3-Section Manageable Control Hub inside Main Dashboard */}
      <section className="glass-card rounded-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4">
          <div className="inline-flex flex-wrap items-center p-1 bg-slate-100 rounded-xl">
            {[
              {
                id: 'asientos' as const,
                label: 'Asientos recientes',
                count: transactions.length,
              },
              {
                id: 'presupuestos' as const,
                label: 'Control presupuestal',
                count: budgets.length,
              },
              {
                id: 'obligaciones' as const,
                label: 'Agenda fiscal',
                count: openObligations.length,
              },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setAdminTab(tab.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  adminTab === tab.id
                    ? 'bg-white text-[#1D4ED8] shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label} ({tab.count})
              </button>
            ))}
          </div>

          <div className="flex items-center gap-3">
            {adminTab === 'asientos' && (
              <>
                <button
                  type="button"
                  onClick={onQuickNewTransaction}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-xl whitespace-nowrap cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Nuevo asiento
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('libro-diario')}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#1D4ED8] hover:text-[#1E40AF] whitespace-nowrap cursor-pointer"
                >
                  Administrar todo
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </>
            )}

            {adminTab === 'presupuestos' && (
              <>
                <button
                  type="button"
                  onClick={onQuickNewBudget}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-xl whitespace-nowrap cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Nuevo presupuesto
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('presupuestos')}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#1D4ED8] hover:text-[#1E40AF] whitespace-nowrap cursor-pointer"
                >
                  Administrar todo
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </>
            )}

            {adminTab === 'obligaciones' && (
              <>
                <button
                  type="button"
                  onClick={onQuickNewObligation}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-xl whitespace-nowrap cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Nueva obligación
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('obligaciones')}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#1D4ED8] hover:text-[#1E40AF] whitespace-nowrap cursor-pointer"
                >
                  Administrar todo
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </>
            )}
          </div>
        </div>

        {/* Tab 1: Recent Ledger Entries */}
        {adminTab === 'asientos' &&
          (recentTransactions.length === 0 ? (
            <div className="p-10 text-center">
              <p className="text-sm font-medium text-slate-900 mb-1">
                Aún no existen movimientos registrados
              </p>
              <p className="text-xs text-slate-500 mb-4">
                Crea tu primer ingreso o gasto para iniciar el historial contable.
              </p>
              <button
                type="button"
                onClick={onQuickNewTransaction}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-xl cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Nuevo asiento
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                    <th className="py-3 px-6">Fecha</th>
                    <th className="py-3 px-4">Concepto</th>
                    <th className="py-3 px-4">Cuenta</th>
                    <th className="py-3 px-4">Estado</th>
                    <th className="py-3 px-4 text-right">Importe</th>
                    <th className="py-3 px-6 text-right">Acción</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {recentTransactions.map((tx) => (
                    <tr key={tx.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3 px-6 font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                        {formatDateShort(tx.date)}
                      </td>
                      <td className="py-3 px-4">
                        <p className="font-medium text-slate-900 truncate max-w-xs">
                          {tx.description}
                        </p>
                        <p className="text-xs text-slate-500">
                          {tx.category}
                          {tx.contactName ? ` · ${tx.contactName}` : ''}
                        </p>
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600 whitespace-nowrap">
                        {tx.accountName}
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
                        {tx.status === 'registrado' ? (
                          <button
                            type="button"
                            disabled={busyAction === 'transaction'}
                            onClick={() => void onReconcileTransaction(tx.id)}
                            className="inline-flex items-center gap-1 text-xs font-medium text-[#1D4ED8] hover:underline cursor-pointer"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Conciliar
                          </button>
                        ) : (
                          <span className="text-xs text-slate-400">—</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ))}

        {/* Tab 2: Manageable Budgets Overview */}
        {adminTab === 'presupuestos' &&
          (budgets.length === 0 ? (
            <div className="p-10 text-center">
              <p className="text-sm font-medium text-slate-900 mb-1">
                Sin presupuestos configurados todavía
              </p>
              <p className="text-xs text-slate-500 mb-4">
                Establece límites mensuales por rubro de gasto para controlar desviaciones.
              </p>
              <button
                type="button"
                onClick={onQuickNewBudget}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-xl cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Crear primer presupuesto
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {budgets.slice(0, 5).map((b) => {
                const spent = spentByCategory.get(b.category) ?? 0;
                const pct = b.monthlyLimit > 0 ? (spent / b.monthlyLimit) * 100 : 0;
                const isOver = spent > b.monthlyLimit;
                return (
                  <div
                    key={b.id}
                    className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="flex-1 min-w-0">
                      <div className="flex items-baseline gap-2 mb-1.5">
                        <span className="text-sm font-medium text-slate-900">{b.category}</span>
                        <span className="text-xs text-slate-400">·</span>
                        <span
                          className={`text-xs font-medium ${
                            isOver ? 'text-red-700' : 'text-emerald-700'
                          }`}
                        >
                          {isOver ? 'Excedido' : 'En rango'}
                        </span>
                      </div>
                      <div className="h-1.5 w-full max-w-md bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            isOver ? 'bg-red-600' : 'bg-[#1D4ED8]'
                          }`}
                          style={{ width: `${Math.min(100, Math.max(3, pct))}%` }}
                        />
                      </div>
                    </div>
                    <div className="text-left sm:text-right font-mono tabular-nums">
                      <p className="text-sm font-semibold text-slate-900">
                        {formatCurrency(spent, currency)}{' '}
                        <span className="text-xs font-normal text-slate-400">
                          / {formatCurrency(b.monthlyLimit, currency)}
                        </span>
                      </p>
                      <p className="text-xs text-slate-500">{pct.toFixed(1)}% ejercido</p>
                    </div>
                  </div>
                );
              })}
            </div>
          ))}

        {/* Tab 3: Manageable Fiscal Obligations */}
        {adminTab === 'obligaciones' &&
          (obligations.length === 0 ? (
            <div className="p-10 text-center">
              <p className="text-sm font-medium text-slate-900 mb-1">
                No hay obligaciones fiscales programadas
              </p>
              <p className="text-xs text-slate-500 mb-4">
                Agrega declaraciones de IVA, cierres de nómina o conciliaciones con fecha límite.
              </p>
              <button
                type="button"
                onClick={onQuickNewObligation}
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
                    <th className="py-3 px-4">Obligación</th>
                    <th className="py-3 px-4">Prioridad</th>
                    <th className="py-3 px-4">Estado</th>
                    <th className="py-3 px-6 text-right">Acción</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {obligations.slice(0, 6).map((item) => {
                    const isOverdue = item.status !== 'completada' && item.dueDate < today;
                    return (
                      <tr key={item.id} className="hover:bg-slate-50/70 transition-colors">
                        <td
                          className={`py-3 px-6 font-mono text-xs tabular-nums whitespace-nowrap ${
                            isOverdue ? 'text-red-700 font-semibold' : 'text-slate-600'
                          }`}
                        >
                          {formatDateShort(item.dueDate)}
                        </td>
                        <td className="py-3 px-4">
                          <p
                            className={`font-medium truncate max-w-xs ${
                              item.status === 'completada'
                                ? 'text-slate-400 line-through'
                                : 'text-slate-900'
                            }`}
                          >
                            {item.title}
                          </p>
                          <p className="text-xs text-slate-500">
                            {OBLIGATION_CATEGORY_LABELS[item.category]}
                          </p>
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
                          {item.status !== 'completada' ? (
                            <button
                              type="button"
                              disabled={busyAction === 'obligation'}
                              onClick={() => void onUpdateObligationStatus(item.id, 'completada')}
                              className="inline-flex items-center gap-1 text-xs font-medium text-[#1D4ED8] hover:underline cursor-pointer"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Completar
                            </button>
                          ) : (
                            <span className="text-xs text-slate-400">Cumplida</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ))}
      </section>

      {/* Rectangular Platform Guide Section */}
      <PlatformGuideCard isAdmin={isAdmin} onNavigate={onNavigate} />
    </div>
  );
}
