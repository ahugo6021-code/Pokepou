import React, { useMemo, useState } from 'react';
import { Check, Search, Sparkles, User, X } from 'lucide-react';
import { POKEDEX } from '../../game/pokedex';
import type { PlayerProfile } from '../../farm/types';
import { PokemonThumb } from './PokemonThumb';

interface AvatarPickerModalProps {
  profile: PlayerProfile;
  discoveredDexes: number[];
  onSave: (name: string, avatarDex: number, avatarShiny: boolean) => void;
  onClose: () => void;
}

export const AvatarPickerModal: React.FC<AvatarPickerModalProps> = ({
  profile,
  discoveredDexes,
  onSave,
  onClose,
}) => {
  const [name, setName] = useState(profile.name);
  const [selectedDex, setSelectedDex] = useState(profile.avatarDex);
  const [shiny, setShiny] = useState(profile.avatarShiny);
  const [query, setQuery] = useState('');
  const [onlyDiscovered, setOnlyDiscovered] = useState(false);

  const discoveredSet = useMemo(() => new Set(discoveredDexes), [discoveredDexes]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return POKEDEX.filter((sp) => {
      if (onlyDiscovered && !discoveredSet.has(sp.dex)) return false;
      if (!q) return true;
      return sp.name.toLowerCase().includes(q) || String(sp.dex).includes(q);
    }).slice(0, 120);
  }, [query, onlyDiscovered, discoveredSet]);

  const selectedSpecies = useMemo(
    () => POKEDEX.find((p) => p.dex === selectedDex) || POKEDEX[0],
    [selectedDex]
  );

  const handleConfirm = () => {
    onSave(name.trim() || 'Cuidador', selectedDex, shiny);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2.5 bg-[#070d1f]/82 backdrop-blur-sm">
      <div className="w-full max-w-2xl arcade-window rounded-2xl overflow-hidden flex flex-col max-h-[92dvh] text-white">
        {/* Header */}
        <div className="px-4 py-2.5 bg-gradient-to-r from-[#357ae8] to-[#1e54ba] border-b-[3px] border-[#0a1026] flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-black/25 border-2 border-white/30 flex items-center justify-center shrink-0">
              <User className="w-5 h-5 text-[#ffd026]" />
            </div>
            <div className="min-w-0">
              <h2 className="font-arcade arcade-text text-lg text-white leading-tight truncate">
                Perfil y Avatar del Cuidador
              </h2>
              <p className="text-[11px] text-white/90 font-semibold truncate">
                Elige cualquier Pokémon de la Pokédex como tu foto de perfil
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Cerrar selector de avatar"
            className="w-8 h-8 rounded-full bg-white border-2 border-[#0c1229] flex items-center justify-center text-[#e53935] cursor-pointer shrink-0"
          >
            <X className="w-4 h-4 stroke-[3]" />
          </button>
        </div>

        {/* Profile Preview & Name Input */}
        <div className="p-3.5 bg-[#111b40] border-b-2 border-[#2a3f78] flex flex-wrap items-center gap-3 shrink-0">
          <div className="relative w-16 h-16 rounded-2xl bg-[#1d2d66] border-[3px] border-[#ffd026] flex items-center justify-center shrink-0 shadow-lg">
            <PokemonThumb dex={selectedDex} isShiny={shiny} size={56} />
            {shiny && (
              <span className="absolute -top-1.5 -right-1.5 w-6 h-6 rounded-full bg-[#ffd026] border-2 border-[#0c1229] flex items-center justify-center text-[#111b40]">
                <Sparkles className="w-3.5 h-3.5" />
              </span>
            )}
          </div>

          <div className="flex-1 min-w-[180px] space-y-1.5">
            <label className="block text-[11px] font-bold text-[#9dd6ff]">
              Nombre de cuidador/a
            </label>
            <input
              type="text"
              maxLength={18}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Tu nombre..."
              className="w-full rounded-xl border-2 border-[#3852a3] focus:border-[#ffd026] bg-[#0a122e] px-3 py-1.5 text-sm font-bold text-white focus:outline-none"
            />
            <div className="flex flex-wrap items-center gap-2 text-[11px]">
              <span className="text-[#c5d7fa]">
                Seleccionado: <strong className="text-[#ffd026]">{selectedSpecies?.name}</strong> (#
                {selectedDex})
              </span>
              <button
                type="button"
                onClick={() => setShiny((s) => !s)}
                className={`px-2.5 py-0.5 rounded-lg border-2 font-extrabold flex items-center gap-1 cursor-pointer transition-colors ${
                  shiny
                    ? 'bg-[#ffd026] text-[#111b40] border-white'
                    : 'bg-[#1a295c] text-[#cde0ff] border-[#3852a3]'
                }`}
              >
                <Sparkles className="w-3 h-3" />
                <span>{shiny ? 'Versión Shiny ★' : 'Versión Normal'}</span>
              </button>
            </div>
          </div>

          <button
            onClick={handleConfirm}
            className="arcade-btn-green rounded-xl px-4 py-2.5 font-arcade text-sm font-bold flex items-center gap-1.5 cursor-pointer shrink-0"
          >
            <Check className="w-4 h-4 stroke-[3]" />
            <span>Guardar</span>
          </button>
        </div>

        {/* Search & Filter */}
        <div className="px-3.5 py-2.5 bg-[#152250] border-b border-[#2a3f78] flex flex-wrap items-center gap-2 shrink-0">
          <div className="relative flex-1 min-w-[180px]">
            <Search className="w-4 h-4 text-[#8ea6d9] absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar Pokémon por nombre o número..."
              className="w-full rounded-xl border-2 border-[#2e458c] focus:border-[#ffd026] bg-[#0b1330] pl-8 pr-3 py-1.5 text-xs font-semibold text-white focus:outline-none"
            />
          </div>
          <button
            type="button"
            onClick={() => setOnlyDiscovered((v) => !v)}
            className={`px-3 py-1.5 rounded-xl border-2 text-xs font-bold cursor-pointer ${
              onlyDiscovered
                ? 'bg-[#357ae8] border-[#9dd6ff] text-white'
                : 'bg-[#0d1536] border-[#2e458c] text-[#b4c8f2]'
            }`}
          >
            Solo descubiertos ({discoveredDexes.length})
          </button>
        </div>

        {/* Pokémon Avatar Grid */}
        <div className="p-3 bg-[#16224c] overflow-y-auto flex-1">
          <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
            {filtered.map((sp) => {
              const active = sp.dex === selectedDex;
              return (
                <button
                  key={sp.dex}
                  type="button"
                  onClick={() => setSelectedDex(sp.dex)}
                  className={`p-2 rounded-xl border-2 flex flex-col items-center gap-1 transition-all cursor-pointer ${
                    active
                      ? 'bg-[#2a4594] border-[#ffd026] ring-2 ring-[#ffd026]/45'
                      : 'bg-[#101a3d] border-[#293d7d] hover:border-[#5574cc]'
                  }`}
                >
                  <PokemonThumb dex={sp.dex} isShiny={shiny} size={42} />
                  <div className="text-[10px] font-bold text-white truncate max-w-full">
                    {sp.name}
                  </div>
                </button>
              );
            })}
          </div>
          {filtered.length === 0 && (
            <div className="py-10 text-center text-xs text-[#9eb5e6]">
              No se encontró ningún Pokémon con ese filtro.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
