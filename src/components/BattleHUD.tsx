import React, { useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowUp, ChevronsRight, Crosshair, Dna, Sparkles, X, Zap } from 'lucide-react';
import { getPortraitUrl, TYPES } from '../game/pokedex';
import type { HudSnapshot, HudStatusEffect } from '../game/types';
import { GameModeIcon } from './GameModeIcon';

import type { TouchScale } from '../game/settings';

interface BattleHUDProps {
  hud: HudSnapshot;
  touchMode: boolean;
  tacticalAimEnabled: boolean;
  statusNotices: boolean;
  touchScale: TouchScale;
  onToggleAim: () => void;
  onAbortBattle: () => void;
  onBeginAim: (slot: number) => void;
  onReleaseAim: (slot: number) => void;
  onUpdateTouchAim: (dx: number, dy: number, slot: number) => void;
  onDash: () => void;
  onTriggerMega: () => void;
  onSwitchPokemon: (slot: number) => void;
  onJoyChange: (active: boolean, dx: number, dz: number) => void;
}

const ARC_COORDS = [
  { right: '0px', bottom: '92px', size: 'w-14 h-14' },
  { right: '56px', bottom: '84px', size: 'w-14 h-14' },
  { right: '92px', bottom: '34px', size: 'w-14 h-14' },
  { right: '6px', bottom: '4px', size: 'w-16 h-16' },
];

function formatSwitchCooldown(sec: number): string {
  const total = Math.max(1, Math.ceil(sec));
  const mins = Math.floor(total / 60);
  const rem = total % 60;
  return mins > 0 ? `${mins}:${String(rem).padStart(2, '0')}` : `${rem}s`;
}

export const BattleHUD: React.FC<BattleHUDProps> = React.memo(({
  hud,
  touchMode,
  tacticalAimEnabled,
  statusNotices,
  touchScale,
  onToggleAim,
  onAbortBattle,
  onBeginAim,
  onReleaseAim,
  onUpdateTouchAim,
  onDash,
  onTriggerMega,
  onSwitchPokemon,
  onJoyChange,
}) => {
  const joyRef = useRef<HTMLDivElement | null>(null);
  const joyKnobRef = useRef<HTMLDivElement | null>(null);
  const joyPtrRef = useRef<number | null>(null);
  const touchOriginRef = useRef<{ x: number; y: number } | null>(null);
  const prevEffectIdsRef = useRef<Set<string>>(new Set());
  const noticeTimerRef = useRef<number | null>(null);
  const [effectNotice, setEffectNotice] = useState<HudStatusEffect | null>(null);

  const effectIdsKey = (hud.p1Effects || []).map((ef) => ef.id).join(',');
  useEffect(() => {
    const effects = hud.p1Effects || [];
    const prevIds = prevEffectIdsRef.current;
    const newlyAdded = effects.find((ef) => !prevIds.has(ef.id));
    prevEffectIdsRef.current = new Set(effects.map((ef) => ef.id));

    if (newlyAdded) {
      setEffectNotice(newlyAdded);
      if (noticeTimerRef.current !== null) window.clearTimeout(noticeTimerRef.current);
      noticeTimerRef.current = window.setTimeout(() => {
        setEffectNotice(null);
        noticeTimerRef.current = null;
      }, 1900);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [effectIdsKey]);

  useEffect(() => {
    return () => {
      if (noticeTimerRef.current !== null) window.clearTimeout(noticeTimerRef.current);
    };
  }, []);

  const hpColor = (r: number) => (r > 0.5 ? '#4ade80' : r > 0.22 ? '#fbbf24' : '#f87171');
  const p1Ratio = Math.max(0, Math.min(1, hud.p1Hp / Math.max(1, hud.p1MaxHp)));
  const p2Ratio = Math.max(0, Math.min(1, hud.p2Hp / Math.max(1, hud.p2MaxHp)));

  const ultPct = Math.max(0, Math.min(100, hud.p1Energy));
  const ultReady = ultPct >= 100 && (hud.p1Cooldowns[3] || 0) <= 0;

  const megaPct = hud.p1MegaActive
    ? Math.max(0, Math.min(100, (hud.p1MegaTimer / Math.max(1, hud.p1MegaDuration)) * 100))
    : Math.max(0, Math.min(100, hud.p1MegaCharge));
  const megaReady = !hud.p1MegaActive && hud.p1MegaCharge >= 100;

  const p1Portrait = hud.p1PortraitUrl || getPortraitUrl(hud.p1Pad, hud.p1Shiny);
  const p2Portrait = hud.p2PortraitUrl || getPortraitUrl(hud.p2Pad, false);

  const updateJoy = (clientX: number, clientY: number) => {
    const el = joyRef.current;
    const knob = joyKnobRef.current;
    if (!el || !knob) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width * 0.5;
    const cy = rect.top + rect.height * 0.5;
    const maxR = rect.width * 0.36;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    knob.style.transform = `translate(${dx}px, ${dy}px)`;
    onJoyChange(true, dx / maxR, dy / maxR);
  };

  const resetJoy = (pointerId?: number) => {
    if (pointerId !== undefined && joyPtrRef.current !== null && pointerId !== joyPtrRef.current) return;
    joyPtrRef.current = null;
    if (joyKnobRef.current) joyKnobRef.current.style.transform = 'translate(0px, 0px)';
    onJoyChange(false, 0, 0);
  };

  const keyLabels = ['Q', 'E', 'R', 'F'];

  const modeTitle =
    hud.modeId === 'tower'
      ? `TORRE 4v4 P${hud.towerFloor} · RÉC ${hud.towerBestFloor}`
      : hud.modeId === 'mp_pvp'
      ? `PVP · ${hud.mpRoomCode || 'ONLINE'}`
      : hud.modeId === 'mp_coop'
      ? `CO-OP · ${hud.mpRoomCode || 'ONLINE'}`
      : 'COMBATE 4v4';

  const p2AliveCount = hud.p2Team.filter((m) => !m.fainted).length;
  const p1AliveCount = hud.p1Team.filter((m) => !m.fainted).length;

  return (
    <div className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between p-2 sm:p-4">
      {/* Top Health, Bars & Timer Strip */}
      <div className="w-full max-w-5xl mx-auto flex items-start justify-between gap-2">
        {/* Player 1 + Ultimate Bar + Mega Bar + 4-Pokemon Switcher */}
        <div className="w-[41%] max-w-[295px]">
          <div className="hud-side flex items-start gap-2">
            <div className="relative shrink-0 mt-0.5">
              <img
                src={p1Portrait}
                alt={hud.p1Name}
                crossOrigin="anonymous"
                referrerPolicy="no-referrer"
                className={`w-8 h-8 rounded-full bg-black/65 object-cover transition-all ${
                  hud.p1MegaActive
                    ? 'ring-2 ring-fuchsia-400 shadow-[0_0_12px_rgba(232,121,249,0.75)]'
                    : 'ring-1 ring-white/30'
                }`}
                style={{ imageRendering: 'pixelated' }}
              />
              {hud.p1MegaActive && (
                <span className="absolute -bottom-1 -right-1 w-3.5 h-3.5 rounded-full bg-gradient-to-br from-fuchsia-500 to-cyan-400 flex items-center justify-center ring-1 ring-slate-950">
                  <Dna className="w-2.5 h-2.5 text-white" />
                </span>
              )}
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex items-baseline justify-between gap-1 leading-none mb-1">
                <span className="text-xs font-semibold text-slate-50 truncate">
                  {hud.p1Name}{' '}
                  <span className="font-num text-[10px] text-amber-300">Nv.{hud.p1Level}</span>
                </span>
                <span className="font-num text-[11px] font-bold text-slate-100">{hud.p1Hp}</span>
              </div>

              {/* HP Bar */}
              <div className="hud-track">
                <div
                  className="absolute inset-y-0 left-0 bg-white/70 transition-all duration-300"
                  style={{
                    width: `${Math.max(0, Math.min(100, (hud.p1LagHp / Math.max(1, hud.p1MaxHp)) * 100))}%`,
                  }}
                />
                <div
                  className="absolute inset-y-0 left-0 transition-all duration-100"
                  style={{ width: `${p1Ratio * 100}%`, background: hpColor(p1Ratio) }}
                />
              </div>

              {/* Dedicated Ultimate & Mega Evolution Filling Bars */}
              <div className="grid grid-cols-2 gap-1.5 mt-1.5">
                {/* Ultimate Bar */}
                <div className="flex flex-col gap-0.5">
                  <div className="flex items-center justify-between text-[9px] leading-none font-bold">
                    <span className={`flex items-center gap-0.5 ${ultReady ? 'text-amber-300' : 'text-sky-300'}`}>
                      <Zap className="w-2.5 h-2.5" />
                      ULTI
                    </span>
                    <span className={`font-num ${ultReady ? 'text-amber-200' : 'text-slate-300'}`}>
                      {ultReady ? 'LISTA [F]' : `${Math.floor(ultPct)}%`}
                    </span>
                  </div>
                  <div
                    className={`h-2 rounded-full bg-slate-950/85 overflow-hidden border ${
                      ultReady
                        ? 'border-amber-300/80 shadow-[0_0_8px_rgba(251,191,36,0.55)]'
                        : 'border-white/15'
                    }`}
                  >
                    <div
                      className={`h-full transition-all duration-100 ${
                        ultReady
                          ? 'bg-gradient-to-r from-amber-400 via-yellow-200 to-sky-300'
                          : 'bg-gradient-to-r from-sky-600 via-sky-400 to-cyan-300'
                      }`}
                      style={{ width: `${ultPct}%` }}
                    />
                  </div>
                </div>

                {/* Mega Evolution Bar (clickable when 100% charged) */}
                <button
                  type="button"
                  disabled={!megaReady}
                  onClick={onTriggerMega}
                  title={
                    hud.p1MegaActive
                      ? `${hud.p1MegaName} activa (${hud.p1MegaBuffs})`
                      : megaReady
                      ? `Activar ${hud.p1MegaName || 'Mega Evolución'} (Tecla M)`
                      : 'Cargando Mega Evolución...'
                  }
                  className={`flex flex-col gap-0.5 text-left ${
                    megaReady ? 'pointer-events-auto cursor-pointer' : 'pointer-events-none'
                  }`}
                >
                  <div className="flex items-center justify-between text-[9px] leading-none font-bold">
                    <span
                      className={`flex items-center gap-0.5 ${
                        hud.p1MegaActive
                          ? 'text-fuchsia-300'
                          : megaReady
                          ? 'text-fuchsia-200'
                          : 'text-violet-300'
                      }`}
                    >
                      <Dna className="w-2.5 h-2.5" />
                      MEGA
                    </span>
                    <span
                      className={`font-num ${
                        hud.p1MegaActive
                          ? 'text-cyan-200'
                          : megaReady
                          ? 'text-fuchsia-200'
                          : 'text-slate-300'
                      }`}
                    >
                      {hud.p1MegaActive
                        ? `${hud.p1MegaTimer.toFixed(1)}s`
                        : megaReady
                        ? '¡LISTA! [M]'
                        : `${Math.floor(megaPct)}%`}
                    </span>
                  </div>
                  <div
                    className={`h-2 rounded-full bg-slate-950/85 overflow-hidden border transition-all ${
                      hud.p1MegaActive
                        ? 'border-cyan-300/90 shadow-[0_0_10px_rgba(34,211,238,0.65)]'
                        : megaReady
                        ? 'border-fuchsia-400 shadow-[0_0_10px_rgba(232,121,249,0.75)]'
                        : 'border-white/15'
                    }`}
                  >
                    <div
                      className={`h-full transition-all duration-100 ${
                        hud.p1MegaActive
                          ? 'bg-gradient-to-r from-cyan-300 via-fuchsia-400 to-amber-300'
                          : 'bg-gradient-to-r from-violet-600 via-fuchsia-500 to-cyan-300'
                      }`}
                      style={{ width: `${megaPct}%` }}
                    />
                  </div>
                </button>
              </div>

              {/* Active Mega Buffs or Stamina + Evolution Strip */}
              {hud.p1MegaActive ? (
                <div className="mt-1 flex items-center justify-between gap-1 text-[9px] font-bold text-fuchsia-200 leading-tight">
                  <span className="truncate flex items-center gap-1">
                    <Sparkles className="w-2.5 h-2.5 text-cyan-300 shrink-0" />
                    {hud.p1MegaName}
                  </span>
                  <span className="font-num text-cyan-200 shrink-0">{hud.p1MegaBuffs}</span>
                </div>
              ) : (
                <div className="flex items-center gap-1.5 mt-1">
                  <div className="h-1 w-10 rounded-full bg-black/55 overflow-hidden shrink-0" title="Energía Dash">
                    <div
                      className="h-full bg-amber-200 transition-all duration-75"
                      style={{ width: `${hud.p1Stamina}%` }}
                    />
                  </div>
                  <div className="h-1 flex-1 rounded-full bg-black/55 overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-amber-300 via-yellow-300 to-emerald-300 transition-all duration-200"
                      style={{ width: `${hud.p1EvoPct}%` }}
                    />
                  </div>
                  <span className="text-[9px] font-bold text-amber-200/95 truncate max-w-[105px] font-num">
                    {hud.p1EvoLabel}
                  </span>
                </div>
              )}

            </div>
          </div>

          {/* 4-Pokemon Player Squad Switcher (1m30s cooldown on manual switch) */}
          {hud.p1Team.length > 1 && (
            <div className="pointer-events-auto flex items-center gap-1 mt-1.5 flex-wrap">
              {hud.p1Team.map((m) => {
                const mRatio = Math.max(0, Math.min(1, m.hp / Math.max(1, m.maxHp)));
                const disabled = m.active || m.fainted || hud.switchCooldown > 0;
                return (
                  <button
                    key={`${m.dex}_${m.slot}`}
                    type="button"
                    disabled={disabled}
                    onClick={() => onSwitchPokemon(m.slot)}
                    title={
                      m.fainted
                        ? `${m.name} (Debilitado)`
                        : hud.switchCooldown > 0 && !m.active
                        ? `Cambio disponible en ${formatSwitchCooldown(hud.switchCooldown)}`
                        : `${m.name} (Tecla ${m.slot + 1})`
                    }
                    className={`relative flex items-center gap-1 px-1.5 py-0.5 rounded-lg bg-slate-950/80 border transition-all ${
                      m.active
                        ? 'border-amber-300 shadow-[0_0_8px_rgba(251,191,36,0.4)]'
                        : m.fainted
                        ? 'border-white/10 opacity-40 grayscale'
                        : hud.switchCooldown > 0
                        ? 'border-white/15 opacity-75'
                        : 'border-white/25 hover:border-sky-300 cursor-pointer'
                    }`}
                  >
                    <span className="text-[9px] font-extrabold font-num text-slate-300">{m.slot + 1}</span>
                    <img
                      src={getPortraitUrl(m.pad, m.isShiny)}
                      alt={m.name}
                      crossOrigin="anonymous"
                      referrerPolicy="no-referrer"
                      className="w-5 h-5 rounded bg-black/50 object-cover"
                      style={{ imageRendering: 'pixelated' }}
                    />
                    <div className="w-4 h-1 rounded-full bg-black/70 overflow-hidden">
                      <div
                        className="h-full"
                        style={{
                          width: `${mRatio * 100}%`,
                          background: hpColor(mRatio),
                        }}
                      />
                    </div>
                    {!m.active && !m.fainted && hud.switchCooldown > 0 && (
                      <span className="absolute inset-0 bg-slate-950/75 rounded-lg flex items-center justify-center text-[9px] font-bold font-num text-sky-200">
                        {formatSwitchCooldown(hud.switchCooldown)}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}

          {/* Compact In-Battle Player Buff & Debuff Live Notice */}
          {statusNotices && (hud.p1Effects.length > 0 || effectNotice) && (
            <div className="mt-1.5 flex flex-col items-start gap-1">
              {effectNotice && (
                <div
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold tracking-wide shadow-md border ${
                    effectNotice.kind === 'buff'
                      ? 'bg-emerald-950/90 border-emerald-400/55 text-emerald-200'
                      : 'bg-rose-950/90 border-rose-400/55 text-rose-200'
                  }`}
                >
                  {effectNotice.kind === 'buff' ? (
                    <ArrowUp className="w-3 h-3 text-emerald-300 shrink-0" />
                  ) : (
                    <ArrowDown className="w-3 h-3 text-rose-300 shrink-0" />
                  )}
                  <span>
                    {effectNotice.kind === 'buff' ? 'Mejora:' : 'Estado:'} {effectNotice.label}
                  </span>
                </div>
              )}

              {hud.p1Effects.length > 0 && (
                <div className="flex items-center gap-1 flex-wrap">
                  {hud.p1Effects.map((ef) => {
                    const isBuff = ef.kind === 'buff';
                    return (
                      <div
                        key={ef.id}
                        className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-bold border ${
                          isBuff
                            ? 'bg-slate-950/90 border-emerald-400/45 text-emerald-200'
                            : 'bg-slate-950/90 border-rose-400/45 text-rose-200'
                        }`}
                      >
                        {isBuff ? (
                          <ArrowUp className="w-2.5 h-2.5 text-emerald-400 shrink-0" />
                        ) : (
                          <ArrowDown className="w-2.5 h-2.5 text-rose-400 shrink-0" />
                        )}
                        <span>{ef.label}</span>
                        <span className="font-num text-[9px] text-slate-300">
                          {ef.remainingSec.toFixed(1)}s
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {hud.allySummary && (
            <div className="mt-1.5 flex items-center gap-1.5 px-2 py-1 rounded-lg bg-emerald-950/70 border border-emerald-400/40">
              <img
                src={getPortraitUrl(hud.allySummary.pad, false)}
                alt={hud.allySummary.name}
                crossOrigin="anonymous"
                referrerPolicy="no-referrer"
                className="w-5 h-5 rounded bg-black/50 object-cover shrink-0"
                style={{ imageRendering: 'pixelated' }}
              />
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between text-[10px] leading-none mb-0.5">
                  <span className="font-semibold text-emerald-200 truncate">
                    Aliado · {hud.allySummary.name}
                  </span>
                  <span className="font-num font-bold text-emerald-100">
                    {hud.allySummary.ko ? 'KO' : hud.allySummary.hp}
                  </span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-black/70 overflow-hidden">
                  <div
                    className="h-full bg-emerald-400 transition-all duration-150"
                    style={{
                      width: `${Math.max(
                        0,
                        Math.min(100, (hud.allySummary.hp / Math.max(1, hud.allySummary.maxHp)) * 100)
                      )}%`,
                    }}
                  />
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Center Timer + Controls + Alive Counter */}
        <div className="flex flex-col items-center gap-0.5 shrink-0">
          <div className="pointer-events-auto flex items-center gap-1.5">
            <button
              type="button"
              onClick={onToggleAim}
              className={`w-7 h-7 rounded-full flex items-center justify-center bg-slate-950/65 border border-white/15 cursor-pointer ${
                tacticalAimEnabled ? 'text-amber-300' : 'text-slate-400'
              }`}
              title="Alternar mira táctica"
              aria-label="Mira táctica"
            >
              <Crosshair className="w-3.5 h-3.5" />
            </button>
            <div
              className={`min-w-[46px] px-2.5 py-0.5 rounded-full bg-slate-950/70 border text-center font-display font-bold text-sm font-num ${
                hud.timer <= 25 ? 'border-rose-400/60 text-rose-300' : 'border-white/15 text-slate-100'
              }`}
            >
              {hud.timer}
            </div>
            <button
              type="button"
              onClick={onAbortBattle}
              className="w-7 h-7 rounded-full flex items-center justify-center bg-slate-950/65 border border-white/15 text-slate-200 hover:bg-slate-900 cursor-pointer"
              title="Salir del combate"
              aria-label="Salir"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="hud-side flex items-center justify-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-200/90 text-center">
            <GameModeIcon modeId={hud.modeId} sizeClass="w-4 h-4" iconSizeClass="w-2.5 h-2.5" />
            <span>{modeTitle}</span>
          </div>
          {hud.p1Team.length > 0 && hud.p2Team.length > 0 && (
            <div className="font-num text-[10px] font-bold text-slate-300/90 tracking-wide">
              <span className="text-emerald-300">{p1AliveCount}</span>
              <span className="mx-1 text-slate-500">vs</span>
              <span className="text-rose-300">{p2AliveCount}</span>
            </div>
          )}
        </div>

        {/* Rival Trainer + 4-Pokemon Enemy Squad Strip */}
        {hud.rivals.length > 1 ? (
          <div className="hud-side w-[41%] max-w-[295px] flex flex-col gap-1">
            {hud.rivals.map((rv) => {
              const rRatio = Math.max(0, Math.min(1, rv.hp / Math.max(1, rv.maxHp)));
              return (
                <div
                  key={`${rv.id}_${rv.pad}`}
                  className={`flex items-center gap-1.5 px-1.5 py-1 rounded-lg bg-slate-950/65 border border-white/10 ${
                    rv.ko ? 'opacity-45 grayscale' : ''
                  }`}
                  style={{ borderRight: `3px solid ${rv.accent}` }}
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between text-[10px] leading-none mb-0.5">
                      <span className="font-num font-bold text-slate-200">{rv.ko ? 'KO' : rv.hp}</span>
                      <span className="font-semibold text-slate-100 truncate ml-1">
                        {rv.name} <span className="text-amber-300 font-num">Nv.{rv.level}</span>
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-black/70 overflow-hidden">
                      <div
                        className="h-full float-right transition-all duration-150"
                        style={{ width: `${rRatio * 100}%`, background: rv.accent }}
                      />
                    </div>
                  </div>
                  <img
                    src={getPortraitUrl(rv.pad, false)}
                    alt={rv.name}
                    crossOrigin="anonymous"
                    referrerPolicy="no-referrer"
                    className="w-5 h-5 rounded bg-black/60 object-cover shrink-0"
                    style={{ imageRendering: 'pixelated' }}
                  />
                </div>
              );
            })}
          </div>
        ) : (
          <div className="w-[41%] max-w-[295px]">
            <div className="hud-side flex items-start gap-2">
              <div className="flex-1 min-w-0">
                <div className="flex items-baseline justify-between gap-1 leading-none mb-1">
                  <span className="font-num text-[11px] font-bold text-slate-100">{hud.p2Hp}</span>
                  <span className="text-xs font-semibold text-slate-50 truncate">
                    <span className="font-num text-[10px] text-amber-300">Nv.{hud.p2Level}</span> {hud.p2Name}
                  </span>
                </div>
                <div className="hud-track">
                  <div
                    className="absolute inset-y-0 right-0 bg-white/70 transition-all duration-300"
                    style={{
                      width: `${Math.max(0, Math.min(100, (hud.p2LagHp / Math.max(1, hud.p2MaxHp)) * 100))}%`,
                    }}
                  />
                  <div
                    className="absolute inset-y-0 right-0 transition-all duration-100"
                    style={{ width: `${p2Ratio * 100}%`, background: hpColor(p2Ratio) }}
                  />
                </div>
                <div className="flex items-center justify-end gap-1.5 mt-1.5">
                  {hud.p2MegaActive && (
                    <span className="text-[9px] font-bold font-num text-fuchsia-300 flex items-center gap-0.5">
                      <Dna className="w-2.5 h-2.5" />
                      MEGA {hud.p2MegaTimer.toFixed(0)}s
                    </span>
                  )}
                  <div className="hud-mini w-24">
                    <div
                      className="h-full bg-sky-300 transition-all duration-75 float-right"
                      style={{ width: `${hud.p2Energy}%` }}
                    />
                  </div>
                </div>
                <div className="flex items-center justify-end gap-1.5 mt-1">
                  <span className="text-[9px] font-bold text-rose-200/90 font-num">
                    Fase {hud.p2EvoStage}/{hud.p2EvoMaxStage}
                  </span>
                  <div className="h-1 w-16 rounded-full bg-black/55 overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-l from-amber-300 to-rose-400 transition-all duration-200 float-right"
                      style={{ width: `${hud.p2EvoPct}%` }}
                    />
                  </div>
                </div>
                {hud.p2Statuses.length > 0 && (
                  <div className="mt-0.5 text-[10px] font-bold text-rose-200 truncate text-right font-num">
                    {hud.p2Statuses.join(' · ')}
                  </div>
                )}
              </div>

              <div className="relative shrink-0 mt-0.5">
                <img
                  src={p2Portrait}
                  alt={hud.p2Name}
                  crossOrigin="anonymous"
                  referrerPolicy="no-referrer"
                  className={`w-8 h-8 rounded-full bg-black/65 object-cover transition-all ${
                    hud.p2MegaActive
                      ? 'ring-2 ring-fuchsia-400 shadow-[0_0_12px_rgba(232,121,249,0.75)]'
                      : 'ring-1 ring-white/30'
                  }`}
                  style={{ imageRendering: 'pixelated' }}
                />
                {hud.p2MegaActive && (
                  <span className="absolute -bottom-1 -left-1 w-3.5 h-3.5 rounded-full bg-gradient-to-br from-fuchsia-500 to-cyan-400 flex items-center justify-center ring-1 ring-slate-950">
                    <Dna className="w-2.5 h-2.5 text-white" />
                  </span>
                )}
              </div>
            </div>

            {/* Enemy Trainer 4-Pokemon Team Indicator */}
            {hud.p2Team.length > 1 && (
              <div className="flex items-center justify-end gap-1 mt-1.5 flex-wrap">
                {hud.p2Team.map((m) => {
                  const mRatio = Math.max(0, Math.min(1, m.hp / Math.max(1, m.maxHp)));
                  return (
                    <div
                      key={`p2_${m.dex}_${m.slot}`}
                      title={`${m.name}${m.fainted ? ' (KO)' : ''}`}
                      className={`flex items-center gap-1 px-1.5 py-0.5 rounded-lg bg-slate-950/75 border ${
                        m.active
                          ? 'border-rose-400 shadow-[0_0_8px_rgba(244,63,94,0.4)]'
                          : m.fainted
                          ? 'border-white/10 opacity-35 grayscale'
                          : 'border-white/15 opacity-85'
                      }`}
                    >
                      <div className="w-4 h-1 rounded-full bg-black/70 overflow-hidden">
                        <div
                          className="h-full float-right"
                          style={{
                            width: `${mRatio * 100}%`,
                            background: hpColor(mRatio),
                          }}
                        />
                      </div>
                      <img
                        src={getPortraitUrl(m.pad, m.isShiny)}
                        alt={m.name}
                        crossOrigin="anonymous"
                        referrerPolicy="no-referrer"
                        className="w-5 h-5 rounded bg-black/50 object-cover"
                        style={{ imageRendering: 'pixelated' }}
                      />
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Mobile Touch Controls */}
      {touchMode && (
        <div className="fixed inset-x-0 bottom-0 z-30 pointer-events-none flex items-end justify-between p-4 sm:p-6">
          <div
            ref={joyRef}
            style={{
              transform:
                touchScale === 'compact'
                  ? 'scale(0.86)'
                  : touchScale === 'large'
                  ? 'scale(1.14)'
                  : undefined,
              transformOrigin: 'bottom left',
            }}
            onPointerDown={(e) => {
              e.preventDefault();
              e.currentTarget.setPointerCapture(e.pointerId);
              joyPtrRef.current = e.pointerId;
              updateJoy(e.clientX, e.clientY);
            }}
            onPointerMove={(e) => {
              if (joyPtrRef.current === e.pointerId) updateJoy(e.clientX, e.clientY);
            }}
            onPointerUp={(e) => resetJoy(e.pointerId)}
            onPointerCancel={(e) => resetJoy(e.pointerId)}
            className="pointer-events-auto touch-btn relative w-28 h-28 sm:w-32 sm:h-32 rounded-full flex items-center justify-center"
          >
            <div ref={joyKnobRef} className="w-11 h-11 rounded-full bg-white/80 shadow-lg pointer-events-none" />
          </div>

          <div
            style={{
              transform:
                touchScale === 'compact'
                  ? 'scale(0.86)'
                  : touchScale === 'large'
                  ? 'scale(1.14)'
                  : undefined,
              transformOrigin: 'bottom right',
            }}
            className="pointer-events-auto relative w-56 h-48 sm:w-64 sm:h-52 flex items-end justify-end"
          >
            {/* Touch Mega Button */}
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                if (megaReady) onTriggerMega();
              }}
              style={{
                borderColor: hud.p1MegaActive ? '#22d3ee' : megaReady ? '#e879f9' : 'rgba(255,255,255,0.22)',
                opacity: megaReady || hud.p1MegaActive ? 1 : 0.65,
              }}
              className={`touch-btn overflow-hidden absolute bottom-16 right-36 sm:right-40 w-12 h-12 rounded-full text-slate-100 flex flex-col items-center justify-center ${
                megaReady ? 'shadow-[0_0_12px_rgba(232,121,249,0.75)]' : ''
              }`}
              aria-label="Mega Evolución"
            >
              <div
                className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-fuchsia-600/65 to-cyan-400/35 pointer-events-none transition-all duration-150"
                style={{ height: `${megaPct}%` }}
              />
              <Dna className="w-4 h-4 relative z-10 text-fuchsia-100" />
              <span className="relative z-10 text-[8px] font-bold font-num text-white leading-none mt-0.5">
                {hud.p1MegaActive
                  ? `${hud.p1MegaTimer.toFixed(0)}s`
                  : megaReady
                  ? 'MEGA'
                  : `${Math.floor(megaPct)}%`}
              </span>
            </button>

            {/* Touch Dash Button */}
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                onDash();
              }}
              style={{ opacity: hud.p1DashCooldown > 0 || hud.p1Stamina < 24 ? 0.55 : 1 }}
              className="touch-btn overflow-hidden absolute bottom-2 right-36 sm:right-40 w-12 h-12 rounded-full text-slate-100 flex items-center justify-center"
              aria-label="Dash"
            >
              {hud.p1DashCooldown > 0 && (
                <div className="absolute inset-0 bg-black/75 flex items-center justify-center font-display text-xs font-bold text-amber-300 font-num">
                  {hud.p1DashCooldown.toFixed(1)}
                </div>
              )}
              <ChevronsRight className="w-5 h-5" />
            </button>

            <div className="relative w-36 h-40 sm:w-40 sm:h-44">
              {hud.p1Moves.map((mv, idx) => {
                const pos = ARC_COORDS[idx];
                const ti = TYPES[mv.type] || TYPES.normal;
                const cd = hud.p1Cooldowns[idx] || 0;
                const noEn = hud.p1Energy < mv.eCost;
                return (
                  <button
                    key={mv.name + idx}
                    type="button"
                    style={{
                      right: pos.right,
                      bottom: pos.bottom,
                      borderColor: ti.hex,
                      opacity: noEn ? 0.55 : 1,
                    }}
                    onPointerDown={(e) => {
                      e.preventDefault();
                      e.currentTarget.setPointerCapture(e.pointerId);
                      touchOriginRef.current = { x: e.clientX, y: e.clientY };
                      onBeginAim(idx);
                    }}
                    onPointerMove={(e) => {
                      if (touchOriginRef.current) {
                        onUpdateTouchAim(
                          e.clientX - touchOriginRef.current.x,
                          e.clientY - touchOriginRef.current.y,
                          idx
                        );
                      }
                    }}
                    onPointerUp={(e) => {
                      e.preventDefault();
                      touchOriginRef.current = null;
                      onReleaseAim(idx);
                    }}
                    className={`touch-btn absolute ${pos.size} rounded-full flex flex-col items-center justify-center p-1 overflow-hidden ${
                      mv.isUlt && !noEn && cd <= 0 ? 'ult-ready' : ''
                    }`}
                  >
                    {cd > 0 && (
                      <div className="absolute inset-0 bg-black/75 flex items-center justify-center font-display text-xs font-bold text-slate-100 font-num">
                        {cd.toFixed(0)}
                      </div>
                    )}
                    <span className="font-semibold text-[9px] leading-tight text-slate-50 text-center line-clamp-2">
                      {mv.name}
                    </span>
                    <span className="text-[8px] font-semibold mt-0.5 font-num" style={{ color: ti.hex }}>
                      {mv.isUlt ? 'ULT' : mv.eCost > 0 ? mv.eCost : '·'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Desktop Moves + Mega + Dash Dock */}
      {!touchMode && (
        <div className="max-w-4xl w-full mx-auto pointer-events-auto flex items-stretch gap-2">
          <div className="flex-1 grid grid-cols-4 gap-2">
            {hud.p1Moves.map((mv, idx) => {
              const ti = TYPES[mv.type] || TYPES.normal;
              const cd = hud.p1Cooldowns[idx] || 0;
              const noEn = hud.p1Energy < mv.eCost;
              return (
                <button
                  key={mv.name + idx}
                  type="button"
                  style={{ '--tc': ti.hex, opacity: noEn ? 0.55 : 1 } as React.CSSProperties}
                  onPointerDown={(e) => {
                    e.preventDefault();
                    onBeginAim(idx);
                  }}
                  onPointerUp={(e) => {
                    e.preventDefault();
                    onReleaseAim(idx);
                  }}
                  className={`mv-btn ${mv.isUlt && !noEn && cd <= 0 ? 'ult-ready' : ''}`}
                >
                  {cd > 0 && (
                    <div className="absolute inset-0 bg-black/75 flex items-center justify-center font-display text-xs font-bold text-slate-100 font-num">
                      {cd.toFixed(1)}
                    </div>
                  )}
                  <span className="mv-key">{keyLabels[idx]}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-xs font-semibold text-slate-100 truncate leading-tight">
                      {mv.name}
                    </span>
                    <span className="block text-[10px] text-amber-300/90 truncate leading-tight">
                      {mv.effectLabel}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>

          {/* Desktop Mega Evolution Button with Live Progress Fill */}
          <button
            type="button"
            disabled={!megaReady}
            onClick={onTriggerMega}
            style={{
              '--tc': hud.p1MegaActive ? '#22d3ee' : '#e879f9',
              opacity: megaReady || hud.p1MegaActive ? 1 : 0.72,
            } as React.CSSProperties}
            className={`mv-btn relative w-28 shrink-0 overflow-hidden ${
              megaReady
                ? 'ring-1 ring-fuchsia-400 shadow-[0_0_16px_rgba(232,121,249,0.55)] cursor-pointer'
                : hud.p1MegaActive
                ? 'ring-1 ring-cyan-300 shadow-[0_0_14px_rgba(34,211,238,0.5)]'
                : ''
            }`}
            title={
              hud.p1MegaActive
                ? `${hud.p1MegaName} (${hud.p1MegaBuffs})`
                : 'Mega Evolución (Tecla M · 15s)'
            }
          >
            <div
              className="absolute inset-x-0 bottom-0 h-1 bg-black/50 pointer-events-none"
            >
              <div
                className={`h-full transition-all duration-100 ${
                  hud.p1MegaActive
                    ? 'bg-gradient-to-r from-cyan-300 to-fuchsia-400'
                    : 'bg-gradient-to-r from-violet-500 via-fuchsia-400 to-cyan-300'
                }`}
                style={{ width: `${megaPct}%` }}
              />
            </div>
            <span className="mv-key text-fuchsia-200">M</span>
            <span className="min-w-0 flex-1 text-left">
              <span className="flex items-center gap-1 text-[11px] font-semibold text-slate-100 leading-tight">
                <Dna className="w-3 h-3 text-fuchsia-300 shrink-0" />
                Mega
              </span>
              <span className="block text-[9px] font-num font-bold text-fuchsia-200 leading-tight">
                {hud.p1MegaActive
                  ? `${hud.p1MegaTimer.toFixed(1)}s`
                  : megaReady
                  ? '¡LISTA!'
                  : `${Math.floor(megaPct)}%`}
              </span>
            </span>
          </button>

          {/* Desktop Dash Button */}
          <button
            type="button"
            onClick={onDash}
            style={{
              '--tc': '#38bdf8',
              opacity: hud.p1DashCooldown > 0 || hud.p1Stamina < 24 ? 0.55 : 1,
            } as React.CSSProperties}
            className="mv-btn w-24 shrink-0"
            title="Dash táctico (Espacio o Clic derecho)"
          >
            {hud.p1DashCooldown > 0 && (
              <div className="absolute inset-0 bg-black/75 flex items-center justify-center font-display text-xs font-bold text-amber-300 font-num">
                {hud.p1DashCooldown.toFixed(1)}s
              </div>
            )}
            <ChevronsRight className="w-4 h-4 text-sky-300 shrink-0" />
            <span className="min-w-0 flex-1 text-left">
              <span className="block text-[11px] font-semibold text-slate-100 leading-tight">Dash</span>
              <span className="block text-[9px] text-slate-400 leading-tight">Espacio</span>
            </span>
          </button>
        </div>
      )}
    </div>
  );
});
