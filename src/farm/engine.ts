import { getEvolutionTargets, getFamilyEvolutionLine, isBaseForm } from '../game/evolutions';
import { isVirtualLandscapeActive } from '../game/fullscreen';
import { calcMultiplier, POKEDEX, POKEDEX_MAP } from '../game/pokedex';
import { loadPokemonSprites } from '../game/sprites';
import { FOOD_MAP } from '../sanctuary/foods';
import { sanctuaryAudio } from '../sanctuary/sanctuaryAudio';
import { inferFoodPreferences, PERSONALITIES, PERSONALITY_IDS } from '../sanctuary/speciesMeta';
import type { FloatingParticle } from '../sanctuary/worldRenderer';
import {
  ANCESTRAL_TREE_TIERS,
  HELPER_POKEMON,
  LURE_MAP,
  MARKET_TRADES,
} from './buildings';
import {
  BALL_MAP,
  FENCE_MAP,
  getMissingFacilitiesForLevel,
  getStorePrice,
  HOUSE_FLOORS,
  HOUSE_WALLS,
  INCUBATOR_UPGRADE_COSTS,
  INTERIOR_ITEM_MAP,
  MEDICINE_MAP,
  MISSIONS,
  PROP_MAP,
  SHINY_CHARM_MIN_LEVEL,
  SHINY_CHARM_PRICE,
  TERRAIN_MAP,
} from './catalog';
import {
  CLOTHING_ITEMS,
  CLOTHING_MAP,
  evaluateClothingReaction,
  getExpeditionExhaustion,
  getExpeditionLoseChance,
  getPokemonExpeditionLootTable,
} from './clothing';
import {
  ACCESSORY_MAP,
  CROP_MAP,
  CROP_PLOT_UNLOCK_COSTS,
  CROP_PLOT_UNLOCK_LEVELS,
  inferPokemonDropMaterial,
  MACHINE_BY_BUILDING_PROP,
  MACHINE_MAP,
  MACHINES,
  MATERIAL_MAP,
  POKEMON_DROP_INTERVAL_SEC,
  RECIPE_MAP,
} from './crafting';
import {
  detectEnclosures,
  evaluateEnclosureCompatibility,
  findEnclosureAtTile,
  friendshipPairKey,
  getEffectivePairScore,
  getSectorAtTile,
  isTileUnlocked,
  pickPointInsideEnclosure,
  tileIndex,
} from './enclosures';
import {
  FEATURE_UNLOCK_LEVELS,
  getMilestoneForLevel,
  MAX_LEVEL,
} from './progression';
import {
  ANCESTRAL_TREE_COORDS,
  createFarmPokemon,
  createWeeklyLegendaryForWeek,
  DAYCARE_COORDS,
  FARM_PLOT_COLS,
  FARM_PLOT_ORIGIN,
  FARM_PLOT_ROWS,
  generateDailyMissionsForDate,
  generateDeliveryTruck,
  generateFarmVisitor,
  generateOrderBoardOrder,
  getCurrentWeekKey,
  getSectorCenterWorld,
  getVisitorQueuePos,
  loadFarmSave,
  PLAYER_HOUSE_COORDS,
  saveFarmData,
  TRUCK_AWAY_DURATION_MS,
  xpNeededForLevel,
} from './state';
import {
  HOUSE_COLS,
  HOUSE_PX_H,
  HOUSE_PX_W,
  HOUSE_ROWS,
  HOUSE_TILE_PX,
  HOUSE_WALL_ROWS,
  MAP_COLS,
  MAP_ROWS,
  SECTOR_COLS,
  SECTOR_ROWS,
  TILE_PX,
  WILD_CAPTURE_COOLDOWN_MS,
  WORLD_PX_H,
  WORLD_PX_W,
  type ActiveToolMode,
  type AlbumMoment,
  type BallId,
  type BattleOpponent,
  type DailyMissionKind,
  type DaycareEgg,
  type DragCarryState,
  type EggTier,
  type EnclosureInfo,
  type FarmCollectible,
  type FarmCollectibleKind,
  type FarmPokemon,
  type FarmSaveData,
  type FenceId,
  type FloatingRewardItem,
  type FurnitureColorId,
  type HelperRuntimeEntity,
  type HouseFloorId,
  type HouseToolMode,
  type HouseWallId,
  type LureId,
  type MachineId,
  type MedicineId,
  type MissionDef,
  type OfflineReport,
  type OrderRequirement,
  type PetRequestKind,
  type PlacedInteriorItem,
  type PlacedObject,
  type PokemonPoop,
  type TerrainId,
  type ViewZone,
  type WildPokemonEntity,
} from './types';
export type { BattleOpponent } from './types';
import {
  choosePersonalityIdleBehavior,
  generateRichPokemonDialogue,
} from './pokemonDialogue';
import {
  createMysteryEgg,
  DAILY_BONUS_MAP,
  evaluateWelcomeDishAttraction,
  generateExpeditionChoice,
  generateMigrationEvent,
  generateMischievousPest,
  generateRescueChain,
  generateShakingPropEvent,
  generateStowawayEncounter,
  generateTravelingMerchant,
  getTodayDateStr,
  pickDailyBonusForDate,
  rollDailyGachaponPokemon,
  type DailyGachaponResult,
} from './worldEvents';
import type { WeatherKind } from '../sanctuary/types';
import {
  renderFarmWorld,
  renderHouseInterior,
  renderWildZone,
  WILD_COLS,
  WILD_H,
  WILD_ROWS,
  WILD_W,
} from './worldRenderer';

export interface CatchAttemptResult {
  wildUid: string;
  dex: number;
  ballId: BallId;
  caught: boolean;
  fled: boolean;
  isShiny: boolean;
  shakes: 1 | 2 | 3;
  chancePct: number;
  message: string;
}

export interface EvolutionRequirementCheck {
  hasNextStage: boolean;
  nextDex: number | null;
  canEvolve: boolean;
  requiredPoints: number;
  currentPoints: number;
  requiredHours: number;
  currentHours: number;
  requiredBond: number;
  requiredCompat: number;
  requiredCoins: number;
  missing: string[];
}

export interface AlertCounts {
  pokemonAlerts: number;
  missionAlerts: number;
  farmAlerts: number;
  orderAlerts: number;
  albumAlerts: number;
}

export interface BuildingTrigger {
  id: number;
  kind: 'building' | 'visitor' | 'legendary' | 'huerta';
  targetId: string;
}

export type WorldEventModalKind =
  | 'gachapon'
  | 'merchant'
  | 'welcome_dish'
  | 'rescue_raffle'
  | 'pest'
  | 'stowaway'
  | 'migration_leader'
  | 'rescue_chain'
  | 'expedition_choice'
  | 'music_stage';

export interface WorldEventTrigger {
  id: number;
  kind: WorldEventModalKind;
  targetId?: string;
}

export interface MysteryVendingResult {
  title: string;
  subtitle: string;
  rarity: 'gracioso' | 'bueno' | 'raro' | 'tesoro';
  iconKind: 'coins' | 'material' | 'food' | 'ball' | 'medicine' | 'clothing' | 'xp';
  iconId?: string;
  qty: number;
}

export const BATTLE_DAILY_LIMIT = 3;
export const BATTLE_OPPONENT_ROTATION_MS = 8 * 60 * 60 * 1000; // 8 real hours!

export interface BattleWinFactor {
  label: string;
  delta: number;
  detail: string;
}

export interface BattleWinAnalysis {
  winChance: number; // 0.08..0.94
  winPercent: number; // 8..94
  factors: BattleWinFactor[];
}

export interface BattleOutcome {
  won: boolean;
  reason: 'victory' | 'minigame_failed' | 'outmatched';
  winPercent: number;
  lostPetName?: string;
  rewardCoins?: number;
  rewardXp?: number;
}

export function calculateBattleWinChance(
  pet: FarmPokemon,
  opponent: BattleOpponent
): BattleWinAnalysis {
  const sp = POKEDEX_MAP.get(pet.dex);
  const oppSp = POKEDEX_MAP.get(opponent.dex);
  const myTypes = sp?.types || ['normal'];
  const oppTypes = oppSp?.types || ['normal'];

  const factors: BattleWinFactor[] = [];
  let prob = 0.50;

  // 1. Type matchup (attack vs defense asymmetry using real 18-type matrix!)
  let bestOffense = 1;
  for (const t of myTypes) {
    const m = calcMultiplier(t, oppTypes);
    if (m > bestOffense) bestOffense = m;
  }
  let worstDefense = 1;
  for (const t of oppTypes) {
    const m = calcMultiplier(t, myTypes);
    if (m > worstDefense) worstDefense = m;
  }

  let typeDelta = 0;
  let typeDetail = 'Combate equilibrado en tipos';
  if (bestOffense >= 4) {
    typeDelta += 0.22;
    typeDetail = '¡Doble supereficaz (×4)!';
  } else if (bestOffense >= 2) {
    typeDelta += 0.14;
    typeDetail = 'Ventaja de tipo (×2)';
  }
  if (worstDefense >= 4) {
    typeDelta -= 0.24;
    typeDetail = '¡Debilidad doble (×4)!';
  } else if (worstDefense >= 2) {
    typeDelta -= 0.15;
    typeDetail = typeDelta > 0 ? 'Ambos son supereficaces' : 'Desventaja de tipo (×2)';
  } else if (bestOffense < 1 && worstDefense <= 1) {
    typeDelta -= 0.08;
    typeDetail = 'El rival resiste tus tipos';
  }
  prob += typeDelta;
  factors.push({
    label: 'Tipos',
    delta: Math.round(typeDelta * 100),
    detail: typeDetail,
  });

  // 2. Evolution Stage, Bond & Battle Experience
  const myStrength =
    (sp?.tier === 'legendary' ? 28 : sp?.tier === 'epic' ? 20 : sp?.tier === 'rare' ? 14 : 9) +
    (pet.evolutionStage - 1) * 8 +
    Math.min(12, Math.floor(pet.bond / 10)) +
    Math.min(10, (pet.battleWins || 0) * 2) +
    Math.min(8, Math.floor((pet.evolutionPoints || 0) / 80));
  const tierDelta = Math.max(-0.24, Math.min(0.22, (myStrength - opponent.powerRating) * 0.012));
  prob += tierDelta;
  factors.push({
    label: 'Fuerza y Rareza',
    delta: Math.round(tierDelta * 100),
    detail:
      tierDelta >= 0.04
        ? `Tu Pokémon es más fuerte (Fase ${pet.evolutionStage}, Vínculo ${Math.round(pet.bond)})`
        : tierDelta <= -0.04
        ? `Rival ${opponent.tier === 'legendary' ? 'Legendario' : opponent.tier === 'epic' ? 'Épico' : 'duro'} Nv.${opponent.level}`
        : `Fuerza parecida (Fase ${pet.evolutionStage} vs Nv.${opponent.level})`,
  });

  // 3. Energy / Tiredness
  let energyDelta = 0;
  let energyDetail = `Energía ${Math.round(pet.energy)}%`;
  if (pet.energy >= 80) {
    energyDelta = 0.08;
    energyDetail = 'Descansado y ágil';
  } else if (pet.energy < 30) {
    energyDelta = -0.18;
    energyDetail = '¡Muy cansado! (-18%)';
  } else if (pet.energy < 55) {
    energyDelta = -0.07;
    energyDetail = 'Algo fatigado';
  }
  prob += energyDelta;
  factors.push({
    label: 'Energía',
    delta: Math.round(energyDelta * 100),
    detail: energyDetail,
  });

  // 4. Happiness & Stress
  let moodDelta = 0;
  let moodDetail = `Ánimo ${Math.round(pet.happiness)}% · Estrés ${Math.round(pet.stress)}%`;
  if (pet.happiness >= 80 && pet.stress <= 25) {
    moodDelta = 0.09;
    moodDetail = 'Motivado y tranquilo (+9%)';
  } else if (pet.happiness < 40 || pet.stress >= 65) {
    moodDelta = -0.14;
    moodDetail = 'Triste o muy estresado (-14%)';
  } else if (pet.happiness < 60 || pet.stress >= 40) {
    moodDelta = -0.05;
    moodDetail = 'Nervioso o decaído';
  }
  prob += moodDelta;
  factors.push({
    label: 'Alegría y Estrés',
    delta: Math.round(moodDelta * 100),
    detail: moodDetail,
  });

  // 5. Hunger & Health
  let foodDelta = 0;
  let foodDetail = `Hambre ${Math.round(pet.hunger)}%`;
  if (pet.hunger >= 75) {
    foodDelta = 0.05;
    foodDetail = 'Bien alimentado (+5%)';
  } else if (pet.hunger < 30) {
    foodDelta = -0.14;
    foodDetail = '¡Hambriento y sin fuerzas! (-14%)';
  } else if (pet.hunger < 50) {
    foodDelta = -0.05;
    foodDetail = 'Con algo de hambre';
  }
  if (pet.health !== 'sano') {
    foodDelta -= 0.18;
    foodDetail = `Estado: ${pet.health} (-18%)`;
  }
  prob += foodDelta;
  factors.push({
    label: 'Alimentación',
    delta: Math.round(foodDelta * 100),
    detail: foodDetail,
  });

  // 6. Combat Boost food (Galleta de Fuerza / Elixir de Combate)
  const now = Date.now();
  if (pet.combatBoostUntilMs && pet.combatBoostUntilMs > now) {
    const boost = 0.12;
    prob += boost;
    factors.push({
      label: 'Potenciador Activo',
      delta: 12,
      detail: 'Galleta/Elixir de Combate (+12%)',
    });
  }

  const clamped = Math.max(0.08, Math.min(0.94, prob));
  return {
    winChance: clamped,
    winPercent: Math.round(clamped * 100),
    factors,
  };
}

export interface FarmEngineSnapshot {
  save: FarmSaveData;
  enclosures: EnclosureInfo[];
  helpers: HelperRuntimeEntity[];
  viewZone: ViewZone;
  activeTool: ActiveToolMode;
  houseTool: HouseToolMode;
  dragCarry: DragCarryState | null;
  selectedPetUid: string | null;
  selectedWildUid: string | null;
  wildPokemon: WildPokemonEntity[];
  wildCaptureCooldownMs: number;
  wildCanRerollToday: boolean;
  battleRemainingToday: number;
  daycareOpenTrigger: number;
  workshopOpenTrigger: number;
  storeOpenTrigger: number;
  battleArenaOpenTrigger: number;
  buildingTrigger: BuildingTrigger | null;
  worldEventTrigger: WorldEventTrigger | null;
  canSpinDailyGachapon: boolean;
  recentRewards: FloatingRewardItem[];
  offlineReport: OfflineReport | null;
  alerts: AlertCounts;
  toast: { id: number; text: string } | null;
  farmBuildActive: boolean;
  farmBuildPendingCost: number;
  farmBuildHasChanges: boolean;
  houseBuildActive: boolean;
  houseBuildPendingCost: number;
  houseBuildHasChanges: boolean;
}

// 3 defecations per real 24-hour day (1 every 8 real hours)
export const POOP_INTERVAL_MS = 8 * 60 * 60 * 1000;

// Care cooldowns (long enough to prevent coin spamming and keep care meaningful)
export const PET_COOLDOWN_MS = 6 * 60_000; // 6 real minutes
export const CLEAN_COOLDOWN_MS = 8 * 60_000; // 8 real minutes
export const PLAY_COOLDOWN_MS = 7 * 60_000; // 7 real minutes
export const FEED_COOLDOWN_MS = 25_000; // 25 seconds

// Real-time egg incubation: 2h to 16h (ticks offline too!) — higher prices & progressive level locks
export const EGG_CONFIG: Record<
  EggTier,
  { price: number; durationSec: number; label: string; minLevel: number; shinyOdds: number }
> = {
  normal: { price: 380, durationSec: 7_200, label: 'Huevo Común', minLevel: 3, shinyOdds: 0.008 },
  elemental: { price: 780, durationSec: 14_400, label: 'Huevo Elemental', minLevel: 5, shinyOdds: 0.012 },
  raro: { price: 1650, durationSec: 28_800, label: 'Huevo Misterioso', minLevel: 10, shinyOdds: 0.024 },
  legendario: { price: 3800, durationSec: 57_600, label: 'Huevo Legendario', minLevel: 20, shinyOdds: 0.042 },
};

export function formatDurationHMS(totalSec: number): string {
  const s = Math.max(0, Math.ceil(totalSec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const rem = s % 60;
  if (h > 0) {
    return `${h}h ${String(m).padStart(2, '0')}m ${String(rem).padStart(2, '0')}s`;
  }
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

export function formatDurationMMSS(totalSec: number): string {
  return formatDurationHMS(totalSec);
}

export function getEvolutionRequirements(p: FarmPokemon, coins: number): EvolutionRequirementCheck {
  const targets = getEvolutionTargets(p.dex);
  const currentPoints = Math.max(0, p.evolutionPoints || 0);
  if (targets.length === 0) {
    return {
      hasNextStage: false,
      nextDex: null,
      canEvolve: false,
      requiredPoints: 0,
      currentPoints,
      requiredHours: 0,
      currentHours: p.careHoursAccumulated,
      requiredBond: 100,
      requiredCompat: 85,
      requiredCoins: 0,
      missing: ['Fase evolutiva máxima alcanzada'],
    };
  }
  const nextDex = targets[0];
  const isSecond = p.evolutionStage >= 2;
  // Challenging care-based progression: requires real dedication (mimos, baños, juegos, comida favorita, expediciones y batallas)
  const requiredPoints = isSecond ? 680 : 320;
  const requiredHours = isSecond ? 168 : 72;
  const requiredBond = isSecond ? 95 : 85;
  const requiredCompat = isSecond ? 84 : 78;
  const requiredVitality = isSecond ? 90 : 85;
  const requiredCoins = isSecond ? 780 : 350;

  const missing: string[] = [];
  if (currentPoints < requiredPoints) {
    missing.push(
      `Puntos evolutivos: ${Math.floor(currentPoints)} / ${requiredPoints} (cuida, juega, da comida fav. y haz incursiones)`
    );
  }
  if (p.bond < requiredBond) {
    missing.push(`Vínculo: ${Math.round(p.bond)} / ${requiredBond}`);
  }
  if (p.compatibilityScore < requiredCompat) {
    missing.push(`Hábitat y convivencia: ${Math.round(p.compatibilityScore)}% / ${requiredCompat}%`);
  }
  if (p.health !== 'sano') {
    missing.push('Debe estar completamente sano');
  }
  if (p.vitality < requiredVitality) {
    missing.push(`Vitalidad mínima ${requiredVitality}% (actual ${Math.round(p.vitality)}%)`);
  }
  if (coins < requiredCoins) {
    missing.push(`Monedas: ${coins} / ${requiredCoins}`);
  }

  return {
    hasNextStage: true,
    nextDex,
    canEvolve: missing.length === 0,
    requiredPoints,
    currentPoints,
    requiredHours,
    currentHours: p.careHoursAccumulated,
    requiredBond,
    requiredCompat,
    requiredCoins,
    missing,
  };
}

const FIXED_BUILDINGS = [
  'daycare_house',
  'player_house',
  'general_store',
  'battle_arena',
  'pokeball_gachapon',
] as const;

function getObjectFootprint(propId: string): { w: number; h: number } {
  if (propId === 'daycare_house' || propId === 'player_house' || propId === 'general_store') {
    return { w: 3, h: 3 };
  }
  if (propId === 'battle_arena') {
    return { w: 3, h: 2 };
  }
  if (propId === 'pokeball_gachapon') {
    return { w: 2, h: 2 };
  }
  const def = PROP_MAP.get(propId);
  return { w: def?.widthTiles || 1, h: def?.heightTiles || 1 };
}

export class FarmEngine {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;

  save: FarmSaveData;
  enclosures: EnclosureInfo[] = [];
  helpers: HelperRuntimeEntity[] = [];
  viewZone: ViewZone = 'farm';
  activeTool: ActiveToolMode = { kind: 'interact' };
  houseTool: HouseToolMode = { kind: 'interact' };

  selectedPetUid: string | null = null;
  hoveredPetUid: string | null = null;
  hoveredTile: { col: number; row: number } | null = null;
  hoveredObjectUid: string | null = null;
  hoveredHouseTile: { col: number; row: number } | null = null;
  hoveredHouseItemUid: string | null = null;

  wildPokemon: WildPokemonEntity[] = [];
  selectedWildUid: string | null = null;
  hoveredWildUid: string | null = null;

  particles: FloatingParticle[] = [];
  floatingRewards: FloatingRewardItem[] = [];
  daycareOpenTrigger = 0;
  workshopOpenTrigger = 0;
  storeOpenTrigger = 0;
  battleArenaOpenTrigger = 0;
  buildingTrigger: BuildingTrigger | null = null;
  worldEventTrigger: WorldEventTrigger | null = null;
  offlineReport: OfflineReport | null = null;

  // Camera centered on the expanded Central Sector (1,1): cols 52..103, rows 36..71
  camX = (PLAYER_HOUSE_COORDS.col + 13.5) * TILE_PX;
  camY = (PLAYER_HOUSE_COORDS.row + 7.5) * TILE_PX;
  zoom = 0.94;
  targetCamX = (PLAYER_HOUSE_COORDS.col + 13.5) * TILE_PX;
  targetCamY = (PLAYER_HOUSE_COORDS.row + 7.5) * TILE_PX;
  targetZoom = 0.94;

  private rafId = 0;
  private lastTs = 0;
  private elapsedSec = 0;
  private uiAcc = 0;
  private saveAcc = 0;
  private coinAcc = 0;
  private sickAcc = 0;
  private compatAcc = 0;
  private requestAcc = 0;
  private chatterAcc = 0;
  private visitorAcc = 0;
  private helperAuraAcc = 0;
  private collectibleAcc = 0;
  private livingWorldAcc = 0;
  private poopCheckAcc = 0;

  // Indoor House Mascot wandering coordinates
  private houseMascotPos = {
    x: HOUSE_PX_W / 2,
    y: HOUSE_TILE_PX * 7.2,
    targetX: HOUSE_PX_W / 2,
    targetY: HOUSE_TILE_PX * 7.2,
    dirX: 1,
    timer: 2.5,
  };

  // Deferred-payment Build Drafts (nothing charged until player clicks "Listo"!)
  private farmBuildDraft: {
    terrain: TerrainId[];
    fences: (FenceId | null)[];
    objects: PlacedObject[];
    decorInventory: Record<string, number>;
    fenceInventory: Record<FenceId, number>;
    machinesBuilt: Record<MachineId, boolean>;
    builtCount: number;
    pendingCost: number;
    hasChanges: boolean;
    pendingXp: number;
    paidObjUids: Record<string, number>;
    paidFenceKeys: Record<number, number>;
    paidTerrainKeys: Record<number, number>;
  } | null = null;

  private houseBuildDraft: {
    floorId: HouseFloorId;
    wallId: HouseWallId;
    unlockedFloors: HouseFloorId[];
    unlockedWalls: HouseWallId[];
    items: PlacedInteriorItem[];
    interiorInventory: Record<string, number>;
    houseDecorPlacedCount: number;
    pendingCost: number;
    hasChanges: boolean;
    pendingXp: number;
    paidItemUids: Record<string, number>;
    paidFloors: Record<string, number>;
    paidWalls: Record<string, number>;
  } | null = null;

  private toastSeq = 0;
  private rewardSeq = 0;
  private triggerSeq = 0;
  private toast: { id: number; text: string } | null = null;
  private toastTimer = 0;
  private lastLevelGateToastLevel = 0;

  // Long-press drag-and-drop (lift & carry Pokémon, buildings, trees, fences!)
  dragCarry: DragCarryState | null = null;
  private longPressTimer: number | null = null;
  private longPressCandidate:
    | { kind: 'pet'; uid: string; worldX: number; worldY: number }
    | { kind: 'object'; uid: string; propId: string; origCol: number; origRow: number }
    | { kind: 'fence'; fenceId: FenceId; origCol: number; origRow: number }
    | null = null;

  // Pointer drag / paint / direct swipe-harvest / pinch state
  private isPointerDown = false;
  private isPainting = false;
  private isSwipingHarvest = false;
  private dragMoved = false;
  private startClientX = 0;
  private startClientY = 0;
  private startCamX = 0;
  private startCamY = 0;
  private lastPointerClientX = 0;
  private lastPointerClientY = 0;
  private activePointers = new Map<number, { clientX: number; clientY: number }>();
  private pinchStartDist = 0;
  private pinchStartZoom = 1;
  private lastPaintedKey = '';

  private listeners = new Set<(snap: FarmEngineSnapshot) => void>();

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
    this.save = loadFarmSave();
    this.recomputeEnclosures();
    this.ensurePokemonInsideEnclosures();
    this.refreshAllCompatibilities();
    this.syncHelpers();
    this.simulateOfflineProgress();
    this.tickRealTimePoops(Date.now());
    this.ensureDailyMissionsFresh();
    this.ensureDailyBonusFresh();
    if ((this.save.farmCollectibles?.length || 0) < 4) {
      const need = 4 - (this.save.farmCollectibles?.length || 0);
      for (let i = 0; i < need; i++) this.spawnFarmCollectible(false);
    }
    if (this.save.visitors.length === 0) {
      // Populate 2 friendly non-keepable visiting Pokémon in the plaza right away!
      for (let i = 0; i < 2; i++) {
        const vis = generateFarmVisitor('visiting_pokemon', this.save.level, this.save.activeLure, 0.018, i);
        void loadPokemonSprites(vis.dex, vis.isShiny);
        this.save.visitors.push(vis);
      }
    }
    this.rollWildZonePokemon(true);

    for (const p of this.save.pokemon) {
      void loadPokemonSprites(p.dex, p.isShiny);
    }
    for (const v of this.save.visitors) {
      void loadPokemonSprites(v.dex, v.isShiny);
    }
    void loadPokemonSprites(this.save.weeklyLegendary.dex, false);
    void loadPokemonSprites(this.save.playerProfile.avatarDex, this.save.playerProfile.avatarShiny);

    this.bindEvents();
    this.resize();
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('orientationchange', this.handleResize);
    document.addEventListener('fullscreenchange', this.handleResize);
    document.addEventListener('webkitfullscreenchange', this.handleResize);
    window.visualViewport?.addEventListener('resize', this.handleResize);
    this.rafId = requestAnimationFrame(this.loop);
  }

  // --- HELPER POKÉMON, DYNAMIC WEATHER, DAILY BONUS & ANCESTRAL TREE BUFF AGGREGATOR ---

  ensureDailyBonusFresh() {
    const today = getTodayDateStr();
    if (this.save.dailyBonusDate !== today || !this.save.dailyBonusId) {
      this.save.dailyBonusDate = today;
      this.save.dailyBonusId = pickDailyBonusForDate(today);
    }
  }

  getActiveDailyBonus() {
    this.ensureDailyBonusFresh();
    return DAILY_BONUS_MAP.get(this.save.dailyBonusId || 'bakery_double')!;
  }

  getBuffs() {
    const unlocked = HELPER_POKEMON.filter((h) => this.save.level >= h.minLevel);
    const tree = this.save.ancestralTreeLevel;
    const now = Date.now();
    const dailyBonus = this.save.dailyBonusId || 'bakery_double';

    let craftSpeed = 1 + (tree >= 3 ? 0.2 : 0);
    let cropSpeed = 1 + (tree >= 1 ? 0.15 : 0) + (tree >= 5 ? 0.25 : 0);
    let xpMult = 1 + (tree >= 3 ? 0.2 : 0) + (tree >= 5 ? 0.3 : 0);
    let coinMult = 1 + (tree >= 1 ? 0.1 : 0) + (tree >= 5 ? 0.3 : 0);
    let eggSpeed = 1 + this.save.incubatorSpeedLevel * 0.2;
    const shinyMult = (this.save.shinyCharmOwned ? 2.5 : 1) * (tree >= 4 ? 1.6 : 1);
    const decayMult = tree >= 2 ? 0.85 : 1;
    let hasHealthAura = false;
    let hasHappinessAura = false;

    for (const h of unlocked) {
      if (h.craftSpeedBonus) craftSpeed += h.craftSpeedBonus;
      if (h.cropSpeedBonus) cropSpeed += h.cropSpeedBonus;
      if (h.xpBonus) xpMult += h.xpBonus;
      if (h.coinBonus) coinMult += h.coinBonus;
      if (h.eggSpeedBonus) eggSpeed += h.eggSpeedBonus;
      if (h.healthAura) hasHealthAura = true;
      if (h.happinessAura) hasHappinessAura = true;
    }

    // Dynamic Weather gameplay effects!
    if (this.save.weather === 'lluvia') {
      cropSpeed *= 1.6;
    }
    if (this.save.weather === 'arcoiris' || (this.save.rainbowUntilMs && this.save.rainbowUntilMs > now)) {
      coinMult *= 2.0;
    }

    // Daily Rotating Session Bonus modifiers!
    if (dailyBonus === 'fire_surge') xpMult *= 1.35;
    if (dailyBonus === 'fast_eggs') eggSpeed *= 2.0;
    if (dailyBonus === 'craft_rush') craftSpeed *= 1.45;

    return {
      craftSpeed,
      cropSpeed,
      xpMult,
      coinMult,
      eggSpeed,
      shinyMult,
      decayMult,
      hasHealthAura,
      hasHappinessAura,
      unlockedHelpers: unlocked,
    };
  }

  private syncHelpers() {
    const unlocked = HELPER_POKEMON.filter((h) => this.save.level >= h.minLevel);
    const existing = new Map(this.helpers.map((h) => [h.id, h]));
    const next: HelperRuntimeEntity[] = [];

    unlocked.forEach((def, idx) => {
      const prev = existing.get(def.id);
      if (prev) {
        next.push(prev);
      } else {
        void loadPokemonSprites(def.dex, false);
        const startX = (PLAYER_HOUSE_COORDS.col + 8 + (idx % 4) * 3.5) * TILE_PX;
        const startY = (PLAYER_HOUSE_COORDS.row + 4.5 + Math.floor(idx / 4) * 2.5) * TILE_PX;
        next.push({
          id: def.id,
          dex: def.dex,
          name: def.name,
          role: def.role,
          minLevel: def.minLevel,
          x: startX,
          y: startY,
          targetX: startX,
          targetY: startY,
          dirX: 1,
          hopPhase: Math.random() * Math.PI * 2,
          speech: def.comicLines[0] || null,
          speechTimer: 5,
        });
      }
    });
    this.helpers = next;
  }

  // --- VISIBLE FLOATING +EXP & +COINS REWARD POPUPS ---

  private emitReward(xpRaw: number, coinsRaw: number, label?: string, worldX?: number, worldY?: number) {
    const buffs = this.getBuffs();
    const xp = xpRaw > 0 ? Math.max(1, Math.round(xpRaw * buffs.xpMult)) : 0;
    const coins = coinsRaw > 0 ? Math.max(1, Math.round(coinsRaw * buffs.coinMult)) : 0;

    if (coins > 0) this.save.coins += coins;
    if (xp > 0) this.gainXp(xp);

    if (xp > 0 || coins > 0 || label) {
      this.rewardSeq += 1;
      this.floatingRewards.push({
        id: this.rewardSeq,
        xp,
        coins,
        label,
        worldX,
        worldY,
        ageSec: 0,
      });
      if (this.floatingRewards.length > 10) {
        this.floatingRewards.shift();
      }
    }
  }

  // --- REAL-TIME OFFLINE PROGRESSION ---

  private simulateOfflineProgress() {
    if (!this.save.starterChosen || !this.save.lastSavedAt) return;
    const now = Date.now();
    const elapsedRealSec = Math.max(0, (now - this.save.lastSavedAt) / 1000);
    if (elapsedRealSec < 60) return;

    const buffs = this.getBuffs();
    const elapsedHours = elapsedRealSec / 3600;
    const report: OfflineReport = {
      elapsedSec: elapsedRealSec,
      eggsReadyCount: 0,
      cropsReadyCount: 0,
      machinesReadyCount: 0,
      materialsReadyCount: 0,
      sickenedNames: [],
      weakenedNames: [],
      departedNames: [],
    };

    for (const egg of this.save.eggs) {
      if (egg.ready) continue;
      egg.elapsedSec = Math.min(egg.durationSec, egg.elapsedSec + elapsedRealSec * buffs.eggSpeed);
      if (egg.elapsedSec >= egg.durationSec) {
        egg.ready = true;
        report.eggsReadyCount += 1;
      }
    }

    for (const plot of this.save.cropPlots) {
      if (!plot.unlocked || !plot.cropId || plot.ready) continue;
      plot.elapsedSec = Math.min(plot.durationSec, plot.elapsedSec + elapsedRealSec * buffs.cropSpeed);
      if (plot.elapsedSec >= plot.durationSec) {
        plot.ready = true;
        report.cropsReadyCount += 1;
      }
    }

    for (const mId of Object.keys(this.save.machines) as MachineId[]) {
      const m = this.save.machines[mId];
      if (!m?.built) continue;
      let remSec = elapsedRealSec * buffs.craftSpeed;
      for (const job of m.jobs) {
        if (job.ready) continue;
        if (remSec <= 0) break;
        const needed = job.durationSec - job.elapsedSec;
        if (remSec >= needed) {
          job.elapsedSec = job.durationSec;
          job.ready = true;
          remSec -= needed;
          report.machinesReadyCount += 1;
        } else {
          job.elapsedSec += remSec;
          remSec = 0;
        }
      }
    }

    const survivors: FarmPokemon[] = [];
    for (const p of this.save.pokemon) {
      const pMeta = PERSONALITIES[p.personality];
      p.ageDays = Math.max(1, Math.floor((now - p.bornAtMs) / (24 * 3600 * 1000)) + 1);

      if (p.health === 'sano' && p.hunger >= 25 && p.compatibilityScore >= 45 && p.dropReadyQty < 3) {
        const usableSec = Math.min(elapsedRealSec, 3 * POKEMON_DROP_INTERVAL_SEC);
        const totalProd = p.dropProgressSec + usableSec * pMeta.productionRate;
        const gained = Math.min(3 - p.dropReadyQty, Math.floor(totalProd / POKEMON_DROP_INTERVAL_SEC));
        if (gained > 0) {
          p.dropReadyQty += gained;
          p.dropProgressSec = totalProd % POKEMON_DROP_INTERVAL_SEC;
          report.materialsReadyCount += gained;
        } else {
          p.dropProgressSec = totalProd;
        }
      }

      if (p.health === 'sano' && p.hunger >= 45 && p.hygiene >= 45 && p.happiness >= 55 && p.compatibilityScore >= 65) {
        p.careHoursAccumulated += Math.min(elapsedHours, 6);
        p.evolutionPoints = (p.evolutionPoints || 0) + Math.min(elapsedHours, 4) * 12;
      }

      const hungerLoss = elapsedHours * 1.75 * pMeta.hungerRate * buffs.decayMult;
      const hygieneLoss = elapsedHours * 4.1 * pMeta.hygieneRate * buffs.decayMult;
      const prevHunger = p.hunger;
      const prevHygiene = p.hygiene;
      p.hunger = Math.max(0, p.hunger - hungerLoss);
      p.hygiene = Math.max(0, p.hygiene - hygieneLoss);
      p.energy = Math.min(100, p.energy + elapsedHours * 10);

      const hoursUntilStarving = Math.max(0, (prevHunger - 14) / (1.75 * pMeta.hungerRate * buffs.decayMult));
      const hoursUntilDirty = Math.max(0, (prevHygiene - 14) / (4.1 * pMeta.hygieneRate * buffs.decayMult));
      const neglectHours = Math.max(0, elapsedHours - Math.min(hoursUntilStarving, hoursUntilDirty));

      if (p.compatibilityScore < 36) {
        p.stress = Math.min(100, p.stress + elapsedHours * 2.8 * pMeta.stressRate);
        p.happiness = Math.max(5, p.happiness - elapsedHours * 2.4);
      }
      if (neglectHours > 0) {
        p.happiness = Math.max(5, p.happiness - neglectHours * 2.6);
        p.stress = Math.min(100, p.stress + neglectHours * 2.1 * pMeta.stressRate);

        if (p.health === 'sano' && neglectHours >= 8) {
          p.health = p.compatibilityScore < 36 ? 'estresado' : p.hygiene < 15 ? 'resfriado' : 'fatigado';
          report.sickenedNames.push(p.nickname);
        }

        const vitDrain = neglectHours * (p.compatibilityScore < 36 ? 1.5 : 0.85);
        p.vitality = Math.max(0, p.vitality - vitDrain);
        if (p.vitality > 0 && p.vitality < 35) {
          p.health = 'debilitado';
          p.speechText = '¡Me debilito! ¡Cuídame!';
          p.speechTimer = 18;
          report.weakenedNames.push(p.nickname);
        }
      }

      if (p.vitality <= 0) {
        report.departedNames.push(p.nickname);
        this.save.lostPokemonNames.push(p.nickname);
      } else {
        survivors.push(p);
      }
    }

    this.save.pokemon = survivors;
    this.save.lastSavedAt = now;
    this.persist();

    if (elapsedRealSec >= 300 || report.departedNames.length > 0) {
      this.offlineReport = report;
    }
  }

  dismissOfflineReport() {
    this.offlineReport = null;
    this.emit();
  }

  markTutorialSeen() {
    this.save.tutorialSeen = true;
    this.save.tutorialStep = 99;
    this.persist();
    this.emit();
  }

  setTutorialStep(step: number) {
    this.save.tutorialStep = step;
    if (step >= 6) {
      this.save.tutorialSeen = true;
    }
    this.persist();
    this.emit();
  }

  restartTutorial() {
    this.save.pendingLevelUnlock = 1;
    this.viewZone = 'farm';
    this.activeTool = { kind: 'interact' };
    this.persist();
    this.emit();
  }

  dismissLevelUnlockBot() {
    const cur = this.save.pendingLevelUnlock;
    if (cur !== null && !this.save.seenUnlockLevels.includes(cur)) {
      this.save.seenUnlockLevels.push(cur);
    }
    this.save.pendingLevelUnlock = null;
    sanctuaryAudio.tap();
    this.persist();
    this.emit();
  }

  clearBuildingTrigger() {
    this.buildingTrigger = null;
    this.emit();
  }

  openBuildingPanel(kind: BuildingTrigger['kind'], targetId: string) {
    this.triggerSeq += 1;
    this.buildingTrigger = { id: this.triggerSeq, kind, targetId };
    sanctuaryAudio.tap();
    this.emit();
  }

  openWorldEvent(kind: WorldEventModalKind, targetId?: string) {
    this.triggerSeq += 1;
    this.worldEventTrigger = { id: this.triggerSeq, kind, targetId };
    sanctuaryAudio.tap();
    this.emit();
  }

  clearWorldEvent() {
    this.worldEventTrigger = null;
    this.emit();
  }

  // --- PLAYER PROFILE (TOP-LEFT AVATAR) ---

  updatePlayerProfile(name: string, avatarDex: number, avatarShiny: boolean) {
    const clean = name.trim().slice(0, 18) || 'Cuidador';
    this.save.playerProfile = { name: clean, avatarDex, avatarShiny };
    void loadPokemonSprites(avatarDex, avatarShiny);
    sanctuaryAudio.tap();
    this.notify(`¡Perfil actualizado! Ahora te representa ${POKEDEX_MAP.get(avatarDex)?.name || 'tu Pokémon'}.`);
    this.persist();
    this.emit();
  }

  // --- INVENTORY REQUIREMENT CHECKER FOR ORDERS / TRUCK / VISITORS / LEGENDARY ---

  getRequirementStock(req: OrderRequirement): number {
    if (req.kind === 'material') return this.save.materialInventory[req.itemId] || 0;
    if (req.kind === 'food') return this.save.foodInventory[req.itemId] || 0;
    if (req.kind === 'ball') return this.save.ballInventory[req.itemId as BallId] || 0;
    if (req.kind === 'medicine') return this.save.medicineInventory[req.itemId as MedicineId] || 0;
    if (req.kind === 'accessory') return this.save.accessoryInventory[req.itemId] || 0;
    return 0;
  }

  hasRequirements(reqs: OrderRequirement[]): boolean {
    return reqs.every((r) => this.getRequirementStock(r) >= r.qty);
  }

  private consumeRequirements(reqs: OrderRequirement[]) {
    for (const r of reqs) {
      if (r.kind === 'material') {
        this.save.materialInventory[r.itemId] = Math.max(0, (this.save.materialInventory[r.itemId] || 0) - r.qty);
      } else if (r.kind === 'food') {
        this.save.foodInventory[r.itemId] = Math.max(0, (this.save.foodInventory[r.itemId] || 0) - r.qty);
      } else if (r.kind === 'ball') {
        const b = r.itemId as BallId;
        this.save.ballInventory[b] = Math.max(0, (this.save.ballInventory[b] || 0) - r.qty);
      } else if (r.kind === 'medicine') {
        const m = r.itemId as MedicineId;
        this.save.medicineInventory[m] = Math.max(0, (this.save.medicineInventory[m] || 0) - r.qty);
      } else if (r.kind === 'accessory') {
        this.save.accessoryInventory[r.itemId] = Math.max(0, (this.save.accessoryInventory[r.itemId] || 0) - r.qty);
      }
    }
  }

  // --- DAILY DATE, BUSY STATUS & ALBUM MOMENTS ---

  getTodayDateKey(): string {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  canRerollWildToday(): boolean {
    return this.save.wildLastRerollDate !== this.getTodayDateKey();
  }

  isPetBusy(uid: string): boolean {
    const p = this.save.pokemon.find((x) => x.uid === uid);
    if (p?.expedition) return true;
    if (this.save.socialNursery?.petUids.includes(uid)) return true;
    if (
      this.save.hotelBreeding &&
      (this.save.hotelBreeding.parentAUid === uid || this.save.hotelBreeding.parentBUid === uid)
    ) {
      return true;
    }
    return false;
  }

  private recordAlbumMoment(
    dex: number,
    isShiny: boolean,
    kind: AlbumMoment['kind'],
    title: string,
    note: string
  ) {
    if (!this.save.discoveredDexes.includes(dex)) {
      this.save.discoveredDexes.push(dex);
    }
    if (isShiny && !this.save.discoveredShinyDexes.includes(dex)) {
      this.save.discoveredShinyDexes.push(dex);
    }
    this.save.albumMoments.unshift({
      id: `mom_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      dex,
      isShiny,
      kind,
      title,
      note,
      timestampMs: Date.now(),
    });
    if (this.save.albumMoments.length > 80) {
      this.save.albumMoments.pop();
    }
  }

  // --- ALERT SYSTEM FOR BOTTOM MENU & IN-WORLD BADGES ---

  getAlertCounts(): AlertCounts {
    const now = Date.now();
    let pokemonAlerts = 0;
    for (const p of this.save.pokemon) {
      if (p.expedition) {
        if (now >= p.expedition.endsAtMs) pokemonAlerts += 1;
        continue;
      }
      if (this.isPetBusy(p.uid)) continue;
      if (p.health !== 'sano' || p.vitality < 55 || p.hunger < 25 || p.hygiene < 25 || p.compatibilityScore < 45) {
        pokemonAlerts += 1;
      } else if (p.activeRequest) {
        pokemonAlerts += 1;
      }
    }
    pokemonAlerts += this.save.eggs.filter((e) => e.ready).length;

    const missionAlerts = this.getClaimableMissionCount() + this.getClaimableDailyMissionCount();
    const albumAlerts = this.getAlbumGrantStatus().totalCount;

    let farmAlerts = 0;
    farmAlerts += this.save.cropPlots.filter((pl) => pl.unlocked && pl.ready).length;
    for (const mId of Object.keys(this.save.machines) as MachineId[]) {
      const m = this.save.machines[mId];
      if (!m) continue;
      if (m.built) {
        farmAlerts += m.jobs.filter((j) => j.ready).length;
      }
    }
    farmAlerts += this.save.pokemon.filter((p) => !this.isPetBusy(p.uid) && p.dropReadyQty > 0).length;
    farmAlerts += this.save.farmCollectibles?.length || 0;
    if (this.save.hotelBreeding && now >= this.save.hotelBreeding.endsAtMs) farmAlerts += 1;
    if (this.save.socialNursery && now >= this.save.socialNursery.endsAtMs) farmAlerts += 1;

    let orderAlerts = missionAlerts;
    if (this.save.level >= FEATURE_UNLOCK_LEVELS.orders) {
      orderAlerts += this.save.orderBoard.filter((o) => this.hasRequirements(o.requirements)).length;
    }
    if (
      this.save.level >= FEATURE_UNLOCK_LEVELS.truck &&
      this.save.deliveryTruck.status === 'parked'
    ) {
      orderAlerts += this.save.deliveryTruck.crates.filter(
        (c) => !c.filled && this.hasRequirements([c.requirement])
      ).length;
    }
    orderAlerts += this.save.visitors.filter((v) => this.hasRequirements([v.requirement])).length;
    if (
      this.save.level >= FEATURE_UNLOCK_LEVELS.legendary &&
      this.save.objects.some((o) => o.propId === 'ancestral_tree') &&
      !this.save.weeklyLegendary.claimed &&
      this.save.coins >= this.save.weeklyLegendary.coinCost &&
      this.hasRequirements(this.save.weeklyLegendary.requirements)
    ) {
      orderAlerts += 1;
    }

    return { pokemonAlerts, missionAlerts, farmAlerts, orderAlerts, albumAlerts };
  }

  getWildCaptureRemainingMs(): number {
    if (!this.save.lastWildCaptureAt) return 0;
    return Math.max(0, WILD_CAPTURE_COOLDOWN_MS - (Date.now() - this.save.lastWildCaptureAt));
  }

  subscribe(cb: (snap: FarmEngineSnapshot) => void): () => void {
    this.listeners.add(cb);
    cb(this.getSnapshot());
    return () => this.listeners.delete(cb);
  }

  getSnapshot(): FarmEngineSnapshot {
    const machinesCopy = {} as Record<MachineId, FarmSaveData['machines'][MachineId]>;
    (Object.keys(this.save.machines) as MachineId[]).forEach((k) => {
      machinesCopy[k] = { ...this.save.machines[k], jobs: [...this.save.machines[k].jobs] };
    });

    return {
      save: {
        ...this.save,
        playerProfile: { ...this.save.playerProfile },
        sectors: [...this.save.sectors],
        pokemon: [...this.save.pokemon],
        lostPokemonNames: [...this.save.lostPokemonNames],
        eggs: [...this.save.eggs],
        cropPlots: this.save.cropPlots.map((p) => ({ ...p })),
        machines: machinesCopy,
        orderBoard: [...this.save.orderBoard],
        deliveryTruck: {
          ...this.save.deliveryTruck,
          crates: this.save.deliveryTruck.crates.map((c) => ({ ...c })),
        },
        visitors: [...this.save.visitors],
        weeklyLegendary: { ...this.save.weeklyLegendary },
        photoAlbum: [...this.save.photoAlbum],
        albumMoments: [...this.save.albumMoments],
        discoveredDexes: [...this.save.discoveredDexes],
        discoveredShinyDexes: [...this.save.discoveredShinyDexes],
        claimedAlbumSpeciesDexes: [...(this.save.claimedAlbumSpeciesDexes || [])],
        claimedAlbumShinyDexes: [...(this.save.claimedAlbumShinyDexes || [])],
        claimedBondMilestones: [...(this.save.claimedBondMilestones || [])],
        farmCollectibles: (this.save.farmCollectibles || []).map((c) => ({ ...c })),
        resourceNodes: (this.save.resourceNodes || []).map((n) => ({ ...n })),
        poops: (this.save.poops || []).map((p) => ({ ...p })),
        lastPoopTickAtMs: this.save.lastPoopTickAtMs,
        dailyMissionsDate: this.save.dailyMissionsDate,
        dailyMissions: (this.save.dailyMissions || []).map((d) => ({ ...d })),
        socialNursery: this.save.socialNursery
          ? { ...this.save.socialNursery, petUids: [...this.save.socialNursery.petUids] }
          : null,
        hotelBreeding: this.save.hotelBreeding ? { ...this.save.hotelBreeding } : null,
        petFriendships: { ...this.save.petFriendships },
        facilityCooldowns: { ...this.save.facilityCooldowns },
        materialInventory: { ...this.save.materialInventory },
        accessoryInventory: { ...this.save.accessoryInventory },
        clothingInventory: { ...this.save.clothingInventory },
        pendingLevelUnlock: this.save.pendingLevelUnlock,
        seenUnlockLevels: [...this.save.seenUnlockLevels],
        objects: [...this.save.objects],
        house: {
          ...this.save.house,
          items: [...this.save.house.items],
          unlockedFloors: [...this.save.house.unlockedFloors],
          unlockedWalls: [...this.save.house.unlockedWalls],
        },
        interiorInventory: { ...this.save.interiorInventory },
        foodInventory: { ...this.save.foodInventory },
        ballInventory: { ...this.save.ballInventory },
        medicineInventory: { ...this.save.medicineInventory },
        decorInventory: { ...this.save.decorInventory },
        fenceInventory: { ...this.save.fenceInventory },
        claimedMissionIds: [...this.save.claimedMissionIds],
        seenFeatureAlerts: [...this.save.seenFeatureAlerts],
        travelingMerchant: this.save.travelingMerchant
          ? {
              ...this.save.travelingMerchant,
              offers: this.save.travelingMerchant.offers.map((o) => ({ ...o })),
            }
          : null,
        mischievousPest: this.save.mischievousPest ? { ...this.save.mischievousPest } : null,
        welcomeDish: this.save.welcomeDish ? { ...this.save.welcomeDish } : undefined,
        discoveredSecretRecipes: [...(this.save.discoveredSecretRecipes || [])],
        stowawayEncounter: this.save.stowawayEncounter ? { ...this.save.stowawayEncounter } : null,
        shakingProp: this.save.shakingProp ? { ...this.save.shakingProp } : null,
        migrationEvent: this.save.migrationEvent
          ? {
              ...this.save.migrationEvent,
              members: this.save.migrationEvent.members.map((m) => ({ ...m })),
            }
          : null,
        rescueChain: this.save.rescueChain ? { ...this.save.rescueChain } : null,
        pendingExpeditionChoice: this.save.pendingExpeditionChoice
          ? { ...this.save.pendingExpeditionChoice }
          : null,
        stats: { ...this.save.stats },
      },
      enclosures: [...this.enclosures],
      helpers: [...this.helpers],
      viewZone: this.viewZone,
      activeTool: { ...this.activeTool },
      houseTool: { ...this.houseTool },
      dragCarry: this.dragCarry ? { ...this.dragCarry } : null,
      selectedPetUid: this.selectedPetUid,
      selectedWildUid: this.selectedWildUid,
      wildPokemon: [...this.wildPokemon],
      wildCaptureCooldownMs: this.getWildCaptureRemainingMs(),
      wildCanRerollToday: this.canRerollWildToday(),
      battleRemainingToday: this.getBattleRemainingToday(),
      daycareOpenTrigger: this.daycareOpenTrigger,
      workshopOpenTrigger: this.workshopOpenTrigger,
      storeOpenTrigger: this.storeOpenTrigger,
      battleArenaOpenTrigger: this.battleArenaOpenTrigger,
      buildingTrigger: this.buildingTrigger,
      worldEventTrigger: this.worldEventTrigger,
      canSpinDailyGachapon: this.canSpinDailyPokeballGachapon(),
      recentRewards: this.floatingRewards.map((r) => ({ ...r })),
      offlineReport: this.offlineReport,
      alerts: this.getAlertCounts(),
      toast: this.toast,
      farmBuildActive: Boolean(this.farmBuildDraft),
      farmBuildPendingCost: this.farmBuildDraft?.pendingCost || 0,
      farmBuildHasChanges: Boolean(this.farmBuildDraft?.hasChanges),
      houseBuildActive: Boolean(this.houseBuildDraft),
      houseBuildPendingCost: this.houseBuildDraft?.pendingCost || 0,
      houseBuildHasChanges: Boolean(this.houseBuildDraft?.hasChanges),
    };
  }

  private emit() {
    const snap = this.getSnapshot();
    this.listeners.forEach((fn) => fn(snap));
  }

  notify(text: string) {
    this.toastSeq += 1;
    this.toast = { id: this.toastSeq, text };
    this.toastTimer = 4.6;
    this.emit();
  }

  private persist() {
    // Never overwrite saved game with unpaid draft changes from Build/House Mode!
    if (this.farmBuildDraft || this.houseBuildDraft) return;
    saveFarmData(this.save);
  }

  private gainXp(amount: number) {
    if (this.save.level >= MAX_LEVEL) {
      this.save.xp = 0;
      return;
    }
    this.save.xp += amount;
    this.tryAdvanceLevels(true);
  }

  private tryAdvanceLevels(notifyIfGated = false) {
    if (this.save.level >= MAX_LEVEL) {
      this.save.xp = 0;
      return;
    }
    let needed = xpNeededForLevel(this.save.level);
    while (this.save.xp >= needed && this.save.level < MAX_LEVEL) {
      const missingFacilities = getMissingFacilitiesForLevel(this.save, this.save.level);
      if (missingFacilities.length > 0) {
        if (notifyIfGated && this.lastLevelGateToastLevel !== this.save.level) {
          this.lastLevelGateToastLevel = this.save.level;
          const names = missingFacilities
            .slice(0, 3)
            .map((f) => f.name)
            .join(', ');
          const extraCount =
            missingFacilities.length > 3 ? ` (+${missingFacilities.length - 3} más)` : '';
          this.notify(
            `🔒 ¡XP completa para Nv.${this.save.level + 1}! Construye primero: ${names}${extraCount}.`
          );
        }
        break;
      }

      this.lastLevelGateToastLevel = 0;
      this.save.xp -= needed;
      this.save.level += 1;
      const bonus = 120 + this.save.level * 35;
      this.save.coins += bonus;
      sanctuaryAudio.upgrade();
      this.syncHelpers();

      // Auto-construct La Guardería when reaching Nv.3 if not already on map
      if (
        this.save.level >= FEATURE_UNLOCK_LEVELS.daycare &&
        !this.save.objects.some((o) => o.propId === 'daycare_house')
      ) {
        this.save.objects.push({
          uid: `daycare_auto_${Date.now()}`,
          propId: 'daycare_house',
          col: DAYCARE_COORDS.col,
          row: DAYCARE_COORDS.row,
        });
      }

      // Prepare Huerta soil tiles visually once reaching Nv.6
      if (this.save.level === FEATURE_UNLOCK_LEVELS.crop_plots) {
        for (let r = FARM_PLOT_ORIGIN.row; r < FARM_PLOT_ORIGIN.row + FARM_PLOT_ROWS; r++) {
          for (let c = FARM_PLOT_ORIGIN.col; c < FARM_PLOT_ORIGIN.col + FARM_PLOT_COLS; c++) {
            this.save.terrain[tileIndex(c, r)] = 'farmland';
          }
        }
      }

      // Trigger Interactive Level-Up Guide Bot if this level has a milestone!
      const milestone = getMilestoneForLevel(this.save.level);
      if (milestone && !this.save.seenUnlockLevels.includes(this.save.level)) {
        this.save.pendingLevelUnlock = this.save.level;
      }

      const newHelper = HELPER_POKEMON.find((h) => h.minLevel === this.save.level);
      const newMachine = MACHINES.find((m) => m.minLevel === this.save.level);
      const extra = milestone
        ? ` · ${milestone.title}`
        : newHelper
        ? ` · ¡${newHelper.name} llegó como Ayudante!`
        : newMachine
        ? ` · ¡Desbloqueaste ${newMachine.name}!`
        : '';
      this.notify(`¡Nivel ${this.save.level} / ${MAX_LEVEL}! (+${bonus} monedas${extra})`);
      needed = xpNeededForLevel(this.save.level);
    }
    if (this.save.level >= MAX_LEVEL) {
      this.save.xp = 0;
    }
  }

  private spawnBurst(x: number, y: number, text: string, color: string, count = 4) {
    for (let i = 0; i < count; i++) {
      this.particles.push({
        x: x + (Math.random() - 0.5) * 26,
        y: y - 22 + (Math.random() - 0.5) * 14,
        vx: (Math.random() - 0.5) * 26,
        vy: -28 - Math.random() * 22,
        life: 1.05 + Math.random() * 0.4,
        maxLife: 1.4,
        text,
        color,
        size: 14,
      });
    }
  }

  recomputeEnclosures() {
    this.enclosures = detectEnclosures(this.save);
    this.refreshAllCompatibilities();
  }

  isHouseMascot(uid: string): boolean {
    return Boolean(this.save.house?.mascotPetUid && this.save.house.mascotPetUid === uid);
  }

  setHouseMascot(petUid: string | null): boolean {
    if (!petUid) {
      if (!this.save.house.mascotPetUid) return true;
      const oldUid = this.save.house.mascotPetUid;
      this.save.house.mascotPetUid = null;
      const oldPet = this.save.pokemon.find((p) => p.uid === oldUid);
      this.ensurePokemonInsideEnclosures();
      this.refreshAllCompatibilities();
      sanctuaryAudio.tap();
      this.notify(
        oldPet
          ? `🌿 ${oldPet.nickname} volvió a los recintos de tu granja.`
          : '🌿 Tu casa ya no tiene mascota asignada.'
      );
      this.persist();
      this.emit();
      return true;
    }

    const pet = this.save.pokemon.find((p) => p.uid === petUid);
    if (!pet) return false;
    if (this.isPetBusy(pet.uid)) {
      this.notify(`${pet.nickname} está ocupado en expedición, hotel o guardería.`);
      return false;
    }
    this.save.house.mascotPetUid = pet.uid;
    pet.compatibilityScore = 100;
    pet.stress = Math.max(0, pet.stress - 15);
    pet.speechText = '¡Qué casita tan acogedora! 🏠♥';
    pet.speechTimer = 8;
    this.houseMascotPos = {
      x: HOUSE_PX_W / 2,
      y: HOUSE_TILE_PX * 7.2,
      targetX: HOUSE_PX_W / 2 + 40,
      targetY: HOUSE_TILE_PX * 7.4,
      dirX: 1,
      timer: 2.5,
    };
    this.refreshAllCompatibilities();
    sanctuaryAudio.upgrade();
    this.notify(
      `🏠 ¡${pet.nickname} ahora vive dentro de Mi Casa! Aquí su hábitat es siempre 100% ideal y nunca saldrá fuera.`
    );
    this.persist();
    this.emit();
    return true;
  }

  private tickRealTimePoops(nowMs: number) {
    if (!this.save.poops) this.save.poops = [];
    if (!this.save.lastPoopTickAtMs) {
      this.save.lastPoopTickAtMs = nowMs;
      return;
    }
    if (this.save.pokemon.length === 0) {
      this.save.lastPoopTickAtMs = nowMs;
      return;
    }
    const elapsed = nowMs - this.save.lastPoopTickAtMs;
    if (elapsed < POOP_INTERVAL_MS) return;

    const intervals = Math.floor(elapsed / POOP_INTERVAL_MS);
    this.save.lastPoopTickAtMs += intervals * POOP_INTERVAL_MS;
    const toSpawn = Math.min(6, intervals);
    const eligible = this.save.pokemon.filter((p) => !this.isPetBusy(p.uid));
    if (eligible.length === 0) return;

    let spawned = 0;
    for (let i = 0; i < toSpawn; i++) {
      if (this.save.poops.length >= 12) break;
      const pet = eligible[Math.floor(Math.random() * eligible.length)];
      const inHouse = this.isHouseMascot(pet.uid);
      const jx = (Math.random() - 0.5) * 34;
      const jy = (Math.random() - 0.5) * 26;
      const px = inHouse
        ? Math.max(HOUSE_TILE_PX * 1.8, Math.min(HOUSE_PX_W - HOUSE_TILE_PX * 1.8, this.houseMascotPos.x + jx))
        : Math.max(TILE_PX * 2, Math.min(WORLD_PX_W - TILE_PX * 2, pet.x + jx));
      const py = inHouse
        ? Math.max(HOUSE_TILE_PX * 4.5, Math.min(HOUSE_PX_H - HOUSE_TILE_PX * 1.6, this.houseMascotPos.y + jy))
        : Math.max(TILE_PX * 2, Math.min(WORLD_PX_H - TILE_PX * 2, pet.y + jy));

      this.save.poops.push({
        uid: `poop_${nowMs}_${i}_${Math.random().toString(36).slice(2, 6)}`,
        petUid: pet.uid,
        location: inHouse ? 'house' : 'farm',
        x: px,
        y: py,
        createdAtMs: nowMs,
      });
      spawned += 1;
    }
    if (spawned > 0) {
      if (this.save.poops.length > 5) {
        this.notify(
          `💩 ¡Hay ${this.save.poops.length} cacas acumuladas! Recógelas tocándolas para evitar que tus Pokémon enfermen (+3 EXP c/u).`
        );
      }
      this.persist();
      this.emit();
    }
  }

  cleanPoop(uid: string): boolean {
    if (!this.save.poops) return false;
    const idx = this.save.poops.findIndex((p) => p.uid === uid);
    if (idx === -1) return false;
    const poop = this.save.poops[idx];
    this.save.poops.splice(idx, 1);
    this.incrementDailyMission('clean', 1);
    this.spawnBurst(poop.x, poop.y, '✦', '#4ade80', 6);
    this.emitReward(3, 0, 'Limpieza', poop.location === 'farm' ? poop.x : undefined, poop.location === 'farm' ? poop.y : undefined);
    sanctuaryAudio.harvest();
    this.notify('🧹 ¡Caca recogida! +3 EXP');
    this.persist();
    this.emit();
    return true;
  }

  private refreshAllCompatibilities() {
    for (const pet of this.save.pokemon) {
      if (this.isHouseMascot(pet.uid)) {
        pet.compatibilityScore = 100;
        if (100 > this.save.stats.maxCompatibilityReached) {
          this.save.stats.maxCompatibilityReached = 100;
        }
        continue;
      }
      const enc = this.enclosures.find((e) => e.id === pet.enclosureId) || null;
      const comp = evaluateEnclosureCompatibility(pet, enc, this.save);
      pet.compatibilityScore = comp.score;
      if (comp.score > this.save.stats.maxCompatibilityReached) {
        this.save.stats.maxCompatibilityReached = comp.score;
      }
    }
  }

  private ensurePokemonInsideEnclosures() {
    if (this.enclosures.length === 0) return;
    for (const pet of this.save.pokemon) {
      if (this.isHouseMascot(pet.uid)) continue;
      let enc = this.enclosures.find((e) => e.id === pet.enclosureId);
      if (!enc) {
        enc =
          this.enclosures.find((e) => e.dominantTheme === pet.preferredTheme) ||
          this.enclosures[0];
        pet.enclosureId = enc.id;
        const pt = pickPointInsideEnclosure(enc, this.save, pet.preferredTheme === 'Acuático');
        pet.x = pt.x;
        pet.y = pt.y;
        pet.targetX = pt.x;
        pet.targetY = pt.y;
      }
    }
  }

  // --- Starter Selection (Pikachu #25, Squirtle #7, Charmander #4) ---

  chooseStarter(dex: 25 | 7 | 4, nickname: string) {
    sanctuaryAudio.unlock();
    sanctuaryAudio.upgrade();
    this.recomputeEnclosures();
    const pen =
      dex === 7
        ? this.enclosures.find((e) => e.waterCount > 0) || this.enclosures[0] || null
        : this.enclosures.find((e) => e.waterCount === 0) || this.enclosures[0] || null;
    const pt = pen
      ? pickPointInsideEnclosure(pen, this.save, dex === 7)
      : { x: (PLAYER_HOUSE_COORDS.col + 5) * TILE_PX, y: (PLAYER_HOUSE_COORDS.row + 15) * TILE_PX };

    const starter = createFarmPokemon(dex, {
      nickname: nickname.trim() || POKEDEX_MAP.get(dex)?.name || 'Compañero',
      enclosureId: pen?.id || null,
      x: pt.x,
      y: pt.y,
      bond: 22,
    });
    const favName = FOOD_MAP.get(starter.favoriteFoodId)?.name || 'algo rico';
    starter.activeRequest = {
      kind: 'feed_fav',
      text: `¡Hola! ¿Me das ${favName}?`,
      targetFoodId: starter.favoriteFoodId,
      createdAtMs: Date.now(),
    };
    starter.speechText = starter.activeRequest.text;
    starter.speechTimer = 14;

    this.save.pokemon = [starter];
    this.save.starterChosen = true;
    this.save.tutorialSeen = true;
    this.save.pendingLevelUnlock = 1; // Interactive Bot welcomes player at Nv.1!
    this.save.playerProfile.avatarDex = dex;
    this.recordAlbumMoment(
      dex,
      false,
      'starter',
      `¡${starter.nickname} llegó al Santuario!`,
      'Tu primer compañero inicial en Granja Valserena.'
    );
    void loadPokemonSprites(dex, false);
    this.refreshAllCompatibilities();

    this.selectedPetUid = null;
    this.targetCamX = (PLAYER_HOUSE_COORDS.col + 6) * TILE_PX;
    this.targetCamY = (PLAYER_HOUSE_COORDS.row + 10) * TILE_PX;
    this.persist();
    this.notify(`¡${starter.nickname} ya vive en tu santuario! Tu Bot Guía te explicará los primeros pasos.`);
    this.emit();
  }

  // --- View Switching ---

  setViewZone(zone: ViewZone) {
    sanctuaryAudio.unlock();
    sanctuaryAudio.tap();
    // Auto-cancel any uncommitted build draft when changing zones
    if (this.farmBuildDraft && zone !== 'farm') {
      this.cancelFarmBuild(true);
    }
    if (this.houseBuildDraft && zone !== 'house') {
      this.cancelHouseBuild(true);
    }
    this.viewZone = zone;
    this.selectedPetUid = null;
    this.selectedWildUid = null;
    this.buildingTrigger = null;
    this.activeTool = { kind: 'interact' };
    this.houseTool = { kind: 'interact' };
    if (zone === 'wild') {
      if (this.wildPokemon.length === 0) this.rollWildZonePokemon();
      this.camX = WILD_W / 2;
      this.camY = WILD_H / 2;
      this.targetCamX = WILD_W / 2;
      this.targetCamY = WILD_H / 2;
      this.targetZoom = 1.0;
    } else if (zone === 'house') {
      this.camX = HOUSE_PX_W / 2;
      this.camY = HOUSE_PX_H / 2;
      this.targetCamX = HOUSE_PX_W / 2;
      this.targetCamY = HOUSE_PX_H / 2;
      const fitX = (this.canvas.clientWidth - 48) / (HOUSE_PX_W + 40);
      const fitY = (this.canvas.clientHeight - 150) / (HOUSE_PX_H + 40);
      const z = Math.max(0.62, Math.min(1.22, Math.min(fitX, fitY)));
      this.zoom = z;
      this.targetZoom = z;
    } else {
      const houseObj = this.save.objects.find((o) => o.propId === 'player_house');
      const baseCol = houseObj ? houseObj.col : PLAYER_HOUSE_COORDS.col;
      const baseRow = houseObj ? houseObj.row : PLAYER_HOUSE_COORDS.row;
      this.camX = (baseCol + 1.5) * TILE_PX;
      this.camY = (baseRow + 2.5) * TILE_PX;
      this.targetCamX = (baseCol + 1.5) * TILE_PX;
      this.targetCamY = (baseRow + 2.5) * TILE_PX;
      this.targetZoom = 0.94;
    }
    this.emit();
  }

  startFarmBuildSession(initialTool?: ActiveToolMode) {
    if (!this.farmBuildDraft) {
      const machinesBuilt = {} as Record<MachineId, boolean>;
      (Object.keys(this.save.machines) as MachineId[]).forEach((k) => {
        machinesBuilt[k] = this.save.machines[k].built;
      });
      this.farmBuildDraft = {
        terrain: [...this.save.terrain],
        fences: [...this.save.fences],
        objects: this.save.objects.map((o) => ({ ...o })),
        decorInventory: { ...this.save.decorInventory },
        fenceInventory: { ...this.save.fenceInventory },
        machinesBuilt,
        builtCount: this.save.stats.builtCount,
        pendingCost: 0,
        hasChanges: false,
        pendingXp: 0,
        paidObjUids: {},
        paidFenceKeys: {},
        paidTerrainKeys: {},
      };
    }
    this.selectedPetUid = null;
    this.buildingTrigger = null;
    this.activeTool = initialTool || { kind: 'terrain', terrainId: 'water' };
    sanctuaryAudio.tap();
    this.emit();
  }

  confirmFarmBuild(): boolean {
    if (!this.farmBuildDraft) {
      this.activeTool = { kind: 'interact' };
      this.emit();
      return true;
    }
    const cost = this.farmBuildDraft.pendingCost;
    const xp = this.farmBuildDraft.pendingXp;
    const changed = this.farmBuildDraft.hasChanges;
    if (this.save.coins < cost) {
      sanctuaryAudio.dislike();
      this.notify(
        `Te faltan ${cost - this.save.coins} monedas para confirmar (${cost} 🪙). Retira algo o pulsa ✕ para salir.`
      );
      return false;
    }
    this.save.coins -= cost;
    this.farmBuildDraft = null;
    this.activeTool = { kind: 'interact' };
    this.recomputeEnclosures();
    this.refreshAllCompatibilities();
    if (xp > 0) {
      this.emitReward(xp, 0, 'Construcción');
    } else {
      this.tryAdvanceLevels(true);
    }
    if (changed) {
      sanctuaryAudio.upgrade();
      this.notify(
        cost > 0
          ? `✅ ¡Construcción aplicada! (-${cost} monedas)`
          : '✅ ¡Cambios de construcción guardados!'
      );
    } else {
      sanctuaryAudio.tap();
    }
    this.persist();
    this.emit();
    return true;
  }

  cancelFarmBuild(silent = false) {
    if (this.farmBuildDraft) {
      const d = this.farmBuildDraft;
      this.save.terrain = [...d.terrain];
      this.save.fences = [...d.fences];
      this.save.objects = d.objects.map((o) => ({ ...o }));
      this.save.decorInventory = { ...d.decorInventory };
      this.save.fenceInventory = { ...d.fenceInventory };
      (Object.keys(d.machinesBuilt) as MachineId[]).forEach((k) => {
        if (this.save.machines[k]) this.save.machines[k].built = d.machinesBuilt[k];
      });
      this.save.stats.builtCount = d.builtCount;
      this.farmBuildDraft = null;
      this.recomputeEnclosures();
      this.refreshAllCompatibilities();
    }
    this.activeTool = { kind: 'interact' };
    if (!silent) {
      sanctuaryAudio.tap();
      this.notify('✕ Saliste del modo construcción sin cobrar nada.');
    }
    this.emit();
  }

  startHouseBuildSession(initialTool?: HouseToolMode) {
    if (!this.houseBuildDraft) {
      this.houseBuildDraft = {
        floorId: this.save.house.floorId,
        wallId: this.save.house.wallId,
        unlockedFloors: [...this.save.house.unlockedFloors],
        unlockedWalls: [...this.save.house.unlockedWalls],
        items: this.save.house.items.map((i) => ({ ...i })),
        interiorInventory: { ...this.save.interiorInventory },
        houseDecorPlacedCount: this.save.stats.houseDecorPlacedCount,
        pendingCost: 0,
        hasChanges: false,
        pendingXp: 0,
        paidItemUids: {},
        paidFloors: {},
        paidWalls: {},
      };
    }
    this.selectedPetUid = null;
    this.houseTool = initialTool || { kind: 'place', itemId: 'cozy_bed', colorId: 'default' };
    sanctuaryAudio.tap();
    this.emit();
  }

  confirmHouseBuild(): boolean {
    if (!this.houseBuildDraft) {
      this.houseTool = { kind: 'interact' };
      this.emit();
      return true;
    }
    const cost = this.houseBuildDraft.pendingCost;
    const xp = this.houseBuildDraft.pendingXp;
    const changed = this.houseBuildDraft.hasChanges;
    if (this.save.coins < cost) {
      sanctuaryAudio.dislike();
      this.notify(
        `Te faltan ${cost - this.save.coins} monedas para confirmar (${cost} 🪙). Retira algo o pulsa ✕.`
      );
      return false;
    }
    this.save.coins -= cost;
    this.houseBuildDraft = null;
    this.houseTool = { kind: 'interact' };
    if (xp > 0) {
      this.emitReward(xp, 0, 'Decoración de Casa');
    }
    if (changed) {
      sanctuaryAudio.upgrade();
      this.notify(
        cost > 0 ? `✅ ¡Decoración aplicada! (-${cost} monedas)` : '✅ ¡Decoración de tu casa guardada!'
      );
    } else {
      sanctuaryAudio.tap();
    }
    this.persist();
    this.emit();
    return true;
  }

  cancelHouseBuild(silent = false) {
    if (this.houseBuildDraft) {
      const d = this.houseBuildDraft;
      this.save.house.floorId = d.floorId;
      this.save.house.wallId = d.wallId;
      this.save.house.unlockedFloors = [...d.unlockedFloors];
      this.save.house.unlockedWalls = [...d.unlockedWalls];
      this.save.house.items = d.items.map((i) => ({ ...i }));
      this.save.interiorInventory = { ...d.interiorInventory };
      this.save.stats.houseDecorPlacedCount = d.houseDecorPlacedCount;
      this.houseBuildDraft = null;
    }
    this.houseTool = { kind: 'interact' };
    if (!silent) {
      sanctuaryAudio.tap();
      this.notify('✕ Saliste de decorar sin cobrar nada.');
    }
    this.emit();
  }

  setTool(tool: ActiveToolMode) {
    if (tool.kind !== 'interact' && !this.farmBuildDraft) {
      this.startFarmBuildSession(tool);
      return;
    }
    if (tool.kind === 'interact' && this.farmBuildDraft) {
      this.confirmFarmBuild();
      return;
    }
    sanctuaryAudio.tap();
    this.activeTool = tool;
    if (tool.kind !== 'interact') {
      this.selectedPetUid = null;
      this.buildingTrigger = null;
    }
    this.emit();
  }

  setHouseTool(tool: HouseToolMode) {
    if (tool.kind !== 'interact' && !this.houseBuildDraft) {
      this.startHouseBuildSession(tool);
      return;
    }
    if (tool.kind === 'interact' && this.houseBuildDraft) {
      this.confirmHouseBuild();
      return;
    }
    sanctuaryAudio.tap();
    this.houseTool = tool;
    this.emit();
  }

  setZoom(next: number) {
    this.targetZoom = Math.max(0.18, Math.min(1.8, next));
    this.clampCamera();
  }

  focusWorldCoords(col: number, row: number) {
    this.viewZone = 'farm';
    this.targetCamX = (col + 0.5) * TILE_PX;
    this.targetCamY = (row + 0.5) * TILE_PX;
    this.clampCamera();
    this.emit();
  }

  focusSector(gridX: number, gridY: number) {
    const pt = getSectorCenterWorld(gridX, gridY);
    this.targetCamX = pt.x;
    this.targetCamY = pt.y;
    sanctuaryAudio.tap();
  }

  focusPet(uid: string) {
    const p = this.save.pokemon.find((x) => x.uid === uid);
    if (!p) return;
    this.viewZone = 'farm';
    this.activeTool = { kind: 'interact' };
    this.selectedPetUid = p.uid;
    this.targetCamX = p.x;
    this.targetCamY = p.y;
    sanctuaryAudio.tap();
    this.emit();
  }

  clearSelection() {
    this.selectedPetUid = null;
    this.selectedWildUid = null;
    this.buildingTrigger = null;
    this.emit();
  }

  // --- WELLNESS, LURES, REFUGE, PHOTO ALBUM, MARKET, ORDERS, TRUCK, ANCESTRAL TREE, WEEKLY LEGENDARY ---

  getFacilityRemainingMs(propId: string): number {
    const readyAt = this.save.facilityCooldowns[propId] || 0;
    return Math.max(0, readyAt - Date.now());
  }

  private getBuildingWorldCenter(propId: string): { x: number; y: number } {
    const obj = this.save.objects.find((o) => o.propId === propId);
    if (!obj) return { x: this.camX, y: this.camY };
    const def = PROP_MAP.get(propId);
    return {
      x: (obj.col + (def?.widthTiles || 2) / 2) * TILE_PX,
      y: (obj.row + (def?.heightTiles || 2) / 2) * TILE_PX,
    };
  }

  useHotSpring() {
    const rem = this.getFacilityRemainingMs('hot_spring');
    if (rem > 0) {
      this.notify(`El Estanque Termal se está recalentando (${formatDurationHMS(rem / 1000)}).`);
      return;
    }
    if (this.save.pokemon.length === 0) return;
    this.save.facilityCooldowns.hot_spring = Date.now() + 8 * 60 * 1000;
    for (const p of this.save.pokemon) {
      p.stress = Math.max(0, p.stress - 36);
      p.hygiene = Math.min(100, p.hygiene + 42);
      p.energy = Math.min(100, p.energy + 30);
      p.happiness = Math.min(100, p.happiness + 12);
      p.consecutiveExpeditions = 0;
      p.speechText = '¡Qué baño termal tan relajante!';
      p.speechTimer = 6;
      this.spawnBurst(p.x, p.y, '✦', '#7dd3fc', 4);
    }
    this.incrementDailyMission('clean', Math.min(2, this.save.pokemon.length));
    const pos = this.getBuildingWorldCenter('hot_spring');
    this.emitReward(34, 24, 'Baño Termal', pos.x, pos.y);
    sanctuaryAudio.upgrade();
    this.notify('¡Todos tus Pokémon disfrutaron del Estanque Termal! (-36 estrés, +42 higiene, +30 energía)');
    this.persist();
    this.emit();
  }

  usePlayPark() {
    const rem = this.getFacilityRemainingMs('play_park');
    if (rem > 0) {
      this.notify(`La Zona de Juegos descansa unos minutos (${formatDurationHMS(rem / 1000)}).`);
      return;
    }
    if (this.save.pokemon.length === 0) return;
    this.save.facilityCooldowns.play_park = Date.now() + 8 * 60 * 1000;
    for (const p of this.save.pokemon) {
      if (p.health !== 'sano') continue;
      p.happiness = Math.min(100, p.happiness + 24);
      p.bond = Math.min(100, p.bond + 6);
      p.stress = Math.max(0, p.stress - 18);
      p.behavior = 'jugando';
      p.stateTimer = 8;
      p.speechText = '¡Qué divertido el parque! ♪';
      p.speechTimer = 6;
      this.spawnBurst(p.x, p.y, '♪', '#fde047', 4);
    }
    const pos = this.getBuildingWorldCenter('play_park');
    this.emitReward(38, 28, 'Parque en Grupo', pos.x, pos.y);
    sanctuaryAudio.play();
    this.notify('¡Tarde de juegos en grupo! Subió la felicidad y el vínculo de toda la reserva.');
    this.persist();
    this.emit();
  }

  useInfirmarySpa() {
    const rem = this.getFacilityRemainingMs('infirmary_spa');
    if (rem > 0) {
      this.notify(`La Enfermería y Spa está preparando infusiones (${formatDurationHMS(rem / 1000)}).`);
      return;
    }
    if (this.save.pokemon.length === 0) return;
    this.save.facilityCooldowns.infirmary_spa = Date.now() + 10 * 60 * 1000;
    let cured = 0;
    for (const p of this.save.pokemon) {
      if (p.health !== 'sano') {
        p.health = 'sano';
        cured += 1;
        this.save.stats.healedCount += 1;
      }
      p.vitality = Math.min(100, p.vitality + 32);
      p.energy = Math.min(100, p.energy + 35);
      p.stress = Math.max(0, p.stress - 32);
      p.consecutiveExpeditions = 0;
      p.speechText = '¡Infusión y descanso! ✚';
      p.speechTimer = 6;
      this.spawnBurst(p.x, p.y, '✚', '#4ade80', 4);
    }
    const pos = this.getBuildingWorldCenter('infirmary_spa');
    this.emitReward(42, 20, 'Spa Curativo', pos.x, pos.y);
    sanctuaryAudio.upgrade();
    this.notify(
      cured > 0
        ? `¡Spa Curativo aplicado! Se curaron ${cured} Pokémon y todos recuperaron vitalidad.`
        : '¡Spa de Descanso completado! Vitalidad, energía y calma restauradas en toda la granja.'
    );
    this.persist();
    this.emit();
  }

  activateLure(lureId: LureId) {
    const def = LURE_MAP.get(lureId);
    if (!def) return;
    if (this.save.coins < def.costCoins) {
      this.notify(`Necesitas ${def.costCoins} monedas para activar ${def.name}.`);
      return;
    }
    for (const req of def.materials) {
      if ((this.save.materialInventory[req.materialId] || 0) < req.qty) {
        const mName = MATERIAL_MAP.get(req.materialId)?.name || req.materialId;
        this.notify(`Necesitas ${req.qty}× ${mName} para preparar ${def.name}.`);
        return;
      }
    }
    this.save.coins -= def.costCoins;
    for (const req of def.materials) {
      this.save.materialInventory[req.materialId] =
        (this.save.materialInventory[req.materialId] || 0) - req.qty;
    }
    this.save.activeLure = {
      lureId,
      expiresAtMs: Date.now() + def.durationMin * 60 * 1000,
    };

    // Immediately summon a matching stray Pokémon if under 3 visitors!
    if (this.save.visitors.length < 3) {
      const buffs = this.getBuffs();
      const stray = generateFarmVisitor(
        'stray_pokemon',
        this.save.level,
        this.save.activeLure,
        0.014 * buffs.shinyMult,
        this.save.visitors.length
      );
      void loadPokemonSprites(stray.dex, stray.isShiny);
      this.save.visitors.push(stray);
    }

    const pos = this.getBuildingWorldCenter('bait_stall');
    this.emitReward(32, 0, def.name, pos.x, pos.y);
    sanctuaryAudio.visitorArrived();
    this.notify(`¡${def.name} activado durante ${def.durationMin}m! Un Pokémon curioso se acerca al Refugio.`);
    this.persist();
    this.emit();
  }

  takePhotoMoment(petUid?: string) {
    const rem = this.getFacilityRemainingMs('photo_cabin');
    if (rem > 0) {
      this.notify(`Revelando carrete anterior (${formatDurationHMS(rem / 1000)}).`);
      return;
    }
    const target =
      (petUid ? this.save.pokemon.find((p) => p.uid === petUid) : null) ||
      this.save.pokemon[Math.floor(Math.random() * this.save.pokemon.length)];
    if (!target) {
      this.notify('Necesitas al menos un Pokémon en la granja para fotografiarlo.');
      return;
    }
    this.save.facilityCooldowns.photo_cabin = Date.now() + 3 * 60 * 1000;
    const captions = [
      `${target.nickname} posando feliz bajo el sol`,
      `Retrato especial de ${target.nickname} en su recinto`,
      `${target.nickname} mostrando su mejor sonrisa`,
      `Recuerdo inolvidable junto a ${target.nickname}`,
    ];
    this.save.photoAlbum.unshift({
      id: `ph_${Date.now()}`,
      dex: target.dex,
      isShiny: target.isShiny,
      caption: target.isShiny
        ? `★ ¡Foto SHINY rarísima de ${target.nickname}!`
        : captions[Math.floor(Math.random() * captions.length)],
      takenAtMs: Date.now(),
    });
    if (this.save.photoAlbum.length > 36) this.save.photoAlbum.pop();
    this.save.stats.photosTakenCount += 1;
    this.recordAlbumMoment(
      target.dex,
      target.isShiny,
      'photo',
      `Foto de ${target.nickname}`,
      this.save.photoAlbum[0]?.caption || 'Recuerdo especial del fotógrafo.'
    );
    const pos = this.getBuildingWorldCenter('photo_cabin');
    this.emitReward(target.isShiny ? 60 : 28, target.isShiny ? 75 : 32, '¡Foto!', pos.x, pos.y);
    sanctuaryAudio.harvest();
    this.notify(`¡Momento guardado en el Álbum del Fotógrafo! (${target.nickname})`);
    this.persist();
    this.emit();
  }

  upgradeAncestralTree() {
    const nextTier = ANCESTRAL_TREE_TIERS[this.save.ancestralTreeLevel];
    if (!nextTier) {
      this.notify('¡El Árbol Ancestral ya alcanzó su máximo esplendor!');
      return;
    }
    if (this.save.coins < nextTier.costCoins) {
      this.notify(`Necesitas ${nextTier.costCoins} monedas para elevar el Árbol Ancestral.`);
      return;
    }
    for (const req of nextTier.materials) {
      if ((this.save.materialInventory[req.materialId] || 0) < req.qty) {
        const mName = MATERIAL_MAP.get(req.materialId)?.name || req.materialId;
        this.notify(`Te falta ${req.qty}× ${mName} para mejorar el Árbol Ancestral.`);
        return;
      }
    }
    this.save.coins -= nextTier.costCoins;
    for (const req of nextTier.materials) {
      this.save.materialInventory[req.materialId] =
        (this.save.materialInventory[req.materialId] || 0) - req.qty;
    }
    this.save.ancestralTreeLevel += 1;
    const pos = this.getBuildingWorldCenter('ancestral_tree');
    this.spawnBurst(pos.x, pos.y, '★', '#fde047', 14);
    this.emitReward(120 + this.save.ancestralTreeLevel * 40, 0, nextTier.title, pos.x, pos.y);
    sanctuaryAudio.upgrade();
    this.notify(`¡Árbol Ancestral elevado a Nivel ${this.save.ancestralTreeLevel}: ${nextTier.title}!`);
    this.persist();
    this.emit();
  }

  fulfillOrderBoard(uid: string) {
    const idx = this.save.orderBoard.findIndex((o) => o.uid === uid);
    if (idx === -1) return;
    const ord = this.save.orderBoard[idx];
    if (!this.hasRequirements(ord.requirements)) {
      this.notify('Aún te faltan productos para completar este encargo.');
      return;
    }
    this.consumeRequirements(ord.requirements);
    if (ord.rewardMaterial) {
      this.save.materialInventory[ord.rewardMaterial.id] =
        (this.save.materialInventory[ord.rewardMaterial.id] || 0) + ord.rewardMaterial.qty;
    }
    this.save.stats.ordersCompletedCount += 1;
    this.save.orderBoard.splice(idx, 1, generateOrderBoardOrder(this.save.level, Date.now() % 100));

    const pos = this.getBuildingWorldCenter('order_board');
    const bonusCoins =
      this.save.dailyBonusId === 'bakery_double' ? ord.rewardCoins * 2 : ord.rewardCoins;
    this.spawnBurst(pos.x, pos.y, '★', '#fde047', 8);
    this.emitReward(ord.rewardXp, bonusCoins, 'Encargo', pos.x, pos.y);
    sanctuaryAudio.upgrade();
    this.notify(
      `¡Encargo de ${ord.requesterName} entregado!${this.save.dailyBonusId === 'bakery_double' ? ' (×2 Bonus Diario!)' : ''}`
    );
    this.persist();
    this.emit();
  }

  discardOrderBoard(uid: string) {
    const idx = this.save.orderBoard.findIndex((o) => o.uid === uid);
    if (idx === -1) return;
    if (this.save.coins < 100) {
      sanctuaryAudio.dislike();
      this.notify('Necesitas 100 monedas para cambiar este encargo.');
      return;
    }
    this.save.coins -= 100;
    this.save.orderBoard.splice(idx, 1, generateOrderBoardOrder(this.save.level, Math.floor(Math.random() * 500)));
    sanctuaryAudio.tap();
    this.notify('Nuevo encargo publicado (-100 monedas).');
    this.persist();
    this.emit();
  }

  fillTruckCrate(crateId: string) {
    const truck = this.save.deliveryTruck;
    if (truck.status !== 'parked') return;
    const crate = truck.crates.find((c) => c.id === crateId && !c.filled);
    if (!crate) return;
    if (!this.hasRequirements([crate.requirement])) {
      this.notify(`Te falta ${crate.requirement.qty}× ${crate.requirement.label} para cargar esta caja.`);
      return;
    }
    this.consumeRequirements([crate.requirement]);
    crate.filled = true;
    const pos = this.getBuildingWorldCenter('delivery_truck');
    this.emitReward(crate.rewardXp, crate.rewardCoins, 'Caja cargada', pos.x, pos.y);
    sanctuaryAudio.harvest();
    this.persist();
    this.emit();
  }

  dispatchTruck() {
    const truck = this.save.deliveryTruck;
    if (truck.status !== 'parked') return;
    if (!truck.crates.every((c) => c.filled)) {
      this.notify(`Carga las ${truck.crates.length} cajas del Envío Grande antes de enviarlo.`);
      return;
    }
    this.save.materialInventory[truck.jackpotMaterialId] =
      (this.save.materialInventory[truck.jackpotMaterialId] || 0) + 2;
    this.save.stats.ordersCompletedCount += 1;
    const pos = this.getBuildingWorldCenter('delivery_truck');
    this.spawnBurst(pos.x, pos.y, '★', '#fde047', 12);
    this.emitReward(truck.jackpotXp, truck.jackpotCoins, '¡Cofre Envío Grande!', pos.x, pos.y);

    truck.status = 'away';
    truck.returnsAtMs = Date.now() + TRUCK_AWAY_DURATION_MS;
    truck.departsAtMs = 0;
    truck.tripsCompleted += 1;
    sanctuaryAudio.upgrade();
    this.notify('🚚 ¡Envío Grande completado! Ganaste el cofre gordo de monedas. Volverá en 6 min.');
    this.persist();
    this.emit();
  }

  fulfillVisitor(uid: string) {
    const idx = this.save.visitors.findIndex((v) => v.uid === uid);
    if (idx === -1) return;
    const vis = this.save.visitors[idx];
    if (!this.hasRequirements([vis.requirement])) {
      this.notify(`Necesitas ${vis.requirement.qty}× ${vis.requirement.label} para ayudar a ${vis.name}.`);
      return;
    }

    if (vis.kind === 'stray_pokemon') {
      this.recomputeEnclosures();
      if (this.enclosures.length === 0) {
        this.notify('Construye primero un recinto vallado para acoger a este Pokémon.');
        return;
      }
      this.consumeRequirements([vis.requirement]);
      this.save.visitors.splice(idx, 1);

      const sp = POKEDEX_MAP.get(vis.dex);
      const tempPet = createFarmPokemon(vis.dex);
      const enc =
        this.enclosures.find((e) => e.dominantTheme === tempPet.preferredTheme) ||
        this.enclosures[0];
      const pt = pickPointInsideEnclosure(enc, this.save, sp?.types.includes('agua') || false);
      const pet = createFarmPokemon(vis.dex, {
        isShiny: vis.isShiny,
        enclosureId: enc.id,
        x: pt.x,
        y: pt.y,
        bond: 28,
      });
      this.save.pokemon.push(pet);
      this.recordAlbumMoment(
        pet.dex,
        pet.isShiny,
        'refuge',
        `${pet.nickname} acogido en el Refugio`,
        `Se quedó en tu recinto ${enc.dominantTheme} gracias a tu cuidado.`
      );
      if (vis.isShiny) this.save.stats.shinyFoundCount += 1;
      this.save.stats.visitorsHelpedCount += 1;
      this.refreshAllCompatibilities();
      this.emitReward(vis.rewardXp, vis.rewardCoins, `¡${pet.nickname} acogido!`, vis.x, vis.y);
      this.spawnBurst(pt.x, pt.y, '♥', '#fb7185', 10);
      sanctuaryAudio.upgrade();
      this.notify(`¡${pet.nickname} aceptó tu acogida y ya vive en el Recinto ${enc.dominantTheme}!`);
    } else {
      this.consumeRequirements([vis.requirement]);
      this.save.visitors.splice(idx, 1);
      if (vis.rewardMaterialId) {
        this.save.materialInventory[vis.rewardMaterialId] =
          (this.save.materialInventory[vis.rewardMaterialId] || 0) + 2;
      }
      this.save.stats.visitorsHelpedCount += 1;
      this.emitReward(vis.rewardXp, vis.rewardCoins, `Propina de ${vis.name}`, vis.x, vis.y);
      this.spawnBurst(vis.x, vis.y, '★', '#fde047', 8);
      sanctuaryAudio.upgrade();
      this.notify(`¡${vis.name} te dio una gran propina y regalos raros!`);
    }

    this.repackVisitorQueue();
    if (this.buildingTrigger?.targetId === uid) {
      this.buildingTrigger = null;
    }
    this.persist();
    this.emit();
  }

  private repackVisitorQueue() {
    this.save.visitors.forEach((v, idx) => {
      const pos = getVisitorQueuePos(idx);
      v.x = pos.x;
      v.y = pos.y;
    });
  }

  releasePokemon(uid: string): boolean {
    if (this.save.pokemon.length <= 1) {
      this.notify('No puedes liberar a tu único Pokémon.');
      return false;
    }
    const idx = this.save.pokemon.findIndex((p) => p.uid === uid);
    if (idx === -1) return false;
    const pet = this.save.pokemon[idx];
    const name = pet.nickname;

    this.save.pokemon.splice(idx, 1);

    if (this.selectedPetUid === uid) {
      this.selectedPetUid = null;
    }
    if (this.save.house.mascotPetUid === uid) {
      this.save.house.mascotPetUid = null;
    }
    if (this.save.socialNursery) {
      this.save.socialNursery.petUids = this.save.socialNursery.petUids.filter((id) => id !== uid);
      if (this.save.socialNursery.petUids.length < 2) {
        this.save.socialNursery = null;
      }
    }
    if (
      this.save.hotelBreeding &&
      (this.save.hotelBreeding.parentAUid === uid || this.save.hotelBreeding.parentBUid === uid)
    ) {
      this.save.hotelBreeding = null;
    }

    this.refreshAllCompatibilities();
    this.spawnBurst(pet.x, pet.y, '🍃', '#86efac', 8);
    sanctuaryAudio.tap();
    this.notify(`🍃 Liberaste a ${name}. Volvió libre a la naturaleza (sin recompensa).`);
    this.persist();
    this.emit();
    return true;
  }

  harvestResourceNode(uid: string): boolean {
    const node = (this.save.resourceNodes || []).find((n) => n.uid === uid);
    if (!node) return false;
    const now = Date.now();
    if (now < node.cooldownUntilMs) {
      const remSec = Math.max(1, Math.ceil((node.cooldownUntilMs - now) / 1000));
      this.notify(`Este recurso natural se regenera en ${formatDurationHMS(remSec)}.`);
      return false;
    }

    const pools: Record<string, Array<{ matId: string; qty: number; chance: number }>> = {
      cotton_bush: [
        { matId: 'algodon_suave', qty: 1, chance: 1 },
        { matId: 'lavanda_seca', qty: 1, chance: 0.45 },
        { matId: 'vainilla_silvestre', qty: 1, chance: 0.25 },
      ],
      copper_vein: [
        { matId: 'mineral_cobre', qty: 1, chance: 1 },
        { matId: 'cuarzo_brillante', qty: 1, chance: 0.45 },
        { matId: 'gema_astral', qty: 1, chance: 0.2 },
      ],
      wild_hive: [
        { matId: 'cera_abeja', qty: 1, chance: 1 },
        { matId: 'polen_dorado', qty: 1, chance: 0.45 },
        { matId: 'miel_dorada', qty: 1, chance: 0.35 },
      ],
      clay_bank: [
        { matId: 'arcilla_rio', qty: 1, chance: 1 },
        { matId: 'arena_cristalina', qty: 1, chance: 0.5 },
        { matId: 'pigmento_indigo', qty: 1, chance: 0.28 },
      ],
      silk_tree: [
        { matId: 'seda_silvestre', qty: 1, chance: 1 },
        { matId: 'hilo_dorado', qty: 1, chance: 0.42 },
        { matId: 'boton_nacar', qty: 1, chance: 0.32 },
      ],
      frost_crystal: [
        { matId: 'hielo_eterno', qty: 1, chance: 1 },
        { matId: 'lana_esponjosa', qty: 1, chance: 0.4 },
        { matId: 'tinte_bayas', qty: 1, chance: 0.32 },
      ],
    };

    const drops = pools[node.kind] || pools.cotton_bush;
    const gainedLabels: string[] = [];
    for (const d of drops) {
      if (Math.random() <= d.chance) {
        this.save.materialInventory[d.matId] = (this.save.materialInventory[d.matId] || 0) + d.qty;
        const mDef = MATERIAL_MAP.get(d.matId);
        gainedLabels.push(`+${d.qty} ${mDef?.name || d.matId}`);
      }
    }

    node.cooldownUntilMs = now + 40 * 60 * 1000;
    this.incrementDailyMission('harvest', 1);
    const wx = (node.col + 0.5) * TILE_PX;
    const wy = (node.row + 0.5) * TILE_PX;
    this.spawnBurst(wx, wy, '✦', '#4ade80', 8);
    this.emitReward(18, 0, gainedLabels[0] || 'Recurso natural', wx, wy);
    sanctuaryAudio.harvest();
    this.notify(`🌿 Recolectaste: ${gainedLabels.join(', ')}`);
    this.persist();
    this.emit();
    return true;
  }

  claimWeeklyLegendary() {
    const leg = this.save.weeklyLegendary;
    if (leg.claimed) {
      this.notify(`${leg.name} ya se unió a tu santuario esta semana.`);
      return;
    }
    if (this.save.coins < leg.coinCost) {
      this.notify(`Necesitas ${leg.coinCost} monedas para la ofrenda de ${leg.name}.`);
      return;
    }
    if (!this.hasRequirements(leg.requirements)) {
      this.notify(`Aún te faltan ofrendas especiales para atraer a ${leg.name}.`);
      return;
    }
    this.recomputeEnclosures();
    if (this.enclosures.length === 0) {
      this.notify('Construye un recinto vallado antes de recibir al Pokémon Legendario.');
      return;
    }

    this.save.coins -= leg.coinCost;
    this.consumeRequirements(leg.requirements);
    leg.claimed = true;

    const sp = POKEDEX_MAP.get(leg.dex);
    const temp = createFarmPokemon(leg.dex);
    const enc =
      this.enclosures.find((e) => e.dominantTheme === temp.preferredTheme) || this.enclosures[0];
    const pt = pickPointInsideEnclosure(enc, this.save, sp?.types.includes('agua') || false);
    const newLeg = createFarmPokemon(leg.dex, {
      enclosureId: enc.id,
      x: pt.x,
      y: pt.y,
      bond: 40,
    });
    this.save.pokemon.push(newLeg);
    this.recordAlbumMoment(
      leg.dex,
      false,
      'legendary',
      `★ ${leg.name} (${leg.title})`,
      'Acudió al Árbol Ancestral tras tu ofrenda semanal.'
    );
    this.refreshAllCompatibilities();
    this.spawnBurst(pt.x, pt.y, '★', '#fde047', 16);
    this.emitReward(260, 0, `¡${leg.name} Legendario!`, pt.x, pt.y);
    sanctuaryAudio.upgrade();
    this.notify(`¡EVENTO COMPLETADO! ¡${leg.name} (${leg.title}) ahora vive en tu Santuario!`);
    this.buildingTrigger = null;
    this.persist();
    this.emit();
  }

  executeMarketTrade(tradeId: string) {
    const tr = MARKET_TRADES.find((t) => t.id === tradeId);
    if (!tr) return;
    for (const c of tr.costMaterials) {
      if ((this.save.materialInventory[c.materialId] || 0) < c.qty) {
        const mName = MATERIAL_MAP.get(c.materialId)?.name || c.materialId;
        this.notify(`Te falta ${c.qty}× ${mName} para este intercambio.`);
        return;
      }
    }
    for (const c of tr.costMaterials) {
      this.save.materialInventory[c.materialId] =
        (this.save.materialInventory[c.materialId] || 0) - c.qty;
    }
    const pos = this.getBuildingWorldCenter('market_stall');
    if (tr.rewardKind === 'coins') {
      this.emitReward(22, tr.rewardQty, tr.title, pos.x, pos.y);
    } else if (tr.rewardKind === 'ball' && tr.rewardId) {
      const b = tr.rewardId as BallId;
      this.save.ballInventory[b] = (this.save.ballInventory[b] || 0) + tr.rewardQty;
      this.emitReward(24, 0, `+${tr.rewardQty} ${BALL_MAP.get(b)?.name || 'Ball'}`, pos.x, pos.y);
    } else if (tr.rewardKind === 'medicine' && tr.rewardId) {
      const m = tr.rewardId as MedicineId;
      this.save.medicineInventory[m] = (this.save.medicineInventory[m] || 0) + tr.rewardQty;
      this.emitReward(24, 0, `+${tr.rewardQty} ${MEDICINE_MAP.get(m)?.name || 'Medicina'}`, pos.x, pos.y);
    } else if (tr.rewardKind === 'material' && tr.rewardId) {
      this.save.materialInventory[tr.rewardId] =
        (this.save.materialInventory[tr.rewardId] || 0) + tr.rewardQty;
      this.emitReward(26, 0, `+${tr.rewardQty} ${MATERIAL_MAP.get(tr.rewardId)?.name || 'Material'}`, pos.x, pos.y);
    }
    sanctuaryAudio.harvest();
    this.notify(`¡Intercambio completado: ${tr.title}!`);
    this.persist();
    this.emit();
  }

  equipAccessory(petUid: string, accessoryId: string | null) {
    const p = this.save.pokemon.find((x) => x.uid === petUid);
    if (!p) return;
    if (p.equippedAccessoryId) {
      this.save.accessoryInventory[p.equippedAccessoryId] =
        (this.save.accessoryInventory[p.equippedAccessoryId] || 0) + 1;
      p.equippedAccessoryId = null;
    }
    if (accessoryId) {
      const stock = this.save.accessoryInventory[accessoryId] || 0;
      if (stock <= 0) {
        this.notify('No tienes ese accesorio. Fabrícalo en el Taller de Accesorios.');
        return;
      }
      const def = ACCESSORY_MAP.get(accessoryId);
      this.save.accessoryInventory[accessoryId] = stock - 1;
      p.equippedAccessoryId = accessoryId;
      if (def) {
        p.happiness = Math.min(100, p.happiness + def.moodBonus);
        p.speechText = `¡Me encanta mi ${def.name}! ★`;
        p.speechTimer = 6;
      }
      this.spawnBurst(p.x, p.y, '★', def?.badgeColor || '#fde047', 6);
    }
    this.refreshAllCompatibilities();
    sanctuaryAudio.tap();
    this.persist();
    this.emit();
  }

  giveDirectTreat(petUid: string, materialId: string) {
    const p = this.save.pokemon.find((x) => x.uid === petUid);
    const mat = MATERIAL_MAP.get(materialId);
    if (!p || !mat?.directTreat) return;
    const stock = this.save.materialInventory[materialId] || 0;
    if (stock <= 0) return;

    this.save.materialInventory[materialId] = stock - 1;
    p.hunger = Math.min(100, p.hunger + mat.directTreat.hunger);
    p.happiness = Math.min(100, p.happiness + mat.directTreat.happiness);
    p.stress = Math.max(0, p.stress - mat.directTreat.stressRelief);
    p.bond = Math.min(100, p.bond + 4);
    p.evolutionPoints = (p.evolutionPoints || 0) + 5;
    p.speechText = `¡Mmm! ¡${mat.name} fresca! ♥`;
    p.speechTimer = 5;
    this.spawnBurst(p.x, p.y, '♥', mat.color, 5);
    this.emitReward(14, 6, mat.name, p.x, p.y);
    sanctuaryAudio.feed(true);
    this.persist();
    this.emit();
  }

  // --- HAY DAY CROPS (16 LEVEL-UNLOCKED PLOTS) & 7 PRODUCTION BUILDINGS ---

  unlockCropPlot(index: number) {
    const plot = this.save.cropPlots[index];
    if (!plot || plot.unlocked) return;
    const minLvl = CROP_PLOT_UNLOCK_LEVELS[index] ?? 1;
    const cost = CROP_PLOT_UNLOCK_COSTS[index] ?? 300;
    if (this.save.level < minLvl) {
      this.notify(`La parcela #${index + 1} se desbloquea en Nivel ${minLvl}.`);
      return;
    }
    if (this.save.coins < cost) {
      this.notify(`Necesitas ${cost} monedas para arar la parcela #${index + 1}.`);
      return;
    }
    this.save.coins -= cost;
    plot.unlocked = true;
    sanctuaryAudio.upgrade();
    const col = FARM_PLOT_ORIGIN.col + (index % FARM_PLOT_COLS);
    const row = FARM_PLOT_ORIGIN.row + Math.floor(index / FARM_PLOT_COLS);
    this.emitReward(18, 0, `Parcela #${index + 1}`, (col + 0.5) * TILE_PX, (row + 0.5) * TILE_PX);
    this.notify(`¡Parcela #${index + 1} lista para plantar!`);
    this.persist();
    this.emit();
  }

  plantCrop(index: number, cropId: string) {
    const plot = this.save.cropPlots[index];
    const def = CROP_MAP.get(cropId);
    if (!plot || !plot.unlocked || plot.cropId || !def) return;
    if (this.save.level < def.minLevel) {
      this.notify(`${def.name} requiere Nivel ${def.minLevel}.`);
      return;
    }
    if (this.save.coins < def.seedPrice) {
      this.notify(`Necesitas ${def.seedPrice} monedas para semillas de ${def.name}.`);
      return;
    }
    this.save.coins -= def.seedPrice;
    plot.cropId = cropId;
    plot.elapsedSec = 0;
    plot.durationSec = def.growSec;
    plot.ready = false;
    sanctuaryAudio.tap();
    this.persist();
    this.emit();
  }

  harvestCrop(index: number): boolean {
    const plot = this.save.cropPlots[index];
    if (!plot || !plot.unlocked || !plot.cropId || !plot.ready) return false;
    const def = CROP_MAP.get(plot.cropId);
    if (!def) return false;
    const extraCrop = this.save.dailyBonusId === 'harvest_bounty' ? 1 : 0;
    const totalYield = def.yieldQty + extraCrop;
    this.save.materialInventory[def.materialId] =
      (this.save.materialInventory[def.materialId] || 0) + totalYield;
    plot.cropId = null;
    plot.elapsedSec = 0;
    plot.durationSec = 0;
    plot.ready = false;
    this.save.stats.harvestedCropsCount += 1;
    this.incrementDailyMission('harvest', 1);
    sanctuaryAudio.harvest();
    const col = FARM_PLOT_ORIGIN.col + (index % FARM_PLOT_COLS);
    const row = FARM_PLOT_ORIGIN.row + Math.floor(index / FARM_PLOT_COLS);
    const wx = (col + 0.5) * TILE_PX;
    const wy = (row + 0.5) * TILE_PX;
    this.spawnBurst(wx, wy, `+${totalYield}`, def.color, 4);
    this.emitReward(def.xpReward, 0, `+${totalYield} ${def.name}`, wx, wy);
    this.maybeTriggerStowaway(`la cosecha de ${def.name}`);
    this.persist();
    this.emit();
    return true;
  }

  harvestAllCrops() {
    let total = 0;
    let totalXp = 0;
    let plotsHarvested = 0;
    for (const plot of this.save.cropPlots) {
      if (plot.unlocked && plot.cropId && plot.ready) {
        const def = CROP_MAP.get(plot.cropId);
        if (def) {
          this.save.materialInventory[def.materialId] =
            (this.save.materialInventory[def.materialId] || 0) + def.yieldQty;
          plot.cropId = null;
          plot.elapsedSec = 0;
          plot.durationSec = 0;
          plot.ready = false;
          this.save.stats.harvestedCropsCount += 1;
          plotsHarvested += 1;
          total += def.yieldQty;
          totalXp += def.xpReward;
        }
      }
    }
    if (total > 0) {
      this.incrementDailyMission('harvest', plotsHarvested);
      const wx = (FARM_PLOT_ORIGIN.col + 2) * TILE_PX;
      const wy = (FARM_PLOT_ORIGIN.row + 2) * TILE_PX;
      this.emitReward(totalXp, 0, `+${total} Cosecha`, wx, wy);
      sanctuaryAudio.harvest();
      this.notify(`¡Cosecha recogida! +${total} cultivos guardados en tu almacén.`);
      this.persist();
      this.emit();
    }
  }

  canAffordMachine(machineId: MachineId): boolean {
    const def = MACHINE_MAP.get(machineId);
    if (!def) return false;
    if (this.save.level < def.minLevel || this.save.coins < def.buildCostCoins) return false;
    for (const req of def.buildMaterials) {
      if ((this.save.materialInventory[req.materialId] || 0) < req.qty) return false;
    }
    return true;
  }

  private findFreeSpotForBuilding(wT: number, hT: number): { col: number; row: number } | null {
    // Search open central meadow first (cols 40..60, rows 28..33), then wider central sector
    for (let r = 28; r <= 33; r++) {
      for (let c = 40; c <= 60; c++) {
        if (this.canPlaceFootprint(c, r, wT, hT)) return { col: c, row: r };
      }
    }
    const c0 = SECTOR_COLS;
    const r0 = SECTOR_ROWS;
    for (let r = r0 + 1; r < r0 + SECTOR_ROWS - hT; r++) {
      for (let c = c0 + 1; c < c0 + SECTOR_COLS - wT; c++) {
        if (this.canPlaceFootprint(c, r, wT, hT)) return { col: c, row: r };
      }
    }
    return null;
  }

  buildMachine(machineId: MachineId) {
    const def = MACHINE_MAP.get(machineId);
    const st = this.save.machines[machineId];
    if (!def || !st || st.built) return;
    if (this.save.level < def.minLevel) {
      this.notify(`${def.name} requiere Nivel ${def.minLevel}.`);
      return;
    }
    if (this.save.coins < def.buildCostCoins) {
      this.notify(`Necesitas ${def.buildCostCoins} monedas para construir ${def.name}.`);
      return;
    }
    for (const req of def.buildMaterials) {
      if ((this.save.materialInventory[req.materialId] || 0) < req.qty) {
        const matName = MATERIAL_MAP.get(req.materialId)?.name || req.materialId;
        this.notify(`Te falta ${req.qty}× ${matName} para construir ${def.name}.`);
        return;
      }
    }
    this.save.coins -= def.buildCostCoins;
    for (const req of def.buildMaterials) {
      this.save.materialInventory[req.materialId] =
        (this.save.materialInventory[req.materialId] || 0) - req.qty;
    }
    st.built = true;

    // Also place its standalone pixel-art building onto the map if not already placed!
    const alreadyPlaced = this.save.objects.some((o) => o.propId === def.buildingPropId);
    const propDef = PROP_MAP.get(def.buildingPropId);
    if (!alreadyPlaced && propDef) {
      const spot = this.findFreeSpotForBuilding(propDef.widthTiles, propDef.heightTiles);
      if (spot) {
        this.save.objects.push({
          uid: `fac_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
          propId: def.buildingPropId,
          col: spot.col,
          row: spot.row,
        });
        this.focusWorldCoords(spot.col + 1, spot.row + 1);
      } else {
        this.save.decorInventory[def.buildingPropId] =
          (this.save.decorInventory[def.buildingPropId] || 0) + 1;
      }
    }

    const pos = this.getBuildingWorldCenter(def.buildingPropId);
    sanctuaryAudio.upgrade();
    this.emitReward(65, 0, def.name, pos.x, pos.y);
    this.notify(`¡${def.name} construido en tu mapa! Puedes moverlo cuando quieras en Construir.`);
    this.persist();
    this.emit();
  }

  startMachineRecipe(machineId: MachineId, recipeId: string) {
    const st = this.save.machines[machineId];
    const rec = RECIPE_MAP.get(recipeId);
    if (!st || !st.built || !rec || rec.machineId !== machineId) return;
    if (st.jobs.length >= 3) {
      this.notify('Cola llena (máx. 3 espacios). Recoge los productos terminados.');
      return;
    }
    for (const ing of rec.ingredients) {
      if ((this.save.materialInventory[ing.materialId] || 0) < ing.qty) {
        const matName = MATERIAL_MAP.get(ing.materialId)?.name || ing.materialId;
        this.notify(`Necesitas ${ing.qty}× ${matName} para fabricar ${rec.name}.`);
        return;
      }
    }
    for (const ing of rec.ingredients) {
      this.save.materialInventory[ing.materialId] =
        (this.save.materialInventory[ing.materialId] || 0) - ing.qty;
    }
    st.jobs.push({
      uid: `job_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      recipeId: rec.id,
      elapsedSec: 0,
      durationSec: rec.durationSec,
      ready: false,
    });
    sanctuaryAudio.tap();
    this.notify(`Fabricando ${rec.name} (${formatDurationHMS(rec.durationSec)})...`);
    this.persist();
    this.emit();
  }

  collectMachineJob(machineId: MachineId, jobUid: string): boolean {
    const st = this.save.machines[machineId];
    if (!st) return false;
    const idx = st.jobs.findIndex((j) => j.uid === jobUid && j.ready);
    if (idx === -1) return false;
    const job = st.jobs[idx];
    const rec = RECIPE_MAP.get(job.recipeId);
    st.jobs.splice(idx, 1);
    if (!rec) return false;

    if (rec.outputKind === 'food') {
      this.save.foodInventory[rec.outputId] =
        (this.save.foodInventory[rec.outputId] || 0) + rec.outputQty;
    } else if (rec.outputKind === 'material') {
      this.save.materialInventory[rec.outputId] =
        (this.save.materialInventory[rec.outputId] || 0) + rec.outputQty;
    } else if (rec.outputKind === 'medicine') {
      const mId = rec.outputId as MedicineId;
      this.save.medicineInventory[mId] = (this.save.medicineInventory[mId] || 0) + rec.outputQty;
    } else if (rec.outputKind === 'ball') {
      const bId = rec.outputId as BallId;
      this.save.ballInventory[bId] = (this.save.ballInventory[bId] || 0) + rec.outputQty;
    } else if (rec.outputKind === 'accessory') {
      this.save.accessoryInventory[rec.outputId] =
        (this.save.accessoryInventory[rec.outputId] || 0) + rec.outputQty;
    } else if (rec.outputKind === 'prop') {
      this.save.decorInventory[rec.outputId] =
        (this.save.decorInventory[rec.outputId] || 0) + rec.outputQty;
    }
    this.save.stats.craftedItemsCount += 1;
    this.incrementDailyMission('bake', 1);
    const mDef = MACHINE_MAP.get(machineId);
    const pos = mDef ? this.getBuildingWorldCenter(mDef.buildingPropId) : { x: this.camX, y: this.camY };
    this.spawnBurst(pos.x, pos.y, `+${rec.outputQty}`, mDef?.accent || '#fde047', 6);
    this.emitReward(rec.xpReward, 0, `${rec.outputQty}× ${rec.name}`, pos.x, pos.y);
    sanctuaryAudio.harvest();
    this.notify(`¡Recogiste ${rec.outputQty}× ${rec.name}!`);
    this.maybeTriggerStowaway(mDef?.name || 'el taller');
    this.persist();
    this.emit();
    return true;
  }

  collectReadyFromBuildingProp(propId: string): boolean {
    const mDef = MACHINE_BY_BUILDING_PROP.get(propId);
    if (!mDef) return false;
    const st = this.save.machines[mDef.id];
    if (!st?.built) return false;
    const readyJobs = st.jobs.filter((j) => j.ready);
    if (readyJobs.length === 0) return false;
    for (const j of readyJobs) {
      this.collectMachineJob(mDef.id, j.uid);
    }
    return true;
  }

  // --- HOTEL POKÉMON (SAME-FAMILY BREEDING!), GUARDERÍA SOCIAL & EXPENDEDORA MISTERIOSA ---

  startHotelBreeding(uidA: string, uidB: string) {
    if (this.save.hotelBreeding) {
      this.notify('El Hotel Pokémon ya tiene una pareja alojada.');
      return;
    }
    if (uidA === uidB) {
      this.notify('Elige dos Pokémon distintos de la misma familia.');
      return;
    }
    const petA = this.save.pokemon.find((p) => p.uid === uidA);
    const petB = this.save.pokemon.find((p) => p.uid === uidB);
    if (!petA || !petB) return;
    if (this.isPetBusy(uidA) || this.isPetBusy(uidB)) {
      this.notify('Uno de los Pokémon está ocupado en otra actividad.');
      return;
    }
    if (petA.health !== 'sano' || petB.health !== 'sano') {
      this.notify('Ambos Pokémon deben estar completamente sanos para entrar al Hotel.');
      return;
    }
    const lineA = getFamilyEvolutionLine(petA.dex);
    const lineB = getFamilyEvolutionLine(petB.dex);
    const baseDexA = lineA.stage1 || petA.dex;
    const baseDexB = lineB.stage1 || petB.dex;
    if (baseDexA !== baseDexB) {
      this.notify('¡Deben pertenecer a la misma especie o familia evolutiva (ej: Pikachu + Raichu)!');
      return;
    }
    const cost = 450;
    if (this.save.coins < cost) {
      this.notify(`La estancia romántica en el Hotel Pokémon cuesta ${cost} monedas.`);
      return;
    }
    this.save.coins -= cost;
    const now = Date.now();
    this.save.hotelBreeding = {
      parentAUid: uidA,
      parentBUid: uidB,
      speciesDex: baseDexA,
      startedAtMs: now,
      endsAtMs: now + 10 * 60_000, // 10 real minutes!
      ready: false,
    };
    sanctuaryAudio.upgrade();
    this.notify(
      `🏨 ${petA.nickname} y ${petB.nickname} se alojan en el Hotel Pokémon (10 min reales) para criar un ${POKEDEX_MAP.get(baseDexA)?.name || 'bebé'}!`
    );
    this.persist();
    this.emit();
  }

  claimHotelBaby(customName?: string) {
    const hb = this.save.hotelBreeding;
    if (!hb) return;
    const now = Date.now();
    if (now < hb.endsAtMs) {
      this.notify(`Aún están descansando en el Hotel (${formatDurationHMS((hb.endsAtMs - now) / 1000)}).`);
      return;
    }
    this.recomputeEnclosures();
    if (this.enclosures.length === 0) {
      this.notify('Construye primero un recinto vallado para alojar a la nueva cría.');
      return;
    }

    const sp = POKEDEX_MAP.get(hb.speciesDex);
    const parentA = this.save.pokemon.find((p) => p.uid === hb.parentAUid);
    const parentB = this.save.pokemon.find((p) => p.uid === hb.parentBUid);
    const buffs = this.getBuffs();
    const shinyParentsBoost = parentA?.isShiny || parentB?.isShiny ? 2.5 : 1;
    const isShiny = Math.random() < 0.025 * buffs.shinyMult * shinyParentsBoost;

    const tempPet = createFarmPokemon(hb.speciesDex);
    const enc =
      (parentA?.enclosureId ? this.enclosures.find((e) => e.id === parentA.enclosureId) : null) ||
      this.enclosures.find((e) => e.dominantTheme === tempPet.preferredTheme) ||
      this.enclosures[0];
    const pt = pickPointInsideEnclosure(enc, this.save, sp?.types.includes('agua') || false);

    const baby = createFarmPokemon(hb.speciesDex, {
      nickname: customName?.trim() || sp?.name || 'Cría',
      isShiny,
      enclosureId: enc.id,
      x: pt.x,
      y: pt.y,
      bond: 36,
    });
    baby.speechText = '¡Acabo de nacer en el Hotel! ♥';
    baby.speechTimer = 10;

    this.save.pokemon.push(baby);
    this.save.hotelBreeding = null;
    this.save.stats.hatchedCount += 1;
    if (isShiny) this.save.stats.shinyFoundCount += 1;

    // Parents also get closer!
    if (parentA && parentB) {
      const key = friendshipPairKey(parentA.uid, parentB.uid);
      this.save.petFriendships[key] = Math.min(100, (this.save.petFriendships[key] || 0) + 40);
      parentA.happiness = Math.min(100, parentA.happiness + 18);
      parentB.happiness = Math.min(100, parentB.happiness + 18);
    }

    this.recordAlbumMoment(
      baby.dex,
      baby.isShiny,
      'hotel_bred',
      `🏨 Nacimiento de ${baby.nickname}${isShiny ? ' ★SHINY' : ''}`,
      `Nacido en el Hotel Pokémon${parentA && parentB ? ` de ${parentA.nickname} y ${parentB.nickname}` : ''}.`
    );

    void loadPokemonSprites(baby.dex, baby.isShiny);
    this.refreshAllCompatibilities();
    const pos = this.getBuildingWorldCenter('pokemon_hotel');
    this.spawnBurst(pos.x, pos.y, '♥', '#f472b6', 14);
    this.emitReward(isShiny ? 180 : 85, 0, `¡${baby.nickname}!`, pos.x, pos.y);
    sanctuaryAudio.upgrade();
    this.notify(
      isShiny
        ? `★ ¡MILAGRO EN EL HOTEL! ¡Nació ${baby.nickname} SHINY!`
        : `🏨 ¡Bienvenido ${baby.nickname}! Ya vive feliz en tu recinto ${enc.dominantTheme}.`
    );
    this.persist();
    this.emit();
  }

  startSocialNursery(petUids: string[]) {
    if (this.save.socialNursery) {
      this.notify('Ya hay un grupo socializando en la Guardería Social.');
      return;
    }
    const unique = Array.from(new Set(petUids)).filter((uid) => {
      const p = this.save.pokemon.find((x) => x.uid === uid);
      return p && !this.isPetBusy(uid) && p.health === 'sano';
    });
    if (unique.length < 2 || unique.length > 4) {
      this.notify('Elige entre 2 y 4 Pokémon sanos y libres para jugar juntos.');
      return;
    }
    const cost = 120;
    if (this.save.coins < cost) {
      this.notify(`La sesión en la Guardería Social cuesta ${cost} monedas.`);
      return;
    }
    this.save.coins -= cost;
    const now = Date.now();
    this.save.socialNursery = {
      petUids: unique,
      startedAtMs: now,
      endsAtMs: now + 3 * 60_000, // 3 real minutes!
    };
    sanctuaryAudio.play();
    this.notify(`🤝 ${unique.length} Pokémon entraron a la Guardería Social (3 min reales) para hacerse amigos.`);
    this.persist();
    this.emit();
  }

  finishSocialNursery() {
    const sn = this.save.socialNursery;
    if (!sn) return;
    const now = Date.now();
    if (now < sn.endsAtMs) {
      this.notify(`Siguen jugando juntos (${formatDurationHMS((sn.endsAtMs - now) / 1000)}).`);
      return;
    }
    const uids = sn.petUids.filter((u) => this.save.pokemon.some((p) => p.uid === u));
    for (let i = 0; i < uids.length; i++) {
      for (let j = i + 1; j < uids.length; j++) {
        const petA = this.save.pokemon.find((x) => x.uid === uids[i]);
        const petB = this.save.pokemon.find((x) => x.uid === uids[j]);
        const key = friendshipPairKey(uids[i], uids[j]);
        const base =
          petA && petB ? getEffectivePairScore(this.save, petA, petB) : this.save.petFriendships[key] || 0;
        const gain = 30 + Math.floor(Math.random() * 11);
        this.save.petFriendships[key] = Math.max(-100, Math.min(100, base + gain));
      }
    }
    for (const uid of uids) {
      const p = this.save.pokemon.find((x) => x.uid === uid);
      if (!p) continue;
      p.stress = Math.max(0, p.stress - 28);
      p.happiness = Math.min(100, p.happiness + 22);
      p.bond = Math.min(100, p.bond + 8);
      p.speechText = '¡Hice muy buenos amigos! ♥';
      p.speechTimer = 9;
      this.spawnBurst(p.x, p.y, '♥', '#f472b6', 5);
    }
    this.save.socialNursery = null;
    this.refreshAllCompatibilities();
    const pos = this.getBuildingWorldCenter('social_nursery');
    this.emitReward(55, 0, '¡Amistad +!', pos.x, pos.y);
    sanctuaryAudio.upgrade();
    this.notify('🤝 ¡Sesión social completada! Su amistad subió mucho y ya convivirán en paz.');
    this.persist();
    this.emit();
  }

  spinMysteryVending(payment: 'coins' | 'berries' | 'scrap'): MysteryVendingResult | null {
    if (payment === 'coins') {
      if (this.save.coins < 280) {
        this.notify('Necesitas 280 monedas para girar la Expendedora Misteriosa.');
        return null;
      }
      this.save.coins -= 280;
    } else if (payment === 'berries') {
      const berryIds = ['fresa_campo', 'blueberries', 'baya_estrella', 'bayas_secas'];
      const total = berryIds.reduce((s, id) => s + (this.save.materialInventory[id] || 0), 0);
      if (total < 3) {
        this.notify('Necesitas 3 bayas (Fresas, Arándanos, Bayas Estrella o Secas) para usar la Expendedora.');
        return null;
      }
      let rem = 3;
      for (const id of berryIds) {
        const have = this.save.materialInventory[id] || 0;
        const take = Math.min(have, rem);
        if (take > 0) {
          this.save.materialInventory[id] = have - take;
          rem -= take;
        }
        if (rem <= 0) break;
      }
    } else {
      const scrapHave = this.save.materialInventory['chatarra_antigua'] || 0;
      if (scrapHave < 2) {
        this.notify('Necesitas 2× Chatarra Antigua (del Aserradero o expediciones) para probar suerte.');
        return null;
      }
      this.save.materialInventory['chatarra_antigua'] = scrapHave - 2;
    }

    this.save.vendingSpinsCount += 1;
    const roll = Math.random();
    let res: MysteryVendingResult;

    if (roll < 0.015) {
      this.save.ballInventory.masterball = (this.save.ballInventory.masterball || 0) + 1;
      res = {
        title: '¡MASTER BALL LEGENDARIA!',
        subtitle: 'La máquina chisporroteó en violeta y escupió el tesoro máximo.',
        rarity: 'tesoro',
        iconKind: 'ball',
        iconId: 'masterball',
        qty: 1,
      };
    } else if (roll < 0.095) {
      this.save.ballInventory.ultraball = (this.save.ballInventory.ultraball || 0) + 2;
      res = {
        title: '¡2× Ultra Ball Sorpresa!',
        subtitle: 'Cápsula dorada perfecta para la Zona Salvaje.',
        rarity: 'raro',
        iconKind: 'ball',
        iconId: 'ultraball',
        qty: 2,
      };
    } else if (roll < 0.195 && this.save.level >= FEATURE_UNLOCK_LEVELS.clothing_shop) {
      const pool = CLOTHING_ITEMS.filter((c) => c.minLevel <= this.save.level);
      const picked = pool[Math.floor(Math.random() * pool.length)] || CLOTHING_ITEMS[0];
      this.save.clothingInventory[picked.id] = (this.save.clothingInventory[picked.id] || 0) + 1;
      res = {
        title: `¡Prenda: ${picked.name}!`,
        subtitle: 'Un estilismo inesperado salido directamente del gachapon.',
        rarity: 'raro',
        iconKind: 'clothing',
        iconId: picked.id,
        qty: 1,
      };
    } else if (roll < 0.285) {
      this.save.coins += 620;
      res = {
        title: '¡Bote de 620 Monedas!',
        subtitle: '¡CLING CLING CLING! Lluvia de monedas de oro.',
        rarity: 'tesoro',
        iconKind: 'coins',
        qty: 620,
      };
    } else if (roll < 0.455) {
      const rareMats = ['jalea_real', 'baya_dorada', 'polvo_estelar', 'miel_dorada'];
      const matId = rareMats[Math.floor(Math.random() * rareMats.length)];
      const matName = MATERIAL_MAP.get(matId)?.name || matId;
      this.save.materialInventory[matId] = (this.save.materialInventory[matId] || 0) + 2;
      res = {
        title: `2× ${matName}`,
        subtitle: 'Ingrediente gourmet rarísimo recién empaquetado.',
        rarity: 'raro',
        iconKind: 'material',
        iconId: matId,
        qty: 2,
      };
    } else if (roll < 0.635) {
      const millMats = ['harina_trigo', 'azucar_refinado', 'polvo_baya', 'madera_pulida'];
      const matId = millMats[Math.floor(Math.random() * millMats.length)];
      const matName = MATERIAL_MAP.get(matId)?.name || matId;
      this.save.materialInventory[matId] = (this.save.materialInventory[matId] || 0) + 3;
      res = {
        title: `3× ${matName}`,
        subtitle: '¡Directo al cofre de ingredientes de tu granja!',
        rarity: 'bueno',
        iconKind: 'material',
        iconId: matId,
        qty: 3,
      };
    } else if (roll < 0.815) {
      if (Math.random() < 0.5) {
        this.save.medicineInventory.caramelo = (this.save.medicineInventory.caramelo || 0) + 2;
        res = {
          title: '2× Caramelo Vínculo',
          subtitle: 'Dulces brillantes que alegran a cualquier Pokémon.',
          rarity: 'bueno',
          iconKind: 'medicine',
          iconId: 'caramelo',
          qty: 2,
        };
      } else {
        this.save.medicineInventory.superpocion = (this.save.medicineInventory.superpocion || 0) + 1;
        res = {
          title: '1× Superpoción',
          subtitle: 'Siempre viene bien tener una reserva médica.',
          rarity: 'bueno',
          iconKind: 'medicine',
          iconId: 'superpocion',
          qty: 1,
        };
      }
    } else {
      const funnyItems = [
        'Cuchara Doblada de Kadabra',
        'Calcetín Solitario de Snorlax',
        'Piedra que Parece un Geodude',
        'Tapa Dorada de Refresco Antiguo',
      ];
      const gag = funnyItems[Math.floor(Math.random() * funnyItems.length)];
      this.emitReward(45, 35, '¡Sorpresa!');
      res = {
        title: gag,
        subtitle: '¡Objeto chistoso de colección! Te dio +45 XP y +35 monedas por la risa.',
        rarity: 'gracioso',
        iconKind: 'xp',
        qty: 45,
      };
    }

    const pos = this.getBuildingWorldCenter('mystery_vending');
    this.spawnBurst(
      pos.x,
      pos.y,
      res.rarity === 'tesoro' ? '★' : res.rarity === 'gracioso' ? '!' : '✦',
      res.rarity === 'tesoro' ? '#fde047' : '#f472b6',
      10
    );
    if (res.rarity === 'tesoro' || res.rarity === 'raro') {
      sanctuaryAudio.upgrade();
    } else {
      sanctuaryAudio.harvest();
    }
    this.persist();
    this.emit();
    return res;
  }

  collectPokemonDrop(uid: string): boolean {
    const p = this.save.pokemon.find((x) => x.uid === uid);
    if (!p || p.dropReadyQty <= 0) return false;
    const qty = p.dropReadyQty;
    const mat = MATERIAL_MAP.get(p.dropMaterialId);
    this.save.materialInventory[p.dropMaterialId] =
      (this.save.materialInventory[p.dropMaterialId] || 0) + qty;
    p.dropReadyQty = 0;
    this.save.stats.collectedDropsCount += qty;
    this.incrementDailyMission('harvest', qty);
    sanctuaryAudio.harvest();
    this.spawnBurst(p.x, p.y, `+${qty}`, mat?.color || '#fde047', 5);
    this.emitReward(12 * qty, 0, `+${qty} ${mat?.name || 'Recurso'}`, p.x, p.y);
    this.tryFulfillRequest(p, 'harvest');
    this.persist();
    this.emit();
    return true;
  }

  collectAllPokemonDrops() {
    let total = 0;
    for (const p of this.save.pokemon) {
      if (p.dropReadyQty > 0) {
        const qty = p.dropReadyQty;
        this.save.materialInventory[p.dropMaterialId] =
          (this.save.materialInventory[p.dropMaterialId] || 0) + qty;
        p.dropReadyQty = 0;
        this.save.stats.collectedDropsCount += qty;
        total += qty;
        this.tryFulfillRequest(p, 'harvest');
        this.spawnBurst(p.x, p.y, `+${qty}`, MATERIAL_MAP.get(p.dropMaterialId)?.color || '#fde047', 4);
      }
    }
    if (total > 0) {
      this.incrementDailyMission('harvest', total);
      this.emitReward(total * 10, 0, `+${total} Recursos`);
      sanctuaryAudio.harvest();
      this.notify(`¡Recogiste ${total} recursos producidos por tus Pokémon!`);
      this.persist();
      this.emit();
    }
  }

  sellMaterial(materialId: string, qty = 1) {
    const mat = MATERIAL_MAP.get(materialId);
    const have = this.save.materialInventory[materialId] || 0;
    if (!mat || have < qty) return;
    this.save.materialInventory[materialId] = have - qty;
    const earned = mat.sellPrice * qty;
    this.incrementDailyMission('sell', qty);
    this.emitReward(2 * qty, earned, `Venta ${mat.name}`);
    sanctuaryAudio.tap();
    this.persist();
    this.emit();
  }

  sellFood(foodId: string, qty = 1) {
    const food = FOOD_MAP.get(foodId);
    const have = this.save.foodInventory[foodId] || 0;
    if (!food || have < qty) return;
    this.save.foodInventory[foodId] = have - qty;
    const mult = this.save.dailyBonusId === 'bakery_double' ? 2 : 1;
    const earned = food.sellPrice * qty * mult;
    this.incrementDailyMission('sell', qty);
    this.emitReward(3 * qty, earned, `Venta ${food.name}`);
    sanctuaryAudio.harvest();
    this.persist();
    this.emit();
  }

  // --- GROUND FARM COLLECTIBLES (FREE COINS, GOLDEN BERRIES, MUSHROOMS, CLOVERS, WIND LEAVES & RAINBOW SHARDS!) ---

  private spawnFarmCollectible(emitNow = true, forcedKind?: FarmCollectibleKind) {
    if (!this.save.farmCollectibles) this.save.farmCollectibles = [];
    if (this.save.farmCollectibles.length >= 7) return;

    const unlockedSectors = this.save.sectors.filter((s) => s.unlocked);
    if (unlockedSectors.length === 0) return;

    const kinds: FarmCollectibleKind[] =
      this.save.weather === 'viento'
        ? ['wind_leaf', 'wind_leaf', 'golden_berry', 'coin_pile']
        : this.save.weather === 'arcoiris'
        ? ['rainbow_shard', 'coin_pile', 'clover', 'golden_berry']
        : ['coin_pile', 'golden_berry', 'mushroom', 'clover'];

    for (let attempt = 0; attempt < 28; attempt++) {
      const sec = unlockedSectors[Math.floor(Math.random() * unlockedSectors.length)];
      const col = sec.gridX * SECTOR_COLS + 2 + Math.floor(Math.random() * (SECTOR_COLS - 4));
      const row = sec.gridY * SECTOR_ROWS + 2 + Math.floor(Math.random() * (SECTOR_ROWS - 4));
      if (!isTileUnlocked(this.save, col, row)) continue;
      if (this.save.terrain[tileIndex(col, row)] === 'water') continue;
      if (this.save.fences[tileIndex(col, row)]) continue;
      if (this.isInFarmPlotArea(col, row)) continue;
      if (this.findObjectAtTile(col, row)) continue;
      if (this.save.farmCollectibles.some((c) => Math.hypot(c.col - col, c.row - row) < 3)) continue;

      const kind = forcedKind || kinds[Math.floor(Math.random() * kinds.length)];
      const item: FarmCollectible = {
        uid: `col_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        kind,
        col,
        row,
        x: (col + 0.5) * TILE_PX,
        y: (row + 0.5) * TILE_PX,
        spawnedAtMs: Date.now(),
      };
      this.save.farmCollectibles.push(item);
      if (emitNow) this.emit();
      return;
    }
  }

  collectFarmCollectible(uid: string): boolean {
    if (!this.save.farmCollectibles) return false;
    const idx = this.save.farmCollectibles.findIndex((c) => c.uid === uid);
    if (idx === -1) return false;
    const item = this.save.farmCollectibles[idx];
    this.save.farmCollectibles.splice(idx, 1);

    const bountyMult = this.save.dailyBonusId === 'harvest_bounty' ? 1.4 : 1;
    let coins = 32;
    let xp = 12;
    let label = 'Hallazgo';
    let bonusNote = '';
    if (item.kind === 'coin_pile') {
      coins = Math.round((26 + Math.floor(Math.random() * 24)) * bountyMult);
      xp = 10;
      label = '🪙 Monedas brillantes';
    } else if (item.kind === 'golden_berry') {
      coins = Math.round((30 + Math.floor(Math.random() * 24)) * bountyMult);
      xp = 14;
      const matId = Math.random() < 0.3 ? 'baya_estrella' : 'fresa_campo';
      this.save.materialInventory[matId] = (this.save.materialInventory[matId] || 0) + 1;
      label = '🍓 Baya Dorada';
      bonusNote = ` +1 ${MATERIAL_MAP.get(matId)?.name || 'Baya'}`;
    } else if (item.kind === 'mushroom') {
      coins = Math.round((22 + Math.floor(Math.random() * 18)) * bountyMult);
      xp = 12;
      this.save.materialInventory['hierba_menta'] = (this.save.materialInventory['hierba_menta'] || 0) + 1;
      label = '🍄 Seta del Valle';
      bonusNote = ' +1 Hierba Menta';
    } else if (item.kind === 'wind_leaf') {
      coins = Math.round((28 + Math.floor(Math.random() * 22)) * bountyMult);
      xp = 15;
      this.save.materialInventory['hoja_viento'] = (this.save.materialInventory['hoja_viento'] || 0) + 1;
      label = '🍃 Hoja de la Brisa';
      bonusNote = ' +1 Hoja de Viento';
    } else if (item.kind === 'rainbow_shard') {
      coins = Math.round((65 + Math.floor(Math.random() * 35)) * bountyMult);
      xp = 24;
      this.save.materialInventory['cristal_arcoiris'] =
        (this.save.materialInventory['cristal_arcoiris'] || 0) + 1;
      label = '🌈 Prisma Arcoíris';
      bonusNote = ' +1 Prisma Arcoíris';
    } else {
      coins = Math.round((34 + Math.floor(Math.random() * 26)) * bountyMult);
      xp = 16;
      label = '🍀 Trébol de la Suerte';
    }

    this.incrementDailyMission('collect', 1);
    this.spawnBurst(item.x, item.y, '✦', '#fde047', 7);
    this.emitReward(xp, coins, `${label}${bonusNote}`, item.x, item.y);
    sanctuaryAudio.harvest();
    this.notify(`✨ ¡Recogiste ${label}! (+${coins} monedas${bonusNote})`);
    this.persist();
    this.emit();
    return true;
  }

  // --- DAILY MISSIONS ("OBJETIVOS DE HOY") ---

  ensureDailyMissionsFresh() {
    const today = this.getTodayDateKey();
    if (
      this.save.dailyMissionsDate !== today ||
      !Array.isArray(this.save.dailyMissions) ||
      this.save.dailyMissions.length === 0
    ) {
      this.save.dailyMissionsDate = today;
      this.save.dailyMissions = generateDailyMissionsForDate(today, this.save.level);
    }
  }

  private incrementDailyMission(kind: DailyMissionKind, amount = 1) {
    this.ensureDailyMissionsFresh();
    if (!this.save.dailyMissions || amount <= 0) return;
    let newlyReadyTitle: string | null = null;
    for (const dm of this.save.dailyMissions) {
      if (dm.claimed || dm.kind !== kind || dm.progress >= dm.target) continue;
      dm.progress = Math.min(dm.target, dm.progress + amount);
      if (dm.progress >= dm.target) {
        newlyReadyTitle = dm.title;
      }
    }
    if (newlyReadyTitle) {
      this.notify(`🎯 ¡Objetivo de hoy completado: "${newlyReadyTitle}"! Reclámalo en Misiones.`);
    }
  }

  getClaimableDailyMissionCount(): number {
    this.ensureDailyMissionsFresh();
    return (this.save.dailyMissions || []).filter((dm) => !dm.claimed && dm.progress >= dm.target).length;
  }

  claimDailyMission(id: string) {
    this.ensureDailyMissionsFresh();
    const dm = (this.save.dailyMissions || []).find((m) => m.id === id);
    if (!dm || dm.claimed || dm.progress < dm.target) return;
    dm.claimed = true;
    this.emitReward(dm.rewardXp, dm.rewardCoins, `Objetivo: ${dm.title}`);
    sanctuaryAudio.upgrade();
    this.notify(`🎯 ¡Objetivo "${dm.title}" cobrado! +${dm.rewardCoins} monedas y +${dm.rewardXp} EXP.`);
    this.persist();
    this.emit();
  }

  // --- ALBUM / POKÉDEX SANCTUARY GRANTS ---

  getAlbumGrantStatus() {
    const claimedSp = new Set(this.save.claimedAlbumSpeciesDexes || []);
    const claimedSh = new Set(this.save.claimedAlbumShinyDexes || []);
    const claimedBond = new Set(this.save.claimedBondMilestones || []);

    const unclaimedSpecies = this.save.discoveredDexes.filter((d) => !claimedSp.has(d));
    const unclaimedShinies = this.save.discoveredShinyDexes.filter((d) => !claimedSh.has(d));
    const unclaimedBonds: Array<{
      key: string;
      petUid: string;
      nickname: string;
      dex: number;
      milestone: 50 | 100;
      coins: number;
    }> = [];

    for (const pet of this.save.pokemon) {
      if (pet.bond >= 50) {
        const k50 = `b50_${pet.uid}`;
        if (!claimedBond.has(k50)) {
          unclaimedBonds.push({
            key: k50,
            petUid: pet.uid,
            nickname: pet.nickname,
            dex: pet.dex,
            milestone: 50,
            coins: 85,
          });
        }
      }
      if (pet.bond >= 100) {
        const k100 = `b100_${pet.uid}`;
        if (!claimedBond.has(k100)) {
          unclaimedBonds.push({
            key: k100,
            petUid: pet.uid,
            nickname: pet.nickname,
            dex: pet.dex,
            milestone: 100,
            coins: 175,
          });
        }
      }
    }

    const totalCoins =
      unclaimedSpecies.length * 65 +
      unclaimedShinies.length * 220 +
      unclaimedBonds.reduce((s, b) => s + b.coins, 0);
    const totalCount = unclaimedSpecies.length + unclaimedShinies.length + unclaimedBonds.length;

    return { unclaimedSpecies, unclaimedShinies, unclaimedBonds, totalCoins, totalCount };
  }

  claimAlbumSpeciesGrant(dex: number) {
    if (!this.save.discoveredDexes.includes(dex)) return;
    if (!this.save.claimedAlbumSpeciesDexes) this.save.claimedAlbumSpeciesDexes = [];
    if (this.save.claimedAlbumSpeciesDexes.includes(dex)) return;
    this.save.claimedAlbumSpeciesDexes.push(dex);
    const name = POKEDEX_MAP.get(dex)?.name || `#${dex}`;
    this.emitReward(16, 65, `Beca ${name}`);
    sanctuaryAudio.upgrade();
    this.notify(`📖 Beca del Santuario cobrada por descubrir a ${name}: +65 monedas.`);
    this.persist();
    this.emit();
  }

  claimAlbumShinyGrant(dex: number) {
    if (!this.save.discoveredShinyDexes.includes(dex)) return;
    if (!this.save.claimedAlbumShinyDexes) this.save.claimedAlbumShinyDexes = [];
    if (this.save.claimedAlbumShinyDexes.includes(dex)) return;
    this.save.claimedAlbumShinyDexes.push(dex);
    const name = POKEDEX_MAP.get(dex)?.name || `#${dex}`;
    this.emitReward(45, 220, `Beca Shiny ${name}`);
    sanctuaryAudio.upgrade();
    this.notify(`✨ ¡Beca Shiny cobrada por ${name}: +220 monedas!`);
    this.persist();
    this.emit();
  }

  claimAlbumBondGrant(key: string) {
    const status = this.getAlbumGrantStatus();
    const match = status.unclaimedBonds.find((b) => b.key === key);
    if (!match) return;
    if (!this.save.claimedBondMilestones) this.save.claimedBondMilestones = [];
    if (this.save.claimedBondMilestones.includes(key)) return;
    this.save.claimedBondMilestones.push(key);
    this.emitReward(match.milestone === 100 ? 45 : 22, match.coins, `Vínculo ${match.nickname}`);
    sanctuaryAudio.upgrade();
    this.notify(
      `♥ ¡Beca de Vínculo (${match.milestone}/100) con ${match.nickname}: +${match.coins} monedas!`
    );
    this.persist();
    this.emit();
  }

  claimAllAlbumGrants() {
    const st = this.getAlbumGrantStatus();
    if (st.totalCount === 0) return;
    if (!this.save.claimedAlbumSpeciesDexes) this.save.claimedAlbumSpeciesDexes = [];
    if (!this.save.claimedAlbumShinyDexes) this.save.claimedAlbumShinyDexes = [];
    if (!this.save.claimedBondMilestones) this.save.claimedBondMilestones = [];

    for (const d of st.unclaimedSpecies) this.save.claimedAlbumSpeciesDexes.push(d);
    for (const d of st.unclaimedShinies) this.save.claimedAlbumShinyDexes.push(d);
    for (const b of st.unclaimedBonds) this.save.claimedBondMilestones.push(b.key);

    const totalXp = st.unclaimedSpecies.length * 16 + st.unclaimedShinies.length * 45 + st.unclaimedBonds.length * 25;
    this.emitReward(totalXp, st.totalCoins, 'Becas del Álbum');
    sanctuaryAudio.upgrade();
    this.notify(
      `📖 ¡Cobraste ${st.totalCount} becas del Álbum! +${st.totalCoins} monedas y +${totalXp} EXP.`
    );
    this.persist();
    this.emit();
  }

  // --- Player House Interior Customization ---

  private canPlaceInterior(
    col: number,
    row: number,
    wT: number,
    hT: number,
    wallMounted: boolean,
    rugLayer: boolean,
    ignoreUid?: string
  ): boolean {
    if (col < 0 || col + wT > HOUSE_COLS) return false;
    if (wallMounted) {
      if (row < 0 || row + hT > HOUSE_WALL_ROWS) return false;
      if ((col < 4 && col + wT > 2) || (col < 14 && col + wT > 12)) return false;
    } else {
      if (row < HOUSE_WALL_ROWS || row + hT > HOUSE_ROWS) return false;
      if (!rugLayer && col < 9 && col + wT > 7 && row + hT > HOUSE_ROWS - 1) return false;
    }

    for (const item of this.save.house.items) {
      if (ignoreUid && item.uid === ignoreUid) continue;
      const def = INTERIOR_ITEM_MAP.get(item.itemId);
      if (!def) continue;
      if (Boolean(def.rugLayer) !== rugLayer) continue;
      if (Boolean(def.wallMounted) !== wallMounted) continue;
      const overlap =
        col < item.col + def.widthTiles &&
        col + wT > item.col &&
        row < item.row + def.heightTiles &&
        row + hT > item.row;
      if (overlap) return false;
    }
    return true;
  }

  private findInteriorItemAt(col: number, row: number) {
    for (const passRug of [false, true]) {
      for (let i = this.save.house.items.length - 1; i >= 0; i--) {
        const item = this.save.house.items[i];
        const def = INTERIOR_ITEM_MAP.get(item.itemId);
        if (!def || Boolean(def.rugLayer) !== passRug) continue;
        if (
          col >= item.col &&
          col < item.col + def.widthTiles &&
          row >= item.row &&
          row < item.row + def.heightTiles
        ) {
          return item;
        }
      }
    }
    return null;
  }

  private placeInteriorItemAt(col: number, row: number, itemId: string, colorId?: FurnitureColorId) {
    const def = INTERIOR_ITEM_MAP.get(itemId);
    if (!def) return;
    if (
      !this.canPlaceInterior(
        col,
        row,
        def.widthTiles,
        def.heightTiles,
        Boolean(def.wallMounted),
        Boolean(def.rugLayer)
      )
    ) {
      this.notify(
        def.wallMounted
          ? 'Los cuadros y carteles van en la pared libre (sin tapar ventanas).'
          : 'Espacio ocupado o fuera del suelo. Prueba otra casilla.'
      );
      return;
    }

    const uid = `hi_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const stock = this.save.interiorInventory[itemId] || 0;
    if (this.houseBuildDraft) {
      if (stock > 0) {
        this.save.interiorInventory[itemId] = stock - 1;
      } else {
        this.houseBuildDraft.pendingCost += def.price;
        this.houseBuildDraft.paidItemUids[uid] = def.price;
      }
      this.houseBuildDraft.hasChanges = true;
      this.houseBuildDraft.pendingXp += 10;
    } else if (stock > 0) {
      this.save.interiorInventory[itemId] = stock - 1;
    } else if (this.save.coins >= def.price) {
      this.save.coins -= def.price;
      this.emitReward(10, 0, def.name);
    } else {
      this.notify(`Necesitas ${def.price} monedas o comprarlo en la Tienda de Interiores.`);
      return;
    }

    this.save.house.items.push({
      uid,
      itemId,
      col,
      row,
      colorId: colorId && colorId !== 'default' ? colorId : undefined,
    });
    this.save.stats.houseDecorPlacedCount = Math.max(
      this.save.stats.houseDecorPlacedCount,
      this.save.house.items.length
    );
    sanctuaryAudio.tap();
    this.spawnBurst(
      (col + def.widthTiles / 2) * HOUSE_TILE_PX,
      (row + def.heightTiles / 2) * HOUSE_TILE_PX,
      '★',
      '#fde047',
      4
    );
    this.persist();
    this.emit();
  }

  private removeInteriorAt(col: number, row: number) {
    const item = this.findInteriorItemAt(col, row);
    if (!item) return;
    this.save.house.items = this.save.house.items.filter((i) => i.uid !== item.uid);
    if (this.houseBuildDraft && this.houseBuildDraft.paidItemUids[item.uid]) {
      this.houseBuildDraft.pendingCost = Math.max(
        0,
        this.houseBuildDraft.pendingCost - this.houseBuildDraft.paidItemUids[item.uid]
      );
      delete this.houseBuildDraft.paidItemUids[item.uid];
      this.houseBuildDraft.hasChanges = true;
    } else {
      this.save.interiorInventory[item.itemId] = (this.save.interiorInventory[item.itemId] || 0) + 1;
      if (this.houseBuildDraft) this.houseBuildDraft.hasChanges = true;
    }
    sanctuaryAudio.tap();
    this.notify(`${INTERIOR_ITEM_MAP.get(item.itemId)?.name || 'Mueble'} retirado.`);
    this.persist();
    this.emit();
  }

  selectOrBuyHouseFloor(floorId: HouseFloorId) {
    const def = HOUSE_FLOORS.find((f) => f.id === floorId);
    if (!def) return;
    if (this.houseBuildDraft) {
      if (!this.save.house.unlockedFloors.includes(floorId)) {
        this.save.house.unlockedFloors.push(floorId);
        this.houseBuildDraft.pendingCost += def.price;
        this.houseBuildDraft.paidFloors[floorId] = def.price;
        this.houseBuildDraft.pendingXp += 20;
      }
      this.save.house.floorId = floorId;
      this.houseBuildDraft.hasChanges = true;
      sanctuaryAudio.tap();
      this.emit();
      return;
    }
    if (!this.save.house.unlockedFloors.includes(floorId)) {
      if (this.save.coins < def.price) {
        this.notify(`Necesitas ${def.price} monedas para desbloquear ${def.name}.`);
        return;
      }
      this.save.coins -= def.price;
      this.save.house.unlockedFloors.push(floorId);
      this.emitReward(20, 0, def.name);
      sanctuaryAudio.upgrade();
    } else {
      sanctuaryAudio.tap();
    }
    this.save.house.floorId = floorId;
    this.persist();
    this.emit();
  }

  selectOrBuyHouseWall(wallId: HouseWallId) {
    const def = HOUSE_WALLS.find((w) => w.id === wallId);
    if (!def) return;
    if (this.houseBuildDraft) {
      if (!this.save.house.unlockedWalls.includes(wallId)) {
        this.save.house.unlockedWalls.push(wallId);
        this.houseBuildDraft.pendingCost += def.price;
        this.houseBuildDraft.paidWalls[wallId] = def.price;
        this.houseBuildDraft.pendingXp += 20;
      }
      this.save.house.wallId = wallId;
      this.houseBuildDraft.hasChanges = true;
      sanctuaryAudio.tap();
      this.emit();
      return;
    }
    if (!this.save.house.unlockedWalls.includes(wallId)) {
      if (this.save.coins < def.price) {
        this.notify(`Necesitas ${def.price} monedas para desbloquear ${def.name}.`);
        return;
      }
      this.save.coins -= def.price;
      this.save.house.unlockedWalls.push(wallId);
      this.emitReward(20, 0, def.name);
      sanctuaryAudio.upgrade();
    } else {
      sanctuaryAudio.tap();
    }
    this.save.house.wallId = wallId;
    this.persist();
    this.emit();
  }

  buyInteriorItem(itemId: string) {
    const def = INTERIOR_ITEM_MAP.get(itemId);
    if (!def) return;
    const storePrice = getStorePrice(def.price, 'interior');
    if (this.save.coins < storePrice) {
      this.notify(`Necesitas ${storePrice} monedas para comprar ${def.name}.`);
      return;
    }
    this.save.coins -= storePrice;
    this.save.interiorInventory[itemId] = (this.save.interiorInventory[itemId] || 0) + 1;
    sanctuaryAudio.tap();
    this.persist();
    this.emit();
  }

  // --- Sector Expansion ---

  unlockSector(sectorId: string) {
    const sec = this.save.sectors.find((s) => s.id === sectorId);
    if (!sec || sec.unlocked) return;
    const meetsLevel = this.save.level >= sec.requiredLevel;
    const meetsCoins = this.save.coins >= sec.unlockCost;
    if (!meetsLevel && !meetsCoins) {
      this.notify(
        `Necesitas Nivel ${sec.requiredLevel} o ${sec.unlockCost} monedas para desbloquear ${sec.name}.`
      );
      return;
    }
    if (!meetsLevel) {
      this.save.coins -= sec.unlockCost;
    }
    sec.unlocked = true;
    sanctuaryAudio.upgrade();
    this.recomputeEnclosures();
    this.focusSector(sec.gridX, sec.gridY);
    this.emitReward(75, 0, sec.name);
    this.notify(`¡Bioma "${sec.name}" (${sec.biomeLabel}) desbloqueado!`);
    this.persist();
    this.emit();
  }

  // --- Farm Customization ---

  private isInFarmPlotArea(col: number, row: number): boolean {
    return (
      col >= FARM_PLOT_ORIGIN.col &&
      col < FARM_PLOT_ORIGIN.col + FARM_PLOT_COLS &&
      row >= FARM_PLOT_ORIGIN.row &&
      row < FARM_PLOT_ORIGIN.row + FARM_PLOT_ROWS
    );
  }

  private getFarmPlotIndexAt(col: number, row: number): number {
    if (!this.isInFarmPlotArea(col, row)) return -1;
    return (row - FARM_PLOT_ORIGIN.row) * FARM_PLOT_COLS + (col - FARM_PLOT_ORIGIN.col);
  }

  private applyTerrainAt(col: number, row: number, terrainId: TerrainId) {
    if (!isTileUnlocked(this.save, col, row)) {
      this.notify('Este sector está bloqueado. Desbloquéalo primero.');
      return;
    }
    if (this.isInFarmPlotArea(col, row)) return;
    const idx = tileIndex(col, row);
    if (this.save.terrain[idx] === terrainId) return;
    const def = TERRAIN_MAP.get(terrainId);
    const cost = def?.pricePerTile || 4;
    if (this.farmBuildDraft) {
      const prevPaid = this.farmBuildDraft.paidTerrainKeys[idx] || 0;
      if (prevPaid > 0) {
        this.farmBuildDraft.pendingCost = Math.max(0, this.farmBuildDraft.pendingCost - prevPaid);
        delete this.farmBuildDraft.paidTerrainKeys[idx];
      }
      if (this.farmBuildDraft.terrain[idx] !== terrainId) {
        this.farmBuildDraft.pendingCost += cost;
        this.farmBuildDraft.paidTerrainKeys[idx] = cost;
      }
      this.farmBuildDraft.hasChanges = true;
    } else {
      if (this.save.coins < cost) {
        this.notify(`Necesitas ${cost} monedas para colocar ${def?.name || 'terreno'}.`);
        return;
      }
      this.save.coins -= cost;
    }
    this.save.terrain[idx] = terrainId;
    this.save.stats.builtCount += 1;
    this.recomputeEnclosures();
    sanctuaryAudio.tap();
    this.persist();
    this.emit();
  }

  private applyFenceAt(col: number, row: number, fenceId: FenceId) {
    if (!isTileUnlocked(this.save, col, row)) {
      this.notify('Desbloquea este sector antes de colocar vallas aquí.');
      return;
    }
    if (this.findObjectAtTile(col, row)) return;
    if (this.isInFarmPlotArea(col, row)) return;

    const idx = tileIndex(col, row);
    if (this.save.fences[idx] === fenceId) return;

    const prev = this.save.fences[idx];
    const inv = this.save.fenceInventory[fenceId] || 0;
    const def = FENCE_MAP.get(fenceId);
    const price = def?.price || 10;

    if (this.farmBuildDraft) {
      if (this.farmBuildDraft.paidFenceKeys[idx]) {
        this.farmBuildDraft.pendingCost = Math.max(
          0,
          this.farmBuildDraft.pendingCost - this.farmBuildDraft.paidFenceKeys[idx]
        );
        delete this.farmBuildDraft.paidFenceKeys[idx];
      } else if (prev) {
        this.save.fenceInventory[prev] = (this.save.fenceInventory[prev] || 0) + 1;
      }
      if (inv > 0) {
        this.save.fenceInventory[fenceId] = inv - 1;
      } else {
        this.farmBuildDraft.pendingCost += price;
        this.farmBuildDraft.paidFenceKeys[idx] = price;
      }
      this.farmBuildDraft.hasChanges = true;
    } else {
      if (inv > 0) {
        this.save.fenceInventory[fenceId] = inv - 1;
      } else {
        if (this.save.coins < price) {
          this.notify(`Sin ${def?.name} en inventario y necesitas ${price} monedas.`);
          return;
        }
        this.save.coins -= price;
      }
      if (prev) {
        this.save.fenceInventory[prev] = (this.save.fenceInventory[prev] || 0) + 1;
      }
    }

    this.save.fences[idx] = fenceId;
    this.save.stats.builtCount += 1;
    const prevEncCount = this.enclosures.length;
    this.recomputeEnclosures();
    if (this.enclosures.length > prevEncCount) {
      sanctuaryAudio.harvest();
      this.notify('¡Nuevo recinto vallado cerrado! Adapta su terreno y compañeros a las exigencias de tus Pokémon.');
    } else {
      sanctuaryAudio.tap();
    }
    this.persist();
    this.emit();
  }

  private canPlaceFootprint(col: number, row: number, wT: number, hT: number, ignoreUid?: string): boolean {
    for (let r = row; r < row + hT; r++) {
      for (let c = col; c < col + wT; c++) {
        if (!isTileUnlocked(this.save, c, r)) return false;
        if (this.save.fences[tileIndex(c, r)] !== null) return false;
        if (this.isInFarmPlotArea(c, r)) return false;
      }
    }
    for (const obj of this.save.objects) {
      if (ignoreUid && obj.uid === ignoreUid) continue;
      const { w: ow, h: oh } = getObjectFootprint(obj.propId);
      const overlap =
        col < obj.col + ow && col + wT > obj.col && row < obj.row + oh && row + hT > obj.row;
      if (overlap) return false;
    }
    return true;
  }

  private placePropAt(col: number, row: number, propId: string, colorId?: FurnitureColorId) {
    const def = PROP_MAP.get(propId);
    if (!def) return;
    if (def.requiredLevel && this.save.level < def.requiredLevel) {
      this.notify(`${def.name} requiere Nivel ${def.requiredLevel}.`);
      return;
    }
    if (def.uniqueFacility && this.save.objects.some((o) => o.propId === propId)) {
      this.notify(`Ya tienes ${def.name} colocado en el mapa. Usa "Mover" para reubicarlo.`);
      return;
    }
    if (!this.canPlaceFootprint(col, row, def.widthTiles, def.heightTiles)) {
      this.notify('Espacio ocupado o bloqueado. Prueba en otra casilla despejada.');
      return;
    }

    const uid = `obj_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const stock = this.save.decorInventory[propId] || 0;
    const xpGain = def.uniqueFacility ? 45 : 10;
    if (this.farmBuildDraft) {
      if (stock > 0) {
        this.save.decorInventory[propId] = stock - 1;
      } else {
        this.farmBuildDraft.pendingCost += def.price;
        this.farmBuildDraft.paidObjUids[uid] = def.price;
      }
      this.farmBuildDraft.hasChanges = true;
      this.farmBuildDraft.pendingXp += xpGain;
    } else if (stock > 0) {
      this.save.decorInventory[propId] = stock - 1;
    } else if (this.save.coins >= def.price) {
      this.save.coins -= def.price;
    } else {
      this.notify(`Necesitas ${def.price} monedas para construir ${def.name}.`);
      return;
    }

    this.save.objects.push({
      uid,
      propId,
      col,
      row,
      colorId: colorId && colorId !== 'default' ? colorId : undefined,
    });

    // If this building backs one of the crafting machines, unlock it automatically!
    const linkedMachine = MACHINE_BY_BUILDING_PROP.get(propId);
    if (linkedMachine && this.save.machines[linkedMachine.id]) {
      this.save.machines[linkedMachine.id].built = true;
    }

    this.save.stats.builtCount += 1;
    this.recomputeEnclosures();
    const wx = (col + def.widthTiles / 2) * TILE_PX;
    const wy = (row + def.heightTiles / 2) * TILE_PX;
    if (!this.farmBuildDraft) {
      this.emitReward(xpGain, 0, def.name, wx, wy);
    }
    sanctuaryAudio.upgrade();
    this.spawnBurst(wx, wy, '★', '#86efac', def.uniqueFacility ? 8 : 3);
    if (def.uniqueFacility && !this.farmBuildDraft) {
      this.notify(`¡${def.name} construido! Tócalo directamente en el mapa para usarlo.`);
      this.activeTool = { kind: 'interact' };
      this.tryAdvanceLevels(true);
    }
    this.persist();
    this.emit();
  }

  private findObjectAtTile(col: number, row: number) {
    for (let i = this.save.objects.length - 1; i >= 0; i--) {
      const obj = this.save.objects[i];
      const { w: ow, h: oh } = getObjectFootprint(obj.propId);
      if (col >= obj.col && col < obj.col + ow && row >= obj.row && row < obj.row + oh) {
        return obj;
      }
    }
    return null;
  }

  private removeAt(col: number, row: number) {
    if (!isTileUnlocked(this.save, col, row)) return;
    if (this.isInFarmPlotArea(col, row)) {
      this.notify('La Huerta es fija. Tócala o desliza sobre ella en modo normal para cosechar.');
      return;
    }
    const obj = this.findObjectAtTile(col, row);
    if (obj) {
      if ((FIXED_BUILDINGS as readonly string[]).includes(obj.propId)) {
        this.notify('Los edificios principales no se pueden eliminar, ¡pero sí puedes moverlos con "Mover"!');
        return;
      }
      this.save.objects = this.save.objects.filter((o) => o.uid !== obj.uid);
      if (this.farmBuildDraft && this.farmBuildDraft.paidObjUids[obj.uid]) {
        this.farmBuildDraft.pendingCost = Math.max(
          0,
          this.farmBuildDraft.pendingCost - this.farmBuildDraft.paidObjUids[obj.uid]
        );
        delete this.farmBuildDraft.paidObjUids[obj.uid];
        this.farmBuildDraft.hasChanges = true;
      } else {
        this.save.decorInventory[obj.propId] = (this.save.decorInventory[obj.propId] || 0) + 1;
        if (this.farmBuildDraft) this.farmBuildDraft.hasChanges = true;
      }
      this.recomputeEnclosures();
      sanctuaryAudio.tap();
      this.notify(`${PROP_MAP.get(obj.propId)?.name || 'Elemento'} retirado.`);
      this.persist();
      this.emit();
      return;
    }
    const idx = tileIndex(col, row);
    const fen = this.save.fences[idx];
    if (fen) {
      this.save.fences[idx] = null;
      if (this.farmBuildDraft && this.farmBuildDraft.paidFenceKeys[idx]) {
        this.farmBuildDraft.pendingCost = Math.max(
          0,
          this.farmBuildDraft.pendingCost - this.farmBuildDraft.paidFenceKeys[idx]
        );
        delete this.farmBuildDraft.paidFenceKeys[idx];
        this.farmBuildDraft.hasChanges = true;
      } else {
        this.save.fenceInventory[fen] = (this.save.fenceInventory[fen] || 0) + 1;
        if (this.farmBuildDraft) this.farmBuildDraft.hasChanges = true;
      }
      this.recomputeEnclosures();
      sanctuaryAudio.tap();
      this.persist();
      this.emit();
      return;
    }
    if (this.save.terrain[idx] !== 'grass') {
      if (this.farmBuildDraft && this.farmBuildDraft.paidTerrainKeys[idx]) {
        this.farmBuildDraft.pendingCost = Math.max(
          0,
          this.farmBuildDraft.pendingCost - this.farmBuildDraft.paidTerrainKeys[idx]
        );
        delete this.farmBuildDraft.paidTerrainKeys[idx];
        this.farmBuildDraft.hasChanges = true;
      } else if (this.farmBuildDraft) {
        this.farmBuildDraft.hasChanges = true;
      }
      this.save.terrain[idx] = 'grass';
      this.recomputeEnclosures();
      sanctuaryAudio.tap();
      this.persist();
      this.emit();
    }
  }

  // --- COMIC REQUESTS HELPER ---

  private tryFulfillRequest(p: FarmPokemon, kind: PetRequestKind, foodId?: string) {
    if (!p.activeRequest) return;
    if (p.activeRequest.kind !== kind) return;
    if (kind === 'feed_fav' && p.activeRequest.targetFoodId && foodId !== p.activeRequest.targetFoodId) {
      return;
    }
    p.activeRequest = null;
    p.speechText = '¡Genial! ¡Gracias! ♥';
    p.speechTimer = 6;
    p.happiness = Math.min(100, p.happiness + 10);
    p.bond = Math.min(100, p.bond + 5);
    p.vitality = Math.min(100, p.vitality + 6);
    this.save.stats.fulfilledRequestsCount += 1;
    this.emitReward(26, 32, 'Petición', p.x, p.y - 14);
    this.spawnBurst(p.x, p.y - 10, '♥', '#fde047', 5);
    this.notify(`¡Petición de ${p.nickname} cumplida! (+32 monedas, +26 XP, +5 vínculo)`);
  }

  private generateRequestForPet(p: FarmPokemon) {
    const favName = FOOD_MAP.get(p.favoriteFoodId)?.name || 'mi comida favorita';
    const matName = MATERIAL_MAP.get(p.dropMaterialId)?.name || 'mi recurso';
    if (p.health !== 'sano') {
      p.activeRequest = {
        kind: 'heal',
        text: p.health === 'debilitado' ? '¡Me debilito! ¡Cúrame!' : '¡No me siento bien!',
        createdAtMs: Date.now(),
      };
    } else if (p.compatibilityScore < 50) {
      p.activeRequest = {
        kind: 'habitat',
        text: '¡Este recinto me estresa!',
        createdAtMs: Date.now(),
      };
    } else if (p.dropReadyQty > 0) {
      p.activeRequest = {
        kind: 'harvest',
        text: `¡Recoge mi ${matName}!`,
        createdAtMs: Date.now(),
      };
    } else if (p.hygiene < 45) {
      p.activeRequest = {
        kind: 'clean',
        text: '¡Necesito un baño ya!',
        createdAtMs: Date.now(),
      };
    } else if (p.hunger < 55) {
      p.activeRequest = {
        kind: 'feed_fav',
        text: `¡Quiero ${favName}!`,
        targetFoodId: p.favoriteFoodId,
        createdAtMs: Date.now(),
      };
    } else {
      const pick = Math.random();
      if (pick < 0.36) {
        p.activeRequest = { kind: 'play', text: '¡Juguemos a atrapar bayas!', createdAtMs: Date.now() };
      } else if (pick < 0.7) {
        p.activeRequest = { kind: 'groom', text: '¡Hazme mimos al ritmo!', createdAtMs: Date.now() };
      } else {
        p.activeRequest = {
          kind: 'feed_fav',
          text: `¡Me apetece ${favName}!`,
          targetFoodId: p.favoriteFoodId,
          createdAtMs: Date.now(),
        };
      }
    }
    p.speechText = p.activeRequest.text;
    p.speechTimer = 14;
  }

  // --- INTERACTIVE POKÉMON CARE ---

  renamePet(uid: string, name: string) {
    const p = this.save.pokemon.find((x) => x.uid === uid);
    if (!p) return;
    const clean = name.trim().slice(0, 18);
    if (!clean) return;
    p.nickname = clean;
    this.persist();
    this.emit();
  }

  completeGroomingSession(uid: string, quality: number) {
    const p = this.save.pokemon.find((x) => x.uid === uid);
    if (!p) return;
    const now = Date.now();
    if (now - p.lastPetAt < PET_COOLDOWN_MS) {
      const rem = Math.ceil((PET_COOLDOWN_MS - (now - p.lastPetAt)) / 1000);
      this.notify(`${p.nickname} necesita un respiro antes de más mimos (${formatDurationHMS(rem)}).`);
      return;
    }
    const pMeta = PERSONALITIES[p.personality];
    const q = Math.max(0.35, Math.min(1, quality));
    p.lastPetAt = now;
    p.happiness = Math.min(100, p.happiness + Math.round(14 * q));
    p.bond = Math.min(100, p.bond + Math.round(7 * q * pMeta.bondBonus));
    p.stress = Math.max(0, p.stress - Math.round(18 * q));
    p.vitality = Math.min(100, p.vitality + Math.round(4 * q));
    const evoGain = Math.round(12 + 8 * q) + (p.happiness >= 85 ? 4 : 0);
    p.evolutionPoints = (p.evolutionPoints || 0) + evoGain;
    p.emoteIcon = '♥';
    p.emoteTimer = 3.5;
    p.speechText = q >= 0.8 ? '¡Qué ritmo tan genial! ¡Me siento más fuerte! ♥' : '¡Eso se sintió bien!';
    p.speechTimer = 5;
    this.save.stats.careSessionsCount += 1;
    this.incrementDailyMission('care', 1);
    this.tryFulfillRequest(p, 'groom');

    const tipMult = this.save.dailyBonusId === 'happy_tips' ? 1.5 : 1;
    const tipCoins = Math.round((20 + 26 * q) * tipMult);
    const xp = Math.round(22 * q);
    let giftText = '';
    if (q >= 0.78 || (q >= 0.62 && Math.random() < 0.65) || p.happiness >= 85) {
      this.save.materialInventory['piedra_brillante'] =
        (this.save.materialInventory['piedra_brillante'] || 0) + 1;
      giftText = ' +1 Piedrita Brillante ✨';
    } else if (q >= 0.65 && Math.random() < 0.5) {
      this.save.materialInventory['fresa_campo'] = (this.save.materialInventory['fresa_campo'] || 0) + 1;
      giftText = ' +1 Baya Fresa';
    }
    this.emitReward(xp, tipCoins, `+${evoGain} Evo${giftText}`, p.x, p.y);
    if (giftText) {
      this.notify(`💎 ¡${p.nickname} quedó encantado! +${evoGain} pts evolutivos, +${tipCoins}m${giftText}`);
    }
    sanctuaryAudio.pet();
    this.spawnBurst(p.x, p.y, '♥', '#fb7185', 6);
    this.persist();
    this.emit();
  }

  completeCleaningSession(uid: string, quality: number) {
    const p = this.save.pokemon.find((x) => x.uid === uid);
    if (!p) return;
    const now = Date.now();
    if (now - p.lastCleanAt < CLEAN_COOLDOWN_MS) {
      const rem = Math.ceil((CLEAN_COOLDOWN_MS - (now - p.lastCleanAt)) / 1000);
      this.notify(`${p.nickname} ya está recién bañado (${formatDurationHMS(rem)}).`);
      return;
    }
    const pMeta = PERSONALITIES[p.personality];
    const q = Math.max(0.45, Math.min(1, quality));
    p.lastCleanAt = now;
    p.hygiene = Math.min(100, p.hygiene + Math.round(58 * q));
    p.happiness = Math.min(100, p.happiness + Math.round(12 * q));
    p.stress = Math.max(0, p.stress - Math.round(16 * q));
    p.bond = Math.min(100, p.bond + Math.round(6 * q * pMeta.bondBonus));
    p.vitality = Math.min(100, p.vitality + Math.round(5 * q));
    const evoGain = Math.round(12 + 8 * q);
    p.evolutionPoints = (p.evolutionPoints || 0) + evoGain;
    p.emoteIcon = '✦';
    p.emoteTimer = 3.5;
    p.speechText = '¡Qué fresquito y limpio! ¡Brillo de energía! ✨';
    p.speechTimer = 5;
    this.save.stats.cleanSessionsCount += 1;
    this.incrementDailyMission('clean', 1);
    this.incrementDailyMission('care', 1);
    this.tryFulfillRequest(p, 'clean');

    const tipMult = this.save.dailyBonusId === 'happy_tips' ? 1.5 : 1;
    const tipCoins = Math.round((22 + 28 * q) * tipMult);
    let giftText = '';
    if (q >= 0.78 || (q >= 0.62 && Math.random() < 0.65) || p.happiness >= 85) {
      this.save.materialInventory['piedra_brillante'] =
        (this.save.materialInventory['piedra_brillante'] || 0) + 1;
      giftText = ' +1 Piedrita Brillante ✨';
    }
    this.emitReward(Math.round(24 * q), tipCoins, `+${evoGain} Evo${giftText}`, p.x, p.y);
    if (giftText) {
      this.notify(`💎 ¡${p.nickname} reluce de limpio! +${evoGain} pts evolutivos, +${tipCoins}m${giftText}`);
    }
    sanctuaryAudio.upgrade();
    this.spawnBurst(p.x, p.y, '✦', '#7dd3fc', 6);
    this.persist();
    this.emit();
  }

  completePlaySession(uid: string, scoreRatio: number) {
    const p = this.save.pokemon.find((x) => x.uid === uid);
    if (!p) return;
    const now = Date.now();
    if (now - p.lastPlayAt < PLAY_COOLDOWN_MS) {
      const rem = Math.ceil((PLAY_COOLDOWN_MS - (now - p.lastPlayAt)) / 1000);
      this.notify(`${p.nickname} quiere descansar antes de volver a jugar (${formatDurationHMS(rem)}).`);
      return;
    }
    if (p.health !== 'sano') {
      this.notify(`${p.nickname} está ${p.health}. Cúralo primero con medicina.`);
      return;
    }
    if (p.energy < 18) {
      this.notify(`${p.nickname} está muy cansado para jugar. Déjalo descansar.`);
      return;
    }

    const pMeta = PERSONALITIES[p.personality];
    const r = Math.max(0.25, Math.min(1, scoreRatio));
    p.lastPlayAt = now;
    p.energy = Math.max(0, p.energy - 14);
    p.hunger = Math.max(0, p.hunger - 3);
    p.hygiene = Math.max(0, p.hygiene - 6);
    p.happiness = Math.min(100, p.happiness + Math.round(24 * r));
    p.bond = Math.min(100, p.bond + Math.round(10 * r * pMeta.bondBonus));
    p.stress = Math.max(0, p.stress - Math.round(18 * r));
    p.vitality = Math.min(100, p.vitality + Math.round(4 * r));
    const evoGain = Math.round(16 + 10 * r);
    p.evolutionPoints = (p.evolutionPoints || 0) + evoGain;
    p.behavior = 'jugando';
    p.stateTimer = 6;
    p.emoteIcon = '♪';
    p.emoteTimer = 4;
    p.speechText = r >= 0.75 ? '¡Qué partidaza! ¡Siento cómo crezco! ★' : '¡Me divertí mucho!';
    p.speechTimer = 5;
    this.save.stats.playSessionsCount += 1;
    this.save.stats.careSessionsCount += 1;
    this.incrementDailyMission('care', 1);
    this.tryFulfillRequest(p, 'play');

    const tipMult = this.save.dailyBonusId === 'happy_tips' ? 1.5 : 1;
    const tipCoins = Math.round((24 + 30 * r) * tipMult);
    let giftText = '';
    if (r >= 0.75 || (r >= 0.55 && Math.random() < 0.65) || p.happiness >= 85) {
      this.save.materialInventory['piedra_brillante'] =
        (this.save.materialInventory['piedra_brillante'] || 0) + 1;
      giftText = ' +1 Piedrita Brillante ✨';
    }
    this.emitReward(Math.round(28 * r), tipCoins, `+${evoGain} Evo${giftText}`, p.x, p.y);
    if (giftText) {
      this.notify(`💎 ¡${p.nickname} se lo pasó en grande! +${evoGain} pts evolutivos, +${tipCoins}m${giftText}`);
    }
    sanctuaryAudio.play();
    this.spawnBurst(p.x, p.y, '♪', '#fbbf24', 6);
    this.persist();
    this.emit();
  }

  restPokemon(uid: string) {
    const p = this.save.pokemon.find((x) => x.uid === uid);
    if (!p) return;
    sanctuaryAudio.tap();
    p.behavior = 'durmiendo';
    p.stateTimer = 12;
    p.energy = Math.min(100, p.energy + 26);
    p.stress = Math.max(0, p.stress - 12);
    p.consecutiveExpeditions = 0;
    p.emoteIcon = 'zZ';
    p.emoteTimer = 4;
    p.speechText = 'Zzz... descansando...';
    p.speechTimer = 4;
    p.targetX = p.x;
    p.targetY = p.y;
    this.spawnBurst(p.x, p.y, 'zZ', '#818cf8', 3);
    this.persist();
    this.emit();
  }

  feedPokemon(uid: string, foodId: string) {
    const p = this.save.pokemon.find((x) => x.uid === uid);
    const food = FOOD_MAP.get(foodId);
    if (!p || !food) return;
    if (p.hunger >= 95) {
      this.notify(`${p.nickname} está completamente lleno. Espera a que le entre hambre.`);
      return;
    }
    const now = Date.now();
    if (now - p.lastFeedAt < FEED_COOLDOWN_MS) {
      const rem = Math.ceil((FEED_COOLDOWN_MS - (now - p.lastFeedAt)) / 1000);
      this.notify(`${p.nickname} todavía está masticando (${rem}s).`);
      return;
    }
    const stock = this.save.foodInventory[foodId] || 0;
    if (stock <= 0) return;

    this.save.foodInventory[foodId] = stock - 1;
    p.lastFeedAt = now;

    const isDisliked = p.dislikedFoodId === foodId || p.dislikedCategory === food.category;
    if (isDisliked) {
      p.hunger = Math.min(100, p.hunger + Math.round(food.hungerRestore * 0.2));
      p.happiness = Math.max(5, p.happiness - 18);
      p.stress = Math.min(100, p.stress + 24);
      p.bond = Math.max(0, p.bond - 5);
      p.emoteIcon = '✕';
      p.emoteTimer = 4;
      p.speechText = `¡Puaj! ¡Detesto ${food.name}!`;
      p.speechTimer = 7;
      sanctuaryAudio.dislike();
      this.spawnBurst(p.x, p.y, '✕', '#ef4444', 5);
      this.notify(`⚠ A ${p.nickname} NO le gusta ${food.name} (-18 felicidad, +24 estrés).`);
      this.persist();
      this.emit();
      return;
    }

    const pMeta = PERSONALITIES[p.personality];
    const isFav = p.favoriteFoodId === foodId;
    const isLiked = p.likedCategory === food.category;
    const mult = isFav ? 1.55 : isLiked ? 1.1 : 0.55;

    p.hunger = Math.min(100, p.hunger + Math.round(food.hungerRestore * mult));
    p.happiness = Math.min(100, p.happiness + Math.round(food.happinessBoost * mult));
    p.energy = Math.min(100, p.energy + Math.round(food.energyBoost * mult));
    p.hygiene = Math.max(0, p.hygiene - 4);
    if (!isFav && !isLiked) {
      p.stress = Math.min(100, p.stress + 2);
    }
    p.vitality = Math.min(100, p.vitality + (isFav ? 6 : 2));
    p.bond = Math.min(100, p.bond + Math.round((isFav ? 10 : isLiked ? 5 : 1) * pMeta.bondBonus));
    const feedEvoGain = isFav ? 14 : isLiked ? 6 : 0;
    if (feedEvoGain > 0) p.evolutionPoints = (p.evolutionPoints || 0) + feedEvoGain;
    p.emoteIcon = isFav ? '★' : isLiked ? '♥' : '·';
    p.emoteTimer = 3.5;
    p.speechText = isFav
      ? `¡Delicioso! ¡Amo ${food.name}! ★`
      : isLiked
      ? '¡Mmm, rico!'
      : 'Preferiría otra comida...';
    p.speechTimer = 5;

    // Special crafted food effects: Combat Boost & Friendship Tea!
    if (foodId === 'power_cookie' || foodId === 'battle_elixir') {
      const boostMin = foodId === 'battle_elixir' ? 30 : 20;
      p.combatBoostUntilMs = Math.max(p.combatBoostUntilMs || 0, now + boostMin * 60_000);
      if (foodId === 'battle_elixir') {
        p.vitality = Math.min(100, p.vitality + 20);
        p.stress = Math.max(0, p.stress - 15);
      }
      p.speechText = `¡Me siento invencible para el Campo de Batalla! ⚔`;
      p.speechTimer = 7;
      this.notify(`⚔ ${p.nickname} ganó +12% de probabilidad en el Campo de Batalla durante ${boostMin} min.`);
    } else if (foodId === 'friendship_tea') {
      const roommates = this.save.pokemon.filter((m) => m.uid !== p.uid && m.enclosureId === p.enclosureId);
      for (const mate of roommates) {
        const key = friendshipPairKey(p.uid, mate.uid);
        const cur = getEffectivePairScore(this.save, p, mate);
        this.save.petFriendships[key] = Math.min(100, cur + 18);
      }
      p.stress = Math.max(0, p.stress - 18);
      if (roommates.length > 0) {
        this.refreshAllCompatibilities();
        p.speechText = `¡Qué paz! Me llevo mejor con mis compañeros ♥`;
        p.speechTimer = 7;
        this.notify(`♥ El Té de Amistad mejoró (+18) la relación de ${p.nickname} con sus compañeros de recinto.`);
      }
    }

    this.incrementDailyMission('care', 1);
    this.tryFulfillRequest(p, 'feed_fav', foodId);
    sanctuaryAudio.feed(isFav);
    this.emitReward(isFav ? 20 : isLiked ? 9 : 4, isFav ? 16 : isLiked ? 6 : 2, food.name, p.x, p.y);
    this.spawnBurst(p.x, p.y, isFav ? '★' : '♥', isFav ? '#facc15' : '#4ade80', 5);
    this.persist();
    this.emit();
  }

  useMedicineOnPokemon(uid: string, medId: MedicineId) {
    const p = this.save.pokemon.find((x) => x.uid === uid);
    const med = MEDICINE_MAP.get(medId);
    if (!p || !med) return;
    const stock = this.save.medicineInventory[medId] || 0;
    if (stock <= 0) {
      this.notify(`No tienes ${med.name}. Cómpralo en la Botica o fabrícalo en la Botica Alquímica.`);
      return;
    }
    this.save.medicineInventory[medId] = stock - 1;
    p.consecutiveExpeditions = 0;
    if (med.curesSick && p.health !== 'sano') {
      p.health = 'sano';
      p.stress = Math.max(0, p.stress - 35);
      this.save.stats.healedCount += 1;
      this.tryFulfillRequest(p, 'heal');
      this.notify(`¡${p.nickname} se ha recuperado por completo!`);
    }
    p.energy = Math.min(100, p.energy + med.energyRestore);
    p.happiness = Math.min(100, p.happiness + med.happinessBoost);
    p.bond = Math.min(100, p.bond + med.bondBoost);
    if (med.vitalityRestore) p.vitality = Math.min(100, p.vitality + med.vitalityRestore);
    if (med.growthHoursBoost) {
      p.careHoursAccumulated += med.growthHoursBoost;
      p.evolutionPoints = (p.evolutionPoints || 0) + 90;
      this.notify(`¡${p.nickname} recibió +90 puntos evolutivos gracias al Tónico!`);
    }
    p.emoteIcon = '♥';
    p.emoteTimer = 4;
    p.speechText = '¡Me siento mucho mejor! ✚';
    p.speechTimer = 5;

    sanctuaryAudio.upgrade();
    this.emitReward(20, 0, med.name, p.x, p.y);
    this.spawnBurst(p.x, p.y, '✚', '#4ade80', 6);
    this.persist();
    this.emit();
  }

  assignPetToEnclosure(uid: string, enclosureId: string) {
    const p = this.save.pokemon.find((x) => x.uid === uid);
    const enc = this.enclosures.find((e) => e.id === enclosureId);
    if (!p || !enc) return;
    p.enclosureId = enc.id;
    const pt = pickPointInsideEnclosure(enc, this.save, p.preferredTheme === 'Acuático');
    p.x = pt.x;
    p.y = pt.y;
    p.targetX = pt.x;
    p.targetY = pt.y;
    this.refreshAllCompatibilities();
    const comp = evaluateEnclosureCompatibility(p, enc, this.save);
    if (comp.score >= 75) {
      p.happiness = Math.min(100, p.happiness + 10);
      p.stress = Math.max(0, p.stress - 15);
      this.tryFulfillRequest(p, 'habitat');
    } else if (comp.score < 45) {
      p.speechText = '¡Aquí no estoy a gusto!';
      p.speechTimer = 6;
    }
    sanctuaryAudio.tap();
    this.targetCamX = p.x;
    this.targetCamY = p.y;
    this.notify(`${p.nickname} se mudó al Recinto ${enc.dominantTheme} (Compatibilidad: ${comp.score}%).`);
    this.persist();
    this.emit();
  }

  evolvePokemon(uid: string) {
    const p = this.save.pokemon.find((x) => x.uid === uid);
    if (!p) return;
    const check = getEvolutionRequirements(p, this.save.coins);
    if (!check.canEvolve || !check.nextDex) {
      this.notify(check.missing[0] || 'Aún no cumple los requisitos para evolucionar.');
      return;
    }
    const oldSp = POKEDEX_MAP.get(p.dex);
    const nextSp = POKEDEX_MAP.get(check.nextDex);
    if (!nextSp) return;

    this.save.coins -= check.requiredCoins;
    if (p.nickname === oldSp?.name) p.nickname = nextSp.name;
    p.dex = check.nextDex;
    p.evolutionStage = Math.min(3, p.evolutionStage + 1);
    p.careHoursAccumulated = 0;
    p.evolutionPoints = 0;
    p.dropMaterialId = inferPokemonDropMaterial(check.nextDex);
    p.happiness = 100;
    p.energy = 100;
    p.vitality = 100;
    p.speechText = `¡He evolucionado a ${nextSp.name}! ★`;
    p.speechTimer = 9;

    this.recordAlbumMoment(
      check.nextDex,
      p.isShiny,
      'evolved',
      `¡Evolucionó a ${nextSp.name}!`,
      `${p.nickname} alcanzó su nueva forma evolutiva tras días de cuidados.`
    );
    this.save.stats.evolvedCount += 1;
    void loadPokemonSprites(p.dex, p.isShiny);
    sanctuaryAudio.upgrade();
    this.emitReward(160, 0, `¡${nextSp.name}!`, p.x, p.y);
    this.spawnBurst(p.x, p.y, '★', '#fde047', 12);
    this.notify(`¡INCREÍBLE! ¡Tras días de cuidados, ${p.nickname} evolucionó a ${nextSp.name}!`);
    this.persist();
    this.emit();
  }

  // --- REAL-TIME POKÉMON FORAGING EXPEDITIONS (1 min OR 10 min REAL TIME!) ---

  sendPokemonOnExpedition(petUid: string, durationMin: 1 | 10) {
    const p = this.save.pokemon.find((x) => x.uid === petUid);
    if (!p) return;
    if (p.expedition) {
      this.notify(`${p.nickname} ya está de expedición.`);
      return;
    }
    if (p.health === 'debilitado') {
      this.notify(`${p.nickname} está debilitado. Cúralo antes de enviarlo a recolectar.`);
      return;
    }
    const now = Date.now();
    p.expedition = {
      durationMin,
      startedAtMs: now,
      endsAtMs: now + durationMin * 60_000,
    };
    p.speechText = `¡Me voy ${durationMin} min a buscar ingredientes!`;
    p.speechTimer = 5;
    sanctuaryAudio.tap();
    this.notify(
      `🎒 ${p.nickname} salió en expedición real de ${durationMin} ${durationMin === 1 ? 'minuto' : 'minutos'}. ¡Volverá cansado y con hambre!`
    );
    this.persist();
    this.emit();
  }

  claimPokemonExpedition(petUid: string) {
    const idx = this.save.pokemon.findIndex((x) => x.uid === petUid);
    if (idx === -1) return;
    const p = this.save.pokemon[idx];
    if (!p.expedition) return;

    const now = Date.now();
    if (now < p.expedition.endsAtMs) {
      const rem = Math.ceil((p.expedition.endsAtMs - now) / 1000);
      this.notify(`${p.nickname} aún está fuera (${formatDurationHMS(rem)} restantes).`);
      return;
    }

    const durationMin = p.expedition.durationMin;
    // Safeguard: never lose your very last Pokémon!
    const loseChance = getExpeditionLoseChance(p, durationMin, this.save.pokemon.length);

    if (loseChance > 0 && Math.random() < loseChance) {
      this.save.pokemon.splice(idx, 1);
      this.save.lostPokemonNames.push(p.nickname);
      if (this.selectedPetUid === p.uid) this.selectedPetUid = null;
      sanctuaryAudio.dislike();
      this.notify(
        `💔 ¡Oh no! ${p.nickname} se desorientó durante la expedición de ${durationMin} min y se perdió en el bosque...`
      );
      this.persist();
      this.emit();
      return;
    }

    // Apply real fatigue & track consecutive adventures without resting!
    const fatigue = getExpeditionExhaustion(durationMin);
    p.expedition = null;
    p.consecutiveExpeditions = (p.consecutiveExpeditions || 0) + (durationMin === 10 ? 2 : 1);
    p.energy = Math.max(0, p.energy - fatigue.energyLoss);
    p.hunger = Math.max(0, p.hunger - fatigue.hungerLoss);
    p.hygiene = Math.max(0, p.hygiene - fatigue.hygieneLoss);
    p.stress = Math.min(100, p.stress + Math.round(fatigue.stressGain * 0.65));
    p.behavior = 'durmiendo';
    p.stateTimer = 10;

    let overworkWarn = '';
    if (p.consecutiveExpeditions >= 3 && p.health === 'sano') {
      if (p.energy < 22) {
        p.health = 'fatigado';
        overworkWarn = ' ⚠ ¡Demasiadas aventuras seguidas sin descansar! Se ha fatigado.';
      } else {
        overworkWarn = ' 💤 ¡Lleva varias aventuras seguidas! Déjalo descansar para evitar fatiga.';
      }
    }

    // Roll species-specific ingredients (wheat, strawberries, sugar cane, mint, etc.)
    const lootProfile = getPokemonExpeditionLootTable(p.dex);
    const totalDrops =
      fatigue.minQty + Math.floor(Math.random() * (fatigue.maxQty - fatigue.minQty + 1));

    const counts: Record<string, number> = {};
    for (let i = 0; i < totalDrops; i++) {
      const useBonus = durationMin === 10 && Math.random() < 0.38;
      const pool = useBonus ? lootProfile.bonusItems : lootProfile.primaryItems;
      const picked = pool[Math.floor(Math.random() * pool.length)] || 'trigo';
      counts[picked] = (counts[picked] || 0) + 1;
      this.save.materialInventory[picked] = (this.save.materialInventory[picked] || 0) + 1;
    }

    const summary = Object.entries(counts)
      .map(([id, q]) => `${q}× ${MATERIAL_MAP.get(id)?.name || id}`)
      .join(', ');

    const xpReward = fatigue.xpReward;
    const coinReward = durationMin === 10 ? 55 : 18;
    const expEvoGain = durationMin === 10 ? 65 : 22;
    p.expeditionsCompleted = (p.expeditionsCompleted || 0) + 1;
    p.evolutionPoints = (p.evolutionPoints || 0) + expEvoGain;
    this.save.stats.expeditionsCompletedCount =
      (this.save.stats.expeditionsCompletedCount || 0) + 1;
    this.incrementDailyMission('harvest', 1);
    p.speechText = '¡Volví agotado, pero mucho más fuerte!';
    p.speechTimer = 8;

    this.emitReward(xpReward, coinReward, `Expedición +${expEvoGain} Evo`, p.x, p.y);
    sanctuaryAudio.upgrade();
    this.spawnBurst(p.x, p.y, '★', '#fde047', 8);
    this.notify(
      `🎒 ¡${p.nickname} volvió de la expedición (${durationMin}m)! +${expEvoGain} pts evolutivos · Trajo: ${summary}.${overworkWarn || ' ¡Aliméntalo y déjalo descansar!'}`
    );
    this.persist();
    this.emit();
  }

  requestClaimPokemonExpedition(petUid: string) {
    const p = this.save.pokemon.find((x) => x.uid === petUid);
    if (!p || !p.expedition) return;
    const now = Date.now();
    if (now < p.expedition.endsAtMs) {
      const rem = Math.ceil((p.expedition.endsAtMs - now) / 1000);
      this.notify(`${p.nickname} aún está fuera (${formatDurationHMS(rem)} restantes).`);
      return;
    }
    this.save.pendingExpeditionChoice = generateExpeditionChoice(p);
    this.openWorldEvent('expedition_choice', petUid);
    this.persist();
    this.emit();
  }

  resolveExpeditionChoice(optionId: string) {
    const prompt = this.save.pendingExpeditionChoice;
    if (!prompt) return;
    const opt = prompt.options.find((o) => o.id === optionId) || prompt.options[0];
    const petUid = prompt.petUid;
    this.save.pendingExpeditionChoice = null;

    // Claim core expedition first (handles lose check & base drops)
    this.claimPokemonExpedition(petUid);

    // If pet survived, apply the interactive adventure decision rewards!
    const pet = this.save.pokemon.find((x) => x.uid === petUid);
    if (pet) {
      if (opt.extraEnergyCost) {
        pet.energy = Math.max(0, Math.min(100, pet.energy - opt.extraEnergyCost));
      }
      if (opt.extraMaterialId && opt.extraMaterialQty) {
        this.save.materialInventory[opt.extraMaterialId] =
          (this.save.materialInventory[opt.extraMaterialId] || 0) + opt.extraMaterialQty;
      }
      let eggNote = '';
      if (opt.extraEgg && this.save.eggs.length < 5) {
        this.save.eggs.push(createMysteryEgg('raro', Date.now()));
        eggNote = ' ¡Y encontró un Huevo Misterioso para la Guardería!';
      }
      this.emitReward(opt.bonusXp, opt.bonusCoins, 'Decisión de Ruta', pet.x, pet.y);
      this.notify(`🧭 ${opt.outcomeText}${eggNote}`);
    }
    this.worldEventTrigger = null;
    this.persist();
    this.emit();
  }

  // ==========================================================================
  // LIVING WORLD EVENTS: GACHAPÓN DIARIO, GLOBO MERCADER, PLATO DE BIENVENIDA,
  // TRAVESURAS, POLIZONES, ÁRBOLES VIBRANTES, MIGRACIÓN, RESCATE 3 PASOS, RIFA & MÚSICA
  // ==========================================================================

  private addRecruitedPokemon(
    dex: number,
    isShiny: boolean,
    momentKind: AlbumMoment['kind'],
    momentTitle: string,
    momentDetail: string,
    bond = 24
  ): FarmPokemon {
    this.recomputeEnclosures();
    const sp = POKEDEX_MAP.get(dex) || POKEDEX[0];
    const tempPet = createFarmPokemon(sp.dex);
    const enc =
      this.enclosures.find((e) => e.dominantTheme === tempPet.preferredTheme) ||
      this.enclosures[0] ||
      null;
    const pt = enc
      ? pickPointInsideEnclosure(enc, this.save, sp.types.includes('agua'))
      : { x: (PLAYER_HOUSE_COORDS.col + 6) * TILE_PX, y: (PLAYER_HOUSE_COORDS.row + 15) * TILE_PX };
    const pet = createFarmPokemon(sp.dex, {
      isShiny,
      enclosureId: enc?.id || null,
      x: pt.x,
      y: pt.y,
      bond,
    });
    void loadPokemonSprites(pet.dex, pet.isShiny);
    this.save.pokemon.push(pet);
    this.save.stats.caughtCount += 1;
    if (pet.isShiny) this.save.stats.shinyFoundCount += 1;
    this.recordAlbumMoment(pet.dex, pet.isShiny, momentKind, momentTitle, momentDetail);
    this.refreshAllCompatibilities();
    this.spawnBurst(pt.x, pt.y, '♥', '#fb7185', 10);
    return pet;
  }

  canSpinDailyPokeballGachapon(): boolean {
    return this.save.lastDailyBallGachaDate !== getTodayDateStr();
  }

  spinDailyPokeballGachapon(): DailyGachaponResult | null {
    const today = getTodayDateStr();
    if (this.save.lastDailyBallGachaDate === today) {
      this.notify('Ya usaste tu Poké Ball sorpresa gratuita de hoy. ¡Vuelve mañana!');
      return null;
    }
    const buffs = this.getBuffs();
    const res = rollDailyGachaponPokemon(buffs.shinyMult);
    this.save.lastDailyBallGachaDate = today;
    const pet = this.addRecruitedPokemon(
      res.dex,
      res.isShiny,
      'caught',
      `Gachapón Diario: ${res.name}${res.isShiny ? ' ★SHINY' : ''}`,
      `Salió de la cápsula Poké Ball diaria (${res.tier.toUpperCase()}).`,
      26
    );
    const pos = this.getBuildingWorldCenter('pokeball_gachapon');
    this.spawnBurst(pos.x, pos.y, '★', '#fde047', 14);
    this.emitReward(res.tier === 'legendario' ? 120 : 45, 0, `¡${pet.nickname}!`, pos.x, pos.y);
    sanctuaryAudio.upgrade();
    this.notify(
      `🎰 ¡Gachapón Diario! ¡De la Poké Ball salió ${pet.nickname}${res.isShiny ? ' ★SHINY' : ''} (${res.tier.toUpperCase()})!`
    );
    this.persist();
    this.emit();
    return res;
  }

  buyMerchantOffer(offerId: string) {
    const merch = this.save.travelingMerchant;
    if (!merch) return;
    const offer = merch.offers.find((o) => o.id === offerId && !o.bought);
    if (!offer) return;

    if (offer.costCoins && offer.costCoins > 0) {
      if (this.save.coins < offer.costCoins) {
        this.notify(`Necesitas ${offer.costCoins} monedas para esta oferta del globo.`);
        return;
      }
      this.save.coins -= offer.costCoins;
    } else if (offer.costItems && offer.costItems.length > 0) {
      if (this.hasRequirements(offer.costItems)) {
        this.consumeRequirements(offer.costItems);
      } else if (this.save.coins >= 160) {
        this.save.coins -= 160;
      } else {
        this.notify('Te faltan ingredientes (o 160 monedas) para esta oferta loca.');
        return;
      }
    }

    offer.bought = true;
    if (offer.rewardKind === 'mystery_egg') {
      if (this.save.eggs.length >= 5) {
        this.notify('Tu Guardería ya tiene 5 huevos. ¡Te devolvemos 220 monedas en su lugar!');
        this.save.coins += 220;
      } else {
        this.save.eggs.push(createMysteryEgg('raro', Date.now()));
        this.notify('🥚 ¡Huevo Misterioso enviado a tu Guardería!');
      }
    } else if (offer.rewardKind === 'balls') {
      this.save.ballInventory.ultraball = (this.save.ballInventory.ultraball || 0) + (offer.rewardQty || 2);
      this.save.ballInventory.superball = (this.save.ballInventory.superball || 0) + 1;
      this.notify('🔴 ¡Recibiste ×2 Ultra Balls + ×1 Super Ball!');
    } else if (offer.rewardKind === 'upgrade_incubator') {
      this.save.incubatorSpeedLevel = Math.min(5, this.save.incubatorSpeedLevel + 1);
      this.notify('⚡ ¡Velocidad de Incubadora mejorada +1 nivel!');
    } else {
      this.save.materialInventory.baya_estrella = (this.save.materialInventory.baya_estrella || 0) + 3;
      this.save.materialInventory.miel_dorada = (this.save.materialInventory.miel_dorada || 0) + 2;
      this.notify('✨ ¡Recibiste ×3 Bayas Estrella + ×2 Miel Dorada!');
    }

    this.spawnBurst(merch.x, merch.y, '★', '#fde047', 10);
    sanctuaryAudio.upgrade();
    this.persist();
    this.emit();
  }

  completeMerchantTrade(mode: 'food' | 'pokemon', petUid?: string) {
    const merch = this.save.travelingMerchant;
    if (!merch || merch.tradeCompleted) return;
    if (mode === 'pokemon') {
      if (this.save.pokemon.length <= 1) {
        this.notify('🛡️ No puedes intercambiar a tu único Pokémon.');
        return;
      }
      const idx = this.save.pokemon.findIndex((p) => p.uid === petUid);
      if (idx === -1) return;
      if (this.isPetBusy(this.save.pokemon[idx].uid)) {
        this.notify('Ese Pokémon está ocupado ahora mismo.');
        return;
      }
      this.save.pokemon.splice(idx, 1);
      if (this.selectedPetUid === petUid) this.selectedPetUid = null;
    } else {
      if (!this.hasRequirements([merch.tradeFoodCost])) {
        this.notify(`Necesitas ${merch.tradeFoodCost.qty}× ${merch.tradeFoodCost.label} para este trato.`);
        return;
      }
      this.consumeRequirements([merch.tradeFoodCost]);
    }

    merch.tradeCompleted = true;
    const sp = POKEDEX_MAP.get(merch.tradeOfferDex);
    const pet = this.addRecruitedPokemon(
      merch.tradeOfferDex,
      merch.tradeOfferShiny,
      'caught',
      `Intercambio del Globo: ${sp?.name || 'Pokémon'}`,
      `Obtenido en un intercambio justo con ${merch.merchantName}.`,
      30
    );
    this.emitReward(65, 0, `¡${pet.nickname} recibido!`, merch.x, merch.y);
    sanctuaryAudio.upgrade();
    this.notify(`🎈 ¡Trato cerrado! ${pet.nickname} de otra región se unió a tu granja.`);
    this.persist();
    this.emit();
  }

  resolveMischievousPest(action: 'treat' | 'catch') {
    const pest = this.save.mischievousPest;
    if (!pest) return;
    this.save.mischievousPest = null;
    this.save.nextPestAtMs = Date.now() + (840 + Math.floor(Math.random() * 360)) * 1000;

    if (action === 'treat') {
      const hasFood = (this.save.foodInventory[pest.treatFoodId] || 0) > 0;
      if (hasFood) {
        this.save.foodInventory[pest.treatFoodId] -= 1;
      }
      const joins = hasFood ? Math.random() < 0.68 : Math.random() < 0.35;
      if (joins) {
        const pet = this.addRecruitedPokemon(
          pest.dex,
          false,
          'refuge',
          `Travesura Perdonada: ${pest.name}`,
          `Le ofreciste comida en vez de regañarle y decidió quedarse.`,
          32
        );
        this.emitReward(55, 65, `¡${pet.nickname} se unió!`, pest.x, pest.y);
        sanctuaryAudio.upgrade();
        this.notify(`🍓 ¡A ${pet.nickname} le encantó el detalle y se unió a tu santuario!`);
      } else {
        this.save.materialInventory.fresa_campo = (this.save.materialInventory.fresa_campo || 0) + 2;
        this.emitReward(35, 135, 'Cofre Travieso', pest.x, pest.y);
        sanctuaryAudio.harvest();
        this.notify(`🎁 ¡${pest.name} se fue feliz y dejó un cofre con +135 monedas y ×2 Fresas!`);
      }
    } else {
      const joins = Math.random() < 0.25;
      if (joins) {
        const pet = this.addRecruitedPokemon(
          pest.dex,
          false,
          'caught',
          `Pillado In Fraganti: ${pest.name}`,
          `Lo encontraste robando ${pest.stolenItemLabel} y se encariñó contigo.`,
          24
        );
        this.emitReward(50, 80, `¡${pet.nickname} se queda!`, pest.x, pest.y);
        sanctuaryAudio.upgrade();
        this.notify(`✨ ¡Pillaste a ${pet.nickname}! Se rindió entre risas y se quedó en tu granja.`);
      } else {
        this.save.materialInventory.miel_dorada = (this.save.materialInventory.miel_dorada || 0) + 1;
        this.save.materialInventory.trigo = (this.save.materialInventory.trigo || 0) + 2;
        this.emitReward(32, 115, 'Cofre Recuperado', pest.x, pest.y);
        sanctuaryAudio.harvest();
        this.notify(`🎁 ¡Pillaste a ${pest.name}! Soltó un cofre con +115 monedas y materiales.`);
      }
    }
    this.worldEventTrigger = null;
    this.persist();
    this.emit();
  }

  placeWelcomeDishFood(foodId: string) {
    const have = this.save.foodInventory[foodId] || 0;
    if (have <= 0) {
      this.notify('No tienes ese plato en tu inventario.');
      return;
    }
    this.save.foodInventory[foodId] = have - 1;
    const res = evaluateWelcomeDishAttraction(this.save, foodId);
    void loadPokemonSprites(res.dex, res.isShiny);

    this.save.welcomeDish = {
      placedFoodId: foodId,
      placedAtMs: Date.now(),
      attractedDex: res.dex,
      attractedShiny: res.isShiny,
      secretComboTitle: res.secret ? res.secret.title : null,
    };
    if (res.secret) {
      if (!this.save.discoveredSecretRecipes) this.save.discoveredSecretRecipes = [];
      if (!this.save.discoveredSecretRecipes.includes(res.secret.id)) {
        this.save.discoveredSecretRecipes.push(res.secret.id);
      }
    }
    const pos = this.getBuildingWorldCenter('welcome_dish');
    this.spawnBurst(pos.x, pos.y, res.secret ? '★' : '♪', res.secret ? '#fde047' : '#f472b6', 10);
    sanctuaryAudio.visitorArrived();
    const spName = POKEDEX_MAP.get(res.dex)?.name || 'Un Pokémon';
    this.notify(
      res.secret
        ? `🌟 ¡COMBINACIÓN SECRETA "${res.secret.title}"! ¡El aroma atrajo a ${spName}!`
        : `🍽️ ¡Dejaste comida en el Plato de Bienvenida! ¡${spName} se ha acercado a olfatear!`
    );
    this.persist();
    this.emit();
  }

  claimWelcomeDishVisitor(mode: 'recruit' | 'gift', ballId: BallId = 'pokeball') {
    const dish = this.save.welcomeDish;
    if (!dish || !dish.attractedDex) return;
    const dex = dish.attractedDex;
    const isShiny = Boolean(dish.attractedShiny);
    const isSecret = Boolean(dish.secretComboTitle);
    const spName = POKEDEX_MAP.get(dex)?.name || 'Pokémon';
    const pos = this.getBuildingWorldCenter('welcome_dish');

    if (mode === 'recruit') {
      // Secret combinations invite the Pokémon for FREE; regular dish uses 1 ball (or free if 0 balls & secret)
      if (!isSecret) {
        const stock = this.save.ballInventory[ballId] || 0;
        if (stock <= 0) {
          this.notify('Necesitas 1 Poké Ball para invitar a este visitante (¡o usa una Combinación Secreta!).');
          return;
        }
        this.save.ballInventory[ballId] = stock - 1;
      }
      const pet = this.addRecruitedPokemon(
        dex,
        isShiny,
        'refuge',
        isSecret ? `Altar Secreto: ${spName}` : `Plato de Bienvenida: ${spName}`,
        isSecret
          ? `Atraído por la combinación secreta "${dish.secretComboTitle}".`
          : `Se quedó tras probar tu merienda exterior.`,
        isSecret ? 36 : 24
      );
      this.emitReward(isSecret ? 95 : 48, isSecret ? 80 : 0, `¡${pet.nickname} llegó!`, pos.x, pos.y);
      sanctuaryAudio.upgrade();
      this.notify(`🍽️ ¡${pet.nickname} disfrutó el festín y se queda a vivir en tu granja!`);
    } else {
      this.emitReward(30, isSecret ? 150 : 85, `Regalo de ${spName}`, pos.x, pos.y);
      sanctuaryAudio.harvest();
      this.notify(`🎁 ¡${spName} comió feliz y te dejó monedas de agradecimiento!`);
    }

    this.save.welcomeDish = {
      placedFoodId: null,
      placedAtMs: 0,
      attractedDex: null,
      attractedShiny: false,
      secretComboTitle: null,
    };
    this.persist();
    this.emit();
  }

  private maybeTriggerStowaway(sourceLabel: string) {
    if (!this.save.starterChosen || this.save.stowawayEncounter) return;
    if (Math.random() > 0.24) return;
    const buffs = this.getBuffs();
    const enc = generateStowawayEncounter(Date.now(), sourceLabel, this.save.weather, buffs.shinyMult);
    void loadPokemonSprites(enc.dex, enc.isShiny);
    this.save.stowawayEncounter = enc;
    sanctuaryAudio.visitorArrived();
    this.notify(`👀 ¡POLIZÓN! ¡Un ${enc.name} salió de ${sourceLabel}! ¡Tienes 15 segundos!`);
    this.openWorldEvent('stowaway', enc.uid);
  }

  resolveStowaway(action: 'berry' | 'ball' | 'let_go', ballId: BallId = 'pokeball') {
    const enc = this.save.stowawayEncounter;
    if (!enc) return;
    this.save.stowawayEncounter = null;

    if (action === 'let_go') {
      this.emitReward(15, 25, 'Adiós amiguito');
      sanctuaryAudio.tap();
      this.worldEventTrigger = null;
      this.persist();
      this.emit();
      return;
    }

    if (action === 'berry') {
      const hasBerry = (this.save.foodInventory[enc.favoriteBerryId] || 0) > 0;
      if (hasBerry) this.save.foodInventory[enc.favoriteBerryId] -= 1;
      if (hasBerry ? Math.random() < 0.72 : Math.random() < 0.35) {
        const pet = this.addRecruitedPokemon(
          enc.dex,
          enc.isShiny,
          'caught',
          `Polizón Amistoso: ${enc.name}`,
          `Apareció en ${enc.sourceLabel} y le ofreciste su baya favorita.`,
          28
        );
        this.emitReward(52, 0, `¡${pet.nickname} se unió!`);
        sanctuaryAudio.upgrade();
        this.notify(`🍓 ¡${pet.nickname} aceptó tu baya y se unió a tu santuario!`);
      } else {
        this.emitReward(28, 65, `Regalo de ${enc.name}`);
        sanctuaryAudio.harvest();
        this.notify(`✨ ${enc.name} probó la baya, saltó contento y te dejó +65 monedas.`);
      }
    } else {
      const stock = this.save.ballInventory[ballId] || 0;
      if (stock <= 0) {
        this.save.stowawayEncounter = enc; // Restore so they can pick berry!
        this.notify('No te quedan de esas Poké Balls.');
        return;
      }
      this.save.ballInventory[ballId] = stock - 1;
      const rate = ballId === 'masterball' || ballId === 'ultraball' ? 1 : ballId === 'superball' ? 0.92 : 0.82;
      if (Math.random() <= rate) {
        const pet = this.addRecruitedPokemon(
          enc.dex,
          enc.isShiny,
          'caught',
          `Polizón Atrapado: ${enc.name}`,
          `Sorprendido saliendo de ${enc.sourceLabel}.`,
          22
        );
        this.emitReward(58, 0, `¡${pet.nickname} capturado!`);
        sanctuaryAudio.upgrade();
        this.notify(`🔴 ¡Atrapaste al polizón ${pet.nickname} antes de que escapara!`);
      } else {
        sanctuaryAudio.dislike();
        this.notify(`💨 ¡Uy! ${enc.name} esquivó la Poké Ball y salió corriendo.`);
      }
    }
    this.worldEventTrigger = null;
    this.persist();
    this.emit();
  }

  tapShakingProp() {
    const shake = this.save.shakingProp;
    if (!shake) return;
    this.save.shakingProp = null;
    this.save.nextShakingPropAtMs = Date.now() + (240 + Math.floor(Math.random() * 120)) * 1000;
    this.spawnBurst(shake.x, shake.y, '🍃', '#4ade80', 10);
    this.save.materialInventory.hoja_viento = (this.save.materialInventory.hoja_viento || 0) + 1;

    const sp = POKEDEX_MAP.get(shake.dex);
    const enc = {
      uid: `stow_sh_${Date.now()}`,
      sourceLabel: shake.propName,
      dex: shake.dex,
      name: sp?.name || `Pokémon #${shake.dex}`,
      isShiny: shake.isShiny,
      spawnedAtMs: Date.now(),
      expiresAtMs: Date.now() + 18 * 1000,
      favoriteBerryId: 'blueberries',
      favoriteBerryLabel: 'Arándanos frescos',
    };
    void loadPokemonSprites(enc.dex, enc.isShiny);
    this.save.stowawayEncounter = enc;
    sanctuaryAudio.visitorArrived();
    this.notify(`🌿 ¡De ${shake.propName} saltó un ${enc.name} salvaje (+1 Hoja de Viento)!`);
    this.openWorldEvent('stowaway', enc.uid);
    this.persist();
    this.emit();
  }

  adoptRescueRaffleEgg(tier: 'normal' | 'raro' | 'legendario') {
    const cost = tier === 'legendario' ? 980 : tier === 'raro' ? 480 : 220;
    if (this.save.eggs.length >= 5) {
      this.notify('Tu Guardería ya tiene 5 huevos. Eclosiona alguno antes de adoptar más.');
      return;
    }
    if (this.save.coins < cost) {
      this.notify(`Necesitas ${cost} monedas para adoptar este Huevo Misterioso.`);
      return;
    }
    this.save.coins -= cost;
    this.save.eggs.push(createMysteryEgg(tier, Date.now()));
    const pos = this.getBuildingWorldCenter('rescue_raffle');
    this.spawnBurst(pos.x, pos.y, '🥚', '#f59e0b', 10);
    sanctuaryAudio.upgrade();
    this.notify('🥚 ¡Adoptaste un Huevo Misterioso (???)! Míralo incubar en La Guardería.');
    this.persist();
    this.emit();
  }

  interactMigrationMember(
    memberUid: string,
    action: 'catch' | 'gift' | 'leader_action1' | 'leader_action2' | 'leader_recruit'
  ) {
    const mig = this.save.migrationEvent;
    if (!mig) return;
    const m = mig.members.find((x) => x.uid === memberUid && !x.resolved);
    if (!m) return;
    const sp = POKEDEX_MAP.get(m.dex);

    if (m.isLeader) {
      if (action === 'leader_action1') {
        if (m.action1Done) return;
        const req = m.action1Req;
        if (req && !this.hasRequirements([req])) {
          this.notify(`Necesitas ${req.qty}× ${req.label} para calmar al Líder.`);
          return;
        }
        if (req) this.consumeRequirements([req]);
        m.action1Done = true;
        this.spawnBurst(m.x, m.y, '♥', '#fb7185', 8);
        sanctuaryAudio.pet();
        this.notify(`🍓 ¡Paso 1/2 listo! ${sp?.name || 'El Líder'} aceptó tu ofrenda.`);
      } else if (action === 'leader_action2') {
        if (m.action2Done) return;
        m.action2Done = true;
        this.spawnBurst(m.x, m.y, '♪', '#38bdf8', 10);
        sanctuaryAudio.play();
        this.notify(`🎵 ¡Paso 2/2 listo! La melodía calmó a ${sp?.name || 'el Líder'}.`);
      } else if (action === 'leader_recruit') {
        if (!m.action1Done || !m.action2Done) {
          this.notify('¡Completa las 2 acciones en tiempo real (Comida + Melodía) antes de reclutar al Líder!');
          return;
        }
        m.resolved = true;
        const pet = this.addRecruitedPokemon(
          m.dex,
          m.isShiny,
          'caught',
          `Líder de Migración: ${sp?.name || 'Pokémon'}`,
          `Reclutado con el combo de doble acción durante "${mig.themeTitle}".`,
          42
        );
        this.emitReward(120, 140, `★ ¡Líder ${pet.nickname}!`, m.x, m.y);
        sanctuaryAudio.upgrade();
        this.notify(`🌟 ¡INCREÍBLE! ¡El Líder Raro ${pet.nickname} se unió a tu santuario!`);
        this.worldEventTrigger = null;
      }
      this.persist();
      this.emit();
      return;
    }

    if (action === 'catch') {
      if ((this.save.ballInventory.pokeball || 0) <= 0) {
        this.notify('Necesitas 1 Poké Ball para capturar a este viajero de la manada.');
        return;
      }
      this.save.ballInventory.pokeball -= 1;
      m.resolved = true;
      const pet = this.addRecruitedPokemon(
        m.dex,
        m.isShiny,
        'caught',
        `Manada del Valle: ${sp?.name || 'Pokémon'}`,
        `Se unió durante "${mig.themeTitle}".`,
        26
      );
      this.emitReward(52, 0, `¡${pet.nickname}!`, m.x, m.y);
      sanctuaryAudio.upgrade();
      this.notify(`🌿 ¡${pet.nickname} de la migración se unió a tu granja!`);
    } else {
      m.resolved = true;
      this.emitReward(28, 72, `Saludo de ${sp?.name || 'Viajero'}`, m.x, m.y);
      sanctuaryAudio.harvest();
      this.notify(`✨ ${sp?.name || 'El Pokémon'} de la manada te dejó +72 monedas de recuerdo.`);
    }
    this.persist();
    this.emit();
  }

  advanceRescueChain() {
    const rc = this.save.rescueChain;
    if (!rc) return;
    if (rc.step === 1) {
      if (this.hasRequirements([rc.step1Req])) {
        this.consumeRequirements([rc.step1Req]);
      } else if (this.save.coins >= 25) {
        this.save.coins -= 25;
      } else {
        this.notify(`Necesitas 1× ${rc.step1Req.label} (o 25 monedas) para el Paso 1.`);
        return;
      }
      rc.step = 2;
      this.spawnBurst(rc.x, rc.y, '♥', '#fb7185', 8);
      sanctuaryAudio.pet();
      this.notify(`💚 Paso 1/3 completado: ¡${rc.name} ya no tiene tanto miedo!`);
    } else if (rc.step === 2) {
      if (!this.hasRequirements([rc.step2Req])) {
        this.notify(`Necesitas 1× ${rc.step2Req.label} para el Paso 2 del rescate.`);
        return;
      }
      this.consumeRequirements([rc.step2Req]);
      rc.step = 3;
      this.spawnBurst(rc.x, rc.y, '★', '#fde047', 8);
      sanctuaryAudio.tap();
      this.notify(`✨ Paso 2/3 completado: ¡${rc.name} confía en tu Poké Ball! Solo falta un abrazo.`);
    } else {
      this.save.rescueChain = null;
      this.save.nextRescueChainAtMs = Date.now() + (1320 + Math.floor(Math.random() * 600)) * 1000;
      const pet = this.addRecruitedPokemon(
        rc.dex,
        rc.isShiny,
        'refuge',
        `Rescate 3 Pasos: ${rc.name}`,
        `Completaste "${rc.storyTitle}" y se quedó a vivir contigo.`,
        44
      );
      this.emitReward(95, 110, `¡${pet.nickname} rescatado!`, rc.x, rc.y);
      sanctuaryAudio.upgrade();
      this.notify(`💖 ¡RESCATE COMPLETO! ¡${pet.nickname} ahora forma parte de tu familia!`);
      this.worldEventTrigger = null;
    }
    this.persist();
    this.emit();
  }

  playMusicStageMelody() {
    const now = Date.now();
    const last = this.save.facilityCooldowns['music_stage'] || 0;
    const cdMs = 90 * 1000;
    if (now - last < cdMs) {
      const rem = Math.ceil((cdMs - (now - last)) / 1000);
      this.notify(`El Escenario Musical se recarga en ${rem}s.`);
      return;
    }
    this.save.facilityCooldowns['music_stage'] = now;
    for (const p of this.save.pokemon) {
      p.happiness = Math.min(100, p.happiness + 18);
      p.stress = Math.max(0, p.stress - 22);
      p.bond = Math.min(100, p.bond + 4);
      p.emoteIcon = '♪';
      p.emoteTimer = 5;
      this.spawnBurst(p.x, p.y, '♪', '#c084fc', 4);
    }
    let leaderNote = '';
    const leader = this.save.migrationEvent?.members.find((m) => m.isLeader && !m.resolved);
    if (leader && !leader.action2Done) {
      leader.action2Done = true;
      leaderNote = ' ¡Y la melodía calmó automáticamente al Líder de la Migración!';
    }
    const pos = this.getBuildingWorldCenter('music_stage');
    this.spawnBurst(pos.x, pos.y, '♪', '#f472b6', 14);
    this.emitReward(45, 35, 'Concierto del Valle', pos.x, pos.y);
    sanctuaryAudio.play();
    this.notify(`🎵 ¡Concierto mágico! Todos tus Pokémon son más felices y serenos.${leaderNote}`);
    this.persist();
    this.emit();
  }

  // --- LEVEL-15 POKÉMON CLOTHING BOUTIQUE (BUY & DRESS WITH LIKES/DISLIKES!) ---

  buyClothingItem(clothingId: string) {
    const item = CLOTHING_MAP.get(clothingId);
    if (!item) return;
    const reqLevel = Math.max(FEATURE_UNLOCK_LEVELS.clothing_shop, item.minLevel);
    if (this.save.level < reqLevel) {
      this.notify(`${item.name} se desbloquea en Nivel ${reqLevel}.`);
      return;
    }
    const storePrice = getStorePrice(item.price, 'clothing');
    if (this.save.coins < storePrice) {
      this.notify(`Necesitas ${storePrice} monedas para comprar ${item.name}.`);
      return;
    }
    this.save.coins -= storePrice;
    this.save.clothingInventory[clothingId] = (this.save.clothingInventory[clothingId] || 0) + 1;
    sanctuaryAudio.upgrade();
    this.notify(`👗 Compraste ${item.name}. ¡Pruébasela a tus Pokémon desde su ficha!`);
    this.persist();
    this.emit();
  }

  equipClothing(petUid: string, clothingId: string | null) {
    const p = this.save.pokemon.find((x) => x.uid === petUid);
    if (!p) return;

    // Return previous clothing to chest
    if (p.equippedClothingId) {
      this.save.clothingInventory[p.equippedClothingId] =
        (this.save.clothingInventory[p.equippedClothingId] || 0) + 1;
      p.equippedClothingId = null;
    }

    if (!clothingId) {
      p.speechText = '¡Sin ropa por ahora!';
      p.speechTimer = 4;
      this.refreshAllCompatibilities();
      sanctuaryAudio.tap();
      this.persist();
      this.emit();
      return;
    }

    const item = CLOTHING_MAP.get(clothingId);
    if (!item) return;
    const stock = this.save.clothingInventory[clothingId] || 0;
    if (stock <= 0) {
      this.notify(`No tienes ${item.name} en tu cofre.`);
      return;
    }

    this.save.clothingInventory[clothingId] = stock - 1;
    p.equippedClothingId = clothingId;

    const reaction = evaluateClothingReaction(p, clothingId);
    p.happiness = Math.max(5, Math.min(100, p.happiness + reaction.moodDelta));
    p.bond = Math.max(0, Math.min(100, p.bond + reaction.bondDelta));
    p.stress = Math.max(0, Math.min(100, p.stress + reaction.stressDelta));
    p.speechText = reaction.bubble;
    p.speechTimer = 8;

    this.refreshAllCompatibilities();
    if (reaction.reaction === 'odia') {
      sanctuaryAudio.dislike();
      this.spawnBurst(p.x, p.y, '✕', '#ef4444', 5);
    } else if (reaction.reaction === 'ama') {
      sanctuaryAudio.upgrade();
      this.spawnBurst(p.x, p.y, '♥', '#f472b6', 7);
      this.emitReward(16, 0, '¡Estilo Ideal!', p.x, p.y);
    } else {
      sanctuaryAudio.tap();
      this.spawnBurst(p.x, p.y, '✦', '#fde047', 4);
    }

    this.notify(`${p.nickname} se probó ${item.name}: ${reaction.reason}`);
    this.persist();
    this.emit();
  }

  // --- Missions & Special Upgrades ---

  getMissionProgress(m: MissionDef): number {
    const s = this.save.stats;
    switch (m.id) {
      case 'm_care_3':
        return s.careSessionsCount;
      case 'm_requests_3':
        return s.fulfilledRequestsCount;
      case 'm_clean_3':
        return s.cleanSessionsCount;
      case 'm_harvest_4':
        return s.harvestedCropsCount;
      case 'm_drops_4':
        return s.collectedDropsCount;
      case 'm_craft_2':
        return s.craftedItemsCount;
      case 'm_compat_85':
        return s.maxCompatibilityReached;
      case 'm_house_5':
      case 'm_house_12':
        return this.save.house.items.length;
      case 'm_catch_3':
        return s.caughtCount;
      case 'm_enclosures_3':
        return this.enclosures.length;
      case 'm_sectors_3':
        return this.save.sectors.filter((sec) => sec.unlocked).length;
      case 'm_hatch_2':
        return s.hatchedCount;
      case 'm_evolve_1':
        return s.evolvedCount;
      case 'm_species_8':
        return this.save.discoveredDexes.length;
      case 'm_shiny_1':
        return s.shinyFoundCount;
      default:
        return 0;
    }
  }

  getClaimableMissionCount(): number {
    return MISSIONS.filter(
      (m) => !this.save.claimedMissionIds.includes(m.id) && this.getMissionProgress(m) >= m.target
    ).length;
  }

  claimMission(missionId: string) {
    const m = MISSIONS.find((x) => x.id === missionId);
    if (!m) return;
    if (this.save.claimedMissionIds.includes(m.id)) return;
    if (this.getMissionProgress(m) < m.target) return;

    this.save.claimedMissionIds.push(m.id);
    if (m.rewardBall) {
      this.save.ballInventory[m.rewardBall.id] =
        (this.save.ballInventory[m.rewardBall.id] || 0) + m.rewardBall.qty;
    }
    if (m.rewardInterior) {
      this.save.interiorInventory[m.rewardInterior] =
        (this.save.interiorInventory[m.rewardInterior] || 0) + 1;
    }
    if (m.rewardMaterial) {
      this.save.materialInventory[m.rewardMaterial.id] =
        (this.save.materialInventory[m.rewardMaterial.id] || 0) + m.rewardMaterial.qty;
    }
    this.emitReward(m.rewardXp, m.rewardCoins, m.title);
    sanctuaryAudio.upgrade();
    this.notify(`¡Misión "${m.title}" completada!`);
    this.persist();
    this.emit();
  }

  buyShinyCharm() {
    if (this.save.shinyCharmOwned) return;
    if (this.save.level < SHINY_CHARM_MIN_LEVEL) {
      this.notify(`El Amuleto Iris requiere Nivel ${SHINY_CHARM_MIN_LEVEL}.`);
      return;
    }
    if (this.save.coins < SHINY_CHARM_PRICE) {
      this.notify(`Necesitas ${SHINY_CHARM_PRICE} monedas para conseguir el Amuleto Iris.`);
      return;
    }
    this.save.coins -= SHINY_CHARM_PRICE;
    this.save.shinyCharmOwned = true;
    this.emitReward(120, 0, 'Amuleto Iris');
    sanctuaryAudio.upgrade();
    this.notify('¡Amuleto Iris obtenido! Tu probabilidad de encontrar Pokémon Shiny se multiplica ×2.5.');
    this.persist();
    this.emit();
  }

  upgradeIncubator() {
    const lvl = this.save.incubatorSpeedLevel;
    if (lvl >= INCUBATOR_UPGRADE_COSTS.length) return;
    const cost = INCUBATOR_UPGRADE_COSTS[lvl];
    if (this.save.coins < cost) {
      this.notify(`Necesitas ${cost} monedas para mejorar la incubadora.`);
      return;
    }
    this.save.coins -= cost;
    this.save.incubatorSpeedLevel = lvl + 1;
    sanctuaryAudio.upgrade();
    this.notify(`¡Incubadora mejorada a Nivel ${this.save.incubatorSpeedLevel}!`);
    this.persist();
    this.emit();
  }

  // --- La Guardería (2h - 16h REAL TIME + STAGE-1 ONLY!) ---

  createEgg(tier: EggTier) {
    if (this.save.eggs.length >= 3) {
      this.notify('Las 3 incubadoras de la Guardería están llenas.');
      return;
    }
    const cfg = EGG_CONFIG[tier];
    if (this.save.level < cfg.minLevel) {
      this.notify(`${cfg.label} se desbloquea en Nivel ${cfg.minLevel}.`);
      return;
    }
    if (this.save.coins < cfg.price) {
      this.notify(`Necesitas ${cfg.price} monedas para crear un ${cfg.label}.`);
      return;
    }
    this.save.coins -= cfg.price;
    const egg: DaycareEgg = {
      uid: `egg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      tier,
      createdAtMs: Date.now(),
      durationSec: cfg.durationSec,
      elapsedSec: 0,
      ready: false,
    };
    this.save.eggs.push(egg);
    sanctuaryAudio.tap();
    this.notify(`¡${cfg.label} incubando! Tardará ${formatDurationHMS(cfg.durationSec)} reales.`);
    this.persist();
    this.emit();
  }

  hatchEggPreview(eggUid: string) {
    const egg = this.save.eggs.find((e) => e.uid === eggUid);
    if (!egg || !egg.ready || egg.hatchedPreview) return;

    const baseOnly = POKEDEX.filter((sp) => isBaseForm(sp.dex));
    const pool = baseOnly.filter((sp) => {
      if (egg.tier === 'normal') return sp.tier === 'common' || sp.tier === 'rare';
      if (egg.tier === 'elemental') return sp.tier === 'rare' || sp.tier === 'epic';
      if (egg.tier === 'raro') return sp.tier === 'epic' || sp.tier === 'rare';
      return sp.tier === 'epic' || sp.tier === 'legendary';
    });
    const sp = pool[Math.floor(Math.random() * pool.length)] || baseOnly[0] || POKEDEX[0];

    const buffs = this.getBuffs();
    const finalOdds = EGG_CONFIG[egg.tier].shinyOdds * buffs.shinyMult;
    const isShiny = Math.random() < finalOdds;

    const personality = PERSONALITY_IDS[Math.floor(Math.random() * PERSONALITY_IDS.length)];
    const prefs = inferFoodPreferences(sp.dex, Math.floor(Math.random() * 40));

    egg.hatchedPreview = {
      dex: sp.dex,
      isShiny,
      personality,
      favoriteFoodId: prefs.favoriteFoodId,
      likedCategory: prefs.likedCategory,
    };
    if (isShiny) {
      this.save.stats.shinyFoundCount += 1;
      this.notify(`¡INCREÍBLE! ¡Del huevo nació un ${sp.name} SHINY rarísimo!`);
    }
    void loadPokemonSprites(sp.dex, isShiny);
    sanctuaryAudio.upgrade();
    this.persist();
    this.emit();
  }

  decideHatchedEgg(eggUid: string, keep: boolean, customName?: string) {
    const idx = this.save.eggs.findIndex((e) => e.uid === eggUid);
    if (idx === -1) return;
    const egg = this.save.eggs[idx];
    const prev = egg.hatchedPreview;
    if (!prev) return;

    const sp = POKEDEX_MAP.get(prev.dex);
    this.save.eggs.splice(idx, 1);
    this.save.stats.hatchedCount += 1;

    if (keep) {
      this.recomputeEnclosures();
      if (this.enclosures.length === 0) {
        this.notify('Construye primero un recinto vallado para alojar a tu nueva cría.');
        this.save.eggs.splice(idx, 0, egg);
        return;
      }
      const tempPet = createFarmPokemon(prev.dex);
      const enc =
        this.enclosures.find((e) => e.dominantTheme === tempPet.preferredTheme) ||
        this.enclosures[0];
      const pt = pickPointInsideEnclosure(enc, this.save, sp?.types.includes('agua') || false);
      const pet = createFarmPokemon(prev.dex, {
        nickname: customName?.trim() || sp?.name || 'Cría',
        isShiny: prev.isShiny,
        personality: prev.personality,
        favoriteFoodId: prev.favoriteFoodId,
        enclosureId: enc.id,
        x: pt.x,
        y: pt.y,
        bond: 24,
      });
      this.save.pokemon.push(pet);
      this.recordAlbumMoment(
        pet.dex,
        pet.isShiny,
        'hatched',
        `Huevo eclosionado: ${pet.nickname}`,
        `Nacido en La Guardería e instalado en el recinto ${enc.dominantTheme}.`
      );
      this.refreshAllCompatibilities();
      this.emitReward(prev.isShiny ? 150 : 55, 0, `¡${pet.nickname}!`, pt.x, pt.y);
      this.notify(`¡${pet.nickname} nació y se instaló en tu Recinto ${enc.dominantTheme}!`);
    } else {
      const reward =
        egg.tier === 'legendario' ? 420 : egg.tier === 'raro' ? 210 : egg.tier === 'elemental' ? 110 : 55;
      this.emitReward(20, reward, 'Liberado');
      sanctuaryAudio.tap();
      this.notify(`${sp?.name || 'La cría'} partió feliz al bosque (+${reward} monedas).`);
    }

    this.persist();
    this.emit();
  }

  // --- Separate Wild Capture Zone (1 CAPTURE EVERY 24 HOURS!) ---

  getWildShinyOdds(): number {
    const buffs = this.getBuffs();
    const lureBoost =
      this.save.activeLure && this.save.activeLure.expiresAtMs > Date.now()
        ? LURE_MAP.get(this.save.activeLure.lureId)?.shinyBoost || 1
        : 1;
    return 0.008 * buffs.shinyMult * lureBoost;
  }

  rollWildZonePokemon(silent = false) {
    if (!silent) {
      if (!this.canRerollWildToday()) {
        this.notify('Ya usaste tu refresco diario de la Zona Salvaje (1 por día real). ¡Vuelve mañana!');
        return;
      }
      this.save.wildLastRerollDate = this.getTodayDateKey();
    }

    const list: WildPokemonEntity[] = [];
    const shinyRate = this.getWildShinyOdds();
    let shinySpawnedName: string | null = null;
    const baseSpecies = POKEDEX.filter((s) => isBaseForm(s.dex));
    const lureDef =
      this.save.activeLure && this.save.activeLure.expiresAtMs > Date.now()
        ? LURE_MAP.get(this.save.activeLure.lureId)
        : null;

    for (let i = 0; i < 10; i++) {
      let sp = baseSpecies[0] || POKEDEX[0];
      if (lureDef && i < 3) {
        const lDex = lureDef.speciesPool[Math.floor(Math.random() * lureDef.speciesPool.length)];
        sp = POKEDEX_MAP.get(lDex) || sp;
      } else {
        const roll = Math.random();
        const targetTier =
          this.save.level >= 8 && roll < 0.04
            ? 'legendary'
            : this.save.level >= 4 && roll < 0.18
            ? 'epic'
            : roll < 0.5
            ? 'rare'
            : 'common';
        let pool = baseSpecies.filter((s) => s.tier === targetTier);
        if (pool.length === 0) pool = baseSpecies;
        sp = pool[Math.floor(Math.random() * pool.length)] || sp;
      }
      const isShiny = Math.random() < shinyRate;
      if (isShiny) shinySpawnedName = sp.name;

      const personality = PERSONALITY_IDS[Math.floor(Math.random() * PERSONALITY_IDS.length)];
      const prefs = inferFoodPreferences(sp.dex, i * 11);
      const rawRate =
        sp.tier === 'legendary' ? 0.03 : sp.tier === 'epic' ? 0.08 : sp.tier === 'rare' ? 0.14 : 0.24;
      const baseCatchRate = isShiny ? rawRate * 0.75 : rawRate;

      const x = (3 + Math.random() * (WILD_COLS - 6)) * TILE_PX;
      const y = (3 + Math.random() * (WILD_ROWS - 6)) * TILE_PX;
      void loadPokemonSprites(sp.dex, isShiny);

      list.push({
        uid: `wild_${Date.now()}_${i}_${Math.random().toString(36).slice(2, 5)}`,
        dex: sp.dex,
        isShiny,
        level: Math.max(1, Math.min(25, this.save.level * 2 + Math.floor(Math.random() * 5))),
        personality,
        favoriteFoodId: prefs.favoriteFoodId,
        likedCategory: prefs.likedCategory,
        baseCatchRate,
        x,
        y,
        targetX: x,
        targetY: y,
        dirX: 0,
        dirY: 1,
        hopPhase: Math.random() * Math.PI * 2,
      });
    }
    this.wildPokemon = list;
    this.selectedWildUid = null;
    if (!silent) {
      this.persist();
      if (shinySpawnedName) {
        sanctuaryAudio.upgrade();
        this.notify(`★ ¡DESTELLO SHINY! ¡Ha aparecido un ${shinySpawnedName} SHINY en la Zona Salvaje!`);
      } else {
        this.notify('🌿 ¡Nuevos Pokémon salvajes avistados! (Próximo refresco disponible mañana)');
      }
    }
    this.emit();
  }

  throwBallAtWild(wildUid: string, ballId: BallId): CatchAttemptResult | null {
    // Enforce 1 wild capture every 24 hours!
    const remMs = this.getWildCaptureRemainingMs();
    if (remMs > 0) {
      this.notify(
        `Solo puedes capturar 1 Pokémon salvaje cada 24h. Próxima captura disponible en ${formatDurationHMS(
          remMs / 1000
        )}.`
      );
      return null;
    }

    const idx = this.wildPokemon.findIndex((w) => w.uid === wildUid);
    if (idx === -1) return null;
    const w = this.wildPokemon[idx];
    const ball = BALL_MAP.get(ballId);
    if (!ball) return null;

    const stock = this.save.ballInventory[ballId] || 0;
    if (stock <= 0) {
      this.notify(`No te quedan ${ball.name}. Cómpralas en la Tienda o fórjalas en el Taller.`);
      return null;
    }

    sanctuaryAudio.unlock();
    this.save.ballInventory[ballId] = stock - 1;
    const sp = POKEDEX_MAP.get(w.dex);

    const chance = ball.guaranteed ? 1 : Math.min(0.58, w.baseCatchRate * ball.catchRateMult);
    const roll = Math.random();
    const caught = roll <= chance;
    const shakes: 1 | 2 | 3 = caught
      ? 3
      : roll <= chance + 0.18
      ? 3
      : roll <= chance + 0.38
      ? 2
      : 1;

    if (caught) {
      this.wildPokemon.splice(idx, 1);
      this.save.lastWildCaptureAt = Date.now(); // Start 24-hour capture cooldown!
      this.recomputeEnclosures();
      const tempPet = createFarmPokemon(w.dex);
      const enc =
        this.enclosures.find((e) => e.dominantTheme === tempPet.preferredTheme) ||
        this.enclosures[0] ||
        null;
      const pt = enc
        ? pickPointInsideEnclosure(enc, this.save, sp?.types.includes('agua') || false)
        : { x: (PLAYER_HOUSE_COORDS.col + 5) * TILE_PX, y: (PLAYER_HOUSE_COORDS.row + 15) * TILE_PX };

      const newPet = createFarmPokemon(w.dex, {
        isShiny: w.isShiny,
        personality: w.personality,
        favoriteFoodId: w.favoriteFoodId,
        enclosureId: enc?.id || null,
        x: pt.x,
        y: pt.y,
        bond: 18 + (ball.bondBonus || 0),
      });
      this.save.pokemon.push(newPet);
      this.recordAlbumMoment(
        w.dex,
        w.isShiny,
        'caught',
        `Capturado: ${sp?.name || 'Pokémon'}${w.isShiny ? ' ★SHINY' : ''}`,
        `Atrapado en la Zona Salvaje usando ${ball.name}.`
      );
      this.save.stats.caughtCount += 1;
      if (w.isShiny) this.save.stats.shinyFoundCount += 1;
      this.refreshAllCompatibilities();
      this.emitReward(
        (sp?.tier === 'legendary' ? 120 : sp?.tier === 'epic' ? 70 : 40) + (w.isShiny ? 160 : 0),
        0,
        `¡${sp?.name || 'Capturado'}!`
      );
      sanctuaryAudio.upgrade();
      this.spawnBurst(w.x, w.y, '★', '#fde047', w.isShiny ? 14 : 8);
      this.selectedWildUid = null;
      this.persist();
      this.emit();

      return {
        wildUid,
        dex: w.dex,
        ballId,
        caught: true,
        fled: false,
        isShiny: w.isShiny,
        shakes: 3,
        chancePct: Math.round(chance * 100),
        message: w.isShiny
          ? `¡BRILLANTE! ¡Capturaste un ${sp?.name || 'Pokémon'} SHINY! (Próxima captura salvaje en 24h)`
          : `¡${sp?.name || 'Pokémon'} capturado! (Límite diario alcanzado: próxima captura en 24h)`,
      };
    }

    const fled = Math.random() < (w.isShiny ? 0.14 : 0.26);
    sanctuaryAudio.dislike();
    if (fled) {
      this.wildPokemon.splice(idx, 1);
      this.selectedWildUid = null;
    }
    this.persist();
    this.emit();
    return {
      wildUid,
      dex: w.dex,
      ballId,
      caught: false,
      fled,
      isShiny: w.isShiny,
      shakes,
      chancePct: Math.round(chance * 100),
      message: fled
        ? `¡${sp?.name || 'El Pokémon'} rompió la ${ball.name} y huyó!`
        : `¡Casi! ${sp?.name || 'El Pokémon'} se liberó tras ${shakes} sacudida${shakes > 1 ? 's' : ''}.`,
    };
  }

  // --- EL CAMPO DE BATALLA (Nv.2+, Máx 3 combates diarios, Derrota = Debilitamiento permanente, Victoria = Captura 100%) ---

  getBattleRemainingToday(): number {
    const today = new Date().toISOString().slice(0, 10);
    const used = this.save.battleDailyDate === today ? this.save.battleDailyCount || 0 : 0;
    return Math.max(0, BATTLE_DAILY_LIMIT - used);
  }

  rollBattleOpponent(): BattleOpponent {
    // Weighted by rarity: Common 64%, Rare 25%, Epic 9%, Legendary 2%
    const roll = Math.random();
    const targetTier: 'common' | 'rare' | 'epic' | 'legendary' =
      roll < 0.02 ? 'legendary' : roll < 0.11 ? 'epic' : roll < 0.36 ? 'rare' : 'common';

    const pool = POKEDEX.filter((s) => s.tier === targetTier);
    const chosen = pool[Math.floor(Math.random() * pool.length)] || POKEDEX[0];

    const shinyRate = this.save.shinyCharmOwned ? 0.035 : 0.012;
    const isShiny = Math.random() < shinyRate;
    const baseLvl = Math.max(3, Math.min(95, this.save.level * 2 + Math.floor(Math.random() * 5)));
    const tierBasePower =
      chosen.tier === 'legendary' ? 38 : chosen.tier === 'epic' ? 28 : chosen.tier === 'rare' ? 20 : 12;
    const powerRating = tierBasePower + Math.floor(Math.random() * 7) - 3;

    return {
      dex: chosen.dex,
      name: chosen.name,
      tier: chosen.tier,
      types: [...chosen.types],
      level: baseLvl,
      isShiny,
      powerRating,
    };
  }

  /**
   * Returns the persistent Battle Arena opponent.
   * Stays identical across closing/reopening the arena until defeated OR 8 real hours pass!
   */
  getOrRollActiveBattleOpponent(): { opponent: BattleOpponent; expiresAtMs: number } {
    const now = Date.now();
    if (
      this.save.activeBattleOpponent &&
      this.save.battleOpponentExpiresAtMs &&
      now < this.save.battleOpponentExpiresAtMs
    ) {
      return {
        opponent: this.save.activeBattleOpponent,
        expiresAtMs: this.save.battleOpponentExpiresAtMs,
      };
    }
    const opponent = this.rollBattleOpponent();
    const expiresAtMs = now + BATTLE_OPPONENT_ROTATION_MS;
    this.save.activeBattleOpponent = opponent;
    this.save.battleOpponentExpiresAtMs = expiresAtMs;
    this.persist();
    return { opponent, expiresAtMs };
  }

  resolveArenaBattle(
    petUid: string,
    opponent: BattleOpponent,
    minigamePassed: boolean
  ): BattleOutcome | null {
    if (this.save.level < FEATURE_UNLOCK_LEVELS.battle_arena) {
      this.notify('El Campo de Batalla se desbloquea en Nivel 2.');
      return null;
    }
    if (this.save.pokemon.length <= 1) {
      sanctuaryAudio.dislike();
      this.notify('🛡️ Necesitas al menos 2 Pokémon en tu santuario para poder combatir.');
      return null;
    }
    if (this.getBattleRemainingToday() <= 0) {
      this.notify('Ya has completado los 3 combates diarios del Campo de Batalla. ¡Vuelve mañana!');
      return null;
    }
    const petIdx = this.save.pokemon.findIndex((p) => p.uid === petUid);
    if (petIdx === -1) return null;
    const pet = this.save.pokemon[petIdx];
    if (this.isPetBusy(pet.uid)) {
      this.notify(`${pet.nickname} está ocupado ahora mismo.`);
      return null;
    }

    const today = new Date().toISOString().slice(0, 10);
    if (this.save.battleDailyDate !== today) {
      this.save.battleDailyDate = today;
      this.save.battleDailyCount = 0;
    }
    this.save.battleDailyCount = (this.save.battleDailyCount || 0) + 1;

    const analysis = calculateBattleWinChance(pet, opponent);
    // Failing the tactical mini-game ALWAYS causes defeat regardless of probability!
    const won = minigamePassed && Math.random() < analysis.winChance;

    if (!won) {
      // PERMANENT FAINT: The Pokémon is permanently weakened and removed from the sanctuary!
      const lostName = pet.nickname;
      const lostDex = pet.dex;
      const lostShiny = pet.isShiny;
      this.save.pokemon.splice(petIdx, 1);
      this.save.lostPokemonNames.push(lostName);
      if (this.selectedPetUid === pet.uid) this.selectedPetUid = null;
      this.recordAlbumMoment(
        lostDex,
        lostShiny,
        'battle_lost',
        `Debilitado en combate: ${lostName}`,
        minigamePassed
          ? `Cayó en el Campo de Batalla frente a ${opponent.name} (${analysis.winPercent}% prob.).`
          : `Falló la maniobra táctica frente a ${opponent.name} y se debilitó para siempre.`
      );
      this.refreshAllCompatibilities();
      sanctuaryAudio.dislike();
      this.notify(`💔 ${lostName} perdió el combate y se debilitó para siempre...`);
      this.persist();
      this.emit();
      return {
        won: false,
        reason: minigamePassed ? 'outmatched' : 'minigame_failed',
        winPercent: analysis.winPercent,
        lostPetName: lostName,
      };
    }

    // VICTORY! Defeating the arena opponent clears the 8h lock so the next challenger is fresh!
    this.save.activeBattleOpponent = null;
    this.save.battleOpponentExpiresAtMs = 0;
    pet.battleWins = (pet.battleWins || 0) + 1;
    pet.evolutionPoints = (pet.evolutionPoints || 0) + 55;
    pet.energy = Math.max(8, pet.energy - 22);
    pet.hunger = Math.max(8, pet.hunger - 5);
    pet.happiness = Math.min(100, pet.happiness + 14);
    pet.bond = Math.min(100, pet.bond + 10);
    pet.speechText = `¡Gané a ${opponent.name}! ¡Siento el poder evolutivo! ⚔`;
    pet.speechTimer = 9;

    const rewardCoins =
      opponent.tier === 'legendary' ? 280 : opponent.tier === 'epic' ? 190 : opponent.tier === 'rare' ? 140 : 95;
    const rewardXp =
      opponent.tier === 'legendary' ? 110 : opponent.tier === 'epic' ? 75 : opponent.tier === 'rare' ? 50 : 35;

    this.save.materialInventory.gema_combate = (this.save.materialInventory.gema_combate || 0) + 1;
    this.recordAlbumMoment(
      pet.dex,
      pet.isShiny,
      'battle_won',
      `Victoria en Arena: ${pet.nickname}`,
      `Derrotó a ${opponent.name}${opponent.isShiny ? ' ★SHINY' : ''} en el Campo de Batalla.`
    );
    this.emitReward(rewardXp, rewardCoins, `¡Victoria vs ${opponent.name}!`);
    sanctuaryAudio.upgrade();
    this.persist();
    this.emit();

    return {
      won: true,
      reason: 'victory',
      winPercent: analysis.winPercent,
      rewardCoins,
      rewardXp,
    };
  }

  captureDefeatedArenaPokemon(
    opponent: BattleOpponent,
    ballId: BallId
  ): { success: boolean; nickname?: string; reason?: string } {
    const ball = BALL_MAP.get(ballId);
    if (!ball) return { success: false, reason: 'Poké Ball no válida.' };
    const stock = this.save.ballInventory[ballId] || 0;
    if (stock <= 0) {
      return { success: false, reason: `No te quedan ${ball.name}. Compra más en el edificio Tienda.` };
    }

    this.save.ballInventory[ballId] = stock - 1;
    this.recomputeEnclosures();
    const sp = POKEDEX_MAP.get(opponent.dex);
    const tempPet = createFarmPokemon(opponent.dex);
    const enc =
      this.enclosures.find((e) => e.dominantTheme === tempPet.preferredTheme) ||
      this.enclosures[0] ||
      null;
    const pt = enc
      ? pickPointInsideEnclosure(enc, this.save, sp?.types.includes('agua') || false)
      : { x: (PLAYER_HOUSE_COORDS.col + 5) * TILE_PX, y: (PLAYER_HOUSE_COORDS.row + 15) * TILE_PX };

    const newPet = createFarmPokemon(opponent.dex, {
      isShiny: opponent.isShiny,
      enclosureId: enc?.id || null,
      x: pt.x,
      y: pt.y,
      bond: 22 + (ball.bondBonus || 0),
    });
    this.save.pokemon.push(newPet);
    this.save.stats.caughtCount += 1;
    if (opponent.isShiny) this.save.stats.shinyFoundCount += 1;
    this.recordAlbumMoment(
      opponent.dex,
      opponent.isShiny,
      'caught',
      `Capturado en Combate: ${opponent.name}${opponent.isShiny ? ' ★SHINY' : ''}`,
      `Reclutado tras vencerlo en el Campo de Batalla con ${ball.name} (100%).`
    );
    this.refreshAllCompatibilities();
    this.emitReward(
      (opponent.tier === 'legendary' ? 140 : opponent.tier === 'epic' ? 85 : 55) + (opponent.isShiny ? 160 : 0),
      0,
      `¡${opponent.name} capturado!`
    );
    sanctuaryAudio.upgrade();
    this.notify(`🎉 ¡${opponent.name} se ha unido a tu santuario tras el combate!`);
    this.persist();
    this.emit();
    return { success: true, nickname: newPet.nickname };
  }

  // --- Shops ---

  buyBall(ballId: BallId, qty = 1) {
    const def = BALL_MAP.get(ballId);
    if (!def) return;
    const total = getStorePrice(def.price, 'ball') * qty;
    if (this.save.coins < total) {
      this.notify(`Necesitas ${total} monedas para comprar ${qty}× ${def.name}.`);
      return;
    }
    this.save.coins -= total;
    this.save.ballInventory[ballId] = (this.save.ballInventory[ballId] || 0) + qty;
    sanctuaryAudio.tap();
    this.persist();
    this.emit();
  }

  buyMedicine(medId: MedicineId) {
    const def = MEDICINE_MAP.get(medId);
    if (!def || def.shopHidden) return;
    const storePrice = getStorePrice(def.price, 'medicine');
    if (this.save.coins < storePrice) {
      this.notify(`Necesitas ${storePrice} monedas para comprar ${def.name}.`);
      return;
    }
    this.save.coins -= storePrice;
    this.save.medicineInventory[medId] = (this.save.medicineInventory[medId] || 0) + 1;
    sanctuaryAudio.tap();
    this.persist();
    this.emit();
  }

  buyFood(foodId: string) {
    const def = FOOD_MAP.get(foodId);
    if (!def) return;
    const storePrice = getStorePrice(def.buyPrice, 'food');
    if (this.save.coins < storePrice) {
      this.notify(`Necesitas ${storePrice} monedas para comprar ${def.name}.`);
      return;
    }
    this.save.coins -= storePrice;
    this.save.foodInventory[foodId] = (this.save.foodInventory[foodId] || 0) + 1;
    sanctuaryAudio.tap();
    this.persist();
    this.emit();
  }

  buyProp(propId: string) {
    const def = PROP_MAP.get(propId);
    if (!def) return;
    if (def.requiredLevel && this.save.level < def.requiredLevel) {
      this.notify(`${def.name} requiere Nivel ${def.requiredLevel}.`);
      return;
    }
    if (
      def.uniqueFacility &&
      (this.save.objects.some((o) => o.propId === propId) || (this.save.decorInventory[propId] || 0) > 0)
    ) {
      this.notify(`Ya posees ${def.name}. Colócalo desde el botón Construir.`);
      return;
    }
    const storePrice = getStorePrice(def.price, 'decor');
    if (this.save.coins < storePrice) {
      this.notify(`Necesitas ${storePrice} monedas para comprar ${def.name}.`);
      return;
    }
    this.save.coins -= storePrice;
    this.save.decorInventory[propId] = (this.save.decorInventory[propId] || 0) + 1;
    sanctuaryAudio.tap();
    this.persist();
    this.emit();
  }

  buyFencePack(fenceId: FenceId, qty = 5) {
    const def = FENCE_MAP.get(fenceId);
    if (!def) return;
    const total = getStorePrice(def.price, 'fence') * qty;
    if (this.save.coins < total) {
      this.notify(`Necesitas ${total} monedas para comprar ${qty}× ${def.name}.`);
      return;
    }
    this.save.coins -= total;
    this.save.fenceInventory[fenceId] = (this.save.fenceInventory[fenceId] || 0) + qty;
    sanctuaryAudio.tap();
    this.persist();
    this.emit();
  }

  // --- Simulation Loop ---

  private stepSimulation(dt: number) {
    const now = Date.now();
    const buffs = this.getBuffs();

    // Update Weekly Legendary rotation if week rolled over
    const curWeek = getCurrentWeekKey(now);
    if (this.save.weeklyLegendary.weekKey !== curWeek) {
      this.save.weeklyLegendary = createWeeklyLegendaryForWeek(curWeek);
      void loadPokemonSprites(this.save.weeklyLegendary.dex, false);
      this.notify(`★ ¡Nuevo Legendario Semanal avistado: ${this.save.weeklyLegendary.name}!`);
    }

    // Expire active lure
    if (this.save.activeLure && this.save.activeLure.expiresAtMs <= now) {
      this.save.activeLure = null;
    }

    // Delivery truck timed departure & return ("El Envío Grande")
    const truck = this.save.deliveryTruck;
    if (truck.status === 'parked' && truck.departsAtMs && now >= truck.departsAtMs) {
      if (truck.crates.every((c) => c.filled)) {
        this.dispatchTruck();
      } else {
        truck.status = 'away';
        truck.returnsAtMs = now + TRUCK_AWAY_DURATION_MS;
        truck.departsAtMs = 0;
        this.notify('🚚 El Envío Grande partió. Volverá en 6 min con nuevas cajas.');
      }
    } else if (truck.status === 'away' && now >= truck.returnsAtMs) {
      this.save.deliveryTruck = generateDeliveryTruck(this.save.level, truck.tripsCompleted);
      sanctuaryAudio.visitorArrived();
      this.notify(
        `🚚 ¡Llegó El Envío Grande con ${this.save.deliveryTruck.crates.length} cajas y un cofre de +${this.save.deliveryTruck.jackpotCoins}m!`
      );
    }

    // Spawn sparkling ground collectibles periodically (every ~75s, up to 6 on map)
    this.collectibleAcc += dt;
    if (this.collectibleAcc >= 75) {
      this.collectibleAcc = 0;
      this.spawnFarmCollectible(true);
    }

    // Keep daily missions fresh across midnight rollover
    this.ensureDailyMissionsFresh();

    // Real-life clock = In-game clock!
    const realNow = new Date();
    this.save.gameHours =
      realNow.getHours() + realNow.getMinutes() / 60 + realNow.getSeconds() / 3600;
    this.save.day = realNow.getDate();

    // Gentle simulation rate for pet stats independent of real clock
    const hDelta = dt / 32;

    // 1. Incubate Daycare Eggs
    for (const egg of this.save.eggs) {
      if (egg.ready) continue;
      egg.elapsedSec += dt * buffs.eggSpeed;
      if (egg.elapsedSec >= egg.durationSec) {
        egg.elapsedSec = egg.durationSec;
        egg.ready = true;
        sanctuaryAudio.visitorArrived();
        this.notify('¡Un huevo de la Guardería está listo para eclosionar!');
      }
    }

    // 2. Grow Farm Crops (Sunflora + Ancestral Tree speed buffs!)
    for (const plot of this.save.cropPlots) {
      if (!plot.unlocked || !plot.cropId || plot.ready) continue;
      plot.elapsedSec += dt * buffs.cropSpeed;
      if (plot.elapsedSec >= plot.durationSec) {
        plot.elapsedSec = plot.durationSec;
        plot.ready = true;
        sanctuaryAudio.harvest();
      }
    }

    // 3. Advance Active Machine Jobs (Machamp + Ancestral Tree speed buffs!)
    for (const mId of Object.keys(this.save.machines) as MachineId[]) {
      const m = this.save.machines[mId];
      if (!m?.built) continue;
      const activeJob = m.jobs.find((j) => !j.ready);
      if (activeJob) {
        activeJob.elapsedSec += dt * buffs.craftSpeed;
        if (activeJob.elapsedSec >= activeJob.durationSec) {
          activeJob.elapsedSec = activeJob.durationSec;
          activeJob.ready = true;
          sanctuaryAudio.visitorArrived();
          const rec = RECIPE_MAP.get(activeJob.recipeId);
          this.notify(`¡${rec?.name || 'Producto'} listo para recoger en ${MACHINE_MAP.get(mId)?.name}!`);
        }
      }
    }

    // 4. Helper Pokémon walking & passive auras!
    for (const h of this.helpers) {
      const dx = h.targetX - h.x;
      const dy = h.targetY - h.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 4) {
        const step = Math.min(dist, 38 * dt);
        h.dirX = dx / dist;
        h.x += (dx / dist) * step;
        h.y += (dy / dist) * step;
      } else if (Math.random() < dt * 0.35) {
        h.targetX = (PLAYER_HOUSE_COORDS.col + 5 + Math.random() * 20) * TILE_PX;
        h.targetY = (PLAYER_HOUSE_COORDS.row + 3.8 + Math.random() * 6.5) * TILE_PX;
      }
      if (h.speechTimer > 0) {
        h.speechTimer -= dt;
        if (h.speechTimer <= 0) h.speech = null;
      } else if (Math.random() < dt * 0.06) {
        const def = HELPER_POKEMON.find((d) => d.id === h.id);
        if (def) {
          h.speech = def.comicLines[Math.floor(Math.random() * def.comicLines.length)];
          h.speechTimer = 5;
        }
      }
    }

    this.helperAuraAcc += dt;
    if (this.helperAuraAcc >= 8) {
      this.helperAuraAcc = 0;
      if (buffs.hasHealthAura || buffs.hasHappinessAura) {
        for (const p of this.save.pokemon) {
          if (buffs.hasHealthAura) p.vitality = Math.min(100, p.vitality + 1.5);
          if (buffs.hasHappinessAura) {
            p.happiness = Math.min(100, p.happiness + 1.8);
            p.stress = Math.max(0, p.stress - 2.2);
          }
        }
      }
    }

    // 5. Visitors queue arrival (much calmer frequency: 1 visitor every 3.5 real min; each waits 1 real hour!)
    this.visitorAcc += dt;
    if (this.visitorAcc >= 210) {
      this.visitorAcc = 0;
      const beforeLen = this.save.visitors.length;
      this.save.visitors = this.save.visitors.filter((v) => v.expiresAtMs > now);
      if (this.save.visitors.length !== beforeLen) {
        this.repackVisitorQueue();
      }
      const maxVisitors = this.save.objects.some((o) => o.propId === 'refuge_hut') ? 4 : 3;
      if (this.save.visitors.length < maxVisitors) {
        const hasStray = this.save.visitors.some((v) => v.kind === 'stray_pokemon');
        const canStray = this.save.level >= FEATURE_UNLOCK_LEVELS.refuge && !hasStray;
        const kind: 'trainer' | 'stray_pokemon' | 'visiting_pokemon' = canStray
          ? 'stray_pokemon'
          : Math.random() < 0.72
          ? 'visiting_pokemon'
          : 'trainer';
        const vis = generateFarmVisitor(
          kind,
          this.save.level,
          this.save.activeLure,
          0.014 * buffs.shinyMult,
          this.save.visitors.length
        );
        void loadPokemonSprites(vis.dex, vis.isShiny);
        this.save.visitors.push(vis);
        this.repackVisitorQueue();
        sanctuaryAudio.visitorArrived();
      }
    }

    // 5b. Dynamic Weather & Living World Events ticker (every 1s)
    this.livingWorldAcc += dt;
    if (this.livingWorldAcc >= 1) {
      this.livingWorldAcc = 0;
      this.ensureDailyBonusFresh();

      // Expire visitors whose 1-hour patience ran out and slide queue forward
      if (this.save.visitors.some((v) => v.expiresAtMs <= now)) {
        const expired = this.save.visitors.filter((v) => v.expiresAtMs <= now);
        this.save.visitors = this.save.visitors.filter((v) => v.expiresAtMs > now);
        this.repackVisitorQueue();
        if (this.buildingTrigger?.kind === 'visitor' && expired.some((e) => e.uid === this.buildingTrigger?.targetId)) {
          this.buildingTrigger = null;
        }
        if (expired.length > 0) {
          this.notify(`👋 ${expired[0].name} se cansó de esperar en la fila (1h) y se marchó.`);
        }
      }

      // Dynamic Weather rotation every 3.5–4.5 real min
      const lastW = this.save.weatherChangedAtMs || now;
      if (this.save.weather === 'arcoiris' && this.save.rainbowUntilMs && now >= this.save.rainbowUntilMs) {
        this.save.weather = 'soleado';
        this.save.weatherChangedAtMs = now;
        this.save.rainbowUntilMs = 0;
        this.notify('☀️ El Arcoíris se desvanece suavemente. ¡Vuelve el sol!');
      } else if (now - lastW >= 220 * 1000 && this.save.weather !== 'arcoiris') {
        const r = Math.random();
        const nextW: WeatherKind =
          r < 0.34 ? 'soleado' : r < 0.63 ? 'lluvia' : r < 0.87 ? 'viento' : 'arcoiris';
        if (nextW !== this.save.weather) {
          this.save.weather = nextW;
          this.save.weatherChangedAtMs = now;
          if (nextW === 'arcoiris') {
            this.save.rainbowUntilMs = now + 2 * 60 * 1000;
            this.spawnFarmCollectible(false, 'rainbow_shard');
            sanctuaryAudio.upgrade();
            this.notify('🌈 ¡ARCOÍRIS MÁGICO! ¡TODAS las monedas valen ×2 durante 2 minutos!');
          } else if (nextW === 'lluvia') {
            this.notify('🌧️ ¡Comienza a llover! Tus cultivos crecen ×1.6 rápido y atrae tipo Agua.');
          } else if (nextW === 'viento') {
            this.spawnFarmCollectible(false, 'wind_leaf');
            this.spawnFarmCollectible(false, 'wind_leaf');
            this.notify('🍃 ¡Sopla el viento del valle! Recoge las hojas y frutos caídos por el suelo.');
          }
        } else {
          this.save.weatherChangedAtMs = now;
        }
      }

      // Wind periodically blows extra leaves onto the map
      if (this.save.weather === 'viento' && Math.random() < 0.05) {
        this.spawnFarmCollectible(false, 'wind_leaf');
      }

      // Traveling Balloon Merchant lifecycle (calmer: every 14–20 real min)
      if (this.save.travelingMerchant) {
        if (now >= this.save.travelingMerchant.expiresAtMs) {
          this.save.travelingMerchant = null;
          this.save.nextMerchantAtMs = now + (840 + Math.floor(Math.random() * 360)) * 1000;
          this.notify('🎈 El Globo Mercader ha zarpado hacia otras islas.');
        }
      } else if (this.save.starterChosen && now >= (this.save.nextMerchantAtMs || 0)) {
        const m = generateTravelingMerchant(now, this.save.level);
        void loadPokemonSprites(m.tradeOfferDex, m.tradeOfferShiny);
        this.save.travelingMerchant = m;
        sanctuaryAudio.visitorArrived();
        this.notify(`🎈 ¡Llegó ${m.merchantName} en Globo Misterioso con 3 ofertas locas e intercambio!`);
      }

      // Mischievous Pest lifecycle (calmer: every 14–20 real min)
      if (this.save.mischievousPest) {
        if (now >= this.save.mischievousPest.expiresAtMs) {
          this.save.mischievousPest = null;
          this.save.nextPestAtMs = now + (840 + Math.floor(Math.random() * 360)) * 1000;
        }
      } else if (this.save.starterChosen && now >= (this.save.nextPestAtMs || 0)) {
        const pest = generateMischievousPest(now);
        void loadPokemonSprites(pest.dex, false);
        this.save.mischievousPest = pest;
        sanctuaryAudio.visitorArrived();
        this.notify(`🐾 ¡Travesura! Un ${pest.name} travieso está merodeando la granja. ¡Tócalo antes de que huya!`);
      }

      // Stowaway 15s live timer expiry
      if (this.save.stowawayEncounter && now >= this.save.stowawayEncounter.expiresAtMs) {
        const name = this.save.stowawayEncounter.name;
        this.save.stowawayEncounter = null;
        if (this.worldEventTrigger?.kind === 'stowaway') this.worldEventTrigger = null;
        this.notify(`💨 El polizón ${name} se escabulló entre la hierba.`);
      }

      // Shaking Tree/Bush lifecycle (calmer: every 4–6 real min)
      if (this.save.shakingProp) {
        if (now >= this.save.shakingProp.expiresAtMs) {
          this.save.shakingProp = null;
          this.save.nextShakingPropAtMs = now + (240 + Math.floor(Math.random() * 120)) * 1000;
        }
      } else if (this.save.starterChosen && now >= (this.save.nextShakingPropAtMs || 0)) {
        const sp = generateShakingPropEvent(this.save, now);
        if (sp) {
          this.save.shakingProp = sp;
        } else {
          this.save.nextShakingPropAtMs = now + 240 * 1000;
        }
      }

      // Valley Migration Event lifecycle (much rarer: every 26–36 real min)
      if (this.save.migrationEvent) {
        if (
          now >= this.save.migrationEvent.expiresAtMs ||
          this.save.migrationEvent.members.every((m) => m.resolved)
        ) {
          this.save.migrationEvent = null;
          this.save.nextMigrationAtMs = now + (1560 + Math.floor(Math.random() * 600)) * 1000;
          this.notify('🌿 La manada migratoria continúa su viaje por el valle.');
        }
      } else if (this.save.starterChosen && now >= (this.save.nextMigrationAtMs || 0)) {
        const mig = generateMigrationEvent(now, this.save.dailyBonusId, buffs.shinyMult);
        for (const m of mig.members) void loadPokemonSprites(m.dex, m.isShiny);
        this.save.migrationEvent = mig;
        sanctuaryAudio.upgrade();
        this.notify(`🌟 ¡EVENTO EN VIVO: ${mig.themeTitle}! ¡Una manada + Líder Raro cruzan tu valle (3 min)!`);
      }

      // 3-Step Rescue Chain lifecycle (much rarer: every 22–32 real min)
      if (this.save.rescueChain) {
        if (now >= this.save.rescueChain.expiresAtMs) {
          this.save.rescueChain = null;
          this.save.nextRescueChainAtMs = now + (1320 + Math.floor(Math.random() * 600)) * 1000;
        }
      } else if (this.save.starterChosen && now >= (this.save.nextRescueChainAtMs || 0)) {
        const rc = generateRescueChain(now, buffs.shinyMult);
        void loadPokemonSprites(rc.dex, rc.isShiny);
        this.save.rescueChain = rc;
        sanctuaryAudio.visitorArrived();
        this.notify(`💚 ¡Historia de Rescate! Un ${rc.name} necesita tu ayuda en el borde oeste de la granja.`);
      }
    }

    // Gentle wandering animation for Migration Herd members
    if (this.save.migrationEvent) {
      for (const m of this.save.migrationEvent.members) {
        if (m.resolved) continue;
        m.hopPhase += dt * 4.5;
        const dx = m.targetX - m.x;
        const dy = m.targetY - m.y;
        const d = Math.hypot(dx, dy);
        if (d > 5) {
          const step = Math.min(d, 34 * dt);
          m.dirX = dx >= 0 ? 1 : -1;
          m.x += (dx / d) * step;
          m.y += (dy / d) * step;
        } else if (Math.random() < dt * 0.45) {
          m.targetX = (PLAYER_HOUSE_COORDS.col + 4 + Math.random() * 18) * TILE_PX;
          m.targetY = (PLAYER_HOUSE_COORDS.row + 8 + Math.random() * 8) * TILE_PX;
        }
      }
    }

    // 6. Compatibility & Comic requests
    this.compatAcc += dt;
    if (this.compatAcc >= 1.2) {
      this.compatAcc = 0;
      this.refreshAllCompatibilities();
    }

    this.requestAcc += dt;
    if (this.requestAcc >= 16 && this.save.pokemon.length > 0) {
      this.requestAcc = 0;
      const candidates = this.save.pokemon.filter((p) => !p.activeRequest && !this.isPetBusy(p.uid));
      if (candidates.length > 0) {
        const chosen = candidates[Math.floor(Math.random() * candidates.length)];
        this.generateRequestForPet(chosen);
      }
    }

    // Organic, deeply varied living dialogue reacting to species, personality, penmates, food, habitat, weather & buildings!
    this.chatterAcc += dt;
    if (this.chatterAcc >= 7.5 && this.save.pokemon.length > 0) {
      this.chatterAcc = 0;
      const quiet = this.save.pokemon.filter(
        (p) => !this.isPetBusy(p.uid) && !p.activeRequest && p.speechTimer <= 0
      );
      if (quiet.length > 0) {
        const pet = quiet[Math.floor(Math.random() * quiet.length)];
        const mates = this.save.pokemon.filter(
          (m) => m.uid !== pet.uid && m.enclosureId === pet.enclosureId && !this.isPetBusy(m.uid)
        );
        const penmatesInfo = mates.map((mate) => {
          const score = getEffectivePairScore(this.save, pet, mate);
          return { mate, score };
        });

        // Apply subtle relationship drift with one random penmate
        if (penmatesInfo.length > 0) {
          const pick = penmatesInfo[Math.floor(Math.random() * penmatesInfo.length)];
          const key = friendshipPairKey(pet.uid, pick.mate.uid);
          if (pick.score <= -20) {
            this.save.petFriendships[key] = Math.max(-100, pick.score - 1);
            pet.stress = Math.min(100, pet.stress + 2);
            pet.happiness = Math.max(5, pet.happiness - 2);
          } else if (pick.score >= 60) {
            this.save.petFriendships[key] = Math.min(100, pick.score + 1);
            pet.stress = Math.max(0, pet.stress - 3);
            pet.happiness = Math.min(100, pet.happiness + 2);
          } else if (pick.score >= 20) {
            this.save.petFriendships[key] = Math.min(100, pick.score + 1);
          } else {
            this.save.petFriendships[key] = pick.score;
          }
        }

        const enc = this.enclosures.find((e) => e.id === pet.enclosureId) || null;
        const evoReq = getEvolutionRequirements(pet, this.save.coins);
        const evoPct =
          evoReq.hasNextStage && evoReq.requiredPoints > 0
            ? Math.min(100, Math.round((evoReq.currentPoints / evoReq.requiredPoints) * 100))
            : 0;

        pet.speechText = generateRichPokemonDialogue({
          pet,
          save: this.save,
          enclosure: enc,
          penmates: mates,
          weather: this.save.weather,
          gameHours: this.save.gameHours,
          evoPct,
          lastLine: pet.speechText,
        });
        pet.speechTimer = 7.2;
      }
    }

    // Real-time poop check (3 per real 24-hour day)
    this.poopCheckAcc += dt;
    if (this.poopCheckAcc >= 20) {
      this.poopCheckAcc = 0;
      this.tickRealTimePoops(Date.now());
    }

    // 7. Fenced Pokémon + House Mascot AI & Care simulation
    const departedUids: string[] = [];
    for (const p of this.save.pokemon) {
      // Skip wandering/decay while on expedition, in Hotel, or in Social Nursery
      if (this.isPetBusy(p.uid)) {
        continue;
      }
      const inHouse = this.isHouseMascot(p.uid);
      const pMeta = PERSONALITIES[p.personality];
      const enc = inHouse ? null : this.enclosures.find((e) => e.id === p.enclosureId) || this.enclosures[0] || null;
      if (!inHouse && enc && p.enclosureId !== enc.id) p.enclosureId = enc.id;

      p.hunger = Math.max(0, p.hunger - hDelta * 1.15 * pMeta.hungerRate * buffs.decayMult);
      const mudDirtyMult = !inHouse && enc && enc.mudCount > 0 ? 1.65 : 1.0;
      p.hygiene = Math.max(0, p.hygiene - hDelta * 3.1 * pMeta.hygieneRate * mudDirtyMult * buffs.decayMult);
      p.energy =
        p.behavior === 'durmiendo'
          ? Math.min(100, p.energy + hDelta * 13)
          : Math.max(0, p.energy - hDelta * 2.3 * pMeta.energyRate);

      if (inHouse) p.compatibilityScore = 100;
      const comp = p.compatibilityScore;
      if (comp < 38) p.stress = Math.min(100, p.stress + hDelta * 2.2 * pMeta.stressRate);
      else if (comp >= 78) p.stress = Math.max(0, p.stress - hDelta * 2.8);
      else if (comp >= 60) p.stress = Math.max(0, p.stress - hDelta * 1.1);
      else p.stress = Math.max(0, p.stress - hDelta * 0.35);

      const habitatDrift = comp >= 82 ? 0.45 : comp >= 62 ? -0.25 : comp >= 42 ? -1.7 : -3.4;
      const hygienePenalty = p.hygiene < 30 ? -2.0 : p.hygiene < 55 ? -0.5 : 0;
      const hungerPenalty = p.hunger < 25 ? -2.6 : p.hunger < 50 ? -0.6 : 0;
      const sickPenalty = p.health !== 'sano' ? -3.2 : 0;

      p.happiness = Math.max(
        5,
        Math.min(100, p.happiness + hDelta * (habitatDrift + hygienePenalty + hungerPenalty + sickPenalty))
      );

      const isSeverelyNeglected = p.hunger < 14 || p.hygiene < 14 || p.health !== 'sano' || comp < 35;
      if (isSeverelyNeglected) {
        p.vitality = Math.max(0, p.vitality - dt * (p.health === 'debilitado' ? 0.08 : 0.045));
        if (p.vitality < 38 && p.health !== 'debilitado') {
          p.health = 'debilitado';
          p.speechText = '¡Me debilito! ¡Cúrame!';
          p.speechTimer = 14;
          this.notify(`⚠ ¡${p.nickname} está DEBILITADO! Cúralo en Enfermería o con medicina.`);
        }
        if (p.vitality <= 0) {
          departedUids.push(p.uid);
          this.save.lostPokemonNames.push(p.nickname);
          this.notify(`💔 ${p.nickname} se debilitó demasiado por falta de cuidados y abandonó la granja...`);
          continue;
        }
      } else if (p.hunger >= 60 && p.hygiene >= 60 && p.happiness >= 65 && comp >= 65) {
        p.vitality = Math.min(100, p.vitality + dt * 0.06);
        p.careHoursAccumulated += dt / 3600;
        p.evolutionPoints = (p.evolutionPoints || 0) + dt * (1.5 / 60);
      }

      if (p.health === 'sano' && p.hunger >= 28 && comp >= 45 && p.dropReadyQty < 3) {
        p.dropProgressSec += dt * pMeta.productionRate * (comp >= 80 ? 1.25 : 1);
        if (p.dropProgressSec >= POKEMON_DROP_INTERVAL_SEC) {
          p.dropProgressSec -= POKEMON_DROP_INTERVAL_SEC;
          p.dropReadyQty = Math.min(3, p.dropReadyQty + 1);
          const matName = MATERIAL_MAP.get(p.dropMaterialId)?.name || 'recurso';
          p.speechText = `¡Tengo ${matName} listo!`;
          p.speechTimer = 8;
        }
      }

      if (p.emoteTimer > 0) p.emoteTimer = Math.max(0, p.emoteTimer - dt);
      if (p.speechTimer > 0) {
        p.speechTimer = Math.max(0, p.speechTimer - dt);
        if (p.speechTimer <= 0 && !p.activeRequest) p.speechText = null;
      }

      if (inHouse) {
        // House mascot wanders peacefully inside Mi Casa only!
        this.houseMascotPos.timer -= dt;
        if (this.houseMascotPos.timer <= 0) {
          if (p.energy < 22 || p.health === 'fatigado' || p.health === 'debilitado') {
            p.behavior = 'durmiendo';
            this.houseMascotPos.targetX = this.houseMascotPos.x;
            this.houseMascotPos.targetY = this.houseMascotPos.y;
            this.houseMascotPos.timer = 6 + Math.random() * 4;
          } else {
            p.behavior = Math.random() < 0.28 ? 'descansando' : Math.random() < 0.35 ? 'jugando' : 'explorando';
            if (p.behavior === 'descansando') {
              this.houseMascotPos.targetX = this.houseMascotPos.x;
              this.houseMascotPos.targetY = this.houseMascotPos.y;
            } else {
              this.houseMascotPos.targetX = (2.2 + Math.random() * (HOUSE_COLS - 4.4)) * HOUSE_TILE_PX;
              this.houseMascotPos.targetY = (HOUSE_WALL_ROWS + 1.2 + Math.random() * (HOUSE_ROWS - HOUSE_WALL_ROWS - 2.6)) * HOUSE_TILE_PX;
            }
            this.houseMascotPos.timer = 3 + Math.random() * 4;
          }
        }
        const mdx = this.houseMascotPos.targetX - this.houseMascotPos.x;
        const mdy = this.houseMascotPos.targetY - this.houseMascotPos.y;
        const mdist = Math.hypot(mdx, mdy);
        if (mdist > 4 && p.behavior !== 'durmiendo') {
          const step = Math.min(mdist, 38 * pMeta.moveSpeed * dt);
          this.houseMascotPos.dirX = mdx >= 0 ? 1 : -1;
          this.houseMascotPos.x += (mdx / mdist) * step;
          this.houseMascotPos.y += (mdy / mdist) * step;
        }
      } else {
        p.stateTimer -= dt;
        if (p.stateTimer <= 0) {
          if (p.energy < 22 || p.health === 'fatigado' || p.health === 'debilitado') {
            p.behavior = 'durmiendo';
            p.targetX = p.x;
            p.targetY = p.y;
            p.stateTimer = 7 + Math.random() * 5;
          } else if (enc) {
            const picked = choosePersonalityIdleBehavior(p);
            p.behavior = picked.behavior;
            if (picked.emote) {
              p.emoteIcon = picked.emote;
              p.emoteTimer = 2.6;
            }
            if (p.behavior === 'descansando' || p.behavior === 'durmiendo') {
              p.targetX = p.x;
              p.targetY = p.y;
            } else {
              const pt = pickPointInsideEnclosure(enc, this.save, p.preferredTheme === 'Acuático');
              p.targetX = pt.x;
              p.targetY = pt.y;
            }
            p.stateTimer = picked.durationSec;
          } else {
            p.stateTimer = 4;
          }
        }

        const dx = p.targetX - p.x;
        const dy = p.targetY - p.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 4 && p.behavior !== 'durmiendo') {
          const spd = 44 * pMeta.moveSpeed * (p.health !== 'sano' || comp < 40 ? 0.55 : 1);
          const step = Math.min(dist, spd * dt);
          p.dirX = dx / dist;
          p.dirY = dy / dist;
          p.x += p.dirX * step;
          p.y += p.dirY * step;
        }
      }

      p.mood =
        p.health !== 'sano' || comp < 40
          ? 'aburrido'
          : p.hunger < 28
          ? 'hambriento'
          : p.energy < 22
          ? 'sonoliento'
          : p.happiness >= 85 && p.hygiene >= 65
          ? 'radiante'
          : p.happiness >= 60
          ? 'contento'
          : 'curioso';
    }

    if (departedUids.length > 0) {
      this.save.pokemon = this.save.pokemon.filter((p) => !departedUids.includes(p.uid));
      if (this.selectedPetUid && departedUids.includes(this.selectedPetUid)) {
        this.selectedPetUid = null;
      }
      if (this.save.house.mascotPetUid && departedUids.includes(this.save.house.mascotPetUid)) {
        this.save.house.mascotPetUid = null;
      }
      this.persist();
      this.emit();
    }

    // Condition-only sickness & stress check: NEVER random, only on severe hunger/hygiene/habitat, >5 poops, or overwork!
    this.sickAcc += dt;
    if (this.sickAcc >= 120 && this.save.pokemon.length > 0) {
      this.sickAcc = 0;
      const poopHazard = (this.save.poops?.length || 0) > 5;
      for (const p of this.save.pokemon) {
        if (p.health !== 'sano' || this.isPetBusy(p.uid)) continue;
        const starving = p.hunger < 15;
        const dirtyOrBadHabitat = p.hygiene < 16 || p.compatibilityScore < 35 || poopHazard;
        const overworked = (p.consecutiveExpeditions || 0) >= 3 && p.energy < 40;
        if (!starving && !dirtyOrBadHabitat && !overworked) continue;

        if (Math.random() < (poopHazard ? 0.28 : 0.18)) {
          if (poopHazard) {
            p.health = 'resfriado';
            p.speechText = '¡Hay demasiadas cacas sin limpiar! ¡Achís! ✚';
          } else if (dirtyOrBadHabitat && p.hygiene < 16) {
            p.health = 'resfriado';
            p.speechText = '¡Qué suciedad... achís! ✚';
          } else if (p.compatibilityScore < 35 || (overworked && p.stress >= 75)) {
            p.health = 'estresado';
            p.speechText = '¡Necesito calma y mejor entorno!';
          } else {
            p.health = 'fatigado';
            p.speechText = starving ? '¡Me muero de hambre! ✚' : '¡Necesito descansar de aventuras!';
          }
          p.speechTimer = 10;
          this.notify(
            `⚠ ${p.nickname} se puso ${p.health} (${
              poopHazard
                ? 'demasiadas cacas acumuladas (>5)'
                : starving
                ? 'hambre muy baja'
                : p.hygiene < 16
                ? 'higiene muy baja'
                : overworked
                ? 'demasiadas aventuras sin descansar'
                : 'mal entorno'
            }).`
          );
          break;
        }
      }
    }

    // Passive coin trickle from happy Pokémon
    this.coinAcc += dt;
    if (this.coinAcc >= 14 && this.save.pokemon.length > 0) {
      this.coinAcc = 0;
      let earned = 0;
      for (const p of this.save.pokemon) {
        if (p.health !== 'sano' || p.compatibilityScore < 42 || p.hunger < 20) continue;
        const qualityMult =
          (p.compatibilityScore / 100) * (p.happiness / 100) * (0.5 + p.hygiene / 200);
        earned += Math.max(1, Math.round(9 * qualityMult));
      }
      if (earned > 0) this.save.coins += Math.round(earned * buffs.coinMult);
    }

    // Wild Zone wandering
    for (const w of this.wildPokemon) {
      const dx = w.targetX - w.x;
      const dy = w.targetY - w.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 5) {
        const step = Math.min(dist, 40 * dt);
        w.dirX = dx / dist;
        w.dirY = dy / dist;
        w.x += w.dirX * step;
        w.y += w.dirY * step;
      } else if (Math.random() < dt * 0.45) {
        w.targetX = (3 + Math.random() * (WILD_COLS - 6)) * TILE_PX;
        w.targetY = (3 + Math.random() * (WILD_ROWS - 6)) * TILE_PX;
      }
    }

    // Particles & Floating Rewards decay
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life -= dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      if (pt.life <= 0) this.particles.splice(i, 1);
    }

    for (let i = this.floatingRewards.length - 1; i >= 0; i--) {
      this.floatingRewards[i].ageSec += dt;
      if (this.floatingRewards[i].ageSec >= 2.4) {
        this.floatingRewards.splice(i, 1);
      }
    }

    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) {
        this.toast = null;
        this.emit();
      }
    }
  }

  // --- Pointer Input (PRESERVING VIRTUAL LANDSCAPE 90° TRANSFORM!) ---

  private clientToCanvasLocal(clientX: number, clientY: number) {
    const rect = this.canvas.getBoundingClientRect();
    if (isVirtualLandscapeActive()) {
      return {
        sx: clientY - rect.top,
        sy: rect.right - clientX,
        w: rect.height || this.canvas.clientWidth,
        h: rect.width || this.canvas.clientHeight,
      };
    }
    return {
      sx: clientX - rect.left,
      sy: clientY - rect.top,
      w: rect.width || this.canvas.clientWidth,
      h: rect.height || this.canvas.clientHeight,
    };
  }

  private screenToWorld(clientX: number, clientY: number) {
    const { sx, sy, w, h } = this.clientToCanvasLocal(clientX, clientY);
    return {
      x: (sx - w / 2) / this.zoom + this.camX,
      y: (sy - h / 2) / this.zoom + this.camY,
    };
  }

  private clampCamera() {
    const maxW =
      this.viewZone === 'wild' ? WILD_W : this.viewZone === 'house' ? HOUSE_PX_W : WORLD_PX_W;
    const maxH =
      this.viewZone === 'wild' ? WILD_H : this.viewZone === 'house' ? HOUSE_PX_H : WORLD_PX_H;
    const z = Math.max(0.18, this.targetZoom || this.zoom || 1);
    const vw = this.canvas.clientWidth / z;
    const vh = this.canvas.clientHeight / z;
    const minX = Math.min(maxW / 2, vw / 2 - 60);
    const maxX = Math.max(maxW / 2, maxW - vw / 2 + 60);
    const minY = Math.min(maxH / 2, vh / 2 - 60);
    const maxY = Math.max(maxH / 2, maxH - vh / 2 + 60);
    this.targetCamX = Math.max(minX, Math.min(maxX, this.targetCamX));
    this.targetCamY = Math.max(minY, Math.min(maxY, this.targetCamY));
  }

  // Direct on-map swipe-collect ("barrer") helper!
  private trySwipeCollectAtWorld(x: number, y: number): boolean {
    for (const c of this.save.farmCollectibles || []) {
      if (Math.hypot(x - c.x, y - c.y) < 32) {
        return this.collectFarmCollectible(c.uid);
      }
    }
    const col = Math.floor(x / TILE_PX);
    const row = Math.floor(y / TILE_PX);
    const plotIdx = this.getFarmPlotIndexAt(col, row);
    if (plotIdx >= 0) {
      const plot = this.save.cropPlots[plotIdx];
      if (plot && plot.unlocked && plot.ready) {
        return this.harvestCrop(plotIdx);
      }
    }
    const obj = this.findObjectAtTile(col, row);
    if (obj && MACHINE_BY_BUILDING_PROP.has(obj.propId)) {
      if (this.collectReadyFromBuildingProp(obj.propId)) return true;
    }
    for (const p of this.save.pokemon) {
      if (p.dropReadyQty > 0 && Math.hypot(x - p.x, y - (p.y - 16)) < 36) {
        return this.collectPokemonDrop(p.uid);
      }
    }
    return false;
  }

  private bindEvents() {
    this.canvas.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    window.addEventListener('pointercancel', this.onPointerUp);
    this.canvas.addEventListener('wheel', this.onWheel, { passive: false });
  }

  private cancelLongPress() {
    if (this.longPressTimer !== null) {
      window.clearTimeout(this.longPressTimer);
      this.longPressTimer = null;
    }
    this.longPressCandidate = null;
  }

  private beginLongPressCarry() {
    const cand = this.longPressCandidate;
    this.longPressTimer = null;
    this.longPressCandidate = null;
    if (!cand || !this.isPointerDown || this.dragMoved) return;

    this.isPainting = false;
    this.isSwipingHarvest = false;
    sanctuaryAudio.tap();

    if (cand.kind === 'pet') {
      const col = Math.floor(cand.worldX / TILE_PX);
      const row = Math.floor(cand.worldY / TILE_PX);
      this.dragCarry = {
        kind: 'pet',
        uid: cand.uid,
        worldX: cand.worldX,
        worldY: cand.worldY,
        validDrop: Boolean(findEnclosureAtTile(this.enclosures, col, row)),
      };
      this.notify('✋ Arrastra al Pokémon a un recinto vallado (acércalo al borde para mover la cámara).');
    } else if (cand.kind === 'object') {
      this.dragCarry = {
        kind: 'object',
        uid: cand.uid,
        propId: cand.propId,
        origCol: cand.origCol,
        origRow: cand.origRow,
        col: cand.origCol,
        row: cand.origRow,
        validDrop: true,
      };
      this.notify('✋ Arrastra el edificio u objeto libremente y suéltalo donde quieras.');
    } else if (cand.kind === 'fence') {
      this.dragCarry = {
        kind: 'fence',
        fenceId: cand.fenceId,
        origCol: cand.origCol,
        origRow: cand.origRow,
        col: cand.origCol,
        row: cand.origRow,
        validDrop: true,
      };
      this.notify('✋ Arrastra la valla a su nueva casilla.');
    }
    this.emit();
  }

  private updateDragCarryAtScreen(clientX: number, clientY: number) {
    if (!this.dragCarry) return;
    const { x, y } = this.screenToWorld(clientX, clientY);
    const col = Math.floor(x / TILE_PX);
    const row = Math.floor(y / TILE_PX);
    if (this.dragCarry.kind === 'pet') {
      this.dragCarry.worldX = x;
      this.dragCarry.worldY = y;
      this.dragCarry.validDrop =
        col >= 0 && col < MAP_COLS && row >= 0 && row < MAP_ROWS
          ? Boolean(findEnclosureAtTile(this.enclosures, col, row))
          : false;
    } else if (this.dragCarry.kind === 'object') {
      const { w: wT, h: hT } = getObjectFootprint(this.dragCarry.propId);
      const c = Math.max(0, Math.min(MAP_COLS - wT, Math.floor(x / TILE_PX - (wT - 1) / 2)));
      const r = Math.max(0, Math.min(MAP_ROWS - hT, Math.floor(y / TILE_PX - (hT - 1) / 2)));
      this.dragCarry.col = c;
      this.dragCarry.row = r;
      this.dragCarry.validDrop = this.canPlaceFootprint(c, r, wT, hT, this.dragCarry.uid);
    } else if (this.dragCarry.kind === 'fence') {
      const c = Math.max(0, Math.min(MAP_COLS - 1, col));
      const r = Math.max(0, Math.min(MAP_ROWS - 1, row));
      this.dragCarry.col = c;
      this.dragCarry.row = r;
      const sameSpot = c === this.dragCarry.origCol && r === this.dragCarry.origRow;
      this.dragCarry.validDrop =
        isTileUnlocked(this.save, c, r) &&
        !this.isInFarmPlotArea(c, r) &&
        !this.findObjectAtTile(c, r) &&
        (sameSpot || this.save.fences[tileIndex(c, r)] === null);
    }
  }

  private onPointerDown = (e: PointerEvent) => {
    sanctuaryAudio.unlock();
    this.cancelLongPress();
    this.lastPointerClientX = e.clientX;
    this.lastPointerClientY = e.clientY;
    this.activePointers.set(e.pointerId, { clientX: e.clientX, clientY: e.clientY });

    if (this.activePointers.size === 2) {
      const pts = Array.from(this.activePointers.values());
      this.pinchStartDist = Math.hypot(pts[1].clientX - pts[0].clientX, pts[1].clientY - pts[0].clientY);
      this.pinchStartZoom = this.targetZoom;
      this.isPainting = false;
      this.isSwipingHarvest = false;
      this.dragCarry = null;
      this.dragMoved = true;
      return;
    }

    const local = this.clientToCanvasLocal(e.clientX, e.clientY);
    this.isPointerDown = true;
    this.dragMoved = false;
    this.isSwipingHarvest = false;
    this.startClientX = local.sx;
    this.startClientY = local.sy;
    this.startCamX = this.targetCamX;
    this.startCamY = this.targetCamY;
    this.lastPaintedKey = '';

    const { x, y } = this.screenToWorld(e.clientX, e.clientY);
    const col = Math.floor(x / TILE_PX);
    const row = Math.floor(y / TILE_PX);
    const inBounds = col >= 0 && col < MAP_COLS && row >= 0 && row < MAP_ROWS;

    // 1. Long-press detection in Farm view!
    if (this.viewZone === 'farm' && e.button === 0 && !e.shiftKey && inBounds) {
      if (this.activeTool.kind === 'interact') {
        for (const p of this.save.pokemon) {
          if (this.isPetBusy(p.uid) || this.isHouseMascot(p.uid)) continue;
          if (Math.hypot(x - p.x, y - (p.y - 18)) < 36) {
            this.longPressCandidate = { kind: 'pet', uid: p.uid, worldX: x, worldY: y };
            this.longPressTimer = window.setTimeout(() => this.beginLongPressCarry(), 260);
            break;
          }
        }
      } else if (this.activeTool.kind !== 'remove') {
        const hitObj = this.findObjectAtTile(col, row);
        const hitFence = this.save.fences[tileIndex(col, row)];
        if (hitObj) {
          this.longPressCandidate = {
            kind: 'object',
            uid: hitObj.uid,
            propId: hitObj.propId,
            origCol: hitObj.col,
            origRow: hitObj.row,
          };
          this.longPressTimer = window.setTimeout(() => this.beginLongPressCarry(), 240);
          if (this.activeTool.kind === 'move' || this.activeTool.kind === 'prop') {
            return;
          }
        } else if (hitFence) {
          this.longPressCandidate = {
            kind: 'fence',
            fenceId: hitFence,
            origCol: col,
            origRow: row,
          };
          this.longPressTimer = window.setTimeout(() => this.beginLongPressCarry(), 240);
          if (this.activeTool.kind === 'fence' || this.activeTool.kind === 'move') {
            return;
          }
        }
      }
    }

    this.isPainting =
      this.viewZone === 'farm' &&
      (this.activeTool.kind === 'terrain' || this.activeTool.kind === 'fence') &&
      e.button === 0 &&
      !e.shiftKey;

    if (this.isPainting) {
      if (inBounds) {
        this.lastPaintedKey = `${col},${row}`;
        if (this.activeTool.kind === 'terrain') this.applyTerrainAt(col, row, this.activeTool.terrainId);
        else if (this.activeTool.kind === 'fence') this.applyFenceAt(col, row, this.activeTool.fenceId);
      }
      return;
    }

    // If tapping directly on a ripe crop, ready building, or ready drop in normal mode, activate swipe-collect!
    if (this.viewZone === 'farm' && this.activeTool.kind === 'interact' && e.button === 0) {
      if (this.trySwipeCollectAtWorld(x, y)) {
        this.cancelLongPress();
        this.isSwipingHarvest = true;
      }
    }
  };

  private onPointerMove = (e: PointerEvent) => {
    this.lastPointerClientX = e.clientX;
    this.lastPointerClientY = e.clientY;
    if (this.activePointers.has(e.pointerId)) {
      this.activePointers.set(e.pointerId, { clientX: e.clientX, clientY: e.clientY });
    }

    if (this.activePointers.size >= 2 && this.pinchStartDist > 10) {
      const pts = Array.from(this.activePointers.values());
      const dist = Math.hypot(pts[1].clientX - pts[0].clientX, pts[1].clientY - pts[0].clientY);
      if (dist > 0) {
        this.setZoom(this.pinchStartZoom * (dist / this.pinchStartDist));
      }
      return;
    }

    const { x, y } = this.screenToWorld(e.clientX, e.clientY);

    // Active long-press drag-and-drop update!
    if (this.dragCarry) {
      this.updateDragCarryAtScreen(e.clientX, e.clientY);
      this.canvas.style.cursor = 'grabbing';
      return;
    }

    if (this.isPointerDown) {
      const local = this.clientToCanvasLocal(e.clientX, e.clientY);
      const dx = local.sx - this.startClientX;
      const dy = local.sy - this.startClientY;
      if (Math.hypot(dx, dy) > 7) {
        this.dragMoved = true;
        this.cancelLongPress();
      }

      if (this.isSwipingHarvest) {
        this.trySwipeCollectAtWorld(x, y);
        return;
      }

      if (this.isPainting) {
        const col = Math.floor(x / TILE_PX);
        const row = Math.floor(y / TILE_PX);
        if (col >= 0 && col < MAP_COLS && row >= 0 && row < MAP_ROWS) {
          const k = `${col},${row}`;
          if (k !== this.lastPaintedKey) {
            this.lastPaintedKey = k;
            if (this.activeTool.kind === 'terrain') this.applyTerrainAt(col, row, this.activeTool.terrainId);
            else if (this.activeTool.kind === 'fence') this.applyFenceAt(col, row, this.activeTool.fenceId);
          }
        }
        return;
      }

      if (this.dragMoved) {
        this.targetCamX = this.startCamX - dx / this.zoom;
        this.targetCamY = this.startCamY - dy / this.zoom;
        this.clampCamera();
        return;
      }
    }

    if (this.viewZone === 'house') {
      const hCol = Math.floor(x / HOUSE_TILE_PX);
      const hRow = Math.floor(y / HOUSE_TILE_PX);
      const valid = hCol >= 0 && hCol < HOUSE_COLS && hRow >= 0 && hRow < HOUSE_ROWS;
      this.hoveredHouseTile = valid ? { col: hCol, row: hRow } : null;
      this.hoveredHouseItemUid = valid ? this.findInteriorItemAt(hCol, hRow)?.uid || null : null;
      this.canvas.style.cursor = this.houseTool.kind !== 'interact' ? 'crosshair' : 'pointer';
      return;
    }

    if (this.viewZone === 'wild') {
      let hitW: string | null = null;
      for (const w of this.wildPokemon) {
        if (Math.hypot(x - w.x, y - (w.y - 18)) < 32) {
          hitW = w.uid;
          break;
        }
      }
      this.hoveredWildUid = hitW;
      this.canvas.style.cursor = hitW ? 'pointer' : 'grab';
      return;
    }

    const col = Math.floor(x / TILE_PX);
    const row = Math.floor(y / TILE_PX);
    this.hoveredTile = col >= 0 && col < MAP_COLS && row >= 0 && row < MAP_ROWS ? { col, row } : null;
    this.hoveredObjectUid = this.hoveredTile ? this.findObjectAtTile(col, row)?.uid || null : null;

    let hitPet: string | null = null;
    if (this.activeTool.kind === 'interact') {
      for (const p of this.save.pokemon) {
        if (this.isPetBusy(p.uid)) continue;
        if (Math.hypot(x - p.x, y - (p.y - 18)) < 34) {
          hitPet = p.uid;
          break;
        }
      }
    }
    const hitCollectible =
      this.activeTool.kind === 'interact' &&
      (this.save.farmCollectibles || []).some((c) => Math.hypot(x - c.x, y - c.y) < 32);

    this.hoveredPetUid = hitPet;
    this.canvas.style.cursor =
      this.activeTool.kind !== 'interact'
        ? 'crosshair'
        : hitCollectible || hitPet || this.hoveredObjectUid || (this.hoveredTile && this.isInFarmPlotArea(col, row))
        ? 'pointer'
        : 'grab';
  };

  private onPointerUp = (e: PointerEvent) => {
    this.activePointers.delete(e.pointerId);
    if (this.activePointers.size < 2) {
      this.pinchStartDist = 0;
    }
    this.cancelLongPress();

    // Finalize active long-press drag-and-drop!
    if (this.dragCarry) {
      this.updateDragCarryAtScreen(e.clientX, e.clientY);
      const carry = this.dragCarry;
      this.dragCarry = null;
      this.isPointerDown = false;
      this.isPainting = false;
      this.isSwipingHarvest = false;

      if (carry.kind === 'pet') {
        const pet = this.save.pokemon.find((p) => p.uid === carry.uid);
        const col = Math.floor(carry.worldX / TILE_PX);
        const row = Math.floor(carry.worldY / TILE_PX);
        const enc = carry.validDrop ? findEnclosureAtTile(this.enclosures, col, row) : null;
        if (pet && enc) {
          pet.enclosureId = enc.id;
          pet.x = carry.worldX;
          pet.y = carry.worldY;
          pet.targetX = carry.worldX;
          pet.targetY = carry.worldY;
          pet.speechText = '¡Nuevo rincón! ★';
          pet.speechTimer = 6;
          this.refreshAllCompatibilities();
          const comp = evaluateEnclosureCompatibility(pet, enc, this.save);
          this.spawnBurst(pet.x, pet.y, '✦', '#4ade80', 6);
          sanctuaryAudio.upgrade();
          this.notify(`✅ ${pet.nickname} movido al Recinto ${enc.dominantTheme} (Compatibilidad ${comp.score}%).`);
          this.persist();
        } else {
          sanctuaryAudio.dislike();
          this.notify('⚠ Solo puedes soltar a tus Pokémon dentro de un recinto vallado.');
        }
      } else if (carry.kind === 'object') {
        const obj = this.save.objects.find((o) => o.uid === carry.uid);
        if (obj && carry.validDrop) {
          obj.col = carry.col;
          obj.row = carry.row;
          if (this.farmBuildDraft) this.farmBuildDraft.hasChanges = true;
          this.recomputeEnclosures();
          sanctuaryAudio.upgrade();
          this.notify(`✅ ${PROP_MAP.get(obj.propId)?.name || 'Edificio'} reubicado.`);
          this.persist();
        } else {
          sanctuaryAudio.dislike();
          this.notify('⚠ No cabe ahí; volvió a su sitio original.');
        }
      } else if (carry.kind === 'fence') {
        if (carry.validDrop && (carry.col !== carry.origCol || carry.row !== carry.origRow)) {
          this.save.fences[tileIndex(carry.origCol, carry.origRow)] = null;
          this.save.fences[tileIndex(carry.col, carry.row)] = carry.fenceId;
          if (this.farmBuildDraft) this.farmBuildDraft.hasChanges = true;
          this.recomputeEnclosures();
          sanctuaryAudio.tap();
          this.persist();
        } else if (!carry.validDrop) {
          sanctuaryAudio.dislike();
          this.notify('⚠ Casilla ocupada; la valla volvió a su sitio.');
        }
      }
      this.emit();
      return;
    }

    if (!this.isPointerDown) return;
    this.isPointerDown = false;
    const wasPainting = this.isPainting;
    const wasSwiping = this.isSwipingHarvest;
    this.isPainting = false;
    this.isSwipingHarvest = false;
    if (wasPainting || wasSwiping || this.dragMoved) return;

    const { x, y } = this.screenToWorld(e.clientX, e.clientY);

    // --- HOUSE INTERIOR CLICKS ---
    if (this.viewZone === 'house') {
      const col = Math.floor(x / HOUSE_TILE_PX);
      const row = Math.floor(y / HOUSE_TILE_PX);
      if (col < 0 || col >= HOUSE_COLS || row < 0 || row >= HOUSE_ROWS) return;

      if (this.houseTool.kind === 'place') {
        this.placeInteriorItemAt(col, row, this.houseTool.itemId, this.houseTool.colorId);
        return;
      }
      if (this.houseTool.kind === 'remove') {
        this.removeInteriorAt(col, row);
        return;
      }
      if (this.houseTool.kind === 'move') {
        if (!this.houseTool.pickedUid) {
          const item = this.findInteriorItemAt(col, row);
          if (!item) {
            this.notify('Toca un mueble o cuadro de tu casa para moverlo.');
            return;
          }
          this.houseTool = { kind: 'move', pickedUid: item.uid };
          sanctuaryAudio.tap();
          this.notify('Toca la nueva casilla donde quieres colocarlo.');
          this.emit();
        } else {
          const pickedUid = this.houseTool.pickedUid;
          const picked = this.save.house.items.find((i) => i.uid === pickedUid);
          if (picked) {
            const def = INTERIOR_ITEM_MAP.get(picked.itemId);
            if (
              def &&
              this.canPlaceInterior(
                col,
                row,
                def.widthTiles,
                def.heightTiles,
                Boolean(def.wallMounted),
                Boolean(def.rugLayer),
                picked.uid
              )
            ) {
              picked.col = col;
              picked.row = row;
              if (this.houseBuildDraft) this.houseBuildDraft.hasChanges = true;
              sanctuaryAudio.tap();
              this.persist();
            } else {
              this.notify('No cabe ahí. Prueba otra casilla libre.');
              return;
            }
          }
          this.houseTool = { kind: 'move', pickedUid: null };
          this.emit();
        }
        return;
      }

      // House Interact: clean indoor poops first
      for (const poop of this.save.poops || []) {
        if (poop.location !== 'house') continue;
        if (Math.hypot(x - poop.x, y - poop.y) < 34) {
          this.cleanPoop(poop.uid);
          return;
        }
      }

      // House Interact: tap House Mascot Pokémon to inspect/care for it!
      if (this.save.house.mascotPetUid) {
        const mascot = this.save.pokemon.find((p) => p.uid === this.save.house.mascotPetUid);
        if (mascot && Math.hypot(x - this.houseMascotPos.x, y - (this.houseMascotPos.y - 18)) < 42) {
          this.selectedPetUid = mascot.uid;
          this.spawnBurst(this.houseMascotPos.x, this.houseMascotPos.y - 20, '♥', '#f472b6', 4);
          sanctuaryAudio.tap();
          this.emit();
          return;
        }
      }

      if ((col === 7 || col === 8) && row === HOUSE_ROWS - 1) {
        this.setViewZone('farm');
        return;
      }

      if (this.selectedPetUid) {
        this.selectedPetUid = null;
        this.emit();
      }
      return;
    }

    // --- WILD ZONE CLICKS ---
    if (this.viewZone === 'wild') {
      for (const w of this.wildPokemon) {
        if (Math.hypot(x - w.x, y - (w.y - 18)) < 36) {
          this.selectedWildUid = w.uid;
          sanctuaryAudio.tap();
          this.emit();
          return;
        }
      }
      this.selectedWildUid = null;
      this.emit();
      return;
    }

    // --- FARM WORLD CLICKS ---
    const col = Math.floor(x / TILE_PX);
    const row = Math.floor(y / TILE_PX);
    if (col < 0 || col >= MAP_COLS || row < 0 || row >= MAP_ROWS) return;

    const sec = getSectorAtTile(this.save, col, row);
    if (sec && !sec.unlocked) {
      this.unlockSector(sec.id);
      return;
    }

    if (this.activeTool.kind === 'prop') {
      this.placePropAt(col, row, this.activeTool.propId, this.activeTool.colorId);
      return;
    }
    if (this.activeTool.kind === 'remove') {
      this.removeAt(col, row);
      return;
    }
    if (this.activeTool.kind === 'move') {
      if (!this.activeTool.pickedUid) {
        const obj = this.findObjectAtTile(col, row);
        if (!obj) {
          this.notify('Toca cualquier edificio (incluidos Mi Casa o la Tienda), árbol o mueble para moverlo.');
          return;
        }
        this.activeTool = { kind: 'move', pickedUid: obj.uid };
        sanctuaryAudio.tap();
        this.notify('Toca la nueva casilla libre donde quieres colocarlo.');
        this.emit();
      } else {
        const pickedUid = this.activeTool.pickedUid;
        const picked = this.save.objects.find((o) => o.uid === pickedUid);
        if (picked) {
          const { w: wT, h: hT } = getObjectFootprint(picked.propId);
          if (!this.canPlaceFootprint(col, row, wT, hT, picked.uid)) {
            this.notify('No cabe en esa casilla. Elige un espacio libre sin vallas ni otros edificios.');
            return;
          }
          picked.col = col;
          picked.row = row;
          if (this.farmBuildDraft) this.farmBuildDraft.hasChanges = true;
          this.recomputeEnclosures();
          sanctuaryAudio.upgrade();
          this.persist();
        }
        this.activeTool = { kind: 'move', pickedUid: null };
        this.emit();
      }
      return;
    }

    // Interact -1: Pokémon Defecations on farm (+3 EXP each!)
    for (const poop of this.save.poops || []) {
      if (poop.location !== 'farm') continue;
      if (Math.hypot(x - poop.x, y - poop.y) < 34) {
        this.cleanPoop(poop.uid);
        return;
      }
    }

    // Interact 0: Sparkling ground collectibles (coins, golden berries, mushrooms, clovers, wind leaves, rainbow shards)
    for (const c of this.save.farmCollectibles || []) {
      if (Math.hypot(x - c.x, y - c.y) < 36) {
        this.collectFarmCollectible(c.uid);
        return;
      }
    }

    // Interact 0a: Harvestable Wild Resource Nodes (cotton, copper, wild hive, clay, silk tree, frost crystal)
    for (const node of this.save.resourceNodes || []) {
      const nx = (node.col + 0.5) * TILE_PX;
      const ny = (node.row + 0.5) * TILE_PX;
      if (Math.hypot(x - nx, y - ny) < 34) {
        this.harvestResourceNode(node.uid);
        return;
      }
    }

    // Interact 0b: Traveling Balloon Merchant
    if (this.save.travelingMerchant) {
      const m = this.save.travelingMerchant;
      if (Math.hypot(x - m.x, y - (m.y - 26)) < 52) {
        this.openWorldEvent('merchant', m.uid);
        return;
      }
    }

    // Interact 0c: Mischievous Pest
    if (this.save.mischievousPest) {
      const pest = this.save.mischievousPest;
      if (Math.hypot(x - pest.x, y - (pest.y - 16)) < 42) {
        this.openWorldEvent('pest', pest.uid);
        return;
      }
    }

    // Interact 0d: Shaking Tree / Bush!
    if (this.save.shakingProp) {
      const sh = this.save.shakingProp;
      if (Math.hypot(x - sh.x, y - (sh.y - 14)) < 44) {
        this.tapShakingProp();
        return;
      }
    }

    // Interact 0e: Valley Migration Herd & Dual-Action Rare Leader
    if (this.save.migrationEvent) {
      for (const member of this.save.migrationEvent.members) {
        if (member.resolved) continue;
        if (Math.hypot(x - member.x, y - (member.y - 16)) < 40) {
          this.openWorldEvent('migration_leader', member.uid);
          return;
        }
      }
    }

    // Interact 0f: 3-Step Rescue Chain Pokémon
    if (this.save.rescueChain) {
      const rc = this.save.rescueChain;
      if (Math.hypot(x - rc.x, y - (rc.y - 16)) < 44) {
        this.openWorldEvent('rescue_chain', rc.uid);
        return;
      }
    }

    // Interact 1: Weekly Legendary hovering near Ancestral Tree (Nv.20+ & Tree placed)
    if (
      !this.save.weeklyLegendary.claimed &&
      this.save.level >= FEATURE_UNLOCK_LEVELS.legendary &&
      this.save.objects.some((o) => o.propId === 'ancestral_tree')
    ) {
      const legPos = this.getWeeklyLegendaryWorldPos();
      if (Math.hypot(x - legPos.x, y - (legPos.y - 16)) < 42) {
        this.openBuildingPanel('legendary', String(this.save.weeklyLegendary.dex));
        return;
      }
    }

    // Interact 2: Farm Visitors (Trainers, Visiting Pokémon & Stray Refuge Pokémon!)
    for (const v of this.save.visitors) {
      if (Math.hypot(x - v.x, y - (v.y - 16)) < 38) {
        this.openBuildingPanel('visitor', v.uid);
        return;
      }
    }

    // Interact 3: Owned Pokémon (not busy and not living inside Mi Casa)
    for (const p of this.save.pokemon) {
      if (this.isPetBusy(p.uid) || this.isHouseMascot(p.uid)) continue;
      if (Math.hypot(x - p.x, y - (p.y - 18)) < 36) {
        this.focusPet(p.uid);
        return;
      }
    }

    // Interact 4: Huerta Crop Plots (only active once Nv.6 unlocked)
    const plotIdx = this.getFarmPlotIndexAt(col, row);
    if (
      plotIdx >= 0 &&
      (this.save.level >= FEATURE_UNLOCK_LEVELS.crop_plots || this.save.cropPlots.some((pl) => pl.unlocked))
    ) {
      const plot = this.save.cropPlots[plotIdx];
      if (plot && plot.unlocked && plot.ready) {
        this.harvestCrop(plotIdx);
        return;
      }
      if (plot && !plot.unlocked) {
        const minLvl = CROP_PLOT_UNLOCK_LEVELS[plotIdx] ?? 6;
        const cost = CROP_PLOT_UNLOCK_COSTS[plotIdx] ?? 320;
        if (this.save.level >= minLvl && this.save.coins >= cost) {
          this.unlockCropPlot(plotIdx);
          return;
        }
      }
      this.openBuildingPanel('huerta', String(plotIdx));
      return;
    }

    // Interact 5: Any Building on the map!
    const clickedObj = this.findObjectAtTile(col, row);
    if (clickedObj) {
      if (clickedObj.propId === 'daycare_house') {
        sanctuaryAudio.tap();
        this.daycareOpenTrigger += 1;
        this.emit();
        return;
      }
      if (clickedObj.propId === 'player_house') {
        this.setViewZone('house');
        return;
      }
      if (clickedObj.propId === 'general_store') {
        sanctuaryAudio.tap();
        this.storeOpenTrigger += 1;
        this.emit();
        return;
      }
      if (clickedObj.propId === 'pokeball_gachapon') {
        this.openWorldEvent('gachapon', clickedObj.uid);
        return;
      }
      if (clickedObj.propId === 'welcome_dish') {
        this.openWorldEvent('welcome_dish', clickedObj.uid);
        return;
      }
      if (clickedObj.propId === 'rescue_raffle') {
        this.openWorldEvent('rescue_raffle', clickedObj.uid);
        return;
      }
      if (clickedObj.propId === 'music_stage') {
        this.openWorldEvent('music_stage', clickedObj.uid);
        return;
      }
      if (clickedObj.propId === 'battle_arena') {
        sanctuaryAudio.tap();
        if (this.save.level < FEATURE_UNLOCK_LEVELS.battle_arena) {
          this.notify('⚔ El Campo de Batalla se desbloquea en Nivel 2.');
          return;
        }
        if (this.save.pokemon.length <= 1) {
          this.notify('🛡️ Necesitas al menos 2 Pokémon en tu santuario para entrar a combatir.');
        }
        this.battleArenaOpenTrigger += 1;
        this.emit();
        return;
      }
      const pDef = PROP_MAP.get(clickedObj.propId);
      if (pDef?.category === 'facility') {
        // Direct tap on a ready crafting building collects immediately!
        if (this.collectReadyFromBuildingProp(clickedObj.propId)) {
          return;
        }
        this.openBuildingPanel('building', clickedObj.propId);
        return;
      }
    }

    if (this.selectedPetUid) {
      this.selectedPetUid = null;
      this.emit();
    }
  };

  getWeeklyLegendaryWorldPos(): { x: number; y: number } {
    const tree = this.save.objects.find((o) => o.propId === 'ancestral_tree');
    const col = tree ? tree.col + 1.5 : ANCESTRAL_TREE_COORDS.col + 1.5;
    const row = tree ? tree.row - 0.3 : ANCESTRAL_TREE_COORDS.row - 0.3;
    return { x: col * TILE_PX, y: row * TILE_PX };
  }

  private onWheel = (e: WheelEvent) => {
    e.preventDefault();
    this.setZoom(this.targetZoom * (e.deltaY > 0 ? 0.91 : 1.1));
  };

  private handleResize = () => {
    this.resize();
  };

  resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = this.canvas.clientWidth || window.innerWidth;
    const h = this.canvas.clientHeight || window.innerHeight;
    this.canvas.width = Math.max(1, Math.floor(w * dpr));
    this.canvas.height = Math.max(1, Math.floor(h * dpr));
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  private loop = (ts: number) => {
    if (!this.lastTs) this.lastTs = ts;
    const dt = Math.min(0.06, Math.max(0.001, (ts - this.lastTs) / 1000));
    this.lastTs = ts;
    this.elapsedSec += dt;

    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const cssW = this.canvas.clientWidth || window.innerWidth;
    const cssH = this.canvas.clientHeight || window.innerHeight;
    const wantW = Math.max(1, Math.floor(cssW * dpr));
    const wantH = Math.max(1, Math.floor(cssH * dpr));
    if (this.canvas.width !== wantW || this.canvas.height !== wantH) {
      this.canvas.width = wantW;
      this.canvas.height = wantH;
    }

    this.stepSimulation(dt);

    // Auto-pan camera when dragging a Pokémon, building, or fence near the viewport edges
    if (this.dragCarry && this.viewZone === 'farm') {
      const { sx, sy, w, h } = this.clientToCanvasLocal(
        this.lastPointerClientX,
        this.lastPointerClientY
      );
      const edgeX = Math.max(54, Math.min(96, w * 0.12));
      const edgeY = Math.max(56, Math.min(100, h * 0.14));
      let pushX = 0;
      let pushY = 0;
      if (sx < edgeX) pushX = -Math.min(1, (edgeX - sx) / edgeX);
      else if (sx > w - edgeX) pushX = Math.min(1, (sx - (w - edgeX)) / edgeX);
      if (sy < edgeY) pushY = -Math.min(1, (edgeY - sy) / edgeY);
      else if (sy > h - edgeY) pushY = Math.min(1, (sy - (h - edgeY)) / edgeY);

      if (pushX !== 0 || pushY !== 0) {
        const panSpeed = (560 / Math.max(0.22, this.zoom)) * dt;
        const ex = Math.sign(pushX) * Math.pow(Math.abs(pushX), 1.15);
        const ey = Math.sign(pushY) * Math.pow(Math.abs(pushY), 1.15);
        this.targetCamX += ex * panSpeed;
        this.targetCamY += ey * panSpeed;
        this.clampCamera();
      }
    }

    const k = Math.min(1, dt * 8);
    this.camX += (this.targetCamX - this.camX) * k;
    this.camY += (this.targetCamY - this.camY) * k;
    this.zoom += (this.targetZoom - this.zoom) * k;

    if (this.dragCarry && this.viewZone === 'farm') {
      this.updateDragCarryAtScreen(this.lastPointerClientX, this.lastPointerClientY);
    }

    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.ctx.fillStyle = this.viewZone === 'house' ? '#1c1210' : '#0f1c16';
    this.ctx.fillRect(0, 0, cssW, cssH);

    this.ctx.save();
    this.ctx.translate(cssW / 2, cssH / 2);
    this.ctx.scale(this.zoom, this.zoom);
    this.ctx.translate(-this.camX, -this.camY);

    if (this.viewZone === 'wild') {
      renderWildZone(
        this.ctx,
        this.wildPokemon,
        this.hoveredWildUid,
        this.selectedWildUid,
        this.particles,
        this.elapsedSec
      );
    } else if (this.viewZone === 'house') {
      const mascotPet = this.save.house.mascotPetUid
        ? this.save.pokemon.find((p) => p.uid === this.save.house.mascotPetUid) || null
        : null;
      const mascotRender = mascotPet
        ? {
            pet: mascotPet,
            x: this.houseMascotPos.x,
            y: this.houseMascotPos.y,
            dirX: this.houseMascotPos.dirX,
            isMoving:
              Math.hypot(
                this.houseMascotPos.targetX - this.houseMascotPos.x,
                this.houseMascotPos.targetY - this.houseMascotPos.y
              ) > 5 && mascotPet.behavior !== 'durmiendo',
            selected: this.selectedPetUid === mascotPet.uid,
          }
        : null;
      const housePoops = (this.save.poops || []).filter((pp) => pp.location === 'house');
      renderHouseInterior(
        this.ctx,
        this.save.house,
        this.houseTool,
        this.hoveredHouseTile,
        this.hoveredHouseItemUid,
        this.particles,
        this.elapsedSec,
        mascotRender,
        housePoops,
        (this.save.poops || []).length
      );
    } else {
      renderFarmWorld(
        this.ctx,
        this.save,
        this.enclosures,
        this.helpers,
        this.particles,
        this.floatingRewards,
        this.activeTool,
        this.selectedPetUid,
        this.hoveredPetUid,
        this.hoveredTile,
        this.hoveredObjectUid,
        this.elapsedSec,
        this.camX,
        this.camY,
        cssW,
        cssH,
        this.zoom,
        this.dragCarry
      );
    }

    this.ctx.restore();

    this.uiAcc += dt;
    if (this.uiAcc >= 0.45) {
      this.uiAcc = 0;
      this.emit();
    }

    this.saveAcc += dt;
    if (this.saveAcc >= 7) {
      this.saveAcc = 0;
      this.persist();
    }

    this.rafId = requestAnimationFrame(this.loop);
  };

  // --- ONLINE FRIENDS SYSTEM HELPERS (TRADES, RESOURCE REQUESTS & PLAYDATES) ---

  applyFriendTradeSwap(
    removeUid: string,
    incoming: {
      dex: number;
      nickname?: string;
      isShiny?: boolean;
      evolutionStage?: number;
      bond?: number;
      personality?: string;
      fromTrainer: string;
    }
  ): { ok: boolean; error?: string } {
    if (this.save.pokemon.length <= 1) {
      return { ok: false, error: 'Necesitas al menos 2 Pokémon en tu santuario para intercambiar.' };
    }
    const idx = this.save.pokemon.findIndex((p) => p.uid === removeUid);
    if (idx === -1) {
      return { ok: false, error: 'Ese Pokémon ya no se encuentra en tu santuario.' };
    }
    if (this.isPetBusy(removeUid)) {
      return { ok: false, error: 'Ese Pokémon está ocupado (expedición, hotel o guardería).' };
    }

    const removed = this.save.pokemon[idx];
    this.save.pokemon.splice(idx, 1);
    if (this.selectedPetUid === removeUid) this.selectedPetUid = null;
    if (this.save.house.mascotPetUid === removeUid) this.save.house.mascotPetUid = null;

    this.recomputeEnclosures();
    const sp = POKEDEX_MAP.get(incoming.dex) || POKEDEX[0];
    const tempPet = createFarmPokemon(sp.dex);
    const enc =
      this.enclosures.find((e) => e.dominantTheme === tempPet.preferredTheme) ||
      this.enclosures[0] ||
      null;
    const pt = enc
      ? pickPointInsideEnclosure(enc, this.save, sp.types.includes('agua'))
      : { x: (PLAYER_HOUSE_COORDS.col + 5) * TILE_PX, y: (PLAYER_HOUSE_COORDS.row + 15) * TILE_PX };

    const validPers = PERSONALITY_IDS.includes(incoming.personality as any)
      ? (incoming.personality as any)
      : undefined;

    const newPet = createFarmPokemon(sp.dex, {
      nickname: incoming.nickname || sp.name,
      isShiny: Boolean(incoming.isShiny),
      bond: Math.max(25, Math.min(100, incoming.bond || 35)),
      personality: validPers,
      enclosureId: enc?.id || null,
      x: pt.x,
      y: pt.y,
    });
    newPet.evolutionStage = Math.max(1, Math.min(3, incoming.evolutionStage || 1));
    newPet.speechText = `¡Hola! Vengo desde la granja de ${incoming.fromTrainer} ♥`;
    newPet.speechTimer = 10;

    void loadPokemonSprites(newPet.dex, newPet.isShiny);
    this.save.pokemon.push(newPet);
    this.recordAlbumMoment(
      newPet.dex,
      newPet.isShiny,
      'caught',
      `Intercambio con ${incoming.fromTrainer}: ${newPet.nickname}`,
      `Intercambiaste a ${removed.nickname} por ${newPet.nickname} con tu amigo ${incoming.fromTrainer}.`
    );
    this.refreshAllCompatibilities();
    sanctuaryAudio.upgrade();
    this.emitReward(45, 0, `¡Intercambio: ${newPet.nickname}!`, pt.x, pt.y);
    this.notify(`🤝 ¡Intercambio completado! ${removed.nickname} viajó con ${incoming.fromTrainer} y recibiste a ${newPet.nickname}.`);
    this.persist();
    this.emit();
    return { ok: true };
  }

  consumeFriendResourceRequest(
    kind: 'material' | 'food' | 'ball' | 'medicine' | 'coins',
    itemId: string,
    qty: number
  ): boolean {
    const amount = Math.max(1, Math.floor(qty));
    if (kind === 'coins') {
      if (this.save.coins < amount) return false;
      this.save.coins -= amount;
    } else if (kind === 'material') {
      if ((this.save.materialInventory[itemId] || 0) < amount) return false;
      this.save.materialInventory[itemId] -= amount;
    } else if (kind === 'food') {
      if ((this.save.foodInventory[itemId] || 0) < amount) return false;
      this.save.foodInventory[itemId] -= amount;
    } else if (kind === 'ball') {
      const bId = itemId as BallId;
      if ((this.save.ballInventory[bId] || 0) < amount) return false;
      this.save.ballInventory[bId] = (this.save.ballInventory[bId] || 0) - amount;
    } else if (kind === 'medicine') {
      const mId = itemId as MedicineId;
      if ((this.save.medicineInventory[mId] || 0) < amount) return false;
      this.save.medicineInventory[mId] = (this.save.medicineInventory[mId] || 0) - amount;
    } else {
      return false;
    }
    this.emitReward(25, 0, '¡Buen amigo!');
    sanctuaryAudio.upgrade();
    this.persist();
    this.emit();
    return true;
  }

  creditFriendResourceRequest(
    kind: 'material' | 'food' | 'ball' | 'medicine' | 'coins',
    itemId: string,
    qty: number,
    itemLabel: string,
    fromName: string
  ) {
    const amount = Math.max(1, Math.floor(qty));
    if (kind === 'coins') {
      this.save.coins += amount;
    } else if (kind === 'material') {
      this.save.materialInventory[itemId] = (this.save.materialInventory[itemId] || 0) + amount;
    } else if (kind === 'food') {
      this.save.foodInventory[itemId] = (this.save.foodInventory[itemId] || 0) + amount;
    } else if (kind === 'ball') {
      const bId = itemId as BallId;
      this.save.ballInventory[bId] = (this.save.ballInventory[bId] || 0) + amount;
    } else if (kind === 'medicine') {
      const mId = itemId as MedicineId;
      this.save.medicineInventory[mId] = (this.save.medicineInventory[mId] || 0) + amount;
    }
    sanctuaryAudio.upgrade();
    this.notify(`🎁 ¡Recibiste ${amount}× ${itemLabel} enviados por tu amigo ${fromName}!`);
    this.persist();
    this.emit();
  }

  rewardFriendPlaydate(
    petUid: string,
    friendPetName: string,
    outcome: 'best_friends' | 'friendly' | 'playful_clash'
  ) {
    const p = this.save.pokemon.find((x) => x.uid === petUid);
    if (!p) return;
    if (outcome === 'best_friends') {
      p.happiness = Math.min(100, p.happiness + 14);
      p.bond = Math.min(100, p.bond + 6);
      p.stress = Math.max(0, p.stress - 14);
      p.evolutionPoints = (p.evolutionPoints || 0) + 12;
      p.speechText = `¡Me encantó jugar con ${friendPetName}! 💖`;
    } else if (outcome === 'friendly') {
      p.happiness = Math.min(100, p.happiness + 8);
      p.bond = Math.min(100, p.bond + 3);
      p.stress = Math.max(0, p.stress - 6);
      p.evolutionPoints = (p.evolutionPoints || 0) + 6;
      p.speechText = `¡${friendPetName} es muy majo! ♥`;
    } else {
      p.energy = Math.max(8, p.energy - 8);
      p.stress = Math.min(100, p.stress + 6);
      p.evolutionPoints = (p.evolutionPoints || 0) + 8;
      p.speechText = `¡Uf! ¡Menudo pique tuve con ${friendPetName}! 💢`;
    }
    p.speechTimer = 8;
    this.persist();
    this.emit();
  }

  destroy() {
    this.cancelLongPress();
    cancelAnimationFrame(this.rafId);
    this.persist();
    this.canvas.removeEventListener('pointerdown', this.onPointerDown);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    window.removeEventListener('pointercancel', this.onPointerUp);
    this.canvas.removeEventListener('wheel', this.onWheel);
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('orientationchange', this.handleResize);
    document.removeEventListener('fullscreenchange', this.handleResize);
    document.removeEventListener('webkitfullscreenchange', this.handleResize);
    window.visualViewport?.removeEventListener('resize', this.handleResize);
  }
}
