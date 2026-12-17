import React, { useEffect, useRef, useState } from 'react';
import { HeartPulse } from 'lucide-react';
import { playSfx } from '../../pokemate/sound';
import type { PetSave, PetStats } from '../../pet/types';

interface PixelStatsDropdownProps {
  save: PetSave;
  isDarkSurface: boolean;
  onQuickHeal: () => void;
}

type StatKey = keyof PetStats;

const STAT_DEFS: Array<{
  key: StatKey;
  label: string;
  barColor: string;
  hiColor: string;
}> = [
  { key: 'hunger', label: 'Hambre', barColor: '#ea8c42', hiColor: '#f8ba7a' },
  { key: 'thirst', label: 'Bebida', barColor: '#489fe8', hiColor: '#8ad0ff' },
  { key: 'energy', label: 'Energía', barColor: '#8d6ee6', hiColor: '#bca6ff' },
  { key: 'hygiene', label: 'Higiene', barColor: '#37bfb5', hiColor: '#82ede4' },
  { key: 'love', label: 'Amor', barColor: '#e85d88', hiColor: '#ff9cb9' },
  { key: 'mood', label: 'Ánimo', barColor: '#dfb045', hiColor: '#fae084' },
];

const LOW_WARNING_TEXT: Record<StatKey, string> = {
  hunger: 'Hambre baja',
  thirst: 'Tiene sed',
  energy: 'Tiene sueño',
  hygiene: 'Necesita baño',
  love: 'Quiere mimos',
  mood: 'Ánimo bajo',
};

const StatPixelIcon: React.FC<{ statKey: StatKey; size?: number }> = ({ statKey, size = 16 }) => {
  switch (statKey) {
    case 'hunger':
      // Crisp 16-bit red berry/apple
      return (
        <svg viewBox="0 0 12 12" width={size} height={size} className="pixelated shrink-0" aria-hidden="true">
          <rect x="5" y="1" width="2" height="2" fill="#5c3a1e" />
          <rect x="7" y="1" width="2" height="2" fill="#4aa846" />
          <rect x="3" y="3" width="6" height="2" fill="#d94238" />
          <rect x="2" y="5" width="8" height="4" fill="#ef5347" />
          <rect x="3" y="4" width="2" height="2" fill="#ffa199" />
          <rect x="3" y="9" width="6" height="2" fill="#b82c24" />
        </svg>
      );
    case 'thirst':
      // Crisp 16-bit water droplet
      return (
        <svg viewBox="0 0 12 12" width={size} height={size} className="pixelated shrink-0" aria-hidden="true">
          <rect x="5" y="1" width="2" height="2" fill="#3b82c4" />
          <rect x="4" y="3" width="4" height="2" fill="#5ab2f2" />
          <rect x="3" y="5" width="6" height="4" fill="#4499e0" />
          <rect x="4" y="5" width="2" height="2" fill="#b3e3ff" />
          <rect x="4" y="9" width="4" height="2" fill="#2c6fad" />
        </svg>
      );
    case 'energy':
      // Crisp 16-bit lightning bolt
      return (
        <svg viewBox="0 0 12 12" width={size} height={size} className="pixelated shrink-0" aria-hidden="true">
          <rect x="6" y="1" width="3" height="2" fill="#d99a1e" />
          <rect x="4" y="3" width="4" height="2" fill="#f5c942" />
          <rect x="3" y="5" width="6" height="2" fill="#ffe678" />
          <rect x="5" y="7" width="4" height="2" fill="#f5c942" />
          <rect x="4" y="9" width="2" height="2" fill="#d99a1e" />
        </svg>
      );
    case 'hygiene':
      // Crisp 16-bit soap bubble + sparkle
      return (
        <svg viewBox="0 0 12 12" width={size} height={size} className="pixelated shrink-0" aria-hidden="true">
          <rect x="3" y="2" width="6" height="1" fill="#269991" />
          <rect x="2" y="3" width="8" height="6" fill="#6ae0d6" />
          <rect x="3" y="9" width="6" height="1" fill="#269991" />
          <rect x="3" y="4" width="2" height="2" fill="#e6fffd" />
          <rect x="9" y="1" width="2" height="2" fill="#fde047" />
        </svg>
      );
    case 'love':
      // Crisp 16-bit pixel heart
      return (
        <svg viewBox="0 0 12 12" width={size} height={size} className="pixelated shrink-0" aria-hidden="true">
          <rect x="2" y="2" width="3" height="2" fill="#e64576" />
          <rect x="7" y="2" width="3" height="2" fill="#e64576" />
          <rect x="1" y="4" width="10" height="3" fill="#f25e8b" />
          <rect x="2" y="4" width="2" height="1" fill="#ffb8cf" />
          <rect x="2" y="7" width="8" height="2" fill="#d93465" />
          <rect x="4" y="9" width="4" height="2" fill="#b3244f" />
        </svg>
      );
    case 'mood':
      // Crisp 16-bit happy star
      return (
        <svg viewBox="0 0 12 12" width={size} height={size} className="pixelated shrink-0" aria-hidden="true">
          <rect x="5" y="1" width="2" height="2" fill="#d99a1e" />
          <rect x="2" y="3" width="8" height="2" fill="#f7c844" />
          <rect x="1" y="5" width="10" height="2" fill="#ffe170" />
          <rect x="3" y="7" width="6" height="2" fill="#f7c844" />
          <rect x="2" y="9" width="3" height="2" fill="#d99a1e" />
          <rect x="7" y="9" width="3" height="2" fill="#d99a1e" />
        </svg>
      );
  }
};

export const PixelStatsDropdown: React.FC<PixelStatsDropdownProps> = ({
  save,
  isDarkSurface,
  onQuickHeal,
}) => {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    window.addEventListener('pointerdown', onPointerDown);
    return () => window.removeEventListener('pointerdown', onPointerDown);
  }, [open]);

  const lowest = STAT_DEFS.reduce(
    (min, cur) => {
      const val = Math.round(save.stats[cur.key]);
      return val < min.val ? { key: cur.key, val } : min;
    },
    { key: 'hunger' as StatKey, val: Math.round(save.stats.hunger) }
  );

  const avg = Math.round(
    STAT_DEFS.reduce((acc, s) => acc + save.stats[s.key], 0) / STAT_DEFS.length
  );

  const hasLowAlert = lowest.val < 26;

  return (
    <div
      ref={rootRef}
      className={`relative border-t-2 transition-colors duration-500 ${
        isDarkSurface
          ? 'bg-[#191f40] border-[#2d3563]'
          : 'bg-[#efe2c4] border-[#cbb285]'
      }`}
    >
      <div className="max-w-2xl mx-auto px-2.5 py-1.5 space-y-1">
        {save.isSick && (
          <div className="flex items-center justify-between gap-2 px-2.5 py-1 bg-[#fee2e2] border-2 border-[#b91c1c] text-[#8f1d1d] text-[11px] font-pixel font-bold shadow-[inset_0_1px_0_#ffffff]">
            <span className="inline-flex items-center gap-1.5 min-w-0 truncate">
              <HeartPulse className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{save.nickname} está enfermo y necesita medicina</span>
            </span>
            <button
              type="button"
              onClick={onQuickHeal}
              className="px-2.5 py-0.5 bg-[#dc2626] hover:bg-[#b91c1c] text-white border border-[#7f1d1d] text-[10px] font-pixel font-bold cursor-pointer shrink-0"
            >
              Curar
            </button>
          </div>
        )}

        {/* Compact Single-Row Pixel Toggle Bar */}
        <button
          type="button"
          onClick={() => {
            playSfx('tap');
            setOpen((v) => !v);
          }}
          aria-expanded={open}
          aria-label={open ? 'Ocultar estado del Pokémon' : 'Ver estado del Pokémon'}
          className={`w-full min-h-[38px] px-2.5 py-1 flex items-center justify-between gap-2 cursor-pointer transition-colors ${
            isDarkSurface
              ? 'bg-[#232a54] hover:bg-[#2a3363] border-2 border-[#434f8c] text-[#edf2ff] shadow-[inset_0_2px_0_rgba(255,255,255,0.08),0_2px_0_#10142c]'
              : 'bg-[#fbf4e3] hover:bg-[#fffaf0] border-2 border-[#8c6e46] text-[#352c22] shadow-[inset_0_2px_0_#ffffff,0_2px_0_#b5986b]'
          }`}
        >
          {/* Left: Pixel Emblem + Summary */}
          <div className="flex items-center gap-2 min-w-0">
            <StatPixelIcon statKey={hasLowAlert ? lowest.key : 'love'} size={15} />
            <span className="font-pixel text-xs font-bold leading-none shrink-0">
              Estado
            </span>
            <span
              className={`text-[11px] font-pixel leading-none truncate ${
                hasLowAlert
                  ? isDarkSurface
                    ? 'text-[#fca5a5]'
                    : 'text-[#b91c1c]'
                  : isDarkSurface
                  ? 'text-[#b8c4f0]'
                  : 'text-[#6c5b49]'
              }`}
            >
              · {hasLowAlert ? `${LOW_WARNING_TEXT[lowest.key]} (${lowest.val}%)` : `${avg}% bienestar`}
            </span>
          </div>

          {/* Right: 6 Micro Pixel Gauge Pillars + Pixel Arrow */}
          <div className="flex items-center gap-2 shrink-0">
            <div
              aria-hidden="true"
              className={`flex items-end gap-[3px] px-1.5 py-1 border ${
                isDarkSurface
                  ? 'bg-[#151a36] border-[#353f75]'
                  : 'bg-[#e6d6b5] border-[#bfa67b]'
              }`}
            >
              {STAT_DEFS.map((st) => {
                const v = Math.round(save.stats[st.key]);
                const low = v < 26;
                return (
                  <div
                    key={st.key}
                    className="w-[7px] h-[14px] bg-[#2f2b3d] border border-[#1d1926] flex flex-col justify-end overflow-hidden"
                  >
                    <div
                      style={{
                        height: `${Math.max(15, v)}%`,
                        backgroundColor: low ? '#ef4444' : st.barColor,
                      }}
                    />
                  </div>
                );
              })}
            </div>

            <span
              className={`px-2 py-1 border text-[10px] font-pixel font-bold leading-none inline-flex items-center gap-1 ${
                isDarkSurface
                  ? 'bg-[#343e78] border-[#5b69b5] text-[#fde68a]'
                  : 'bg-[#f4c454] border-[#9c6b17] text-[#3d2506] shadow-[inset_0_1px_0_#fff3c4]'
              }`}
            >
              <span>{open ? 'Ocultar' : 'Stats'}</span>
              <svg
                viewBox="0 0 8 5"
                width={8}
                height={5}
                className={`pixelated transition-transform ${open ? 'rotate-180' : ''}`}
                aria-hidden="true"
              >
                <rect x="0" y="0" width="8" height="1" fill="currentColor" />
                <rect x="1" y="1" width="6" height="1" fill="currentColor" />
                <rect x="2" y="2" width="4" height="1" fill="currentColor" />
                <rect x="3" y="3" width="2" height="1" fill="currentColor" />
              </svg>
            </span>
          </div>
        </button>
      </div>

      {/* Collapsible 16-bit Pixel RPG Dropdown Panel (overlays cleanly without jumping layout) */}
      {open && (
        <div className="absolute left-0 right-0 top-full z-30 px-2.5 pt-1">
          <div
            className={`max-w-2xl mx-auto p-2.5 sm:p-3 border-[3px] relative ${
              isDarkSurface
                ? 'bg-[#1a2042] border-[#5463b0] text-[#f1f5f9] shadow-[inset_0_2px_0_rgba(255,255,255,0.08),0_10px_24px_rgba(8,11,28,0.65)]'
                : 'bg-[#fbf1d8] border-[#4f3c26] text-[#352c22] shadow-[inset_0_2px_0_#fffdf5,0_10px_24px_rgba(37,29,18,0.34)]'
            }`}
          >
            {/* 4 Corner Pixel Rivets */}
            <span aria-hidden="true" className="absolute top-1 left-1 w-1.5 h-1.5 bg-[#c59b45]" />
            <span aria-hidden="true" className="absolute top-1 right-1 w-1.5 h-1.5 bg-[#c59b45]" />
            <span aria-hidden="true" className="absolute bottom-1 left-1 w-1.5 h-1.5 bg-[#c59b45]" />
            <span aria-hidden="true" className="absolute bottom-1 right-1 w-1.5 h-1.5 bg-[#c59b45]" />

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {STAT_DEFS.map(({ key, label, barColor, hiColor }) => {
                const val = Math.round(save.stats[key]);
                const low = val < 26;
                const full = val >= 98;
                return (
                  <div
                    key={key}
                    className={`p-2 border-2 flex flex-col gap-1.5 ${
                      isDarkSurface
                        ? 'bg-[#252d5c] border-[#3d4885]'
                        : 'bg-[#f4e5c3] border-[#bfa476] shadow-[inset_0_1px_0_#fff9eb]'
                    } ${low ? 'ring-2 ring-[#ef4444]/80' : ''}`}
                  >
                    <div className="flex items-center justify-between gap-1.5 min-w-0">
                      <span className="inline-flex items-center gap-1.5 min-w-0">
                        <StatPixelIcon statKey={key} size={15} />
                        <span className="font-pixel text-[11px] font-bold leading-none truncate">
                          {label}
                        </span>
                      </span>
                      <span
                        className={`text-[11px] font-num font-bold leading-none shrink-0 ${
                          low
                            ? 'text-[#dc2626]'
                            : full
                            ? isDarkSurface
                              ? 'text-[#86efac]'
                              : 'text-[#15803d]'
                            : isDarkSurface
                            ? 'text-[#cbd5e1]'
                            : 'text-[#4d3e2e]'
                        }`}
                      >
                        {full ? 'MÁX' : `${val}%`}
                      </span>
                    </div>

                    {/* Crisp 16-bit Pixel Segmented Meter */}
                    <div
                      className={`relative h-3 w-full border-2 overflow-hidden p-[1px] ${
                        isDarkSurface
                          ? 'bg-[#121630] border-[#101326]'
                          : 'bg-[#3d3545] border-[#2e241b]'
                      }`}
                    >
                      <div
                        className="h-full transition-all duration-300 relative"
                        style={{
                          width: `${Math.max(4, val)}%`,
                          backgroundColor: low ? '#ef4444' : barColor,
                        }}
                      >
                        <div
                          className="h-[2px] w-full"
                          style={{ backgroundColor: low ? '#fca5a5' : hiColor }}
                        />
                      </div>
                      {/* Pixel block tick dividers */}
                      <div
                        aria-hidden="true"
                        className="absolute inset-0 pointer-events-none"
                        style={{
                          backgroundImage:
                            'repeating-linear-gradient(to right, transparent 0, transparent calc(20% - 1px), rgba(20,16,28,0.45) calc(20% - 1px), rgba(20,16,28,0.45) 20%)',
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
