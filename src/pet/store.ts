import { POKEDEX, POKEDEX_MAP, type PokemonSpecies } from '../game/pokedex';
import { getEvolutionTargets } from '../game/evolutions';
import {
  ALLOWED_EYEWEAR_IDS,
  FOOD_BY_ID,
  getEvolutionRequiredLevel,
  MAX_LEVEL,
  PET_ACHIEVEMENTS,
  PET_CLOTHING_BY_ID,
  xpForNextLevel,
} from './catalog';
import {
  createDefaultMissionsState,
  getDailyKey,
  getMadridYesterdayKey,
  getMissionById,
  getMissionProgress,
  isMissionClaimed,
  syncMissionsPeriod,
} from './missions';
import type {
  LocalChatMemory,
  MissionScope,
  PetGender,
  PetSave,
  PoopItem,
  RoomCustomization,
} from './types';

export const SAVE_KEY = 'pokemate_pixel_v3';

export function clamp(n: number, min = 0, max = 100): number {
  return Math.max(min, Math.min(max, n));
}

export function makeId(prefix = 'id'): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

export function getSpeciesInfo(dex: number): PokemonSpecies {
  return POKEDEX_MAP.get(dex) || POKEDEX_MAP.get(25) || POKEDEX[0];
}

const DEFAULT_CHAT_MEMORY: LocalChatMemory = {
  recentReplyKeys: [],
  lastTopic: null,
  pendingQuestion: null,
  playerLikes: [],
  lastPlayerMood: null,
  recentUserMessages: [],
  activeChainId: null,
  recentChoiceIds: [],
};

const DEFAULT_ROOM_STYLES: Record<'cocina' | 'bano' | 'dormitorio', RoomCustomization> = {
  cocina: {
    wall: 'cottage_stripes',
    floor: 'honey_pine_wood',
    mueble_izq: null,
    mueble_der: null,
    alfombra: null,
    pared_extra: null,
  },
  bano: {
    wall: 'mint_tile',
    floor: 'mint_fresh_tile',
    mueble_izq: null,
    mueble_der: null,
    alfombra: null,
    pared_extra: null,
  },
  dormitorio: {
    wall: 'lavender_dream',
    floor: 'warm_oak',
    mueble_izq: null,
    mueble_der: null,
    alfombra: null,
    pared_extra: null,
  },
};

export function createDefaultSave(
  dex = 25,
  options?: {
    onboardingComplete?: boolean;
    nickname?: string;
    gender?: PetGender;
    playerName?: string;
  }
): PetSave {
  const sp = getSpeciesInfo(dex);
  const now = Date.now();
  return {
    version: 6,
    onboardingComplete: options?.onboardingComplete ?? false,
    lastTickAt: now,
    lastPoopAt: now,
    dex: sp.dex,
    starterDex: sp.dex,
    isShiny: false,
    shinyUnlocked: false,
    nickname: options?.nickname?.trim() || sp.name,
    gender: options?.gender || 'macho',
    playerName: options?.playerName?.trim() || '',
    level: 1,
    xp: 0,
    coins: 55,
    bond: 30,
    room: 'jardin',
    gardenBiome: 'pradera',
    ownedBiomes: ['pradera'],
    ownedClothing: [],
    equippedClothing: {
      sombrero: null,
      prenda: null,
      accesorio: null,
    },
    ownedDecor: [],
    decorColors: {},
    decorOffsets: {},
    ownedWalls: ['cottage_stripes', 'mint_tile', 'lavender_dream'],
    ownedFloors: ['honey_pine_wood', 'mint_fresh_tile', 'warm_oak'],
    roomStyles: {
      cocina: { ...DEFAULT_ROOM_STYLES.cocina },
      bano: { ...DEFAULT_ROOM_STYLES.bano },
      dormitorio: { ...DEFAULT_ROOM_STYLES.dormitorio },
    },
    ownedAnimations: ['salto_alegre', 'paseo_feliz'],
    bathSupplies: {
      jabon_espuma: 1,
      agua_ducha: 1,
      colonia_floral: 0,
      burbujero: 1,
      vitamina_baya: 0,
      jarabe_baya: 1,
      pocion_curativa: 0,
      antidoto_estelar: 0,
    },
    hasHairDryer: false,
    ownedCareTools: {
      cepillo_pelaje: false,
      pelota_jardin: false,
      caja_musica: false,
    },
    poops: [],
    isSleeping: false,
    isSick: false,
    sicknessRisk: 0,
    stats: {
      hunger: 76,
      thirst: 74,
      energy: 84,
      hygiene: 86,
      love: 72,
      mood: 78,
    },
    inventory: {
      agua: 2,
      baya_aranja: 2,
      manzana: 1,
    },
    chatHistory: [],
    chatMemory: { ...DEFAULT_CHAT_MEMORY, recentUserMessages: [] },
    chatTheme: 'crema_clasica',
    lastAction: 'acabamos de empezar nuestra aventura juntos',
    soundEnabled: true,
    musicEnabled: true,
    evolvedCount: 0,
    angryUntil: 0,
    pendingPrankFrom: [],
    minigameBestScores: {},
    dailyRewardLastKey: '',
    dailyRewardStreak: 0,
    metrics: {
      feeds: 0,
      drinks: 0,
      baths: 0,
      pets: 0,
      poopsCleaned: 0,
      ballThrows: 0,
      minigames: 0,
      bestMinigameScore: 0,
      chats: 0,
      naps: 0,
      careUses: 0,
      decorColorChanges: 0,
      medicinesUsed: 0,
      throwsFun: 0,
      throwsHard: 0,
      friendsVisited: 0,
      giftsSent: 0,
      pranksSent: 0,
    },
    missions: createDefaultMissionsState(now),
    unlockedAchievements: [],
  };
}

export function loadPetSave(): PetSave {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return createDefaultSave(25, { onboardingComplete: false });
    const parsed = JSON.parse(raw) as Partial<PetSave>;
    const base = createDefaultSave(parsed.dex || 25, {
      onboardingComplete: Boolean(parsed.onboardingComplete),
    });
    const now = Date.now();
    const merged: PetSave = {
      ...base,
      ...parsed,
      lastPoopAt:
        typeof parsed.lastPoopAt === 'number' &&
        parsed.lastPoopAt > 0 &&
        parsed.lastPoopAt <= now
          ? parsed.lastPoopAt
          : now,
      stats: { ...base.stats, ...(parsed.stats || {}) },
      inventory:
        parsed.onboardingComplete && parsed.inventory && typeof parsed.inventory === 'object'
          ? { ...parsed.inventory }
          : { ...base.inventory, ...(parsed.inventory || {}) },
      bathSupplies: {
        jabon_espuma:
          typeof parsed.bathSupplies?.jabon_espuma === 'number'
            ? parsed.bathSupplies.jabon_espuma
            : base.bathSupplies.jabon_espuma,
        agua_ducha:
          typeof parsed.bathSupplies?.agua_ducha === 'number'
            ? parsed.bathSupplies.agua_ducha
            : base.bathSupplies.agua_ducha,
        colonia_floral:
          typeof parsed.bathSupplies?.colonia_floral === 'number'
            ? parsed.bathSupplies.colonia_floral
            : base.bathSupplies.colonia_floral,
        burbujero:
          typeof parsed.bathSupplies?.burbujero === 'number'
            ? parsed.bathSupplies.burbujero
            : base.bathSupplies.burbujero,
        vitamina_baya:
          typeof parsed.bathSupplies?.vitamina_baya === 'number'
            ? parsed.bathSupplies.vitamina_baya
            : base.bathSupplies.vitamina_baya,
        jarabe_baya:
          typeof parsed.bathSupplies?.jarabe_baya === 'number'
            ? parsed.bathSupplies.jarabe_baya
            : base.bathSupplies.jarabe_baya,
        pocion_curativa:
          typeof parsed.bathSupplies?.pocion_curativa === 'number'
            ? parsed.bathSupplies.pocion_curativa
            : base.bathSupplies.pocion_curativa,
        antidoto_estelar:
          typeof parsed.bathSupplies?.antidoto_estelar === 'number'
            ? parsed.bathSupplies.antidoto_estelar
            : base.bathSupplies.antidoto_estelar,
      },
      isShiny: Boolean(parsed.isShiny),
      shinyUnlocked: Boolean(parsed.shinyUnlocked || parsed.isShiny),
      isSick: Boolean(parsed.isSick),
      sicknessRisk: typeof parsed.sicknessRisk === 'number' ? clamp(parsed.sicknessRisk, 0, 100) : 0,
      pendingPrankFrom: Array.isArray(parsed.pendingPrankFrom)
        ? parsed.pendingPrankFrom.filter((n): n is string => typeof n === 'string' && n.trim().length > 0).slice(0, 8)
        : [],
      avatarDex:
        typeof parsed.avatarDex === 'number' && parsed.avatarDex >= 1 && parsed.avatarDex <= 1025
          ? Math.round(parsed.avatarDex)
          : undefined,
      avatarShiny: typeof parsed.avatarShiny === 'boolean' ? parsed.avatarShiny : undefined,
      dailyRewardLastKey: parsed.dailyRewardLastKey ?? '',
      dailyRewardStreak: typeof parsed.dailyRewardStreak === 'number' ? parsed.dailyRewardStreak : 0,
      hasHairDryer: Boolean(parsed.hasHairDryer),
      ownedCareTools: {
        cepillo_pelaje: Boolean(parsed.ownedCareTools?.cepillo_pelaje),
        pelota_jardin: Boolean(parsed.ownedCareTools?.pelota_jardin),
        caja_musica: Boolean(parsed.ownedCareTools?.caja_musica),
      },
      equippedClothing: {
        sombrero:
          parsed.equippedClothing?.sombrero && PET_CLOTHING_BY_ID.has(parsed.equippedClothing.sombrero)
            ? parsed.equippedClothing.sombrero
            : null,
        prenda: null, // Body garments permanently removed so accessories always fit cleanly!
        accesorio:
          parsed.equippedClothing?.accesorio && ALLOWED_EYEWEAR_IDS.has(parsed.equippedClothing.accesorio)
            ? parsed.equippedClothing.accesorio
            : null,
      },
      roomStyles: {
        cocina: { ...DEFAULT_ROOM_STYLES.cocina, ...(parsed.roomStyles?.cocina || {}) },
        bano: { ...DEFAULT_ROOM_STYLES.bano, ...(parsed.roomStyles?.bano || {}) },
        dormitorio: { ...DEFAULT_ROOM_STYLES.dormitorio, ...(parsed.roomStyles?.dormitorio || {}) },
      },
      ownedBiomes:
        Array.isArray(parsed.ownedBiomes) && parsed.ownedBiomes.length > 0
          ? parsed.ownedBiomes
          : ['pradera'],
      ownedClothing: Array.isArray(parsed.ownedClothing)
        ? parsed.ownedClothing.filter((id) => PET_CLOTHING_BY_ID.has(id))
        : [],
      ownedDecor: Array.isArray(parsed.ownedDecor) ? parsed.ownedDecor : [],
      decorColors: parsed.decorColors && typeof parsed.decorColors === 'object' ? parsed.decorColors : {},
      decorOffsets:
        parsed.decorOffsets && typeof parsed.decorOffsets === 'object' ? parsed.decorOffsets : {},
      ownedWalls: Array.isArray(parsed.ownedWalls) ? parsed.ownedWalls : base.ownedWalls,
      ownedFloors: Array.isArray(parsed.ownedFloors) ? parsed.ownedFloors : base.ownedFloors,
      ownedAnimations:
        Array.isArray(parsed.ownedAnimations) && parsed.ownedAnimations.length > 0
          ? parsed.ownedAnimations
          : base.ownedAnimations,
      poops: Array.isArray(parsed.poops) ? parsed.poops.slice(0, 6) : [],
      minigameBestScores: parsed.minigameBestScores || {},
      metrics: { ...base.metrics, ...(parsed.metrics || {}) },
      chatHistory: Array.isArray(parsed.chatHistory) ? parsed.chatHistory.slice(-40) : [],
      chatMemory: {
        ...DEFAULT_CHAT_MEMORY,
        ...(parsed.chatMemory || {}),
        recentReplyKeys: Array.isArray(parsed.chatMemory?.recentReplyKeys)
          ? parsed.chatMemory.recentReplyKeys.slice(-40)
          : [],
        playerLikes: Array.isArray(parsed.chatMemory?.playerLikes)
          ? parsed.chatMemory.playerLikes.slice(0, 8)
          : [],
        recentUserMessages: Array.isArray(parsed.chatMemory?.recentUserMessages)
          ? parsed.chatMemory.recentUserMessages.slice(-6)
          : [],
        recentChoiceIds: Array.isArray(parsed.chatMemory?.recentChoiceIds)
          ? parsed.chatMemory.recentChoiceIds.slice(-30)
          : [],
      },
      missions: parsed.missions
        ? {
            dailyKey: parsed.missions.dailyKey || base.missions.dailyKey,
            weeklyKey: parsed.missions.weeklyKey || base.missions.weeklyKey,
            dailyProgress: parsed.missions.dailyProgress || {},
            dailyClaimed: Array.isArray(parsed.missions.dailyClaimed) ? parsed.missions.dailyClaimed : [],
            weeklyProgress: parsed.missions.weeklyProgress || {},
            weeklyClaimed: Array.isArray(parsed.missions.weeklyClaimed) ? parsed.missions.weeklyClaimed : [],
            generalClaimed: Array.isArray(parsed.missions.generalClaimed) ? parsed.missions.generalClaimed : [],
          }
        : base.missions,
      unlockedAchievements: Array.isArray(parsed.unlockedAchievements) ? parsed.unlockedAchievements : [],
    };
    return syncMissionsPeriod(merged, Date.now());
  } catch {
    return createDefaultSave(25, { onboardingComplete: false });
  }
}

export function savePetState(state: PetSave) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

export function applyAchievements(state: PetSave): { state: PetSave; newlyUnlocked: string[] } {
  const existing = new Set(state.unlockedAchievements);
  const newlyUnlocked: string[] = [];
  let bonusCoins = 0;

  for (const ach of PET_ACHIEVEMENTS) {
    if (!existing.has(ach.id) && ach.check(state)) {
      existing.add(ach.id);
      newlyUnlocked.push(ach.title);
      bonusCoins += ach.rewardCoins;
    }
  }

  if (newlyUnlocked.length === 0) return { state, newlyUnlocked };
  return {
    state: {
      ...state,
      coins: state.coins + bonusCoins,
      unlockedAchievements: Array.from(existing),
    },
    newlyUnlocked,
  };
}

export function grantXp(
  state: PetSave,
  xpAmount: number,
  bondAmount = 4
): { state: PetSave; leveledUp: boolean; levelsGained: number; coinBonus: number } {
  let xp = state.xp + xpAmount;
  let level = state.level;
  let levelsGained = 0;
  let coinBonus = 0;

  while (level < MAX_LEVEL && xp >= xpForNextLevel(level)) {
    xp -= xpForNextLevel(level);
    level += 1;
    levelsGained += 1;
    coinBonus += 6 + Math.floor(level * 0.5);
  }
  if (level >= MAX_LEVEL) {
    xp = 0;
  }

  const next: PetSave = {
    ...state,
    level,
    xp,
    coins: state.coins + coinBonus,
    bond: clamp(state.bond + bondAmount, 0, 1000),
  };
  const ach = applyAchievements(next);
  return { state: ach.state, leveledUp: levelsGained > 0, levelsGained, coinBonus };
}

export function claimMissionReward(
  state: PetSave,
  scope: MissionScope,
  missionId: string
): { state: PetSave; ok: boolean; coins: number; xp: number; leveledUp: boolean } {
  const synced = syncMissionsPeriod(state, Date.now());
  const def = getMissionById(scope, missionId);
  if (!def) return { state: synced, ok: false, coins: 0, xp: 0, leveledUp: false };
  if (isMissionClaimed(synced, scope, missionId)) {
    return { state: synced, ok: false, coins: 0, xp: 0, leveledUp: false };
  }
  if (getMissionProgress(synced, def) < def.target) {
    return { state: synced, ok: false, coins: 0, xp: 0, leveledUp: false };
  }

  const nextMissions = {
    ...synced.missions,
    dailyClaimed:
      scope === 'daily' ? [...synced.missions.dailyClaimed, missionId] : synced.missions.dailyClaimed,
    weeklyClaimed:
      scope === 'weekly' ? [...synced.missions.weeklyClaimed, missionId] : synced.missions.weeklyClaimed,
    generalClaimed:
      scope === 'general' ? [...synced.missions.generalClaimed, missionId] : synced.missions.generalClaimed,
  };

  const base: PetSave = {
    ...synced,
    coins: synced.coins + def.rewardCoins,
    missions: nextMissions,
  };
  const res = grantXp(base, def.rewardXp, 6);
  return {
    state: res.state,
    ok: true,
    coins: def.rewardCoins + res.coinBonus,
    xp: def.rewardXp,
    leveledUp: res.leveledUp,
  };
}

function createPoop(room: PetSave['room'], existing: PoopItem[], now: number): PoopItem {
  const slots = [
    { xPct: 20, yPct: 73 },
    { xPct: 80, yPct: 73 },
    { xPct: 28, yPct: 79 },
    { xPct: 72, yPct: 79 },
    { xPct: 18, yPct: 67 },
    { xPct: 82, yPct: 67 },
  ];
  const used = new Set(existing.map((p) => `${Math.round(p.xPct)}_${Math.round(p.yPct)}`));
  const pick = slots.find((s) => !used.has(`${s.xPct}_${s.yPct}`)) || slots[existing.length % slots.length];
  return {
    id: makeId('poop'),
    room,
    xPct: pick.xPct,
    yPct: pick.yPct,
    createdAt: now,
  };
}

/**
 * Active Real-World 1:1 Time Scale Simulation:
 * - Noticeable drain so player stays engaged (hunger, thirst, mood, hygiene, energy, love).
 * - Poops occur at least every 15 real-world minutes while awake (and slowly if sleeping).
 */
export function tickPetNeeds(state: PetSave, now = Date.now()): PetSave {
  if (!state.onboardingComplete) return state;
  const synced = syncMissionsPeriod(state, now);
  const elapsedSec = Math.max(0, (now - synced.lastTickAt) / 1000);
  if (elapsedSec < 5) return synced;

  const elapsedHours = Math.min(elapsedSec, 48 * 3600) / 3600;
  const sleeping = synced.isSleeping;

  // Real-world poop schedule: at least every 15 minutes while awake (45 min while asleep), capped at 5
  const POOP_INTERVAL_MS = 15 * 60_000;
  const effectiveInterval = sleeping ? POOP_INTERVAL_MS * 3 : POOP_INTERVAL_MS;
  let poops = synced.poops;
  let lastPoopAt =
    synced.lastPoopAt && synced.lastPoopAt <= now ? synced.lastPoopAt : now;

  if (poops.length < 5 && now - lastPoopAt >= effectiveInterval) {
    const due = Math.min(5 - poops.length, Math.floor((now - lastPoopAt) / effectiveInterval));
    if (due > 0) {
      let cur = poops;
      for (let i = 0; i < due; i++) {
        const p = createPoop(synced.room, cur, lastPoopAt + (i + 1) * effectiveInterval);
        cur = [...cur, p];
      }
      poops = cur;
      lastPoopAt = lastPoopAt + due * effectiveInterval;
    }
  } else if (poops.length >= 5 && now - lastPoopAt >= effectiveInterval) {
    // Prevent instant queued spawn the moment the player cleans a full room
    lastPoopAt = now;
  }

  const avgPoopCount = (synced.poops.length + poops.length) / 2;
  const sleepRecoveryPerHour = synced.ownedCareTools?.caja_musica ? 16.5 : 12.5;

  const hunger = clamp(synced.stats.hunger - elapsedHours * (sleeping ? 4.6 : 15.6));
  const thirst = clamp(synced.stats.thirst - elapsedHours * (sleeping ? 5.2 : 17.4));
  const energy = clamp(
    sleeping
      ? synced.stats.energy + elapsedHours * sleepRecoveryPerHour
      : synced.stats.energy - elapsedHours * 12.2
  );
  const poopHygieneDrag = avgPoopCount * 1.4;
  const hygiene = clamp(
    synced.stats.hygiene - elapsedHours * ((sleeping ? 2.4 : 10.6) + poopHygieneDrag)
  );
  const love = clamp(synced.stats.love - elapsedHours * (sleeping ? 2.2 : 11.4));

  const lowNeedDrag =
    (hunger < 35 ? 3.8 : 0) +
    (thirst < 35 ? 3.8 : 0) +
    (hygiene < 35 ? 2.8 : 0) +
    (energy < 30 ? 2.6 : 0) +
    (love < 32 ? 2.4 : 0) +
    avgPoopCount * 1.1;

  const neglectRate =
    (hygiene < 22 ? 12 : hygiene < 34 ? 4 : 0) +
    (hunger < 18 ? 10 : 0) +
    (thirst < 18 ? 10 : 0) +
    (energy < 15 && !sleeping ? 6 : 0) +
    (avgPoopCount >= 4 ? 11 : avgPoopCount >= 3 ? 4 : 0);

  let sicknessRisk = synced.sicknessRisk ?? 0;
  let isSick = Boolean(synced.isSick);
  if (neglectRate > 0) {
    sicknessRisk = clamp(sicknessRisk + elapsedHours * neglectRate, 0, 100);
    if (sicknessRisk >= 42) {
      isSick = true;
    }
  } else if (!isSick) {
    sicknessRisk = clamp(sicknessRisk - elapsedHours * 18, 0, 100);
  }

  const sickMoodDrag = isSick ? 4.8 : 0;
  const sickEnergyDrag = isSick && !sleeping ? 2.8 : 0;
  const finalEnergy = clamp(energy - elapsedHours * sickEnergyDrag);

  const mood = clamp(
    sleeping
      ? synced.stats.mood + elapsedHours * (isSick ? 0.6 : 2.8)
      : synced.stats.mood - elapsedHours * (9.8 + lowNeedDrag + sickMoodDrag)
  );

  const stillSleeping = sleeping && finalEnergy < 99.5;

  return {
    ...synced,
    lastTickAt: now,
    lastPoopAt,
    poops,
    isSleeping: stillSleeping,
    isSick,
    sicknessRisk: Math.round(sicknessRisk),
    stats: { hunger, thirst, energy: finalEnergy, hygiene, love, mood },
  };
}

export function feedItem(
  state: PetSave,
  itemId: string
): { state: PetSave; leveledUp: boolean; coinBonus: number; ok: boolean; alreadyFull?: boolean } {
  const item = FOOD_BY_ID.get(itemId);
  if (!item) return { state, leveledUp: false, coinBonus: 0, ok: false };
  const owned = state.inventory[itemId] || 0;
  if (owned <= 0) return { state, leveledUp: false, coinBonus: 0, ok: false };

  const isDrink = item.kind === 'bebida';
  const alreadyFull = isDrink ? state.stats.thirst >= 98 : state.stats.hunger >= 98;
  if (alreadyFull) {
    return { state, leveledUp: false, coinBonus: 0, ok: false, alreadyFull: true };
  }

  const nextInv = { ...state.inventory };
  nextInv[itemId] = Math.max(0, owned - 1);

  const now = Date.now();
  let nextPoops = state.poops;
  let nextLastPoopAt = state.lastPoopAt || now;
  // Eating advances digestion toward the 15-min real-time cycle (or triggers immediately if overdue)
  if (!isDrink && nextPoops.length < 6) {
    if (now - nextLastPoopAt >= 12 * 60_000) {
      nextPoops = [...nextPoops, createPoop(state.room, nextPoops, now)];
      nextLastPoopAt = now;
    } else {
      nextLastPoopAt = Math.max(0, nextLastPoopAt - 2 * 60_000);
    }
  }

  const base: PetSave = {
    ...state,
    isSleeping: false,
    inventory: nextInv,
    poops: nextPoops,
    lastPoopAt: nextLastPoopAt,
    lastAction: isDrink
      ? `le diste de beber ${item.name.toLowerCase()}`
      : `le diste de comer ${item.name.toLowerCase()}`,
    stats: {
      hunger: clamp(state.stats.hunger + item.hunger),
      thirst: clamp(state.stats.thirst + item.thirst),
      energy: clamp(state.stats.energy + item.energy),
      love: clamp(state.stats.love + item.love),
      mood: clamp(state.stats.mood + item.mood),
      hygiene: clamp(state.stats.hygiene + (item.hygieneDelta || 0)),
    },
    metrics: {
      ...state.metrics,
      feeds: state.metrics.feeds + (isDrink ? 0 : 1),
      drinks: state.metrics.drinks + (isDrink ? 1 : 0),
    },
  };

  const res = grantXp(base, Math.min(14, 5 + Math.floor(item.price * 0.04)), 3);
  return { state: res.state, leveledUp: res.leveledUp, coinBonus: res.coinBonus, ok: true };
}

export function cleanPoopById(
  state: PetSave,
  poopId: string
): { state: PetSave; leveledUp: boolean; coinBonus: number; ok: boolean } {
  const exists = state.poops.some((p) => p.id === poopId);
  if (!exists) return { state, leveledUp: false, coinBonus: 0, ok: false };

  const nextPoops = state.poops.filter((p) => p.id !== poopId);
  const base: PetSave = {
    ...state,
    poops: nextPoops,
    coins: state.coins + 2,
    lastAction: 'recogiste y limpiaste su caca del suelo',
    stats: {
      ...state.stats,
      hygiene: clamp(state.stats.hygiene + 4),
      mood: clamp(state.stats.mood + 3),
      love: clamp(state.stats.love + 2),
    },
    metrics: {
      ...state.metrics,
      poopsCleaned: state.metrics.poopsCleaned + 1,
    },
  };
  const res = grantXp(base, 4, 2);
  return { state: res.state, leveledUp: res.leveledUp, coinBonus: res.coinBonus, ok: true };
}

export function getAvailableEvolutions(state: PetSave): number[] {
  const targets = getEvolutionTargets(state.dex);
  if (targets.length === 0) return [];
  const reqLevel = getEvolutionRequiredLevel(state.evolvedCount);
  return state.level >= reqLevel ? targets : [];
}

export function curePetWithMedicine(
  state: PetSave,
  medicineId: 'jarabe_baya' | 'pocion_curativa' | 'antidoto_estelar'
): { state: PetSave; ok: boolean; message: string; wasSick: boolean; leveledUp: boolean } {
  const qty = state.bathSupplies[medicineId] || 0;
  if (qty <= 0) {
    return { state, ok: false, message: 'Sin stock en el botiquín.', wasSick: Boolean(state.isSick), leveledUp: false };
  }

  const wasSick = Boolean(state.isSick);
  let hungerD = 0;
  let thirstD = 0;
  let energyD = 9;
  let hygieneD = 0;
  let loveD = 5;
  let moodD = 11;
  let xpGain = wasSick ? 16 : 6;
  let message = '¡Jarabe de Bayas aplicado! Se siente mucho mejor.';

  if (medicineId === 'pocion_curativa') {
    energyD = 16;
    hygieneD = 10;
    loveD = 7;
    moodD = 15;
    xpGain = wasSick ? 22 : 9;
    message = '¡Poción Curativa lista! Recuperó su vitalidad al instante.';
  } else if (medicineId === 'antidoto_estelar') {
    hungerD = 15;
    thirstD = 15;
    energyD = 26;
    hygieneD = 18;
    loveD = 11;
    moodD = 22;
    xpGain = wasSick ? 30 : 12;
    message = '¡Elixir Estelar! Brilla sano y lleno de energía.';
  }

  const base: PetSave = {
    ...state,
    isSick: false,
    sicknessRisk: 0,
    isSleeping: false,
    lastAction: wasSick ? 'le diste medicina y lo curaste' : 'le diste un tónico del botiquín',
    bathSupplies: {
      ...state.bathSupplies,
      [medicineId]: Math.max(0, qty - 1),
    },
    stats: {
      hunger: clamp(state.stats.hunger + hungerD),
      thirst: clamp(state.stats.thirst + thirstD),
      energy: clamp(state.stats.energy + energyD),
      hygiene: clamp(state.stats.hygiene + hygieneD),
      love: clamp(state.stats.love + loveD),
      mood: clamp(state.stats.mood + moodD),
    },
    metrics: {
      ...state.metrics,
      careUses: state.metrics.careUses + 1,
      medicinesUsed: (state.metrics.medicinesUsed || 0) + 1,
    },
  };

  const res = grantXp(base, xpGain, wasSick ? 6 : 2);
  return {
    state: res.state,
    ok: true,
    message,
    wasSick,
    leveledUp: res.leveledUp,
  };
}

export function canClaimDailyReward(state: PetSave): boolean {
  return (state.dailyRewardLastKey || '') !== getDailyKey();
}

export function claimDailyLoginReward(
  state: PetSave
): { state: PetSave; ok: boolean; coins: number; xp: number; streak: number; leveledUp: boolean } {
  const now = Date.now();
  const today = getDailyKey(now);
  if ((state.dailyRewardLastKey || '') === today) {
    return { state, ok: false, coins: 0, xp: 0, streak: state.dailyRewardStreak || 0, leveledUp: false };
  }

  const yKey = getMadridYesterdayKey(now);
  const prevStreak = state.dailyRewardStreak || 0;
  const streak = state.dailyRewardLastKey === yKey ? Math.min(7, prevStreak + 1) : 1;

  const coins = 10 + streak * 4;
  const xp = 16 + streak * 6;

  const base: PetSave = {
    ...state,
    coins: state.coins + coins,
    dailyRewardLastKey: today,
    dailyRewardStreak: streak,
    stats: {
      ...state.stats,
      mood: clamp(state.stats.mood + 8),
      love: clamp(state.stats.love + 6),
    },
  };
  const res = grantXp(base, xp, 4);
  return {
    state: res.state,
    ok: true,
    coins: coins + res.coinBonus,
    xp,
    streak,
    leveledUp: res.leveledUp,
  };
}
