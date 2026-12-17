import React, { useMemo, useState } from 'react';
import { ArrowLeft, Check, Copy, Image as ImageIcon, Search, Sparkles, Star } from 'lucide-react';
import { POKEDEX, POKEDEX_MAP } from '../../game/pokedex';
import { playSfx } from '../../pokemate/sound';
import type { PetSave } from '../../pet/types';
import { PixelPortrait } from './PixelPortrait';

interface ProfilePortraitModalProps {
  save: PetSave;
  friendCode?: string | null;
  onSavePortrait: (patch: {
    avatarDex: number;
    avatarShiny: boolean;
    playerName?: string;
  }) => void;
  onClose: () => void;
}

export const ProfilePortraitModal: React.FC<ProfilePortraitModalProps> = ({
  save,
  friendCode,
  onSavePortrait,
  onClose,
}) => {
  const [selectedDex, setSelectedDex] = useState<number>(save.avatarDex ?? save.dex);
  const [shiny, setShiny] = useState<boolean>(Boolean(save.avatarShiny));
  const [playerName, setPlayerName] = useState<string>(save.playerName || '');
  const [editingName, setEditingName] = useState(false);
  const [query, setQuery] = useState('');
  const [onlyCompanion, setOnlyCompanion] = useState(false);
  const [visibleLimit, setVisibleLimit] = useState(96);
  const [copiedCode, setCopiedCode] = useState(false);

  const selectedSpecies = POKEDEX_MAP.get(selectedDex) || POKEDEX_MAP.get(save.dex) || POKEDEX[0];

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return POKEDEX.filter((pk) => {
      if (onlyCompanion && pk.dex !== save.dex && pk.dex !== save.starterDex) {
        return false;
      }
      if (q) {
        return (
          pk.name.toLowerCase().includes(q) ||
          String(pk.dex).includes(q) ||
          pk.pad.includes(q)
        );
      }
      return true;
    });
  }, [query, onlyCompanion, save.dex, save.starterDex]);

  const slice = useMemo(() => filtered.slice(0, visibleLimit), [filtered, visibleLimit]);

  const handleSave = (dexOverride?: number, shinyOverride?: boolean) => {
    playSfx('win');
    onSavePortrait({
      avatarDex: dexOverride ?? selectedDex,
      avatarShiny: shinyOverride ?? shiny,
      playerName: playerName.trim(),
    });
    onClose();
  };

  const handleCopyCode = () => {
    if (!friendCode) return;
    navigator.clipboard?.writeText(friendCode).catch(() => {});
    setCopiedCode(true);
    playSfx('tap');
    window.setTimeout(() => setCopiedCode(false), 1600);
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#0d1026]/80 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="w-full sm:max-w-3xl h-[92dvh] sm:h-[88vh] flex flex-col bg-[#161b42] border-2 border-[#3f4b8c] rounded-t-2xl sm:rounded-2xl shadow-[0_18px_48px_rgba(0,0,0,0.65)] overflow-hidden text-white">
        {/* Top Navy Header (matches Perfil layout) */}
        <div className="px-4 py-3 bg-[#1d2457] border-b-2 border-[#353f75] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => {
                playSfx('tap');
                onClose();
              }}
              aria-label="Volver"
              className="w-9 h-9 rounded-full bg-[#fffaf0] border-2 border-[#0f1330] text-[#c83232] hover:scale-105 transition-transform flex items-center justify-center cursor-pointer shrink-0 shadow-[0_2px_0_#0f1330]"
            >
              <ArrowLeft className="w-4 h-4 stroke-[2.8]" />
            </button>
            <h2 className="font-pixel text-lg sm:text-xl font-bold tracking-wide text-white truncate">
              Perfil
            </h2>
          </div>

          <button
            type="button"
            onClick={() => handleSave()}
            className="px-4 py-2 rounded-xl bg-[#f4c454] hover:bg-[#fbd26d] border-2 border-[#78510e] text-[#352105] font-pixel text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 cursor-pointer shadow-[0_2px_0_#78510e] shrink-0"
          >
            <Check className="w-4 h-4 stroke-[2.8]" />
            <span>Guardar foto</span>
          </button>
        </div>

        {/* Trainer Identity Summary Card */}
        <div className="mx-3 sm:mx-4 mt-3 p-3.5 rounded-xl bg-[#20275c] border-2 border-[#35407a] flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <PixelPortrait
              dex={selectedSpecies.dex}
              isShiny={shiny}
              alt={selectedSpecies.name}
              sizePx={66}
              shape="circle"
              showEditBadge
            />

            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                {editingName ? (
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      maxLength={22}
                      value={playerName}
                      onChange={(e) => setPlayerName(e.target.value)}
                      onBlur={() => setEditingName(false)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') setEditingName(false);
                      }}
                      autoFocus
                      placeholder="Tu nombre..."
                      className="h-7 px-2.5 rounded-lg bg-[#111536] border border-[#f4c454] text-xs font-pixel text-white focus:outline-none w-36"
                    />
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setEditingName(true)}
                    title="Editar nombre de entrenador"
                    className="font-pixel text-base sm:text-lg font-bold text-white hover:text-[#f4c454] transition-colors truncate cursor-pointer text-left"
                  >
                    {playerName.trim() || 'Entrenador'}
                  </button>
                )}

                <span className="px-2 py-0.5 rounded-md bg-[#f4c454] text-[#3a2507] font-pixel text-[10px] font-bold uppercase tracking-wide shrink-0">
                  {save.nickname}
                </span>
              </div>

              <div className="flex items-center gap-2 flex-wrap text-xs text-[#cbd5e1]">
                {friendCode ? (
                  <>
                    <span>
                      Código de amigo:{' '}
                      <span className="font-pixel font-bold text-[#f4c454]">{friendCode}</span>
                    </span>
                    <button
                      type="button"
                      onClick={handleCopyCode}
                      className="px-2 py-0.5 rounded-md bg-[#2b3473] hover:bg-[#37428c] border border-[#4c59a8] text-[10px] font-pixel font-bold text-white inline-flex items-center gap-1 cursor-pointer"
                    >
                      {copiedCode ? (
                        <Check className="w-3 h-3 text-[#4ade80]" />
                      ) : (
                        <Copy className="w-3 h-3" />
                      )}
                      <span>{copiedCode ? 'Copiado' : 'Copiar'}</span>
                    </button>
                  </>
                ) : (
                  <span className="text-[11px] text-[#b4c0ec]">
                    Foto: <strong className="text-white">{selectedSpecies.name}</strong>
                    {shiny ? ' · ✨ Shiny' : ' · Pixel Art'}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="text-right shrink-0 pl-2">
            <div className="text-[10px] font-pixel uppercase tracking-wider text-[#9aa8dc]">
              Nivel
            </div>
            <div className="inline-flex items-center gap-1 font-pixel text-lg sm:text-xl font-bold text-[#f4c454]">
              <Star className="w-4 h-4 fill-[#f4c454] text-[#f4c454]" />
              <span>{save.level}</span>
            </div>
          </div>
        </div>

        {/* Foto de perfil section */}
        <div className="flex-1 min-h-0 flex flex-col px-3 sm:px-4 pt-3 pb-3 overflow-hidden">
          <div className="flex items-center justify-between gap-2 mb-2 shrink-0">
            <div className="inline-flex items-center gap-2 text-[#f4c454] font-pixel text-sm font-bold">
              <span className="w-6 h-6 rounded-md bg-[#26306e] border border-[#4d5ca8] flex items-center justify-center">
                <ImageIcon className="w-3.5 h-3.5 text-[#7cc6ff]" />
              </span>
              <span>Foto de perfil</span>
            </div>
            <span className="text-[11px] font-num text-[#9aa8dc]">
              #{selectedSpecies.pad} {selectedSpecies.name}
              {shiny ? ' ✨' : ''}
            </span>
          </div>

          {/* Search + Filter Pills (Todas / Shiny / Mi compañero) */}
          <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 mb-2.5 shrink-0">
            <div className="relative flex-1 min-w-[170px]">
              <Search className="w-3.5 h-3.5 text-[#7f8cc2] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setVisibleLimit(96);
                }}
                placeholder="Buscar Pokémon..."
                className="w-full h-9 pl-8 pr-3 rounded-lg bg-[#111536] border-2 border-[#353f75] text-xs font-pixel text-white placeholder-[#7f8cc2] focus:outline-none focus:border-[#f4c454]"
              />
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => {
                  playSfx('tap');
                  setOnlyCompanion(false);
                }}
                className={`h-9 px-3 rounded-lg font-pixel text-xs font-bold border-2 transition-colors cursor-pointer ${
                  !onlyCompanion
                    ? 'bg-[#f4c454] text-[#332005] border-[#a8781b]'
                    : 'bg-[#1c2352] text-[#cbd5e1] border-[#353f75] hover:bg-[#262f6b]'
                }`}
              >
                Todas
              </button>

              <button
                type="button"
                onClick={() => {
                  playSfx('tap');
                  setShiny((s) => !s);
                }}
                className={`h-9 px-3 rounded-lg font-pixel text-xs font-bold border-2 inline-flex items-center gap-1 transition-colors cursor-pointer ${
                  shiny
                    ? 'bg-[#f4c454] text-[#332005] border-[#a8781b]'
                    : 'bg-[#1c2352] text-[#e2e8f0] border-[#353f75] hover:bg-[#262f6b]'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Shiny</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  playSfx('tap');
                  setOnlyCompanion((prev) => !prev);
                  setSelectedDex(save.dex);
                  setQuery('');
                }}
                title={`Seleccionar a ${save.nickname}`}
                className={`h-9 px-3 rounded-lg font-pixel text-xs font-bold border-2 transition-colors cursor-pointer ${
                  onlyCompanion
                    ? 'bg-[#f4c454] text-[#332005] border-[#a8781b]'
                    : 'bg-[#1c2352] text-[#cbd5e1] border-[#353f75] hover:bg-[#262f6b]'
                }`}
              >
                Tu Pokémon
              </button>
            </div>
          </div>

          {/* Pixel Portrait Grid */}
          <div className="flex-1 min-h-0 overflow-y-auto pr-1 rounded-xl bg-[#111536] border-2 border-[#2d3669] p-2">
            {slice.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center py-12 text-center text-xs text-[#9aa8dc] gap-2">
                <p>No se encontraron Pokémon con ese nombre.</p>
                <button
                  type="button"
                  onClick={() => {
                    setQuery('');
                    setOnlyCompanion(false);
                  }}
                  className="px-3 py-1.5 rounded-lg bg-[#26306e] border border-[#4c59a8] text-white font-pixel font-bold cursor-pointer"
                >
                  Ver todos
                </button>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-5 sm:grid-cols-8 md:grid-cols-10 gap-1.5 sm:gap-2">
                  {slice.map((pk) => {
                    const isSelected = pk.dex === selectedDex;
                    return (
                      <button
                        key={pk.dex}
                        type="button"
                        onClick={() => {
                          playSfx('tap');
                          setSelectedDex(pk.dex);
                        }}
                        onDoubleClick={() => handleSave(pk.dex, shiny)}
                        title={`#${pk.pad} ${pk.name}`}
                        aria-label={`Elegir retrato de ${pk.name}`}
                        className="relative aspect-square w-full group cursor-pointer focus:outline-none"
                      >
                        <PixelPortrait
                          dex={pk.dex}
                          isShiny={shiny}
                          alt={pk.name}
                          shape="square"
                          fluid
                          selected={isSelected}
                          lazy
                        />
                        {isSelected && (
                          <span className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-[#f4c454] border border-[#111536] text-[#291a03] flex items-center justify-center shadow-xs pointer-events-none">
                            <Check className="w-2.5 h-2.5 stroke-[3]" />
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>

                {filtered.length > visibleLimit && (
                  <div className="py-3 text-center">
                    <button
                      type="button"
                      onClick={() => setVisibleLimit((v) => v + 96)}
                      className="px-4 py-2 rounded-lg bg-[#26306e] hover:bg-[#313e8a] border border-[#4c59a8] font-pixel text-xs font-bold text-white cursor-pointer"
                    >
                      Mostrar más ({slice.length} de {filtered.length})
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
