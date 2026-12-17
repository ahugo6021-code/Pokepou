import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Clock,
  Coins,
  Compass,
  Lock,
  MapPin,
  Sparkles,
} from 'lucide-react';
import { getClothingDataUrl } from '../../farm/clothingArt';
import { formatDurationHMS } from '../../farm/engine';
import { getBallDataUrl, getPropDataUrl } from '../../farm/pixelArt';
import { FEATURE_UNLOCK_LEVELS, MAX_LEVEL } from '../../farm/progression';
import type { FarmSaveData } from '../../farm/types';
import { MOOD_META } from '../../sanctuary/speciesMeta';
import { PokemonThumb } from './PokemonThumb';

export type HubDestination =
  | 'build'
  | 'wild'
  | 'pets'
  | 'sectors';

interface Props {
  save: FarmSaveData;
  enclosureCount: number;
  wildRemaining: number;
  wildCaptureCooldownMs: number;
  onInspectPet: (uid: string) => void;
  onClaimExpedition: (uid: string) => void;
  onSelect: (dest: HubDestination) => void;
  onClose: () => void;
}

export const MainMenuModal: React.FC<Props> = ({
  save,
  enclosureCount,
  wildRemaining,
  wildCaptureCooldownMs,
  onInspectPet,
  onClaimExpedition,
  onSelect,
  onClose,
}) => {
  const [nowMs, setNowMs] = useState(Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 500);
    return () => window.clearInterval(id);
  }, []);

  const unlockedSectors = save.sectors.filter((s) => s.unlocked).length;

  // Strictly non-building destinations: anything with its own building on the farm
  // (Mi Casa, Tienda, Guardería, Tablón de Encargos, Campo de Batalla, Talleres)
  // is accessed directly by tapping its building on the map!
  const cards: Array<{
    id: HubDestination;
    title: string;
    meta: string;
    highlight?: string;
    desc: string;
    gradient: string;
    requiredLevel?: number;
    icon: React.ReactNode;
  }> = [
    {
      id: 'wild',
      title: 'Zona Salvaje',
      meta:
        wildCaptureCooldownMs > 0
          ? `Espera ${formatDurationHMS(wildCaptureCooldownMs / 1000)}`
          : `${wildRemaining}/10 · Lista`,
      highlight:
        save.level >= FEATURE_UNLOCK_LEVELS.wild && wildCaptureCooldownMs === 0
          ? '¡Captura lista!'
          : undefined,
      desc: 'Explora la reserva exterior y captura un Pokémon salvaje usando tus Poké Balls.',
      gradient: 'from-[#2da4b5] to-[#19778a]',
      requiredLevel: FEATURE_UNLOCK_LEVELS.wild,
      icon: (
        <img
          src={getBallDataUrl('pokeball')}
          alt="Zona Salvaje"
          className="w-9 h-9 [image-rendering:pixelated]"
        />
      ),
    },
    {
      id: 'sectors',
      title: 'Mapa de Biomas',
      meta: `${unlockedSectors}/9 sectores · ${enclosureCount} recintos`,
      desc: 'Compra sectores de Jungla, Nieve, Desierto, Valle Otoñal y Volcán para ampliar tu granja.',
      gradient: 'from-[#32965c] to-[#1b6e3f]',
      icon: (
        <img
          src={getPropDataUrl('house_snow')}
          alt="Biomas"
          className="w-10 h-10 object-contain [image-rendering:pixelated]"
        />
      ),
    },
  ];

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#070d24]/80 backdrop-blur-sm p-3 sm:p-5">
      <div className="arcade-window w-full max-w-4xl max-h-[92dvh] rounded-2xl flex flex-col overflow-hidden text-white">
        {/* Top Bar */}
        <div className="flex items-center justify-between gap-3 px-5 py-3.5 border-b border-[#283978] bg-[#131d47]">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={onClose}
              aria-label="Volver al mapa"
              className="w-9 h-9 rounded-full bg-white border-[2.5px] border-[#0c1229] shadow-md flex items-center justify-center text-[#e53935] hover:scale-105 active:scale-95 transition-transform cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-5 h-5 stroke-[3]" />
            </button>
            <h2 className="font-arcade arcade-text text-xl sm:text-2xl font-bold truncate">
              Menú Pokémon
            </h2>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="rounded-lg bg-[#0d1433] border-2 border-[#2a3c7c] px-3 py-1.5 text-xs font-num font-bold text-[#9fc2ff] whitespace-nowrap">
              Nv.{save.level} / {MAX_LEVEL}
            </div>
            <div className="rounded-lg bg-[#ffd026] border-2 border-[#16182c] px-3 py-1.5 text-xs font-num font-extrabold text-[#16182c] flex items-center gap-1.5 whitespace-nowrap shadow">
              <Coins className="w-3.5 h-3.5" />
              <span>{save.coins}</span>
            </div>
          </div>
        </div>

        {/* Body */}
        <div className="overflow-y-auto p-4 sm:p-6 space-y-6">
          {/* Section 1: My Pokémon + Live Expeditions */}
          <section className="space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="font-arcade text-base sm:text-lg font-bold text-[#ffd026]">
                  Mis Pokémon ({save.pokemon.length})
                </span>
                <span className="text-xs text-[#9fc2ff] hidden sm:inline">
                  Toca uno para cuidarlo, vestirlo, liberarlo o mandarlo de expedición
                </span>
              </div>
              <button
                onClick={() => onSelect('pets')}
                className="text-xs font-extrabold text-[#7dd3fc] hover:text-white underline cursor-pointer shrink-0"
              >
                Ver ficha completa
              </button>
            </div>

            {save.pokemon.length === 0 ? (
              <div className="rounded-2xl bg-[#10193d] border-2 border-[#2c428a] p-5 text-center text-sm text-[#b4c8f2]">
                Todavía no tienes Pokémon en la reserva.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {save.pokemon.map((pet) => {
                  const exp = pet.expedition;
                  const expRemSec = exp ? Math.max(0, Math.ceil((exp.endsAtMs - nowMs) / 1000)) : 0;
                  const expReady = Boolean(exp && nowMs >= exp.endsAtMs);
                  const mood = MOOD_META[pet.mood];
                  const urgent =
                    pet.health !== 'sano' || pet.vitality < 55 || pet.hunger < 25 || pet.energy < 20;

                  const inHotel = Boolean(
                    save.hotelBreeding &&
                      (save.hotelBreeding.parentAUid === pet.uid ||
                        save.hotelBreeding.parentBUid === pet.uid)
                  );
                  const inSocial = Boolean(
                    save.socialNursery &&
                      save.socialNursery.petUids.includes(pet.uid)
                  );

                  return (
                    <div
                      key={pet.uid}
                      className={`rounded-2xl border-2 p-3.5 flex flex-col justify-between gap-3 transition-all ${
                        expReady
                          ? 'bg-emerald-950/70 border-[#ffd026] shadow-lg'
                          : urgent
                          ? 'bg-[#2a1432] border-[#f43f5e]'
                          : 'bg-[#10193d] border-[#2e448f] hover:border-[#5574cc]'
                      }`}
                    >
                      <button
                        onClick={() => onInspectPet(pet.uid)}
                        className="flex items-center gap-3 text-left cursor-pointer w-full"
                      >
                        <div className="relative w-14 h-14 rounded-xl bg-[#1a2b66] border-2 border-[#3955ad] flex items-center justify-center shrink-0">
                          <PokemonThumb dex={pet.dex} isShiny={pet.isShiny} size={46} />
                          {pet.equippedClothingId && (
                            <img
                              src={getClothingDataUrl(pet.equippedClothingId)}
                              alt="Ropa"
                              className="w-5 h-5 absolute -top-1.5 -right-1.5 rounded bg-[#0d1536] border border-[#ffd026] p-0.5 [image-rendering:pixelated]"
                            />
                          )}
                        </div>
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="font-arcade text-base font-bold text-white truncate flex items-center gap-1.5">
                            <span className="truncate">{pet.nickname}</span>
                            {pet.isShiny && <Sparkles className="w-3.5 h-3.5 text-[#ffd026] shrink-0" />}
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold">
                            {exp ? (
                              <span className="px-2 py-0.5 rounded-md bg-sky-900/80 border border-sky-400 text-sky-200 flex items-center gap-1">
                                <Compass className="w-3 h-3" />
                                {expReady ? '¡Botín listo!' : formatDurationHMS(expRemSec)}
                              </span>
                            ) : inHotel ? (
                              <span className="px-2 py-0.5 rounded-md bg-pink-900/80 border border-pink-400 text-pink-200">
                                En Hotel Pokémon
                              </span>
                            ) : inSocial ? (
                              <span className="px-2 py-0.5 rounded-md bg-emerald-900/80 border border-emerald-400 text-emerald-200">
                                En Guardería Social
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 rounded-md bg-[#1c2c66] text-[#cfe0ff]">
                                {mood.label}
                              </span>
                            )}
                            {pet.health !== 'sano' && (
                              <span className="px-2 py-0.5 rounded-md bg-rose-600 text-white capitalize">
                                {pet.health}
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] font-num text-[#9eb5e6]">
                            Saciedad {Math.round(pet.hunger)}% · Energía {Math.round(pet.energy)}%
                          </div>
                        </div>
                      </button>

                      {expReady ? (
                        <button
                          onClick={() => onClaimExpedition(pet.uid)}
                          className="arcade-btn-gold w-full py-2 rounded-xl text-xs font-extrabold cursor-pointer"
                        >
                          ¡Recibir botín de expedición!
                        </button>
                      ) : exp ? (
                        <div className="flex items-center justify-between text-[11px] text-[#9dd6ff] bg-[#0a122e] rounded-lg px-2.5 py-1.5 border border-[#2a3f82]">
                          <span className="flex items-center gap-1 font-bold">
                            <Clock className="w-3.5 h-3.5 text-[#ffd026]" />
                            Expedición ({exp.durationMin} min)
                          </span>
                          <span className="font-mono font-bold text-[#ffd026]">
                            {formatDurationHMS(expRemSec)}
                          </span>
                        </div>
                      ) : (
                        <button
                          onClick={() => onInspectPet(pet.uid)}
                          className="w-full py-1.5 rounded-xl bg-[#1a2b66] hover:bg-[#253c88] border border-[#4463bf] text-xs font-extrabold text-[#dbe8ff] cursor-pointer"
                        >
                          Cuidar / Expedición / Vestir
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Section 2: Exploration & Expansion (Non-Building Actions) */}
          <section className="space-y-3">
            <div className="flex items-center gap-3">
              <span className="font-arcade text-base sm:text-lg font-bold text-[#ffd026] whitespace-nowrap">
                Exploración y Expansión
              </span>
              <div className="h-[2px] flex-1 bg-gradient-to-r from-[#ffd026]/80 to-transparent" />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {cards.map((card) => {
                const locked = Boolean(card.requiredLevel && save.level < card.requiredLevel);
                return (
                  <button
                    key={card.id}
                    disabled={locked}
                    onClick={() => !locked && onSelect(card.id)}
                    className={`arcade-card bg-gradient-to-b ${card.gradient} p-4 text-left flex items-center gap-4 transition-all ${
                      locked
                        ? 'opacity-55 grayscale-[35%] cursor-not-allowed'
                        : 'hover:brightness-105 active:scale-[0.99] cursor-pointer'
                    }`}
                  >
                    <div className="arcade-icon-box w-14 h-14 rounded-xl flex items-center justify-center shrink-0 relative z-10 -rotate-2">
                      {locked ? <Lock className="w-7 h-7 text-[#ffd026]" /> : card.icon}
                    </div>

                    <div className="min-w-0 flex-1 relative z-10">
                      <div className="font-arcade arcade-text text-lg sm:text-xl font-bold leading-tight text-white">
                        {card.title}
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                        {locked ? (
                          <span className="rounded-md bg-[#0e1533] border border-[#ffd026] px-2.5 py-0.5 text-[11px] font-extrabold text-[#ffd026] flex items-center gap-1">
                            <Lock className="w-3 h-3" />
                            Se desbloquea en Nv.{card.requiredLevel}
                          </span>
                        ) : (
                          <>
                            <span className="rounded-md bg-[#121a3d]/75 border border-white/20 px-2 py-0.5 text-[11px] font-bold text-white font-num">
                              {card.meta}
                            </span>
                            {card.highlight && (
                              <span className="rounded-md bg-[#ffd026] border border-[#16182c] px-2 py-0.5 text-[11px] font-extrabold text-[#16182c]">
                                {card.highlight}
                              </span>
                            )}
                          </>
                        )}
                      </div>
                      <p className="text-xs text-white/92 mt-1.5 leading-relaxed line-clamp-2 drop-shadow-sm">
                        {card.desc}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="rounded-xl bg-[#0d1536] border border-[#2c438a] px-3.5 py-2.5 flex items-start gap-2.5 text-xs text-[#b8ccf5]">
              <MapPin className="w-4 h-4 text-[#ffd026] shrink-0 mt-0.5" />
              <span>
                <strong className="text-[#ffd026]">Edificios en el mapa:</strong> Toca directamente{' '}
                <strong>Mi Casa</strong>, <strong>Tienda</strong>, <strong>La Guardería</strong>, el{' '}
                <strong>Tablón de Encargos</strong>, el <strong>Campo de Batalla</strong> y tus{' '}
                <strong>Talleres</strong> en la granja para entrar. El <strong>Álbum</strong>,{' '}
                <strong>Misiones</strong> y <strong>Amigos</strong> tienen su propio botón arriba.
              </span>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
