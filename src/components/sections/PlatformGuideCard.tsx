import { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CalendarClock,
  ChevronDown,
  ChevronUp,
  FileText,
  FolderTree,
  LayoutDashboard,
  PieChart,
  Settings,
  ShieldCheck,
  Table2,
  Users,
  Wallet,
} from 'lucide-react';
import type { SectionId } from '../../types/accounting';

import imgDashboard from '../../assets/images/guide_dashboard_overview_1797536295237.jpg';
import imgLedger from '../../assets/images/guide_ledger_entries_1797536298457.jpg';
import imgAccountingTable from '../../assets/images/guide_accounting_table_1797536296626.jpg';
import imgInvoicing from '../../assets/images/guide_invoicing_billing_1797536298825.jpg';
import imgBudgetsCalendar from '../../assets/images/guide_budgets_calendar_1797536300485.jpg';
import imgReportsTeam from '../../assets/images/guide_reports_team_1797536298446.jpg';

interface PlatformGuideCardProps {
  isAdmin: boolean;
  onNavigate: (section: SectionId) => void;
}

interface GuideCue {
  label: string;
  detail: string;
}

interface GuidePart {
  id: string;
  number: string;
  shortLabel: string;
  title: string;
  menuPath: string;
  summary: string;
  image?: string;
  imageAlt: string;
  icon: typeof LayoutDashboard;
  targetSection: SectionId;
  actionLabel: string;
  steps: string[];
  visualCues: GuideCue[];
  quickTip: string;
}

function GuideImage({
  src,
  alt,
  title,
  icon: Icon,
  isSyncSchematic,
}: {
  src?: string;
  alt: string;
  title: string;
  icon: typeof LayoutDashboard;
  isSyncSchematic?: boolean;
}) {
  const [failed, setFailed] = useState(false);

  if (src && !failed) {
    return (
      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl border border-slate-200/80 bg-slate-50">
        <img
          src={src}
          alt={alt}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="w-full h-full object-cover"
        />
      </div>
    );
  }

  if (isSyncSchematic) {
    return (
      <div
        role="img"
        aria-label={alt}
        className="relative aspect-[4/3] w-full overflow-hidden rounded-xl border border-slate-200/80 bg-gradient-to-br from-slate-50 via-white to-blue-50/70 p-6 flex flex-col justify-between"
      >
        <div className="flex items-center justify-between text-xs text-slate-500">
          <span className="font-medium text-slate-700">Sincronización y configuración</span>
          <span className="font-mono tabular-nums text-[#1D4ED8]">FUNDACION ULEP</span>
        </div>

        <svg
          viewBox="0 0 360 150"
          className="w-full h-auto my-2"
          aria-hidden="true"
        >
          <rect
            x="16"
            y="24"
            width="104"
            height="102"
            rx="10"
            fill="#FFFFFF"
            stroke="#CBD5E1"
            strokeWidth="1.5"
          />
          <rect x="28" y="40" width="54" height="8" rx="4" fill="#1D4ED8" />
          <rect x="28" y="58" width="80" height="6" rx="3" fill="#CBD5E1" />
          <rect x="28" y="72" width="68" height="6" rx="3" fill="#E2E8F0" />
          <rect x="28" y="92" width="80" height="20" rx="6" fill="#EFF6FF" stroke="#BFDBFE" />

          <path
            d="M128 62 H232"
            stroke="#1D4ED8"
            strokeWidth="2"
            strokeDasharray="4 4"
            fill="none"
          />
          <polygon points="232,62 224,57 224,67" fill="#1D4ED8" />
          <path
            d="M232 88 H128"
            stroke="#64748B"
            strokeWidth="2"
            strokeDasharray="4 4"
            fill="none"
          />
          <polygon points="128,88 136,83 136,93" fill="#64748B" />

          <circle cx="180" cy="75" r="22" fill="#1D4ED8" />
          <path
            d="M172 75 L178 81 L189 69"
            stroke="#FFFFFF"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />

          <rect
            x="240"
            y="24"
            width="104"
            height="102"
            rx="10"
            fill="#FFFFFF"
            stroke="#CBD5E1"
            strokeWidth="1.5"
          />
          <rect x="252" y="40" width="62" height="8" rx="4" fill="#0F172A" />
          <rect x="252" y="58" width="80" height="6" rx="3" fill="#CBD5E1" />
          <rect x="252" y="72" width="64" height="6" rx="3" fill="#E2E8F0" />
          <rect x="252" y="92" width="80" height="20" rx="6" fill="#F8FAFC" stroke="#CBD5E1" />
        </svg>

        <div className="flex items-center justify-between text-[11px] text-slate-500 border-t border-slate-200/70 pt-3">
          <span>Datos institucionales</span>
          <span>Guardado automático en vivo</span>
        </div>
      </div>
    );
  }

  return (
    <div
      role="img"
      aria-label={alt}
      className="aspect-[4/3] w-full rounded-xl border border-slate-200/80 bg-gradient-to-br from-slate-50 to-blue-50/60 flex flex-col items-center justify-center p-6 text-center gap-3"
    >
      <div className="w-11 h-11 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-[#1D4ED8]">
        <Icon className="w-5 h-5" />
      </div>
      <p className="text-xs font-medium text-slate-700">{title}</p>
    </div>
  );
}

export function PlatformGuideCard({ isAdmin, onNavigate }: PlatformGuideCardProps) {
  const [expanded, setExpanded] = useState(true);
  const [viewMode, setViewMode] = useState<'modulo' | 'completa'>('modulo');
  const [selectedIndex, setSelectedIndex] = useState(0);

  const guideParts: GuidePart[] = [
    {
      id: 'panel-control',
      number: '01',
      shortLabel: 'Panel de Control',
      title: 'Panel de Control y Flujo Mensual',
      menuPath: 'Menú lateral · Principal / Panel de Control',
      summary:
        'Es la pantalla principal de FUNDACION ULEP. Reúne los indicadores financieros clave, el comportamiento mensual de ingresos frente a gastos y accesos rápidos para operar sin cambiar de vista.',
      image: imgDashboard,
      imageAlt: 'Escritorio financiero con gráfico comparativo de ingresos y gastos mensuales',
      icon: LayoutDashboard,
      targetSection: 'resumen',
      actionLabel: 'Ir al Panel de Control',
      steps: [
        'Revisa la fila superior de 4 indicadores: Ingresos acumulados, Gastos acumulados, Resultado neto (con margen y liquidez estimada) y Cuentas por cobrar.',
        'Consulta la gráfica "Flujo de efectivo por periodo" para comparar las barras azules (ingresos) frente a las grises (gastos) de los últimos meses.',
        'Analiza "Distribución de gastos" a la derecha para detectar en qué rubros se concentra el mayor porcentaje de egresos.',
        'Usa las tres pestañas inferiores (Asientos recientes, Control presupuestal y Agenda fiscal) para conciliar asientos o marcar obligaciones cumplidas con un clic.',
      ],
      visualCues: [
        {
          label: 'Botón azul superior derecho',
          detail: 'Permite crear un nuevo asiento, factura o registro según la sección activa.',
        },
        {
          label: 'Menú lateral izquierdo',
          detail: 'Muestra los contadores activos de cada módulo para ubicar la información rápido.',
        },
        {
          label: 'Barras azules y grises',
          detail: 'Azul identifica ingresos; gris identifica gastos operativos vigentes.',
        },
        {
          label: 'Acción "Conciliar" / "Completar"',
          detail: 'Actualiza el estado directamente desde la tabla sin abrir formularios extra.',
        },
      ],
      quickTip:
        'Todos los totales del Panel de Control excluyen automáticamente los asientos en estado Anulado y se recalculan en tiempo real.',
    },
    {
      id: 'libro-diario',
      number: '02',
      shortLabel: 'Libro Diario',
      title: 'Libro Diario y Registro de Asientos',
      menuPath: 'Menú lateral · Contenido Administrable / Libro Diario',
      summary:
        'Aquí se registran todos los ingresos y gastos de la fundación. Cada movimiento queda vinculado a una cuenta contable, categoría, fecha, importe y estado de conciliación.',
      image: imgLedger,
      imageAlt: 'Libro diario contable abierto con columnas de fecha, concepto, débito y crédito',
      icon: BookOpen,
      targetSection: 'libro-diario',
      actionLabel: 'Abrir Libro Diario',
      steps: [
        'Haz clic en el botón "Nuevo asiento" en la barra superior o dentro del módulo.',
        'Elige el tipo de movimiento (Ingreso o Gasto), asigna fecha, cuenta bancaria o caja, categoría y concepto claro.',
        'Ingresa el valor y, si aplica, selecciona un contacto del directorio, número de referencia o tasa de IVA.',
        'Guarda el asiento. Después podrás filtrarlo por texto, tipo o estado, editarlo, conciliarlo o anularlo sin perder trazabilidad.',
      ],
      visualCues: [
        {
          label: 'Estado Registrado (ámbar)',
          detail: 'Movimiento cargado pendiente de validación contra extracto o soporte.',
        },
        {
          label: 'Estado Conciliado (verde)',
          detail: 'Movimiento verificado y confirmado dentro de la contabilidad.',
        },
        {
          label: 'Estado Anulado (rojo / tachado)',
          detail: 'Conserva historial pero deja de sumar en totales y reportes.',
        },
        {
          label: 'Filtros superiores',
          detail: 'Permiten buscar por descripción, tipo de movimiento o estado en segundos.',
        },
      ],
      quickTip:
        'Registra primero tus cuentas en Plan de Cuentas si necesitas separar caja menor, cuenta bancaria principal o fondos específicos.',
    },
    {
      id: 'cuadro-contable',
      number: '03',
      shortLabel: 'Cuadro Contable',
      title: 'Cuadro Contable (Débito y Crédito)',
      menuPath: 'Menú lateral · Contenido Administrable / Cuadro Contable',
      summary:
        'Resume todos los asientos vigentes en una tabla limpia de 3 columnas —Concepto, Débito (Ingresa) y Crédito (Sale)— diseñada para revisión rápida, edición directa y exportación.',
      image: imgAccountingTable,
      imageAlt: 'Cuadro contable de doble columna con totales alineados y calculadora',
      icon: Table2,
      targetSection: 'cuadro-contable',
      actionLabel: 'Abrir Cuadro Contable',
      steps: [
        'Selecciona el periodo deseado en la barra de filtros: Todos, Día, Mes, Año o De fecha a fecha.',
        'Identifica las entradas en la columna "Débito (Ingresa)" y las salidas en "Crédito (Sale)", junto con los totales y saldo neto al pie de la tabla.',
        'Haz doble clic sobre cualquier fila si necesitas corregir el concepto, la fecha, el tipo o el valor directamente sin salir del cuadro.',
        'Usa "Descargar CSV" para abrir la tabla en Excel o "Imprimir / PDF" para generar un documento listo para archivo o entrega.',
      ],
      visualCues: [
        {
          label: '3 columnas principales',
          detail: 'Concepto (con fecha y cuenta), Débito (Ingresa) y Crédito (Sale).',
        },
        {
          label: 'Doble clic en una fila',
          detail: 'Habilita edición en línea inmediata con botones de Guardar o Cancelar.',
        },
        {
          label: 'Selector de rango de fechas',
          detail: 'Filtra cortes diarios, mensuales, anuales o personalizados al instante.',
        },
        {
          label: 'Botones CSV e Imprimir / PDF',
          detail: 'Exportan exactamente los movimientos que estén visibles con el filtro activo.',
        },
      ],
      quickTip:
        'Cualquier corrección hecha con doble clic en el Cuadro Contable se refleja al instante en el Libro Diario, el Panel de Control y los Estados Financieros.',
    },
    {
      id: 'facturacion-directorio',
      number: '04',
      shortLabel: 'Facturación y Directorio',
      title: 'Facturación y Directorio de Terceros',
      menuPath: 'Menú lateral · Facturación y Directorio',
      summary:
        'Centraliza clientes, donantes y proveedores en el Directorio para emitir facturas organizadas con ítems, impuestos, fechas de vencimiento y control de cobro.',
      image: imgInvoicing,
      imageAlt: 'Carpetas institucionales de facturación y comprobantes contables',
      icon: FileText,
      targetSection: 'facturacion',
      actionLabel: 'Abrir Facturación',
      steps: [
        'Registra primero tus clientes o proveedores en "Directorio" indicando nombre, identificación/NIT, correo, teléfono y tipo de relación.',
        'En "Facturación", pulsa "Nueva factura", selecciona el tercero, agrega las líneas de concepto con cantidad, precio unitario e IVA.',
        'Controla el ciclo de vida de cada factura cambiando su estado: Borrador → Enviada → Pagada (o Vencida / Anulada).',
        'Abre el detalle de cualquier factura para revisarla o imprimirla con los datos institucionales y NIT de la fundación.',
      ],
      visualCues: [
        {
          label: 'Directorio (ícono de usuarios)',
          detail: 'Muestra el historial de facturas y movimientos asociados a cada contacto.',
        },
        {
          label: 'Cuentas por cobrar',
          detail: 'Las facturas en estado Enviada o Vencida alimentan el indicador del inicio.',
        },
        {
          label: 'Cálculo automático de IVA',
          detail: 'Aplica la tasa configurada en Configuración y suma subtotales al momento.',
        },
        {
          label: 'Vista imprimible',
          detail: 'Formato limpio sin menús laterales para guardar o entregar comprobantes.',
        },
      ],
      quickTip:
        'Mantener actualizados los terceros en Directorio evita digitar datos repetidos al crear facturas o asientos.',
    },
    {
      id: 'presupuestos-agenda',
      number: '05',
      shortLabel: 'Presupuestos y Agenda',
      title: 'Presupuestos y Agenda Fiscal',
      menuPath: 'Menú lateral · Presupuestos y Agenda Fiscal',
      summary:
        'Define topes mensuales por rubro de gasto para evitar sobrecostos y organiza en la Agenda Fiscal cada vencimiento tributario, nómina o cierre contable.',
      image: imgBudgetsCalendar,
      imageAlt: 'Calendario mensual minimalista con fecha marcada en azul para agenda fiscal',
      icon: CalendarClock,
      targetSection: 'presupuestos',
      actionLabel: 'Abrir Presupuestos',
      steps: [
        'En "Presupuestos", crea un límite mensual por categoría de gasto (por ejemplo: Operación, Nómina, Servicios o Logística).',
        'Supervisa las barras de avance: la plataforma suma los gastos vigentes de esa categoría y avisa si sigue "En rango" o pasó a "Excedido".',
        'En "Agenda Fiscal", pulsa "Nueva obligación" para programar fechas límite de impuestos, seguridad social, declaraciones o conciliaciones.',
        'Asigna prioridad (Alta, Media o Baja) y cambia el estado a En progreso o Completada conforme se cumpla cada compromiso.',
      ],
      visualCues: [
        {
          label: 'Barra azul vs. barra roja',
          detail: 'Azul indica ejecución dentro del tope; rojo señala presupuesto excedido.',
        },
        {
          label: 'Fechas vencidas en rojo',
          detail: 'Resaltan automáticamente las obligaciones cuya fecha límite ya pasó.',
        },
        {
          label: 'Contador en el menú lateral',
          detail: 'El número junto a Agenda Fiscal indica cuántas obligaciones siguen pendientes.',
        },
        {
          label: 'Botón "Completar"',
          detail: 'Marca la obligación como cumplida y actualiza el contador en vivo.',
        },
      ],
      quickTip:
        'Combina ambos módulos al inicio de cada mes para proyectar el techo de egresos y asegurar que ninguna fecha fiscal quede sin atender.',
    },
    {
      id: 'cuentas-estados',
      number: '06',
      shortLabel: 'Cuentas y Estados',
      title: 'Plan de Cuentas y Estados Financieros',
      menuPath: 'Menú lateral · Plan de Cuentas y Estados Financieros',
      summary:
        'Estructura el catálogo contable por naturaleza (Activo, Pasivo, Patrimonio, Ingreso y Gasto) y genera automáticamente el Estado de Resultados y el Balance General.',
      image: imgReportsTeam,
      imageAlt: 'Estados financieros encuadernados junto a dos computadores sincronizados',
      icon: PieChart,
      targetSection: 'reportes',
      actionLabel: 'Abrir Estados Financieros',
      steps: [
        'En "Plan de Cuentas", revisa o crea las cuentas necesarias con código, nombre, tipo contable y saldo inicial.',
        'En "Estados Financieros", elige el rango de análisis para consultar ingresos totales, egresos, utilidad o excedente neto y saldos por cuenta.',
        'Alterna entre la vista de Estado de Resultados y Balance General para verificar activos, pasivos y patrimonio.',
        'Usa la opción de impresión del módulo para exportar el reporte financiero en PDF con encabezado de FUNDACION ULEP y NIT.',
      ],
      visualCues: [
        {
          label: '5 naturalezas contables',
          detail: 'Activo, Pasivo, Patrimonio, Ingreso y Gasto claramente agrupados.',
        },
        {
          label: 'Saldos iniciales',
          detail: 'Los activos activos suman a la liquidez estimada en el Panel de Control.',
        },
        {
          label: 'Cifras alineadas (monoespaciadas)',
          detail: 'Facilitan comparar montos verticalmente sin perder precisión.',
        },
        {
          label: 'Impresión limpia',
          detail: 'Oculta el menú lateral y conserva únicamente el informe oficial.',
        },
      ],
      quickTip:
        'Antes de iniciar un nuevo ejercicio o migrar saldos bancarios, verifica los saldos iniciales en Plan de Cuentas para que la liquidez sea exacta.',
    },
    isAdmin
      ? {
          id: 'equipo-configuracion',
          number: '07',
          shortLabel: 'Accesos y Configuración',
          title: 'Correos Autorizados, Configuración y Tiempo Real',
          menuPath: 'Menú lateral · Análisis y Sistema',
          summary:
            'Administra qué cuentas de Google pueden acceder a la contabilidad compartida de FUNDACION ULEP, ajusta datos institucionales y trabaja de forma simultánea en tiempo real.',
          imageAlt: 'Diagrama de sincronización en tiempo real entre usuarios autorizados',
          icon: ShieldCheck,
          targetSection: 'correos-autorizados',
          actionLabel: 'Abrir Correos Autorizados',
          steps: [
            'En "Correos Autorizados", ingresa el correo de Google de un colaborador y una etiqueta opcional para darle acceso a la misma contabilidad.',
            'Desde esa misma lista puedes pausar temporalmente un acceso (Desactivar) o eliminarlo de inmediato; el cambio se aplica al instante.',
            'En "Configuración", actualiza el nombre de la entidad, NIT, moneda predeterminada y tasa de IVA que aplican a todos los reportes y facturas.',
            'Para salir de forma segura al terminar en un equipo compartido, utiliza el botón "Cerrar sesión" dentro de Configuración.',
          ],
          visualCues: [
            {
              label: 'Acceso compartido en vivo',
              detail: 'Todos los cambios se guardan y reflejan al instante en las sesiones conectadas.',
            },
            {
              label: 'Control exclusivo de administrador',
              detail: 'Solo la cuenta administradora visualiza y gestiona Correos Autorizados.',
            },
            {
              label: 'Perfil institucional y NIT',
              detail: 'Se muestran automáticamente en facturas, Cuadro Contable y reportes.',
            },
            {
              label: 'Sesión persistente',
              detail: 'La sesión permanece abierta al recargar la página hasta pulsar Cerrar sesión.',
            },
          ],
          quickTip:
            'Si dos o más personas registran movimientos a la vez, no hace falta recargar la página: las tablas y totales se actualizan solos.',
        }
      : {
          id: 'configuracion-tiempo-real',
          number: '07',
          shortLabel: 'Configuración y Tiempo Real',
          title: 'Configuración y Trabajo en Tiempo Real',
          menuPath: 'Menú lateral · Análisis y Sistema / Configuración',
          summary:
            'Personaliza los parámetros generales de la entidad, mantén tu sesión abierta al recargar la página y colabora simultáneamente con los demás miembros del equipo.',
          imageAlt: 'Diagrama de configuración y sincronización automática en tiempo real',
          icon: Settings,
          targetSection: 'configuracion',
          actionLabel: 'Abrir Configuración',
          steps: [
            'Entra a "Configuración" en la parte inferior del menú lateral para revisar o actualizar los datos de FUNDACION ULEP.',
            'Verifica el NIT, la moneda y la tasa de IVA predeterminada que se utilizan automáticamente en facturas y reportes.',
            'Trabaja con tranquilidad: cada asiento, factura, presupuesto u obligación se guarda al momento y se sincroniza con los demás usuarios conectados.',
            'Cuando necesites cerrar tu cuenta en este navegador, usa el botón "Cerrar sesión" ubicado dentro de Configuración.',
          ],
          visualCues: [
            {
              label: 'Guardado automático',
              detail: 'Cada creación, edición o cambio de estado se persiste de inmediato.',
            },
            {
              label: 'Sincronización en vivo',
              detail: 'Si otro usuario registra un dato, aparecerá en tu pantalla sin recargar.',
            },
            {
              label: 'Perfil de usuario (pie lateral)',
              detail: 'Muestra tu cuenta activa y abre Configuración con un solo clic.',
            },
            {
              label: 'Botón "Cerrar sesión"',
              detail: 'Ubicado dentro de Configuración para salir cuando lo decidas.',
            },
          ],
          quickTip:
            'Tu sesión queda abierta aunque recargues el navegador, permitiéndote continuar exactamente donde estabas.',
        },
  ];

  const activeIndex = Math.min(selectedIndex, guideParts.length - 1);
  const current = guideParts[activeIndex];
  const CurrentIcon = current.icon;

  const secondarySections: { label: string; section: SectionId; icon: typeof FolderTree }[] = [
    { label: 'Plan de Cuentas', section: 'plan-cuentas', icon: FolderTree },
    { label: 'Directorio', section: 'directorio', icon: Users },
    { label: 'Agenda Fiscal', section: 'obligaciones', icon: CalendarClock },
    { label: 'Presupuestos', section: 'presupuestos', icon: Wallet },
    { label: 'Configuración', section: 'configuracion', icon: Settings },
  ];

  return (
    <section
      aria-labelledby="platform-guide-title"
      className="glass-card rounded-2xl overflow-hidden no-print"
    >
      {/* Rectangle Header */}
      <div className="px-6 py-5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-xs text-slate-500 mb-1">
            <span>Manual interactivo</span>
            <span aria-hidden="true">·</span>
            <span>{guideParts.length} módulos explicados</span>
            <span aria-hidden="true">·</span>
            <span>FUNDACION ULEP</span>
          </div>
          <h2
            id="platform-guide-title"
            className="font-display text-lg font-semibold text-slate-900 tracking-tight"
          >
            Guía de la plataforma
          </h2>
          <p className="text-xs text-slate-500 mt-1 max-w-2xl">
            Identifica cada sección paso a paso con referencias visuales, estados y acciones
            directas para usar toda la plataforma contable sin confusiones.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {expanded && (
            <div className="inline-flex items-center p-1 bg-slate-100 rounded-xl">
              <button
                type="button"
                onClick={() => setViewMode('modulo')}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  viewMode === 'modulo'
                    ? 'bg-white text-[#1D4ED8] shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Por módulo
              </button>
              <button
                type="button"
                onClick={() => setViewMode('completa')}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  viewMode === 'completa'
                    ? 'bg-white text-[#1D4ED8] shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Ver guía completa
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            aria-expanded={expanded}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {expanded ? (
              <>
                <ChevronUp className="w-3.5 h-3.5" />
                Ocultar guía
              </>
            ) : (
              <>
                <ChevronDown className="w-3.5 h-3.5" />
                Mostrar guía
              </>
            )}
          </button>
        </div>
      </div>

      {expanded && (
        <>
          {viewMode === 'modulo' ? (
            <div>
              {/* Small Parts Interactive Index Strip */}
              <div className="px-6 py-3 border-b border-slate-200 bg-slate-50/60 overflow-x-auto">
                <div
                  role="tablist"
                  aria-label="Partes de la guía de la plataforma"
                  className="flex items-center gap-1.5 min-w-max"
                >
                  {guideParts.map((part, idx) => {
                    const isSelected = idx === activeIndex;
                    return (
                      <button
                        key={part.id}
                        type="button"
                        role="tab"
                        aria-selected={isSelected}
                        onClick={() => setSelectedIndex(idx)}
                        className={`px-3 py-2 rounded-xl text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          isSelected
                            ? 'bg-[#1D4ED8] text-white shadow-xs'
                            : 'text-slate-600 hover:bg-white hover:text-slate-900'
                        }`}
                      >
                        <span
                          className={`font-mono tabular-nums mr-1.5 ${
                            isSelected ? 'text-blue-100' : 'text-slate-400'
                          }`}
                        >
                          {part.number}.
                        </span>
                        {part.shortLabel}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Active Module Detailed Breakdown */}
              <div className="p-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                {/* Left Column: Image + Quick Visual Identification */}
                <div className="lg:col-span-5 space-y-5">
                  <GuideImage
                    src={current.image}
                    alt={current.imageAlt}
                    title={current.title}
                    icon={CurrentIcon}
                    isSyncSchematic={!current.image}
                  />

                  <div className="pt-4 border-t border-slate-200">
                    <p className="text-xs font-semibold text-slate-900 mb-3">
                      Partes clave para identificar en pantalla
                    </p>
                    <dl className="divide-y divide-slate-100">
                      {current.visualCues.map((cue) => (
                        <div key={cue.label} className="py-2.5 first:pt-0 last:pb-0">
                          <dt className="text-xs font-medium text-[#1D4ED8]">{cue.label}</dt>
                          <dd className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                            {cue.detail}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                </div>

                {/* Right Column: Step-by-Step Specification */}
                <div className="lg:col-span-7 flex flex-col justify-between space-y-6">
                  <div className="space-y-5">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mb-1.5">
                        <span className="font-mono tabular-nums text-[#1D4ED8] font-medium">
                          Parte {current.number} de 0{guideParts.length}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{current.menuPath}</span>
                      </div>
                      <h3 className="font-display text-xl font-semibold text-slate-900 tracking-tight">
                        {current.title}
                      </h3>
                      <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                        {current.summary}
                      </p>
                    </div>

                    {/* Numbered Steps */}
                    <div className="pt-4 border-t border-slate-200">
                      <p className="text-xs font-semibold text-slate-900 mb-3.5">
                        Cómo usar esta sección paso a paso
                      </p>
                      <ol className="space-y-3">
                        {current.steps.map((step, stepIdx) => (
                          <li key={stepIdx} className="flex items-start gap-3">
                            <span className="w-6 h-6 rounded-lg bg-blue-50 text-[#1D4ED8] font-mono text-xs font-semibold tabular-nums flex items-center justify-center shrink-0 mt-0.5">
                              {stepIdx + 1}
                            </span>
                            <p className="text-sm text-slate-700 leading-relaxed">{step}</p>
                          </li>
                        ))}
                      </ol>
                    </div>

                    {/* Practical Note */}
                    <div className="pt-4 border-t border-slate-200">
                      <p className="text-xs text-slate-500 leading-relaxed">
                        <span className="font-semibold text-slate-800">Nota práctica: </span>
                        {current.quickTip}
                      </p>
                    </div>
                  </div>

                  {/* Action & Pagination Footer */}
                  <div className="pt-5 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setSelectedIndex((prev) =>
                            prev === 0 ? guideParts.length - 1 : prev - 1
                          )
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <ArrowLeft className="w-3.5 h-3.5" />
                        Anterior
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setSelectedIndex((prev) =>
                            prev === guideParts.length - 1 ? 0 : prev + 1
                          )
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        Siguiente
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => onNavigate(current.targetSection)}
                      className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <CurrentIcon className="w-3.5 h-3.5" />
                      {current.actionLabel}
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            /* Full Guide Overview Grid */
            <div className="divide-y divide-slate-200">
              {guideParts.map((part, idx) => {
                const PartIcon = part.icon;
                return (
                  <article
                    key={part.id}
                    className="p-6 grid grid-cols-1 md:grid-cols-12 gap-6 items-start"
                  >
                    <div className="md:col-span-4">
                      <GuideImage
                        src={part.image}
                        alt={part.imageAlt}
                        title={part.title}
                        icon={PartIcon}
                        isSyncSchematic={!part.image}
                      />
                    </div>

                    <div className="md:col-span-8 space-y-4">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <p className="text-xs text-slate-500">
                            <span className="font-mono tabular-nums text-[#1D4ED8] font-medium">
                              {part.number}.
                            </span>{' '}
                            {part.menuPath}
                          </p>
                          <h3 className="font-display text-base font-semibold text-slate-900 mt-0.5">
                            {part.title}
                          </h3>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedIndex(idx);
                              setViewMode('modulo');
                            }}
                            className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl transition-colors whitespace-nowrap cursor-pointer"
                          >
                            Ver detalle
                          </button>
                          <button
                            type="button"
                            onClick={() => onNavigate(part.targetSection)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#1D4ED8] hover:bg-blue-50 rounded-xl transition-colors whitespace-nowrap cursor-pointer"
                          >
                            Abrir módulo
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <p className="text-xs text-slate-600 leading-relaxed">{part.summary}</p>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-slate-100">
                        <div>
                          <p className="text-xs font-semibold text-slate-800 mb-2">
                            Pasos principales
                          </p>
                          <ol className="space-y-1.5 text-xs text-slate-600">
                            {part.steps.map((step, sIdx) => (
                              <li key={sIdx} className="leading-relaxed">
                                <span className="font-mono tabular-nums text-[#1D4ED8] font-medium mr-1.5">
                                  {sIdx + 1}.
                                </span>
                                {step}
                              </li>
                            ))}
                          </ol>
                        </div>

                        <div>
                          <p className="text-xs font-semibold text-slate-800 mb-2">
                            Identificadores clave
                          </p>
                          <ul className="space-y-1.5 text-xs text-slate-600">
                            {part.visualCues.map((cue) => (
                              <li key={cue.label} className="leading-relaxed">
                                <span className="font-medium text-slate-800">{cue.label}: </span>
                                {cue.detail}
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {/* Direct Quick-Access Directory Strip */}
          <div className="px-6 py-4 bg-slate-50/70 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-slate-500">Accesos directos a módulos secundarios:</span>
            <div className="flex flex-wrap items-center gap-2">
              {secondarySections.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.section}
                    type="button"
                    onClick={() => onNavigate(item.section)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white hover:bg-blue-50 hover:text-[#1D4ED8] border border-slate-200 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Icon className="w-3.5 h-3.5" />
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>
        </>
      )}
    </section>
  );
}
