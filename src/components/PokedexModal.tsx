import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpCircle,
  Coins,
  Dice5,
  Lock,
  Sparkles,
  Swords,
  X,
} from 'lucide-react';
import { getFamilyEvolutionLine, getStageStatProfile, isBaseForm } from '../game/evolutions';
import { getFamilyOfficialMega, getMegaBuffsForSpecies, getMegaPortraitUrl } from '../game/megas';
import { getPortraitUrl, POKEDEX, POKEDEX_MAP, TIER_LABELS, TYPES } from '../game/pokedex';
import { getLevelUpCost, getPokemonLevel, MAX_POKEMON_LEVEL } from '../game/progression';
import type { PokemonSpecies, ProgressionData, TypeKey } from '../game/types';
import { SkinTokenIcon } from './GachaBallArt';

interface PokedexModalProps {
  progression: ProgressionData;
  teamSlot: number;
  onChangeTeamSlot: (slot: number) => void;
  onSelectOwned: (dex: number, slot?: number) => void;
  onBuyPokemon: (dex: number, slot?: number) => { success: boolean; reason?: string };
  onLevelUpPokemon: (dex: number) => { success: boolean; reason?: string };
  onClose: () => void;
}

export const PokedexModal: React.FC<PokedexModalProps> = ({
  progression,
  teamSlot,
  onChangeTeamSlot,
  onSelectOwned,
  onBuyPokemon,
  onLevelUpPokemon,
  onClose,
}) => {
  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'ALL' | TypeKey>('ALL');
  const [genFilter, setGenFilter] = useState<string>('ALL');
  const [ownFilter, setOwnFilter] = useState<'ALL' | 'UNLOCKED' | 'LOCKED'>('ALL');
  const [visibleLimit, setVisibleLimit] = useState(72);
  const [detailDex, setDetailDex] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const unlockedSet = useMemo(() => new Set(progression.unlockedDexes), [progression.unlockedDexes]);
  const baseCatalog = useMemo(() => POKEDEX.filter((pk) => isBaseForm(pk.dex)), []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return baseCatalog.filter((pk) => {
      const line = getFamilyEvolutionLine(pk.dex);
      if (genFilter !== 'ALL' && String(pk.gen) !== genFilter) return false;
      if (typeFilter !== 'ALL') {
        const familyHasType = line.allDexes.some((d) => POKEDEX_MAP.get(d)?.types.includes(typeFilter));
        if (!familyHasType) return false;
      }
      if (ownFilter === 'UNLOCKED' && !unlockedSet.has(pk.dex)) return false;
      if (ownFilter === 'LOCKED' && unlockedSet.has(pk.dex)) return false;
      if (q) {
        const matchesFamily = line.allDexes.some((d) => {
          const sp = POKEDEX_MAP.get(d);
          return sp
            ? sp.name.toLowerCase().includes(q) || String(sp.dex).includes(q) || sp.pad.includes(q)
            : false;
        });
        if (!matchesFamily) return false;
      }
      return true;
    });
  }, [baseCatalog, query, typeFilter, genFilter, ownFilter, unlockedSet]);

  const slice = filtered.slice(0, visibleLimit);
  const detailPk: PokemonSpecies | null = detailDex ? POKEDEX_MAP.get(detailDex) || null : null;
  const detailLine = useMemo(
    () => (detailPk ? getFamilyEvolutionLine(detailPk.dex) : null),
    [detailPk]
  );

  const handleRandomPick = () => {
    setFeedback(null);
    const pool = progression.unlockedDexes;
    const rnd = pool[Math.floor(Math.random() * pool.length)] || 1;
    onSelectOwned(rnd);
    setDetailDex(rnd);
  };

  const handleBuy = (pk: PokemonSpecies) => {
    const res = onBuyPokemon(pk.dex, teamSlot);
    if (res.success) {
      setFeedback(`¡Desbloqueado en Equipo #${teamSlot + 1}!`);
    } else {
      setFeedback(res.reason || 'Monedas insuficientes.');
    }
  };

  const handleLevelUp = (pk: PokemonSpecies) => {
    const res = onLevelUpPokemon(pk.dex);
    if (res.success) {
      setFeedback(null);
    } else {
      setFeedback(res.reason || 'Monedas insuficientes.');
    }
  };

  // Dedicated Pokémon Detail Page
  if (detailPk && detailLine) {
    const owned = unlockedSet.has(detailPk.dex);
    const lv = getPokemonLevel(progression, detailPk.dex);
    const lvCost = getLevelUpCost(lv);
    const isShinyPreview = progression.p1Dex === detailPk.dex && progression.p1Shiny;

    return (
      <div className="pv-panel pv-sheet max-w-2xl w-full h-[88vh] flex flex-col">
        {/* Back + Title Header */}
        <div className="flex items-center justify-between gap-2 pb-2 border-b border-white/10">
          <button
            type="button"
            onClick={() => {
              setDetailDex(null);
              setFeedback(null);
            }}
            className="pv-btn px-2.5 py-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-100 cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Volver</span>
          </button>

          <div className="flex items-center gap-2 min-w-0">
            <span className="font-num text-xs text-slate-400">#{String(detailPk.dex).padStart(3, '0')}</span>
            <h2 className="font-display text-base font-bold text-slate-50 truncate">{detailPk.name}</h2>
            <span className={`text-xs font-semibold shrink-0 ${TIER_LABELS[detailPk.tier].textClass}`}>
              {TIER_LABELS[detailPk.tier].label}
            </span>
          </div>

          <button type="button" onClick={onClose} className="pv-icon pv-btn" aria-label="Cerrar">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Detail Scrollable Body */}
        <div className="flex-1 overflow-y-auto py-3 pr-1 space-y-3" style={{ touchAction: 'pan-y' }}>
          {/* Hero Profile */}
          <div className="pv-card p-3 flex items-center gap-3">
            <img
              src={getPortraitUrl(detailPk.pad, isShinyPreview)}
              alt={detailPk.name}
              crossOrigin="anonymous"
              referrerPolicy="no-referrer"
              className="w-16 h-16 sm:w-20 sm:h-20 rounded-xl bg-black/50 border border-white/15 object-cover shrink-0"
              style={{ imageRendering: 'pixelated' }}
            />
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                {detailPk.types.map((t) => {
                  const ti = TYPES[t] || TYPES.normal;
                  return (
                    <span
                      key={t}
                      className="px-2 py-0.5 rounded-md text-[10px] font-extrabold uppercase text-slate-950"
                      style={{ background: ti.hex }}
                    >
                      {ti.name}
                    </span>
                  );
                })}
                <span className="px-2 py-0.5 rounded-md bg-white/10 text-[10px] font-semibold text-slate-200">
                  {detailPk.archetype}
                </span>
                {owned ? (
                  <span className="px-2 py-0.5 rounded-md bg-amber-500/20 text-amber-300 text-[10px] font-bold font-num">
                    Nv.{lv}/{MAX_POKEMON_LEVEL}
                  </span>
                ) : (
                  <span className="px-2 py-0.5 rounded-md bg-rose-500/20 text-rose-300 text-[10px] font-bold flex items-center gap-1">
                    <Lock className="w-2.5 h-2.5" />
                    Bloqueado
                  </span>
                )}
              </div>

              <div className="grid grid-cols-4 gap-1.5 mt-2.5 text-center">
                <div className="rounded-lg bg-black/35 px-1.5 py-1 border border-white/5">
                  <div className="text-[9px] text-slate-400">PS Base</div>
                  <div className="text-xs font-bold font-num text-emerald-300">
                    {Math.round(detailPk.stats.hp * (1 + (lv - 1) * 0.045))}
                  </div>
                </div>
                <div className="rounded-lg bg-black/35 px-1.5 py-1 border border-white/5">
                  <div className="text-[9px] text-slate-400">Ataque</div>
                  <div className="text-xs font-bold font-num text-amber-300">
                    {Math.round(detailPk.stats.power * (1 + (lv - 1) * 0.035) * 100)}
                  </div>
                </div>
                <div className="rounded-lg bg-black/35 px-1.5 py-1 border border-white/5">
                  <div className="text-[9px] text-slate-400">Defensa</div>
                  <div className="text-xs font-bold font-num text-sky-300">
                    {Math.round(detailPk.stats.defense * 100)}
                  </div>
                </div>
                <div className="rounded-lg bg-black/35 px-1.5 py-1 border border-white/5">
                  <div className="text-[9px] text-slate-400">Velocidad</div>
                  <div className="text-xs font-bold font-num text-fuchsia-300">{detailPk.stats.speed}</div>
                </div>
              </div>
            </div>
          </div>

          {/* Evolution Line & Stage Improvements */}
          <div className="pv-card p-3">
            <div className="flex items-center justify-between gap-2 text-xs mb-2">
              <span className="font-bold uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                {detailLine.hasEvolution
                  ? `Línea Evolutiva en Combate (${detailLine.maxStages} fases)`
                  : 'Sin Evolución · Despertar Progresivo'}
              </span>
              <span className="text-[10px] text-slate-400">Sube con daño, esquives y tiempo</span>
            </div>

            {detailLine.hasEvolution ? (
              <div className="flex items-stretch gap-2 overflow-x-auto no-bar pb-1">
                {[
                  { stage: 1, dexes: [detailLine.stage1] },
                  ...(detailLine.stage2.length > 0 ? [{ stage: 2, dexes: detailLine.stage2 }] : []),
                  ...(detailLine.stage3.length > 0 ? [{ stage: 3, dexes: detailLine.stage3 }] : []),
                ].map((group, gIdx) => {
                  const prof = getStageStatProfile(group.stage, detailLine.maxStages, true);
                  const shownDexes = group.dexes.slice(0, 4);
                  const extra = group.dexes.length - shownDexes.length;
                  const repPk = POKEDEX_MAP.get(group.dexes[0]) || detailPk;
                  const hpVal = Math.round(repPk.stats.hp * (1 + (lv - 1) * 0.045) * prof.hpMult);
                  return (
                    <React.Fragment key={group.stage}>
                      {gIdx > 0 && <ArrowRight className="w-4 h-4 text-amber-400 self-center shrink-0" />}
                      <div className="rounded-xl bg-black/40 border border-white/10 p-2 min-w-[140px] shrink-0">
                        <div className="flex items-center gap-2">
                          <div className="flex -space-x-2">
                            {shownDexes.map((d) => {
                              const sp = POKEDEX_MAP.get(d);
                              if (!sp) return null;
                              return (
                                <img
                                  key={d}
                                  src={getPortraitUrl(sp.pad, false)}
                                  alt={sp.name}
                                  crossOrigin="anonymous"
                                  referrerPolicy="no-referrer"
                                  className="w-9 h-9 rounded-lg bg-black/60 border border-white/15 object-cover"
                                  style={{ imageRendering: 'pixelated' }}
                                />
                              );
                            })}
                          </div>
                          <div className="min-w-0">
                            <div className="text-[10px] text-slate-400 font-semibold">{prof.title}</div>
                            <div className="text-xs font-bold text-slate-100 truncate">
                              {repPk.name}
                              {extra > 0 ? ` +${extra}` : group.dexes.length > 1 ? ` (×${group.dexes.length})` : ''}
                            </div>
                          </div>
                        </div>
                        <div className="mt-1.5 text-[10px] font-num text-emerald-300">
                          PS {hpVal} · ATQ {Math.round(prof.powerMult * 100)}%
                        </div>
                        <div className="text-[10px] font-num text-sky-300">
                          DEF {Math.round(prof.defMult * 100)}% · VEL {Math.round(prof.speedMult * 100)}%
                        </div>
                      </div>
                    </React.Fragment>
                  );
                })}
              </div>
            ) : (
              <div className="grid grid-cols-3 gap-2">
                {[1, 2, 3].map((st) => {
                  const prof = getStageStatProfile(st, 3, false);
                  const hpVal = Math.round(detailPk.stats.hp * (1 + (lv - 1) * 0.045) * prof.hpMult);
                  return (
                    <div
                      key={st}
                      className={`rounded-xl border p-2 ${
                        st === 1
                          ? 'bg-black/35 border-white/10'
                          : st === 2
                          ? 'bg-sky-500/10 border-sky-400/25'
                          : 'bg-amber-500/15 border-amber-400/35'
                      }`}
                    >
                      <div className="text-xs font-bold text-slate-100">{prof.title}</div>
                      <div className="text-[10px] font-num text-emerald-300 mt-1">
                        PS {hpVal} · ATQ {Math.round(prof.powerMult * 100)}%
                      </div>
                      <div className="text-[10px] font-num text-sky-300">
                        DEF {Math.round(prof.defMult * 100)}% · VEL {Math.round(prof.speedMult * 100)}%
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Mega Evolution Card (Official SpriteCollab Mega or Universal Mega Awakening) */}
          {(() => {
            const officialMega = getFamilyOfficialMega(detailPk.dex);
            const fallbackBuffs = getMegaBuffsForSpecies(detailPk, false);
            return (
              <div className="pv-card p-3">
                <div className="flex items-center justify-between gap-2 text-xs mb-2">
                  <span className="font-bold uppercase tracking-wider text-fuchsia-300 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5" />
                    {officialMega ? 'Mega Evolución Oficial' : 'Mega Evolución · Despertar'}
                  </span>
                  <span className="text-[10px] text-slate-400">15s · Se carga en combate</span>
                </div>
                <div className="flex items-center gap-3">
                  <img
                    src={
                      officialMega && officialMega.form.hasPortrait
                        ? getMegaPortraitUrl(officialMega.pad, officialMega.form.formId, isShinyPreview)
                        : getPortraitUrl(detailPk.pad, isShinyPreview)
                    }
                    alt={officialMega ? officialMega.form.name : `Mega ${detailPk.name}`}
                    crossOrigin="anonymous"
                    referrerPolicy="no-referrer"
                    className="w-12 h-12 rounded-xl bg-black/50 border border-fuchsia-400/40 object-cover shrink-0"
                    style={{ imageRendering: 'pixelated' }}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-bold text-slate-100 truncate">
                      {officialMega ? officialMega.form.name : `Mega ${detailPk.name}`}
                    </div>
                    <div className="text-[11px] font-num text-fuchsia-200 mt-0.5">
                      {officialMega ? officialMega.buffs.summary : fallbackBuffs.summary}
                    </div>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* Attacks Preview */}
          <div className="pv-card p-3">
            <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-200 mb-2">
              <Swords className="w-3.5 h-3.5 text-rose-300" />
              <span>Repertorio de Ataques</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
              {detailPk.movePool.map((mv) => {
                const ti = TYPES[mv.type] || TYPES.normal;
                return (
                  <div
                    key={mv.name}
                    className="rounded-lg bg-black/35 border border-white/10 px-2.5 py-1.5 flex items-center justify-between gap-2"
                    style={{ borderLeft: `3px solid ${ti.hex}` }}
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-slate-100 truncate">
                        {mv.name} {mv.isUlt ? '· ULT' : ''}
                      </div>
                      <div className="text-[10px] text-amber-300/90 truncate">{mv.effectLabel}</div>
                    </div>
                    <div className="text-[10px] font-num text-slate-300 shrink-0 text-right">
                      <div>POT {mv.power}</div>
                      <div className="text-slate-400">{mv.cd}s</div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Detail Footer Actions */}
        <div className="pt-2.5 border-t border-white/10 space-y-2">
          <div className="grid grid-cols-4 gap-1.5">
            {progression.teamDexes.map((dex, sIdx) => {
              const sp = POKEDEX_MAP.get(dex) || POKEDEX_MAP.get(1)!;
              const isThis = dex === detailPk.dex;
              return (
                <div
                  key={`${dex}_${sIdx}`}
                  className={`px-2 py-1 rounded-lg border flex items-center gap-1.5 min-w-0 ${
                    isThis
                      ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-100'
                      : 'bg-white/[0.04] border-white/10 text-slate-300'
                  }`}
                >
                  <span className="text-[10px] font-bold font-num text-amber-300 shrink-0">
                    #{sIdx + 1}
                  </span>
                  <img
                    src={getPortraitUrl(sp.pad, false)}
                    alt={sp.name}
                    crossOrigin="anonymous"
                    referrerPolicy="no-referrer"
                    className="w-5 h-5 rounded bg-black/50 object-cover shrink-0"
                    style={{ imageRendering: 'pixelated' }}
                  />
                  <span className="text-[10px] font-semibold truncate">{sp.name}</span>
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs text-slate-300 font-num flex items-center gap-3">
              <span className="flex items-center gap-1 text-amber-300">
                <Coins className="w-3.5 h-3.5" />
                {progression.coins}
              </span>
              <span className="flex items-center gap-1 text-fuchsia-300">
                <SkinTokenIcon className="w-3.5 h-3.5" />
                {progression.skinTokens}
              </span>
              {feedback && <span className="text-emerald-300 font-sans font-semibold">{feedback}</span>}
            </div>

          <div className="flex items-center gap-2 ml-auto">
            {!owned ? (
              <button
                type="button"
                onClick={() => handleBuy(detailPk)}
                disabled={progression.coins < detailPk.coinPrice}
                className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 whitespace-nowrap ${
                  progression.coins >= detailPk.coinPrice
                    ? 'pv-play-btn text-white cursor-pointer'
                    : 'bg-white/10 text-slate-400 cursor-not-allowed'
                }`}
              >
                <Coins className="w-3.5 h-3.5 text-amber-300" />
                <span>Desbloquear ({detailPk.coinPrice} monedas)</span>
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => handleLevelUp(detailPk)}
                  disabled={lv >= MAX_POKEMON_LEVEL || progression.coins < lvCost}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 whitespace-nowrap ${
                    lv < MAX_POKEMON_LEVEL && progression.coins >= lvCost
                      ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 cursor-pointer'
                      : 'bg-white/10 text-slate-400 cursor-not-allowed'
                  }`}
                >
                  <ArrowUpCircle className="w-3.5 h-3.5" />
                  {lv >= MAX_POKEMON_LEVEL ? (
                    <span>Nivel Máx (20)</span>
                  ) : (
                    <span>Subir Nv.{lv + 1} ({lvCost} monedas)</span>
                  )}
                </button>
                {[0, 1, 2, 3].map((sIdx) => {
                  const activeInSlot = progression.teamDexes[sIdx] === detailPk.dex;
                  return (
                    <button
                      key={sIdx}
                      type="button"
                      onClick={() => {
                        onChangeTeamSlot(sIdx);
                        onSelectOwned(detailPk.dex, sIdx);
                        setFeedback(`Asignado al hueco #${sIdx + 1}`);
                      }}
                      className={`px-2.5 py-2 rounded-xl text-xs font-bold cursor-pointer whitespace-nowrap transition-colors ${
                        activeInSlot
                          ? 'pv-play-btn text-white'
                          : sIdx === teamSlot
                          ? 'bg-sky-500/25 border border-sky-400/40 text-sky-200 hover:bg-sky-500/35'
                          : 'pv-btn text-slate-200'
                      }`}
                    >
                      {activeInSlot ? `#${sIdx + 1} ✓` : `Hueco #${sIdx + 1}`}
                    </button>
                  );
                })}
              </>
            )}
          </div>
          </div>
        </div>
      </div>
    );
  }

  // Main Spacious Grid Catalog View (Zero bottom overlay covering the list!)
  return (
    <div className="pv-panel pv-sheet max-w-3xl w-full h-[88vh] flex flex-col">
      {/* Compact Header */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-3 flex-wrap min-w-0">
          <h2 className="font-display text-sm sm:text-base font-bold text-slate-50 whitespace-nowrap">
            Pokédex
          </h2>
          <div className="flex items-center gap-2 text-[11px] text-slate-300 font-num">
            <span>{progression.unlockedDexes.length}/{baseCatalog.length}</span>
            <span className="text-slate-600">·</span>
            <span className="flex items-center gap-1 text-amber-300 font-semibold">
              <Coins className="w-3 h-3" />
              {progression.coins}
            </span>
            <span className="text-slate-600">·</span>
            <span className="flex items-center gap-1 text-fuchsia-300 font-semibold">
              <SkinTokenIcon className="w-3 h-3" />
              {progression.skinTokens}
            </span>
          </div>
        </div>
        <button type="button" onClick={onClose} className="pv-icon pv-btn" aria-label="Cerrar">
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* 4-Slot Active Squad Strip */}
      <div className="grid grid-cols-4 gap-1.5 mt-2">
        {progression.teamDexes.map((dex, sIdx) => {
          const sp = POKEDEX_MAP.get(dex) || POKEDEX_MAP.get(1)!;
          const activeSlot = teamSlot === sIdx;
          return (
            <button
              key={`${dex}_${sIdx}`}
              type="button"
              onClick={() => onChangeTeamSlot(sIdx)}
              className={`px-2 py-1 rounded-xl border flex items-center gap-1.5 text-left cursor-pointer transition-all min-w-0 ${
                activeSlot
                  ? 'bg-amber-500/20 border-amber-400/60 text-amber-100'
                  : 'bg-white/[0.04] border-white/10 text-slate-300 hover:bg-white/10'
              }`}
            >
              <span className="text-[10px] font-bold font-num text-amber-300 shrink-0">#{sIdx + 1}</span>
              <img
                src={getPortraitUrl(sp.pad, false)}
                alt={sp.name}
                crossOrigin="anonymous"
                referrerPolicy="no-referrer"
                className="w-6 h-6 rounded-md bg-black/45 object-cover shrink-0"
                style={{ imageRendering: 'pixelated' }}
              />
              <span className="text-[11px] font-semibold truncate">{sp.name}</span>
            </button>
          );
        })}
      </div>

      {/* Compact Filters */}
      <div className="flex items-center gap-1.5 mt-2">
        <input
          type="text"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setVisibleLimit(72);
          }}
          placeholder="Buscar Pokémon o evolución..."
          className="pv-input flex-1 min-w-0 py-1.5 text-xs"
        />
        <select
          value={typeFilter}
          onChange={(e) => {
            setTypeFilter(e.target.value as 'ALL' | TypeKey);
            setVisibleLimit(72);
          }}
          className="pv-input w-[96px] py-1.5 text-xs shrink-0"
        >
          <option value="ALL">Tipo</option>
          {Object.entries(TYPES).map(([k, v]) => (
            <option key={k} value={k}>
              {v.name}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={handleRandomPick}
          className="pv-icon pv-btn"
          title="Elegir al azar"
          aria-label="Elegir al azar"
        >
          <Dice5 className="w-4 h-4" />
        </button>
      </div>

      <div className="flex items-center gap-1 overflow-x-auto no-bar mt-1.5 pb-1.5">
        {(['ALL', 'UNLOCKED', 'LOCKED'] as const).map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => {
              setOwnFilter(st);
              setVisibleLimit(72);
            }}
            className={`px-2 py-1 rounded-lg text-[11px] font-medium shrink-0 whitespace-nowrap cursor-pointer transition-colors ${
              ownFilter === st ? 'bg-slate-100 text-slate-950 font-semibold' : 'bg-white/5 text-slate-300 hover:bg-white/10'
            }`}
          >
            {st === 'ALL' ? 'Todos' : st === 'UNLOCKED' ? 'Míos' : 'Bloqueados'}
          </button>
        ))}

        <div className="w-px h-3.5 bg-white/10 shrink-0 mx-0.5" />

        {['ALL', '1', '2', '3', '4', '5', '6', '7', '8', '9'].map((g) => (
          <button
            key={g}
            type="button"
            onClick={() => {
              setGenFilter(g);
              setVisibleLimit(72);
            }}
            className={`px-2 py-1 rounded-lg text-[11px] font-medium shrink-0 whitespace-nowrap cursor-pointer transition-colors ${
              genFilter === g ? 'bg-slate-100 text-slate-950 font-semibold' : 'bg-white/5 text-slate-300 hover:bg-white/10'
            }`}
          >
            {g === 'ALL' ? 'Todas' : `Gen ${g}`}
          </button>
        ))}
      </div>

      {/* Full-Height Uncovered Grid */}
      <div className="flex-1 overflow-y-auto pr-1 mt-1" style={{ touchAction: 'pan-y' }}>
        {slice.length === 0 ? (
          <div className="py-12 text-center text-sm text-slate-400">
            No se encontraron Pokémon con esos filtros.
          </div>
        ) : (
          <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 gap-2">
            {slice.map((pk) => {
              const unlocked = unlockedSet.has(pk.dex);
              const lv = getPokemonLevel(progression, pk.dex);
              const squadSlotIdx = progression.teamDexes.indexOf(pk.dex);
              const isSelected = squadSlotIdx !== -1;
              return (
                <button
                  key={pk.dex}
                  type="button"
                  onClick={() => {
                    setFeedback(null);
                    setDetailDex(pk.dex);
                  }}
                  className={`pv-card relative px-1.5 pt-2 pb-2 flex flex-col items-center text-center cursor-pointer ${
                    isSelected ? 'pv-active' : ''
                  }`}
                >
                  <div className="relative">
                    <img
                      src={getPortraitUrl(pk.pad, false)}
                      alt={pk.name}
                      loading="lazy"
                      crossOrigin="anonymous"
                      referrerPolicy="no-referrer"
                      className={`w-11 h-11 rounded-lg bg-black/40 object-cover ${
                        !unlocked ? 'grayscale opacity-50' : ''
                      }`}
                      style={{ imageRendering: 'pixelated' }}
                    />
                    {!unlocked && (
                      <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-slate-900 border border-white/20 flex items-center justify-center">
                        <Lock className="w-2.5 h-2.5 text-rose-300" />
                      </span>
                    )}
                    {squadSlotIdx !== -1 && (
                      <span className="absolute -top-1 -right-1 px-1 h-4 rounded-full bg-emerald-400 text-[9px] font-extrabold font-num text-slate-950 flex items-center justify-center">
                        {squadSlotIdx + 1}
                      </span>
                    )}
                  </div>
                  <div className="font-semibold text-[11px] text-slate-100 truncate w-full mt-1 leading-tight">
                    {pk.name}
                  </div>
                  {!unlocked ? (
                    <div className="flex items-center justify-center gap-1 mt-0.5 text-[10px] font-semibold font-num text-amber-300">
                      <Coins className="w-3 h-3" />
                      <span>{pk.coinPrice}</span>
                    </div>
                  ) : (
                    <div className="text-[10px] text-amber-300 font-semibold font-num mt-0.5">
                      Nv.{lv}
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        )}

        {filtered.length > visibleLimit && (
          <div className="py-3 text-center">
            <button
              type="button"
              onClick={() => setVisibleLimit((v) => v + 72)}
              className="pv-btn px-4 py-2 text-xs font-semibold text-slate-200 cursor-pointer"
            >
              Mostrar más ({slice.length} de {filtered.length})
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
