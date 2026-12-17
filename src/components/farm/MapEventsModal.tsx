import React, { useEffect, useState } from 'react';
import {
  CalendarClock,
  Clock,
  Compass,
  Sparkles,
  Truck,
  Users,
  X,
} from 'lucide-react';
import type { FarmEngine, FarmEngineSnapshot } from '../../farm/engine';
import { DAILY_BONUS_MAP } from '../../farm/worldEvents';
import { WEATHER_META } from '../../sanctuary/speciesMeta';
import { PokemonThumb } from './PokemonThumb';

interface MapEventsModalProps {
  snap: FarmEngineSnapshot;
  engine: FarmEngine;
  onOpenTruck: () => void;
  onClose: () => void;
}

function formatCountdown(ms: number): string {
  const sec = Math.max(0, Math.ceil(ms / 1000));
  if (sec < 60) return `${sec}s`;
  const min = Math.floor(sec / 60);
  const rem = sec % 60;
  if (min < 60) return rem > 0 ? `${min}m ${rem}s` : `${min}m`;
  const hrs = Math.floor(min / 60);
  const remMin = min % 60;
  return remMin > 0 ? `${hrs}h ${remMin}m` : `${hrs}h`;
}

export function countActiveMapEvents(snap: FarmEngineSnapshot): {
  total: number;
  urgent: boolean;
} {
  const save = snap.save;
  let total = 0;
  let urgent = false;

  if (save.stowawayEncounter) {
    total += 1;
    urgent = true;
  }
  if (snap.canSpinDailyGachapon) {
    total += 1;
  }
  if (save.migrationEvent) {
    total += 1;
    urgent = true;
  }
  if (save.travelingMerchant) {
    total += 1;
  }
  if (save.mischievousPest) {
    total += 1;
    urgent = true;
  }
  if (save.rescueChain) {
    total += 1;
  }
  if (save.shakingProp) {
    total += 1;
  }
  if (save.deliveryTruck?.status === 'parked') {
    total += 1;
  }
  if (save.visitors.length > 0) {
    total += save.visitors.length;
  }
  if (save.weeklyLegendary && !save.weeklyLegendary.claimed && save.level >= 2) {
    total += 1;
  }
  if ((save.farmCollectibles?.length || 0) > 0) {
    total += 1;
  }
  const poopCount = save.poops?.length || 0;
  if (poopCount > 0) {
    total += 1;
    if (poopCount > 5) urgent = true;
  }

  return { total, urgent };
}

export const MapEventsModal: React.FC<MapEventsModalProps> = ({
  snap,
  engine,
  onOpenTruck,
  onClose,
}) => {
  const [now, setNow] = useState(() => Date.now());
  const save = snap.save;

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const dailyBonus = save.dailyBonusId ? DAILY_BONUS_MAP.get(save.dailyBonusId) : undefined;
  const weatherEmoji =
    save.weather === 'lluvia'
      ? '🌧️'
      : save.weather === 'viento'
      ? '🍃'
      : save.weather === 'arcoiris'
      ? '🌈'
      : '☀️';
  const weatherEffect =
    save.weather === 'arcoiris'
      ? 'Monedas ×2 activas'
      : save.weather === 'lluvia'
      ? 'Cultivos crecen ×1.6 más rápido'
      : save.weather === 'viento'
      ? 'Brisa mágica: aparecen hojas y tesoros'
      : 'Tiempo apacible en todo el valle';

  const { total } = countActiveMapEvents(snap);
  const collectibles = save.farmCollectibles || [];
  const parkedTruck = save.deliveryTruck?.status === 'parked';
  const filledCrates = save.deliveryTruck?.crates.filter((c) => c.filled).length || 0;
  const totalCrates = save.deliveryTruck?.crates.length || 0;
  const showLegendary = Boolean(
    save.weeklyLegendary && !save.weeklyLegendary.claimed && save.level >= 2
  );

  const openAndClose = (fn: () => void) => {
    onClose();
    fn();
  };

  return (
    <div
      className="fixed inset-0 z-45 bg-[#060a1c]/75 backdrop-blur-xs flex items-center justify-center p-4 sm:p-6"
      onClick={onClose}
    >
      <div
        className="arcade-window w-full max-w-2xl max-h-[84%] rounded-2xl flex flex-col overflow-hidden text-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="shrink-0 bg-gradient-to-r from-[#1f2e6b] via-[#2b3f8f] to-[#1a285c] px-4 py-3 border-b-2 border-[#0b1024] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#ffd026]/20 border-2 border-[#ffd026] flex items-center justify-center shrink-0">
              <CalendarClock className="w-5 h-5 text-[#ffd026]" />
            </div>
            <div className="min-w-0">
              <h2 className="font-arcade text-base sm:text-lg font-extrabold text-white leading-tight truncate">
                Eventos del Mapa
              </h2>
              <p className="text-[11px] font-semibold text-[#b8ccf5] truncate">
                {total > 0
                  ? `${total} ${total === 1 ? 'evento activo' : 'eventos activos'} ahora mismo en el santuario`
                  : 'Todo lo que ocurre ahora mismo en el santuario'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Cerrar eventos"
            className="w-8 h-8 rounded-xl bg-[#0e1636] border-2 border-[#2c4382] hover:border-[#ffd026] flex items-center justify-center text-[#dbe8ff] cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 min-h-0 overflow-y-auto p-3.5 sm:p-4 space-y-3 bg-[#10183a]">
          {/* Atmosphere & Daily Bonus Summary Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <div className="rounded-xl bg-[#182557] border-2 border-[#2c4382] px-3 py-2.5 flex items-center gap-2.5">
              <span className="text-2xl leading-none shrink-0">{weatherEmoji}</span>
              <div className="min-w-0">
                <div className="text-xs font-extrabold text-white flex items-center gap-1.5">
                  <span>Clima: {WEATHER_META[save.weather]?.label || 'Soleado'}</span>
                  {save.weather === 'arcoiris' && save.rainbowUntilMs && save.rainbowUntilMs > now && (
                    <span className="text-[10px] font-num text-[#ffd026]">
                      ({formatCountdown(save.rainbowUntilMs - now)})
                    </span>
                  )}
                </div>
                <div className="text-[11px] text-[#b4c8f2] leading-snug">{weatherEffect}</div>
              </div>
            </div>

            {dailyBonus && (
              <div className="rounded-xl bg-[#1f234d] border-2 border-amber-400/50 px-3 py-2.5 flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-amber-400/15 border border-amber-300/60 flex items-center justify-center shrink-0">
                  <Sparkles className="w-4 h-4 text-[#ffd026]" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-extrabold text-[#ffe27a] truncate">
                    Bonus hoy: {dailyBonus.shortLabel}
                  </div>
                  <div className="text-[11px] text-[#d6dff7] leading-snug">
                    {dailyBonus.description}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Active Events List */}
          <div className="space-y-2">
            {/* 0. Pokémon Poops Cleanup Alert (+3 EXP each; >5 causes sickness!) */}
            {(save.poops?.length || 0) > 0 && (() => {
              const poops = save.poops || [];
              const danger = poops.length > 5;
              const first = poops[0];
              return (
                <div
                  className={`rounded-xl border-2 p-3 flex items-center justify-between gap-3 shadow-lg ${
                    danger
                      ? 'bg-gradient-to-r from-rose-950/95 to-amber-950/85 border-rose-400'
                      : 'bg-[#1a2245] border-amber-500/60'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-11 h-11 rounded-xl bg-black/35 border border-amber-300/50 flex items-center justify-center text-2xl shrink-0">
                      💩
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs sm:text-sm font-black text-amber-100">
                        {poops.length} {poops.length === 1 ? 'caca por limpiar' : 'cacas por limpiar'} (+3 EXP c/u)
                      </div>
                      <p className="text-[11px] text-amber-100/85 leading-snug">
                        {danger
                          ? '⚠ ¡Más de 5 acumuladas! Tus Pokémon pueden enfermar si no las recoges.'
                          : 'Tócalas en el suelo para mantener el santuario limpio y ganar experiencia.'}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() =>
                      openAndClose(() => {
                        if (first.location === 'house') {
                          engine.setViewZone('house');
                        } else {
                          engine.focusWorldCoords(
                            Math.floor(first.x / 48),
                            Math.floor(first.y / 48)
                          );
                        }
                      })
                    }
                    className={`px-3 py-1.5 rounded-xl border-2 border-[#0b1024] text-xs font-extrabold whitespace-nowrap cursor-pointer shrink-0 flex items-center gap-1 ${
                      danger
                        ? 'bg-rose-500 hover:bg-rose-400 text-white'
                        : 'bg-amber-400 hover:bg-amber-300 text-[#16182c]'
                    }`}
                  >
                    <Compass className="w-3.5 h-3.5" />
                    {first.location === 'house' ? 'Ir a Casa' : 'Ubicar'}
                  </button>
                </div>
              );
            })()}

            {/* 1. Live Stowaway */}
            {save.stowawayEncounter && (
              <div className="rounded-xl bg-gradient-to-r from-emerald-900/90 to-teal-900/80 border-2 border-emerald-300 p-3 flex items-center justify-between gap-3 shadow-lg">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-11 h-11 rounded-xl bg-emerald-950/70 border border-emerald-300/60 flex items-center justify-center shrink-0">
                    <PokemonThumb
                      dex={save.stowawayEncounter.dex}
                      isShiny={save.stowawayEncounter.isShiny}
                      size={38}
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs sm:text-sm font-black text-emerald-100 flex items-center gap-1.5 flex-wrap">
                      <span>👀 ¡Polizón {save.stowawayEncounter.name}!</span>
                      <span className="text-[10px] font-num bg-emerald-950/80 border border-emerald-300/50 px-1.5 py-0.5 rounded text-emerald-200">
                        ⏱ {formatCountdown(save.stowawayEncounter.expiresAtMs - now)}
                      </span>
                    </div>
                    <p className="text-[11px] text-emerald-100/85 truncate">
                      Llegó escondido en: {save.stowawayEncounter.sourceLabel}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() =>
                    openAndClose(() =>
                      engine.openWorldEvent('stowaway', save.stowawayEncounter?.uid)
                    )
                  }
                  className="arcade-btn-green px-3 py-1.5 rounded-xl text-xs font-extrabold whitespace-nowrap cursor-pointer shrink-0"
                >
                  ¡Atender!
                </button>
              </div>
            )}

            {/* 2. Daily Free Gachapon */}
            {snap.canSpinDailyGachapon && (
              <div className="rounded-xl bg-gradient-to-r from-rose-900/85 to-amber-900/75 border-2 border-yellow-300 p-3 flex items-center justify-between gap-3 shadow-lg">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-11 h-11 rounded-xl bg-rose-950/70 border border-yellow-300/60 flex items-center justify-center text-2xl shrink-0">
                    🎰
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs sm:text-sm font-black text-yellow-100">
                      Gachapón Pokéball Diario Gratis
                    </div>
                    <p className="text-[11px] text-amber-100/85">
                      Tienes tu tirada diaria disponible para conseguir un nuevo Pokémon.
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => openAndClose(() => engine.openWorldEvent('gachapon'))}
                  className="arcade-btn-gold px-3 py-1.5 rounded-xl text-xs font-extrabold whitespace-nowrap cursor-pointer shrink-0"
                >
                  ¡Tirar!
                </button>
              </div>
            )}

            {/* 3. Valley Migration Event */}
            {save.migrationEvent && (
              <div className="rounded-xl bg-gradient-to-r from-amber-900/85 to-yellow-900/70 border-2 border-amber-300 p-3 flex items-center justify-between gap-3 shadow-lg">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-11 h-11 rounded-xl bg-amber-950/70 border border-amber-300/60 flex items-center justify-center text-2xl shrink-0">
                    🌟
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs sm:text-sm font-black text-amber-100 flex items-center gap-1.5 flex-wrap">
                      <span>{save.migrationEvent.themeTitle}</span>
                      <span className="text-[10px] font-num bg-amber-950/80 border border-amber-300/50 px-1.5 py-0.5 rounded text-amber-200">
                        ⏱ {formatCountdown(save.migrationEvent.expiresAtMs - now)}
                      </span>
                    </div>
                    <p className="text-[11px] text-amber-100/85">
                      Manada en paso ({save.migrationEvent.members.filter((m) => !m.resolved).length} activos) · Enfoque: {save.migrationEvent.typeFocus}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => openAndClose(() => engine.openWorldEvent('migration_leader'))}
                  className="arcade-btn-gold px-3 py-1.5 rounded-xl text-xs font-extrabold whitespace-nowrap cursor-pointer shrink-0"
                >
                  Ver Manada
                </button>
              </div>
            )}

            {/* 4. Traveling Balloon Merchant */}
            {save.travelingMerchant && (
              <div className="rounded-xl bg-gradient-to-r from-purple-900/85 to-fuchsia-900/75 border-2 border-fuchsia-300 p-3 flex items-center justify-between gap-3 shadow-lg">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-11 h-11 rounded-xl bg-purple-950/70 border border-fuchsia-300/60 flex items-center justify-center text-2xl shrink-0">
                    🎈
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs sm:text-sm font-black text-fuchsia-100 flex items-center gap-1.5 flex-wrap">
                      <span>Globo Mercader · {save.travelingMerchant.merchantName}</span>
                      <span className="text-[10px] font-num bg-purple-950/80 border border-fuchsia-300/50 px-1.5 py-0.5 rounded text-fuchsia-200">
                        ⏱ {formatCountdown(save.travelingMerchant.expiresAtMs - now)}
                      </span>
                    </div>
                    <p className="text-[11px] text-fuchsia-100/85">
                      Ofertas limitadas e intercambio especial disponibles por tiempo limitado.
                    </p>
                  </div>
                </div>
                <button
                  onClick={() =>
                    openAndClose(() =>
                      engine.openWorldEvent('merchant', save.travelingMerchant?.uid)
                    )
                  }
                  className="px-3 py-1.5 rounded-xl bg-fuchsia-500 hover:bg-fuchsia-400 border-2 border-[#0b1024] text-xs font-extrabold text-white whitespace-nowrap cursor-pointer shrink-0"
                >
                  Ver Ofertas
                </button>
              </div>
            )}

            {/* 5. Mischievous Pest */}
            {save.mischievousPest && (
              <div className="rounded-xl bg-gradient-to-r from-orange-900/85 to-red-900/75 border-2 border-orange-300 p-3 flex items-center justify-between gap-3 shadow-lg">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-11 h-11 rounded-xl bg-orange-950/70 border border-orange-300/60 flex items-center justify-center shrink-0">
                    <PokemonThumb dex={save.mischievousPest.dex} isShiny={false} size={38} />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs sm:text-sm font-black text-orange-100 flex items-center gap-1.5 flex-wrap">
                      <span>🐾 ¡{save.mischievousPest.name} travieso!</span>
                      <span className="text-[10px] font-num bg-orange-950/80 border border-orange-300/50 px-1.5 py-0.5 rounded text-orange-200">
                        ⏱ {formatCountdown(save.mischievousPest.expiresAtMs - now)}
                      </span>
                    </div>
                    <p className="text-[11px] text-orange-100/85 truncate">
                      Anda merodeando tras: {save.mischievousPest.stolenItemLabel}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() =>
                    openAndClose(() => engine.openWorldEvent('pest', save.mischievousPest?.uid))
                  }
                  className="px-3 py-1.5 rounded-xl bg-orange-500 hover:bg-orange-400 border-2 border-[#0b1024] text-xs font-extrabold text-white whitespace-nowrap cursor-pointer shrink-0"
                >
                  ¡Atrapar!
                </button>
              </div>
            )}

            {/* 6. 3-Step Rescue Chain */}
            {save.rescueChain && (
              <div className="rounded-xl bg-gradient-to-r from-pink-900/85 to-rose-900/75 border-2 border-pink-300 p-3 flex items-center justify-between gap-3 shadow-lg">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-11 h-11 rounded-xl bg-pink-950/70 border border-pink-300/60 flex items-center justify-center shrink-0">
                    <PokemonThumb
                      dex={save.rescueChain.dex}
                      isShiny={save.rescueChain.isShiny}
                      size={38}
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs sm:text-sm font-black text-pink-100 flex items-center gap-1.5 flex-wrap">
                      <span>💚 Rescate de {save.rescueChain.name} ({save.rescueChain.step}/3)</span>
                      <span className="text-[10px] font-num bg-pink-950/80 border border-pink-300/50 px-1.5 py-0.5 rounded text-pink-200">
                        ⏱ {formatCountdown(save.rescueChain.expiresAtMs - now)}
                      </span>
                    </div>
                    <p className="text-[11px] text-pink-100/85 truncate">
                      {save.rescueChain.storyTitle}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() =>
                    openAndClose(() =>
                      engine.openWorldEvent('rescue_chain', save.rescueChain?.uid)
                    )
                  }
                  className="px-3 py-1.5 rounded-xl bg-pink-500 hover:bg-pink-400 border-2 border-[#0b1024] text-xs font-extrabold text-white whitespace-nowrap cursor-pointer shrink-0"
                >
                  Ayudar
                </button>
              </div>
            )}

            {/* 7. Shaking Prop on Map */}
            {save.shakingProp && (
              <div className="rounded-xl bg-[#182c4f] border-2 border-lime-400/70 p-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-11 h-11 rounded-xl bg-lime-950/70 border border-lime-300/50 flex items-center justify-center text-2xl shrink-0">
                    🌿
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs sm:text-sm font-extrabold text-lime-200 flex items-center gap-1.5 flex-wrap">
                      <span>¡Algo se mueve en {save.shakingProp.propName}!</span>
                      <span className="text-[10px] font-num bg-lime-950/80 border border-lime-300/40 px-1.5 py-0.5 rounded text-lime-200">
                        ⏱ {formatCountdown(save.shakingProp.expiresAtMs - now)}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#c7dcff]">
                      Acércate y tócalo en el mapa para descubrir qué se esconde ahí.
                    </p>
                  </div>
                </div>
                <button
                  onClick={() =>
                    openAndClose(() => {
                      if (save.shakingProp) {
                        engine.focusWorldCoords(save.shakingProp.col, save.shakingProp.row);
                      }
                    })
                  }
                  className="px-3 py-1.5 rounded-xl bg-lime-500 hover:bg-lime-400 border-2 border-[#0b1024] text-xs font-extrabold text-[#0b1424] whitespace-nowrap cursor-pointer shrink-0 flex items-center gap-1"
                >
                  <Compass className="w-3.5 h-3.5" />
                  Ubicar
                </button>
              </div>
            )}

            {/* 8. Delivery Truck Parked */}
            {parkedTruck && (
              <div className="rounded-xl bg-[#162754] border-2 border-sky-400/70 p-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-11 h-11 rounded-xl bg-sky-950/80 border border-sky-300/50 flex items-center justify-center shrink-0">
                    <Truck className="w-5 h-5 text-sky-300" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs sm:text-sm font-extrabold text-sky-100 flex items-center gap-1.5 flex-wrap">
                      <span>Envío Grande estacionado ({filledCrates}/{totalCrates} cajas)</span>
                      {save.deliveryTruck.departsAtMs && save.deliveryTruck.departsAtMs > now && (
                        <span className="text-[10px] font-num bg-sky-950/80 border border-sky-300/40 px-1.5 py-0.5 rounded text-sky-200">
                          ⏱ {formatCountdown(save.deliveryTruck.departsAtMs - now)}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-sky-200/85">
                      Llena todas las cajas para ganar el cofre de +{save.deliveryTruck.jackpotCoins} monedas.
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => openAndClose(onOpenTruck)}
                  className="px-3 py-1.5 rounded-xl bg-sky-500 hover:bg-sky-400 border-2 border-[#0b1024] text-xs font-extrabold text-white whitespace-nowrap cursor-pointer shrink-0"
                >
                  Abrir
                </button>
              </div>
            )}

            {/* 9. Waiting Visitors in Queue */}
            {save.visitors.map((v) => (
              <div
                key={v.uid}
                className="rounded-xl bg-[#162754] border-2 border-teal-400/65 p-3 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-11 h-11 rounded-xl bg-teal-950/70 border border-teal-300/50 flex items-center justify-center shrink-0">
                    <PokemonThumb dex={v.dex} isShiny={v.isShiny} size={38} />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs sm:text-sm font-extrabold text-teal-100 flex items-center gap-1.5 flex-wrap">
                      <Users className="w-3.5 h-3.5 text-teal-300 shrink-0" />
                      <span>Visitante: {v.name}</span>
                      <span className="text-[10px] font-num bg-teal-950/80 border border-teal-300/40 px-1.5 py-0.5 rounded text-teal-200">
                        ⏱ {formatCountdown(v.expiresAtMs - now)}
                      </span>
                    </div>
                    <p className="text-[11px] text-teal-100/80 truncate">
                      En la fila de visitas · Recompensa: +{v.rewardCoins} monedas
                    </p>
                  </div>
                </div>
                <button
                  onClick={() =>
                    openAndClose(() => engine.openBuildingPanel('visitor', v.uid))
                  }
                  className="px-3 py-1.5 rounded-xl bg-teal-500 hover:bg-teal-400 border-2 border-[#0b1024] text-xs font-extrabold text-[#071821] whitespace-nowrap cursor-pointer shrink-0"
                >
                  Atender
                </button>
              </div>
            ))}

            {/* 10. Weekly Legendary */}
            {showLegendary && save.weeklyLegendary && (
              <div className="rounded-xl bg-gradient-to-r from-[#241b57] to-[#1a2559] border-2 border-[#ffd026]/80 p-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-11 h-11 rounded-xl bg-[#11183c] border border-[#ffd026]/60 flex items-center justify-center shrink-0">
                    <PokemonThumb dex={save.weeklyLegendary.dex} isShiny={false} size={38} />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs sm:text-sm font-extrabold text-[#ffe27a]">
                      ✨ Visita Legendaria: {save.weeklyLegendary.name}
                    </div>
                    <p className="text-[11px] text-[#d2defa] truncate">
                      {save.weeklyLegendary.title} · Disponible esta semana en el altar del mapa.
                    </p>
                  </div>
                </div>
                <button
                  onClick={() =>
                    openAndClose(() =>
                      engine.openBuildingPanel('legendary', String(save.weeklyLegendary.dex))
                    )
                  }
                  className="arcade-btn-gold px-3 py-1.5 rounded-xl text-xs font-extrabold whitespace-nowrap cursor-pointer shrink-0"
                >
                  Ver Altar
                </button>
              </div>
            )}

            {/* 11. Sparkling Collectibles on the Ground */}
            {collectibles.length > 0 && (
              <div className="rounded-xl bg-[#17244d] border-2 border-yellow-400/50 p-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-11 h-11 rounded-xl bg-yellow-950/60 border border-yellow-300/50 flex items-center justify-center text-2xl shrink-0">
                    ✨
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs sm:text-sm font-extrabold text-yellow-100">
                      {collectibles.length}{' '}
                      {collectibles.length === 1
                        ? 'objeto brillante en el suelo'
                        : 'objetos brillantes en el suelo'}
                    </div>
                    <p className="text-[11px] text-[#c7d8fa]">
                      Monedas, bayas doradas, setas o tréboles esperando ser recogidos por la granja.
                    </p>
                  </div>
                </div>
                <button
                  onClick={() =>
                    openAndClose(() => {
                      const first = collectibles[0];
                      if (first) engine.focusWorldCoords(first.col, first.row);
                    })
                  }
                  className="px-3 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 border-2 border-[#0b1024] text-xs font-extrabold text-[#16182c] whitespace-nowrap cursor-pointer shrink-0 flex items-center gap-1"
                >
                  <Compass className="w-3.5 h-3.5" />
                  Ir a uno
                </button>
              </div>
            )}

            {/* Empty State when calm */}
            {total === 0 && (
              <div className="rounded-2xl bg-[#16224e] border-2 border-dashed border-[#344e94] p-6 text-center space-y-2">
                <div className="text-3xl">🌤️</div>
                <div className="font-arcade text-base font-bold text-white">
                  El santuario está tranquilo ahora mismo
                </div>
                <p className="text-xs text-[#b4c8f2] max-w-md mx-auto leading-relaxed">
                  Cuando aparezcan globos mercaderes, visitantes, migraciones, Pokémon traviesos,
                  rescates o el envío grande, los verás todos reunidos aquí.
                </p>
                {save.deliveryTruck?.status === 'away' && save.deliveryTruck.returnsAtMs > now && (
                  <div className="inline-flex items-center gap-1.5 mt-1 px-3 py-1 rounded-lg bg-[#0f1738] border border-[#2c4382] text-[11px] font-semibold text-sky-200">
                    <Clock className="w-3.5 h-3.5 text-sky-300" />
                    <span>
                      Próximo camión de envíos en {formatCountdown(save.deliveryTruck.returnsAtMs - now)}
                    </span>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
