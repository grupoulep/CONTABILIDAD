import { useMemo, useState } from 'react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LoginView } from './components/LoginView';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { DashboardSection } from './components/sections/DashboardSection';
import { LedgerSection } from './components/sections/LedgerSection';
import { AccountingTableSection } from './components/sections/AccountingTableSection';
import { InvoicesSection } from './components/sections/InvoicesSection';
import { BudgetsSection } from './components/sections/BudgetsSection';
import { ObligationsSection } from './components/sections/ObligationsSection';
import { AccountsSection } from './components/sections/AccountsSection';
import { ContactsSection } from './components/sections/ContactsSection';
import { ReportsSection } from './components/sections/ReportsSection';
import { AuthorizedEmailsSection } from './components/sections/AuthorizedEmailsSection';
import { SettingsSection } from './components/sections/SettingsSection';
import { useAccountingWorkspace } from './hooks/useAccountingWorkspace';
import { DEFAULT_ENTITY, type SectionId } from './types/accounting';

function AccountingPlatform() {
  const workspace = useAccountingWorkspace();
  const [activeSection, setActiveSection] = useState<SectionId>('resumen');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [ledgerCreateSignal, setLedgerCreateSignal] = useState(0);
  const [invoiceCreateSignal, setInvoiceCreateSignal] = useState(0);
  const [budgetCreateSignal, setBudgetCreateSignal] = useState(0);
  const [obligationCreateSignal, setObligationCreateSignal] = useState(0);
  const [accountCreateSignal, setAccountCreateSignal] = useState(0);
  const [contactCreateSignal, setContactCreateSignal] = useState(0);

  const sidebarCounts = useMemo(
    () => ({
      transactions: workspace.transactions.filter((t) => t.status !== 'anulado').length,
      invoices: workspace.invoices.filter((i) => i.status !== 'anulada').length,
      budgets: workspace.budgets.filter((b) => b.active).length,
      obligationsPending: workspace.obligations.filter((o) => o.status !== 'completada').length,
      accounts: workspace.accounts.filter((a) => a.active).length,
      contacts: workspace.contacts.length,
      authorizedEmails: workspace.isAdmin
        ? workspace.authorizedEmails.filter((e) => e.active).length
        : undefined,
    }),
    [
      workspace.transactions,
      workspace.invoices,
      workspace.budgets,
      workspace.obligations,
      workspace.accounts,
      workspace.contacts,
      workspace.isAdmin,
      workspace.authorizedEmails,
    ]
  );

  if (!workspace.authReady) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center p-4">
        <div className="text-center space-y-2">
          <p className="font-display text-lg font-semibold text-slate-900">
            {DEFAULT_ENTITY.brandName}
          </p>
          <p className="text-xs text-slate-500">Cargando sesión...</p>
        </div>
      </div>
    );
  }

  if (!workspace.isAuthenticated || !workspace.user) {
    return (
      <LoginView
        onLogin={workspace.loginWithGoogle}
        loading={workspace.authLoading}
        error={workspace.authError}
      />
    );
  }

  const triggerPrimaryAction = () => {
    if (activeSection === 'resumen' || activeSection === 'libro-diario') {
      setActiveSection('libro-diario');
      setLedgerCreateSignal((n) => n + 1);
    } else if (activeSection === 'facturacion') {
      setInvoiceCreateSignal((n) => n + 1);
    } else if (activeSection === 'presupuestos') {
      setBudgetCreateSignal((n) => n + 1);
    } else if (activeSection === 'obligaciones') {
      setObligationCreateSignal((n) => n + 1);
    } else if (activeSection === 'plan-cuentas') {
      setAccountCreateSignal((n) => n + 1);
    } else if (activeSection === 'directorio') {
      setContactCreateSignal((n) => n + 1);
    }
  };

  const primaryActionLabel =
    activeSection === 'resumen' || activeSection === 'libro-diario'
      ? 'Nuevo asiento'
      : activeSection === 'facturacion'
      ? 'Nueva factura'
      : activeSection === 'presupuestos'
      ? 'Nuevo presupuesto'
      : activeSection === 'obligaciones'
      ? 'Nueva obligación'
      : activeSection === 'plan-cuentas'
      ? 'Nueva cuenta'
      : activeSection === 'directorio'
      ? 'Nuevo contacto'
      : undefined;

  const currency = workspace.profile?.currency ?? DEFAULT_ENTITY.currency;
  const defaultTaxRate = workspace.profile?.defaultTaxRate ?? DEFAULT_ENTITY.defaultTaxRate;

  const effectiveSection: SectionId =
    activeSection === 'correos-autorizados' && !workspace.isAdmin ? 'resumen' : activeSection;

  return (
    <div className="min-h-screen bg-white flex">
      <Sidebar
        activeSection={effectiveSection}
        onSelectSection={(next) => {
          if (next === 'correos-autorizados' && !workspace.isAdmin) return;
          setActiveSection(next);
        }}
        user={workspace.user}
        isAdmin={workspace.isAdmin}
        profile={workspace.profile}
        counts={sidebarCounts}
        onLogout={() => void workspace.logout()}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0 bg-white">
        <TopBar
          activeSection={effectiveSection}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          primaryActionLabel={primaryActionLabel}
          onPrimaryAction={primaryActionLabel ? triggerPrimaryAction : undefined}
        />

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {workspace.actionError && (
            <div
              role="alert"
              className="mb-6 p-4 rounded-2xl bg-red-50/85 backdrop-blur-md border border-red-200/80 text-xs text-red-800"
            >
              {workspace.actionError}
            </div>
          )}

          {effectiveSection === 'resumen' && (
            <DashboardSection
              profile={workspace.profile}
              accounts={workspace.accounts}
              transactions={workspace.transactions}
              invoices={workspace.invoices}
              budgets={workspace.budgets}
              obligations={workspace.obligations}
              isAdmin={workspace.isAdmin}
              loading={workspace.dataLoading}
              busyAction={workspace.busyAction}
              onNavigate={setActiveSection}
              onQuickNewTransaction={() => {
                setActiveSection('libro-diario');
                setLedgerCreateSignal((n) => n + 1);
              }}
              onQuickNewInvoice={() => {
                setActiveSection('facturacion');
                setInvoiceCreateSignal((n) => n + 1);
              }}
              onQuickNewBudget={() => {
                setActiveSection('presupuestos');
                setBudgetCreateSignal((n) => n + 1);
              }}
              onQuickNewObligation={() => {
                setActiveSection('obligaciones');
                setObligationCreateSignal((n) => n + 1);
              }}
              onReconcileTransaction={(id) => workspace.updateTransactionStatus(id, 'conciliado')}
              onUpdateObligationStatus={workspace.updateObligationStatus}
            />
          )}

          {activeSection === 'libro-diario' && (
            <LedgerSection
              currency={currency}
              defaultTaxRate={defaultTaxRate}
              accounts={workspace.accounts}
              contacts={workspace.contacts}
              transactions={workspace.transactions}
              busy={workspace.busyAction === 'transaction'}
              openCreateSignal={ledgerCreateSignal}
              onCreate={workspace.createTransaction}
              onUpdate={workspace.updateTransaction}
              onUpdateStatus={workspace.updateTransactionStatus}
              onDelete={workspace.deleteTransaction}
              onNavigateToAccounts={() => setActiveSection('plan-cuentas')}
            />
          )}

          {activeSection === 'cuadro-contable' && (
            <AccountingTableSection
              profile={workspace.profile}
              currency={currency}
              accounts={workspace.accounts}
              transactions={workspace.transactions}
              busy={workspace.busyAction === 'transaction'}
              onUpdate={workspace.updateTransaction}
              onNavigateToLedger={() => setActiveSection('libro-diario')}
            />
          )}

          {activeSection === 'facturacion' && (
            <InvoicesSection
              profile={workspace.profile}
              accounts={workspace.accounts}
              contacts={workspace.contacts}
              invoices={workspace.invoices}
              busy={workspace.busyAction === 'invoice'}
              openCreateSignal={invoiceCreateSignal}
              onCreate={workspace.createInvoice}
              onUpdate={workspace.updateInvoice}
              onTransitionStatus={workspace.transitionInvoiceStatus}
              onDelete={workspace.deleteInvoice}
              onNavigateToContacts={() => setActiveSection('directorio')}
            />
          )}

          {activeSection === 'presupuestos' && (
            <BudgetsSection
              currency={currency}
              budgets={workspace.budgets}
              transactions={workspace.transactions}
              busy={workspace.busyAction === 'budget'}
              openCreateSignal={budgetCreateSignal}
              onCreate={workspace.createBudget}
              onUpdate={workspace.updateBudget}
              onDelete={workspace.deleteBudget}
            />
          )}

          {activeSection === 'obligaciones' && (
            <ObligationsSection
              obligations={workspace.obligations}
              busy={workspace.busyAction === 'obligation'}
              openCreateSignal={obligationCreateSignal}
              onCreate={workspace.createObligation}
              onUpdate={workspace.updateObligation}
              onUpdateStatus={workspace.updateObligationStatus}
              onDelete={workspace.deleteObligation}
            />
          )}

          {activeSection === 'plan-cuentas' && (
            <AccountsSection
              currency={currency}
              accounts={workspace.accounts}
              transactions={workspace.transactions}
              busy={workspace.busyAction === 'account'}
              openCreateSignal={accountCreateSignal}
              onCreate={workspace.createAccount}
              onUpdate={workspace.updateAccount}
              onDelete={workspace.deleteAccount}
            />
          )}

          {activeSection === 'directorio' && (
            <ContactsSection
              currency={currency}
              contacts={workspace.contacts}
              invoices={workspace.invoices}
              transactions={workspace.transactions}
              busy={workspace.busyAction === 'contact'}
              openCreateSignal={contactCreateSignal}
              onCreate={workspace.createContact}
              onUpdate={workspace.updateContact}
              onDelete={workspace.deleteContact}
            />
          )}

          {effectiveSection === 'reportes' && (
            <ReportsSection
              profile={workspace.profile}
              accounts={workspace.accounts}
              transactions={workspace.transactions}
              invoices={workspace.invoices}
            />
          )}

          {effectiveSection === 'correos-autorizados' && workspace.isAdmin && (
            <AuthorizedEmailsSection
              authorizedEmails={workspace.authorizedEmails}
              busy={workspace.busyAction === 'authorized-email'}
              onAdd={workspace.addAuthorizedEmail}
              onToggleActive={workspace.toggleAuthorizedEmail}
              onRemove={workspace.removeAuthorizedEmail}
            />
          )}

          {effectiveSection === 'configuracion' && (
            <SettingsSection
              user={workspace.user}
              profile={workspace.profile}
              busy={workspace.busyAction === 'profile'}
              authLoading={workspace.authLoading}
              onSave={workspace.updateWorkspaceProfile}
              onLogout={async () => {
                setActiveSection('resumen');
                await workspace.logout();
              }}
            />
          )}
        </main>
      </div>

      {workspace.toastMessage && (
        <div
          role="status"
          className="fixed bottom-6 right-6 z-50 bg-slate-900/85 backdrop-blur-md border border-white/20 text-white text-xs font-medium px-4 py-3 rounded-2xl shadow-lg no-print"
        >
          {workspace.toastMessage}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AccountingPlatform />
    </ErrorBoundary>
  );
}
