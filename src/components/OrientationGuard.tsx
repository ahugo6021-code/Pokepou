import React, { useEffect, useRef, useState } from 'react';
import { Maximize2, RotateCw, Smartphone } from 'lucide-react';
import {
  getViewportSize,
  isAppFullscreen,
  isCoarsePointerDevice,
  isFullscreenApiEnabled,
  isIOSPhone,
  isNativeFullscreen,
  isPhysicalScreenLandscape,
  isVirtualLandscapeActive,
  isViewportPortrait,
  lockLandscapeOrientation,
  requestAppFullscreen,
  setVirtualLandscapeActive,
  subscribeFullscreenChange,
  subscribeVirtualLandscape,
  triggerViewportResync,
} from '../game/fullscreen';

function detectMobilePortrait(): boolean {
  if (typeof window === 'undefined') return false;
  if (isVirtualLandscapeActive()) return false;
  const { w, h } = getViewportSize();
  const isPortrait = h > w;
  const isMobileLike = w < 920 || isCoarsePointerDevice();
  return isPortrait && isMobileLike;
}

function detectNeedsMobileFullscreen(fsDismissed: boolean): boolean {
  if (typeof window === 'undefined' || fsDismissed) return false;
  if (isVirtualLandscapeActive()) return false;
  const { w, h } = getViewportSize();
  const isMobileTouch = isCoarsePointerDevice() && Math.min(w, h) < 760;
  if (!isMobileTouch) return false;
  if (isIOSPhone() || !isFullscreenApiEnabled()) return false;
  return !isAppFullscreen();
}

export const OrientationGuard: React.FC = () => {
  const [isPortraitBlocked, setIsPortraitBlocked] = useState<boolean>(detectMobilePortrait);
  const [fsDismissed, setFsDismissed] = useState<boolean>(false);
  const [needsMobileFs, setNeedsMobileFs] = useState<boolean>(() => detectNeedsMobileFullscreen(false));
  const [busy, setBusy] = useState<boolean>(false);
  const busyRef = useRef(false);

  const visible = isPortraitBlocked || needsMobileFs;

  useEffect(() => {
    const syncState = () => {
      const portraitNow = isViewportPortrait();
      const physicalLandscape = isPhysicalScreenLandscape();

      // If viewport actually flipped to native landscape, turn off virtual 90deg rotation automatically
      if (!portraitNow && isVirtualLandscapeActive()) {
        setVirtualLandscapeActive(false);
      }

      // If the user physically turned their phone sideways inside a locked-portrait iframe,
      // automatically switch to virtual landscape so they aren't stuck on the rotate screen!
      if (portraitNow && physicalLandscape && !isVirtualLandscapeActive()) {
        setVirtualLandscapeActive(true);
      }

      if (isNativeFullscreen() && portraitNow && isCoarsePointerDevice()) {
        void lockLandscapeOrientation();
      }

      setIsPortraitBlocked(detectMobilePortrait());
      setNeedsMobileFs(detectNeedsMobileFullscreen(fsDismissed));
    };

    const delayedSync = () => {
      syncState();
      triggerViewportResync();
      window.setTimeout(syncState, 120);
      window.setTimeout(syncState, 350);
    };

    const orient = typeof screen !== 'undefined' ? screen.orientation : null;
    const mqPortrait = typeof window !== 'undefined' ? window.matchMedia('(orientation: portrait)') : null;

    window.addEventListener('resize', syncState);
    window.addEventListener('orientationchange', delayedSync);
    window.visualViewport?.addEventListener('resize', syncState);
    orient?.addEventListener?.('change', delayedSync);
    mqPortrait?.addEventListener?.('change', delayedSync);
    const unsubFs = subscribeFullscreenChange(delayedSync);
    const unsubVl = subscribeVirtualLandscape(syncState);

    // Lightweight safety poll ONLY while the guard overlay is visible (catches silent Android WebView rotations)
    const pollId = visible ? window.setInterval(syncState, 320) : null;

    return () => {
      window.removeEventListener('resize', syncState);
      window.removeEventListener('orientationchange', delayedSync);
      window.visualViewport?.removeEventListener('resize', syncState);
      orient?.removeEventListener?.('change', delayedSync);
      mqPortrait?.removeEventListener?.('change', delayedSync);
      unsubFs();
      unsubVl();
      if (pollId !== null) window.clearInterval(pollId);
    };
  }, [fsDismissed, visible]);

  if (!visible) return null;

  const activateInstantLandscape = () => {
    busyRef.current = false;
    setBusy(false);
    setFsDismissed(true);
    setNeedsMobileFs(false);
    if (isViewportPortrait()) {
      setVirtualLandscapeActive(true);
    } else {
      setVirtualLandscapeActive(false);
    }
    setIsPortraitBlocked(false);
    triggerViewportResync();
  };

  const handleEnterFullscreenLandscape = async () => {
    if (busyRef.current) {
      // Second tap while busy immediately forces landscape so user can NEVER be stuck!
      activateInstantLandscape();
      return;
    }
    busyRef.current = true;
    setBusy(true);

    try {
      // 1. Call requestFullscreen() synchronously as the very first action in the user tap
      await requestAppFullscreen();

      try {
        window.scrollTo(0, 1);
      } catch {
        // Ignore
      }

      // 2. Try native landscape orientation lock (strictly bounded, max ~450ms)
      await lockLandscapeOrientation();
    } catch {
      // Ignore browser denials and continue to fallback
    } finally {
      // 3. ALWAYS unlock and dismiss the guard:
      // If still portrait (iframe / Auto-Rotate OFF / iOS), rotate stage 90deg immediately!
      busyRef.current = false;
      setBusy(false);
      setFsDismissed(true);
      setNeedsMobileFs(false);

      if (isViewportPortrait()) {
        setVirtualLandscapeActive(true);
      } else {
        setVirtualLandscapeActive(false);
      }
      setIsPortraitBlocked(false);
      triggerViewportResync();
    }
  };

  return (
    <div className="fixed inset-0 z-[100] bg-[#0e1738]/98 backdrop-blur-md flex flex-col items-center justify-center p-6 text-center text-white">
      <div className="relative mb-5">
        <div
          className={`w-20 h-28 rounded-2xl border-[3px] border-[#ffd026] bg-[#162354] flex flex-col items-center justify-between p-2.5 shadow-2xl transition-transform duration-500 ${
            isPortraitBlocked ? '' : 'rotate-90'
          }`}
        >
          <div className="w-6 h-1 rounded-full bg-[#364c94]" />
          {isPortraitBlocked ? (
            <RotateCw className="w-8 h-8 text-[#ffd026]" />
          ) : (
            <Smartphone className="w-8 h-8 text-[#52e06b]" />
          )}
          <div className="w-2.5 h-2.5 rounded-full border border-[#4a62b0]" />
        </div>
      </div>

      <h1 className="font-arcade arcade-text text-2xl sm:text-3xl font-bold text-white">
        {isPortraitBlocked ? 'Gira tu teléfono a horizontal' : 'Activa la pantalla completa'}
      </h1>
      <p className="text-sm text-[#b8ccf5] max-w-sm mt-2 leading-relaxed">
        {isPortraitBlocked
          ? 'Granja Valserena se juega en horizontal a pantalla completa. Toca el botón para girar la pantalla al instante.'
          : 'Toca el botón para ocultar las barras del navegador y jugar a pantalla completa.'}
      </p>

      <button
        type="button"
        onClick={handleEnterFullscreenLandscape}
        className="arcade-btn-gold mt-6 rounded-xl font-arcade text-base font-bold px-6 py-3.5 cursor-pointer inline-flex items-center gap-2 whitespace-nowrap active:scale-95 transition-transform"
      >
        <Maximize2 className="w-4 h-4" />
        <span>
          {busy
            ? 'Activando horizontal...'
            : isPortraitBlocked
            ? 'Girar y activar pantalla completa'
            : 'Entrar en pantalla completa'}
        </span>
      </button>

      <button
        type="button"
        onClick={activateInstantLandscape}
        className="mt-3 rounded-xl border-2 border-[#39519e] bg-[#131f4d] hover:bg-[#1a2b69] text-[#cfe0ff] text-xs font-extrabold px-4 py-2 cursor-pointer active:scale-95 transition-transform"
      >
        {isPortraitBlocked ? 'Rotar pantalla (90°) ahora' : 'Continuar al juego'}
      </button>
    </div>
  );
};
