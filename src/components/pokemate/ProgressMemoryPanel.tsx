import React, { useState } from 'react';
import { Trash2, Plus, Sparkles } from 'lucide-react';
import { getEvolutionTargets } from '../../game/evolutions';
import { ACHIEVEMENTS, getLifeStage, xpNeededForLevel } from '../../pokemate/catalog';
import { buildHabitsSummary } from '../../pokemate/chatEngine';
import { getPixelSpriteUrl } from '../../pokemate/spriteLoader';
import { canEvolvePet, getSpecies } from '../../pokemate/state';
import type { MemoryEntry, PokemateSave } from '../../pokemate/types';

interface ProgressMemoryPanelProps {
  save: PokemateSave;
  onAddMemory: (text: string, category: MemoryEntry['category']) => void;
  onDeleteMemory: (id: string) => void;
  onClaimMission: (missionId: string) => void;
  onResetMissions: () => void;
  onEvolvePet: (targetDex: number) => void;
}

export const ProgressMemoryPanel: React.FC<ProgressMemoryPanelProps> = ({
  save,
  onAddMemory,
  onDeleteMemory,
  onClaimMission,
  onResetMissions,
  onEvolvePet,
}) => {
  const [tab, setTab] = useState<'crecimiento' | 'memoria' | 'album' | 'misiones'>('crecimiento');
  const [memText, setMemText] = useState('');
  const [memCat, setMemCat] = useState<MemoryEntry['category']>('jugador');

  const sp = getSpecies(save.pet.dex);
  const stage = getLifeStage(save.pet.level);
  const neededXp = xpNeededForLevel(save.pet.level);
  const allTargets = getEvolutionTargets(save.pet.dex);
  const readyTargets = canEvolvePet(save);
  const visitors = Object.values(save.visitorAlbum).sort((a, b) => b.lastSeenAt - a.lastSeenAt);

  const handleAddMem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!memText.trim()) return;
    onAddMemory(memText.trim(), memCat);
    setMemText('');
  };

  return (
    <div className="flex flex-col h-full rounded-2xl border-[3px] border-[#0b1024] bg-[#141f42] shadow-[0_6px_0_#0b1024] overflow-hidden">
      <div className="px-3 py-2.5 bg-[#1b2957] border-b-[3px] border-[#0b1024] flex items-center gap-1.5 overflow-x-auto no-scrollbar">
        {[
          { id: 'crecimiento' as const, label: '⭐ Crecimiento' },
          { id: 'memoria' as const, label: `🧠 Memoria IA (${save.memories.length})` },
          { id: 'album' as const, label: `🐾 Visitas (${visitors.length})` },
          { id: 'misiones' as const, label: '🏆 Logros y Misiones' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`shrink-0 px-3 py-1.5 rounded-lg border-2 border-[#0b1024] font-arcade text-xs sm:text-sm cursor-pointer ${
              tab === t.id
                ? 'bg-[#ffd026] text-[#0b1024] shadow-[0_3px_0_#9a6f00]'
                : 'bg-[#0e1736] text-slate-200 hover:bg-[#223266]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto p-3">
        {tab === 'crecimiento' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="p-4 rounded-xl border-2 border-[#0b1024] bg-[#1b2957] space-y-3">
              <div className="flex items-center gap-3">
                <div className="w-20 h-20 rounded-xl border-2 border-[#ffd026] bg-[#0e1736] flex items-center justify-center">
                  <img
                    src={getPixelSpriteUrl(save.pet.dex, save.pet.shiny)}
                    alt={sp.name}
                    referrerPolicy="no-referrer"
                    className="w-16 h-16 object-contain"
                    style={{ imageRendering: 'pixelated' }}
                  />
                </div>
                <div>
                  <div className="font-arcade text-lg text-[#ffd026]">{save.pet.nickname}</div>
                  <div className="text-xs text-slate-300">
                    #{sp.pad} {sp.name} · {sp.types.join(' / ')}
                  </div>
                  <div className="mt-1 inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#0e1736] text-xs text-emerald-300">
                    {stage.badge} {stage.name} · Nv.{save.pet.level}
                  </div>
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-slate-300">Experiencia al Nv.{save.pet.level + 1}</span>
                  <span className="font-num text-[#ffd026]">{save.pet.xp} / {neededXp}</span>
                </div>
                <div className="h-3.5 rounded-lg border-2 border-[#0b1024] bg-[#0e1736] overflow-hidden">
                  <div
                    className="h-full bg-[#52e06b]"
                    style={{ width: `${Math.min(100, (save.pet.xp / neededXp) * 100)}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-slate-300">Vínculo con {save.settings.playerName}</span>
                  <span className="font-num text-pink-300">{save.pet.bond} / 1000</span>
                </div>
                <div className="h-3.5 rounded-lg border-2 border-[#0b1024] bg-[#0e1736] overflow-hidden">
                  <div
                    className="h-full bg-[#f472b6]"
                    style={{ width: `${Math.min(100, (save.pet.bond / 1000) * 100)}%` }}
                  />
                </div>
              </div>

              <div className="p-3 rounded-xl bg-[#0e1736] border border-[#2c3f7a]">
                <h4 className="font-arcade text-xs text-[#ffd026] mb-1.5">✨ Evolución</h4>
                {allTargets.length === 0 ? (
                  <p className="text-xs text-slate-300">
                    {sp.name} ya está en su forma final. ¡Seguirá ganando niveles, etapas de cariño y tamaño!
                  </p>
                ) : readyTargets.length > 0 ? (
                  <div className="space-y-2">
                    <p className="text-xs text-emerald-300">
                      ¡{save.pet.nickname} está listo para evolucionar cuando tú quieras!
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {readyTargets.map((tdex) => {
                        const tsp = getSpecies(tdex);
                        return (
                          <button
                            key={tdex}
                            type="button"
                            onClick={() => onEvolvePet(tdex)}
                            className="flex items-center gap-2 px-3 py-1.5 rounded-lg border-2 border-[#0b1024] bg-[#ffd026] text-[#0b1024] font-arcade text-xs cursor-pointer"
                          >
                            <Sparkles className="w-3.5 h-3.5" /> Evolucionar a {tsp.name}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-slate-300">
                    Podrá evolucionar a{' '}
                    <strong className="text-white">
                      {allTargets.map((d) => getSpecies(d).name).join(' / ')}
                    </strong>{' '}
                    al llegar al nivel {save.pet.evolvedCount === 0 ? 4 : 8}.
                  </p>
                )}
              </div>
            </div>

            <div className="p-4 rounded-xl border-2 border-[#0b1024] bg-[#1b2957] space-y-2.5">
              <h3 className="font-arcade text-sm text-sky-300">📊 Estadísticas de la Partida</h3>
              <div className="grid grid-cols-2 gap-2 text-xs">
                {[
                  ['🍎 Comidas dadas', save.habits.totalFeeds],
                  ['💧 Bebidas servidas', save.habits.totalDrinks],
                  ['🧹 Cacas limpiadas', save.habits.totalPoopsCleaned],
                  ['🛁 Baños completos', save.habits.totalBaths],
                  ['💖 Mimos recibidos', save.habits.totalPets],
                  ['💬 Charlas IA', save.habits.totalChats],
                  ['🕹️ Minijuegos jugados', save.habits.totalMinigames],
                  ['🪙 Monedas ganadas', save.habits.totalCoinsEarned],
                ].map(([label, val]) => (
                  <div key={String(label)} className="p-2 rounded-lg bg-[#0e1736] border border-[#2c3f7a] flex items-center justify-between">
                    <span className="text-slate-300">{label}</span>
                    <span className="font-num font-bold text-[#ffd026]">{val}</span>
                  </div>
                ))}
              </div>
              <div className="p-2.5 rounded-lg bg-[#0e1736] border border-[#2c3f7a] text-xs text-slate-300">
                <strong className="text-emerald-300">Hábitos aprendidos:</strong> {buildHabitsSummary(save)}
              </div>
            </div>
          </div>
        )}

        {tab === 'memoria' && (
          <div className="space-y-3">
            <form onSubmit={handleAddMem} className="p-3 rounded-xl border-2 border-[#0b1024] bg-[#1b2957] flex flex-wrap gap-2">
              <input
                type="text"
                maxLength={100}
                value={memText}
                onChange={(e) => setMemText(e.target.value)}
                placeholder="Añade un recuerdo manual para que tu Pokémon lo sepa siempre..."
                className="flex-1 min-w-[200px] bg-[#0e1736] border-2 border-[#0b1024] rounded-lg px-3 py-1.5 text-sm text-white"
              />
              <select
                value={memCat}
                onChange={(e) => setMemCat(e.target.value as MemoryEntry['category'])}
                className="bg-[#0e1736] border-2 border-[#0b1024] rounded-lg px-2 py-1.5 text-xs text-white"
              >
                <option value="jugador">Sobre mí</option>
                <option value="gustos">Gustos</option>
                <option value="promesa">Promesa</option>
                <option value="evento">Evento</option>
              </select>
              <button
                type="submit"
                className="px-3 py-1.5 rounded-lg border-2 border-[#0b1024] bg-[#52e06b] text-[#0b1024] font-arcade text-xs inline-flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Guardar
              </button>
            </form>

            <div className="space-y-2">
              {save.memories.map((m) => (
                <div
                  key={m.id}
                  className="p-2.5 rounded-xl border-2 border-[#0b1024] bg-[#1b2957] flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <span className="text-[10px] uppercase px-1.5 py-0.5 rounded bg-[#0e1736] text-sky-300 mr-2">
                      {m.category}
                    </span>
                    <span className="text-sm text-white break-words">{m.text}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onDeleteMemory(m.id)}
                    className="p-1.5 rounded-lg bg-rose-600/80 hover:bg-rose-600 text-white shrink-0 cursor-pointer"
                    title="Borrar recuerdo"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'album' && (
          <div>
            {visitors.length === 0 ? (
              <div className="p-6 text-center rounded-xl border-2 border-[#0b1024] bg-[#1b2957] text-slate-300 text-sm">
                🐾 Todavía no has saludado a ningún visitante. ¡Ve a la pestaña <strong>Casa</strong> y toca a los Pokémon que vengan al jardín o pulsa <strong>Invitar</strong>!
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
                {visitors.map((v) => (
                  <div
                    key={v.dex}
                    className="p-2.5 rounded-xl border-2 border-[#0b1024] bg-[#1b2957] flex flex-col items-center text-center"
                  >
                    <img
                      src={getPixelSpriteUrl(v.dex, false)}
                      alt={v.name}
                      referrerPolicy="no-referrer"
                      className="w-16 h-16 object-contain"
                      style={{ imageRendering: 'pixelated' }}
                    />
                    <div className="font-arcade text-xs text-[#ffd026]">{v.name}</div>
                    <div className="text-[11px] text-slate-300">Visitas: {v.visits}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {tab === 'misiones' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="font-arcade text-sm text-[#ffd026]">📋 Misiones Activas</h3>
                {save.missions.every((m) => m.claimed) && (
                  <button
                    type="button"
                    onClick={onResetMissions}
                    className="px-2.5 py-1 rounded-lg bg-[#38bdf8] text-[#0b1024] font-arcade text-xs cursor-pointer"
                  >
                    🔄 Nuevas Misiones
                  </button>
                )}
              </div>
              {save.missions.map((m) => {
                const done = m.progress >= m.target;
                return (
                  <div
                    key={m.id}
                    className="p-3 rounded-xl border-2 border-[#0b1024] bg-[#1b2957] flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="font-arcade text-xs sm:text-sm text-white">{m.title}</div>
                      <div className="text-[11px] text-slate-300">{m.description}</div>
                      <div className="text-[11px] font-num text-sky-300 mt-0.5">
                        Progreso: {m.progress}/{m.target} · +{m.rewardCoins}🪙 +{m.rewardXp}EXP
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={!done || m.claimed}
                      onClick={() => onClaimMission(m.id)}
                      className={`shrink-0 px-3 py-1.5 rounded-lg border-2 border-[#0b1024] font-arcade text-xs cursor-pointer disabled:opacity-45 ${
                        m.claimed
                          ? 'bg-slate-600 text-slate-200'
                          : done
                          ? 'bg-[#52e06b] text-[#0b1024]'
                          : 'bg-[#0e1736] text-slate-400'
                      }`}
                    >
                      {m.claimed ? '✓ Listo' : done ? 'Reclamar' : 'En curso'}
                    </button>
                  </div>
                );
              })}
            </div>

            <div className="space-y-2">
              <h3 className="font-arcade text-sm text-emerald-300">
                🏆 Logros ({save.unlockedAchievements.length}/{ACHIEVEMENTS.length})
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {ACHIEVEMENTS.map((ach) => {
                  const unlocked = save.unlockedAchievements.includes(ach.id);
                  return (
                    <div
                      key={ach.id}
                      className={`p-2.5 rounded-xl border-2 ${
                        unlocked
                          ? 'border-[#ffd026] bg-[#243978]'
                          : 'border-[#0b1024] bg-[#152045] opacity-65'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 font-arcade text-xs text-white">
                        <span>{ach.icon}</span>
                        <span className="truncate">{ach.title}</span>
                      </div>
                      <p className="text-[11px] text-slate-300 mt-0.5">{ach.description}</p>
                      <div className="text-[10px] font-num text-[#ffd026] mt-1">
                        {unlocked ? '✓ Desbloqueado' : `Recompensa: +${ach.rewardCoins}🪙`}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
