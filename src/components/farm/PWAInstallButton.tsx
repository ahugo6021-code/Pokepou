import React, { useState } from 'react';
import { Check, Copy, Download, Share, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'hud' | 'title';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ variant = 'hud' }) => {
  const { isInstallable, isInstalled, isIOS, isAndroid, isInIframe, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);
  const [copied, setCopied] = useState(false);

  // Auto-hide once already running from the phone's home screen
  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (accepted) return;
    }
    setShowGuide(true);
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2400);
    } catch {
      // Fallback ignored if clipboard permissions are blocked
    }
  };

  return (
    <>
      {variant === 'title' ? (
        <button
          type="button"
          onClick={handleClick}
          title="Descargar app y añadir al inicio de tu teléfono"
          className="mt-2.5 w-full sm:w-auto min-w-[240px] rounded-xl border-2 border-[#60a5fa]/45 bg-[#12224d]/85 hover:bg-[#19306b] hover:border-[#93c5fd]/70 active:scale-95 px-5 py-2.5 text-xs sm:text-sm font-bold text-[#dbe8ff] flex items-center justify-center gap-2 transition-all cursor-pointer shadow-lg"
        >
          <Smartphone className="w-4 h-4 text-[#52e06b] shrink-0" />
          <span>Descargar app en el móvil</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={handleClick}
          aria-label="Descargar app e instalar en el teléfono"
          title="Descargar app y añadir a pantalla de inicio"
          className="arcade-hud-btn h-9 px-2.5 rounded-xl flex items-center gap-1.5 text-white text-xs font-bold cursor-pointer"
        >
          <Download className="w-4 h-4 text-[#52e06b] shrink-0" />
          <span className="hidden md:inline whitespace-nowrap">Instalar App</span>
        </button>
      )}

      {showGuide && (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
          onClick={() => setShowGuide(false)}
        >
          <div
            className="w-full max-w-md max-h-[88vh] overflow-y-auto rounded-3xl border-[3px] border-[#ffd026] bg-[#0e1736] p-5 sm:p-6 text-white shadow-[0_24px_64px_rgba(0,0,0,0.85)]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-[#162757] border border-[#ffd026]/50 flex items-center justify-center shrink-0">
                  <Smartphone className="w-5 h-5 text-[#52e06b]" />
                </div>
                <div>
                  <h3 className="font-arcade text-lg sm:text-xl font-bold text-[#ffd026] leading-tight">
                    Añadir a tu Teléfono
                  </h3>
                  <p className="text-xs text-[#b8cef5]">
                    Juega a pantalla completa sin barras del navegador
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Cerrar guía de instalación"
                className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center text-white cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {isInIframe && (
              <div className="mt-4 rounded-2xl border border-[#ffd026]/45 bg-[#1b2957] p-3.5 text-xs text-[#fef3c7]">
                <p className="font-bold text-[#ffd026]">Estás viendo la app dentro de una vista previa</p>
                <p className="mt-1 text-[#dbe8ff] leading-relaxed">
                  Para que el navegador te deje añadir el icono directo al inicio de tu móvil, copia el enlace y ábrelo directamente en Chrome (Android) o Safari (iPhone).
                </p>
                <button
                  type="button"
                  onClick={handleCopyLink}
                  className="mt-2.5 w-full rounded-xl bg-[#ffd026] hover:brightness-105 text-[#111b40] font-extrabold py-2 px-3 flex items-center justify-center gap-1.5 cursor-pointer transition"
                >
                  {copied ? (
                    <>
                      <Check className="w-4 h-4" />
                      <span>¡Enlace copiado! Pégalo en Chrome o Safari</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4" />
                      <span>Copiar enlace del Santuario</span>
                    </>
                  )}
                </button>
              </div>
            )}

            <div className="mt-4 space-y-3 text-xs sm:text-sm">
              {/* Android Card */}
              <div
                className={`rounded-2xl border p-3.5 ${
                  isAndroid
                    ? 'border-[#52e06b] bg-[#102b38]'
                    : 'border-white/15 bg-[#131e45]'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span className="font-bold text-[#52e06b]">Android (Chrome / Edge)</span>
                  {isAndroid && (
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#52e06b]">
                      Tu dispositivo
                    </span>
                  )}
                </div>
                <ol className="list-decimal list-inside space-y-1 text-[#dbe8ff] text-xs leading-relaxed">
                  <li>
                    Pulsa el menú <strong>⋮</strong> arriba a la derecha en Chrome.
                  </li>
                  <li>
                    Toca <strong>&ldquo;Instalar aplicación&rdquo;</strong> o{' '}
                    <strong>&ldquo;Añadir a pantalla de inicio&rdquo;</strong>.
                  </li>
                  <li>Confirma y aparecerá el icono de Valserena en tu móvil.</li>
                </ol>
              </div>

              {/* iOS Safari Card */}
              <div
                className={`rounded-2xl border p-3.5 ${
                  isIOS
                    ? 'border-[#60a5fa] bg-[#13254f]'
                    : 'border-white/15 bg-[#131e45]'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span className="font-bold text-[#60a5fa] flex items-center gap-1.5">
                    <Share className="w-3.5 h-3.5" />
                    iPhone / iPad (Safari)
                  </span>
                  {isIOS && (
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#60a5fa]">
                      Tu dispositivo
                    </span>
                  )}
                </div>
                <ol className="list-decimal list-inside space-y-1 text-[#dbe8ff] text-xs leading-relaxed">
                  <li>
                    Abre este enlace en <strong>Safari</strong> y pulsa el botón{' '}
                    <strong>Compartir</strong> (cuadro con flecha hacia arriba).
                  </li>
                  <li>
                    Desliza hacia abajo y toca{' '}
                    <strong>&ldquo;Añadir a pantalla de inicio&rdquo;</strong>.
                  </li>
                  <li>
                    Pulsa <strong>&ldquo;Añadir&rdquo;</strong> arriba a la derecha.
                  </li>
                </ol>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-4 w-full rounded-xl bg-white/12 hover:bg-white/20 py-2.5 text-sm font-bold text-white cursor-pointer transition"
            >
              Entendido
            </button>
          </div>
        </div>
      )}
    </>
  );
};
