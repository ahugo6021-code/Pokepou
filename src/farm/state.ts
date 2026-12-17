import { getFamilyEvolutionLine, isBaseForm } from '../game/evolutions';
import { POKEDEX, POKEDEX_MAP } from '../game/pokedex';
import { FOOD_MAP, FOODS } from '../sanctuary/foods';
import { inferFoodPreferences, PERSONALITY_IDS } from '../sanctuary/speciesMeta';
import type { FoodCategory, PersonalityId } from '../sanctuary/types';
import { LURE_MAP, WEEKLY_LEGENDARIES } from './buildings';
import { BALL_MAP, MEDICINE_MAP } from './catalog';
import {
  ACCESSORY_MAP,
  CROP_PLOT_UNLOCK_LEVELS,
  MATERIAL_MAP,
  inferPokemonDropMaterial,
} from './crafting';
import { inferPreferredTheme, tileIndex } from './enclosures';
import { xpNeededForLevel } from './progression';
export { xpNeededForLevel };
import {
  MAP_COLS,
  MAP_ROWS,
  SECTOR_COLS,
  SECTOR_ROWS,
  TILE_PX,
  type ActiveLureState,
  type DailyMissionItem,
  type DeliveryCrate,
  type DeliveryTruckState,
  type FarmCropPlot,
  type FarmPokemon,
  type FarmResourceNode,
  type FarmSaveData,
  type FarmVisitor,
  type FenceId,
  type HouseInteriorData,
  type MachineId,
  type MachineState,
  type MapSector,
  type OrderBoardOrder,
  type OrderRequirement,
  type PlacedObject,
  type TerrainId,
  type WeeklyLegendaryState,
} from './types';

// Fresh save v6 for linear Level 1→150 progression, real-time clock, foraging expeditions & Pokémon clothing!
export const FARM_SAVE_KEY = 'pokefarm_sanctuary_v6';

// Central Sector (1,1) spans cols 52..103 (52 wide!), rows 36..71 (36 tall!) = 1,872 spacious tiles!
const C0 = SECTOR_COLS; // 52
const R0 = SECTOR_ROWS; // 36
const MIG_OFF_C = 10; // Exact centering offset for migrating old 32x22 sectors into 52x36
const MIG_OFF_R = 7;

export const PLAYER_HOUSE_COORDS = { col: C0 + 2 + MIG_OFF_C, row: R0 + 1 + MIG_OFF_R }; // 64, 44
export const STORE_COORDS = { col: C0 + 12 + MIG_OFF_C, row: R0 + 1 + MIG_OFF_R }; // 74, 44
export const GACHAPON_COORDS = { col: C0 + 16 + MIG_OFF_C, row: R0 + 1 + MIG_OFF_R }; // 78, 44
export const BATTLE_ARENA_COORDS = { col: C0 + 19 + MIG_OFF_C, row: R0 + 12 + MIG_OFF_R }; // 81, 55
export const WORKSHOP_COORDS = { col: C0 + 8 + MIG_OFF_C, row: R0 + 1 + MIG_OFF_R }; // 70, 44
export const ANCESTRAL_TREE_COORDS = { col: C0 + 14 + MIG_OFF_C, row: R0 + 1 + MIG_OFF_R }; // 76, 44
export const ORDER_BOARD_COORDS = { col: C0 + 19 + MIG_OFF_C, row: R0 + 2 + MIG_OFF_R }; // 81, 45
export const DELIVERY_TRUCK_COORDS = { col: C0 + 22 + MIG_OFF_C, row: R0 + 2 + MIG_OFF_R }; // 84, 45
export const DAYCARE_COORDS = { col: C0 + 27 + MIG_OFF_C, row: R0 + 1 + MIG_OFF_R }; // 89, 44

// Visual Farm Crop Patch: 4×4 = 16 plots (cols 64..67, rows 49..52), unlocked progressively from Nv.6
export const FARM_PLOT_ORIGIN = { col: C0 + 2 + MIG_OFF_C, row: R0 + 6 + MIG_OFF_R }; // 64, 49
export const FARM_PLOT_COLS = 4;
export const FARM_PLOT_ROWS = 4;

// Dedicated Visitor Queue Lane right below Tienda Valserena (max 4 visitors standing in line, 1h patience!)
export const VISITOR_QUEUE_ORIGIN = { col: STORE_COORDS.col, row: STORE_COORDS.row + 5 }; // col 74, row 49
export const VISITOR_PATIENCE_MS = 60 * 60 * 1000; // 1 real hour before unattended visitors leave!

export function getVisitorQueuePos(slotIndex: number): { x: number; y: number } {
  const clamped = Math.max(0, Math.min(3, slotIndex));
  return {
    x: (VISITOR_QUEUE_ORIGIN.col + 0.8 + clamped * 1.75) * TILE_PX,
    y: (VISITOR_QUEUE_ORIGIN.row + 0.65) * TILE_PX,
  };
}

export function createInitialResourceNodes(): FarmResourceNode[] {
  return [
    { uid: 'rn_cotton_1', kind: 'cotton_bush', label: 'Arbusto de Algodón', col: C0 + 4, row: R0 + 8, cooldownUntilMs: 0 },
    { uid: 'rn_cotton_2', kind: 'cotton_bush', label: 'Arbusto de Algodón', col: C0 + 44, row: R0 + 20, cooldownUntilMs: 0 },
    { uid: 'rn_copper_1', kind: 'copper_vein', label: 'Veta de Cobre y Cuarzo', col: C0 + 3, row: R0 + 22, cooldownUntilMs: 0 },
    { uid: 'rn_copper_2', kind: 'copper_vein', label: 'Veta de Cobre y Cuarzo', col: C0 + 46, row: R0 + 9, cooldownUntilMs: 0 },
    { uid: 'rn_hive_1', kind: 'wild_hive', label: 'Panal Silvestre', col: C0 + 8, row: R0 + 3, cooldownUntilMs: 0 },
    { uid: 'rn_hive_2', kind: 'wild_hive', label: 'Panal Silvestre', col: C0 + 42, row: R0 + 28, cooldownUntilMs: 0 },
    { uid: 'rn_clay_1', kind: 'clay_bank', label: 'Orilla de Arcilla', col: C0 + 6, row: R0 + 30, cooldownUntilMs: 0 },
    { uid: 'rn_clay_2', kind: 'clay_bank', label: 'Orilla de Arcilla', col: C0 + 36, row: R0 + 30, cooldownUntilMs: 0 },
    { uid: 'rn_silk_1', kind: 'silk_tree', label: 'Árbol de Seda', col: C0 + 20, row: R0 + 3, cooldownUntilMs: 0 },
    { uid: 'rn_silk_2', kind: 'silk_tree', label: 'Árbol de Seda', col: C0 + 45, row: R0 + 15, cooldownUntilMs: 0 },
    { uid: 'rn_frost_1', kind: 'frost_crystal', label: 'Brote de Hielo y Lana', col: C0 + 32, row: R0 + 3, cooldownUntilMs: 0 },
    { uid: 'rn_frost_2', kind: 'frost_crystal', label: 'Brote de Hielo y Lana', col: C0 + 12, row: R0 + 30, cooldownUntilMs: 0 },
  ];
}

export function getCurrentWeekKey(nowMs = Date.now()): number {
  return Math.floor(nowMs / (7 * 24 * 60 * 60 * 1000));
}

export function createWeeklyLegendaryForWeek(weekKey = getCurrentWeekKey()): WeeklyLegendaryState {
  const tpl = WEEKLY_LEGENDARIES[Math.abs(weekKey) % WEEKLY_LEGENDARIES.length];
  return {
    weekKey,
    dex: tpl.dex,
    name: tpl.name,
    title: tpl.title,
    claimed: false,
    coinCost: tpl.coinCost,
    requirements: tpl.requirements.map((r) => ({ ...r })),
  };
}

const ORDER_REQUESTERS = [
  { name: 'Prof. Elm', dex: 152 },
  { name: 'Enfermera Joy', dex: 113 },
  { name: 'Chef Brock', dex: 37 },
  { name: 'Misty', dex: 54 },
  { name: 'Cintia', dex: 443 },
  { name: 'Nando el Bardo', dex: 315 },
  { name: 'Maya', dex: 393 },
  { name: 'Aura', dex: 255 },
];

function buildRequirementPool(level: number): OrderRequirement[] {
  const pool: OrderRequirement[] = [
    { kind: 'material', itemId: 'trigo', label: 'Trigo Dorado', qty: 3 },
    { kind: 'material', itemId: 'hierba_menta', label: 'Hierba Menta', qty: 2 },
    { kind: 'food', itemId: 'blueberries', label: 'Baya Aranja', qty: 3 },
  ];
  if (level >= 2) {
    pool.push(
      { kind: 'material', itemId: 'harina_trigo', label: 'Harina de Trigo', qty: 2 },
      { kind: 'material', itemId: 'cana_azucar', label: 'Caña de Azúcar', qty: 3 },
      { kind: 'material', itemId: 'fresa_campo', label: 'Baya Fresa', qty: 2 },
      { kind: 'material', itemId: 'azucar_refinado', label: 'Azúcar Refinado', qty: 2 },
    );
  }
  if (level >= 3) {
    pool.push(
      { kind: 'material', itemId: 'polvo_baya', label: 'Polvo de Baya', qty: 2 },
      { kind: 'food', itemId: 'artisan_bread', label: 'Pan Artesano', qty: 2 },
      { kind: 'food', itemId: 'herb_salad', label: 'Pan de Hierbas', qty: 2 },
      { kind: 'food', itemId: 'pizza', label: 'Pizza al Horno', qty: 2 },
    );
  }
  if (level >= 4) {
    pool.push(
      { kind: 'material', itemId: 'algodon_suave', label: 'Algodón Suave', qty: 2 },
      { kind: 'material', itemId: 'peluche_artesanal', label: 'Peluche de Colección', qty: 1 }
    );
  }
  if (level >= 5) {
    pool.push(
      { kind: 'material', itemId: 'madera_pulida', label: 'Madera Pulida', qty: 2 },
      { kind: 'material', itemId: 'lingote_cobre', label: 'Lingote de Cobre', qty: 2 },
      { kind: 'material', itemId: 'lampara_cuarzo', label: 'Lámpara de Cuarzo', qty: 1 },
      { kind: 'food', itemId: 'berry_tea', label: 'Infusión de Menta', qty: 2 },
      { kind: 'material', itemId: 'baya_estrella', label: 'Baya Estrella', qty: 2 }
    );
  }
  if (level >= 6) {
    pool.push(
      { kind: 'material', itemId: 'vela_lavanda', label: 'Vela de Lavanda', qty: 1 },
      { kind: 'material', itemId: 'balsamo_cera', label: 'Bálsamo de Cera', qty: 1 }
    );
  }
  if (level >= 7) {
    pool.push(
      { kind: 'material', itemId: 'jalea_real', label: 'Jalea Real', qty: 1 },
      { kind: 'material', itemId: 'maceta_terracota', label: 'Maceta Terracota', qty: 2 },
      { kind: 'material', itemId: 'tetera_porcelana', label: 'Tetera de Porcelana', qty: 1 },
      { kind: 'food', itemId: 'berry_jam', label: 'Mermelada de Fresa', qty: 2 },
      { kind: 'food', itemId: 'cheese', label: 'Queso Curado Mu-Mu', qty: 2 },
      { kind: 'food', itemId: 'berry_smoothie', label: 'Batido Baya Estrella', qty: 2 }
    );
  }
  if (level >= 8) {
    pool.push(
      { kind: 'material', itemId: 'bufanda_lana', label: 'Bufanda de Lana', qty: 1 },
      { kind: 'material', itemId: 'manta_nube', label: 'Manta de Nube', qty: 1 }
    );
  }
  if (level >= 9) {
    pool.push(
      { kind: 'material', itemId: 'bayas_secas', label: 'Bayas Secas', qty: 2 },
      { kind: 'food', itemId: 'cupcake', label: 'Cupcake Glaseado', qty: 2 },
      { kind: 'food', itemId: 'strawberry_tart', label: 'Tarta Real de Fresa', qty: 1 },
      { kind: 'food', itemId: 'golden_jam', label: 'Mermelada Dorada', qty: 1 }
    );
  }
  if (level >= 10) {
    pool.push(
      { kind: 'material', itemId: 'tableta_cacao', label: 'Tableta de Cacao', qty: 1 },
      { kind: 'material', itemId: 'bombones_fresa', label: 'Bombones de Fresa', qty: 1 },
      { kind: 'material', itemId: 'copa_suprema', label: 'Copa Helada Suprema', qty: 1 }
    );
  }
  if (level >= 12) {
    pool.push(
      { kind: 'medicine', itemId: 'curatotal', label: 'Cura Total', qty: 2 },
      { kind: 'accessory', itemId: 'lazo_rojo', label: 'Lazo de Seda Rojo', qty: 1 },
      { kind: 'ball', itemId: 'ultraball', label: 'Ultra Ball', qty: 1 },
      { kind: 'material', itemId: 'tapiz_santuario', label: 'Tapiz del Santuario', qty: 1 }
    );
  }
  return pool;
}

export function getRequirementUnitValue(req: OrderRequirement): number {
  if (req.kind === 'material') {
    return MATERIAL_MAP.get(req.itemId)?.sellPrice ?? 16;
  }
  if (req.kind === 'food') {
    return FOOD_MAP.get(req.itemId)?.sellPrice ?? 45;
  }
  if (req.kind === 'ball') {
    return Math.round((BALL_MAP.get(req.itemId as never)?.price ?? 90) * 0.72);
  }
  if (req.kind === 'medicine') {
    return Math.round((MEDICINE_MAP.get(req.itemId as never)?.price || 240) * 0.78);
  }
  if (req.kind === 'accessory') {
    return ACCESSORY_MAP.has(req.itemId) ? 140 : 120;
  }
  return 30;
}

export const TRUCK_PARKED_DURATION_MS = 25 * 60 * 1000;
export const TRUCK_AWAY_DURATION_MS = 6 * 60 * 1000;

export function getTodayDateKey(now = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function generateDailyMissionsForDate(dateKey: string, level: number): DailyMissionItem[] {
  const scale = 1 + Math.min(2.5, Math.floor((level - 1) / 4) * 0.25);
  let h = 0;
  for (let i = 0; i < dateKey.length; i++) h = (h * 31 + dateKey.charCodeAt(i)) >>> 0;

  const catalog: Array<Omit<DailyMissionItem, 'progress' | 'claimed'>> = [
    {
      id: `dm_${dateKey}_bake`,
      kind: 'bake',
      title: 'Manos en el Horno',
      description: 'Fabrica o cocina 3 productos en el Molino, Panadería o talleres.',
      target: 3,
      rewardCoins: Math.round(145 * scale),
      rewardXp: 55,
    },
    {
      id: `dm_${dateKey}_clean`,
      kind: 'clean',
      title: 'Baño Reluciente',
      description: 'Limpia o cepilla a 2 Pokémon para dejarlos felices y brillantes.',
      target: 2,
      rewardCoins: Math.round(130 * scale),
      rewardXp: 48,
    },
    {
      id: `dm_${dateKey}_sell`,
      kind: 'sell',
      title: 'Comercio Valserena',
      description: 'Vende 4 materiales o platos elaborados en el Cofre o Mercado.',
      target: 4,
      rewardCoins: Math.round(160 * scale),
      rewardXp: 60,
    },
    {
      id: `dm_${dateKey}_care`,
      kind: 'care',
      title: 'Mimos de Guardián',
      description: 'Completa 3 sesiones de mimos, juegos o cuidados con tus Pokémon.',
      target: 3,
      rewardCoins: Math.round(140 * scale),
      rewardXp: 52,
    },
    {
      id: `dm_${dateKey}_collect`,
      kind: 'collect',
      title: 'Buscatesoros del Valle',
      description: 'Recoge 3 hallazgos brillantes sueltos por el suelo de tu granja.',
      target: 3,
      rewardCoins: Math.round(125 * scale),
      rewardXp: 45,
    },
    {
      id: `dm_${dateKey}_harvest`,
      kind: 'harvest',
      title: 'Cosecha y Botín',
      description: 'Recoge 4 cultivos, recursos producidos por Pokémon o expediciones.',
      target: 4,
      rewardCoins: Math.round(150 * scale),
      rewardXp: 56,
    },
  ];

  // Pick 3 distinct daily challenges rotating cleanly per date
  const indices: number[] = [];
  for (let offset = 0; offset < catalog.length && indices.length < 3; offset++) {
    const idx = (h + offset * 2) % catalog.length;
    if (!indices.includes(idx)) indices.push(idx);
  }
  return indices.map((idx) => ({
    ...catalog[idx],
    progress: 0,
    claimed: false,
  }));
}

export function generateOrderBoardOrder(level: number, seed = Math.floor(Math.random() * 999)): OrderBoardOrder {
  const pool = buildRequirementPool(level);
  const reqCount = level >= 3 ? 2 : 1;
  const chosen: OrderRequirement[] = [];
  const used = new Set<string>();
  for (let i = 0; i < reqCount; i++) {
    const pick = pool[(seed + i * 7 + Math.floor(Math.random() * pool.length)) % pool.length];
    if (!used.has(pick.itemId)) {
      used.add(pick.itemId);
      chosen.push({ ...pick });
    }
  }
  const who = ORDER_REQUESTERS[(seed + Math.floor(Math.random() * ORDER_REQUESTERS.length)) % ORDER_REQUESTERS.length];
  const isSpecial = seed % 4 === 0;
  const baseCoins = chosen.reduce((acc, r) => acc + r.qty * getRequirementUnitValue(r), 0);
  const rewardCoins = Math.round(baseCoins * (isSpecial ? 1.65 : 1.45)) + 35;
  const rewardXp = Math.round(32 + chosen.length * 20 + (isSpecial ? 26 : 0));

  return {
    uid: `ord_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    title: isSpecial ? `Encargo Especial de ${who.name}` : `Pedido de ${who.name}`,
    requesterName: who.name,
    requesterDex: who.dex,
    isSpecial,
    requirements: chosen,
    rewardCoins,
    rewardXp,
    rewardMaterial: isSpecial ? { id: level >= 4 ? 'polvo_estelar' : 'miel_dorada', qty: 1 } : undefined,
  };
}

export function generateDeliveryTruck(level: number, tripsCompleted = 0): DeliveryTruckState {
  const pool = buildRequirementPool(level);
  const crateCount = level >= 10 ? 4 : 3;
  const crates: DeliveryCrate[] = [];
  const used = new Set<string>();
  for (let i = 0; i < crateCount; i++) {
    let pick = pool[Math.floor(Math.random() * pool.length)];
    let guard = 0;
    while (used.has(pick.itemId) && guard < 12) {
      pick = pool[Math.floor(Math.random() * pool.length)];
      guard++;
    }
    used.add(pick.itemId);
    const qty = Math.max(1, pick.qty + (i >= 2 ? 1 : 0));
    const unitVal = getRequirementUnitValue(pick);
    crates.push({
      id: `crate_${i + 1}`,
      requirement: { ...pick, qty },
      filled: false,
      rewardCoins: Math.round(qty * unitVal * 1.45 + 32),
      rewardXp: 28 + i * 10,
    });
  }

  return {
    status: 'parked',
    returnsAtMs: 0,
    departsAtMs: Date.now() + TRUCK_PARKED_DURATION_MS,
    crates,
    jackpotCoins: 240 + level * 42 + crateCount * 35,
    jackpotXp: 95 + level * 16,
    jackpotMaterialId: level >= 4 ? 'polvo_estelar' : level >= 2 ? 'baya_estrella' : 'miel_dorada',
    tripsCompleted,
  };
}

const TRAINER_VISITORS = [
  { name: 'Viajero Rojo', dex: 25, speech: '¡Busco provisiones frescas de tu granja!' },
  { name: 'Criadora Erika', dex: 1, speech: '¡Qué aromático! ¿Me preparas un pedido?' },
  { name: 'Explorador Bruno', dex: 258, speech: '¡Oí hablar de tu santuario en la ciudad!' },
  { name: 'Fotógrafa Lylia', dex: 37, speech: '¡Tus Pokémon salen preciosos en las fotos!' },
  { name: 'Pastelera Lulú', dex: 133, speech: '¡Quiero probar tus productos artesanales!' },
];

export function generateFarmVisitor(
  kind: 'trainer' | 'stray_pokemon' | 'visiting_pokemon',
  level: number,
  activeLure: ActiveLureState | null,
  shinyOdds = 0.015,
  slotIndex = 0
): FarmVisitor {
  const now = Date.now();
  const pos = getVisitorQueuePos(slotIndex);

  if (kind === 'trainer') {
    const tr = TRAINER_VISITORS[Math.floor(Math.random() * TRAINER_VISITORS.length)];
    const pool = buildRequirementPool(level);
    const req = { ...pool[Math.floor(Math.random() * pool.length)] };
    const unitVal = getRequirementUnitValue(req);
    return {
      uid: `vis_tr_${now}_${Math.random().toString(36).slice(2, 5)}`,
      kind: 'trainer',
      name: tr.name,
      dex: tr.dex,
      isShiny: false,
      speech: `¿Tienes ${req.qty}× ${req.label}?`,
      requirement: req,
      rewardCoins: Math.round(req.qty * unitVal * 1.55 + 45),
      rewardXp: 44,
      rewardMaterialId: level >= 3 ? 'baya_estrella' : 'miel_dorada',
      arrivedAtMs: now,
      expiresAtMs: now + VISITOR_PATIENCE_MS,
      x: pos.x,
      y: pos.y,
    };
  }

  if (kind === 'visiting_pokemon') {
    // Non-keepable friendly visiting Pokémon standing neatly in the Visitor Queue!
    const friendlyPool = POKEDEX.filter((s) => s.tier !== 'legendary');
    const sp = friendlyPool[Math.floor(Math.random() * friendlyPool.length)] || POKEDEX[0];
    const visitPool = buildRequirementPool(Math.max(1, level));
    const req = { ...visitPool[Math.floor(Math.random() * visitPool.length)] };
    const unitVal = getRequirementUnitValue(req);
    const greetingPool = [
      `¡Hola! Solo vengo de visita, ¿me compartes ${req.qty}× ${req.label}?`,
      `¡Qué granja tan bonita! Si me das ${req.qty}× ${req.label} te dejo propina.`,
      `¡Estoy de paso! Busco ${req.qty}× ${req.label} para mi viaje.`,
    ];
    return {
      uid: `vis_pk_${now}_${Math.random().toString(36).slice(2, 5)}`,
      kind: 'visiting_pokemon',
      name: `${sp.name} Visitante`,
      dex: sp.dex,
      isShiny: Math.random() < shinyOdds * 1.2,
      speech: greetingPool[Math.floor(Math.random() * greetingPool.length)],
      requirement: req,
      rewardCoins: Math.round(req.qty * unitVal * 1.65 + 55),
      rewardXp: 48,
      rewardMaterialId: level >= 4 ? 'baya_estrella' : level >= 2 ? 'miel_dorada' : 'fresa_campo',
      arrivedAtMs: now,
      expiresAtMs: now + VISITOR_PATIENCE_MS,
      x: pos.x,
      y: pos.y,
    };
  }

  // Stray Pokémon arriving in the Visitor Queue!
  const lureDef = activeLure && activeLure.expiresAtMs > now ? LURE_MAP.get(activeLure.lureId) : null;
  let dex = 133;
  if (lureDef && lureDef.speciesPool.length > 0) {
    dex = lureDef.speciesPool[Math.floor(Math.random() * lureDef.speciesPool.length)];
  } else {
    const basePool = POKEDEX.filter((s) => isBaseForm(s.dex) && s.tier !== 'legendary');
    const pick = basePool[Math.floor(Math.random() * basePool.length)] || POKEDEX[0];
    dex = pick.dex;
  }
  const sp = POKEDEX_MAP.get(dex) || POKEDEX[0];
  const isShiny = Math.random() < shinyOdds * (lureDef?.shinyBoost || 1);
  const strayReqs: OrderRequirement[] = [
    { kind: 'material', itemId: 'hierba_menta', label: 'Hierba Menta', qty: 2 },
    { kind: 'material', itemId: 'fresa_campo', label: 'Baya Fresa', qty: 2 },
    { kind: 'food', itemId: 'artisan_bread', label: 'Pan Artesano', qty: 1 },
    { kind: 'food', itemId: 'blueberries', label: 'Baya Aranja', qty: 2 },
    { kind: 'food', itemId: 'berry_tea', label: 'Infusión de Menta', qty: 1 },
  ];
  const req = strayReqs[Math.floor(Math.random() * (level >= 2 ? strayReqs.length : 4))];

  return {
    uid: `vis_st_${now}_${Math.random().toString(36).slice(2, 5)}`,
    kind: 'stray_pokemon',
    name: `${sp.name} Perdido`,
    dex: sp.dex,
    isShiny,
    speech: `¡Dame ${req.qty}× ${req.label} y me quedo!`,
    requirement: req,
    rewardCoins: 35,
    rewardXp: isShiny ? 140 : 55,
    arrivedAtMs: now,
    expiresAtMs: now + VISITOR_PATIENCE_MS,
    x: pos.x,
    y: pos.y,
  };
}

const ALL_FOOD_CATS: FoodCategory[] = ['fruta', 'verdura', 'plato', 'marisco', 'postre'];

export function inferDislikedFood(
  dex: number,
  likedCategory: FoodCategory,
  seed = 0
): { dislikedCategory: FoodCategory; dislikedFoodId: string } {
  const sp = POKEDEX_MAP.get(dex);
  const types = sp?.types || ['normal'];
  let dislikedCategory: FoodCategory = 'verdura';
  if (types.includes('fuego') || types.includes('electrico')) {
    dislikedCategory = likedCategory === 'marisco' ? 'verdura' : 'marisco';
  } else if (types.includes('agua') || types.includes('hielo')) {
    dislikedCategory = likedCategory === 'plato' ? 'verdura' : 'plato';
  } else if (types.includes('planta') || types.includes('bicho')) {
    dislikedCategory = likedCategory === 'plato' ? 'marisco' : 'plato';
  } else {
    const others = ALL_FOOD_CATS.filter((c) => c !== likedCategory);
    dislikedCategory = others[(dex + seed) % others.length] || 'verdura';
  }
  const pool = FOODS.filter((f) => f.category === dislikedCategory);
  const hated = pool[(dex * 5 + seed) % pool.length] || FOODS[0];
  return { dislikedCategory, dislikedFoodId: hated.id };
}

export function createFarmPokemon(
  dex: number,
  options?: {
    nickname?: string;
    isShiny?: boolean;
    personality?: PersonalityId;
    enclosureId?: string | null;
    favoriteFoodId?: string;
    x?: number;
    y?: number;
    bond?: number;
  }
): FarmPokemon {
  const sp = POKEDEX_MAP.get(dex) || POKEDEX_MAP.get(25)!;
  const seed = Math.floor(Math.random() * 50);
  const prefs = inferFoodPreferences(sp.dex, seed);
  const disliked = inferDislikedFood(sp.dex, prefs.likedCategory, seed + 7);
  const personality =
    options?.personality || PERSONALITY_IDS[Math.floor(Math.random() * PERSONALITY_IDS.length)];

  const line = getFamilyEvolutionLine(sp.dex);
  const evolutionStage =
    line.stage3.includes(sp.dex) ? 3 : line.stage2.includes(sp.dex) ? 2 : 1;

  const x = options?.x ?? (PLAYER_HOUSE_COORDS.col + 5.5) * TILE_PX;
  const y = options?.y ?? (PLAYER_HOUSE_COORDS.row + 15.5) * TILE_PX;

  return {
    uid: `fp_${sp.dex}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    dex: sp.dex,
    nickname: options?.nickname || sp.name,
    isShiny: Boolean(options?.isShiny),
    personality,
    favoriteFoodId: options?.favoriteFoodId || prefs.favoriteFoodId,
    likedCategory: prefs.likedCategory,
    dislikedCategory: disliked.dislikedCategory,
    dislikedFoodId: disliked.dislikedFoodId,
    preferredTheme: inferPreferredTheme(sp.dex),
    enclosureId: options?.enclosureId ?? null,
    equippedAccessoryId: null,
    equippedClothingId: null,
    expedition: null,
    hunger: 76,
    happiness: 72,
    energy: 86,
    hygiene: 88,
    stress: 10,
    vitality: 100,
    bond: options?.bond ?? 18,
    compatibilityScore: 72,
    health: 'sano',
    ageDays: 1,
    bornAtMs: Date.now(),
    careHoursAccumulated: 0,
    evolutionPoints: 0,
    evolutionStage,
    expeditionsCompleted: 0,
    consecutiveExpeditions: 0,
    dropMaterialId: inferPokemonDropMaterial(sp.dex),
    dropProgressSec: 0,
    dropReadyQty: 0,
    activeRequest: null,
    speechText: '¡Hola! Cuídame bien ♥',
    speechTimer: 5,
    behavior: 'explorando',
    mood: 'contento',
    lastPetAt: 0,
    lastPlayAt: 0,
    lastCleanAt: 0,
    lastFeedAt: 0,
    x,
    y,
    targetX: x,
    targetY: y,
    dirX: 0,
    dirY: 1,
    stateTimer: 2 + Math.random() * 3,
    emoteIcon: null,
    emoteTimer: 0,
    hopPhase: Math.random() * Math.PI * 2,
  };
}

function buildSectors(): MapSector[] {
  return [
    {
      id: 'sec_0_0',
      gridX: 0,
      gridY: 0,
      name: 'Jungla Esmeralda',
      subtitle: 'Selva tropical densa ideal para Planta y Bicho',
      biomeLabel: 'Jungla',
      unlocked: false,
      unlockCost: 1850,
      requiredLevel: 20,
    },
    {
      id: 'sec_1_0',
      gridX: 1,
      gridY: 0,
      name: 'Cumbres Nevadas',
      subtitle: 'Nieve fresca y hielo glaciar para tipo Hielo',
      biomeLabel: 'Nieve',
      unlocked: false,
      unlockCost: 2300,
      requiredLevel: 25,
    },
    {
      id: 'sec_2_0',
      gridX: 2,
      gridY: 0,
      name: 'Laguna Azul',
      subtitle: 'Aguas cristalinas y playas para tipo Agua',
      biomeLabel: 'Lago',
      unlocked: false,
      unlockCost: 1100,
      requiredLevel: 12,
    },
    {
      id: 'sec_0_1',
      gridX: 0,
      gridY: 1,
      name: 'Valle Otoñal',
      subtitle: 'Bosque cobrizo ideal para Fantasma y Siniestro',
      biomeLabel: 'Otoño',
      unlocked: false,
      unlockCost: 750,
      requiredLevel: 8,
    },
    {
      id: 'sec_1_1',
      gridX: 1,
      gridY: 1,
      name: 'Santuario Central',
      subtitle: 'Pradera inicial donde empezarás a construir tu granja desde cero',
      biomeLabel: 'Pradera',
      unlocked: true,
      unlockCost: 0,
      requiredLevel: 1,
    },
    {
      id: 'sec_2_1',
      gridX: 2,
      gridY: 1,
      name: 'Desierto Dorado',
      subtitle: 'Dunas cálidas y cactus para Roca, Tierra y Fuego',
      biomeLabel: 'Desierto',
      unlocked: false,
      unlockCost: 960,
      requiredLevel: 10,
    },
    {
      id: 'sec_0_2',
      gridX: 0,
      gridY: 2,
      name: 'Bosque de Cerezos',
      subtitle: 'Arboleda rosada pacífica para Hada y Psíquico',
      biomeLabel: 'Cerezos',
      unlocked: false,
      unlockCost: 1450,
      requiredLevel: 16,
    },
    {
      id: 'sec_1_2',
      gridX: 1,
      gridY: 2,
      name: 'Llanura del Sur',
      subtitle: 'Pradera amplia para construir recintos y edificios de lujo',
      biomeLabel: 'Pradera',
      unlocked: false,
      unlockCost: 520,
      requiredLevel: 6,
    },
    {
      id: 'sec_2_2',
      gridX: 2,
      gridY: 2,
      name: 'Tierras Volcánicas',
      subtitle: 'Basalto ardiente para Fuego, Dragón y Legendarios',
      biomeLabel: 'Volcán',
      unlocked: false,
      unlockCost: 3500,
      requiredLevel: 40,
    },
  ];
}

function createInitialHouseInterior(): HouseInteriorData {
  return {
    floorId: 'warm_oak',
    wallId: 'cream_plaster',
    unlockedFloors: ['warm_oak'],
    unlockedWalls: ['cream_plaster'],
    items: [
      { uid: 'hi_1', itemId: 'wall_painting', col: 5, row: 1 },
      { uid: 'hi_2', itemId: 'wall_clock', col: 10, row: 1 },
      { uid: 'hi_3', itemId: 'bed_cozy', col: 2, row: 3 },
      { uid: 'hi_4', itemId: 'rug_oval', col: 7, row: 6 },
      { uid: 'hi_5', itemId: 'sofa_green', col: 7, row: 4 },
      { uid: 'hi_6', itemId: 'potted_plant', col: 13, row: 3 },
      { uid: 'hi_7', itemId: 'dining_table', col: 11, row: 7 },
      { uid: 'hi_8', itemId: 'wood_chair', col: 11, row: 8 },
    ],
  };
}

function createInitialCropPlots(): FarmCropPlot[] {
  return CROP_PLOT_UNLOCK_LEVELS.map((_, index) => ({
    index,
    unlocked: false, // Unlocked progressively from Nv.6! Before that, get wheat/strawberries via Pokémon expeditions!
    cropId: null,
    elapsedSec: 0,
    durationSec: 0,
    ready: false,
  }));
}

function createInitialMachines(): Record<MachineId, MachineState> {
  return {
    mill: { id: 'mill', built: false, jobs: [] },
    bakery: { id: 'bakery', built: false, jobs: [] },
    lumber_mill: { id: 'lumber_mill', built: false, jobs: [] },
    cafe: { id: 'cafe', built: false, jobs: [] },
    apiary: { id: 'apiary', built: false, jobs: [] },
    dairy: { id: 'dairy', built: false, jobs: [] },
    greenhouse: { id: 'greenhouse', built: false, jobs: [] },
    fruit_dryer: { id: 'fruit_dryer', built: false, jobs: [] },
    pastry: { id: 'pastry', built: false, jobs: [] },
    toy_workshop: { id: 'toy_workshop', built: false, jobs: [] },
    accessories: { id: 'accessories', built: false, jobs: [] },
    apothecary: { id: 'apothecary', built: false, jobs: [] },
    ballsmith: { id: 'ballsmith', built: false, jobs: [] },
    plush_workshop: { id: 'plush_workshop', built: false, jobs: [] },
    mineral_forge: { id: 'mineral_forge', built: false, jobs: [] },
    candle_atelier: { id: 'candle_atelier', built: false, jobs: [] },
    pottery_kiln: { id: 'pottery_kiln', built: false, jobs: [] },
    loom_atelier: { id: 'loom_atelier', built: false, jobs: [] },
    choco_parlor: { id: 'choco_parlor', built: false, jobs: [] },
  };
}

export function createInitialFarmSave(): FarmSaveData {
  const terrain: TerrainId[] = new Array(MAP_COLS * MAP_ROWS).fill('grass');
  const fences: Array<FenceId | null> = new Array(MAP_COLS * MAP_ROWS).fill(null);
  const objects: PlacedObject[] = [];

  const setTer = (c: number, r: number, t: TerrainId) => {
    if (c >= 0 && c < MAP_COLS && r >= 0 && r < MAP_ROWS) {
      terrain[tileIndex(c, r)] = t;
    }
  };
  const setFen = (c: number, r: number, f: FenceId) => {
    if (c >= 0 && c < MAP_COLS && r >= 0 && r < MAP_ROWS) {
      fences[tileIndex(c, r)] = f;
    }
  };
  let objSeq = 1;
  const addObj = (propId: string, col: number, row: number) => {
    objects.push({ uid: `init_${objSeq++}`, propId, col, row });
  };

  // Sprinkle organic meadow wildflowers across base map
  for (let r = 0; r < MAP_ROWS; r++) {
    for (let c = 0; c < MAP_COLS; c++) {
      if ((c * 17 + r * 31) % 19 === 0) setTer(c, r, 'flower_grass');
    }
  }

  const S = (gx: number, gy: number) => ({
    c0: gx * SECTOR_COLS,
    r0: gy * SECTOR_ROWS,
  });

  // --- SECTOR (0,0) JUNGLA ESMERALDA ---
  {
    const { c0, r0 } = S(0, 0);
    for (let r = r0; r < r0 + SECTOR_ROWS; r++) {
      for (let c = c0; c < c0 + SECTOR_COLS; c++) {
        setTer(c, r, (c + r) % 9 === 0 ? 'mud' : 'jungle_grass');
      }
    }
    for (let r = r0 + 11; r <= r0 + 23; r++) {
      for (let c = c0 + 16; c <= c0 + 32; c++) setTer(c, r, 'water');
    }
    addObj('tree_jungle', c0 + 6, r0 + 5);
    addObj('tree_jungle', c0 + 38, r0 + 6);
    addObj('tree_jungle', c0 + 12, r0 + 28);
    addObj('tree_bamboo', c0 + 8, r0 + 20);
    addObj('tree_bamboo', c0 + 42, r0 + 24);
    addObj('fern_bush', c0 + 12, r0 + 14);
    addObj('lilypad', c0 + 22, r0 + 16);
    addObj('lilypad', c0 + 28, r0 + 19);
  }

  // --- SECTOR (1,0) CUMBRES NEVADAS ---
  {
    const { c0, r0 } = S(1, 0);
    for (let r = r0; r < r0 + SECTOR_ROWS; r++) {
      for (let c = c0; c < c0 + SECTOR_COLS; c++) setTer(c, r, 'snow');
    }
    for (let r = r0 + 10; r <= r0 + 24; r++) {
      for (let c = c0 + 14; c <= c0 + 38; c++) setTer(c, r, 'ice');
    }
    addObj('tree_pine', c0 + 6, r0 + 5);
    addObj('tree_pine', c0 + 44, r0 + 6);
    addObj('tree_pine', c0 + 8, r0 + 28);
    addObj('tree_pine', c0 + 42, r0 + 28);
    addObj('snow_rock', c0 + 18, r0 + 6);
    addObj('snow_rock', c0 + 34, r0 + 28);
  }

  // --- SECTOR (2,0) LAGUNA AZUL ---
  {
    const { c0, r0 } = S(2, 0);
    for (let r = r0 + 5; r <= r0 + 30; r++) {
      for (let c = c0 + 5; c <= c0 + 46; c++) {
        const edge = r <= r0 + 6 || r >= r0 + 29 || c <= c0 + 6 || c >= c0 + 45;
        setTer(c, r, edge ? 'sand' : 'water');
      }
    }
    addObj('tree_palm', c0 + 3, r0 + 8);
    addObj('tree_palm', c0 + 48, r0 + 10);
    addObj('tree_palm', c0 + 4, r0 + 26);
    addObj('tree_willow', c0 + 12, r0 + 32);
    addObj('lilypad', c0 + 18, r0 + 15);
    addObj('lilypad', c0 + 34, r0 + 21);
  }

  // --- SECTOR (0,1) VALLE OTOÑAL ---
  {
    const { c0, r0 } = S(0, 1);
    for (let r = r0; r < r0 + SECTOR_ROWS; r++) {
      for (let c = c0; c < c0 + SECTOR_COLS; c++) setTer(c, r, 'autumn_grass');
    }
    addObj('tree_autumn', c0 + 6, r0 + 5);
    addObj('tree_birch', c0 + 22, r0 + 6);
    addObj('tree_autumn', c0 + 42, r0 + 7);
    addObj('tree_birch', c0 + 12, r0 + 26);
    addObj('tree_autumn', c0 + 38, r0 + 28);
    addObj('autumn_bush', c0 + 18, r0 + 16);
    addObj('mushrooms', c0 + 30, r0 + 20);
  }

  // --- SECTOR (2,1) DESIERTO DORADO ---
  {
    const { c0, r0 } = S(2, 1);
    for (let r = r0; r < r0 + SECTOR_ROWS; r++) {
      for (let c = c0; c < c0 + SECTOR_COLS; c++) setTer(c, r, 'desert_sand');
    }
    addObj('cactus', c0 + 8, r0 + 6);
    addObj('cactus', c0 + 28, r0 + 12);
    addObj('cactus', c0 + 42, r0 + 28);
    addObj('cactus', c0 + 10, r0 + 26);
    addObj('rock_big', c0 + 24, r0 + 22);
    addObj('rock_small', c0 + 39, r0 + 8);
  }

  // --- SECTOR (0,2) BOSQUE DE CEREZOS ---
  {
    const { c0, r0 } = S(0, 2);
    for (let r = r0; r < r0 + SECTOR_ROWS; r++) {
      for (let c = c0; c < c0 + SECTOR_COLS; c++) {
        if ((c * 5 + r * 7) % 3 === 0) setTer(c, r, 'flower_grass');
      }
    }
    addObj('tree_sakura', c0 + 6, r0 + 5);
    addObj('tree_sakura', c0 + 24, r0 + 6);
    addObj('tree_sakura', c0 + 44, r0 + 12);
    addObj('tree_sakura', c0 + 12, r0 + 27);
    addObj('rose_bush', c0 + 20, r0 + 18);
    addObj('lavender_bush', c0 + 34, r0 + 24);
  }

  // --- SECTOR (1,2) LLANURA DEL SUR ---
  {
    const { c0, r0 } = S(1, 2);
    addObj('tree_apple', c0 + 8, r0 + 6);
    addObj('tree_oak', c0 + 40, r0 + 8);
    addObj('tree_oak', c0 + 12, r0 + 28);
    addObj('sunflower_patch', c0 + 24, r0 + 16);
    addObj('berry_bush', c0 + 34, r0 + 22);
  }

  // --- SECTOR (2,2) TIERRAS VOLCÁNICAS ---
  {
    const { c0, r0 } = S(2, 2);
    for (let r = r0; r < r0 + SECTOR_ROWS; r++) {
      for (let c = c0; c < c0 + SECTOR_COLS; c++) setTer(c, r, 'volcanic');
    }
    addObj('volcanic_vent', c0 + 10, r0 + 8);
    addObj('volcanic_vent', c0 + 34, r0 + 14);
    addObj('volcanic_vent', c0 + 18, r0 + 27);
    addObj('rock_big', c0 + 26, r0 + 12);
    addObj('campfire', c0 + 16, r0 + 20);
  }

  // --- SPACIOUS CENTRAL SECTOR (1,1): Huge meadow with clear hub paths and abundant room! ---
  const hubC = PLAYER_HOUSE_COORDS.col; // 64
  const hubR = PLAYER_HOUSE_COORDS.row; // 44

  for (let c = hubC; c <= hubC + 18; c++) {
    setTer(c, hubR + 4, 'dirt_path');
  }
  for (let r = hubR + 4; r <= hubR + 11; r++) {
    setTer(hubC + 6, r, 'dirt_path');
  }
  for (let r = hubR + 4; r <= hubR + 11; r++) {
    setTer(hubC + 18, r, 'stone_path');
  }

  // 1) Player's Enterable House
  addObj('player_house', PLAYER_HOUSE_COORDS.col, PLAYER_HOUSE_COORDS.row);
  addObj('mailbox', PLAYER_HOUSE_COORDS.col - 1, PLAYER_HOUSE_COORDS.row + 2);
  addObj('flower_pot', PLAYER_HOUSE_COORDS.col + 3, PLAYER_HOUSE_COORDS.row + 2);

  // 2) General Store Building (available from Level 1!)
  addObj('general_store', STORE_COORDS.col, STORE_COORDS.row);

  // 2b) Daily Pokéball Gachapon (1 free surprise Pokémon capsule per day!)
  addObj('pokeball_gachapon', GACHAPON_COORDS.col, GACHAPON_COORDS.row);

  // 3) Battle Arena Landmark ("Campo de Batalla", unlocks at Level 2!)
  addObj('battle_arena', BATTLE_ARENA_COORDS.col, BATTLE_ARENA_COORDS.row);

  // 4) Modest Starter Fenced Pen (10x7 roomy pen!)
  const penC0 = hubC + 2;
  const penC1 = hubC + 10;
  const penR0 = hubR + 12;
  const penR1 = hubR + 18;
  for (let c = penC0; c <= penC1; c++) {
    setFen(c, penR0, c === penC0 + 4 ? 'wood_gate' : 'wood_fence');
    setFen(c, penR1, 'wood_fence');
  }
  for (let r = penR0; r <= penR1; r++) {
    setFen(penC0, r, 'wood_fence');
    setFen(penC1, r, 'wood_fence');
  }
  addObj('pet_bed', penC0 + 1, penR0 + 1);
  addObj('feeder_bowl', penC1 - 1, penR0 + 1);

  // Natural perimeter oak trees around the vast central meadow
  addObj('tree_oak', C0 + 2, R0 + 2);
  addObj('tree_oak', C0 + 2, R0 + 20);
  addObj('tree_oak', C0 + 4, R0 + 32);
  addObj('tree_oak', C0 + 48, R0 + 3);
  addObj('tree_oak', C0 + 48, R0 + 18);
  addObj('tree_oak', C0 + 47, R0 + 31);

  const nowDate = new Date();
  const realLocalHours =
    nowDate.getHours() + nowDate.getMinutes() / 60 + nowDate.getSeconds() / 3600;

  return {
    version: 6,
    starterChosen: false,
    tutorialSeen: true,
    tutorialStep: 0,
    lastSavedAt: Date.now(),
    lastWildCaptureAt: 0,
    wildLastRerollDate: '',
    battleDailyDate: '',
    battleDailyCount: 0,
    activeBattleOpponent: null,
    battleOpponentExpiresAtMs: 0,
    socialNursery: null,
    hotelBreeding: null,
    petFriendships: {},
    vendingSpinsCount: 0,
    albumMoments: [],
    discoveredShinyDexes: [],
    playerProfile: {
      name: 'Cuidador',
      avatarDex: 25,
      avatarShiny: false,
    },
    farmName: 'Granja Valserena',
    coins: 750,
    level: 1,
    xp: 0,
    day: 1,
    gameHours: realLocalHours,
    weather: 'soleado',
    shinyCharmOwned: false,
    incubatorSpeedLevel: 0,
    ancestralTreeLevel: 0,
    activeLure: null,
    facilityCooldowns: {},
    orderBoard: [
      generateOrderBoardOrder(1, 1),
      generateOrderBoardOrder(1, 2),
      generateOrderBoardOrder(1, 4),
    ],
    deliveryTruck: generateDeliveryTruck(1, 0),
    visitors: [],
    weeklyLegendary: createWeeklyLegendaryForWeek(),
    photoAlbum: [],
    sectors: buildSectors(),
    terrain,
    fences,
    objects,
    pokemon: [],
    lostPokemonNames: [],
    eggs: [],
    cropPlots: createInitialCropPlots(),
    machines: createInitialMachines(),
    materialInventory: {},
    accessoryInventory: {},
    clothingInventory: {},
    pendingLevelUnlock: null,
    seenUnlockLevels: [],
    house: createInitialHouseInterior(),
    interiorInventory: {},
    foodInventory: {
      blueberries: 3,
      carrot: 1,
    },
    ballInventory: {
      pokeball: 3,
      superball: 0,
      ultraball: 0,
      lujoball: 0,
      masterball: 0,
    },
    medicineInventory: {
      pocion: 1,
      superpocion: 0,
      curatotal: 0,
      vitamina: 0,
      caramelo: 0,
      tonico_evo: 0,
    },
    decorInventory: {},
    fenceInventory: {
      wood_fence: 8,
      white_fence: 0,
      hedge_fence: 0,
      stone_wall: 0,
      wood_gate: 1,
      bamboo_fence: 0,
      iron_fence: 0,
      sakura_hedge: 0,
      pastel_pink_fence: 0,
      sky_blue_fence: 0,
      mint_fence: 0,
      lavender_fence: 0,
      sunshine_fence: 0,
      coral_fence: 0,
      red_barn_fence: 0,
      gold_royal_fence: 0,
      teal_fence: 0,
      walnut_fence: 0,
    },
    discoveredDexes: [],
    claimedAlbumSpeciesDexes: [],
    claimedAlbumShinyDexes: [],
    claimedBondMilestones: [],
    farmCollectibles: [],
    resourceNodes: createInitialResourceNodes(),
    poops: [],
    lastPoopTickAtMs: Date.now(),
    dailyMissionsDate: getTodayDateKey(nowDate),
    dailyMissions: generateDailyMissionsForDate(getTodayDateKey(nowDate), 1),
    claimedMissionIds: [],
    seenFeatureAlerts: [],
    // Living World & Daily Gachapon fields (relaxed pacing so events feel special!)
    weatherChangedAtMs: Date.now(),
    rainbowUntilMs: 0,
    lastDailyBallGachaDate: '',
    dailyBonusDate: getTodayDateKey(nowDate),
    dailyBonusId: 'bakery_double',
    travelingMerchant: null,
    nextMerchantAtMs: Date.now() + 480 * 1000, // ~8 min
    mischievousPest: null,
    nextPestAtMs: Date.now() + 540 * 1000, // ~9 min
    welcomeDish: { placedFoodId: null, placedAtMs: 0, attractedDex: null, attractedShiny: false, secretComboTitle: null },
    discoveredSecretRecipes: [],
    stowawayEncounter: null,
    shakingProp: null,
    nextShakingPropAtMs: Date.now() + 210 * 1000, // ~3.5 min
    migrationEvent: null,
    nextMigrationAtMs: Date.now() + 1080 * 1000, // ~18 min
    rescueChain: null,
    nextRescueChainAtMs: Date.now() + 840 * 1000, // ~14 min
    pendingExpeditionChoice: null,
    stats: {
      caughtCount: 0,
      hatchedCount: 0,
      healedCount: 0,
      builtCount: 0,
      careSessionsCount: 0,
      cleanSessionsCount: 0,
      playSessionsCount: 0,
      shinyFoundCount: 0,
      houseDecorPlacedCount: 8,
      maxCompatibilityReached: 70,
      harvestedCropsCount: 0,
      craftedItemsCount: 0,
      collectedDropsCount: 0,
      fulfilledRequestsCount: 0,
      evolvedCount: 0,
      ordersCompletedCount: 0,
      visitorsHelpedCount: 0,
      photosTakenCount: 0,
      expeditionsCompletedCount: 0,
    },
  };
}

export function loadFarmSave(): FarmSaveData {
  try {
    const raw = localStorage.getItem(FARM_SAVE_KEY);
    if (!raw) return createInitialFarmSave();
    const parsed = JSON.parse(raw) as Partial<FarmSaveData>;
    const OLD_SEC_C = 32;
    const OLD_SEC_R = 22;
    const OLD_MAP_COLS = OLD_SEC_C * 3; // 96
    const OLD_MAP_ROWS = OLD_SEC_R * 3; // 66
    const isOldGrid =
      Array.isArray(parsed.terrain) && parsed.terrain.length === OLD_MAP_COLS * OLD_MAP_ROWS;
    const isCurrentGrid =
      Array.isArray(parsed.terrain) && parsed.terrain.length === MAP_COLS * MAP_ROWS;

    if (!parsed || parsed.version !== 6 || (!isCurrentGrid && !isOldGrid)) {
      return createInitialFarmSave();
    }
    const base = createInitialFarmSave();

    // Lossless map expansion migration: copy old 96x66 sectors centered into the expanded 156x108 world!
    let finalTerrain: TerrainId[] = isCurrentGrid ? (parsed.terrain as TerrainId[]) : [...base.terrain];
    let finalFences: Array<FenceId | null> = isCurrentGrid
      ? Array.isArray(parsed.fences) && parsed.fences.length === MAP_COLS * MAP_ROWS
        ? (parsed.fences as Array<FenceId | null>)
        : [...base.fences]
      : new Array(MAP_COLS * MAP_ROWS).fill(null);

    const mapOldCol = (oc: number) => {
      const gx = Math.max(0, Math.min(2, Math.floor(oc / OLD_SEC_C)));
      const lc = oc - gx * OLD_SEC_C;
      return gx * SECTOR_COLS + MIG_OFF_C + lc;
    };
    const mapOldRow = (or: number) => {
      const gy = Math.max(0, Math.min(2, Math.floor(or / OLD_SEC_R)));
      const lr = or - gy * OLD_SEC_R;
      return gy * SECTOR_ROWS + MIG_OFF_R + lr;
    };
    const mapOldWorldX = (wx: number) => {
      const oc = wx / TILE_PX;
      const gx = Math.max(0, Math.min(2, Math.floor(oc / OLD_SEC_C)));
      const lc = oc - gx * OLD_SEC_C;
      return (gx * SECTOR_COLS + MIG_OFF_C + lc) * TILE_PX;
    };
    const mapOldWorldY = (wy: number) => {
      const or = wy / TILE_PX;
      const gy = Math.max(0, Math.min(2, Math.floor(or / OLD_SEC_R)));
      const lr = or - gy * OLD_SEC_R;
      return (gy * SECTOR_ROWS + MIG_OFF_R + lr) * TILE_PX;
    };

    if (isOldGrid) {
      const oldTerr = parsed.terrain as TerrainId[];
      const oldFenc = Array.isArray(parsed.fences)
        ? (parsed.fences as Array<FenceId | null>)
        : new Array(OLD_MAP_COLS * OLD_MAP_ROWS).fill(null);
      for (let or = 0; or < OLD_MAP_ROWS; or++) {
        for (let oc = 0; oc < OLD_MAP_COLS; oc++) {
          const nc = mapOldCol(oc);
          const nr = mapOldRow(or);
          const oldIdx = or * OLD_MAP_COLS + oc;
          const newIdx = tileIndex(nc, nr);
          finalTerrain[newIdx] = oldTerr[oldIdx];
          finalFences[newIdx] = oldFenc[oldIdx] ?? null;
        }
      }
    }

    const pokemon = (parsed.pokemon || []).map((p) => {
      const dis = inferDislikedFood(p.dex, p.likedCategory, 3);
      const migratedX = isOldGrid ? mapOldWorldX(p.x) : p.x;
      const migratedY = isOldGrid ? mapOldWorldY(p.y) : p.y;
      const migratedTX = isOldGrid ? mapOldWorldX(p.targetX) : p.targetX;
      const migratedTY = isOldGrid ? mapOldWorldY(p.targetY) : p.targetY;
      // Convert legacy careHoursAccumulated smoothly into evolutionPoints if missing
      const existingPts =
        typeof p.evolutionPoints === 'number'
          ? p.evolutionPoints
          : Math.round((typeof p.careHoursAccumulated === 'number' ? p.careHoursAccumulated : 0) * 6);
      return {
        ...p,
        x: migratedX,
        y: migratedY,
        targetX: migratedTX,
        targetY: migratedTY,
        enclosureId: isOldGrid ? null : p.enclosureId,
        dislikedCategory: p.dislikedCategory || dis.dislikedCategory,
        dislikedFoodId: p.dislikedFoodId || dis.dislikedFoodId,
        equippedAccessoryId: p.equippedAccessoryId ?? null,
        equippedClothingId: p.equippedClothingId ?? null,
        expedition: p.expedition ?? null,
        vitality: typeof p.vitality === 'number' ? p.vitality : 100,
        bornAtMs: typeof p.bornAtMs === 'number' ? p.bornAtMs : Date.now(),
        careHoursAccumulated: typeof p.careHoursAccumulated === 'number' ? p.careHoursAccumulated : 0,
        evolutionPoints: existingPts,
        evolutionStage: typeof p.evolutionStage === 'number' ? p.evolutionStage : 1,
        expeditionsCompleted: typeof p.expeditionsCompleted === 'number' ? p.expeditionsCompleted : 0,
        consecutiveExpeditions:
          typeof p.consecutiveExpeditions === 'number' ? p.consecutiveExpeditions : 0,
        dropMaterialId: p.dropMaterialId || inferPokemonDropMaterial(p.dex),
        dropProgressSec: typeof p.dropProgressSec === 'number' ? p.dropProgressSec : 0,
        dropReadyQty: typeof p.dropReadyQty === 'number' ? p.dropReadyQty : 0,
        activeRequest: p.activeRequest ?? null,
        speechText: p.speechText ?? null,
        speechTimer: typeof p.speechTimer === 'number' ? p.speechTimer : 0,
      };
    });

    const curWeek = getCurrentWeekKey();
    const weeklyLegendary =
      parsed.weeklyLegendary && parsed.weeklyLegendary.weekKey === curWeek
        ? parsed.weeklyLegendary
        : createWeeklyLegendaryForWeek(curWeek);

    const nowDate = new Date();
    const realLocalHours =
      nowDate.getHours() + nowDate.getMinutes() / 60 + nowDate.getSeconds() / 3600;

    const migratedObjects = Array.isArray(parsed.objects)
      ? parsed.objects.map((o) =>
          isOldGrid ? { ...o, col: mapOldCol(o.col), row: mapOldRow(o.row) } : { ...o }
        )
      : [...base.objects];
    if (!migratedObjects.some((o) => o.propId === 'general_store')) {
      migratedObjects.push({
        uid: 'fixed_general_store',
        propId: 'general_store',
        col: STORE_COORDS.col,
        row: STORE_COORDS.row,
      });
    }
    if (!migratedObjects.some((o) => o.propId === 'pokeball_gachapon')) {
      migratedObjects.push({
        uid: 'fixed_pokeball_gachapon',
        propId: 'pokeball_gachapon',
        col: GACHAPON_COORDS.col,
        row: GACHAPON_COORDS.row,
      });
    }
    if (!migratedObjects.some((o) => o.propId === 'battle_arena')) {
      migratedObjects.push({
        uid: 'fixed_battle_arena',
        propId: 'battle_arena',
        col: BATTLE_ARENA_COORDS.col,
        row: BATTLE_ARENA_COORDS.row,
      });
    }

    const nowMs = Date.now();
    const migratedVisitors = Array.isArray(parsed.visitors)
      ? parsed.visitors
          .filter((v) => v.expiresAtMs > nowMs)
          .slice(0, 4)
          .map((v, idx) => {
            const qPos = getVisitorQueuePos(idx);
            return { ...v, x: qPos.x, y: qPos.y };
          })
      : base.visitors;

    const migratedCollectibles = Array.isArray(parsed.farmCollectibles)
      ? parsed.farmCollectibles.map((c) =>
          isOldGrid
            ? {
                ...c,
                col: mapOldCol(c.col),
                row: mapOldRow(c.row),
                x: mapOldWorldX(c.x),
                y: mapOldWorldY(c.y),
              }
            : c
        )
      : [];

    const todayKey = getTodayDateKey(nowDate);
    const hasTodayDailies =
      parsed.dailyMissionsDate === todayKey &&
      Array.isArray(parsed.dailyMissions) &&
      parsed.dailyMissions.length > 0;

    const migratedTruck: DeliveryTruckState = parsed.deliveryTruck
      ? {
          ...parsed.deliveryTruck,
          departsAtMs:
            parsed.deliveryTruck.status === 'parked'
              ? typeof parsed.deliveryTruck.departsAtMs === 'number'
                ? parsed.deliveryTruck.departsAtMs
                : Date.now() + TRUCK_PARKED_DURATION_MS
              : 0,
        }
      : base.deliveryTruck;

    // Also update unlocked-sector metadata costs safely while preserving unlocked flags
    const freshSectors = buildSectors();
    const migratedSectors = freshSectors.map((fs) => {
      const old = (parsed.sectors || []).find((s) => s.id === fs.id);
      return old ? { ...fs, unlocked: Boolean(old.unlocked) } : fs;
    });

    return {
      ...base,
      ...parsed,
      version: 6,
      sectors: migratedSectors,
      terrain: finalTerrain,
      fences: finalFences,
      objects: migratedObjects,
      gameHours: realLocalHours,
      lastSavedAt: typeof parsed.lastSavedAt === 'number' ? parsed.lastSavedAt : Date.now(),
      lastWildCaptureAt: typeof parsed.lastWildCaptureAt === 'number' ? parsed.lastWildCaptureAt : 0,
      wildLastRerollDate: typeof parsed.wildLastRerollDate === 'string' ? parsed.wildLastRerollDate : '',
      battleDailyDate: typeof parsed.battleDailyDate === 'string' ? parsed.battleDailyDate : '',
      battleDailyCount: typeof parsed.battleDailyCount === 'number' ? parsed.battleDailyCount : 0,
      activeBattleOpponent: parsed.activeBattleOpponent ?? null,
      battleOpponentExpiresAtMs:
        typeof parsed.battleOpponentExpiresAtMs === 'number' ? parsed.battleOpponentExpiresAtMs : 0,
      socialNursery: parsed.socialNursery ?? null,
      hotelBreeding: parsed.hotelBreeding ?? null,
      petFriendships: parsed.petFriendships || {},
      vendingSpinsCount: typeof parsed.vendingSpinsCount === 'number' ? parsed.vendingSpinsCount : 0,
      albumMoments: Array.isArray(parsed.albumMoments) ? parsed.albumMoments : [],
      discoveredShinyDexes: Array.isArray(parsed.discoveredShinyDexes) ? parsed.discoveredShinyDexes : [],
      claimedAlbumSpeciesDexes: Array.isArray(parsed.claimedAlbumSpeciesDexes)
        ? parsed.claimedAlbumSpeciesDexes
        : [],
      claimedAlbumShinyDexes: Array.isArray(parsed.claimedAlbumShinyDexes)
        ? parsed.claimedAlbumShinyDexes
        : [],
      claimedBondMilestones: Array.isArray(parsed.claimedBondMilestones)
        ? parsed.claimedBondMilestones
        : [],
      farmCollectibles: migratedCollectibles,
      resourceNodes:
        Array.isArray(parsed.resourceNodes) && parsed.resourceNodes.length > 0
          ? parsed.resourceNodes
          : createInitialResourceNodes(),
      poops: Array.isArray(parsed.poops) ? parsed.poops : [],
      lastPoopTickAtMs:
        typeof parsed.lastPoopTickAtMs === 'number' ? parsed.lastPoopTickAtMs : Date.now(),
      visitors: migratedVisitors,
      dailyMissionsDate: todayKey,
      dailyMissions: hasTodayDailies
        ? parsed.dailyMissions!
        : generateDailyMissionsForDate(todayKey, parsed.level || 1),
      tutorialSeen: Boolean(parsed.tutorialSeen),
      tutorialStep: typeof parsed.tutorialStep === 'number' ? parsed.tutorialStep : 0,
      playerProfile: parsed.playerProfile || base.playerProfile,
      ancestralTreeLevel: typeof parsed.ancestralTreeLevel === 'number' ? parsed.ancestralTreeLevel : 0,
      activeLure: parsed.activeLure ?? null,
      facilityCooldowns: parsed.facilityCooldowns || {},
      orderBoard: Array.isArray(parsed.orderBoard) && parsed.orderBoard.length > 0 ? parsed.orderBoard : base.orderBoard,
      deliveryTruck: migratedTruck,
      weeklyLegendary,
      photoAlbum: Array.isArray(parsed.photoAlbum) ? parsed.photoAlbum : [],
      pokemon,
      lostPokemonNames: Array.isArray(parsed.lostPokemonNames) ? parsed.lostPokemonNames : [],
      cropPlots:
        Array.isArray(parsed.cropPlots) && parsed.cropPlots.length === CROP_PLOT_UNLOCK_LEVELS.length
          ? parsed.cropPlots
          : base.cropPlots,
      machines: { ...base.machines, ...(parsed.machines || {}) },
      materialInventory: { ...base.materialInventory, ...(parsed.materialInventory || {}) },
      accessoryInventory: { ...base.accessoryInventory, ...(parsed.accessoryInventory || {}) },
      clothingInventory: { ...base.clothingInventory, ...(parsed.clothingInventory || {}) },
      pendingLevelUnlock:
        typeof parsed.pendingLevelUnlock === 'number' ? parsed.pendingLevelUnlock : null,
      seenUnlockLevels: Array.isArray(parsed.seenUnlockLevels) ? parsed.seenUnlockLevels : [],
      medicineInventory: { ...base.medicineInventory, ...(parsed.medicineInventory || {}) },
      fenceInventory: { ...base.fenceInventory, ...(parsed.fenceInventory || {}) },
      seenFeatureAlerts: Array.isArray(parsed.seenFeatureAlerts) ? parsed.seenFeatureAlerts : [],
      weatherChangedAtMs:
        typeof parsed.weatherChangedAtMs === 'number' ? parsed.weatherChangedAtMs : Date.now(),
      rainbowUntilMs: typeof parsed.rainbowUntilMs === 'number' ? parsed.rainbowUntilMs : 0,
      lastDailyBallGachaDate:
        typeof parsed.lastDailyBallGachaDate === 'string' ? parsed.lastDailyBallGachaDate : '',
      dailyBonusDate:
        typeof parsed.dailyBonusDate === 'string' ? parsed.dailyBonusDate : todayKey,
      dailyBonusId: parsed.dailyBonusId || base.dailyBonusId,
      travelingMerchant: parsed.travelingMerchant ?? null,
      nextMerchantAtMs:
        typeof parsed.nextMerchantAtMs === 'number'
          ? parsed.nextMerchantAtMs
          : Date.now() + 480 * 1000,
      mischievousPest: parsed.mischievousPest ?? null,
      nextPestAtMs:
        typeof parsed.nextPestAtMs === 'number' ? parsed.nextPestAtMs : Date.now() + 540 * 1000,
      welcomeDish: parsed.welcomeDish || base.welcomeDish,
      discoveredSecretRecipes: Array.isArray(parsed.discoveredSecretRecipes)
        ? parsed.discoveredSecretRecipes
        : [],
      stowawayEncounter: parsed.stowawayEncounter ?? null,
      shakingProp: parsed.shakingProp ?? null,
      nextShakingPropAtMs:
        typeof parsed.nextShakingPropAtMs === 'number'
          ? parsed.nextShakingPropAtMs
          : Date.now() + 210 * 1000,
      migrationEvent: parsed.migrationEvent ?? null,
      nextMigrationAtMs:
        typeof parsed.nextMigrationAtMs === 'number'
          ? parsed.nextMigrationAtMs
          : Date.now() + 1080 * 1000,
      rescueChain: parsed.rescueChain ?? null,
      nextRescueChainAtMs:
        typeof parsed.nextRescueChainAtMs === 'number'
          ? parsed.nextRescueChainAtMs
          : Date.now() + 840 * 1000,
      pendingExpeditionChoice: parsed.pendingExpeditionChoice ?? null,
      stats: { ...base.stats, ...(parsed.stats || {}) },
    };
  } catch {
    return createInitialFarmSave();
  }
}

export function saveFarmData(save: FarmSaveData): void {
  try {
    save.lastSavedAt = Date.now();
    localStorage.setItem(FARM_SAVE_KEY, JSON.stringify(save));
  } catch {
    // ignore quota errors
  }
}

export function getSectorCenterWorld(gridX: number, gridY: number): { x: number; y: number } {
  return {
    x: (gridX * SECTOR_COLS + SECTOR_COLS / 2) * TILE_PX,
    y: (gridY * SECTOR_ROWS + SECTOR_ROWS / 2) * TILE_PX,
  };
}
