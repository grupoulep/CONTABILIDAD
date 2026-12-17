import { ArrowRight, ShieldCheck } from 'lucide-react';
import { DEFAULT_ENTITY } from '../types/accounting';

interface LoginViewProps {
  onLogin: () => Promise<void>;
  loading: boolean;
  error: string | null;
}

export function LoginView({ onLogin, loading, error }: LoginViewProps) {
  return (
    <div className="min-h-screen bg-white flex flex-col justify-between p-6 sm:p-10">
      <div className="w-full max-w-md mx-auto my-auto glass-card rounded-2xl p-8 sm:p-10">
        <h1 className="font-display text-2xl sm:text-3xl font-semibold text-slate-900 tracking-tight mb-6">
          Inicia sesión
        </h1>

        {error && (
          <div
            role="alert"
            className="mb-6 p-4 rounded-xl bg-red-50/85 border border-red-200/80 text-sm text-red-800"
          >
            {error}
          </div>
        )}

        <button
          type="button"
          onClick={() => void onLogin()}
          disabled={loading}
          className="w-full flex items-center justify-between px-5 py-3.5 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] disabled:opacity-60 text-white text-sm font-medium shadow-md shadow-blue-700/20 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8]"
        >
          <span className="flex items-center gap-3">
            <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#FFFFFF"
                d="M21.35 11.1h-9.18v2.98h5.27c-.23 1.44-1.69 4.22-5.27 4.22-3.17 0-5.76-2.62-5.76-5.85s2.59-5.85 5.76-5.85c1.81 0 3.02.77 3.71 1.43l2.53-2.44C16.79 4.08 14.69 3.15 12.17 3.15 7.1 3.15 3 7.26 3 12.45s4.1 9.3 9.17 9.3c5.3 0 8.81-3.72 8.81-8.96 0-.6-.06-1.06-.15-1.69z"
              />
            </svg>
            <span>{loading ? 'Verificando acceso...' : 'Continuar con Google'}</span>
          </span>
          <ArrowRight className="w-4 h-4 shrink-0" />
        </button>

        <div className="mt-8 pt-6 border-t border-slate-200">
          <div className="flex items-start gap-3">
            <ShieldCheck className="w-4 h-4 text-[#1D4ED8] shrink-0 mt-0.5" />
            <p className="text-xs text-slate-500 leading-relaxed">
              Cada sesión protege los asientos, facturas, presupuestos y contactos bajo
              acceso exclusivo del propietario autenticado.
            </p>
          </div>
        </div>
      </div>

      <div className="w-full max-w-md mx-auto text-xs text-slate-400 flex items-center justify-between pt-6">
        <span>{DEFAULT_ENTITY.brandName}</span>
        <span>NIT {DEFAULT_ENTITY.taxId}</span>
      </div>
    </div>
  );
}
