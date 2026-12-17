import React, { useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  Gift,
  Heart,
  Home,
  Sparkles,
  Swords,
  Users,
  X,
} from 'lucide-react';
import { PROP_MAP } from '../../farm/catalog';
import type { FarmEngine } from '../../farm/engine';
import type { FarmProfileDoc, PublicFarmPokemon } from '../../farm/friendsService';
import type { FarmSaveData } from '../../farm/types';
import { calcMultiplier, POKEDEX_MAP, TYPES } from '../../game/pokedex';
import { PERSONALITIES } from '../../sanctuary/speciesMeta';
import { sanctuaryAudio } from '../../sanctuary/sanctuaryAudio';
import { PokemonThumb } from './PokemonThumb';

interface Props {
  friend: FarmProfileDoc;
  save: FarmSaveData;
  engine: FarmEngine;
  onStartTrade: (friendPet: PublicFarmPokemon) => void;
  onStartResourceRequest: () => void;
  onClose: () => void;
}

interface PlaydateResult {
  outcome: 'best_friends' | 'friendly' | 'playful_clash';
  title: string;
  myLine: string;
  friendLine: string;
  summary: string;
  myPetName: string;
  friendPetName: string;
  myPetDex: number;
  myPetShiny: boolean;
  friendPetDex: number;
  friendPetShiny: boolean;
}

function evaluatePlaydateChemistry(
  myPet: { dex: number; nickname: string; personality: string },
  friendPet: PublicFarmPokemon
): { outcome: 'best_friends' | 'friendly' | 'playful_clash'; title: string; myLine: string; friendLine: string; summary: string } {
  const mySp = POKEDEX_MAP.get(myPet.dex);
  const frSp = POKEDEX_MAP.get(friendPet.dex);
  const myTypes = mySp?.types || ['normal'];
  const frTypes = frSp?.types || ['normal'];

  let score = 0;
  // Shared type bonus
  if (myTypes.some((t) => frTypes.includes(t))) score += 26;
  // Elemental clash check
  let harshClash = false;
  for (const t of myTypes) {
    if (calcMultiplier(t, frTypes) >= 2) harshClash = true;
  }
  for (const t of frTypes) {
    if (calcMultiplier(t, myTypes) >= 2) harshClash = true;
  }
  if (harshClash) score -= 24;

  // Personality chemistry
  const p1 = myPet.personality;
  const p2 = friendPet.personality;
  if (p1 === p2) score += 16;
  if (
    (p1 === 'jugueton' || p1 === 'alegre' || p1 === 'curioso') &&
    (p2 === 'jugueton' || p2 === 'alegre' || p2 === 'curioso')
  ) {
    score += 22;
  }
  if (
    (p1 === 'orgulloso' || p1 === 'travieso') &&
    (p2 === 'orgulloso' || p2 === 'timido' || p2 === 'tranquilo')
  ) {
    score -= 22;
  }

  // Slight organic randomness so encounters feel alive!
  score += Math.round((Math.random() - 0.45) * 26);

  if (score >= 18) {
    return {
      outcome: 'best_friends',
      title: '¡Flechazo de amistad! 💖',
      myLine: `¡${friendPet.nickname}, qué genial eres! ¡Echemos otra carrera!`,
      friendLine: `¡Jajaja, ${myPet.nickname}! ¡Tienes que volver a mi granja pronto!`,
      summary: `${myPet.nickname} y ${friendPet.nickname} se llevaron increíble: jugaron sin parar y compartieron bayas (+14 felicidad, +6 vínculo, +12 pts evolutivos).`,
    };
  }
  if (score <= -12) {
    return {
      outcome: 'playful_clash',
      title: '¡Pique amistoso en el prado! ⚡',
      myLine: `¡Eh, ${friendPet.nickname}! ¡No me quites mi sitio favorito! 💢`,
      friendLine: `¡Grr! ¡Pues a ver quién salta más alto, ${myPet.nickname}!`,
      summary: `${myPet.nickname} y ${friendPet.nickname} chocaron chispas y tuvieron una pequeña riña juguetona, pero entrenaron su carácter (+8 pts evolutivos).`,
    };
  }
  return {
    outcome: 'friendly',
    title: '¡Saludo curioso y cordial! 🌿',
    myLine: `¡Encantado de conocer tu santuario, ${friendPet.nickname}!`,
    friendLine: `¡Hola ${myPet.nickname}! Ven, te enseño dónde crecen las mejores bayas.`,
    summary: `${myPet.nickname} y ${friendPet.nickname} pasearon juntos olfateando flores y charlando tranquilamente (+8 felicidad, +3 vínculo, +6 pts evolutivos).`,
  };
}

export const FriendFarmVisitModal: React.FC<Props> = ({
  friend,
  save,
  engine,
  onStartTrade,
  onStartResourceRequest,
  onClose,
}) => {
  const [selectedMyPetUid, setSelectedMyPetUid] = useState<string>(save.pokemon[0]?.uid || '');
  const [selectedFriendPetUid, setSelectedFriendPetUid] = useState<string>(friend.pokemon[0]?.uid || '');
  const [playdate, setPlaydate] = useState<PlaydateResult | null>(null);

  const selectedMyPet = useMemo(
    () => save.pokemon.find((p) => p.uid === selectedMyPetUid) || save.pokemon[0] || null,
    [save.pokemon, selectedMyPetUid]
  );

  const selectedFriendPet = useMemo(
    () => friend.pokemon.find((p) => p.uid === selectedFriendPetUid) || friend.pokemon[0] || null,
    [friend.pokemon, selectedFriendPetUid]
  );

  const buildingLabels = useMemo(() => {
    return friend.buildings
      .map((id) => PROP_MAP.get(id)?.name || null)
      .filter((n): n is string => Boolean(n))
      .slice(0, 12);
  }, [friend.buildings]);

  const handleMeetPokemon = () => {
    if (!selectedMyPet || !selectedFriendPet) return;
    const res = evaluatePlaydateChemistry(selectedMyPet, selectedFriendPet);
    engine.rewardFriendPlaydate(selectedMyPet.uid, selectedFriendPet.nickname, res.outcome);
    if (res.outcome === 'playful_clash') {
      sanctuaryAudio.dislike();
    } else {
      sanctuaryAudio.upgrade();
    }
    setPlaydate({
      ...res,
      myPetName: selectedMyPet.nickname,
      friendPetName: selectedFriendPet.nickname,
      myPetDex: selectedMyPet.dex,
      myPetShiny: selectedMyPet.isShiny,
      friendPetDex: selectedFriendPet.dex,
      friendPetShiny: selectedFriendPet.isShiny,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2.5 bg-[#060a19]/88 backdrop-blur-sm">
      <div className="w-full max-w-4xl arcade-window rounded-2xl overflow-hidden flex flex-col max-h-[92dvh] text-white">
        {/* Header */}
        <div className="px-4 py-3 bg-gradient-to-r from-[#15803d] via-[#047857] to-[#0f766e] border-b-[3px] border-[#0a1026] flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-xl bg-black/30 border-2 border-[#ffd026] flex items-center justify-center shrink-0">
              <PokemonThumb dex={friend.avatarDex} isShiny={friend.avatarShiny} size={40} />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-lg leading-tight truncate flex items-center gap-1.5">
                <Home className="w-4 h-4 text-[#fef08a] shrink-0" />
                <span>{friend.farmName}</span>
              </h2>
              <p className="text-[11px] text-emerald-100 font-bold truncate">
                {friend.trainerName} · Nv.{friend.level} · {friend.pokemonCount} Pokémon · {friend.discoveredCount} especies · {friend.friendCode}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              onClick={onStartResourceRequest}
              className="rounded-lg bg-amber-500 hover:bg-amber-400 text-[#111b40] border-2 border-[#0a1026] px-2.5 py-1.5 text-[11px] font-black flex items-center gap-1 cursor-pointer"
            >
              <Gift className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Pedir recurso</span>
            </button>
            <button
              onClick={onClose}
              aria-label="Volver"
              className="w-8 h-8 rounded-lg bg-black/30 hover:bg-black/50 border border-white/25 flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-3.5 space-y-3.5 bg-[#0c1430]">
          {/* Visual Stylized Pasture Showing Friend's Sanctuary */}
          <div className="rounded-2xl border-2 border-emerald-400/50 bg-gradient-to-b from-[#1a4d34] via-[#1f6241] to-[#174a31] p-3.5 relative overflow-hidden space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-extrabold text-emerald-100 flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-[#ffd026]" />
                <span>Pradera del Santuario de {friend.trainerName}</span>
              </span>
              <span className="text-[10px] font-bold bg-black/30 border border-emerald-300/35 px-2 py-0.5 rounded-md text-emerald-100">
                {friend.enclosureCount} recintos vallados
              </span>
            </div>

            {/* Buildings ribbon */}
            {buildingLabels.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {buildingLabels.map((name, idx) => (
                  <span
                    key={`${name}_${idx}`}
                    className="px-2 py-0.5 rounded-md bg-black/35 border border-white/15 text-[10px] font-bold text-amber-100"
                  >
                    🏡 {name}
                  </span>
                ))}
              </div>
            )}

            {/* Friend's Pokémon Wandering Cards */}
            {friend.pokemon.length === 0 ? (
              <div className="text-center py-6 text-xs text-emerald-100/80">
                Este santuario todavía está dando sus primeros pasos y no tiene Pokémon visibles.
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
                {friend.pokemon.map((fp) => {
                  const active = selectedFriendPet?.uid === fp.uid;
                  const sp = POKEDEX_MAP.get(fp.dex);
                  const persLabel =
                    PERSONALITIES[fp.personality as keyof typeof PERSONALITIES]?.label || fp.personality;
                  return (
                    <div
                      key={fp.uid}
                      onClick={() => {
                        sanctuaryAudio.tap();
                        setSelectedFriendPetUid(fp.uid);
                      }}
                      className={`rounded-xl p-2 border-2 transition-all cursor-pointer flex flex-col gap-1.5 ${
                        active
                          ? 'bg-[#133827] border-[#ffd026] ring-2 ring-[#ffd026]/35'
                          : 'bg-black/30 border-emerald-300/30 hover:border-emerald-200/70'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <div className="w-11 h-11 rounded-lg bg-black/35 border border-white/15 flex items-center justify-center shrink-0 relative">
                          <PokemonThumb dex={fp.dex} isShiny={fp.isShiny} size={38} />
                          {fp.isShiny && (
                            <span className="absolute -top-1 -right-1 text-[9px] text-[#ffd026]">★</span>
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-extrabold truncate text-white">{fp.nickname}</div>
                          <div className="text-[10px] text-emerald-200 truncate">
                            {sp?.name || `#${fp.dex}`} · {persLabel}
                          </div>
                          <div className="flex flex-wrap gap-1 mt-0.5">
                            {(sp?.types || []).map((t) => (
                              <span
                                key={t}
                                className={`px-1 py-0.2 rounded text-[9px] font-bold ${TYPES[t]?.badge || 'bg-slate-700 text-white'}`}
                              >
                                {TYPES[t]?.name || t}
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-1 pt-1 border-t border-white/10">
                        <span className="text-[10px] text-pink-200 font-bold">♥ {fp.bond}</span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onStartTrade(fp);
                          }}
                          className="px-2 py-0.5 rounded-md bg-sky-600 hover:bg-sky-500 text-white text-[10px] font-extrabold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <ArrowLeftRight className="w-2.5 h-2.5" />
                          <span>Intercambiar</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Interactive Playdate: Let Your Pokémon Meet Friend's Pokémon! */}
          <div className="rounded-2xl border-2 border-[#354c96] bg-[#131d47] p-3.5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-arcade text-sm font-bold text-[#ffd026] flex items-center gap-1.5">
                  <Users className="w-4 h-4 text-sky-300" />
                  <span>Presentar a tus Pokémon (¿Se llevarán bien o se picarán?)</span>
                </h3>
                <p className="text-[11px] text-[#b4c8f2]">
                  Elige uno de tus Pokémon y uno de {friend.trainerName} para que se conozcan, jueguen juntos o tengan un pique simpático.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {/* Pick my Pokémon */}
              <div className="space-y-1.5">
                <label className="text-[11px] font-extrabold text-sky-200">Tu Pokémon visitante:</label>
                <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto">
                  {save.pokemon.map((p) => {
                    const active = selectedMyPet?.uid === p.uid;
                    return (
                      <button
                        key={p.uid}
                        type="button"
                        onClick={() => setSelectedMyPetUid(p.uid)}
                        className={`rounded-lg px-2 py-1 border-2 text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                          active
                            ? 'border-[#ffd026] bg-[#21357a] text-white'
                            : 'border-[#273978] bg-[#0b122e] text-[#b8ccf5]'
                        }`}
                      >
                        <PokemonThumb dex={p.dex} isShiny={p.isShiny} size={22} />
                        <span className="truncate max-w-[96px]">{p.nickname}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Action button */}
              <div className="flex flex-col justify-between gap-2 rounded-xl bg-[#0b122e] border border-[#2a3f85] p-3">
                <div className="flex items-center justify-center gap-3">
                  {selectedMyPet ? (
                    <div className="flex flex-col items-center">
                      <PokemonThumb dex={selectedMyPet.dex} isShiny={selectedMyPet.isShiny} size={44} />
                      <span className="text-[11px] font-bold text-emerald-300 truncate max-w-[95px]">
                        {selectedMyPet.nickname}
                      </span>
                    </div>
                  ) : null}
                  <Heart className="w-5 h-5 text-pink-400 shrink-0" />
                  {selectedFriendPet ? (
                    <div className="flex flex-col items-center">
                      <PokemonThumb dex={selectedFriendPet.dex} isShiny={selectedFriendPet.isShiny} size={44} />
                      <span className="text-[11px] font-bold text-amber-300 truncate max-w-[95px]">
                        {selectedFriendPet.nickname}
                      </span>
                    </div>
                  ) : (
                    <span className="text-xs text-slate-400">Sin Pokémon</span>
                  )}
                </div>

                <button
                  type="button"
                  disabled={!selectedMyPet || !selectedFriendPet}
                  onClick={handleMeetPokemon}
                  className="arcade-btn-gold w-full py-2 rounded-xl text-xs font-black cursor-pointer disabled:opacity-45"
                >
                  ¡Hacer que se conozcan ahora!
                </button>
              </div>
            </div>

            {/* Live Encounter Result Box */}
            {playdate && (
              <div
                className={`rounded-xl border-2 p-3 space-y-2 ${
                  playdate.outcome === 'best_friends'
                    ? 'border-emerald-400 bg-emerald-950/60'
                    : playdate.outcome === 'playful_clash'
                    ? 'border-orange-400 bg-orange-950/55'
                    : 'border-sky-400 bg-sky-950/55'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-arcade text-sm font-bold text-[#ffd026] flex items-center gap-1.5">
                    {playdate.outcome === 'playful_clash' ? (
                      <Swords className="w-4 h-4 text-orange-300" />
                    ) : (
                      <Heart className="w-4 h-4 text-pink-300" />
                    )}
                    <span>{playdate.title}</span>
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  <div className="rounded-lg bg-black/30 border border-white/15 p-2 flex items-center gap-2">
                    <PokemonThumb dex={playdate.myPetDex} isShiny={playdate.myPetShiny} size={32} />
                    <div>
                      <div className="text-[10px] font-extrabold text-emerald-300">{playdate.myPetName}:</div>
                      <div className="font-bold text-white">“{playdate.myLine}”</div>
                    </div>
                  </div>
                  <div className="rounded-lg bg-black/30 border border-white/15 p-2 flex items-center gap-2">
                    <PokemonThumb dex={playdate.friendPetDex} isShiny={playdate.friendPetShiny} size={32} />
                    <div>
                      <div className="text-[10px] font-extrabold text-amber-300">{playdate.friendPetName}:</div>
                      <div className="font-bold text-white">“{playdate.friendLine}”</div>
                    </div>
                  </div>
                </div>
                <p className="text-[11px] font-semibold text-[#dbe8ff]">{playdate.summary}</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
