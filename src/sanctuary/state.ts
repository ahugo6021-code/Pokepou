import { POKEDEX_MAP } from '../game/pokedex';
import {
  computeCreatureMood,
  HABITATS_META,
  inferFoodPreferences,
  inferPreferredHabitat,
  PERSONALITY_IDS,
  TILE_SIZE,
} from './speciesMeta';
import type {
  GardenPlot,
  HabitatId,
  HabitatState,
  PersonalityId,
  SanctuaryCreature,
  SanctuaryGoal,
  SanctuarySaveData,
} from './types';

export const SANCTUARY_LOCAL_KEY = 'pokesantuario_save_v1';

export const GARDEN_PLOT_COORDS: Array<{ col: number; row: number }> = [
  { col: 11, row: 17 },
  { col: 12, row: 17 },
  { col: 13, row: 17 },
  { col: 11, row: 18 },
  { col: 12, row: 18 },
  { col: 13, row: 18 },
];

export function getPlotWorldCenter(index: number): { x: number; y: number } {
  const c = GARDEN_PLOT_COORDS[index] || GARDEN_PLOT_COORDS[0];
  return {
    x: (c.col + 0.5) * TILE_SIZE,
    y: (c.row + 0.5) * TILE_SIZE,
  };
}

export function getMaxSanctuaryCapacity(habitats: Record<HabitatId, HabitatState>): number {
  let total = 4; // base cozy lodge slots
  for (const id of ['pradera', 'bosque', 'lago', 'cueva'] as HabitatId[]) {
    total += habitats[id].level * 2;
  }
  return total;
}

export function createCreatureFromSpecies(
  dex: number,
  options?: {
    nickname?: string;
    isShiny?: boolean;
    personality?: PersonalityId;
    assignedHabitat?: HabitatId;
    favoriteFoodId?: string;
    arrivedDay?: number;
    x?: number;
    y?: number;
  }
): SanctuaryCreature {
  const sp = POKEDEX_MAP.get(dex) || POKEDEX_MAP.get(1)!;
  const preferredHabitat = inferPreferredHabitat(sp.dex);
  const assignedHabitat = options?.assignedHabitat || preferredHabitat;
  const foodPrefs = inferFoodPreferences(sp.dex, Math.floor(Math.random() * 20));
  const personality =
    options?.personality || PERSONALITY_IDS[Math.floor(Math.random() * PERSONALITY_IDS.length)];

  const habBounds = HABITATS_META[assignedHabitat].bounds;
  const x =
    options?.x ??
    habBounds.x + 110 + Math.random() * Math.max(80, habBounds.w - 220);
  const y =
    options?.y ??
    habBounds.y + 110 + Math.random() * Math.max(80, habBounds.h - 220);

  const creature: SanctuaryCreature = {
    uid: `pet_${sp.dex}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    dex: sp.dex,
    nickname: options?.nickname || sp.name,
    isShiny: Boolean(options?.isShiny),
    personality,
    preferredHabitat,
    assignedHabitat,
    favoriteFoodId: options?.favoriteFoodId || foodPrefs.favoriteFoodId,
    likedCategory: foodPrefs.likedCategory,
    hunger: 78,
    happiness: 80,
    energy: 85,
    bond: 25,
    ageDays: 1,
    arrivedDay: options?.arrivedDay ?? 1,
    behavior: 'explorando',
    mood: 'contento',
    lastPetAt: 0,
    lastPlayAt: 0,
    x,
    y,
    targetX: x,
    targetY: y,
    dirX: 0,
    dirY: 1,
    stateTimer: 2 + Math.random() * 3,
    emoteIcon: null,
    emoteTimer: 0,
    hopPhase: Math.random() * Math.PI * 2,
  };
  creature.mood = computeCreatureMood(creature);
  return creature;
}

export function createInitialGoals(): SanctuaryGoal[] {
  return [
    {
      id: 'goal_pet_3',
      title: 'Primeros mimos',
      description: 'Acaricia a tus criaturas 3 veces para ganar su confianza.',
      progress: 0,
      target: 3,
      rewardLeaves: 65,
      claimed: false,
    },
    {
      id: 'goal_feed_3',
      title: 'Hora de la merienda',
      description: 'Alimenta a las criaturas del santuario 3 veces.',
      progress: 0,
      target: 3,
      rewardLeaves: 80,
      claimed: false,
    },
    {
      id: 'goal_harvest_2',
      title: 'Cosecha de la huerta',
      description: 'Cosecha 2 cultivos maduros en las parcelas de la pradera.',
      progress: 0,
      target: 2,
      rewardLeaves: 90,
      claimed: false,
    },
    {
      id: 'goal_adopt_1',
      title: 'Nuevo residente',
      description: 'Invita a una criatura visitante a vivir en tu santuario.',
      progress: 0,
      target: 1,
      rewardLeaves: 140,
      claimed: false,
    },
    {
      id: 'goal_upgrade_1',
      title: 'Arquitecto natural',
      description: 'Mejora cualquiera de los 4 hábitats al Nivel 2.',
      progress: 0,
      target: 1,
      rewardLeaves: 160,
      claimed: false,
    },
    {
      id: 'goal_species_6',
      title: 'Reserva diversa',
      description: 'Descubre y registra 6 especies distintas en el santuario.',
      progress: 3,
      target: 6,
      rewardLeaves: 240,
      claimed: false,
    },
  ];
}

export function createInitialSanctuaryState(): SanctuarySaveData {
  const starter1 = createCreatureFromSpecies(1, {
    nickname: 'Brote',
    personality: 'tranquilo',
    assignedHabitat: 'bosque',
    favoriteFoodId: 'broccoli',
    x: 8.5 * TILE_SIZE,
    y: 7.5 * TILE_SIZE,
  });
  const starter2 = createCreatureFromSpecies(7, {
    nickname: 'Burbuja',
    personality: 'jugueton',
    assignedHabitat: 'lago',
    favoriteFoodId: 'maki',
    x: 24 * TILE_SIZE,
    y: 8.5 * TILE_SIZE,
  });
  const starter3 = createCreatureFromSpecies(133, {
    nickname: 'Canela',
    personality: 'carinoso',
    assignedHabitat: 'pradera',
    favoriteFoodId: 'blueberries',
    x: 9.5 * TILE_SIZE,
    y: 16.5 * TILE_SIZE,
  });

  const plots: GardenPlot[] = GARDEN_PLOT_COORDS.map((_, idx) => ({
    index: idx,
    cropId: idx === 0 ? 'blueberries' : idx === 1 ? 'carrot' : null,
    plantedAtGameHours: 8,
    growthProgress: idx === 0 ? 0.85 : idx === 1 ? 0.55 : 0,
    watered: idx < 2,
  }));

  return {
    version: 1,
    sanctuaryName: 'Reserva Valserena',
    caretakerName: 'Guardián',
    leaves: 160,
    harmonyPoints: 80,
    day: 1,
    gameHours: 9.5,
    weather: 'soleado',
    nextWeatherChangeHours: 16,
    habitats: {
      pradera: { id: 'pradera', level: 1, comfortBonus: 8 },
      bosque: { id: 'bosque', level: 1, comfortBonus: 8 },
      lago: { id: 'lago', level: 1, comfortBonus: 8 },
      cueva: { id: 'cueva', level: 1, comfortBonus: 8 },
    },
    amenities: {
      weatherBeacon: false,
      autoFeeder: false,
      harmonyBell: false,
      cozyCampfire: true,
    },
    inventory: {
      blueberries: 5,
      carrot: 4,
      cherry: 3,
      maki: 2,
      tea_cup: 2,
      watermelon: 2,
      corn: 2,
    },
    plots,
    creatures: [starter1, starter2, starter3],
    discoveredDexes: [1, 7, 133],
    goals: createInitialGoals(),
    stats: {
      totalFed: 0,
      totalPetted: 0,
      totalHarvested: 0,
      totalAdopted: 0,
      totalEvolved: 0,
    },
    activeLureFoodId: null,
    lastSavedAt: Date.now(),
  };
}

export function loadLocalSanctuary(): SanctuarySaveData {
  try {
    const raw = localStorage.getItem(SANCTUARY_LOCAL_KEY);
    if (!raw) return createInitialSanctuaryState();
    const parsed = JSON.parse(raw) as Partial<SanctuarySaveData>;
    if (!parsed || !Array.isArray(parsed.creatures) || parsed.creatures.length === 0) {
      return createInitialSanctuaryState();
    }
    const base = createInitialSanctuaryState();
    return {
      ...base,
      ...parsed,
      habitats: { ...base.habitats, ...(parsed.habitats || {}) },
      amenities: { ...base.amenities, ...(parsed.amenities || {}) },
      inventory: { ...(parsed.inventory || {}) },
      plots:
        Array.isArray(parsed.plots) && parsed.plots.length === GARDEN_PLOT_COORDS.length
          ? parsed.plots
          : base.plots,
      goals: Array.isArray(parsed.goals) && parsed.goals.length > 0 ? parsed.goals : base.goals,
      stats: { ...base.stats, ...(parsed.stats || {}) },
      discoveredDexes: Array.isArray(parsed.discoveredDexes)
        ? Array.from(new Set(parsed.discoveredDexes))
        : base.discoveredDexes,
    };
  } catch {
    return createInitialSanctuaryState();
  }
}

export function saveLocalSanctuary(data: SanctuarySaveData): void {
  try {
    localStorage.setItem(
      SANCTUARY_LOCAL_KEY,
      JSON.stringify({ ...data, lastSavedAt: Date.now() })
    );
  } catch {
    // Ignore storage quota errors
  }
}

export function computeSanctuaryHarmony(state: SanctuarySaveData): number {
  if (state.creatures.length === 0) return 0;
  let sum = 0;
  for (const c of state.creatures) {
    const habMatch = c.assignedHabitat === c.preferredHabitat ? 10 : 0;
    sum += c.happiness * 0.6 + c.hunger * 0.25 + c.bond * 0.15 + habMatch;
  }
  return Math.min(100, Math.round(sum / state.creatures.length));
}
