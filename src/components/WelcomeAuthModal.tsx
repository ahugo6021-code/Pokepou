import React, { useState } from 'react';
import { Cloud, Loader2, ShieldCheck, Sparkles, UserRound } from 'lucide-react';
import { sfx } from '../game/audio';
import type { AuthActionResult } from '../game/firebase';

interface WelcomeAuthModalProps {
  onSignInGoogle: () => Promise<AuthActionResult>;
  onSignInApple: () => Promise<AuthActionResult>;
  onContinueGuest: () => void;
}

const GoogleIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <path
      fill="#4285F4"
      d="M23.49 12.27c0-.79-.07-1.55-.2-2.27H12v4.3h6.44a5.5 5.5 0 0 1-2.39 3.61v3h3.87c2.26-2.08 3.57-5.15 3.57-8.64Z"
    />
    <path
      fill="#34A853"
      d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.87-3a7.17 7.17 0 0 1-10.67-3.76H1.39v3.09A12 12 0 0 0 12 24Z"
    />
    <path
      fill="#FBBC05"
      d="M5.39 14.33a7.2 7.2 0 0 1 0-4.66V6.58H1.39a12 12 0 0 0 0 10.84l4-3.09Z"
    />
    <path
      fill="#EA4335"
      d="M12 4.75c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.39 6.58l4 3.09A7.17 7.17 0 0 1 12 4.75Z"
    />
  </svg>
);

const AppleIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
    <path d="M16.365 1.43c0 1.14-.493 2.27-1.177 3.08-.744.9-1.99 1.57-2.987 1.57-.12 0-.23-.02-.3-.03-.01-.06-.04-.22-.04-.39 0-1.15.572-2.27 1.206-2.98.804-.94 2.142-1.64 3.248-1.68.03.13.05.28.05.43Zm4.565 15.71c-.03.07-.463 1.58-1.518 3.12-.945 1.34-1.94 2.71-3.43 2.71-1.517 0-1.9-.88-3.63-.88-1.698 0-2.302.91-3.67.91-1.377 0-2.332-1.26-3.428-2.8-1.287-1.82-2.323-4.63-2.323-7.28 0-4.28 2.797-6.55 5.552-6.55 1.448 0 2.675.95 3.6.95.865 0 2.222-1.01 3.902-1.01.613 0 2.886.06 4.374 2.19-.13.09-2.383 1.37-2.383 4.19 0 3.26 2.854 4.42 2.955 4.45Z" />
  </svg>
);

export const WelcomeAuthModal: React.FC<WelcomeAuthModalProps> = ({
  onSignInGoogle,
  onSignInApple,
  onContinueGuest,
}) => {
  const [busy, setBusy] = useState<'google' | 'apple' | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleGoogle = async () => {
    if (busy) return;
    sfx.uiClick();
    setErrorMsg(null);
    setBusy('google');
    const res = await onSignInGoogle();
    setBusy(null);
    if (!res.ok && res.error) setErrorMsg(res.error);
  };

  const handleApple = async () => {
    if (busy) return;
    sfx.uiClick();
    setErrorMsg(null);
    setBusy('apple');
    const res = await onSignInApple();
    setBusy(null);
    if (!res.ok && res.error) setErrorMsg(res.error);
  };

  const handleGuest = () => {
    if (busy) return;
    sfx.uiClick();
    onContinueGuest();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
      <div className="pv-panel pv-sheet max-w-md w-full space-y-4 border border-white/15 shadow-2xl my-auto">
        <div className="text-center space-y-1.5">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-500/15 border border-amber-400/35 text-[11px] font-bold text-amber-200 tracking-wide">
            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
            <span>BIENVENIDO A POKÉARENA</span>
          </div>
          <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-50 tracking-wide">
            Guarda tu progreso
          </h2>
          <p className="text-xs text-slate-300 leading-relaxed">
            Vincula tu cuenta para conservar tus Pokémon, niveles, monedas, Estrellas y récord de Torre Batalla en cualquier dispositivo.
          </p>
        </div>

        <div className="space-y-2.5">
          <button
            type="button"
            disabled={busy !== null}
            onClick={handleGoogle}
            className="w-full h-11 px-4 rounded-xl bg-white hover:bg-slate-100 active:scale-[0.98] text-slate-900 font-bold text-xs sm:text-sm flex items-center justify-center gap-2.5 transition-all cursor-pointer disabled:opacity-60 shadow-lg"
          >
            {busy === 'google' ? (
              <Loader2 className="w-4 h-4 animate-spin text-slate-700" />
            ) : (
              <GoogleIcon className="w-4 h-4 shrink-0" />
            )}
            <span>Continuar con Google</span>
          </button>

          <button
            type="button"
            disabled={busy !== null}
            onClick={handleApple}
            className="w-full h-11 px-4 rounded-xl bg-slate-950 hover:bg-black active:scale-[0.98] text-white border border-white/25 font-bold text-xs sm:text-sm flex items-center justify-center gap-2.5 transition-all cursor-pointer disabled:opacity-60 shadow-lg"
          >
            {busy === 'apple' ? (
              <Loader2 className="w-4 h-4 animate-spin text-white" />
            ) : (
              <AppleIcon className="w-4 h-4 shrink-0" />
            )}
            <span>Continuar con Apple</span>
          </button>

          <div className="flex items-center gap-2 py-0.5">
            <div className="h-px flex-1 bg-white/10" />
            <span className="text-[10px] font-semibold uppercase tracking-widest text-slate-400">o</span>
            <div className="h-px flex-1 bg-white/10" />
          </div>

          <button
            type="button"
            disabled={busy !== null}
            onClick={handleGuest}
            className="pv-btn w-full h-10 px-4 text-slate-200 hover:text-white font-semibold text-xs flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
          >
            <UserRound className="w-4 h-4 text-slate-300 shrink-0" />
            <span>Jugar como invitado</span>
          </button>
        </div>

        {errorMsg && (
          <div className="rounded-xl bg-rose-500/15 border border-rose-400/35 px-3 py-2 text-[11px] text-rose-200 leading-relaxed">
            {errorMsg}
          </div>
        )}

        <div className="flex items-center justify-center gap-4 text-[10px] text-slate-400 pt-1">
          <span className="flex items-center gap-1">
            <Cloud className="w-3 h-3 text-sky-400" />
            Guardado en la nube
          </span>
          <span className="flex items-center gap-1">
            <ShieldCheck className="w-3 h-3 text-emerald-400" />
            Vinculable después en Ajustes
          </span>
        </div>
      </div>
    </div>
  );
};
