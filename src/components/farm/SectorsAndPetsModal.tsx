import React, { useState } from 'react';
import { AlertTriangle, ArrowLeft, ArrowUpRight, Coins, Lock, Unlock } from 'lucide-react';
import type { EnclosureInfo, FarmSaveData } from '../../farm/types';
import { POKEDEX_MAP, getPortraitUrl } from '../../game/pokedex';
import { MOOD_META } from '../../sanctuary/speciesMeta';

interface Props {
  save: FarmSaveData;
  enclosures: EnclosureInfo[];
  initialTab?: 'pets' | 'sectors';
  onFocusPet: (uid: string) => void;
  onUnlockSector: (sectorId: string) => void;
  onFocusSector: (gridX: number, gridY: number) => void;
  onClose: () => void;
}

const PET_GRADIENTS = [
  'from-[#df7428] to-[#b84c12]',
  'from-[#357ae8] to-[#1e54ba]',
  'from-[#3ab554] to-[#218536]',
  'from-[#8f4ae8] to-[#672ac2]',
  'from-[#2da4b5] to-[#19778a]',
  'from-[#d99d1a] to-[#b0750a]',
];

export const SectorsAndPetsModal: React.FC<Props> = ({
  save,
  enclosures,
  initialTab = 'pets',
  onFocusPet,
  onUnlockSector,
  onFocusSector,
  onClose,
}) => {
  const [tab, setTab] = useState<'pets' | 'sectors'>(initialTab);
  const unlockedCount = save.sectors.filter((s) => s.unlocked).length;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#070d24]/78 backdrop-blur-sm p-2.5 sm:p-4">
      <div className="arcade-window w-full max-w-4xl max-h-[92dvh] rounded-2xl flex flex-col overflow-hidden text-white">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 px-4 py-3 border-b border-[#283978] bg-[#131d47]">
          <div className="flex items-center gap-3">
            <button
              onClick={onClose}
              aria-label="Volver"
              className="w-9 h-9 rounded-full bg-white border-[2.5px] border-[#0c1229] shadow-md flex items-center justify-center text-[#e53935] hover:scale-105 active:scale-95 transition-transform cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-5 h-5 stroke-[3]" />
            </button>
            <h2 className="font-arcade arcade-text text-xl sm:text-2xl font-bold whitespace-nowrap">
              {tab === 'pets' ? 'Mis Pokémon' : 'Mapa y Terrenos'}
            </h2>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setTab('pets')}
              className={`px-3 py-1.5 rounded-lg text-xs font-extrabold whitespace-nowrap cursor-pointer border-2 ${
                tab === 'pets'
                  ? 'bg-[#ffd026] text-[#16182c] border-[#16182c]'
                  : 'bg-[#0d1433] text-[#b4c8f2] border-[#293b7a] hover:bg-[#192659]'
              }`}
            >
              Pokémon ({save.pokemon.length})
            </button>
            <button
              onClick={() => setTab('sectors')}
              className={`px-3 py-1.5 rounded-lg text-xs font-extrabold whitespace-nowrap cursor-pointer border-2 ${
                tab === 'sectors'
                  ? 'bg-[#ffd026] text-[#16182c] border-[#16182c]'
                  : 'bg-[#0d1433] text-[#b4c8f2] border-[#293b7a] hover:bg-[#192659]'
              }`}
            >
              Terrenos ({unlockedCount}/9)
            </button>

            <div className="hidden sm:flex ml-1 rounded-lg bg-[#0d1433] border-2 border-[#ffd026]/70 px-2.5 py-1.5 text-xs font-num font-extrabold text-[#ffd026] items-center gap-1">
              <Coins className="w-3.5 h-3.5" />
              <span>{save.coins}</span>
            </div>
          </div>
        </div>

        {/* Body */}
        <div className="overflow-y-auto p-4 sm:p-5 space-y-3.5">
          <div className="flex items-center gap-3">
            <span className="font-arcade text-sm sm:text-base font-bold text-[#ffd026] whitespace-nowrap">
              {tab === 'pets'
                ? 'Residentes en tus recintos vallados'
                : 'Expande tu reserva por nivel o monedas'}
            </span>
            <div className="h-[2px] flex-1 bg-gradient-to-r from-[#ffd026]/80 to-transparent" />
          </div>

          {tab === 'pets' ? (
            save.pokemon.length === 0 ? (
              <div className="rounded-xl border-2 border-dashed border-[#344991] bg-[#0c1433] p-8 text-center text-sm text-[#9cb4e6]">
                Aún no tienes Pokémon en tu granja.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {save.pokemon.map((pet, idx) => {
                  const sp = POKEDEX_MAP.get(pet.dex);
                  const encIdx = enclosures.findIndex((e) => e.id === pet.enclosureId);
                  const enc = encIdx >= 0 ? enclosures[encIdx] : null;
                  const mood = MOOD_META[pet.mood];
                  const portrait = sp ? getPortraitUrl(sp.pad, pet.isShiny) : '';
                  const grad =
                    pet.health !== 'sano'
                      ? 'from-[#de5252] to-[#b52d2d]'
                      : PET_GRADIENTS[idx % PET_GRADIENTS.length];

                  return (
                    <button
                      key={pet.uid}
                      onClick={() => {
                        onFocusPet(pet.uid);
                        onClose();
                      }}
                      className={`arcade-card bg-gradient-to-b ${grad} p-3 text-left flex items-center gap-3 hover:brightness-105 active:scale-[0.99] transition-all cursor-pointer`}
                    >
                      <div className="arcade-icon-box w-14 h-14 rounded-xl flex items-center justify-center shrink-0 overflow-hidden relative z-10">
                        <img
                          src={portrait}
                          alt={pet.nickname}
                          onError={(e) => {
                            const img = e.currentTarget;
                            if (img.dataset.fb !== '1') {
                              img.dataset.fb = '1';
                              img.src = `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${
                                pet.isShiny ? 'shiny/' : ''
                              }${pet.dex}.png`;
                            }
                          }}
                          className="w-12 h-12 object-contain [image-rendering:pixelated]"
                        />
                      </div>

                      <div className="min-w-0 flex-1 relative z-10">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span className="font-arcade arcade-text text-lg font-bold truncate">
                              {pet.nickname}
                            </span>
                            {pet.isShiny && (
                              <span className="rounded bg-[#ffd026] text-[#16182c] px-1.5 py-0.5 text-[10px] font-extrabold shrink-0">
                                ★ SHINY
                              </span>
                            )}
                          </div>
                          {pet.health !== 'sano' ? (
                            <span className="rounded-md bg-[#ffd026] text-[#16182c] px-2 py-0.5 text-[11px] font-extrabold flex items-center gap-1 shrink-0">
                              <AlertTriangle className="w-3 h-3" /> {pet.health}
                            </span>
                          ) : (
                            <span className="rounded-md bg-[#121a3d]/75 px-2 py-0.5 text-[11px] font-bold text-white shrink-0">
                              {mood.label}
                            </span>
                          )}
                        </div>
                        <div className="text-xs font-bold text-white/90 mt-0.5 truncate">
                          {sp?.name} · {enc ? `Recinto #${encIdx + 1} (${enc.dominantTheme})` : 'Sin recinto'} · Hábitat{' '}
                          <span className={pet.compatibilityScore < 55 ? 'text-[#ffe082]' : 'text-[#b9f6ca]'}>
                            {Math.round(pet.compatibilityScore)}%
                          </span>
                        </div>
                        <div className="text-[11px] font-num font-bold text-white/90 mt-1">
                          Saciedad {Math.round(pet.hunger)}% · Higiene {Math.round(pet.hygiene)}% · Felicidad{' '}
                          {Math.round(pet.happiness)}%
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {save.sectors.map((sec) => {
                const meetsLevel = save.level >= sec.requiredLevel;
                const canAfford = save.coins >= sec.unlockCost;
                const canUnlock = !sec.unlocked && (meetsLevel || canAfford);
                const grad = sec.unlocked
                  ? 'from-[#3ab554] to-[#218536]'
                  : canUnlock
                  ? 'from-[#d99d1a] to-[#b0750a]'
                  : 'from-[#283973] to-[#1a2652]';

                return (
                  <div
                    key={sec.id}
                    className={`arcade-card bg-gradient-to-b ${grad} p-3.5 flex flex-col justify-between gap-3`}
                  >
                    <div className="relative z-10">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-arcade arcade-text text-base font-bold leading-tight">
                          {sec.name}
                        </span>
                        {sec.unlocked ? (
                          <Unlock className="w-4 h-4 text-[#ffd026] shrink-0" />
                        ) : (
                          <Lock className="w-4 h-4 text-white/75 shrink-0" />
                        )}
                      </div>
                      <span className="inline-block mt-1 rounded bg-[#10183a]/75 px-2 py-0.5 text-[10px] font-extrabold text-[#ffd026]">
                        Bioma: {sec.biomeLabel}
                      </span>
                      <p className="text-xs text-white/90 mt-1 leading-snug">{sec.subtitle}</p>
                    </div>

                    {sec.unlocked ? (
                      <button
                        onClick={() => {
                          onFocusSector(sec.gridX, sec.gridY);
                          onClose();
                        }}
                        className="arcade-btn-gold relative z-10 w-full rounded-xl text-xs font-extrabold py-2 px-3 flex items-center justify-center gap-1 whitespace-nowrap cursor-pointer"
                      >
                        <span>Ir a esta zona</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </button>
                    ) : (
                      <button
                        onClick={() => onUnlockSector(sec.id)}
                        disabled={!canUnlock}
                        className={`relative z-10 w-full rounded-xl text-xs font-extrabold py-2 px-3 flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer ${
                          meetsLevel
                            ? 'arcade-btn-green'
                            : canAfford
                            ? 'arcade-btn-gold'
                            : 'bg-[#0e1533]/80 border-2 border-[#34488a] text-[#8ba3d8] cursor-not-allowed'
                        }`}
                      >
                        {meetsLevel ? (
                          <span>Abrir GRATIS (Nv.{sec.requiredLevel})</span>
                        ) : (
                          <>
                            <Coins className="w-3.5 h-3.5" />
                            <span className="font-num">{sec.unlockCost}</span>
                            <span>o Nv.{sec.requiredLevel}</span>
                          </>
                        )}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
