import { Menu } from 'lucide-react';
import type { SectionId } from '../types/accounting';

interface TopBarProps {
  activeSection: SectionId;
  onOpenMobileMenu: () => void;
  primaryActionLabel?: string;
  onPrimaryAction?: () => void;
}

const SECTION_TITLES: Record<SectionId, string> = {
  resumen: 'Panel de Control',
  'libro-diario': 'Libro Diario',
  'cuadro-contable': 'Cuadro Contable',
  facturacion: 'Facturación',
  presupuestos: 'Control Presupuestal',
  obligaciones: 'Agenda Fiscal',
  'plan-cuentas': 'Plan de Cuentas',
  directorio: 'Clientes y Proveedores',
  reportes: 'Estados Financieros',
  'correos-autorizados': 'Correos Autorizados',
  configuracion: 'Configuración Fiscal',
};

export function TopBar({ activeSection, onOpenMobileMenu }: TopBarProps) {
  const title = SECTION_TITLES[activeSection];

  return (
    <header className="h-16 glass-bar border-b border-slate-200/70 px-4 sm:px-8 flex items-center shrink-0 no-print">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Abrir navegación"
          className="lg:hidden p-2 -ml-2 text-slate-600 hover:text-slate-900 rounded-xl cursor-pointer"
        >
          <Menu className="w-5 h-5" />
        </button>
        <h1 className="font-display text-base font-semibold text-slate-900 truncate">
          {title}
        </h1>
      </div>
    </header>
  );
}
