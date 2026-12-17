import React from 'react';
import { ArrowLeft, Award, CheckCircle2, Coins, Gift, Hammer, Lock, Sparkles, Trophy } from 'lucide-react';
import {
  CAREGIVER_RANKS,
  MISSIONS,
  SHINY_CHARM_MIN_LEVEL,
  SHINY_CHARM_PRICE,
  getCaregiverRank,
  getMissingFacilitiesForLevel,
} from '../../farm/catalog';
import { xpNeededForLevel } from '../../farm/state';
import type { FarmSaveData, MissionDef } from '../../farm/types';

interface Props {
  save: FarmSaveData;
  getMissionProgress: (m: MissionDef) => number;
  onClaimMission: (missionId: string) => void;
  onClaimDailyMission?: (dailyId: string) => void;
  onBuyShinyCharm: () => void;
  onOpenBuild?: () => void;
  onOpenTutorial?: () => void;
  onClose: () => void;
}

const CAT_GRADIENTS: Record<MissionDef['category'], string> = {
  cuidado: 'from-[#e85678] to-[#b82c4e]',
  habitat: 'from-[#3ab554] to-[#218536]',
  coleccion: 'from-[#357ae8] to-[#1e54ba]',
  hogar: 'from-[#df7428] to-[#ba4f12]',
  produccion: 'from-[#2da4b5] to-[#19778a]',
  shiny: 'from-[#d99d1a] to-[#a86e08]',
};

export const MissionsModal: React.FC<Props> = ({
  save,
  getMissionProgress,
  onClaimMission,
  onClaimDailyMission,
  onBuyShinyCharm,
  onOpenBuild,
  onOpenTutorial,
  onClose,
}) => {
  const rank = getCaregiverRank(save.level);
  const nextRank = CAREGIVER_RANKS.find((r) => r.minLevel > save.level) || null;
  const xpNeed = xpNeededForLevel(save.level);
  const xpPct = Math.min(100, Math.round((save.xp / Math.max(1, xpNeed)) * 100));
  const missingBuildings = getMissingFacilitiesForLevel(save, save.level);
  const xpCapped = save.xp >= xpNeed && missingBuildings.length > 0;

  const sortedMissions = [...MISSIONS].sort((a, b) => {
    const aClaimed = save.claimedMissionIds.includes(a.id) ? 2 : getMissionProgress(a) >= a.target ? 0 : 1;
    const bClaimed = save.claimedMissionIds.includes(b.id) ? 2 : getMissionProgress(b) >= b.target ? 0 : 1;
    return aClaimed - bClaimed;
  });

  const canBuyCharm =
    !save.shinyCharmOwned && save.level >= SHINY_CHARM_MIN_LEVEL && save.coins >= SHINY_CHARM_PRICE;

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
                Progreso y Misiones
              </h2>
              <p className="text-xs text-[#a9c0f0]">
                Sube de rango, reclama recompensas y desbloquea el raro Amuleto Iris.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {onOpenTutorial && (
              <button
                onClick={onOpenTutorial}
                className="arcade-hud-btn rounded-lg px-2.5 py-1.5 text-xs font-bold text-[#9dd6ff] hover:text-white cursor-pointer whitespace-nowrap"
              >
                Ver Tutorial
              </button>
            )}
            <div className="rounded-lg bg-[#ffd026] border-2 border-[#16182c] px-3 py-1.5 text-xs font-num font-extrabold text-[#16182c] flex items-center gap-1.5">
              <Coins className="w-3.5 h-3.5" />
              <span>{save.coins}</span>
            </div>
          </div>
        </div>

        <div className="overflow-y-auto p-4 sm:p-5 space-y-5">
          {/* Rank & Shiny Charm Row */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {/* Caregiver Rank Card */}
            <div className="arcade-card bg-gradient-to-b from-[#357ae8] to-[#1e54ba] p-4 space-y-2.5">
              <div className="flex items-center justify-between gap-2 relative z-10">
                <div className="flex items-center gap-2.5">
                  <div className="arcade-icon-box w-12 h-12 rounded-xl flex items-center justify-center">
                    <Award className="w-6 h-6 text-[#ffd026]" />
                  </div>
                  <div>
                    <div className="text-[11px] font-bold text-white/85">Rango de Cuidador</div>
                    <div className="font-arcade arcade-text text-lg font-bold leading-tight">
                      {rank.title}
                    </div>
                  </div>
                </div>
                <span className="rounded-lg bg-[#10183a]/85 px-2.5 py-1 text-xs font-num font-extrabold text-[#ffd026]">
                  Nv.{save.level}
                </span>
              </div>

              <div className="relative z-10 space-y-1">
                <div className="flex items-center justify-between text-[11px] font-bold">
                  <span>Experiencia</span>
                  <span className="font-num">
                    {save.xp} / {xpNeed} XP
                  </span>
                </div>
                <div className="h-3 rounded-full bg-[#0a1029] border border-black/40 overflow-hidden">
                  <div
                    className={`h-full transition-all ${xpCapped ? 'bg-[#ffd026]' : 'bg-[#52e06b]'}`}
                    style={{ width: `${xpPct}%` }}
                  />
                </div>
                <p className="text-[11px] text-white/90 pt-0.5">
                  {rank.perks}
                  {nextRank ? ` · Siguiente: ${nextRank.title} (Nv.${nextRank.minLevel})` : ''}
                </p>
                {missingBuildings.length > 0 && (
                  <div className="mt-2 rounded-xl bg-[#0a112d]/85 border border-[#ffd026]/65 p-2.5 space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-[11px] font-extrabold text-[#ffd026]">
                      <span className="flex items-center gap-1">
                        <Lock className="w-3.5 h-3.5 shrink-0" />
                        <span>
                          {xpCapped
                            ? `¡XP completa! Construye para subir a Nv.${save.level + 1}:`
                            : `Edificios de Nv.${save.level} necesarios para subir:`}
                        </span>
                      </span>
                      {onOpenBuild && (
                        <button
                          type="button"
                          onClick={onOpenBuild}
                          className="rounded-lg bg-[#ffd026] hover:brightness-105 text-[#111b40] px-2 py-0.5 text-[10px] font-black flex items-center gap-1 cursor-pointer shrink-0"
                        >
                          <Hammer className="w-3 h-3" />
                          <span>Construir</span>
                        </button>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {missingBuildings.map((b) => (
                        <span
                          key={b.id}
                          className="rounded-md bg-[#162457] border border-white/15 px-2 py-0.5 text-[10px] font-bold text-[#dbe8ff]"
                        >
                          {b.name} · <span className="text-[#ffd026] font-num">{b.price} 🪙</span>
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Rare Shiny Charm Card */}
            <div className="arcade-card bg-gradient-to-b from-[#8f4ae8] to-[#6324ba] p-4 flex flex-col justify-between gap-2.5">
              <div className="flex items-start justify-between gap-2 relative z-10">
                <div className="flex items-center gap-2.5">
                  <div className="arcade-icon-box w-12 h-12 rounded-xl flex items-center justify-center">
                    <Sparkles className="w-6 h-6 text-[#ffd026]" />
                  </div>
                  <div>
                    <div className="font-arcade arcade-text text-lg font-bold leading-tight">
                      Amuleto Iris (Shiny)
                    </div>
                    <div className="text-[11px] font-bold text-white/90">
                      Shinies hallados: <span className="font-num text-[#ffd026]">{save.stats.shinyFoundCount}</span> · Prob. actual:{' '}
                      <span className="font-num text-[#ffd026]">{save.shinyCharmOwned ? '2.0%' : '0.8%'}</span>
                    </div>
                  </div>
                </div>
              </div>
              <p className="text-xs text-white/92 leading-snug relative z-10">
                Los Pokémon Shiny son extraordinariamente raros. Este amuleto multiplica ×2.5 su aparición en la Zona Salvaje y en los Huevos.
              </p>
              {save.shinyCharmOwned ? (
                <div className="relative z-10 rounded-xl bg-[#10183a]/80 border border-[#ffd026] px-3 py-2 text-xs font-extrabold text-[#ffd026] flex items-center justify-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" /> Amuleto Iris Activo
                </div>
              ) : (
                <button
                  onClick={onBuyShinyCharm}
                  disabled={!canBuyCharm}
                  className="arcade-btn-gold disabled:opacity-45 relative z-10 w-full rounded-xl py-2 px-3 text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Coins className="w-3.5 h-3.5" />
                  <span>
                    {save.level < SHINY_CHARM_MIN_LEVEL
                      ? `Requiere Nivel ${SHINY_CHARM_MIN_LEVEL}`
                      : `Obtener por ${SHINY_CHARM_PRICE} monedas`}
                  </span>
                </button>
              )}
            </div>
          </div>

          {/* Daily Missions ("Objetivos de hoy") */}
          {save.dailyMissions && save.dailyMissions.length > 0 && (
            <section className="space-y-3">
              <div className="flex items-center gap-3">
                <span className="font-arcade text-sm sm:text-base font-bold text-[#52e06b] flex items-center gap-1.5 whitespace-nowrap">
                  <Sparkles className="w-4 h-4 text-[#ffd026]" /> Objetivos de hoy ({save.dailyMissions.filter((d) => d.claimed).length}/{save.dailyMissions.length})
                </span>
                <div className="h-[2px] flex-1 bg-gradient-to-r from-[#52e06b]/80 to-transparent" />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {save.dailyMissions.map((dm) => {
                  const prog = Math.min(dm.target, dm.progress);
                  const pct = Math.round((prog / Math.max(1, dm.target)) * 100);
                  const ready = !dm.claimed && prog >= dm.target;
                  return (
                    <div
                      key={dm.id}
                      className={`rounded-2xl border-2 p-3 flex flex-col justify-between gap-2 ${
                        dm.claimed
                          ? 'bg-[#0e1635] border-[#24346b] opacity-65'
                          : ready
                          ? 'bg-emerald-950/80 border-[#ffd026] shadow-lg'
                          : 'bg-[#121d4a] border-[#344d96]'
                      }`}
                    >
                      <div className="space-y-1">
                        <div className="flex items-center justify-between gap-1">
                          <span className="font-arcade text-sm font-bold text-white leading-tight">
                            {dm.title}
                          </span>
                          <span className="text-[11px] font-num font-bold text-[#ffd026]">
                            {prog}/{dm.target}
                          </span>
                        </div>
                        <p className="text-[11px] text-[#b4c8f2] leading-snug">{dm.description}</p>
                        <div className="h-2 rounded-full bg-black/40 overflow-hidden mt-1">
                          <div
                            className={`h-full ${ready || dm.claimed ? 'bg-[#ffd026]' : 'bg-[#52e06b]'}`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                      <div className="flex items-center justify-between gap-1 pt-1">
                        <span className="text-[11px] font-num font-bold text-[#ffd026]">
                          +{dm.rewardCoins}m · +{dm.rewardXp} XP
                        </span>
                        {dm.claimed ? (
                          <span className="text-[10px] font-bold text-emerald-300">✓ Lista</span>
                        ) : ready && onClaimDailyMission ? (
                          <button
                            onClick={() => onClaimDailyMission(dm.id)}
                            className="arcade-btn-gold rounded-lg px-2.5 py-1 text-[11px] font-extrabold cursor-pointer"
                          >
                            Reclamar
                          </button>
                        ) : (
                          <span className="text-[10px] text-[#9eb5e6] font-bold">Hoy</span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* Missions List */}
          <section className="space-y-3">
            <div className="flex items-center gap-3">
              <span className="font-arcade text-sm sm:text-base font-bold text-[#ffd026] flex items-center gap-1.5 whitespace-nowrap">
                <Trophy className="w-4 h-4" /> Misiones del Santuario ({save.claimedMissionIds.length}/{MISSIONS.length})
              </span>
              <div className="h-[2px] flex-1 bg-gradient-to-r from-[#ffd026]/80 to-transparent" />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {sortedMissions.map((m) => {
                const prog = Math.min(m.target, getMissionProgress(m));
                const pct = Math.round((prog / Math.max(1, m.target)) * 100);
                const claimed = save.claimedMissionIds.includes(m.id);
                const ready = !claimed && prog >= m.target;

                return (
                  <div
                    key={m.id}
                    className={`arcade-card bg-gradient-to-b ${CAT_GRADIENTS[m.category]} p-3.5 flex flex-col justify-between gap-2.5 ${
                      claimed ? 'opacity-65' : ''
                    }`}
                  >
                    <div className="relative z-10 space-y-1.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="font-arcade arcade-text text-base font-bold leading-tight">
                          {m.title}
                        </div>
                        <span className="rounded bg-[#10183a]/80 px-2 py-0.5 text-[11px] font-num font-bold whitespace-nowrap">
                          {prog}/{m.target}
                        </span>
                      </div>
                      <p className="text-xs text-white/92 leading-snug">{m.description}</p>
                      <div className="h-2.5 rounded-full bg-[#0a1029] border border-black/40 overflow-hidden">
                        <div
                          className={`h-full transition-all ${ready || claimed ? 'bg-[#ffd026]' : 'bg-[#66e37a]'}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>

                    <div className="relative z-10 flex items-center justify-between gap-2 pt-1">
                      <div className="flex flex-wrap items-center gap-1 text-[11px] font-bold">
                        <span className="rounded bg-black/30 px-2 py-0.5 font-num text-[#ffd026]">
                          +{m.rewardCoins} ★
                        </span>
                        <span className="rounded bg-black/30 px-2 py-0.5 font-num text-[#bbf7d0]">
                          +{m.rewardXp} XP
                        </span>
                        {m.rewardItemLabel && (
                          <span className="rounded bg-black/30 px-2 py-0.5 text-white">
                            {m.rewardItemLabel}
                          </span>
                        )}
                      </div>

                      {claimed ? (
                        <span className="rounded-lg bg-[#10183a]/80 px-2.5 py-1 text-[11px] font-bold text-[#86efac] flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Lista
                        </span>
                      ) : ready ? (
                        <button
                          onClick={() => onClaimMission(m.id)}
                          className="arcade-btn-gold rounded-lg px-3 py-1.5 text-xs font-extrabold flex items-center gap-1 cursor-pointer shrink-0"
                        >
                          <Gift className="w-3.5 h-3.5" />
                          <span>Reclamar</span>
                        </button>
                      ) : (
                        <span className="text-[11px] font-bold text-white/80">En curso</span>
                      )}
                    </div>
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
