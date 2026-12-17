import React, { useMemo, useState } from 'react';
import { Check, Sparkles, User, X } from 'lucide-react';
import { getPortraitUrl, POKEDEX, POKEDEX_MAP, TYPES } from '../game/pokedex';
import type { ProgressionData, TypeKey } from '../game/types';

interface AvatarModalProps {
  progression: ProgressionData;
  onSaveAvatar: (dex: number, shiny: boolean, playerName: string) => void;
  onClose: () => void;
}

export const AvatarModal: React.FC<AvatarModalProps> = ({
  progression,
  onSaveAvatar,
  onClose,
}) => {
  const [selectedDex, setSelectedDex] = useState<number>(progression.playerAvatarDex || 251);
  const [shiny, setShiny] = useState<boolean>(progression.playerAvatarShiny);
  const [nameInput, setNameInput] = useState<string>(progression.playerName || 'Entrenador');
  const [query, setQuery] = useState('');
  const [genFilter, setGenFilter] = useState<string>('ALL');
  const [typeFilter, setTypeFilter] = useState<'ALL' | TypeKey>('ALL');
  const [visibleLimit, setVisibleLimit] = useState(80);

  const selectedSpecies = POKEDEX_MAP.get(selectedDex) || POKEDEX_MAP.get(251)!;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return POKEDEX.filter((pk) => {
      if (genFilter !== 'ALL' && String(pk.gen) !== genFilter) return false;
      if (typeFilter !== 'ALL' && !pk.types.includes(typeFilter)) return false;
      if (q) {
        return (
          pk.name.toLowerCase().includes(q) ||
          String(pk.dex).includes(q) ||
          pk.pad.includes(q)
        );
      }
      return true;
    });
  }, [query, genFilter, typeFilter]);

  const slice = filtered.slice(0, visibleLimit);

  const handleSave = () => {
    const cleanName = nameInput.trim().slice(0, 18) || 'Entrenador';
    onSaveAvatar(selectedDex, shiny, cleanName);
    onClose();
  };

  return (
    <div className="pv-panel pv-sheet max-w-3xl w-full h-[88vh] flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between gap-2 pb-2 border-b border-white/10">
        <div className="flex items-center gap-2 min-w-0">
          <User className="w-4 h-4 text-amber-300 shrink-0" />
          <h2 className="font-display text-sm sm:text-base font-bold text-slate-50 truncate">
            Icono y Perfil de Jugador
          </h2>
        </div>
        <button type="button" onClick={onClose} className="pv-icon pv-btn" aria-label="Cerrar">
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Live Preview + Nickname + Shiny Toggle */}
      <div className="pv-card p-3 mt-2.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div
            className={`relative w-14 h-14 rounded-2xl overflow-hidden border-2 shrink-0 bg-black/55 ${
              shiny
                ? 'border-amber-300 shadow-[0_0_16px_rgba(251,191,36,0.45)]'
                : 'border-sky-400/50'
            }`}
          >
            <img
              src={getPortraitUrl(selectedSpecies.pad, shiny)}
              alt={selectedSpecies.name}
              crossOrigin="anonymous"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
              style={{ imageRendering: 'pixelated' }}
            />
            {shiny && (
              <span className="absolute top-0.5 right-0.5 text-[11px] text-amber-300 drop-shadow font-bold leading-none">
                ★
              </span>
            )}
          </div>

          <div className="min-w-0">
            <label className="block text-[10px] uppercase tracking-wider text-slate-400 font-semibold mb-1">
              Nombre de entrenador
            </label>
            <input
              type="text"
              maxLength={18}
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              placeholder="Tu nombre..."
              className="pv-input py-1 px-2.5 text-xs font-semibold w-44 sm:w-52"
            />
            <div className="text-[10px] text-slate-400 mt-1">
              Icono: <span className="text-slate-100 font-semibold">{selectedSpecies.name}</span>
              {shiny ? <span className="text-amber-300 font-bold"> · Shiny ★</span> : ' · Normal'}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 ml-auto">
          <div className="flex rounded-xl bg-black/45 p-1 border border-white/10">
            <button
              type="button"
              onClick={() => setShiny(false)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                !shiny ? 'bg-slate-100 text-slate-950' : 'text-slate-300 hover:text-white'
              }`}
            >
              Normal
            </button>
            <button
              type="button"
              onClick={() => setShiny(true)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer transition-colors ${
                shiny
                  ? 'bg-gradient-to-r from-amber-400 to-yellow-300 text-slate-950'
                  : 'text-amber-300/80 hover:text-amber-200'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Shiny ★</span>
            </button>
          </div>

          <button
            type="button"
            onClick={handleSave}
            className="pv-play-btn px-4 py-2 text-xs font-bold text-white cursor-pointer flex items-center gap-1.5"
          >
            <Check className="w-3.5 h-3.5" />
            <span>Guardar</span>
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-1.5 mt-2.5">
        <input
          type="text"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setVisibleLimit(80);
          }}
          placeholder="Buscar entre los 1.025 Pokémon..."
          className="pv-input flex-1 min-w-0 py-1.5 text-xs"
        />
        <select
          value={typeFilter}
          onChange={(e) => {
            setTypeFilter(e.target.value as 'ALL' | TypeKey);
            setVisibleLimit(80);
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
      </div>

      <div className="flex items-center gap-1 overflow-x-auto no-bar mt-1.5 pb-1.5">
        {['ALL', '1', '2', '3', '4', '5', '6', '7', '8', '9'].map((g) => (
          <button
            key={g}
            type="button"
            onClick={() => {
              setGenFilter(g);
              setVisibleLimit(80);
            }}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-medium shrink-0 whitespace-nowrap cursor-pointer transition-colors ${
              genFilter === g
                ? 'bg-slate-100 text-slate-950 font-semibold'
                : 'bg-white/5 text-slate-300 hover:bg-white/10'
            }`}
          >
            {g === 'ALL' ? 'Todas (1.025)' : `Gen ${g}`}
          </button>
        ))}
      </div>

      {/* Pokémon Icon Grid */}
      <div className="flex-1 overflow-y-auto pr-1 mt-1" style={{ touchAction: 'pan-y' }}>
        {slice.length === 0 ? (
          <div className="py-12 text-center text-sm text-slate-400">
            No se encontraron Pokémon.
          </div>
        ) : (
          <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 gap-2">
            {slice.map((pk) => {
              const isSelected = pk.dex === selectedDex;
              return (
                <button
                  key={pk.dex}
                  type="button"
                  onClick={() => setSelectedDex(pk.dex)}
                  className={`pv-card relative px-1.5 pt-2 pb-1.5 flex flex-col items-center text-center cursor-pointer ${
                    isSelected ? 'pv-active' : ''
                  }`}
                >
                  <div className="relative">
                    <img
                      src={getPortraitUrl(pk.pad, shiny)}
                      alt={pk.name}
                      loading="lazy"
                      crossOrigin="anonymous"
                      referrerPolicy="no-referrer"
                      className="w-11 h-11 rounded-lg bg-black/40 object-cover"
                      style={{ imageRendering: 'pixelated' }}
                    />
                    {isSelected && (
                      <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-emerald-400 flex items-center justify-center">
                        <Check className="w-2.5 h-2.5 text-slate-950" />
                      </span>
                    )}
                  </div>
                  <div className="font-semibold text-[10px] text-slate-100 truncate w-full mt-1 leading-tight">
                    {pk.name}
                  </div>
                  <div className="text-[9px] text-slate-400 font-num">
                    #{String(pk.dex).padStart(3, '0')}
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {filtered.length > visibleLimit && (
          <div className="py-3 text-center">
            <button
              type="button"
              onClick={() => setVisibleLimit((v) => v + 80)}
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
