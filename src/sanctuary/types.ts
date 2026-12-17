import type { TypeKey } from '../game/types';

export type HabitatId = 'pradera' | 'bosque' | 'lago' | 'cueva';

export type WeatherKind = 'soleado' | 'lluvia' | 'viento' | 'arcoiris' | 'estelar' | 'tormenta';

export type TimePhase = 'amanecer' | 'dia' | 'atardecer' | 'noche';

export type FoodCategory = 'fruta' | 'verdura' | 'plato' | 'marisco' | 'postre';

export type PersonalityId =
  | 'revoltoso'
  | 'tranquilo'
  | 'enfadica'
  | 'alegre'
  | 'jugueton'
  | 'timido'
  | 'gloton'
  | 'curioso'
  | 'carinoso'
  | 'aventurero'
  | 'sonador'
  | 'orgulloso'
  | 'protector'
  | 'travieso';

export type MoodId =
  | 'radiante'
  | 'contento'
  | 'curioso'
  | 'jugueton'
  | 'hambriento'
  | 'sonoliento'
  | 'aburrido'
  | 'timido'
  | 'nostalgico'
  | 'agradecido';

export type BehaviorState =
  | 'explorando'
  | 'descansando'
  | 'durmiendo'
  | 'jugando'
  | 'comiendo'
  | 'socializando'
  | 'contemplando'
  | 'acurrucado';

export interface FoodDef {
  id: string;
  name: string;
  category: FoodCategory;
  hungerRestore: number;
  happinessBoost: number;
  energyBoost: number;
  buyPrice: number;
  sellPrice: number;
  growable: boolean;
  seedPrice?: number;
  growMinutes?: number; // in-game hours to mature
  recipe?: Array<{ foodId: string; qty: number }>;
  description: string;
  accentColor: string;
}

export interface HabitatState {
  id: HabitatId;
  level: number; // 1..5
  comfortBonus: number;
}

export interface GardenPlot {
  index: number;
  cropId: string | null;
  plantedAtGameHours: number;
  growthProgress: number; // 0..1
  watered: boolean;
}

export interface GroundFoodItem {
  id: string;
  foodId: string;
  x: number;
  y: number;
  targetCreatureUid?: string;
  createdAt: number;
}

export interface SanctuaryCreature {
  uid: string;
  dex: number;
  nickname: string;
  isShiny: boolean;
  personality: PersonalityId;
  preferredHabitat: HabitatId;
  assignedHabitat: HabitatId;
  favoriteFoodId: string;
  likedCategory: FoodCategory;
  hunger: number; // 0..100 (100 = full, 0 = starving)
  happiness: number; // 0..100
  energy: number; // 0..100
  bond: number; // 0..100
  ageDays: number; // sanctuary days lived
  arrivedDay: number;
  behavior: BehaviorState;
  mood: MoodId;
  lastPetAt: number;
  lastPlayAt: number;
  // Runtime canvas coordinates (persisted softly)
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

export interface WildVisitor {
  uid: string;
  dex: number;
  isShiny: boolean;
  personality: PersonalityId;
  preferredHabitat: HabitatId;
  favoriteFoodId: string;
  likedCategory: FoodCategory;
  trust: number; // 0..100 -> at 100 or invited, joins sanctuary!
  requiredTrust: number;
  spawnReason: string;
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  dirX: number;
  dirY: number;
  stayTimerSec: number;
  maxStaySec: number;
  emoteIcon: string | null;
  emoteTimer: number;
}

export interface SanctuaryGoal {
  id: string;
  title: string;
  description: string;
  progress: number;
  target: number;
  rewardLeaves: number;
  claimed: boolean;
}

export interface SanctuarySaveData {
  version: number;
  sanctuaryName: string;
  caretakerName: string;
  leaves: number; // main currency (Hojas Doradas)
  harmonyPoints: number;
  day: number;
  gameHours: number; // 0..24
  weather: WeatherKind;
  nextWeatherChangeHours: number;
  habitats: Record<HabitatId, HabitatState>;
  amenities: {
    weatherBeacon: boolean;
    autoFeeder: boolean;
    harmonyBell: boolean;
    cozyCampfire: boolean;
  };
  inventory: Record<string, number>;
  plots: GardenPlot[];
  creatures: SanctuaryCreature[];
  discoveredDexes: number[];
  goals: SanctuaryGoal[];
  stats: {
    totalFed: number;
    totalPetted: number;
    totalHarvested: number;
    totalAdopted: number;
    totalEvolved: number;
  };
  activeLureFoodId: string | null;
  lastSavedAt: number;
}

export interface HabitatMeta {
  id: HabitatId;
  name: string;
  subtitle: string;
  accentHex: string;
  favoredTypes: TypeKey[];
  bounds: { x: number; y: number; w: number; h: number };
  center: { x: number; y: number };
  upgradeCosts: number[]; // for lv 2, 3, 4, 5
  upgradeDescriptions: string[];
}
