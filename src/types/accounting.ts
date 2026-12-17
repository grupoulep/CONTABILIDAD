import type { Timestamp } from 'firebase/firestore';

export type CurrencyCode = 'MXN' | 'USD' | 'EUR' | 'COP' | 'ARS' | 'CLP' | 'PEN';
export type AccountType = 'activo' | 'pasivo' | 'patrimonio' | 'ingreso' | 'gasto';
export type ContactType = 'cliente' | 'proveedor';
export type TransactionType = 'ingreso' | 'gasto';
export type TransactionStatus = 'registrado' | 'conciliado' | 'anulado';
export type InvoiceStatus = 'borrador' | 'enviada' | 'pagada' | 'vencida' | 'anulada';

export type ObligationCategory = 'fiscal' | 'cierre' | 'nomina' | 'auditoria' | 'otro';
export type ObligationPriority = 'alta' | 'media' | 'baja';
export type ObligationStatus = 'pendiente' | 'en-progreso' | 'completada';

export type SectionId =
  | 'resumen'
  | 'libro-diario'
  | 'cuadro-contable'
  | 'facturacion'
  | 'presupuestos'
  | 'obligaciones'
  | 'plan-cuentas'
  | 'directorio'
  | 'reportes'
  | 'correos-autorizados'
  | 'configuracion';

export const ADMIN_EMAIL = 'grupoulep@gmail.com';
export const SHARED_WORKSPACE_ID = 'ulep_main';

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function emailToDocId(email: string): string {
  return normalizeEmail(email).replace(/[^a-z0-9_-]/g, '_');
}

export interface AuthorizedEmail {
  id: string;
  email: string;
  label: string;
  active: boolean;
  addedBy: string;
  addedByEmail: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface WorkspaceProfile {
  ownerId: string;
  companyName: string;
  taxId: string;
  currency: CurrencyCode;
  defaultTaxRate: number;
  fiscalYear: number;
  seededDemo: boolean;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface Account {
  id: string;
  ownerId: string;
  code: string;
  name: string;
  type: AccountType;
  openingBalance: number;
  active: boolean;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface Contact {
  id: string;
  ownerId: string;
  name: string;
  type: ContactType;
  taxId: string;
  email: string;
  phone: string;
  paymentTermsDays: number;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface Transaction {
  id: string;
  ownerId: string;
  date: string;
  type: TransactionType;
  description: string;
  category: string;
  accountId: string;
  accountName: string;
  contactId: string;
  contactName: string;
  amount: number;
  taxAmount: number;
  reference: string;
  status: TransactionStatus;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface InvoiceItem {
  description: string;
  quantity: number;
  unitPrice: number;
  total: number;
}

export interface Invoice {
  id: string;
  ownerId: string;
  invoiceNumber: string;
  contactId: string;
  contactName: string;
  issueDate: string;
  dueDate: string;
  status: InvoiceStatus;
  subtotal: number;
  taxRate: number;
  taxAmount: number;
  total: number;
  notes: string;
  items: InvoiceItem[];
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface Budget {
  id: string;
  ownerId: string;
  category: string;
  monthlyLimit: number;
  notes: string;
  active: boolean;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface TaxObligation {
  id: string;
  ownerId: string;
  title: string;
  dueDate: string;
  category: ObligationCategory;
  priority: ObligationPriority;
  status: ObligationStatus;
  notes: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export const OBLIGATION_CATEGORY_LABELS: Record<ObligationCategory, string> = {
  fiscal: 'Declaración fiscal',
  cierre: 'Cierre mensual',
  nomina: 'Nómina y seguridad social',
  auditoria: 'Auditoría y conciliación',
  otro: 'Otro',
};

export const OBLIGATION_PRIORITY_LABELS: Record<ObligationPriority, string> = {
  alta: 'Alta',
  media: 'Media',
  baja: 'Baja',
};

export const OBLIGATION_STATUS_LABELS: Record<ObligationStatus, string> = {
  pendiente: 'Pendiente',
  'en-progreso': 'En progreso',
  completada: 'Completada',
};

// Synchronized verbatim with firebase-blueprint.json & firestore.rules
export const BLUEPRINT_RULES = {
  idPattern: /^[a-zA-Z0-9_-]+$/,
  datePattern: /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/,
  accountCodePattern: /^[0-9A-Z.-]+$/,
  invoiceNumberPattern: /^[A-Z0-9-]+$/,
  emailPattern: /^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/,
  companyNameMax: 120,
  taxIdMax: 32,
  accountCodeMax: 16,
  accountNameMax: 100,
  contactNameMax: 120,
  emailMax: 120,
  authorizedEmailLabelMax: 80,
  phoneMax: 32,
  descriptionMax: 200,
  categoryMax: 60,
  referenceMax: 60,
  invoiceNumberMax: 32,
  notesMax: 400,
  budgetNotesMax: 200,
  obligationTitleMax: 120,
  obligationNotesMax: 240,
  itemDescriptionMax: 160,
  maxInvoiceItems: 10,
  maxAmount: 1_000_000_000,
} as const;

export const DEFAULT_ENTITY = {
  brandName: 'FUNDACION ULEP',
  companyName: 'Fundación ULEP',
  taxId: '902050377',
  currency: 'COP' as CurrencyCode,
  defaultTaxRate: 19,
} as const;

export const CURRENCY_OPTIONS: { code: CurrencyCode; label: string; locale: string }[] = [
  { code: 'COP', label: 'COP — Peso Colombiano', locale: 'es-CO' },
  { code: 'USD', label: 'USD — Dólar Estadounidense', locale: 'en-US' },
  { code: 'EUR', label: 'EUR — Euro', locale: 'es-ES' },
  { code: 'MXN', label: 'MXN — Peso Mexicano', locale: 'es-MX' },
  { code: 'ARS', label: 'ARS — Peso Argentino', locale: 'es-AR' },
  { code: 'CLP', label: 'CLP — Peso Chileno', locale: 'es-CL' },
  { code: 'PEN', label: 'PEN — Sol Peruano', locale: 'es-PE' },
];

export const ACCOUNT_TYPE_LABELS: Record<AccountType, string> = {
  activo: 'Activo',
  pasivo: 'Pasivo',
  patrimonio: 'Patrimonio',
  ingreso: 'Ingreso',
  gasto: 'Gasto',
};

export const TRANSACTION_CATEGORIES = {
  ingreso: [
    'Servicios Profesionales',
    'Ventas de Productos',
    'Consultoría',
    'Suscripciones y Licencias',
    'Otros Ingresos',
  ],
  gasto: [
    'Nómina y Honorarios',
    'Renta y Oficina',
    'Software y Tecnología',
    'Marketing y Publicidad',
    'Servicios Básicos',
    'Impuestos y Derechos',
    'Viajes y Viáticos',
    'Proveedores y Suministros',
    'Otros Gastos',
  ],
} as const;

export function formatCurrency(amount: number, currency: CurrencyCode = 'COP'): string {
  const activeCurrency: CurrencyCode = currency || 'COP';
  const entry = CURRENCY_OPTIONS.find((c) => c.code === activeCurrency) ?? CURRENCY_OPTIONS[0];
  try {
    return new Intl.NumberFormat(entry.locale, {
      style: 'currency',
      currency: activeCurrency,
      minimumFractionDigits: activeCurrency === 'COP' ? 0 : 2,
      maximumFractionDigits: activeCurrency === 'COP' ? 0 : 2,
    }).format(Number.isFinite(amount) ? amount : 0);
  } catch {
    return `${activeCurrency} ${amount.toFixed(0)}`;
  }
}

export function formatDateShort(isoDate: string): string {
  if (!isoDate || !BLUEPRINT_RULES.datePattern.test(isoDate)) return isoDate || '—';
  const [y, m, d] = isoDate.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  return new Intl.DateTimeFormat('es-CO', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function todayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDaysIsoDate(isoDate: string, days: number): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  date.setDate(date.getDate() + days);
  const ny = date.getFullYear();
  const nm = String(date.getMonth() + 1).padStart(2, '0');
  const nd = String(date.getDate()).padStart(2, '0');
  return `${ny}-${nm}-${nd}`;
}

export function downloadCsv(filename: string, headers: string[], rows: (string | number)[][]): void {
  const escapeCell = (value: string | number) => {
    let str = String(value ?? '');
    if (
      typeof value === 'string' &&
      /^[=+\-@\t\r]/.test(str) &&
      !/^-\d+(\.\d+)?$/.test(str)
    ) {
      str = `'${str}`;
    }
    if (/[",\n\r]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const csvLines = [
    headers.map(escapeCell).join(','),
    ...rows.map((row) => row.map(escapeCell).join(',')),
  ];
  const blob = new Blob(['\uFEFF' + csvLines.join('\n')], {
    type: 'text/csv;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function generateCleanId(prefix: string): string {
  const randomPart =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 14)
      : `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
  return `${prefix}_${randomPart}`;
}
