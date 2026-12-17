import type { FurnitureColorId, HouseFloorId, HouseWallId } from '../farm/types';

export type RoomId = 'jardin' | 'cocina' | 'bano' | 'dormitorio';
export type NavTabId = RoomId | 'juegos' | 'tienda';
export type GardenBiome = 'pradera' | 'nieve' | 'desierto' | 'sakura' | 'otono' | 'estelar';
export type PetGender = 'macho' | 'hembra' | 'ninguno';

export type MinigameId =
  | 'doodle_jump'
  | 'penalty_keeper'
  | 'color_simon'
  | 'obstacle_runner'
  | 'berry_cups'
  | 'glass_bridge'
  | 'berry_catch'
  | 'pixel_memory'
  | 'berry_whack'
  | 'pixel_breakout'
  | 'rhythm_beat'
  | 'berry_match3';

export type CareSupplyId =
  | 'jabon_espuma'
  | 'agua_ducha'
  | 'secador_aire'
  | 'cepillo_pelaje'
  | 'colonia_floral'
  | 'pelota_jardin'
  | 'burbujero'
  | 'vitamina_baya'
  | 'caja_musica'
  | 'jarabe_baya'
  | 'pocion_curativa'
  | 'antidoto_estelar';

export interface CareSupplyDef {
  id: CareSupplyId;
  name: string;
  room: 'bano' | 'jardin' | 'dormitorio' | 'botiquin';
  kind: 'consumible' | 'herramienta';
  price: number;
  unlockLevel: number;
  usesPerBuy: number;
  description: string;
}

export type PetAnimationId =
  | 'salto_alegre'
  | 'paseo_feliz'
  | 'giro_estrella'
  | 'baile_ritmo'
  | 'chispa_poder'
  | 'voltereta'
  | 'carrera_turbo'
  | 'aura_campeon'
  | 'fuegos_artificio'
  | 'leyenda_100';

export type PetEmotion =
  | 'happy'
  | 'excited'
  | 'affectionate'
  | 'curious'
  | 'playful'
  | 'sleepy'
  | 'hungry'
  | 'grumpy'
  | 'shy'
  | 'thoughtful'
  | 'messy'
  | 'sick';

export type PetReaction =
  | 'bounce'
  | 'hearts'
  | 'sparkle'
  | 'giggle'
  | 'sleepy'
  | 'wiggle'
  | 'grumpy'
  | 'attack'
  | 'calm'
  | 'nuzzle'
  | 'twirl'
  | 'proud'
  | 'head_tilt'
  | 'snuggle'
  | 'eat'
  | 'drink'
  | 'heal'
  | 'sick';

export type DialogueTone = 'carinoso' | 'divertido' | 'curioso' | 'directo' | 'serio';

export interface PetStats {
  hunger: number;  // 0..100 (comida)
  thirst: number;  // 0..100 (bebida)
  energy: number;  // 0..100 (sueño)
  hygiene: number; // 0..100 (higiene/baño)
  love: number;    // 0..100 (amor/vínculo diario)
  mood: number;    // 0..100 (ánimo general)
}

export interface PoopItem {
  id: string;
  room: RoomId;
  xPct: number; // 18..82
  yPct: number; // 66..80
  createdAt: number;
}

export interface ChatTurn {
  id: string;
  role: 'user' | 'pet';
  text: string;
  timestamp: number;
  emotion?: PetEmotion;
  tone?: DialogueTone;
}

export interface LocalChatMemory {
  recentReplyKeys: string[];
  lastTopic: string | null;
  pendingQuestion: string | null;
  playerLikes: string[];
  lastPlayerMood: string | null;
  recentUserMessages?: string[];
  activeChainId?: string | null;
  recentChoiceIds?: string[];
}

export type MissionScope = 'daily' | 'weekly' | 'general';

export type MissionTrackEvent =
  | 'feed'
  | 'drink'
  | 'pet'
  | 'bath'
  | 'poop'
  | 'care'
  | 'chat'
  | 'minigame'
  | 'coins_earned';

export interface MissionsState {
  dailyKey: string;
  weeklyKey: string;
  dailyProgress: Record<string, number>;
  dailyClaimed: string[];
  weeklyProgress: Record<string, number>;
  weeklyClaimed: string[];
  generalClaimed: string[];
}

export interface FoodItem {
  id: string;
  name: string;
  emoji: string;
  pixelIcon: { kind: 'food' | 'material'; id: string };
  kind: 'comida' | 'bebida' | 'capricho';
  price: number;
  unlockLevel: number;
  hunger: number;
  thirst: number;
  energy: number;
  love: number;
  mood: number;
  hygieneDelta?: number;
  description: string;
}

export interface BiomeDef {
  id: GardenBiome;
  label: string;
  price: number;
  unlockLevel: number;
  accent: string;
  description: string;
}

export type RoomDecorSlot = 'mueble_izq' | 'mueble_der' | 'alfombra' | 'pared_extra';

export interface RoomDecorItemDef {
  id: string;
  name: string;
  room: Exclude<RoomId, 'jardin'>;
  slot: RoomDecorSlot;
  spriteId: string;
  price: number;
  unlockLevel: number;
  description: string;
}

export interface RoomSurfaceDef<T extends string> {
  id: T;
  name: string;
  price: number;
  unlockLevel: number;
  swatch: string;
  description: string;
  styleTag?: 'azulejo' | 'patron' | 'madera' | 'liso';
}

export interface AnimationTrickDef {
  id: PetAnimationId;
  name: string;
  price: number;
  unlockLevel: number;
  description: string;
  emoji: string;
}

export interface EquippedClothing {
  sombrero: string | null;
  prenda: string | null;
  accesorio: string | null;
}

export interface RoomCustomization {
  wall: HouseWallId;
  floor: HouseFloorId;
  mueble_izq: string | null;
  mueble_der: string | null;
  alfombra: string | null;
  pared_extra: string | null;
}

export type ChatThemeId =
  | 'crema_clasica'
  | 'noche_estelar'
  | 'sakura_suave'
  | 'oceano_pixel'
  | 'bosque_menta'
  | 'lavanda_lunas'
  | 'rayas_cabana'
  | 'damero_retro'
  | 'atardecer_coral'
  | 'pizarra_neon';

export interface DecorOffset {
  dx: number;
  dy: number;
}

export interface PetSave {
  version: number;
  onboardingComplete: boolean;
  lastTickAt: number;
  lastPoopAt: number;
  dex: number;
  starterDex: number;
  isShiny?: boolean;
  shinyUnlocked?: boolean;
  avatarDex?: number;
  avatarShiny?: boolean;
  nickname: string;
  gender: PetGender;
  playerName: string;
  level: number; // 1..100
  xp: number;
  coins: number;
  bond: number; // 0..1000
  room: RoomId;
  gardenBiome: GardenBiome;
  ownedBiomes: GardenBiome[];
  ownedClothing: string[];
  equippedClothing: EquippedClothing;
  ownedDecor: string[];
  decorColors: Record<string, FurnitureColorId>;
  decorOffsets?: Record<string, DecorOffset>;
  ownedWalls: HouseWallId[];
  ownedFloors: HouseFloorId[];
  roomStyles: Record<Exclude<RoomId, 'jardin'>, RoomCustomization>;
  ownedAnimations: PetAnimationId[];
  bathSupplies: {
    jabon_espuma: number;
    agua_ducha: number;
    colonia_floral: number;
    burbujero: number;
    vitamina_baya: number;
    jarabe_baya: number;
    pocion_curativa: number;
    antidoto_estelar: number;
  };
  hasHairDryer: boolean;
  ownedCareTools: {
    cepillo_pelaje: boolean;
    pelota_jardin: boolean;
    caja_musica: boolean;
  };
  poops: PoopItem[];
  isSleeping: boolean;
  isSick: boolean;
  sicknessRisk: number;
  angryUntil?: number;
  pendingPrankFrom?: string[];
  stats: PetStats;
  inventory: Record<string, number>;
  chatHistory: ChatTurn[];
  chatMemory: LocalChatMemory;
  chatTheme?: ChatThemeId;
  lastAction: string;
  soundEnabled: boolean;
  musicEnabled?: boolean;
  evolvedCount: number;
  minigameBestScores: Partial<Record<MinigameId, number>>;
  dailyRewardLastKey?: string;
  dailyRewardStreak?: number;
  metrics: {
    feeds: number;
    drinks: number;
    baths: number;
    pets: number;
    poopsCleaned: number;
    ballThrows: number;
    minigames: number;
    bestMinigameScore: number;
    chats: number;
    naps: number;
    careUses: number;
    decorColorChanges?: number;
    medicinesUsed?: number;
    throwsFun?: number;
    throwsHard?: number;
    friendsVisited?: number;
    giftsSent?: number;
    pranksSent?: number;
  };
  missions: MissionsState;
  unlockedAchievements: string[];
}
