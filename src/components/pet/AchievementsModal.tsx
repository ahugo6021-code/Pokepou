import React, { useState } from 'react';
import { Check, Clock, Gift, Sparkles, X } from 'lucide-react';
import { getEvolutionTargets } from '../../game/evolutions';
import {
  getEvolutionRequiredLevel,
  MAX_LEVEL,
  PET_ACHIEVEMENTS,
  xpForNextLevel,
} from '../../pet/catalog';
import {
  DAILY_MISSIONS,
  GENERAL_MISSION_CATEGORIES,
  GENERAL_MISSIONS,
  getMissionProgress,
  getTimeUntilDailyResetLabel,
  getTimeUntilWeeklyResetLabel,
  isMissionClaimed,
  WEEKLY_MISSIONS,
  type AnyMissionDef,
  type GeneralMissionCategory,
} from '../../pet/missions';
import { canClaimDailyReward, getAvailableEvolutions, getSpeciesInfo } from '../../pet/store';
import type { MissionScope, PetSave } from '../../pet/types';
import { PixelCoinIcon, PixelTrophyIcon } from './ItemPixelIcon';
import { PixelPortrait } from './PixelPortrait';

type ModalTab = 'daily' | 'weekly' | 'general' | 'logros';
type GeneralFilter = 'all' | GeneralMissionCategory;

interface AchievementsModalProps {
  save: PetSave;
  onClose: () => void;
  onEvolve: (targetDex: number) => void;
  onClaimMission: (scope: MissionScope, missionId: string) => void;
  onClaimDailyReward?: () => void;
}

export const AchievementsModal: React.FC<AchievementsModalProps> = ({
  save,
  onClose,
  onEvolve,
  onClaimMission,
  onClaimDailyReward,
}) => {
  const [activeTab, setActiveTab] = useState<ModalTab>('daily');
  const [generalFilter, setGeneralFilter] = useState<GeneralFilter>('all');

  const sp = getSpeciesInfo(save.dex);
  const nextXp = xpForNextLevel(save.level);
  const evos = getAvailableEvolutions(save);
  const futureEvoTargets = getEvolutionTargets(save.dex);
  const evoReqLevel = getEvolutionRequiredLevel(save.evolvedCount);
  const unlockedCount = save.unlockedAchievements.length;

  const countReady = (list: AnyMissionDef[], scope: MissionScope) =>
    list.filter(
      (m) => !isMissionClaimed(save, scope, m.id) && getMissionProgress(save, m) >= m.target
    ).length;

  const dailyBonusAvailable = canClaimDailyReward(save);
  const dailyStreak = save.dailyRewardStreak || 0;
  const nextDailyStreak = dailyBonusAvailable ? Math.min(7, dailyStreak + 1) : Math.max(1, dailyStreak);
  const nextDailyCoins = 10 + nextDailyStreak * 4;
  const nextDailyXp = 16 + nextDailyStreak * 6;

  const dailyReady = countReady(DAILY_MISSIONS, 'daily') + (dailyBonusAvailable ? 1 : 0);
  const weeklyReady = countReady(WEEKLY_MISSIONS, 'weekly');
  const generalReady = countReady(GENERAL_MISSIONS, 'general');

  const renderMissionList = (list: AnyMissionDef[], scope: MissionScope, resetLabel?: string) => {
    const ordered = [...list].sort((a, b) => {
      const aClaimed = isMissionClaimed(save, scope, a.id);
      const bClaimed = isMissionClaimed(save, scope, b.id);
      const aReady = !aClaimed && getMissionProgress(save, a) >= a.target;
      const bReady = !bClaimed && getMissionProgress(save, b) >= b.target;
      const rank = (ready: boolean, claimed: boolean) => (ready ? 0 : claimed ? 2 : 1);
      return rank(aReady, aClaimed) - rank(bReady, bClaimed);
    });

    return (
      <div className="space-y-2.5">
        {resetLabel && (
          <div className="flex items-center justify-between text-[11px] text-[#6d627d] px-1">
            <span className="inline-flex items-center gap-1.5 font-pixel font-bold">
              <Clock className="w-3.5 h-3.5 text-[#a67628]" />
              <span>{resetLabel}</span>
            </span>
            <span className="font-num font-bold text-[#8c5f18]">
              {list.filter((m) => isMissionClaimed(save, scope, m.id)).length}/{list.length} cobradas
            </span>
          </div>
        )}

        {ordered.map((m) => {
          const progress = getMissionProgress(save, m);
          const claimed = isMissionClaimed(save, scope, m.id);
          const ready = !claimed && progress >= m.target;
          const pct = Math.min(100, Math.round((progress / Math.max(1, m.target)) * 100));

          return (
            <div
              key={m.id}
              className={`p-3 rounded-2xl border-2 space-y-2 transition-colors ${
                claimed
                  ? 'bg-[#eefbe9] border-[#a8dda0]'
                  : ready
                  ? 'bg-[#fef6d4] border-[#d9a63a]'
                  : 'bg-[#fffcf5] border-[#dfd0b0]'
              }`}
            >
              <div className="flex items-start justify-between gap-2.5">
                <div className="min-w-0">
                  <div className="text-sm font-pixel font-bold text-[#35324a]">{m.title}</div>
                  <div className="text-xs text-[#6f667e] leading-snug">{m.description}</div>
                </div>

                {claimed ? (
                  <span className="shrink-0 px-2.5 py-1.5 rounded-xl bg-[#dcfce7] border border-[#86efac] text-[#1f5e24] inline-flex items-center gap-1 text-[11px] font-pixel font-bold">
                    <Check className="w-3.5 h-3.5" /> Cobrada
                  </span>
                ) : ready ? (
                  <button
                    type="button"
                    onClick={() => onClaimMission(scope, m.id)}
                    className="shrink-0 min-h-[38px] px-3 rounded-xl cozy-gold-btn text-xs font-pixel font-bold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <span>Reclamar</span>
                  </button>
                ) : (
                  <div className="shrink-0 flex flex-col items-end gap-0.5 text-[11px] font-num font-bold text-[#8f5a0d]">
                    <span className="inline-flex items-center gap-1">
                      +{m.rewardCoins}
                      <PixelCoinIcon size={12} />
                    </span>
                    {m.rewardXp > 0 && (
                      <span className="text-[10px] text-[#6d627d]">+{m.rewardXp} XP</span>
                    )}
                  </div>
                )}
              </div>

              <div className="flex items-center gap-2">
                <div className="flex-1 h-2.5 rounded-full bg-[#e6dcc6] overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${pct}%`,
                      backgroundColor: claimed ? '#4ade80' : ready ? '#eab308' : '#7cb8e8',
                    }}
                  />
                </div>
                <span className="text-[11px] font-num font-bold text-[#5a536b] shrink-0">
                  {progress}/{m.target}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#1c203b]/65 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="w-full sm:max-w-lg max-h-[88vh] flex flex-col bg-[#fbf4e3] rounded-t-2xl sm:rounded-2xl cozy-card overflow-hidden">
        {/* Header */}
        <div className="px-5 py-3.5 bg-[#3d426b] border-b-2 border-[#252947] flex items-center justify-between text-white shrink-0">
          <div className="flex items-center gap-2">
            <PixelTrophyIcon size={20} />
            <div>
              <h2 className="text-base font-pixel font-bold leading-tight">
                Misiones y Logros
              </h2>
              <p className="text-[11px] text-[#c7d2fe]">
                Diarias · Semanales · Generales · {unlockedCount}/{PET_ACHIEVEMENTS.length} logros
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar misiones y logros"
            className="w-9 h-9 rounded-xl cozy-cream-btn flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4 text-[#4a4463]" />
          </button>
        </div>

        {/* Tab Bar */}
        <div className="shrink-0 px-4 py-2.5 bg-[#f4ead2] border-b border-[#dfd0b0] grid grid-cols-4 gap-1.5">
          {(
            [
              { id: 'daily' as const, label: 'Diarias', badge: dailyReady },
              { id: 'weekly' as const, label: 'Semanales', badge: weeklyReady },
              { id: 'general' as const, label: 'Generales', badge: generalReady },
              { id: 'logros' as const, label: 'Logros', badge: 0 },
            ] as const
          ).map((t) => {
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`relative py-1.5 px-2 rounded-xl text-[11px] font-pixel font-bold border-2 cursor-pointer transition-colors ${
                  active
                    ? 'bg-[#fae08c] text-[#4a2e08] border-[#c88d28]'
                    : 'bg-[#fffcf5] text-[#5e5245] border-[#dfd0b0] hover:border-[#bfa67a]'
                }`}
              >
                <span>{t.label}</span>
                {t.badge > 0 && (
                  <span className="ml-1 inline-flex items-center justify-center px-1.5 py-0.2 rounded-full bg-[#e55353] text-white text-[9px] font-num">
                    {t.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-4 sm:px-5 py-4 space-y-4 text-[#35324a]">
          {/* Pokémon Level & XP Summary */}
          <div className="p-3.5 rounded-2xl bg-[#fffcf5] border-2 border-[#dfd0b0] space-y-2">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <PixelPortrait
                  dex={save.dex}
                  alt={save.nickname}
                  sizePx={46}
                  shape="circle"
                />
                <div className="min-w-0">
                  <div className="text-sm font-pixel font-bold truncate">
                    {save.nickname} · Nv. {save.level}/{MAX_LEVEL}
                  </div>
                  <div className="text-xs text-[#726a82]">
                    {sp.name} · Vínculo {save.bond}/1000
                  </div>
                </div>
              </div>
              <div className="text-right font-num text-xs font-bold text-[#726a82] shrink-0">
                {save.level >= MAX_LEVEL ? 'NIVEL MÁX.' : `${save.xp} / ${nextXp} XP`}
              </div>
            </div>

            <div className="h-2.5 rounded-full bg-[#5a586e] p-0.5 overflow-hidden">
              <div
                className="h-full rounded-full bg-[#f4c454] transition-all duration-300"
                style={{
                  width: `${
                    save.level >= MAX_LEVEL
                      ? 100
                      : Math.max(4, Math.min(100, (save.xp / nextXp) * 100))
                  }%`,
                }}
              />
            </div>
          </div>

          {/* Evolution Box */}
          {evos.length > 0 ? (
            <div className="p-3.5 rounded-2xl bg-[#fef3c7] border-2 border-[#d9a63a] space-y-2">
              <div className="text-sm font-pixel font-bold text-[#6e4510]">
                ¡{save.nickname} está listo para evolucionar!
              </div>
              <div className="flex flex-wrap gap-2">
                {evos.map((tdex) => {
                  const target = getSpeciesInfo(tdex);
                  return (
                    <button
                      key={tdex}
                      type="button"
                      onClick={() => onEvolve(tdex)}
                      className="min-h-[40px] px-3.5 rounded-xl cozy-gold-btn text-xs font-pixel font-bold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Evolucionar a {target.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : futureEvoTargets.length > 0 && activeTab === 'logros' ? (
            <div className="p-3 rounded-xl bg-[#fffcf5] border border-[#dfd0b0] text-xs text-[#5e5770]">
              Próxima evolución ({futureEvoTargets.map((d) => getSpeciesInfo(d).name).join(' / ')})
              disponible al alcanzar el{' '}
              <span className="font-pixel font-bold text-[#35324a]">Nivel {evoReqLevel}</span>.
            </div>
          ) : null}

          {/* Tab Content */}
          {activeTab === 'daily' && (
            <div className="space-y-3">
              {/* Daily Check-In Streak Bonus */}
              <div
                className={`p-3 rounded-2xl border-2 flex items-center justify-between gap-2.5 ${
                  dailyBonusAvailable
                    ? 'bg-[#fef6d4] border-[#d9a63a]'
                    : 'bg-[#f4ead2] border-[#dfd0b0]'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-[#f4c454] border-2 border-[#b5801e] flex items-center justify-center shrink-0">
                    <Gift className="w-5 h-5 text-[#422c0c]" />
                  </div>
                  <div className="min-w-0">
                    <div className="font-pixel text-xs font-bold text-[#352c22] flex items-center gap-1.5 flex-wrap">
                      <span>Regalo Diario</span>
                      <span className="px-1.5 py-0.5 rounded-md bg-[#3d426b] text-[#fde68a] text-[10px] font-num">
                        Racha {nextDailyStreak}/7
                      </span>
                    </div>
                    <p className="text-[11px] text-[#6a5f52] mt-0.5">
                      {dailyBonusAvailable
                        ? `Entra cada día y llévate +${nextDailyCoins} monedas y +${nextDailyXp} XP.`
                        : '¡Ya cobraste el regalo de hoy! Vuelve mañana para seguir la racha.'}
                    </p>
                  </div>
                </div>
                {dailyBonusAvailable && onClaimDailyReward ? (
                  <button
                    type="button"
                    onClick={onClaimDailyReward}
                    className="shrink-0 min-h-[38px] px-3 rounded-xl cozy-gold-btn text-xs font-pixel font-bold cursor-pointer inline-flex items-center gap-1"
                  >
                    <PixelCoinIcon size={13} />
                    <span>+{nextDailyCoins}</span>
                  </button>
                ) : (
                  <span className="shrink-0 px-2.5 py-1.5 rounded-xl bg-[#dcfce7] border border-[#86efac] text-[#1f5e24] text-[11px] font-pixel font-bold inline-flex items-center gap-1">
                    <Check className="w-3.5 h-3.5" /> Hoy listo
                  </span>
                )}
              </div>

              {renderMissionList(DAILY_MISSIONS, 'daily', getTimeUntilDailyResetLabel())}
            </div>
          )}

          {activeTab === 'weekly' &&
            renderMissionList(WEEKLY_MISSIONS, 'weekly', getTimeUntilWeeklyResetLabel())}

          {activeTab === 'general' && (() => {
            const filtered =
              generalFilter === 'all'
                ? GENERAL_MISSIONS
                : GENERAL_MISSIONS.filter((m) => m.category === generalFilter);
            const totalClaimed = GENERAL_MISSIONS.filter((m) =>
              isMissionClaimed(save, 'general', m.id)
            ).length;

            return (
              <div className="space-y-3">
                <div className="flex items-center justify-between text-[11px] text-[#6d627d] px-1">
                  <span className="font-pixel font-bold text-[#4a4158]">
                    Misiones generales permanentes
                  </span>
                  <span className="font-num font-bold text-[#8c5f18]">
                    {totalClaimed}/{GENERAL_MISSIONS.length} cobradas
                  </span>
                </div>

                <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
                  {[
                    { id: 'all' as const, label: 'Todas', ready: generalReady },
                    ...GENERAL_MISSION_CATEGORIES.map((c) => ({
                      id: c.id,
                      label: c.label,
                      ready: countReady(
                        GENERAL_MISSIONS.filter((m) => m.category === c.id),
                        'general'
                      ),
                    })),
                  ].map((cat) => {
                    const active = generalFilter === cat.id;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setGeneralFilter(cat.id)}
                        className={`py-1.5 px-2 rounded-lg text-[10px] font-pixel font-bold border-2 cursor-pointer transition-colors flex items-center justify-center gap-1 ${
                          active
                            ? 'bg-[#3d426b] text-white border-[#252947]'
                            : 'bg-[#fffcf5] text-[#5e5245] border-[#dfd0b0] hover:border-[#bfa67a]'
                        }`}
                      >
                        <span className="truncate">{cat.label}</span>
                        {cat.ready > 0 && (
                          <span className="px-1 rounded bg-[#e55353] text-white text-[9px] font-num">
                            {cat.ready}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>

                {renderMissionList(filtered, 'general')}
              </div>
            );
          })()}

          {activeTab === 'logros' && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-2 text-xs">
                {[
                  ['Comidas y bebidas', save.metrics.feeds + save.metrics.drinks],
                  ['Baños completos', save.metrics.baths],
                  ['Cuidados y juguetes', save.metrics.careUses],
                  ['Cacas recogidas', save.metrics.poopsCleaned],
                  ['Partidas en Juegos', save.metrics.minigames],
                  ['Mimos y caricias', save.metrics.pets],
                  ['Muebles en casa', save.ownedDecor.length],
                  ['Ropa en armario', save.ownedClothing.length],
                ].map(([label, val]) => (
                  <div
                    key={String(label)}
                    className="px-3 py-2 rounded-xl bg-[#fffcf5] border border-[#dfd0b0] flex items-center justify-between gap-2"
                  >
                    <span className="text-[#69627a] truncate">{label}</span>
                    <span className="font-num font-bold text-[#35324a] shrink-0">{val}</span>
                  </div>
                ))}
              </div>

              <div className="space-y-1.5">
                {PET_ACHIEVEMENTS.map((ach) => {
                  const done = save.unlockedAchievements.includes(ach.id);
                  return (
                    <div
                      key={ach.id}
                      className={`p-3 rounded-xl border flex items-center justify-between gap-2.5 ${
                        done
                          ? 'bg-[#eefbe9] border-[#a8dda0]'
                          : 'bg-[#fffcf5] border-[#dfd0b0]'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-pixel font-bold text-[#35324a]">
                          {ach.title}
                        </div>
                        <div className="text-xs text-[#726a82]">{ach.description}</div>
                      </div>
                      {done ? (
                        <span className="shrink-0 px-2.5 py-1 rounded-lg bg-[#dcfce7] border border-[#86efac] text-[#1f5e24] inline-flex items-center gap-1 text-[11px] font-pixel font-bold">
                          <Check className="w-3.5 h-3.5" /> Logrado
                        </span>
                      ) : (
                        <span className="shrink-0 px-2.5 py-1 rounded-lg bg-[#fef3c7] border border-[#e5c16c] text-xs font-num font-bold text-[#945e0d] inline-flex items-center gap-1">
                          +{ach.rewardCoins}
                          <PixelCoinIcon size={13} />
                        </span>
                      )}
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
