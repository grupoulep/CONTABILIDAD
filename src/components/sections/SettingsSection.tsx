import { useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import { LogOut, Save } from 'lucide-react';
import {
  BLUEPRINT_RULES,
  CURRENCY_OPTIONS,
  DEFAULT_ENTITY,
  type CurrencyCode,
  type WorkspaceProfile,
} from '../../types/accounting';
import type { ProfileUpdateInput } from '../../hooks/useAccountingWorkspace';

interface SettingsSectionProps {
  user: User;
  profile: WorkspaceProfile | null;
  busy: boolean;
  authLoading: boolean;
  onSave: (input: ProfileUpdateInput) => Promise<void>;
  onLogout: () => Promise<void>;
}

export function SettingsSection({
  user,
  profile,
  busy,
  authLoading,
  onSave,
  onLogout,
}: SettingsSectionProps) {
  const [form, setForm] = useState<ProfileUpdateInput>({
    companyName: profile?.companyName ?? DEFAULT_ENTITY.companyName,
    taxId: profile?.taxId ?? DEFAULT_ENTITY.taxId,
    currency: profile?.currency ?? DEFAULT_ENTITY.currency,
    defaultTaxRate: profile?.defaultTaxRate ?? DEFAULT_ENTITY.defaultTaxRate,
    fiscalYear: profile?.fiscalYear ?? new Date().getFullYear(),
  });
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!profile) return;
    setForm({
      companyName: profile.companyName,
      taxId: profile.taxId,
      currency: profile.currency,
      defaultTaxRate: profile.defaultTaxRate,
      fiscalYear: profile.fiscalYear,
    });
  }, [profile]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await onSave(form);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudieron guardar los cambios.');
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      <section className="glass-card rounded-2xl p-6 sm:p-8">
        <div className="pb-5 mb-6 border-b border-slate-200">
          <h2 className="font-display text-base font-semibold text-slate-900">
            Datos fiscales y parámetros contables
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Esta información aparece en tus comprobantes imprimibles y define la moneda y tasa de
            impuesto predeterminadas.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {error && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Razón social / Entidad
              </label>
              <input
                type="text"
                required
                minLength={2}
                maxLength={BLUEPRINT_RULES.companyNameMax}
                value={form.companyName}
                onChange={(e) => setForm({ ...form, companyName: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-[#1D4ED8]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">NIT</label>
              <input
                type="text"
                maxLength={BLUEPRINT_RULES.taxIdMax}
                value={form.taxId}
                onChange={(e) => setForm({ ...form, taxId: e.target.value.toUpperCase() })}
                placeholder="902050377"
                className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-xl focus:outline-none focus:border-[#1D4ED8]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Moneda principal
              </label>
              <select
                value={form.currency}
                onChange={(e) => setForm({ ...form, currency: e.target.value as CurrencyCode })}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-[#1D4ED8]"
              >
                {CURRENCY_OPTIONS.map((opt) => (
                  <option key={opt.code} value={opt.code}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                IVA predeterminado (%)
              </label>
              <input
                type="number"
                min="0"
                max="30"
                step="0.5"
                value={form.defaultTaxRate}
                onChange={(e) => setForm({ ...form, defaultTaxRate: Number(e.target.value) })}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-200 rounded-xl focus:outline-none focus:border-[#1D4ED8]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Ejercicio fiscal
              </label>
              <input
                type="number"
                min="2000"
                max="2100"
                value={form.fiscalYear}
                onChange={(e) => setForm({ ...form, fiscalYear: Number(e.target.value) })}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-200 rounded-xl focus:outline-none focus:border-[#1D4ED8]"
              />
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 flex justify-end">
            <button
              type="submit"
              disabled={busy}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] disabled:opacity-60 rounded-xl transition-colors cursor-pointer"
            >
              <Save className="w-4 h-4" />
              {busy ? 'Guardando...' : 'Guardar configuración'}
            </button>
          </div>
        </form>
      </section>

      <section className="glass-card rounded-2xl p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h3 className="font-display text-sm font-semibold text-slate-900 mb-3">
              Cuenta de acceso vinculada
            </h3>
            <div className="text-xs text-slate-600 space-y-1.5">
              <p>
                <span className="text-slate-400">Titular:</span> {user.displayName || 'Usuario'}
              </p>
              <p>
                <span className="text-slate-400">Correo verificado:</span> {user.email}
              </p>
              <p>
                <span className="text-slate-400">Entidad:</span> {DEFAULT_ENTITY.companyName} · NIT{' '}
                {DEFAULT_ENTITY.taxId}
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={authLoading}
            onClick={() => void onLogout()}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-medium text-red-700 bg-red-50/70 hover:bg-red-100/80 disabled:opacity-60 border border-red-200/80 rounded-xl transition-colors whitespace-nowrap cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            {authLoading ? 'Cerrando sesión...' : 'Cerrar sesión'}
          </button>
        </div>
      </section>
    </div>
  );
}
