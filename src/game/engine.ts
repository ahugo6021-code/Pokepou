import { getArenaItemLabel, loadArenaItemSprites, type ArenaItemSprites } from './arenaItems';
import { sfx } from './audio';
import { getFamilyEvolutionLine, getStageStatProfile, isBaseForm, rollBattleEvoChain } from './evolutions';
import { getPokemonHeightScale } from './heights';
import { getMegaPortraitUrl, MEGA_CHARGE_PER_SEC, MEGA_DURATION_SEC, resolveMegaForFighter } from './megas';
import { calcMultiplier, getPortraitUrl, POKEDEX, POKEDEX_MAP } from './pokedex';
import { loadPokemonSprites, renderDummySprite, renderPokemonSprite } from './sprites';
import {
  ARENA_BOUNDS,
  buildCalibratedGrassPatches,
  buildCalibratedObstacles,
  clampInsideArena,
  HI_H,
  HI_W,
  isPointInsideObstacle,
  loadStadiumAssets,
  raycastObstacles,
  resolveCircleVsObstacles,
  WORLD,
  type StadiumAssets,
} from './stadium';
import type {
  Afterimage,
  AiDifficulty,
  ArenaItem,
  ArenaItemKind,
  BattleEffect,
  BattleResultSummary,
  Fighter,
  GrassPatch,
  HudSnapshot,
  HudStatusEffect,
  MoveDef,
  MultiplayerMatchStartPayload,
  MultiplayerMode,
  Obstacle,
  Particle,
  PopupText,
  Projectile,
  RingFX,
  ScreenState,
  TypeKey,
} from './types';
import { mpClient } from './multiplayer';
import { getDprCapForQuality, getParticleScaleForQuality, type GameSettings } from './settings';
import {
  beamSpawnFX,
  beamTickFX,
  castStartFX,
  chargeFX,
  clashFX,
  dashFX,
  flashGlow,
  fxOf,
  impactFX,
  koFX,
  meteorSpawnFX,
  meteorTickFX,
  muzzleFX,
  novaSpawnFX,
  obstacleBreakFX,
  obstacleHitSparkFX,
  renderBeamFX,
  renderChargeAura,
  renderMeteorFX,
  renderNovaFX,
  renderParticles,
  renderProjectileFX,
  renderRings,
  renderSlashFX,
  renderVortexFX,
  renderZoneFX,
  setVfxParticleQuality,
  setVfxRuntimeThrottle,
  slashFX,
  trailFX,
  typeBurst,
  updateVfx,
  vortexSpawnFX,
  vortexTickFX,
  zoneSpawnFX,
  zoneTickFX,
} from './vfx';

export const GAME_MODES = [
  { id: 'trainer4v4', name: 'Combate 4v4', desc: 'Entrenador vs Entrenador (4 contra 4) · Cambio cada 1m 30s' },
  { id: 'tower', name: 'Torre Batalla 4v4', desc: 'Entrenadores 4v4 infinitos con dificultad progresiva · ¡Supera tu récord!' },
] as const;

export const MANUAL_SWITCH_COOLDOWN_SEC = 90; // 1 min 30 s

const RIVAL_ACCENTS = ['#f87171', '#38bdf8', '#c084fc'];

type RenderEntry =
  | { kind: 'fighter'; z: number; data: Fighter }
  | { kind: 'proj'; z: number; data: Projectile }
  | { kind: 'item'; z: number; data: ArenaItem }
  | { kind: 'obstacle'; z: number; data: Obstacle };

export interface EngineCallbacks {
  onHudUpdate?: (snapshot: HudSnapshot) => void;
  onScreenChange?: (screen: ScreenState) => void;
  onBattleEnd: (summary: BattleResultSummary) => void;
  onFpsUpdate?: (fps: number) => void;
}

export class ArenaEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private stadium: StadiumAssets;
  private itemSprites: ArenaItemSprites;
  private callbacks: EngineCallbacks;
  private hudListeners = new Set<(snapshot: HudSnapshot) => void>();
  private fpsListeners = new Set<(fps: number) => void>();
  private lastHudSnapshot: HudSnapshot | null = null;

  private rafId = 0;
  private lastTs = performance.now();

  screen: ScreenState = 'LOBBY';
  modeIdx = 0;
  aiLevel: AiDifficulty = 'veteran';
  cupRound = 1;
  cupRivals: number[] = [];
  towerFloor = 1;
  towerBestFloor = 0;
  towerRivalDex = 447;

  teamDexes: [number, number, number, number] = [1, 4, 7, 133];
  unlockedShinies: number[] = [];
  p1Squad: Fighter[] = [];
  p2Squad: Fighter[] = [];
  activeTeamSlot = 0;
  activeEnemySlot = 0;
  switchCooldown = 0;

  p1Dex = 1;
  p1Shiny = false;
  p2Dex = 447;
  customLoadouts: Record<number, number[]> = {};
  pokemonLevels: Record<number, number> = {};

  lobbyAngle = 0.45;
  touchMode = false;
  tacticalAimEnabled = true;

  mouseScreen = { x: 0, y: 0 };
  aimingSlot: number | null = null;
  aimAngle = 0;
  aimDist = 260;

  joy = { active: false, dx: 0, dz: 0 };
  keysDown: Record<string, boolean> = {};

  time = 0;
  timer = 150;
  timerAcc = 0;
  hitstop = 0;
  shakeTime = 0;
  shakeAmp = 0;
  camX = 0;
  camZ = 0;
  zoom = 0.72;
  flashAlpha = 0;
  ultDim = 0;

  fighters: Fighter[] = [];
  obstacles: Obstacle[] = [];
  grassPatches: GrassPatch[] = [];
  arenaItems: ArenaItem[] = [];
  private itemSpawnTimer = 16;
  projectiles: Projectile[] = [];
  effects: BattleEffect[] = [];
  particles: Particle[] = [];
  rings: RingFX[] = [];
  afterimages: Afterimage[] = [];
  popups: PopupText[] = [];
  delayedBursts: Array<{ delay: number; fn: () => void }> = [];
  endResult: BattleResultSummary | null = null;

  // Real-time multiplayer session state
  mpActive = false;
  mpMode: MultiplayerMode = 'pvp';
  mpRoomCode = '';
  mpYourSlot: 0 | 1 = 0;
  mpIsHost = false;
  mpPeerSquad: Fighter[] = [];
  mpPeerActiveSlot = 0;
  private mpSyncAcc = 0;
  private mpBossSyncAcc = 0;
  private bossEnragedTriggered = false;

  private lastHudPush = 0;
  private dpr = 1;
  private dprCap = 1.25;
  private adaptiveDprScale = 1;
  private emaFrameMs = 16.6;
  private slowAccumSec = 0;
  private fastAccumSec = 0;
  private uiPaused = false;
  private preloadTimers: number[] = [];
  private renderables: RenderEntry[] = [];
  private viewW = 1280;
  private viewH = 720;
  private resizeObserver: ResizeObserver | null = null;
  private lobbyBackdropCache: HTMLCanvasElement | null = null;
  private lobbyBackdropW = 0;
  private lobbyBackdropH = 0;
  private grassPatchCache = new Map<string, HTMLCanvasElement>();
  private graphicsQuality: GameSettings['graphicsQuality'] = 'high';
  private screenShakeEnabled = true;
  private impactFlashEnabled = true;
  private damageNumbersEnabled = true;
  private animatedLobbyBg = true;
  private hapticsEnabled = false;
  private showFpsEnabled = false;
  private fpsFrames = 0;
  private fpsWindowStart = 0;

  // Live animated in-game battle running behind the Lobby menu
  private lobbyDemoInitialized = false;
  private lobbyDemoRespawnTimer = 0;
  private lobbyDemoRoundTimer = 0;
  private lobbyDemoLastPair: [number, number] = [0, 0];

  private static readonly LOBBY_DEMO_POOL = [
    3, 6, 9, 25, 38, 59, 65, 94, 130, 149, 150, 196, 197, 212, 248, 254, 257, 260,
    282, 306, 330, 373, 376, 384, 392, 445, 448, 461, 475, 491, 609, 637, 658, 700,
    724, 727, 745, 778, 815, 849, 887, 908, 911, 937, 959, 987, 1000,
  ];

  private playBattleSfx(fn: () => void) {
    if (this.screen === 'BATTLE') {
      fn();
    }
  }

  constructor(canvas: HTMLCanvasElement, callbacks: EngineCallbacks) {
    this.canvas = canvas;
    const c =
      canvas.getContext('2d', { alpha: false }) ||
      canvas.getContext('2d');
    if (!c) throw new Error('Canvas 2D context unavailable');
    this.ctx = c;
    this.callbacks = callbacks;
    this.obstacles = buildCalibratedObstacles();
    this.grassPatches = buildCalibratedGrassPatches();
    this.stadium = loadStadiumAssets();
    this.itemSprites = loadArenaItemSprites();
    this.resize();
    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this.resize());
      this.resizeObserver.observe(canvas);
    }
    loadPokemonSprites(this.p1Dex, this.p1Shiny);
    this.startLobbyDemoBattle();
  }

  subscribeHud(listener: (snapshot: HudSnapshot) => void): () => void {
    this.hudListeners.add(listener);
    if (this.lastHudSnapshot) {
      listener(this.lastHudSnapshot);
    }
    return () => {
      this.hudListeners.delete(listener);
    };
  }

  subscribeFps(listener: (fps: number) => void): () => void {
    this.fpsListeners.add(listener);
    return () => {
      this.fpsListeners.delete(listener);
    };
  }

  getLastHudSnapshot(): HudSnapshot | null {
    return this.lastHudSnapshot;
  }

  setUiPaused(paused: boolean) {
    this.uiPaused = paused;
  }

  private setScreen(next: ScreenState) {
    if (this.screen !== next) {
      this.screen = next;
      this.callbacks.onScreenChange?.(next);
    }
  }

  private clearPreloadTimers() {
    for (const id of this.preloadTimers) {
      window.clearTimeout(id);
    }
    this.preloadTimers.length = 0;
  }

  private schedulePreload(fn: () => void, delayMs: number) {
    const id = window.setTimeout(() => {
      const idx = this.preloadTimers.indexOf(id);
      if (idx !== -1) this.preloadTimers.splice(idx, 1);
      fn();
    }, delayMs);
    this.preloadTimers.push(id);
  }

  private preloadFamilySprites(dex: number, isShiny: boolean) {
    const line = getFamilyEvolutionLine(dex);
    for (const d of line.allDexes) {
      loadPokemonSprites(d, isShiny);
    }
    const mega = resolveMegaForFighter(dex, line.allDexes);
    if (mega.isOfficial && mega.formId) {
      loadPokemonSprites(mega.displayDex, isShiny, mega.formId, mega.pokeApiId);
    }
  }

  private pickLobbyDemoDex(exclude: number[]): number {
    const useCurated = Math.random() < 0.72;
    const pool = useCurated
      ? ArenaEngine.LOBBY_DEMO_POOL.filter((d) => !exclude.includes(d) && POKEDEX_MAP.has(d))
      : POKEDEX.filter((p) => !exclude.includes(p.dex)).map((p) => p.dex);
    if (pool.length === 0) return 6;
    return pool[Math.floor(Math.random() * pool.length)];
  }

  startLobbyDemoBattle() {
    const dexA = this.pickLobbyDemoDex([this.lobbyDemoLastPair[0], this.lobbyDemoLastPair[1]]);
    const dexB = this.pickLobbyDemoDex([dexA, this.lobbyDemoLastPair[0], this.lobbyDemoLastPair[1]]);
    this.lobbyDemoLastPair = [dexA, dexB];
    const shinyA = Math.random() < 0.16;
    const shinyB = Math.random() < 0.16;

    // Load only the 2 showcase forms (avoid 20+ evolution/Mega sprite storms every 26s)
    loadPokemonSprites(dexA, shinyA);
    loadPokemonSprites(dexB, shinyB);

    this.obstacles = buildCalibratedObstacles();
    this.grassPatches = buildCalibratedGrassPatches();
    this.arenaItems = [];
    this.itemSpawnTimer = 11 + Math.random() * 5;
    this.projectiles = [];
    this.effects = [];
    this.particles = [];
    this.rings = [];
    this.afterimages = [];
    this.popups = [];
    this.delayedBursts = [];
    this.p1Squad = [];
    this.p2Squad = [];
    this.aimingSlot = null;
    this.hitstop = 0;
    this.shakeTime = 0;
    this.shakeAmp = 0;
    this.flashAlpha = 0;
    this.ultDim = 0;

    const posA = resolveCircleVsObstacles(-620, -35, 26, this.obstacles);
    const posB = resolveCircleVsObstacles(620, 35, 26, this.obstacles);

    const fA = this.buildFighter(dexA, 14, shinyA, false, posA.x, posA.z, false);
    const fB = this.buildFighter(dexB, 14, shinyB, false, posB.x, posB.z, false);
    // Keep chosen showcase species immediately instead of rolling back to baby stage
    const pkA = POKEDEX_MAP.get(dexA);
    if (pkA) {
      fA.dex = dexA;
      fA.pk = pkA;
      fA.moves = pkA.movePool.slice(0, 4);
    }
    const pkB = POKEDEX_MAP.get(dexB);
    if (pkB) {
      fB.dex = dexB;
      fB.pk = pkB;
      fB.moves = pkB.movePool.slice(0, 4);
    }

    fA.teamId = 'ally';
    fB.teamId = 'enemy';
    fA.dirX = 1;
    fA.dirZ = 0.08;
    fA.facing = 1;
    fB.dirX = -1;
    fB.dirZ = -0.08;
    fB.facing = -1;
    fA.energy = 45;
    fB.energy = 45;
    fA.megaCharge = 35;
    fB.megaCharge = 35;

    this.fighters = [fA, fB];
    this.camX = 0;
    this.camZ = 0;
    this.zoom = Math.max(0.64, this.getMinCoverZoom());
    this.clampCameraToStadium();
    this.lobbyDemoRespawnTimer = 0;
    this.lobbyDemoRoundTimer = 0;
    this.lobbyDemoInitialized = true;

    this.rings.push(
      { x: fA.x, z: fA.z, y: 12, r0: 10, r1: 84, life: 0.45, max: 0.45, color: '#38bdf8', w: 4 },
      { x: fB.x, z: fB.z, y: 12, r0: 10, r1: 84, life: 0.45, max: 0.45, color: '#fb7185', w: 4 }
    );
  }

  cycleLobbyDemoBattle() {
    if (this.screen !== 'LOBBY') return;
    this.startLobbyDemoBattle();
  }

  private updateLobbyDemo(dt: number) {
    if (!this.lobbyDemoInitialized || this.fighters.length < 2) {
      this.startLobbyDemoBattle();
      return;
    }

    if (this.lobbyDemoRespawnTimer > 0) {
      this.lobbyDemoRespawnTimer -= dt;
      this.updateEndVfx(dt);
      if (this.lobbyDemoRespawnTimer <= 0) {
        this.startLobbyDemoBattle();
      }
      return;
    }

    this.lobbyDemoRoundTimer += dt;
    if (this.lobbyDemoRoundTimer >= 26) {
      this.startLobbyDemoBattle();
      return;
    }

    this.updateBattle(dt, true);
  }

  private getMinCoverZoom(): number {
    // Include +44px bleed so screen-shake never exposes dark borders outside the stadium
    const pad = 44;
    return Math.max(
      (this.viewW + pad) / WORLD.imgW,
      (this.viewH + pad) / (WORLD.imgH * 0.86)
    );
  }

  private clampCameraToStadium() {
    const minZoom = this.getMinCoverZoom();
    if (this.zoom < minZoom) {
      this.zoom = minZoom;
    }
    const bleed = 22;
    const halfWorldW = (this.viewW * 0.5 + bleed) / this.zoom;
    const minCamX = WORLD.imgLeft + halfWorldW;
    const maxCamX = WORLD.imgRight - halfWorldW;
    if (minCamX <= maxCamX) {
      this.camX = Math.max(minCamX, Math.min(maxCamX, this.camX));
    } else {
      this.camX = 0;
    }

    const halfTopZ = (this.viewH * 0.51 + bleed) / (0.86 * this.zoom);
    const halfBotZ = (this.viewH * 0.49 + bleed) / (0.86 * this.zoom);
    const minCamZ = WORLD.imgTop + halfTopZ;
    const maxCamZ = WORLD.imgBottom - halfBotZ;
    if (minCamZ <= maxCamZ) {
      this.camZ = Math.max(minCamZ, Math.min(maxCamZ, this.camZ));
    } else {
      this.camZ = 0;
    }
  }

  applySettings(settings: GameSettings) {
    this.graphicsQuality = settings.graphicsQuality;
    const nextDprCap = getDprCapForQuality(settings.graphicsQuality);
    const dprChanged = Math.abs(nextDprCap - this.dprCap) > 0.01;
    this.dprCap = nextDprCap;
    if (dprChanged) {
      this.adaptiveDprScale = 1;
      this.slowAccumSec = 0;
      this.fastAccumSec = 0;
      setVfxRuntimeThrottle(1);
    }

    const pCfg = getParticleScaleForQuality(settings.particleQuality);
    setVfxParticleQuality(pCfg.mult, pCfg.max);
    if (pCfg.max === 0) {
      this.particles = [];
    } else if (this.particles.length > pCfg.max) {
      this.particles.length = pCfg.max;
    }

    this.screenShakeEnabled = settings.screenShake;
    if (!this.screenShakeEnabled) {
      this.shakeTime = 0;
      this.shakeAmp = 0;
    }
    this.impactFlashEnabled = settings.impactFlash;
    if (!this.impactFlashEnabled) {
      this.flashAlpha = 0;
      this.ultDim = 0;
    }
    this.damageNumbersEnabled = settings.damageNumbers;
    if (!this.damageNumbersEnabled) {
      this.popups = [];
    }
    this.animatedLobbyBg = settings.animatedLobbyBg;
    this.hapticsEnabled = settings.haptics;
    this.showFpsEnabled = settings.showFps;
    this.touchMode = settings.touchMode;
    this.tacticalAimEnabled = settings.tacticalAimEnabled;

    if (dprChanged) {
      this.resize();
    }
  }

  private vibrate(ms: number) {
    if (!this.hapticsEnabled || this.screen !== 'BATTLE') return;
    try {
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        navigator.vibrate(ms);
      }
    } catch {
      // Ignore haptics unsupported
    }
  }

  resize() {
    const baseDpr = Math.min(this.dprCap, window.devicePixelRatio || 1);
    const nextDpr = Math.max(0.85, Math.round(baseDpr * this.adaptiveDprScale * 20) / 20);
    const rect = this.canvas.getBoundingClientRect();
    const layoutW = rect.width > 0 ? rect.width : window.innerWidth;
    const layoutH = rect.height > 0 ? rect.height : window.innerHeight;
    const nextViewW = Math.max(320, Math.round(layoutW));
    const nextViewH = Math.max(240, Math.round(layoutH));
    const nextCanvasW = Math.round(nextViewW * nextDpr);
    const nextCanvasH = Math.round(nextViewH * nextDpr);

    this.dpr = nextDpr;
    this.viewW = nextViewW;
    this.viewH = nextViewH;

    // Only reallocate GPU backing buffer when pixel size actually changes
    if (this.canvas.width !== nextCanvasW || this.canvas.height !== nextCanvasH) {
      this.canvas.width = nextCanvasW;
      this.canvas.height = nextCanvasH;
      this.lobbyBackdropCache = null;
    }
    this.mouseScreen = { x: this.viewW * 0.65, y: this.viewH * 0.5 };
    this.clampCameraToStadium();
  }

  start() {
    this.lastTs = performance.now();
    this.fpsWindowStart = this.lastTs;
    this.fpsFrames = 0;
    const tick = (now: number) => {
      const rawMs = Math.max(1, now - this.lastTs);
      this.lastTs = now;

      // Pause lobby background canvas rendering while a full modal covers it
      if (this.screen === 'LOBBY' && this.uiPaused) {
        this.rafId = requestAnimationFrame(tick);
        return;
      }

      // Allow up to 120ms catch-up via 2 substeps so frame drops NEVER feel like slow motion!
      const totalDt = Math.min(0.12, rawMs * 0.001);
      this.time += totalDt;

      // Adaptive performance guard: throttle VFX density first and keep DPR >= 0.85 to avoid pixel-art warping
      if (rawMs < 220) {
        this.emaFrameMs = this.emaFrameMs * 0.9 + rawMs * 0.1;
        if (this.emaFrameMs > 26) {
          this.slowAccumSec += totalDt;
          this.fastAccumSec = 0;
          if (this.slowAccumSec >= 1.4 && this.adaptiveDprScale > 0.85) {
            this.slowAccumSec = 0;
            this.adaptiveDprScale = Math.max(0.85, this.adaptiveDprScale - 0.12);
            setVfxRuntimeThrottle(this.adaptiveDprScale <= 0.86 ? 0.5 : 0.72);
            this.resize();
          }
        } else if (this.emaFrameMs < 15.5 && this.adaptiveDprScale < 1) {
          this.fastAccumSec += totalDt;
          this.slowAccumSec = 0;
          if (this.fastAccumSec >= 3.5) {
            this.fastAccumSec = 0;
            this.adaptiveDprScale = Math.min(1, this.adaptiveDprScale + 0.12);
            setVfxRuntimeThrottle(this.adaptiveDprScale >= 0.98 ? 1 : 0.78);
            this.resize();
          }
        } else {
          this.slowAccumSec = Math.max(0, this.slowAccumSec - totalDt * 0.5);
          this.fastAccumSec = 0;
        }
      }

      if (this.showFpsEnabled) {
        this.fpsFrames++;
        const elapsed = now - this.fpsWindowStart;
        if (elapsed >= 500) {
          const fps = Math.round((this.fpsFrames * 1000) / elapsed);
          this.callbacks.onFpsUpdate?.(fps);
          for (const fn of this.fpsListeners) fn(fps);
          this.fpsFrames = 0;
          this.fpsWindowStart = now;
        }
      }

      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

      const substeps = totalDt > 0.04 ? 2 : 1;
      const stepDt = totalDt / substeps;

      if (this.screen === 'LOBBY') {
        if (this.animatedLobbyBg) {
          for (let s = 0; s < substeps; s++) {
            this.updateLobbyDemo(stepDt);
          }
          if (this.particles.length > 45) {
            this.particles.length = 45;
          }
        }
        this.renderLobbyScene();
      } else {
        if (this.screen === 'BATTLE') {
          for (let s = 0; s < substeps; s++) {
            if (this.screen !== 'BATTLE') break;
            this.updateBattle(stepDt, false);
          }
        } else if (this.screen === 'END') {
          this.updateEndVfx(totalDt);
        }
        this.renderBattleScene();
        if (now - this.lastHudPush > 100) {
          this.lastHudPush = now;
          this.emitHudSnapshot();
        }
      }

      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  destroy() {
    cancelAnimationFrame(this.rafId);
    this.clearPreloadTimers();
    this.resizeObserver?.disconnect();
    this.resizeObserver = null;
  }

  syncLobbySelection(
    teamDexes: [number, number, number, number],
    p1Shiny: boolean,
    unlockedShinies: number[],
    p2Dex: number,
    customLoadouts: Record<number, number[]>,
    pokemonLevels: Record<number, number>,
    towerBestFloor: number
  ) {
    this.teamDexes = teamDexes;
    this.unlockedShinies = unlockedShinies;
    this.p1Dex = teamDexes[0] || 1;
    this.p1Shiny = p1Shiny;
    this.p2Dex = p2Dex;
    this.customLoadouts = customLoadouts;
    this.pokemonLevels = pokemonLevels;
    this.towerBestFloor = towerBestFloor;
    // Load active centerpiece Pokémon immediately; avoid eager family-wide download bursts on menu clicks
    loadPokemonSprites(this.p1Dex, p1Shiny);
  }

  private getLoadoutForDex(dex: number): number[] {
    return this.customLoadouts[dex] || [0, 1, 2, 3];
  }

  private getFighterStatuses(f: Fighter | undefined): string[] {
    if (!f) return [];
    const list: string[] = [];
    if (f.speedTimer > 0) {
      if (f.speedMult > 1.02) list.push(`VEL+${Math.round((f.speedMult - 1) * 100)}%`);
      else if (f.speedMult < 0.98) list.push('LENTO');
    }
    if (f.atkTimer > 0) {
      if (f.atkMult > 1.02) list.push(`ATQ+${Math.round((f.atkMult - 1) * 100)}%`);
      else if (f.atkMult < 0.98) list.push(`ATQ-${Math.round((1 - f.atkMult) * 100)}%`);
    }
    if (f.defTimer > 0) {
      if (f.defMult > 1.02) list.push(`DEF+${Math.round((f.defMult - 1) * 100)}%`);
      else if (f.defMult < 0.98) list.push(`DEF-${Math.round((1 - f.defMult) * 100)}%`);
    }
    if (f.burnTimer > 0) list.push('QUEMADO');
    if (f.poisonTimer > 0) list.push('VENENO');
    return list;
  }

  private getFighterEffectBadges(f: Fighter | undefined): HudStatusEffect[] {
    if (!f || f.state === 'KO') return [];
    const effects: HudStatusEffect[] = [];

    if (f.megaActive && f.megaTimer > 0) {
      effects.push({
        id: 'mega',
        label: 'MEGA',
        kind: 'buff',
        remainingSec: f.megaTimer,
      });
    }
    if (f.atkTimer > 0) {
      if (f.atkMult > 1.02) {
        effects.push({
          id: 'atk_up',
          label: `ATQ +${Math.round((f.atkMult - 1) * 100)}%`,
          kind: 'buff',
          remainingSec: f.atkTimer,
        });
      } else if (f.atkMult < 0.98) {
        effects.push({
          id: 'atk_down',
          label: `ATQ -${Math.round((1 - f.atkMult) * 100)}%`,
          kind: 'debuff',
          remainingSec: f.atkTimer,
        });
      }
    }
    if (f.defTimer > 0) {
      if (f.defMult > 1.02) {
        effects.push({
          id: 'def_up',
          label: `DEF +${Math.round((f.defMult - 1) * 100)}%`,
          kind: 'buff',
          remainingSec: f.defTimer,
        });
      } else if (f.defMult < 0.98) {
        effects.push({
          id: 'def_down',
          label: `DEF -${Math.round((1 - f.defMult) * 100)}%`,
          kind: 'debuff',
          remainingSec: f.defTimer,
        });
      }
    }
    if (f.speedTimer > 0) {
      if (f.speedMult > 1.02) {
        effects.push({
          id: 'vel_up',
          label: `VEL +${Math.round((f.speedMult - 1) * 100)}%`,
          kind: 'buff',
          remainingSec: f.speedTimer,
        });
      } else if (f.speedMult < 0.98) {
        effects.push({
          id: 'vel_down',
          label: `LENTO -${Math.round((1 - f.speedMult) * 100)}%`,
          kind: 'debuff',
          remainingSec: f.speedTimer,
        });
      }
    }
    if (f.burnTimer > 0) {
      effects.push({
        id: 'burn',
        label: 'QUEMADO',
        kind: 'debuff',
        remainingSec: f.burnTimer,
      });
    }
    if (f.poisonTimer > 0) {
      effects.push({
        id: 'poison',
        label: 'VENENO',
        kind: 'debuff',
        remainingSec: f.poisonTimer,
      });
    }
    if (f.state === 'STUNNED' && f.stateTimer > 0.12) {
      effects.push({
        id: 'stun',
        label: 'ATURDIDO',
        kind: 'debuff',
        remainingSec: f.stateTimer,
      });
    }

    return effects;
  }

  private worldToScreen = (wx: number, wz: number, wy = 0) => {
    const cx = this.viewW * 0.5;
    const cy = this.viewH * 0.51;
    return {
      x: cx + (wx - this.camX) * this.zoom,
      y: cy + ((wz - this.camZ) * 0.86 - wy) * this.zoom,
      scale: this.zoom,
    };
  };

  private buildFighter(
    dex: number,
    level: number,
    isShiny: boolean,
    isPlayer: boolean,
    x: number,
    z: number,
    preloadSprites = true
  ): Fighter {
    const evo = rollBattleEvoChain(dex);
    const pk = POKEDEX_MAP.get(evo.baseDex) || POKEDEX_MAP.get(dex) || POKEDEX_MAP.get(1)!;
    const mega = resolveMegaForFighter(pk.dex, evo.chain);
    if (preloadSprites) {
      loadPokemonSprites(pk.dex, isShiny);
      for (let i = 1; i < evo.chain.length; i++) {
        const evoDex = evo.chain[i];
        this.schedulePreload(() => loadPokemonSprites(evoDex, isShiny), i * 320);
      }
      if (mega.isOfficial && mega.formId) {
        this.schedulePreload(
          () => loadPokemonSprites(mega.displayDex, isShiny, mega.formId, mega.pokeApiId),
          900
        );
      }
    }
    const loadout = isPlayer ? this.getLoadoutForDex(pk.dex) : [0, 1, 2, 3];
    const moves = loadout.map((idx) => pk.movePool[idx] || pk.movePool[0]);

    const maxStages = evo.hasEvolution ? evo.chain.length : 3;
    const profile = getStageStatProfile(1, maxStages, evo.hasEvolution);
    const clampedLv = Math.min(20, Math.max(1, level));
    const maxHp = Math.round(pk.stats.hp * (1 + (clampedLv - 1) * 0.025) * profile.hpMult);

    return {
      dex: pk.dex,
      level: clampedLv,
      pk,
      isShiny,
      isPlayer,
      moves,
      x,
      z,
      y: 0,
      vx: 0,
      vz: 0,
      vy: 0,
      radius: 26,
      dirX: isPlayer ? 1 : -1,
      dirZ: 0.08,
      facing: isPlayer ? 1 : -1,
      hp: maxHp,
      maxHp,
      lagHp: maxHp,
      energy: 35,
      maxEnergy: 100,
      stamina: 100,
      maxStamina: 100,
      state: 'IDLE',
      stateTimer: 0,
      invulnTimer: 0,
      hurtFlash: 0,
      cooldowns: [0, 0, 0, 0],
      queuedMove: null,
      queuedAngle: 0,
      queuedDist: 260,
      aiTimer: 0.35 + Math.random() * 0.4,
      aiVec: { x: 0, z: 0 },
      speedMult: 1,
      speedTimer: 0,
      atkMult: 1,
      atkTimer: 0,
      defMult: 1,
      defTimer: 0,
      burnTimer: 0,
      burnDps: 0,
      poisonTimer: 0,
      poisonDps: 0,
      dotTickAcc: 0,
      baseDex: evo.baseDex,
      evoChain: evo.chain,
      evoStage: 1,
      evoProgress: 0,
      evoThresholds: evo.thresholds,
      battleHpMult: profile.hpMult,
      battlePowerMult: profile.powerMult,
      battleDefMult: profile.defMult,
      battleSpeedMult: profile.speedMult,
      megaCharge: 0,
      megaActive: false,
      megaTimer: 0,
      megaDuration: MEGA_DURATION_SEC,
      megaIsOfficial: mega.isOfficial,
      megaDisplayDex: mega.displayDex,
      megaDisplayPad: mega.displayPad,
      megaFormId: mega.formId,
      megaPokeApiId: mega.pokeApiId,
      megaHasPortrait: mega.hasOfficialPortrait,
      megaName: mega.name,
      megaAtkMult: 1,
      megaDefMult: 1,
      megaSpeedMult: 1,
      megaCdMult: 1,
      megaBuffSummary: mega.buffs.summary,
      dashCooldown: 0,
      dashMaxCooldown: 1.15,
      teamId: isPlayer ? 'ally' : 'enemy',
      aiState: 'APPROACH',
      aiStateTimer: 1.0 + Math.random() * 0.8,
      aiAimAngle: isPlayer ? 0 : Math.PI,
      aiDodgeCheckTimer: 0.55 + Math.random() * 0.45,
      aiPostAttackPause: 0,
    };
  }

  private pickEnemyTrainerTeam(isTower: boolean, floor: number): number[] {
    const exclude = new Set<number>(this.teamDexes);
    const allBase = POKEDEX.filter((p) => isBaseForm(p.dex) && !exclude.has(p.dex));
    const picked: number[] = [];
    const tierRank: Record<string, number> = { common: 0, rare: 1, epic: 2, legendary: 3 };
    const playerTiers = this.teamDexes.map((d) => POKEDEX_MAP.get(d)?.tier || 'common');

    const pickFrom = (pool: typeof allBase) => {
      const candidates = pool.filter((p) => !picked.includes(p.dex));
      if (candidates.length === 0) return null;
      return candidates[Math.floor(Math.random() * candidates.length)].dex;
    };

    const pickNearTier = (targetTier: string) => {
      const exact = pickFrom(allBase.filter((p) => p.tier === targetTier));
      if (exact) return exact;
      const rank = tierRank[targetTier] ?? 0;
      const adjacent = pickFrom(
        allBase.filter((p) => Math.abs((tierRank[p.tier] ?? 0) - rank) <= 1)
      );
      return adjacent || pickFrom(allBase);
    };

    while (picked.length < 4) {
      const slotIdx = picked.length;
      let chosen: number | null = null;
      if (isTower) {
        if (floor >= 5 && slotIdx === 3) {
          chosen = pickFrom(allBase.filter((p) => p.tier === 'legendary' || p.tier === 'epic'));
        } else if (floor >= 3 && slotIdx >= 2) {
          chosen = pickFrom(allBase.filter((p) => p.tier === 'rare' || p.tier === 'epic'));
        } else {
          chosen = pickNearTier(playerTiers[slotIdx] || 'common');
        }
      } else {
        // Random 4 rival Pokémon while mirroring each slot's rarity tier fairly
        chosen = pickNearTier(playerTiers[slotIdx] || 'common');
      }
      if (!chosen) chosen = pickFrom(allBase) || POKEDEX[0].dex;
      picked.push(chosen);
    }
    return picked;
  }

  launchMatch(isRematch = false, starterSlot?: number) {
    this.mpActive = false;
    this.mpRoomCode = '';
    this.mpPeerSquad = [];
    this.bossEnragedTriggered = false;

    sfx.unlock();
    sfx.uiClick();
    sfx.playBattleMusic();

    const mode = GAME_MODES[this.modeIdx] || GAME_MODES[0];
    const isTower = mode.id === 'tower';
    const isContinuingTower = isTower && isRematch && Boolean(this.endResult?.playerWon);

    if (starterSlot !== undefined) {
      this.activeTeamSlot = Math.max(0, Math.min(3, starterSlot));
    } else if (!isContinuingTower) {
      this.activeTeamSlot = 0;
    }

    if (isTower && !isContinuingTower) {
      this.towerFloor = 1;
    }

    this.clearPreloadTimers();
    const enemyTeamDexes = this.pickEnemyTrainerTeam(isTower, this.towerFloor);
    this.towerRivalDex = enemyTeamDexes[0];

    this.setScreen('BATTLE');
    this.endResult = null;
    this.timer = 240; // 4 minutes for 4v4 Trainer vs Trainer battles
    this.timerAcc = 0;
    this.hitstop = 0;
    this.shakeTime = 0;
    this.shakeAmp = 0;
    this.flashAlpha = 0.2;
    this.aimingSlot = null;
    this.switchCooldown = 0;

    this.obstacles = buildCalibratedObstacles();
    this.grassPatches = buildCalibratedGrassPatches();
    this.arenaItems = [];
    this.itemSpawnTimer = 10 + Math.random() * 4;
    this.projectiles = [];
    this.effects = [];
    this.particles = [];
    this.rings = [];
    this.afterimages = [];
    this.popups = [];
    this.ultDim = 0;
    this.delayedBursts = [];

    const activeTeamSource = this.teamDexes;
    const teamLevels = activeTeamSource.map((d) => Math.min(20, Math.max(1, this.pokemonLevels[d] || 1)));
    const avgTeamLv = Math.round(teamLevels.reduce((s, lv) => s + lv, 0) / Math.max(1, teamLevels.length));

    const p1Pos = resolveCircleVsObstacles(-1260, 0, 26, this.obstacles);
    const p2Pos = resolveCircleVsObstacles(1260, 0, 26, this.obstacles);

    if (isContinuingTower && this.p1Squad.length === 4) {
      this.p1Squad.forEach((member) => {
        if (member.megaActive) this.deactivateMegaEvolution(member, true);
        member.megaCharge = 0;
        if (member.state === 'KO' || member.hp <= 0) {
          if (this.towerFloor % 2 === 0) {
            member.state = 'IDLE';
            member.hp = Math.round(member.maxHp * 0.35);
          }
        } else {
          member.hp = Math.min(member.maxHp, Math.round(member.hp + member.maxHp * 0.4));
        }
        member.lagHp = member.hp;
        member.cooldowns = [0, 0, 0, 0];
        member.dashCooldown = 0;
        member.stamina = member.maxStamina;
        member.energy = Math.max(35, member.energy);
        member.state = member.hp > 0 ? 'IDLE' : 'KO';
        member.stateTimer = 0;
        member.invulnTimer = 0;
        member.speedMult = 1;
        member.speedTimer = 0;
        member.atkMult = 1;
        member.atkTimer = 0;
        member.defMult = 1;
        member.defTimer = 0;
        member.burnTimer = 0;
        member.poisonTimer = 0;
        member.x = p1Pos.x;
        member.z = p1Pos.z;
        member.y = 0;
        member.vx = 0;
        member.vz = 0;
        member.vy = 0;
        member.dirX = 1;
        member.dirZ = 0.08;
        member.facing = 1;
      });
      if (this.p1Squad[this.activeTeamSlot]?.state === 'KO') {
        const aliveIdx = this.p1Squad.findIndex((m) => m.state !== 'KO' && m.hp > 0);
        this.activeTeamSlot = aliveIdx !== -1 ? aliveIdx : 0;
      }
    } else {
      this.p1Squad = activeTeamSource.map((dex, idx) => {
        const lv = teamLevels[idx];
        const shiny = idx === 0 ? this.p1Shiny : this.unlockedShinies.includes(dex);
        const isStarter = idx === this.activeTeamSlot;
        const f = this.buildFighter(dex, lv, shiny, true, p1Pos.x, p1Pos.z, isStarter);
        f.teamId = 'ally';
        if (!isStarter) {
          this.schedulePreload(() => this.preloadFamilySprites(dex, shiny), (idx + 1) * 550);
        }
        return f;
      });
    }

    const levelOffset =
      this.aiLevel === 'normal' ? -1 : this.aiLevel === 'veteran' ? 0 : 1;

    this.p2Squad = enemyTeamDexes.map((rDex, rIdx) => {
      const isLead = rIdx === 0;
      const enemyShiny = isTower && this.towerFloor >= 5 && rIdx === 3;
      const matchedBaseLv = teamLevels[rIdx] ?? avgTeamLv;
      const slotLevel = isTower
        ? Math.min(20, Math.max(1, matchedBaseLv + Math.floor((this.towerFloor - 1) * 0.35)))
        : Math.min(20, Math.max(1, matchedBaseLv + levelOffset));
      const f = this.buildFighter(rDex, slotLevel, enemyShiny, false, p2Pos.x, p2Pos.z, isLead);
      if (!isLead) {
        this.schedulePreload(() => this.preloadFamilySprites(rDex, enemyShiny), (rIdx + 2) * 650);
      }
      f.teamId = 'enemy';
      if (isTower && this.towerFloor > 1) {
        const towerHpScale = 1 + (this.towerFloor - 1) * 0.035;
        f.maxHp = Math.round(f.maxHp * towerHpScale);
        f.hp = f.maxHp;
        f.lagHp = f.maxHp;
        f.battlePowerMult *= 1 + (this.towerFloor - 1) * 0.02;
        f.battleSpeedMult *= Math.min(1.12, 1 + (this.towerFloor - 1) * 0.008);
      }
      return f;
    });
    this.activeEnemySlot = 0;

    const activeP1 = this.p1Squad[this.activeTeamSlot] || this.p1Squad[0];
    const activeP2 = this.p2Squad[0];
    this.fighters = [activeP1, activeP2];

    this.camX = activeP1.x * 0.5;
    this.camZ = activeP1.z * 0.5;
    this.clampCameraToStadium();
    this.emitHudSnapshot();

    if (isTower) {
      this.addPopup(activeP1.x, activeP1.z, 82, `TORRE 4v4 · PISO ${this.towerFloor}`, '#facc15', 14);
    } else {
      this.addPopup(activeP1.x, activeP1.z, 82, '¡COMBATE 4v4! ENTRENADOR VS ENTRENADOR', '#fb7185', 14);
    }
  }

  launchMultiplayerMatch(payload: MultiplayerMatchStartPayload) {
    sfx.unlock();
    sfx.uiClick();
    sfx.playBattleMusic();

    this.mpActive = true;
    this.mpMode = payload.matchMode;
    this.mpRoomCode = payload.roomCode;
    this.mpYourSlot = payload.yourSlot;
    this.mpIsHost = payload.yourSlot === 0;
    this.mpSyncAcc = 0;
    this.mpBossSyncAcc = 0;
    this.bossEnragedTriggered = false;

    this.clearPreloadTimers();
    this.setScreen('BATTLE');
    this.endResult = null;
    this.timer = 180;
    this.timerAcc = 0;
    this.hitstop = 0;
    this.shakeTime = 0;
    this.shakeAmp = 0;
    this.flashAlpha = 0.2;
    this.aimingSlot = null;
    this.switchCooldown = 0;
    this.activeTeamSlot = 0;
    this.mpPeerActiveSlot = 0;

    this.obstacles = buildCalibratedObstacles();
    this.grassPatches = buildCalibratedGrassPatches();
    this.arenaItems = [];
    this.itemSpawnTimer = 10;
    this.projectiles = [];
    this.effects = [];
    this.particles = [];
    this.rings = [];
    this.afterimages = [];
    this.popups = [];
    this.ultDim = 0;
    this.delayedBursts = [];

    const meInfo = payload.players.find((p) => p.slot === payload.yourSlot) || payload.players[0];
    const peerInfo = payload.players.find((p) => p.slot !== payload.yourSlot) || payload.players[1] || payload.players[0];

    const mySpawn =
      payload.matchMode === 'coop'
        ? payload.yourSlot === 0
          ? { x: -1260, z: -240 }
          : { x: -1260, z: 240 }
        : payload.yourSlot === 0
        ? { x: -1260, z: 0 }
        : { x: 1260, z: 0 };

    const peerSpawn =
      payload.matchMode === 'coop'
        ? payload.yourSlot === 0
          ? { x: -1260, z: 240 }
          : { x: -1260, z: -240 }
        : payload.yourSlot === 0
        ? { x: 1260, z: 0 }
        : { x: -1260, z: 0 };

    const myPos = resolveCircleVsObstacles(mySpawn.x, mySpawn.z, 26, this.obstacles);
    const peerPos = resolveCircleVsObstacles(peerSpawn.x, peerSpawn.z, 26, this.obstacles);

    this.p1Squad = meInfo.teamDexes.map((dex, idx) => {
      const shiny = Boolean(meInfo.teamShinies[idx]);
      const f = this.buildFighter(dex, meInfo.teamLevels[idx] || 1, shiny, true, myPos.x, myPos.z, idx === 0);
      if (idx > 0) this.schedulePreload(() => this.preloadFamilySprites(dex, shiny), idx * 550);
      f.teamId = 'ally';
      f.dirX = myPos.x < 0 ? 1 : -1;
      f.facing = f.dirX >= 0 ? 1 : -1;
      return f;
    });

    this.mpPeerSquad = peerInfo.teamDexes.map((dex, idx) => {
      const shiny = Boolean(peerInfo.teamShinies[idx]);
      const f = this.buildFighter(dex, peerInfo.teamLevels[idx] || 1, shiny, false, peerPos.x, peerPos.z, idx === 0);
      if (idx > 0) this.schedulePreload(() => this.preloadFamilySprites(dex, shiny), (idx + 2) * 550);
      f.isRemotePlayer = true;
      f.remotePlayerId = peerInfo.id;
      f.remoteName = peerInfo.name;
      f.teamId = payload.matchMode === 'coop' ? 'ally' : 'enemy';
      f.dirX = peerPos.x < 0 ? 1 : -1;
      f.facing = f.dirX >= 0 ? 1 : -1;
      return f;
    });

    const myActive = this.p1Squad[0];
    const peerActive = this.mpPeerSquad[0];

    if (payload.matchMode === 'coop') {
      const avgLv = Math.round(
        (meInfo.teamLevels[0] + peerInfo.teamLevels[0]) * 0.5
      );
      const bossDexes = payload.coopEnemyDexes && payload.coopEnemyDexes.length > 0
        ? payload.coopEnemyDexes
        : [150, 384];
      const coopEnemies = bossDexes.map((bDex, bIdx) => {
        this.preloadFamilySprites(bDex, bIdx === 0);
        const sp = bIdx === 0 ? { x: 1120, z: -240 } : { x: 1120, z: 240 };
        const pos = resolveCircleVsObstacles(sp.x, sp.z, 34, this.obstacles);
        const ef = this.buildFighter(bDex, Math.min(20, avgLv + 2), bIdx === 0, false, pos.x, pos.z);
        ef.isBoss = true;
        ef.visualScale = 1.42;
        ef.radius = 34;
        ef.maxHp = Math.round(ef.maxHp * 2.45);
        ef.hp = ef.maxHp;
        ef.lagHp = ef.maxHp;
        ef.teamId = 'enemy';
        return ef;
      });
      this.fighters = [myActive, peerActive, ...coopEnemies];
    } else {
      this.fighters = [myActive, peerActive];
    }

    this.camX = myActive.x * 0.5;
    this.camZ = myActive.z * 0.5;
    this.clampCameraToStadium();
    this.emitHudSnapshot();
    this.addPopup(
      myActive.x,
      myActive.z,
      82,
      payload.matchMode === 'coop'
        ? `¡CO-OP CON ${peerInfo.name.toUpperCase()}!`
        : `¡PVP VS ${peerInfo.name.toUpperCase()}!`,
      payload.matchMode === 'coop' ? '#34d399' : '#38bdf8',
      15
    );
  }

  receiveMultiplayerPacket(type: string, _fromSlot: 0 | 1, data: Record<string, unknown>) {
    if (!this.mpActive || this.screen !== 'BATTLE') return;
    const peer = this.fighters[1];

    if (type === 'battle:state' && peer && peer.isRemotePlayer) {
      if (typeof data.x === 'number') peer.x = data.x;
      if (typeof data.z === 'number') peer.z = data.z;
      if (typeof data.y === 'number') peer.y = data.y;
      if (typeof data.vx === 'number') peer.vx = data.vx;
      if (typeof data.vz === 'number') peer.vz = data.vz;
      if (typeof data.dirX === 'number') peer.dirX = data.dirX;
      if (typeof data.dirZ === 'number') peer.dirZ = data.dirZ;
      if (typeof data.facing === 'number') peer.facing = data.facing;
      if (typeof data.hp === 'number') peer.hp = Math.max(0, Math.min(peer.maxHp, data.hp));
      if (typeof data.maxHp === 'number' && data.maxHp > 0) peer.maxHp = data.maxHp;
      if (typeof data.energy === 'number') peer.energy = data.energy;
      if (typeof data.state === 'string') peer.state = data.state as Fighter['state'];
      if (typeof data.dex === 'number' && data.dex !== peer.dex && POKEDEX_MAP.has(data.dex)) {
        peer.dex = data.dex;
        peer.pk = POKEDEX_MAP.get(data.dex)!;
        loadPokemonSprites(peer.dex, peer.isShiny);
      }
      if (typeof data.evoStage === 'number') peer.evoStage = data.evoStage;
      return;
    }

    if (type === 'battle:action' && peer && peer.isRemotePlayer) {
      const kind = typeof data.kind === 'string' ? data.kind : '';
      if (kind === 'move') {
        const slotIdx = typeof data.slotIdx === 'number' ? data.slotIdx : 0;
        const angle = typeof data.angle === 'number' ? data.angle : 0;
        const dist = typeof data.dist === 'number' ? data.dist : 260;
        if (typeof data.x === 'number') peer.x = data.x;
        if (typeof data.z === 'number') peer.z = data.z;
        peer.cooldowns[slotIdx] = 0;
        peer.energy = Math.max(peer.energy, peer.moves[slotIdx]?.eCost || 0);
        this.startMove(peer, slotIdx, angle, dist, true);
      } else if (kind === 'dash') {
        const dx = typeof data.dx === 'number' ? data.dx : peer.facing;
        const dz = typeof data.dz === 'number' ? data.dz : 0;
        if (typeof data.x === 'number') peer.x = data.x;
        if (typeof data.z === 'number') peer.z = data.z;
        peer.dirX = dx;
        peer.dirZ = dz;
        peer.stamina = Math.max(40, peer.stamina);
        peer.dashCooldown = 0;
        this.startDash(peer, true);
      } else if (kind === 'switch') {
        const slotIdx = typeof data.slotIdx === 'number' ? data.slotIdx : 0;
        const nextPeer = this.mpPeerSquad[slotIdx];
        if (nextPeer) {
          if (peer.megaActive) this.deactivateMegaEvolution(peer, true);
          nextPeer.x = peer.x;
          nextPeer.z = peer.z;
          nextPeer.dirX = peer.dirX;
          nextPeer.dirZ = peer.dirZ;
          nextPeer.facing = peer.facing;
          nextPeer.state = 'IDLE';
          this.mpPeerActiveSlot = slotIdx;
          this.fighters[1] = nextPeer;
          this.addPopup(nextPeer.x, nextPeer.z, 72, `¡${nextPeer.pk.name}!`, '#38bdf8', 12);
          typeBurst(this, nextPeer.pk.types[0], nextPeer.x, nextPeer.z, 18, 16, 200);
        }
      } else if (kind === 'mega') {
        peer.megaCharge = 100;
        this.activateMegaEvolution(peer, true);
      }
      return;
    }

    if (type === 'battle:boss_sync' && this.mpMode === 'coop' && !this.mpIsHost) {
      const list = Array.isArray(data.enemies) ? (data.enemies as Array<Record<string, unknown>>) : [];
      list.forEach((em, idx) => {
        const target = this.fighters[2 + idx];
        if (!target) return;
        if (typeof em.x === 'number') target.x = em.x;
        if (typeof em.z === 'number') target.z = em.z;
        if (typeof em.hp === 'number') target.hp = em.hp;
        if (typeof em.dirX === 'number') target.dirX = em.dirX;
        if (typeof em.dirZ === 'number') target.dirZ = em.dirZ;
        if (typeof em.state === 'string') target.state = em.state as Fighter['state'];
      });
      if (typeof data.bossMoveIdx === 'number' && typeof data.bossEnemyIdx === 'number') {
        const boss = this.fighters[2 + data.bossEnemyIdx];
        if (boss && boss.state !== 'KO') {
          boss.cooldowns[data.bossMoveIdx] = 0;
          boss.energy = 100;
          this.startMove(
            boss,
            data.bossMoveIdx,
            typeof data.bossAngle === 'number' ? data.bossAngle : Math.PI,
            typeof data.bossDist === 'number' ? data.bossDist : 300,
            true
          );
        }
      }
      return;
    }

    if (type === 'battle:damage') {
      const targetKind = typeof data.targetKind === 'string' ? data.targetKind : '';
      const dmg = typeof data.dmg === 'number' ? Math.max(0, Math.min(4000, Math.round(data.dmg))) : 0;
      const fxType = (typeof data.fxType === 'string' ? data.fxType : 'normal') as TypeKey;
      if (targetKind === 'enemy' && this.mpMode === 'coop' && typeof data.enemyIdx === 'number') {
        const enemy = this.fighters[2 + data.enemyIdx];
        if (enemy && enemy.state !== 'KO' && dmg > 0) {
          enemy.hp = Math.max(0, enemy.hp - dmg);
          enemy.hurtFlash = 0.2;
          impactFX(this, fxType, enemy.x, enemy.z, false);
          this.addPopup(enemy.x, enemy.z, 52, `-${dmg}`, '#fef08a', 11);
          if (enemy.hp <= 0) {
            this.handleFighterKO(peer, enemy, fxType);
          }
        }
      }
      return;
    }

    if (type === 'battle:obstacle') {
      const obsId = typeof data.obsId === 'string' ? data.obsId : '';
      const obs = this.obstacles.find((o) => o.id === obsId);
      if (obs && obs.destructible) {
        obs.hp = Math.max(0, obs.hp - (typeof data.dmg === 'number' ? data.dmg : 40));
        if (obs.hp <= 0) {
          const idx = this.obstacles.indexOf(obs);
          if (idx !== -1) this.obstacles.splice(idx, 1);
          obstacleBreakFX(this, obs.x, obs.z, obs.kind);
        }
      }
    }
  }

  concludeMultiplayerFromServer(playerWon: boolean) {
    if (!this.mpActive || this.screen === 'END') return;
    this.concludeBattle(playerWon, true);
  }

  switchTeamMember(slotIdx: number, forced = false): boolean {
    if (this.screen !== 'BATTLE') return false;
    if (slotIdx < 0 || slotIdx >= this.p1Squad.length) return false;
    if (!forced && (slotIdx === this.activeTeamSlot || this.switchCooldown > 0)) return false;

    const current = this.fighters[0];
    const next = this.p1Squad[slotIdx];
    if (!next || next.state === 'KO' || next.hp <= 0) return false;

    if (current) {
      if (current.megaActive) this.deactivateMegaEvolution(current, true);
      current.queuedMove = null;
      current.speedMult = 1;
      current.speedTimer = 0;
      current.atkMult = 1;
      current.atkTimer = 0;
      current.defMult = 1;
      current.defTimer = 0;
      current.burnTimer = 0;
      current.poisonTimer = 0;
      current.vx = 0;
      current.vz = 0;
      if (current.state !== 'KO') current.state = 'IDLE';

      next.x = current.x;
      next.z = current.z;
      next.dirX = current.dirX;
      next.dirZ = current.dirZ;
      next.facing = current.facing;
    }

    next.y = 14;
    next.vy = 0;
    next.vx = 0;
    next.vz = 0;
    next.state = 'IDLE';
    next.stateTimer = 0;
    next.invulnTimer = forced ? 1.15 : 0.75;
    next.hurtFlash = 0;

    this.aimingSlot = null;
    this.activeTeamSlot = slotIdx;
    this.fighters[0] = next;
    if (forced) {
      this.syncIncomingFighterCatchUp(next, this.fighters[1]);
    } else {
      this.switchCooldown = this.mpActive ? 4.0 : MANUAL_SWITCH_COOLDOWN_SEC;
    }

    if (this.mpActive) {
      mpClient.sendBattlePacket('battle:action', { kind: 'switch', slotIdx });
    }

    sfx.coinPurchase();
    this.rings.push({
      x: next.x,
      z: next.z,
      y: 12,
      r0: 12,
      r1: 94,
      life: 0.42,
      max: 0.42,
      color: '#38bdf8',
      w: 5,
    });
    typeBurst(this, next.pk.types[0], next.x, next.z, 22, 18, 220);
    this.addPopup(next.x, next.z, 74, `¡Adelante, ${next.pk.name}!`, '#38bdf8', 13);
    this.emitHudSnapshot();
    return true;
  }

  triggerPlayerMega(): boolean {
    if (this.screen !== 'BATTLE') return false;
    return this.activateMegaEvolution(this.fighters[0], false);
  }

  activateMegaEvolution(f: Fighter | undefined, fromRemote = false): boolean {
    if (!f || f.state === 'KO' || f.megaActive) return false;
    if (!fromRemote && f.megaCharge < 100) return false;

    const mega = resolveMegaForFighter(f.dex, f.evoChain);
    f.megaActive = true;
    f.megaTimer = MEGA_DURATION_SEC;
    f.megaDuration = MEGA_DURATION_SEC;
    f.megaCharge = 100;
    f.megaIsOfficial = mega.isOfficial;
    f.megaDisplayDex = mega.displayDex;
    f.megaDisplayPad = mega.displayPad;
    f.megaFormId = mega.formId;
    f.megaPokeApiId = mega.pokeApiId;
    f.megaHasPortrait = mega.hasOfficialPortrait;
    f.megaName = mega.name;
    f.megaAtkMult = mega.buffs.atkMult;
    f.megaDefMult = mega.buffs.defMult;
    f.megaSpeedMult = mega.buffs.speedMult;
    f.megaCdMult = mega.buffs.cdMult;
    f.megaBuffSummary = mega.buffs.summary;
    f.invulnTimer = Math.max(f.invulnTimer, 0.45);

    if (mega.buffs.shieldPct > 0) {
      const heal = Math.round(f.maxHp * mega.buffs.shieldPct);
      f.hp = Math.min(f.maxHp, f.hp + heal);
      f.lagHp = Math.max(f.lagHp, f.hp);
    }

    if (mega.isOfficial && mega.formId) {
      loadPokemonSprites(mega.displayDex, f.isShiny, mega.formId, mega.pokeApiId);
    }

    if (this.mpActive && f.isPlayer && !fromRemote) {
      mpClient.sendBattlePacket('battle:action', { kind: 'mega' });
    }

    this.playBattleSfx(() => sfx.ultimate());
    this.hitstop = this.screen === 'BATTLE' ? 0.08 : 0.02;
    this.flashAlpha = this.screen === 'BATTLE' ? 0.28 : 0.12;
    this.addShake(this.screen === 'BATTLE' ? 7 : 3, 0.25);
    this.rings.push(
      { x: f.x, z: f.z, y: 14, r0: 14, r1: 155, life: 0.55, max: 0.55, color: '#e879f9', w: 6 },
      { x: f.x, z: f.z, y: 14, r0: 10, r1: 120, life: 0.45, max: 0.45, color: '#38bdf8', w: 4 }
    );
    typeBurst(this, f.pk.types[0], f.x, f.z, 30, 22, 260);
    this.addPopup(f.x, f.z, 86, `¡MEGA EVOLUCIÓN! ${mega.name}`, '#f0abfc', 14);
    this.addPopup(f.x, f.z, 64, mega.buffs.summary, '#38bdf8', 10);
    if (this.screen === 'BATTLE') this.emitHudSnapshot();
    return true;
  }

  private deactivateMegaEvolution(f: Fighter, silent = false) {
    f.megaActive = false;
    f.megaTimer = 0;
    f.megaCharge = 0;
    f.megaAtkMult = 1;
    f.megaDefMult = 1;
    f.megaSpeedMult = 1;
    f.megaCdMult = 1;
    if (!silent) {
      this.rings.push({
        x: f.x,
        z: f.z,
        y: 12,
        r0: 64,
        r1: 16,
        life: 0.35,
        max: 0.35,
        color: '#c084fc',
        w: 4,
      });
      this.addPopup(f.x, f.z, 72, 'Mega Evolución finalizada', '#cbd5e1', 11);
    }
  }

  advanceCupRound() {
    this.cupRound += 1;
    this.launchMatch(true);
  }

  advanceTowerFloor() {
    this.towerFloor += 1;
    this.launchMatch(true);
  }

  returnToLobby() {
    if (this.mpActive) {
      this.mpActive = false;
      this.mpRoomCode = '';
    }
    sfx.uiClick();
    sfx.playMenuMusic();
    this.clearPreloadTimers();
    this.setScreen('LOBBY');
    this.aimingSlot = null;
    this.endResult = null;
    this.startLobbyDemoBattle();
    this.emitHudSnapshot();
  }

  private getEvoHudInfo(f: Fighter | undefined): {
    stage: number;
    maxStage: number;
    pct: number;
    label: string;
  } {
    if (!f) return { stage: 1, maxStage: 1, pct: 0, label: 'Base' };
    const maxStage = f.evoThresholds.length + 1;
    const hasEvo = f.evoChain.length > 1;
    let pct = 100;
    if (f.evoStage < maxStage) {
      const prevT = f.evoStage > 1 ? f.evoThresholds[f.evoStage - 2] : 0;
      const nextT = f.evoThresholds[f.evoStage - 1];
      pct = Math.max(0, Math.min(100, Math.round(((f.evoProgress - prevT) / Math.max(1, nextT - prevT)) * 100)));
    }
    let label = '';
    if (hasEvo) {
      if (f.evoStage < maxStage) {
        const nextDex = f.evoChain[f.evoStage];
        const nextPk = nextDex ? POKEDEX_MAP.get(nextDex) : undefined;
        label = nextPk ? `→ ${nextPk.name}` : `Fase ${f.evoStage}/${maxStage}`;
      } else {
        label = `Forma Final (${maxStage}/${maxStage})`;
      }
    } else {
      label = f.evoStage === 1 ? 'Base → Despertar I' : f.evoStage === 2 ? 'Despertar I → II' : 'Despertar II';
    }
    return { stage: f.evoStage, maxStage, pct, label };
  }

  private emitHudSnapshot() {
    const p1 = this.fighters[0];
    const allyFighter = this.mpActive && this.mpMode === 'coop' ? this.fighters[1] : undefined;
    const rivalsList = this.fighters.filter((f) => f !== p1 && f !== allyFighter);
    const p2 = rivalsList.find((r) => r.state !== 'KO') || rivalsList[0];
    const p1Evo = this.getEvoHudInfo(p1);
    const p2Evo = this.getEvoHudInfo(p2);

    const p1PortraitUrl = p1
      ? p1.megaActive && p1.megaIsOfficial && p1.megaFormId && p1.megaHasPortrait
        ? getMegaPortraitUrl(p1.megaDisplayPad, p1.megaFormId, p1.isShiny)
        : getPortraitUrl(p1.pk.pad, p1.isShiny)
      : undefined;
    const p2PortraitUrl = p2
      ? p2.megaActive && p2.megaIsOfficial && p2.megaFormId && p2.megaHasPortrait
        ? getMegaPortraitUrl(p2.megaDisplayPad, p2.megaFormId, p2.isShiny)
        : getPortraitUrl(p2.pk.pad, p2.isShiny)
      : undefined;

    const snapshot: HudSnapshot = {
      screen: this.screen,
      timer: this.timer,
      modeId: this.mpActive ? (this.mpMode === 'coop' ? 'mp_coop' : 'mp_pvp') : (GAME_MODES[this.modeIdx] || GAME_MODES[0]).id,
      cupRound: this.cupRound,
      towerFloor: this.towerFloor,
      towerBestFloor: Math.max(this.towerBestFloor, this.endResult?.isTower && this.endResult.playerWon ? this.towerFloor : 0),
      p1Name: p1 ? (p1.megaActive ? p1.megaName : p1.pk.name) + (p1.isShiny ? ' ★' : '') : '',
      p1Level: p1 ? p1.level : 1,
      p1Pad: p1 ? p1.pk.pad : '0001',
      p1PortraitUrl,
      p1Shiny: p1 ? p1.isShiny : false,
      p1Hp: p1 ? Math.ceil(p1.hp) : 0,
      p1MaxHp: p1 ? p1.maxHp : 1080,
      p1LagHp: p1 ? p1.lagHp : 1080,
      p1Energy: p1 ? p1.energy : 0,
      p1Stamina: p1 ? p1.stamina : 100,
      p1MegaCharge: p1 ? p1.megaCharge : 0,
      p1MegaActive: p1 ? p1.megaActive : false,
      p1MegaTimer: p1 ? p1.megaTimer : 0,
      p1MegaDuration: p1 ? p1.megaDuration : MEGA_DURATION_SEC,
      p1MegaName: p1 ? p1.megaName : '',
      p1MegaBuffs: p1 ? p1.megaBuffSummary : '',
      p1MegaIsOfficial: p1 ? p1.megaIsOfficial : false,
      p1DashCooldown: p1 ? p1.dashCooldown : 0,
      p1DashMaxCooldown: p1 ? p1.dashMaxCooldown : 1.15,
      p1Cooldowns: p1 ? [...p1.cooldowns] : [0, 0, 0, 0],
      p1Moves: p1 ? p1.moves : [],
      p1Statuses: this.getFighterStatuses(p1),
      p1Effects: this.getFighterEffectBadges(p1),
      p1EvoStage: p1Evo.stage,
      p1EvoMaxStage: p1Evo.maxStage,
      p1EvoPct: p1Evo.pct,
      p1EvoLabel: p1Evo.label,
      p1Team: this.p1Squad.map((m, idx) => ({
        slot: idx,
        dex: m.dex,
        pad: m.pk.pad,
        name: m.pk.name,
        level: m.level,
        isShiny: m.isShiny,
        hp: Math.ceil(m.hp),
        maxHp: m.maxHp,
        active: idx === this.activeTeamSlot,
        fainted: m.state === 'KO' || m.hp <= 0,
      })),
      switchCooldown: this.switchCooldown,
      p2Name: p2
        ? p2.remoteName || (p2.megaActive ? p2.megaName : p2.isBoss ? `JEFE ${p2.pk.name}` : p2.pk.name)
        : '',
      p2Level: p2 ? p2.level : 1,
      p2Pad: p2 ? p2.pk.pad : '0447',
      p2PortraitUrl,
      p2Hp: p2 ? Math.ceil(p2.hp) : 0,
      p2MaxHp: p2 ? p2.maxHp : 1080,
      p2LagHp: p2 ? p2.lagHp : 1080,
      p2Energy: p2 ? p2.energy : 0,
      p2MegaActive: p2 ? p2.megaActive : false,
      p2MegaTimer: p2 ? p2.megaTimer : 0,
      p2Statuses: this.getFighterStatuses(p2),
      p2EvoStage: p2Evo.stage,
      p2EvoMaxStage: p2Evo.maxStage,
      p2EvoPct: p2Evo.pct,
      p2Team: !this.mpActive
        ? this.p2Squad.map((m, idx) => ({
            slot: idx,
            dex: m.dex,
            pad: m.pk.pad,
            name: m.pk.name,
            level: m.level,
            isShiny: m.isShiny,
            hp: Math.ceil(m.hp),
            maxHp: m.maxHp,
            active: idx === this.activeEnemySlot,
            fainted: m.state === 'KO' || m.hp <= 0,
          }))
        : [],
      rivals: rivalsList.map((r, rIdx) => ({
        id: rIdx,
        name: r.remoteName || (r.megaActive ? r.megaName : r.isBoss ? `JEFE ${r.pk.name}` : r.pk.name),
        level: r.level,
        pad: r.pk.pad,
        hp: Math.ceil(r.hp),
        maxHp: r.maxHp,
        ko: r.state === 'KO' || r.hp <= 0,
        accent: r.isBoss ? '#fb923c' : RIVAL_ACCENTS[rIdx % RIVAL_ACCENTS.length],
      })),
      isMultiplayer: this.mpActive,
      mpMode: this.mpActive ? this.mpMode : undefined,
      mpRoomCode: this.mpActive ? this.mpRoomCode : undefined,
      allySummary: allyFighter
        ? {
            id: 99,
            name: `${allyFighter.remoteName || 'Aliado'} · ${allyFighter.pk.name}`,
            level: allyFighter.level,
            pad: allyFighter.pk.pad,
            hp: Math.ceil(allyFighter.hp),
            maxHp: allyFighter.maxHp,
            ko: allyFighter.state === 'KO' || allyFighter.hp <= 0,
            accent: '#34d399',
          }
        : null,
      endResult: this.endResult,
    };

    this.lastHudSnapshot = snapshot;
    this.callbacks.onHudUpdate?.(snapshot);
    for (const fn of this.hudListeners) fn(snapshot);
  }

  private addShake(amp: number, dur: number) {
    if (amp >= 7) this.vibrate(22);
    if (!this.screenShakeEnabled) return;
    this.shakeAmp = Math.max(this.shakeAmp, amp);
    this.shakeTime = Math.max(this.shakeTime, dur);
  }

  private addPopup(wx: number, wz: number, wy: number, text: string, color = '#f8fafc', size = 11) {
    if (!this.damageNumbersEnabled) return;
    if (this.popups.length >= 14) {
      this.popups.shift();
    }
    this.popups.push({ x: wx, z: wz, y: wy, text, color, size, life: 1.0 });
  }

  private syncIncomingFighterCatchUp(incoming: Fighter, opponent: Fighter | undefined) {
    if (!incoming || incoming.state === 'KO') return;
    incoming.energy = Math.max(incoming.energy, 45);
    incoming.stamina = incoming.maxStamina;
    incoming.dashCooldown = 0;
    if (opponent && opponent.state !== 'KO') {
      const targetEvo = opponent.evoProgress * 0.85;
      if (targetEvo > incoming.evoProgress) {
        this.addEvoProgress(incoming, targetEvo - incoming.evoProgress, true);
      }
      const targetMega = Math.min(65, Math.round(opponent.megaCharge * 0.6));
      if (!incoming.megaActive && targetMega > incoming.megaCharge) {
        incoming.megaCharge = targetMega;
      }
    }
  }

  private addEvoProgress(f: Fighter | undefined, amount: number, silent = false) {
    if (!f || f.state === 'KO' || amount <= 0) return;
    const maxStage = f.evoThresholds.length + 1;
    if (f.evoStage >= maxStage) return;

    f.evoProgress += amount;
    let evolved = false;
    const hasEvo = f.evoChain.length > 1;

    while (f.evoStage < maxStage && f.evoProgress >= f.evoThresholds[f.evoStage - 1]) {
      const prevStage = f.evoStage;
      const prevProfile = getStageStatProfile(prevStage, maxStage, hasEvo);
      f.evoStage += 1;
      evolved = true;
      const profile = getStageStatProfile(f.evoStage, maxStage, hasEvo);

      f.battleHpMult *= profile.hpMult / Math.max(0.1, prevProfile.hpMult);
      f.battlePowerMult *= profile.powerMult / Math.max(0.1, prevProfile.powerMult);
      f.battleDefMult *= profile.defMult / Math.max(0.1, prevProfile.defMult);
      f.battleSpeedMult *= profile.speedMult / Math.max(0.1, prevProfile.speedMult);

      const nextMaxHp = Math.max(100, Math.round(f.maxHp * (profile.hpMult / Math.max(0.1, prevProfile.hpMult))));
      const hpRatio = f.hp / Math.max(1, f.maxHp);
      f.maxHp = nextMaxHp;
      f.hp = Math.min(f.maxHp, Math.round(f.maxHp * hpRatio + (silent ? 0 : f.maxHp * 0.14)));
      f.lagHp = Math.max(f.lagHp, f.hp);

      if (hasEvo) {
        const nextDex = f.evoChain[f.evoStage - 1];
        if (nextDex && POKEDEX_MAP.has(nextDex)) {
          f.dex = nextDex;
          f.pk = POKEDEX_MAP.get(nextDex)!;
          loadPokemonSprites(f.dex, f.isShiny);
        }
      }

      if (!silent) {
        this.addPopup(
          f.x,
          f.z,
          76,
          hasEvo ? `¡EVOLUCIÓN! → ${f.pk.name}` : `¡${profile.title.toUpperCase()}!`,
          '#facc15',
          13
        );
      }
    }

    if (evolved && !silent) {
      this.playBattleSfx(() => sfx.ultimate());
      this.rings.push({
        x: f.x,
        z: f.z,
        y: 12,
        r0: 14,
        r1: 112,
        life: 0.5,
        max: 0.5,
        color: hasEvo ? '#facc15' : '#38bdf8',
        w: 5,
      });
      typeBurst(this, f.pk.types[0], f.x, f.z, 24, 18, 220);
      this.addShake(5, 0.2);
    }
  }

  private areOpponents(a: Fighter, b: Fighter): boolean {
    if (a === b) return false;
    if (a.teamId === 'ffa' || b.teamId === 'ffa') return true;
    if (a.teamId && b.teamId) return a.teamId !== b.teamId;
    return a.isPlayer !== b.isPlayer;
  }

  private findNearestAliveOpponent(from: Fighter): Fighter | undefined {
    let best: Fighter | undefined;
    let bestDist = Infinity;
    for (const f of this.fighters) {
      if (f === from || f.state === 'KO' || f.hp <= 0) continue;
      if (!this.areOpponents(from, f)) continue;
      const d = Math.hypot(f.x - from.x, f.z - from.z);
      if (d < bestDist) {
        bestDist = d;
        best = f;
      }
    }
    return best;
  }

  startDash(f: Fighter | undefined, fromRemote = false) {
    if (
      !f ||
      f.state === 'KO' ||
      f.state === 'STUNNED' ||
      f.state === 'DASH' ||
      (!fromRemote && (f.dashCooldown > 0 || f.stamina < 24))
    ) {
      return;
    }
    f.stamina = Math.max(0, f.stamina - 24);
    f.dashCooldown = f.dashMaxCooldown;
    f.state = 'DASH';
    f.stateTimer = 0.19;
    f.invulnTimer = 0.22;
    if (f.isPlayer) this.vibrate(14);
    this.addEvoProgress(f, 5);

    let dx = 0;
    let dz = 0;
    if (f.isPlayer && !fromRemote) {
      if (this.joy.active) {
        dx = this.joy.dx;
        dz = this.joy.dz;
      } else {
        if (this.keysDown['a'] || this.keysDown['arrowleft']) dx -= 1;
        if (this.keysDown['d'] || this.keysDown['arrowright']) dx += 1;
        if (this.keysDown['w'] || this.keysDown['arrowup']) dz -= 1;
        if (this.keysDown['s'] || this.keysDown['arrowdown']) dz += 1;
      }
    } else {
      dx = f.dirX;
      dz = f.dirZ;
    }
    const len = Math.hypot(dx, dz);
    if (len < 0.08) {
      dx = f.facing;
      dz = 0;
    } else {
      dx /= len;
      dz /= len;
    }

    const speciesSpeedFactor = 0.76 + (f.pk.stats.speed / 285) * 0.28;
    const dashBoost = f.speedMult * f.battleSpeedMult * f.megaSpeedMult * speciesSpeedFactor;
    f.vx = dx * 880 * dashBoost;
    f.vz = dz * 730 * dashBoost;
    f.dirX = dx;
    f.dirZ = dz;
    if (Math.abs(dx) > 0.1) f.facing = dx > 0 ? 1 : -1;

    if (this.mpActive && f.isPlayer && !fromRemote) {
      mpClient.sendBattlePacket('battle:action', { kind: 'dash', dx, dz, x: f.x, z: f.z });
    }

    this.playBattleSfx(() => sfx.dash());
    dashFX(this, f, dx, dz);
  }

  updateAimFromMouse() {
    const p1 = this.fighters[0];
    if (!p1) return;
    const origin = this.worldToScreen(p1.x, p1.z, 12);
    const dx = this.mouseScreen.x - origin.x;
    const dy = this.mouseScreen.y - origin.y;
    if (Math.hypot(dx, dy) > 4) {
      this.aimAngle = Math.atan2(dy, dx);
      this.aimDist = Math.hypot(dx, dy) / Math.max(0.5, this.zoom);
    }
  }

  beginAimingSlot(slotIdx: number) {
    const p1 = this.fighters[0];
    if (!p1 || p1.state === 'KO' || p1.state === 'STUNNED' || p1.state === 'STARTUP') return;
    const mv = p1.moves[slotIdx];
    if (!mv || p1.cooldowns[slotIdx] > 0 || p1.energy < mv.eCost) return;

    if (!this.tacticalAimEnabled) {
      const other = this.findNearestAliveOpponent(p1);
      const ang = other ? Math.atan2(other.z - p1.z, other.x - p1.x) : 0;
      this.startMove(p1, slotIdx, ang, 260);
      return;
    }

    this.aimingSlot = slotIdx;
    if (!this.touchMode) {
      this.updateAimFromMouse();
    } else {
      const other = this.findNearestAliveOpponent(p1);
      if (other) this.aimAngle = Math.atan2(other.z - p1.z, other.x - p1.x);
      this.aimDist = Math.min(mv.range || 440, 250);
    }
    sfx.aimLock();
  }

  releaseAimingSlot(slotIdx: number) {
    if (this.aimingSlot !== slotIdx) return;
    const p1 = this.fighters[0];
    const ang = this.aimAngle;
    const dist = this.aimDist;
    this.aimingSlot = null;
    if (p1) this.startMove(p1, slotIdx, ang, dist);
  }

  private applySelfMoveEffects(f: Fighter, mv: MoveDef) {
    const sp = mv.special;
    if (!sp) return;
    if (sp.selfSpeedMult && sp.selfSpeedDur) {
      f.speedMult = sp.selfSpeedMult;
      f.speedTimer = sp.selfSpeedDur;
      this.addPopup(
        f.x,
        f.z,
        60,
        sp.selfSpeedMult > 1 ? `VEL +${Math.round((sp.selfSpeedMult - 1) * 100)}%` : 'LENTO',
        sp.selfSpeedMult > 1 ? '#38bdf8' : '#94a3b8',
        10
      );
    }
    if (sp.selfDefMult && sp.selfDefDur) {
      f.defMult = sp.selfDefMult;
      f.defTimer = sp.selfDefDur;
      this.addPopup(
        f.x,
        f.z,
        44,
        sp.selfDefMult > 1 ? `DEF +${Math.round((sp.selfDefMult - 1) * 100)}%` : `DEF -${Math.round((1 - sp.selfDefMult) * 100)}%`,
        sp.selfDefMult > 1 ? '#4ade80' : '#f87171',
        10
      );
    }
    if (sp.selfAtkMult && sp.selfAtkDur) {
      f.atkMult = sp.selfAtkMult;
      f.atkTimer = sp.selfAtkDur;
      this.addPopup(f.x, f.z, 54, `ATQ +${Math.round((sp.selfAtkMult - 1) * 100)}%`, '#fb923c', 10);
    }
  }

  startMove(f: Fighter, slotIdx: number, aimAngle: number | null = null, aimDist = 260, fromRemote = false) {
    if (!f || f.state === 'KO' || f.state === 'STUNNED' || f.state === 'STARTUP') return;
    const mv = f.moves[slotIdx];
    if (!mv || (!fromRemote && (f.cooldowns[slotIdx] > 0 || f.energy < mv.eCost))) return;

    f.energy = Math.max(0, f.energy - mv.eCost);
    f.cooldowns[slotIdx] = Math.max(0.35, mv.cd * (f.megaActive ? f.megaCdMult : 1));
    f.state = 'STARTUP';
    f.stateTimer = mv.isUlt ? 0.18 : 0.09;
    f.queuedMove = mv;

    let ang = aimAngle;
    if (ang === null) {
      const other = this.findNearestAliveOpponent(f);
      ang = other ? Math.atan2(other.z - f.z, other.x - f.x) : 0;
    }
    f.queuedAngle = ang;
    f.queuedDist = aimDist;
    f.dirX = Math.cos(ang);
    f.dirZ = Math.sin(ang);
    f.facing = f.dirX >= 0 ? 1 : -1;

    if (this.mpActive && f.isPlayer && !fromRemote) {
      mpClient.sendBattlePacket('battle:action', {
        kind: 'move',
        slotIdx,
        angle: ang,
        dist: aimDist,
        x: f.x,
        z: f.z,
      });
    }

    if (mv.isUlt) {
      this.playBattleSfx(() => sfx.ultimate());
      if (this.screen === 'BATTLE') {
        this.hitstop = 0.045;
        this.flashAlpha = 0.25;
        this.addShake(8, 0.25);
      } else {
        this.flashAlpha = 0.1;
        this.addShake(3.5, 0.18);
      }
      this.addPopup(f.x, f.z, 68, mv.name.toUpperCase(), '#f8fafc', 12);
    } else {
      this.playBattleSfx(() => sfx.cast(mv.type));
    }
    castStartFX(this, f, mv);
  }

  private spawnSingleProjectile(
    owner: Fighter,
    mv: MoveDef,
    ang: number,
    powerScale = 1,
    isWave = false,
    radiusOverride?: number
  ) {
    const dx = Math.cos(ang);
    const dz = Math.sin(ang);
    const spd = mv.speed || 680;
    const spawnX = owner.x + dx * 28;
    const spawnZ = owner.z + dz * 22;

    const hitObs = isPointInsideObstacle(spawnX, spawnZ, 12, this.obstacles);
    if (hitObs) {
      this.damageObstacle(hitObs, mv.power * powerScale, spawnX, spawnZ, mv.type, owner);
      return;
    }

    this.projectiles.push({
      owner,
      move: { ...mv, power: mv.power * powerScale },
      type: mv.type,
      x: spawnX,
      z: spawnZ,
      y: isWave ? 10 : 22,
      vx: dx * spd,
      vz: dz * spd * 0.85,
      angle: ang,
      radius: isWave ? (mv.special.waveWidth || 72) : (radiusOverride || 16),
      life: (mv.range || 560) / spd,
      seed: Math.random() * 10,
      isWave,
      hitFighterIds: isWave ? new Set() : undefined,
    });
    muzzleFX(this, owner, mv, ang);
  }

  private spawnMeleeStrike(owner: Fighter, mv: MoveDef, ang: number, powerScale = 1) {
    const dx = Math.cos(ang);
    const dz = Math.sin(ang);
    const reach = mv.range || 145;
    owner.vx += dx * 210 * owner.speedMult;
    owner.vz += dz * 180 * owner.speedMult;
    const slashEf: BattleEffect = {
      owner,
      move: { ...mv, power: mv.power * powerScale },
      type: mv.type,
      x: owner.x + dx * (reach * 0.72),
      z: owner.z + dz * (reach * 0.72),
      angle: ang,
      radius: 64,
      life: 0.28,
      max: 0.28,
      flip: Math.random() < 0.5 ? -1 : 1,
      hitDone: false,
      style: 'slash',
    };
    this.effects.push(slashEf);
    slashFX(this, slashEf);
  }

  private damageObstacle(
    obs: Obstacle,
    rawDamage: number,
    hitX: number,
    hitZ: number,
    atkType: TypeKey,
    attacker?: Fighter
  ) {
    if (!obs.destructible) {
      this.playBattleSfx(() => sfx.obstacleHit());
      obstacleHitSparkFX(this, hitX, hitZ, obs.kind, atkType);
      return;
    }

    const dmg = Math.max(25, Math.round(rawDamage * 1.15));
    obs.hp = Math.max(0, obs.hp - dmg);
    obs.hitFlash = 0.16;
    obs.hitShake = 0.22;

    if (obs.hp > 0) {
      this.playBattleSfx(() => sfx.obstacleHit());
      obstacleHitSparkFX(this, hitX, hitZ, obs.kind, atkType);
      this.addPopup(obs.x, obs.z, 44, `-${dmg}`, '#fde68a', 9);
      return;
    }

    const idx = this.obstacles.indexOf(obs);
    if (idx !== -1) {
      this.obstacles.splice(idx, 1);
    }
    this.playBattleSfx(() => sfx.obstacleBreak());
    obstacleBreakFX(this, obs.x, obs.z, obs.kind);
    this.addShake(this.screen === 'BATTLE' ? 4.8 : 2.2, 0.18);

    if (attacker && attacker.state !== 'KO') {
      const energyGain = 18;
      const hpGain = Math.min(attacker.maxHp - attacker.hp, 45);
      attacker.energy = Math.min(attacker.maxEnergy, attacker.energy + energyGain);
      attacker.hp = Math.min(attacker.maxHp, attacker.hp + hpGain);
      this.addPopup(obs.x, obs.z, 54, hpGain > 0 ? `+18 EN · +${hpGain} PS` : '+18 EN', '#4ade80', 10);
    }
  }

  private resolveMoveExecution(attacker: Fighter, mv: MoveDef, ang: number, dist: number) {
    attacker.state = 'RECOVERY';
    attacker.stateTimer = mv.isUlt ? 0.22 : 0.12;
    this.applySelfMoveEffects(attacker, mv);

    const dx = Math.cos(ang);
    const dz = Math.sin(ang);

    // Distinct Ultimate Styles
    if (mv.isUlt && mv.ultStyle) {
      const style = mv.ultStyle;
      if (style === 'meteor') {
        const targetDist = Math.min(mv.range || 480, Math.max(70, dist));
        const clamped = clampInsideArena(attacker.x + dx * targetDist, attacker.z + dz * targetDist, 36);
        const resolved = resolveCircleVsObstacles(clamped.x, clamped.z, 20, this.obstacles);
        const meteorCount = 4;
        const meteorRad = Math.round((mv.radius || 155) * 0.72);
        for (let m = 0; m < meteorCount; m++) {
          const offsetA = m === 0 ? 0 : (m * Math.PI * 2) / (meteorCount - 1) + Math.random() * 0.5;
          const offsetR = m === 0 ? 0 : 48 + Math.random() * 34;
          const mc = clampInsideArena(
            resolved.x + Math.cos(offsetA) * offsetR,
            resolved.z + Math.sin(offsetA) * offsetR * 0.85,
            30
          );
          const spawnMeteor = () => {
            if (attacker.state === 'KO') return;
            const ef: BattleEffect = {
              owner: attacker,
              move: { ...mv, power: mv.power * 0.34 },
              type: mv.type,
              x: mc.x,
              z: mc.z,
              angle: ang,
              radius: meteorRad,
              life: 0.48,
              max: 0.48,
              seed: Math.random() * 10,
              hitDone: false,
              style: 'meteor',
            };
            this.effects.push(ef);
            meteorSpawnFX(this, ef);
            this.playBattleSfx(() => sfx.cast(mv.type));
          };
          if (m === 0) spawnMeteor();
          else this.delayedBursts.push({ delay: m * 0.17, fn: spawnMeteor });
        }
        return;
      }

      if (style === 'vortex') {
        const targetDist = Math.min(mv.range || 470, Math.max(70, dist));
        const clamped = clampInsideArena(attacker.x + dx * targetDist, attacker.z + dz * targetDist, 36);
        const resolved = resolveCircleVsObstacles(clamped.x, clamped.z, 20, this.obstacles);
        const ef: BattleEffect = {
          owner: attacker,
          move: mv,
          type: mv.type,
          x: resolved.x,
          z: resolved.z,
          angle: ang,
          radius: mv.radius || 160,
          life: 1.5,
          max: 1.5,
          seed: Math.random() * 10,
          hitDone: false,
          hitTicks: 3,
          pullStrength: 235,
          style: 'vortex',
        };
        this.effects.push(ef);
        vortexSpawnFX(this, ef);
        this.addShake(6, 0.3);
        return;
      }

      if (style === 'nova') {
        const targetDist = mv.aimType === 'melee' ? Math.min(90, mv.range || 160) : Math.min(mv.range || 460, Math.max(60, dist));
        const clamped = clampInsideArena(attacker.x + dx * targetDist, attacker.z + dz * targetDist, 36);
        const resolved = resolveCircleVsObstacles(clamped.x, clamped.z, 20, this.obstacles);
        const ef: BattleEffect = {
          owner: attacker,
          move: mv,
          type: mv.type,
          x: resolved.x,
          z: resolved.z,
          angle: ang,
          radius: mv.radius || 175,
          life: 0.78,
          max: 0.78,
          seed: Math.random() * 10,
          hitDone: false,
          style: 'nova',
        };
        this.effects.push(ef);
        novaSpawnFX(this, ef);
        this.addShake(10, 0.35);
        return;
      }

      if (style === 'rush') {
        attacker.invulnTimer = 0.48;
        attacker.state = 'DASH';
        attacker.stateTimer = 0.28;
        attacker.vx = dx * 960;
        attacker.vz = dz * 800;
        attacker.dirX = dx;
        attacker.dirZ = dz;
        attacker.facing = dx >= 0 ? 1 : -1;
        this.playBattleSfx(() => sfx.dash());
        dashFX(this, attacker, dx, dz);
        typeBurst(this, mv.type, attacker.x, attacker.z, 24, 18, 300, ang + Math.PI, 1.4);

        this.delayedBursts.push({
          delay: 0.22,
          fn: () => {
            if (attacker.state === 'KO') return;
            const slamPos = clampInsideArena(attacker.x + dx * 36, attacker.z + dz * 28, 32);
            const resolved = resolveCircleVsObstacles(slamPos.x, slamPos.z, 20, this.obstacles);
            const slamEf: BattleEffect = {
              owner: attacker,
              move: mv,
              type: mv.type,
              x: resolved.x,
              z: resolved.z,
              angle: ang,
              radius: mv.radius || 155,
              life: 0.72,
              max: 0.72,
              seed: Math.random() * 10,
              hitDone: false,
              style: 'nova',
            };
            this.effects.push(slamEf);
            novaSpawnFX(this, slamEf);
            this.playBattleSfx(() => sfx.impact(true));
            this.addShake(this.screen === 'BATTLE' ? 9 : 4, 0.32);
          },
        });
        return;
      }

      if (style === 'tsunami') {
        this.spawnSingleProjectile(attacker, mv, ang, 1, true);
        typeBurst(this, mv.type, attacker.x + dx * 30, attacker.z + dz * 24, 16, 20, 280, ang, 1.8);
        this.addShake(7, 0.28);
        return;
      }

      if (style === 'barrage') {
        const count = mv.count || 6;
        const spreadRad = ((mv.spreadDeg || 68) * Math.PI) / 180;
        const half = spreadRad * 0.5;
        const pScale = (1 / count) * 1.42;
        for (let i = 0; i < count; i++) {
          const t = count === 1 ? 0.5 : i / (count - 1);
          const shotAng = ang - half + t * spreadRad;
          const fireShot = () => {
            if (attacker.state === 'KO') return;
            this.playBattleSfx(() => sfx.cast(mv.type));
            this.spawnSingleProjectile(attacker, mv, shotAng, pScale, false, 21);
          };
          if (i === 0) fireShot();
          else this.delayedBursts.push({ delay: i * 0.055, fn: fireShot });
        }
        return;
      }
    }

    if (mv.aimType === 'wave') {
      this.spawnSingleProjectile(attacker, mv, ang, 1, true);
    } else if (mv.aimType === 'line') {
      const bullets = mv.count || 1;
      const pScale = bullets > 1 ? (1 / bullets) * 1.15 : 1;
      this.spawnSingleProjectile(attacker, mv, ang, pScale, false);
      for (let b = 1; b < bullets; b++) {
        this.delayedBursts.push({
          delay: b * 0.10,
          fn: () => {
            if (attacker.state !== 'KO') {
              this.playBattleSfx(() => sfx.cast(mv.type));
              this.spawnSingleProjectile(attacker, mv, ang, pScale, false);
            }
          },
        });
      }
    } else if (mv.aimType === 'fan') {
      const count = mv.count || 3;
      const spreadRad = ((mv.spreadDeg || 45) * Math.PI) / 180;
      const half = spreadRad * 0.5;
      const pScale = (1 / count) * 1.35;
      for (let i = 0; i < count; i++) {
        const t = count === 1 ? 0.5 : i / (count - 1);
        this.spawnSingleProjectile(attacker, mv, ang - half + t * spreadRad, pScale, false);
      }
    } else if (mv.aimType === 'melee') {
      const hits = mv.hits || 1;
      const pScale = hits > 1 ? (1 / hits) * 1.18 : 1;
      this.spawnMeleeStrike(attacker, mv, ang, pScale);
      for (let h = 1; h < hits; h++) {
        this.delayedBursts.push({
          delay: h * 0.13,
          fn: () => {
            if (attacker.state !== 'KO') {
              this.playBattleSfx(() => sfx.cast(mv.type));
              this.spawnMeleeStrike(attacker, mv, ang, pScale);
            }
          },
        });
      }
    } else if (mv.aimType === 'zone') {
      const targetDist = Math.min(mv.range || 440, Math.max(70, dist));
      const clamped = clampInsideArena(attacker.x + dx * targetDist, attacker.z + dz * targetDist, 32);
      const resolved = resolveCircleVsObstacles(clamped.x, clamped.z, 20, this.obstacles);
      const zoneEf: BattleEffect = {
        owner: attacker,
        move: mv,
        type: mv.type,
        x: resolved.x,
        z: resolved.z,
        angle: ang,
        radius: mv.radius || 115,
        life: 0.6,
        max: 0.6,
        seed: Math.random() * 10,
        hitDone: false,
        style: 'zone',
      };
      this.effects.push(zoneEf);
      zoneSpawnFX(this, zoneEf);
      this.addShake(4, 0.2);
    } else if (mv.aimType === 'beam') {
      const bx = attacker.x + dx * 26;
      const bz = attacker.z + dz * 20;
      const ray = raycastObstacles(bx, bz, ang, mv.range || 660, this.obstacles);
      const beamEf: BattleEffect = {
        owner: attacker,
        move: mv,
        type: mv.type,
        x: bx,
        z: bz,
        angle: ang,
        range: ray.range,
        radius: 50,
        life: 0.55,
        max: 0.55,
        hitDone: false,
        style: 'beam',
      };
      this.effects.push(beamEf);
      beamSpawnFX(this, beamEf);
      this.addShake(9, 0.4);
      if (ray.hitObstacle) {
        const hitX = bx + dx * ray.range;
        const hitZ = bz + dz * ray.range;
        this.damageObstacle(ray.hitObstacle, mv.power, hitX, hitZ, mv.type, attacker);
      }
    }
  }

  private applyDamage(attacker: Fighter, defender: Fighter, mv: MoveDef, hitX: number, hitZ: number) {
    if (!defender || defender.state === 'KO' || defender.invulnTimer > 0) return;
    if (!this.areOpponents(attacker, defender)) return;

    const stab = attacker.pk.types.includes(mv.type) ? 1.2 : 1.0;
    const mult = calcMultiplier(mv.type, defender.pk.types);
    const sp = mv.special || {};
    const isCrit = sp.critChance ? Math.random() < sp.critChance : false;
    const critMult = isCrit ? 1.5 : 1.0;
    const atkLvScale = 1 + (attacker.level - 1) * 0.02;
    const defLvScale = 1 + (defender.level - 1) * 0.015;
    const atkRatio =
      (attacker.pk.stats.power * attacker.atkMult * attacker.battlePowerMult * attacker.megaAtkMult * atkLvScale) /
      Math.max(0.45, defender.pk.stats.defense * defender.defMult * defender.battleDefMult * defender.megaDefMult * defLvScale);

    const dmg = Math.max(12, Math.round(mv.power * atkRatio * stab * mult * critMult));
    this.addEvoProgress(attacker, Math.max(3, dmg * 0.11));

    // In MP Co-op, guest relays damage dealt to host-owned enemies
    if (this.mpActive && this.mpMode === 'coop' && attacker.isPlayer && !defender.isRemotePlayer && !defender.isPlayer) {
      const enemyIdx = this.fighters.indexOf(defender) - 2;
      if (enemyIdx >= 0) {
        mpClient.sendBattlePacket('battle:damage', {
          targetKind: 'enemy',
          enemyIdx,
          dmg,
          fxType: mv.type,
        });
      }
    }

    defender.hp = Math.max(0, defender.hp - dmg);
    defender.hurtFlash = 0.24;
    defender.invulnTimer = 0.10;
    if (defender.isDummy) {
      defender.dummyNoHitTimer = 0;
      defender.dummyTotalDmg = (defender.dummyTotalDmg || 0) + dmg;
    }

    // Raid Boss Enraged Phase at 50% HP
    if (defender.isBoss && !this.bossEnragedTriggered && defender.hp > 0 && defender.hp <= defender.maxHp * 0.5) {
      this.bossEnragedTriggered = true;
      defender.battlePowerMult *= 1.22;
      defender.battleSpeedMult *= 1.18;
      sfx.ultimate();
      this.addShake(9, 0.35);
      this.rings.push({
        x: defender.x,
        z: defender.z,
        y: 16,
        r0: 18,
        r1: 180,
        life: 0.65,
        max: 0.65,
        color: '#f97316',
        w: 7,
      });
      this.addPopup(defender.x, defender.z, 96, '¡FASE FURIOSA DEL JEFE!', '#fb923c', 15);
    }

    if (sp.lifestealPct && attacker.state !== 'KO') {
      const heal = Math.round(dmg * sp.lifestealPct);
      if (heal > 0) {
        attacker.hp = Math.min(attacker.maxHp, attacker.hp + heal);
        this.addPopup(attacker.x, attacker.z, 54, `+${heal} PS`, '#4ade80', 10);
      }
    }

    if (sp.recoilPct && attacker.state !== 'KO') {
      const rec = Math.round(dmg * sp.recoilPct);
      if (rec > 0) {
        attacker.hp = Math.max(1, attacker.hp - rec);
      }
    }

    if (sp.targetSlowMult && sp.targetSlowDur) {
      defender.speedMult = Math.min(defender.speedMult, sp.targetSlowMult);
      defender.speedTimer = Math.max(defender.speedTimer, sp.targetSlowDur);
      this.addPopup(defender.x, defender.z, 66, '¡RALENTIZADO!', '#38bdf8', 10);
    }
    if (sp.targetDefMult && sp.targetDefDur) {
      defender.defMult = Math.min(defender.defMult, sp.targetDefMult);
      defender.defTimer = Math.max(defender.defTimer, sp.targetDefDur);
      this.addPopup(defender.x, defender.z, 66, 'DEF ROTA', '#f472b6', 10);
    }
    if (sp.dotKind === 'burn' && sp.dotDps && sp.dotDur) {
      defender.burnTimer = Math.max(defender.burnTimer, sp.dotDur);
      defender.burnDps = Math.max(defender.burnDps, sp.dotDps);
      this.addPopup(defender.x, defender.z, 64, '¡QUEMADO!', '#fb923c', 10);
    }
    if (sp.dotKind === 'poison' && sp.dotDps && sp.dotDur) {
      defender.poisonTimer = Math.max(defender.poisonTimer, sp.dotDur);
      defender.poisonDps = Math.max(defender.poisonDps, sp.dotDps);
      this.addPopup(defender.x, defender.z, 64, '¡ENVENENADO!', '#d946ef', 10);
    }

    attacker.energy = Math.min(attacker.maxEnergy, attacker.energy + (mv.eGain || 14));
    defender.energy = Math.min(defender.maxEnergy, defender.energy + 9);

    const pushAng = Math.atan2(defender.z - hitZ, defender.x - hitX);
    const kbMult = sp.knockbackMult || 1;
    const pushSpd = (mv.isUlt ? 290 : 155) * kbMult;
    defender.vx = Math.cos(pushAng) * pushSpd;
    defender.vz = Math.sin(pushAng) * pushSpd * 0.8;
    defender.vy = mv.isUlt ? 140 : 70;
    defender.state = 'STUNNED';
    defender.stateTimer = (mv.isUlt ? 0.26 : 0.14) + (sp.stunExtra || 0);

    impactFX(this, mv.type, defender.x, defender.z, mv.isUlt || mult >= 2 || isCrit);

    const shakeScale = this.screen === 'BATTLE' ? 1 : 0.35;
    if (isCrit) {
      this.playBattleSfx(() => sfx.impact(true));
      this.addShake(6.5 * shakeScale, 0.18);
      this.addPopup(defender.x, defender.z, 56, `-${dmg} ¡CRÍTICO!`, '#fbbf24', 12);
    } else if (mult >= 2) {
      this.playBattleSfx(() => sfx.impact(true));
      this.addShake(6.5 * shakeScale, 0.18);
      this.addPopup(defender.x, defender.z, 56, `-${dmg} ¡EFICAZ!`, '#facc15', 11);
    } else if (mult < 1) {
      this.playBattleSfx(() => sfx.impact(false));
      this.addPopup(defender.x, defender.z, 50, `-${dmg}`, '#cbd5e1', 10);
    } else {
      this.playBattleSfx(() => sfx.impact(mv.isUlt));
      this.addShake((mv.isUlt ? 7.5 : 3) * shakeScale, 0.14);
      this.addPopup(defender.x, defender.z, 50, `-${dmg}`, '#ffffff', 11);
    }

    if (defender.hp <= 0) {
      this.handleFighterKO(attacker, defender, mv.type);
    }
  }

  private handleFighterKO(attacker: Fighter | undefined, defender: Fighter, fxType: TypeKey) {
    if (defender.isDummy) {
      defender.hp = defender.maxHp;
      defender.lagHp = defender.maxHp;
      defender.state = 'IDLE';
      defender.stateTimer = 0;
      defender.burnTimer = 0;
      defender.poisonTimer = 0;
      defender.speedMult = 1;
      defender.defMult = 1;
      defender.dummyTotalDmg = 0;
      defender.dummyNoHitTimer = 0;
      koFX(this, defender, fxType);
      this.addPopup(defender.x, defender.z, 72, '¡Maniquí reiniciado!', '#34d399', 12);
      return;
    }
    if (defender.state === 'KO') return;
    if (defender.megaActive) this.deactivateMegaEvolution(defender, true);
    defender.state = 'KO';
    defender.hp = 0;

    if (this.screen === 'LOBBY') {
      koFX(this, defender, fxType);
      this.addShake(4.5, 0.24);
      this.addPopup(defender.x, defender.z, 74, '¡KO!', '#facc15', 14);
      this.lobbyDemoRespawnTimer = 1.9;
      return;
    }

    this.hitstop = 0.10;
    koFX(this, defender, fxType);
    this.addShake(10, 0.35);

    if (defender.isPlayer) {
      const nextAlive = this.p1Squad.findIndex((m) => m !== defender && m.state !== 'KO' && m.hp > 0);
      if (nextAlive !== -1) {
        this.switchTeamMember(nextAlive, true);
        return;
      }
      if (this.mpActive) {
        if (this.mpMode === 'pvp') {
          const winnerSlot: 0 | 1 = this.mpYourSlot === 0 ? 1 : 0;
          mpClient.sendBattleFinish(winnerSlot, false);
          this.concludeBattle(false, true);
        } else {
          const ally = this.fighters[1];
          if (!ally || ally.state === 'KO' || ally.hp <= 0) {
            mpClient.sendBattleFinish(null, false);
            this.concludeBattle(false, true);
          } else {
            this.addPopup(defender.x, defender.z, 76, '¡Equipo caído! Esperando aliado...', '#f87171', 12);
          }
        }
        return;
      }
      this.concludeBattle(false);
      return;
    }

    if (this.mpActive && defender.isRemotePlayer) {
      if (this.mpMode === 'pvp') {
        const nextPeerAlive = this.mpPeerSquad.findIndex((m) => m !== defender && m.state !== 'KO' && m.hp > 0);
        if (nextPeerAlive === -1) {
          mpClient.sendBattleFinish(this.mpYourSlot, false);
          this.concludeBattle(true, true);
        }
      }
      return;
    }

    // 4v4 Trainer vs Trainer / Torre Batalla 4v4: send out next enemy Pokémon if any remain!
    if (!this.mpActive && this.p2Squad.length > 1) {
      const nextEnemyIdx = this.p2Squad.findIndex((m) => m !== defender && m.state !== 'KO' && m.hp > 0);
      if (nextEnemyIdx !== -1) {
        const nextEnemy = this.p2Squad[nextEnemyIdx];
        const spawn = resolveCircleVsObstacles(defender.x, defender.z, 26, this.obstacles);
        nextEnemy.x = spawn.x;
        nextEnemy.z = spawn.z;
        nextEnemy.y = 14;
        nextEnemy.vx = 0;
        nextEnemy.vz = 0;
        nextEnemy.vy = 0;
        nextEnemy.dirX = defender.dirX;
        nextEnemy.dirZ = defender.dirZ;
        nextEnemy.facing = defender.facing;
        nextEnemy.state = 'IDLE';
        nextEnemy.stateTimer = 0;
        nextEnemy.invulnTimer = 1.1;
        this.activeEnemySlot = nextEnemyIdx;
        this.fighters[1] = nextEnemy;
        this.syncIncomingFighterCatchUp(nextEnemy, this.fighters[0]);

        const remainingCount = this.p2Squad.filter((m) => m.state !== 'KO' && m.hp > 0).length;
        sfx.coinPurchase();
        this.rings.push({
          x: nextEnemy.x,
          z: nextEnemy.z,
          y: 12,
          r0: 12,
          r1: 98,
          life: 0.45,
          max: 0.45,
          color: '#fb7185',
          w: 5,
        });
        typeBurst(this, nextEnemy.pk.types[0], nextEnemy.x, nextEnemy.z, 22, 18, 220);
        this.addPopup(
          nextEnemy.x,
          nextEnemy.z,
          76,
          `¡Rival saca a ${nextEnemy.pk.name}! (${remainingCount}/4)`,
          '#fb7185',
          13
        );
        this.emitHudSnapshot();
        return;
      }
      this.concludeBattle(true);
      return;
    }

    const aliveEnemies = this.fighters
      .filter((f) => f.teamId === 'enemy')
      .filter((f) => f.state !== 'KO' && f.hp > 0).length;

    if (aliveEnemies === 0) {
      if (this.mpActive && this.mpMode === 'coop') {
        mpClient.sendBattleFinish(null, true);
        this.concludeBattle(true, true);
      } else {
        this.concludeBattle(true);
      }
    } else {
      if (attacker && attacker.state !== 'KO') {
        const heal = Math.round(attacker.maxHp * 0.15);
        attacker.hp = Math.min(attacker.maxHp, attacker.hp + heal);
        attacker.energy = Math.min(attacker.maxEnergy, attacker.energy + 30);
      }
      this.addPopup(defender.x, defender.z, 74, `¡KO! Quedan ${aliveEnemies}`, '#facc15', 12);
    }
  }

  private concludeBattle(playerWon: boolean, fromMultiplayer = false) {
    if (this.screen === 'END') return;
    this.setScreen('END');
    this.aimingSlot = null;
    sfx.markBattleEnded();

    const mode = GAME_MODES[this.modeIdx] || GAME_MODES[0];
    const isMultiplayer = fromMultiplayer || this.mpActive;
    const isTower = !isMultiplayer && mode.id === 'tower';

    const isNewTowerRecord = isTower && playerWon && this.towerFloor > this.towerBestFloor;
    if (isNewTowerRecord) {
      this.towerBestFloor = this.towerFloor;
    }

    let coinsEarned = 0;
    let skinTokensEarned = 0;
    let trophyDelta = 0;

    if (playerWon) {
      sfx.victory();
      if (isMultiplayer) {
        coinsEarned = this.mpMode === 'coop' ? 145 : 120;
        skinTokensEarned = 1;
        trophyDelta = 35;
      } else if (isTower) {
        coinsEarned = 75 + this.towerFloor * 18;
        skinTokensEarned = this.towerFloor % 5 === 0 ? 2 : 1;
        trophyDelta = 25 + this.towerFloor * 5;
      } else {
        coinsEarned = 90;
        skinTokensEarned = Math.random() < 0.4 ? 1 : 0;
        trophyDelta = 30;
      }
    } else {
      if (isMultiplayer) {
        coinsEarned = 30;
        skinTokensEarned = 0;
        trophyDelta = -5;
      } else if (isTower) {
        coinsEarned = 15 + this.towerFloor * 5;
        skinTokensEarned = 0;
        trophyDelta = 0;
      } else {
        coinsEarned = 20;
        skinTokensEarned = 0;
        trophyDelta = -10;
      }
    }

    const result: BattleResultSummary = {
      playerWon,
      coinsEarned,
      skinTokensEarned,
      trophyDelta,
      isTraining: false,
      isCup: false,
      cupRound: 1,
      cupCompleted: false,
      isTower,
      towerFloor: isTower ? this.towerFloor : 0,
      isNewTowerRecord,
      isFfa: false,
      ffaPlacement: playerWon ? 1 : 2,
      isMultiplayer,
      mpMode: isMultiplayer ? this.mpMode : undefined,
    };
    this.endResult = result;

    this.emitHudSnapshot();
    setTimeout(() => {
      if (this.screen === 'END') {
        this.callbacks.onBattleEnd(result);
      }
    }, 900);
  }

  private updateAI(ai: Fighter, dt: number) {
    if (ai.isRemotePlayer) return;
    if (this.mpActive && this.mpMode === 'coop' && !this.mpIsHost) return;

    if (ai.isDummy) {
      if (ai.state === 'STUNNED') return;
      if (ai.dummyKind === 'moving') {
        const originZ = ai.dummyOriginZ ?? 0;
        const targetZ = originZ + Math.sin(this.time * 1.65) * 210;
        const diffZ = targetZ - ai.z;
        ai.vx = 0;
        ai.vz = Math.max(-220, Math.min(220, diffZ * 4));
        ai.state = 'MOVE';
        ai.dirX = -1;
        ai.dirZ = ai.vz >= 0 ? 0.35 : -0.35;
        ai.facing = -1;
      } else {
        ai.vx = 0;
        ai.vz = 0;
        ai.state = 'IDLE';
      }
      return;
    }
    if (ai.state === 'KO' || ai.state === 'STUNNED' || ai.state === 'STARTUP') return;

    const target = this.findNearestAliveOpponent(ai);
    if (!target) return;

    const dx = target.x - ai.x;
    const dz = target.z - ai.z;
    const dist = Math.max(1, Math.hypot(dx, dz));
    const exactAngle = Math.atan2(dz, dx);

    // 1. Human-like smooth aim tracking (no instant 0ms aimbot lock!)
    const curAim = ai.aiAimAngle ?? exactAngle;
    let angleDiff = exactAngle - curAim;
    while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
    while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;
    const turnSpeed = this.aiLevel === 'master' ? 6.8 : this.aiLevel === 'veteran' ? 5.2 : 3.9;
    ai.aiAimAngle = curAim + Math.max(-turnSpeed * dt, Math.min(turnSpeed * dt, angleDiff));

    // 2. Human reaction window for dodging (checked every 0.30–0.72s, NOT every 60fps frame!)
    ai.aiDodgeCheckTimer = (ai.aiDodgeCheckTimer ?? 0.4) - dt;
    if (ai.aiDodgeCheckTimer <= 0) {
      const nextCheck =
        this.aiLevel === 'master'
          ? 0.28 + Math.random() * 0.20
          : this.aiLevel === 'veteran'
          ? 0.38 + Math.random() * 0.24
          : 0.50 + Math.random() * 0.30;
      ai.aiDodgeCheckTimer = nextCheck;

      if (ai.dashCooldown <= 0 && ai.stamina >= 24) {
        const incoming = this.projectiles.find(
          (p) =>
            this.areOpponents(p.owner, ai) &&
            Math.hypot(p.x - ai.x, p.z - ai.z) < 220
        );
        const dodgeProb =
          this.aiLevel === 'master' ? 0.46 : this.aiLevel === 'veteran' ? 0.34 : 0.22;
        if (incoming && Math.random() < dodgeProb) {
          const imperfectOffset = (Math.random() - 0.5) * 0.65;
          const dodgeAng =
            Math.atan2(incoming.vz, incoming.vx) +
            (Math.random() > 0.5 ? Math.PI / 2 : -Math.PI / 2) +
            imperfectOffset;
          ai.dirX = Math.cos(dodgeAng);
          ai.dirZ = Math.sin(dodgeAng);
          this.startDash(ai);
          return;
        }
      }
    }

    // 3. Human tactical state machine (APPROACH / POKE / RETREAT / LOOT / HESITATE)
    ai.aiPostAttackPause = Math.max(0, (ai.aiPostAttackPause ?? 0) - dt);
    ai.aiStateTimer = (ai.aiStateTimer ?? 0.65) - dt;
    const hpRatio = ai.hp / Math.max(1, ai.maxHp);
    const readyMoves = [0, 1, 2, 3].filter((i) => ai.cooldowns[i] <= 0 && ai.energy >= ai.moves[i].eCost);

    if (ai.aiStateTimer <= 0) {
      const wantedItem = this.arenaItems.find((it) => {
        const d = Math.hypot(it.x - ai.x, it.z - ai.z);
        if (d > 780) return false;
        if (it.kind === 'potion' && hpRatio < 0.72) return true;
        if (it.kind === 'ether' && readyMoves.length <= 1) return true;
        return false;
      });

      if (wantedItem) {
        ai.aiState = 'LOOT';
        ai.aiStateTimer = 0.8 + Math.random() * 0.45;
      } else if ((hpRatio < 0.34 && Math.random() < 0.52) || (readyMoves.length === 0 && Math.random() < 0.55)) {
        ai.aiState = 'RETREAT';
        ai.aiStateTimer = 0.65 + Math.random() * 0.5;
      } else if (Math.random() < 0.10) {
        ai.aiState = 'HESITATE';
        ai.aiStateTimer = 0.24 + Math.random() * 0.22;
      } else if (dist > 460) {
        ai.aiState = 'APPROACH';
        ai.aiStateTimer = 0.6 + Math.random() * 0.5;
      } else {
        ai.aiState = 'POKE';
        ai.aiStateTimer = 0.55 + Math.random() * 0.6;
      }
    }

    ai.aiTimer -= dt;
    const isTower = !this.mpActive && (GAME_MODES[this.modeIdx] || GAME_MODES[0]).id === 'tower';

    if (!ai.megaActive && ai.megaCharge >= 100 && ai.hp > ai.maxHp * 0.16) {
      const megaChance = this.aiLevel === 'master' ? 0.85 : this.aiLevel === 'veteran' ? 0.55 : 0.35;
      if (Math.random() < megaChance * dt * 2.5) {
        this.activateMegaEvolution(ai, false);
      }
    }

    if (ai.aiTimer <= 0) {
      const baseReaction =
        this.aiLevel === 'master' ? 0.30 : this.aiLevel === 'veteran' ? 0.42 : 0.58;
      ai.aiTimer =
        (isTower ? Math.max(0.22, baseReaction - this.towerFloor * 0.015) : baseReaction) +
        Math.random() * 0.14;

      const rx = dx / dist;
      const rz = dz / dist;

      if (ai.aiState === 'LOOT' && this.arenaItems.length > 0) {
        const item = this.arenaItems[0];
        const ix = item.x - ai.x;
        const iz = item.z - ai.z;
        const id = Math.max(1, Math.hypot(ix, iz));
        ai.aiVec.x = ix / id;
        ai.aiVec.z = iz / id;
      } else if (ai.aiState === 'RETREAT') {
        const sidestep = Math.sin(this.time * 1.6 + ai.dex) * 0.55;
        ai.aiVec.x = -rx * 0.85 - rz * sidestep;
        ai.aiVec.z = -rz * 0.85 + rx * sidestep;
      } else if (ai.aiState === 'HESITATE') {
        ai.aiVec.x = -rz * 0.35;
        ai.aiVec.z = rx * 0.35;
      } else {
        const idealDist = ai.pk.archetype === 'Asesino' ? 190 : ai.isBoss ? 290 : 350;
        const strafe = Math.sin(this.time * 1.55 + ai.dex) * 0.65;
        let moveSign = 0;
        if (dist > idealDist + 75) moveSign = 0.95;
        else if (dist < idealDist - 85) moveSign = -0.65;
        ai.aiVec.x = rx * moveSign - rz * strafe;
        ai.aiVec.z = rz * moveSign + rx * strafe;
      }

      // Human attack decision: only fires if not pausing, aimed roughly at target, with natural aim spread
      if (ai.aiPostAttackPause <= 0 && ai.aiState !== 'HESITATE' && readyMoves.length > 0 && Math.abs(angleDiff) < 0.55) {
        const inRange = readyMoves.filter((i) => {
          const m = ai.moves[i];
          return m.aimType === 'melee' ? dist <= (m.range || 170) + 22 : dist <= (m.range || 640);
        });
        if (inRange.length > 0) {
          const pick =
            inRange.includes(3) && Math.random() < 0.68
              ? 3
              : inRange[Math.floor(Math.random() * inRange.length)];
          const fireProb =
            (this.aiLevel === 'normal' ? 0.56 : this.aiLevel === 'veteran' ? 0.72 : 0.84) +
            (isTower ? Math.min(0.10, this.towerFloor * 0.01) : 0);
          if (Math.random() < fireProb) {
            const spreadRad =
              this.aiLevel === 'master' ? 0.07 : this.aiLevel === 'veteran' ? 0.12 : 0.18;
            const humanAim = (ai.aiAimAngle ?? exactAngle) + (Math.random() - 0.5) * 2 * spreadRad;
            const mvDist = Math.min(ai.moves[pick].range || 520, dist);
            ai.aiPostAttackPause =
              ai.moves[pick].isUlt
                ? 0.48 + Math.random() * 0.24
                : 0.20 + Math.random() * 0.22;
            this.startMove(ai, pick, humanAim, mvDist);
            if (this.mpActive && this.mpMode === 'coop' && this.mpIsHost) {
              const bossIdx = this.fighters.indexOf(ai) - 2;
              if (bossIdx >= 0) {
                mpClient.sendBattlePacket('battle:boss_sync', {
                  enemies: this.fighters.slice(2).map((e) => ({
                    x: e.x,
                    z: e.z,
                    hp: e.hp,
                    dirX: e.dirX,
                    dirZ: e.dirZ,
                    state: e.state,
                  })),
                  bossEnemyIdx: bossIdx,
                  bossMoveIdx: pick,
                  bossAngle: humanAim,
                  bossDist: mvDist,
                });
              }
            }
            return;
          }
        }
      }
    }

    const mLen = Math.hypot(ai.aiVec.x, ai.aiVec.z);
    if (mLen > 0.1 && ai.state !== 'RECOVERY' && ai.state !== 'DASH') {
      const spdMult = this.aiLevel === 'normal' ? 0.88 : this.aiLevel === 'veteran' ? 0.96 : 1.0;
      const spd = ai.pk.stats.speed * ai.speedMult * ai.battleSpeedMult * ai.megaSpeedMult * spdMult;
      ai.vx = (ai.aiVec.x / mLen) * spd;
      ai.vz = (ai.aiVec.z / mLen) * spd * 0.85;
      ai.state = 'MOVE';
      ai.dirX = Math.cos(ai.aiAimAngle ?? exactAngle);
      ai.dirZ = Math.sin(ai.aiAimAngle ?? exactAngle);
      ai.facing = ai.dirX >= 0 ? 1 : -1;
    }
  }

  private moveFighterSubStepped(f: Fighter, dt: number) {
    const dx = f.vx * dt;
    const dz = f.vz * dt;
    const total = Math.hypot(dx, dz);
    const steps = Math.max(1, Math.ceil(total / 8));
    for (let s = 0; s < steps; s++) {
      f.x += dx / steps;
      f.z += dz / steps;
      const res = resolveCircleVsObstacles(f.x, f.z, f.radius, this.obstacles);
      f.x = res.x;
      f.z = res.z;
    }
  }

  private isFighterInGrass(f: Fighter): boolean {
    for (const gp of this.grassPatches) {
      if (Math.abs(f.x - gp.x) <= gp.w * 0.5 && Math.abs(f.z - gp.z) <= gp.h * 0.5) {
        gp.rustle = Math.min(1, gp.rustle + 0.15);
        return true;
      }
    }
    return false;
  }

  private updateFighterStatuses(f: Fighter, other: Fighter | undefined, dt: number) {
    if (f.speedTimer > 0) {
      f.speedTimer -= dt;
      if (f.speedTimer <= 0) f.speedMult = 1;
    }
    if (f.atkTimer > 0) {
      f.atkTimer -= dt;
      if (f.atkTimer <= 0) f.atkMult = 1;
    }
    if (f.defTimer > 0) {
      f.defTimer -= dt;
      if (f.defTimer <= 0) f.defMult = 1;
    }

    if (f.burnTimer > 0) f.burnTimer = Math.max(0, f.burnTimer - dt);
    if (f.poisonTimer > 0) f.poisonTimer = Math.max(0, f.poisonTimer - dt);

    if ((f.burnTimer > 0 || f.poisonTimer > 0) && f.state !== 'KO') {
      f.dotTickAcc += dt;
      if (f.dotTickAcc >= 0.5) {
        f.dotTickAcc -= 0.5;
        const burnDmg = f.burnTimer > 0 ? Math.round(f.burnDps * 0.5) : 0;
        const psnDmg = f.poisonTimer > 0 ? Math.round(f.poisonDps * 0.5) : 0;
        const tot = burnDmg + psnDmg;
        if (tot > 0) {
          f.hp = Math.max(0, f.hp - tot);
          if (burnDmg > 0) this.addPopup(f.x, f.z, 46, `-${burnDmg}`, '#fb923c', 9);
          else this.addPopup(f.x, f.z, 46, `-${psnDmg}`, '#d946ef', 9);
          if (f.hp <= 0) {
            this.handleFighterKO(other, f, burnDmg > 0 ? 'fuego' : 'veneno');
          }
        }
      }
    }
  }

  private updateBattle(dt: number, isLobbyDemo = false) {
    if (this.hitstop > 0) {
      this.hitstop -= dt;
      return;
    }

    if (!isLobbyDemo) {
      this.switchCooldown = Math.max(0, this.switchCooldown - dt);

      this.timerAcc += dt;
      if (this.timerAcc >= 1) {
        this.timerAcc -= 1;
        this.timer = Math.max(0, this.timer - 1);
        if (this.timer === 0) {
          const p1Alive = this.p1Squad.filter((m) => m.state !== 'KO' && m.hp > 0);
          const enemyPool = !this.mpActive && this.p2Squad.length > 0
            ? this.p2Squad
            : this.fighters.filter((f) => !f.isPlayer);
          const p2Alive = enemyPool.filter((m) => m.state !== 'KO' && m.hp > 0);
          if (p1Alive.length !== p2Alive.length) {
            this.concludeBattle(p1Alive.length > p2Alive.length);
          } else {
            const p1Sum = p1Alive.reduce((acc, m) => acc + m.hp / Math.max(1, m.maxHp), 0);
            const p2Sum = p2Alive.reduce((acc, m) => acc + m.hp / Math.max(1, m.maxHp), 0);
            this.concludeBattle(p1Sum >= p2Sum);
          }
          return;
        }
      }
    }

    this.flashAlpha = Math.max(0, this.flashAlpha - dt * 1.4);
    if (this.shakeTime > 0) this.shakeTime -= dt;
    else this.shakeAmp = 0;

    for (const gp of this.grassPatches) gp.rustle = Math.max(0, gp.rustle - dt * 2.2);
    for (const obs of this.obstacles) {
      if (obs.hitFlash && obs.hitFlash > 0) obs.hitFlash = Math.max(0, obs.hitFlash - dt);
      if (obs.hitShake && obs.hitShake > 0) obs.hitShake = Math.max(0, obs.hitShake - dt);
    }

    for (let i = this.delayedBursts.length - 1; i >= 0; i--) {
      this.delayedBursts[i].delay -= dt;
      if (this.delayedBursts[i].delay <= 0) {
        const fn = this.delayedBursts[i].fn;
        this.delayedBursts.splice(i, 1);
        fn();
      }
    }

    const p1 = this.fighters[0];

    if (isLobbyDemo) {
      for (const f of this.fighters) {
        if (f.state !== 'KO') {
          this.updateAI(f, dt);
          if (!f.megaActive && f.megaCharge >= 100) {
            this.activateMegaEvolution(f, false);
          }
        }
      }
    } else {
      if (p1 && p1.state !== 'KO') {
        let ix = 0;
        let iz = 0;
        if (this.joy.active) {
          ix = this.joy.dx;
          iz = this.joy.dz;
        } else {
          if (this.keysDown['a'] || this.keysDown['arrowleft']) ix -= 1;
          if (this.keysDown['d'] || this.keysDown['arrowright']) ix += 1;
          if (this.keysDown['w'] || this.keysDown['arrowup']) iz -= 1;
          if (this.keysDown['s'] || this.keysDown['arrowdown']) iz += 1;
        }
        const len = Math.hypot(ix, iz);
        if (len > 0.08 && p1.state !== 'DASH' && p1.state !== 'STARTUP' && p1.state !== 'RECOVERY' && p1.state !== 'STUNNED') {
          ix /= len;
          iz /= len;
          const spd = p1.pk.stats.speed * p1.speedMult * p1.battleSpeedMult * p1.megaSpeedMult;
          p1.vx = ix * spd;
          p1.vz = iz * spd * 0.85;
          p1.state = 'MOVE';
          if (this.aimingSlot === null) {
            p1.dirX = ix;
            p1.dirZ = iz;
            if (Math.abs(ix) > 0.1) p1.facing = ix > 0 ? 1 : -1;
          }
        } else if (p1.state === 'MOVE') {
          p1.state = 'IDLE';
        }

        if (this.aimingSlot !== null) {
          if (!this.touchMode) this.updateAimFromMouse();
          p1.dirX = Math.cos(this.aimAngle);
          p1.dirZ = Math.sin(this.aimAngle);
          p1.facing = p1.dirX >= 0 ? 1 : -1;
        }
      }

      for (let fi = 1; fi < this.fighters.length; fi++) {
        const rf = this.fighters[fi];
        if (rf.state !== 'KO') this.updateAI(rf, dt);
      }
    }

    // Real-time 20Hz multiplayer sync
    if (!isLobbyDemo && this.mpActive && p1) {
      this.mpSyncAcc += dt;
      if (this.mpSyncAcc >= 0.05) {
        this.mpSyncAcc = 0;
        mpClient.sendBattlePacket('battle:state', {
          x: Math.round(p1.x),
          z: Math.round(p1.z),
          y: Math.round(p1.y),
          vx: Math.round(p1.vx),
          vz: Math.round(p1.vz),
          dirX: p1.dirX,
          dirZ: p1.dirZ,
          facing: p1.facing,
          hp: Math.ceil(p1.hp),
          maxHp: p1.maxHp,
          energy: Math.round(p1.energy),
          state: p1.state,
          dex: p1.dex,
          evoStage: p1.evoStage,
        });
      }
      if (this.mpMode === 'coop' && this.mpIsHost) {
        this.mpBossSyncAcc += dt;
        if (this.mpBossSyncAcc >= 0.08) {
          this.mpBossSyncAcc = 0;
          mpClient.sendBattlePacket('battle:boss_sync', {
            enemies: this.fighters.slice(2).map((e) => ({
              x: Math.round(e.x),
              z: Math.round(e.z),
              hp: Math.ceil(e.hp),
              dirX: e.dirX,
              dirZ: e.dirZ,
              state: e.state,
            })),
          });
        }
      }
    }

    this.itemSpawnTimer -= dt;
    if (this.itemSpawnTimer <= 0) {
      this.itemSpawnTimer = 10 + Math.random() * 4;
      if (this.arenaItems.length < 5) {
        this.spawnRandomArenaItem();
      }
    }

    if (!isLobbyDemo && !this.mpActive) {
      for (const m of this.p1Squad) {
        if (m !== this.fighters[0] && m.state !== 'KO' && m.hp > 0) {
          this.addEvoProgress(m, 1.1 * dt, true);
        }
      }
      for (const m of this.p2Squad) {
        if (m !== this.fighters[1] && m.state !== 'KO' && m.hp > 0) {
          this.addEvoProgress(m, 1.1 * dt, true);
        }
      }
    }

    for (const f of this.fighters) {
      const other = this.findNearestAliveOpponent(f);
      this.updateFighterStatuses(f, other, dt);
      if (!isLobbyDemo && this.screen !== 'BATTLE') return;

      if (f.state !== 'KO') {
        this.addEvoProgress(f, 3.0 * dt);
        if (f.megaActive) {
          f.megaTimer = Math.max(0, f.megaTimer - dt);
          f.megaCharge = Math.max(0, (f.megaTimer / Math.max(1, f.megaDuration)) * 100);
          if (f.megaTimer <= 0) {
            this.deactivateMegaEvolution(f);
          }
        } else {
          const megaRate = isLobbyDemo ? MEGA_CHARGE_PER_SEC * 2.1 : MEGA_CHARGE_PER_SEC * 1.25;
          f.megaCharge = Math.min(100, f.megaCharge + megaRate * dt);
        }
      }

      for (let i = 0; i < 4; i++) f.cooldowns[i] = Math.max(0, f.cooldowns[i] - dt);
      f.dashCooldown = Math.max(0, f.dashCooldown - dt);
      f.invulnTimer = Math.max(0, f.invulnTimer - dt);
      f.hurtFlash = Math.max(0, f.hurtFlash - dt);
      f.stamina = Math.min(f.maxStamina, f.stamina + 34 * dt);
      f.energy = Math.min(f.maxEnergy, f.energy + 7.2 * dt);
      f.lagHp += (f.hp - f.lagHp) * Math.min(1, dt * 10);
      if (f.isDummy) {
        f.dummyNoHitTimer = (f.dummyNoHitTimer || 0) + dt;
        if (f.dummyNoHitTimer >= 3.0 && f.hp < f.maxHp) {
          f.hp = Math.min(f.maxHp, f.hp + f.maxHp * 0.65 * dt);
          if (f.hp >= f.maxHp) {
            f.dummyTotalDmg = 0;
            f.burnTimer = 0;
            f.poisonTimer = 0;
          }
        }
      }

      if (f.stateTimer > 0) {
        f.stateTimer -= dt;
        if (f.stateTimer <= 0) {
          if (f.state === 'STARTUP' && f.queuedMove) {
            this.resolveMoveExecution(f, f.queuedMove, f.queuedAngle, f.queuedDist);
            f.queuedMove = null;
          } else if (f.state !== 'KO') {
            f.state = 'IDLE';
          }
        }
      }
      if (f.state === 'STARTUP' && f.queuedMove) chargeFX(this, f, dt);

      this.moveFighterSubStepped(f, dt);
      const damp = f.state === 'DASH' ? Math.pow(0.28, dt) : Math.pow(0.0015, dt);
      f.vx *= damp;
      f.vz *= damp;

      if (f.y > 0 || f.vy !== 0) {
        f.y += f.vy * dt;
        f.vy -= 540 * dt;
        if (f.y <= 0) {
          f.y = 0;
          f.vy = 0;
        }
      }

      if (f.state === 'DASH' && this.afterimages.length < 8 && Math.random() < 0.6) {
        this.afterimages.push({
          dex: f.dex,
          isShiny: f.isShiny,
          x: f.x,
          z: f.z,
          y: f.y,
          dirX: f.dirX,
          dirZ: f.dirZ,
          alpha: 0.68,
        });
      }
    }

    // Fighter-vs-fighter collision separation for 1v1 and 4-player FFA
    for (let i = 0; i < this.fighters.length; i++) {
      const a = this.fighters[i];
      if (!a || a.state === 'KO') continue;
      for (let j = i + 1; j < this.fighters.length; j++) {
        const b = this.fighters[j];
        if (!b || b.state === 'KO') continue;
        const dx = b.x - a.x;
        const dz = b.z - a.z;
        const dist = Math.hypot(dx, dz);
        const minSep = a.radius + b.radius;
        if (dist < minSep && dist > 0.01) {
          const ov = (minSep - dist) * 0.5;
          a.x -= (dx / dist) * ov;
          a.z -= (dz / dist) * ov;
          b.x += (dx / dist) * ov;
          b.z += (dz / dist) * ov;
        }
      }
      const res = resolveCircleVsObstacles(a.x, a.z, a.radius, this.obstacles);
      a.x = res.x;
      a.z = res.z;
    }

    // Sub-stepped projectile & wave collision
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      const stepDist = Math.hypot(p.vx * dt, p.vz * dt);
      const subSteps = Math.max(1, Math.ceil(stepDist / 10));
      let removed = false;

      for (let s = 0; s < subSteps; s++) {
        p.x += (p.vx * dt) / subSteps;
        p.z += (p.vz * dt) / subSteps;

        const obsCheckRad = p.isWave ? 14 : p.radius * 0.65;
        const hitObs = isPointInsideObstacle(p.x, p.z, obsCheckRad, this.obstacles);
        if (hitObs) {
          this.damageObstacle(hitObs, p.move.power, p.x, p.z, p.type, p.owner);
          this.projectiles.splice(i, 1);
          removed = true;
          break;
        }

        const wall = clampInsideArena(p.x, p.z, 10);
        if (wall.hitBoundary) {
          typeBurst(this, p.type, p.x, p.z, p.y, 8, 150);
          flashGlow(this, p.x, p.z, p.y, fxOf(p.type).c[1], 20, 110, 0.14);
          this.projectiles.splice(i, 1);
          removed = true;
          break;
        }

        for (let tIdx = 0; tIdx < this.fighters.length; tIdx++) {
          const target = this.fighters[tIdx];
          if (!target || target === p.owner || target.state === 'KO' || !this.areOpponents(p.owner, target)) continue;

          if (
            !p.dodgeAwarded &&
            target.invulnTimer > 0 &&
            Math.hypot(p.x - target.x, p.z - target.z) < p.radius + target.radius + 32
          ) {
            p.dodgeAwarded = true;
            this.addEvoProgress(target, 18);
            this.addPopup(target.x, target.z, 58, '¡ESQUIVE!', '#38bdf8', 10);
          }

          let hit = false;
          if (p.isWave) {
            const cosA = Math.cos(p.angle);
            const sinA = Math.sin(p.angle);
            const relX = target.x - p.x;
            const relZ = target.z - p.z;
            const along = Math.abs(relX * cosA + relZ * sinA);
            const perp = Math.abs(-relX * sinA + relZ * cosA);
            const wWidth = p.move.special.waveWidth || 72;
            hit = along <= 34 + target.radius && perp <= wWidth + target.radius;
          } else {
            hit = Math.hypot(p.x - target.x, p.z - target.z) < p.radius + target.radius;
          }

          if (hit) {
            if (p.isWave && p.hitFighterIds) {
              if (!p.hitFighterIds.has(tIdx)) {
                p.hitFighterIds.add(tIdx);
                this.applyDamage(p.owner, target, p.move, p.x, p.z);
              }
            } else {
              this.applyDamage(p.owner, target, p.move, p.x, p.z);
              this.projectiles.splice(i, 1);
              removed = true;
              break;
            }
          }
        }
        if (removed) break;
      }

      if (removed) continue;

      p.life -= dt;
      trailFX(this, p, dt);

      if (p.life <= 0) {
        typeBurst(this, p.type, p.x, p.z, p.y, 8, 150);
        flashGlow(this, p.x, p.z, p.y, fxOf(p.type).c[1], 20, 110, 0.14);
        this.projectiles.splice(i, 1);
        continue;
      }

      if (!p.isWave) {
        for (let j = i - 1; j >= 0; j--) {
          const q = this.projectiles[j];
          if (q && !q.isWave && q.owner !== p.owner && Math.hypot(p.x - q.x, p.z - q.z) < p.radius + q.radius) {
            this.playBattleSfx(() => sfx.clash());
            clashFX(this, (p.x + q.x) * 0.5, (p.z + q.z) * 0.5);
            this.addPopup((p.x + q.x) * 0.5, (p.z + q.z) * 0.5, 42, '¡CHOQUE!', '#e2e8f0', 10);
            this.projectiles.splice(i, 1);
            this.projectiles.splice(j, 1);
            i--;
            break;
          }
        }
      }
    }

    for (let i = this.effects.length - 1; i >= 0; i--) {
      const ef = this.effects[i];
      if (ef.style === 'beam') beamTickFX(this, ef, dt);
      else if (ef.style === 'zone') zoneTickFX(this, ef, dt);
      else if (ef.style === 'vortex') vortexTickFX(this, ef, dt);
      else if (ef.style === 'meteor') meteorTickFX(this, ef, dt);

      ef.life -= dt;

      const opponents = this.fighters.filter(
        (f) => f !== ef.owner && f.state !== 'KO' && this.areOpponents(ef.owner, f)
      );
      if (ef.style === 'vortex') {
        const ticksLeft = ef.hitTicks || 0;
        const doTick = ticksLeft > 0 && ef.life <= (ef.max * (ticksLeft - 0.15)) / 3;
        if (doTick) ef.hitTicks = ticksLeft - 1;
        for (const target of opponents) {
          const dx = ef.x - target.x;
          const dz = ef.z - target.z;
          const d = Math.hypot(dx, dz);
          if (d <= ef.radius * 1.45 && d > 10) {
            const pull = (ef.pullStrength || 225) * dt;
            const nx = target.x + (dx / d) * pull;
            const nz = target.z + (dz / d) * pull * 0.86;
            const res = resolveCircleVsObstacles(nx, nz, target.radius, this.obstacles);
            target.x = res.x;
            target.z = res.z;
          }
          if (doTick && d <= ef.radius + target.radius) {
            this.applyDamage(ef.owner, target, { ...ef.move, power: ef.move.power * 0.38 }, ef.x, ef.z);
          }
        }
      } else if (ef.style === 'meteor') {
        if (!ef.hitDone && ef.life <= ef.max * 0.25) {
          ef.hitDone = true;
          this.playBattleSfx(() => sfx.impact(true));
          impactFX(this, ef.type, ef.x, ef.z, true);
          this.addShake(this.screen === 'BATTLE' ? 6 : 2.5, 0.2);
          for (const target of opponents) {
            if (Math.hypot(target.x - ef.x, target.z - ef.z) <= ef.radius + target.radius) {
              this.applyDamage(ef.owner, target, ef.move, ef.x, ef.z);
            }
          }
          for (const obs of [...this.obstacles]) {
            if (obs.destructible && Math.hypot(obs.x - ef.x, obs.z - ef.z) <= ef.radius + obs.rx) {
              this.damageObstacle(obs, ef.move.power, obs.x, obs.z, ef.type, ef.owner);
            }
          }
        }
      } else if (!ef.hitDone) {
        ef.hitDone = true;
        for (const target of opponents) {
          if (ef.style === 'beam') {
            const cosA = Math.cos(ef.angle);
            const sinA = Math.sin(ef.angle);
            const relX = target.x - ef.x;
            const relZ = target.z - ef.z;
            const along = relX * cosA + relZ * sinA;
            const perp = Math.abs(-relX * sinA + relZ * cosA);
            if (along >= -20 && along <= (ef.range || 600) && perp <= ef.radius + target.radius) {
              this.applyDamage(ef.owner, target, ef.move, ef.x, ef.z);
            }
          } else if (Math.hypot(target.x - ef.x, target.z - ef.z) <= ef.radius + target.radius) {
            this.applyDamage(ef.owner, target, ef.move, ef.x, ef.z);
          }
        }
        if (ef.style !== 'beam') {
          for (const obs of [...this.obstacles]) {
            if (obs.destructible && Math.hypot(obs.x - ef.x, obs.z - ef.z) <= ef.radius + obs.rx) {
              this.damageObstacle(obs, ef.move.power, obs.x, obs.z, ef.type, ef.owner);
            }
          }
        }
      }
      if (ef.life <= 0) this.effects.splice(i, 1);
    }

    // Random Arena Item pickups
    for (let i = this.arenaItems.length - 1; i >= 0; i--) {
      const item = this.arenaItems[i];
      for (const f of this.fighters) {
        if (!f || f.state === 'KO' || f.isDummy) continue;
        if (Math.hypot(f.x - item.x, f.z - item.z) <= f.radius + 26) {
          if (item.kind === 'potion') {
            const heal = Math.max(40, Math.round(f.maxHp * 0.20));
            f.hp = Math.min(f.maxHp, f.hp + heal);
            this.playBattleSfx(() => sfx.coinPurchase());
            this.rings.push({
              x: item.x,
              z: item.z,
              y: 10,
              r0: 10,
              r1: 72,
              life: 0.36,
              max: 0.36,
              color: '#c084fc',
              w: 4,
            });
            typeBurst(this, 'veneno', item.x, item.z, 18, 12, 160);
            this.addPopup(f.x, f.z, 62, `+${heal} PS · Poción`, '#d8b4fe', 11);
          } else {
            f.cooldowns = [0, 0, 0, 0];
            this.playBattleSfx(() => sfx.aimLock());
            this.rings.push({
              x: item.x,
              z: item.z,
              y: 10,
              r0: 10,
              r1: 72,
              life: 0.36,
              max: 0.36,
              color: '#4ade80',
              w: 4,
            });
            typeBurst(this, 'planta', item.x, item.z, 18, 12, 160);
            this.addPopup(f.x, f.z, 62, '¡ÉTER! Ataques listos', '#86efac', 11);
          }
          this.arenaItems.splice(i, 1);
          break;
        }
      }
    }

    updateVfx(this, dt);

    if (p1) {
      const nearestRival = this.findNearestAliveOpponent(p1) || this.fighters[1];
      const minCoverZoom = this.getMinCoverZoom();
      if (isLobbyDemo && nearestRival) {
        const midX = (p1.x + nearestRival.x) * 0.5;
        const midZ = (p1.z + nearestRival.z) * 0.5;
        this.camX += (midX - this.camX) * Math.min(1, dt * 4.2);
        this.camZ += (midZ - this.camZ) * Math.min(1, dt * 4.2);

        const sepX = Math.abs(p1.x - nearestRival.x) + 860;
        const sepZ = Math.abs(p1.z - nearestRival.z) + 640;
        const maxZ = Math.max(0.76, minCoverZoom);
        const minZ = Math.max(0.46, minCoverZoom);
        const targetZoom = Math.max(minZ, Math.min(maxZ, Math.min(this.viewW / sepX, this.viewH / sepZ)));
        this.zoom += (targetZoom - this.zoom) * Math.min(1, dt * 3.4);
      } else if (this.fighters.length > 2 && nearestRival) {
        const focusX = p1.x * 0.65 + nearestRival.x * 0.35;
        const focusZ = p1.z * 0.65 + nearestRival.z * 0.35;
        this.camX += (focusX - this.camX) * Math.min(1, dt * 6.8);
        this.camZ += (focusZ - this.camZ) * Math.min(1, dt * 6.8);

        const sepX = Math.abs(p1.x - nearestRival.x) + 740;
        const sepZ = Math.abs(p1.z - nearestRival.z) + 580;
        const maxZ = Math.max(0.84, minCoverZoom);
        const minZ = Math.max(0.50, minCoverZoom);
        const targetZoom = Math.max(minZ, Math.min(maxZ, Math.min(this.viewW / sepX, this.viewH / sepZ)));
        this.zoom += (targetZoom - this.zoom) * Math.min(1, dt * 4.4);
      } else if (nearestRival) {
        // Keep focus smoothly anchored between player & rival while allowing exploration of the big arena
        const distBetween = Math.hypot(p1.x - nearestRival.x, p1.z - nearestRival.z);
        const playerWeight = distBetween > 1250 ? 0.66 : 0.54;
        const focusX = p1.x * playerWeight + nearestRival.x * (1 - playerWeight);
        const focusZ = p1.z * playerWeight + nearestRival.z * (1 - playerWeight);
        this.camX += (focusX - this.camX) * Math.min(1, dt * 6.8);
        this.camZ += (focusZ - this.camZ) * Math.min(1, dt * 6.8);

        const sepX = Math.min(2200, Math.abs(p1.x - nearestRival.x)) + 720;
        const sepZ = Math.min(1500, Math.abs(p1.z - nearestRival.z)) + 560;
        const maxZ = Math.max(0.86, minCoverZoom);
        const minZ = Math.max(0.50, minCoverZoom);
        const targetZoom = Math.max(minZ, Math.min(maxZ, Math.min(this.viewW / sepX, this.viewH / sepZ)));
        this.zoom += (targetZoom - this.zoom) * Math.min(1, dt * 4.4);
      }
      this.clampCameraToStadium();
    }
  }

  private spawnRandomArenaItem() {
    const kind: ArenaItemKind = Math.random() < 0.5 ? 'potion' : 'ether';
    for (let attempt = 0; attempt < 32; attempt++) {
      const rawX = (Math.random() * 2 - 1) * (ARENA_BOUNDS.maxX - 220);
      const rawZ = (Math.random() * 2 - 1) * (ARENA_BOUNDS.maxZ - 180);
      const clamped = clampInsideArena(rawX, rawZ, 36);
      if (clamped.hitBoundary) continue;
      if (isPointInsideObstacle(clamped.x, clamped.z, 36, this.obstacles)) continue;
      const nearFighter = this.fighters.some((f) => Math.hypot(f.x - clamped.x, f.z - clamped.z) < 80);
      if (nearFighter) continue;
      const nearItem = this.arenaItems.some((it) => Math.hypot(it.x - clamped.x, it.z - clamped.z) < 90);
      if (nearItem) continue;

      this.arenaItems.push({
        id: `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        kind,
        x: clamped.x,
        z: clamped.z,
        spawnTime: this.time,
        bobSeed: Math.random() * Math.PI * 2,
      });
      this.rings.push({
        x: clamped.x,
        z: clamped.z,
        y: 6,
        r0: 8,
        r1: 60,
        life: 0.4,
        max: 0.4,
        color: kind === 'potion' ? '#c084fc' : '#4ade80',
        w: 3,
      });
      this.addPopup(
        clamped.x,
        clamped.z,
        46,
        getArenaItemLabel(kind),
        kind === 'potion' ? '#d8b4fe' : '#86efac',
        10
      );
      return;
    }
  }

  private updateEndVfx(dt: number) {
    updateVfx(this, dt);
    this.flashAlpha = Math.max(0, this.flashAlpha - dt * 1.4);
    if (this.shakeTime > 0) this.shakeTime -= dt;
    else this.shakeAmp = 0;
    for (let i = this.effects.length - 1; i >= 0; i--) {
      this.effects[i].life -= dt;
      if (this.effects[i].life <= 0) this.effects.splice(i, 1);
    }
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.x += p.vx * dt;
      p.z += p.vz * dt;
      p.life -= dt;
      if (p.life <= 0) this.projectiles.splice(i, 1);
    }
    for (const f of this.fighters) {
      f.hurtFlash = Math.max(0, f.hurtFlash - dt);
      this.moveFighterSubStepped(f, dt);
      f.vx *= Math.pow(0.0015, dt);
      f.vz *= Math.pow(0.0015, dt);
      if (f.y > 0 || f.vy !== 0) {
        f.y += f.vy * dt;
        f.vy -= 540 * dt;
        if (f.y <= 0) {
          f.y = 0;
          f.vy = 0;
        }
      }
    }
  }

  private renderExactStadiumImage() {
    const ctx = this.ctx;
    ctx.save();
    ctx.imageSmoothingEnabled = false;

    const tl = this.worldToScreen(WORLD.imgLeft, WORLD.imgTop, 0);
    const br = this.worldToScreen(WORLD.imgRight, WORLD.imgBottom, 0);
    const destW = br.x - tl.x;
    const destH = br.y - tl.y;

    if (this.stadium.loaded && this.stadium.hiResCanvas && destW > 0 && destH > 0) {
      // Clip drawImage strictly to the visible viewport using integer-snapped source bounds to avoid pixel warping
      const pad = 28;
      const vx0 = Math.max(tl.x, -pad);
      const vy0 = Math.max(tl.y, -pad);
      const vx1 = Math.min(br.x, this.viewW + pad);
      const vy1 = Math.min(br.y, this.viewH + pad);
      if (vx1 > vx0 && vy1 > vy0) {
        const rawSx0 = ((vx0 - tl.x) / destW) * HI_W;
        const rawSy0 = ((vy0 - tl.y) / destH) * HI_H;
        const rawSx1 = ((vx1 - tl.x) / destW) * HI_W;
        const rawSy1 = ((vy1 - tl.y) / destH) * HI_H;

        const sx0 = Math.max(0, Math.floor(rawSx0));
        const sy0 = Math.max(0, Math.floor(rawSy0));
        const sx1 = Math.min(HI_W, Math.ceil(rawSx1));
        const sy1 = Math.min(HI_H, Math.ceil(rawSy1));
        const sw = sx1 - sx0;
        const sh = sy1 - sy0;

        if (sw > 0 && sh > 0) {
          const dx0 = tl.x + (sx0 / HI_W) * destW;
          const dy0 = tl.y + (sy0 / HI_H) * destH;
          const dw = (sw / HI_W) * destW;
          const dh = (sh / HI_H) * destH;
          ctx.drawImage(this.stadium.hiResCanvas, sx0, sy0, sw, sh, dx0, dy0, dw, dh);
        }
      }
    } else {
      ctx.fillStyle = '#1b263b';
      ctx.fillRect(-40, -40, this.viewW + 80, this.viewH + 80);
    }
    ctx.restore();
  }

  private renderObstacleCutout(obs: Obstacle) {
    const cutout = this.stadium.cutouts.get(obs.kind);
    if (!cutout) return;
    const gnd = this.worldToScreen(obs.x, obs.z, 0);
    const widthMult = obs.kind === 'tree' ? 2.85 : obs.kind === 'rock' ? 2.65 : 2.45;
    const drawW = obs.rx * widthMult * gnd.scale;
    const drawH = drawW * (cutout.height / cutout.width);
    // Frustum culling: skip off-screen obstacles
    if (
      gnd.x + drawW * 0.65 < 0 ||
      gnd.x - drawW * 0.65 > this.viewW ||
      gnd.y + 40 < 0 ||
      gnd.y - drawH - 20 > this.viewH
    ) {
      return;
    }
    const shakeX = obs.hitShake ? Math.sin(this.time * 68) * 5 * (obs.hitShake / 0.22) * gnd.scale : 0;

    const ctx = this.ctx;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.34)';
    ctx.beginPath();
    ctx.ellipse(gnd.x + shakeX, gnd.y + 4 * gnd.scale, drawW * 0.44, Math.max(6, drawH * 0.16), 0, 0, Math.PI * 2);
    ctx.fill();

    const drawX = gnd.x - drawW * 0.5 + shakeX;
    const drawY = gnd.y - drawH + obs.rz * 0.45 * gnd.scale;
    ctx.drawImage(cutout, drawX, drawY, drawW, drawH);

    if (obs.hitFlash && obs.hitFlash > 0) {
      ctx.fillStyle = `rgba(255, 255, 255, ${Math.min(0.65, obs.hitFlash * 3.8)})`;
      ctx.beginPath();
      ctx.ellipse(gnd.x + shakeX, drawY + drawH * 0.55, drawW * 0.36, drawH * 0.34, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    if (obs.destructible && obs.hp < obs.maxHp) {
      const bw = Math.max(36, drawW * 0.72);
      const bh = Math.max(4, 5 * gnd.scale);
      const bx = gnd.x + shakeX - bw * 0.5;
      const by = drawY - 10 * gnd.scale;
      const ratio = Math.max(0, Math.min(1, obs.hp / Math.max(1, obs.maxHp)));
      ctx.fillStyle = 'rgba(10, 14, 24, 0.88)';
      ctx.fillRect(bx - 1, by - 1, bw + 2, bh + 2);
      ctx.fillStyle = ratio > 0.5 ? '#fbbf24' : '#f87171';
      ctx.fillRect(bx, by, bw * ratio, bh);
    }

    ctx.restore();
  }

  private hexToRgba(hex: string, alpha: number): string {
    const clean = hex.replace('#', '');
    const num = parseInt(clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean, 16);
    const r = (num >> 16) & 255;
    const g = (num >> 8) & 255;
    const b = num & 255;
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }

  private renderStylizedTacticalAim(p1: Fighter, slotIdx: number) {
    const mv = p1.moves[slotIdx];
    if (!mv) return;
    const ctx = this.ctx;
    const origin = this.worldToScreen(p1.x, p1.z, 10);
    const ang = this.aimAngle;
    const cosA = Math.cos(ang);
    const sinA = Math.sin(ang);
    const pal = fxOf(mv.type).c;
    const colCore = pal[0];
    const colMain = pal[1];
    const colDark = pal[2];
    const pulse = 0.85 + Math.sin(this.time * 10) * 0.15;

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    if (mv.aimType === 'line' || mv.aimType === 'beam') {
      const isBeam = mv.aimType === 'beam';
      const ray = raycastObstacles(p1.x + cosA * 26, p1.z + sinA * 20, ang, mv.range || 520, this.obstacles);
      const effRange = ray.range;
      const endWorldX = p1.x + cosA * effRange;
      const endWorldZ = p1.z + sinA * effRange;
      const endPt = this.worldToScreen(endWorldX, endWorldZ, 10);

      const halfW = isBeam ? 36 : 18;
      const perpX = -sinA * halfW;
      const perpZ = cosA * halfW;

      const pL0 = this.worldToScreen(p1.x + perpX, p1.z + perpZ, 10);
      const pR0 = this.worldToScreen(p1.x - perpX, p1.z - perpZ, 10);
      const pL1 = this.worldToScreen(endWorldX + perpX, endWorldZ + perpZ, 10);
      const pR1 = this.worldToScreen(endWorldX - perpX, endWorldZ - perpZ, 10);

      // Sleek elongated rectangle corridor
      const grad = ctx.createLinearGradient(origin.x, origin.y, endPt.x, endPt.y);
      grad.addColorStop(0, this.hexToRgba(colMain, isBeam ? 0.18 : 0.14));
      grad.addColorStop(0.75, this.hexToRgba(colMain, isBeam ? 0.36 : 0.28));
      grad.addColorStop(1, this.hexToRgba(colCore, isBeam ? 0.50 : 0.36));

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(pL0.x, pL0.y);
      ctx.lineTo(pL1.x, pL1.y);
      ctx.lineTo(pR1.x, pR1.y);
      ctx.lineTo(pR0.x, pR0.y);
      ctx.closePath();
      ctx.fill();

      // Side rails
      ctx.strokeStyle = this.hexToRgba(colCore, 0.85 * pulse);
      ctx.lineWidth = (isBeam ? 2.6 : 1.8) * this.zoom;
      ctx.beginPath();
      ctx.moveTo(pL0.x, pL0.y);
      ctx.lineTo(pL1.x, pL1.y);
      ctx.lineTo(pR1.x, pR1.y);
      ctx.lineTo(pR0.x, pR0.y);
      ctx.stroke();

      // Animated directional chevrons inside the rectangle
      const steps = isBeam ? 5 : 4;
      const flow = (this.time * 2.4) % 1;
      for (let s = 0; s < steps; s++) {
        const frac = (s + flow) / steps;
        if (frac < 0.12 || frac > 0.94) continue;
        const d = effRange * frac;
        const cPt = this.worldToScreen(p1.x + cosA * d, p1.z + sinA * d, 10);
        const wSide = halfW * 0.56;
        const tipPt = this.worldToScreen(p1.x + cosA * (d + 16), p1.z + sinA * (d + 16), 10);
        const lWing = this.worldToScreen(p1.x + cosA * (d - 6) - sinA * wSide, p1.z + sinA * (d - 6) + cosA * wSide, 10);
        const rWing = this.worldToScreen(p1.x + cosA * (d - 6) + sinA * wSide, p1.z + sinA * (d - 6) - cosA * wSide, 10);

        ctx.strokeStyle = this.hexToRgba('#ffffff', (1 - Math.abs(frac - 0.55)) * 0.72);
        ctx.lineWidth = (isBeam ? 2.4 : 1.8) * this.zoom;
        ctx.beginPath();
        ctx.moveTo(lWing.x, lWing.y);
        ctx.lineTo(tipPt.x, tipPt.y);
        ctx.lineTo(rWing.x, rWing.y);
        ctx.stroke();
        void cPt;
      }

      if (isBeam) {
        ctx.strokeStyle = this.hexToRgba('#ffffff', 0.85);
        ctx.lineWidth = 3.2 * this.zoom;
        ctx.beginPath();
        ctx.moveTo(origin.x, origin.y);
        ctx.lineTo(endPt.x, endPt.y);
        ctx.stroke();
      }

      // End reticle cap
      ctx.fillStyle = this.hexToRgba(colCore, 0.35);
      ctx.strokeStyle = ray.hitObstacle ? '#fb7185' : colCore;
      ctx.lineWidth = 2.2 * this.zoom;
      ctx.beginPath();
      ctx.ellipse(endPt.x, endPt.y, (isBeam ? 22 : 14) * this.zoom, (isBeam ? 17 : 11) * this.zoom, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (mv.aimType === 'wave') {
      const wHalf = mv.special.waveWidth || 72;
      const range = mv.range || 580;
      const perpX = -sinA * wHalf;
      const perpZ = cosA * wHalf;
      const endX = p1.x + cosA * range;
      const endZ = p1.z + sinA * range;

      const pL0 = this.worldToScreen(p1.x + perpX, p1.z + perpZ, 8);
      const pR0 = this.worldToScreen(p1.x - perpX, p1.z - perpZ, 8);
      const pL1 = this.worldToScreen(endX + perpX, endZ + perpZ, 8);
      const pR1 = this.worldToScreen(endX - perpX, endZ - perpZ, 8);
      const midEnd = this.worldToScreen(endX + cosA * 28, endZ + sinA * 28, 8);

      const grad = ctx.createLinearGradient(origin.x, origin.y, midEnd.x, midEnd.y);
      grad.addColorStop(0, this.hexToRgba(colDark, 0.14));
      grad.addColorStop(0.6, this.hexToRgba(colMain, 0.30));
      grad.addColorStop(1, this.hexToRgba(colCore, 0.45));

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(pL0.x, pL0.y);
      ctx.lineTo(pL1.x, pL1.y);
      ctx.quadraticCurveTo(midEnd.x, midEnd.y, pR1.x, pR1.y);
      ctx.lineTo(pR0.x, pR0.y);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = this.hexToRgba(colCore, 0.88);
      ctx.lineWidth = 2.4 * this.zoom;
      ctx.beginPath();
      ctx.moveTo(pL0.x, pL0.y);
      ctx.lineTo(pL1.x, pL1.y);
      ctx.quadraticCurveTo(midEnd.x, midEnd.y, pR1.x, pR1.y);
      ctx.lineTo(pR0.x, pR0.y);
      ctx.stroke();

      // Animated curved wave crests sweeping forward
      const wavePhase = (this.time * 1.9) % 1;
      for (let k = 0; k < 3; k++) {
        const f = ((k / 3 + wavePhase) % 1);
        const d = 40 + (range - 50) * f;
        const cL = this.worldToScreen(p1.x + cosA * d + perpX * 0.85, p1.z + sinA * d + perpZ * 0.85, 8);
        const cR = this.worldToScreen(p1.x + cosA * d - perpX * 0.85, p1.z + sinA * d - perpZ * 0.85, 8);
        const cMid = this.worldToScreen(p1.x + cosA * (d + 28), p1.z + sinA * (d + 28), 8);
        ctx.strokeStyle = this.hexToRgba('#ffffff', (1 - f) * 0.72 + 0.18);
        ctx.lineWidth = 2.2 * this.zoom;
        ctx.beginPath();
        ctx.moveTo(cL.x, cL.y);
        ctx.quadraticCurveTo(cMid.x, cMid.y, cR.x, cR.y);
        ctx.stroke();
      }
    } else if (mv.aimType === 'fan' || mv.aimType === 'melee') {
      const isMelee = mv.aimType === 'melee';
      const range = mv.range || (isMelee ? 155 : 460);
      // Quarter-circle (~85-100 deg) for melee cleave, crisp fan wedge matching spreadDeg (min 46 deg visual) for fan
      const deg = isMelee ? 96 : Math.max(46, mv.spreadDeg || 52);
      const spreadRad = (deg * Math.PI) / 180;
      const half = spreadRad * 0.5;
      const arcSteps = 18;

      const pts: Array<{ x: number; y: number }> = [];
      for (let i = 0; i <= arcSteps; i++) {
        const a = ang - half + (i / arcSteps) * spreadRad;
        pts.push(this.worldToScreen(p1.x + Math.cos(a) * range, p1.z + Math.sin(a) * range, 10));
      }

      const endMid = this.worldToScreen(p1.x + cosA * range, p1.z + sinA * range, 10);
      const grad = ctx.createRadialGradient(
        origin.x,
        origin.y,
        8 * this.zoom,
        origin.x,
        origin.y,
        Math.max(40, Math.hypot(endMid.x - origin.x, endMid.y - origin.y))
      );
      grad.addColorStop(0, this.hexToRgba(colMain, isMelee ? 0.16 : 0.10));
      grad.addColorStop(0.7, this.hexToRgba(colMain, isMelee ? 0.34 : 0.24));
      grad.addColorStop(1, this.hexToRgba(colCore, isMelee ? 0.54 : 0.38));

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(origin.x, origin.y);
      for (const pt of pts) ctx.lineTo(pt.x, pt.y);
      ctx.closePath();
      ctx.fill();

      // Glowing outer arc & side edges
      ctx.strokeStyle = this.hexToRgba(colCore, 0.92 * pulse);
      ctx.lineWidth = (isMelee ? 3.2 : 2.2) * this.zoom;
      ctx.beginPath();
      ctx.moveTo(origin.x, origin.y);
      for (const pt of pts) ctx.lineTo(pt.x, pt.y);
      ctx.closePath();
      ctx.stroke();

      if (isMelee) {
        // Inner crescent cleave ring for tactile melee clarity
        const innerR = range * 0.62;
        ctx.strokeStyle = this.hexToRgba('#ffffff', 0.72);
        ctx.lineWidth = 2.2 * this.zoom;
        ctx.beginPath();
        for (let i = 0; i <= arcSteps; i++) {
          const a = ang - half * 0.85 + (i / arcSteps) * spreadRad * 0.85;
          const ip = this.worldToScreen(p1.x + Math.cos(a) * innerR, p1.z + Math.sin(a) * innerR, 10);
          if (i === 0) ctx.moveTo(ip.x, ip.y);
          else ctx.lineTo(ip.x, ip.y);
        }
        ctx.stroke();
      } else {
        // Projectile trajectory rays inside the fan sector
        const count = mv.count || 3;
        const realSpread = ((mv.spreadDeg || 45) * Math.PI) / 180;
        const realHalf = realSpread * 0.5;
        for (let i = 0; i < count; i++) {
          const t = count === 1 ? 0.5 : i / (count - 1);
          const rAng = ang - realHalf + t * realSpread;
          const rEnd = this.worldToScreen(p1.x + Math.cos(rAng) * range, p1.z + Math.sin(rAng) * range, 10);
          ctx.strokeStyle = this.hexToRgba('#ffffff', 0.65);
          ctx.lineWidth = 1.6 * this.zoom;
          ctx.setLineDash([7, 6]);
          ctx.beginPath();
          ctx.moveTo(origin.x, origin.y);
          ctx.lineTo(rEnd.x, rEnd.y);
          ctx.stroke();
          ctx.setLineDash([]);

          ctx.fillStyle = colCore;
          ctx.beginPath();
          ctx.arc(rEnd.x, rEnd.y, 4 * this.zoom, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else if (mv.aimType === 'zone') {
      const dist = Math.min(mv.range || 440, Math.max(70, this.aimDist));
      const zPt = this.worldToScreen(p1.x + cosA * dist, p1.z + sinA * dist, 6);
      const zr = (mv.radius || 115) * zPt.scale;

      // Tether line from caster to AoE target
      ctx.strokeStyle = this.hexToRgba(colCore, 0.55);
      ctx.lineWidth = 1.8 * this.zoom;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.moveTo(origin.x, origin.y);
      ctx.lineTo(zPt.x, zPt.y);
      ctx.stroke();
      ctx.setLineDash([]);

      // Ground radial fill
      const radGrad = ctx.createRadialGradient(zPt.x, zPt.y, zr * 0.15, zPt.x, zPt.y, zr);
      radGrad.addColorStop(0, this.hexToRgba(colCore, 0.36));
      radGrad.addColorStop(0.7, this.hexToRgba(colMain, 0.22));
      radGrad.addColorStop(1, this.hexToRgba(colMain, 0.08));

      ctx.fillStyle = radGrad;
      ctx.beginPath();
      ctx.ellipse(zPt.x, zPt.y, zr, zr * 0.76, 0, 0, Math.PI * 2);
      ctx.fill();

      // Rotating segmented outer ring
      ctx.strokeStyle = this.hexToRgba(colCore, 0.92);
      ctx.lineWidth = 2.4 * this.zoom;
      const rot = this.time * 2.2;
      for (let seg = 0; seg < 4; seg++) {
        const a0 = rot + (seg * Math.PI) / 2 + 0.14;
        const a1 = rot + ((seg + 1) * Math.PI) / 2 - 0.14;
        ctx.beginPath();
        ctx.ellipse(zPt.x, zPt.y, zr, zr * 0.76, 0, a0, a1);
        ctx.stroke();
      }

      // Inner reticle crosshair
      ctx.strokeStyle = this.hexToRgba('#ffffff', 0.75);
      ctx.lineWidth = 1.6 * this.zoom;
      ctx.beginPath();
      ctx.ellipse(zPt.x, zPt.y, zr * 0.45, zr * 0.45 * 0.76, 0, 0, Math.PI * 2);
      ctx.moveTo(zPt.x - 10 * this.zoom, zPt.y);
      ctx.lineTo(zPt.x + 10 * this.zoom, zPt.y);
      ctx.moveTo(zPt.x, zPt.y - 8 * this.zoom);
      ctx.lineTo(zPt.x, zPt.y + 8 * this.zoom);
      ctx.stroke();
    }

    ctx.restore();
  }

  private ensureLobbyBackdropCache(): HTMLCanvasElement | null {
    if (
      this.lobbyBackdropCache &&
      this.lobbyBackdropW === this.viewW &&
      this.lobbyBackdropH === this.viewH
    ) {
      return this.lobbyBackdropCache;
    }
    const c = document.createElement('canvas');
    // Half-resolution cached overlay is silky-smooth for soft gradients and 4x faster to blit!
    const w = Math.max(160, Math.round(this.viewW * 0.5));
    const h = Math.max(120, Math.round(this.viewH * 0.5));
    c.width = w;
    c.height = h;
    const g = c.getContext('2d');
    if (!g) return null;

    g.fillStyle = 'rgba(6, 10, 22, 0.22)';
    g.fillRect(0, 0, w, h);

    const cx = w * 0.5;
    const cy = h * 0.5;
    const outerR = Math.hypot(cx, cy) * 1.05;
    const vig = g.createRadialGradient(cx, cy, outerR * 0.28, cx, cy, outerR);
    vig.addColorStop(0, 'rgba(6, 10, 22, 0.04)');
    vig.addColorStop(0.65, 'rgba(6, 10, 22, 0.24)');
    vig.addColorStop(1, 'rgba(4, 7, 16, 0.58)');
    g.fillStyle = vig;
    g.fillRect(0, 0, w, h);

    const heroX = w * 0.5;
    const heroY = h * 0.65;
    const heroScale = Math.max(0.54, Math.min(1.16, Math.min(this.viewW / 1080, this.viewH / 620))) * 0.5;
    const haloGrad = g.createRadialGradient(
      heroX,
      heroY - 76 * heroScale,
      14 * heroScale,
      heroX,
      heroY - 70 * heroScale,
      195 * heroScale
    );
    haloGrad.addColorStop(0, 'rgba(250, 204, 21, 0.22)');
    haloGrad.addColorStop(0.45, 'rgba(15, 23, 42, 0.36)');
    haloGrad.addColorStop(1, 'rgba(15, 23, 42, 0)');
    g.fillStyle = haloGrad;
    g.beginPath();
    g.arc(heroX, heroY - 70 * heroScale, 195 * heroScale, 0, Math.PI * 2);
    g.fill();

    this.lobbyBackdropCache = c;
    this.lobbyBackdropW = this.viewW;
    this.lobbyBackdropH = this.viewH;
    return c;
  }

  private getBakedGrassPatch(w: number, h: number): HTMLCanvasElement | null {
    const key = `${Math.round(w)}x${Math.round(h)}`;
    const existing = this.grassPatchCache.get(key);
    if (existing) return existing;

    const grassTuft = this.stadium.cutouts.get('grass_tuft');
    const padX = 24;
    const padY = 26;
    const cw = Math.max(32, Math.round(w + padX * 2));
    const ch = Math.max(32, Math.round(h * 0.86 + padY * 2));
    const c = document.createElement('canvas');
    c.width = cw;
    c.height = ch;
    const g = c.getContext('2d');
    if (!g) return null;
    g.imageSmoothingEnabled = false;

    const pw = w;
    const ph = h * 0.86;
    g.fillStyle = 'rgba(18, 49, 25, 0.78)';
    g.fillRect(padX, padY + 3, Math.round(pw), Math.round(ph));

    const cols = Math.max(4, Math.round(w / 46));
    const rows = Math.max(3, Math.round(h / 40));
    const tuftW = Math.max(26, (pw / cols) * 1.32);
    const tuftH = tuftW * (16 / 18);

    for (let r = 0; r < rows; r++) {
      const stagger = r % 2 === 1 ? (pw / cols) * 0.45 : 0;
      const count = r % 2 === 1 ? cols - 1 : cols;
      for (let col = 0; col < count; col++) {
        const cx = padX + ((col + 0.5) / cols) * pw + stagger;
        const cy = padY + ((r + 0.72) / rows) * ph;
        if (grassTuft) {
          g.drawImage(
            grassTuft,
            Math.round(cx - tuftW * 0.5),
            Math.round(cy - tuftH * 0.78),
            Math.round(tuftW),
            Math.round(tuftH)
          );
        } else {
          g.fillStyle = '#2e7a37';
          g.fillRect(
            Math.round(cx - tuftW * 0.4),
            Math.round(cy - tuftH * 0.6),
            Math.round(tuftW * 0.8),
            Math.round(tuftH * 0.6)
          );
        }
      }
    }

    this.grassPatchCache.set(key, c);
    return c;
  }

  private renderLobbyScene() {
    if (this.animatedLobbyBg) {
      this.renderBattleScene();
    } else {
      this.renderExactStadiumImage();
    }

    const ctx = this.ctx;
    ctx.save();

    const backdrop = this.ensureLobbyBackdropCache();
    if (backdrop) {
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(backdrop, 0, 0, this.viewW, this.viewH);
    }

    // Foreground Hero Showcase: Player's Chosen Pokémon in large centerpiece scale
    const heroX = this.viewW * 0.5;
    const heroY = this.viewH * 0.65;
    const heroScale = Math.max(0.54, Math.min(1.16, Math.min(this.viewW / 1080, this.viewH / 620)));
    const pulse = 1 + Math.sin(this.time * 2.8) * 0.03;

    // Ground shadow + glowing golden pedestal ring
    ctx.fillStyle = 'rgba(0, 0, 0, 0.52)';
    ctx.beginPath();
    ctx.ellipse(heroX, heroY + 14 * heroScale, 114 * heroScale, 42 * heroScale, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(250, 204, 21, 0.16)';
    ctx.beginPath();
    ctx.ellipse(heroX, heroY + 8 * heroScale, 98 * heroScale * pulse, 36 * heroScale * pulse, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(250, 204, 21, 0.92)';
    ctx.lineWidth = Math.max(2.4, 3.2 * heroScale);
    ctx.beginPath();
    ctx.ellipse(heroX, heroY + 8 * heroScale, 96 * heroScale, 35 * heroScale, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.lineWidth = Math.max(1.2, 1.5 * heroScale);
    ctx.beginPath();
    ctx.ellipse(heroX, heroY + 8 * heroScale, 76 * heroScale, 27 * heroScale, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Gently compress giant/tiny height ratios on the pedestal so tiny Pokémon stay clear and huge Pokémon fit nicely
    const rawH = getPokemonHeightScale(this.p1Dex);
    const pedestalH = 0.78 + (rawH - 0.55) * 0.42;
    const lobbySpriteScale = (3.45 * heroScale * pedestalH) / Math.max(0.4, rawH);

    renderPokemonSprite(
      ctx,
      this.p1Dex,
      this.p1Shiny,
      heroX,
      heroY + 10 * heroScale,
      lobbySpriteScale,
      Math.cos(this.lobbyAngle),
      Math.sin(this.lobbyAngle),
      this.time,
      'IDLE',
      0
    );

    ctx.restore();
  }

  private renderBattleScene() {
    const ctx = this.ctx;
    ctx.save();
    if (this.screenShakeEnabled && this.shakeTime > 0) {
      ctx.translate((Math.random() - 0.5) * this.shakeAmp * 2, (Math.random() - 0.5) * this.shakeAmp * 2);
    }

    this.renderExactStadiumImage();

    if (this.impactFlashEnabled && this.ultDim > 0) {
      ctx.fillStyle = `rgba(6, 8, 20, ${Math.min(0.6, this.ultDim)})`;
      ctx.fillRect(-40, -40, this.viewW + 80, this.viewH + 80);
    }

    // Render cached pixel-art tall grass stealth patches (1 drawImage per visible patch + frustum culling)
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    for (let idx = 0; idx < this.grassPatches.length; idx++) {
      const gp = this.grassPatches[idx];
      const sp = this.worldToScreen(gp.x, gp.z, 0);
      const baked = this.getBakedGrassPatch(gp.w, gp.h);
      if (!baked) continue;
      const dw = baked.width * sp.scale;
      const dh = baked.height * sp.scale;
      const x0 = sp.x - dw * 0.5;
      const y0 = sp.y - dh * 0.5;
      if (x0 + dw < -20 || x0 > this.viewW + 20 || y0 + dh < -20 || y0 > this.viewH + 20) continue;
      const sway = gp.rustle > 0.05 ? Math.sin(this.time * 24 + idx) * 4.5 * gp.rustle * sp.scale : 0;
      ctx.drawImage(baked, Math.round(x0 + sway), Math.round(y0), Math.round(dw), Math.round(dh));
    }
    ctx.restore();

    const p1 = this.fighters[0];
    if (p1 && this.aimingSlot !== null) {
      this.renderStylizedTacticalAim(p1, this.aimingSlot);
    }

    for (const ef of this.effects) {
      if (ef.style === 'zone') renderZoneFX(ctx, this, ef, this.worldToScreen);
      else if (ef.style === 'vortex') renderVortexFX(ctx, this, ef, this.worldToScreen);
    }
    renderRings(ctx, this, this.worldToScreen, this.viewW, this.viewH);

    const renderables = this.renderables;
    renderables.length = 0;
    for (let i = 0; i < this.fighters.length; i++) renderables.push({ kind: 'fighter', z: this.fighters[i].z, data: this.fighters[i] });
    for (let i = 0; i < this.projectiles.length; i++) renderables.push({ kind: 'proj', z: this.projectiles[i].z, data: this.projectiles[i] });
    for (let i = 0; i < this.arenaItems.length; i++) renderables.push({ kind: 'item', z: this.arenaItems[i].z, data: this.arenaItems[i] });
    for (let i = 0; i < this.obstacles.length; i++) {
      const obs = this.obstacles[i];
      if (this.stadium.cutouts.has(obs.kind)) {
        renderables.push({ kind: 'obstacle', z: obs.z, data: obs });
      }
    }
    renderables.sort((a, b) => a.z - b.z);

    if (this.graphicsQuality !== 'low') {
      for (const ai of this.afterimages) {
        const sp = this.worldToScreen(ai.x, ai.z, ai.y);
        ctx.save();
        ctx.globalAlpha = Math.max(0, ai.alpha * 0.52);
        renderPokemonSprite(ctx, ai.dex, ai.isShiny, sp.x, sp.y, sp.scale * 1.18, ai.dirX, ai.dirZ, this.time, 'DASH', 0);
        ctx.restore();
      }
    }

    const isFfa = this.fighters.length > 2 && !this.fighters.some((f) => f.isDummy) && !this.mpActive;

    for (const item of renderables) {
      if (item.kind === 'fighter') {
        const f = item.data;
        const gnd = this.worldToScreen(f.x, f.z, 0);
        const pos = this.worldToScreen(f.x, f.z, f.y);
        const inGrass = f.state !== 'KO' && this.isFighterInGrass(f);
        const rivalIdx = this.fighters.indexOf(f) - 1;
        const vScale = f.visualScale || 1;
        const isLobbyDemo = this.screen === 'LOBBY';
        const ringColor = isLobbyDemo
          ? f.teamId === 'ally'
            ? 'rgba(56, 189, 248, 0.88)'
            : 'rgba(251, 113, 133, 0.88)'
          : f.isPlayer
          ? 'rgba(226, 232, 240, 0.90)'
          : f.isRemotePlayer && f.teamId === 'ally'
          ? '#34d399'
          : f.isBoss
          ? '#fb923c'
          : f.isDummy
          ? f.dummyKind === 'armored'
            ? '#94a3b8'
            : f.dummyKind === 'moving'
            ? '#2dd4bf'
            : '#facc15'
          : isFfa && rivalIdx >= 0
          ? RIVAL_ACCENTS[rivalIdx % RIVAL_ACCENTS.length]
          : 'rgba(248, 113, 113, 0.78)';

        ctx.save();
        if (f.state === 'KO') {
          ctx.globalAlpha = isFfa ? 0.25 : 0.65;
        } else if (inGrass) {
          ctx.globalAlpha = f.isPlayer || f.teamId === 'ally' ? 0.62 : 0.35;
        }

        const drawDex = f.megaActive && f.megaIsOfficial ? f.megaDisplayDex : f.dex;
        const drawForm = f.megaActive && f.megaIsOfficial ? f.megaFormId : null;
        const drawPokeApi = f.megaActive && f.megaIsOfficial ? f.megaPokeApiId : null;
        const heightFootprint = f.isDummy ? 1 : getPokemonHeightScale(drawDex, drawPokeApi);
        const footScale = vScale * (0.65 + heightFootprint * 0.38);

        ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
        ctx.beginPath();
        ctx.ellipse(gnd.x, gnd.y + 4, 24 * footScale * gnd.scale, 10 * footScale * gnd.scale, 0, 0, Math.PI * 2);
        ctx.fill();

        if (f.isBoss) {
          const pulse = 1 + Math.sin(this.time * 6) * 0.08;
          ctx.fillStyle = f.hp <= f.maxHp * 0.5 ? 'rgba(239, 68, 68, 0.34)' : 'rgba(251, 146, 60, 0.25)';
          ctx.beginPath();
          ctx.ellipse(gnd.x, gnd.y + 4, 38 * footScale * pulse * gnd.scale, 17 * footScale * pulse * gnd.scale, 0, 0, Math.PI * 2);
          ctx.fill();
        }

        if (f.megaActive) {
          const pulse = 1 + Math.sin(this.time * 8) * 0.08;
          ctx.fillStyle = 'rgba(217, 70, 239, 0.24)';
          ctx.beginPath();
          ctx.ellipse(gnd.x, gnd.y + 4, 44 * footScale * pulse * gnd.scale, 19 * footScale * pulse * gnd.scale, 0, 0, Math.PI * 2);
          ctx.fill();

          ctx.strokeStyle = '#e879f9';
          ctx.lineWidth = Math.max(2, 2.6 * gnd.scale);
          ctx.beginPath();
          ctx.ellipse(gnd.x, gnd.y + 4, 36 * footScale * pulse * gnd.scale, 16 * footScale * pulse * gnd.scale, 0, 0, Math.PI * 2);
          ctx.stroke();

          // Orbiting Mega-Stone prism sparks
          for (let oi = 0; oi < 3; oi++) {
            const ang = this.time * 4.2 + (oi * Math.PI * 2) / 3;
            const ox = pos.x + Math.cos(ang) * 32 * footScale * pos.scale;
            const oy = pos.y - 26 * footScale * pos.scale + Math.sin(ang) * 14 * footScale * pos.scale;
            ctx.fillStyle = oi % 2 === 0 ? '#f0abfc' : '#38bdf8';
            ctx.beginPath();
            ctx.arc(ox, oy, Math.max(2.4, 3.2 * pos.scale), 0, Math.PI * 2);
            ctx.fill();
          }
        }

        ctx.strokeStyle = ringColor;
        ctx.lineWidth = Math.max(1.8, 2.4 * gnd.scale);
        ctx.beginPath();
        ctx.ellipse(gnd.x, gnd.y + 4, 29 * footScale * gnd.scale, 13 * footScale * gnd.scale, 0, 0, Math.PI * 2);
        ctx.stroke();

        renderChargeAura(ctx, this, f, gnd);
        if (f.isDummy) {
          renderDummySprite(
            ctx,
            pos.x,
            pos.y,
            pos.scale * 1.15,
            this.time,
            f.dummyKind || 'static',
            f.state,
            f.hurtFlash
          );
        } else {
          const megaScaleBoost = f.megaActive ? 1.1 : 1;
          renderPokemonSprite(
            ctx,
            drawDex,
            f.isShiny,
            pos.x,
            pos.y,
            pos.scale * 1.22 * vScale * megaScaleBoost,
            f.dirX,
            f.dirZ,
            this.time,
            f.state,
            f.hurtFlash,
            drawForm,
            drawPokeApi
          );
        }

        // Overhead mini HP bars & tags for Lobby Demo, FFA, Training Dummies, Bosses, and Remote Players
        if (
          (isLobbyDemo || (isFfa && !f.isPlayer) || f.isDummy || f.isBoss || f.isRemotePlayer) &&
          f.state !== 'KO' &&
          !inGrass
        ) {
          const bw = Math.max(52, (f.isBoss ? 86 : 62) * pos.scale);
          const bh = Math.max(5, (f.isBoss ? 7 : 5.5) * pos.scale);
          const bx = pos.x - bw * 0.5;
          const barHeightOffset = f.isDummy ? 78 : f.isBoss ? 108 : Math.round(70 * heightFootprint + 12);
          const by = pos.y - barHeightOffset * pos.scale;
          const ratio = Math.max(0, Math.min(1, f.hp / Math.max(1, f.maxHp)));
          ctx.fillStyle = 'rgba(10, 14, 24, 0.85)';
          ctx.fillRect(bx - 1, by - 1, bw + 2, bh + 2);
          ctx.fillStyle = ringColor;
          ctx.fillRect(bx, by, bw * ratio, bh);

          ctx.font = `700 ${Math.max(9, Math.round(10 * pos.scale))}px 'Chakra Petch', sans-serif`;
          ctx.textAlign = 'center';
          ctx.fillStyle = isLobbyDemo
            ? f.teamId === 'ally'
              ? '#bae6fd'
              : '#fecdd3'
            : f.isRemotePlayer && f.teamId === 'ally'
            ? '#6ee7b7'
            : f.isBoss
            ? '#fdba74'
            : '#f8fafc';
          if (isLobbyDemo) {
            ctx.fillText(
              `${f.megaActive ? f.megaName : f.pk.name}${f.isShiny ? ' ★' : ''}`,
              pos.x,
              by - 5 * pos.scale
            );
          } else if (f.isDummy) {
            const tag =
              f.dummyKind === 'armored'
                ? 'Blindado (DEF+)'
                : f.dummyKind === 'moving'
                ? 'Móvil'
                : 'Estático';
            ctx.fillText(tag, pos.x, by - 5 * pos.scale);
            if ((f.dummyTotalDmg || 0) > 0) {
              ctx.fillStyle = '#fbbf24';
              ctx.fillText(`Combo: ${f.dummyTotalDmg}`, pos.x, by + bh + 12 * pos.scale);
            }
          } else if (f.isRemotePlayer) {
            ctx.fillText(
              `${f.teamId === 'ally' ? '★ ' : ''}${f.remoteName || 'Jugador'}`,
              pos.x,
              by - 5 * pos.scale
            );
          } else if (f.isBoss) {
            ctx.fillText(`JEFE ${f.pk.name}`, pos.x, by - 5 * pos.scale);
          }
        }

        ctx.restore();
      } else if (item.kind === 'proj') {
        renderProjectileFX(ctx, this, item.data, this.worldToScreen, this.viewW, this.viewH);
      } else if (item.kind === 'item') {
        const it = item.data;
        const bob = Math.sin(this.time * 4.2 + it.bobSeed) * 5;
        const gnd = this.worldToScreen(it.x, it.z, 0);
        const pos = this.worldToScreen(it.x, it.z, 12 + bob);
        const isPotion = it.kind === 'potion';
        const auraCol = isPotion ? 'rgba(192, 132, 252, 0.45)' : 'rgba(74, 222, 128, 0.45)';
        const ringCol = isPotion ? '#c084fc' : '#4ade80';

        ctx.save();
        ctx.fillStyle = 'rgba(0, 0, 0, 0.36)';
        ctx.beginPath();
        ctx.ellipse(gnd.x, gnd.y + 3, 17 * gnd.scale, 7 * gnd.scale, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = auraCol;
        ctx.beginPath();
        ctx.ellipse(gnd.x, gnd.y + 2, 22 * gnd.scale, 9.5 * gnd.scale, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = ringCol;
        ctx.lineWidth = Math.max(1.5, 2 * gnd.scale);
        ctx.beginPath();
        ctx.ellipse(gnd.x, gnd.y + 2, 22 * gnd.scale, 9.5 * gnd.scale, 0, 0, Math.PI * 2);
        ctx.stroke();

        const spr = isPotion ? this.itemSprites.potion : this.itemSprites.ether;
        const drawSize = 42 * pos.scale;
        if (spr) {
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';
          ctx.drawImage(spr, pos.x - drawSize * 0.5, pos.y - drawSize * 0.72, drawSize, drawSize);
        } else {
          ctx.fillStyle = ringCol;
          ctx.beginPath();
          ctx.arc(pos.x, pos.y - 12 * pos.scale, 11 * pos.scale, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      } else {
        this.renderObstacleCutout(item.data);
      }
    }

    // Off-screen rival directional indicators on the expanded stadium
    const margin = 36;
    for (let fi = 1; fi < this.fighters.length; fi++) {
      const rf = this.fighters[fi];
      if (rf.state === 'KO') continue;
      const sp = this.worldToScreen(rf.x, rf.z, 24);
      if (sp.x >= 12 && sp.x <= this.viewW - 12 && sp.y >= 12 && sp.y <= this.viewH - 12) continue;
      const cx = this.viewW * 0.5;
      const cy = this.viewH * 0.5;
      const ang = Math.atan2(sp.y - cy, sp.x - cx);
      const ix = Math.max(margin, Math.min(this.viewW - margin, sp.x));
      const iy = Math.max(margin + 46, Math.min(this.viewH - margin - 46, sp.y));
      const col = isFfa ? RIVAL_ACCENTS[(fi - 1) % RIVAL_ACCENTS.length] : '#f87171';
      ctx.save();
      ctx.translate(ix, iy);
      ctx.rotate(ang);
      ctx.fillStyle = col;
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(10, 0);
      ctx.lineTo(-7, -6);
      ctx.lineTo(-4, 0);
      ctx.lineTo(-7, 6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    for (const ef of this.effects) {
      if (ef.style === 'slash') renderSlashFX(ctx, ef, this.worldToScreen);
      else if (ef.style === 'beam') renderBeamFX(ctx, this, ef, this.worldToScreen);
      else if (ef.style === 'nova') renderNovaFX(ctx, this, ef, this.worldToScreen);
      else if (ef.style === 'meteor') renderMeteorFX(ctx, this, ef, this.worldToScreen);
    }

    renderParticles(ctx, this, this.worldToScreen, this.viewW, this.viewH);

    if (this.popups.length > 0) {
      ctx.textAlign = 'center';
      for (let i = 0; i < this.popups.length; i++) {
        const pop = this.popups[i];
        const sp = this.worldToScreen(pop.x, pop.z, pop.y);
        if (sp.x < -120 || sp.x > this.viewW + 120 || sp.y < -60 || sp.y > this.viewH + 60) continue;
        ctx.font = `700 ${Math.max(10, Math.round(pop.size * sp.scale * (1 + Math.max(0, pop.life - 0.82) * 4)))}px 'Chakra Petch', sans-serif`;
        ctx.globalAlpha = Math.min(1, pop.life * 3);
        ctx.fillStyle = '#0b0f16';
        ctx.fillText(pop.text, sp.x + 1.5, sp.y + 1.5);
        ctx.fillStyle = pop.color;
        ctx.fillText(pop.text, sp.x, sp.y);
      }
      ctx.globalAlpha = 1;
    }

    if (this.impactFlashEnabled && this.flashAlpha > 0) {
      ctx.fillStyle = `rgba(255, 255, 255, ${this.flashAlpha})`;
      ctx.fillRect(0, 0, this.viewW, this.viewH);
    }

    ctx.restore();
  }
}
