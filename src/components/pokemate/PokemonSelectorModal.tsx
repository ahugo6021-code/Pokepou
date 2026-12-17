import React, { useMemo, useState } from 'react';
import { Search, Shuffle, Star, X } from 'lucide-react';
import { POKEDEX, TYPES, type TypeKey } from '../../game/pokedex';
import { deriveBasePersonality } from '../../pokemate/personality';
import { getPixelSpriteUrl } from '../../pokemate/spriteLoader';

interface PokemonSelectorModalProps {
  currentDex: number;
  favorites: number[];
  onClose: () => void;
  onSelectPokemon: (dex: number, keepMemory: boolean) => void;
  onToggleFavorite: (dex: number) => void;
}

const ALL_TYPES = Object.keys(TYPES) as TypeKey[];
const ALL_GENS = [1, 2, 3, 4, 5, 6, 7, 8, 9];

export const PokemonSelectorModal: React.FC<PokemonSelectorModalProps> = ({
  currentDex,
  favorites,
  onClose,
  onSelectPokemon,
  onToggleFavorite,
}) => {
  const [query, setQuery] = useState('');
  const [selectedType, setSelectedType] = useState<TypeKey | 'all'>('all');
  const [selectedGen, setSelectedGen] = useState<number | 'all'>('all');
  const [onlyFavs, setOnlyFavs] = useState(false);
  const [keepMemory, setKeepMemory] = useState(true);
  const [limit, setLimit] = useState(80);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return POKEDEX.filter((p) => {
      if (onlyFavs && !favorites.includes(p.dex)) return false;
      if (selectedType !== 'all' && !p.types.includes(selectedType)) return false;
      if (selectedGen !== 'all' && p.gen !== selectedGen) return false;
      if (q) {
        return p.name.toLowerCase().includes(q) || String(p.dex) === q || p.pad.includes(q);
      }
      return true;
    });
  }, [query, selectedType, selectedGen, onlyFavs, favorites]);

  const pickRandom = () => {
    const pool = filtered.length > 0 ? filtered : POKEDEX;
    const chosen = pool[Math.floor(Math.random() * pool.length)];
    onSelectPokemon(chosen.dex, keepMemory);
  };

  const visible = filtered.slice(0, limit);

  return (
    <div className="fixed inset-0 z-50 bg-[#070b1a]/80 backdrop-blur-xs flex items-center justify-center p-2.5 sm:p-5">
      <div className="w-full max-w-4xl max-h-[88vh] flex flex-col rounded-2xl border-[3px] border-[#0b1024] bg-[#141f42] shadow-[0_8px_0_#0b1024] overflow-hidden">
        {/* Header */}
        <div className="px-4 py-3 bg-[#1b2957] border-b-[3px] border-[#0b1024] flex items-center justify-between gap-2">
          <div>
            <h2 className="font-arcade text-lg text-[#ffd026]">
              Elegir Pokémon Protagonista ({POKEDEX.length} disponibles)
            </h2>
            <p className="text-xs text-slate-300">
              Cualquier Pokémon recibe personalidad propia coherente con sus tipos.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl border-2 border-[#0b1024] bg-rose-600 text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Filters */}
        <div className="p-3 bg-[#17244d] border-b-2 border-[#0b1024] space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 min-w-[180px]">
              <Search className="w-4 h-4 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setLimit(80);
                }}
                placeholder="Buscar por nombre o nº Pokédex (ej. Eevee, 25, Gengar)..."
                className="w-full pl-8 pr-3 py-1.5 rounded-lg border-2 border-[#0b1024] bg-[#0e1736] text-sm text-white"
              />
            </div>

            <select
              value={selectedType}
              onChange={(e) => {
                setSelectedType(e.target.value as TypeKey | 'all');
                setLimit(80);
              }}
              className="bg-[#0e1736] border-2 border-[#0b1024] rounded-lg px-2.5 py-1.5 text-xs text-white"
            >
              <option value="all">Todos los tipos</option>
              {ALL_TYPES.map((t) => (
                <option key={t} value={t}>{TYPES[t].name}</option>
              ))}
            </select>

            <select
              value={selectedGen}
              onChange={(e) => {
                setSelectedGen(e.target.value === 'all' ? 'all' : Number(e.target.value));
                setLimit(80);
              }}
              className="bg-[#0e1736] border-2 border-[#0b1024] rounded-lg px-2.5 py-1.5 text-xs text-white"
            >
              <option value="all">Todas las Gen (1-9)</option>
              {ALL_GENS.map((g) => (
                <option key={g} value={g}>Gen {g}</option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => setOnlyFavs((v) => !v)}
              className={`px-2.5 py-1.5 rounded-lg border-2 border-[#0b1024] font-arcade text-xs inline-flex items-center gap-1 cursor-pointer ${
                onlyFavs ? 'bg-[#ffd026] text-[#0b1024]' : 'bg-[#0e1736] text-slate-200'
              }`}
            >
              <Star className="w-3.5 h-3.5" /> Favoritos
            </button>

            <button
              type="button"
              onClick={pickRandom}
              className="px-2.5 py-1.5 rounded-lg border-2 border-[#0b1024] bg-[#52e06b] text-[#0b1024] font-arcade text-xs inline-flex items-center gap-1 cursor-pointer"
            >
              <Shuffle className="w-3.5 h-3.5" /> Aleatorio
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={keepMemory}
                onChange={(e) => setKeepMemory(e.target.checked)}
                className="accent-[#ffd026]"
              />
              <span>Conservar memoria e historial al cambiar de Pokémon</span>
            </label>
            <span className="font-num text-sky-300">{filtered.length} resultados</span>
          </div>
        </div>

        {/* Grid of Pokémon */}
        <div className="flex-1 overflow-y-auto p-3">
          <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-2">
            {visible.map((p) => {
              const isCurrent = p.dex === currentDex;
              const isFav = favorites.includes(p.dex);
              const personality = deriveBasePersonality(p);
              return (
                <div
                  key={p.dex}
                  className={`relative p-2 rounded-xl border-2 flex flex-col items-center text-center transition-transform hover:-translate-y-0.5 ${
                    isCurrent
                      ? 'border-[#ffd026] bg-[#243978]'
                      : 'border-[#0b1024] bg-[#1b2957]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onToggleFavorite(p.dex)}
                    className={`absolute top-1.5 right-1.5 p-1 rounded cursor-pointer ${
                      isFav ? 'text-[#ffd026]' : 'text-slate-500 hover:text-slate-300'
                    }`}
                    title="Favorito"
                  >
                    <Star className={`w-3.5 h-3.5 ${isFav ? 'fill-current' : ''}`} />
                  </button>
                  <span className="self-start text-[10px] font-num text-slate-400">#{p.pad}</span>
                  <img
                    src={getPixelSpriteUrl(p.dex, false)}
                    alt={p.name}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    className="w-16 h-16 object-contain"
                    style={{ imageRendering: 'pixelated' }}
                  />
                  <div className="font-arcade text-xs text-white truncate w-full">{p.name}</div>
                  <div className="flex items-center justify-center gap-1 mt-0.5">
                    {p.types.map((t) => (
                      <span
                        key={t}
                        style={{ backgroundColor: TYPES[t]?.hex || '#64748b' }}
                        className="px-1.5 py-0.2 rounded text-[9px] font-bold text-[#0b1024]"
                      >
                        {TYPES[t]?.name || t}
                      </span>
                    ))}
                  </div>
                  <div className="text-[9px] text-slate-300 mt-0.5 truncate w-full">{personality.label}</div>
                  <button
                    type="button"
                    onClick={() => onSelectPokemon(p.dex, keepMemory)}
                    className={`mt-1.5 w-full py-1 rounded-lg border-2 border-[#0b1024] font-arcade text-[11px] cursor-pointer ${
                      isCurrent ? 'bg-[#52e06b] text-[#0b1024]' : 'bg-[#ffd026] text-[#0b1024]'
                    }`}
                  >
                    {isCurrent ? '✓ Actual' : 'Elegir'}
                  </button>
                </div>
              );
            })}
          </div>

          {filtered.length > limit && (
            <div className="mt-4 text-center">
              <button
                type="button"
                onClick={() => setLimit((l) => l + 100)}
                className="px-5 py-2 rounded-xl border-2 border-[#0b1024] bg-[#38bdf8] text-[#0b1024] font-arcade text-xs cursor-pointer"
              >
                Cargar más Pokémon ({filtered.length - limit} restantes)
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
