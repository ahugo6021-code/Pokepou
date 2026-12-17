import { getBaseDex } from './evolutions';
import { POKEDEX_MAP, STARTER_UNLOCKED_DEXES } from './pokedex';
import type { BattleResultSummary, ProgressionData } from './types';

const STORAGE_KEY = 'pokearena_progression_v2';
const LEGACY_KEY = 'pokearena_progression_v1';

export const MAX_POKEMON_LEVEL = 20;

export function getPokemonLevel(data: ProgressionData, dex: number): number {
  const lv = data.pokemonLevels[dex];
  if (typeof lv !== 'number' || lv < 1) return 1;
  return Math.min(MAX_POKEMON_LEVEL, Math.floor(lv));
}

export function getLevelUpCost(currentLevel: number): number {
  if (currentLevel >= MAX_POKEMON_LEVEL) return 0;
  // Progressive cost: Lv1->2 = 160, Lv5->6 = 540, Lv10->11 = 1240, Lv19->20 = 3130
  return Math.round(90 + currentLevel * 65 + currentLevel * currentLevel * 5);
}

export function isPokemonUnlocked(data: ProgressionData, dex: number): boolean {
  return data.unlockedDexes.includes(dex);
}

export function isShinyUnlocked(data: ProgressionData, dex: number): boolean {
  return data.unlockedShinies.includes(dex);
}

export function createDefaultProgression(): ProgressionData {
  return {
    coins: 0,
    skinTokens: 0,
    trophies: 0,
    wins: 0,
    losses: 0,
    towerBestFloor: 0,
    unlockedDexes: [...STARTER_UNLOCKED_DEXES],
    unlockedShinies: [],
    pokemonLevels: {},
    teamDexes: [1, 4, 7, 133],
    p1Dex: 1,
    p1Shiny: false,
    p2Dex: 447,
    playerName: 'Entrenador',
    playerAvatarDex: 1,
    playerAvatarShiny: false,
    customLoadouts: {},
  };
}

export function loadProgression(): ProgressionData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem(LEGACY_KEY);
    if (!raw) return createDefaultProgression();
    const parsed = JSON.parse(raw) as Partial<ProgressionData>;
    const defaults = createDefaultProgression();

    const unlockedSet = new Set<number>(
      [
        ...STARTER_UNLOCKED_DEXES,
        ...(Array.isArray(parsed.unlockedDexes) ? parsed.unlockedDexes : []),
      ].map((d) => getBaseDex(Number(d) || 1))
    );

    const unlockedShinies = Array.isArray(parsed.unlockedShinies)
      ? Array.from(new Set(parsed.unlockedShinies.filter((n) => typeof n === 'number').map((n) => getBaseDex(n))))
      : [];

    const rawP1 = typeof parsed.p1Dex === 'number' ? getBaseDex(parsed.p1Dex) : 1;
    const p1Dex = unlockedSet.has(rawP1) ? rawP1 : 1;

    const unlockedList = Array.from(unlockedSet).sort((a, b) => a - b);
    const rawTeam = Array.isArray(parsed.teamDexes) ? parsed.teamDexes : [];
    const teamPicked: number[] = [];
    for (const d of [rawTeam[0] ?? p1Dex, rawTeam[1], rawTeam[2], rawTeam[3], ...unlockedList]) {
      const bd = getBaseDex(Number(d) || 0);
      if (bd > 0 && unlockedSet.has(bd) && !teamPicked.includes(bd)) {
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
    if (parsed.pokemonLevels && typeof parsed.pokemonLevels === 'object') {
      for (const [k, v] of Object.entries(parsed.pokemonLevels)) {
        const dex = Number(k);
        if (Number.isFinite(dex) && typeof v === 'number' && v >= 1) {
          pokemonLevels[dex] = Math.min(MAX_POKEMON_LEVEL, Math.floor(v));
        }
      }
    }

    return {
      coins: typeof parsed.coins === 'number' && parsed.coins >= 0 ? Math.floor(parsed.coins) : defaults.coins,
      skinTokens:
        typeof parsed.skinTokens === 'number' && parsed.skinTokens >= 0
          ? Math.floor(parsed.skinTokens)
          : defaults.skinTokens,
      trophies:
        typeof parsed.trophies === 'number' && parsed.trophies >= 0
          ? Math.floor(parsed.trophies)
          : defaults.trophies,
      wins: typeof parsed.wins === 'number' && parsed.wins >= 0 ? Math.floor(parsed.wins) : 0,
      losses: typeof parsed.losses === 'number' && parsed.losses >= 0 ? Math.floor(parsed.losses) : 0,
      towerBestFloor:
        typeof parsed.towerBestFloor === 'number' && parsed.towerBestFloor >= 0
          ? Math.floor(parsed.towerBestFloor)
          : 0,
      unlockedDexes: unlockedList,
      unlockedShinies,
      pokemonLevels,
      teamDexes,
      p1Dex: teamDexes[0],
      p1Shiny: Boolean(parsed.p1Shiny) && unlockedShinies.includes(teamDexes[0]),
      p2Dex:
        typeof parsed.p2Dex === 'number' && POKEDEX_MAP.has(getBaseDex(parsed.p2Dex))
          ? getBaseDex(parsed.p2Dex)
          : defaults.p2Dex,
      playerName:
        typeof parsed.playerName === 'string' && parsed.playerName.trim().length > 0
          ? parsed.playerName.trim().slice(0, 18)
          : defaults.playerName,
      playerAvatarDex:
        typeof parsed.playerAvatarDex === 'number' && POKEDEX_MAP.has(parsed.playerAvatarDex)
          ? parsed.playerAvatarDex
          : defaults.playerAvatarDex,
      playerAvatarShiny: Boolean(parsed.playerAvatarShiny),
      customLoadouts: parsed.customLoadouts && typeof parsed.customLoadouts === 'object' ? parsed.customLoadouts : {},
    };
  } catch {
    return createDefaultProgression();
  }
}

export function saveProgression(data: ProgressionData): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors
  }
}

export function setTeamSlot(
  data: ProgressionData,
  slot: number,
  dex: number,
  allowUnowned = false
): ProgressionData {
  const baseDex = getBaseDex(dex);
  if (!allowUnowned && !data.unlockedDexes.includes(baseDex)) return data;
  const clampedSlot = Math.max(0, Math.min(3, slot));
  const nextTeam: [number, number, number, number] = [...data.teamDexes] as [number, number, number, number];
  const existingIdx = nextTeam.indexOf(baseDex);
  if (existingIdx !== -1 && existingIdx !== clampedSlot) {
    const prev = nextTeam[clampedSlot];
    nextTeam[clampedSlot] = baseDex;
    nextTeam[existingIdx] = prev;
  } else {
    nextTeam[clampedSlot] = baseDex;
  }
  const p1Dex = nextTeam[0];
  const p1Shiny =
    (allowUnowned || data.unlockedShinies.includes(p1Dex)) &&
    (data.p1Dex === p1Dex ? data.p1Shiny : false);
  const next: ProgressionData = { ...data, teamDexes: nextTeam, p1Dex, p1Shiny };
  if (!allowUnowned) {
    saveProgression(next);
  }
  return next;
}

export function setPlayerAvatar(
  data: ProgressionData,
  dex: number,
  shiny: boolean,
  playerName?: string
): ProgressionData {
  const validDex = POKEDEX_MAP.has(dex) ? dex : data.playerAvatarDex;
  const cleanName =
    typeof playerName === 'string' && playerName.trim().length > 0
      ? playerName.trim().slice(0, 18)
      : data.playerName;
  const next: ProgressionData = {
    ...data,
    playerAvatarDex: validDex,
    playerAvatarShiny: Boolean(shiny),
    playerName: cleanName,
  };
  saveProgression(next);
  return next;
}

export function purchasePokemonWithCoins(
  data: ProgressionData,
  dex: number,
  targetSlot = 0
): { success: boolean; reason?: string; next: ProgressionData } {
  const baseDex = getBaseDex(dex);
  const pk = POKEDEX_MAP.get(baseDex);
  if (!pk) return { success: false, reason: 'Pokémon no encontrado.', next: data };
  if (data.unlockedDexes.includes(baseDex)) {
    const next = setTeamSlot(data, targetSlot, baseDex);
    return { success: true, next };
  }
  if (data.coins < pk.coinPrice) {
    return {
      success: false,
      reason: `Te faltan ${pk.coinPrice - data.coins} monedas.`,
      next: data,
    };
  }
  const withUnlock: ProgressionData = {
    ...data,
    coins: data.coins - pk.coinPrice,
    unlockedDexes: [...data.unlockedDexes, baseDex].sort((a, b) => a - b),
  };
  const next = setTeamSlot(withUnlock, targetSlot, baseDex);
  return { success: true, next };
}

export function levelUpPokemon(
  data: ProgressionData,
  dex: number
): { success: boolean; reason?: string; newLevel: number; next: ProgressionData } {
  const baseDex = getBaseDex(dex);
  const curLv = getPokemonLevel(data, baseDex);
  if (curLv >= MAX_POKEMON_LEVEL) {
    return { success: false, reason: 'Nivel máximo (20) alcanzado.', newLevel: curLv, next: data };
  }
  const cost = getLevelUpCost(curLv);
  if (data.coins < cost) {
    return {
      success: false,
      reason: `Te faltan ${cost - data.coins} monedas.`,
      newLevel: curLv,
      next: data,
    };
  }
  const newLevel = curLv + 1;
  const next: ProgressionData = {
    ...data,
    coins: data.coins - cost,
    pokemonLevels: { ...data.pokemonLevels, [baseDex]: newLevel },
  };
  saveProgression(next);
  return { success: true, newLevel, next };
}

export function unlockShinySkin(
  data: ProgressionData,
  dex: number
): { success: boolean; reason?: string; next: ProgressionData } {
  const baseDex = getBaseDex(dex);
  const pk = POKEDEX_MAP.get(baseDex);
  if (!pk) return { success: false, reason: 'Pokémon no encontrado.', next: data };
  if (data.unlockedShinies.includes(baseDex)) {
    const next = { ...data, p1Shiny: true };
    saveProgression(next);
    return { success: true, next };
  }
  if (data.skinTokens < pk.shinyTokenPrice) {
    return {
      success: false,
      reason: `Te faltan ${pk.shinyTokenPrice - data.skinTokens} Estrellas.`,
      next: data,
    };
  }
  const next: ProgressionData = {
    ...data,
    skinTokens: data.skinTokens - pk.shinyTokenPrice,
    unlockedShinies: [...data.unlockedShinies, baseDex],
    p1Shiny: data.p1Dex === baseDex ? true : data.p1Shiny,
  };
  saveProgression(next);
  return { success: true, next };
}

export function applyMatchRewards(data: ProgressionData, summary: BattleResultSummary): ProgressionData {
  const nextBestFloor =
    summary.isTower && summary.playerWon
      ? Math.max(data.towerBestFloor, summary.towerFloor)
      : data.towerBestFloor;

  const next: ProgressionData = {
    ...data,
    coins: data.coins + summary.coinsEarned,
    skinTokens: data.skinTokens + summary.skinTokensEarned,
    trophies: Math.max(0, data.trophies + summary.trophyDelta),
    wins: data.wins + (summary.playerWon && !summary.isTraining ? 1 : 0),
    losses: data.losses + (!summary.playerWon && !summary.isTraining ? 1 : 0),
    towerBestFloor: nextBestFloor,
  };
  saveProgression(next);
  return next;
}
