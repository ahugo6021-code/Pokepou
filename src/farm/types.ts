import type {
  BehaviorState,
  FoodCategory,
  MoodId,
  PersonalityId,
  WeatherKind,
} from '../sanctuary/types';

export const TILE_PX = 40;
// Expansive sanctuary map: 52×36 tiles per sector (= 1,872 tiles in central sector, 16,848 tiles total!)
export const SECTOR_COLS = 52;
export const SECTOR_ROWS = 36;
export const MAP_COLS = SECTOR_COLS * 3; // 156
export const MAP_ROWS = SECTOR_ROWS * 3; // 108
export const WORLD_PX_W = MAP_COLS * TILE_PX;
export const WORLD_PX_H = MAP_ROWS * TILE_PX;

export interface BattleOpponent {
  dex: number;
  name: string;
  tier: 'common' | 'rare' | 'epic' | 'legendary';
  types: string[];
  level: number;
  isShiny: boolean;
  powerRating: number;
}

export const HOUSE_COLS = 16;
export const HOUSE_ROWS = 12;
export const HOUSE_WALL_ROWS = 3;
export const HOUSE_TILE_PX = 44;
export const HOUSE_PX_W = HOUSE_COLS * HOUSE_TILE_PX;
export const HOUSE_PX_H = HOUSE_ROWS * HOUSE_TILE_PX;

export const WILD_CAPTURE_COOLDOWN_MS = 24 * 60 * 60 * 1000; // 1 wild capture every 24h!
export const MAX_LEVEL = 150;

export type ClothingCategory = 'sombrero' | 'prenda' | 'accesorio';
export type ClothingStyle =
  | 'elegante'
  | 'adorable'
  | 'aventurero'
  | 'abrigado'
  | 'rebelde'
  | 'magico';

export interface ClothingItemDef {
  id: string;
  name: string;
  category: ClothingCategory;
  style: ClothingStyle;
  price: number;
  minLevel: number;
  description: string;
}

export interface PokemonExpeditionState {
  durationMin: 1 | 10;
  startedAtMs: number;
  endsAtMs: number;
}

export interface LevelUnlockMilestone {
  level: number;
  title: string;
  summary: string;
  howToUse: string;
  unlocks: string[];
  actionLabel: string;
  actionKind:
    | 'pokemon'
    | 'build'
    | 'chest'
    | 'shop'
    | 'shop_clothing'
    | 'daycare'
    | 'wild'
    | 'manual'
    | 'album'
    | 'battle_arena';
  guideDex: number;
}

export interface SocialNurserySession {
  petUids: string[];
  startedAtMs: number;
  endsAtMs: number;
}

export interface HotelBreedingSession {
  parentAUid: string;
  parentBUid: string;
  speciesDex: number; // Base form dex of the guaranteed bred egg!
  startedAtMs: number;
  endsAtMs: number;
  ready?: boolean;
}

export interface AlbumMoment {
  id: string;
  dex: number;
  isShiny: boolean;
  kind:
    | 'starter'
    | 'caught'
    | 'befriended'
    | 'evolved'
    | 'hatched'
    | 'hotel_bred'
    | 'refuge'
    | 'legendary'
    | 'shiny'
    | 'photo'
    | 'battle_won'
    | 'battle_lost';
  title: string;
  note: string;
  timestampMs: number;
}

export type DragCarryState =
  | { kind: 'pet'; uid: string; worldX: number; worldY: number; validDrop: boolean }
  | {
      kind: 'object';
      uid: string;
      propId: string;
      origCol: number;
      origRow: number;
      col: number;
      row: number;
      validDrop: boolean;
    }
  | {
      kind: 'fence';
      origCol: number;
      origRow: number;
      fenceId: FenceId;
      col: number;
      row: number;
      validDrop: boolean;
    };

export type TerrainId =
  | 'grass'
  | 'flower_grass'
  | 'farmland'
  | 'water'
  | 'sand'
  | 'desert_sand'
  | 'autumn_grass'
  | 'jungle_grass'
  | 'snow'
  | 'ice'
  | 'volcanic'
  | 'mud'
  | 'dirt_path'
  | 'stone_path'
  | 'brick_path'
  | 'wood_deck'
  | 'moss_stone'
  | 'sakura_grass'
  | 'cobble_warm'
  | 'white_marble'
  | 'clover_meadow'
  | 'golden_wheat_floor';

export type FenceId =
  | 'wood_fence'
  | 'white_fence'
  | 'stone_wall'
  | 'hedge_fence'
  | 'wood_gate'
  | 'bamboo_fence'
  | 'iron_fence'
  | 'sakura_hedge'
  | 'pastel_pink_fence'
  | 'sky_blue_fence'
  | 'mint_fence'
  | 'lavender_fence'
  | 'sunshine_fence'
  | 'coral_fence'
  | 'red_barn_fence'
  | 'gold_royal_fence'
  | 'teal_fence'
  | 'walnut_fence';

export type FurnitureColorId =
  | 'default'
  | 'cream'
  | 'snow'
  | 'sand'
  | 'butter'
  | 'mustard'
  | 'peach'
  | 'tangerine'
  | 'coral'
  | 'blush'
  | 'rose'
  | 'cherry'
  | 'magenta'
  | 'lilac'
  | 'lavender'
  | 'plum'
  | 'indigo'
  | 'sky'
  | 'cobalt'
  | 'navy'
  | 'turquoise'
  | 'teal'
  | 'mint'
  | 'sage'
  | 'olive'
  | 'emerald'
  | 'terracotta'
  | 'mahogany'
  | 'walnut'
  | 'gold'
  | 'charcoal'
  | 'onyx';

export interface PokemonPoop {
  uid: string;
  petUid: string;
  location: 'farm' | 'house';
  x: number;
  y: number;
  createdAtMs: number;
}

export type PropCategory = 'facility' | 'vegetation' | 'furniture' | 'plush' | 'house';

export type BiomeAffinity =
  | 'agua'
  | 'bosque'
  | 'desierto'
  | 'pradera'
  | 'hogar'
  | 'nieve'
  | 'otono'
  | 'jungla'
  | 'volcan';

export type DominantTheme =
  | 'Acuático'
  | 'Boscoso'
  | 'Árido'
  | 'Pradera'
  | 'Acogedor'
  | 'Nevado'
  | 'Otoñal'
  | 'Jungla'
  | 'Volcánico';

export interface PropDef {
  id: string;
  name: string;
  category: PropCategory;
  price: number;
  widthTiles: number;
  heightTiles: number;
  comfort: number;
  requiredLevel?: number;
  uniqueFacility?: boolean; // only 1 of this building on the map (movable anytime!)
  biomeAffinity?: BiomeAffinity;
  description: string;
}

export interface TerrainDef {
  id: TerrainId;
  name: string;
  pricePerTile: number;
  description: string;
  swatch: string;
}

export interface FenceDef {
  id: FenceId;
  name: string;
  price: number;
  description: string;
  swatch: string;
}

export type BallId = 'pokeball' | 'superball' | 'ultraball' | 'lujoball' | 'masterball';

export interface BallDef {
  id: BallId;
  name: string;
  price: number;
  catchRateMult: number;
  guaranteed?: boolean;
  bondBonus?: number;
  description: string;
  topColor: string;
  bandColor: string;
}

export type MedicineId =
  | 'pocion'
  | 'superpocion'
  | 'curatotal'
  | 'vitamina'
  | 'caramelo'
  | 'tonico_evo';

export interface MedicineDef {
  id: MedicineId;
  name: string;
  price: number;
  curesSick: boolean;
  energyRestore: number;
  happinessBoost: number;
  bondBoost: number;
  vitalityRestore?: number;
  growthHoursBoost?: number;
  shopHidden?: boolean;
  description: string;
  color: string;
}

export interface PlacedObject {
  uid: string;
  propId: string;
  col: number;
  row: number;
  colorId?: FurnitureColorId;
}

export interface MapSector {
  id: string;
  gridX: number; // 0..2
  gridY: number; // 0..2
  name: string;
  subtitle: string;
  biomeLabel: string;
  unlocked: boolean;
  unlockCost: number;
  requiredLevel: number;
}

export interface EnclosureInfo {
  id: string;
  tiles: Array<{ col: number; row: number }>;
  centerCol: number;
  centerRow: number;
  area: number;
  waterCount: number;
  sandCount: number;
  desertCount: number;
  autumnCount: number;
  jungleCount: number;
  snowCount: number;
  volcanicCount: number;
  grassCount: number;
  mudCount: number;
  propIds: string[];
  propCount: number;
  comfortScore: number;
  dominantTheme: DominantTheme;
}

export interface EnclosureCompatibility {
  score: number;
  status: 'ideal' | 'aceptable' | 'incomodo' | 'peligroso';
  pros: string[];
  cons: string[];
}

export type HealthStatus = 'sano' | 'resfriado' | 'fatigado' | 'estresado' | 'debilitado';

export type PetRequestKind = 'feed_fav' | 'clean' | 'play' | 'groom' | 'heal' | 'harvest' | 'habitat';

export interface PetComicRequest {
  kind: PetRequestKind;
  text: string;
  targetFoodId?: string;
  createdAtMs: number;
}

export interface FarmPokemon {
  uid: string;
  dex: number;
  nickname: string;
  isShiny: boolean;
  personality: PersonalityId;
  favoriteFoodId: string;
  likedCategory: FoodCategory;
  dislikedCategory: FoodCategory;
  dislikedFoodId: string;
  preferredTheme: DominantTheme;
  enclosureId: string | null;
  equippedAccessoryId?: string | null;
  equippedClothingId?: string | null;
  expedition?: PokemonExpeditionState | null;
  hunger: number;
  happiness: number;
  energy: number;
  hygiene: number;
  stress: number;
  vitality: number;
  bond: number;
  compatibilityScore: number;
  health: HealthStatus;
  ageDays: number;
  bornAtMs: number;
  careHoursAccumulated: number;
  evolutionPoints?: number;
  evolutionStage: number;
  battleWins?: number;
  expeditionsCompleted?: number;
  combatBoostUntilMs?: number;
  consecutiveExpeditions?: number;
  dropMaterialId: string;
  dropProgressSec: number;
  dropReadyQty: number;
  activeRequest: PetComicRequest | null;
  speechText: string | null;
  speechTimer: number;
  behavior: BehaviorState;
  mood: MoodId;
  lastPetAt: number;
  lastPlayAt: number;
  lastCleanAt: number;
  lastFeedAt: number;
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  dirX: number;
  dirY: number;
  stateTimer: number;
  emoteIcon: string | null;
  emoteTimer: number;
  hopPhase: number;
}

export type EggTier = 'normal' | 'elemental' | 'raro' | 'legendario';

export interface DaycareEgg {
  uid: string;
  tier: EggTier;
  createdAtMs: number;
  durationSec: number;
  elapsedSec: number;
  ready: boolean;
  isMystery?: boolean;
  mysteryPattern?: 'spots' | 'stripes' | 'stars' | 'swirl' | 'gold';
  hatchedPreview?: {
    dex: number;
    isShiny: boolean;
    personality: PersonalityId;
    favoriteFoodId: string;
    likedCategory: FoodCategory;
  };
}

export interface WildPokemonEntity {
  uid: string;
  dex: number;
  isShiny: boolean;
  level: number;
  personality: PersonalityId;
  favoriteFoodId: string;
  likedCategory: FoodCategory;
  baseCatchRate: number;
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  dirX: number;
  dirY: number;
  hopPhase: number;
}

// --- PRODUCTION MACHINES (EACH IS ITS OWN PLACEABLE BUILDING ON THE MAP!) ---

export type MachineId =
  | 'mill'
  | 'bakery'
  | 'lumber_mill'
  | 'cafe'
  | 'apiary'
  | 'dairy'
  | 'greenhouse'
  | 'fruit_dryer'
  | 'pastry'
  | 'toy_workshop'
  | 'accessories'
  | 'apothecary'
  | 'ballsmith'
  | 'plush_workshop'
  | 'mineral_forge'
  | 'candle_atelier'
  | 'pottery_kiln'
  | 'loom_atelier'
  | 'choco_parlor';

export type ResourceNodeKind =
  | 'cotton_bush'
  | 'copper_vein'
  | 'wild_hive'
  | 'clay_bank'
  | 'silk_tree'
  | 'frost_crystal';

export interface FarmResourceNode {
  uid: string;
  kind: ResourceNodeKind;
  label: string;
  col: number;
  row: number;
  cooldownUntilMs: number;
}

export interface FarmCropPlot {
  index: number;
  unlocked: boolean;
  cropId: string | null;
  elapsedSec: number;
  durationSec: number;
  ready: boolean;
}

export interface MachineJob {
  uid: string;
  recipeId: string;
  elapsedSec: number;
  durationSec: number;
  ready: boolean;
}

export interface MachineState {
  id: MachineId;
  built: boolean;
  jobs: MachineJob[];
}

// --- ORDERS, DELIVERY TRUCK, VISITORS, LURES, LEGENDARY, ALBUM, HELPERS ---

export interface OrderRequirement {
  kind: 'food' | 'material' | 'ball' | 'medicine' | 'accessory';
  itemId: string;
  label: string;
  qty: number;
}

export interface OrderBoardOrder {
  uid: string;
  title: string;
  requesterName: string;
  requesterDex: number;
  isSpecial?: boolean;
  requirements: OrderRequirement[];
  rewardCoins: number;
  rewardXp: number;
  rewardMaterial?: { id: string; qty: number };
}

export interface DeliveryCrate {
  id: string;
  requirement: OrderRequirement;
  filled: boolean;
  rewardCoins: number;
  rewardXp: number;
}

export interface DeliveryTruckState {
  status: 'parked' | 'away';
  returnsAtMs: number;
  departsAtMs?: number;
  crates: DeliveryCrate[];
  jackpotCoins: number;
  jackpotXp: number;
  jackpotMaterialId: string;
  tripsCompleted: number;
}

export type FarmCollectibleKind =
  | 'coin_pile'
  | 'golden_berry'
  | 'mushroom'
  | 'clover'
  | 'wind_leaf'
  | 'rainbow_shard';

export interface FarmCollectible {
  uid: string;
  kind: FarmCollectibleKind;
  col: number;
  row: number;
  x: number;
  y: number;
  spawnedAtMs: number;
}

export type DailyMissionKind = 'bake' | 'clean' | 'sell' | 'care' | 'harvest' | 'collect';

export interface DailyMissionItem {
  id: string;
  kind: DailyMissionKind;
  title: string;
  description: string;
  target: number;
  progress: number;
  rewardCoins: number;
  rewardXp: number;
  claimed: boolean;
}

export interface FarmVisitor {
  uid: string;
  kind: 'trainer' | 'stray_pokemon' | 'visiting_pokemon';
  name: string;
  dex: number; // Trainer favorite buddy OR the visiting Pokémon species itself!
  isShiny: boolean;
  speech: string;
  requirement: OrderRequirement;
  rewardCoins: number;
  rewardXp: number;
  rewardMaterialId?: string;
  arrivedAtMs: number;
  expiresAtMs: number;
  x: number;
  y: number;
}

// --- LIVING WORLD DYNAMIC EVENTS & ANTI-REPETITION SYSTEMS ---

export type DailyBonusId =
  | 'bakery_double'
  | 'fire_surge'
  | 'fast_eggs'
  | 'harvest_bounty'
  | 'happy_tips'
  | 'craft_rush';

export interface DailySessionBonus {
  id: DailyBonusId;
  title: string;
  shortLabel: string;
  description: string;
  accentHex: string;
}

export interface TravelingMerchantOffer {
  id: string;
  title: string;
  costDesc: string;
  costCoins?: number;
  costItems?: OrderRequirement[];
  rewardKind: 'mystery_egg' | 'balls' | 'coins' | 'materials' | 'rare_pokemon' | 'upgrade_incubator';
  rewardLabel: string;
  rewardQty?: number;
  rewardItemId?: string;
  rewardDex?: number;
  bought: boolean;
}

export interface TravelingMerchantState {
  uid: string;
  merchantName: string;
  balloonColor: string;
  arrivedAtMs: number;
  expiresAtMs: number;
  x: number;
  y: number;
  offers: TravelingMerchantOffer[];
  tradeOfferDex: number;
  tradeOfferShiny: boolean;
  tradeCompleted: boolean;
  tradeFoodCost: OrderRequirement;
}

export interface MischievousPestState {
  uid: string;
  dex: number;
  name: string;
  stolenItemLabel: string;
  x: number;
  y: number;
  spawnedAtMs: number;
  expiresAtMs: number;
  treatFoodId: string;
  treatFoodLabel: string;
}

export interface WelcomeDishState {
  placedFoodId: string | null;
  placedAtMs: number;
  attractedDex: number | null;
  attractedShiny: boolean;
  secretComboTitle: string | null;
}

export interface StowawayEncounter {
  uid: string;
  sourceLabel: string;
  dex: number;
  name: string;
  isShiny: boolean;
  spawnedAtMs: number;
  expiresAtMs: number;
  favoriteBerryId: string;
  favoriteBerryLabel: string;
}

export interface ShakingPropEvent {
  uid: string;
  propUid: string;
  propName: string;
  col: number;
  row: number;
  x: number;
  y: number;
  dex: number;
  isShiny: boolean;
  spawnedAtMs: number;
  expiresAtMs: number;
}

export interface MigrationMember {
  uid: string;
  dex: number;
  isShiny: boolean;
  isLeader: boolean;
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  dirX: number;
  hopPhase: number;
  resolved: boolean;
  // Dual-action real-time recruitment progress for the rare Leader!
  action1Done?: boolean;
  action2Done?: boolean;
  action1Label?: string;
  action2Label?: string;
  action1Req?: OrderRequirement;
}

export interface MigrationEventState {
  uid: string;
  themeTitle: string;
  typeFocus: string;
  startedAtMs: number;
  expiresAtMs: number;
  members: MigrationMember[];
}

export interface RescueChainState {
  uid: string;
  dex: number;
  name: string;
  isShiny: boolean;
  step: 1 | 2 | 3;
  storyTitle: string;
  stepPrompts: [string, string, string];
  step1Req: OrderRequirement;
  step2Req: OrderRequirement;
  x: number;
  y: number;
  arrivedAtMs: number;
  expiresAtMs: number;
}

export interface ExpeditionChoiceOption {
  id: string;
  label: string;
  hint: string;
  bonusCoins: number;
  bonusXp: number;
  extraMaterialId?: string;
  extraMaterialQty?: number;
  extraEgg?: boolean;
  extraEnergyCost: number;
  outcomeText: string;
}

export interface ExpeditionChoicePrompt {
  petUid: string;
  petName: string;
  petDex: number;
  durationMin: 1 | 10;
  storyTitle: string;
  storyText: string;
  options: [ExpeditionChoiceOption, ExpeditionChoiceOption];
}

export type LureId = 'dulce' | 'floral' | 'luminoso' | 'mistico';

export interface ActiveLureState {
  lureId: LureId;
  expiresAtMs: number;
}

export interface WeeklyLegendaryState {
  weekKey: number;
  dex: number;
  name: string;
  title: string;
  claimed: boolean;
  coinCost: number;
  requirements: OrderRequirement[];
}

export interface PhotoMoment {
  id: string;
  dex: number;
  isShiny: boolean;
  caption: string;
  takenAtMs: number;
}

export interface PlayerProfile {
  name: string;
  avatarDex: number;
  avatarShiny: boolean;
}

export interface FloatingRewardItem {
  id: number;
  xp: number;
  coins: number;
  label?: string;
  worldX?: number;
  worldY?: number;
  ageSec: number;
}

export interface HelperRuntimeEntity {
  id: string;
  dex: number;
  name: string;
  role: string;
  minLevel: number;
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  dirX: number;
  hopPhase: number;
  speech: string | null;
  speechTimer: number;
}

export interface OfflineReport {
  elapsedSec: number;
  eggsReadyCount: number;
  cropsReadyCount: number;
  machinesReadyCount: number;
  materialsReadyCount: number;
  sickenedNames: string[];
  weakenedNames: string[];
  departedNames: string[];
}

// --- PLAYER HOUSE INTERIOR SYSTEM ---

export type InteriorCategory = 'living' | 'kitchen' | 'bathroom' | 'bedroom' | 'decor';

export interface InteriorItemDef {
  id: string;
  name: string;
  category: InteriorCategory;
  price: number;
  widthTiles: number;
  heightTiles: number;
  wallMounted?: boolean;
  rugLayer?: boolean;
  requiredLevel?: number;
  description: string;
}

export type HouseFloorId =
  | 'warm_oak'
  | 'dark_walnut'
  | 'checker_tile'
  | 'cream_carpet'
  | 'terracotta'
  | 'sage_planks'
  | 'marble_cream'
  | 'tatami_mat'
  | 'starry_carpet'
  | 'cherry_wood'
  | 'pastel_mosaic'
  | 'moss_rug_floor'
  | 'nordic_blue_wood'
  | 'velvet_rose_carpet'
  | 'mint_fresh_tile'
  | 'honey_pine_wood'
  | 'lavender_carpet'
  | 'slate_stone_floor'
  | 'coral_ceramic'
  | 'ebony_parquet'
  | 'emerald_mosaic'
  | 'peach_checker';

export type HouseWallId =
  | 'cream_plaster'
  | 'sage_stripe'
  | 'warm_wood'
  | 'sky_pastel'
  | 'blush_floral'
  | 'cozy_brick'
  | 'lavender_dream'
  | 'midnight_stars'
  | 'sunflower_wall'
  | 'mint_tile'
  | 'sakura_wall'
  | 'cottage_stripes'
  | 'terracotta_wall'
  | 'navy_gold_wall'
  | 'forest_emerald_wall'
  | 'butter_yellow_wall'
  | 'soft_coral_wall'
  | 'peach_cream_wall'
  | 'turquoise_breeze_wall'
  | 'slate_modern_wall'
  | 'plum_velvet_wall'
  | 'cloud_white_wall'
  | 'bath_sky_tile'
  | 'bath_rose_tile'
  | 'bath_lavender_tile'
  | 'bath_checker_tile'
  | 'bath_marble_tile'
  | 'bath_sand_tile'
  | 'gingham_red_wall'
  | 'gingham_blue_wall'
  | 'polka_cream_wall'
  | 'clouds_sky_wall'
  | 'botanical_leaves_wall'
  | 'herringbone_wood_wall'
  | 'pastel_brick_wall'
  | 'starry_pastel_wall';

export interface HouseStyleDef<T extends string> {
  id: T;
  name: string;
  price: number;
  swatch: string;
  accent: string;
  description: string;
}

export interface PlacedInteriorItem {
  uid: string;
  itemId: string;
  col: number;
  row: number;
  colorId?: FurnitureColorId;
}

export interface HouseInteriorData {
  floorId: HouseFloorId;
  wallId: HouseWallId;
  unlockedFloors: HouseFloorId[];
  unlockedWalls: HouseWallId[];
  items: PlacedInteriorItem[];
  mascotPetUid?: string | null;
}

export type HouseToolMode =
  | { kind: 'interact' }
  | { kind: 'place'; itemId: string; colorId?: FurnitureColorId }
  | { kind: 'move'; pickedUid: string | null }
  | { kind: 'remove' };

// --- PROGRESSION & MISSIONS ---

export interface MissionDef {
  id: string;
  title: string;
  description: string;
  category: 'cuidado' | 'habitat' | 'coleccion' | 'hogar' | 'produccion' | 'shiny';
  target: number;
  rewardCoins: number;
  rewardXp: number;
  rewardItemLabel?: string;
  rewardBall?: { id: BallId; qty: number };
  rewardInterior?: string;
  rewardMaterial?: { id: string; qty: number };
}

export interface CaregiverRank {
  rank: number;
  title: string;
  minLevel: number;
  badgeColor: string;
  perks: string;
}

export type ActiveToolMode =
  | { kind: 'interact' }
  | { kind: 'terrain'; terrainId: TerrainId }
  | { kind: 'fence'; fenceId: FenceId }
  | { kind: 'prop'; propId: string; colorId?: FurnitureColorId }
  | { kind: 'move'; pickedUid: string | null }
  | { kind: 'remove' };

export type ViewZone = 'farm' | 'wild' | 'house';

export interface FarmSaveData {
  version: number;
  starterChosen: boolean;
  tutorialSeen: boolean;
  tutorialStep: number;
  lastSavedAt: number;
  lastWildCaptureAt: number; // Enforces 1 wild capture per 24h!
  wildLastRerollDate?: string; // YYYY-MM-DD — max 1 wild zone reroll per real day!
  battleDailyDate?: string; // YYYY-MM-DD — max 3 Campo de Batalla fights per real day!
  battleDailyCount?: number;
  activeBattleOpponent?: BattleOpponent | null;
  battleOpponentExpiresAtMs?: number;
  playerProfile: PlayerProfile;
  farmName: string;
  coins: number;
  level: number;
  xp: number;
  day: number;
  gameHours: number;
  weather: WeatherKind;
  shinyCharmOwned: boolean;
  incubatorSpeedLevel: number;
  ancestralTreeLevel: number; // 0..5 Sanctuary Monument upgrade level
  activeLure: ActiveLureState | null;
  facilityCooldowns: Record<string, number>; // buildingPropId -> readyAtMs
  socialNursery: SocialNurserySession | null;
  hotelBreeding: HotelBreedingSession | null;
  petFriendships: Record<string, number>; // sorted `${uidA}_${uidB}` -> 0..100
  vendingSpinsCount: number;
  orderBoard: OrderBoardOrder[];
  deliveryTruck: DeliveryTruckState;
  visitors: FarmVisitor[];
  weeklyLegendary: WeeklyLegendaryState;
  photoAlbum: PhotoMoment[];
  albumMoments: AlbumMoment[];
  sectors: MapSector[];
  terrain: TerrainId[];
  fences: Array<FenceId | null>;
  objects: PlacedObject[];
  pokemon: FarmPokemon[];
  lostPokemonNames: string[];
  eggs: DaycareEgg[];
  cropPlots: FarmCropPlot[];
  machines: Record<MachineId, MachineState>;
  materialInventory: Record<string, number>;
  accessoryInventory: Record<string, number>;
  clothingInventory: Record<string, number>;
  pendingLevelUnlock: number | null;
  seenUnlockLevels: number[];
  house: HouseInteriorData;
  interiorInventory: Record<string, number>;
  foodInventory: Record<string, number>;
  ballInventory: Record<BallId, number>;
  medicineInventory: Record<MedicineId, number>;
  decorInventory: Record<string, number>;
  fenceInventory: Record<FenceId, number>;
  discoveredDexes: number[];
  discoveredShinyDexes: number[];
  claimedAlbumSpeciesDexes?: number[];
  claimedAlbumShinyDexes?: number[];
  claimedBondMilestones?: string[];
  farmCollectibles?: FarmCollectible[];
  resourceNodes?: FarmResourceNode[];
  poops?: PokemonPoop[];
  lastPoopTickAtMs?: number;
  dailyMissionsDate?: string;
  dailyMissions?: DailyMissionItem[];
  weatherChangedAtMs?: number;
  rainbowUntilMs?: number;
  lastDailyBallGachaDate?: string;
  dailyBonusDate?: string;
  dailyBonusId?: DailyBonusId;
  travelingMerchant?: TravelingMerchantState | null;
  nextMerchantAtMs?: number;
  mischievousPest?: MischievousPestState | null;
  nextPestAtMs?: number;
  welcomeDish?: WelcomeDishState | null;
  discoveredSecretRecipes?: string[];
  stowawayEncounter?: StowawayEncounter | null;
  shakingProp?: ShakingPropEvent | null;
  nextShakingPropAtMs?: number;
  migrationEvent?: MigrationEventState | null;
  nextMigrationAtMs?: number;
  rescueChain?: RescueChainState | null;
  nextRescueChainAtMs?: number;
  pendingExpeditionChoice?: ExpeditionChoicePrompt | null;
  claimedMissionIds: string[];
  seenFeatureAlerts: string[];
  stats: {
    caughtCount: number;
    hatchedCount: number;
    healedCount: number;
    builtCount: number;
    careSessionsCount: number;
    cleanSessionsCount: number;
    playSessionsCount: number;
    shinyFoundCount: number;
    houseDecorPlacedCount: number;
    maxCompatibilityReached: number;
    harvestedCropsCount: number;
    craftedItemsCount: number;
    collectedDropsCount: number;
    fulfilledRequestsCount: number;
    evolvedCount: number;
    ordersCompletedCount: number;
    visitorsHelpedCount: number;
    photosTakenCount: number;
    expeditionsCompletedCount: number;
  };
}
