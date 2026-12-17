import React, { useEffect, useRef, useState } from 'react';
import { Check, Info, Lock, X } from 'lucide-react';
import { GAME_MODES } from '../game/engine';
import { getPortraitUrl, POKEDEX_MAP, TYPES } from '../game/pokedex';
import { isShinyUnlocked } from '../game/progression';
import type { AiDifficulty, MoveDef, ProgressionData } from '../game/types';
import { SkinTokenIcon } from './GachaBallArt';
import { GameModeIcon } from './GameModeIcon';

export const SkinsModal: React.FC<{
  progression: ProgressionData;
  onSetShiny: (shiny: boolean) => void;
  onUnlockShiny: (dex: number) => { success: boolean; reason?: string };
  onClose: () => void;
}> = ({ progression, onSetShiny, onUnlockShiny, onClose }) => {
  const [feedback, setFeedback] = useState<string | null>(null);
  const pk = POKEDEX_MAP.get(progression.p1Dex) || POKEDEX_MAP.get(251)!;
  const shinyOwned = isShinyUnlocked(progression, pk.dex);

  const handleShinyClick = () => {
    setFeedback(null);
    if (shinyOwned) {
      onSetShiny(true);
      return;
    }
    const res = onUnlockShiny(pk.dex);
    if (!res.success) {
      setFeedback(res.reason || 'Estrellas insuficientes.');
    }
  };

  return (
    <div className="pv-panel pv-sheet max-w-sm w-full">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-display text-base font-bold text-slate-50">Skins · {pk.name}</h2>
          <div className="flex items-center gap-1.5 text-xs text-fuchsia-300 font-semibold mt-0.5 font-num">
            <SkinTokenIcon className="w-3.5 h-3.5" />
            <span>{progression.skinTokens} Estrellas</span>
          </div>
        </div>
        <button type="button" onClick={onClose} className="pv-icon pv-btn" aria-label="Cerrar">
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="grid grid-cols-2 gap-2.5 mt-4">
        <button
          type="button"
          onClick={() => {
            setFeedback(null);
            onSetShiny(false);
          }}
          className={`pv-card p-3 flex flex-col items-center text-center cursor-pointer ${
            !progression.p1Shiny ? 'pv-active' : ''
          }`}
        >
          <img
            src={getPortraitUrl(pk.pad, false)}
            alt="Normal"
            crossOrigin="anonymous"
            referrerPolicy="no-referrer"
            className="w-14 h-14 rounded-xl bg-black/40 object-cover mb-2"
            style={{ imageRendering: 'pixelated' }}
          />
          <div className="font-semibold text-xs text-slate-100">Normal</div>
          <div className="text-[11px] text-emerald-300 mt-0.5">Desbloqueado</div>
        </button>

        <button
          type="button"
          onClick={handleShinyClick}
          className={`pv-card relative p-3 flex flex-col items-center text-center cursor-pointer ${
            progression.p1Shiny && shinyOwned ? 'pv-active' : ''
          }`}
        >
          {!shinyOwned && (
            <span className="absolute top-2 right-2 w-5 h-5 rounded-full bg-slate-900 border border-white/20 flex items-center justify-center">
              <Lock className="w-3 h-3 text-fuchsia-300" />
            </span>
          )}
          <img
            src={getPortraitUrl(pk.pad, true)}
            alt="Shiny"
            crossOrigin="anonymous"
            referrerPolicy="no-referrer"
            className={`w-14 h-14 rounded-xl bg-black/40 object-cover mb-2 ${
              !shinyOwned ? 'opacity-75' : ''
            }`}
            style={{ imageRendering: 'pixelated' }}
          />
          <div className="font-semibold text-xs text-slate-100">Shiny ★</div>
          {shinyOwned ? (
            <div className="text-[11px] text-emerald-300 mt-0.5">Desbloqueado</div>
          ) : (
            <div className="flex items-center gap-1 text-[11px] font-bold text-fuchsia-300 font-num mt-0.5">
              <SkinTokenIcon className="w-3 h-3" />
              <span>Comprar ({pk.shinyTokenPrice})</span>
            </div>
          )}
        </button>
      </div>

      {feedback && (
        <div className="mt-3 text-xs text-center text-rose-300 font-medium">{feedback}</div>
      )}
    </div>
  );
};

export const MovesModal: React.FC<{
  progression: ProgressionData;
  onSetLoadout: (dex: number, loadout: number[]) => void;
  onClose: () => void;
}> = ({ progression, onSetLoadout, onClose }) => {
  const [selectedDex, setSelectedDex] = useState<number>(progression.p1Dex);
  const [editingSlot, setEditingSlot] = useState(0);
  const [inspectedMove, setInspectedMove] = useState<MoveDef | null>(null);

  const holdTimerRef = useRef<number | null>(null);
  const holdOriginRef = useRef<{ x: number; y: number } | null>(null);
  const didHoldRef = useRef(false);

  const clearHoldTimer = () => {
    if (holdTimerRef.current !== null) {
      window.clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    holdOriginRef.current = null;
  };

  useEffect(() => {
    const endInspect = () => {
      clearHoldTimer();
      setInspectedMove(null);
    };
    window.addEventListener('pointerup', endInspect);
    window.addEventListener('pointercancel', endInspect);
    return () => {
      clearHoldTimer();
      window.removeEventListener('pointerup', endInspect);
      window.removeEventListener('pointercancel', endInspect);
    };
  }, []);

  const pk = POKEDEX_MAP.get(selectedDex) || POKEDEX_MAP.get(progression.p1Dex) || POKEDEX_MAP.get(1)!;
  const isSelectedShiny =
    pk.dex === progression.p1Dex ? progression.p1Shiny : progression.unlockedShinies.includes(pk.dex);
  const rawLoadout = progression.customLoadouts[pk.dex] || [0, 1, 2, 3];
  const loadout = [0, 1, 2, 3].map((slotIdx) => {
    const idx = rawLoadout[slotIdx];
    return typeof idx === 'number' && idx >= 0 && idx < pk.movePool.length
      ? idx
      : Math.min(slotIdx, Math.max(0, pk.movePool.length - 1));
  });

  const keyNames = ['Q', 'E', 'R', 'F'];
  const aimLabels: Record<string, string> = {
    line: 'Proyectil',
    fan: 'Abanico',
    melee: 'Contacto',
    zone: 'Área',
    beam: 'Rayo',
    wave: 'Onda',
  };

  const assignPoolMove = (poolIdx: number) => {
    const cur = [...loadout];
    const existing = cur.indexOf(poolIdx);
    if (existing !== -1 && existing !== editingSlot) {
      const prev = cur[editingSlot];
      cur[editingSlot] = poolIdx;
      cur[existing] = prev;
    } else {
      cur[editingSlot] = poolIdx;
    }
    onSetLoadout(pk.dex, cur);
  };

  const startHoldInspect = (mv: MoveDef, e: React.PointerEvent) => {
    clearHoldTimer();
    didHoldRef.current = false;
    holdOriginRef.current = { x: e.clientX, y: e.clientY };
    holdTimerRef.current = window.setTimeout(() => {
      didHoldRef.current = true;
      setInspectedMove(mv);
    }, 260);
  };

  const moveHoldInspect = (e: React.PointerEvent) => {
    const origin = holdOriginRef.current;
    if (!origin) return;
    if (Math.hypot(e.clientX - origin.x, e.clientY - origin.y) > 12) {
      clearHoldTimer();
    }
  };

  const endHoldInspect = () => {
    clearHoldTimer();
    setInspectedMove(null);
  };

  const inspectedType = inspectedMove ? TYPES[inspectedMove.type] || TYPES.normal : null;

  return (
    <div className="pv-panel pv-sheet relative max-w-lg w-full max-h-[86vh] flex flex-col select-none">
      {/* Clean Header */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <img
            src={getPortraitUrl(pk.pad, isSelectedShiny)}
            alt={pk.name}
            crossOrigin="anonymous"
            referrerPolicy="no-referrer"
            className="w-10 h-10 rounded-xl bg-black/45 border border-white/15 object-cover shrink-0"
            style={{ imageRendering: 'pixelated' }}
          />
          <div className="min-w-0">
            <h2 className="font-display text-base font-bold text-slate-50 truncate">
              {pk.name}
            </h2>
            <div className="text-[11px] text-slate-400 truncate">
              {pk.types.map((t) => (TYPES[t] || TYPES.normal).name).join(' · ')}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {/* Quick 4-Pokemon Squad Switcher */}
          <div className="flex items-center gap-1">
            {progression.teamDexes.map((dex, sIdx) => {
              const sp = POKEDEX_MAP.get(dex) || POKEDEX_MAP.get(1)!;
              const isCur = sp.dex === pk.dex;
              return (
                <button
                  key={`${dex}_${sIdx}`}
                  type="button"
                  onClick={() => {
                    setSelectedDex(sp.dex);
                    setEditingSlot(0);
                    setInspectedMove(null);
                  }}
                  title={sp.name}
                  className={`w-7 h-7 rounded-lg overflow-hidden border transition-all cursor-pointer ${
                    isCur
                      ? 'border-amber-300 ring-1 ring-amber-300/60 scale-105'
                      : 'border-white/15 opacity-60 hover:opacity-100'
                  }`}
                >
                  <img
                    src={getPortraitUrl(sp.pad, false)}
                    alt={sp.name}
                    crossOrigin="anonymous"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover bg-black/40"
                    style={{ imageRendering: 'pixelated' }}
                  />
                </button>
              );
            })}
          </div>
          <button type="button" onClick={onClose} className="pv-icon pv-btn ml-1" aria-label="Cerrar">
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Minimal 4-Slot Equipped Bar */}
      <div className="grid grid-cols-4 gap-1.5 mt-3.5">
        {loadout.map((poolIdx, slotIdx) => {
          const mv = pk.movePool[poolIdx] || pk.movePool[0];
          const ti = TYPES[mv.type] || TYPES.normal;
          const active = editingSlot === slotIdx;
          return (
            <button
              key={slotIdx}
              type="button"
              onContextMenu={(e) => e.preventDefault()}
              onPointerDown={(e) => startHoldInspect(mv, e)}
              onPointerMove={moveHoldInspect}
              onPointerUp={endHoldInspect}
              onPointerCancel={endHoldInspect}
              onClick={() => {
                if (didHoldRef.current) {
                  didHoldRef.current = false;
                  return;
                }
                setEditingSlot(slotIdx);
              }}
              className={`rounded-xl px-2.5 py-2 text-left cursor-pointer min-w-0 transition-all border ${
                active
                  ? 'bg-white/12 border-amber-300/80 shadow-[0_0_12px_rgba(251,191,36,0.18)]'
                  : 'bg-slate-950/55 border-white/10 hover:border-white/25'
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span
                  className={`font-num text-[10px] font-extrabold ${
                    active ? 'text-amber-300' : 'text-slate-400'
                  }`}
                >
                  {keyNames[slotIdx]}
                </span>
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{ backgroundColor: ti.hex }}
                />
              </div>
              <div className="font-semibold text-xs text-slate-100 truncate mt-1">
                {mv.name}
              </div>
            </button>
          );
        })}
      </div>

      {/* Subtle Helper Line */}
      <div className="flex items-center justify-between gap-2 text-[11px] text-slate-400 mt-3.5 mb-2">
        <span>
          Ranura <strong className="text-amber-300 font-num">{keyNames[editingSlot]}</strong>
        </span>
        <span className="flex items-center gap-1 text-slate-400">
          <Info className="w-3 h-3 shrink-0" />
          Mantén pulsado un ataque para ver qué hace
        </span>
      </div>

      {/* Clean, Uncluttered Available Moves Grid (Max 8) */}
      <div
        className="grid grid-cols-2 gap-2 overflow-y-auto pr-0.5 pb-1"
        style={{ touchAction: 'pan-y' }}
      >
        {pk.movePool.slice(0, 8).map((mv, idx) => {
          const ti = TYPES[mv.type] || TYPES.normal;
          const eqSlot = loadout.indexOf(idx);
          const isEq = eqSlot !== -1;
          const isTargetEq = eqSlot === editingSlot;
          return (
            <button
              key={`${mv.name}_${idx}`}
              type="button"
              onContextMenu={(e) => e.preventDefault()}
              onPointerDown={(e) => startHoldInspect(mv, e)}
              onPointerMove={moveHoldInspect}
              onPointerUp={endHoldInspect}
              onPointerCancel={endHoldInspect}
              onClick={() => {
                if (didHoldRef.current) {
                  didHoldRef.current = false;
                  return;
                }
                assignPoolMove(idx);
              }}
              className={`rounded-xl px-3 py-2.5 text-left cursor-pointer transition-all border flex items-center justify-between gap-2 min-w-0 ${
                isTargetEq
                  ? 'bg-white/14 border-amber-300/75'
                  : isEq
                  ? 'bg-white/8 border-white/25'
                  : 'bg-slate-950/50 border-white/10 hover:bg-white/8 hover:border-white/20'
              }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: ti.hex }}
                />
                <div className="min-w-0">
                  <div className="font-semibold text-xs text-slate-100 truncate leading-tight">
                    {mv.name}
                  </div>
                  <div className="text-[10px] text-slate-400 truncate mt-0.5">
                    {ti.name}
                    {mv.isUlt ? ' · Definitivo' : ''}
                  </div>
                </div>
              </div>

              {isEq && (
                <span
                  className={`font-num text-[10px] font-extrabold px-1.5 py-0.5 rounded shrink-0 ${
                    isTargetEq
                      ? 'bg-amber-300 text-slate-950'
                      : 'bg-white/12 text-slate-200'
                  }`}
                >
                  {keyNames[eqSlot]}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Press-and-Hold Move Inspector Overlay */}
      {inspectedMove && inspectedType && (
        <div className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-[2px] rounded-2xl">
          <div
            className="w-full max-w-sm rounded-2xl bg-slate-900/95 border border-white/20 p-4 shadow-2xl space-y-3"
            style={{ boxShadow: `0 16px 40px rgba(0,0,0,0.6), 0 0 0 1px ${inspectedType.hex}55` }}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: inspectedType.hex }}
                  />
                  <h3 className="font-display text-sm font-bold text-slate-50 truncate">
                    {inspectedMove.name}
                  </h3>
                </div>
                <div className="text-[11px] text-slate-400 mt-0.5">
                  {inspectedType.name} · {aimLabels[inspectedMove.aimType] || inspectedMove.aimType}
                  {inspectedMove.isUlt ? ' · Definitivo' : ''}
                </div>
              </div>
              <span className="text-[11px] font-semibold text-amber-300 text-right shrink-0">
                {inspectedMove.effectLabel}
              </span>
            </div>

            <p className="text-xs text-slate-200 leading-relaxed">
              {inspectedMove.desc}
            </p>

            <div className="grid grid-cols-3 gap-2 pt-2.5 border-t border-white/10 text-center font-num">
              <div>
                <div className="text-[10px] text-slate-400">Potencia</div>
                <div className="text-sm font-bold text-slate-50">{inspectedMove.power}</div>
              </div>
              <div>
                <div className="text-[10px] text-slate-400">Recarga</div>
                <div className="text-sm font-bold text-slate-50">{inspectedMove.cd}s</div>
              </div>
              <div>
                <div className="text-[10px] text-slate-400">Energía</div>
                <div className="text-sm font-bold text-sky-300">{inspectedMove.eCost}</div>
              </div>
            </div>

            <div className="text-center text-[10px] text-slate-500">
              Suelta para cerrar
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export const ModesModal: React.FC<{
  modeIdx: number;
  aiLevel: AiDifficulty;
  towerBestFloor: number;
  onSelectMode: (idx: number) => void;
  onSelectAi: (ai: AiDifficulty) => void;
  onClose: () => void;
}> = ({ modeIdx, aiLevel, towerBestFloor, onSelectMode, onSelectAi, onClose }) => {
  return (
    <div className="pv-panel pv-sheet max-w-md w-full max-h-[86vh] overflow-y-auto">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-base font-bold text-slate-50">Modo de juego</h2>
        <button type="button" onClick={onClose} className="pv-icon pv-btn" aria-label="Cerrar">
          <X className="w-4 h-4" />
        </button>
      </div>
      <div className="mt-3 space-y-3">
        <div className="space-y-1.5">
          {GAME_MODES.map((m, idx) => (
            <button
              key={m.id}
              type="button"
              onClick={() => onSelectMode(idx)}
              className={`w-full pv-card px-3 py-2.5 flex items-center justify-between gap-3 text-left cursor-pointer ${
                modeIdx === idx ? 'pv-active' : ''
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <GameModeIcon modeId={m.id} sizeClass="w-9 h-9" iconSizeClass="w-4 h-4" />
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-semibold text-xs text-slate-100">{m.name}</span>
                    {m.id === 'tower' && (
                      <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-400/30 text-[10px] font-bold font-num">
                        Récord: Piso {towerBestFloor}
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-slate-400 mt-0.5">{m.desc}</div>
                </div>
              </div>
              {modeIdx === idx && <Check className="w-4 h-4 text-rose-400 shrink-0" />}
            </button>
          ))}
        </div>

        <div>
          <div className="text-xs font-medium text-slate-400 mb-1.5">Nivel del rival</div>
          <div className="grid grid-cols-3 gap-1.5">
            {([
              { id: 'normal', label: 'Normal' },
              { id: 'veteran', label: 'Veterano' },
              { id: 'master', label: 'Maestro' },
            ] as const).map((lvl) => (
              <button
                key={lvl.id}
                type="button"
                onClick={() => onSelectAi(lvl.id)}
                className={`py-2 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                  aiLevel === lvl.id ? 'bg-slate-100 text-slate-950' : 'bg-white/5 text-slate-300 hover:bg-white/10'
                }`}
              >
                {lvl.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export const HelpModal: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  return (
    <div className="pv-panel pv-sheet max-w-md w-full max-h-[82vh] overflow-y-auto">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-base font-bold text-slate-50">Controles y Modos</h2>
        <button type="button" onClick={onClose} className="pv-icon pv-btn" aria-label="Cerrar">
          <X className="w-4 h-4" />
        </button>
      </div>
      <div className="mt-3 space-y-2 text-xs text-slate-300 leading-relaxed">
        <div className="pv-card p-3 space-y-1">
          <div className="font-semibold text-slate-100">Controles y Equipo (4 Pokémon)</div>
          <div>PC: WASD / Flechas mover · Q, E, R, F apuntar y atacar · Espacio / Clic der. Dash · Teclas 1, 2, 3, 4 cambiar de Pokémon (cooldown 1m 30s) · Tecla M activar Mega Evolución.</div>
          <div>Móvil (horizontal): Joystick + botones de ataque deslizables + botón MEGA + retratos arriba para cambiar de Pokémon.</div>
        </div>
        <div className="pv-card p-3 space-y-1">
          <div className="font-semibold text-slate-100">Mega Evolución y Ultimate</div>
          <div><strong className="text-fuchsia-300">Mega Evolución (15s):</strong> Su barra se carga automáticamente con el tiempo. Al llegar al 100%, pulsa la barra o la tecla M para transformar a tu Pokémon (forma Mega oficial de SpriteCollab o Mega Despertar) con mejoras de ataque, defensa, velocidad y recarga durante 15 segundos.</div>
          <div><strong className="text-amber-300">Ultimate:</strong> Carga su barra atacando y recibiendo golpes; al llegar al 100% dispara tu ataque definitivo (tecla F).</div>
        </div>
        <div className="pv-card p-3 space-y-1">
          <div className="font-semibold text-slate-100">Modos de Juego</div>
          <div><strong className="text-rose-300">Combate 4v4:</strong> Entrenador contra entrenador con 4 Pokémon por bando. Gana quien derrote al equipo rival completo.</div>
          <div><strong className="text-violet-300">Torre Batalla 4v4:</strong> Entrenadores rivales 4v4 infinitos con dificultad progresiva en cada piso. ¡Supera tu récord!</div>
          <div><strong className="text-indigo-300">Multijugador Online:</strong> Salas públicas, búsqueda rápida o código privado para jugar PvP o Co-op con amigos.</div>
        </div>
      </div>
    </div>
  );
};
