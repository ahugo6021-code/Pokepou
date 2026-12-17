import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  OAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  getDocFromServer,
  getFirestore,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import { getBaseDex } from './evolutions';
import { POKEDEX_MAP, STARTER_UNLOCKED_DEXES } from './pokedex';
import { createDefaultProgression, MAX_POKEMON_LEVEL } from './progression';
import { sanitizeSettings, type GameSettings } from './settings';
import type { ProgressionData } from './types';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

const ONBOARDING_KEY = 'pokearena_auth_onboarding_v1';

export type AuthProviderKind = 'google' | 'apple' | 'guest';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
void testConnection();

export function hasCompletedOnboarding(): boolean {
  try {
    return localStorage.getItem(ONBOARDING_KEY) !== null;
  } catch {
    return false;
  }
}

export function markOnboardingChoice(choice: AuthProviderKind): void {
  try {
    localStorage.setItem(ONBOARDING_KEY, choice);
  } catch {
    // Ignore storage quota errors
  }
}

export function detectUserProvider(user: User | null): AuthProviderKind {
  if (!user) return 'guest';
  const ids = user.providerData.map((p) => p.providerId);
  if (ids.includes('apple.com')) return 'apple';
  if (ids.includes('google.com')) return 'google';
  return 'google';
}

export interface AuthActionResult {
  ok: boolean;
  user?: User;
  error?: string;
  needsConsoleEnable?: boolean;
}

export async function signInWithGooglePopup(): Promise<AuthActionResult> {
  try {
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    const cred = await signInWithPopup(auth, provider);
    markOnboardingChoice('google');
    return { ok: true, user: cred.user };
  } catch (err: unknown) {
    const code = (err as { code?: string })?.code || '';
    if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
      return { ok: false, error: 'Inicio de sesión cancelado.' };
    }
    if (code === 'auth/popup-blocked') {
      return { ok: false, error: 'Tu navegador bloqueó la ventana emergente. Permite popups e inténtalo de nuevo.' };
    }
    return { ok: false, error: 'No se pudo iniciar sesión con Google. Inténtalo de nuevo.' };
  }
}

export async function signInWithApplePopup(): Promise<AuthActionResult> {
  try {
    const provider = new OAuthProvider('apple.com');
    provider.addScope('email');
    provider.addScope('name');
    const cred = await signInWithPopup(auth, provider);
    markOnboardingChoice('apple');
    return { ok: true, user: cred.user };
  } catch (err: unknown) {
    const code = (err as { code?: string })?.code || '';
    if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
      return { ok: false, error: 'Inicio de sesión con Apple cancelado.' };
    }
    if (code === 'auth/popup-blocked') {
      return { ok: false, error: 'Tu navegador bloqueó la ventana emergente. Permite popups e inténtalo de nuevo.' };
    }
    if (
      code === 'auth/operation-not-allowed' ||
      code === 'auth/configuration-not-found' ||
      code === 'auth/invalid-credential'
    ) {
      return {
        ok: false,
        needsConsoleEnable: true,
        error:
          'Apple Sign-In aún no está activado en Firebase Console (Authentication → Sign-in method → Apple). Mientras tanto puedes vincular tu cuenta con Google o jugar como invitado.',
      };
    }
    return {
      ok: false,
      needsConsoleEnable: true,
      error:
        'No se pudo completar el acceso con Apple. Verifica que el proveedor Apple esté activo en Firebase Console o vincula con Google.',
    };
  }
}

export async function signOutFirebaseAccount(): Promise<void> {
  await signOut(auth);
}

export function subscribeAuthState(cb: (user: User | null) => void): () => void {
  return onAuthStateChanged(auth, cb);
}

function clampInt(n: number, min: number, max: number): number {
  if (!Number.isFinite(n)) return min;
  return Math.max(min, Math.min(max, Math.floor(n)));
}

function sanitizeProgressionForCloud(data: ProgressionData) {
  const unlockedSet = new Set<number>(
    [...STARTER_UNLOCKED_DEXES, ...(Array.isArray(data.unlockedDexes) ? data.unlockedDexes : [])]
      .map((d) => clampInt(getBaseDex(Number(d) || 1), 1, 1025))
  );
  const unlockedDexes = Array.from(unlockedSet).sort((a, b) => a - b).slice(0, 1025);

  const unlockedShinies = Array.from(
    new Set(
      (Array.isArray(data.unlockedShinies) ? data.unlockedShinies : [])
        .filter((n) => typeof n === 'number')
        .map((n) => clampInt(getBaseDex(n), 1, 1025))
    )
  ).slice(0, 1025);

  const rawTeam = Array.isArray(data.teamDexes) ? data.teamDexes : [];
  const teamPicked: number[] = [];
  for (const d of [rawTeam[0], rawTeam[1], rawTeam[2], rawTeam[3], ...unlockedDexes]) {
    const bd = clampInt(getBaseDex(Number(d) || 1), 1, 1025);
    if (unlockedSet.has(bd) && !teamPicked.includes(bd)) {
      teamPicked.push(bd);
      if (teamPicked.length === 4) break;
    }
  }
  while (teamPicked.length < 4) teamPicked.push(teamPicked[0] || 1);
  const teamDexes: [number, number, number, number] = [
    teamPicked[0],
    teamPicked[1],
    teamPicked[2],
    teamPicked[3],
  ];

  const pokemonLevels: Record<string, number> = {};
  if (data.pokemonLevels && typeof data.pokemonLevels === 'object') {
    let count = 0;
    for (const [k, v] of Object.entries(data.pokemonLevels)) {
      if (count >= 1025) break;
      const dex = clampInt(Number(k), 1, 1025);
      if (typeof v === 'number' && v >= 1) {
        pokemonLevels[String(dex)] = clampInt(v, 1, MAX_POKEMON_LEVEL);
        count++;
      }
    }
  }

  const customLoadouts: Record<string, number[]> = {};
  if (data.customLoadouts && typeof data.customLoadouts === 'object') {
    let count = 0;
    for (const [k, arr] of Object.entries(data.customLoadouts)) {
      if (count >= 1025) break;
      const dex = clampInt(Number(k), 1, 1025);
      if (Array.isArray(arr) && arr.length === 4) {
        customLoadouts[String(dex)] = arr.map((idx) => clampInt(Number(idx) || 0, 0, 7));
        count++;
      }
    }
  }

  const cleanName = (data.playerName || 'Entrenador').trim().slice(0, 18) || 'Entrenador';
  const avatarDex = POKEDEX_MAP.has(data.playerAvatarDex) ? data.playerAvatarDex : 1;
  const p2Dex = POKEDEX_MAP.has(getBaseDex(data.p2Dex)) ? getBaseDex(data.p2Dex) : 447;

  return {
    playerName: cleanName,
    playerAvatarDex: clampInt(avatarDex, 1, 1025),
    playerAvatarShiny: Boolean(data.playerAvatarShiny),
    coins: clampInt(data.coins, 0, 99999999),
    skinTokens: clampInt(data.skinTokens, 0, 9999999),
    trophies: clampInt(data.trophies, 0, 9999999),
    wins: clampInt(data.wins, 0, 9999999),
    losses: clampInt(data.losses, 0, 9999999),
    towerBestFloor: clampInt(data.towerBestFloor, 0, 9999),
    unlockedDexes,
    unlockedShinies,
    teamDexes,
    p1Dex: teamDexes[0],
    p1Shiny: Boolean(data.p1Shiny) && unlockedShinies.includes(teamDexes[0]),
    p2Dex: clampInt(p2Dex, 1, 1025),
    pokemonLevels,
    customLoadouts,
  };
}

function hydrateProgressionFromCloud(raw: Record<string, unknown>): ProgressionData {
  const def = createDefaultProgression();
  const unlockedSet = new Set<number>(
    [
      ...STARTER_UNLOCKED_DEXES,
      ...(Array.isArray(raw.unlockedDexes) ? raw.unlockedDexes : []),
    ].map((d) => clampInt(getBaseDex(Number(d) || 1), 1, 1025))
  );
  const unlockedDexes = Array.from(unlockedSet).sort((a, b) => a - b);

  const unlockedShinies = Array.isArray(raw.unlockedShinies)
    ? Array.from(
        new Set(
          raw.unlockedShinies
            .filter((n): n is number => typeof n === 'number')
            .map((n) => clampInt(getBaseDex(n), 1, 1025))
        )
      )
    : [];

  const rawTeam = Array.isArray(raw.teamDexes) ? raw.teamDexes : [];
  const teamPicked: number[] = [];
  for (const d of [rawTeam[0], rawTeam[1], rawTeam[2], rawTeam[3], ...unlockedDexes]) {
    const bd = clampInt(getBaseDex(Number(d) || 1), 1, 1025);
    if (unlockedSet.has(bd) && !teamPicked.includes(bd)) {
      teamPicked.push(bd);
      if (teamPicked.length === 4) break;
    }
  }
  while (teamPicked.length < 4) teamPicked.push(teamPicked[0] || 1);
  const teamDexes: [number, number, number, number] = [
    teamPicked[0],
    teamPicked[1],
    teamPicked[2],
    teamPicked[3],
  ];

  const pokemonLevels: Record<number, number> = {};
  if (raw.pokemonLevels && typeof raw.pokemonLevels === 'object') {
    for (const [k, v] of Object.entries(raw.pokemonLevels as Record<string, unknown>)) {
      const dex = Number(k);
      if (Number.isFinite(dex) && typeof v === 'number' && v >= 1) {
        pokemonLevels[dex] = clampInt(v, 1, MAX_POKEMON_LEVEL);
      }
    }
  }

  const customLoadouts: Record<number, number[]> = {};
  if (raw.customLoadouts && typeof raw.customLoadouts === 'object') {
    for (const [k, v] of Object.entries(raw.customLoadouts as Record<string, unknown>)) {
      const dex = Number(k);
      if (Number.isFinite(dex) && Array.isArray(v) && v.length === 4) {
        customLoadouts[dex] = v.map((n) => clampInt(Number(n) || 0, 0, 7));
      }
    }
  }

  return {
    coins: typeof raw.coins === 'number' && raw.coins >= 0 ? Math.floor(raw.coins) : def.coins,
    skinTokens:
      typeof raw.skinTokens === 'number' && raw.skinTokens >= 0 ? Math.floor(raw.skinTokens) : def.skinTokens,
    trophies: typeof raw.trophies === 'number' && raw.trophies >= 0 ? Math.floor(raw.trophies) : def.trophies,
    wins: typeof raw.wins === 'number' && raw.wins >= 0 ? Math.floor(raw.wins) : 0,
    losses: typeof raw.losses === 'number' && raw.losses >= 0 ? Math.floor(raw.losses) : 0,
    towerBestFloor:
      typeof raw.towerBestFloor === 'number' && raw.towerBestFloor >= 0
        ? Math.floor(raw.towerBestFloor)
        : 0,
    unlockedDexes,
    unlockedShinies,
    pokemonLevels,
    teamDexes,
    p1Dex: teamDexes[0],
    p1Shiny: Boolean(raw.p1Shiny) && unlockedShinies.includes(teamDexes[0]),
    p2Dex:
      typeof raw.p2Dex === 'number' && POKEDEX_MAP.has(getBaseDex(raw.p2Dex))
        ? getBaseDex(raw.p2Dex)
        : def.p2Dex,
    playerName:
      typeof raw.playerName === 'string' && raw.playerName.trim().length > 0
        ? raw.playerName.trim().slice(0, 18)
        : def.playerName,
    playerAvatarDex:
      typeof raw.playerAvatarDex === 'number' && POKEDEX_MAP.has(raw.playerAvatarDex)
        ? raw.playerAvatarDex
        : def.playerAvatarDex,
    playerAvatarShiny: Boolean(raw.playerAvatarShiny),
    customLoadouts,
  };
}

export interface CloudSaveSnapshot {
  exists: boolean;
  progression?: ProgressionData;
  settings?: GameSettings;
}

export async function loadCloudSave(user: User): Promise<CloudSaveSnapshot> {
  const path = `users/${user.uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', user.uid));
    if (!snap.exists()) {
      return { exists: false };
    }
    const data = snap.data() as Record<string, unknown>;
    return {
      exists: true,
      progression: hydrateProgressionFromCloud(data),
      settings: data.settings ? sanitizeSettings(data.settings) : undefined,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveCloudProgress(
  user: User,
  progression: ProgressionData,
  settings: GameSettings,
  isNewDoc: boolean
): Promise<void> {
  const path = `users/${user.uid}`;
  const cleanProg = sanitizeProgressionForCloud(progression);
  const cleanSettings = sanitizeSettings(settings);
  const provider = detectUserProvider(user);
  const ref = doc(db, 'users', user.uid);

  try {
    if (isNewDoc) {
      await setDoc(ref, {
        uid: user.uid,
        provider,
        ...cleanProg,
        settings: cleanSettings,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        provider,
        ...cleanProg,
        settings: cleanSettings,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, isNewDoc ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}
