import type { AccountType } from '../types/accounting';

export interface PucCatalogItem {
  code: string;
  name: string;
  group: string;
  type: AccountType;
  custom?: boolean;
}

export const PUC_CLASS_PREFIX: Record<AccountType, string> = {
  activo: '1',
  pasivo: '2',
  patrimonio: '3',
  ingreso: '4',
  gasto: '5',
};

export const PUC_CLASS_LABEL: Record<AccountType, string> = {
  activo: '1 · Activo',
  pasivo: '2 · Pasivo',
  patrimonio: '3 · Patrimonio',
  ingreso: '4 · Ingreso',
  gasto: '5/6 · Gasto y Costo',
};

export const PUC_COLOMBIA_CATALOG: PucCatalogItem[] = [
  // --- CLASE 1: ACTIVO ---
  { code: '1105', name: 'Caja', group: 'Disponible', type: 'activo' },
  { code: '110505', name: 'Caja general', group: 'Disponible', type: 'activo' },
  { code: '110510', name: 'Cajas menores', group: 'Disponible', type: 'activo' },
  { code: '1110', name: 'Bancos', group: 'Disponible', type: 'activo' },
  { code: '111005', name: 'Bancos moneda nacional', group: 'Disponible', type: 'activo' },
  { code: '111010', name: 'Bancos moneda extranjera', group: 'Disponible', type: 'activo' },
  { code: '1115', name: 'Remesas en tránsito', group: 'Disponible', type: 'activo' },
  { code: '1120', name: 'Cuentas de ahorro', group: 'Disponible', type: 'activo' },
  { code: '112005', name: 'Cuentas de ahorro bancarias', group: 'Disponible', type: 'activo' },
  { code: '1125', name: 'Fondos y billeteras digitales', group: 'Disponible', type: 'activo' },

  { code: '1205', name: 'Inversiones en acciones', group: 'Inversiones', type: 'activo' },
  { code: '1215', name: 'Bonos', group: 'Inversiones', type: 'activo' },
  { code: '1225', name: 'Certificados de depósito a término (CDT)', group: 'Inversiones', type: 'activo' },
  { code: '1245', name: 'Derechos fiduciarios', group: 'Inversiones', type: 'activo' },

  { code: '1305', name: 'Clientes', group: 'Deudores', type: 'activo' },
  { code: '130505', name: 'Clientes nacionales', group: 'Deudores', type: 'activo' },
  { code: '130510', name: 'Clientes del exterior', group: 'Deudores', type: 'activo' },
  { code: '1325', name: 'Cuentas por cobrar a asociados y directivos', group: 'Deudores', type: 'activo' },
  { code: '1330', name: 'Anticipos y avances', group: 'Deudores', type: 'activo' },
  { code: '133005', name: 'Anticipos a proveedores', group: 'Deudores', type: 'activo' },
  { code: '133010', name: 'Anticipos a contratistas', group: 'Deudores', type: 'activo' },
  { code: '133015', name: 'Anticipos a trabajadores', group: 'Deudores', type: 'activo' },
  { code: '1345', name: 'Ingresos por cobrar', group: 'Deudores', type: 'activo' },
  { code: '1355', name: 'Anticipo de impuestos y contribuciones', group: 'Deudores', type: 'activo' },
  { code: '135515', name: 'Retención en la fuente a favor', group: 'Deudores', type: 'activo' },
  { code: '135517', name: 'Impuesto a las ventas retenido (ReteIVA)', group: 'Deudores', type: 'activo' },
  { code: '135518', name: 'Impuesto de industria y comercio retenido (ReteICA)', group: 'Deudores', type: 'activo' },
  { code: '1365', name: 'Cuentas por cobrar a trabajadores', group: 'Deudores', type: 'activo' },
  { code: '1380', name: 'Deudores varios', group: 'Deudores', type: 'activo' },
  { code: '1399', name: 'Provisión / Deterioro de cartera', group: 'Deudores', type: 'activo' },

  { code: '1405', name: 'Materias primas', group: 'Inventarios', type: 'activo' },
  { code: '1430', name: 'Productos terminados', group: 'Inventarios', type: 'activo' },
  { code: '1435', name: 'Mercancías no fabricadas por la entidad', group: 'Inventarios', type: 'activo' },
  { code: '1455', name: 'Materiales, repuestos y suministros', group: 'Inventarios', type: 'activo' },

  { code: '1504', name: 'Terrenos', group: 'Propiedades, planta y equipo', type: 'activo' },
  { code: '1516', name: 'Construcciones y edificaciones', group: 'Propiedades, planta y equipo', type: 'activo' },
  { code: '1520', name: 'Maquinaria y equipo', group: 'Propiedades, planta y equipo', type: 'activo' },
  { code: '1524', name: 'Equipo de oficina', group: 'Propiedades, planta y equipo', type: 'activo' },
  { code: '1528', name: 'Equipo de computación y comunicación', group: 'Propiedades, planta y equipo', type: 'activo' },
  { code: '1540', name: 'Flota y equipo de transporte', group: 'Propiedades, planta y equipo', type: 'activo' },
  { code: '1592', name: 'Depreciación acumulada', group: 'Propiedades, planta y equipo', type: 'activo' },

  { code: '1605', name: 'Crédito mercantil', group: 'Intangibles', type: 'activo' },
  { code: '1610', name: 'Marcas y nombres comerciales', group: 'Intangibles', type: 'activo' },
  { code: '1635', name: 'Licencias y software', group: 'Intangibles', type: 'activo' },
  { code: '1698', name: 'Amortización acumulada de intangibles', group: 'Intangibles', type: 'activo' },
  { code: '1705', name: 'Gastos pagados por anticipado', group: 'Diferidos', type: 'activo' },
  { code: '1710', name: 'Cargos diferidos', group: 'Diferidos', type: 'activo' },
  { code: '1895', name: 'Otros activos diversos', group: 'Otros activos', type: 'activo' },

  // --- CLASE 2: PASIVO ---
  { code: '2105', name: 'Obligaciones con bancos nacionales', group: 'Obligaciones financieras', type: 'pasivo' },
  { code: '210510', name: 'Pagarés bancarios', group: 'Obligaciones financieras', type: 'pasivo' },
  { code: '2110', name: 'Obligaciones con bancos del exterior', group: 'Obligaciones financieras', type: 'pasivo' },
  { code: '2120', name: 'Tarjetas de crédito y financiamiento comercial', group: 'Obligaciones financieras', type: 'pasivo' },
  { code: '2195', name: 'Otras obligaciones financieras', group: 'Obligaciones financieras', type: 'pasivo' },

  { code: '2205', name: 'Proveedores nacionales', group: 'Proveedores', type: 'pasivo' },
  { code: '2210', name: 'Proveedores del exterior', group: 'Proveedores', type: 'pasivo' },

  { code: '2335', name: 'Costos y gastos por pagar', group: 'Cuentas por pagar', type: 'pasivo' },
  { code: '233525', name: 'Honorarios por pagar', group: 'Cuentas por pagar', type: 'pasivo' },
  { code: '233530', name: 'Servicios técnicos por pagar', group: 'Cuentas por pagar', type: 'pasivo' },
  { code: '233540', name: 'Arrendamientos por pagar', group: 'Cuentas por pagar', type: 'pasivo' },
  { code: '233550', name: 'Servicios públicos por pagar', group: 'Cuentas por pagar', type: 'pasivo' },
  { code: '2365', name: 'Retención en la fuente por pagar', group: 'Cuentas por pagar', type: 'pasivo' },
  { code: '236505', name: 'Retefuente salarios y pagos laborales', group: 'Cuentas por pagar', type: 'pasivo' },
  { code: '236515', name: 'Retefuente honorarios', group: 'Cuentas por pagar', type: 'pasivo' },
  { code: '236525', name: 'Retefuente servicios', group: 'Cuentas por pagar', type: 'pasivo' },
  { code: '236530', name: 'Retefuente arrendamientos', group: 'Cuentas por pagar', type: 'pasivo' },
  { code: '236540', name: 'Retefuente compras', group: 'Cuentas por pagar', type: 'pasivo' },
  { code: '2367', name: 'Impuesto a las ventas retenido (ReteIVA)', group: 'Cuentas por pagar', type: 'pasivo' },
  { code: '2368', name: 'Impuesto de industria y comercio retenido (ReteICA)', group: 'Cuentas por pagar', type: 'pasivo' },
  { code: '2370', name: 'Retenciones y aportes de nómina', group: 'Cuentas por pagar', type: 'pasivo' },
  { code: '237005', name: 'Aportes a EPS (Salud)', group: 'Cuentas por pagar', type: 'pasivo' },
  { code: '237006', name: 'Aportes a ARL (Riesgos laborales)', group: 'Cuentas por pagar', type: 'pasivo' },
  { code: '237010', name: 'Aportes parafiscales (ICBF, SENA, Cajas)', group: 'Cuentas por pagar', type: 'pasivo' },
  { code: '2380', name: 'Acreedores varios', group: 'Cuentas por pagar', type: 'pasivo' },
  { code: '238030', name: 'Fondos de cesantías y pensiones por pagar', group: 'Cuentas por pagar', type: 'pasivo' },

  { code: '2404', name: 'Impuesto de renta y complementarios por pagar', group: 'Impuestos y gravámenes', type: 'pasivo' },
  { code: '2408', name: 'Impuesto sobre las ventas por pagar (IVA)', group: 'Impuestos y gravámenes', type: 'pasivo' },
  { code: '240805', name: 'IVA generado', group: 'Impuestos y gravámenes', type: 'pasivo' },
  { code: '240810', name: 'IVA descontable', group: 'Impuestos y gravámenes', type: 'pasivo' },
  { code: '2412', name: 'Impuesto de industria y comercio (ICA) por pagar', group: 'Impuestos y gravámenes', type: 'pasivo' },

  { code: '2505', name: 'Salarios por pagar', group: 'Obligaciones laborales', type: 'pasivo' },
  { code: '2510', name: 'Cesantías consolidadas', group: 'Obligaciones laborales', type: 'pasivo' },
  { code: '2515', name: 'Intereses sobre cesantías', group: 'Obligaciones laborales', type: 'pasivo' },
  { code: '2520', name: 'Prima de servicios por pagar', group: 'Obligaciones laborales', type: 'pasivo' },
  { code: '2525', name: 'Vacaciones consolidadas', group: 'Obligaciones laborales', type: 'pasivo' },

  { code: '2610', name: 'Provisiones para obligaciones laborales', group: 'Pasivos estimados', type: 'pasivo' },
  { code: '2615', name: 'Provisiones para obligaciones fiscales', group: 'Pasivos estimados', type: 'pasivo' },
  { code: '2705', name: 'Ingresos recibidos por anticipado', group: 'Diferidos', type: 'pasivo' },
  { code: '2805', name: 'Anticipos y avances recibidos', group: 'Otros pasivos', type: 'pasivo' },
  { code: '2815', name: 'Ingresos recibidos para terceros', group: 'Otros pasivos', type: 'pasivo' },

  // --- CLASE 3: PATRIMONIO ---
  { code: '3105', name: 'Capital suscrito y pagado', group: 'Capital y fondo social', type: 'patrimonio' },
  { code: '3115', name: 'Aportes sociales', group: 'Capital y fondo social', type: 'patrimonio' },
  { code: '3130', name: 'Fondo social / Patrimonio fundacional (ESAL)', group: 'Capital y fondo social', type: 'patrimonio' },
  { code: '3135', name: 'Aportes del Estado', group: 'Capital y fondo social', type: 'patrimonio' },
  { code: '3140', name: 'Fondo social con destinación específica', group: 'Capital y fondo social', type: 'patrimonio' },
  { code: '3210', name: 'Donaciones de capital', group: 'Superávit de capital', type: 'patrimonio' },
  { code: '3305', name: 'Reservas obligatorias', group: 'Reservas', type: 'patrimonio' },
  { code: '330505', name: 'Reserva legal', group: 'Reservas', type: 'patrimonio' },
  { code: '3310', name: 'Reservas estatutarias', group: 'Reservas', type: 'patrimonio' },
  { code: '3315', name: 'Reservas ocasionales', group: 'Reservas', type: 'patrimonio' },
  { code: '3605', name: 'Excedente o utilidad del ejercicio', group: 'Resultados del ejercicio', type: 'patrimonio' },
  { code: '3610', name: 'Déficit o pérdida del ejercicio', group: 'Resultados del ejercicio', type: 'patrimonio' },
  { code: '3705', name: 'Excedentes o utilidades acumuladas', group: 'Resultados anteriores', type: 'patrimonio' },
  { code: '3710', name: 'Déficit o pérdidas acumuladas', group: 'Resultados anteriores', type: 'patrimonio' },
  { code: '3810', name: 'Superávit por valorizaciones', group: 'Valorizaciones', type: 'patrimonio' },

  // --- CLASE 4: INGRESOS ---
  { code: '4135', name: 'Comercio al por mayor y al por menor', group: 'Ingresos operacionales', type: 'ingreso' },
  { code: '4155', name: 'Actividades empresariales y de consultoría', group: 'Ingresos operacionales', type: 'ingreso' },
  { code: '4160', name: 'Ingresos por enseñanza y formación', group: 'Ingresos operacionales', type: 'ingreso' },
  { code: '4165', name: 'Servicios sociales y de salud', group: 'Ingresos operacionales', type: 'ingreso' },
  { code: '4170', name: 'Actividades comunitarias, sociales y fundacionales', group: 'Ingresos operacionales', type: 'ingreso' },
  { code: '417005', name: 'Donaciones y aportes recibidos', group: 'Ingresos operacionales', type: 'ingreso' },
  { code: '417010', name: 'Convenios y subvenciones', group: 'Ingresos operacionales', type: 'ingreso' },
  { code: '417015', name: 'Cuotas de sostenimiento y afiliación', group: 'Ingresos operacionales', type: 'ingreso' },
  { code: '417020', name: 'Eventos, talleres y programas sociales', group: 'Ingresos operacionales', type: 'ingreso' },
  { code: '4175', name: 'Devoluciones en ventas', group: 'Ingresos operacionales', type: 'ingreso' },

  { code: '4210', name: 'Ingresos financieros', group: 'Ingresos no operacionales', type: 'ingreso' },
  { code: '421005', name: 'Intereses y rendimientos bancarios', group: 'Ingresos no operacionales', type: 'ingreso' },
  { code: '4220', name: 'Arrendamientos recibidos', group: 'Ingresos no operacionales', type: 'ingreso' },
  { code: '4225', name: 'Comisiones recibidas', group: 'Ingresos no operacionales', type: 'ingreso' },
  { code: '4230', name: 'Honorarios recibidos', group: 'Ingresos no operacionales', type: 'ingreso' },
  { code: '4235', name: 'Otros servicios prestados', group: 'Ingresos no operacionales', type: 'ingreso' },
  { code: '4250', name: 'Recuperaciones', group: 'Ingresos no operacionales', type: 'ingreso' },
  { code: '4295', name: 'Ingresos diversos', group: 'Ingresos no operacionales', type: 'ingreso' },
  { code: '429509', name: 'Subvenciones y auxilios recibidos', group: 'Ingresos no operacionales', type: 'ingreso' },

  // --- CLASE 5 Y 6: GASTOS Y COSTOS ---
  { code: '5105', name: 'Gastos de personal', group: 'Gastos de administración', type: 'gasto' },
  { code: '510506', name: 'Sueldos y salarios', group: 'Gastos de administración', type: 'gasto' },
  { code: '510527', name: 'Auxilio de transporte', group: 'Gastos de administración', type: 'gasto' },
  { code: '510530', name: 'Cesantías', group: 'Gastos de administración', type: 'gasto' },
  { code: '510536', name: 'Prima de servicios', group: 'Gastos de administración', type: 'gasto' },
  { code: '510539', name: 'Vacaciones', group: 'Gastos de administración', type: 'gasto' },
  { code: '510568', name: 'Aportes a ARL', group: 'Gastos de administración', type: 'gasto' },
  { code: '510569', name: 'Aportes a EPS (Salud)', group: 'Gastos de administración', type: 'gasto' },
  { code: '510570', name: 'Aportes a fondos de pensiones', group: 'Gastos de administración', type: 'gasto' },
  { code: '5110', name: 'Honorarios', group: 'Gastos de administración', type: 'gasto' },
  { code: '511025', name: 'Honorarios asesoría jurídica', group: 'Gastos de administración', type: 'gasto' },
  { code: '511030', name: 'Honorarios contables y revisoría fiscal', group: 'Gastos de administración', type: 'gasto' },
  { code: '5115', name: 'Impuestos asumidos', group: 'Gastos de administración', type: 'gasto' },
  { code: '511505', name: 'Impuesto de industria y comercio (ICA)', group: 'Gastos de administración', type: 'gasto' },
  { code: '511515', name: 'Impuesto predial', group: 'Gastos de administración', type: 'gasto' },
  { code: '5120', name: 'Arrendamientos', group: 'Gastos de administración', type: 'gasto' },
  { code: '5125', name: 'Contribuciones y afiliaciones', group: 'Gastos de administración', type: 'gasto' },
  { code: '5130', name: 'Seguros y pólizas', group: 'Gastos de administración', type: 'gasto' },
  { code: '5135', name: 'Servicios generales', group: 'Gastos de administración', type: 'gasto' },
  { code: '513505', name: 'Aseo y vigilancia', group: 'Gastos de administración', type: 'gasto' },
  { code: '513525', name: 'Acueducto y alcantarillado', group: 'Gastos de administración', type: 'gasto' },
  { code: '513530', name: 'Energía eléctrica', group: 'Gastos de administración', type: 'gasto' },
  { code: '513535', name: 'Teléfono, internet y nube', group: 'Gastos de administración', type: 'gasto' },
  { code: '513550', name: 'Transporte, fletes y mensajería', group: 'Gastos de administración', type: 'gasto' },
  { code: '5140', name: 'Gastos legales y notariales', group: 'Gastos de administración', type: 'gasto' },
  { code: '5145', name: 'Mantenimiento y reparaciones', group: 'Gastos de administración', type: 'gasto' },
  { code: '5150', name: 'Adecuación e instalación', group: 'Gastos de administración', type: 'gasto' },
  { code: '5155', name: 'Gastos de viaje y viáticos', group: 'Gastos de administración', type: 'gasto' },
  { code: '5160', name: 'Depreciaciones', group: 'Gastos de administración', type: 'gasto' },
  { code: '5165', name: 'Amortizaciones', group: 'Gastos de administración', type: 'gasto' },
  { code: '5195', name: 'Gastos diversos', group: 'Gastos de administración', type: 'gasto' },
  { code: '519525', name: 'Elementos de aseo y cafetería', group: 'Gastos de administración', type: 'gasto' },
  { code: '519530', name: 'Útiles, papelería y fotocopias', group: 'Gastos de administración', type: 'gasto' },
  { code: '519545', name: 'Taxis, buses y movilidad local', group: 'Gastos de administración', type: 'gasto' },
  { code: '519560', name: 'Alimentación y refrigerios', group: 'Gastos de administración', type: 'gasto' },

  { code: '5205', name: 'Gastos de personal operativo y programas', group: 'Gastos de operación y programas', type: 'gasto' },
  { code: '5210', name: 'Honorarios de programas y proyectos', group: 'Gastos de operación y programas', type: 'gasto' },
  { code: '523560', name: 'Publicidad, propaganda y difusión', group: 'Gastos de operación y programas', type: 'gasto' },
  { code: '5295', name: 'Otros gastos de programas sociales', group: 'Gastos de operación y programas', type: 'gasto' },

  { code: '5305', name: 'Gastos financieros', group: 'Gastos no operacionales', type: 'gasto' },
  { code: '530505', name: 'Gastos y comisiones bancarias', group: 'Gastos no operacionales', type: 'gasto' },
  { code: '530520', name: 'Intereses financieros', group: 'Gastos no operacionales', type: 'gasto' },
  { code: '530595', name: 'Gravamen a los movimientos financieros (4x1000)', group: 'Gastos no operacionales', type: 'gasto' },
  { code: '5315', name: 'Gastos extraordinarios', group: 'Gastos no operacionales', type: 'gasto' },
  { code: '539520', name: 'Multas, sanciones y litigios', group: 'Gastos no operacionales', type: 'gasto' },
  { code: '539525', name: 'Donaciones y ayudas otorgadas', group: 'Gastos no operacionales', type: 'gasto' },
  { code: '5405', name: 'Impuesto de renta y complementarios', group: 'Impuesto de renta', type: 'gasto' },

  { code: '6135', name: 'Costo de ventas de mercancías', group: 'Costos de operación', type: 'gasto' },
  { code: '6155', name: 'Costo de prestación de servicios', group: 'Costos de operación', type: 'gasto' },
  { code: '6160', name: 'Costo de programas educativos y sociales', group: 'Costos de operación', type: 'gasto' },
];

const CUSTOM_PUC_STORAGE_KEY = 'balanza-ulep-custom-puc-v1';

export function normalizeSearchText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export function inferAccountTypeFromCode(code: string): AccountType | null {
  const trimmed = code.trim();
  if (!trimmed) return null;
  const first = trimmed[0];
  if (first === '1') return 'activo';
  if (first === '2') return 'pasivo';
  if (first === '3') return 'patrimonio';
  if (first === '4') return 'ingreso';
  if (first === '5' || first === '6' || first === '7') return 'gasto';
  return null;
}

export function resolveUniqueCode(preferredCode: string, existingCodes: Set<string>): string {
  const clean = preferredCode.trim().toUpperCase();
  if (!clean) return '1105';
  if (!existingCodes.has(clean)) return clean;

  // Try standard PUC 2-digit auxiliary sub-accounts (e.g., 1110 -> 111005, 111010, ...)
  if (/^\d{4}$/.test(clean)) {
    for (let suffix = 5; suffix <= 95; suffix += 5) {
      const candidate = `${clean}${String(suffix).padStart(2, '0')}`;
      if (!existingCodes.has(candidate)) return candidate;
    }
  }

  // If 6 digits, increment last two digits (e.g., 111005 -> 111006, 111007...)
  if (/^\d{6}$/.test(clean)) {
    const baseNum = Number(clean);
    for (let offset = 1; offset <= 99; offset += 1) {
      const candidate = String(baseNum + offset);
      if (!existingCodes.has(candidate)) return candidate;
    }
  }

  // Generic numeric fallback
  const numeric = Number(clean.replace(/\D/g, ''));
  if (Number.isFinite(numeric) && numeric > 0) {
    for (let offset = 1; offset <= 500; offset += 1) {
      const candidate = String(numeric + offset);
      if (!existingCodes.has(candidate)) return candidate;
    }
  }

  return `${clean}-1`;
}

const KEYWORD_PREFIX_RULES: Array<{ type: AccountType; keywords: string[]; baseCode: string }> = [
  // Activos
  { type: 'activo', keywords: ['caja menor', 'cajas menores'], baseCode: '110510' },
  { type: 'activo', keywords: ['caja', 'efectivo'], baseCode: '1105' },
  { type: 'activo', keywords: ['ahorro'], baseCode: '1120' },
  {
    type: 'activo',
    keywords: ['banco', 'bancolombia', 'davivienda', 'bogota', 'bbva', 'occidente', 'popular', 'av villas', 'scotiabank', 'colpatria', 'itau', 'caja social'],
    baseCode: '1110',
  },
  { type: 'activo', keywords: ['nequi', 'daviplata', 'billetera', 'fondo', 'pse', 'bold', 'wompi', 'mercado pago'], baseCode: '1125' },
  { type: 'activo', keywords: ['cdt', 'inversion', 'fiducia', 'bono', 'accion'], baseCode: '1225' },
  { type: 'activo', keywords: ['cliente', 'cartera', 'por cobrar'], baseCode: '1305' },
  { type: 'activo', keywords: ['anticipo', 'avance'], baseCode: '1330' },
  { type: 'activo', keywords: ['retefuente', 'reteiva', 'reteica', 'retencion', 'impuesto'], baseCode: '1355' },
  { type: 'activo', keywords: ['inventario', 'mercancia', 'material', 'insumo'], baseCode: '1435' },
  { type: 'activo', keywords: ['computo', 'computador', 'portatil', 'servidor', 'tecnologia'], baseCode: '1528' },
  { type: 'activo', keywords: ['oficina', 'mueble', 'enser'], baseCode: '1524' },
  { type: 'activo', keywords: ['vehiculo', 'transporte', 'flota'], baseCode: '1540' },
  { type: 'activo', keywords: ['edificio', 'inmueble', 'terreno', 'sede'], baseCode: '1516' },
  { type: 'activo', keywords: ['software', 'licencia', 'marca'], baseCode: '1635' },

  // Pasivos
  { type: 'pasivo', keywords: ['credito', 'prestamo', 'pagare', 'tarjeta', 'banco'], baseCode: '2105' },
  { type: 'pasivo', keywords: ['proveedor'], baseCode: '2205' },
  { type: 'pasivo', keywords: ['reteiva'], baseCode: '2367' },
  { type: 'pasivo', keywords: ['reteica'], baseCode: '2368' },
  { type: 'pasivo', keywords: ['retencion', 'retefuente'], baseCode: '2365' },
  { type: 'pasivo', keywords: ['eps', 'arl', 'salud', 'pension', 'parafiscal', 'seguridad social'], baseCode: '2370' },
  { type: 'pasivo', keywords: ['iva', 'ventas'], baseCode: '2408' },
  { type: 'pasivo', keywords: ['ica', 'industria'], baseCode: '2412' },
  { type: 'pasivo', keywords: ['renta', 'dian', 'impuesto'], baseCode: '2404' },
  { type: 'pasivo', keywords: ['nomina', 'salario', 'cesantia', 'prima', 'vacacion'], baseCode: '2505' },
  { type: 'pasivo', keywords: ['anticipo', 'tercero'], baseCode: '2805' },

  // Patrimonio
  { type: 'patrimonio', keywords: ['donacion'], baseCode: '3210' },
  { type: 'patrimonio', keywords: ['reserva'], baseCode: '3305' },
  { type: 'patrimonio', keywords: ['excedente', 'utilidad', 'resultado'], baseCode: '3605' },
  { type: 'patrimonio', keywords: ['deficit', 'perdida'], baseCode: '3610' },
  { type: 'patrimonio', keywords: ['fondo', 'patrimonio', 'aporte', 'capital'], baseCode: '3130' },

  // Ingresos
  { type: 'ingreso', keywords: ['donacion', 'aporte', 'filantrop'], baseCode: '417005' },
  { type: 'ingreso', keywords: ['convenio', 'subvencion', 'proyecto', 'auxilio', 'beca'], baseCode: '417010' },
  { type: 'ingreso', keywords: ['cuota', 'afiliacion', 'membresia'], baseCode: '417015' },
  { type: 'ingreso', keywords: ['evento', 'taller', 'curso', 'capacitacion', 'formacion'], baseCode: '417020' },
  { type: 'ingreso', keywords: ['interes', 'rendimiento', 'financiero'], baseCode: '4210' },
  { type: 'ingreso', keywords: ['arriendo', 'alquiler'], baseCode: '4220' },
  { type: 'ingreso', keywords: ['venta', 'comercio'], baseCode: '4135' },
  { type: 'ingreso', keywords: ['servicio', 'consultoria', 'asesoria'], baseCode: '4155' },

  // Gastos y Costos
  { type: 'gasto', keywords: ['nomina', 'salario', 'sueldo', 'personal', 'empleado'], baseCode: '5105' },
  { type: 'gasto', keywords: ['honorario', 'contador', 'abogado', 'revisor', 'asesor'], baseCode: '5110' },
  { type: 'gasto', keywords: ['impuesto', 'predial', 'ica'], baseCode: '5115' },
  { type: 'gasto', keywords: ['arriendo', 'arrendamiento', 'alquiler', 'canon'], baseCode: '5120' },
  { type: 'gasto', keywords: ['seguro', 'poliza'], baseCode: '5130' },
  { type: 'gasto', keywords: ['internet', 'telefono', 'celular', 'nube', 'hosting', 'software', 'saas'], baseCode: '513535' },
  { type: 'gasto', keywords: ['energia', 'luz'], baseCode: '513530' },
  { type: 'gasto', keywords: ['agua', 'acueducto'], baseCode: '513525' },
  { type: 'gasto', keywords: ['aseo', 'vigilancia', 'cafeteria'], baseCode: '513505' },
  { type: 'gasto', keywords: ['transporte', 'flete', 'mensajeria', 'envio', 'domicilio'], baseCode: '513550' },
  { type: 'gasto', keywords: ['servicio'], baseCode: '5135' },
  { type: 'gasto', keywords: ['notaria', 'camara', 'legal', 'registro'], baseCode: '5140' },
  { type: 'gasto', keywords: ['mantenimiento', 'reparacion'], baseCode: '5145' },
  { type: 'gasto', keywords: ['viaje', 'viatico', 'hotel', 'tiquete', 'vuelo'], baseCode: '5155' },
  { type: 'gasto', keywords: ['papeleria', 'utiles', 'impresion'], baseCode: '519530' },
  { type: 'gasto', keywords: ['alimentacion', 'refrigerio', 'almuerzo', 'catering'], baseCode: '519560' },
  { type: 'gasto', keywords: ['publicidad', 'marketing', 'pauta', 'redes', 'difusion'], baseCode: '523560' },
  { type: 'gasto', keywords: ['4x1000', 'gmf', 'gravamen'], baseCode: '530595' },
  { type: 'gasto', keywords: ['bancario', 'comision', 'cuota de manejo', 'financiero', 'interes'], baseCode: '530505' },
  { type: 'gasto', keywords: ['donacion', 'ayuda', 'subsidio', 'beca'], baseCode: '539525' },
  { type: 'gasto', keywords: ['costo'], baseCode: '6155' },
];

const DEFAULT_BASE_BY_TYPE: Record<AccountType, string> = {
  activo: '1105',
  pasivo: '2335',
  patrimonio: '3130',
  ingreso: '4170',
  gasto: '5195',
};

export function suggestCodeForAccount(
  type: AccountType,
  existingCodes: Set<string>,
  accountName?: string
): string {
  const normalizedName = normalizeSearchText(accountName ?? '');

  if (normalizedName.length >= 2) {
    // 1. Check exact name match in official PUC catalog for this type
    const exactInType = PUC_COLOMBIA_CATALOG.find(
      (item) => item.type === type && normalizeSearchText(item.name) === normalizedName
    );
    if (exactInType) {
      return resolveUniqueCode(exactInType.code, existingCodes);
    }

    // 2. Check semantic PUC group keywords for this type
    for (const rule of KEYWORD_PREFIX_RULES) {
      if (rule.type !== type) continue;
      if (rule.keywords.some((kw) => normalizedName.includes(kw))) {
        return resolveUniqueCode(rule.baseCode, existingCodes);
      }
    }
  }

  return resolveUniqueCode(DEFAULT_BASE_BY_TYPE[type], existingCodes);
}

export function loadCustomPucItems(): PucCatalogItem[] {
  try {
    const raw = window.localStorage.getItem(CUSTOM_PUC_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is PucCatalogItem =>
        item &&
        typeof item.code === 'string' &&
        typeof item.name === 'string' &&
        typeof item.type === 'string'
    );
  } catch {
    return [];
  }
}

export function saveCustomPucItem(item: PucCatalogItem): PucCatalogItem[] {
  const current = loadCustomPucItems();
  const normalizedTarget = normalizeSearchText(item.name);
  const exists = current.some(
    (entry) =>
      entry.type === item.type && normalizeSearchText(entry.name) === normalizedTarget
  );
  const next = exists
    ? current.map((entry) =>
        entry.type === item.type && normalizeSearchText(entry.name) === normalizedTarget
          ? { ...item, custom: true }
          : entry
      )
    : [{ ...item, custom: true }, ...current].slice(0, 60);

  try {
    window.localStorage.setItem(CUSTOM_PUC_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
  return next;
}
