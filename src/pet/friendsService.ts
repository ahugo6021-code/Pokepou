import type { User } from 'firebase/auth';
import {
  addDoc,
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
import type { FurnitureColorId, HouseFloorId, HouseWallId } from '../farm/types';
import { db, handleFirestoreError, OperationType } from '../game/firebase';
import type { DecorOffset, EquippedClothing, GardenBiome, PetGender, PetSave, RoomCustomization } from './types';

export interface PokemateProfileDoc {
  uid: string;
  friendCode: string;
  playerName: string;
  playerNameLower: string;
  petName: string;
  petGender: PetGender;
  petDex: number;
  petShiny?: boolean;
  avatarDex?: number;
  avatarShiny?: boolean;
  level: number;
  bond: number;
  mood: number;
  evolvedCount: number;
  gardenBiome: GardenBiome;
  equippedClothing: EquippedClothing;
  roomStyles: {
    cocina: RoomCustomization;
    bano: RoomCustomization;
    dormitorio: RoomCustomization;
  };
  decorColors: Record<string, FurnitureColorId>;
  decorOffsets?: Record<string, DecorOffset>;
  isDiscoverable: boolean;
}

export type PokemateFriendRequestStatus = 'pending' | 'accepted' | 'declined';

export interface PokemateFriendRequestDoc {
  id: string;
  participants: [string, string];
  fromUid: string;
  toUid: string;
  fromName: string;
  toName: string;
  fromCode: string;
  toCode: string;
  fromPetDex: number;
  toPetDex: number;
  fromPetName: string;
  toPetName: string;
  status: PokemateFriendRequestStatus;
}

export type PokemateGiftCategory = 'none' | 'food' | 'supply' | 'coins';

export interface PokemateInteractionDoc {
  id: string;
  friendshipId: string;
  participants: [string, string];
  fromUid: string;
  toUid: string;
  fromName: string;
  kind: 'prank' | 'gift';
  giftCategory: PokemateGiftCategory;
  itemId: string;
  itemLabel: string;
  qty: number;
  note: string;
  status: 'pending' | 'claimed';
}

function clampInt(n: number, lo: number, hi: number): number {
  if (!Number.isFinite(n)) return lo;
  return Math.max(lo, Math.min(hi, Math.round(n)));
}

function cleanStr(val: unknown, fallback: string, maxLen: number): string {
  const s = typeof val === 'string' ? val.trim() : '';
  return (s || fallback).slice(0, maxLen);
}

export function makePokemateFriendCode(uid: string): string {
  let hash = 2166136261;
  for (let i = 0; i < uid.length; i++) {
    hash ^= uid.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  let v = hash >>> 0;
  for (let i = 0; i < 6; i++) {
    code += alphabet[v % alphabet.length];
    v = Math.floor(v / alphabet.length) ^ ((uid.charCodeAt(i % uid.length) || 7) * 31);
    if (v < 0) v = -v;
  }
  return `PM-${code}`;
}

export function makePokematePairId(uidA: string, uidB: string): string {
  const [a, b] = [uidA, uidB].sort();
  return `pmfr_${a.slice(0, 48)}_${b.slice(0, 48)}`;
}

function sanitizeRoom(
  room: RoomCustomization | undefined,
  defaultWall: HouseWallId,
  defaultFloor: HouseFloorId
): RoomCustomization {
  return {
    wall: cleanStr(room?.wall, defaultWall, 40) as HouseWallId,
    floor: cleanStr(room?.floor, defaultFloor, 40) as HouseFloorId,
    mueble_izq: room?.mueble_izq ? cleanStr(room.mueble_izq, '', 48) || null : null,
    mueble_der: room?.mueble_der ? cleanStr(room.mueble_der, '', 48) || null : null,
    alfombra: room?.alfombra ? cleanStr(room.alfombra, '', 48) || null : null,
    pared_extra: room?.pared_extra ? cleanStr(room.pared_extra, '', 48) || null : null,
  };
}

export function buildPokemateProfilePayload(user: User, save: PetSave): PokemateProfileDoc {
  const fallbackPlayer = user.displayName?.split(' ')[0] || 'Entrenador';
  const playerName = cleanStr(save.playerName, fallbackPlayer, 24);
  const petName = cleanStr(save.nickname, 'Compañero', 24);
  const decorColors: Record<string, FurnitureColorId> = {};
  let colorCount = 0;
  for (const [k, v] of Object.entries(save.decorColors || {})) {
    if (colorCount >= 60) break;
    if (k && typeof v === 'string' && v.trim()) {
      decorColors[k.slice(0, 48)] = v.slice(0, 24) as FurnitureColorId;
      colorCount++;
    }
  }

  const decorOffsets: Record<string, DecorOffset> = {};
  let offsetCount = 0;
  for (const [k, v] of Object.entries(save.decorOffsets || {})) {
    if (offsetCount >= 16) break;
    if (k && v && typeof v === 'object' && typeof v.dx === 'number' && typeof v.dy === 'number') {
      decorOffsets[k.slice(0, 36)] = {
        dx: clampInt(v.dx, -110, 110),
        dy: clampInt(v.dy, -45, 45),
      };
      offsetCount++;
    }
  }

  return {
    uid: user.uid,
    friendCode: makePokemateFriendCode(user.uid),
    playerName,
    playerNameLower: playerName.toLowerCase(),
    petName,
    petGender: save.gender === 'macho' || save.gender === 'hembra' ? save.gender : 'ninguno',
    petDex: clampInt(save.dex || 1, 1, 1025),
    petShiny: Boolean(save.isShiny),
    avatarDex: clampInt(save.avatarDex ?? save.dex ?? 1, 1, 1025),
    avatarShiny: Boolean(save.avatarShiny),
    level: clampInt(save.level || 1, 1, 100),
    bond: clampInt(save.bond || 0, 0, 1000),
    mood: clampInt(save.stats.mood ?? 80, 0, 100),
    evolvedCount: clampInt(save.evolvedCount || 0, 0, 5),
    gardenBiome: save.gardenBiome || 'pradera',
    equippedClothing: {
      sombrero: save.equippedClothing?.sombrero
        ? cleanStr(save.equippedClothing.sombrero, '', 48) || null
        : null,
      prenda: null,
      accesorio: save.equippedClothing?.accesorio
        ? cleanStr(save.equippedClothing.accesorio, '', 48) || null
        : null,
    },
    roomStyles: {
      cocina: sanitizeRoom(save.roomStyles?.cocina, 'cottage_stripes', 'honey_pine_wood'),
      bano: sanitizeRoom(save.roomStyles?.bano, 'mint_tile', 'mint_fresh_tile'),
      dormitorio: sanitizeRoom(save.roomStyles?.dormitorio, 'lavender_dream', 'warm_oak'),
    },
    decorColors,
    decorOffsets,
    isDiscoverable: true,
  };
}

export async function syncMyPokemateProfile(
  user: User,
  save: PetSave
): Promise<PokemateProfileDoc> {
  const payload = buildPokemateProfilePayload(user, save);
  const path = `pokemateProfiles/${user.uid}`;
  const ref = doc(db, 'pokemateProfiles', user.uid);
  try {
    const existingSnap = await getDoc(ref);
    if (!existingSnap.exists()) {
      await setDoc(ref, {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      const { uid: _uid, ...mutableFields } = payload;
      await updateDoc(ref, {
        ...mutableFields,
        updatedAt: serverTimestamp(),
      });
    }
    return payload;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function getPokemateProfile(uid: string): Promise<PokemateProfileDoc | null> {
  const path = `pokemateProfiles/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'pokemateProfiles', uid));
    if (!snap.exists()) return null;
    return snap.data() as PokemateProfileDoc;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function searchPokemateProfiles(
  searchText: string,
  myUid: string
): Promise<PokemateProfileDoc[]> {
  const trimmed = searchText.trim();
  const col = collection(db, 'pokemateProfiles');
  try {
    const results: PokemateProfileDoc[] = [];
    const seen = new Set<string>();

    if (/^PM-[A-Z0-9]{4,8}$/i.test(trimmed)) {
      const code = trimmed.toUpperCase();
      const q = query(
        col,
        where('isDiscoverable', '==', true),
        where('friendCode', '==', code),
        limit(10)
      );
      const snap = await getDocs(q);
      snap.forEach((d) => {
        const data = d.data() as PokemateProfileDoc;
        if (data.uid !== myUid && !seen.has(data.uid)) {
          seen.add(data.uid);
          results.push(data);
        }
      });
      return results;
    }

    const q = query(col, where('isDiscoverable', '==', true), limit(40));
    const snap = await getDocs(q);
    const needle = trimmed.toLowerCase();
    snap.forEach((d) => {
      const data = d.data() as PokemateProfileDoc;
      if (data.uid === myUid || seen.has(data.uid)) return;
      if (
        !needle ||
        data.playerNameLower.includes(needle) ||
        data.petName.toLowerCase().includes(needle) ||
        data.friendCode.toLowerCase().includes(needle)
      ) {
        seen.add(data.uid);
        results.push(data);
      }
    });
    return results.slice(0, 16);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'pokemateProfiles');
  }
}

export function subscribePokemateFriendRequests(
  myUid: string,
  onData: (list: PokemateFriendRequestDoc[]) => void
): () => void {
  const q = query(
    collection(db, 'pokemateFriendRequests'),
    where('participants', 'array-contains', myUid)
  );
  return onSnapshot(
    q,
    (snap) => {
      const list: PokemateFriendRequestDoc[] = [];
      snap.forEach((d) => {
        list.push({ ...(d.data() as Omit<PokemateFriendRequestDoc, 'id'>), id: d.id });
      });
      onData(list);
    },
    (error) => {
      console.error('Error en suscripción de amigos PokéMate:', error);
    }
  );
}

export async function sendPokemateFriendRequest(
  myProfile: PokemateProfileDoc,
  target: PokemateProfileDoc
): Promise<void> {
  if (myProfile.uid === target.uid) {
    throw new Error('No puedes añadirte a ti mismo.');
  }
  const pairId = makePokematePairId(myProfile.uid, target.uid);
  const path = `pokemateFriendRequests/${pairId}`;
  const ref = doc(db, 'pokemateFriendRequests', pairId);

  try {
    const existing = await getDoc(ref);
    if (existing.exists()) {
      const st = existing.data()?.status;
      if (st === 'accepted') {
        throw new Error('Ya sois amigos.');
      }
      if (st === 'pending') {
        throw new Error('Ya existe una solicitud pendiente entre vosotros.');
      }
      await deleteDoc(ref);
    }

    await setDoc(ref, {
      participants: [myProfile.uid, target.uid],
      fromUid: myProfile.uid,
      toUid: target.uid,
      fromName: cleanStr(myProfile.playerName, 'Entrenador', 24),
      toName: cleanStr(target.playerName, 'Entrenador', 24),
      fromCode: myProfile.friendCode,
      toCode: target.friendCode,
      fromPetDex: clampInt(myProfile.petDex, 1, 1025),
      toPetDex: clampInt(target.petDex, 1, 1025),
      fromPetName: cleanStr(myProfile.petName, 'Compañero', 24),
      toPetName: cleanStr(target.petName, 'Compañero', 24),
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    if (error instanceof Error && (error.message.includes('Ya ') || error.message.includes('mismo'))) {
      throw error;
    }
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function respondPokemateFriendRequest(
  requestId: string,
  decision: 'accepted' | 'declined'
): Promise<void> {
  const path = `pokemateFriendRequests/${requestId}`;
  try {
    await updateDoc(doc(db, 'pokemateFriendRequests', requestId), {
      status: decision,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function removePokemateFriendship(requestId: string): Promise<void> {
  const path = `pokemateFriendRequests/${requestId}`;
  try {
    await deleteDoc(doc(db, 'pokemateFriendRequests', requestId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function subscribeIncomingInteractions(
  myUid: string,
  onData: (pending: PokemateInteractionDoc[]) => void
): () => void {
  const q = query(
    collection(db, 'pokemateInteractions'),
    where('participants', 'array-contains', myUid)
  );
  return onSnapshot(
    q,
    (snap) => {
      const pending: PokemateInteractionDoc[] = [];
      snap.forEach((d) => {
        const data = d.data() as Omit<PokemateInteractionDoc, 'id'>;
        if (data.toUid === myUid && data.status === 'pending') {
          pending.push({ ...data, id: d.id });
        }
      });
      onData(pending);
    },
    (error) => {
      console.error('Error en buzón de interacciones PokéMate:', error);
    }
  );
}

export async function sendPokematePrank(
  myUid: string,
  myName: string,
  friendUid: string
): Promise<void> {
  const friendshipId = makePokematePairId(myUid, friendUid);
  const path = 'pokemateInteractions';
  try {
    await addDoc(collection(db, 'pokemateInteractions'), {
      friendshipId,
      participants: [myUid, friendUid],
      fromUid: myUid,
      toUid: friendUid,
      fromName: cleanStr(myName, 'Tu amigo', 24),
      kind: 'prank',
      giftCategory: 'none',
      itemId: '',
      itemLabel: '',
      qty: 0,
      note: '¡Estuvo molestando a tu Pokémon!',
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function sendPokemateGift(
  myUid: string,
  myName: string,
  friendUid: string,
  giftCategory: Exclude<PokemateGiftCategory, 'none'>,
  itemId: string,
  itemLabel: string,
  qty: number,
  note = ''
): Promise<void> {
  const friendshipId = makePokematePairId(myUid, friendUid);
  const path = 'pokemateInteractions';
  try {
    await addDoc(collection(db, 'pokemateInteractions'), {
      friendshipId,
      participants: [myUid, friendUid],
      fromUid: myUid,
      toUid: friendUid,
      fromName: cleanStr(myName, 'Tu amigo', 24),
      kind: 'gift',
      giftCategory,
      itemId: cleanStr(itemId, 'coins', 48),
      itemLabel: cleanStr(itemLabel, 'Regalo', 48),
      qty: clampInt(qty, 1, 500),
      note: note.trim().slice(0, 100),
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function claimPokemateInteraction(interactionId: string): Promise<void> {
  const path = `pokemateInteractions/${interactionId}`;
  try {
    await updateDoc(doc(db, 'pokemateInteractions', interactionId), {
      status: 'claimed',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}
