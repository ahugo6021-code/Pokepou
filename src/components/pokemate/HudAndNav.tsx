import React from 'react';
import { Volume2, VolumeX, RefreshCw } from 'lucide-react';
import { getLifeStage, xpNeededForLevel } from '../../pokemate/catalog';
import { getPixelSpriteUrl } from '../../pokemate/spriteLoader';
import { getEffectiveTimeOfDay } from '../../pokemate/state';
import type { NavTab, PokemateSave } from '../../pokemate/types';

interface TopHudProps {
  save: PokemateSave;
  onOpenSelector: () => void;
  onToggleSound: () => void;
}

const NEED_BARS: Array<{
  key: keyof PokemateSave['needs'];
  label: string;
  emoji: string;
  color: string;
}> = [
  { key: 'hunger', label: 'Comida', emoji: '🍎', color: '#ffa726' },
  { key: 'thirst', label: 'Bebida', emoji: '💧', color: '#38bdf8' },
  { key: 'hygiene', label: 'Higiene', emoji: '🫧', color: '#52e06b' },
  { key: 'energy', label: 'Energía', emoji: '⚡', color: '#818cf8' },
  { key: 'happiness', label: 'Ánimo', emoji: '💖', color: '#f472b6' },
  { key: 'health', label: 'Salud', emoji: '❤️', color: '#ef4444' },
];

export const TopHud: React.FC<TopHudProps> = ({ save, onOpenSelector, onToggleSound }) => {
  const stage = getLifeStage(save.pet.level);
  const xpMax = xpNeededForLevel(save.pet.level);
  const tod = getEffectiveTimeOfDay(save.settings.timeMode);
  const weatherIcon =
    save.settings.weather === 'lluvia'
      ? '🌧️'
      : save.settings.weather === 'nieve'
      ? '❄️'
      : save.settings.weather === 'brisa'
      ? '🍃'
      : tod === 'noche'
      ? '🌙'
      : '☀️';

  return (
    <header className="shrink-0 bg-[#141f42] border-b-[3px] border-[#0b1024] px-2.5 py-2 shadow-[0_4px_0_#0b1024]">
      <div className="max-w-6xl mx-auto flex flex-col gap-2">
        {/* Top Row: Portrait + Level/XP + Coins + Weather + Switch + Sound */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={onOpenSelector}
              className="relative w-11 h-11 rounded-xl border-[2.5px] border-[#ffd026] bg-[#0e1736] flex items-center justify-center shrink-0 cursor-pointer hover:scale-105 transition-transform"
              title="Cambiar de Pokémon"
            >
              <img
                src={getPixelSpriteUrl(save.pet.dex, save.pet.shiny)}
                alt={save.pet.nickname}
                referrerPolicy="no-referrer"
                className="w-10 h-10 object-contain"
                style={{ imageRendering: 'pixelated' }}
              />
            </button>

            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="font-arcade text-sm sm:text-base text-white truncate">
                  {save.pet.nickname}
                </span>
                <span className="px-1.5 py-0.5 rounded bg-[#ffd026] text-[#0b1024] font-arcade text-[10px] sm:text-xs shrink-0">
                  Nv.{save.pet.level}
                </span>
                <span className="hidden md:inline text-[11px] text-sky-300 truncate">
                  {stage.badge} {stage.name}
                </span>
              </div>
              <div className="flex items-center gap-1.5 mt-0.5">
                <div className="w-24 sm:w-32 h-2 rounded bg-[#0b1024] overflow-hidden border border-[#2c3f7a]">
                  <div
                    className="h-full bg-[#52e06b]"
                    style={{ width: `${Math.min(100, (save.pet.xp / xpMax) * 100)}%` }}
                  />
                </div>
                <span className="text-[10px] font-num text-slate-300">
                  {save.pet.xp}/{xpMax}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <div className="px-2.5 py-1 rounded-xl border-2 border-[#0b1024] bg-[#1e2f66] font-num font-bold text-xs sm:text-sm text-[#ffd026] shadow-[0_2px_0_#0b1024]">
              🪙 {save.coins}
            </div>
            <div
              className="hidden sm:flex items-center gap-1 px-2 py-1 rounded-xl border-2 border-[#0b1024] bg-[#1e2f66] text-xs text-slate-200"
              title="Hora y clima del mundo"
            >
              <span>{weatherIcon}</span>
              <span className="capitalize">{tod}</span>
            </div>
            <button
              type="button"
              onClick={onOpenSelector}
              className="px-2 py-1.5 rounded-xl border-2 border-[#0b1024] bg-[#243870] hover:bg-[#314a91] text-white font-arcade text-xs inline-flex items-center gap-1 cursor-pointer"
              title="Elegir entre los 1025 Pokémon"
            >
              <RefreshCw className="w-3.5 h-3.5 text-[#ffd026]" />
              <span className="hidden sm:inline">Pokémon</span>
            </button>
            <button
              type="button"
              onClick={onToggleSound}
              className="p-1.5 rounded-xl border-2 border-[#0b1024] bg-[#243870] hover:bg-[#314a91] text-[#ffd026] cursor-pointer"
              title="Sonido"
            >
              {save.settings.soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4 text-slate-400" />}
            </button>
          </div>
        </div>

        {/* Vital Needs Bar Row (6 crisp gauges + Poop badge) */}
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
          {NEED_BARS.map((n) => {
            const val = Math.round(save.needs[n.key]);
            const low = val < 30;
            return (
              <div
                key={n.key}
                className={`px-2 py-1 rounded-lg border-2 ${
                  low ? 'border-[#ef4444] bg-[#36172a]' : 'border-[#0b1024] bg-[#0e1736]'
                }`}
              >
                <div className="flex items-center justify-between text-[10px] leading-none mb-1">
                  <span className="truncate font-semibold text-slate-200">
                    {n.emoji} {n.label}
                  </span>
                  <span className={`font-num font-bold ${low ? 'text-rose-300' : 'text-white'}`}>
                    {val}%
                  </span>
                </div>
                <div className="h-1.5 rounded bg-[#1b2957] overflow-hidden">
                  <div
                    className="h-full transition-all duration-300"
                    style={{ width: `${val}%`, backgroundColor: low ? '#ef4444' : n.color }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </header>
  );
};

interface BottomNavProps {
  activeTab: NavTab;
  poopCount: number;
  unclaimedMissions: number;
  onSelectTab: (tab: NavTab) => void;
}

const NAV_ITEMS: Array<{ id: NavTab; label: string; emoji: string }> = [
  { id: 'casa', label: 'Casa', emoji: '🏠' },
  { id: 'chat', label: 'Chat IA', emoji: '💬' },
  { id: 'alimentar', label: 'Alimentar', emoji: '🍎' },
  { id: 'cuidar', label: 'Cuidar', emoji: '🛁' },
  { id: 'minijuegos', label: 'Minijuegos', emoji: '🕹️' },
  { id: 'armario', label: 'Armario', emoji: '👒' },
  { id: 'personalizar', label: 'Personalizar', emoji: '🎨' },
  { id: 'progreso', label: 'Progreso', emoji: '⭐' },
];

export const BottomNav: React.FC<BottomNavProps> = ({
  activeTab,
  poopCount,
  unclaimedMissions,
  onSelectTab,
}) => {
  return (
    <nav className="shrink-0 bg-[#141f42] border-t-[3px] border-[#0b1024] px-1.5 py-1.5">
      <div className="max-w-6xl mx-auto grid grid-cols-4 sm:grid-cols-8 gap-1">
        {NAV_ITEMS.map((item) => {
          const active = activeTab === item.id;
          const badge =
            item.id === 'cuidar' && poopCount > 0
              ? `💩${poopCount}`
              : item.id === 'progreso' && unclaimedMissions > 0
              ? `${unclaimedMissions}`
              : null;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className={`relative flex flex-col items-center justify-center py-1.5 px-1 rounded-xl border-2 border-[#0b1024] transition-transform active:translate-y-0.5 cursor-pointer ${
                active
                  ? 'bg-[#ffd026] text-[#0b1024] shadow-[0_3px_0_#9a6f00]'
                  : 'bg-[#1c2a59] text-slate-200 hover:bg-[#263975] shadow-[0_3px_0_#0b1024]'
              }`}
            >
              <span className="text-base sm:text-lg leading-none">{item.emoji}</span>
              <span className="font-arcade text-[10px] sm:text-[11px] mt-0.5 truncate max-w-full">
                {item.label}
              </span>
              {badge && (
                <span className="absolute -top-1.5 -right-1 px-1 rounded bg-[#ef4444] text-white text-[9px] font-bold border border-[#0b1024]">
                  {badge}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
};
