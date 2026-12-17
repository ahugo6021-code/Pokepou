import type { GrassPatch, Obstacle, ObstacleKind } from './types';

// Crisp high-resolution procedural pixel-art Pokémon Stadium
// Logical pixel grid: 1200 x 760 crisp pixel-art texture mapped cleanly at 5 world units per pixel (6000 x 3800 world)
export const PIX_W = 1200;
export const PIX_H = 760;
export const WORLD_TO_PIX = 5;
export const PIX_SCALE = 1;
export const HI_W = PIX_W;
export const HI_H = PIX_H;

export const WORLD = {
  imgLeft: -(PIX_W * WORLD_TO_PIX) / 2,   // -3000
  imgRight: (PIX_W * WORLD_TO_PIX) / 2,   // +3000
  imgTop: -(PIX_H * WORLD_TO_PIX) / 2,    // -1900
  imgBottom: (PIX_H * WORLD_TO_PIX) / 2,  // +1900
  imgW: PIX_W * WORLD_TO_PIX,             // 6000
  imgH: PIX_H * WORLD_TO_PIX,             // 3800
};

// Greatly expanded playable arena inside the stadium walls (4320 x 2640 — ~3x larger combat area)
export const ARENA_BOUNDS = {
  minX: -2160,
  maxX: 2160,
  minZ: -1320,
  maxZ: 1320,
  cornerBevel: 360,
};

interface ObstaclePlacement {
  id: string;
  kind: ObstacleKind;
  x: number;
  z: number;
  rx: number;
  rz: number;
  destructible: boolean;
  hp: number;
}

const OBSTACLE_LAYOUT: ObstaclePlacement[] = [
  // Indestructible Stadium Trees (outer flanks & corners)
  { id: 'tree_nw', kind: 'tree', x: -1820, z: -980, rx: 52, rz: 36, destructible: false, hp: 9999 },
  { id: 'tree_ne', kind: 'tree', x: 1820, z: -980, rx: 52, rz: 36, destructible: false, hp: 9999 },
  { id: 'tree_sw', kind: 'tree', x: -1820, z: 960, rx: 52, rz: 36, destructible: false, hp: 9999 },
  { id: 'tree_se', kind: 'tree', x: 1820, z: 960, rx: 52, rz: 36, destructible: false, hp: 9999 },
  { id: 'tree_top_fl', kind: 'tree', x: -1020, z: -1090, rx: 48, rz: 34, destructible: false, hp: 9999 },
  { id: 'tree_top_fr', kind: 'tree', x: 1020, z: -1090, rx: 48, rz: 34, destructible: false, hp: 9999 },
  { id: 'tree_bot_fl', kind: 'tree', x: -1020, z: 1080, rx: 48, rz: 34, destructible: false, hp: 9999 },
  { id: 'tree_bot_fr', kind: 'tree', x: 1020, z: 1080, rx: 48, rz: 34, destructible: false, hp: 9999 },
  { id: 'tree_top_c', kind: 'tree', x: 0, z: -1120, rx: 50, rz: 34, destructible: false, hp: 9999 },
  { id: 'tree_bot_c', kind: 'tree', x: 0, z: 1110, rx: 50, rz: 34, destructible: false, hp: 9999 },

  // Indestructible Granite Boulders (strategic cover pillars across lanes)
  { id: 'rock_ul', kind: 'rock', x: -920, z: -520, rx: 52, rz: 36, destructible: false, hp: 9999 },
  { id: 'rock_ur', kind: 'rock', x: 920, z: -520, rx: 52, rz: 36, destructible: false, hp: 9999 },
  { id: 'rock_ll', kind: 'rock', x: -920, z: 520, rx: 52, rz: 36, destructible: false, hp: 9999 },
  { id: 'rock_lr', kind: 'rock', x: 920, z: 520, rx: 52, rz: 36, destructible: false, hp: 9999 },
  { id: 'rock_mid_n', kind: 'rock', x: 0, z: -690, rx: 50, rz: 34, destructible: false, hp: 9999 },
  { id: 'rock_mid_s', kind: 'rock', x: 0, z: 690, rx: 50, rz: 34, destructible: false, hp: 9999 },
  { id: 'rock_outer_w', kind: 'rock', x: -1680, z: -360, rx: 48, rz: 34, destructible: false, hp: 9999 },
  { id: 'rock_outer_e', kind: 'rock', x: 1680, z: -360, rx: 48, rz: 34, destructible: false, hp: 9999 },
  { id: 'rock_outer_sw', kind: 'rock', x: -1680, z: 360, rx: 48, rz: 34, destructible: false, hp: 9999 },
  { id: 'rock_outer_se', kind: 'rock', x: 1680, z: 360, rx: 48, rz: 34, destructible: false, hp: 9999 },

  // Destructible Cracked Boulders (medium cover, breakable)
  { id: 'crock_nw', kind: 'cracked_rock', x: -1360, z: -480, rx: 40, rz: 30, destructible: true, hp: 220 },
  { id: 'crock_ne', kind: 'cracked_rock', x: 1360, z: -480, rx: 40, rz: 30, destructible: true, hp: 220 },
  { id: 'crock_sw', kind: 'cracked_rock', x: -1360, z: 480, rx: 40, rz: 30, destructible: true, hp: 220 },
  { id: 'crock_se', kind: 'cracked_rock', x: 1360, z: 480, rx: 40, rz: 30, destructible: true, hp: 220 },
  { id: 'crock_cn', kind: 'cracked_rock', x: -480, z: -860, rx: 40, rz: 30, destructible: true, hp: 220 },
  { id: 'crock_cn2', kind: 'cracked_rock', x: 480, z: -860, rx: 40, rz: 30, destructible: true, hp: 220 },
  { id: 'crock_cs', kind: 'cracked_rock', x: -480, z: 860, rx: 40, rz: 30, destructible: true, hp: 220 },
  { id: 'crock_cs2', kind: 'cracked_rock', x: 480, z: 860, rx: 40, rz: 30, destructible: true, hp: 220 },

  // Destructible Wooden Barrels & Supply Crates (fast breakable cover + energy/PS drop)
  { id: 'barrel_c1', kind: 'barrel', x: -390, z: -260, rx: 30, rz: 24, destructible: true, hp: 130 },
  { id: 'barrel_c2', kind: 'barrel', x: 390, z: -260, rx: 30, rz: 24, destructible: true, hp: 130 },
  { id: 'barrel_c3', kind: 'barrel', x: -390, z: 260, rx: 30, rz: 24, destructible: true, hp: 130 },
  { id: 'barrel_c4', kind: 'barrel', x: 390, z: 260, rx: 30, rz: 24, destructible: true, hp: 130 },
  { id: 'crate_w1', kind: 'crate', x: -1580, z: 0, rx: 32, rz: 25, destructible: true, hp: 165 },
  { id: 'crate_e1', kind: 'crate', x: 1580, z: 0, rx: 32, rz: 25, destructible: true, hp: 165 },
  { id: 'crate_m1', kind: 'crate', x: -820, z: 0, rx: 32, rz: 25, destructible: true, hp: 165 },
  { id: 'crate_m2', kind: 'crate', x: 820, z: 0, rx: 32, rz: 25, destructible: true, hp: 165 },
  { id: 'crate_n1', kind: 'crate', x: -290, z: -820, rx: 32, rz: 25, destructible: true, hp: 165 },
  { id: 'crate_n2', kind: 'crate', x: 290, z: -820, rx: 32, rz: 25, destructible: true, hp: 165 },
  { id: 'barrel_s1', kind: 'barrel', x: -290, z: 820, rx: 30, rz: 24, destructible: true, hp: 130 },
  { id: 'barrel_s2', kind: 'barrel', x: 290, z: 820, rx: 30, rz: 24, destructible: true, hp: 130 },
];

export function buildCalibratedObstacles(): Obstacle[] {
  return OBSTACLE_LAYOUT.map((sp) => ({
    id: sp.id,
    kind: sp.kind,
    x: sp.x,
    z: sp.z,
    rx: sp.rx,
    rz: sp.rz,
    destructible: sp.destructible,
    hp: sp.hp,
    maxHp: sp.hp,
    hitFlash: 0,
    hitShake: 0,
  }));
}

const GRASS_LAYOUT: Array<{ x: number; z: number; w: number; h: number }> = [
  { x: -640, z: -260, w: 250, h: 175 },
  { x: 640, z: -260, w: 250, h: 175 },
  { x: -640, z: 260, w: 250, h: 175 },
  { x: 640, z: 260, w: 250, h: 175 },
  { x: 0, z: -430, w: 230, h: 135 },
  { x: 0, z: 430, w: 230, h: 135 },
  { x: -1380, z: -760, w: 230, h: 165 },
  { x: 1380, z: -760, w: 230, h: 165 },
  { x: -1380, z: 760, w: 230, h: 165 },
  { x: 1380, z: 760, w: 230, h: 165 },
  { x: -1200, z: 0, w: 200, h: 150 },
  { x: 1200, z: 0, w: 200, h: 150 },
  { x: -580, z: -960, w: 220, h: 145 },
  { x: 580, z: 960, w: 220, h: 145 },
];

export function buildCalibratedGrassPatches(): GrassPatch[] {
  return GRASS_LAYOUT.map((g) => ({
    x: g.x,
    z: g.z,
    w: g.w,
    h: g.h,
    rustle: 0,
  }));
}

export function clampInsideArena(wx: number, wz: number, radius: number): { x: number; z: number; hitBoundary: boolean } {
  let x = wx;
  let z = wz;
  let hit = false;

  const minX = ARENA_BOUNDS.minX + radius;
  const maxX = ARENA_BOUNDS.maxX - radius;
  const minZ = ARENA_BOUNDS.minZ + radius * 0.85;
  const maxZ = ARENA_BOUNDS.maxZ - radius * 0.85;

  if (x < minX) { x = minX; hit = true; }
  if (x > maxX) { x = maxX; hit = true; }
  if (z < minZ) { z = minZ; hit = true; }
  if (z > maxZ) { z = maxZ; hit = true; }

  // Octagonal stadium corners
  const bev = (ARENA_BOUNDS.maxX - ARENA_BOUNDS.cornerBevel) + (ARENA_BOUNDS.maxZ) - radius * 0.9;
  const s1 = x + z;
  if (s1 > bev) {
    const d = (s1 - bev) * 0.5;
    x -= d;
    z -= d;
    hit = true;
  }
  const s2 = (-x) + z;
  if (s2 > bev) {
    const d = (s2 - bev) * 0.5;
    x += d;
    z -= d;
    hit = true;
  }
  const s3 = x + (-z);
  if (s3 > bev) {
    const d = (s3 - bev) * 0.5;
    x -= d;
    z += d;
    hit = true;
  }
  const s4 = (-x) + (-z);
  if (s4 > bev) {
    const d = (s4 - bev) * 0.5;
    x += d;
    z += d;
    hit = true;
  }

  return { x, z, hitBoundary: hit };
}

export function resolveCircleVsObstacles(
  wx: number,
  wz: number,
  radius: number,
  obstacles: Obstacle[]
): { x: number; z: number } {
  let x = wx;
  let z = wz;

  for (let pass = 0; pass < 2; pass++) {
    for (const obs of obstacles) {
      const rx = obs.rx + radius;
      const rz = obs.rz + radius * 0.85;
      const nx = (x - obs.x) / rx;
      const nz = (z - obs.z) / rz;
      const d2 = nx * nx + nz * nz;
      if (d2 < 1) {
        if (d2 < 0.0001) {
          z = obs.z + rz;
        } else {
          const d = Math.sqrt(d2);
          x = obs.x + (nx / d) * rx;
          z = obs.z + (nz / d) * rz;
        }
      }
    }
    const clamped = clampInsideArena(x, z, radius);
    x = clamped.x;
    z = clamped.z;
  }

  return { x, z };
}

export function isPointInsideObstacle(
  wx: number,
  wz: number,
  radius: number,
  obstacles: Obstacle[]
): Obstacle | null {
  for (const obs of obstacles) {
    const rx = obs.rx + radius;
    const rz = obs.rz + radius * 0.85;
    const nx = (wx - obs.x) / rx;
    const nz = (wz - obs.z) / rz;
    if (nx * nx + nz * nz < 1) return obs;
  }
  return null;
}

export function raycastObstacles(
  x0: number,
  z0: number,
  angle: number,
  maxRange: number,
  obstacles: Obstacle[]
): { range: number; hitObstacle: Obstacle | null } {
  const cosA = Math.cos(angle);
  const sinA = Math.sin(angle);
  const step = 12;
  for (let d = step; d <= maxRange; d += step) {
    const px = x0 + cosA * d;
    const pz = z0 + sinA * d;
    const obs = isPointInsideObstacle(px, pz, 8, obstacles);
    if (obs) {
      return { range: Math.max(24, d - step * 0.5), hitObstacle: obs };
    }
    const c = clampInsideArena(px, pz, 8);
    if (c.hitBoundary) {
      return { range: Math.max(24, d), hitObstacle: null };
    }
  }
  return { range: maxRange, hitObstacle: null };
}

export interface StadiumAssets {
  loaded: boolean;
  hiResCanvas: HTMLCanvasElement | null;
  cutouts: Map<string, HTMLCanvasElement>;
}

// ---------- Pixel-Art Helpers ----------
function makePixCanvas(pw: number, ph: number): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } {
  const c = document.createElement('canvas');
  c.width = pw;
  c.height = ph;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  return { canvas: c, ctx };
}

function upscaleCrisp(src: HTMLCanvasElement, scale: number): HTMLCanvasElement {
  const out = document.createElement('canvas');
  out.width = src.width * scale;
  out.height = src.height * scale;
  const g = out.getContext('2d')!;
  g.imageSmoothingEnabled = false;
  g.drawImage(src, 0, 0, out.width, out.height);
  return out;
}

function pxEllipse(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  color: string
) {
  ctx.fillStyle = color;
  const x0 = Math.floor(cx - rx);
  const x1 = Math.ceil(cx + rx);
  const y0 = Math.floor(cy - ry);
  const y1 = Math.ceil(cy + ry);
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const dx = (x - cx) / rx;
      const dy = (y - cy) / ry;
      if (dx * dx + dy * dy <= 1) {
        ctx.fillRect(x, y, 1, 1);
      }
    }
  }
}

function buildPokemonStadiumPixelMap(): HTMLCanvasElement {
  const { canvas: pix, ctx } = makePixCanvas(PIX_W, PIX_H);

  // Outer sky / stadium roof apron
  ctx.fillStyle = '#1b263b';
  ctx.fillRect(0, 0, PIX_W, PIX_H);

  // Outer concrete promenade
  ctx.fillStyle = '#334155';
  ctx.fillRect(16, 12, PIX_W - 32, PIX_H - 24);
  ctx.fillStyle = '#475569';
  ctx.fillRect(24, 18, PIX_W - 48, PIX_H - 36);

  // Tile seam grid on outer stands
  ctx.fillStyle = '#3b495e';
  for (let x = 24; x < PIX_W - 24; x += 28) {
    ctx.fillRect(x, 18, 1, PIX_H - 36);
  }
  for (let y = 18; y < PIX_H - 18; y += 22) {
    ctx.fillRect(24, y, PIX_W - 48, 1);
  }

  // Stadium Upper Bleachers (Top & Bottom & Left & Right)
  const drawCrowdRow = (x0: number, y0: number, x1: number, step: number, seedBase: number) => {
    const shirtColors = ['#ef4444', '#3b82f6', '#facc15', '#22c55e', '#f97316', '#a855f7', '#e2e8f0'];
    const skinColors = ['#f6d0b1', '#e0ac69', '#8d5524', '#ffdbac'];
    const hairColors = ['#1e293b', '#78350f', '#fbbf24', '#991b1b', '#334155'];
    for (let x = x0; x < x1; x += step) {
      const h = Math.abs((x * 73 + seedBase * 137) % 997);
      if (h % 9 === 0) continue; // occasional empty seat
      const shirt = shirtColors[h % shirtColors.length];
      const skin = skinColors[(h >> 2) % skinColors.length];
      const hair = hairColors[(h >> 4) % hairColors.length];
      const bob = (h % 3) === 0 ? -1 : 0;
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(x - 1, y0 + 2 + bob, 6, 5);
      ctx.fillStyle = shirt;
      ctx.fillRect(x, y0 + 3 + bob, 4, 4);
      ctx.fillStyle = skin;
      ctx.fillRect(x, y0 + bob, 4, 3);
      ctx.fillStyle = hair;
      ctx.fillRect(x, y0 - 1 + bob, 4, 2);
    }
  };

  // Top grandstands (y = 22..90)
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(58, 22, PIX_W - 116, 68);
  ctx.fillStyle = '#293548';
  ctx.fillRect(64, 26, PIX_W - 128, 18);
  ctx.fillStyle = '#334155';
  ctx.fillRect(64, 46, PIX_W - 128, 18);
  ctx.fillStyle = '#475569';
  ctx.fillRect(64, 66, PIX_W - 128, 18);
  drawCrowdRow(78, 29, PIX_W - 78, 10, 1);
  drawCrowdRow(74, 49, PIX_W - 74, 10, 2);
  drawCrowdRow(78, 69, PIX_W - 78, 10, 3);

  // Bottom grandstands (y = PIX_H - 90 .. PIX_H - 22)
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(58, PIX_H - 90, PIX_W - 116, 68);
  ctx.fillStyle = '#475569';
  ctx.fillRect(64, PIX_H - 86, PIX_W - 128, 18);
  ctx.fillStyle = '#334155';
  ctx.fillRect(64, PIX_H - 66, PIX_W - 128, 18);
  ctx.fillStyle = '#293548';
  ctx.fillRect(64, PIX_H - 46, PIX_W - 128, 18);
  drawCrowdRow(78, PIX_H - 83, PIX_W - 78, 10, 4);
  drawCrowdRow(74, PIX_H - 63, PIX_W - 74, 10, 5);
  drawCrowdRow(78, PIX_H - 43, PIX_W - 78, 10, 6);

  // Left & Right side bleachers (x = 28..126 and PIX_W - 126 .. PIX_W - 28)
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(28, 92, 96, PIX_H - 184);
  ctx.fillRect(PIX_W - 124, 92, 96, PIX_H - 184);
  ctx.fillStyle = '#334155';
  ctx.fillRect(34, 98, 40, PIX_H - 196);
  ctx.fillRect(PIX_W - 74, 98, 40, PIX_H - 196);
  ctx.fillStyle = '#475569';
  ctx.fillRect(76, 98, 42, PIX_H - 196);
  ctx.fillRect(PIX_W - 118, 98, 42, PIX_H - 196);

  for (let y = 104; y < PIX_H - 108; y += 12) {
    drawCrowdRow(40, y, 114, 12, y);
    drawCrowdRow(PIX_W - 114, y, PIX_W - 38, 12, y + 77);
  }

  // Top Center Gym Scoreboard & Banners
  const sbW = 196;
  const sbX = Math.floor(PIX_W * 0.5 - sbW * 0.5);
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(sbX - 4, 10, sbW + 8, 38);
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(sbX, 13, sbW, 32);
  ctx.fillStyle = '#020617';
  ctx.fillRect(sbX + 10, 18, sbW - 20, 22);
  // Pokéball emblem & neon scoreboard pixels
  ctx.fillStyle = '#ef4444';
  ctx.fillRect(sbX + 18, 22, 14, 6);
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(sbX + 18, 29, 14, 6);
  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(sbX + 44, 24, 48, 4);
  ctx.fillStyle = '#facc15';
  ctx.fillRect(sbX + 44, 31, 34, 4);
  ctx.fillStyle = '#fb7185';
  ctx.fillRect(sbX + 114, 24, 52, 4);
  ctx.fillStyle = '#4ade80';
  ctx.fillRect(sbX + 124, 31, 42, 4);

  // Corner Floodlight Towers
  const drawFloodlight = (x: number, y: number) => {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(x - 12, y - 12, 24, 24);
    ctx.fillStyle = '#64748b';
    ctx.fillRect(x - 10, y - 10, 20, 20);
    ctx.fillStyle = '#fef08a';
    for (let ly = -6; ly <= 4; ly += 5) {
      for (let lx = -6; lx <= 4; lx += 5) {
        ctx.fillRect(x + lx, y + ly, 4, 4);
      }
    }
  };
  drawFloodlight(38, 38);
  drawFloodlight(PIX_W - 38, 38);
  drawFloodlight(38, PIX_H - 38);
  drawFloodlight(PIX_W - 38, PIX_H - 38);

  // Inner Stadium Fence / Stone Wall Border — mapped accurately with WORLD_TO_PIX (5 world units/px)
  const arenaX0 = Math.floor(PIX_W * 0.5 + ARENA_BOUNDS.minX / WORLD_TO_PIX); // 168
  const arenaX1 = Math.floor(PIX_W * 0.5 + ARENA_BOUNDS.maxX / WORLD_TO_PIX); // 1032
  const arenaY0 = Math.floor(PIX_H * 0.5 + ARENA_BOUNDS.minZ / WORLD_TO_PIX); // 116
  const arenaY1 = Math.floor(PIX_H * 0.5 + ARENA_BOUNDS.maxZ / WORLD_TO_PIX); // 644

  // Outer perimeter grass apron around the fence
  ctx.fillStyle = '#2d5a34';
  ctx.fillRect(arenaX0 - 24, arenaY0 - 18, arenaX1 - arenaX0 + 48, arenaY1 - arenaY0 + 36);

  // Perimeter stone/iron barrier wall
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(arenaX0 - 9, arenaY0 - 9, arenaX1 - arenaX0 + 18, arenaY1 - arenaY0 + 18);
  ctx.fillStyle = '#64748b';
  ctx.fillRect(arenaX0 - 6, arenaY0 - 6, arenaX1 - arenaX0 + 12, arenaY1 - arenaY0 + 12);

  // Red & Blue team barrier accent bars
  ctx.fillStyle = '#ef4444';
  ctx.fillRect(arenaX0 + 54, arenaY0 - 6, 220, 4);
  ctx.fillRect(arenaX0 + 54, arenaY1 + 2, 220, 4);
  ctx.fillStyle = '#3b82f6';
  ctx.fillRect(arenaX1 - 274, arenaY0 - 6, 220, 4);
  ctx.fillRect(arenaX1 - 274, arenaY1 + 2, 220, 4);

  // Main Arena Turf & Ochre Clay Pitch
  const aw = arenaX1 - arenaX0; // 864
  const ah = arenaY1 - arenaY0; // 528

  // Lush emerald grass outer border inside arena
  ctx.fillStyle = '#3b7a3e';
  ctx.fillRect(arenaX0, arenaY0, aw, ah);

  // Checkerboard mowing bands in turf border
  ctx.fillStyle = '#448947';
  for (let x = arenaX0; x < arenaX1; x += 32) {
    if (Math.floor((x - arenaX0) / 32) % 2 === 0) {
      ctx.fillRect(x, arenaY0, Math.min(32, arenaX1 - x), ah);
    }
  }

  // Spacious central packed-earth battle field (like classic Pokémon League clay stadium)
  const dirtPadX = 30;
  const dirtPadY = 26;
  const dx0 = arenaX0 + dirtPadX;
  const dy0 = arenaY0 + dirtPadY;
  const dw = aw - dirtPadX * 2;
  const dh = ah - dirtPadY * 2;

  ctx.fillStyle = '#8b5e34';
  ctx.fillRect(dx0 - 3, dy0 - 3, dw + 6, dh + 6);
  ctx.fillStyle = '#b68352';
  ctx.fillRect(dx0, dy0, dw, dh);

  // Subtle pixel-art clay texture patches (crisp 2px grains, zero visual noise)
  for (let i = 0; i < 4800; i++) {
    const rx = dx0 + ((i * 7919) % Math.max(1, dw - 2));
    const ry = dy0 + ((i * 3571) % Math.max(1, dh - 2));
    const kind = i % 8;
    if (kind === 0) ctx.fillStyle = '#c49363';
    else if (kind === 1) ctx.fillStyle = '#a47244';
    else if (kind === 2) ctx.fillStyle = '#99683b';
    else continue;
    ctx.fillRect(rx, ry, 2, 2);
  }

  // Subtle turf border wildflowers & grass blades
  for (let i = 0; i < 620; i++) {
    const gx = arenaX0 + ((i * 5113) % Math.max(1, aw - 2));
    const gy = arenaY0 + ((i * 2399) % Math.max(1, ah - 2));
    const inDirt = gx >= dx0 - 3 && gx <= dx0 + dw + 3 && gy >= dy0 - 3 && gy <= dy0 + dh + 3;
    if (inDirt) continue;
    ctx.fillStyle = i % 5 === 0 ? '#fde047' : i % 7 === 0 ? '#f8fafc' : '#2f6532';
    ctx.fillRect(gx, gy, 2, 2);
  }

  // Crisp White Chalk Pitch Markings
  const cx = Math.floor(PIX_W * 0.5);
  const cy = Math.floor(PIX_H * 0.5);
  ctx.fillStyle = '#f1ebd8';
  // Outer chalk rectangle
  ctx.fillRect(dx0 + 10, dy0 + 10, dw - 20, 2);
  ctx.fillRect(dx0 + 10, dy0 + dh - 12, dw - 20, 2);
  ctx.fillRect(dx0 + 10, dy0 + 10, 2, dh - 20);
  ctx.fillRect(dx0 + dw - 12, dy0 + 10, 2, dh - 20);
  // Center vertical chalk line
  ctx.fillRect(cx - 1, dy0 + 10, 2, dh - 20);

  // Trainer Goal / Spawn Boxes (Left & Right)
  ctx.fillRect(dx0 + 10, cy - 92, 108, 2);
  ctx.fillRect(dx0 + 10, cy + 90, 108, 2);
  ctx.fillRect(dx0 + 116, cy - 92, 2, 184);

  ctx.fillRect(dx0 + dw - 118, cy - 92, 108, 2);
  ctx.fillRect(dx0 + dw - 118, cy + 90, 108, 2);
  ctx.fillRect(dx0 + dw - 118, cy - 92, 2, 184);

  // Center Pokéball Stadium Crest (ultra-crisp pixel circle)
  pxEllipse(ctx, cx, cy, 62, 56, '#f1ebd8');
  pxEllipse(ctx, cx, cy, 58, 52, '#b68352');
  // Top red half
  for (let y = cy - 50; y < cy - 4; y++) {
    for (let x = cx - 56; x <= cx + 56; x++) {
      const ex = (x - cx) / 55;
      const ey = (y - cy) / 49;
      if (ex * ex + ey * ey <= 1) {
        ctx.fillStyle = ey < -0.5 ? '#dc2626' : '#ef4444';
        ctx.fillRect(x, y, 1, 1);
      }
    }
  }
  // Bottom white half
  for (let y = cy + 4; y <= cy + 50; y++) {
    for (let x = cx - 56; x <= cx + 56; x++) {
      const ex = (x - cx) / 55;
      const ey = (y - cy) / 49;
      if (ex * ex + ey * ey <= 1) {
        ctx.fillStyle = ey > 0.55 ? '#cbd5e1' : '#f8fafc';
        ctx.fillRect(x, y, 1, 1);
      }
    }
  }
  // Center belt & button
  ctx.fillStyle = '#334155';
  ctx.fillRect(cx - 56, cy - 4, 112, 8);
  pxEllipse(ctx, cx, cy, 16, 15, '#334155');
  pxEllipse(ctx, cx, cy, 11, 10, '#f8fafc');
  pxEllipse(ctx, cx, cy, 5, 4.5, '#cbd5e1');

  // Side Dugout / Trainer Pads
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(arenaX0 - 20, cy - 46, 16, 92);
  ctx.fillStyle = '#ef4444';
  ctx.fillRect(arenaX0 - 18, cy - 42, 12, 84);
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(arenaX1 + 4, cy - 46, 16, 92);
  ctx.fillStyle = '#3b82f6';
  ctx.fillRect(arenaX1 + 6, cy - 42, 12, 84);

  return pix;
}

// ---------- Crisp Custom Pixel-Art Obstacle Sprites ----------
function buildRockSprite(): HTMLCanvasElement {
  const { canvas: c, ctx } = makePixCanvas(28, 26);
  pxEllipse(ctx, 14, 15, 12, 9.5, '#1e293b');
  pxEllipse(ctx, 11, 11, 8, 7.5, '#1e293b');
  pxEllipse(ctx, 18, 12, 7.5, 6.5, '#1e293b');
  pxEllipse(ctx, 14, 15, 10.5, 8, '#475569');
  pxEllipse(ctx, 11, 11, 6.8, 6.2, '#64748b');
  pxEllipse(ctx, 18, 12, 6.2, 5.2, '#64748b');
  pxEllipse(ctx, 10, 9, 4.5, 3.8, '#94a3b8');
  pxEllipse(ctx, 17, 10, 4, 3.2, '#94a3b8');
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(8, 6, 4, 2);
  ctx.fillRect(16, 8, 3, 2);
  ctx.fillStyle = '#4d7c0f';
  ctx.fillRect(5, 16, 4, 3);
  ctx.fillRect(18, 16, 5, 3);
  ctx.fillStyle = '#84cc16';
  ctx.fillRect(6, 15, 3, 2);
  ctx.fillRect(19, 15, 3, 2);
  return upscaleCrisp(c, 5);
}

function buildCrackedRockSprite(): HTMLCanvasElement {
  const { canvas: c, ctx } = makePixCanvas(24, 22);
  pxEllipse(ctx, 12, 12.5, 10, 8, '#291d14');
  pxEllipse(ctx, 12, 12, 8.5, 6.8, '#78553a');
  pxEllipse(ctx, 10, 9.5, 5.5, 4, '#9a714f');
  ctx.fillStyle = '#c2966d';
  ctx.fillRect(7, 7, 5, 2);
  ctx.fillStyle = '#1c120c';
  ctx.fillRect(11, 6, 1, 4);
  ctx.fillRect(12, 9, 2, 2);
  ctx.fillRect(13, 11, 1, 4);
  ctx.fillRect(9, 11, 3, 1);
  ctx.fillRect(7, 12, 2, 2);
  ctx.fillStyle = '#fbbf24';
  ctx.fillRect(12, 8, 1, 1);
  ctx.fillRect(10, 10, 1, 1);
  return upscaleCrisp(c, 5);
}

function buildTreeSprite(): HTMLCanvasElement {
  const { canvas: c, ctx } = makePixCanvas(34, 42);
  ctx.fillStyle = '#2b1810';
  ctx.fillRect(12, 25, 10, 15);
  ctx.fillRect(10, 36, 14, 4);
  ctx.fillStyle = '#6b4226';
  ctx.fillRect(13, 26, 8, 13);
  ctx.fillStyle = '#8d5b37';
  ctx.fillRect(14, 27, 3, 11);

  pxEllipse(ctx, 17, 17, 15, 13, '#14331b');
  pxEllipse(ctx, 17, 10, 11, 9, '#14331b');
  pxEllipse(ctx, 17, 17, 13.5, 11.5, '#1e5629');
  pxEllipse(ctx, 10, 19, 6.5, 5.5, '#1e5629');
  pxEllipse(ctx, 24, 19, 6.5, 5.5, '#1e5629');
  pxEllipse(ctx, 17, 14, 11, 9, '#2e7d32');
  pxEllipse(ctx, 11, 16, 6, 5, '#388e3c');
  pxEllipse(ctx, 23, 16, 6, 5, '#388e3c');
  pxEllipse(ctx, 15, 9, 7.5, 5.5, '#4caf50');
  pxEllipse(ctx, 13, 7, 4.5, 3, '#81c784');
  pxEllipse(ctx, 21, 11, 3.5, 2.5, '#66bb6a');
  ctx.fillStyle = '#f87171';
  ctx.fillRect(9, 14, 2, 2);
  ctx.fillRect(22, 17, 2, 2);
  ctx.fillStyle = '#fde047';
  ctx.fillRect(17, 11, 2, 2);
  return upscaleCrisp(c, 5);
}

function buildBarrelSprite(): HTMLCanvasElement {
  const { canvas: c, ctx } = makePixCanvas(20, 22);
  pxEllipse(ctx, 10, 11.5, 8.2, 9.5, '#1e130c');
  pxEllipse(ctx, 10, 11.5, 7, 8.2, '#925429');
  ctx.fillStyle = '#b76e3a';
  ctx.fillRect(6, 5, 8, 13);
  ctx.fillStyle = '#cf854e';
  ctx.fillRect(8, 5, 3, 13);
  ctx.fillStyle = '#683818';
  ctx.fillRect(6, 5, 1, 13);
  ctx.fillRect(13, 5, 1, 13);
  pxEllipse(ctx, 10, 5.5, 5.8, 2.4, '#683818');
  pxEllipse(ctx, 10, 5.5, 4.8, 1.8, '#d99862');
  ctx.fillStyle = '#334155';
  ctx.fillRect(3, 8, 14, 2);
  ctx.fillRect(3, 14, 14, 2);
  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(6, 8, 4, 1);
  ctx.fillRect(6, 14, 4, 1);
  return upscaleCrisp(c, 5);
}

function buildCrateSprite(): HTMLCanvasElement {
  const { canvas: c, ctx } = makePixCanvas(22, 22);
  ctx.fillStyle = '#1f140d';
  ctx.fillRect(1, 2, 20, 19);
  ctx.fillStyle = '#d49a5a';
  ctx.fillRect(2, 3, 18, 6);
  ctx.fillStyle = '#e4b378';
  ctx.fillRect(3, 4, 16, 4);
  ctx.fillStyle = '#a46b38';
  ctx.fillRect(2, 9, 18, 11);
  ctx.fillStyle = '#b97c46';
  ctx.fillRect(4, 11, 14, 7);
  ctx.fillStyle = '#7c4d25';
  for (let i = 0; i < 7; i++) {
    ctx.fillRect(5 + i * 2, 11 + i, 2, 1);
  }
  ctx.fillStyle = '#ef4444';
  ctx.fillRect(9, 12, 4, 2);
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(9, 14, 4, 2);
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(10, 13, 2, 1);
  return upscaleCrisp(c, 5);
}

function buildGrassTuftSprite(): HTMLCanvasElement {
  const { canvas: c, ctx } = makePixCanvas(18, 16);
  const rows = [
    '....o......o......',
    '...oLo....oLo...o.',
    '...oMo..o.oMo..oLo',
    '.o.oMGooLoMGo.oMo.',
    'oLooMGooMoMGo.oGoo',
    'oMGoDGooMGDGooMGDo',
    '.oMGDGDMDGDGDMMGDo',
    '.oDGDGDDGDDGDDGDo.',
    'oMGDGGGGGGGGGGMGDo',
    'oLGGDGGDGGDGGDGLMo',
    '.oMGDGGDGGDGGDGDo.',
    '.oDDGGGGGGGGGGDDo.',
    '..oDDDDDDDDDDDDo..',
    '...ooDDDDDDDDoo...',
    '.....oooooooo.....',
    '..................',
  ];
  const palette: Record<string, string> = {
    o: '#13321b',
    D: '#1d5127',
    G: '#2e7a37',
    M: '#45a345',
    L: '#78d65a',
  };
  for (let y = 0; y < rows.length; y++) {
    const row = rows[y];
    for (let x = 0; x < row.length; x++) {
      const ch = row[x];
      const col = palette[ch];
      if (!col) continue;
      ctx.fillStyle = col;
      ctx.fillRect(x, y, 1, 1);
    }
  }
  return upscaleCrisp(c, 4);
}

export function loadStadiumAssets(onLoaded?: () => void): StadiumAssets {
  const assets: StadiumAssets = {
    loaded: false,
    hiResCanvas: null,
    cutouts: new Map(),
  };

  try {
    assets.hiResCanvas = buildPokemonStadiumPixelMap();
    assets.cutouts.set('rock', buildRockSprite());
    assets.cutouts.set('cracked_rock', buildCrackedRockSprite());
    assets.cutouts.set('tree', buildTreeSprite());
    assets.cutouts.set('barrel', buildBarrelSprite());
    assets.cutouts.set('crate', buildCrateSprite());
    assets.cutouts.set('grass_tuft', buildGrassTuftSprite());
    assets.loaded = true;
  } catch {
    // Fallback if canvas creation fails
  }

  onLoaded?.();
  return assets;
}
