import React, { useEffect, useState } from 'react';
import { ArrowLeft, RefreshCw, Sparkles, X } from 'lucide-react';
import { POKEBALLS } from '../../farm/catalog';
import { inferPokemonDropMaterial, MATERIAL_MAP } from '../../farm/crafting';
import { formatDurationHMS, type CatchAttemptResult } from '../../farm/engine';
import { getBallDataUrl } from '../../farm/pixelArt';
import type { BallId, FarmSaveData, WildPokemonEntity } from '../../farm/types';
import { POKEDEX_MAP, TIER_LABELS, TYPES } from '../../game/pokedex';
import { FOOD_MAP } from '../../sanctuary/foods';
import { sanctuaryAudio } from '../../sanctuary/sanctuaryAudio';
import { PERSONALITIES } from '../../sanctuary/speciesMeta';
import { PokemonThumb } from './PokemonThumb';

interface WildCaptureOverlayProps {
  save: FarmSaveData;
  wildList: WildPokemonEntity[];
  selectedWild: WildPokemonEntity | null;
  wildCaptureCooldownMs: number;
  wildCanRerollToday: boolean;
  onSelectClose: () => void;
  onRerollWild: () => void;
  onReturnFarm: () => void;
  onThrowBall: (wildUid: string, ballId: BallId) => CatchAttemptResult | null;
}

type AnimStage = 'idle' | 'throwing' | 'absorb' | 'shaking' | 'caught' | 'broke';

export const WildCaptureOverlay: React.FC<WildCaptureOverlayProps> = ({
  save,
  wildList,
  selectedWild,
  wildCaptureCooldownMs,
  wildCanRerollToday,
  onSelectClose,
  onRerollWild,
  onReturnFarm,
  onThrowBall,
}) => {
  const [stage, setStage] = useState<AnimStage>('idle');
  const [shakeCount, setShakeCount] = useState(0);
  const [thrownBall, setThrownBall] = useState<BallId>('pokeball');
  const [result, setResult] = useState<CatchAttemptResult | null>(null);
  const [capturedSnap, setCapturedSnap] = useState<WildPokemonEntity | null>(null);

  // Keep modal visible during catch/flee animation even after engine removes the wild Pokémon from wildList!
  const activeWild = selectedWild || (stage !== 'idle' ? capturedSnap : null);

  useEffect(() => {
    if (selectedWild && selectedWild.uid !== capturedSnap?.uid) {
      setStage('idle');
      setShakeCount(0);
      setResult(null);
      setCapturedSnap(selectedWild);
    }
  }, [selectedWild, capturedSnap?.uid]);

  const handleCloseModal = () => {
    setStage('idle');
    setResult(null);
    setCapturedSnap(null);
    onSelectClose();
  };

  const handleThrow = (ballId: BallId) => {
    if (!activeWild) return;
    if (wildCaptureCooldownMs > 0) return;
    if (stage !== 'idle' && stage !== 'broke') return;
    const stock = save.ballInventory[ballId] || 0;
    if (stock <= 0) return;

    setCapturedSnap(activeWild);
    const res = onThrowBall(activeWild.uid, ballId);
    if (!res) return;

    setThrownBall(ballId);
    setResult(res);
    setShakeCount(0);
    setStage('throwing');
    sanctuaryAudio.tap();

    window.setTimeout(() => {
      setStage('absorb');
      sanctuaryAudio.shake();
    }, 360);

    window.setTimeout(() => {
      setStage('shaking');
      setShakeCount(1);
      sanctuaryAudio.shake();
    }, 760);

    if (res.shakes >= 2) {
      window.setTimeout(() => {
        setShakeCount(2);
        sanctuaryAudio.shake();
      }, 1260);
    }

    if (res.shakes >= 3) {
      window.setTimeout(() => {
        setShakeCount(3);
        sanctuaryAudio.shake();
      }, 1760);
    }

    const endMs = res.shakes === 1 ? 1320 : res.shakes === 2 ? 1820 : 2320;
    window.setTimeout(() => {
      if (res.caught) {
        setStage('caught');
        sanctuaryAudio.upgrade();
      } else {
        setStage('broke');
        sanctuaryAudio.dislike();
      }
    }, endMs);
  };

  const isBusy = stage === 'throwing' || stage === 'absorb' || stage === 'shaking';
  const ballDef = POKEBALLS.find((b) => b.id === thrownBall) || POKEBALLS[0];
  const sp = activeWild ? POKEDEX_MAP.get(activeWild.dex) : null;
  const tier = sp ? TIER_LABELS[sp.tier] : TIER_LABELS.common;
  const pMeta = activeWild ? PERSONALITIES[activeWild.personality] : null;
  const favFood = activeWild ? FOOD_MAP.get(activeWild.favoriteFoodId) : null;
  const dropMat = activeWild ? MATERIAL_MAP.get(inferPokemonDropMaterial(activeWild.dex)) : null;

  return (
    <>
      {/* Wild Expedition Top Bar */}
      <div className="fixed top-2.5 left-2.5 z-20 flex flex-wrap items-center gap-1.5 max-w-[72vw]">
        <button
          onClick={onReturnFarm}
          className="arcade-btn-gold rounded-xl px-3 py-2 text-xs font-extrabold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
        >
          <ArrowLeft className="w-4 h-4 stroke-[2.8]" />
          <span>Volver a Granja</span>
        </button>

        <button
          onClick={onRerollWild}
          disabled={!wildCanRerollToday}
          className={`rounded-xl px-3 py-2 text-xs font-bold flex items-center gap-1.5 whitespace-nowrap border-2 ${
            wildCanRerollToday
              ? 'arcade-hud-btn text-white cursor-pointer'
              : 'bg-[#121a38]/85 border-[#2c3b73] text-[#8fa4d4] opacity-75 cursor-not-allowed'
          }`}
          title={
            wildCanRerollToday
              ? 'Refresca los Pokémon salvajes (máx. 1 vez al día)'
              : 'Ya usaste tu refresco diario. Mañana habrá nuevos Pokémon.'
          }
        >
          <RefreshCw className={`w-3.5 h-3.5 ${wildCanRerollToday ? 'text-[#52e06b]' : 'text-slate-400'}`} />
          <span>
            {wildCanRerollToday
              ? `Refrescar salvajes (${wildList.length}/10 · 1/día)`
              : `Refresco usado hoy (${wildList.length}/10)`}
          </span>
        </button>

        <div
          className={`rounded-xl px-3 py-2 text-xs font-extrabold border-2 whitespace-nowrap ${
            wildCaptureCooldownMs > 0
              ? 'bg-amber-950/90 border-amber-400 text-amber-200'
              : 'bg-emerald-950/90 border-emerald-400 text-emerald-200'
          }`}
        >
          {wildCaptureCooldownMs > 0
            ? `Próxima captura: ${formatDurationHMS(wildCaptureCooldownMs / 1000)}`
            : '1 captura diaria disponible'}
        </div>
      </div>

      {/* Bottom Hint when no wild Pokémon is selected */}
      {!activeWild && (
        <div className="fixed bottom-3 left-1/2 -translate-x-1/2 z-20 pointer-events-none">
          <div className="rounded-xl bg-[#131d47]/92 border-2 border-[#ffd026] px-4 py-1.5 text-xs font-bold text-white shadow-lg whitespace-nowrap">
            Zona Salvaje (Solo Fase Inicial) · Toca un Pokémon para intentar capturarlo
          </div>
        </div>
      )}

      {/* Multi-Stage Animated Capture Modal */}
      {activeWild && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-2.5 bg-[#070d1f]/80 backdrop-blur-sm">
          <div className="w-full max-w-md arcade-window rounded-2xl overflow-hidden flex flex-col max-h-[94dvh]">
            {/* Header */}
            <div
              className={`px-4 py-2.5 border-b-[3px] border-[#0a1026] flex items-center justify-between ${
                activeWild.isShiny
                  ? 'bg-gradient-to-r from-[#d97706] via-[#f59e0b] to-[#b45309]'
                  : 'bg-gradient-to-r from-[#dc2626] to-[#991b1b]'
              }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                <img
                  src={getBallDataUrl('pokeball')}
                  alt="Ball"
                  className="w-7 h-7 [image-rendering:pixelated]"
                />
                <div className="min-w-0">
                  <div className="font-arcade arcade-text text-lg text-white leading-tight truncate flex items-center gap-1.5">
                    {activeWild.isShiny && <Sparkles className="w-4 h-4 text-yellow-200 shrink-0" />}
                    {activeWild.isShiny ? `¡${sp?.name} SHINY!` : `${sp?.name || 'Salvaje'} salvaje`}
                  </div>
                  <div className="text-[11px] text-white/90 font-semibold">
                    Fase Inicial · Nv.{activeWild.level} · {tier.label} · {pMeta?.label}
                  </div>
                </div>
              </div>
              {!isBusy && (
                <button
                  onClick={handleCloseModal}
                  className="w-8 h-8 rounded-full bg-white border-2 border-[#0c1229] flex items-center justify-center text-[#e53935] cursor-pointer"
                >
                  <X className="w-4 h-4 stroke-[3]" />
                </button>
              )}
            </div>

            {/* Animated Capture Stage */}
            <div className="p-3.5 bg-[#16224a] overflow-y-auto space-y-3">
              <div className="relative h-40 rounded-2xl border-[3px] border-[#0a1026] bg-gradient-to-b from-[#38bdf8] via-[#86efac] to-[#22c55e] overflow-hidden flex items-center justify-center">
                <div className="absolute bottom-3 w-44 h-8 rounded-full bg-[#15803d]/45 blur-[1px]" />

                {(stage === 'idle' || stage === 'throwing' || (stage === 'broke' && !result?.fled)) && (
                  <div
                    className={`relative z-10 transition-all duration-300 ${
                      stage === 'throwing' ? 'scale-105' : ''
                    }`}
                  >
                    <PokemonThumb dex={activeWild.dex} isShiny={activeWild.isShiny} size={96} />
                  </div>
                )}

                {stage === 'absorb' && (
                  <div className="relative z-20 flex items-center justify-center">
                    <div className="w-24 h-24 rounded-full bg-rose-400/75 animate-ping absolute" />
                    <div className="w-16 h-16 rounded-full bg-white/90 blur-xs animate-pulse" />
                  </div>
                )}

                {(stage === 'throwing' || stage === 'absorb' || stage === 'shaking' || stage === 'caught') && (
                  <div
                    className={`absolute z-30 transition-all duration-300 flex flex-col items-center ${
                      stage === 'throwing'
                        ? '-translate-y-7 scale-90 animate-bounce'
                        : stage === 'shaking'
                        ? shakeCount % 2 === 1
                          ? '-rotate-12 -translate-x-2'
                          : 'rotate-12 translate-x-2'
                        : stage === 'caught'
                        ? 'scale-110'
                        : ''
                    }`}
                  >
                    <div
                      className={`w-14 h-14 rounded-full border-[3px] border-[#0a1026] shadow-xl flex items-center justify-center bg-[#0f172a]/25 ${
                        stage === 'caught' ? 'ring-4 ring-[#ffd026]' : ''
                      }`}
                    >
                      <img
                        src={getBallDataUrl(thrownBall)}
                        alt={ballDef.name}
                        className="w-11 h-11 [image-rendering:pixelated]"
                      />
                    </div>
                    {stage === 'shaking' && (
                      <div className="mt-1 px-2 py-0.5 rounded bg-[#0e1635]/85 text-[11px] font-arcade text-white">
                        Sacudida {shakeCount}...
                      </div>
                    )}
                    {stage === 'caught' && (
                      <div className="mt-1 px-2.5 py-0.5 rounded bg-[#0e1635]/90 text-xs font-arcade text-[#fef08a]">
                        ★ ¡CAPTURADO! ★
                      </div>
                    )}
                  </div>
                )}

                <div className="absolute top-2 left-2 right-2 flex items-center justify-between gap-1 text-[10px]">
                  <span className="px-2 py-0.5 rounded bg-[#0e1635]/85 text-white font-bold border border-white/20">
                    {(sp?.types || []).map((t) => TYPES[t]?.name || t).join(' / ')}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-[#0e1635]/85 text-[#fde047] font-bold border border-white/20">
                    Produce: {dropMat?.name || 'Material'}
                  </span>
                </div>

                {stage === 'idle' && (
                  <div className="absolute bottom-2 left-2 right-2 text-center">
                    <span className="px-2.5 py-0.5 rounded-full bg-[#0e1635]/80 text-[10px] text-white font-semibold">
                      Favorita: {favFood?.name || 'Bayas'} · Solo Fase Inicial
                    </span>
                  </div>
                )}
              </div>

              {(stage === 'caught' || stage === 'broke') && result && (
                <div
                  className={`rounded-xl p-3 border-2 text-center ${
                    stage === 'caught'
                      ? 'bg-emerald-950/80 border-emerald-400 text-emerald-100'
                      : 'bg-rose-950/80 border-rose-400 text-rose-100'
                  }`}
                >
                  <div className="font-arcade text-base font-bold">
                    {stage === 'caught'
                      ? '¡CAPTURA EXITOSA!'
                      : result.fled
                      ? '¡ESCAPÓ ENTRE LA MALEZA!'
                      : '¡SE LIBERÓ!'}
                  </div>
                  <p className="text-xs mt-0.5">{result.message}</p>
                  {(stage === 'caught' || result.fled) && (
                    <button
                      onClick={handleCloseModal}
                      className="mt-2.5 arcade-btn-gold px-5 py-2 rounded-xl text-xs font-extrabold cursor-pointer"
                    >
                      Continuar expedición
                    </button>
                  )}
                </div>
              )}

              {(stage === 'idle' || (stage === 'broke' && !result?.fled)) && (
                <div className="space-y-2">
                  {wildCaptureCooldownMs > 0 && (
                    <div className="rounded-xl bg-amber-950/80 border-2 border-amber-400 p-2.5 text-center text-xs text-amber-100 font-bold">
                      Ya capturaste un Pokémon salvaje hoy (límite 1 cada 24h). Vuelve en{' '}
                      <span className="font-mono text-[#ffd026]">
                        {formatDurationHMS(wildCaptureCooldownMs / 1000)}
                      </span>{' '}
                      o acoge visitantes en tu Refugio.
                    </div>
                  )}
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-[#c9dcff]">Elige tu Poké Ball:</span>
                    <span className="text-[10px] font-semibold text-[#9eb5e6]">
                      Compra más en el edificio Tienda
                    </span>
                  </div>
                  <div className="grid grid-cols-1 gap-1.5">
                    {POKEBALLS.map((ball) => {
                      const qty = save.ballInventory[ball.id] || 0;
                      const pct = ball.guaranteed
                        ? 100
                        : Math.round(Math.min(0.58, activeWild.baseCatchRate * ball.catchRateMult) * 100);
                      const blocked = qty <= 0 || isBusy || wildCaptureCooldownMs > 0;
                      return (
                        <button
                          key={ball.id}
                          disabled={blocked}
                          onClick={() => handleThrow(ball.id)}
                          className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl border-2 text-left transition-transform active:scale-[0.98] ${
                            !blocked
                              ? 'bg-[#21336d] hover:bg-[#2a4088] border-[#4361b8] text-white cursor-pointer'
                              : 'bg-[#121c3d] border-[#25356b] text-slate-400 opacity-60 cursor-not-allowed'
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <img
                              src={getBallDataUrl(ball.id)}
                              alt={ball.name}
                              className="w-7 h-7 [image-rendering:pixelated]"
                            />
                            <div className="min-w-0">
                              <div className="font-arcade text-sm font-bold leading-tight truncate">
                                {ball.name}
                              </div>
                              <div className="text-[10px] text-[#b5cbf5]">
                                Probabilidad:{' '}
                                <span
                                  className={`font-num font-bold ${
                                    pct === 100
                                      ? 'text-[#fde047]'
                                      : pct >= 45
                                      ? 'text-emerald-300'
                                      : 'text-amber-300'
                                  }`}
                                >
                                  {pct}%
                                </span>
                              </div>
                            </div>
                          </div>
                          <span className="px-2.5 py-1 rounded-lg bg-[#0e1736] border border-[#3a549c] font-num text-xs font-bold text-[#ffd026] shrink-0">
                            ×{qty}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                  <div className="text-[10px] text-[#9eb5e6] text-center">
                    Rareza {tier.label}
                    {activeWild.isShiny ? ' ★ Shiny (muy escurridizo)' : ''} · Solo la Master Ball asegura 100%.
                  </div>
                </div>
              )}

              {isBusy && (
                <div className="text-center text-xs font-bold text-[#ffd026] py-1">
                  Lanzando {ballDef.name}... ¡Aguanta la respiración!
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
