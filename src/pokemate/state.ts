import { POKEDEX, POKEDEX_MAP, type PokemonSpecies } from '../game/pokedex';
import { getEvolutionTargets } from '../game/evolutions';
import {
  ACHIEVEMENTS,
  DRINK_MAP,
  FOOD_MAP,
  INITIAL_MISSIONS,
  ROOM_META,
  xpNeededForLevel,
} from './catalog';
import { deriveBasePersonality } from './personality';
import type {
  ActiveVisitor,
  ChatMessage,
  MemoryEntry,
  MinigameId,
  PokemateSave,
  RoomCustomization,
  RoomId,
} from './types';

export const STORAGE_KEY = 'pokemate_solo_v1';

export function clamp(val: number, min = 0, max = 100): number {
  return Math.max(min, Math.min(max, val));
}

export function uid(prefix = 'id'): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function getSpecies(dex: number): PokemonSpecies {
  return POKEDEX_MAP.get(dex) || POKEDEX_MAP.get(25) || POKEDEX[0];
}

export function getTimeBucket(date = new Date()): 'manana' | 'tarde' | 'noche' | 'madrugada' {
  const h = date.getHours();
  if (h >= 6 && h < 13) return 'manana';
  if (h >= 13 && h < 20) return 'tarde';
  if (h >= 20 || h < 1) return 'noche';
  return 'madrugada';
}

export function getEffectiveTimeOfDay(timeMode: PokemateSave['settings']['timeMode']): 'dia' | 'atardecer' | 'noche' {
  if (timeMode !== 'auto') return timeMode;
  const h = new Date().getHours();
  if (h >= 7 && h < 18) return 'dia';
  if ((h >= 18 && h < 21) || (h >= 5 && h < 7)) return 'atardecer';
  return 'noche';
}

export function createInitialRooms(): Record<RoomId, RoomCustomization> {
  return {
    jardin: {
      wallId: 'wall_pradera',
      floorId: 'floor_grass',
      furnitureId: 'furn_picnic',
      decorIds: ['dec_lantern', 'dec_pond', 'dec_mossrock', 'dec_ball'],
      lightingId: 'soleado',
    },
    salon: {
      wallId: 'wall_madera',
      floorId: 'floor_wood',
      furnitureId: 'furn_sofa',
      decorIds: ['dec_plant', 'dec_rug', 'dec_painting', 'dec_ball'],
      lightingId: 'calido',
    },
    cocina: {
      wallId: 'wall_mosaico',
      floorId: 'floor_checker',
      furnitureId: 'furn_table',
      decorIds: ['dec_plant'],
      lightingId: 'soleado',
    },
    bano: {
      wallId: 'wall_spa',
      floorId: 'floor_tile',
      furnitureId: 'furn_tub',
      decorIds: ['dec_plant'],
      lightingId: 'pastel',
    },
    dormitorio: {
      wallId: 'wall_estrellas',
      floorId: 'floor_carpet',
      furnitureId: 'furn_bed',
      decorIds: ['dec_rug'],
      lightingId: 'nocturno',
    },
    juegos: {
      wallId: 'wall_arcade',
      floorId: 'floor_neon',
      furnitureId: 'furn_arcade',
      decorIds: ['dec_ball'],
      lightingId: 'festivo',
    },
  };
}

export function createInitialSave(startDex = 25): PokemateSave {
  const sp = getSpecies(startDex);
  const now = Date.now();
  return {
    version: 1,
    createdAt: now,
    lastTickAt: now,
    pet: {
      dex: sp.dex,
      nickname: sp.name,
      level: 1,
      xp: 0,
      bond: 35,
      tone: 'tierno',
      isSleeping: false,
      healthStatus: 'sano',
      dirtyOverlays: 0,
      shiny: false,
      spriteTint: 'none',
      evolvedCount: 0,
    },
    needs: {
      hunger: 76,
      thirst: 74,
      hygiene: 88,
      energy: 86,
      happiness: 84,
      health: 96,
    },
    coins: 140,
    currentRoom: 'jardin',
    rooms: createInitialRooms(),
    poops: [],
    droppedCoins: [
      { id: uid('coin'), room: 'jardin', x: 0.72, y: 0.78, amount: 12, createdAt: now },
    ],
    inventory: {
      foods: {
        baya_aranja: 99,
        manzana_pradera: 3,
        pan_miel: 2,
        onigiri_baya: 2,
        galleta_chispa: 2,
      },
      drinks: {
        agua_fresca: 99,
        zumo_aranja: 3,
        leche_mumu: 2,
        te_menta: 1,
      },
      ownedWardrobe: ['hat_cap_red', 'neck_scarf_red'],
      ownedWalls: ['wall_pradera', 'wall_madera', 'wall_mosaico', 'wall_spa', 'wall_estrellas', 'wall_arcade'],
      ownedFloors: ['floor_grass', 'floor_wood', 'floor_checker', 'floor_tile', 'floor_carpet', 'floor_neon'],
      ownedFurniture: ['furn_sofa', 'furn_bed', 'furn_table', 'furn_tub', 'furn_arcade', 'furn_picnic'],
      ownedDecor: ['dec_lantern', 'dec_pond', 'dec_mossrock', 'dec_plant', 'dec_ball', 'dec_painting', 'dec_rug'],
    },
    wardrobe: {
      hat: null,
      glasses: null,
      neck: 'neck_scarf_red',
      outfit: null,
      offsetX: 0,
      offsetY: 0,
      scale: 1,
    },
    favorites: [25, 133, 1, 4, 7, 39, 175, 448],
    memories: [
      {
        id: uid('mem'),
        text: `Nos mudamos juntos a nuestra casa pixel y empezamos esta aventura con ${sp.name}.`,
        category: 'evento',
        createdAt: now,
        source: 'auto',
      },
    ],
    habits: {
      foodCounts: {},
      drinkCounts: {},
      outfitCounts: {},
      minigameCounts: {},
      hourBuckets: { [getTimeBucket()]: 1 },
      totalFeeds: 0,
      totalDrinks: 0,
      totalPoopsCleaned: 0,
      totalBaths: 0,
      totalPets: 0,
      totalChats: 0,
      totalMinigames: 0,
      totalVisitorsMet: 0,
      totalCoinsEarned: 140,
    },
    chatHistory: [
      {
        id: uid('msg'),
        role: 'pet',
        text: `¡Hola! Soy ${sp.name}. ¡Qué casa más acogedora tenemos! Puedes hablar conmigo de lo que quieras, darme bayas, bañarme o jugar a los minijuegos.`,
        timestamp: now,
        emotion: 'feliz',
        source: 'event',
      },
    ],
    activeVisitor: null,
    visitorAlbum: {},
    minigameRecords: {
      catcher: { bestScore: 0, plays: 0 },
      bubbles: { bestScore: 0, plays: 0 },
      rhythm: { bestScore: 0, plays: 0 },
      cups: { bestScore: 0, plays: 0 },
      kitchen: { bestScore: 0, plays: 0 },
      runner: { bestScore: 0, plays: 0 },
      expressions: { bestScore: 0, plays: 0 },
      coinrain: { bestScore: 0, plays: 0 },
    },
    missions: INITIAL_MISSIONS.map((m) => ({ ...m })),
    unlockedAchievements: [],
    recent: {
      lastFedAt: 0,
      lastFoodId: null,
      lastFoodName: null,
      lastDrankAt: 0,
      lastDrinkId: null,
      lastDrinkName: null,
      lastBathAt: 0,
      lastCleanedPoopAt: 0,
      lastMinigameId: null,
      lastMinigameName: null,
      sweetComboCount: 0,
      lastSweetAt: 0,
      digestionPoints: 30,
      needsToPoopAt: null,
      lastMischiefAt: now,
      activeMischief: null,
    },
    settings: {
      playerName: 'Entrenador',
      timeMode: 'auto',
      weather: 'soleado',
      soundEnabled: true,
      musicEnabled: false,
      ttsEnabled: false,
      ttsRate: 1.04,
      tintFilter: 'none',
    },
  };
}

export function loadSave(): PokemateSave {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialSave(25);
    const parsed = JSON.parse(raw) as Partial<PokemateSave>;
    const base = createInitialSave(parsed.pet?.dex || 25);
    return {
      ...base,
      ...parsed,
      pet: { ...base.pet, ...(parsed.pet || {}) },
      needs: { ...base.needs, ...(parsed.needs || {}) },
      rooms: { ...base.rooms, ...(parsed.rooms || {}) },
      inventory: {
        ...base.inventory,
        ...(parsed.inventory || {}),
        foods: { ...base.inventory.foods, ...(parsed.inventory?.foods || {}) },
        drinks: { ...base.inventory.drinks, ...(parsed.inventory?.drinks || {}) },
      },
      wardrobe: { ...base.wardrobe, ...(parsed.wardrobe || {}) },
      habits: { ...base.habits, ...(parsed.habits || {}) },
      recent: { ...base.recent, ...(parsed.recent || {}) },
      settings: { ...base.settings, ...(parsed.settings || {}) },
      minigameRecords: { ...base.minigameRecords, ...(parsed.minigameRecords || {}) },
      missions: Array.isArray(parsed.missions) && parsed.missions.length > 0 ? parsed.missions : base.missions,
      chatHistory: Array.isArray(parsed.chatHistory) ? parsed.chatHistory.slice(-60) : base.chatHistory,
      memories: Array.isArray(parsed.memories) ? parsed.memories.slice(0, 60) : base.memories,
      poops: Array.isArray(parsed.poops) ? parsed.poops : [],
      droppedCoins: Array.isArray(parsed.droppedCoins) ? parsed.droppedCoins : [],
    };
  } catch {
    return createInitialSave(25);
  }
}

export function persistSave(save: PokemateSave) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(save));
  } catch {
    // Ignore storage quota issues
  }
}

export function addXpAndCheckLevel(save: PokemateSave, amount: number): { save: PokemateSave; leveledUp: boolean } {
  let xp = save.pet.xp + amount;
  let level = save.pet.level;
  let leveledUp = false;
  while (xp >= xpNeededForLevel(level) && level < 99) {
    xp -= xpNeededForLevel(level);
    level += 1;
    leveledUp = true;
  }
  const next: PokemateSave = {
    ...save,
    pet: {
      ...save.pet,
      xp,
      level,
      bond: clamp(save.pet.bond + Math.ceil(amount * 0.4), 0, 1000),
    },
  };
  return { save: checkAchievements(next), leveledUp };
}

export function incrementMission(
  save: PokemateSave,
  metric: PokemateSave['missions'][number]['metric'],
  delta = 1
): PokemateSave {
  return {
    ...save,
    missions: save.missions.map((m) =>
      m.metric === metric && !m.claimed
        ? { ...m, progress: Math.min(m.target, m.progress + delta) }
        : m
    ),
  };
}

export function checkAchievements(save: PokemateSave): PokemateSave {
  const unlocked = new Set(save.unlockedAchievements);
  let bonusCoins = 0;
  for (const ach of ACHIEVEMENTS) {
    if (!unlocked.has(ach.id) && ach.check(save)) {
      unlocked.add(ach.id);
      bonusCoins += ach.rewardCoins;
    }
  }
  if (bonusCoins === 0) return save;
  return {
    ...save,
    coins: save.coins + bonusCoins,
    habits: {
      ...save.habits,
      totalCoinsEarned: save.habits.totalCoinsEarned + bonusCoins,
    },
    unlockedAchievements: Array.from(unlocked),
  };
}

export function canEvolvePet(save: PokemateSave): number[] {
  const targets = getEvolutionTargets(save.pet.dex);
  if (targets.length === 0) return [];
  const requiredLevel = save.pet.evolvedCount === 0 ? 4 : 8;
  if (save.pet.level < requiredLevel) return [];
  return targets;
}

export function spawnVisitorForSave(save: PokemateSave, force = false): ActiveVisitor | null {
  if (save.activeVisitor && !force) return save.activeVisitor;
  const now = Date.now();
  const room = save.currentRoom;
  const wall = save.rooms[room].wallId;

  // Bias visitor species logically by weather / room biome
  const preferredTypes: string[] = [];
  if (wall === 'wall_nieve' || save.settings.weather === 'nieve') preferredTypes.push('hielo', 'acero');
  else if (wall === 'wall_desierto') preferredTypes.push('tierra', 'roca', 'fuego');
  else if (room === 'jardin' || wall === 'wall_pradera') preferredTypes.push('planta', 'bicho', 'volador', 'hada');
  else if (room === 'bano' || save.settings.weather === 'lluvia') preferredTypes.push('agua', 'electrico');
  else if (room === 'dormitorio') preferredTypes.push('psiquico', 'hada', 'fantasma');
  else preferredTypes.push('normal', 'electrico', 'fuego', 'agua');

  const pool = POKEDEX.filter(
    (p) => p.dex !== save.pet.dex && p.types.some((t) => preferredTypes.includes(t))
  );
  const chosenPool = pool.length > 0 ? pool : POKEDEX;
  const sp = chosenPool[Math.floor(Math.random() * chosenPool.length)];
  const gifts = [
    'Te trajo 25 PokéMonedas brillantes',
    'Te regaló una Baya Zidra fresca',
    'Te dejó un Zumo de Baya Aranja',
    'Te trajo 30 PokéMonedas y un saludo',
  ];
  const greetings = [
    `¡${sp.name} ha pasado a saludar a ${save.pet.nickname}!`,
    `¡Mira! ${sp.name} vino atraído por lo acogedora que está la casa.`,
    `¡${sp.name} llama a la puerta con una sonrisa!`,
  ];

  return {
    dex: sp.dex,
    name: sp.name,
    types: sp.types,
    room,
    x: 0.77,
    y: 0.69,
    arrivedAt: now,
    expiresAt: now + 180_000,
    giftClaimed: false,
    giftText: gifts[Math.floor(Math.random() * gifts.length)],
    greeting: greetings[Math.floor(Math.random() * greetings.length)],
  };
}

export function addMemory(
  save: PokemateSave,
  text: string,
  category: MemoryEntry['category'] = 'personal',
  source: MemoryEntry['source'] = 'chat'
): PokemateSave {
  const clean = text.trim().slice(0, 110);
  if (!clean) return save;
  const dup = save.memories.some((m) => m.text.toLowerCase() === clean.toLowerCase());
  if (dup) return save;
  const entry: MemoryEntry = {
    id: uid('mem'),
    text: clean,
    category,
    createdAt: Date.now(),
    source,
  };
  return checkAchievements({
    ...save,
    memories: [entry, ...save.memories].slice(0, 60),
  });
}

export function appendChatMessage(save: PokemateSave, msg: ChatMessage): PokemateSave {
  return {
    ...save,
    chatHistory: [...save.chatHistory, msg].slice(-60),
  };
}

export interface TickEvents {
  spawnedPoop?: boolean;
  poopAnticipation?: boolean;
  spawnedVisitor?: ActiveVisitor;
  mischiefText?: string;
}

export function tickSimulation(save: PokemateSave, now = Date.now()): { save: PokemateSave; events: TickEvents } {
  const rawDt = Math.max(0, (now - save.lastTickAt) / 1000);
  // Cap offline catch-up to 45 minutes equivalent so pet never hits hopeless 0s overnight
  const dt = Math.min(rawDt, 2700);
  if (dt < 0.8) return { save, events: {} };

  const events: TickEvents = {};
  const isSleeping = save.pet.isSleeping;
  const poopsInHouse = save.poops.length;
  const poopsInRoom = save.poops.filter((p) => p.room === save.currentRoom).length;

  // Balanced, gentle decay rates per minute (feels alive without being punishing)
  const mins = dt / 60;
  let hunger = clamp(save.needs.hunger - mins * (isSleeping ? 0.9 : 2.1));
  let thirst = clamp(save.needs.thirst - mins * (isSleeping ? 1.1 : 2.6));
  let energy = clamp(
    isSleeping ? save.needs.energy + mins * 11.5 : save.needs.energy - mins * 1.4
  );
  let hygiene = clamp(
    save.needs.hygiene - mins * (0.65 + poopsInHouse * 1.9 + poopsInRoom * 0.9)
  );
  const needsLowPenalty =
    (hunger < 25 ? 2.2 : 0) +
    (thirst < 25 ? 2.4 : 0) +
    (hygiene < 30 ? 2.0 : 0) +
    (poopsInRoom > 0 ? 1.5 : 0);
  let happiness = clamp(save.needs.happiness - mins * (0.7 + needsLowPenalty));

  let health = save.needs.health;
  let healthStatus = save.pet.healthStatus;
  if (poopsInHouse >= 3 || hygiene < 22 || (hunger < 12 && thirst < 12)) {
    health = clamp(health - mins * 2.4);
    if (health < 65 && healthStatus === 'sano') {
      healthStatus = poopsInHouse >= 3 ? 'mareado' : 'resfriado';
    }
  } else if (healthStatus === 'sano' && hunger > 50 && thirst > 50 && hygiene > 55) {
    health = clamp(health + mins * 1.8);
  } else if (isSleeping && healthStatus !== 'sano') {
    health = clamp(health + mins * 2.8);
    if (health >= 85) healthStatus = 'sano';
  }

  // Wake up automatically once fully rested
  let stillSleeping = isSleeping;
  if (isSleeping && energy >= 99) {
    stillSleeping = false;
  }

  // Digestion & realistic defecation cycle
  let digestion = save.recent.digestionPoints + mins * 5.2;
  let needsToPoopAt = save.recent.needsToPoopAt;
  const poops = [...save.poops];

  if (digestion >= 85 && !needsToPoopAt && poops.length < 6 && !stillSleeping) {
    needsToPoopAt = now + 10_000; // 10 seconds of cute wiggle anticipation
    events.poopAnticipation = true;
  }
  if (needsToPoopAt && now >= needsToPoopAt && poops.length < 6) {
    const spotX = 0.24 + Math.random() * 0.52;
    const spotY = 0.68 + Math.random() * 0.14;
    poops.push({
      id: uid('poop'),
      room: save.currentRoom,
      x: spotX,
      y: spotY,
      createdAt: now,
      size: digestion > 110 ? 'big' : 'normal',
    });
    digestion = 0;
    needsToPoopAt = null;
    hygiene = clamp(hygiene - 6);
    events.spawnedPoop = true;
  }

  // Dirty visual spots accumulate when hygiene < 55
  const dirtyOverlays = hygiene < 55 ? Math.round(((55 - hygiene) / 55) * 100) : 0;

  // Loose coins spawn occasionally in the room
  const droppedCoins = [...save.droppedCoins];
  if (droppedCoins.length < 3 && Math.random() < mins * 0.18) {
    droppedCoins.push({
      id: uid('coin'),
      room: save.currentRoom,
      x: 0.18 + Math.random() * 0.64,
      y: 0.64 + Math.random() * 0.18,
      amount: 5 + Math.floor(Math.random() * 11),
      createdAt: now,
    });
  }

  // Visitor expiration / spontaneous arrival
  let activeVisitor = save.activeVisitor;
  if (activeVisitor && now > activeVisitor.expiresAt) {
    activeVisitor = null;
  }
  if (!activeVisitor && !stillSleeping) {
    const gardenBonus = save.currentRoom === 'jardin' ? 2.0 : 1.0;
    const decorBonus = save.rooms[save.currentRoom].decorIds.length * 0.04;
    if (Math.random() < mins * (0.14 * gardenBonus + decorBonus)) {
      activeVisitor = spawnVisitorForSave(save, true);
      if (activeVisitor) events.spawnedVisitor = activeVisitor;
    }
  }

  // Mischief when bored (happiness < 55, energy > 45, not sleeping)
  let lastMischiefAt = save.recent.lastMischiefAt;
  let activeMischief = save.recent.activeMischief;
  if (!stillSleeping && happiness < 55 && energy > 40 && now - lastMischiefAt > 140_000 && Math.random() < mins * 0.25) {
    const mischiefs = [
      `${save.pet.nickname} ha desordenado los cojines buscando tu atención.`,
      `${save.pet.nickname} hizo rodar la pelota contra el farol haciendo ¡boing!`,
      `${save.pet.nickname} escondió una moneda brillante debajo de la alfombra.`,
    ];
    activeMischief = mischiefs[Math.floor(Math.random() * mischiefs.length)];
    lastMischiefAt = now;
    events.mischiefText = activeMischief;
  }

  const next: PokemateSave = {
    ...save,
    lastTickAt: now,
    pet: {
      ...save.pet,
      isSleeping: stillSleeping,
      healthStatus,
      dirtyOverlays,
    },
    needs: { hunger, thirst, hygiene, energy, happiness, health },
    poops,
    droppedCoins,
    activeVisitor,
    recent: {
      ...save.recent,
      digestionPoints: digestion,
      needsToPoopAt,
      lastMischiefAt,
      activeMischief,
    },
  };

  return { save: next, events };
}

export function feedPet(
  save: PokemateSave,
  foodId: string
): { save: PokemateSave; message: string; upsetStomach: boolean; leveledUp: boolean } {
  const food = FOOD_MAP.get(foodId);
  if (!food) return { save, message: 'Comida no encontrada.', upsetStomach: false, leveledUp: false };
  const owned = save.inventory.foods[foodId] || 0;
  if (food.price > 0 && owned <= 0) {
    return { save, message: `No tienes ${food.name}. Cómpralo primero.`, upsetStomach: false, leveledUp: false };
  }

  const now = Date.now();
  const sp = getSpecies(save.pet.dex);
  const personality = deriveBasePersonality(sp);
  const typeMatch = food.typeBonus && sp.types.includes(food.typeBonus);
  const prefMatch = food.category === personality.favoriteFoodCategory;
  const bonusHap = (typeMatch ? 8 : 0) + (prefMatch ? 6 : 0);

  let sweetComboCount = save.recent.sweetComboCount;
  if (food.sweet) {
    sweetComboCount = now - save.recent.lastSweetAt < 180_000 ? sweetComboCount + 1 : 1;
  } else {
    sweetComboCount = 0;
  }

  let health = clamp(save.needs.health + food.health);
  let healthStatus = save.pet.healthStatus;
  let upsetStomach = false;

  if (sweetComboCount >= 3 || (save.needs.hunger > 92 && food.hunger > 25)) {
    upsetStomach = true;
    health = clamp(health - 18);
    healthStatus = 'empachado';
  }

  const nextFoods = { ...save.inventory.foods };
  if (food.price > 0) nextFoods[foodId] = Math.max(0, owned - 1);

  let next: PokemateSave = {
    ...save,
    pet: {
      ...save.pet,
      isSleeping: false,
      healthStatus,
    },
    needs: {
      ...save.needs,
      hunger: clamp(save.needs.hunger + food.hunger),
      thirst: clamp(save.needs.thirst + food.thirst),
      happiness: clamp(save.needs.happiness + food.happiness + bonusHap - (upsetStomach ? 8 : 0)),
      energy: clamp(save.needs.energy + food.energy),
      health,
    },
    inventory: {
      ...save.inventory,
      foods: nextFoods,
    },
    habits: {
      ...save.habits,
      totalFeeds: save.habits.totalFeeds + 1,
      foodCounts: {
        ...save.habits.foodCounts,
        [food.name]: (save.habits.foodCounts[food.name] || 0) + 1,
      },
      hourBuckets: {
        ...save.habits.hourBuckets,
        [getTimeBucket()]: (save.habits.hourBuckets[getTimeBucket()] || 0) + 1,
      },
    },
    recent: {
      ...save.recent,
      lastFedAt: now,
      lastFoodId: food.id,
      lastFoodName: food.name,
      sweetComboCount,
      lastSweetAt: food.sweet ? now : save.recent.lastSweetAt,
      digestionPoints: save.recent.digestionPoints + food.digestion,
    },
  };

  next = incrementMission(next, 'feed', 1);
  const xpRes = addXpAndCheckLevel(next, 14 + (typeMatch ? 6 : 0));

  const message = upsetStomach
    ? `¡Uf! ${save.pet.nickname} comió demasiado dulce o estando muy lleno y se siente un poco empachado. ¡Un Té de Menta le ayudará!`
    : typeMatch || prefMatch
    ? `¡Ñam! ¡A ${save.pet.nickname} le ha encantado ${food.name}! (+${food.hunger} Hambre, +${food.happiness + bonusHap} Felicidad)`
    : `${save.pet.nickname} disfrutó ${food.name}. (+${food.hunger} Hambre)`;

  return { save: xpRes.save, message, upsetStomach, leveledUp: xpRes.leveledUp };
}

export function giveDrink(
  save: PokemateSave,
  drinkId: string
): { save: PokemateSave; message: string; curedStomach: boolean; leveledUp: boolean } {
  const drink = DRINK_MAP.get(drinkId);
  if (!drink) return { save, message: 'Bebida no encontrada.', curedStomach: false, leveledUp: false };
  const owned = save.inventory.drinks[drinkId] || 0;
  if (drink.price > 0 && owned <= 0) {
    return { save, message: `No tienes ${drink.name}. Cómprala primero.`, curedStomach: false, leveledUp: false };
  }

  const now = Date.now();
  const nextDrinks = { ...save.inventory.drinks };
  if (drink.price > 0) nextDrinks[drinkId] = Math.max(0, owned - 1);

  let healthStatus = save.pet.healthStatus;
  let curedStomach = false;
  if (drink.soothesStomach && (healthStatus === 'empachado' || healthStatus === 'mareado')) {
    healthStatus = 'sano';
    curedStomach = true;
  }

  let next: PokemateSave = {
    ...save,
    pet: {
      ...save.pet,
      isSleeping: false,
      healthStatus,
    },
    needs: {
      ...save.needs,
      thirst: clamp(save.needs.thirst + drink.thirst),
      hunger: clamp(save.needs.hunger + drink.hunger),
      happiness: clamp(save.needs.happiness + drink.happiness),
      energy: clamp(save.needs.energy + drink.energy),
      health: clamp(save.needs.health + drink.health + (curedStomach ? 15 : 0)),
    },
    inventory: {
      ...save.inventory,
      drinks: nextDrinks,
    },
    habits: {
      ...save.habits,
      totalDrinks: save.habits.totalDrinks + 1,
      drinkCounts: {
        ...save.habits.drinkCounts,
        [drink.name]: (save.habits.drinkCounts[drink.name] || 0) + 1,
      },
    },
    recent: {
      ...save.recent,
      lastDrankAt: now,
      lastDrinkId: drink.id,
      lastDrinkName: drink.name,
      digestionPoints: save.recent.digestionPoints + drink.digestion,
    },
  };

  next = incrementMission(next, 'drink', 1);
  const xpRes = addXpAndCheckLevel(next, 12);

  const message = curedStomach
    ? `¡Qué alivio! ${drink.name} le calmó la tripa a ${save.pet.nickname} al instante.`
    : `¡Glup, glup! ${save.pet.nickname} bebió ${drink.name}. (+${drink.thirst} Sed)`;

  return { save: xpRes.save, message, curedStomach, leveledUp: xpRes.leveledUp };
}

export function cleanPoopById(
  save: PokemateSave,
  poopId: string
): { save: PokemateSave; coinsEarned: number; leveledUp: boolean } {
  const exists = save.poops.some((p) => p.id === poopId);
  if (!exists) return { save, coinsEarned: 0, leveledUp: false };
  const coinsEarned = 12;
  let next: PokemateSave = {
    ...save,
    poops: save.poops.filter((p) => p.id !== poopId),
    coins: save.coins + coinsEarned,
    needs: {
      ...save.needs,
      hygiene: clamp(save.needs.hygiene + 14),
      happiness: clamp(save.needs.happiness + 8),
      health: clamp(save.needs.health + 5),
    },
    habits: {
      ...save.habits,
      totalPoopsCleaned: save.habits.totalPoopsCleaned + 1,
      totalCoinsEarned: save.habits.totalCoinsEarned + coinsEarned,
    },
    recent: {
      ...save.recent,
      lastCleanedPoopAt: Date.now(),
    },
  };
  next = incrementMission(next, 'clean', 1);
  const xpRes = addXpAndCheckLevel(next, 16);
  return { save: xpRes.save, coinsEarned, leveledUp: xpRes.leveledUp };
}

export function completeMinigameReward(
  save: PokemateSave,
  gameId: MinigameId,
  gameName: string,
  score: number,
  coinsWon: number,
  energyCost: number,
  extraFoodId?: string,
  extraDrinkId?: string
): { save: PokemateSave; isNewRecord: boolean; leveledUp: boolean } {
  const prev = save.minigameRecords[gameId] || { bestScore: 0, plays: 0 };
  const isNewRecord = score > prev.bestScore;
  const nextFoods = { ...save.inventory.foods };
  const nextDrinks = { ...save.inventory.drinks };
  if (extraFoodId) nextFoods[extraFoodId] = (nextFoods[extraFoodId] || 0) + 1;
  if (extraDrinkId) nextDrinks[extraDrinkId] = (nextDrinks[extraDrinkId] || 0) + 1;

  let next: PokemateSave = {
    ...save,
    coins: save.coins + coinsWon,
    pet: {
      ...save.pet,
      isSleeping: false,
    },
    needs: {
      ...save.needs,
      energy: clamp(save.needs.energy - energyCost),
      hunger: clamp(save.needs.hunger - Math.ceil(energyCost * 0.55)),
      thirst: clamp(save.needs.thirst - Math.ceil(energyCost * 0.7)),
      happiness: clamp(save.needs.happiness + Math.min(28, 10 + Math.floor(score / 25))),
    },
    inventory: {
      ...save.inventory,
      foods: nextFoods,
      drinks: nextDrinks,
    },
    minigameRecords: {
      ...save.minigameRecords,
      [gameId]: {
        bestScore: Math.max(prev.bestScore, score),
        plays: prev.plays + 1,
      },
    },
    habits: {
      ...save.habits,
      totalMinigames: save.habits.totalMinigames + 1,
      totalCoinsEarned: save.habits.totalCoinsEarned + coinsWon,
      minigameCounts: {
        ...save.habits.minigameCounts,
        [gameName]: (save.habits.minigameCounts[gameName] || 0) + 1,
      },
    },
    recent: {
      ...save.recent,
      lastMinigameId: gameId,
      lastMinigameName: gameName,
    },
  };

  next = incrementMission(next, 'minigame', 1);
  const xpGain = Math.min(55, 16 + Math.floor(score / 18));
  const xpRes = addXpAndCheckLevel(next, xpGain);
  return { save: xpRes.save, isNewRecord, leveledUp: xpRes.leveledUp };
}

export function getRoomLabel(room: RoomId): string {
  return ROOM_META[room]?.name || room;
}
