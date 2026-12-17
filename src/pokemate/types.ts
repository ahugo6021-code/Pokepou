import type { TypeKey } from '../game/pokedex';

export type NavTab =
  | 'casa'
  | 'chat'
  | 'alimentar'
  | 'cuidar'
  | 'minijuegos'
  | 'armario'
  | 'personalizar'
  | 'progreso';

export type RoomId = 'salon' | 'cocina' | 'bano' | 'dormitorio' | 'jardin' | 'juegos';

export type WeatherKind = 'soleado' | 'lluvia' | 'nieve' | 'brisa';
export type TimeMode = 'auto' | 'dia' | 'atardecer' | 'noche';
export type LightingId = 'calido' | 'pastel' | 'nocturno' | 'soleado' | 'festivo' | 'cozy';

export type ConversationTone =
  | 'tierno'
  | 'sarcastico'
  | 'bromista'
  | 'filosofo'
  | 'hiperactivo'
  | 'tranquilo';

export type PetEmotion =
  | 'feliz'
  | 'emocionado'
  | 'mimoso'
  | 'hambriento'
  | 'sediento'
  | 'sucio'
  | 'cansado'
  | 'enfermo'
  | 'travieso'
  | 'sonrojado'
  | 'enfadado_suave'
  | 'curioso'
  | 'dormido';

export type VisualAction =
  | 'bounce'
  | 'hearts'
  | 'laugh'
  | 'dance'
  | 'blush'
  | 'stink'
  | 'sweat'
  | 'zzz'
  | 'sparkles'
  | 'grump'
  | 'mischief'
  | 'idle';

export type ChatGameAction =
  | 'none'
  | 'pedir_comida'
  | 'pedir_bebida'
  | 'pedir_limpieza'
  | 'pedir_bano'
  | 'pedir_dormir'
  | 'reir'
  | 'bailar'
  | 'sonrojar'
  | 'enfadar_suave'
  | 'travesura';

export type WardrobeSlot = 'hat' | 'glasses' | 'neck' | 'outfit';

export type MinigameId =
  | 'catcher'
  | 'bubbles'
  | 'rhythm'
  | 'cups'
  | 'kitchen'
  | 'runner'
  | 'expressions'
  | 'coinrain';

export interface NeedsState {
  hunger: number;     // 0..100 (100 = lleno)
  thirst: number;     // 0..100 (100 = hidratado)
  hygiene: number;    // 0..100 (100 = reluciente)
  energy: number;     // 0..100 (100 = descansado)
  happiness: number;  // 0..100 (100 = radiante)
  health: number;     // 0..100 (100 = sano)
}

export interface PoopItem {
  id: string;
  room: RoomId;
  x: number; // 0.14 .. 0.86
  y: number; // 0.58 .. 0.86
  createdAt: number;
  size: 'small' | 'normal' | 'big';
}

export interface DroppedCoin {
  id: string;
  room: RoomId;
  x: number;
  y: number;
  amount: number;
  createdAt: number;
}

export interface RoomCustomization {
  wallId: string;
  floorId: string;
  furnitureId: string;
  decorIds: string[];
  lightingId: LightingId;
}

export interface WardrobeEquipped {
  hat: string | null;
  glasses: string | null;
  neck: string | null;
  outfit: string | null;
  offsetX: number; // -18 .. 18 px
  offsetY: number; // -18 .. 18 px
  scale: number;   // 0.75 .. 1.3
}

export interface PersonalityProfile {
  id: string;
  label: string;
  description: string;
  speechQuirk: string;
  favoriteFoodCategory: 'baya' | 'dulce' | 'salado' | 'caliente' | 'fresco';
  favoriteDrinkCategory: 'agua' | 'zumo' | 'batido' | 'infusion';
  greetingLines: string[];
  hungryLines: string[];
  thirstyLines: string[];
  poopLines: string[];
  petLines: string[];
}

export interface MemoryEntry {
  id: string;
  text: string;
  category: 'jugador' | 'gustos' | 'evento' | 'promesa' | 'personal';
  createdAt: number;
  source: 'chat' | 'auto' | 'manual';
}

export interface LearnedHabits {
  foodCounts: Record<string, number>;
  drinkCounts: Record<string, number>;
  outfitCounts: Record<string, number>;
  minigameCounts: Record<string, number>;
  hourBuckets: Record<string, number>; // manana, tarde, noche, madrugada
  totalFeeds: number;
  totalDrinks: number;
  totalPoopsCleaned: number;
  totalBaths: number;
  totalPets: number;
  totalChats: number;
  totalMinigames: number;
  totalVisitorsMet: number;
  totalCoinsEarned: number;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'pet';
  text: string;
  timestamp: number;
  emotion?: PetEmotion;
  source?: 'gemini' | 'local' | 'event';
  memorySaved?: string | null;
}

export interface ActiveVisitor {
  dex: number;
  name: string;
  types: TypeKey[];
  room: RoomId;
  x: number;
  y: number;
  arrivedAt: number;
  expiresAt: number;
  giftClaimed: boolean;
  giftText: string;
  greeting: string;
}

export interface VisitorAlbumEntry {
  dex: number;
  name: string;
  visits: number;
  firstSeenAt: number;
  lastSeenAt: number;
  giftsGiven: number;
}

export interface MissionProgress {
  id: string;
  title: string;
  description: string;
  target: number;
  progress: number;
  rewardCoins: number;
  rewardXp: number;
  claimed: boolean;
  metric: 'feed' | 'drink' | 'clean' | 'bath' | 'pet' | 'chat' | 'minigame' | 'visitor';
}

export interface RecentActionsState {
  lastFedAt: number;
  lastFoodId: string | null;
  lastFoodName: string | null;
  lastDrankAt: number;
  lastDrinkId: string | null;
  lastDrinkName: string | null;
  lastBathAt: number;
  lastCleanedPoopAt: number;
  lastMinigameId: MinigameId | null;
  lastMinigameName: string | null;
  sweetComboCount: number; // consecutive sweets -> upset stomach risk
  lastSweetAt: number;
  digestionPoints: number; // accumulates after eating/drinking -> triggers poop at >= 100
  needsToPoopAt: number | null; // anticipation ("apuro") before poop spawns
  lastMischiefAt: number;
  activeMischief: string | null;
}

export interface WorldSettings {
  playerName: string;
  timeMode: TimeMode;
  weather: WeatherKind;
  soundEnabled: boolean;
  musicEnabled: boolean;
  ttsEnabled: boolean;
  ttsRate: number; // 0.8 .. 1.3
  tintFilter: 'none' | 'warm' | 'retro' | 'vivid' | 'pastel';
}

export interface PokemateSave {
  version: number;
  createdAt: number;
  lastTickAt: number;
  pet: {
    dex: number;
    nickname: string;
    level: number;
    xp: number;
    bond: number; // 0..1000
    tone: ConversationTone;
    isSleeping: boolean;
    healthStatus: 'sano' | 'empachado' | 'mareado' | 'resfriado';
    dirtyOverlays: number; // 0..100 dirt spots on sprite
    shiny: boolean;
    spriteTint: string; // 'none' or hex tint filter
    evolvedCount: number;
  };
  needs: NeedsState;
  coins: number;
  currentRoom: RoomId;
  rooms: Record<RoomId, RoomCustomization>;
  poops: PoopItem[];
  droppedCoins: DroppedCoin[];
  inventory: {
    foods: Record<string, number>;
    drinks: Record<string, number>;
    ownedWardrobe: string[];
    ownedWalls: string[];
    ownedFloors: string[];
    ownedFurniture: string[];
    ownedDecor: string[];
  };
  wardrobe: WardrobeEquipped;
  favorites: number[];
  memories: MemoryEntry[];
  habits: LearnedHabits;
  chatHistory: ChatMessage[];
  activeVisitor: ActiveVisitor | null;
  visitorAlbum: Record<number, VisitorAlbumEntry>;
  minigameRecords: Record<MinigameId, { bestScore: number; plays: number }>;
  missions: MissionProgress[];
  unlockedAchievements: string[];
  recent: RecentActionsState;
  settings: WorldSettings;
}

export interface FoodItemDef {
  id: string;
  name: string;
  emoji: string;
  category: 'baya' | 'dulce' | 'salado' | 'caliente' | 'fresco' | 'especial';
  price: number;
  hunger: number;
  thirst: number;
  happiness: number;
  energy: number;
  health: number;
  digestion: number;
  sweet?: boolean;
  typeBonus?: TypeKey;
  description: string;
}

export interface DrinkItemDef {
  id: string;
  name: string;
  emoji: string;
  category: 'agua' | 'zumo' | 'batido' | 'infusion';
  price: number;
  thirst: number;
  hunger: number;
  happiness: number;
  energy: number;
  health: number;
  digestion: number;
  soothesStomach?: boolean;
  description: string;
}

export interface RecipeComboDef {
  id: string;
  name: string;
  emoji: string;
  foodId: string;
  drinkId: string;
  bonusHappiness: number;
  bonusEnergy: number;
  bonusXp: number;
  description: string;
}

export interface WardrobeItemDef {
  id: string;
  name: string;
  slot: WardrobeSlot;
  colorName: string;
  primaryHex: string;
  secondaryHex: string;
  price: number;
  styleKey: string;
  description: string;
}

export interface WallDef {
  id: string;
  name: string;
  price: number;
  biome: 'pradera' | 'nieve' | 'desierto' | 'madera' | 'mosaico' | 'spa' | 'estrellas' | 'arcade' | 'otono' | 'pastel';
  previewColor: string;
  accentColor: string;
  description: string;
}

export interface FloorDef {
  id: string;
  name: string;
  price: number;
  pattern: 'grass' | 'snow' | 'sand' | 'wood' | 'checker' | 'tile' | 'carpet' | 'stone' | 'cloud' | 'neon';
  baseColor: string;
  altColor: string;
}

export interface FurnitureDef {
  id: string;
  name: string;
  price: number;
  kind: 'sofa' | 'bed' | 'table' | 'tub' | 'arcade' | 'picnic' | 'fireplace' | 'hammock';
  primaryHex: string;
  secondaryHex: string;
  description: string;
}

export interface DecorDef {
  id: string;
  name: string;
  price: number;
  kind:
    | 'lantern'
    | 'snowman'
    | 'barrel'
    | 'cactus'
    | 'mossrock'
    | 'pond'
    | 'plant'
    | 'plushie'
    | 'lamp'
    | 'painting'
    | 'rug'
    | 'ball'
    | 'bookshelf'
    | 'bonsai';
  slotX: number; // default normalized position 0..1
  slotY: number;
  description: string;
}

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  icon: string;
  rewardCoins: number;
  check: (save: PokemateSave) => boolean;
}
