export type TypeKey =
  | 'fuego'
  | 'agua'
  | 'planta'
  | 'electrico'
  | 'psiquico'
  | 'lucha'
  | 'dragon'
  | 'siniestro'
  | 'fantasma'
  | 'acero'
  | 'roca'
  | 'tierra'
  | 'hielo'
  | 'volador'
  | 'bicho'
  | 'veneno'
  | 'normal'
  | 'hada';

export type AimType = 'line' | 'fan' | 'melee' | 'zone' | 'beam' | 'wave';

export type UltStyle = 'meteor' | 'vortex' | 'nova' | 'rush' | 'tsunami' | 'barrage';

export interface MoveSpecialEffect {
  selfSpeedMult?: number;
  selfSpeedDur?: number;
  selfDefMult?: number;
  selfDefDur?: number;
  selfAtkMult?: number;
  selfAtkDur?: number;
  targetSlowMult?: number;
  targetSlowDur?: number;
  targetDefMult?: number;
  targetDefDur?: number;
  dotKind?: 'burn' | 'poison';
  dotDps?: number;
  dotDur?: number;
  lifestealPct?: number;
  recoilPct?: number;
  knockbackMult?: number;
  stunExtra?: number;
  pierce?: boolean;
  waveWidth?: number;
  critChance?: number;
}

export interface MoveDef {
  name: string;
  type: TypeKey;
  aimType: AimType;
  count: number;
  spreadDeg: number;
  hits: number;
  power: number;
  cd: number;
  eCost: number;
  eGain: number;
  range: number;
  speed: number;
  radius: number;
  isUlt: boolean;
  ultStyle?: UltStyle;
  desc: string;
  effectLabel: string;
  special: MoveSpecialEffect;
}

export type RarityTier = 'common' | 'rare' | 'epic' | 'legendary';

export interface PokemonSpecies {
  dex: number;
  pad: string;
  name: string;
  gen: number;
  types: TypeKey[];
  archetype: 'Velocista' | 'Tanque' | 'Artillero' | 'Asesino' | 'Equilibrado';
  stats: {
    hp: number;
    speed: number;
    power: number;
    defense: number;
  };
  isSignature: boolean;
  movePool: MoveDef[];
  tier: RarityTier;
  coinPrice: number;
  shinyTokenPrice: number;
}

export type ScreenState = 'LOBBY' | 'BATTLE' | 'END';
export type AiDifficulty = 'normal' | 'veteran' | 'master';
export type FighterState = 'IDLE' | 'MOVE' | 'DASH' | 'STARTUP' | 'RECOVERY' | 'STUNNED' | 'KO';

export type ObstacleKind = 'rock' | 'barrel' | 'tree' | 'crate' | 'cracked_rock';

export interface Obstacle {
  id: string;
  kind: ObstacleKind;
  x: number;
  z: number;
  rx: number;
  rz: number;
  destructible: boolean;
  hp: number;
  maxHp: number;
  hitFlash?: number;
  hitShake?: number;
}

export interface GrassPatch {
  x: number;
  z: number;
  w: number;
  h: number;
  rustle: number;
}

export interface Fighter {
  dex: number;
  level: number;
  pk: PokemonSpecies;
  isShiny: boolean;
  isPlayer: boolean;
  moves: MoveDef[];
  x: number;
  z: number;
  y: number;
  vx: number;
  vz: number;
  vy: number;
  radius: number;
  dirX: number;
  dirZ: number;
  facing: number;
  hp: number;
  maxHp: number;
  lagHp: number;
  energy: number;
  maxEnergy: number;
  stamina: number;
  maxStamina: number;
  state: FighterState;
  stateTimer: number;
  invulnTimer: number;
  hurtFlash: number;
  cooldowns: number[];
  queuedMove: MoveDef | null;
  queuedAngle: number;
  queuedDist: number;
  aiTimer: number;
  aiVec: { x: number; z: number };
  // Dynamic status buffs / debuffs
  speedMult: number;
  speedTimer: number;
  atkMult: number;
  atkTimer: number;
  defMult: number;
  defTimer: number;
  burnTimer: number;
  burnDps: number;
  poisonTimer: number;
  poisonDps: number;
  dotTickAcc: number;
  // Mid-battle evolution & awakening progression
  baseDex: number;
  evoChain: number[];
  evoStage: number;
  evoProgress: number;
  evoThresholds: number[];
  battleHpMult: number;
  battlePowerMult: number;
  battleDefMult: number;
  battleSpeedMult: number;
  // Mega Evolution state (official SpriteCollab Mega or Universal Mega Awakening)
  megaCharge: number;
  megaActive: boolean;
  megaTimer: number;
  megaDuration: number;
  megaIsOfficial: boolean;
  megaDisplayDex: number;
  megaDisplayPad: string;
  megaFormId: string | null;
  megaPokeApiId: number | null;
  megaHasPortrait: boolean;
  megaName: string;
  megaAtkMult: number;
  megaDefMult: number;
  megaSpeedMult: number;
  megaCdMult: number;
  megaBuffSummary: string;
  dashCooldown: number;
  dashMaxCooldown: number;
  teamId?: 'ally' | 'enemy' | 'ffa';
  isBoss?: boolean;
  visualScale?: number;
  isRemotePlayer?: boolean;
  remotePlayerId?: string;
  remoteName?: string;
  aiState?: 'APPROACH' | 'POKE' | 'RETREAT' | 'LOOT' | 'HESITATE';
  aiStateTimer?: number;
  aiAimAngle?: number;
  aiDodgeCheckTimer?: number;
  aiPostAttackPause?: number;
  isDummy?: boolean;
  dummyKind?: 'static' | 'moving' | 'armored';
  dummyLabel?: string;
  dummyNoHitTimer?: number;
  dummyOriginZ?: number;
  dummyTotalDmg?: number;
}

export type ArenaItemKind = 'potion' | 'ether';

export interface ArenaItem {
  id: string;
  kind: ArenaItemKind;
  x: number;
  z: number;
  spawnTime: number;
  bobSeed: number;
}

export interface Projectile {
  owner: Fighter;
  move: MoveDef;
  type: TypeKey;
  x: number;
  z: number;
  y: number;
  vx: number;
  vz: number;
  angle: number;
  radius: number;
  life: number;
  seed: number;
  isWave?: boolean;
  hitFighterIds?: Set<number>;
  dodgeAwarded?: boolean;
}

export interface BattleEffect {
  owner: Fighter;
  move: MoveDef;
  type: TypeKey;
  x: number;
  z: number;
  angle: number;
  range?: number;
  radius: number;
  life: number;
  max: number;
  flip?: number;
  seed?: number;
  hitDone: boolean;
  hitTicks?: number;
  pullStrength?: number;
  style: 'slash' | 'zone' | 'beam' | 'vortex' | 'nova' | 'meteor';
}

export interface Particle {
  x: number;
  z: number;
  y: number;
  vx: number;
  vz: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  max: number;
  g: number;
  drag: number;
  shape: string;
  rot: number;
  spin: number;
  grow: number;
  add: boolean;
}

export interface RingFX {
  x: number;
  z: number;
  y: number;
  r0: number;
  r1: number;
  life: number;
  max: number;
  color: string;
  w: number;
}

export interface Afterimage {
  dex: number;
  isShiny: boolean;
  x: number;
  z: number;
  y: number;
  dirX: number;
  dirZ: number;
  alpha: number;
}

export interface PopupText {
  x: number;
  z: number;
  y: number;
  text: string;
  color: string;
  size: number;
  life: number;
}

export interface ProgressionData {
  coins: number;
  skinTokens: number;
  trophies: number;
  wins: number;
  losses: number;
  towerBestFloor: number;
  unlockedDexes: number[];
  unlockedShinies: number[];
  pokemonLevels: Record<number, number>;
  teamDexes: [number, number, number, number];
  p1Dex: number;
  p1Shiny: boolean;
  p2Dex: number;
  playerName: string;
  playerAvatarDex: number;
  playerAvatarShiny: boolean;
  customLoadouts: Record<number, number[]>;
}

export type MultiplayerMode = 'pvp' | 'coop';

export interface MultiplayerPlayerInfo {
  id: string;
  slot: 0 | 1;
  name: string;
  avatarDex: number;
  avatarShiny: boolean;
  teamDexes: [number, number, number];
  teamLevels: [number, number, number];
  teamShinies: [boolean, boolean, boolean];
  ready: boolean;
  isHost: boolean;
}

export interface MultiplayerPublicRoomSummary {
  code: string;
  hostName: string;
  hostAvatarDex: number;
  hostAvatarShiny: boolean;
  matchMode: MultiplayerMode;
  playerCount: number;
}

export interface MultiplayerRoomState {
  code: string;
  isPublic: boolean;
  matchMode: MultiplayerMode;
  status: 'lobby' | 'playing';
  players: MultiplayerPlayerInfo[];
}

export interface MultiplayerMatchStartPayload {
  roomCode: string;
  matchMode: MultiplayerMode;
  seed: number;
  yourSlot: 0 | 1;
  players: MultiplayerPlayerInfo[];
  coopEnemyDexes?: number[];
}

export interface BattleResultSummary {
  playerWon: boolean;
  coinsEarned: number;
  skinTokensEarned: number;
  trophyDelta: number;
  isTraining: boolean;
  isCup: boolean;
  cupRound: number;
  cupCompleted: boolean;
  isTower: boolean;
  towerFloor: number;
  isNewTowerRecord: boolean;
  isFfa: boolean;
  ffaPlacement: number;
  isBoss?: boolean;
  isChaos?: boolean;
  isSudden?: boolean;
  isMultiplayer?: boolean;
  mpMode?: MultiplayerMode;
}

export interface HudTeamMember {
  slot: number;
  dex: number;
  pad: string;
  name: string;
  level: number;
  isShiny: boolean;
  hp: number;
  maxHp: number;
  active: boolean;
  fainted: boolean;
}

export interface HudRivalSummary {
  id: number;
  name: string;
  level: number;
  pad: string;
  hp: number;
  maxHp: number;
  ko: boolean;
  accent: string;
}

export interface HudStatusEffect {
  id: string;
  label: string;
  kind: 'buff' | 'debuff';
  remainingSec: number;
}

export interface HudSnapshot {
  screen: ScreenState;
  timer: number;
  modeId: string;
  cupRound: number;
  towerFloor: number;
  towerBestFloor: number;
  p1Name: string;
  p1Level: number;
  p1Pad: string;
  p1PortraitUrl?: string;
  p1Shiny: boolean;
  p1Hp: number;
  p1MaxHp: number;
  p1LagHp: number;
  p1Energy: number;
  p1Stamina: number;
  p1MegaCharge: number;
  p1MegaActive: boolean;
  p1MegaTimer: number;
  p1MegaDuration: number;
  p1MegaName: string;
  p1MegaBuffs: string;
  p1MegaIsOfficial: boolean;
  p1DashCooldown: number;
  p1DashMaxCooldown: number;
  p1Cooldowns: number[];
  p1Moves: MoveDef[];
  p1Statuses: string[];
  p1Effects: HudStatusEffect[];
  p1EvoStage: number;
  p1EvoMaxStage: number;
  p1EvoPct: number;
  p1EvoLabel: string;
  p1Team: HudTeamMember[];
  switchCooldown: number;
  p2Name: string;
  p2Level: number;
  p2Pad: string;
  p2PortraitUrl?: string;
  p2Hp: number;
  p2MaxHp: number;
  p2LagHp: number;
  p2Energy: number;
  p2MegaActive: boolean;
  p2MegaTimer: number;
  p2Statuses: string[];
  p2EvoStage: number;
  p2EvoMaxStage: number;
  p2EvoPct: number;
  p2Team: HudTeamMember[];
  rivals: HudRivalSummary[];
  isMultiplayer?: boolean;
  mpMode?: MultiplayerMode;
  mpRoomCode?: string;
  allySummary?: HudRivalSummary | null;
  endResult: BattleResultSummary | null;
}
