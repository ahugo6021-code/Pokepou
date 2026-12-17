import { POKEDEX, POKEDEX_MAP } from '../game/pokedex';
import { FOODS } from '../sanctuary/foods';
import type { WeatherKind } from '../sanctuary/types';
import {
  SECTOR_COLS,
  SECTOR_ROWS,
  TILE_PX,
  type DailyBonusId,
  type DailySessionBonus,
  type DaycareEgg,
  type ExpeditionChoicePrompt,
  type FarmPokemon,
  type FarmSaveData,
  type MigrationEventState,
  type MischievousPestState,
  type OrderRequirement,
  type RescueChainState,
  type ShakingPropEvent,
  type StowawayEncounter,
  type TravelingMerchantOffer,
  type TravelingMerchantState,
} from './types';

function randId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

function pickOne<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function getTodayDateStr(nowMs = Date.now()): string {
  const d = new Date(nowMs);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

// ============================================================================
// 1. BONUS ROTATIVO DIARIO / DE SESIÓN
// ============================================================================

export const DAILY_SESSION_BONUSES: DailySessionBonus[] = [
  {
    id: 'bakery_double',
    title: 'Día de Panadería y Encargos',
    shortLabel: '×2 Encargos',
    description: '¡Todos los encargos del Tablón y ventas de cocina dan el DOBLE de monedas!',
    accentHex: '#f59e0b',
  },
  {
    id: 'fire_surge',
    title: 'Oleada de Brasas y EXP',
    shortLabel: '+35% EXP · Fuego',
    description: 'Más encuentros de tipo Fuego y +35% de EXP en cuidados, cosechas y eventos.',
    accentHex: '#ef4444',
  },
  {
    id: 'fast_eggs',
    title: 'Calor de Guardería',
    shortLabel: '×2 Incubación',
    description: '¡Todos los huevos de La Guardería eclosionan al DOBLE de velocidad!',
    accentHex: '#38bdf8',
  },
  {
    id: 'harvest_bounty',
    title: 'Cosecha Generosa',
    shortLabel: '+1 Cosecha Extra',
    description: 'Cada parcela cosechada y objeto recogido del suelo otorga recompensas extra.',
    accentHex: '#22c55e',
  },
  {
    id: 'happy_tips',
    title: 'Festival de Mimos',
    shortLabel: '+50% Propinas',
    description: 'Cuidar, limpiar y jugar con tus Pokémon suelta un 50% más de monedas.',
    accentHex: '#ec4899',
  },
  {
    id: 'craft_rush',
    title: 'Talleres a Todo Vapor',
    shortLabel: 'Talleres +45%',
    description: 'El Molino, Panadería, Cafetería y todos los talleres fabrican un 45% más rápido.',
    accentHex: '#a855f7',
  },
];

export const DAILY_BONUS_MAP = new Map<DailyBonusId, DailySessionBonus>(
  DAILY_SESSION_BONUSES.map((b) => [b.id, b])
);

export function pickDailyBonusForDate(dateStr: string): DailyBonusId {
  let hash = 0;
  for (let i = 0; i < dateStr.length; i++) {
    hash = (hash * 31 + dateStr.charCodeAt(i)) >>> 0;
  }
  return DAILY_SESSION_BONUSES[hash % DAILY_SESSION_BONUSES.length].id;
}

// ============================================================================
// 2. GACHAPÓN DIARIO DE POKÉ BALL (1 TIRADA GRATIS AL DÍA)
// ============================================================================

const COMMON_DEXES = [1, 4, 7, 10, 16, 19, 25, 35, 37, 39, 43, 52, 54, 58, 60, 69, 74, 79, 81, 133];
const RARE_DEXES = [63, 77, 92, 104, 113, 123, 129, 131, 134, 135, 136, 137, 143, 147];
const EPIC_DEXES = [6, 9, 3, 59, 65, 94, 130, 142, 148, 149];
const LEGENDARY_DEXES = [144, 145, 146, 150, 151];

function pickValidDex(list: number[]): number {
  const valid = list.filter((d) => POKEDEX_MAP.has(d));
  if (valid.length > 0) return pickOne(valid);
  return POKEDEX[Math.floor(Math.random() * POKEDEX.length)].dex;
}

export interface DailyGachaponResult {
  dex: number;
  name: string;
  tier: 'comun' | 'raro' | 'epico' | 'legendario';
  isShiny: boolean;
  ballColor: string;
}

export function rollDailyGachaponPokemon(shinyMult = 1): DailyGachaponResult {
  const r = Math.random();
  let tier: DailyGachaponResult['tier'] = 'comun';
  let pool = COMMON_DEXES;
  let ballColor = '#ef4444';

  if (r < 0.06) {
    tier = 'legendario';
    pool = LEGENDARY_DEXES;
    ballColor = '#a855f7';
  } else if (r < 0.22) {
    tier = 'epico';
    pool = EPIC_DEXES;
    ballColor = '#f59e0b';
  } else if (r < 0.54) {
    tier = 'raro';
    pool = RARE_DEXES;
    ballColor = '#3b82f6';
  }

  const dex = pickValidDex(pool);
  const sp = POKEDEX_MAP.get(dex);
  const isShiny = Math.random() < Math.min(0.25, 0.08 * shinyMult);
  return {
    dex,
    name: sp?.name || `Pokémon #${dex}`,
    tier,
    isShiny,
    ballColor,
  };
}

// ============================================================================
// 3. PLATO DE BIENVENIDA / ALTAR DE MERIENDA + COMBINACIONES SECRETAS
// ============================================================================

export interface SecretAltarRecipe {
  id: string;
  title: string;
  hint: string;
  requiredProps: string[]; // Any one of these props placed on the farm
  requiredFoods: string[]; // Food id or keyword substring
  requiredWeather?: WeatherKind[];
  rewardDexes: number[];
}

export const SECRET_ALTAR_RECIPES: SecretAltarRecipe[] = [
  {
    id: 'secret_rain_fountain',
    title: 'Fuente Bajo la Lluvia',
    hint: 'Coloca una Fuente o Estanque Termal, ofrece té/batido y espera un día de Lluvia.',
    requiredProps: ['fountain', 'hot_spring', 'birdbath', 'hydrangea_bush'],
    requiredFoods: ['te', 'batido', 'infusion', 'baya', 'agua'],
    requiredWeather: ['lluvia'],
    rewardDexes: [131, 134, 130],
  },
  {
    id: 'secret_sakura_picnic',
    title: 'Merienda de Cerezos',
    hint: 'Ten un Cerezo o Arco Floral en la granja y sirve un pastel, cupcake o postre dulce.',
    requiredProps: ['tree_sakura', 'tree_cherry_blossom_big', 'flower_arch', 'lantern_sakura'],
    requiredFoods: ['tarta', 'cupcake', 'helado', 'galleta', 'pastel', 'fresa'],
    rewardDexes: [35, 39, 113, 133],
  },
  {
    id: 'secret_campfire_feast',
    title: 'Banquete de la Hoguera',
    hint: 'Enciende una Hoguera o Fogata y coloca Pan Artesano, Pizza o un plato salado.',
    requiredProps: ['campfire', 'bonfire_pit', 'volcanic_vent'],
    requiredFoods: ['pan', 'pizza', 'hamburguesa', 'bocadillo', 'sopa'],
    rewardDexes: [4, 58, 77, 136],
  },
  {
    id: 'secret_lantern_mystic',
    title: 'Ofrenda de Linternas',
    hint: 'Decora con Linterna de Piedra o Setas Luminiscentes y ofrece un dulce o infusión.',
    requiredProps: ['lantern_stone', 'glow_mushrooms', 'crystal_cluster', 'house_purple'],
    requiredFoods: ['infusion', 'te', 'tarta', 'chocolate', 'baya'],
    rewardDexes: [92, 94, 63, 65],
  },
  {
    id: 'secret_crystal_frost',
    title: 'Brisa Helada de Cristal',
    hint: 'Coloca un Árbol de Cristal, Pino Nevado o Cristal de Hielo y sirve algo frío o fruta.',
    requiredProps: ['tree_crystal', 'snow_rock', 'tree_pine'],
    requiredFoods: ['helado', 'batido', 'baya', 'manzana', 'fresa'],
    rewardDexes: [131, 86, 90, 144],
  },
  {
    id: 'secret_windmill_wind',
    title: 'Aroma del Molino al Viento',
    hint: 'Con un Molino o Poste de Campanillas en días de Viento, deja pan o bayas.',
    requiredProps: ['mill_building', 'house_windmill', 'wind_chime_post'],
    requiredFoods: ['pan', 'galleta', 'baya', 'trigo', 'manzana'],
    requiredWeather: ['viento'],
    rewardDexes: [147, 148, 123, 133],
  },
  {
    id: 'secret_rainbow_blessing',
    title: 'Ofrenda del Arcoíris',
    hint: 'Deja cualquier manjar en el plato mientras brilla un Arcoíris mágico en el cielo.',
    requiredProps: [],
    requiredFoods: [],
    requiredWeather: ['arcoiris'],
    rewardDexes: [151, 149, 144, 145, 146],
  },
];

export function evaluateWelcomeDishAttraction(
  save: FarmSaveData,
  foodId: string
): { dex: number; isShiny: boolean; secret: SecretAltarRecipe | null } {
  const placedPropIds = new Set(save.objects.map((o) => o.propId));
  const foodObj = FOODS.find((f) => f.id === foodId);
  const foodKey = `${foodId} ${foodObj?.name || ''}`.toLowerCase();

  for (const recipe of SECRET_ALTAR_RECIPES) {
    const weatherOk = !recipe.requiredWeather || recipe.requiredWeather.includes(save.weather);
    if (!weatherOk) continue;
    const propOk =
      recipe.requiredProps.length === 0 ||
      recipe.requiredProps.some((pid) => placedPropIds.has(pid));
    if (!propOk) continue;
    const foodOk =
      recipe.requiredFoods.length === 0 ||
      recipe.requiredFoods.some((kw) => foodKey.includes(kw));
    if (!foodOk) continue;

    return {
      dex: pickValidDex(recipe.rewardDexes),
      isShiny: Math.random() < (save.shinyCharmOwned ? 0.16 : 0.08),
      secret: recipe,
    };
  }

  // Standard sweet-toothed attraction based on weather
  let pool = [...COMMON_DEXES, ...RARE_DEXES.slice(0, 6)];
  if (save.weather === 'lluvia') {
    pool = [7, 54, 60, 79, 129, 131, 134];
  } else if (save.weather === 'viento') {
    pool = [16, 17, 12, 123, 133, 147];
  } else if (save.weather === 'arcoiris') {
    pool = [25, 35, 113, 133, 147, 148];
  }

  return {
    dex: pickValidDex(pool),
    isShiny: Math.random() < (save.shinyCharmOwned ? 0.1 : 0.04),
    secret: null,
  };
}

// ============================================================================
// 4. MERCADER AMBULANTE / GLOBO MISTERIOSO + INTERCAMBIO JUSTO
// ============================================================================

const MERCHANT_NAMES = [
  'Capitán Bruma',
  'Mercadera Celeste',
  'Viajero Cometa',
  'Sra. Azafrán',
];

export function generateTravelingMerchant(
  nowMs: number,
  level: number
): TravelingMerchantState {
  const offers: TravelingMerchantOffer[] = [
    {
      id: randId('moff'),
      title: 'Huevo Misterioso del Globo',
      costDesc: '2 Bayas Fresas + 1 Trigo (o 160m)',
      costItems: [
        { kind: 'material', itemId: 'fresa_campo', label: 'Fresa de Campo', qty: 2 },
        { kind: 'material', itemId: 'trigo', label: 'Trigo', qty: 1 },
      ],
      rewardKind: 'mystery_egg',
      rewardLabel: '1 Huevo Misterioso Pintado (???)',
      rewardQty: 1,
      bought: false,
    },
    {
      id: randId('moff'),
      title: 'Pack Cazador Relámpago',
      costDesc: '180 monedas',
      costCoins: 180,
      rewardKind: 'balls',
      rewardItemId: 'ultraball',
      rewardQty: 2,
      rewardLabel: '×2 Ultra Balls + 1 Super Ball',
      bought: false,
    },
    {
      id: randId('moff'),
      title: level >= 4 ? 'Mejora Express de Incubadora' : 'Cofre de Ingredientes Raros',
      costDesc: level >= 4 ? '280 monedas' : '120 monedas',
      costCoins: level >= 4 ? 280 : 120,
      rewardKind: level >= 4 ? 'upgrade_incubator' : 'materials',
      rewardItemId: 'baya_estrella',
      rewardQty: level >= 4 ? 1 : 3,
      rewardLabel: level >= 4 ? '+1 Nivel Velocidad Incubadora' : '×3 Bayas Estrella + ×2 Miel',
      bought: false,
    },
  ];

  const tradePool = level >= 6 ? [...RARE_DEXES, ...EPIC_DEXES.slice(0, 4)] : RARE_DEXES;
  const tradeOfferDex = pickValidDex(tradePool);
  const dishChoices = [
    { itemId: 'blueberries', label: 'Arándanos frescos', qty: 2 },
    { itemId: 'carrot', label: 'Zanahoria fresca', qty: 2 },
    { itemId: 'artisan_bread', label: 'Pan Artesano', qty: 1 },
  ];
  const chosenFood = pickOne(dishChoices);

  return {
    uid: randId('merch'),
    merchantName: pickOne(MERCHANT_NAMES),
    balloonColor: pickOne(['#ec4899', '#8b5cf6', '#f59e0b', '#0ea5e9']),
    arrivedAtMs: nowMs,
    expiresAtMs: nowMs + 4.5 * 60 * 1000, // Stays 4.5 real minutes!
    x: (SECTOR_COLS + 19.5) * TILE_PX,
    y: (SECTOR_ROWS + 10.2) * TILE_PX,
    offers,
    tradeOfferDex,
    tradeOfferShiny: Math.random() < 0.08,
    tradeCompleted: false,
    tradeFoodCost: {
      kind: 'food',
      itemId: chosenFood.itemId,
      label: chosenFood.label,
      qty: chosenFood.qty,
    },
  };
}

// ============================================================================
// 5. PLAGAS SIMPÁTICAS / TRAVESURAS
// ============================================================================

const PEST_POOL = [19, 25, 52, 54, 39, 133, 92, 58, 7, 37];

export function generateMischievousPest(nowMs: number): MischievousPestState {
  const dex = pickValidDex(PEST_POOL);
  const sp = POKEDEX_MAP.get(dex);
  // Spawn somewhere in central unlocked farm area away from fixed houses
  const col = SECTOR_COLS + 12 + Math.floor(Math.random() * 28);
  const row = SECTOR_ROWS + 12 + Math.floor(Math.random() * 18);
  const treats = [
    { id: 'blueberries', label: 'Arándanos frescos' },
    { id: 'carrot', label: 'Zanahoria fresca' },
  ];
  const treat = pickOne(treats);
  return {
    uid: randId('pest'),
    dex,
    name: sp?.name || `Pokémon #${dex}`,
    stolenItemLabel: pickOne(['una baya recién madura', 'un puñado de monedas', 'una galleta de la panadería']),
    x: (col + 0.5) * TILE_PX,
    y: (row + 0.5) * TILE_PX,
    spawnedAtMs: nowMs,
    expiresAtMs: nowMs + 55 * 1000, // 55 seconds to spot & tap!
    treatFoodId: treat.id,
    treatFoodLabel: treat.label,
  };
}

// ============================================================================
// 6. POLIZONES EN COSECHAS Y EDIFICIOS (15 SEGUNDOS)
// ============================================================================

const STOWAWAY_POOL = [10, 13, 16, 25, 43, 69, 35, 133, 37, 54, 113];

export function generateStowawayEncounter(
  nowMs: number,
  sourceLabel: string,
  weather: WeatherKind,
  shinyMult = 1
): StowawayEncounter {
  const pool = weather === 'lluvia' ? [7, 54, 60, 79, 129, 131] : STOWAWAY_POOL;
  const dex = pickValidDex(pool);
  const sp = POKEDEX_MAP.get(dex);
  return {
    uid: randId('stow'),
    sourceLabel,
    dex,
    name: sp?.name || `Pokémon #${dex}`,
    isShiny: Math.random() < Math.min(0.18, 0.05 * shinyMult),
    spawnedAtMs: nowMs,
    expiresAtMs: nowMs + 15 * 1000, // Exact 15-second live prompt!
    favoriteBerryId: 'blueberries',
    favoriteBerryLabel: 'Arándanos frescos',
  };
}

// ============================================================================
// 7. ÁRBOLES QUE SE MUEVEN / ARBUSTOS SOSPECHOSOS
// ============================================================================

export function generateShakingPropEvent(
  save: FarmSaveData,
  nowMs: number
): ShakingPropEvent | null {
  const candidates = save.objects.filter(
    (o) =>
      o.propId.startsWith('tree_') ||
      o.propId.includes('bush') ||
      o.propId.startsWith('rock_') ||
      o.propId === 'mushrooms' ||
      o.propId === 'flower_bush' ||
      o.propId === 'berry_bush'
  );
  if (candidates.length === 0) return null;
  const chosen = pickOne(candidates);
  const pool =
    save.weather === 'lluvia'
      ? [7, 54, 60, 129, 131]
      : [10, 16, 25, 37, 43, 52, 58, 123, 133, 147];
  const dex = pickValidDex(pool);
  return {
    uid: randId('shake'),
    propUid: chosen.uid,
    propName: chosen.propId.startsWith('tree_') ? 'Árbol vibrante' : 'Arbusto misterioso',
    col: chosen.col,
    row: chosen.row,
    x: (chosen.col + 0.5) * TILE_PX,
    y: (chosen.row + 0.5) * TILE_PX,
    dex,
    isShiny: Math.random() < (save.shinyCharmOwned ? 0.1 : 0.04),
    spawnedAtMs: nowMs,
    expiresAtMs: nowMs + 48 * 1000,
  };
}

// ============================================================================
// 8. EVENTO DE MANADA / MIGRACIÓN DEL VALLE (3 MIN · LÍDER DOBLE ACCIÓN)
// ============================================================================

const MIGRATION_THEMES = [
  {
    themeTitle: 'Migración de Manantial',
    typeFocus: 'Agua',
    regulars: [7, 54, 60, 79, 129],
    leaders: [131, 134, 130],
    foodReq: { kind: 'food' as const, itemId: 'blueberries', label: 'Arándanos frescos', qty: 1 },
  },
  {
    themeTitle: 'Caravana de Brasas',
    typeFocus: 'Fuego',
    regulars: [4, 37, 58, 77],
    leaders: [6, 59, 136],
    foodReq: { kind: 'food' as const, itemId: 'carrot', label: 'Zanahoria fresca', qty: 1 },
  },
  {
    themeTitle: 'Bandada del Bosque Vivo',
    typeFocus: 'Planta',
    regulars: [1, 10, 43, 69],
    leaders: [3, 123, 143],
    foodReq: { kind: 'food' as const, itemId: 'blueberries', label: 'Arándanos frescos', qty: 1 },
  },
  {
    themeTitle: 'Desfile de Chispas',
    typeFocus: 'Eléctrico',
    regulars: [25, 81, 100, 133],
    leaders: [135, 145, 26],
    foodReq: { kind: 'food' as const, itemId: 'carrot', label: 'Zanahoria fresca', qty: 1 },
  },
  {
    themeTitle: 'Procesión Estelar',
    typeFocus: 'Psíquico / Hada',
    regulars: [35, 39, 63, 92],
    leaders: [94, 65, 148, 151],
    foodReq: { kind: 'food' as const, itemId: 'blueberries', label: 'Arándanos frescos', qty: 1 },
  },
];

export function generateMigrationEvent(
  nowMs: number,
  dailyBonusId?: DailyBonusId,
  shinyMult = 1
): MigrationEventState {
  const theme =
    dailyBonusId === 'fire_surge' && Math.random() < 0.65
      ? MIGRATION_THEMES[1]
      : pickOne(MIGRATION_THEMES);

  const baseCol = SECTOR_COLS + 18;
  const baseRow = SECTOR_ROWS + 19;

  const members = Array.from({ length: 4 }).map((_, i) => {
    const isLeader = i === 0;
    const dex = pickValidDex(isLeader ? theme.leaders : theme.regulars);
    const x = (baseCol + i * 3.5 + (Math.random() - 0.5) * 2) * TILE_PX;
    const y = (baseRow + (i % 2 === 0 ? -1.5 : 1.5)) * TILE_PX;
    return {
      uid: randId('mig'),
      dex,
      isShiny: Math.random() < Math.min(0.22, (isLeader ? 0.1 : 0.04) * shinyMult),
      isLeader,
      x,
      y,
      targetX: x + (Math.random() - 0.5) * 140,
      targetY: y + (Math.random() - 0.5) * 80,
      dirX: 1,
      hopPhase: Math.random() * 6,
      resolved: false,
      ...(isLeader
        ? {
            action1Done: false,
            action2Done: false,
            action1Label: `Ofrecer ${theme.foodReq.label}`,
            action2Label: 'Tocar melodía calmante ♪',
            action1Req: theme.foodReq,
          }
        : {}),
    };
  });

  return {
    uid: randId('migev'),
    themeTitle: theme.themeTitle,
    typeFocus: theme.typeFocus,
    startedAtMs: nowMs,
    expiresAtMs: nowMs + 3 * 60 * 1000, // Lasts 3 real minutes!
    members,
  };
}

// ============================================================================
// 9. RESCATE POR "CADENA DE FAVORES" (MINI-HISTORIA EN 3 PASOS)
// ============================================================================

const RESCUE_STORIES = [
  {
    dexPool: [37, 133, 58, 131, 147, 113],
    storyTitle: 'Un viajero herido en el sendero',
    stepPrompts: [
      'Paso 1/3: Tiene frío y hambre tras la tormenta. Ofrécele una baya o poción reconfortante.',
      'Paso 2/3: Ya confía un poco más en ti. Enséñale una Poké Ball segura como nuevo hogar.',
      'Paso 3/3: ¡Último gesto! Dale un abrazo tranquilo para invitarlo a vivir en tu santuario.',
    ] as [string, string, string],
  },
  {
    dexPool: [25, 35, 39, 54, 104, 143],
    storyTitle: 'Un Pokémon tímido perdido del bosque',
    stepPrompts: [
      'Paso 1/3: Se esconde entre los arbustos con miedo. Comparte algo rico para calmarlo.',
      'Paso 2/3: Sale despacio a saludarte. Prepara una Poké Ball acogedora para su corral.',
      'Paso 3/3: ¡Te sonríe! Acarícialo suavemente para sellar vuestra amistad.',
    ] as [string, string, string],
  },
];

export function generateRescueChain(nowMs: number, shinyMult = 1): RescueChainState {
  const tpl = pickOne(RESCUE_STORIES);
  const dex = pickValidDex(tpl.dexPool);
  const sp = POKEDEX_MAP.get(dex);

  const step1Req: OrderRequirement = {
    kind: 'food',
    itemId: 'blueberries',
    label: 'Arándanos frescos',
    qty: 1,
  };
  const step2Req: OrderRequirement = {
    kind: 'ball',
    itemId: 'pokeball',
    label: 'Poké Ball',
    qty: 1,
  };

  return {
    uid: randId('resc'),
    dex,
    name: sp?.name || `Pokémon #${dex}`,
    isShiny: Math.random() < Math.min(0.2, 0.08 * shinyMult),
    step: 1,
    storyTitle: tpl.storyTitle,
    stepPrompts: tpl.stepPrompts,
    step1Req,
    step2Req,
    x: (SECTOR_COLS + 12.5) * TILE_PX,
    y: (SECTOR_ROWS + 17.5) * TILE_PX,
    arrivedAtMs: nowMs,
    expiresAtMs: nowMs + 6 * 60 * 1000, // 6 min to complete the 3-step rescue
  };
}

// ============================================================================
// 10. DECISIONES INTERACTIVAS EN EXPEDICIONES
// ============================================================================

export function generateExpeditionChoice(pet: FarmPokemon): ExpeditionChoicePrompt {
  const durationMin = pet.expedition?.durationMin || 1;
  const mult = durationMin === 10 ? 2 : 1;

  const scenarios = [
    {
      storyTitle: 'Bifurcación en el Sendero Brillante',
      storyText: `${pet.nickname} ha encontrado unas huellas luminosas que llevan a una cueva cristalina y, al lado, un arbusto repleto de frutos dulces.`,
      options: [
        {
          id: 'footprints',
          label: 'Investigar las huellas brillantes',
          hint: 'Más monedas y EXP (+posibilidad de Huevo Misterioso), cansa un poco más',
          bonusCoins: 55 * mult,
          bonusXp: 35 * mult,
          extraMaterialId: 'polvo_estelar',
          extraMaterialQty: mult,
          extraEgg: durationMin === 10 && Math.random() < 0.35,
          extraEnergyCost: 8,
          outcomeText: `¡${pet.nickname} siguió las huellas y halló un escondite brillante lleno de tesoros!`,
        },
        {
          id: 'berries',
          label: 'Recoger del árbol de bayas',
          hint: 'Botín seguro de fresas/trigo y menos fatiga al regresar',
          bonusCoins: 28 * mult,
          bonusXp: 18 * mult,
          extraMaterialId: 'fresa_campo',
          extraMaterialQty: 2 * mult,
          extraEnergyCost: 0,
          outcomeText: `¡${pet.nickname} llenó la cesta de fresas jugosas sin agotarse!`,
        },
      ] as [ExpeditionChoicePrompt['options'][0], ExpeditionChoicePrompt['options'][1]],
    },
    {
      storyTitle: 'Claro del Mercader Perdido',
      storyText: `${pet.nickname} ha visto una carreta abandonada junto a un arroyo tranquilo donde flotan hojas doradas.`,
      options: [
        {
          id: 'cart',
          label: 'Revisar las cajas de la carreta',
          hint: 'Monedas gordas y Miel Dorada / ingredientes raros',
          bonusCoins: 65 * mult,
          bonusXp: 28 * mult,
          extraMaterialId: 'miel_dorada',
          extraMaterialQty: mult,
          extraEnergyCost: 6,
          outcomeText: `¡Entre las mantas de la carreta había un saco de monedas y miel artesanal!`,
        },
        {
          id: 'stream',
          label: 'Refrescarse en el arroyo',
          hint: 'Recoge Rocío de Lluvia y vuelve mucho más descansado',
          bonusCoins: 25 * mult,
          bonusXp: 22 * mult,
          extraMaterialId: 'gota_lluvia',
          extraMaterialQty: 2 * mult,
          extraEnergyCost: -10,
          outcomeText: `¡El agua fresca recargó energías a ${pet.nickname} y trajo Rocío de Lluvia!`,
        },
      ] as [ExpeditionChoicePrompt['options'][0], ExpeditionChoicePrompt['options'][1]],
    },
    {
      storyTitle: 'Nido en el Roble Antiguo',
      storyText: `En lo alto de un roble centenario brilla algo metálico, mientras abajo crecen hierbas de menta aromática.`,
      options: [
        {
          id: 'climb',
          label: 'Trepar hasta el brillo dorado',
          hint: 'Gran premio de monedas y Prisma/Mineral fino',
          bonusCoins: 70 * mult,
          bonusXp: 32 * mult,
          extraMaterialId: 'mineral_fino',
          extraMaterialQty: mult,
          extraEnergyCost: 9,
          outcomeText: `¡${pet.nickname} alcanzó la rama más alta y recuperó un botín reluciente!`,
        },
        {
          id: 'herbs',
          label: 'Recolectar menta y trigo silvestre',
          hint: 'Ingredientes perfectos para tu Molino y Cafetería',
          bonusCoins: 30 * mult,
          bonusXp: 20 * mult,
          extraMaterialId: 'hierba_menta',
          extraMaterialQty: 2 * mult,
          extraEnergyCost: 0,
          outcomeText: `¡Qué olor tan rico! ${pet.nickname} vuelve cargado de menta fresca.`,
        },
      ] as [ExpeditionChoicePrompt['options'][0], ExpeditionChoicePrompt['options'][1]],
    },
  ];

  const chosen = pickOne(scenarios);
  return {
    petUid: pet.uid,
    petName: pet.nickname,
    petDex: pet.dex,
    durationMin,
    storyTitle: chosen.storyTitle,
    storyText: chosen.storyText,
    options: chosen.options,
  };
}

// ============================================================================
// 11. HUEVOS MISTERIOSOS (RIFA DE RESCATE Y GLOBO)
// ============================================================================

export function createMysteryEgg(
  tier: DaycareEgg['tier'] = 'raro',
  nowMs = Date.now()
): DaycareEgg {
  const patterns: NonNullable<DaycareEgg['mysteryPattern']>[] = [
    'spots',
    'stripes',
    'stars',
    'swirl',
    'gold',
  ];
  const durationSec = tier === 'legendario' ? 420 : tier === 'raro' ? 240 : 150;
  return {
    uid: randId('megg'),
    tier,
    createdAtMs: nowMs,
    durationSec,
    elapsedSec: 0,
    ready: false,
    isMystery: true,
    mysteryPattern: tier === 'legendario' ? 'gold' : pickOne(patterns),
  };
}
