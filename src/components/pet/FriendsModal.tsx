import React, { useEffect, useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  ArrowLeft,
  Check,
  Copy,
  Flame,
  Gift,
  Home,
  LogIn,
  LogOut,
  Search,
  Sparkles,
  Trash2,
  UserCheck,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { signInWithGooglePopup, signOutFirebaseAccount } from '../../game/firebase';
import { playSfx } from '../../pokemate/sound';
import {
  BATH_SUPPLY_BY_ID,
  BATH_SUPPLIES,
  BIOME_BY_ID,
  FLOOR_CATALOG,
  FOOD_BY_ID,
  FOOD_ITEMS,
  ROOM_DECOR_BY_ID,
  ROOM_INFO,
  WALL_CATALOG,
} from '../../pet/catalog';
import {
  buildPokemateProfilePayload,
  getPokemateProfile,
  removePokemateFriendship,
  respondPokemateFriendRequest,
  searchPokemateProfiles,
  sendPokemateFriendRequest,
  sendPokemateGift,
  sendPokematePrank,
  type PokemateFriendRequestDoc,
  type PokemateGiftCategory,
  type PokemateProfileDoc,
} from '../../pet/friendsService';
import type { CareSupplyId, PetReaction, PetSave, RoomId } from '../../pet/types';
import { PixelPokemonSprite } from './PixelPokemonSprite';
import { PixelRoomCanvas } from './PixelRoomCanvas';
import { PixelPortrait } from './PixelPortrait';
import { CareSupplyPixelIcon, ItemPixelIcon, PixelCoinIcon } from './ItemPixelIcon';

interface FriendsModalProps {
  save: PetSave;
  authUser: User | null;
  requests: PokemateFriendRequestDoc[];
  onClose: () => void;
  onVisitedFriend: (friendUid: string) => void;
  onSentPrank: (friendName: string) => void;
  onSentGift: (
    category: Exclude<PokemateGiftCategory, 'none'>,
    itemId: string,
    itemLabel: string,
    qty: number,
    friendName: string
  ) => void;
}

type ModalTab = 'friends' | 'requests' | 'search';

export const FriendsModal: React.FC<FriendsModalProps> = ({
  save,
  authUser,
  requests,
  onClose,
  onVisitedFriend,
  onSentPrank,
  onSentGift,
}) => {
  const [tab, setTab] = useState<ModalTab>('friends');
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);

  const [searchText, setSearchText] = useState('');
  const [searchResults, setSearchResults] = useState<PokemateProfileDoc[]>([]);
  const [searching, setSearching] = useState(false);
  const [actionBanner, setActionBanner] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  // Full House Visit state
  const [visitingFriend, setVisitingFriend] = useState<PokemateProfileDoc | null>(null);
  const [visitLoading, setVisitLoading] = useState(false);
  const [visitRoom, setVisitRoom] = useState<RoomId>('jardin');
  const [visitReaction, setVisitReaction] = useState<PetReaction | null>(null);
  const [visitReactionTick, setVisitReactionTick] = useState(0);
  const [visitPranked, setVisitPranked] = useState(false);
  const [lastPrankAt, setLastPrankAt] = useState(0);

  // Gift composer inside Visit view
  const [giftPanelOpen, setGiftPanelOpen] = useState(false);
  const [giftCat, setGiftCat] = useState<'food' | 'supply' | 'coins'>('food');
  const [selectedFoodId, setSelectedFoodId] = useState<string>('');
  const [selectedSupplyId, setSelectedSupplyId] = useState<CareSupplyId | ''>('');
  const [selectedCoinsAmt, setSelectedCoinsAmt] = useState<number>(25);
  const [giftQty, setGiftQty] = useState<number>(1);
  const [giftNote, setGiftNote] = useState<string>('');
  const [sendingGift, setSendingGift] = useState(false);

  const myProfile = useMemo(
    () => (authUser ? buildPokemateProfilePayload(authUser, save) : null),
    [authUser, save]
  );

  const acceptedFriends = useMemo(
    () => requests.filter((r) => r.status === 'accepted'),
    [requests]
  );
  const incomingRequests = useMemo(
    () => requests.filter((r) => r.status === 'pending' && authUser && r.toUid === authUser.uid),
    [requests, authUser]
  );
  const outgoingRequests = useMemo(
    () => requests.filter((r) => r.status === 'pending' && authUser && r.fromUid === authUser.uid),
    [requests, authUser]
  );

  const ownedGiftFoods = useMemo(
    () => FOOD_ITEMS.filter((f) => (save.inventory[f.id] || 0) > 0),
    [save.inventory]
  );
  const ownedGiftSupplies = useMemo(
    () =>
      BATH_SUPPLIES.filter(
        (s) =>
          s.kind === 'consumible' &&
          ((save.bathSupplies[s.id as keyof PetSave['bathSupplies']] || 0) > 0)
      ),
    [save.bathSupplies]
  );

  useEffect(() => {
    if (ownedGiftFoods.length > 0 && !selectedFoodId) {
      setSelectedFoodId(ownedGiftFoods[0].id);
    }
  }, [ownedGiftFoods, selectedFoodId]);

  useEffect(() => {
    if (ownedGiftSupplies.length > 0 && !selectedSupplyId) {
      setSelectedSupplyId(ownedGiftSupplies[0].id);
    }
  }, [ownedGiftSupplies, selectedSupplyId]);

  useEffect(() => {
    if (!authUser || tab !== 'search') return;
    let alive = true;
    setSearching(true);
    void searchPokemateProfiles(searchText, authUser.uid)
      .then((res) => {
        if (alive) setSearchResults(res);
      })
      .catch(() => {
        if (alive) setSearchResults([]);
      })
      .finally(() => {
        if (alive) setSearching(false);
      });
    return () => {
      alive = false;
    };
  }, [authUser, tab, searchText]);

  const showNotice = (msg: string) => {
    setActionBanner(msg);
    window.setTimeout(() => setActionBanner((cur) => (cur === msg ? null : cur)), 3400);
  };

  const handleGoogleSignIn = async () => {
    setAuthBusy(true);
    setAuthError(null);
    const res = await signInWithGooglePopup();
    setAuthBusy(false);
    if (!res.ok) {
      setAuthError(res.error || 'No se pudo iniciar sesión con Google.');
    } else {
      playSfx('win');
    }
  };

  const handleCopyCode = () => {
    if (!myProfile) return;
    navigator.clipboard?.writeText(myProfile.friendCode).catch(() => {});
    setCopiedCode(true);
    playSfx('tap');
    window.setTimeout(() => setCopiedCode(false), 1800);
  };

  const handleSendRequest = async (target: PokemateProfileDoc) => {
    if (!myProfile) return;
    setBusyId(target.uid);
    try {
      await sendPokemateFriendRequest(myProfile, target);
      playSfx('coin');
      showNotice(`Solicitud enviada a ${target.playerName}`);
    } catch (err) {
      showNotice(err instanceof Error ? err.message : 'No se pudo enviar la solicitud.');
    } finally {
      setBusyId(null);
    }
  };

  const handleRespondRequest = async (reqId: string, decision: 'accepted' | 'declined') => {
    setBusyId(reqId);
    try {
      await respondPokemateFriendRequest(reqId, decision);
      playSfx(decision === 'accepted' ? 'win' : 'tap');
      showNotice(decision === 'accepted' ? '¡Nuevo amigo añadido!' : 'Solicitud rechazada');
    } catch {
      showNotice('No se pudo actualizar la solicitud.');
    } finally {
      setBusyId(null);
    }
  };

  const handleOpenVisit = async (friendUid: string) => {
    playSfx('visitor');
    setVisitLoading(true);
    setVisitRoom('jardin');
    setVisitPranked(false);
    setGiftPanelOpen(false);
    try {
      const profile = await getPokemateProfile(friendUid);
      if (!profile) {
        showNotice('Tu amigo aún no ha sincronizado su casa.');
        return;
      }
      setVisitingFriend(profile);
      onVisitedFriend(friendUid);
    } catch {
      showNotice('Error al cargar la casa de tu amigo.');
    } finally {
      setVisitLoading(false);
    }
  };

  const handleAnnoyFriend = async () => {
    if (!authUser || !myProfile || !visitingFriend) return;
    const now = Date.now();
    if (now - lastPrankAt < 10_000) {
      const secs = Math.ceil((10_000 - (now - lastPrankAt)) / 1000);
      showNotice(`Espera ${secs}s antes de volver a molestar a ${visitingFriend.petName}`);
      return;
    }
    setLastPrankAt(now);
    setVisitPranked(true);
    setVisitReaction('grumpy');
    setVisitReactionTick((t) => t + 1);
    playSfx('miss');
    try {
      await sendPokematePrank(authUser.uid, myProfile.playerName, visitingFriend.uid);
      onSentPrank(visitingFriend.playerName);
      showNotice(
        `¡Has molestado a ${visitingFriend.petName}! Estará enfadado cuando ${visitingFriend.playerName} vuelva a entrar.`
      );
    } catch {
      showNotice('No se pudo enviar la travesura.');
    }
  };

  const handleConfirmSendGift = async () => {
    if (!authUser || !myProfile || !visitingFriend || sendingGift) return;
    let cat: Exclude<PokemateGiftCategory, 'none'> = 'coins';
    let itemId = 'coins';
    let itemLabel = 'Monedas';
    let qty = 0;

    if (giftCat === 'food') {
      const food = FOOD_BY_ID.get(selectedFoodId);
      const owned = food ? save.inventory[food.id] || 0 : 0;
      if (!food || owned <= 0) {
        showNotice('Elige un alimento disponible en tu despensa.');
        return;
      }
      cat = 'food';
      itemId = food.id;
      itemLabel = food.name;
      qty = Math.max(1, Math.min(owned, giftQty));
    } else if (giftCat === 'supply') {
      const sup = selectedSupplyId ? BATH_SUPPLY_BY_ID.get(selectedSupplyId) : undefined;
      const owned = sup ? save.bathSupplies[sup.id as keyof PetSave['bathSupplies']] || 0 : 0;
      if (!sup || owned <= 0) {
        showNotice('Elige un suministro disponible.');
        return;
      }
      cat = 'supply';
      itemId = sup.id;
      itemLabel = sup.name.split(' (')[0];
      qty = Math.max(1, Math.min(owned, giftQty));
    } else {
      if (save.coins < selectedCoinsAmt) {
        showNotice('No tienes suficientes monedas.');
        return;
      }
      cat = 'coins';
      itemId = 'coins';
      itemLabel = `${selectedCoinsAmt} monedas`;
      qty = selectedCoinsAmt;
    }

    setSendingGift(true);
    try {
      await sendPokemateGift(
        authUser.uid,
        myProfile.playerName,
        visitingFriend.uid,
        cat,
        itemId,
        itemLabel,
        qty,
        giftNote
      );
      playSfx('win');
      setVisitReaction('hearts');
      setVisitReactionTick((t) => t + 1);
      onSentGift(cat, itemId, itemLabel, qty, visitingFriend.playerName);
      setGiftPanelOpen(false);
      setGiftNote('');
      setGiftQty(1);
      showNotice(`¡Regalo enviado (${itemLabel}) a ${visitingFriend.playerName}!`);
    } catch {
      showNotice('No se pudo enviar el regalo.');
    } finally {
      setSendingGift(false);
    }
  };

  // Helper describing the friend's current room decoration
  const visitRoomSummary = useMemo(() => {
    if (!visitingFriend) return '';
    if (visitRoom === 'jardin') {
      const b = BIOME_BY_ID.get(visitingFriend.gardenBiome);
      return `Bioma: ${b?.label || 'Pradera Verde'}`;
    }
    const r = visitingFriend.roomStyles[visitRoom];
    const wall = WALL_CATALOG.find((w) => w.id === r.wall)?.name || 'Clásica';
    const floor = FLOOR_CATALOG.find((f) => f.id === r.floor)?.name || 'Clásico';
    const extras = [r.mueble_izq, r.mueble_der, r.alfombra, r.pared_extra]
      .filter((id): id is string => Boolean(id))
      .map((id) => ROOM_DECOR_BY_ID.get(id)?.name)
      .filter((n): n is string => Boolean(n));
    return `Pared: ${wall} · Suelo: ${floor}${extras.length ? ` · Muebles: ${extras.join(', ')}` : ''}`;
  }, [visitingFriend, visitRoom]);

  return (
    <div className="fixed inset-0 z-50 bg-[#1a1d36]/60 backdrop-blur-[2px] flex items-center justify-center p-2.5 sm:p-4">
      <div className="w-full max-w-xl bg-[#fbf4e3] rounded-2xl border-2 border-[#c9b186] shadow-[0_14px_36px_rgba(25,28,54,0.35)] overflow-hidden flex flex-col max-h-[90dvh]">
        {/* Header */}
        <div className="cozy-header text-white px-4 py-3 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            {visitingFriend ? (
              <button
                type="button"
                onClick={() => {
                  playSfx('tap');
                  setVisitingFriend(null);
                  setGiftPanelOpen(false);
                }}
                className="w-8 h-8 rounded-lg bg-[#52588a] hover:bg-[#61689e] flex items-center justify-center cursor-pointer shrink-0"
                aria-label="Volver a amigos"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
            ) : (
              <Users className="w-5 h-5 text-[#f7d364] shrink-0" />
            )}
            {visitingFriend && (
              <PixelPortrait
                dex={visitingFriend.avatarDex ?? visitingFriend.petDex}
                isShiny={Boolean(visitingFriend.avatarShiny)}
                alt={visitingFriend.playerName}
                sizePx={36}
                shape="circle"
              />
            )}
            <div className="min-w-0">
              <h2 className="text-base font-bold leading-tight truncate">
                {visitingFriend
                  ? `Casa de ${visitingFriend.playerName}`
                  : 'Amigos y Visitas'}
              </h2>
              {visitingFriend && (
                <p className="text-[11px] text-[#cfd5f5] truncate">
                  {visitingFriend.petName} · Nv. {visitingFriend.level} · Ánimo{' '}
                  {visitingFriend.mood}%
                </p>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar amigos"
            className="w-8 h-8 rounded-lg bg-[#52588a] hover:bg-[#61689e] flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Contextual Toast Banner */}
        {actionBanner && (
          <div className="px-4 py-2 bg-[#fae7b5] border-b border-[#d9b86c] text-[#452e09] text-xs font-semibold text-center shrink-0">
            {actionBanner}
          </div>
        )}

        {/* Unauthenticated State -> Google Sign-In */}
        {!authUser ? (
          <div className="p-6 flex flex-col items-center text-center space-y-4 overflow-y-auto">
            <div className="w-16 h-16 rounded-2xl bg-[#efe3c8] border-2 border-[#d2bd94] flex items-center justify-center">
              <Users className="w-8 h-8 text-[#5c4f3d]" />
            </div>
            <div className="space-y-1.5 max-w-sm">
              <h3 className="text-base font-bold text-[#35324a]">
                Conecta tu cuenta para jugar con amigos
              </h3>
              <p className="text-xs text-[#695c4c] leading-relaxed">
                Inicia sesión con Google para obtener tu código único de entrenador, visitar todas
                las salas decoradas de tus amigos, enviarles regalos o gastarles bromas a sus
                Pokémon.
              </p>
            </div>
            {authError && (
              <p className="text-xs text-[#b91c1c] bg-[#fee2e2] border border-[#fca5a5] rounded-xl px-3 py-2 max-w-sm">
                {authError}
              </p>
            )}
            <button
              type="button"
              disabled={authBusy}
              onClick={handleGoogleSignIn}
              className="cozy-gold-btn px-5 py-2.5 rounded-xl text-sm font-bold inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
            >
              <LogIn className="w-4 h-4" />
              <span>{authBusy ? 'Conectando…' : 'Iniciar sesión con Google'}</span>
            </button>
          </div>
        ) : visitingFriend ? (
          /* ================= VISITING A FRIEND'S FULL DECORATED HOUSE ================= */
          <div className="flex-1 min-h-0 flex flex-col overflow-y-auto">
            {/* Room Switcher Tabs */}
            <div className="px-3 pt-2.5 pb-2 bg-[#f3e8cf] border-b border-[#dfd0b0] grid grid-cols-4 gap-1.5 shrink-0">
              {(['jardin', 'cocina', 'bano', 'dormitorio'] as const).map((r) => {
                const active = visitRoom === r;
                return (
                  <button
                    key={r}
                    type="button"
                    onClick={() => {
                      playSfx('tap');
                      setVisitRoom(r);
                    }}
                    className={`py-1.5 px-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#3d426b] text-white shadow-xs'
                        : 'bg-[#fffdf8] text-[#4e463b] border border-[#d6c29c] hover:bg-[#fcf3de]'
                    }`}
                  >
                    {ROOM_INFO[r].name}
                  </button>
                );
              })}
            </div>

            {/* Interactive Full Room Canvas + Friend's Pokémon */}
            <div className="relative w-full h-[270px] sm:h-[310px] shrink-0 overflow-hidden border-b border-[#d6c29c]">
              <PixelRoomCanvas
                room={visitRoom}
                gardenBiome={visitingFriend.gardenBiome}
                isSleeping={false}
                roomStyles={visitingFriend.roomStyles}
                decorColors={visitingFriend.decorColors}
                decorOffsets={visitingFriend.decorOffsets}
              />
              <div className="relative z-10 w-full h-full flex items-end justify-center pb-3">
                <PixelPokemonSprite
                  dex={visitingFriend.petDex}
                  isShiny={Boolean(visitingFriend.petShiny)}
                  room={visitRoom}
                  gardenBiome={visitingFriend.gardenBiome}
                  isSleeping={false}
                  isDirty={false}
                  isExcited={visitReaction === 'hearts'}
                  isGrumpy={visitPranked || visitingFriend.mood < 28}
                  reaction={visitReaction}
                  reactionTick={visitReactionTick}
                  soapLevel={0}
                  equippedClothing={visitingFriend.equippedClothing}
                  enableWander
                  sizePx={164}
                />
              </div>
              <div className="absolute top-2.5 left-2.5 z-20 px-2.5 py-1 rounded-lg bg-[#fcf7ea]/92 border border-[#d6c29c] text-[11px] font-semibold text-[#3f372d] inline-flex items-center gap-1.5">
                <Home className="w-3.5 h-3.5 text-[#8c6432]" />
                <span>{ROOM_INFO[visitRoom].name}</span>
              </div>
            </div>

            {/* House Decor Summary + Prank / Gift Actions */}
            <div className="p-3.5 space-y-3">
              <div className="px-3 py-2 rounded-xl bg-[#fffdf7] border border-[#dfd0b0] text-[11px] text-[#5e5243]">
                <span className="font-bold text-[#35324a]">Decoración: </span>
                {visitRoomSummary}
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={handleAnnoyFriend}
                  className="min-h-[44px] px-3 py-2 rounded-xl bg-[#fee2e2] hover:bg-[#fecaca] border-2 border-[#e57373] text-[#881337] text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                >
                  <Flame className="w-4 h-4 shrink-0" />
                  <span>Molestar a {visitingFriend.petName}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    playSfx('tap');
                    setGiftPanelOpen((o) => !o);
                  }}
                  className="cozy-green-btn min-h-[44px] px-3 py-2 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Gift className="w-4 h-4 shrink-0" />
                  <span>Enviar regalo</span>
                </button>
              </div>

              {/* Chosen Gift Composer */}
              {giftPanelOpen && (
                <div className="rounded-2xl bg-[#fffdf7] border-2 border-[#d6c29c] p-3 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#35324a]">
                      Elige el regalo de tu inventario
                    </span>
                    <div className="flex items-center gap-1 bg-[#efe3c8] p-0.5 rounded-lg">
                      {(
                        [
                          ['food', 'Comida'],
                          ['supply', 'Baño/Cura'],
                          ['coins', 'Monedas'],
                        ] as const
                      ).map(([cId, label]) => (
                        <button
                          key={cId}
                          type="button"
                          onClick={() => {
                            setGiftCat(cId);
                            setGiftQty(1);
                          }}
                          className={`px-2 py-1 rounded-md text-[11px] font-bold cursor-pointer ${
                            giftCat === cId
                              ? 'bg-[#3d426b] text-white'
                              : 'text-[#5b5042]'
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {giftCat === 'food' && (
                    ownedGiftFoods.length === 0 ? (
                      <p className="text-xs text-[#6f6354] py-2 text-center">
                        No tienes comida o bebidas en la despensa.
                      </p>
                    ) : (
                      <div className="space-y-2">
                        <div className="flex gap-1.5 overflow-x-auto no-scrollbar py-0.5">
                          {ownedGiftFoods.map((f) => {
                            const selected = selectedFoodId === f.id;
                            const owned = save.inventory[f.id] || 0;
                            return (
                              <button
                                key={f.id}
                                type="button"
                                onClick={() => {
                                  setSelectedFoodId(f.id);
                                  setGiftQty(1);
                                }}
                                className={`shrink-0 px-2.5 py-1.5 rounded-xl border flex items-center gap-1.5 text-left cursor-pointer ${
                                  selected
                                    ? 'bg-[#fae39e] border-[#c88d28] text-[#422a08]'
                                    : 'bg-[#fbf4e3] border-[#dfd0b0] text-[#453a2e]'
                                }`}
                              >
                                <ItemPixelIcon item={f} size={20} />
                                <div className="text-[11px] leading-tight">
                                  <div className="font-bold whitespace-nowrap">{f.name}</div>
                                  <div className="text-[10px] opacity-75">Tienes {owned}</div>
                                </div>
                              </button>
                            );
                          })}
                        </div>
                        {selectedFoodId && (save.inventory[selectedFoodId] || 0) > 1 && (
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-semibold text-[#5b5042]">Cantidad:</span>
                            <div className="inline-flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => setGiftQty((q) => Math.max(1, q - 1))}
                                className="w-7 h-7 rounded-lg bg-[#efe3c8] font-bold cursor-pointer"
                              >
                                -
                              </button>
                              <span className="font-num font-bold w-6 text-center">{giftQty}</span>
                              <button
                                type="button"
                                onClick={() =>
                                  setGiftQty((q) =>
                                    Math.min(5, save.inventory[selectedFoodId] || 1, q + 1)
                                  )
                                }
                                className="w-7 h-7 rounded-lg bg-[#efe3c8] font-bold cursor-pointer"
                              >
                                +
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    )
                  )}

                  {giftCat === 'supply' && (
                    ownedGiftSupplies.length === 0 ? (
                      <p className="text-xs text-[#6f6354] py-2 text-center">
                        No tienes consumibles de baño/cura disponibles.
                      </p>
                    ) : (
                      <div className="space-y-2">
                        <div className="flex gap-1.5 overflow-x-auto no-scrollbar py-0.5">
                          {ownedGiftSupplies.map((s) => {
                            const selected = selectedSupplyId === s.id;
                            const owned =
                              save.bathSupplies[s.id as keyof PetSave['bathSupplies']] || 0;
                            return (
                              <button
                                key={s.id}
                                type="button"
                                onClick={() => {
                                  setSelectedSupplyId(s.id);
                                  setGiftQty(1);
                                }}
                                className={`shrink-0 px-2.5 py-1.5 rounded-xl border flex items-center gap-1.5 text-left cursor-pointer ${
                                  selected
                                    ? 'bg-[#fae39e] border-[#c88d28] text-[#422a08]'
                                    : 'bg-[#fbf4e3] border-[#dfd0b0] text-[#453a2e]'
                                }`}
                              >
                                <CareSupplyPixelIcon id={s.id} size={18} />
                                <div className="text-[11px] leading-tight">
                                  <div className="font-bold whitespace-nowrap">
                                    {s.name.split(' (')[0]}
                                  </div>
                                  <div className="text-[10px] opacity-75">Tienes {owned}</div>
                                </div>
                              </button>
                            );
                          })}
                        </div>
                        {selectedSupplyId &&
                          (save.bathSupplies[selectedSupplyId as keyof PetSave['bathSupplies']] ||
                            0) > 1 && (
                            <div className="flex items-center justify-between text-xs">
                              <span className="font-semibold text-[#5b5042]">Cantidad:</span>
                              <div className="inline-flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => setGiftQty((q) => Math.max(1, q - 1))}
                                  className="w-7 h-7 rounded-lg bg-[#efe3c8] font-bold cursor-pointer"
                                >
                                  -
                                </button>
                                <span className="font-num font-bold w-6 text-center">{giftQty}</span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setGiftQty((q) =>
                                      Math.min(
                                        5,
                                        save.bathSupplies[
                                          selectedSupplyId as keyof PetSave['bathSupplies']
                                        ] || 1,
                                        q + 1
                                      )
                                    )
                                  }
                                  className="w-7 h-7 rounded-lg bg-[#efe3c8] font-bold cursor-pointer"
                                >
                                  +
                                </button>
                              </div>
                            </div>
                          )}
                      </div>
                    )
                  )}

                  {giftCat === 'coins' && (
                    <div className="grid grid-cols-4 gap-1.5">
                      {[10, 25, 50, 100].map((amt) => {
                        const disabled = save.coins < amt;
                        return (
                          <button
                            key={amt}
                            type="button"
                            disabled={disabled}
                            onClick={() => setSelectedCoinsAmt(amt)}
                            className={`py-2 rounded-xl border text-xs font-num font-bold inline-flex items-center justify-center gap-1 cursor-pointer disabled:opacity-45 ${
                              selectedCoinsAmt === amt
                                ? 'bg-[#fae39e] border-[#c88d28] text-[#422a08]'
                                : 'bg-[#fbf4e3] border-[#dfd0b0] text-[#453a2e]'
                            }`}
                          >
                            <PixelCoinIcon size={13} />
                            <span>{amt}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  <input
                    type="text"
                    value={giftNote}
                    onChange={(e) => setGiftNote(e.target.value)}
                    maxLength={80}
                    placeholder="Dedicatoria opcional..."
                    className="w-full px-3 py-1.5 rounded-xl bg-[#fbf4e3] border border-[#d6c29c] text-xs text-[#35324a] focus:outline-none focus:border-[#3d426b]"
                  />

                  <button
                    type="button"
                    disabled={sendingGift}
                    onClick={handleConfirmSendGift}
                    className="cozy-gold-btn w-full py-2 rounded-xl text-xs font-bold cursor-pointer disabled:opacity-60"
                  >
                    {sendingGift
                      ? 'Enviando…'
                      : `Confirmar y enviar a ${visitingFriend.playerName}`}
                  </button>
                </div>
              )}
            </div>
          </div>
        ) : (
          /* ================= FRIENDS DIRECTORY, REQUESTS & SEARCH ================= */
          <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
            {/* My Trainer Code Card */}
            <div className="px-4 py-2.5 bg-[#f4ebd4] border-b border-[#dfd0b0] flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <PixelPortrait
                  dex={save.avatarDex ?? save.dex}
                  isShiny={Boolean(save.avatarShiny)}
                  alt={save.nickname}
                  sizePx={40}
                  shape="square"
                />
                <div className="min-w-0">
                  <div className="text-xs font-bold text-[#35324a] truncate">
                    {myProfile?.playerName} · Código:{' '}
                    <span className="font-num text-[#3d426b]">{myProfile?.friendCode}</span>
                  </div>
                  <div className="text-[10px] text-[#6d604e] truncate">
                    Comparte este código para que te agreguen
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={handleCopyCode}
                  title="Copiar código"
                  className="px-2.5 py-1.5 rounded-lg bg-[#fffdf7] hover:bg-[#fcf1d4] border border-[#d6c29c] text-[11px] font-bold text-[#493e2e] inline-flex items-center gap-1 cursor-pointer"
                >
                  {copiedCode ? (
                    <Check className="w-3.5 h-3.5 text-[#15803d]" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  <span>{copiedCode ? 'Copiado' : 'Copiar'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => signOutFirebaseAccount()}
                  title="Cerrar sesión"
                  aria-label="Cerrar sesión"
                  className="w-8 h-8 rounded-lg bg-[#fffdf7] hover:bg-[#fee2e2] border border-[#d6c29c] flex items-center justify-center text-[#6e5f4b] hover:text-[#b91c1c] cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Sub-tabs */}
            <div className="px-4 pt-2.5 pb-2 border-b border-[#e4d5b6] grid grid-cols-3 gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => {
                  playSfx('tap');
                  setTab('friends');
                }}
                className={`py-1.5 px-2 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                  tab === 'friends'
                    ? 'bg-[#3d426b] text-white'
                    : 'bg-[#fffdf8] border border-[#d6c29c] text-[#4e463b]'
                }`}
              >
                <UserCheck className="w-3.5 h-3.5" />
                <span>Amigos ({acceptedFriends.length})</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  playSfx('tap');
                  setTab('requests');
                }}
                className={`relative py-1.5 px-2 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                  tab === 'requests'
                    ? 'bg-[#3d426b] text-white'
                    : 'bg-[#fffdf8] border border-[#d6c29c] text-[#4e463b]'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Solicitudes ({incomingRequests.length})</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  playSfx('tap');
                  setTab('search');
                }}
                className={`py-1.5 px-2 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                  tab === 'search'
                    ? 'bg-[#3d426b] text-white'
                    : 'bg-[#fffdf8] border border-[#d6c29c] text-[#4e463b]'
                }`}
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>Añadir</span>
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 min-h-0 overflow-y-auto p-4 space-y-2.5">
              {tab === 'friends' && (
                <>
                  {acceptedFriends.length === 0 ? (
                    <div className="text-center py-8 px-4 space-y-2">
                      <p className="text-sm font-bold text-[#4a4236]">
                        Aún no tienes amigos agregados
                      </p>
                      <p className="text-xs text-[#756756]">
                        Pasa a la pestaña «Añadir» para buscar a otros jugadores por su nombre o
                        código PM-.
                      </p>
                    </div>
                  ) : (
                    acceptedFriends.map((req) => {
                      const amSender = req.fromUid === authUser.uid;
                      const friendUid = amSender ? req.toUid : req.fromUid;
                      const friendName = amSender ? req.toName : req.fromName;
                      const friendCode = amSender ? req.toCode : req.fromCode;
                      const friendDex = amSender ? req.toPetDex : req.fromPetDex;
                      const friendPet = amSender ? req.toPetName : req.fromPetName;
                      return (
                        <div
                          key={req.id}
                          className="p-2.5 rounded-2xl bg-[#fffdf8] border-2 border-[#dfd0b0] flex items-center justify-between gap-2.5"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <PixelPortrait
                              dex={friendDex}
                              alt={friendPet}
                              sizePx={44}
                              shape="square"
                            />
                            <div className="min-w-0">
                              <div className="text-sm font-bold text-[#35324a] truncate">
                                {friendName}
                              </div>
                              <div className="text-[11px] text-[#6d604e] truncate">
                                {friendPet} · <span className="font-num">{friendCode}</span>
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              disabled={visitLoading}
                              onClick={() => handleOpenVisit(friendUid)}
                              className="cozy-blue-btn px-3 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                            >
                              <Home className="w-3.5 h-3.5" />
                              <span>Visitar</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                playSfx('tap');
                                void removePokemateFriendship(req.id);
                              }}
                              title="Eliminar amigo"
                              aria-label={`Eliminar a ${friendName}`}
                              className="w-8 h-8 rounded-xl bg-[#f7eed7] hover:bg-[#fee2e2] border border-[#d6c29c] flex items-center justify-center text-[#7a6b58] hover:text-[#b91c1c] cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </>
              )}

              {tab === 'requests' && (
                <div className="space-y-3">
                  {incomingRequests.length === 0 && outgoingRequests.length === 0 && (
                    <div className="text-center py-8 text-xs text-[#756756]">
                      No tienes solicitudes pendientes.
                    </div>
                  )}
                  {incomingRequests.map((req) => (
                    <div
                      key={req.id}
                      className="p-2.5 rounded-2xl bg-[#fffdf8] border-2 border-[#d6c29c] flex items-center justify-between gap-2"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <PixelPortrait
                          dex={req.fromPetDex}
                          alt={req.fromPetName}
                          sizePx={40}
                          shape="square"
                        />
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-[#35324a] truncate">
                            {req.fromName}
                          </div>
                          <div className="text-[11px] text-[#6d604e] truncate">
                            {req.fromPetName} · {req.fromCode}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          disabled={busyId === req.id}
                          onClick={() => handleRespondRequest(req.id, 'accepted')}
                          className="cozy-green-btn px-2.5 py-1.5 rounded-xl text-xs font-bold cursor-pointer"
                        >
                          Aceptar
                        </button>
                        <button
                          type="button"
                          disabled={busyId === req.id}
                          onClick={() => handleRespondRequest(req.id, 'declined')}
                          className="px-2.5 py-1.5 rounded-xl bg-[#f1e6cd] border border-[#cbb68e] text-xs font-bold text-[#5a4e3f] cursor-pointer"
                        >
                          Rechazar
                        </button>
                      </div>
                    </div>
                  ))}
                  {outgoingRequests.map((req) => (
                    <div
                      key={req.id}
                      className="p-2.5 rounded-2xl bg-[#f8f1df] border border-[#dfd0b0] flex items-center justify-between gap-2 opacity-85"
                    >
                      <div className="text-xs text-[#5b5042] truncate">
                        Enviada a <strong>{req.toName}</strong> ({req.toPetName}) · Esperando
                        respuesta
                      </div>
                      <button
                        type="button"
                        onClick={() => removePokemateFriendship(req.id)}
                        className="text-[11px] font-semibold text-[#991b1b] hover:underline shrink-0 cursor-pointer"
                      >
                        Cancelar
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {tab === 'search' && (
                <div className="space-y-3">
                  <div className="relative">
                    <Search className="w-4 h-4 text-[#8c7b65] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={searchText}
                      onChange={(e) => setSearchText(e.target.value)}
                      placeholder="Buscar por código PM-XXXXXX o nombre..."
                      className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#fffdf8] border-2 border-[#d6c29c] text-xs text-[#35324a] focus:outline-none focus:border-[#3d426b]"
                    />
                  </div>

                  {searching ? (
                    <div className="text-center py-6 text-xs text-[#756756]">
                      Buscando entrenadores…
                    </div>
                  ) : searchResults.length === 0 ? (
                    <div className="text-center py-6 text-xs text-[#756756]">
                      No se encontraron entrenadores con ese criterio.
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {searchResults.map((prof) => {
                        const existingRel = requests.find(
                          (r) =>
                            r.participants.includes(prof.uid) &&
                            (r.status === 'accepted' || r.status === 'pending')
                        );
                        return (
                          <div
                            key={prof.uid}
                            className="p-2.5 rounded-2xl bg-[#fffdf8] border-2 border-[#dfd0b0] flex items-center justify-between gap-2"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <PixelPortrait
                                dex={prof.avatarDex ?? prof.petDex}
                                isShiny={Boolean(prof.avatarShiny)}
                                alt={prof.petName}
                                sizePx={40}
                                shape="square"
                              />
                              <div className="min-w-0">
                                <div className="text-xs font-bold text-[#35324a] truncate">
                                  {prof.playerName}
                                </div>
                                <div className="text-[11px] text-[#6d604e] truncate">
                                  {prof.petName} · Nv. {prof.level} ·{' '}
                                  <span className="font-num">{prof.friendCode}</span>
                                </div>
                              </div>
                            </div>
                            {existingRel?.status === 'accepted' ? (
                              <span className="px-2.5 py-1 rounded-lg bg-[#dcfce7] text-[#166534] text-[11px] font-bold shrink-0">
                                Ya sois amigos
                              </span>
                            ) : existingRel?.status === 'pending' ? (
                              <span className="px-2.5 py-1 rounded-lg bg-[#fef3c7] text-[#92400e] text-[11px] font-bold shrink-0">
                                Pendiente
                              </span>
                            ) : (
                              <button
                                type="button"
                                disabled={busyId === prof.uid}
                                onClick={() => handleSendRequest(prof)}
                                className="cozy-gold-btn px-3 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1 cursor-pointer shrink-0"
                              >
                                <UserPlus className="w-3.5 h-3.5" />
                                <span>Añadir</span>
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
