import React, { useEffect, useState } from 'react';
import {
  Compass,
  Egg,
  Gift,
  Heart,
  Music,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  Utensils,
  Wind,
  X,
} from 'lucide-react';
import { POKEDEX_MAP } from '../../game/pokedex';
import { FOODS, FOOD_MAP } from '../../sanctuary/foods';
import type { FarmEngine, FarmEngineSnapshot, WorldEventTrigger } from '../../farm/engine';
import { SECRET_ALTAR_RECIPES, type DailyGachaponResult } from '../../farm/worldEvents';
import type { BallId } from '../../farm/types';
import { PokemonThumb as PokemonPortrait } from './PokemonThumb';

interface Props {
  engine: FarmEngine;
  snap: FarmEngineSnapshot;
  trigger: WorldEventTrigger;
  onClose: () => void;
}

export const WorldEventsModal: React.FC<Props> = ({ engine, snap, trigger, onClose }) => {
  const { save } = snap;
  const [gachaSpinning, setGachaSpinning] = useState(false);
  const [gachaResult, setGachaResult] = useState<DailyGachaponResult | null>(null);
  const [tradePetUid, setTradePetUid] = useState<string>('');
  const [nowMs, setNowMs] = useState(Date.now());

  useEffect(() => {
    const t = window.setInterval(() => setNowMs(Date.now()), 250);
    return () => window.clearInterval(t);
  }, []);

  const handleSpinGachapon = () => {
    if (gachaSpinning || !snap.canSpinDailyGachapon) return;
    setGachaSpinning(true);
    window.setTimeout(() => {
      const res = engine.spinDailyPokeballGachapon();
      setGachaSpinning(false);
      if (res) {
        setGachaResult(res);
        // Auto-exit the gachapon modal shortly after giving the Pokémon so it never gets stuck
        window.setTimeout(() => {
          onClose();
        }, 2400);
      } else {
        onClose();
      }
    }, 850);
  };

  // --- 1. DAILY POKÉBALL GACHAPON ---
  if (trigger.kind === 'gachapon') {
    const canSpin = snap.canSpinDailyGachapon;
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 backdrop-blur-sm p-4 sm:p-6">
        <div className="world-event-window w-full max-w-md rounded-2xl border-2 border-amber-400/70 bg-gradient-to-b from-slate-900 via-indigo-950 to-slate-900 shadow-2xl overflow-hidden flex flex-col text-white">
          <div className="flex items-center justify-between px-4 py-2.5 bg-gradient-to-r from-rose-600/90 to-amber-500/90 shrink-0">
            <div className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-yellow-200" />
              <h2 className="font-bold text-base tracking-tight">Gachapón Diario de Poké Ball</h2>
            </div>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg bg-black/25 hover:bg-black/40 transition cursor-pointer"
              aria-label="Cerrar"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-5 flex flex-col items-center text-center gap-3.5">
            <p className="text-xs text-slate-300 leading-relaxed">
              Una vez al día puedes abrir una cápsula Poké Ball misteriosa completamente gratis.
              ¡Puede salir un Pokémon común, raro, épico o incluso un Legendario o Shiny!
            </p>

            {/* Animated Pokéball Capsule Dome */}
            <div className="relative w-32 h-32 flex items-center justify-center">
              <div
                className={`w-24 h-24 rounded-full border-4 border-slate-900 shadow-xl relative overflow-hidden transition-transform duration-300 ${
                  gachaSpinning ? 'animate-bounce scale-110' : ''
                }`}
                style={{
                  background: gachaResult
                    ? `linear-gradient(180deg, ${gachaResult.ballColor} 0%, ${gachaResult.ballColor} 48%, #0f172a 48%, #0f172a 54%, #f8fafc 54%, #e2e8f0 100%)`
                    : 'linear-gradient(180deg, #ef4444 0%, #dc2626 48%, #0f172a 48%, #0f172a 54%, #f8fafc 54%, #e2e8f0 100%)',
                }}
              >
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="w-7 h-7 rounded-full bg-white border-4 border-slate-900 flex items-center justify-center">
                    <div
                      className={`w-2.5 h-2.5 rounded-full ${
                        canSpin || gachaSpinning ? 'bg-amber-400 animate-ping' : 'bg-slate-300'
                      }`}
                    />
                  </div>
                </div>
              </div>
            </div>

            {gachaResult ? (
              <div className="w-full rounded-xl bg-white/10 border border-amber-300/60 p-4 flex flex-col items-center gap-2.5">
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-amber-400 text-slate-950">
                    {gachaResult.tier}
                  </span>
                  {gachaResult.isShiny && (
                    <span className="text-[11px] font-extrabold uppercase px-2.5 py-0.5 rounded-full bg-fuchsia-500 text-white">
                      ★ SHINY
                    </span>
                  )}
                </div>
                <div className="w-20 h-20 flex items-center justify-center">
                  <PokemonPortrait dex={gachaResult.dex} isShiny={gachaResult.isShiny} size={74} />
                </div>
                <div className="font-extrabold text-lg text-amber-200">¡Has conseguido a {gachaResult.name}!</div>
                <p className="text-xs text-emerald-300">
                  Ya está paseando feliz en tu santuario. Saliendo a la granja...
                </p>
                <button
                  onClick={onClose}
                  className="w-full py-2.5 rounded-xl bg-gradient-to-r from-emerald-400 to-amber-400 text-slate-950 font-black text-xs shadow-lg hover:brightness-110 active:scale-95 transition cursor-pointer"
                >
                  ¡Genial! Ir a verlo en la granja
                </button>
              </div>
            ) : (
              <div className="w-full flex flex-col gap-2">
                <button
                  onClick={handleSpinGachapon}
                  disabled={!canSpin || gachaSpinning}
                  className={`w-full py-3 rounded-xl font-extrabold text-sm shadow-lg transition flex items-center justify-center gap-2 cursor-pointer ${
                    canSpin && !gachaSpinning
                      ? 'bg-gradient-to-r from-amber-400 to-rose-500 text-slate-950 hover:brightness-110 active:scale-95'
                      : 'bg-slate-800 text-slate-400 cursor-not-allowed'
                  }`}
                >
                  <Sparkles className="w-4 h-4" />
                  {gachaSpinning
                    ? 'Abriendo cápsula sorpresa...'
                    : canSpin
                    ? 'ABRIR POKÉ BALL GRATIS DE HOY'
                    : 'Ya recogiste tu Poké Ball de hoy (vuelve mañana)'}
                </button>
                {!canSpin && (
                  <button
                    onClick={onClose}
                    className="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-xs font-extrabold text-white transition cursor-pointer"
                  >
                    Volver a la granja
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // --- 2. TRAVELING BALLOON MERCHANT + FAIR TRAVELER TRADE ---
  if (trigger.kind === 'merchant') {
    const merch = save.travelingMerchant;
    if (!merch) {
      return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-3">
          <div className="bg-slate-900 text-white p-5 rounded-2xl border border-slate-700 max-w-sm text-center">
            <p className="text-sm mb-3">El Globo Mercader ya zarpó. ¡Volverá pronto!</p>
            <button onClick={onClose} className="px-4 py-2 rounded-xl bg-amber-500 text-slate-950 font-bold text-xs">
              Cerrar
            </button>
          </div>
        </div>
      );
    }
    const remSec = Math.max(0, Math.ceil((merch.expiresAtMs - nowMs) / 1000));
    const remStr = `${Math.floor(remSec / 60)}:${String(remSec % 60).padStart(2, '0')}`;
    const tradeSp = POKEDEX_MAP.get(merch.tradeOfferDex);
    const hasFoodForTrade = engine.hasRequirements([merch.tradeFoodCost]);
    const tradeablePets = save.pokemon.filter((p) => !engine.isPetBusy(p.uid));

    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 backdrop-blur-sm p-4 sm:p-6">
        <div className="world-event-window w-full max-w-xl flex flex-col rounded-2xl border-2 border-purple-400/70 bg-slate-900 text-white shadow-2xl overflow-hidden">
          <div className="flex items-center justify-between px-4 py-2.5 bg-gradient-to-r from-purple-700 to-fuchsia-600 shrink-0">
            <div>
              <h2 className="font-extrabold text-base flex items-center gap-2">
                🎈 {merch.merchantName} · Globo Misterioso
              </h2>
              <p className="text-[11px] text-purple-100">Se marcha en {remStr} · 3 ofertas locas + Intercambio</p>
            </div>
            <button onClick={onClose} className="p-1.5 rounded-lg bg-black/25 hover:bg-black/40 cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex-1 min-h-0 p-4 overflow-y-auto space-y-4">
            {/* 3 Limited Offers */}
            <div className="space-y-2">
              <div className="text-xs font-bold uppercase tracking-wider text-amber-300">
                Ofertas Locas por Tiempo Limitado
              </div>
              {merch.offers.map((off) => (
                <div
                  key={off.id}
                  className="rounded-xl border border-slate-700 bg-slate-800/75 p-3 flex items-center justify-between gap-3"
                >
                  <div>
                    <div className="font-bold text-sm text-white">{off.title}</div>
                    <div className="text-xs text-emerald-300">{off.rewardLabel}</div>
                    <div className="text-[11px] text-slate-400 mt-0.5">Precio: {off.costDesc}</div>
                  </div>
                  <button
                    disabled={off.bought}
                    onClick={() => engine.buyMerchantOffer(off.id)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-extrabold shrink-0 transition ${
                      off.bought
                        ? 'bg-slate-700 text-slate-400 cursor-not-allowed'
                        : 'bg-amber-400 text-slate-950 hover:bg-amber-300'
                    }`}
                  >
                    {off.bought ? 'Comprado ✓' : 'Canjear'}
                  </button>
                </div>
              ))}
            </div>

            {/* Fair Traveler Trade */}
            <div className="rounded-2xl border border-fuchsia-500/40 bg-fuchsia-950/30 p-3.5 space-y-3">
              <div className="flex items-center justify-between">
                <div className="text-xs font-extrabold uppercase tracking-wider text-fuchsia-300 flex items-center gap-1.5">
                  <RefreshCw className="w-3.5 h-3.5" /> Intercambio Justo de Viajero
                </div>
                {merch.tradeOfferShiny && (
                  <span className="text-[10px] font-black bg-amber-400 text-slate-950 px-2 py-0.5 rounded-full">
                    ★ SHINY
                  </span>
                )}
              </div>

              <div className="flex items-center gap-3">
                <div className="w-16 h-16 rounded-xl bg-slate-900/80 border border-fuchsia-400/40 flex items-center justify-center shrink-0">
                  <PokemonPortrait dex={merch.tradeOfferDex} isShiny={merch.tradeOfferShiny} size={58} />
                </div>
                <div className="text-xs text-slate-200 leading-relaxed">
                  <div className="font-extrabold text-sm text-white">
                    {tradeSp?.name || `Pokémon #${merch.tradeOfferDex}`} (de otra región)
                  </div>
                  Te lo cambio por un pequeño lote de comida artesanal o por un Pokémon repetido de tu granja.
                </div>
              </div>

              {merch.tradeCompleted ? (
                <div className="text-center text-xs font-bold text-emerald-300 py-2 bg-emerald-950/50 rounded-xl">
                  ✓ ¡Intercambio completado! Ya vive en tu granja.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <button
                    disabled={!hasFoodForTrade}
                    onClick={() => engine.completeMerchantTrade('food')}
                    className={`p-2.5 rounded-xl text-xs font-bold border transition ${
                      hasFoodForTrade
                        ? 'bg-emerald-600 hover:bg-emerald-500 border-emerald-400 text-white'
                        : 'bg-slate-800 border-slate-700 text-slate-400 cursor-not-allowed'
                    }`}
                  >
                    Dar {merch.tradeFoodCost.qty}× {merch.tradeFoodCost.label}
                  </button>

                  <div className="flex gap-1.5">
                    <select
                      value={tradePetUid}
                      onChange={(e) => setTradePetUid(e.target.value)}
                      disabled={save.pokemon.length <= 1}
                      className="flex-1 min-w-0 rounded-xl bg-slate-800 border border-slate-600 text-xs px-2 text-white"
                    >
                      <option value="">
                        {save.pokemon.length <= 1 ? 'Necesitas 2+ Pokémon' : 'Elegir Pokémon...'}
                      </option>
                      {tradeablePets.map((p) => (
                        <option key={p.uid} value={p.uid}>
                          {p.nickname}
                        </option>
                      ))}
                    </select>
                    <button
                      disabled={!tradePetUid || save.pokemon.length <= 1}
                      onClick={() => engine.completeMerchantTrade('pokemon', tradePetUid)}
                      className="px-3 py-2 rounded-xl text-xs font-bold bg-fuchsia-600 hover:bg-fuchsia-500 disabled:bg-slate-800 disabled:text-slate-500"
                    >
                      Cambiar
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // --- 3. WELCOME DISH / ALTAR DE MERIENDA + SECRET COMBINATIONS ---
  if (trigger.kind === 'welcome_dish') {
    const dish = save.welcomeDish;
    const ownedFoods = FOODS.filter((f) => (save.foodInventory[f.id] || 0) > 0);
    const discovered = new Set(save.discoveredSecretRecipes || []);
    const attractedSp = dish?.attractedDex ? POKEDEX_MAP.get(dish.attractedDex) : null;

    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 backdrop-blur-sm p-4 sm:p-6">
        <div className="world-event-window w-full max-w-xl flex flex-col rounded-2xl border-2 border-rose-400/70 bg-slate-900 text-white shadow-2xl overflow-hidden">
          <div className="flex items-center justify-between px-4 py-2.5 bg-gradient-to-r from-rose-600 to-pink-600 shrink-0">
            <div className="flex items-center gap-2">
              <Utensils className="w-5 h-5 text-pink-100" />
              <div>
                <h2 className="font-extrabold text-base">Plato de Bienvenida & Combinaciones Secretas</h2>
                <p className="text-[11px] text-rose-100">
                  Deja comida fuera para atraer glotones. ¡Combina objetos + comida + clima para especies raras!
                </p>
              </div>
            </div>
            <button onClick={onClose} className="p-1.5 rounded-lg bg-black/25 hover:bg-black/40 cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex-1 min-h-0 p-4 overflow-y-auto space-y-4">
            {dish?.attractedDex ? (
              <div className="rounded-2xl border-2 border-amber-400/70 bg-amber-950/30 p-4 flex flex-col items-center text-center gap-3">
                {dish.secretComboTitle && (
                  <span className="px-3 py-1 rounded-full bg-amber-400 text-slate-950 text-xs font-black">
                    ★ COMBINACIÓN SECRETA: {dish.secretComboTitle}
                  </span>
                )}
                <PokemonPortrait dex={dish.attractedDex} isShiny={Boolean(dish.attractedShiny)} size={78} />
                <div className="font-extrabold text-lg">
                  ¡{attractedSp?.name || 'Un Pokémon'} vino a disfrutar el plato!
                </div>
                <p className="text-xs text-slate-300">
                  {dish.secretComboTitle
                    ? '¡Al descubrir una combinación secreta se une GRATIS a tu santuario!'
                    : 'Invítalo a quedarse usando 1 Poké Ball, o déjalo comer y recoge su propina.'}
                </p>
                <div className="flex gap-2 w-full">
                  <button
                    onClick={() => engine.claimWelcomeDishVisitor('recruit', 'pokeball')}
                    className="flex-1 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs"
                  >
                    {dish.secretComboTitle ? '★ Invitar GRATIS' : `Invitar (1 Poké Ball · tienes ${save.ballInventory.pokeball || 0})`}
                  </button>
                  <button
                    onClick={() => engine.claimWelcomeDishVisitor('gift')}
                    className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-xs font-bold"
                  >
                    Solo propina
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-2">
                <div className="text-xs font-bold text-slate-300">Elige un alimento para dejar en el plato exterior:</div>
                {ownedFoods.length === 0 ? (
                  <div className="rounded-xl bg-slate-800 p-4 text-center text-xs text-slate-400">
                    No tienes comida lista en tu inventario. Compra bayas en la Tienda o cocina en tus talleres.
                  </div>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {ownedFoods.map((f) => (
                      <button
                        key={f.id}
                        onClick={() => engine.placeWelcomeDishFood(f.id)}
                        className="p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-left transition"
                      >
                        <div className="font-bold text-xs text-white truncate">{f.name}</div>
                        <div className="text-[11px] text-amber-300">Tienes ×{save.foodInventory[f.id]}</div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Secret Recipes Codex */}
            <div className="space-y-2">
              <div className="text-xs font-extrabold uppercase tracking-wider text-amber-300">
                Cuaderno de Combinaciones Secretas ({discovered.size}/{SECRET_ALTAR_RECIPES.length})
              </div>
              <div className="grid grid-cols-1 gap-1.5">
                {SECRET_ALTAR_RECIPES.map((rec) => {
                  const found = discovered.has(rec.id);
                  return (
                    <div
                      key={rec.id}
                      className={`p-2.5 rounded-xl border text-xs ${
                        found
                          ? 'bg-emerald-950/35 border-emerald-500/40 text-emerald-100'
                          : 'bg-slate-800/60 border-slate-700 text-slate-300'
                      }`}
                    >
                      <div className="font-bold flex items-center justify-between">
                        <span>{found ? `★ ${rec.title}` : '??? Receta Secreta'}</span>
                        {found && <span className="text-[10px] text-emerald-300">Descubierta</span>}
                      </div>
                      <p className="text-[11px] text-slate-400 mt-0.5">{rec.hint}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // --- 4. RESCUE RAFFLE MYSTERY EGGS ---
  if (trigger.kind === 'rescue_raffle') {
    const tiers: Array<{ id: 'normal' | 'raro' | 'legendario'; title: string; cost: number; desc: string; badge: string }> = [
      { id: 'normal', title: 'Huevo Pintado de Bosque', cost: 220, desc: 'Incubación rápida (2.5m). Especie sorpresa oculta.', badge: 'Común / Raro' },
      { id: 'raro', title: 'Huevo Estrellado de Rescate', cost: 480, desc: 'Incubación media (4m). Gran probabilidad de raros y Shiny.', badge: 'Raro / Épico' },
      { id: 'legendario', title: 'Huevo Dorado Misterioso', cost: 980, desc: 'Incubación especial (7m). ¡Puede ocultar un Legendario!', badge: 'Épico / Legendario' },
    ];
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 backdrop-blur-sm p-4 sm:p-6">
        <div className="world-event-window w-full max-w-md flex flex-col rounded-2xl border-2 border-sky-400/70 bg-slate-900 text-white shadow-2xl overflow-hidden">
          <div className="flex items-center justify-between px-4 py-2.5 bg-gradient-to-r from-sky-600 to-indigo-600 shrink-0">
            <div className="flex items-center gap-2">
              <Egg className="w-5 h-5 text-sky-100" />
              <h2 className="font-extrabold text-base">Rifa de Huevos Misteriosos</h2>
            </div>
            <button onClick={onClose} className="p-1.5 rounded-lg bg-black/25 hover:bg-black/40 cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="flex-1 min-h-0 overflow-y-auto p-4 space-y-3">
            <p className="text-xs text-slate-300">
              Adopta un huevo pintado de origen desconocido (???). No sabrás qué Pokémon es hasta que eclosione en La Guardería ({save.eggs.length}/5 huevos).
            </p>
            {tiers.map((t) => (
              <div key={t.id} className="rounded-xl border border-slate-700 bg-slate-800/80 p-3 flex items-center justify-between gap-3">
                <div>
                  <div className="font-bold text-sm">{t.title}</div>
                  <div className="text-[11px] text-sky-300 font-semibold">{t.badge}</div>
                  <div className="text-[11px] text-slate-400">{t.desc}</div>
                </div>
                <button
                  disabled={save.coins < t.cost || save.eggs.length >= 5}
                  onClick={() => engine.adoptRescueRaffleEgg(t.id)}
                  className="px-3.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:bg-slate-700 disabled:text-slate-400 text-slate-950 font-extrabold text-xs shrink-0"
                >
                  {t.cost}m
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // --- 5. MISCHIEVOUS PEST ---
  if (trigger.kind === 'pest') {
    const pest = save.mischievousPest;
    if (!pest) return null;
    const rem = Math.max(0, Math.ceil((pest.expiresAtMs - nowMs) / 1000));
    const haveTreat = (save.foodInventory[pest.treatFoodId] || 0) > 0;
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 backdrop-blur-sm p-4 sm:p-6">
        <div className="world-event-window w-full max-w-md flex flex-col rounded-2xl border-2 border-orange-400/80 bg-slate-900 text-white shadow-2xl overflow-hidden">
          <div className="flex items-center justify-between px-4 py-2.5 bg-gradient-to-r from-orange-600 to-amber-600 shrink-0">
            <h2 className="font-extrabold text-base">🐾 ¡Travesura en la Granja! ({rem}s)</h2>
            <button onClick={onClose} className="p-1.5 rounded-lg bg-black/25 hover:bg-black/40 cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="flex-1 min-h-0 overflow-y-auto p-4 flex flex-col items-center text-center gap-3">
            <PokemonPortrait dex={pest.dex} isShiny={false} size={78} />
            <div className="font-extrabold text-lg">¡Un {pest.name} travieso!</div>
            <p className="text-xs text-slate-300">
              Lo pillaste intentando llevarse {pest.stolenItemLabel}. ¿Cómo quieres reaccionar antes de que escape?
            </p>
            <div className="w-full grid grid-cols-1 gap-2 mt-1">
              <button
                onClick={() => engine.resolveMischievousPest('treat')}
                className="py-2.5 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs"
              >
                🍓 Darle {pest.treatFoodLabel} {haveTreat ? `(tienes ${save.foodInventory[pest.treatFoodId]})` : '(mimo suave)'} · ¡Alta prob. de unirse!
              </button>
              <button
                onClick={() => engine.resolveMischievousPest('catch')}
                className="py-2.5 px-4 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-xs"
              >
                🎁 Pillarlo con cariño · Recuperar cofre de monedas
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // --- 6. STOWAWAY ENCOUNTER (15s LIVE TIMER) ---
  if (trigger.kind === 'stowaway') {
    const enc = save.stowawayEncounter;
    if (!enc) return null;
    const remMs = Math.max(0, enc.expiresAtMs - nowMs);
    const remSec = Math.ceil(remMs / 1000);
    const pct = Math.min(100, (remMs / 15000) * 100);
    const balls = (['pokeball', 'superball', 'ultraball'] as BallId[]).filter(
      (b) => (save.ballInventory[b] || 0) > 0
    );

    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 backdrop-blur-sm p-4 sm:p-6">
        <div className="world-event-window w-full max-w-md flex flex-col rounded-2xl border-2 border-emerald-400/80 bg-slate-900 text-white shadow-2xl overflow-hidden">
          <div className="flex items-center justify-between px-4 py-2.5 bg-gradient-to-r from-emerald-600 to-teal-600 shrink-0">
            <h2 className="font-extrabold text-base">👀 ¡Polizón Sorpresa! · {remSec}s</h2>
            <button onClick={() => engine.resolveStowaway('let_go')} className="p-1.5 rounded-lg bg-black/25 hover:bg-black/40 cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="w-full h-1.5 bg-slate-800 shrink-0">
            <div
              className="h-full bg-amber-400 transition-all duration-200"
              style={{ width: `${pct}%` }}
            />
          </div>
          <div className="flex-1 min-h-0 overflow-y-auto p-4 flex flex-col items-center text-center gap-3">
            <PokemonPortrait dex={enc.dex} isShiny={enc.isShiny} size={82} />
            <div className="font-extrabold text-lg">
              ¡Un {enc.name} {enc.isShiny ? '★SHINY ' : ''}salió de {enc.sourceLabel}!
            </div>
            <p className="text-xs text-slate-300">
              ¡Actúa rápido antes de que se esconda! Ofrécele su baya o lánzale una Poké Ball.
            </p>
            <div className="w-full space-y-2">
              <button
                onClick={() => engine.resolveStowaway('berry')}
                className="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs"
              >
                🍓 Ofrecer {enc.favoriteBerryLabel} ({save.foodInventory[enc.favoriteBerryId] || 0} en mochila)
              </button>
              <div className="flex gap-2">
                {balls.length === 0 ? (
                  <div className="flex-1 text-[11px] text-slate-400 py-2 bg-slate-800 rounded-xl">
                    Sin Poké Balls (usa la baya arriba)
                  </div>
                ) : (
                  balls.map((b) => (
                    <button
                      key={b}
                      onClick={() => engine.resolveStowaway('ball', b)}
                      className="flex-1 py-2 rounded-xl bg-rose-500 hover:bg-rose-400 text-white font-extrabold text-xs"
                    >
                      🔴 {b === 'pokeball' ? 'Poké' : b === 'superball' ? 'Super' : 'Ultra'} ({save.ballInventory[b]})
                    </button>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // --- 7. VALLEY MIGRATION HERD & DUAL-ACTION RARE LEADER ---
  if (trigger.kind === 'migration_leader') {
    const mig = save.migrationEvent;
    if (!mig) return null;
    const remSec = Math.max(0, Math.ceil((mig.expiresAtMs - nowMs) / 1000));
    const remStr = `${Math.floor(remSec / 60)}:${String(remSec % 60).padStart(2, '0')}`;
    const targetMember =
      mig.members.find((m) => m.uid === trigger.targetId && !m.resolved) ||
      mig.members.find((m) => m.isLeader && !m.resolved) ||
      mig.members.find((m) => !m.resolved);

    if (!targetMember) return null;
    const sp = POKEDEX_MAP.get(targetMember.dex);
    const hasAction1 = targetMember.action1Req ? engine.hasRequirements([targetMember.action1Req]) : true;

    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 backdrop-blur-sm p-4 sm:p-6">
        <div className="world-event-window w-full max-w-md flex flex-col rounded-2xl border-2 border-amber-400/80 bg-slate-900 text-white shadow-2xl overflow-hidden">
          <div className="flex items-center justify-between px-4 py-2.5 bg-gradient-to-r from-amber-600 to-yellow-600 shrink-0">
            <div>
              <h2 className="font-extrabold text-base text-slate-950">🌟 {mig.themeTitle}</h2>
              <p className="text-[11px] text-slate-900 font-bold">
                Tipo {mig.typeFocus} · Quedan {remStr}
              </p>
            </div>
            <button onClick={onClose} className="p-1.5 rounded-lg bg-black/20 hover:bg-black/35 text-white cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto p-4 flex flex-col items-center text-center gap-3">
            {targetMember.isLeader && (
              <span className="px-3 py-1 rounded-full bg-amber-400 text-slate-950 text-xs font-black">
                ★ LÍDER RARO DE MANADA · DOBLE ACCIÓN
              </span>
            )}
            <PokemonPortrait dex={targetMember.dex} isShiny={targetMember.isShiny} size={86} />
            <div className="font-extrabold text-lg">
              {sp?.name || `Pokémon #${targetMember.dex}`} {targetMember.isShiny ? '★SHINY' : ''}
            </div>

            {targetMember.isLeader ? (
              <div className="w-full space-y-2.5 text-left">
                <p className="text-xs text-slate-300 text-center">
                  ¡Realiza las 2 acciones antes de que acabe la migración para reclutarlo al 100%!
                </p>
                <button
                  disabled={Boolean(targetMember.action1Done) || !hasAction1}
                  onClick={() => engine.interactMigrationMember(targetMember.uid, 'leader_action1')}
                  className={`w-full py-2.5 px-3 rounded-xl text-xs font-extrabold flex items-center justify-between ${
                    targetMember.action1Done
                      ? 'bg-emerald-900/60 text-emerald-300 border border-emerald-500/50'
                      : hasAction1
                      ? 'bg-rose-500 hover:bg-rose-400 text-white'
                      : 'bg-slate-800 text-slate-400 cursor-not-allowed'
                  }`}
                >
                  <span>1. {targetMember.action1Label || 'Ofrecer comida'}</span>
                  <span>{targetMember.action1Done ? 'HECHO ✓' : hasAction1 ? 'Ejecutar' : 'Sin stock'}</span>
                </button>

                <button
                  disabled={Boolean(targetMember.action2Done)}
                  onClick={() => engine.interactMigrationMember(targetMember.uid, 'leader_action2')}
                  className={`w-full py-2.5 px-3 rounded-xl text-xs font-extrabold flex items-center justify-between ${
                    targetMember.action2Done
                      ? 'bg-emerald-900/60 text-emerald-300 border border-emerald-500/50'
                      : 'bg-sky-500 hover:bg-sky-400 text-slate-950'
                  }`}
                >
                  <span>2. {targetMember.action2Label || 'Tocar melodía calmante ♪'}</span>
                  <span>{targetMember.action2Done ? 'HECHO ✓' : 'Tocar ♪'}</span>
                </button>

                <button
                  disabled={!targetMember.action1Done || !targetMember.action2Done}
                  onClick={() => engine.interactMigrationMember(targetMember.uid, 'leader_recruit')}
                  className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-300 disabled:from-slate-800 disabled:to-slate-800 disabled:text-slate-500 text-slate-950 font-black text-sm shadow-lg"
                >
                  ★ RECLUTAR AL LÍDER RARO (100%)
                </button>
              </div>
            ) : (
              <div className="w-full grid grid-cols-2 gap-2 mt-1">
                <button
                  onClick={() => engine.interactMigrationMember(targetMember.uid, 'catch')}
                  className="py-2.5 rounded-xl bg-rose-500 hover:bg-rose-400 text-white font-extrabold text-xs"
                >
                  🔴 Capturar (1 Poké Ball)
                </button>
                <button
                  onClick={() => engine.interactMigrationMember(targetMember.uid, 'gift')}
                  className="py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs"
                >
                  🎁 Saludar (+72m)
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // --- 8. 3-STEP RESCUE CHAIN ---
  if (trigger.kind === 'rescue_chain') {
    const rc = save.rescueChain;
    if (!rc) return null;
    const remSec = Math.max(0, Math.ceil((rc.expiresAtMs - nowMs) / 1000));
    const remStr = `${Math.floor(remSec / 60)}:${String(remSec % 60).padStart(2, '0')}`;
    const btnLabel =
      rc.step === 1
        ? `Paso 1/3: Dar 1× ${rc.step1Req.label} (o 25m)`
        : rc.step === 2
        ? `Paso 2/3: Enseñar 1× Poké Ball (tienes ${save.ballInventory.pokeball || 0})`
        : 'Paso 3/3: Dar abrazo y acoger en tu santuario ♥';

    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 backdrop-blur-sm p-4 sm:p-6">
        <div className="world-event-window w-full max-w-md flex flex-col rounded-2xl border-2 border-pink-400/80 bg-slate-900 text-white shadow-2xl overflow-hidden">
          <div className="flex items-center justify-between px-4 py-2.5 bg-gradient-to-r from-pink-600 to-rose-600 shrink-0">
            <div className="flex items-center gap-2">
              <Heart className="w-5 h-5 text-pink-100" />
              <div>
                <h2 className="font-extrabold text-base">{rc.storyTitle}</h2>
                <p className="text-[11px] text-pink-100">Cadena de Favores · Paso {rc.step}/3 · {remStr}</p>
              </div>
            </div>
            <button onClick={onClose} className="p-1.5 rounded-lg bg-black/25 hover:bg-black/40 cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto p-4 flex flex-col items-center text-center gap-3">
            <div className="flex items-center gap-2">
              {[1, 2, 3].map((s) => (
                <div
                  key={s}
                  className={`w-8 h-2 rounded-full ${
                    s <= rc.step ? 'bg-pink-400' : 'bg-slate-700'
                  }`}
                />
              ))}
            </div>
            <PokemonPortrait dex={rc.dex} isShiny={rc.isShiny} size={82} />
            <div className="font-extrabold text-lg">
              {rc.name} {rc.isShiny ? '★SHINY' : ''}
            </div>
            <p className="text-xs text-slate-200 leading-relaxed bg-slate-800/80 rounded-xl p-3 border border-slate-700">
              {rc.stepPrompts[rc.step - 1]}
            </p>
            <button
              onClick={() => engine.advanceRescueChain()}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-pink-500 to-rose-500 hover:brightness-110 text-white font-extrabold text-xs shadow-lg"
            >
              {btnLabel}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // --- 9. INTERACTIVE EXPEDITION CHOICE ---
  if (trigger.kind === 'expedition_choice') {
    const prompt = save.pendingExpeditionChoice;
    if (!prompt) return null;
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 backdrop-blur-sm p-4 sm:p-6">
        <div className="world-event-window w-full max-w-lg flex flex-col rounded-2xl border-2 border-emerald-400/80 bg-slate-900 text-white shadow-2xl overflow-hidden">
          <div className="flex items-center justify-between px-4 py-2.5 bg-gradient-to-r from-emerald-600 to-teal-700 shrink-0">
            <div className="flex items-center gap-2">
              <Compass className="w-5 h-5 text-emerald-100" />
              <h2 className="font-extrabold text-base">Decisión de Expedición: {prompt.storyTitle}</h2>
            </div>
            <button onClick={onClose} className="p-1.5 rounded-lg bg-black/25 hover:bg-black/40 cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto p-4 space-y-3.5">
            <div className="flex items-center gap-3">
              <div className="w-16 h-16 rounded-2xl bg-slate-800 border border-emerald-400/40 flex items-center justify-center shrink-0">
                <PokemonPortrait dex={prompt.petDex} isShiny={false} size={58} />
              </div>
              <p className="text-xs text-slate-200 leading-relaxed">{prompt.storyText}</p>
            </div>

            <div className="grid grid-cols-1 gap-2.5">
              {prompt.options.map((opt) => (
                <button
                  key={opt.id}
                  onClick={() => engine.resolveExpeditionChoice(opt.id)}
                  className="p-3.5 rounded-xl bg-slate-800 hover:bg-emerald-950/70 border border-slate-700 hover:border-emerald-400 text-left transition"
                >
                  <div className="font-extrabold text-sm text-amber-300">{opt.label}</div>
                  <div className="text-xs text-slate-300 mt-0.5">{opt.hint}</div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // --- 10. MUSIC STAGE ---
  if (trigger.kind === 'music_stage') {
    const last = save.facilityCooldowns['music_stage'] || 0;
    const remSec = Math.max(0, Math.ceil((90_000 - (nowMs - last)) / 1000));
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 backdrop-blur-sm p-4 sm:p-6">
        <div className="world-event-window w-full max-w-md flex flex-col rounded-2xl border-2 border-purple-400/80 bg-slate-900 text-white shadow-2xl overflow-hidden">
          <div className="flex items-center justify-between px-4 py-2.5 bg-gradient-to-r from-violet-600 to-fuchsia-600 shrink-0">
            <div className="flex items-center gap-2">
              <Music className="w-5 h-5 text-fuchsia-100" />
              <h2 className="font-extrabold text-base">Escenario Musical del Valle</h2>
            </div>
            <button onClick={onClose} className="p-1.5 rounded-lg bg-black/25 hover:bg-black/40 cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="flex-1 min-h-0 overflow-y-auto p-4 text-center space-y-4">
            <p className="text-xs text-slate-300 leading-relaxed">
              Toca una melodía relajante para subir la felicidad, reducir el estrés y aumentar el vínculo de TODOS tus Pokémon a la vez.
              ¡También calma automáticamente al Líder Raro de las Migraciones!
            </p>
            <button
              disabled={remSec > 0}
              onClick={() => {
                engine.playMusicStageMelody();
                onClose();
              }}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-fuchsia-500 to-violet-500 hover:brightness-110 disabled:from-slate-800 disabled:to-slate-800 disabled:text-slate-400 font-extrabold text-sm"
            >
              {remSec > 0 ? `Recargando concierto (${remSec}s)...` : '🎵 Tocar Melodía del Santuario'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return null;
};

// Keep lucide imports referenced cleanly if needed
export const _unusedIcons = [Gift, ShieldAlert, Wind, FOOD_MAP];
