import React, { useState } from 'react';
import {
  Award,
  CheckCircle2,
  Coins,
  Crown,
  Gift,
  RefreshCw,
  ScrollText,
  Sparkles,
  Trophy,
  Truck,
  X,
} from 'lucide-react';
import { describeRequirementSource, MATERIAL_MAP } from '../../farm/crafting';
import {
  CAREGIVER_RANKS,
  getCaregiverRank,
  MISSIONS,
  SHINY_CHARM_MIN_LEVEL,
  SHINY_CHARM_PRICE,
} from '../../farm/catalog';
import { formatDurationHMS, type FarmEngine } from '../../farm/engine';
import type { FarmSaveData, OrderRequirement } from '../../farm/types';
import { PokemonThumb } from './PokemonThumb';

export type OrdersHubTab = 'tablon' | 'camion' | 'visitas' | 'legendario' | 'misiones';

interface OrdersAndEventsModalProps {
  save: FarmSaveData;
  engine: FarmEngine;
  initialTab?: OrdersHubTab;
  onClose: () => void;
}

const ReqList: React.FC<{ reqs: OrderRequirement[]; engine: FarmEngine }> = ({ reqs, engine }) => {
  const missing = reqs.filter((r) => engine.getRequirementStock(r) < r.qty);
  return (
    <div className="space-y-1.5">
      <div className="flex flex-wrap gap-1.5">
        {reqs.map((r, i) => {
          const have = engine.getRequirementStock(r);
          const ok = have >= r.qty;
          return (
            <span
              key={`${r.kind}_${r.itemId}_${i}`}
              className={`px-2 py-0.5 rounded-lg border text-[10px] font-bold ${
                ok
                  ? 'bg-emerald-950/70 border-emerald-400 text-emerald-200'
                  : 'bg-rose-950/70 border-rose-400 text-rose-200'
              }`}
            >
              {r.label}: {have}/{r.qty}
            </span>
          );
        })}
      </div>
      {missing.length > 0 && (
        <div className="space-y-0.5 text-[10px] text-[#a6c2f5]">
          {missing.map((r, i) => (
            <div key={`hint_${r.kind}_${r.itemId}_${i}`}>
              💡 <strong className="text-[#ffd026]">{r.label}:</strong> {describeRequirementSource(r)}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export const OrdersAndEventsModal: React.FC<OrdersAndEventsModalProps> = ({
  save,
  engine,
  initialTab = 'tablon',
  onClose,
}) => {
  const [tab, setTab] = useState<OrdersHubTab>(initialTab);
  const nowMs = Date.now();

  const readyBoardCount = save.orderBoard.filter((o) => engine.hasRequirements(o.requirements)).length;
  const readyTruckCount =
    save.deliveryTruck.status === 'parked'
      ? save.deliveryTruck.crates.filter((c) => !c.filled && engine.hasRequirements([c.requirement])).length +
        (save.deliveryTruck.crates.every((c) => c.filled) ? 1 : 0)
      : 0;
  const readyVisitorsCount = save.visitors.filter((v) => engine.hasRequirements([v.requirement])).length;
  const legReady =
    !save.weeklyLegendary.claimed &&
    save.coins >= save.weeklyLegendary.coinCost &&
    engine.hasRequirements(save.weeklyLegendary.requirements)
      ? 1
      : 0;
  const readyDailyCount = (save.dailyMissions || []).filter(
    (d) => !d.claimed && d.progress >= d.target
  ).length;
  const readyMissionsCount =
    readyDailyCount +
    MISSIONS.filter(
      (m) => !save.claimedMissionIds.includes(m.id) && engine.getMissionProgress(m) >= m.target
    ).length;

  const rank = getCaregiverRank(save.level);
  const truck = save.deliveryTruck;
  const truckAllFilled = truck.crates.every((c) => c.filled);
  const truckRemSec = Math.max(0, Math.ceil((truck.returnsAtMs - nowMs) / 1000));
  const truckDepartSec =
    truck.departsAtMs && truck.departsAtMs > nowMs
      ? Math.max(0, Math.ceil((truck.departsAtMs - nowMs) / 1000))
      : 0;
  const leg = save.weeklyLegendary;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2.5 bg-[#070d1f]/82 backdrop-blur-sm">
      <div className="w-full max-w-4xl arcade-window rounded-2xl overflow-hidden flex flex-col max-h-[92dvh] text-white">
        {/* Header */}
        <div className="px-4 py-2.5 bg-gradient-to-r from-[#d97706] via-[#e59317] to-[#b45309] border-b-[3px] border-[#0a1026] flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-black/25 border-2 border-white/30 flex items-center justify-center shrink-0">
              <ScrollText className="w-5 h-5 text-white" />
            </div>
            <div className="min-w-0">
              <h2 className="font-arcade arcade-text text-lg text-white leading-tight truncate">
                Encargos, Visitas y Eventos
              </h2>
              <p className="text-[11px] text-white/90 font-semibold truncate">
                Tablón, Camión de Reparto, Visitantes, Legendario Semanal y Misiones
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <div className="px-2.5 py-1 rounded-lg bg-[#0d1533] border border-[#ffd026]/60 text-[#ffd026] font-mono text-xs font-bold flex items-center gap-1">
              <Coins className="w-3.5 h-3.5" /> {save.coins}
            </div>
            <button
              onClick={onClose}
              aria-label="Cerrar encargos"
              className="w-8 h-8 rounded-full bg-white border-2 border-[#0c1229] flex items-center justify-center text-[#e53935] cursor-pointer"
            >
              <X className="w-4 h-4 stroke-[3]" />
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="px-3 py-2 bg-[#111b40] border-b-2 border-[#2a3f78] flex items-center gap-1.5 overflow-x-auto shrink-0">
          {[
            { id: 'tablon' as const, label: 'Tablón', icon: ScrollText, badge: readyBoardCount },
            { id: 'camion' as const, label: 'Camión', icon: Truck, badge: readyTruckCount },
            { id: 'visitas' as const, label: 'Visitas y Refugio', icon: Gift, badge: readyVisitorsCount },
            { id: 'legendario' as const, label: 'Legendario', icon: Crown, badge: legReady },
            { id: 'misiones' as const, label: 'Misiones', icon: Trophy, badge: readyMissionsCount },
          ].map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-display whitespace-nowrap flex items-center gap-1.5 border-2 transition-all cursor-pointer ${
                  active
                    ? 'bg-gradient-to-b from-[#ffd026] to-[#d99d1a] text-[#111b40] border-[#fff3b0]'
                    : 'bg-[#1e2f66] hover:bg-[#283e85] text-[#d6e4ff] border-[#38529e]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{t.label}</span>
                {t.badge > 0 && (
                  <span className="px-1.5 rounded-full bg-rose-600 text-white text-[10px] font-mono font-bold border border-white">
                    !{t.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Body */}
        <div className="p-3.5 bg-[#16224c] overflow-y-auto flex-1 space-y-3">
          {/* TAB 1: ORDER BOARD */}
          {tab === 'tablon' && (
            <div className="space-y-2.5">
              <div className="p-2.5 rounded-xl bg-[#1e2f68] border border-[#3852a3] text-xs text-[#dce8ff]">
                Entrega productos de tu Huerta, Panadería, Cafetería y Pastelería para ganar monedas y mucha EXP. Encargos completados: <strong className="text-[#ffd026]">{save.stats.ordersCompletedCount}</strong>.
              </div>
              {save.orderBoard.map((ord) => {
                const ok = engine.hasRequirements(ord.requirements);
                return (
                  <div
                    key={ord.uid}
                    className={`p-3 rounded-xl border-2 flex flex-col gap-2 ${
                      ord.isSpecial ? 'bg-[#2a2258] border-[#ffd026]' : 'bg-[#111c42] border-[#3852a3]'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-11 h-11 rounded-xl bg-[#1c2d63] border border-[#4967bf] flex items-center justify-center shrink-0">
                          <PokemonThumb dex={ord.requesterDex} isShiny={false} size={38} />
                        </div>
                        <div className="min-w-0">
                          <div className="font-display text-sm text-white truncate">{ord.title}</div>
                          <div className="text-[11px] text-[#b4c8f2]">
                            {ord.requesterName} · <strong className="text-[#ffd026]">{ord.rewardCoins}m</strong> ·{' '}
                            <strong className="text-[#52e06b]">+{ord.rewardXp} EXP</strong>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          disabled={save.coins < 100}
                          onClick={() => engine.discardOrderBoard(ord.uid)}
                          title="Cambiar encargo (100 monedas)"
                          className={`px-2 py-1.5 rounded-lg border text-[11px] font-bold flex items-center gap-1 transition-colors ${
                            save.coins >= 100
                              ? 'bg-[#1c2b5e] hover:bg-[#283c80] border-[#3e58ad] text-[#ffd026] cursor-pointer'
                              : 'bg-[#141e42] border-[#263566] text-slate-500 cursor-not-allowed'
                          }`}
                        >
                          <RefreshCw className="w-3 h-3" />
                          <span className="font-mono">100m</span>
                        </button>
                        <button
                          disabled={!ok}
                          onClick={() => engine.fulfillOrderBoard(ord.uid)}
                          className={`px-3.5 py-2 rounded-xl font-display text-xs cursor-pointer ${
                            ok
                              ? 'arcade-btn-gold'
                              : 'bg-[#1a2652] border-2 border-[#2e407a] text-slate-400 cursor-not-allowed'
                          }`}
                        >
                          Entregar
                        </button>
                      </div>
                    </div>
                    <ReqList reqs={ord.requirements} engine={engine} />
                  </div>
                );
              })}
            </div>
          )}

          {/* TAB 2: DELIVERY TRUCK */}
          {tab === 'camion' && (
            <div className="space-y-3">
              {truck.status === 'away' ? (
                <div className="p-6 rounded-2xl bg-[#111c42] border-2 border-[#3852a3] text-center space-y-2">
                  <Truck className="w-10 h-10 text-[#ffd026] mx-auto" />
                  <div className="font-arcade text-lg">Camión en reparto</div>
                  <div className="text-xs text-[#b4c8f2]">
                    Regresa en <strong className="text-[#ffd026] font-mono">{formatDurationHMS(truckRemSec)}</strong> · Viajes totales: {truck.tripsCompleted}
                  </div>
                </div>
              ) : (
                <>
                  <div className="p-3 rounded-xl bg-[#1e2f68] border-2 border-[#3852a3] text-xs text-[#dce8ff] flex flex-wrap items-center justify-between gap-2">
                    <span>
                      <strong>El Envío Grande ({truck.crates.length} cajas):</strong> Llénalas antes de que salga para cobrar el cofre gordo:{' '}
                      <strong className="text-[#ffd026]">+{truck.jackpotCoins}m</strong>,{' '}
                      <strong className="text-[#52e06b]">+{truck.jackpotXp} EXP</strong> y{' '}
                      <strong>1× {MATERIAL_MAP.get(truck.jackpotMaterialId)?.name || 'Polvo Estelar'}</strong>.
                    </span>
                    {truckDepartSec > 0 && (
                      <span className="px-2.5 py-1 rounded-lg bg-[#0c1433] border border-[#ffd026] font-mono text-[#ffd026] font-bold shrink-0">
                        ⏱ Sale en {formatDurationHMS(truckDepartSec)}
                      </span>
                    )}
                  </div>
                  <div
                    className={`grid grid-cols-1 gap-2.5 ${
                      truck.crates.length >= 4 ? 'sm:grid-cols-2' : 'sm:grid-cols-3'
                    }`}
                  >
                    {truck.crates.map((crate, idx) => {
                      const canFill = !crate.filled && engine.hasRequirements([crate.requirement]);
                      return (
                        <div
                          key={crate.id}
                          className={`p-3 rounded-xl border-2 flex flex-col justify-between gap-2 ${
                            crate.filled
                              ? 'bg-emerald-950/70 border-emerald-400'
                              : 'bg-[#111c42] border-[#3852a3]'
                          }`}
                        >
                          <div className="space-y-1.5">
                            <div className="font-display text-xs text-[#ffd026]">Caja #{idx + 1}</div>
                            <ReqList reqs={[crate.requirement]} engine={engine} />
                            <div className="text-[11px] text-[#b4c8f2]">
                              +{crate.rewardCoins}m · +{crate.rewardXp} EXP
                            </div>
                          </div>
                          {crate.filled ? (
                            <div className="text-center py-1.5 rounded-lg bg-emerald-800/70 text-emerald-100 text-xs font-bold">
                              ✓ Lista
                            </div>
                          ) : (
                            <button
                              disabled={!canFill}
                              onClick={() => engine.fillTruckCrate(crate.id)}
                              className={`w-full py-2 rounded-xl font-display text-xs cursor-pointer ${
                                canFill
                                  ? 'arcade-btn-green'
                                  : 'bg-[#1a2652] border-2 border-[#2e407a] text-slate-400 cursor-not-allowed'
                              }`}
                            >
                              Cargar
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                  <button
                    disabled={!truckAllFilled}
                    onClick={() => engine.dispatchTruck()}
                    className={`w-full py-3 rounded-xl font-arcade text-base font-bold cursor-pointer ${
                      truckAllFilled
                        ? 'arcade-btn-gold'
                        : 'bg-[#1a2652] border-2 border-[#2e407a] text-slate-400 cursor-not-allowed'
                    }`}
                  >
                    {truckAllFilled
                      ? `¡Enviar Camión y cobrar cofre (+${truck.jackpotCoins}m)!`
                      : `Carga las ${truck.crates.length} cajas para despachar`}
                  </button>
                </>
              )}
            </div>
          )}

          {/* TAB 3: VISITORS & STRAY REFUGE POKÉMON */}
          {tab === 'visitas' && (
            <div className="space-y-2.5">
              <div className="p-2.5 rounded-xl bg-[#1e2f68] border border-[#3852a3] text-xs text-[#dce8ff]">
                Entrenadores viajeros y Pokémon perdidos llegan a la plaza de tu santuario. ¡Si ayudas a un Pokémon perdido, se quedará contigo!
              </div>
              {save.visitors.length === 0 ? (
                <div className="p-6 text-center rounded-xl bg-[#111c42] border border-[#324a94] text-xs text-[#9eb5e6]">
                  No hay visitas ahora mismo. Espera unos minutos o coloca un Aroma en el Puesto de Cebos.
                </div>
              ) : (
                save.visitors.map((v) => {
                  const ok = engine.hasRequirements([v.requirement]);
                  return (
                    <div
                      key={v.uid}
                      className="p-3 rounded-xl bg-[#111c42] border-2 border-[#3852a3] flex flex-wrap items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <div className="w-14 h-14 rounded-xl bg-[#1d2d66] border border-[#ffd026] flex items-center justify-center shrink-0">
                          <PokemonThumb dex={v.dex} isShiny={v.isShiny} size={46} />
                        </div>
                        <div className="min-w-0 space-y-1">
                          <div className="font-display text-sm text-white flex items-center gap-1.5">
                            <span>{v.name}</span>
                            <span
                              className={`text-[10px] px-1.5 py-0.5 rounded font-bold ${
                                v.kind === 'stray_pokemon'
                                  ? 'bg-pink-600 text-white'
                                  : 'bg-sky-600 text-white'
                              }`}
                            >
                              {v.kind === 'stray_pokemon' ? 'Pokémon de Refugio' : 'Entrenador'}
                            </span>
                          </div>
                          <div className="text-[11px] text-[#c7d8fa]">“{v.speech}”</div>
                          <ReqList reqs={[v.requirement]} engine={engine} />
                        </div>
                      </div>
                      <button
                        disabled={!ok}
                        onClick={() => engine.fulfillVisitor(v.uid)}
                        className={`px-3.5 py-2 rounded-xl font-display text-xs cursor-pointer ${
                          ok
                            ? 'arcade-btn-gold'
                            : 'bg-[#1a2652] border-2 border-[#2e407a] text-slate-400 cursor-not-allowed'
                        }`}
                      >
                        {v.kind === 'stray_pokemon' ? 'Acoger Pokémon' : `Entregar (+${v.rewardCoins}m)`}
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {/* TAB 4: WEEKLY LEGENDARY */}
          {tab === 'legendario' && (
            <div className="space-y-3">
              <div className="rounded-2xl bg-gradient-to-b from-[#2b2056] to-[#131a40] border-2 border-[#ffd026] p-4 flex flex-col sm:flex-row items-center gap-4">
                <div className="w-24 h-24 rounded-2xl bg-[#0e1538] border-2 border-[#ffd026] flex items-center justify-center shrink-0">
                  <PokemonThumb dex={leg.dex} isShiny={false} size={86} />
                </div>
                <div className="flex-1 space-y-1.5 text-center sm:text-left">
                  <div className="font-arcade text-xl text-white">
                    {leg.name} · <span className="text-[#ffd026]">{leg.title}</span>
                  </div>
                  <p className="text-xs text-[#d6e4ff]">
                    Cada semana aparece un Pokémon Legendario diferente sobre el Árbol Ancestral. Completa su ofrenda para unirlo a tu santuario.
                  </p>
                  <div className="text-xs font-bold text-[#ffd026]">
                    Ofrenda de monedas: {save.coins} / {leg.coinCost}
                  </div>
                  <ReqList reqs={leg.requirements} engine={engine} />
                </div>
              </div>
              {leg.claimed ? (
                <div className="p-3 rounded-xl bg-emerald-950/70 border-2 border-emerald-400 text-center text-xs font-bold text-emerald-200 flex items-center justify-center gap-2">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>¡Ya has acogido a {leg.name} esta semana!</span>
                </div>
              ) : (
                <button
                  disabled={
                    save.coins < leg.coinCost || !engine.hasRequirements(leg.requirements)
                  }
                  onClick={() => engine.claimWeeklyLegendary()}
                  className={`w-full py-3 rounded-xl font-arcade text-base font-bold cursor-pointer ${
                    save.coins >= leg.coinCost && engine.hasRequirements(leg.requirements)
                      ? 'arcade-btn-gold'
                      : 'bg-[#1a2652] border-2 border-[#2e407a] text-slate-400 cursor-not-allowed'
                  }`}
                >
                  Reclamar a {leg.name}
                </button>
              )}
            </div>
          )}

          {/* TAB 5: MISSIONS, RANKS & SHINY CHARM */}
          {tab === 'misiones' && (
            <div className="space-y-3">
              {/* Caregiver Rank & Shiny Charm Banner */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                <div className="p-3 rounded-xl bg-[#111c42] border-2 border-[#3852a3] flex items-center gap-3">
                  <div className="w-11 h-11 rounded-xl bg-[#ffd026] text-[#111b40] flex items-center justify-center shrink-0">
                    <Award className="w-6 h-6" />
                  </div>
                  <div className="min-w-0">
                    <div className="font-arcade text-sm text-[#ffd026]">
                      Rango {rank.rank}/{CAREGIVER_RANKS.length}: {rank.title}
                    </div>
                    <div className="text-[11px] text-[#c7d8fa]">{rank.perks}</div>
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-[#111c42] border-2 border-[#ffd026]/70 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-arcade text-sm text-[#ffd026] flex items-center gap-1">
                      <Sparkles className="w-4 h-4" />
                      <span>Amuleto Iris (Shiny ×2.5)</span>
                    </div>
                    <div className="text-[11px] text-[#c7d8fa]">
                      {save.shinyCharmOwned
                        ? 'Activo en Guardería, Refugio y Zona Salvaje.'
                        : `Requiere Nv.${SHINY_CHARM_MIN_LEVEL} y ${SHINY_CHARM_PRICE} monedas.`}
                    </div>
                  </div>
                  {!save.shinyCharmOwned && (
                    <button
                      disabled={save.level < SHINY_CHARM_MIN_LEVEL || save.coins < SHINY_CHARM_PRICE}
                      onClick={() => engine.buyShinyCharm()}
                      className={`px-3 py-1.5 rounded-xl font-display text-xs shrink-0 cursor-pointer ${
                        save.level >= SHINY_CHARM_MIN_LEVEL && save.coins >= SHINY_CHARM_PRICE
                          ? 'arcade-btn-gold'
                          : 'bg-[#1a2652] border border-[#2f4382] text-slate-400 cursor-not-allowed'
                      }`}
                    >
                      Comprar
                    </button>
                  )}
                </div>
              </div>

              {/* Daily Missions ("Objetivos de hoy") */}
              {save.dailyMissions && save.dailyMissions.length > 0 && (
                <div className="space-y-2">
                  <div className="font-arcade text-sm text-[#52e06b] flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-[#ffd026]" />
                    <span>Objetivos de hoy (se reinician cada día)</span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                    {save.dailyMissions.map((dm) => {
                      const prog = Math.min(dm.target, dm.progress);
                      const pct = Math.min(100, Math.round((prog / Math.max(1, dm.target)) * 100));
                      const done = prog >= dm.target;
                      return (
                        <div
                          key={dm.id}
                          className={`p-3 rounded-xl border-2 flex flex-col justify-between gap-2 ${
                            dm.claimed
                              ? 'bg-[#0e1635] border-[#24346b] opacity-65'
                              : done
                              ? 'bg-emerald-950/80 border-[#ffd026]'
                              : 'bg-[#111c42] border-[#344d96]'
                          }`}
                        >
                          <div>
                            <div className="flex items-center justify-between gap-1">
                              <span className="font-display text-xs text-white">{dm.title}</span>
                              <span className="text-[10px] font-mono font-bold text-[#ffd026]">
                                {prog}/{dm.target}
                              </span>
                            </div>
                            <p className="text-[10px] text-[#b4c8f2] mt-0.5">{dm.description}</p>
                            <div className="h-1.5 rounded-full bg-black/40 overflow-hidden mt-1.5">
                              <div className="h-full bg-[#52e06b]" style={{ width: `${pct}%` }} />
                            </div>
                          </div>
                          <div className="flex items-center justify-between gap-1 pt-1">
                            <span className="text-[10px] font-bold text-[#ffd026]">
                              +{dm.rewardCoins}m · +{dm.rewardXp} EXP
                            </span>
                            {dm.claimed ? (
                              <span className="text-[10px] font-bold text-emerald-300">✓ Lista</span>
                            ) : (
                              <button
                                disabled={!done}
                                onClick={() => engine.claimDailyMission(dm.id)}
                                className={`px-2.5 py-1 rounded-lg font-display text-[10px] cursor-pointer ${
                                  done
                                    ? 'arcade-btn-gold'
                                    : 'bg-[#1a2652] border border-[#2f4382] text-slate-400 cursor-not-allowed'
                                }`}
                              >
                                Reclamar
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {MISSIONS.map((m) => {
                  const claimed = save.claimedMissionIds.includes(m.id);
                  const prog = engine.getMissionProgress(m);
                  const done = prog >= m.target;
                  const pct = Math.min(100, Math.round((prog / Math.max(1, m.target)) * 100));
                  return (
                    <div
                      key={m.id}
                      className={`p-3 rounded-xl border-2 flex flex-col justify-between gap-2 ${
                        claimed
                          ? 'bg-[#0e1635] border-[#24346b] opacity-65'
                          : done
                          ? 'bg-emerald-950/70 border-[#ffd026]'
                          : 'bg-[#111c42] border-[#344d96]'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <div className="font-display text-sm text-white">{m.title}</div>
                          <span className="text-[10px] font-mono font-bold text-[#ffd026]">
                            {Math.min(prog, m.target)}/{m.target}
                          </span>
                        </div>
                        <p className="text-[11px] text-[#b4c8f2] mt-0.5">{m.description}</p>
                        <div className="h-1.5 rounded-full bg-black/40 overflow-hidden mt-2">
                          <div className="h-full bg-[#52e06b]" style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                      <div className="flex items-center justify-between gap-2 pt-1">
                        <span className="text-[10px] font-bold text-[#9dd6ff]">
                          +{m.rewardCoins}m · +{m.rewardXp} EXP
                          {m.rewardItemLabel ? ` · ${m.rewardItemLabel}` : ''}
                        </span>
                        {claimed ? (
                          <span className="text-[10px] font-bold text-emerald-300">✓ Recibida</span>
                        ) : (
                          <button
                            disabled={!done}
                            onClick={() => engine.claimMission(m.id)}
                            className={`px-3 py-1 rounded-lg font-display text-[11px] cursor-pointer ${
                              done
                                ? 'arcade-btn-gold'
                                : 'bg-[#1a2652] border border-[#2f4382] text-slate-400 cursor-not-allowed'
                            }`}
                          >
                            Reclamar
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
