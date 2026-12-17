import { getEvolutionTargets } from '../game/evolutions';
import { POKEDEX_MAP } from '../game/pokedex';
import { loadPokemonSprites } from '../game/sprites';
import { FOOD_MAP } from './foods';
import { sanctuaryAudio } from './sanctuaryAudio';
import {
  computeCreatureMood,
  getTimePhase,
  HABITATS_META,
  PERSONALITIES,
  TILE_SIZE,
  WORLD_H,
  WORLD_W,
} from './speciesMeta';
import {
  computeSanctuaryHarmony,
  createCreatureFromSpecies,
  GARDEN_PLOT_COORDS,
  getMaxSanctuaryCapacity,
  loadLocalSanctuary,
  saveLocalSanctuary,
} from './state';
import type {
  BehaviorState,
  GroundFoodItem,
  HabitatId,
  SanctuaryCreature,
  SanctuarySaveData,
  WeatherKind,
  WildVisitor,
} from './types';
import { spawnWildVisitor } from './visitorPool';
import {
  createWorldAssets,
  isLakeWaterTile,
  renderSanctuaryWorld,
  type FloatingParticle,
  type WorldAssets,
} from './worldRenderer';

export interface SanctuaryUiSnapshot {
  save: SanctuarySaveData;
  visitors: WildVisitor[];
  selectedCreatureUid: string | null;
  selectedVisitorUid: string | null;
  selectedPlotIdx: number | null;
  speedMult: 1 | 2;
  toast: { id: number; text: string } | null;
}

const WEATHERS: WeatherKind[] = ['soleado', 'lluvia', 'estelar', 'tormenta'];

export class SanctuaryEngine {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  assets: WorldAssets;

  save: SanctuarySaveData;
  visitors: WildVisitor[] = [];
  groundFoods: GroundFoodItem[] = [];
  particles: FloatingParticle[] = [];

  selectedCreatureUid: string | null = null;
  selectedVisitorUid: string | null = null;
  selectedPlotIdx: number | null = null;
  hoveredUid: string | null = null;
  hoveredPlotIdx: number | null = null;

  // Camera pan & zoom
  camX = 11 * TILE_SIZE;
  camY = 14 * TILE_SIZE;
  zoom = 1.0;
  targetCamX = 11 * TILE_SIZE;
  targetCamY = 14 * TILE_SIZE;
  targetZoom = 1.0;

  speedMult: 1 | 2 = 1;
  private rafId = 0;
  private lastTs = 0;
  private elapsedSec = 0;
  private uiEmitAcc = 0;
  private saveAcc = 0;
  private visitorSpawnTimer = 14;
  private harmonyIncomeAcc = 0;
  private autoFeederAcc = 0;
  private toastSeq = 0;
  private toast: { id: number; text: string } | null = null;
  private toastTimer = 0;

  // Dragging state
  private isDragging = false;
  private dragMoved = false;
  private dragStartX = 0;
  private dragStartY = 0;
  private camStartX = 0;
  private camStartY = 0;

  private listeners = new Set<(snap: SanctuaryUiSnapshot) => void>();
  private onPersistCallback?: (save: SanctuarySaveData) => void;

  constructor(canvas: HTMLCanvasElement, initialSave?: SanctuarySaveData) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
    this.assets = createWorldAssets();
    this.save = initialSave || loadLocalSanctuary();

    // Preload sprites for resident Pokémon
    for (const c of this.save.creatures) {
      void loadPokemonSprites(c.dex, c.isShiny);
    }

    // Spawn 1 welcoming initial wild visitor right away so the sanctuary feels alive immediately!
    this.spawnVisitorNow(true);
    this.bindInput();
    this.resize();
    window.addEventListener('resize', this.handleResize);
    this.rafId = requestAnimationFrame(this.loop);
  }

  setPersistCallback(cb: (save: SanctuarySaveData) => void) {
    this.onPersistCallback = cb;
  }

  replaceSave(nextSave: SanctuarySaveData) {
    this.save = nextSave;
    for (const c of this.save.creatures) {
      void loadPokemonSprites(c.dex, c.isShiny);
    }
    this.emitUi();
  }

  subscribe(cb: (snap: SanctuaryUiSnapshot) => void): () => void {
    this.listeners.add(cb);
    cb(this.getSnapshot());
    return () => this.listeners.delete(cb);
  }

  getSnapshot(): SanctuaryUiSnapshot {
    return {
      save: {
        ...this.save,
        creatures: [...this.save.creatures],
        plots: [...this.save.plots],
        goals: [...this.save.goals],
        inventory: { ...this.save.inventory },
        habitats: { ...this.save.habitats },
        amenities: { ...this.save.amenities },
      },
      visitors: [...this.visitors],
      selectedCreatureUid: this.selectedCreatureUid,
      selectedVisitorUid: this.selectedVisitorUid,
      selectedPlotIdx: this.selectedPlotIdx,
      speedMult: this.speedMult,
      toast: this.toast,
    };
  }

  private emitUi() {
    const snap = this.getSnapshot();
    this.listeners.forEach((fn) => fn(snap));
  }

  notify(text: string) {
    this.toastSeq += 1;
    this.toast = { id: this.toastSeq, text };
    this.toastTimer = 4.2;
    this.emitUi();
  }

  private persistNow() {
    saveLocalSanctuary(this.save);
    this.onPersistCallback?.(this.save);
  }

  setSpeed(speed: 1 | 2) {
    this.speedMult = speed;
    sanctuaryAudio.tap();
    this.emitUi();
  }

  focusHabitat(habId: HabitatId) {
    const meta = HABITATS_META[habId];
    this.targetCamX = meta.center.x;
    this.targetCamY = meta.center.y;
    sanctuaryAudio.tap();
  }

  focusCreature(uid: string) {
    const c = this.save.creatures.find((p) => p.uid === uid);
    if (!c) return;
    this.selectedCreatureUid = c.uid;
    this.selectedVisitorUid = null;
    this.selectedPlotIdx = null;
    this.targetCamX = c.x;
    this.targetCamY = c.y;
    sanctuaryAudio.tap();
    this.emitUi();
  }

  focusVisitor(uid: string) {
    const v = this.visitors.find((p) => p.uid === uid);
    if (!v) return;
    this.selectedVisitorUid = v.uid;
    this.selectedCreatureUid = null;
    this.selectedPlotIdx = null;
    this.targetCamX = v.x;
    this.targetCamY = v.y;
    sanctuaryAudio.tap();
    this.emitUi();
  }

  clearSelection() {
    this.selectedCreatureUid = null;
    this.selectedVisitorUid = null;
    this.selectedPlotIdx = null;
    this.emitUi();
  }

  setZoom(nextZoom: number) {
    this.targetZoom = Math.max(0.65, Math.min(1.65, nextZoom));
  }

  private spawnBurst(x: number, y: number, text: string, color: string, count = 4) {
    for (let i = 0; i < count; i++) {
      this.particles.push({
        x: x + (Math.random() - 0.5) * 28,
        y: y - 24 + (Math.random() - 0.5) * 14,
        vx: (Math.random() - 0.5) * 24,
        vy: -26 - Math.random() * 24,
        life: 1.1 + Math.random() * 0.45,
        maxLife: 1.4,
        text,
        color,
        size: 14,
      });
    }
  }

  private updateGoalProgress(goalId: string, delta: number, absoluteVal?: number) {
    for (const g of this.save.goals) {
      if (g.id !== goalId || g.claimed) continue;
      if (absoluteVal !== undefined) {
        g.progress = Math.max(g.progress, Math.min(g.target, absoluteVal));
      } else {
        g.progress = Math.min(g.target, g.progress + delta);
      }
    }
  }

  // --- Pet Care Actions ---

  renameCreature(uid: string, rawName: string) {
    const c = this.save.creatures.find((p) => p.uid === uid);
    if (!c) return;
    const cleaned = rawName.trim().slice(0, 18);
    if (!cleaned) return;
    c.nickname = cleaned;
    this.persistNow();
    this.emitUi();
  }

  petCreature(uid: string) {
    const c = this.save.creatures.find((p) => p.uid === uid);
    if (!c) return;
    sanctuaryAudio.unlock();
    sanctuaryAudio.pet();

    const pMeta = PERSONALITIES[c.personality];
    const now = Date.now();
    const cooldownOk = now - c.lastPetAt > 3500;
    c.lastPetAt = now;

    const happyGain = cooldownOk ? 12 : 4;
    const bondGain = Math.round((cooldownOk ? 6 : 2) * pMeta.bondBonus);
    c.happiness = Math.min(100, c.happiness + happyGain);
    c.bond = Math.min(100, c.bond + bondGain);
    c.emoteIcon = '♥';
    c.emoteTimer = 3.2;
    c.mood = computeCreatureMood(c);

    if (cooldownOk) {
      this.save.stats.totalPetted += 1;
      this.updateGoalProgress('goal_pet_3', 1);
      this.save.leaves += 3;
    }

    this.spawnBurst(c.x, c.y, '♥', '#fb7185', 5);
    this.persistNow();
    this.emitUi();
  }

  playWithCreature(uid: string) {
    const c = this.save.creatures.find((p) => p.uid === uid);
    if (!c) return;
    sanctuaryAudio.unlock();
    if (c.energy < 14) {
      this.notify(`${c.nickname} está cansado y prefiere descansar un poco.`);
      return;
    }
    sanctuaryAudio.play();

    const pMeta = PERSONALITIES[c.personality];
    c.lastPlayAt = Date.now();
    c.energy = Math.max(0, c.energy - 12);
    c.hunger = Math.max(0, c.hunger - 5);
    c.happiness = Math.min(100, c.happiness + (c.personality === 'jugueton' ? 22 : 16));
    c.bond = Math.min(100, c.bond + Math.round(7 * pMeta.bondBonus));
    c.behavior = 'jugando';
    c.stateTimer = 7;
    c.emoteIcon = '♪';
    c.emoteTimer = 4;
    c.mood = computeCreatureMood(c);
    this.save.leaves += 5;

    this.spawnBurst(c.x, c.y, '♪', '#fbbf24', 5);
    this.persistNow();
    this.emitUi();
  }

  restCreature(uid: string) {
    const c = this.save.creatures.find((p) => p.uid === uid);
    if (!c) return;
    sanctuaryAudio.tap();
    c.behavior = 'durmiendo';
    c.stateTimer = 12;
    c.energy = Math.min(100, c.energy + 20);
    c.emoteIcon = 'zZ';
    c.emoteTimer = 5;
    c.targetX = c.x;
    c.targetY = c.y;
    c.mood = computeCreatureMood(c);
    this.spawnBurst(c.x, c.y, 'zZ', '#818cf8', 3);
    this.persistNow();
    this.emitUi();
  }

  feedCreature(uid: string, foodId: string) {
    const c = this.save.creatures.find((p) => p.uid === uid);
    const food = FOOD_MAP.get(foodId);
    if (!c || !food) return;
    const stock = this.save.inventory[foodId] || 0;
    if (stock <= 0) {
      this.notify(`No te queda ${food.name}. Cultívalo o consíguelo en la Despensa.`);
      return;
    }
    sanctuaryAudio.unlock();
    this.save.inventory[foodId] = stock - 1;

    const isFav = c.favoriteFoodId === foodId;
    const isLikedCat = c.likedCategory === food.category;
    const mult = isFav ? 1.55 : isLikedCat ? 1.22 : 1.0;

    c.hunger = Math.min(100, c.hunger + Math.round(food.hungerRestore * mult));
    c.happiness = Math.min(100, c.happiness + Math.round(food.happinessBoost * mult));
    c.energy = Math.min(100, c.energy + Math.round(food.energyBoost * mult));
    c.bond = Math.min(100, c.bond + (isFav ? 12 : isLikedCat ? 7 : 4));
    c.behavior = 'comiendo';
    c.stateTimer = 4.5;
    c.emoteIcon = isFav ? '★' : '♥';
    c.emoteTimer = 4;
    c.mood = computeCreatureMood(c);

    // Drop brief visual food item right beside the creature
    this.groundFoods.push({
      id: `gf_${Date.now()}_${Math.random()}`,
      foodId,
      x: c.x + (c.dirX >= 0 ? 18 : -18),
      y: c.y + 4,
      targetCreatureUid: c.uid,
      createdAt: this.elapsedSec,
    });

    this.save.stats.totalFed += 1;
    this.updateGoalProgress('goal_feed_3', 1);
    this.save.leaves += isFav ? 10 : 4;

    sanctuaryAudio.feed(isFav);
    this.spawnBurst(c.x, c.y, isFav ? '★' : '♥', isFav ? '#facc15' : '#4ade80', isFav ? 6 : 4);
    if (isFav) {
      this.notify(`¡A ${c.nickname} le fascina ${food.name}! (+Vínculo extra)`);
    }
    this.persistNow();
    this.emitUi();
  }

  assignCreatureHabitat(uid: string, habitatId: HabitatId) {
    const c = this.save.creatures.find((p) => p.uid === uid);
    if (!c) return;
    sanctuaryAudio.tap();
    c.assignedHabitat = habitatId;
    const dest = this.pickWalkablePointInHabitat(habitatId);
    c.targetX = dest.x;
    c.targetY = dest.y;
    c.behavior = 'explorando';
    c.stateTimer = 6;
    c.mood = computeCreatureMood(c);
    if (habitatId === c.preferredHabitat) {
      c.happiness = Math.min(100, c.happiness + 10);
      this.spawnBurst(c.x, c.y, '♥', '#4ade80', 4);
      this.notify(`${c.nickname} se dirige encantado a ${HABITATS_META[habitatId].name}.`);
    }
    this.persistNow();
    this.emitUi();
  }

  evolveCreature(uid: string) {
    const c = this.save.creatures.find((p) => p.uid === uid);
    if (!c) return;
    const targets = getEvolutionTargets(c.dex);
    if (targets.length === 0 || c.bond < 80) return;

    const nextDex = targets[Math.floor(Math.random() * targets.length)];
    const oldSp = POKEDEX_MAP.get(c.dex);
    const nextSp = POKEDEX_MAP.get(nextDex);
    if (!nextSp) return;

    if (c.nickname === oldSp?.name) {
      c.nickname = nextSp.name;
    }
    c.dex = nextDex;
    c.happiness = 100;
    c.energy = 100;
    c.emoteIcon = '★';
    c.emoteTimer = 5;
    if (!this.save.discoveredDexes.includes(nextDex)) {
      this.save.discoveredDexes.push(nextDex);
      this.updateGoalProgress('goal_species_6', 0, this.save.discoveredDexes.length);
    }
    this.save.stats.totalEvolved += 1;
    void loadPokemonSprites(c.dex, c.isShiny);

    sanctuaryAudio.upgrade();
    this.spawnBurst(c.x, c.y, '★', '#fde047', 10);
    this.notify(`¡${c.nickname} ha evolucionado a ${nextSp.name} gracias a vuestro vínculo!`);
    this.persistNow();
    this.emitUi();
  }

  releaseCreature(uid: string) {
    if (this.save.creatures.length <= 1) {
      this.notify('El santuario necesita al menos un residente para mantenerse vivo.');
      return;
    }
    const idx = this.save.creatures.findIndex((p) => p.uid === uid);
    if (idx === -1) return;
    const [removed] = this.save.creatures.splice(idx, 1);
    if (this.selectedCreatureUid === uid) this.selectedCreatureUid = null;
    sanctuaryAudio.tap();
    this.notify(`${removed.nickname} regresó feliz a la naturaleza y dejó un recuerdo en el diario.`);
    this.persistNow();
    this.emitUi();
  }

  // --- Visitor Interactions ---

  feedVisitor(uid: string, foodId: string) {
    const v = this.visitors.find((p) => p.uid === uid);
    const food = FOOD_MAP.get(foodId);
    if (!v || !food) return;
    const stock = this.save.inventory[foodId] || 0;
    if (stock <= 0) {
      this.notify(`No tienes ${food.name} en tu despensa.`);
      return;
    }
    sanctuaryAudio.unlock();
    this.save.inventory[foodId] = stock - 1;

    const isFav = v.favoriteFoodId === foodId;
    const isLiked = v.likedCategory === food.category;
    const trustGain = isFav ? 45 : isLiked ? 28 : 16;
    v.trust = Math.min(100, v.trust + trustGain);
    v.stayTimerSec = Math.max(0, v.stayTimerSec - 45);
    v.emoteIcon = isFav ? '★' : '♥';
    v.emoteTimer = 4;

    sanctuaryAudio.feed(isFav);
    this.spawnBurst(v.x, v.y, isFav ? '★' : '♥', isFav ? '#facc15' : '#fb7185', 6);
    if (v.trust >= v.requiredTrust) {
      const sp = POKEDEX_MAP.get(v.dex);
      this.notify(`¡${sp?.name || 'La criatura'} confía en ti! Ya puedes invitarla a quedarse.`);
    }
    this.persistNow();
    this.emitUi();
  }

  adoptVisitor(uid: string) {
    const idx = this.visitors.findIndex((p) => p.uid === uid);
    if (idx === -1) return;
    const v = this.visitors[idx];
    const maxCap = getMaxSanctuaryCapacity(this.save.habitats);
    if (this.save.creatures.length >= maxCap) {
      this.notify(`Capacidad llena (${maxCap}/${maxCap}). Mejora un hábitat para alojar más criaturas.`);
      return;
    }
    if (v.trust < v.requiredTrust) {
      this.notify('Ofrécele un poco más de comida para ganarte su confianza primero.');
      return;
    }

    const sp = POKEDEX_MAP.get(v.dex);
    const adopted = createCreatureFromSpecies(v.dex, {
      isShiny: v.isShiny,
      personality: v.personality,
      assignedHabitat: v.preferredHabitat,
      favoriteFoodId: v.favoriteFoodId,
      arrivedDay: this.save.day,
      x: v.x,
      y: v.y,
    });
    this.save.creatures.push(adopted);
    this.visitors.splice(idx, 1);

    if (!this.save.discoveredDexes.includes(adopted.dex)) {
      this.save.discoveredDexes.push(adopted.dex);
      this.updateGoalProgress('goal_species_6', 0, this.save.discoveredDexes.length);
    }
    this.save.stats.totalAdopted += 1;
    this.updateGoalProgress('goal_adopt_1', 1);

    this.selectedVisitorUid = null;
    this.selectedCreatureUid = adopted.uid;

    sanctuaryAudio.upgrade();
    this.spawnBurst(adopted.x, adopted.y, '★', '#fde047', 8);
    this.notify(`¡Bienvenido al santuario, ${sp?.name || adopted.nickname}!`);
    this.persistNow();
    this.emitUi();
  }

  // --- Farming / Garden Actions ---

  plantPlot(plotIdx: number, cropId: string) {
    const plot = this.save.plots[plotIdx];
    const food = FOOD_MAP.get(cropId);
    if (!plot || !food || !food.growable || !food.seedPrice) return;
    if (plot.cropId) return;
    if (this.save.leaves < food.seedPrice) {
      this.notify(`Necesitas ${food.seedPrice} Hojas para comprar semillas de ${food.name}.`);
      return;
    }
    sanctuaryAudio.unlock();
    sanctuaryAudio.tap();
    this.save.leaves -= food.seedPrice;
    plot.cropId = cropId;
    plot.plantedAtGameHours = this.save.gameHours;
    plot.growthProgress = 0.04;
    plot.watered = this.save.weather === 'lluvia' || this.save.weather === 'tormenta';
    this.persistNow();
    this.emitUi();
  }

  waterPlot(plotIdx: number) {
    const plot = this.save.plots[plotIdx];
    if (!plot || !plot.cropId || plot.watered) return;
    sanctuaryAudio.unlock();
    sanctuaryAudio.water();
    plot.watered = true;
    plot.growthProgress = Math.min(1, plot.growthProgress + 0.14);
    const coord = GARDEN_PLOT_COORDS[plotIdx];
    if (coord) {
      this.spawnBurst((coord.col + 0.5) * TILE_SIZE, (coord.row + 0.5) * TILE_SIZE, '💧', '#38bdf8', 3);
    }
    this.persistNow();
    this.emitUi();
  }

  harvestPlot(plotIdx: number) {
    const plot = this.save.plots[plotIdx];
    if (!plot || !plot.cropId || plot.growthProgress < 1) return;
    const food = FOOD_MAP.get(plot.cropId);
    if (!food) return;

    sanctuaryAudio.unlock();
    sanctuaryAudio.harvest();
    const yieldQty = this.save.weather === 'soleado' ? 3 : 2;
    this.save.inventory[food.id] = (this.save.inventory[food.id] || 0) + yieldQty;
    this.save.stats.totalHarvested += 1;
    this.updateGoalProgress('goal_harvest_2', 1);

    const coord = GARDEN_PLOT_COORDS[plotIdx];
    if (coord) {
      this.spawnBurst(
        (coord.col + 0.5) * TILE_SIZE,
        (coord.row + 0.5) * TILE_SIZE,
        `+${yieldQty}`,
        '#fde047',
        3
      );
    }
    plot.cropId = null;
    plot.growthProgress = 0;
    plot.watered = false;
    this.notify(`Cosechaste ${yieldQty} × ${food.name}.`);
    this.persistNow();
    this.emitUi();
  }

  // --- Market, Kitchen & Lure ---

  buyFood(foodId: string) {
    const food = FOOD_MAP.get(foodId);
    if (!food) return;
    if (this.save.leaves < food.buyPrice) {
      this.notify(`Necesitas ${food.buyPrice} Hojas para comprar ${food.name}.`);
      return;
    }
    sanctuaryAudio.unlock();
    sanctuaryAudio.tap();
    this.save.leaves -= food.buyPrice;
    this.save.inventory[foodId] = (this.save.inventory[foodId] || 0) + 1;
    this.persistNow();
    this.emitUi();
  }

  sellFood(foodId: string) {
    const food = FOOD_MAP.get(foodId);
    if (!food) return;
    const stock = this.save.inventory[foodId] || 0;
    if (stock <= 0) return;
    sanctuaryAudio.tap();
    this.save.inventory[foodId] = stock - 1;
    this.save.leaves += food.sellPrice;
    this.persistNow();
    this.emitUi();
  }

  cookFood(foodId: string) {
    const food = FOOD_MAP.get(foodId);
    if (!food || !food.recipe) return;
    for (const ing of food.recipe) {
      if ((this.save.inventory[ing.foodId] || 0) < ing.qty) {
        this.notify('Faltan ingredientes en la despensa para cocinar este plato.');
        return;
      }
    }
    for (const ing of food.recipe) {
      this.save.inventory[ing.foodId] = (this.save.inventory[ing.foodId] || 0) - ing.qty;
    }
    this.save.inventory[food.id] = (this.save.inventory[food.id] || 0) + 1;
    sanctuaryAudio.harvest();
    this.notify(`¡Preparaste ${food.name} en la cocina del santuario!`);
    this.persistNow();
    this.emitUi();
  }

  setActiveLure(foodId: string | null) {
    if (foodId) {
      const stock = this.save.inventory[foodId] || 0;
      if (stock <= 0) {
        this.notify('Necesitas tener al menos 1 unidad en la despensa para usarlo como señuelo.');
        return;
      }
      this.save.inventory[foodId] = stock - 1;
      this.save.activeLureFoodId = foodId;
      const food = FOOD_MAP.get(foodId);
      sanctuaryAudio.visitorArrived();
      this.notify(`Señuelo colocado: ${food?.name}. Atraerá criaturas afines pronto.`);
      this.visitorSpawnTimer = Math.min(this.visitorSpawnTimer, 6);
    } else {
      this.save.activeLureFoodId = null;
    }
    this.persistNow();
    this.emitUi();
  }

  // --- Habitat Upgrades & Amenities ---

  upgradeHabitat(habId: HabitatId) {
    const hab = this.save.habitats[habId];
    const meta = HABITATS_META[habId];
    if (!hab || hab.level >= 5) return;
    const cost = meta.upgradeCosts[hab.level - 1];
    if (this.save.leaves < cost) {
      this.notify(`Necesitas ${cost} Hojas para mejorar ${meta.name}.`);
      return;
    }
    sanctuaryAudio.unlock();
    sanctuaryAudio.upgrade();
    this.save.leaves -= cost;
    hab.level += 1;
    hab.comfortBonus += 7;
    this.updateGoalProgress('goal_upgrade_1', 1);

    this.focusHabitat(habId);
    this.spawnBurst(meta.center.x, meta.center.y, '★', '#fde047', 10);
    this.notify(`¡${meta.name} mejorado al Nivel ${hab.level}! Ahora atrae especies más raras.`);
    this.persistNow();
    this.emitUi();
  }

  buyAmenity(key: 'weatherBeacon' | 'autoFeeder' | 'harmonyBell', cost: number) {
    if (this.save.amenities[key]) return;
    if (this.save.leaves < cost) {
      this.notify(`Necesitas ${cost} Hojas para construir esta mejora.`);
      return;
    }
    sanctuaryAudio.upgrade();
    this.save.leaves -= cost;
    this.save.amenities[key] = true;
    const labels = {
      weatherBeacon: 'Faro Meteorológico activado: ya puedes invocar el clima que desees.',
      autoFeeder: 'Comedero Automático activado: mantendrá nutridas a las criaturas hambrientas.',
      harmonyBell: 'Campana de Armonía activada: puedes atraer un visitante nuevo cuando quieras.',
    };
    this.notify(labels[key]);
    this.persistNow();
    this.emitUi();
  }

  changeWeatherManual(nextWeather: WeatherKind) {
    if (!this.save.amenities.weatherBeacon) return;
    sanctuaryAudio.tap();
    this.save.weather = nextWeather;
    this.save.nextWeatherChangeHours = (this.save.gameHours + 8) % 24;
    if (nextWeather === 'lluvia' || nextWeather === 'tormenta') {
      this.save.plots.forEach((p) => {
        if (p.cropId) p.watered = true;
      });
    }
    this.persistNow();
    this.emitUi();
  }

  ringHarmonyBell() {
    if (!this.save.amenities.harmonyBell) return;
    if (this.visitors.length >= 3) {
      this.notify('Ya hay 3 visitantes explorando el santuario ahora mismo.');
      return;
    }
    this.spawnVisitorNow(false);
  }

  advanceTimePhase() {
    sanctuaryAudio.tap();
    this.save.gameHours += 5.5;
    if (this.save.gameHours >= 24) {
      this.save.gameHours -= 24;
      this.handleNewDay();
    }
    // Advance crop growth proportionally
    for (const p of this.save.plots) {
      if (p.cropId && p.growthProgress < 1) {
        const food = FOOD_MAP.get(p.cropId);
        const speed = (p.watered ? 1.35 : 0.65) * (this.save.weather === 'soleado' ? 1.25 : 1.0);
        p.growthProgress = Math.min(1, p.growthProgress + (5.5 / (food?.growMinutes || 4)) * speed * 0.6);
      }
    }
    this.persistNow();
    this.emitUi();
  }

  claimGoal(goalId: string) {
    const g = this.save.goals.find((x) => x.id === goalId);
    if (!g || g.claimed || g.progress < g.target) return;
    g.claimed = true;
    this.save.leaves += g.rewardLeaves;
    sanctuaryAudio.upgrade();
    this.notify(`Recompensa recibida: +${g.rewardLeaves} Hojas Doradas.`);
    this.persistNow();
    this.emitUi();
  }

  renameSanctuary(name: string) {
    const clean = name.trim().slice(0, 26);
    if (!clean) return;
    this.save.sanctuaryName = clean;
    this.persistNow();
    this.emitUi();
  }

  // --- Simulation Helpers ---

  private spawnVisitorNow(silent = false) {
    if (this.visitors.length >= 3) return;
    const existing = new Set(this.save.creatures.map((c) => c.dex));
    const phase = getTimePhase(this.save.gameHours);
    const vis = spawnWildVisitor(
      this.save.habitats,
      this.save.weather,
      phase,
      this.save.activeLureFoodId,
      existing
    );
    void loadPokemonSprites(vis.dex, vis.isShiny);
    this.visitors.push(vis);
    if (!silent) {
      const sp = POKEDEX_MAP.get(vis.dex);
      sanctuaryAudio.visitorArrived();
      this.notify(
        `¡Un ${sp?.name || 'visitante'}${vis.isShiny ? ' variocolor' : ''} ha llegado a ${
          HABITATS_META[vis.preferredHabitat].name
        }!`
      );
      this.emitUi();
    }
  }

  private pickWalkablePointInHabitat(habId: HabitatId): { x: number; y: number } {
    const b = HABITATS_META[habId].bounds;
    for (let tries = 0; tries < 12; tries++) {
      const x = b.x + 56 + Math.random() * Math.max(60, b.w - 112);
      const y = b.y + 56 + Math.random() * Math.max(60, b.h - 112);
      const col = Math.floor(x / TILE_SIZE);
      const row = Math.floor(y / TILE_SIZE);
      // Avoid walking right over the main lodge roof
      if (col >= 3 && col <= 7 && row >= 13 && row <= 15) continue;
      // Only water/lago residents swim deep in lake tiles
      if (habId !== 'lago' && isLakeWaterTile(col, row)) continue;
      return { x, y };
    }
    return { ...HABITATS_META[habId].center };
  }

  private handleNewDay() {
    this.save.day += 1;
    for (const c of this.save.creatures) {
      c.ageDays += 1;
    }
    this.notify(`Amanece el Día ${this.save.day} en ${this.save.sanctuaryName}.`);
  }

  private stepSimulation(dt: number) {
    const simDt = dt * this.speedMult;

    // 1. Advance in-game clock (~1 in-game hour per 20 real seconds at 1x)
    const hoursDelta = simDt / 20;
    this.save.gameHours += hoursDelta;
    if (this.save.gameHours >= 24) {
      this.save.gameHours -= 24;
      this.handleNewDay();
    }

    // 2. Natural Weather transitions
    if (Math.abs(this.save.gameHours - this.save.nextWeatherChangeHours) < 0.08) {
      const others = WEATHERS.filter((w) => w !== this.save.weather);
      this.save.weather = others[Math.floor(Math.random() * others.length)];
      this.save.nextWeatherChangeHours = (this.save.gameHours + 7 + Math.random() * 6) % 24;
      if (this.save.weather === 'lluvia' || this.save.weather === 'tormenta') {
        this.save.plots.forEach((p) => {
          if (p.cropId) p.watered = true;
        });
      }
    }

    // 3. Garden Growth
    for (const plot of this.save.plots) {
      if (!plot.cropId || plot.growthProgress >= 1) continue;
      const food = FOOD_MAP.get(plot.cropId);
      const durationHours = food?.growMinutes || 4;
      const waterBoost = plot.watered ? 1.55 : 0.65;
      const sunBoost = this.save.weather === 'soleado' ? 1.3 : 1.0;
      plot.growthProgress = Math.min(1, plot.growthProgress + (hoursDelta / durationHours) * waterBoost * sunBoost);
    }

    // 4. Clean up eaten visual ground foods after 4 seconds
    this.groundFoods = this.groundFoods.filter((gf) => this.elapsedSec - gf.createdAt < 4.0);

    // 5. Resident Creature AI, Needs & Emotions
    const phase = getTimePhase(this.save.gameHours);
    for (const c of this.save.creatures) {
      const pMeta = PERSONALITIES[c.personality];
      const inPreferred = c.assignedHabitat === c.preferredHabitat;
      const habComfort = this.save.habitats[c.assignedHabitat].comfortBonus;

      // Gentle needs decay (cozy pace so players never feel stressed!)
      c.hunger = Math.max(0, c.hunger - hoursDelta * 2.1 * pMeta.hungerRate);
      if (c.behavior === 'durmiendo') {
        c.energy = Math.min(100, c.energy + hoursDelta * 14);
      } else {
        c.energy = Math.max(0, c.energy - hoursDelta * 1.45 * pMeta.energyRate);
      }

      const happyDrift =
        (inPreferred ? 0.55 : -0.45) +
        (c.hunger < 25 ? -1.4 : c.hunger > 70 ? 0.4 : 0) +
        (habComfort * 0.03);
      c.happiness = Math.max(10, Math.min(100, c.happiness + hoursDelta * happyDrift));

      if (c.emoteTimer > 0) c.emoteTimer = Math.max(0, c.emoteTimer - dt);

      // Autonomous AI state transitions
      c.stateTimer -= simDt;
      if (c.stateTimer <= 0) {
        if (c.energy < 24 || (phase === 'noche' && Math.random() < 0.48)) {
          c.behavior = 'durmiendo';
          c.stateTimer = 8 + Math.random() * 6;
          c.targetX = c.x;
          c.targetY = c.y;
        } else {
          const roll = Math.random();
          let nextBeh: BehaviorState = 'explorando';
          if (phase === 'noche' && roll < 0.42) {
            nextBeh = 'acurrucado';
            c.targetX = 8.6 * TILE_SIZE + (Math.random() - 0.5) * 90;
            c.targetY = 17.6 * TILE_SIZE + (Math.random() - 0.5) * 70;
          } else if (roll < 0.22 && c.personality === 'jugueton') {
            nextBeh = 'jugando';
            const pt = this.pickWalkablePointInHabitat(c.assignedHabitat);
            c.targetX = pt.x;
            c.targetY = pt.y;
          } else if (roll < 0.38) {
            nextBeh = 'descansando';
            c.targetX = c.x;
            c.targetY = c.y;
          } else if (roll < 0.55 && this.save.creatures.length > 1) {
            nextBeh = 'socializando';
            const peer = this.save.creatures[Math.floor(Math.random() * this.save.creatures.length)];
            if (peer && peer.uid !== c.uid) {
              c.targetX = peer.x + (Math.random() - 0.5) * 65;
              c.targetY = peer.y + (Math.random() - 0.5) * 50;
            }
          } else if (roll < 0.7) {
            nextBeh = 'contemplando';
            c.targetX = c.x;
            c.targetY = c.y;
          } else {
            nextBeh = 'explorando';
            const pt = this.pickWalkablePointInHabitat(c.assignedHabitat);
            c.targetX = pt.x;
            c.targetY = pt.y;
          }
          c.behavior = nextBeh;
          c.stateTimer = 4 + Math.random() * 6;
        }
      }

      // Movement towards target
      const dx = c.targetX - c.x;
      const dy = c.targetY - c.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 4 && c.behavior !== 'durmiendo') {
        const spd = 48 * pMeta.moveSpeed * (c.behavior === 'jugando' ? 1.3 : 1.0);
        const step = Math.min(dist, spd * simDt);
        c.dirX = dx / dist;
        c.dirY = dy / dist;
        c.x += c.dirX * step;
        c.y += c.dirY * step;
      }

      c.mood = computeCreatureMood(c);
    }

    // 6. Auto-Feeder Amenity (feeds any resident below 30 hunger using blueberries/carrot if available)
    if (this.save.amenities.autoFeeder) {
      this.autoFeederAcc += simDt;
      if (this.autoFeederAcc >= 14) {
        this.autoFeederAcc = 0;
        const hungry = this.save.creatures.find((c) => c.hunger < 32);
        if (hungry) {
          hungry.hunger = Math.min(100, hungry.hunger + 24);
          hungry.happiness = Math.min(100, hungry.happiness + 6);
          this.spawnBurst(hungry.x, hungry.y, '♥', '#4ade80', 2);
        }
      }
    }

    // 7. Wild Visitors Wandering & Spawning
    this.visitorSpawnTimer -= simDt;
    if (this.visitorSpawnTimer <= 0) {
      this.visitorSpawnTimer = this.save.activeLureFoodId ? 24 : 42;
      this.spawnVisitorNow(false);
    }

    for (let i = this.visitors.length - 1; i >= 0; i--) {
      const v = this.visitors[i];
      v.stayTimerSec += simDt;
      if (v.stayTimerSec >= v.maxStaySec) {
        if (this.selectedVisitorUid === v.uid) this.selectedVisitorUid = null;
        this.visitors.splice(i, 1);
        continue;
      }
      const dx = v.targetX - v.x;
      const dy = v.targetY - v.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 5) {
        const step = Math.min(dist, 42 * simDt);
        v.dirX = dx / dist;
        v.dirY = dy / dist;
        v.x += v.dirX * step;
        v.y += v.dirY * step;
      } else if (Math.random() < simDt * 0.35) {
        const pt = this.pickWalkablePointInHabitat(v.preferredHabitat);
        v.targetX = pt.x;
        v.targetY = pt.y;
      }
    }

    // 8. Passive Harmony Leaves Income (Happy residents generate Sanctuary Leaves!)
    this.save.harmonyPoints = computeSanctuaryHarmony(this.save);
    this.harmonyIncomeAcc += simDt;
    if (this.harmonyIncomeAcc >= 12) {
      this.harmonyIncomeAcc = 0;
      const gain = Math.max(
        4,
        Math.round(this.save.creatures.length * 3 + this.save.harmonyPoints * 0.14)
      );
      this.save.leaves += gain;
    }

    // 9. Particles & Toast
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.life <= 0) this.particles.splice(i, 1);
    }

    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) {
        this.toast = null;
        this.emitUi();
      }
    }
  }

  private clampCamera() {
    const viewW = this.canvas.clientWidth / this.zoom;
    const viewH = this.canvas.clientHeight / this.zoom;
    const minX = Math.min(WORLD_W / 2, viewW / 2 - 40);
    const maxX = Math.max(WORLD_W / 2, WORLD_W - viewW / 2 + 40);
    const minY = Math.min(WORLD_H / 2, viewH / 2 - 40);
    const maxY = Math.max(WORLD_H / 2, WORLD_H - viewH / 2 + 40);
    this.targetCamX = Math.max(minX, Math.min(maxX, this.targetCamX));
    this.targetCamY = Math.max(minY, Math.min(maxY, this.targetCamY));
  }

  private screenToWorld(clientX: number, clientY: number): { x: number; y: number } {
    const rect = this.canvas.getBoundingClientRect();
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;
    const wx = (sx - rect.width / 2) / this.zoom + this.camX;
    const wy = (sy - rect.height / 2) / this.zoom + this.camY;
    return { x: wx, y: wy };
  }

  private hitTestWorld(wx: number, wy: number) {
    // Check resident creatures first (front-most by Y)
    const sortedPets = [...this.save.creatures].sort((a, b) => b.y - a.y);
    for (const c of sortedPets) {
      if (Math.hypot(wx - c.x, wy - (c.y - 22)) < 36) {
        return { kind: 'creature' as const, uid: c.uid };
      }
    }
    const sortedVis = [...this.visitors].sort((a, b) => b.y - a.y);
    for (const v of sortedVis) {
      if (Math.hypot(wx - v.x, wy - (v.y - 22)) < 36) {
        return { kind: 'visitor' as const, uid: v.uid };
      }
    }
    // Check garden plots
    for (let i = 0; i < GARDEN_PLOT_COORDS.length; i++) {
      const coord = GARDEN_PLOT_COORDS[i];
      const px = coord.col * TILE_SIZE;
      const py = coord.row * TILE_SIZE;
      if (wx >= px && wx <= px + TILE_SIZE && wy >= py && wy <= py + TILE_SIZE) {
        return { kind: 'plot' as const, idx: i };
      }
    }
    return null;
  }

  private bindInput() {
    this.canvas.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    this.canvas.addEventListener('wheel', this.onWheel, { passive: false });
  }

  private onPointerDown = (e: PointerEvent) => {
    sanctuaryAudio.unlock();
    this.isDragging = true;
    this.dragMoved = false;
    this.dragStartX = e.clientX;
    this.dragStartY = e.clientY;
    this.camStartX = this.targetCamX;
    this.camStartY = this.targetCamY;
  };

  private onPointerMove = (e: PointerEvent) => {
    if (this.isDragging) {
      const dx = e.clientX - this.dragStartX;
      const dy = e.clientY - this.dragStartY;
      if (Math.hypot(dx, dy) > 6) this.dragMoved = true;
      if (this.dragMoved) {
        this.targetCamX = this.camStartX - dx / this.zoom;
        this.targetCamY = this.camStartY - dy / this.zoom;
        this.clampCamera();
      }
      return;
    }

    const { x, y } = this.screenToWorld(e.clientX, e.clientY);
    const hit = this.hitTestWorld(x, y);
    this.hoveredUid = hit && (hit.kind === 'creature' || hit.kind === 'visitor') ? hit.uid : null;
    this.hoveredPlotIdx = hit && hit.kind === 'plot' ? hit.idx : null;
    this.canvas.style.cursor = hit ? 'pointer' : 'grab';
  };

  private onPointerUp = (e: PointerEvent) => {
    if (!this.isDragging) return;
    this.isDragging = false;
    if (this.dragMoved) return;

    const { x, y } = this.screenToWorld(e.clientX, e.clientY);
    const hit = this.hitTestWorld(x, y);
    if (!hit) {
      if (this.selectedCreatureUid || this.selectedVisitorUid || this.selectedPlotIdx !== null) {
        this.clearSelection();
      }
      return;
    }

    if (hit.kind === 'creature') {
      this.focusCreature(hit.uid);
    } else if (hit.kind === 'visitor') {
      this.focusVisitor(hit.uid);
    } else if (hit.kind === 'plot') {
      const plot = this.save.plots[hit.idx];
      if (plot?.cropId && plot.growthProgress >= 1) {
        this.harvestPlot(hit.idx);
      } else if (plot?.cropId && !plot.watered) {
        this.waterPlot(hit.idx);
      } else {
        this.selectedPlotIdx = hit.idx;
        this.selectedCreatureUid = null;
        this.selectedVisitorUid = null;
        sanctuaryAudio.tap();
        this.emitUi();
      }
    }
  };

  private onWheel = (e: WheelEvent) => {
    e.preventDefault();
    const factor = e.deltaY > 0 ? 0.92 : 1.08;
    this.setZoom(this.targetZoom * factor);
  };

  private handleResize = () => {
    this.resize();
  };

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = this.canvas.clientWidth || window.innerWidth;
    const h = this.canvas.clientHeight || window.innerHeight;
    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.clampCamera();
  }

  private loop = (ts: number) => {
    if (!this.lastTs) this.lastTs = ts;
    const dt = Math.min(0.05, Math.max(0.001, (ts - this.lastTs) / 1000));
    this.lastTs = ts;
    this.elapsedSec += dt;

    this.stepSimulation(dt);

    // Smooth camera interpolation
    this.clampCamera();
    this.camX += (this.targetCamX - this.camX) * Math.min(1, dt * 8);
    this.camY += (this.targetCamY - this.camY) * Math.min(1, dt * 8);
    this.zoom += (this.targetZoom - this.zoom) * Math.min(1, dt * 10);

    // Render frame
    const w = this.canvas.clientWidth;
    const h = this.canvas.clientHeight;
    this.ctx.clearRect(0, 0, w, h);
    this.ctx.fillStyle = '#18241d';
    this.ctx.fillRect(0, 0, w, h);

    this.ctx.save();
    this.ctx.translate(w / 2, h / 2);
    this.ctx.scale(this.zoom, this.zoom);
    this.ctx.translate(-this.camX, -this.camY);

    renderSanctuaryWorld(
      this.ctx,
      this.assets,
      this.save,
      this.visitors,
      this.groundFoods,
      this.particles,
      this.selectedCreatureUid,
      this.selectedVisitorUid,
      this.hoveredUid,
      this.hoveredPlotIdx,
      this.elapsedSec
    );
    this.ctx.restore();

    // Throttled UI state sync (~3Hz) & autosave (~6s)
    this.uiEmitAcc += dt;
    if (this.uiEmitAcc >= 0.33) {
      this.uiEmitAcc = 0;
      this.emitUi();
    }
    this.saveAcc += dt;
    if (this.saveAcc >= 6) {
      this.saveAcc = 0;
      this.persistNow();
    }

    this.rafId = requestAnimationFrame(this.loop);
  };

  destroy() {
    cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this.handleResize);
    this.canvas.removeEventListener('pointerdown', this.onPointerDown);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    this.canvas.removeEventListener('wheel', this.onWheel);
    this.persistNow();
  }
}
