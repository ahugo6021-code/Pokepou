import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error?.message || 'Error inesperado en la aplicación.',
    };
  }

  componentDidCatch(error: Error) {
    console.error('ErrorBoundary caught:', error);
  }

  render() {
    if (!this.state.hasError) return this.props.children;
    return (
      <div className="fixed inset-0 z-[200] bg-[#0d1016] text-slate-100 flex items-center justify-center p-6">
        <div className="pv-panel pv-sheet max-w-md w-full space-y-4 text-center">
          <div className="w-12 h-12 rounded-2xl bg-rose-500/20 border border-rose-400/40 flex items-center justify-center mx-auto">
            <AlertTriangle className="w-6 h-6 text-rose-300" />
          </div>
          <div>
            <h2 className="font-display text-lg font-bold text-slate-50">Algo salió mal</h2>
            <p className="text-xs text-slate-300 mt-1.5 leading-relaxed">
              Se produjo un error inesperado al cargar o guardar los datos. Puedes recargar PokéArena sin perder tu progreso local.
            </p>
          </div>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="pv-play-btn w-full py-2.5 flex items-center justify-center gap-2 text-xs font-display font-bold text-white tracking-wider uppercase cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            Recargar juego
          </button>
        </div>
      </div>
    );
  }
}
