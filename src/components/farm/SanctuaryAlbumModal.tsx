import React, { useMemo, useState } from 'react';
import { BookOpen, Camera, Coins, Gift, Heart, Search, Sparkles, Star, Users, X } from 'lucide-react';
import { POKEDEX, POKEDEX_MAP } from '../../game/pokedex';
import { FOOD_MAP } from '../../sanctuary/foods';
import { inferFoodPreferences } from '../../sanctuary/speciesMeta';
import {
  CLOTHING_STYLE_LABELS,
  getPokemonClothingPreferences,
  getPokemonExpeditionLootTable,
} from '../../farm/clothing';
import { inferPokemonDropMaterial, MATERIAL_MAP } from '../../farm/crafting';
import {
  getEffectivePairScore,
  getRelationshipMeta,
  inferPreferredTheme,
} from '../../farm/enclosures';
import type { FarmEngine } from '../../farm/engine';
import type { AlbumMoment, FarmSaveData } from '../../farm/types';
import { sanctuaryAudio } from '../../sanctuary/sanctuaryAudio';
import { PokemonThumb } from './PokemonThumb';

interface SanctuaryAlbumModalProps {
  save: FarmSaveData;
  engine?: FarmEngine | null;
  onFocusPet: (uid: string) => void;
  onClose: () => void;
}

const MOMENT_KIND_LABELS: Record<AlbumMoment['kind'], { label: string; color: string }> = {
  starter: { label: 'Inicial', color: 'bg-emerald-500/25 border-emerald-400/50 text-emerald-200' },
  caught: { label: 'Captura', color: 'bg-sky-500/25 border-sky-400/50 text-sky-200' },
  befriended: { label: 'Amistad', color: 'bg-rose-500/25 border-rose-400/50 text-rose-200' },
  hatched: { label: 'Huevo', color: 'bg-amber-500/25 border-amber-400/50 text-amber-200' },
  hotel_bred: { label: 'Hotel', color: 'bg-pink-500/25 border-pink-400/50 text-pink-200' },
  evolved: { label: 'Evolución', color: 'bg-violet-500/25 border-violet-400/50 text-violet-200' },
  refuge: { label: 'Refugio', color: 'bg-teal-500/25 border-teal-400/50 text-teal-200' },
  legendary: { label: 'Legendario', color: 'bg-yellow-500/30 border-yellow-300/60 text-yellow-200' },
  shiny: { label: '★ Shiny', color: 'bg-amber-400/30 border-amber-300 text-amber-100' },
  photo: { label: 'Foto', color: 'bg-indigo-500/25 border-indigo-400/50 text-indigo-200' },
  battle_won: { label: 'Victoria Arena', color: 'bg-emerald-500/30 border-emerald-300 text-emerald-100' },
  battle_lost: { label: 'Caído en Arena', color: 'bg-rose-600/35 border-rose-400 text-rose-100' },
};

const TIER_LABELS: Record<string, { label: string; color: string }> = {
  common: { label: 'Común', color: 'text-slate-200 bg-slate-700/70 border-slate-500/50' },
  rare: { label: 'Raro', color: 'text-sky-200 bg-sky-700/60 border-sky-400/50' },
  epic: { label: 'Épico', color: 'text-violet-200 bg-violet-700/60 border-violet-400/50' },
  legendary: { label: 'Legendario', color: 'text-amber-200 bg-amber-700/60 border-amber-400/60' },
};

export const SanctuaryAlbumModal: React.FC<SanctuaryAlbumModalProps> = ({
  save,
  engine,
  onFocusPet,
  onClose,
}) => {
  const [tab, setTab] = useState<'species' | 'moments'>('species');
  const [filter, setFilter] = useState<'all' | 'discovered' | 'shiny' | 'missing'>('all');
  const [query, setQuery] = useState('');
  // Always open showing ONLY the full Pokémon grid — detail sheet opens only after clicking a Pokémon!
  const [selectedDex, setSelectedDex] = useState<number | null>(null);

  const discoveredSet = useMemo(() => new Set(save.discoveredDexes), [save.discoveredDexes]);
  const shinySet = useMemo(() => new Set(save.discoveredShinyDexes), [save.discoveredShinyDexes]);
  const grantStatus = engine ? engine.getAlbumGrantStatus() : null;
  const unclaimedSpeciesSet = useMemo(
    () => new Set(grantStatus?.unclaimedSpecies || []),
    [grantStatus]
  );
  const unclaimedShinySet = useMemo(
    () => new Set(grantStatus?.unclaimedShinies || []),
    [grantStatus]
  );

  const filteredSpecies = useMemo(() => {
    const q = query.trim().toLowerCase();
    return POKEDEX.filter((sp) => {
      const isDisc = discoveredSet.has(sp.dex);
      const isShiny = shinySet.has(sp.dex);
      if (filter === 'discovered' && !isDisc) return false;
      if (filter === 'shiny' && !isShiny) return false;
      if (filter === 'missing' && isDisc) return false;
      if (q) {
        if (!isDisc) return String(sp.dex).includes(q);
        return (
          sp.name.toLowerCase().includes(q) ||
          String(sp.dex).includes(q) ||
          sp.types.some((t) => t.toLowerCase().includes(q))
        );
      }
      return true;
    });
  }, [discoveredSet, shinySet, filter, query]);

  const selectedSpecies = selectedDex ? POKEDEX_MAP.get(selectedDex) || null : null;
  const selectedDiscovered = selectedDex ? discoveredSet.has(selectedDex) : false;

  const selectedDetails = useMemo(() => {
    if (!selectedSpecies || !selectedDiscovered) return null;
    const owned = save.pokemon.filter((p) => p.dex === selectedSpecies.dex);
    const sample = owned[0];
    const foodPrefs = inferFoodPreferences(selectedSpecies.dex, 0);
    const favFood = FOOD_MAP.get(sample?.favoriteFoodId || foodPrefs.favoriteFoodId);
    const hatedFood = sample?.dislikedFoodId ? FOOD_MAP.get(sample.dislikedFoodId) : undefined;
    const theme = inferPreferredTheme(selectedSpecies.dex);
    const dropMat = MATERIAL_MAP.get(inferPokemonDropMaterial(selectedSpecies.dex));
    const loot = getPokemonExpeditionLootTable(selectedSpecies.dex);
    const clothPrefs = getPokemonClothingPreferences({
      dex: selectedSpecies.dex,
      personality: sample?.personality || 'alegre',
    });

    // Gather strongest relationships for owned specimens
    const relationships = owned.flatMap((pet) =>
      save.pokemon
        .filter((other) => other.uid !== pet.uid && other.enclosureId === pet.enclosureId)
        .map((other) => {
          const score = getEffectivePairScore(save, pet, other);
          return {
            petName: pet.nickname,
            otherName: other.nickname,
            score,
            meta: getRelationshipMeta(score),
          };
        })
    );

    return { owned, favFood, hatedFood, theme, dropMat, loot, clothPrefs, relationships };
  }, [selectedSpecies, selectedDiscovered, save]);

  const pct = Math.round((save.discoveredDexes.length / Math.max(1, POKEDEX.length)) * 100);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2.5 bg-[#070d1f]/82 backdrop-blur-sm">
      <div className="relative w-full max-w-5xl arcade-window rounded-2xl overflow-hidden flex flex-col max-h-[92dvh]">
        {/* Header */}
        <div className="px-4 py-2.5 bg-gradient-to-r from-[#0f766e] via-[#0d9488] to-[#0284c7] border-b-[3px] border-[#0a1026] flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-black/25 border-2 border-white/30 flex items-center justify-center shrink-0">
              <BookOpen className="w-5 h-5 text-[#fde047]" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-lg text-white leading-tight truncate">
                Álbum del Santuario · Guía Pokémon
              </h2>
              <p className="text-[11px] text-white/90 font-semibold truncate">
                {save.discoveredDexes.length}/{POKEDEX.length} especies ({pct}%) · {save.discoveredShinyDexes.length} ★ Shinies · Toca cualquier Pokémon para ver su ficha
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Cerrar Álbum"
            className="w-8 h-8 rounded-full bg-white border-2 border-[#0c1229] flex items-center justify-center text-[#e53935] hover:scale-105 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4 stroke-[3]" />
          </button>
        </div>

        {/* Main Tabs */}
        <div className="px-3 pt-2 bg-[#0f193b] border-b border-[#2a3f78] flex items-center justify-between gap-2 flex-wrap shrink-0">
          <div className="flex gap-1.5">
            <button
              onClick={() => {
                sanctuaryAudio.tap();
                setTab('species');
              }}
              className={`px-3.5 py-2 rounded-t-xl text-xs font-bold border-x-2 border-t-2 inline-flex items-center gap-1.5 cursor-pointer ${
                tab === 'species'
                  ? 'bg-[#172554] text-[#ffd026] border-[#4b6ac2]'
                  : 'bg-[#101a3c] text-[#9bb3e6] border-transparent hover:text-white'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              Especies ({save.discoveredDexes.length}/{POKEDEX.length})
            </button>
            <button
              onClick={() => {
                sanctuaryAudio.tap();
                setSelectedDex(null);
                setTab('moments');
              }}
              className={`px-3.5 py-2 rounded-t-xl text-xs font-bold border-x-2 border-t-2 inline-flex items-center gap-1.5 cursor-pointer ${
                tab === 'moments'
                  ? 'bg-[#172554] text-[#ffd026] border-[#4b6ac2]'
                  : 'bg-[#101a3c] text-[#9bb3e6] border-transparent hover:text-white'
              }`}
            >
              <Camera className="w-3.5 h-3.5" />
              Momentos ({save.albumMoments.length})
            </button>
          </div>

          <div className="flex items-center gap-2 pb-1.5">
            <div className="w-28 h-2.5 rounded-full bg-[#0a1026] border border-[#3a549c] overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-[#2dd4bf] to-[#facc15]"
                style={{ width: `${pct}%` }}
              />
            </div>
            <span className="text-[11px] font-mono font-bold text-[#ffd026]">{pct}%</span>
          </div>
        </div>

        {/* Becas / Subvenciones del Santuario Banner */}
        {engine && grantStatus && (
          <div
            className={`px-3.5 py-2.5 border-b border-[#2a3f78] flex flex-wrap items-center justify-between gap-2 shrink-0 ${
              grantStatus.totalCount > 0
                ? 'bg-gradient-to-r from-[#2c2159] via-[#1c2d64] to-[#0f3d3e]'
                : 'bg-[#0d1638]'
            }`}
          >
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#ffd026]">
                <Gift className="w-4 h-4 shrink-0" />
                <span>
                  Becas del Santuario: +65m por especie · +220m por ★ Shiny · +85m/+175m por Vínculo 50/100
                </span>
              </div>
              {grantStatus.totalCount > 0 ? (
                <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-[#dce8ff]">
                  {grantStatus.unclaimedSpecies.length > 0 && (
                    <span className="px-2 py-0.5 rounded bg-emerald-950/75 border border-emerald-400/60 font-bold text-emerald-200">
                      {grantStatus.unclaimedSpecies.length} especie(s) nuevas
                    </span>
                  )}
                  {grantStatus.unclaimedShinies.length > 0 && (
                    <span className="px-2 py-0.5 rounded bg-amber-950/75 border border-amber-400/60 font-bold text-amber-200">
                      {grantStatus.unclaimedShinies.length} ★ Shiny
                    </span>
                  )}
                  {grantStatus.unclaimedBonds.map((b) => (
                    <button
                      key={b.key}
                      onClick={() => engine.claimAlbumBondGrant(b.key)}
                      className="px-2 py-0.5 rounded bg-pink-900/80 hover:bg-pink-800 border border-pink-300 text-pink-100 font-bold cursor-pointer"
                    >
                      ♥ {b.nickname} (Vínculo {b.milestone}): +{b.coins}m
                    </button>
                  ))}
                </div>
              ) : (
                <div className="text-[11px] text-[#9bb3e6]">
                  Todas tus becas actuales están cobradas. ¡Atrae nuevas especies o sube vínculos para recibir más monedas!
                </div>
              )}
            </div>
            {grantStatus.totalCount > 0 && (
              <button
                onClick={() => engine.claimAllAlbumGrants()}
                className="arcade-btn-gold rounded-xl px-3.5 py-2 text-xs font-extrabold flex items-center gap-1.5 cursor-pointer shrink-0 animate-pulse"
              >
                <Coins className="w-4 h-4" />
                <span>Cobrar todo (+{grantStatus.totalCoins}m)</span>
              </button>
            )}
          </div>
        )}

        {/* Body */}
        {tab === 'species' ? (
          /* FULL-WIDTH CLEAN SPECIES GRID (NO SIDE PANEL!) */
          <div className="flex-1 min-h-0 flex flex-col bg-[#131f47]">
            <div className="p-2.5 bg-[#101a3d] border-b border-[#263a70] flex flex-wrap items-center gap-1.5 shrink-0">
              <div className="relative flex-1 min-w-[160px]">
                <Search className="w-3.5 h-3.5 text-[#8aa4de] absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Buscar Pokémon, número o tipo..."
                  className="w-full pl-8 pr-2.5 py-1.5 rounded-lg bg-[#0b1330] border border-[#334c8f] text-xs text-white placeholder-[#738cc4] focus:outline-none focus:border-[#5eead4]"
                />
              </div>
              {(
                [
                  { id: 'all', label: 'Todos' },
                  { id: 'discovered', label: 'Descubiertos' },
                  { id: 'shiny', label: '★ Shiny' },
                  { id: 'missing', label: 'Por descubrir' },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  onClick={() => setFilter(f.id)}
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold border cursor-pointer ${
                    filter === f.id
                      ? 'bg-[#0d9488] text-white border-[#5eead4]'
                      : 'bg-[#192859] text-[#a7bdf0] border-[#2e4484] hover:text-white'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="flex-1 overflow-y-auto p-3 grid grid-cols-4 sm:grid-cols-6 md:grid-cols-7 lg:grid-cols-8 gap-2.5 content-start">
              {filteredSpecies.map((sp) => {
                const disc = discoveredSet.has(sp.dex);
                const shiny = shinySet.has(sp.dex);
                const ownedCount = save.pokemon.filter((p) => p.dex === sp.dex).length;
                const hasGrant = unclaimedSpeciesSet.has(sp.dex) || unclaimedShinySet.has(sp.dex);
                return (
                  <button
                    key={sp.dex}
                    onClick={() => {
                      sanctuaryAudio.tap();
                      setSelectedDex(sp.dex);
                    }}
                    className={`relative p-2 rounded-xl border-2 flex flex-col items-center transition-all cursor-pointer hover:scale-[1.03] active:scale-95 ${
                      hasGrant
                        ? 'bg-[#21336e] border-[#ffd026] shadow-[0_0_12px_rgba(255,208,38,0.3)]'
                        : disc
                        ? 'bg-[#182759] border-[#314a8f] hover:border-[#ffd026]'
                        : 'bg-[#0e1736] border-[#1f2f63] opacity-80 hover:border-[#4b6ac2]'
                    }`}
                  >
                    <span className="text-[9px] font-mono text-[#8fa7de] self-start">
                      #{String(sp.dex).padStart(3, '0')}
                    </span>
                    {hasGrant ? (
                      <span
                        className="absolute top-1 right-1 px-1.5 py-0.2 rounded-full bg-[#ffd026] text-[#111b40] text-[9px] font-extrabold border border-white animate-pulse"
                        title="Beca en monedas lista para cobrar"
                      >
                        🪙
                      </span>
                    ) : shiny ? (
                      <span
                        className="absolute top-1 right-1.5 text-[11px] text-[#fde047]"
                        title="Shiny registrado"
                      >
                        ★
                      </span>
                    ) : ownedCount > 0 ? (
                      <span className="absolute top-1 right-1 px-1 rounded bg-emerald-500/30 border border-emerald-400/60 text-[9px] font-mono font-bold text-emerald-200">
                        ×{ownedCount}
                      </span>
                    ) : null}
                    <div className={disc ? '' : 'brightness-0 opacity-35'}>
                      <PokemonThumb dex={sp.dex} isShiny={shiny} size={50} />
                    </div>
                    <span className="text-[10px] font-bold text-white truncate w-full text-center mt-1">
                      {disc ? sp.name : '???'}
                    </span>
                  </button>
                );
              })}
              {filteredSpecies.length === 0 && (
                <div className="col-span-full py-12 text-center text-xs text-[#9bb3e6]">
                  No hay especies que coincidan con este filtro.
                </div>
              )}
            </div>
          </div>
        ) : (
          /* TAB 2: SPECIAL MOMENTS TIMELINE */
          <div className="flex-1 overflow-y-auto p-3.5 bg-[#131f47]">
            {save.albumMoments.length === 0 ? (
              <div className="py-16 text-center text-[#9bb3e6] text-xs">
                Aún no hay momentos registrados. ¡Tus capturas, batallas, evoluciones y nacimientos aparecerán aquí!
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {save.albumMoments.map((m) => {
                  const badge = MOMENT_KIND_LABELS[m.kind] || MOMENT_KIND_LABELS.photo;
                  const dt = new Date(m.timestampMs);
                  const dateLabel = `${dt.toLocaleDateString()} · ${dt.toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}`;
                  return (
                    <div
                      key={m.id}
                      className="flex items-center gap-3 p-2.5 rounded-xl bg-[#182759] border-2 border-[#2f478f]"
                    >
                      <div className="w-14 h-14 rounded-xl bg-[#101b40] border border-[#3f5db0] flex items-center justify-center shrink-0">
                        <PokemonThumb dex={m.dex} isShiny={m.isShiny} size={50} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className={`px-1.5 py-0.5 rounded border text-[9px] font-bold ${badge.color}`}>
                            {badge.label}
                          </span>
                          {m.isShiny && (
                            <span className="px-1.5 py-0.5 rounded bg-amber-400/25 border border-amber-300 text-amber-200 text-[9px] font-bold">
                              ★ SHINY
                            </span>
                          )}
                        </div>
                        <div className="font-bold text-xs text-white truncate mt-1">{m.title}</div>
                        <div className="text-[11px] text-[#b4c8f2] leading-snug">{m.note}</div>
                        <div className="text-[9px] font-mono text-[#7f98d4] mt-1">{dateLabel}</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* DEDICATED POKÉMON DETAIL OVERLAY (Opens ONLY when tapping a Pokémon, with "X" to exit back to grid!) */}
        {selectedSpecies && (
          <div
            className="absolute inset-0 z-20 flex items-center justify-center p-3 sm:p-5 bg-[#070d1f]/82 backdrop-blur-xs"
            onClick={() => setSelectedDex(null)}
          >
            <div
              className="w-full max-w-lg max-h-[92%] rounded-2xl bg-[#162452] border-[3px] border-[#ffd026] shadow-2xl overflow-hidden flex flex-col"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Overlay Header with prominent X to close this Pokémon and pick another */}
              <div className="px-4 py-3 bg-[#0f1a3d] border-b-2 border-[#2c4382] flex items-center justify-between gap-2 shrink-0">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="text-xs font-mono font-bold text-[#8fa7de]">
                    #{String(selectedSpecies.dex).padStart(3, '0')}
                  </span>
                  <h3 className="font-display text-lg text-white truncate">
                    {selectedDiscovered ? selectedSpecies.name : 'Especie sin descubrir'}
                  </h3>
                  {selectedDiscovered && shinySet.has(selectedSpecies.dex) && (
                    <span className="px-1.5 py-0.5 rounded bg-amber-400/25 border border-amber-300 text-amber-200 text-[10px] font-bold">
                      ★ SHINY
                    </span>
                  )}
                </div>
                <button
                  onClick={() => {
                    sanctuaryAudio.tap();
                    setSelectedDex(null);
                  }}
                  aria-label="Cerrar ficha de Pokémon"
                  className="w-8 h-8 rounded-full bg-white border-2 border-[#0c1229] flex items-center justify-center text-[#e53935] hover:scale-105 cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4 stroke-[3]" />
                </button>
              </div>

              {/* Overlay Scrollable Content */}
              <div className="flex-1 overflow-y-auto p-4 space-y-3">
                {selectedDiscovered && selectedDetails ? (
                  <>
                    <div className="flex items-center gap-3.5 bg-[#101b40] border-2 border-[#324c94] rounded-xl p-3">
                      <div className="w-20 h-20 rounded-xl bg-[#1b2d69] border-2 border-[#4767ba] flex items-center justify-center shrink-0">
                        <PokemonThumb
                          dex={selectedSpecies.dex}
                          isShiny={shinySet.has(selectedSpecies.dex)}
                          size={74}
                        />
                      </div>
                      <div className="min-w-0 flex-1 space-y-1.5">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          {selectedSpecies.types.map((t) => (
                            <span
                              key={t}
                              className="px-2 py-0.5 rounded-md bg-[#24397a] border border-[#4c6bc2] text-[10px] font-bold text-sky-100 uppercase"
                            >
                              {t}
                            </span>
                          ))}
                          <span
                            className={`px-2 py-0.5 rounded-md border text-[10px] font-bold ${
                              TIER_LABELS[selectedSpecies.tier]?.color || ''
                            }`}
                          >
                            {TIER_LABELS[selectedSpecies.tier]?.label || selectedSpecies.tier}
                          </span>
                        </div>
                        <div className="text-[11px] text-[#b4c8f2]">
                          Hábitat ideal:{' '}
                          <strong className="text-emerald-300">{selectedDetails.theme}</strong>
                        </div>
                      </div>
                    </div>

                    {/* Individual Species / Shiny Grant Claim Buttons */}
                    {engine && (unclaimedSpeciesSet.has(selectedSpecies.dex) || unclaimedShinySet.has(selectedSpecies.dex)) && (
                      <div className="flex flex-wrap gap-2">
                        {unclaimedSpeciesSet.has(selectedSpecies.dex) && (
                          <button
                            onClick={() => engine.claimAlbumSpeciesGrant(selectedSpecies.dex)}
                            className="arcade-btn-gold flex-1 py-2 px-3 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer"
                          >
                            <Coins className="w-4 h-4" />
                            <span>Cobrar Beca de Especie (+65m)</span>
                          </button>
                        )}
                        {unclaimedShinySet.has(selectedSpecies.dex) && (
                          <button
                            onClick={() => engine.claimAlbumShinyGrant(selectedSpecies.dex)}
                            className="arcade-btn-gold flex-1 py-2 px-3 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer"
                          >
                            <Sparkles className="w-4 h-4" />
                            <span>Cobrar Beca ★ Shiny (+220m)</span>
                          </button>
                        )}
                      </div>
                    )}

                    {/* Gustos & Cuidados */}
                    <div className="bg-[#101b40] border border-[#2c4382] rounded-xl p-3 space-y-2 text-xs">
                      <div className="font-display text-sm text-[#ffd026] flex items-center gap-1.5">
                        <Heart className="w-4 h-4 text-rose-400" /> Gustos y Cuidados
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div className="bg-[#18285c] rounded-lg p-2 border border-[#2f478f]">
                          <div className="text-[10px] text-[#9bb3e6]">Recurso que produce</div>
                          <div className="font-bold text-amber-200 mt-0.5">
                            {selectedDetails.dropMat?.name || 'Recurso natural'}
                          </div>
                        </div>
                        <div className="bg-[#18285c] rounded-lg p-2 border border-[#2f478f]">
                          <div className="text-[10px] text-[#9bb3e6]">Comida favorita ★</div>
                          <div className="font-bold text-pink-200 mt-0.5">
                            {selectedDetails.favFood?.name || 'Bayas frescas'}
                          </div>
                        </div>
                        <div className="bg-[#18285c] rounded-lg p-2 border border-[#2f478f] col-span-2">
                          <div className="text-[10px] text-[#9bb3e6]">Comida que detesta ✕</div>
                          <div className="font-bold text-rose-300 mt-0.5">
                            {selectedDetails.hatedFood?.name || 'Ninguna detectada'}
                          </div>
                        </div>
                      </div>

                      {/* Ropa */}
                      <div className="bg-[#18285c] rounded-lg p-2 border border-[#2f478f]">
                        <div className="text-[10px] text-[#9bb3e6] mb-1">
                          Estilos de ropa (Boutique Nv.15+)
                        </div>
                        <div className="flex flex-wrap gap-1">
                          {selectedDetails.clothPrefs.lovedStyles.map((st) => (
                            <span
                              key={st}
                              className="px-1.5 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 text-[10px] font-bold"
                            >
                              ♥ {CLOTHING_STYLE_LABELS[st].label}
                            </span>
                          ))}
                          {selectedDetails.clothPrefs.hatedStyles.map((st) => (
                            <span
                              key={st}
                              className="px-1.5 py-0.5 rounded bg-rose-500/20 border border-rose-400/40 text-rose-200 text-[10px] font-bold"
                            >
                              ✕ {CLOTHING_STYLE_LABELS[st].label}
                            </span>
                          ))}
                        </div>
                      </div>

                      {/* Expediciones */}
                      <div className="bg-[#18285c] rounded-lg p-2 border border-[#2f478f]">
                        <div className="text-[10px] text-[#9bb3e6] mb-1">
                          Botín en Expediciones ({selectedDetails.loot.zoneName})
                        </div>
                        <div className="flex flex-wrap gap-1">
                          {[...selectedDetails.loot.primaryItems, ...selectedDetails.loot.bonusItems]
                            .slice(0, 6)
                            .map((mId) => (
                              <span
                                key={mId}
                                className="px-1.5 py-0.5 rounded bg-[#0f1a3d] border border-[#3a559e] text-[10px] text-amber-100 font-semibold"
                              >
                                {MATERIAL_MAP.get(mId)?.name || mId}
                              </span>
                            ))}
                        </div>
                      </div>
                    </div>

                    {/* Active Relationships with Penmates */}
                    {selectedDetails.relationships.length > 0 && (
                      <div className="bg-[#101b40] border border-[#2c4382] rounded-xl p-3 space-y-1.5">
                        <div className="text-[11px] font-bold text-[#ffd026] flex items-center gap-1.5">
                          <Users className="w-3.5 h-3.5" />
                          <span>Relaciones actuales en el recinto</span>
                        </div>
                        <div className="space-y-1">
                          {selectedDetails.relationships.slice(0, 6).map((rel, idx) => (
                            <div
                              key={idx}
                              className="flex items-center justify-between text-[11px] bg-[#18285c] rounded-lg px-2.5 py-1.5 border border-[#2f478f]"
                            >
                              <span className="text-white font-semibold truncate">
                                {rel.petName} ↔ {rel.otherName}
                              </span>
                              <span
                                className={`px-2 py-0.5 rounded border font-bold text-[10px] shrink-0 ${rel.meta.badgeClass}`}
                              >
                                {rel.meta.icon} {rel.meta.label} ({rel.score > 0 ? `+${rel.score}` : rel.score})
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Owned Pets of this Species */}
                    {selectedDetails.owned.length > 0 && (
                      <div className="bg-[#101b40] border border-[#2c4382] rounded-xl p-3">
                        <div className="text-[11px] font-bold text-[#9bb3e6] mb-1.5">
                          En tu Santuario ahora mismo ({selectedDetails.owned.length})
                        </div>
                        <div className="space-y-1.5">
                          {selectedDetails.owned.map((pet) => (
                            <button
                              key={pet.uid}
                              onClick={() => {
                                onFocusPet(pet.uid);
                                onClose();
                              }}
                              className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-[#1a2b63] hover:bg-[#233a82] border border-[#3d5bb0] text-xs text-white cursor-pointer"
                            >
                              <span className="font-bold truncate">
                                {pet.nickname} {pet.isShiny ? '★' : ''}
                              </span>
                              <span className="text-[10px] text-[#ffd026] font-mono">
                                Vínculo {Math.round(pet.bond)} · Ir →
                              </span>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </>
                ) : (
                  <div className="py-8 flex flex-col items-center justify-center text-center text-[#9bb3e6] space-y-3">
                    <div className="w-24 h-24 rounded-2xl bg-[#101b40] border-2 border-[#2f478f] flex items-center justify-center">
                      <div className="brightness-0 opacity-40">
                        <PokemonThumb dex={selectedSpecies.dex} size={76} />
                      </div>
                    </div>
                    <Star className="w-6 h-6 text-[#ffd026]" />
                    <div className="font-display text-base text-white">
                      Especie #{String(selectedSpecies.dex).padStart(3, '0')} aún sin registrar
                    </div>
                    <p className="text-xs max-w-xs leading-relaxed">
                      Descúbrelo combatiendo en el <strong>Campo de Batalla</strong>, capturando en la{' '}
                      <strong>Zona Salvaje</strong>, eclosionando huevos en la Guardería o acogiendo visitantes
                      en el Refugio.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
