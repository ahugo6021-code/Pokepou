import React, { useMemo, useState } from 'react';
import { ArrowLeft, Check, Search, Sparkles } from 'lucide-react';
import { POKEDEX, POKEDEX_MAP, TYPES, type TypeKey } from '../../game/pokedex';
import { getBaseDex, getEvolutionTargets } from '../../game/evolutions';
import type { PetGender } from '../../pet/types';
import { PixelPokemonSprite } from './PixelPokemonSprite';
import { PixelPortrait } from './PixelPortrait';

interface StarterPickerScreenProps {
  onConfirmStarter: (config: {
    dex: number;
    nickname: string;
    gender: PetGender;
    playerName: string;
  }) => void;
}

// ONLY first evolutionary stage Pokémon + single-stage Pokémon with no evolutions!
const ELIGIBLE_BASE_POKEMON = POKEDEX.filter((sp) => getBaseDex(sp.dex) === sp.dex);

const POPULAR_STARTERS = [
  172, 1, 4, 7, 92, 133, 174, 52, 54, 150, 151, 152, 155, 158, 175, 252, 255, 258,
  280, 387, 390, 393, 447, 495, 498, 501, 650, 653, 656, 722, 725, 728, 778,
  810, 813, 816, 906, 909, 912,
];
const POPULAR_SET = new Set(POPULAR_STARTERS);

const OFFICIAL_STARTER_SET = new Set([
  1, 4, 7, 172, 133, 152, 155, 158, 252, 255, 258, 387, 390, 393,
  495, 498, 501, 650, 653, 656, 722, 725, 728, 810, 813, 816, 906, 909, 912,
]);

const TIER_META: Record<string, { label: string; color: string; border: string }> = {
  inicial: { label: 'INICIAL', color: '#4ade80', border: '#22c55e' },
  common: { label: 'COMÚN', color: '#cbd5e1', border: '#64748b' },
  rare: { label: 'RARO', color: '#38bdf8', border: '#0284c7' },
  epic: { label: 'ÉPICO', color: '#c084fc', border: '#9333ea' },
  legendary: { label: 'LEGENDARIO', color: '#facc15', border: '#ca8a04' },
};

function getTierMeta(dex: number, tier: string) {
  if (OFFICIAL_STARTER_SET.has(dex)) return TIER_META.inicial;
  return TIER_META[tier.toLowerCase()] || TIER_META.common;
}

export const StarterPickerScreen: React.FC<StarterPickerScreenProps> = ({
  onConfirmStarter,
}) => {
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | TypeKey>('all');
  const [genFilter, setGenFilter] = useState<'all' | number>('all');
  const [rarityFilter, setRarityFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'dex' | 'name'>('dex');
  const [quickTab, setQuickTab] = useState<'todos' | 'iniciales' | 'populares'>('todos');
  const [visibleLimit, setVisibleLimit] = useState(96);

  const [selectedDex, setSelectedDex] = useState<number>(1);
  const [step, setStep] = useState<'pick' | 'customize'>('pick');
  const [nickname, setNickname] = useState('Bulbasaur');
  const [gender, setGender] = useState<PetGender>('macho');
  const [playerName, setPlayerName] = useState('');

  const selectedSpecies = POKEDEX_MAP.get(selectedDex) || ELIGIBLE_BASE_POKEMON[0];

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    let list = ELIGIBLE_BASE_POKEMON.filter((sp) => {
      if (quickTab === 'iniciales' && !OFFICIAL_STARTER_SET.has(sp.dex)) return false;
      if (quickTab === 'populares' && !POPULAR_SET.has(sp.dex)) return false;
      if (typeFilter !== 'all' && !sp.types.includes(typeFilter)) return false;
      if (genFilter !== 'all' && sp.gen !== genFilter) return false;
      if (rarityFilter !== 'all') {
        if (rarityFilter === 'inicial' && !OFFICIAL_STARTER_SET.has(sp.dex)) return false;
        if (rarityFilter !== 'inicial' && sp.tier !== rarityFilter) return false;
      }
      if (q && !sp.name.toLowerCase().includes(q) && !String(sp.dex).includes(q)) return false;
      return true;
    });
    if (sortBy === 'name') {
      list = [...list].sort((a, b) => a.name.localeCompare(b.name));
    }
    return list;
  }, [search, typeFilter, genFilter, rarityFilter, sortBy, quickTab]);

  const displayed = filtered.slice(0, visibleLimit);

  const evoChainPreview = useMemo(() => {
    const next1 = getEvolutionTargets(selectedDex);
    if (next1.length === 0) return [];
    const names: string[] = [];
    for (const d1 of next1.slice(0, 3)) {
      const sp1 = POKEDEX_MAP.get(d1);
      if (sp1) names.push(sp1.name);
      const next2 = getEvolutionTargets(d1);
      for (const d2 of next2.slice(0, 1)) {
        const sp2 = POKEDEX_MAP.get(d2);
        if (sp2 && !names.includes(sp2.name)) names.push(sp2.name);
      }
    }
    return names;
  }, [selectedDex]);

  const handleSelectCard = (dex: number) => {
    const sp = POKEDEX_MAP.get(dex);
    setSelectedDex(dex);
    if (sp) setNickname(sp.name);
  };

  const handleContinue = () => {
    setNickname((prev) => prev.trim() || selectedSpecies.name);
    setStep('customize');
  };

  return (
    <div className="h-[100dvh] w-full bg-[#242847] text-white flex items-center justify-center p-2 sm:p-4 overflow-hidden">
      <div className="w-full max-w-6xl h-full max-h-[96dvh] bg-[#2a2f52] rounded-2xl border-[3px] border-[#4e5585] shadow-[0_12px_40px_rgba(10,12,28,0.55)] flex flex-col overflow-hidden">
        {step === 'pick' ? (
          <>
            {/* HEADER BAR */}
            <div className="shrink-0 px-3.5 sm:px-5 py-3 bg-[#3b4069] border-b-2 border-[#252947] flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-full bg-[#fbf4e3] border-2 border-[#252947] flex items-center justify-center shrink-0">
                  <Sparkles className="w-5 h-5 text-[#d97706]" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-baseline gap-2.5">
                    <h1 className="font-pixel text-xl sm:text-2xl font-bold tracking-tight text-white">
                      Elige tu Pokémon inicial
                    </h1>
                    <span className="font-num text-xs sm:text-sm text-[#cbd5e1] font-semibold">
                      {filtered.length}/{ELIGIBLE_BASE_POKEMON.length}
                    </span>
                  </div>
                  <p className="text-[11px] sm:text-xs text-[#c7d2fe] truncate">
                    Solo primera etapa evolutiva y Pokémon únicos · Evolucionará al subir de nivel
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <div className="hidden sm:flex items-center gap-2 px-2.5 py-1 bg-[#252947] border border-[#f5c956]/60 rounded-xl">
                  <PixelPortrait
                    dex={selectedSpecies.dex}
                    alt={selectedSpecies.name}
                    sizePx={28}
                    shape="square"
                  />
                  <span className="font-pixel text-xs font-bold text-[#fde047]">
                    {selectedSpecies.name}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleContinue}
                  className="px-4 sm:px-5 py-2 rounded-xl cozy-gold-btn font-pixel font-bold text-xs sm:text-sm cursor-pointer whitespace-nowrap"
                >
                  Elegir a {selectedSpecies.name}
                </button>
              </div>
            </div>

            {/* FILTER TOOLBAR */}
            <div className="shrink-0 px-3 sm:px-4 py-2.5 bg-[#30355b] border-b border-[#252947] flex flex-wrap items-center gap-1.5 sm:gap-2">
              <div className="relative flex-1 min-w-[140px] max-w-[220px]">
                <Search className="w-3.5 h-3.5 text-[#94a3b8] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setVisibleLimit(96);
                  }}
                  placeholder="Buscar Pokémon..."
                  className="w-full h-9 pl-8 pr-2.5 rounded-xl bg-[#222645] border border-[#4a5182] text-xs text-white placeholder-[#94a3b8] focus:outline-none focus:border-[#f5c956]"
                />
              </div>

              <select
                value={typeFilter}
                onChange={(e) => {
                  setTypeFilter(e.target.value as 'all' | TypeKey);
                  setVisibleLimit(96);
                }}
                aria-label="Filtrar por tipo"
                className="h-9 px-2.5 rounded-xl bg-[#222645] border border-[#4a5182] text-xs text-[#e2e8f0] focus:outline-none focus:border-[#f5c956]"
              >
                <option value="all">Todos los tipos</option>
                {(Object.keys(TYPES) as TypeKey[]).map((t) => (
                  <option key={t} value={t}>
                    {TYPES[t].name}
                  </option>
                ))}
              </select>

              <select
                value={genFilter === 'all' ? 'all' : String(genFilter)}
                onChange={(e) => {
                  setGenFilter(e.target.value === 'all' ? 'all' : Number(e.target.value));
                  setVisibleLimit(96);
                }}
                aria-label="Filtrar por generación"
                className="h-9 px-2.5 rounded-xl bg-[#222645] border border-[#4a5182] text-xs text-[#e2e8f0] focus:outline-none focus:border-[#f5c956]"
              >
                <option value="all">Todas las gens</option>
                {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((g) => (
                  <option key={g} value={g}>
                    Gen {g}
                  </option>
                ))}
              </select>

              <select
                value={rarityFilter}
                onChange={(e) => {
                  setRarityFilter(e.target.value);
                  setVisibleLimit(96);
                }}
                aria-label="Filtrar por rareza"
                className="h-9 px-2.5 rounded-xl bg-[#222645] border border-[#4a5182] text-xs text-[#e2e8f0] focus:outline-none focus:border-[#f5c956] hidden sm:block"
              >
                <option value="all">Todas las rarezas</option>
                <option value="inicial">Inicial</option>
                <option value="common">Común</option>
                <option value="rare">Raro</option>
                <option value="epic">Épico</option>
                <option value="legendary">Legendario</option>
              </select>

              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as 'dex' | 'name')}
                aria-label="Ordenar Pokémon"
                className="h-9 px-2.5 rounded-xl bg-[#222645] border border-[#4a5182] text-xs text-[#e2e8f0] focus:outline-none focus:border-[#f5c956] hidden md:block"
              >
                <option value="dex">Orden: Pokédex</option>
                <option value="name">Orden: A-Z</option>
              </select>

              <div className="flex items-center gap-1 ml-auto">
                {(
                  [
                    { id: 'todos', label: 'Todos' },
                    { id: 'iniciales', label: 'Iniciales' },
                    { id: 'populares', label: 'Favoritos' },
                  ] as const
                ).map((tab) => {
                  const active = quickTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => {
                        setQuickTab(tab.id);
                        setVisibleLimit(96);
                      }}
                      className={`h-9 px-3 rounded-xl text-xs font-pixel font-bold border transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#f5c956] text-[#3a260a] border-[#c88d22]'
                          : 'bg-[#222645] text-[#cbd5e1] border-[#4a5182] hover:bg-[#383e69]'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* BASE-STAGE POKÉDEX GRID */}
            <div className="flex-1 min-h-0 overflow-y-auto p-2.5 sm:p-3.5 bg-[#232746]">
              {displayed.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center py-12 text-[#cbd5e1]">
                  <p className="font-pixel text-base text-white">No hay Pokémon con ese filtro</p>
                  <button
                    type="button"
                    onClick={() => {
                      setSearch('');
                      setTypeFilter('all');
                      setGenFilter('all');
                      setRarityFilter('all');
                      setQuickTab('todos');
                    }}
                    className="mt-3 px-4 py-2 rounded-xl cozy-gold-btn font-pixel font-bold text-xs cursor-pointer"
                  >
                    Ver todos los {ELIGIBLE_BASE_POKEMON.length} Pokémon iniciales
                  </button>
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-2">
                    {displayed.map((sp) => {
                      const selected = sp.dex === selectedDex;
                      const tier = getTierMeta(sp.dex, sp.tier);
                      return (
                        <button
                          key={sp.dex}
                          type="button"
                          onClick={() => handleSelectCard(sp.dex)}
                          onDoubleClick={() => {
                            handleSelectCard(sp.dex);
                            setStep('customize');
                          }}
                          style={{
                            borderColor: selected ? '#f5c956' : '#3d4473',
                            borderBottomColor: selected ? '#c88d22' : tier.border,
                          }}
                          className={`group relative flex flex-col items-center p-2 pt-2.5 rounded-xl bg-[#2f355c] hover:bg-[#3a4170] border-2 border-b-[3px] transition-all cursor-pointer text-center ${
                            selected
                              ? 'ring-2 ring-[#f5c956] bg-[#3b4273]'
                              : ''
                          }`}
                        >
                          <span className="absolute top-1 left-1.5 font-num text-[9px] text-[#9aa7d4]">
                            #{sp.pad}
                          </span>
                          {selected && (
                            <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-[#f5c956] text-[#3a260a] flex items-center justify-center">
                              <Check className="w-3 h-3 stroke-[3]" />
                            </span>
                          )}

                          <div className="mb-1.5 group-hover:scale-105 transition-transform">
                            <PixelPortrait
                              dex={sp.dex}
                              alt={sp.name}
                              sizePx={58}
                              shape="square"
                              selected={selected}
                              lazy
                            />
                          </div>

                          <div className="w-full font-pixel font-bold text-xs text-white truncate leading-tight">
                            {sp.name}
                          </div>

                          <div className="flex items-center justify-center gap-1 mt-1 mb-1">
                            {sp.types.map((t) => (
                              <span
                                key={t}
                                title={TYPES[t].name}
                                style={{ backgroundColor: TYPES[t].hex }}
                                className="h-[4px] w-4 rounded-xs block"
                              />
                            ))}
                          </div>

                          <div
                            style={{ color: tier.color }}
                            className="font-pixel text-[9px] font-bold tracking-wider uppercase"
                          >
                            {tier.label}
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {filtered.length > visibleLimit && (
                    <div className="flex justify-center pt-4 pb-2">
                      <button
                        type="button"
                        onClick={() => setVisibleLimit((v) => v + 96)}
                        className="px-5 py-2.5 rounded-xl bg-[#383f6e] hover:bg-[#444c82] border-2 border-[#6a74b0] text-xs font-pixel font-bold text-[#e2e8f0] cursor-pointer"
                      >
                        Cargar más Pokémon ({filtered.length - visibleLimit} restantes)
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>
          </>
        ) : (
          /* STEP 2: CUSTOMIZE NICKNAME, GENDER & TRAINER NAME */
          <div className="flex-1 min-h-0 flex flex-col overflow-y-auto bg-[#fbf4e3] text-[#35324a]">
            <div className="shrink-0 px-4 py-3 bg-[#3b4069] border-b-2 border-[#252947] flex items-center justify-between">
              <button
                type="button"
                onClick={() => setStep('pick')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl cozy-cream-btn text-xs font-pixel font-bold cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Cambiar Pokémon</span>
              </button>
              <span className="font-pixel text-sm font-bold text-[#fde047]">
                Personaliza a tu compañero
              </span>
            </div>

            <div className="flex-1 flex flex-col md:flex-row items-center justify-center gap-6 p-5 sm:p-8 max-w-4xl mx-auto w-full">
              {/* Left: Crisp Live Animated Preview (never clipped!) */}
              <div className="flex flex-col items-center bg-[#f3e9d2] border-2 border-[#d8c7a3] rounded-2xl p-5 w-full md:w-[320px] shrink-0">
                <div className="w-48 h-48 rounded-full bg-[#e6f3d8] border-[3px] border-[#b59c72] flex items-center justify-center overflow-hidden">
                  <PixelPokemonSprite
                    dex={selectedSpecies.dex}
                    isSleeping={false}
                    isDirty={false}
                    isExcited={true}
                    soapLevel={0}
                    enableWander={false}
                    sizePx={184}
                  />
                </div>
                <h2 className="mt-3 font-pixel text-2xl font-bold text-[#2f2c44]">
                  {nickname.trim() || selectedSpecies.name}
                </h2>
                <p className="text-xs text-[#69637d] font-pixel">
                  #{selectedSpecies.pad} {selectedSpecies.name} · Gen {selectedSpecies.gen}
                </p>
                <div className="flex items-center gap-1.5 mt-2">
                  {selectedSpecies.types.map((t) => (
                    <span
                      key={t}
                      style={{ backgroundColor: TYPES[t].hex }}
                      className="px-2.5 py-0.5 rounded-lg text-[11px] font-pixel font-bold text-[#1f1c2e]"
                    >
                      {TYPES[t].name}
                    </span>
                  ))}
                </div>
                {evoChainPreview.length > 0 ? (
                  <p className="mt-3 text-[11px] text-[#3f6f35] font-semibold text-center">
                    Evoluciona al subir de nivel: {evoChainPreview.join(' → ')}
                  </p>
                ) : (
                  <p className="mt-3 text-[11px] text-[#69637d] text-center">
                    Pokémon de etapa única
                  </p>
                )}
              </div>

              {/* Right: Nickname, Gender & Trainer Name Form */}
              <div className="flex-1 w-full space-y-4 bg-[#fffaf0] border-2 border-[#d8c7a3] rounded-2xl p-5">
                <div>
                  <label className="block font-pixel text-xs font-bold text-[#4a4463] mb-1.5">
                    Nombre o apodo de tu Pokémon
                  </label>
                  <input
                    type="text"
                    maxLength={22}
                    value={nickname}
                    onChange={(e) => setNickname(e.target.value)}
                    placeholder={selectedSpecies.name}
                    className="w-full h-11 px-3.5 rounded-xl bg-[#fbf4e3] border-2 border-[#d5c39f] text-sm font-pixel text-[#2f2c44] focus:outline-none focus:border-[#c88d22]"
                  />
                </div>

                <div>
                  <label className="block font-pixel text-xs font-bold text-[#4a4463] mb-1.5">
                    Género
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {(
                      [
                        { id: 'macho', label: 'Macho ♂', accent: '#38bdf8' },
                        { id: 'hembra', label: 'Hembra ♀', accent: '#f472b6' },
                        { id: 'ninguno', label: 'Sin género', accent: '#94a3b8' },
                      ] as const
                    ).map((opt) => {
                      const active = gender === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setGender(opt.id)}
                          style={{
                            borderColor: active ? opt.accent : '#d5c39f',
                            backgroundColor: active ? '#3b4069' : '#fbf4e3',
                            color: active ? '#ffffff' : '#4a4463',
                          }}
                          className="h-11 px-2 rounded-xl border-2 font-pixel text-xs font-bold cursor-pointer transition-colors"
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="block font-pixel text-xs font-bold text-[#4a4463] mb-1.5">
                    Tu nombre (opcional, así te llamará en el chat)
                  </label>
                  <input
                    type="text"
                    maxLength={20}
                    value={playerName}
                    onChange={(e) => setPlayerName(e.target.value)}
                    placeholder="Ej: Álex"
                    className="w-full h-11 px-3.5 rounded-xl bg-[#fbf4e3] border-2 border-[#d5c39f] text-sm font-pixel text-[#2f2c44] focus:outline-none focus:border-[#3b4069]"
                  />
                </div>

                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() =>
                      onConfirmStarter({
                        dex: selectedSpecies.dex,
                        nickname: nickname.trim() || selectedSpecies.name,
                        gender,
                        playerName: playerName.trim(),
                      })
                    }
                    className="w-full h-12 rounded-xl cozy-green-btn font-pixel font-bold text-base cursor-pointer"
                  >
                    ¡Comenzar aventura con {nickname.trim() || selectedSpecies.name}!
                  </button>
                  <p className="mt-2 text-[11px] text-[#69637d] text-center">
                    Este será tu compañero permanente del Nivel 1 al 100.
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
