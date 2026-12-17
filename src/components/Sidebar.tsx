import { useState } from 'react';
import {
  BookOpen,
  CalendarClock,
  ChevronLeft,
  ChevronRight,
  FileText,
  FolderTree,
  LayoutDashboard,
  PieChart,
  Settings,
  ShieldCheck,
  Table2,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import type { SectionId, WorkspaceProfile } from '../types/accounting';

export interface SidebarCounts {
  transactions: number;
  invoices: number;
  budgets: number;
  obligationsPending: number;
  accounts: number;
  contacts: number;
  authorizedEmails?: number;
}

interface SidebarProps {
  activeSection: SectionId;
  onSelectSection: (section: SectionId) => void;
  user: User;
  isAdmin: boolean;
  profile: WorkspaceProfile | null;
  counts: SidebarCounts;
  onLogout: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

interface NavGroup {
  label: string;
  items: {
    id: SectionId;
    label: string;
    icon: typeof LayoutDashboard;
    countKey?: keyof SidebarCounts;
    adminOnly?: boolean;
  }[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    label: 'Principal',
    items: [{ id: 'resumen', label: 'Panel de Control', icon: LayoutDashboard }],
  },
  {
    label: 'Contenido Administrable',
    items: [
      { id: 'libro-diario', label: 'Libro Diario', icon: BookOpen, countKey: 'transactions' },
      { id: 'cuadro-contable', label: 'Cuadro Contable', icon: Table2, countKey: 'transactions' },
      { id: 'facturacion', label: 'Facturación', icon: FileText, countKey: 'invoices' },
      { id: 'presupuestos', label: 'Presupuestos', icon: Wallet, countKey: 'budgets' },
      {
        id: 'obligaciones',
        label: 'Agenda Fiscal',
        icon: CalendarClock,
        countKey: 'obligationsPending',
      },
      { id: 'plan-cuentas', label: 'Plan de Cuentas', icon: FolderTree, countKey: 'accounts' },
      { id: 'directorio', label: 'Directorio', icon: Users, countKey: 'contacts' },
    ],
  },
  {
    label: 'Análisis y Sistema',
    items: [
      { id: 'reportes', label: 'Estados Financieros', icon: PieChart },
      {
        id: 'correos-autorizados',
        label: 'Correos Autorizados',
        icon: ShieldCheck,
        countKey: 'authorizedEmails',
        adminOnly: true,
      },
      { id: 'configuracion', label: 'Configuración', icon: Settings },
    ],
  },
];

export function Sidebar({
  activeSection,
  onSelectSection,
  user,
  isAdmin,
  counts,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const [collapsed, setCollapsed] = useState(false);

  const initials = (user.displayName || user.email || 'U')
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const renderSidebarContent = (isMobileDrawer: boolean) => {
    const isCollapsed = !isMobileDrawer && collapsed;

    return (
      <div
        className={`flex flex-col h-full glass-bar border-r border-slate-200/70 transition-[width] duration-200 ease-out overflow-hidden ${
          isCollapsed ? 'w-[72px]' : 'w-64'
        }`}
      >
        {isMobileDrawer ? (
          <div className="h-14 flex items-center justify-end px-4 border-b border-slate-200/60 shrink-0">
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Cerrar menú lateral"
              className="p-1.5 text-slate-500 hover:text-slate-900 rounded-xl cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        ) : (
          <div
            className={`h-14 flex items-center border-b border-slate-200/60 shrink-0 ${
              isCollapsed ? 'justify-center px-2' : 'justify-end px-3'
            }`}
          >
            <button
              type="button"
              onClick={() => setCollapsed((prev) => !prev)}
              aria-label={isCollapsed ? 'Expandir panel lateral' : 'Contraer panel lateral'}
              title={isCollapsed ? 'Expandir panel' : 'Contraer panel'}
              className="p-2 text-slate-500 hover:text-[#1D4ED8] hover:bg-slate-100/80 rounded-xl transition-colors cursor-pointer"
            >
              {isCollapsed ? (
                <ChevronRight className="w-4 h-4" />
              ) : (
                <ChevronLeft className="w-4 h-4" />
              )}
            </button>
          </div>
        )}

        {/* Grouped Navigation */}
        <nav
          className={`flex-1 py-4 overflow-y-auto overflow-x-hidden ${
            isCollapsed ? 'px-2 space-y-3' : 'px-3 space-y-5'
          }`}
          aria-label="Navegación contable"
        >
          {NAV_GROUPS.map((group, groupIndex) => (
            <div key={group.label}>
              {isCollapsed ? (
                groupIndex > 0 && (
                  <div className="border-t border-slate-200/70 my-2 mx-2" aria-hidden="true" />
                )
              ) : (
                <p className="px-3 mb-2 text-[11px] font-medium text-slate-400 whitespace-nowrap">
                  {group.label}
                </p>
              )}
              <div className="space-y-1">
                {group.items
                  .filter((item) => !item.adminOnly || isAdmin)
                  .map((item) => {
                    const Icon = item.icon;
                    const isActive = activeSection === item.id;
                    const countVal = item.countKey ? counts[item.countKey] : undefined;

                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          onSelectSection(item.id);
                          if (isMobileDrawer) {
                            onCloseMobile();
                          } else {
                            setCollapsed(true);
                          }
                        }}
                        title={isCollapsed ? item.label : undefined}
                        aria-label={item.label}
                        aria-current={isActive ? 'page' : undefined}
                        className={`w-full flex items-center rounded-xl text-sm font-medium transition-all whitespace-nowrap cursor-pointer ${
                          isCollapsed
                            ? 'justify-center h-10 px-0'
                            : 'justify-between px-3 py-2'
                        } ${
                          isActive
                            ? 'bg-[#1D4ED8] text-white shadow-sm shadow-blue-700/20'
                            : 'text-slate-600 hover:bg-slate-100/80 hover:text-[#1D4ED8]'
                        }`}
                      >
                        <span
                          className={`flex items-center min-w-0 ${
                            isCollapsed ? 'justify-center' : 'gap-3'
                          }`}
                        >
                          <Icon className="w-4 h-4 shrink-0" />
                          {!isCollapsed && <span className="truncate">{item.label}</span>}
                        </span>
                        {!isCollapsed && countVal !== undefined && countVal > 0 && (
                          <span
                            className={`font-mono text-[11px] tabular-nums ml-2 shrink-0 ${
                              isActive ? 'text-blue-100' : 'text-slate-400'
                            }`}
                          >
                            {countVal}
                          </span>
                        )}
                      </button>
                    );
                  })}
              </div>
            </div>
          ))}
        </nav>

        {/* User Footer */}
        <div
          className={`border-t border-slate-200/60 shrink-0 ${
            isCollapsed ? 'p-2.5' : 'p-3.5'
          }`}
        >
          <button
            type="button"
            onClick={() => {
              onSelectSection('configuracion');
              if (isMobileDrawer) {
                onCloseMobile();
              } else {
                setCollapsed(true);
              }
            }}
            title={isCollapsed ? `${user.displayName || 'Usuario'} (${user.email ?? ''})` : undefined}
            aria-label="Abrir configuración de cuenta"
            className={`w-full flex items-center rounded-xl hover:bg-slate-100/80 transition-colors cursor-pointer ${
              isCollapsed ? 'justify-center p-1.5' : 'gap-3 p-1.5 text-left'
            }`}
          >
            {user.photoURL ? (
              <img
                src={user.photoURL}
                alt={user.displayName || 'Usuario'}
                referrerPolicy="no-referrer"
                className="w-8 h-8 rounded-full object-cover border border-white/80 shadow-xs shrink-0"
              />
            ) : (
              <div className="w-8 h-8 rounded-full bg-white/80 border border-slate-200/80 shadow-xs flex items-center justify-center text-xs font-semibold text-slate-700 shrink-0">
                {initials}
              </div>
            )}
            {!isCollapsed && (
              <div className="min-w-0">
                <p className="text-xs font-semibold text-slate-900 truncate">
                  {user.displayName || 'Usuario'}
                </p>
                <p className="text-[11px] text-slate-500 truncate">{user.email}</p>
              </div>
            )}
          </button>
        </div>
      </div>
    );
  };

  return (
    <>
      <aside className="hidden lg:block shrink-0 no-print">
        {renderSidebarContent(false)}
      </aside>
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex no-print">
          <div
            className="fixed inset-0 glass-backdrop"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 h-full">{renderSidebarContent(true)}</div>
        </div>
      )}
    </>
  );
}
