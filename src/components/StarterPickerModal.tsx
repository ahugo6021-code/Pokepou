import React from 'react';
import { Play, Shield, Sparkles, Swords, X, Zap } from 'lucide-react';
import { getPortraitUrl, POKEDEX_MAP, TYPES } from '../game/pokedex';
import { getPokemonLevel } from '../game/progression';
import type { ProgressionData } from '../game/types';

interface StarterPickerModalProps {
  progression: ProgressionData;
  modeName: string;
  onSelectStarter: (slotIdx: number) => void;
  onEditTeam: () => void;
  onClose: () => void;
}

export const StarterPickerModal: React.FC<StarterPickerModalProps> = ({
  progression,
  modeName,
  onSelectStarter,
  onEditTeam,
  onClose,
}) => {
  return (
    <div className="fixed inset-0 z-40 bg-black/70 flex items-center justify-center p-3 sm:p-6">
      <div className="pv-panel pv-sheet max-w-2xl w-full p-4 sm:p-5">
        <div className="flex items-center justify-between gap-3 pb-3 border-b border-white/10">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-widest text-amber-300">
              {modeName}
            </div>
            <h2 className="font-display text-lg font-bold text-slate-50">
              Elige tu Pokémon Inicial (4v4)
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Podrás cambiar entre tus 4 Pokémon durante el combate (teclas 1–4, cooldown de 1m 30s).
            </p>
          </div>
          <button type="button" onClick={onClose} className="pv-icon pv-btn" aria-label="Cerrar">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-2.5 mt-4">
          {progression.teamDexes.map((dex, idx) => {
            const pk = POKEDEX_MAP.get(dex) || POKEDEX_MAP.get(1)!;
            const lv = getPokemonLevel(progression, pk.dex);
            const isShiny = progression.unlockedShinies.includes(pk.dex) && (idx === 0 ? progression.p1Shiny : true);
            const primaryType = TYPES[pk.types[0]] || TYPES.normal;

            return (
              <button
                key={`${dex}_${idx}`}
                type="button"
                onClick={() => onSelectStarter(idx)}
                className="pv-card group relative p-2.5 flex flex-col items-center text-center cursor-pointer transition-all hover:scale-[1.02] hover:border-amber-400/60"
                style={{
                  borderTop: `3px solid ${primaryType.hex}`,
                }}
              >
                <span className="absolute top-2 left-2 px-1.5 py-0.5 rounded bg-black/60 text-[10px] font-bold font-num text-slate-300 border border-white/10">
                  #{idx + 1}
                </span>
                <span className="absolute top-2 right-2 px-1.5 py-0.5 rounded bg-amber-500/20 text-[10px] font-bold font-num text-amber-300">
                  Nv.{lv}
                </span>

                <img
                  src={getPortraitUrl(pk.pad, isShiny)}
                  alt={pk.name}
                  crossOrigin="anonymous"
                  referrerPolicy="no-referrer"
                  className="w-14 h-14 sm:w-16 sm:h-16 mt-4 rounded-xl bg-black/45 border border-white/15 object-cover"
                  style={{ imageRendering: 'pixelated' }}
                />

                <div className="font-display font-bold text-xs text-slate-50 mt-2 truncate w-full">
                  {pk.name}
                  {isShiny ? ' ★' : ''}
                </div>

                <div className="flex items-center justify-center gap-1 flex-wrap mt-1">
                  {pk.types.map((t) => {
                    const ti = TYPES[t] || TYPES.normal;
                    return (
                      <span
                        key={t}
                        className="px-1.5 py-0.5 rounded text-[9px] font-extrabold uppercase text-slate-950"
                        style={{ background: ti.hex }}
                      >
                        {ti.name}
                      </span>
                    );
                  })}
                </div>

                <div className="w-full grid grid-cols-3 gap-0.5 mt-2 text-[9px] font-num text-slate-300 bg-black/35 rounded-lg py-1 px-1">
                  <span className="flex items-center justify-center gap-0.5 text-emerald-300">
                    <Shield className="w-2.5 h-2.5" />
                    {Math.round(pk.stats.hp * (1 + (lv - 1) * 0.045))}
                  </span>
                  <span className="flex items-center justify-center gap-0.5 text-amber-300">
                    <Swords className="w-2.5 h-2.5" />
                    {Math.round(pk.stats.power * (1 + (lv - 1) * 0.035) * 100)}
                  </span>
                  <span className="flex items-center justify-center gap-0.5 text-sky-300">
                    <Zap className="w-2.5 h-2.5" />
                    {pk.stats.speed}
                  </span>
                </div>

                <div className="mt-2.5 w-full pv-play-btn py-1.5 rounded-lg flex items-center justify-center gap-1 text-[10px] font-bold text-white whitespace-nowrap">
                  <Play className="w-3 h-3 fill-white shrink-0" />
                  <span>SALIR</span>
                </div>
              </button>
            );
          })}
        </div>

        <div className="mt-3 pt-2.5 border-t border-white/10 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
            <Sparkles className="w-3.5 h-3.5 text-amber-300 shrink-0" />
            <span>¿Quieres ajustar tu equipo de 4?</span>
          </div>
          <button
            type="button"
            onClick={onEditTeam}
            className="pv-btn px-3 py-1.5 text-xs font-semibold text-amber-200 cursor-pointer whitespace-nowrap"
          >
            Editar Equipo (4)
          </button>
        </div>
      </div>
    </div>
  );
};
