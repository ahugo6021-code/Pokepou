import type { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../game/firebase';
import { POKEDEX_MAP } from '../game/pokedex';
import type { FarmPokemon, FarmSaveData } from './types';

export interface PublicFarmPokemon {
  uid: string;
  dex: number;
  nickname: string;
  isShiny: boolean;
  evolutionStage: number;
  bond: number;
  personality: string;
  preferredTheme: string;
}

export interface FarmProfileDoc {
  uid: string;
  friendCode: string;
  trainerName: string;
  trainerNameLower: string;
  farmName: string;
  avatarDex: number;
  avatarShiny: boolean;
  level: number;
  discoveredCount: number;
  enclosureCount: number;
  pokemonCount: number;
  buildings: string[];
  pokemon: PublicFarmPokemon[];
  isDiscoverable: boolean;
  updatedAtMs?: number;
}

export interface FriendRequestDoc {
  id: string;
  participants: [string, string];
  fromUid: string;
  toUid: string;
  fromName: string;
  toName: string;
  fromCode: string;
  toCode: string;
  fromAvatarDex: number;
  toAvatarDex: number;
  status: 'pending' | 'accepted' | 'declined';
  updatedAtMs?: number;
}

export interface TradeOfferDoc {
  id: string;
  participants: [string, string];
  fromUid: string;
  toUid: string;
  fromName: string;
  toName: string;
  fromPetUid: string;
  fromPetDex: number;
  fromPetName: string;
  fromPetShiny: boolean;
  fromPetStage: number;
  fromPetBond: number;
  fromPetPersonality: string;
  toPetUid: string;
  toPetDex: number;
  toPetName: string;
  toPetShiny: boolean;
  toPetStage: number;
  toPetBond: number;
  toPetPersonality: string;
  status: 'pending' | 'accepted' | 'completed' | 'declined' | 'cancelled';
  updatedAtMs?: number;
}

export type ResourceRequestKind = 'material' | 'food' | 'ball' | 'medicine' | 'coins';

export interface ResourceRequestDoc {
  id: string;
  participants: [string, string];
  fromUid: string;
  toUid: string;
  fromName: string;
  toName: string;
  itemKind: ResourceRequestKind;
  itemId: string;
  itemLabel: string;
  qty: number;
  note: string;
  status: 'pending' | 'accepted' | 'claimed' | 'declined' | 'cancelled';
  updatedAtMs?: number;
}

function toMillis(ts: unknown): number {
  if (ts && typeof ts === 'object' && 'toMillis' in ts && typeof (ts as { toMillis: () => number }).toMillis === 'function') {
    return (ts as { toMillis: () => number }).toMillis();
  }
  return Date.now();
}

export function makeFriendCode(uid: string): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let h1 = 2166136261;
  let h2 = 16777619;
  for (let i = 0; i < uid.length; i++) {
    const ch = uid.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 16777619) >>> 0;
    h2 = Math.imul(h2 ^ (ch + i * 7), 2246822519) >>> 0;
  }
  let code = '';
  let v = h1;
  for (let i = 0; i < 4; i++) {
    code += alphabet[v % alphabet.length];
    v = Math.floor(v / alphabet.length);
  }
  let v2 = h2;
  for (let i = 0; i < 2; i++) {
    code += alphabet[v2 % alphabet.length];
    v2 = Math.floor(v2 / alphabet.length);
  }
  return `VAL-${code}`;
}

function makeDocId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`.replace(
    /[^a-zA-Z0-9_\-]/g,
    ''
  );
}

function makePairId(uidA: string, uidB: string): string {
  const sorted = [uidA, uidB].sort();
  return `fr_${sorted[0].slice(0, 48)}_${sorted[1].slice(0, 48)}`.replace(/[^a-zA-Z0-9_\-]/g, '');
}

function clampDex(dex: number): number {
  const n = Math.floor(Number(dex) || 25);
  return n >= 1 && n <= 1025 && POKEDEX_MAP.has(n) ? n : 25;
}

export async function syncMyFarmProfile(
  user: User,
  save: FarmSaveData,
  enclosureCount: number
): Promise<FarmProfileDoc> {
  const uid = user.uid;
  const path = `farmProfiles/${uid}`;
  const rawName = (save.playerProfile?.name || user.displayName || 'Cuidador').trim().slice(0, 24) || 'Cuidador';
  const friendCode = makeFriendCode(uid);
  const avatarDex = clampDex(save.playerProfile?.avatarDex || save.pokemon[0]?.dex || 25);
  const avatarShiny = Boolean(save.playerProfile?.avatarShiny);

  const uniqueBuildings = Array.from(
    new Set(
      save.objects
        .map((o) => o.propId)
        .filter((id) => typeof id === 'string' && id.length >= 1 && id.length <= 40)
    )
  ).slice(0, 24);

  const publicPokemon: PublicFarmPokemon[] = save.pokemon.slice(0, 30).map((p) => ({
    uid: p.uid.slice(0, 64),
    dex: clampDex(p.dex),
    nickname: (p.nickname || POKEDEX_MAP.get(p.dex)?.name || 'Pokémon').slice(0, 24),
    isShiny: Boolean(p.isShiny),
    evolutionStage: Math.max(1, Math.min(3, Math.floor(p.evolutionStage || 1))),
    bond: Math.max(0, Math.min(100, Math.round(p.bond || 0))),
    personality: (p.personality || 'alegre').slice(0, 24),
    preferredTheme: (p.preferredTheme || 'Pradera').slice(0, 24),
  }));

  const payload = {
    uid,
    friendCode,
    trainerName: rawName,
    trainerNameLower: rawName.toLowerCase(),
    farmName: `Santuario de ${rawName}`.slice(0, 36),
    avatarDex,
    avatarShiny,
    level: Math.max(1, Math.min(500, Math.floor(save.level || 1))),
    discoveredCount: Math.max(0, Math.min(1025, save.discoveredDexes?.length || 0)),
    enclosureCount: Math.max(0, Math.min(100, Math.floor(enclosureCount || 0))),
    pokemonCount: Math.max(0, Math.min(200, save.pokemon.length)),
    buildings: uniqueBuildings,
    pokemon: publicPokemon,
    isDiscoverable: true,
  };

  const ref = doc(db, 'farmProfiles', uid);
  try {
    const existing = await getDoc(ref);
    if (existing.exists()) {
      const { uid: _ignoreUid, ...updatable } = payload;
      await updateDoc(ref, {
        ...updatable,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return { ...payload, updatedAtMs: Date.now() };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function getFarmProfile(uid: string): Promise<FarmProfileDoc | null> {
  const path = `farmProfiles/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'farmProfiles', uid));
    if (!snap.exists()) return null;
    const d = snap.data();
    return {
      uid: String(d.uid || uid),
      friendCode: String(d.friendCode || makeFriendCode(uid)),
      trainerName: String(d.trainerName || 'Cuidador'),
      trainerNameLower: String(d.trainerNameLower || ''),
      farmName: String(d.farmName || 'Granja Valserena'),
      avatarDex: clampDex(Number(d.avatarDex || 25)),
      avatarShiny: Boolean(d.avatarShiny),
      level: Number(d.level || 1),
      discoveredCount: Number(d.discoveredCount || 0),
      enclosureCount: Number(d.enclosureCount || 0),
      pokemonCount: Number(d.pokemonCount || 0),
      buildings: Array.isArray(d.buildings) ? d.buildings.map(String) : [],
      pokemon: Array.isArray(d.pokemon) ? (d.pokemon as PublicFarmPokemon[]) : [],
      isDiscoverable: Boolean(d.isDiscoverable),
      updatedAtMs: toMillis(d.updatedAt),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function searchFarmProfiles(
  searchText: string,
  myUid: string
): Promise<FarmProfileDoc[]> {
  const path = 'farmProfiles';
  const trimmed = searchText.trim();
  const upper = trimmed.toUpperCase();
  const lower = trimmed.toLowerCase();

  try {
    const colRef = collection(db, 'farmProfiles');
    const q = upper.startsWith('VAL-')
      ? query(
          colRef,
          where('isDiscoverable', '==', true),
          where('friendCode', '==', upper),
          limit(10)
        )
      : query(colRef, where('isDiscoverable', '==', true), limit(25));

    const snap = await getDocs(q);
    const list: FarmProfileDoc[] = [];
    snap.forEach((docSnap) => {
      const d = docSnap.data();
      const uid = String(d.uid || docSnap.id);
      if (uid === myUid) return;
      const profile: FarmProfileDoc = {
        uid,
        friendCode: String(d.friendCode || makeFriendCode(uid)),
        trainerName: String(d.trainerName || 'Cuidador'),
        trainerNameLower: String(d.trainerNameLower || ''),
        farmName: String(d.farmName || 'Granja Valserena'),
        avatarDex: clampDex(Number(d.avatarDex || 25)),
        avatarShiny: Boolean(d.avatarShiny),
        level: Number(d.level || 1),
        discoveredCount: Number(d.discoveredCount || 0),
        enclosureCount: Number(d.enclosureCount || 0),
        pokemonCount: Number(d.pokemonCount || 0),
        buildings: Array.isArray(d.buildings) ? d.buildings.map(String) : [],
        pokemon: Array.isArray(d.pokemon) ? (d.pokemon as PublicFarmPokemon[]) : [],
        isDiscoverable: Boolean(d.isDiscoverable),
        updatedAtMs: toMillis(d.updatedAt),
      };
      if (
        !lower ||
        profile.trainerNameLower.includes(lower) ||
        profile.friendCode.toLowerCase().includes(lower) ||
        profile.farmName.toLowerCase().includes(lower)
      ) {
        list.push(profile);
      }
    });
    return list.sort((a, b) => (b.updatedAtMs || 0) - (a.updatedAtMs || 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export function subscribeFriendRequests(
  myUid: string,
  onData: (items: FriendRequestDoc[]) => void
): () => void {
  const q = query(
    collection(db, 'friendRequests'),
    where('participants', 'array-contains', myUid),
    limit(40)
  );
  return onSnapshot(
    q,
    (snap) => {
      const items: FriendRequestDoc[] = snap.docs.map((d) => {
        const raw = d.data();
        return {
          id: d.id,
          participants: raw.participants as [string, string],
          fromUid: String(raw.fromUid),
          toUid: String(raw.toUid),
          fromName: String(raw.fromName || 'Cuidador'),
          toName: String(raw.toName || 'Cuidador'),
          fromCode: String(raw.fromCode || ''),
          toCode: String(raw.toCode || ''),
          fromAvatarDex: clampDex(Number(raw.fromAvatarDex || 25)),
          toAvatarDex: clampDex(Number(raw.toAvatarDex || 25)),
          status: (raw.status as FriendRequestDoc['status']) || 'pending',
          updatedAtMs: toMillis(raw.updatedAt),
        };
      });
      onData(items.sort((a, b) => (b.updatedAtMs || 0) - (a.updatedAtMs || 0)));
    },
    (error) => {
      console.error('FriendRequests stream error:', error);
    }
  );
}

export function subscribeTradeOffers(
  myUid: string,
  onData: (items: TradeOfferDoc[]) => void
): () => void {
  const q = query(
    collection(db, 'tradeOffers'),
    where('participants', 'array-contains', myUid),
    limit(40)
  );
  return onSnapshot(
    q,
    (snap) => {
      const items: TradeOfferDoc[] = snap.docs.map((d) => {
        const raw = d.data();
        return {
          id: d.id,
          participants: raw.participants as [string, string],
          fromUid: String(raw.fromUid),
          toUid: String(raw.toUid),
          fromName: String(raw.fromName || 'Cuidador'),
          toName: String(raw.toName || 'Cuidador'),
          fromPetUid: String(raw.fromPetUid || ''),
          fromPetDex: clampDex(Number(raw.fromPetDex || 25)),
          fromPetName: String(raw.fromPetName || 'Pokémon'),
          fromPetShiny: Boolean(raw.fromPetShiny),
          fromPetStage: Number(raw.fromPetStage || 1),
          fromPetBond: Number(raw.fromPetBond || 25),
          fromPetPersonality: String(raw.fromPetPersonality || 'alegre'),
          toPetUid: String(raw.toPetUid || ''),
          toPetDex: clampDex(Number(raw.toPetDex || 25)),
          toPetName: String(raw.toPetName || 'Pokémon'),
          toPetShiny: Boolean(raw.toPetShiny),
          toPetStage: Number(raw.toPetStage || 1),
          toPetBond: Number(raw.toPetBond || 25),
          toPetPersonality: String(raw.toPetPersonality || 'alegre'),
          status: (raw.status as TradeOfferDoc['status']) || 'pending',
          updatedAtMs: toMillis(raw.updatedAt),
        };
      });
      onData(items.sort((a, b) => (b.updatedAtMs || 0) - (a.updatedAtMs || 0)));
    },
    (error) => {
      console.error('TradeOffers stream error:', error);
    }
  );
}

export function subscribeResourceRequests(
  myUid: string,
  onData: (items: ResourceRequestDoc[]) => void
): () => void {
  const q = query(
    collection(db, 'resourceRequests'),
    where('participants', 'array-contains', myUid),
    limit(40)
  );
  return onSnapshot(
    q,
    (snap) => {
      const items: ResourceRequestDoc[] = snap.docs.map((d) => {
        const raw = d.data();
        return {
          id: d.id,
          participants: raw.participants as [string, string],
          fromUid: String(raw.fromUid),
          toUid: String(raw.toUid),
          fromName: String(raw.fromName || 'Cuidador'),
          toName: String(raw.toName || 'Cuidador'),
          itemKind: (raw.itemKind as ResourceRequestKind) || 'material',
          itemId: String(raw.itemId || 'trigo'),
          itemLabel: String(raw.itemLabel || 'Recurso'),
          qty: Number(raw.qty || 1),
          note: String(raw.note || ''),
          status: (raw.status as ResourceRequestDoc['status']) || 'pending',
          updatedAtMs: toMillis(raw.updatedAt),
        };
      });
      onData(items.sort((a, b) => (b.updatedAtMs || 0) - (a.updatedAtMs || 0)));
    },
    (error) => {
      console.error('ResourceRequests stream error:', error);
    }
  );
}

export async function sendFriendRequest(
  myProfile: FarmProfileDoc,
  target: FarmProfileDoc
): Promise<void> {
  const id = makePairId(myProfile.uid, target.uid);
  const path = `friendRequests/${id}`;
  try {
    const ref = doc(db, 'friendRequests', id);
    await setDoc(ref, {
      participants: [myProfile.uid, target.uid],
      fromUid: myProfile.uid,
      toUid: target.uid,
      fromName: myProfile.trainerName.slice(0, 24),
      toName: target.trainerName.slice(0, 24),
      fromCode: myProfile.friendCode,
      toCode: target.friendCode,
      fromAvatarDex: clampDex(myProfile.avatarDex),
      toAvatarDex: clampDex(target.avatarDex),
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function respondFriendRequest(
  requestId: string,
  status: 'accepted' | 'declined'
): Promise<void> {
  const path = `friendRequests/${requestId}`;
  try {
    await updateDoc(doc(db, 'friendRequests', requestId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function removeFriendship(requestId: string): Promise<void> {
  const path = `friendRequests/${requestId}`;
  try {
    await deleteDoc(doc(db, 'friendRequests', requestId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function proposePokemonTrade(
  myProfile: FarmProfileDoc,
  friendProfile: FarmProfileDoc,
  myPet: FarmPokemon,
  friendPet: PublicFarmPokemon
): Promise<void> {
  const id = makeDocId('tr');
  const path = `tradeOffers/${id}`;
  try {
    await setDoc(doc(db, 'tradeOffers', id), {
      participants: [myProfile.uid, friendProfile.uid],
      fromUid: myProfile.uid,
      toUid: friendProfile.uid,
      fromName: myProfile.trainerName.slice(0, 24),
      toName: friendProfile.trainerName.slice(0, 24),
      fromPetUid: myPet.uid.slice(0, 64),
      fromPetDex: clampDex(myPet.dex),
      fromPetName: myPet.nickname.slice(0, 24),
      fromPetShiny: Boolean(myPet.isShiny),
      fromPetStage: Math.max(1, Math.min(3, myPet.evolutionStage || 1)),
      fromPetBond: Math.max(0, Math.min(100, Math.round(myPet.bond || 25))),
      fromPetPersonality: (myPet.personality || 'alegre').slice(0, 24),
      toPetUid: friendPet.uid.slice(0, 64),
      toPetDex: clampDex(friendPet.dex),
      toPetName: friendPet.nickname.slice(0, 24),
      toPetShiny: Boolean(friendPet.isShiny),
      toPetStage: Math.max(1, Math.min(3, friendPet.evolutionStage || 1)),
      toPetBond: Math.max(0, Math.min(100, Math.round(friendPet.bond || 25))),
      toPetPersonality: (friendPet.personality || 'alegre').slice(0, 24),
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateTradeOfferStatus(
  tradeId: string,
  status: 'accepted' | 'declined' | 'cancelled' | 'completed'
): Promise<void> {
  const path = `tradeOffers/${tradeId}`;
  try {
    await updateDoc(doc(db, 'tradeOffers', tradeId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function sendResourceRequest(
  myProfile: FarmProfileDoc,
  friendProfile: FarmProfileDoc,
  itemKind: ResourceRequestKind,
  itemId: string,
  itemLabel: string,
  qty: number,
  note: string
): Promise<void> {
  const id = makeDocId('rr');
  const path = `resourceRequests/${id}`;
  const clampedQty = Math.max(1, Math.min(2500, Math.floor(qty)));
  try {
    await setDoc(doc(db, 'resourceRequests', id), {
      participants: [myProfile.uid, friendProfile.uid],
      fromUid: myProfile.uid,
      toUid: friendProfile.uid,
      fromName: myProfile.trainerName.slice(0, 24),
      toName: friendProfile.trainerName.slice(0, 24),
      itemKind,
      itemId: itemId.slice(0, 48),
      itemLabel: itemLabel.slice(0, 40),
      qty: clampedQty,
      note: note.trim().slice(0, 100),
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateResourceRequestStatus(
  requestId: string,
  status: 'accepted' | 'declined' | 'cancelled' | 'claimed'
): Promise<void> {
  const path = `resourceRequests/${requestId}`;
  try {
    await updateDoc(doc(db, 'resourceRequests', requestId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}
