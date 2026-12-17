import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import {
  ACCOUNT_TYPE_LABELS,
  BLUEPRINT_RULES,
  formatCurrency,
  type Account,
  type AccountType,
  type CurrencyCode,
  type Transaction,
} from '../../types/accounting';
import type { AccountInput } from '../../hooks/useAccountingWorkspace';
import {
  inferAccountTypeFromCode,
  loadCustomPucItems,
  normalizeSearchText,
  PUC_CLASS_LABEL,
  PUC_COLOMBIA_CATALOG,
  resolveUniqueCode,
  saveCustomPucItem,
  suggestCodeForAccount,
  type PucCatalogItem,
} from '../../data/pucColombia';

interface AccountsSectionProps {
  currency: CurrencyCode;
  accounts: Account[];
  transactions: Transaction[];
  busy: boolean;
  openCreateSignal: number;
  onCreate: (input: AccountInput) => Promise<void>;
  onUpdate: (id: string, input: AccountInput) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

const ACCOUNT_TYPES: AccountType[] = ['activo', 'pasivo', 'patrimonio', 'ingreso', 'gasto'];

export function AccountsSection({
  currency,
  accounts,
  transactions,
  busy,
  openCreateSignal,
  onCreate,
  onUpdate,
  onDelete,
}: AccountsSectionProps) {
  const [typeFilter, setTypeFilter] = useState<'todas' | AccountType>('todas');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Account | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [customCatalog, setCustomCatalog] = useState<PucCatalogItem[]>(() =>
    loadCustomPucItems()
  );
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [showAllClasses, setShowAllClasses] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(0);
  const [codeManuallyEdited, setCodeManuallyEdited] = useState(false);
  const [nameAutoFilled, setNameAutoFilled] = useState(false);
  const comboboxRef = useRef<HTMLDivElement | null>(null);

  const [form, setForm] = useState<AccountInput>({
    code: '',
    name: '',
    type: 'activo',
    openingBalance: 0,
    active: true,
  });

  const existingCodes = useMemo(() => {
    const set = new Set<string>();
    for (const acc of accounts) {
      if (editing && acc.id === editing.id) continue;
      set.add(acc.code.toUpperCase());
    }
    return set;
  }, [accounts, editing]);

  const fullCatalog = useMemo(() => {
    const seen = new Set<string>();
    const merged: PucCatalogItem[] = [];

    for (const item of customCatalog) {
      const key = `${item.type}::${normalizeSearchText(item.name)}`;
      if (!seen.has(key)) {
        seen.add(key);
        merged.push({ ...item, custom: true });
      }
    }

    for (const item of PUC_COLOMBIA_CATALOG) {
      const key = `${item.type}::${normalizeSearchText(item.name)}`;
      if (!seen.has(key)) {
        seen.add(key);
        merged.push(item);
      }
    }

    return merged;
  }, [customCatalog]);

  const filteredCatalog = useMemo(() => {
    const q = normalizeSearchText(form.name);
    const pool =
      q.length > 0 || showAllClasses
        ? fullCatalog
        : fullCatalog.filter((item) => item.type === form.type);

    if (!q) {
      return pool;
    }

    const matches = pool.filter(
      (item) =>
        normalizeSearchText(item.name).includes(q) ||
        normalizeSearchText(item.group).includes(q) ||
        item.code.toLowerCase().includes(q)
    );

    // Prioritize items matching the currently selected classification
    return matches.sort((a, b) => {
      const aSame = a.type === form.type ? 0 : 1;
      const bSame = b.type === form.type ? 0 : 1;
      if (aSame !== bSame) return aSame - bSame;
      return a.code.localeCompare(b.code);
    });
  }, [fullCatalog, form.name, form.type, showAllClasses]);

  const exactCatalogMatch = useMemo(() => {
    const q = normalizeSearchText(form.name);
    if (!q) return null;
    return (
      fullCatalog.find(
        (item) => item.type === form.type && normalizeSearchText(item.name) === q
      ) ?? null
    );
  }, [fullCatalog, form.name, form.type]);

  const suggestedCustomCode = useMemo(
    () => suggestCodeForAccount(form.type, existingCodes, form.name),
    [form.type, existingCodes, form.name]
  );

  useEffect(() => {
    if (!dropdownOpen) return;
    const handleOutside = (event: MouseEvent) => {
      if (comboboxRef.current && !comboboxRef.current.contains(event.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [dropdownOpen]);

  useEffect(() => {
    setHighlightedIndex(0);
  }, [form.name, form.type, showAllClasses]);

  const openCreateModal = () => {
    const defaultType: AccountType = typeFilter === 'todas' ? 'activo' : typeFilter;
    const codesSet = new Set(accounts.map((a) => a.code.toUpperCase()));
    setEditing(null);
    setErrorMsg(null);
    setCodeManuallyEdited(false);
    setNameAutoFilled(false);
    setShowAllClasses(false);
    setDropdownOpen(false);
    setForm({
      code: suggestCodeForAccount(defaultType, codesSet),
      name: '',
      type: defaultType,
      openingBalance: 0,
      active: true,
    });
    setModalOpen(true);
  };

  useEffect(() => {
    if (openCreateSignal > 0) {
      openCreateModal();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openCreateSignal]);

  const openEditModal = (acc: Account) => {
    setEditing(acc);
    setErrorMsg(null);
    setCodeManuallyEdited(true);
    setNameAutoFilled(false);
    setShowAllClasses(false);
    setDropdownOpen(false);
    setForm({
      code: acc.code,
      name: acc.name,
      type: acc.type,
      openingBalance: acc.openingBalance,
      active: acc.active,
    });
    setModalOpen(true);
  };

  const handleSelectCatalogItem = (item: PucCatalogItem) => {
    const nextCode = resolveUniqueCode(item.code, existingCodes);
    setCodeManuallyEdited(false);
    setNameAutoFilled(true);
    setForm((prev) => ({
      ...prev,
      type: item.type,
      name: item.name,
      code: nextCode,
    }));
    setDropdownOpen(false);
  };

  const handleAddCustomOption = () => {
    const trimmed = form.name.trim();
    if (trimmed.length < 2) return;
    const codeToUse = codeManuallyEdited
      ? form.code.trim().toUpperCase() || suggestedCustomCode
      : suggestedCustomCode;

    const newItem: PucCatalogItem = {
      code: codeToUse,
      name: trimmed,
      group: 'Cuenta personalizada',
      type: form.type,
      custom: true,
    };

    const updated = saveCustomPucItem(newItem);
    setCustomCatalog(updated);
    setCodeManuallyEdited(false);
    setNameAutoFilled(false);
    setForm((prev) => ({
      ...prev,
      name: trimmed,
      code: codeToUse,
    }));
    setDropdownOpen(false);
  };

  const handleTypeChange = (nextType: AccountType) => {
    setCodeManuallyEdited(false);
    setForm((prev) => {
      const nextCode = suggestCodeForAccount(nextType, existingCodes, prev.name);
      return {
        ...prev,
        type: nextType,
        code: nextCode,
      };
    });
  };

  const handleNameInputChange = (nextName: string) => {
    setNameAutoFilled(false);
    setDropdownOpen(true);
    setForm((prev) => {
      if (codeManuallyEdited) {
        return { ...prev, name: nextName };
      }
      const nextCode = suggestCodeForAccount(prev.type, existingCodes, nextName);
      return {
        ...prev,
        name: nextName,
        code: nextCode,
      };
    });
  };

  const handleCodeInputChange = (rawCode: string) => {
    const cleaned = rawCode.toUpperCase().replace(/[^0-9A-Z.-]/g, '');
    setCodeManuallyEdited(true);

    const inferredType = inferAccountTypeFromCode(cleaned);
    const matchedCatalog = fullCatalog.find((item) => item.code.toUpperCase() === cleaned);

    setForm((prev) => ({
      ...prev,
      code: cleaned,
      type: matchedCatalog?.type ?? inferredType ?? prev.type,
      name:
        matchedCatalog && (prev.name.trim() === '' || nameAutoFilled)
          ? matchedCatalog.name
          : prev.name,
    }));

    if (matchedCatalog && (form.name.trim() === '' || nameAutoFilled)) {
      setNameAutoFilled(true);
    }
  };

  const handleNameKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!dropdownOpen && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
      setDropdownOpen(true);
      return;
    }
    if (!dropdownOpen) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightedIndex((prev) =>
        filteredCatalog.length > 0 ? Math.min(prev + 1, filteredCatalog.length - 1) : 0
      );
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightedIndex((prev) => Math.max(prev - 1, 0));
    } else if (e.key === 'Enter') {
      if (filteredCatalog.length > 0 && filteredCatalog[highlightedIndex]) {
        e.preventDefault();
        handleSelectCatalogItem(filteredCatalog[highlightedIndex]);
      } else if (form.name.trim().length >= 2 && !exactCatalogMatch) {
        e.preventDefault();
        handleAddCustomOption();
      }
    } else if (e.key === 'Escape') {
      setDropdownOpen(false);
    }
  };

  const movementsByAccount = useMemo(() => {
    const map = new Map<string, number>();
    for (const tx of transactions) {
      if (tx.status === 'anulado') continue;
      const delta = tx.type === 'ingreso' ? tx.amount : -tx.amount;
      map.set(tx.accountId, (map.get(tx.accountId) ?? 0) + delta);
    }
    return map;
  }, [transactions]);

  const filtered = useMemo(() => {
    if (typeFilter === 'todas') return accounts;
    return accounts.filter((a) => a.type === typeFilter);
  }, [accounts, typeFilter]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    try {
      const trimmedName = form.name.trim();
      const trimmedCode = form.code.trim().toUpperCase();
      if (trimmedName.length >= 2 && !exactCatalogMatch) {
        const updated = saveCustomPucItem({
          code: trimmedCode || suggestedCustomCode,
          name: trimmedName,
          group: 'Cuenta personalizada',
          type: form.type,
          custom: true,
        });
        setCustomCatalog(updated);
      }
      if (editing) {
        await onUpdate(editing.id, form);
      } else {
        await onCreate(form);
      }
      setModalOpen(false);
    } catch (error) {
      setErrorMsg(error instanceof Error ? error.message : 'Error al guardar cuenta.');
    }
  };

  const handleDelete = async (acc: Account) => {
    setErrorMsg(null);
    try {
      await onDelete(acc.id);
    } catch (error) {
      setErrorMsg(error instanceof Error ? error.message : 'No se pudo eliminar la cuenta.');
    }
  };

  return (
    <div className="space-y-6">
      {errorMsg && !modalOpen && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-center justify-between">
          <span>{errorMsg}</span>
          <button
            type="button"
            onClick={() => setErrorMsg(null)}
            className="text-red-500 hover:text-red-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <section className="glass-card rounded-2xl overflow-hidden">
        <div className="p-4 sm:px-6 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex flex-wrap items-center p-1 bg-slate-100 rounded-xl gap-0.5">
            <button
              type="button"
              onClick={() => setTypeFilter('todas')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                typeFilter === 'todas'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Todas ({accounts.length})
            </button>
            {ACCOUNT_TYPES.map((type) => (
              <button
                key={type}
                type="button"
                onClick={() => setTypeFilter(type)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  typeFilter === type
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {ACCOUNT_TYPE_LABELS[type]}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-xl transition-colors whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Nueva cuenta
          </button>
        </div>

        {filtered.length === 0 ? (
          <div className="p-12 text-center">
            <p className="text-sm font-medium text-slate-900 mb-1">
              Sin cuentas registradas en esta clasificación
            </p>
            <p className="text-xs text-slate-500 mb-5">
              Define tu estructura contable de activos, pasivos, patrimonio, ingresos y gastos.
            </p>
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-xl cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Crear cuenta contable
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="py-3 px-6">Código</th>
                  <th className="py-3 px-4">Nombre de la cuenta</th>
                  <th className="py-3 px-4">Clasificación</th>
                  <th className="py-3 px-4">Estado</th>
                  <th className="py-3 px-4 text-right">Saldo inicial</th>
                  <th className="py-3 px-4 text-right">Movimientos</th>
                  <th className="py-3 px-4 text-right">Saldo actual</th>
                  <th className="py-3 px-6 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filtered.map((acc) => {
                  const movement = movementsByAccount.get(acc.id) ?? 0;
                  const currentBalance =
                    acc.type === 'gasto'
                      ? acc.openingBalance + Math.abs(movement)
                      : acc.openingBalance + movement;
                  return (
                    <tr key={acc.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3 px-6 font-mono text-xs font-semibold text-slate-900 whitespace-nowrap">
                        {acc.code}
                      </td>
                      <td className="py-3 px-4 font-medium text-slate-900">{acc.name}</td>
                      <td className="py-3 px-4 text-xs text-slate-600 whitespace-nowrap">
                        {ACCOUNT_TYPE_LABELS[acc.type]}
                      </td>
                      <td className="py-3 px-4 text-xs whitespace-nowrap">
                        <span
                          className={
                            acc.active
                              ? 'text-emerald-700 font-medium'
                              : 'text-slate-400 font-medium'
                          }
                        >
                          {acc.active ? 'Activa' : 'Inactiva'}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs text-slate-500 tabular-nums whitespace-nowrap">
                        {formatCurrency(acc.openingBalance, currency)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                        {formatCurrency(movement, currency)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-sm font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                        {formatCurrency(currentBalance, currency)}
                      </td>
                      <td className="py-3 px-6 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEditModal(acc)}
                            aria-label="Editar cuenta"
                            className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-md cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void handleDelete(acc)}
                            aria-label="Eliminar cuenta"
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
          <div className="glass-modal rounded-2xl w-full max-w-lg">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="font-display text-base font-semibold text-slate-900">
                {editing ? 'Editar cuenta contable' : 'Nueva cuenta contable'}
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

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Código PUC
                  </label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={BLUEPRINT_RULES.accountCodeMax}
                    value={form.code}
                    onChange={(e) => handleCodeInputChange(e.target.value)}
                    placeholder="1105"
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-200 rounded-xl focus:outline-none focus:border-[#1D4ED8]"
                  />
                </div>
                <div className="col-span-2">
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Clasificación
                  </label>
                  <select
                    value={form.type}
                    onChange={(e) => handleTypeChange(e.target.value as AccountType)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-[#1D4ED8] bg-white"
                  >
                    {ACCOUNT_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {PUC_CLASS_LABEL[t]}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Searchable PUC Account Type Combobox */}
              <div ref={comboboxRef} className="relative">
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-medium text-slate-700">
                    Tipo / Nombre de la cuenta (Catálogo PUC)
                  </label>
                  <span className="text-[11px] text-slate-400">
                    Busca o agrega una nueva
                  </span>
                </div>

                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={BLUEPRINT_RULES.accountNameMax}
                    value={form.name}
                    onFocus={() => setDropdownOpen(true)}
                    onChange={(e) => handleNameInputChange(e.target.value)}
                    onKeyDown={handleNameKeyDown}
                    placeholder="Buscar por nombre o código (ej. Bancos, Caja, Donaciones, 5105)..."
                    autoComplete="off"
                    className="w-full pl-9 pr-9 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-[#1D4ED8]"
                  />
                  <button
                    type="button"
                    tabIndex={-1}
                    aria-label="Desplegar catálogo de cuentas"
                    onClick={() => setDropdownOpen((prev) => !prev)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                  >
                    <ChevronDown
                      className={`w-4 h-4 transition-transform ${
                        dropdownOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                </div>

                {dropdownOpen && (
                  <div className="absolute left-0 right-0 mt-1.5 z-50 glass-modal rounded-2xl overflow-hidden">
                    {/* Dropdown filter header */}
                    <div className="px-3 py-2 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-2 text-[11px]">
                      <span className="text-slate-500 font-medium">
                        {filteredCatalog.length}{' '}
                        {filteredCatalog.length === 1 ? 'cuenta' : 'cuentas'} disponibles
                      </span>
                      <button
                        type="button"
                        onClick={() => setShowAllClasses((prev) => !prev)}
                        className="font-medium text-[#1D4ED8] hover:underline cursor-pointer"
                      >
                        {showAllClasses
                          ? `Solo ${ACCOUNT_TYPE_LABELS[form.type]}`
                          : 'Ver todo el PUC'}
                      </button>
                    </div>

                    {/* Add custom account option when typed text does not match */}
                    {form.name.trim().length >= 2 && !exactCatalogMatch && (
                      <button
                        type="button"
                        onMouseDown={(e) => {
                          e.preventDefault();
                          handleAddCustomOption();
                        }}
                        className="w-full px-3.5 py-2.5 text-left bg-blue-50/70 hover:bg-blue-50 border-b border-blue-100 flex items-center justify-between gap-2 transition-colors cursor-pointer"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <Plus className="w-3.5 h-3.5 text-[#1D4ED8] shrink-0" />
                          <span className="text-xs font-medium text-[#1D4ED8] truncate">
                            Agregar &ldquo;{form.name.trim()}&rdquo; como nueva cuenta
                          </span>
                        </div>
                        <span className="font-mono text-[11px] font-semibold text-[#1D4ED8] shrink-0">
                          {codeManuallyEdited && form.code.trim()
                            ? form.code.trim().toUpperCase()
                            : suggestedCustomCode}
                        </span>
                      </button>
                    )}

                    {/* Scrollable catalog items */}
                    <div className="max-h-56 overflow-y-auto divide-y divide-slate-100">
                      {filteredCatalog.length === 0 ? (
                        <div className="px-4 py-5 text-center text-xs text-slate-500">
                          No aparece en el catálogo PUC. Usa la opción superior para agregarla con
                          código <span className="font-mono font-semibold">{suggestedCustomCode}</span>.
                        </div>
                      ) : (
                        filteredCatalog.map((item, idx) => {
                          const isSelected =
                            normalizeSearchText(form.name) === normalizeSearchText(item.name) &&
                            form.type === item.type;
                          const isHighlighted = idx === highlightedIndex;
                          return (
                            <button
                              key={`${item.type}-${item.code}-${item.name}`}
                              type="button"
                              onMouseEnter={() => setHighlightedIndex(idx)}
                              onMouseDown={(e) => {
                                e.preventDefault();
                                handleSelectCatalogItem(item);
                              }}
                              className={`w-full px-3.5 py-2 text-left flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                                isHighlighted ? 'bg-blue-50/70' : 'hover:bg-slate-50'
                              }`}
                            >
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-2">
                                  <span className="font-mono text-xs font-semibold text-[#1D4ED8] tabular-nums shrink-0">
                                    {item.code}
                                  </span>
                                  <span className="text-xs font-medium text-slate-900 truncate">
                                    {item.name}
                                  </span>
                                </div>
                                <p className="text-[11px] text-slate-500 truncate mt-0.5">
                                  {ACCOUNT_TYPE_LABELS[item.type]} · {item.group}
                                  {item.custom ? ' · Personalizada' : ''}
                                </p>
                              </div>
                              {isSelected && (
                                <Check className="w-3.5 h-3.5 text-[#1D4ED8] shrink-0" />
                              )}
                            </button>
                          );
                        })
                      )}
                    </div>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Saldo inicial ({currency})
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={form.openingBalance}
                  onChange={(e) => setForm({ ...form, openingBalance: Number(e.target.value) })}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-200 rounded-xl focus:outline-none focus:border-[#1D4ED8]"
                />
              </div>

              <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.active}
                  onChange={(e) => setForm({ ...form, active: e.target.checked })}
                  className="rounded border-slate-300 text-[#1D4ED8]"
                />
                Cuenta activa para nuevos registros
              </label>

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
                  {busy ? 'Guardando...' : editing ? 'Guardar cambios' : 'Crear cuenta'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

