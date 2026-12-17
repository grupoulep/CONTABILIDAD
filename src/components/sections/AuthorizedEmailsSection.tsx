import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  MailPlus,
  PauseCircle,
  PlayCircle,
  Search,
  ShieldCheck,
  Trash2,
  UserCheck,
} from 'lucide-react';
import {
  ADMIN_EMAIL,
  BLUEPRINT_RULES,
  type AuthorizedEmail,
} from '../../types/accounting';
import type { AuthorizedEmailInput } from '../../hooks/useAccountingWorkspace';

interface AuthorizedEmailsSectionProps {
  authorizedEmails: AuthorizedEmail[];
  busy: boolean;
  onAdd: (input: AuthorizedEmailInput) => Promise<void>;
  onToggleActive: (id: string, active: boolean) => Promise<void>;
  onRemove: (id: string) => Promise<void>;
}

export function AuthorizedEmailsSection({
  authorizedEmails,
  busy,
  onAdd,
  onToggleActive,
  onRemove,
}: AuthorizedEmailsSectionProps) {
  const [emailInput, setEmailInput] = useState('');
  const [labelInput, setLabelInput] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const stats = useMemo(() => {
    const active = authorizedEmails.filter((item) => item.active).length;
    const suspended = authorizedEmails.length - active;
    return { total: authorizedEmails.length, active, suspended };
  }, [authorizedEmails]);

  const filtered = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return authorizedEmails;
    return authorizedEmails.filter(
      (item) =>
        item.email.toLowerCase().includes(q) || item.label.toLowerCase().includes(q)
    );
  }, [authorizedEmails, searchTerm]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    try {
      await onAdd({
        email: emailInput,
        label: labelInput,
      });
      setEmailInput('');
      setLabelInput('');
    } catch (error) {
      setFormError(
        error instanceof Error ? error.message : 'No se pudo autorizar el correo.'
      );
    }
  };

  return (
    <div className="space-y-6">
      {/* Summary Strip */}
      <section className="glass-card rounded-2xl grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
        <div className="p-5">
          <p className="text-xs font-medium text-slate-500">Correos autorizados activos</p>
          <p className="font-mono text-xl font-semibold text-[#1D4ED8] tabular-nums mt-1">
            {stats.active}
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs font-medium text-slate-500">Accesos suspendidos</p>
          <p className="font-mono text-xl font-semibold text-slate-900 tabular-nums mt-1">
            {stats.suspended}
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs font-medium text-slate-500">Administrador principal</p>
          <p className="text-sm font-semibold text-slate-900 truncate mt-1.5">
            {ADMIN_EMAIL}
          </p>
        </div>
      </section>

      {/* Add Authorized Email Form */}
      <section className="glass-card rounded-2xl p-6">
        <div className="flex items-start gap-3 mb-5">
          <div className="w-9 h-9 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center shrink-0">
            <MailPlus className="w-4 h-4 text-[#1D4ED8]" />
          </div>
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900">
              Autorizar nuevo correo electrónico
            </h2>
            <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
              Los correos agregados compartirán la misma contabilidad de Fundación ULEP, pero
              no podrán autorizar a otros usuarios ni ver esta sección.
            </p>
          </div>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
            <div className="md:col-span-6">
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Correo de Google a autorizar
              </label>
              <input
                type="email"
                required
                maxLength={BLUEPRINT_RULES.emailMax}
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                placeholder="ejemplo@gmail.com"
                className="w-full px-3.5 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:border-[#1D4ED8] focus:bg-white"
              />
            </div>

            <div className="md:col-span-4">
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Nombre o cargo (opcional)
              </label>
              <input
                type="text"
                maxLength={BLUEPRINT_RULES.authorizedEmailLabelMax}
                value={labelInput}
                onChange={(e) => setLabelInput(e.target.value)}
                placeholder="Ej. Tesorería o Auxiliar contable"
                className="w-full px-3.5 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:border-[#1D4ED8] focus:bg-white"
              />
            </div>

            <div className="md:col-span-2 flex items-end">
              <button
                type="submit"
                disabled={busy}
                className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] disabled:opacity-55 rounded-xl transition-colors cursor-pointer whitespace-nowrap"
              >
                <UserCheck className="w-4 h-4 shrink-0" />
                Autorizar
              </button>
            </div>
          </div>

          {formError && (
            <div
              role="alert"
              className="p-3 rounded-xl bg-red-50/85 border border-red-200/80 text-xs text-red-800"
            >
              {formError}
            </div>
          )}
        </form>
      </section>

      {/* Authorized Emails List */}
      <section className="glass-card rounded-2xl overflow-hidden">
        <div className="p-4 sm:px-6 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#1D4ED8]" />
            <h3 className="font-display text-sm font-semibold text-slate-900">
              Cuentas con acceso compartido ({stats.total})
            </h3>
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Buscar correo o cargo..."
              className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:border-[#1D4ED8] focus:bg-white"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/90 border-b border-slate-200">
                <th className="py-3 px-5 sm:px-6 text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Correo autorizado
                </th>
                <th className="py-3 px-5 sm:px-6 text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Nombre / Cargo
                </th>
                <th className="py-3 px-5 sm:px-6 text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Estado
                </th>
                <th className="py-3 px-5 sm:px-6 text-xs font-semibold uppercase tracking-wide text-slate-500 text-right">
                  Acciones
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/80">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-12 px-6 text-center">
                    <p className="text-sm font-medium text-slate-700">
                      {authorizedEmails.length === 0
                        ? 'Aún no has autorizado otros correos electrónicos'
                        : 'No hay correos que coincidan con tu búsqueda'}
                    </p>
                    <p className="text-xs text-slate-500 mt-1">
                      {authorizedEmails.length === 0
                        ? 'Agrega un correo arriba para compartir la información contable de Fundación ULEP.'
                        : 'Prueba con otro término de búsqueda.'}
                    </p>
                  </td>
                </tr>
              ) : (
                filtered.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-3.5 px-5 sm:px-6">
                      <p className="text-sm font-medium text-slate-900">{item.email}</p>
                    </td>
                    <td className="py-3.5 px-5 sm:px-6">
                      <p className="text-sm text-slate-600">{item.label || '—'}</p>
                    </td>
                    <td className="py-3.5 px-5 sm:px-6">
                      {item.active ? (
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Activo
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500">
                          <PauseCircle className="w-3.5 h-3.5" />
                          Suspendido
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-5 sm:px-6 text-right">
                      <div className="inline-flex items-center justify-end gap-2">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void onToggleActive(item.id, !item.active)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-xl transition-colors disabled:opacity-50 cursor-pointer"
                        >
                          {item.active ? (
                            <>
                              <PauseCircle className="w-3.5 h-3.5 text-amber-600" />
                              Suspender
                            </>
                          ) : (
                            <>
                              <PlayCircle className="w-3.5 h-3.5 text-emerald-600" />
                              Reactivar
                            </>
                          )}
                        </button>

                        {confirmDeleteId === item.id ? (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              disabled={busy}
                              onClick={async () => {
                                await onRemove(item.id);
                                setConfirmDeleteId(null);
                              }}
                              className="px-2.5 py-1.5 text-xs font-medium text-white bg-red-600 hover:bg-red-700 rounded-xl transition-colors cursor-pointer"
                            >
                              Confirmar
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="px-2 py-1.5 text-xs text-slate-600 hover:text-slate-900 cursor-pointer"
                            >
                              Cancelar
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => setConfirmDeleteId(item.id)}
                            aria-label={`Eliminar acceso de ${item.email}`}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-red-700 bg-white border border-red-200 hover:bg-red-50 rounded-xl transition-colors disabled:opacity-50 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            Quitar
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
