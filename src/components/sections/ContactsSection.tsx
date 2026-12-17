import { useEffect, useMemo, useState } from 'react';
import { Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import {
  BLUEPRINT_RULES,
  formatCurrency,
  type Contact,
  type ContactType,
  type CurrencyCode,
  type Invoice,
  type Transaction,
} from '../../types/accounting';
import type { ContactInput } from '../../hooks/useAccountingWorkspace';

interface ContactsSectionProps {
  currency: CurrencyCode;
  contacts: Contact[];
  invoices: Invoice[];
  transactions: Transaction[];
  busy: boolean;
  openCreateSignal: number;
  onCreate: (input: ContactInput) => Promise<void>;
  onUpdate: (id: string, input: ContactInput) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

export function ContactsSection({
  currency,
  contacts,
  invoices,
  transactions,
  busy,
  openCreateSignal,
  onCreate,
  onUpdate,
  onDelete,
}: ContactsSectionProps) {
  const [tab, setTab] = useState<'todos' | ContactType>('todos');
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Contact | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [form, setForm] = useState<ContactInput>({
    name: '',
    type: 'cliente',
    taxId: '',
    email: '',
    phone: '',
    paymentTermsDays: 15,
  });

  const openCreateModal = () => {
    setEditing(null);
    setErrorMsg(null);
    setForm({
      name: '',
      type: tab === 'proveedor' ? 'proveedor' : 'cliente',
      taxId: '',
      email: '',
      phone: '',
      paymentTermsDays: 15,
    });
    setModalOpen(true);
  };

  useEffect(() => {
    if (openCreateSignal > 0) {
      openCreateModal();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openCreateSignal]);

  const openEditModal = (contact: Contact) => {
    setEditing(contact);
    setErrorMsg(null);
    setForm({
      name: contact.name,
      type: contact.type,
      taxId: contact.taxId,
      email: contact.email,
      phone: contact.phone,
      paymentTermsDays: contact.paymentTermsDays,
    });
    setModalOpen(true);
  };

  const volumeByContact = useMemo(() => {
    const map = new Map<string, number>();
    for (const tx of transactions) {
      if (tx.status === 'anulado' || !tx.contactId) continue;
      map.set(tx.contactId, (map.get(tx.contactId) ?? 0) + tx.amount);
    }
    for (const inv of invoices) {
      if (inv.status === 'anulada' || inv.status === 'borrador') continue;
      if (!map.has(inv.contactId)) {
        map.set(inv.contactId, inv.total);
      }
    }
    return map;
  }, [transactions, invoices]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return contacts.filter((c) => {
      if (tab !== 'todos' && c.type !== tab) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.taxId.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q)
      );
    });
  }, [contacts, tab, search]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    try {
      if (editing) {
        await onUpdate(editing.id, form);
      } else {
        await onCreate(form);
      }
      setModalOpen(false);
    } catch (error) {
      setErrorMsg(error instanceof Error ? error.message : 'Error al guardar contacto.');
    }
  };

  const handleDelete = async (contact: Contact) => {
    setErrorMsg(null);
    try {
      await onDelete(contact.id);
    } catch (error) {
      setErrorMsg(error instanceof Error ? error.message : 'No se pudo eliminar el contacto.');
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
          <div className="flex flex-wrap items-center gap-3 flex-1 min-w-[220px]">
            <div className="relative flex-1 max-w-xs">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar razón social, NIT o correo..."
                className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-[#1D4ED8] focus:bg-white"
              />
            </div>

            <div className="inline-flex items-center p-1 bg-slate-100 rounded-xl">
              {(['todos', 'cliente', 'proveedor'] as const).map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setTab(item)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    tab === item
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {item === 'todos' ? 'Todos' : item === 'cliente' ? 'Clientes' : 'Proveedores'}
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-xl transition-colors whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Nuevo contacto
          </button>
        </div>

        {filtered.length === 0 ? (
          <div className="p-12 text-center">
            <p className="text-sm font-medium text-slate-900 mb-1">
              No hay contactos registrados
            </p>
            <p className="text-xs text-slate-500 mb-5">
              Centraliza datos fiscales, condiciones de crédito y contacto de tus clientes y
              proveedores.
            </p>
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-xl cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Agregar contacto
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="py-3 px-6">Razón social</th>
                  <th className="py-3 px-4">Relación</th>
                  <th className="py-3 px-4">NIT</th>
                  <th className="py-3 px-4">Contacto</th>
                  <th className="py-3 px-4 text-right">Plazo</th>
                  <th className="py-3 px-4 text-right">Volumen</th>
                  <th className="py-3 px-6 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filtered.map((contact) => (
                  <tr key={contact.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3 px-6 font-medium text-slate-900">{contact.name}</td>
                    <td className="py-3 px-4 text-xs whitespace-nowrap">
                      <span
                        className={
                          contact.type === 'cliente'
                            ? 'text-[#1D4ED8] font-medium'
                            : 'text-slate-600 font-medium'
                        }
                      >
                        {contact.type === 'cliente' ? 'Cliente' : 'Proveedor'}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-slate-600 whitespace-nowrap">
                      {contact.taxId || '—'}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600">
                      <p className="truncate max-w-[200px]">{contact.email || '—'}</p>
                      {contact.phone && <p className="text-slate-400 font-mono">{contact.phone}</p>}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                      {contact.paymentTermsDays} días
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-sm font-medium text-slate-900 tabular-nums whitespace-nowrap">
                      {formatCurrency(volumeByContact.get(contact.id) ?? 0, currency)}
                    </td>
                    <td className="py-3 px-6 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditModal(contact)}
                          aria-label="Editar contacto"
                          className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-md cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void handleDelete(contact)}
                          aria-label="Eliminar contacto"
                          className="p-1.5 text-slate-400 hover:text-red-700 hover:bg-red-50 rounded-md cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {modalOpen && (
        <div className="fixed inset-0 z-50 glass-backdrop flex items-center justify-center p-4">
          <div className="glass-modal rounded-2xl w-full max-w-md">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="font-display text-base font-semibold text-slate-900">
                {editing ? 'Editar contacto' : 'Nuevo contacto'}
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

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Tipo</label>
                <div className="grid grid-cols-2 p-1 bg-slate-100 rounded-xl">
                  {(['cliente', 'proveedor'] as const).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setForm({ ...form, type: t })}
                      className={`py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                        form.type === t
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {t === 'cliente' ? 'Cliente' : 'Proveedor'}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Nombre o Razón Social
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={BLUEPRINT_RULES.contactNameMax}
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Ej. Proveedora Andina S.A.S."
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-[#1D4ED8]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    NIT / ID Fiscal
                  </label>
                  <input
                    type="text"
                    maxLength={BLUEPRINT_RULES.taxIdMax}
                    value={form.taxId}
                    onChange={(e) => setForm({ ...form, taxId: e.target.value.toUpperCase() })}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-xl focus:outline-none focus:border-[#1D4ED8]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Plazo de pago (días)
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="365"
                    value={form.paymentTermsDays}
                    onChange={(e) =>
                      setForm({ ...form, paymentTermsDays: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-200 rounded-xl focus:outline-none focus:border-[#1D4ED8]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Correo electrónico
                  </label>
                  <input
                    type="email"
                    maxLength={BLUEPRINT_RULES.emailMax}
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-[#1D4ED8]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Teléfono</label>
                  <input
                    type="text"
                    maxLength={BLUEPRINT_RULES.phoneMax}
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-xl focus:outline-none focus:border-[#1D4ED8]"
                  />
                </div>
              </div>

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
                  {busy ? 'Guardando...' : editing ? 'Guardar cambios' : 'Crear contacto'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
