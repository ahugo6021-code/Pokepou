import React, { useState } from 'react';
import { ArrowLeft, Clock, Coins, Flame, Heart, Lock, Sparkles } from 'lucide-react';
import { INCUBATOR_UPGRADE_COSTS } from '../../farm/catalog';
import { EGG_CONFIG, formatDurationMMSS } from '../../farm/engine';
import type { DaycareEgg, EggTier } from '../../farm/types';
import { POKEDEX_MAP, TYPES, getPortraitUrl } from '../../game/pokedex';
import { FOOD_MAP } from '../../sanctuary/foods';
import { FoodPixelIcon } from '../../sanctuary/FoodPixelIcon';
import { PERSONALITIES } from '../../sanctuary/speciesMeta';

interface Props {
  coins: number;
  level: number;
  incubatorSpeedLevel: number;
  shinyCharmOwned: boolean;
  eggs: DaycareEgg[];
  enclosureCount: number;
  onCreateEgg: (tier: EggTier) => void;
  onHatchPreview: (eggUid: string) => void;
  onDecideEgg: (eggUid: string, keep: boolean, customName?: string) => void;
  onUpgradeIncubator: () => void;
  onClose: () => void;
}

const EGG_TIERS: Array<{
  tier: EggTier;
  desc: string;
  shellColor: string;
  spotColor: string;
  gradient: string;
  releaseCoins: number;
}> = [
  {
    tier: 'normal',
    desc: 'Especies comunes y raras. Incubación pausada y accesible.',
    shellColor: '#fef9c3',
    spotColor: '#22c55e',
    gradient: 'from-[#3ab554] to-[#218536]',
    releaseCoins: 45,
  },
  {
    tier: 'elemental',
    desc: 'Solo especies raras y épicas de distintos elementos.',
    shellColor: '#e0f2fe',
    spotColor: '#3b82f6',
    gradient: 'from-[#357ae8] to-[#1e54ba]',
    releaseCoins: 95,
  },
  {
    tier: 'raro',
    desc: 'Especies épicas con mayor probabilidad de nacer Shiny.',
    shellColor: '#f3e8ff',
    spotColor: '#a855f7',
    gradient: 'from-[#8f4ae8] to-[#672ac2]',
    releaseCoins: 180,
  },
  {
    tier: 'legendario',
    desc: '¡Épicos y Legendarios! La mejor opción para buscar un Shiny.',
    shellColor: '#fef08a',
    spotColor: '#ef4444',
    gradient: 'from-[#d99d1a] to-[#a86e08]',
    releaseCoins: 350,
  },
];

const PixelEggIcon: React.FC<{ shell: string; spot: string; ready?: boolean }> = ({
  shell,
  spot,
  ready = false,
}) => (
  <svg
    width="38"
    height="38"
    viewBox="0 0 12 12"
    shapeRendering="crispEdges"
    className={`shrink-0 ${ready ? 'animate-bounce' : ''}`}
  >
    <rect x="4" y="1" width="4" height="1" fill="#14182e" />
    <rect x="3" y="2" width="6" height="1" fill="#14182e" />
    <rect x="2" y="3" width="8" height="6" fill="#14182e" />
    <rect x="3" y="9" width="6" height="1" fill="#14182e" />
    <rect x="4" y="10" width="4" height="1" fill="#14182e" />
    <rect x="4" y="2" width="4" height="1" fill={shell} />
    <rect x="3" y="3" width="6" height="6" fill={shell} />
    <rect x="4" y="9" width="4" height="1" fill={shell} />
    <rect x="4" y="4" width="2" height="2" fill={spot} />
    <rect x="7" y="6" width="2" height="2" fill={spot} />
    <rect x="5" y="2" width="1" height="1" fill="#ffffff" />
  </svg>
);

export const DaycareModal: React.FC<Props> = ({
  coins,
  level,
  incubatorSpeedLevel,
  shinyCharmOwned,
  eggs,
  enclosureCount,
  onCreateEgg,
  onHatchPreview,
  onDecideEgg,
  onUpgradeIncubator,
  onClose,
}) => {
  const [nameDrafts, setNameDrafts] = useState<Record<string, string>>({});
  const nextUpgradeCost =
    incubatorSpeedLevel < INCUBATOR_UPGRADE_COSTS.length
      ? INCUBATOR_UPGRADE_COSTS[incubatorSpeedLevel]
      : null;
  const speedMult = 1 + incubatorSpeedLevel * 0.2;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#070d24]/78 backdrop-blur-sm p-2.5 sm:p-4">
      <div className="arcade-window w-full max-w-4xl max-h-[92dvh] rounded-2xl flex flex-col overflow-hidden text-white">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-[#283978] bg-[#131d47]">
          <div className="flex items-center gap-3">
            <button
              onClick={onClose}
              aria-label="Volver"
              className="w-9 h-9 rounded-full bg-white border-[2.5px] border-[#0c1229] shadow-md flex items-center justify-center text-[#e53935] hover:scale-105 active:scale-95 transition-transform cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-5 h-5 stroke-[3]" />
            </button>
            <div>
              <h2 className="font-arcade arcade-text text-xl sm:text-2xl font-bold leading-tight">
                La Guardería
              </h2>
              <p className="text-xs text-[#a9c0f0]">
                Incubación en tiempo real (2h a 16h, sigue avanzando al cerrar). Solo nacen en Fase Inicial.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="hidden sm:block rounded-lg bg-[#0d1433] border-2 border-[#2a3c7c] px-2.5 py-1.5 text-xs font-num font-bold text-[#9fc2ff]">
              Recintos: {enclosureCount}
            </div>
            <div className="rounded-lg bg-[#ffd026] border-2 border-[#16182c] px-3 py-1.5 text-xs font-num font-extrabold text-[#16182c] flex items-center gap-1.5">
              <Coins className="w-3.5 h-3.5" />
              <span>{coins}</span>
            </div>
          </div>
        </div>

        <div className="overflow-y-auto p-4 sm:p-5 space-y-5">
          {/* Incubator Thermal Upgrade Banner */}
          <div className="rounded-xl bg-[#0d1536] border-2 border-[#2a3c7c] p-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <Flame className="w-5 h-5 text-[#f97316] shrink-0" />
              <div>
                <div className="text-xs font-extrabold text-white">
                  Calefactor de Incubadoras · Nivel {incubatorSpeedLevel}/{INCUBATOR_UPGRADE_COSTS.length}{' '}
                  <span className="text-[#52e06b] font-num">(×{speedMult.toFixed(1)} velocidad)</span>
                </div>
                <div className="text-[11px] text-[#9cb4e6]">
                  Mejora la temperatura para reducir el tiempo de eclosión de todos tus huevos.
                </div>
              </div>
            </div>
            {nextUpgradeCost !== null ? (
              <button
                onClick={onUpgradeIncubator}
                disabled={coins < nextUpgradeCost}
                className="arcade-btn-gold disabled:opacity-45 rounded-xl px-3 py-1.5 text-xs font-extrabold flex items-center gap-1 cursor-pointer shrink-0"
              >
                <span>Mejorar ·</span>
                <span className="font-num">{nextUpgradeCost}</span>
                <Coins className="w-3.5 h-3.5" />
              </button>
            ) : (
              <span className="rounded-lg bg-[#1e2f6e] px-3 py-1 text-xs font-bold text-[#52e06b]">
                Nivel Máximo
              </span>
            )}
          </div>

          {/* Active Incubator Slots */}
          <section className="space-y-3">
            <div className="flex items-center gap-3">
              <span className="font-arcade text-sm sm:text-base font-bold text-[#ffd026] whitespace-nowrap">
                Incubadoras activas ({eggs.length}/5)
              </span>
              <div className="h-[2px] flex-1 bg-gradient-to-r from-[#ffd026]/80 to-transparent" />
            </div>

            {eggs.length === 0 ? (
              <div className="rounded-xl border-2 border-dashed border-[#344991] bg-[#0c1433]/80 p-5 text-center text-sm text-[#9cb4e6]">
                Aún no hay huevos incubando. Encarga uno abajo para comenzar.
              </div>
            ) : (
              <div className="space-y-3">
                {eggs.map((egg) => {
                  const tierInfo = EGG_TIERS.find((t) => t.tier === egg.tier) || EGG_TIERS[0];
                  const cfg = EGG_CONFIG[egg.tier];
                  const pct = Math.min(100, Math.round((egg.elapsedSec / Math.max(1, egg.durationSec)) * 100));
                  const remainSec = Math.max(0, (egg.durationSec - egg.elapsedSec) / speedMult);

                  if (egg.hatchedPreview) {
                    const prev = egg.hatchedPreview;
                    const sp = POKEDEX_MAP.get(prev.dex);
                    const pMeta = PERSONALITIES[prev.personality];
                    const favFood = FOOD_MAP.get(prev.favoriteFoodId);
                    const typeNames = (sp?.types || []).map((t) => TYPES[t]?.name || t).join(' · ');
                    const draft = nameDrafts[egg.uid] ?? (sp?.name || '');
                    const spriteUrl = `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/${
                      prev.isShiny ? 'shiny/' : ''
                    }${prev.dex}.gif`;
                    const fallbackUrl = sp ? getPortraitUrl(sp.pad, prev.isShiny) : '';

                    return (
                      <div
                        key={egg.uid}
                        className="arcade-card bg-gradient-to-b from-[#d99d1a] to-[#b0750a] p-4 space-y-3"
                      >
                        <div className="flex items-center gap-4 relative z-10">
                          <div className="arcade-icon-box w-20 h-20 rounded-xl flex items-center justify-center shrink-0">
                            <img
                              src={spriteUrl}
                              alt={sp?.name || 'Cría'}
                              onError={(e) => {
                                const img = e.currentTarget;
                                if (img.dataset.fb !== '1' && fallbackUrl) {
                                  img.dataset.fb = '1';
                                  img.src = fallbackUrl;
                                }
                              }}
                              className="max-h-16 max-w-16 object-contain [image-rendering:pixelated]"
                            />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2">
                              <span className="font-arcade arcade-text text-xl font-bold">
                                ¡Ha nacido {sp?.name || 'un Pokémon'}!
                              </span>
                              {prev.isShiny && (
                                <span className="rounded-md bg-[#121a3d] px-2 py-0.5 text-xs font-bold text-[#ffd026] flex items-center gap-1">
                                  <Sparkles className="w-3.5 h-3.5" /> ¡SHINY!
                                </span>
                              )}
                            </div>
                            <div className="text-xs font-bold text-white/95 mt-0.5">
                              {typeNames} · Carácter {pMeta.label}
                            </div>
                            <div className="flex items-center gap-1.5 text-xs text-white/95 mt-1">
                              <span>Comida favorita:</span>
                              {favFood && <FoodPixelIcon foodId={favFood.id} size={18} />}
                              <span className="font-bold">{favFood?.name || 'Bayas'}</span>
                            </div>
                          </div>
                        </div>

                        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 relative z-10">
                          <input
                            type="text"
                            maxLength={18}
                            value={draft}
                            onChange={(e) =>
                              setNameDrafts((prevMap) => ({ ...prevMap, [egg.uid]: e.target.value }))
                            }
                            placeholder="Ponle nombre..."
                            className="flex-1 rounded-xl border-2 border-[#16182c] bg-[#0f1738] px-3 py-2 text-sm text-white focus:outline-none"
                          />
                          <button
                            onClick={() => onDecideEgg(egg.uid, true, draft)}
                            disabled={enclosureCount === 0}
                            className="arcade-btn-green disabled:opacity-45 rounded-xl text-xs font-extrabold px-4 py-2.5 flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
                          >
                            <Heart className="w-3.5 h-3.5" />
                            <span>Quedármelo</span>
                          </button>
                          <button
                            onClick={() => onDecideEgg(egg.uid, false)}
                            className="arcade-hud-btn rounded-xl text-xs font-extrabold text-[#ffd026] px-4 py-2.5 whitespace-nowrap cursor-pointer"
                          >
                            Liberar (+{tierInfo.releaseCoins})
                          </button>
                        </div>
                      </div>
                    );
                  }

                  const isMystery = Boolean(egg.isMystery);
                  const mysteryShell =
                    egg.mysteryPattern === 'gold'
                      ? '#fde047'
                      : egg.mysteryPattern === 'stars'
                      ? '#c084fc'
                      : egg.mysteryPattern === 'swirl'
                      ? '#67e8f9'
                      : '#f9a8d4';
                  const mysterySpot =
                    egg.mysteryPattern === 'gold'
                      ? '#b45309'
                      : egg.mysteryPattern === 'stars'
                      ? '#4c1d95'
                      : '#be185d';

                  return (
                    <div
                      key={egg.uid}
                      className={`arcade-card bg-gradient-to-b ${
                        isMystery ? 'from-[#6d28d9] to-[#4c1d95]' : tierInfo.gradient
                      } p-3.5 flex items-center gap-3.5`}
                    >
                      <div className="arcade-icon-box w-14 h-14 rounded-xl flex items-center justify-center shrink-0 relative z-10">
                        <PixelEggIcon
                          shell={isMystery ? mysteryShell : tierInfo.shellColor}
                          spot={isMystery ? mysterySpot : tierInfo.spotColor}
                          ready={egg.ready}
                        />
                        {isMystery && (
                          <span className="absolute -bottom-1 -right-1 rounded bg-[#ffd026] text-[#16182c] px-1 text-[9px] font-black">
                            ???
                          </span>
                        )}
                      </div>
                      <div className="flex-1 min-w-0 relative z-10">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-arcade arcade-text text-lg font-bold">
                            {isMystery ? 'Huevo Misterioso (???)' : cfg.label}
                          </span>
                          {egg.ready ? (
                            <span className="rounded-md bg-[#ffd026] text-[#16182c] px-2 py-0.5 text-xs font-extrabold">
                              ¡Listo para abrir!
                            </span>
                          ) : (
                            <span className="rounded-md bg-[#121a3d]/80 px-2.5 py-0.5 text-xs font-num font-bold flex items-center gap-1">
                              <Clock className="w-3.5 h-3.5" /> {formatDurationMMSS(remainSec)}
                            </span>
                          )}
                        </div>
                        <div className="mt-2 h-3 rounded-full bg-[#0e1636] border border-black/40 overflow-hidden">
                          <div
                            className={`h-full transition-all duration-300 ${
                              egg.ready ? 'bg-[#ffd026]' : 'bg-[#66e37a]'
                            }`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                      {egg.ready && (
                        <button
                          onClick={() => onHatchPreview(egg.uid)}
                          className="arcade-btn-gold relative z-10 rounded-xl text-xs font-extrabold px-4 py-2.5 whitespace-nowrap cursor-pointer"
                        >
                          ¡Eclosionar!
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Create New Egg (4 Tiers with realistic long timers!) */}
          <section className="space-y-3">
            <div className="flex items-center gap-3">
              <span className="font-arcade text-sm sm:text-base font-bold text-[#ffd026] whitespace-nowrap">
                Encargar nuevo huevo
              </span>
              <div className="h-[2px] flex-1 bg-gradient-to-r from-[#ffd026]/80 to-transparent" />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {EGG_TIERS.map((t) => {
                const cfg = EGG_CONFIG[t.tier];
                const locked = level < cfg.minLevel;
                const disabled = locked || eggs.length >= 3 || coins < cfg.price;
                const shinyPct = ((shinyCharmOwned ? cfg.shinyOdds * 2.5 : cfg.shinyOdds) * 100).toFixed(1);
                return (
                  <div
                    key={t.tier}
                    className={`arcade-card bg-gradient-to-b ${t.gradient} p-3.5 flex flex-col justify-between gap-3 ${
                      locked ? 'opacity-70' : ''
                    }`}
                  >
                    <div className="relative z-10">
                      <div className="flex items-center gap-3 mb-2">
                        <div className="arcade-icon-box w-12 h-12 rounded-xl flex items-center justify-center shrink-0">
                          <PixelEggIcon shell={t.shellColor} spot={t.spotColor} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="font-arcade arcade-text text-base font-bold leading-tight">
                            {cfg.label}
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-num font-bold text-white/95 mt-0.5">
                            <span className="rounded bg-black/30 px-1.5 py-0.5">
                              ⏱ {formatDurationMMSS(cfg.durationSec / speedMult)}
                            </span>
                            <span className="rounded bg-black/30 px-1.5 py-0.5 text-[#ffd026]">
                              ★ Shiny {shinyPct}%
                            </span>
                          </div>
                        </div>
                      </div>
                      <p className="text-xs text-white/92 leading-snug">{t.desc}</p>
                    </div>

                    <button
                      onClick={() => onCreateEgg(t.tier)}
                      disabled={disabled}
                      className="arcade-btn-gold disabled:opacity-45 relative z-10 w-full rounded-xl text-xs font-extrabold py-2 px-3 flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
                    >
                      {locked ? (
                        <>
                          <Lock className="w-3.5 h-3.5" />
                          <span>Requiere Nivel {cfg.minLevel}</span>
                        </>
                      ) : (
                        <>
                          <Coins className="w-3.5 h-3.5" />
                          <span className="font-num">{cfg.price}</span>
                          <span>Incubar</span>
                        </>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
