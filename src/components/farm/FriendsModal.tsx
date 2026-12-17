import React, { useEffect, useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  ArrowLeftRight,
  Check,
  Coins,
  Copy,
  Gift,
  Home,
  LogIn,
  LogOut,
  RefreshCw,
  Search,
  Send,
  ShieldAlert,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { MEDICINES, POKEBALLS } from '../../farm/catalog';
import { MATERIALS } from '../../farm/crafting';
import type { FarmEngine } from '../../farm/engine';
import {
  getFarmProfile,
  proposePokemonTrade,
  removeFriendship,
  respondFriendRequest,
  searchFarmProfiles,
  sendFriendRequest,
  sendResourceRequest,
  syncMyFarmProfile,
  updateResourceRequestStatus,
  updateTradeOfferStatus,
  type FarmProfileDoc,
  type FriendRequestDoc,
  type PublicFarmPokemon,
  type ResourceRequestDoc,
  type ResourceRequestKind,
  type TradeOfferDoc,
} from '../../farm/friendsService';
import type { FarmSaveData } from '../../farm/types';
import {
  signInWithGooglePopup,
  signOutFirebaseAccount,
} from '../../game/firebase';
import { FOODS } from '../../sanctuary/foods';
import { sanctuaryAudio } from '../../sanctuary/sanctuaryAudio';
import { FriendFarmVisitModal } from './FriendFarmVisitModal';
import { PokemonThumb } from './PokemonThumb';

type FriendsTab = 'amigos' | 'buscar' | 'intercambios' | 'recursos';

interface Props {
  user: User | null;
  myProfile: FarmProfileDoc | null;
  friendRequests: FriendRequestDoc[];
  tradeOffers: TradeOfferDoc[];
  resourceRequests: ResourceRequestDoc[];
  save: FarmSaveData;
  enclosureCount: number;
  engine: FarmEngine;
  onProfileSynced: (p: FarmProfileDoc) => void;
  onClose: () => void;
}

const RESOURCE_OPTIONS_BY_KIND: Record<
  ResourceRequestKind,
  Array<{ id: string; label: string }>
> = {
  material: MATERIALS.slice(0, 24).map((m) => ({ id: m.id, label: m.name })),
  food: FOODS.slice(0, 24).map((f) => ({ id: f.id, label: f.name })),
  ball: POKEBALLS.map((b) => ({ id: b.id, label: b.name })),
  medicine: MEDICINES.map((m) => ({ id: m.id, label: m.name })),
  coins: [{ id: 'coins', label: 'Monedas de la Granja' }],
};

export const FriendsModal: React.FC<Props> = ({
  user,
  myProfile,
  friendRequests,
  tradeOffers,
  resourceRequests,
  save,
  enclosureCount,
  engine,
  onProfileSynced,
  onClose,
}) => {
  const [tab, setTab] = useState<FriendsTab>('amigos');
  const [busyMsg, setBusyMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);

  // Search state
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<FarmProfileDoc[]>([]);
  const [searching, setSearching] = useState(false);

  // Cached friend farm profiles (for visiting & trading)
  const [friendProfiles, setFriendProfiles] = useState<Record<string, FarmProfileDoc>>({});
  const [visitingFriend, setVisitingFriend] = useState<FarmProfileDoc | null>(null);

  // Propose Trade form state
  const [tradeTargetUid, setTradeTargetUid] = useState<string>('');
  const [tradeMyPetUid, setTradeMyPetUid] = useState<string>(save.pokemon[0]?.uid || '');
  const [tradeFriendPetUid, setTradeFriendPetUid] = useState<string>('');

  // Resource Request form state
  const [resTargetUid, setResTargetUid] = useState<string>('');
  const [resKind, setResKind] = useState<ResourceRequestKind>('material');
  const [resItemId, setResItemId] = useState<string>(RESOURCE_OPTIONS_BY_KIND.material[0]?.id || 'trigo');
  const [resQty, setResQty] = useState<number>(3);
  const [resNote, setResNote] = useState<string>('');

  const myUid = user?.uid || '';

  const acceptedFriends = useMemo(
    () => friendRequests.filter((r) => r.status === 'accepted'),
    [friendRequests]
  );
  const incomingFriendReqs = useMemo(
    () => friendRequests.filter((r) => r.status === 'pending' && r.toUid === myUid),
    [friendRequests, myUid]
  );
  const outgoingFriendReqs = useMemo(
    () => friendRequests.filter((r) => r.status === 'pending' && r.fromUid === myUid),
    [friendRequests, myUid]
  );

  const friendUids = useMemo(
    () =>
      acceptedFriends.map((fr) => (fr.fromUid === myUid ? fr.toUid : fr.fromUid)),
    [acceptedFriends, myUid]
  );

  // Auto-load profiles of accepted friends
  useEffect(() => {
    if (!user || friendUids.length === 0) return;
    let active = true;
    (async () => {
      const updates: Record<string, FarmProfileDoc> = {};
      for (const uid of friendUids) {
        if (!friendProfiles[uid]) {
          try {
            const prof = await getFarmProfile(uid);
            if (prof) updates[uid] = prof;
          } catch {
            // ignore individual fetch error
          }
        }
      }
      if (active && Object.keys(updates).length > 0) {
        setFriendProfiles((prev) => ({ ...prev, ...updates }));
      }
    })();
    return () => {
      active = false;
    };
  }, [user, friendUids.join(',')]);

  // Default target friend for Trade & Resource forms
  useEffect(() => {
    if (!tradeTargetUid && friendUids[0]) setTradeTargetUid(friendUids[0]);
    if (!resTargetUid && friendUids[0]) setResTargetUid(friendUids[0]);
  }, [friendUids.join(',')]);

  // Auto-load discoverable players when opening Buscar tab
  useEffect(() => {
    if (tab === 'buscar' && user && searchResults.length === 0 && !searching) {
      void runSearch('');
    }
  }, [tab, user]);

  const handleSignIn = async () => {
    setErrorMsg(null);
    setBusyMsg('Conectando con Google...');
    const res = await signInWithGooglePopup();
    if (!res.ok || !res.user) {
      setBusyMsg(null);
      setErrorMsg(res.error || 'No se pudo iniciar sesión.');
      return;
    }
    try {
      const prof = await syncMyFarmProfile(res.user, save, enclosureCount);
      onProfileSynced(prof);
      sanctuaryAudio.upgrade();
    } catch {
      setErrorMsg('Conectado, pero no se pudo sincronizar tu perfil todavía. Pulsa Sincronizar.');
    } finally {
      setBusyMsg(null);
    }
  };

  const handleSyncNow = async () => {
    if (!user) return;
    setErrorMsg(null);
    setBusyMsg('Sincronizando tu granja...');
    try {
      const prof = await syncMyFarmProfile(user, save, enclosureCount);
      onProfileSynced(prof);
      sanctuaryAudio.tap();
      engine.notify('☁️ Granja sincronizada para que tus amigos puedan visitarla.');
    } catch {
      setErrorMsg('No se pudo sincronizar ahora mismo.');
    } finally {
      setBusyMsg(null);
    }
  };

  const runSearch = async (text: string) => {
    if (!user) return;
    setSearching(true);
    setErrorMsg(null);
    try {
      const list = await searchFarmProfiles(text, user.uid);
      setSearchResults(list);
    } catch {
      setErrorMsg('No se pudo buscar entrenadores. Comprueba tu conexión.');
    } finally {
      setSearching(false);
    }
  };

  const handleSendFriendReq = async (target: FarmProfileDoc) => {
    if (!user || !myProfile) return;
    setErrorMsg(null);
    setBusyMsg(`Enviando solicitud a ${target.trainerName}...`);
    try {
      await sendFriendRequest(myProfile, target);
      sanctuaryAudio.upgrade();
      engine.notify(`📨 Solicitud de amistad enviada a ${target.trainerName}.`);
    } catch {
      setErrorMsg('Ya existe una solicitud o no se pudo enviar.');
    } finally {
      setBusyMsg(null);
    }
  };

  const handleVisitFriend = async (uid: string) => {
    setErrorMsg(null);
    setBusyMsg('Cargando granja de tu amigo...');
    try {
      const fresh = await getFarmProfile(uid);
      if (fresh) {
        setFriendProfiles((prev) => ({ ...prev, [uid]: fresh }));
        setVisitingFriend(fresh);
        sanctuaryAudio.tap();
      } else {
        setErrorMsg('Tu amigo aún no ha sincronizado su granja.');
      }
    } catch {
      setErrorMsg('No se pudo cargar la granja del amigo.');
    } finally {
      setBusyMsg(null);
    }
  };

  const handleProposeTrade = async () => {
    if (!myProfile || !tradeTargetUid) return;
    if (save.pokemon.length <= 1) {
      setErrorMsg('🛡️ Necesitas al menos 2 Pokémon en tu santuario para poder intercambiar.');
      return;
    }
    const friendProf = friendProfiles[tradeTargetUid];
    const myPet = save.pokemon.find((p) => p.uid === tradeMyPetUid);
    const frPet = friendProf?.pokemon.find((p) => p.uid === tradeFriendPetUid);
    if (!friendProf || !myPet || !frPet) {
      setErrorMsg('Elige tu Pokémon y el Pokémon de tu amigo para proponer el intercambio.');
      return;
    }
    if (engine.isPetBusy(myPet.uid)) {
      setErrorMsg(`${myPet.nickname} está ocupado en una expedición, hotel o guardería.`);
      return;
    }
    setErrorMsg(null);
    setBusyMsg('Enviando propuesta de intercambio...');
    try {
      await proposePokemonTrade(myProfile, friendProf, myPet, frPet);
      sanctuaryAudio.upgrade();
      engine.notify(`🤝 Propuesta de intercambio enviada a ${friendProf.trainerName}.`);
    } catch {
      setErrorMsg('No se pudo enviar la propuesta de intercambio.');
    } finally {
      setBusyMsg(null);
    }
  };

  const handleAcceptTrade = async (offer: TradeOfferDoc) => {
    if (!user) return;
    setErrorMsg(null);
    const res = engine.applyFriendTradeSwap(offer.toPetUid, {
      dex: offer.fromPetDex,
      nickname: offer.fromPetName,
      isShiny: offer.fromPetShiny,
      evolutionStage: offer.fromPetStage,
      bond: offer.fromPetBond,
      personality: offer.fromPetPersonality,
      fromTrainer: offer.fromName,
    });
    if (!res.ok) {
      setErrorMsg(res.error || 'No se pudo realizar el intercambio.');
      return;
    }
    setBusyMsg('Confirmando intercambio...');
    try {
      await updateTradeOfferStatus(offer.id, 'accepted');
      const synced = await syncMyFarmProfile(user, engine.save, engine.enclosures.length);
      onProfileSynced(synced);
    } catch {
      setErrorMsg('Error al confirmar el intercambio en la nube.');
    } finally {
      setBusyMsg(null);
    }
  };

  const handleCompleteTrade = async (offer: TradeOfferDoc) => {
    if (!user) return;
    setErrorMsg(null);
    const res = engine.applyFriendTradeSwap(offer.fromPetUid, {
      dex: offer.toPetDex,
      nickname: offer.toPetName,
      isShiny: offer.toPetShiny,
      evolutionStage: offer.toPetStage,
      bond: offer.toPetBond,
      personality: offer.toPetPersonality,
      fromTrainer: offer.toName,
    });
    if (!res.ok) {
      setErrorMsg(res.error || 'No se pudo completar el intercambio.');
      return;
    }
    setBusyMsg('Finalizando intercambio...');
    try {
      await updateTradeOfferStatus(offer.id, 'completed');
      const synced = await syncMyFarmProfile(user, engine.save, engine.enclosures.length);
      onProfileSynced(synced);
    } catch {
      setErrorMsg('Error al cerrar el intercambio en la nube.');
    } finally {
      setBusyMsg(null);
    }
  };

  const handleSendResourceReq = async () => {
    if (!myProfile || !resTargetUid) return;
    const friendProf = friendProfiles[resTargetUid];
    if (!friendProf) {
      setErrorMsg('Selecciona un amigo válido.');
      return;
    }
    const opts = RESOURCE_OPTIONS_BY_KIND[resKind];
    const picked = opts.find((o) => o.id === resItemId) || opts[0];
    if (!picked) return;
    setErrorMsg(null);
    setBusyMsg(`Enviando petición a ${friendProf.trainerName}...`);
    try {
      await sendResourceRequest(
        myProfile,
        friendProf,
        resKind,
        picked.id,
        picked.label,
        resQty,
        resNote
      );
      setResNote('');
      sanctuaryAudio.upgrade();
      engine.notify(`🎁 Petición de ${resQty}× ${picked.label} enviada a ${friendProf.trainerName}.`);
    } catch {
      setErrorMsg('No se pudo enviar la petición de recursos.');
    } finally {
      setBusyMsg(null);
    }
  };

  const handleAcceptResourceReq = async (req: ResourceRequestDoc) => {
    setErrorMsg(null);
    const ok = engine.consumeFriendResourceRequest(req.itemKind, req.itemId, req.qty);
    if (!ok) {
      setErrorMsg(`No tienes suficiente stock de ${req.qty}× ${req.itemLabel} en tu cofre para enviarlo.`);
      return;
    }
    setBusyMsg(`Enviando ${req.qty}× ${req.itemLabel} a ${req.fromName}...`);
    try {
      await updateResourceRequestStatus(req.id, 'accepted');
      engine.notify(`📦 ¡Enviaste ${req.qty}× ${req.itemLabel} a ${req.fromName}! (+25 EXP)`);
    } catch {
      // Roll back local deduction if cloud update failed
      engine.creditFriendResourceRequest(req.itemKind, req.itemId, req.qty, req.itemLabel, 'Reembolso');
      setErrorMsg('Error de red al confirmar el envío. Se devolvieron tus recursos.');
    } finally {
      setBusyMsg(null);
    }
  };

  const handleClaimResourceReq = async (req: ResourceRequestDoc) => {
    setErrorMsg(null);
    setBusyMsg('Recogiendo envío...');
    try {
      await updateResourceRequestStatus(req.id, 'claimed');
      engine.creditFriendResourceRequest(req.itemKind, req.itemId, req.qty, req.itemLabel, req.toName);
    } catch {
      setErrorMsg('No se pudo recoger el envío. Inténtalo de nuevo.');
    } finally {
      setBusyMsg(null);
    }
  };

  const pendingTradesBadge = tradeOffers.filter(
    (t) =>
      (t.status === 'pending' && t.toUid === myUid) ||
      (t.status === 'accepted' && t.fromUid === myUid)
  ).length;

  const pendingResBadge = resourceRequests.filter(
    (r) =>
      (r.status === 'pending' && r.toUid === myUid) ||
      (r.status === 'accepted' && r.fromUid === myUid)
  ).length;

  const selectedTradeFriendProf = friendProfiles[tradeTargetUid] || null;

  const myStockForRequest = (req: ResourceRequestDoc): number => {
    if (req.itemKind === 'coins') return save.coins;
    if (req.itemKind === 'material') return save.materialInventory[req.itemId] || 0;
    if (req.itemKind === 'food') return save.foodInventory[req.itemId] || 0;
    if (req.itemKind === 'ball') return save.ballInventory[req.itemId as keyof typeof save.ballInventory] || 0;
    if (req.itemKind === 'medicine')
      return save.medicineInventory[req.itemId as keyof typeof save.medicineInventory] || 0;
    return 0;
  };

  return (
    <>
      <div className="fixed inset-0 z-40 flex items-center justify-center p-2.5 bg-[#060a19]/85 backdrop-blur-sm">
        <div className="w-full max-w-4xl arcade-window rounded-2xl overflow-hidden flex flex-col max-h-[92dvh] text-white">
          {/* Header */}
          <div className="px-4 py-3 bg-gradient-to-r from-[#2563eb] via-[#4f46e5] to-[#7c3aed] border-b-[3px] border-[#0a1026] flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-black/30 border-2 border-[#ffd026] flex items-center justify-center shrink-0">
                <Users className="w-5 h-5 text-[#ffd026]" />
              </div>
              <div className="min-w-0">
                <h2 className="font-display text-lg leading-tight truncate">
                  Amigos del Santuario Online
                </h2>
                <p className="text-[11px] text-indigo-100 font-semibold truncate">
                  Agrega entrenadores, visita sus granjas, intercambia Pokémon y pide o envía recursos
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              aria-label="Cerrar Amigos"
              className="w-8 h-8 rounded-lg bg-black/30 hover:bg-black/50 border border-white/25 flex items-center justify-center cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Not Signed In Gate */}
          {!user ? (
            <div className="flex-1 p-6 bg-[#0d1534] flex flex-col items-center justify-center text-center space-y-4">
              <div className="w-16 h-16 rounded-2xl bg-indigo-950 border-2 border-[#ffd026] flex items-center justify-center">
                <Users className="w-8 h-8 text-[#ffd026]" />
              </div>
              <div className="space-y-1.5 max-w-md">
                <h3 className="font-display text-xl text-white">
                  Conecta tu cuenta para jugar con amigos
                </h3>
                <p className="text-xs text-[#b8ccf5] leading-relaxed">
                  Al iniciar sesión con Google recibirás tu <strong>Código de Amigo</strong> único para que otros jugadores puedan encontrarte, visitar tu granja, presentar sus Pokémon a los tuyos, intercambiar especies y ayudarte con recursos.
                </p>
              </div>
              {errorMsg && (
                <div className="rounded-xl bg-rose-950/70 border border-rose-400 px-3 py-2 text-xs text-rose-100 font-bold">
                  {errorMsg}
                </div>
              )}
              <button
                onClick={handleSignIn}
                disabled={Boolean(busyMsg)}
                className="arcade-btn-gold px-6 py-3 rounded-xl text-sm font-black inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <LogIn className="w-4 h-4" />
                <span>{busyMsg || 'Iniciar sesión con Google'}</span>
              </button>
            </div>
          ) : (
            <>
              {/* Profile Ribbon */}
              <div className="px-3.5 py-2 bg-[#0d1536] border-b border-[#263875] flex flex-wrap items-center justify-between gap-2 text-xs shrink-0">
                <div className="flex items-center gap-2 min-w-0">
                  <PokemonThumb
                    dex={myProfile?.avatarDex || save.playerProfile.avatarDex || 25}
                    isShiny={Boolean(myProfile?.avatarShiny)}
                    size={30}
                  />
                  <div className="min-w-0">
                    <div className="font-extrabold text-white truncate">
                      {myProfile?.trainerName || save.playerProfile.name} · Nv.{save.level}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono text-[11px] font-black text-[#ffd026]">
                        {myProfile?.friendCode || 'Sincronizando...'}
                      </span>
                      {myProfile?.friendCode && (
                        <button
                          onClick={() => {
                            void navigator.clipboard?.writeText(myProfile.friendCode);
                            setCopiedCode(true);
                            window.setTimeout(() => setCopiedCode(false), 1800);
                          }}
                          className="px-1.5 py-0.5 rounded bg-[#1a2961] hover:bg-[#243985] text-[10px] font-bold text-sky-200 inline-flex items-center gap-1 cursor-pointer"
                        >
                          {copiedCode ? <Check className="w-3 h-3 text-emerald-300" /> : <Copy className="w-3 h-3" />}
                          <span>{copiedCode ? 'Copiado' : 'Copiar'}</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={handleSyncNow}
                    disabled={Boolean(busyMsg)}
                    className="px-2.5 py-1.5 rounded-lg bg-[#192861] hover:bg-[#243985] border border-[#3a55b3] text-[11px] font-bold text-sky-100 inline-flex items-center gap-1 cursor-pointer"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${busyMsg ? 'animate-spin' : ''}`} />
                    <span>Sincronizar</span>
                  </button>
                  <button
                    onClick={() => void signOutFirebaseAccount()}
                    title="Cerrar sesión"
                    className="px-2 py-1.5 rounded-lg bg-rose-950/60 hover:bg-rose-900/70 border border-rose-500/40 text-[11px] font-bold text-rose-200 inline-flex items-center gap-1 cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* 4 Navigation Tabs */}
              <div className="grid grid-cols-4 gap-1.5 p-2 bg-[#0a112b] border-b-2 border-[#263875] shrink-0">
                {(
                  [
                    { id: 'amigos', label: `Amigos (${acceptedFriends.length})`, icon: <Users className="w-3.5 h-3.5" />, badge: 0 },
                    { id: 'buscar', label: 'Buscar', icon: <Search className="w-3.5 h-3.5" />, badge: incomingFriendReqs.length },
                    { id: 'intercambios', label: 'Intercambios', icon: <ArrowLeftRight className="w-3.5 h-3.5" />, badge: pendingTradesBadge },
                    { id: 'recursos', label: 'Recursos', icon: <Gift className="w-3.5 h-3.5" />, badge: pendingResBadge },
                  ] as const
                ).map((t) => {
                  const active = tab === t.id;
                  return (
                    <button
                      key={t.id}
                      onClick={() => {
                        sanctuaryAudio.tap();
                        setTab(t.id);
                      }}
                      className={`relative rounded-xl py-2 px-1.5 border-2 text-[11px] font-extrabold flex items-center justify-center gap-1 cursor-pointer transition-all ${
                        active
                          ? 'bg-gradient-to-b from-[#ffd026] to-[#f59e0b] text-[#111b40] border-white'
                          : 'bg-[#152254] text-[#b8ccf5] border-[#2c438a] hover:bg-[#1e3173]'
                      }`}
                    >
                      {t.icon}
                      <span className="truncate">{t.label}</span>
                      {t.badge > 0 && (
                        <span className="absolute -top-1.5 -right-1 min-w-[18px] h-[18px] rounded-full bg-rose-500 border border-white text-white text-[10px] font-black flex items-center justify-center px-1">
                          {t.badge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Status / Error Bar */}
              {(busyMsg || errorMsg) && (
                <div
                  className={`px-3.5 py-2 text-xs font-bold shrink-0 ${
                    errorMsg
                      ? 'bg-rose-950/80 text-rose-200 border-b border-rose-500/40'
                      : 'bg-sky-950/80 text-sky-200 border-b border-sky-500/40'
                  }`}
                >
                  {errorMsg || busyMsg}
                </div>
              )}

              {/* Tab Content */}
              <div className="flex-1 overflow-y-auto p-3.5 space-y-3 bg-[#0c1430]">
                {/* ============ TAB 1: AMIGOS ============ */}
                {tab === 'amigos' && (
                  <>
                    {acceptedFriends.length === 0 ? (
                      <div className="rounded-2xl border-2 border-[#2a3f85] bg-[#131d47] p-6 text-center space-y-3">
                        <Users className="w-10 h-10 text-sky-300 mx-auto" />
                        <h3 className="font-display text-lg">Todavía no tienes amigos agregados</h3>
                        <p className="text-xs text-[#b8ccf5] max-w-md mx-auto">
                          Comparte tu código <strong className="text-[#ffd026]">{myProfile?.friendCode}</strong> o entra en la pestaña <strong>Buscar</strong> para encontrar otros cuidadores de Granja Valserena.
                        </p>
                        <button
                          onClick={() => setTab('buscar')}
                          className="arcade-btn-gold px-4 py-2 rounded-xl text-xs font-black cursor-pointer"
                        >
                          Ir al Buscador de Entrenadores
                        </button>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                        {acceptedFriends.map((fr) => {
                          const otherUid = fr.fromUid === myUid ? fr.toUid : fr.fromUid;
                          const otherName = fr.fromUid === myUid ? fr.toName : fr.fromName;
                          const otherCode = fr.fromUid === myUid ? fr.toCode : fr.fromCode;
                          const otherDex = fr.fromUid === myUid ? fr.toAvatarDex : fr.fromAvatarDex;
                          const cached = friendProfiles[otherUid];
                          return (
                            <div
                              key={fr.id}
                              className="rounded-2xl border-2 border-[#2d438a] bg-[#131d47] p-3 flex flex-col gap-2.5"
                            >
                              <div className="flex items-center gap-2.5">
                                <div className="w-12 h-12 rounded-xl bg-[#0a1029] border-2 border-[#ffd026]/60 flex items-center justify-center shrink-0">
                                  <PokemonThumb dex={cached?.avatarDex || otherDex} size={40} />
                                </div>
                                <div className="min-w-0 flex-1">
                                  <div className="font-display text-base truncate text-white">
                                    {cached?.trainerName || otherName}
                                  </div>
                                  <div className="text-[11px] text-[#9dd6ff] font-bold truncate">
                                    {cached
                                      ? `Nv.${cached.level} · ${cached.pokemonCount} Pokémon · ${cached.friendCode}`
                                      : otherCode}
                                  </div>
                                </div>
                                <button
                                  onClick={() => void removeFriendship(fr.id)}
                                  title="Eliminar amigo"
                                  className="p-1.5 rounded-lg bg-rose-950/60 hover:bg-rose-900 text-rose-300 cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>

                              <div className="grid grid-cols-3 gap-1.5">
                                <button
                                  onClick={() => void handleVisitFriend(otherUid)}
                                  className="rounded-lg py-1.5 px-2 bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-extrabold inline-flex items-center justify-center gap-1 cursor-pointer"
                                >
                                  <Home className="w-3.5 h-3.5" />
                                  <span>Visitar</span>
                                </button>
                                <button
                                  onClick={() => {
                                    setTradeTargetUid(otherUid);
                                    setTab('intercambios');
                                  }}
                                  className="rounded-lg py-1.5 px-2 bg-sky-600 hover:bg-sky-500 text-white text-[11px] font-extrabold inline-flex items-center justify-center gap-1 cursor-pointer"
                                >
                                  <ArrowLeftRight className="w-3.5 h-3.5" />
                                  <span>Cambiar</span>
                                </button>
                                <button
                                  onClick={() => {
                                    setResTargetUid(otherUid);
                                    setTab('recursos');
                                  }}
                                  className="rounded-lg py-1.5 px-2 bg-amber-500 hover:bg-amber-400 text-[#111b40] text-[11px] font-black inline-flex items-center justify-center gap-1 cursor-pointer"
                                >
                                  <Gift className="w-3.5 h-3.5" />
                                  <span>Pedir</span>
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </>
                )}

                {/* ============ TAB 2: BUSCAR & SOLICITUDES ============ */}
                {tab === 'buscar' && (
                  <>
                    {/* Incoming Friend Requests */}
                    {incomingFriendReqs.length > 0 && (
                      <div className="rounded-2xl border-2 border-amber-400/70 bg-amber-950/35 p-3 space-y-2">
                        <div className="text-xs font-extrabold text-[#ffd026]">
                          Solicitudes de amistad recibidas ({incomingFriendReqs.length})
                        </div>
                        {incomingFriendReqs.map((req) => (
                          <div
                            key={req.id}
                            className="rounded-xl bg-[#0d1536] border border-[#2a3f85] p-2.5 flex items-center justify-between gap-2"
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <PokemonThumb dex={req.fromAvatarDex} size={34} />
                              <div className="min-w-0">
                                <div className="text-xs font-extrabold truncate">{req.fromName}</div>
                                <div className="text-[10px] text-[#9dd6ff]">{req.fromCode}</div>
                              </div>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                onClick={() => void respondFriendRequest(req.id, 'accepted')}
                                className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-extrabold cursor-pointer"
                              >
                                Aceptar
                              </button>
                              <button
                                onClick={() => void respondFriendRequest(req.id, 'declined')}
                                className="px-2.5 py-1.5 rounded-lg bg-rose-700 hover:bg-rose-600 text-xs font-extrabold cursor-pointer"
                              >
                                Rechazar
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Search Bar */}
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        void runSearch(searchQuery);
                      }}
                      className="flex gap-2"
                    >
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Busca por nombre o código (ej: VAL-AB12CD)..."
                        className="flex-1 rounded-xl border-2 border-[#2f4591] bg-[#0a1029] px-3 py-2 text-xs font-bold text-white placeholder:text-slate-400 focus:border-[#ffd026] focus:outline-none"
                      />
                      <button
                        type="submit"
                        disabled={searching}
                        className="arcade-btn-gold px-4 py-2 rounded-xl text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Search className="w-3.5 h-3.5" />
                        <span>{searching ? 'Buscando...' : 'Buscar'}</span>
                      </button>
                    </form>

                    {/* Outgoing Pending Requests */}
                    {outgoingFriendReqs.length > 0 && (
                      <div className="rounded-xl bg-[#131d47] border border-[#2a3f85] p-2.5 space-y-1.5">
                        <div className="text-[11px] font-bold text-sky-200">
                          Solicitudes enviadas pendientes ({outgoingFriendReqs.length})
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {outgoingFriendReqs.map((r) => (
                            <span
                              key={r.id}
                              className="px-2 py-1 rounded-lg bg-[#0b122e] border border-[#2d438a] text-[11px] font-bold text-slate-200"
                            >
                              ⏳ {r.toName} ({r.toCode})
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Results Grid */}
                    <div className="space-y-2">
                      <div className="text-xs font-extrabold text-sky-200">
                        Entrenadores encontrados ({searchResults.length})
                      </div>
                      {searchResults.length === 0 ? (
                        <div className="rounded-xl bg-[#131d47] border border-[#2a3f85] p-4 text-center text-xs text-[#b8ccf5]">
                          {searching
                            ? 'Buscando santuarios...'
                            : 'No se encontraron otros entrenadores con ese filtro todavía. ¡Invita a tus amigos a sincronizar su granja!'}
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {searchResults.map((prof) => {
                            const existingRel = friendRequests.find(
                              (fr) =>
                                fr.participants.includes(prof.uid) &&
                                (fr.status === 'accepted' || fr.status === 'pending')
                            );
                            return (
                              <div
                                key={prof.uid}
                                className="rounded-xl bg-[#131d47] border-2 border-[#2a3f85] p-2.5 flex items-center justify-between gap-2"
                              >
                                <div className="flex items-center gap-2.5 min-w-0">
                                  <PokemonThumb dex={prof.avatarDex} isShiny={prof.avatarShiny} size={38} />
                                  <div className="min-w-0">
                                    <div className="text-xs font-extrabold truncate text-white">
                                      {prof.trainerName}
                                    </div>
                                    <div className="text-[10px] text-[#9dd6ff] font-bold truncate">
                                      Nv.{prof.level} · {prof.pokemonCount} Pokémon · {prof.friendCode}
                                    </div>
                                  </div>
                                </div>
                                {existingRel?.status === 'accepted' ? (
                                  <span className="px-2.5 py-1 rounded-lg bg-emerald-900/70 border border-emerald-400/50 text-[10px] font-extrabold text-emerald-200 shrink-0">
                                    ✓ Amigos
                                  </span>
                                ) : existingRel?.status === 'pending' ? (
                                  <span className="px-2.5 py-1 rounded-lg bg-amber-900/60 border border-amber-400/50 text-[10px] font-extrabold text-amber-200 shrink-0">
                                    Pendiente
                                  </span>
                                ) : (
                                  <button
                                    onClick={() => void handleSendFriendReq(prof)}
                                    className="px-2.5 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer shrink-0"
                                  >
                                    <UserPlus className="w-3.5 h-3.5" />
                                    <span>Agregar</span>
                                  </button>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </>
                )}

                {/* ============ TAB 3: INTERCAMBIOS DE POKÉMON ============ */}
                {tab === 'intercambios' && (
                  <>
                    {save.pokemon.length <= 1 && (
                      <div className="rounded-xl border-2 border-amber-400/70 bg-amber-950/50 p-3 text-xs text-amber-100 font-bold flex items-center gap-2">
                        <ShieldAlert className="w-4 h-4 text-amber-300 shrink-0" />
                        <span>
                          Protección activa: necesitas al menos 2 Pokémon en tu santuario para poder intercambiar.
                        </span>
                      </div>
                    )}

                    {/* Propose New Trade Form */}
                    {acceptedFriends.length > 0 && (
                      <div className="rounded-2xl border-2 border-[#354c96] bg-[#131d47] p-3.5 space-y-2.5">
                        <h3 className="font-arcade text-sm font-bold text-[#ffd026] flex items-center gap-1.5">
                          <ArrowLeftRight className="w-4 h-4" />
                          <span>Proponer Nuevo Intercambio</span>
                        </h3>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-2 text-xs">
                          <div className="space-y-1">
                            <label className="text-[11px] font-bold text-sky-200">1. Elige amigo:</label>
                            <select
                              value={tradeTargetUid}
                              onChange={(e) => {
                                setTradeTargetUid(e.target.value);
                                setTradeFriendPetUid('');
                              }}
                              className="w-full rounded-lg bg-[#0a1029] border border-[#324a9c] px-2.5 py-2 text-xs font-bold text-white"
                            >
                              {acceptedFriends.map((fr) => {
                                const uid = fr.fromUid === myUid ? fr.toUid : fr.fromUid;
                                const name = fr.fromUid === myUid ? fr.toName : fr.fromName;
                                return (
                                  <option key={uid} value={uid}>
                                    {friendProfiles[uid]?.trainerName || name}
                                  </option>
                                );
                              })}
                            </select>
                          </div>

                          <div className="space-y-1">
                            <label className="text-[11px] font-bold text-emerald-300">2. Ofreces tu Pokémon:</label>
                            <select
                              value={tradeMyPetUid}
                              onChange={(e) => setTradeMyPetUid(e.target.value)}
                              className="w-full rounded-lg bg-[#0a1029] border border-[#324a9c] px-2.5 py-2 text-xs font-bold text-white"
                            >
                              {save.pokemon.map((p) => (
                                <option key={p.uid} value={p.uid}>
                                  {p.nickname} {p.isShiny ? '★' : ''} (♥{Math.round(p.bond)})
                                </option>
                              ))}
                            </select>
                          </div>

                          <div className="space-y-1">
                            <label className="text-[11px] font-bold text-amber-300">3. Pides su Pokémon:</label>
                            <select
                              value={tradeFriendPetUid}
                              onChange={(e) => setTradeFriendPetUid(e.target.value)}
                              className="w-full rounded-lg bg-[#0a1029] border border-[#324a9c] px-2.5 py-2 text-xs font-bold text-white"
                            >
                              <option value="">-- Seleccionar --</option>
                              {(selectedTradeFriendProf?.pokemon || []).map((fp) => (
                                <option key={fp.uid} value={fp.uid}>
                                  {fp.nickname} {fp.isShiny ? '★' : ''} (♥{fp.bond})
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>

                        <div className="flex justify-end">
                          <button
                            onClick={() => void handleProposeTrade()}
                            disabled={save.pokemon.length <= 1 || !tradeFriendPetUid || Boolean(busyMsg)}
                            className="arcade-btn-gold px-4 py-2 rounded-xl text-xs font-black inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-45"
                          >
                            <Send className="w-3.5 h-3.5" />
                            <span>Enviar Propuesta</span>
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Active & Recent Trade Offers */}
                    <div className="space-y-2">
                      <div className="text-xs font-extrabold text-sky-200">
                        Historial y propuestas de intercambio ({tradeOffers.length})
                      </div>
                      {tradeOffers.length === 0 ? (
                        <div className="rounded-xl bg-[#131d47] border border-[#2a3f85] p-4 text-center text-xs text-[#b8ccf5]">
                          Aún no hay propuestas de intercambio. ¡Propón una arriba o visita la granja de un amigo!
                        </div>
                      ) : (
                        tradeOffers.map((offer) => {
                          const isIncoming = offer.toUid === myUid;
                          return (
                            <div
                              key={offer.id}
                              className="rounded-xl bg-[#131d47] border-2 border-[#2d438a] p-3 flex flex-wrap items-center justify-between gap-2.5"
                            >
                              <div className="flex items-center gap-3 min-w-0">
                                <div className="flex items-center gap-1.5">
                                  <PokemonThumb dex={offer.fromPetDex} isShiny={offer.fromPetShiny} size={36} />
                                  <ArrowLeftRight className="w-4 h-4 text-[#ffd026]" />
                                  <PokemonThumb dex={offer.toPetDex} isShiny={offer.toPetShiny} size={36} />
                                </div>
                                <div className="text-xs min-w-0">
                                  <div className="font-extrabold text-white truncate">
                                    {offer.fromName} ({offer.fromPetName}) ⇄ {offer.toName} ({offer.toPetName})
                                  </div>
                                  <div className="text-[11px] text-[#9dd6ff] font-bold">
                                    Estado:{' '}
                                    <span className="uppercase text-[#ffd026]">
                                      {offer.status === 'pending'
                                        ? isIncoming
                                          ? 'Esperando tu respuesta'
                                          : 'Esperando a tu amigo'
                                        : offer.status === 'accepted'
                                        ? isIncoming
                                          ? 'Aceptado (pendiente de recogida)'
                                          : '¡Aceptado! Pulsa Completar'
                                        : offer.status === 'completed'
                                        ? 'Completado ✓'
                                        : offer.status === 'declined'
                                        ? 'Rechazado'
                                        : 'Cancelado'}
                                    </span>
                                  </div>
                                </div>
                              </div>

                              <div className="flex items-center gap-1.5 shrink-0">
                                {offer.status === 'pending' && isIncoming && (
                                  <>
                                    <button
                                      onClick={() => void handleAcceptTrade(offer)}
                                      disabled={save.pokemon.length <= 1 || Boolean(busyMsg)}
                                      className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-extrabold cursor-pointer disabled:opacity-45"
                                    >
                                      Aceptar e intercambiar
                                    </button>
                                    <button
                                      onClick={() => void updateTradeOfferStatus(offer.id, 'declined')}
                                      className="px-2.5 py-1.5 rounded-lg bg-rose-700 hover:bg-rose-600 text-xs font-extrabold cursor-pointer"
                                    >
                                      Rechazar
                                    </button>
                                  </>
                                )}
                                {offer.status === 'pending' && !isIncoming && (
                                  <button
                                    onClick={() => void updateTradeOfferStatus(offer.id, 'cancelled')}
                                    className="px-2.5 py-1.5 rounded-lg bg-slate-700 hover:bg-slate-600 text-xs font-bold cursor-pointer"
                                  >
                                    Cancelar
                                  </button>
                                )}
                                {offer.status === 'accepted' && !isIncoming && (
                                  <button
                                    onClick={() => void handleCompleteTrade(offer)}
                                    disabled={save.pokemon.length <= 1 || Boolean(busyMsg)}
                                    className="arcade-btn-gold px-3 py-1.5 rounded-lg text-xs font-black cursor-pointer animate-pulse"
                                  >
                                    ¡Completar y recibir a {offer.toPetName}!
                                  </button>
                                )}
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </>
                )}

                {/* ============ TAB 4: PEDIR Y ENVIAR RECURSOS ============ */}
                {tab === 'recursos' && (
                  <>
                    {/* New Resource Request Form */}
                    {acceptedFriends.length > 0 && (
                      <div className="rounded-2xl border-2 border-amber-400/50 bg-[#131d47] p-3.5 space-y-2.5">
                        <h3 className="font-arcade text-sm font-bold text-[#ffd026] flex items-center gap-1.5">
                          <Gift className="w-4 h-4" />
                          <span>Pedir Recursos a un Amigo</span>
                        </h3>
                        <p className="text-[11px] text-[#b8ccf5]">
                          Tu amigo recibirá tu petición y decidirá si <strong>acepta y te los envía</strong> desde su cofre o si la <strong>rechaza</strong>.
                        </p>

                        <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 text-xs">
                          <div className="space-y-1">
                            <label className="text-[11px] font-bold text-sky-200">Amigo:</label>
                            <select
                              value={resTargetUid}
                              onChange={(e) => setResTargetUid(e.target.value)}
                              className="w-full rounded-lg bg-[#0a1029] border border-[#324a9c] px-2 py-2 text-xs font-bold text-white"
                            >
                              {acceptedFriends.map((fr) => {
                                const uid = fr.fromUid === myUid ? fr.toUid : fr.fromUid;
                                const name = fr.fromUid === myUid ? fr.toName : fr.fromName;
                                return (
                                  <option key={uid} value={uid}>
                                    {friendProfiles[uid]?.trainerName || name}
                                  </option>
                                );
                              })}
                            </select>
                          </div>

                          <div className="space-y-1">
                            <label className="text-[11px] font-bold text-sky-200">Categoría:</label>
                            <select
                              value={resKind}
                              onChange={(e) => {
                                const nextKind = e.target.value as ResourceRequestKind;
                                setResKind(nextKind);
                                const first = RESOURCE_OPTIONS_BY_KIND[nextKind][0];
                                setResItemId(first?.id || 'trigo');
                                setResQty(nextKind === 'coins' ? 100 : 3);
                              }}
                              className="w-full rounded-lg bg-[#0a1029] border border-[#324a9c] px-2 py-2 text-xs font-bold text-white"
                            >
                              <option value="material">Ingredientes / Cultivos</option>
                              <option value="food">Comida / Recetas</option>
                              <option value="ball">Poké Balls</option>
                              <option value="medicine">Medicinas</option>
                              <option value="coins">Monedas</option>
                            </select>
                          </div>

                          <div className="space-y-1">
                            <label className="text-[11px] font-bold text-sky-200">Recurso:</label>
                            <select
                              value={resItemId}
                              onChange={(e) => setResItemId(e.target.value)}
                              className="w-full rounded-lg bg-[#0a1029] border border-[#324a9c] px-2 py-2 text-xs font-bold text-white"
                            >
                              {RESOURCE_OPTIONS_BY_KIND[resKind].map((opt) => (
                                <option key={opt.id} value={opt.id}>
                                  {opt.label}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div className="space-y-1">
                            <label className="text-[11px] font-bold text-sky-200">Cantidad:</label>
                            <input
                              type="number"
                              min={1}
                              max={resKind === 'coins' ? 1000 : 25}
                              value={resQty}
                              onChange={(e) =>
                                setResQty(
                                  Math.max(
                                    1,
                                    Math.min(resKind === 'coins' ? 1000 : 25, Number(e.target.value) || 1)
                                  )
                                )
                              }
                              className="w-full rounded-lg bg-[#0a1029] border border-[#324a9c] px-2.5 py-2 text-xs font-num font-bold text-white"
                            />
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <input
                            type="text"
                            maxLength={80}
                            value={resNote}
                            onChange={(e) => setResNote(e.target.value)}
                            placeholder="Mensaje opcional (ej: ¡Me falta trigo para el camión!)"
                            className="flex-1 min-w-[180px] rounded-lg bg-[#0a1029] border border-[#324a9c] px-2.5 py-1.5 text-xs text-white placeholder:text-slate-400"
                          />
                          <button
                            onClick={() => void handleSendResourceReq()}
                            disabled={Boolean(busyMsg)}
                            className="arcade-btn-gold px-4 py-2 rounded-xl text-xs font-black inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-45"
                          >
                            <Send className="w-3.5 h-3.5" />
                            <span>Pedir Recurso</span>
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Incoming & Outgoing Resource Requests */}
                    <div className="space-y-2">
                      <div className="text-xs font-extrabold text-sky-200">
                        Peticiones de recursos ({resourceRequests.length})
                      </div>
                      {resourceRequests.length === 0 ? (
                        <div className="rounded-xl bg-[#131d47] border border-[#2a3f85] p-4 text-center text-xs text-[#b8ccf5]">
                          No hay peticiones de recursos todavía. ¡Pide ayuda a un amigo si te falta algún ingrediente o Poké Ball!
                        </div>
                      ) : (
                        resourceRequests.map((req) => {
                          const isIncoming = req.toUid === myUid;
                          const stock = isIncoming ? myStockForRequest(req) : 0;
                          const canAfford = stock >= req.qty;
                          return (
                            <div
                              key={req.id}
                              className={`rounded-xl border-2 p-3 flex flex-wrap items-center justify-between gap-2.5 ${
                                req.status === 'pending' && isIncoming
                                  ? 'border-amber-400/70 bg-amber-950/30'
                                  : req.status === 'accepted' && !isIncoming
                                  ? 'border-emerald-400/70 bg-emerald-950/30'
                                  : 'border-[#2d438a] bg-[#131d47]'
                              }`}
                            >
                              <div className="min-w-0 space-y-0.5 text-xs">
                                <div className="font-extrabold text-white flex items-center gap-1.5 flex-wrap">
                                  {req.itemKind === 'coins' ? (
                                    <Coins className="w-3.5 h-3.5 text-[#ffd026]" />
                                  ) : (
                                    <Gift className="w-3.5 h-3.5 text-amber-300" />
                                  )}
                                  <span>
                                    {isIncoming ? `${req.fromName} te pide` : `Pediste a ${req.toName}`}:{' '}
                                    <strong className="text-[#ffd026]">
                                      {req.qty}× {req.itemLabel}
                                    </strong>
                                  </span>
                                </div>
                                {req.note && (
                                  <div className="text-[11px] italic text-[#dbe8ff]">“{req.note}”</div>
                                )}
                                <div className="text-[10px] font-bold text-[#9dd6ff]">
                                  {req.status === 'pending' && isIncoming && (
                                    <span className={canAfford ? 'text-emerald-300' : 'text-rose-300'}>
                                      Tu stock actual: {stock} {canAfford ? '(puedes enviarlo)' : '(stock insuficiente)'}
                                    </span>
                                  )}
                                  {req.status === 'pending' && !isIncoming && '⏳ Esperando si tu amigo acepta o rechaza...'}
                                  {req.status === 'accepted' && isIncoming && '✓ Enviado — esperando que tu amigo lo recoja'}
                                  {req.status === 'accepted' && !isIncoming && '🎉 ¡Tu amigo aceptó y te envió los recursos!'}
                                  {req.status === 'claimed' && '✓ Recibido y guardado en el cofre'}
                                  {req.status === 'declined' && '✕ Petición rechazada'}
                                  {req.status === 'cancelled' && 'Cancelada'}
                                </div>
                              </div>

                              <div className="flex items-center gap-1.5 shrink-0">
                                {req.status === 'pending' && isIncoming && (
                                  <>
                                    <button
                                      onClick={() => void handleAcceptResourceReq(req)}
                                      disabled={!canAfford || Boolean(busyMsg)}
                                      className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-extrabold cursor-pointer disabled:opacity-45"
                                    >
                                      Aceptar y enviar
                                    </button>
                                    <button
                                      onClick={() => void updateResourceRequestStatus(req.id, 'declined')}
                                      className="px-2.5 py-1.5 rounded-lg bg-rose-700 hover:bg-rose-600 text-xs font-extrabold cursor-pointer"
                                    >
                                      Rechazar
                                    </button>
                                  </>
                                )}
                                {req.status === 'pending' && !isIncoming && (
                                  <button
                                    onClick={() => void updateResourceRequestStatus(req.id, 'cancelled')}
                                    className="px-2.5 py-1.5 rounded-lg bg-slate-700 hover:bg-slate-600 text-xs font-bold cursor-pointer"
                                  >
                                    Cancelar
                                  </button>
                                )}
                                {req.status === 'accepted' && !isIncoming && (
                                  <button
                                    onClick={() => void handleClaimResourceReq(req)}
                                    disabled={Boolean(busyMsg)}
                                    className="arcade-btn-gold px-3.5 py-1.5 rounded-lg text-xs font-black cursor-pointer animate-pulse"
                                  >
                                    ¡Recoger {req.qty}× {req.itemLabel}!
                                  </button>
                                )}
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </>
                )}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Friend Farm Visit Overlay */}
      {visitingFriend && (
        <FriendFarmVisitModal
          friend={visitingFriend}
          save={save}
          engine={engine}
          onStartTrade={(fp: PublicFarmPokemon) => {
            setVisitingFriend(null);
            setTradeTargetUid(visitingFriend.uid);
            setTradeFriendPetUid(fp.uid);
            setTab('intercambios');
          }}
          onStartResourceRequest={() => {
            setVisitingFriend(null);
            setResTargetUid(visitingFriend.uid);
            setTab('recursos');
          }}
          onClose={() => setVisitingFriend(null)}
        />
      )}
    </>
  );
};
