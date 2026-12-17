import type {
  Afterimage,
  BattleEffect,
  Fighter,
  MoveDef,
  ObstacleKind,
  Particle,
  PopupText,
  Projectile,
  RingFX,
  TypeKey,
} from './types';

export interface VFXWorldState {
  time: number;
  particles: Particle[];
  rings: RingFX[];
  afterimages: Afterimage[];
  popups: PopupText[];
  ultDim: number;
  flashAlpha: number;
}

export type ScreenProjector = (wx: number, wz: number, wy?: number) => { x: number; y: number; scale: number };

const TAU = Math.PI * 2;
const isMobileDevice =
  typeof window !== 'undefined' &&
  ('ontouchstart' in window || navigator.maxTouchPoints > 0 || window.innerWidth < 900);
let VFXQ = isMobileDevice ? 0.45 : 0.68;
let MAX_PARTICLES = isMobileDevice ? 110 : 185;
let RUNTIME_THROTTLE = 1.0;

export function setVfxParticleQuality(mult: number, maxParticles: number) {
  VFXQ = Math.max(0, Math.min(1.2, mult));
  MAX_PARTICLES = Math.max(0, Math.floor(maxParticles));
}

export function setVfxRuntimeThrottle(scale: number) {
  RUNTIME_THROTTLE = Math.max(0.35, Math.min(1.0, scale));
}

function effQ(): number {
  return VFXQ * RUNTIME_THROTTLE;
}

function effMaxParticles(): number {
  return Math.floor(MAX_PARTICLES * RUNTIME_THROTTLE);
}

interface TypeFxConfig {
  c: [string, string, string];
  shape: string;
  g: number;
  drag: number;
  size: number;
  life: number;
  up: number;
  add: boolean;
}

const TYPE_FX: Record<TypeKey, TypeFxConfig> = {
  fuego:     { c: ['#fff3b0', '#fb923c', '#dc2626'], shape: 'glow',   g: -240, drag: 1.6, size: 9,   life: 0.48, up: 0.7, add: true },
  agua:      { c: ['#e0f2fe', '#38bdf8', '#0284c7'], shape: 'drop',   g: 560,  drag: 0.4, size: 5,   life: 0.50, up: 1.3, add: false },
  planta:    { c: ['#bbf7d0', '#4ade80', '#15803d'], shape: 'leaf',   g: 110,  drag: 2.2, size: 7,   life: 0.65, up: 1.0, add: false },
  electrico: { c: ['#ffffff', '#fde047', '#facc15'], shape: 'spark',  g: 0,    drag: 3.0, size: 2.2, life: 0.24, up: 0.8, add: true },
  hielo:     { c: ['#ffffff', '#a5f3fc', '#22d3ee'], shape: 'shard',  g: 280,  drag: 0.8, size: 7,   life: 0.52, up: 1.1, add: true },
  psiquico:  { c: ['#fdf2f8', '#f472b6', '#c026d3'], shape: 'star',   g: -50,  drag: 2.6, size: 7,   life: 0.52, up: 0.8, add: true },
  hada:      { c: ['#fff1f8', '#f9a8d4', '#fde68a'], shape: 'star',   g: -60,  drag: 2.4, size: 7,   life: 0.58, up: 0.8, add: true },
  lucha:     { c: ['#ffffff', '#fca5a5', '#ef4444'], shape: 'spark',  g: 0,    drag: 2.2, size: 3,   life: 0.26, up: 0.6, add: true },
  fantasma:  { c: ['#c7d2fe', '#818cf8', '#3730a3'], shape: 'smoke',  g: -160, drag: 2.2, size: 9,   life: 0.62, up: 0.5, add: false },
  siniestro: { c: ['#e9d5ff', '#a855f7', '#3b0764'], shape: 'smoke',  g: -140, drag: 2.2, size: 9,   life: 0.62, up: 0.5, add: false },
  dragon:    { c: ['#bae6fd', '#818cf8', '#4f46e5'], shape: 'glow',   g: -190, drag: 1.4, size: 9,   life: 0.50, up: 0.7, add: true },
  roca:      { c: ['#e7e5e4', '#a8a29e', '#57534e'], shape: 'sq',     g: 640,  drag: 0.3, size: 6,   life: 0.55, up: 1.5, add: false },
  tierra:    { c: ['#fcd34d', '#d97706', '#78350f'], shape: 'sq',     g: 640,  drag: 0.3, size: 6,   life: 0.55, up: 1.5, add: false },
  acero:     { c: ['#ffffff', '#e2e8f0', '#94a3b8'], shape: 'spark',  g: 320,  drag: 0.8, size: 2.2, life: 0.32, up: 1.0, add: true },
  volador:   { c: ['#ffffff', '#bae6fd', '#7dd3fc'], shape: 'spark',  g: 0,    drag: 1.2, size: 2,   life: 0.32, up: 0.4, add: true },
  bicho:     { c: ['#ecfccb', '#a3e635', '#65a30d'], shape: 'glow',   g: -70,  drag: 2.0, size: 5,   life: 0.48, up: 0.8, add: true },
  veneno:    { c: ['#f5d0fe', '#d946ef', '#86198f'], shape: 'bubble', g: -150, drag: 2.2, size: 6,   life: 0.60, up: 0.6, add: false },
  normal:    { c: ['#ffffff', '#e2e8f0', '#cbd5e1'], shape: 'star',   g: 0,    drag: 3.0, size: 6,   life: 0.38, up: 0.7, add: true },
};

export function fxOf(type: TypeKey): TypeFxConfig {
  return TYPE_FX[type] || TYPE_FX.normal;
}

const rgbPrefixCache = new Map<string, string>();
function hexA(hex: string, a: number): string {
  let prefix = rgbPrefixCache.get(hex);
  if (!prefix) {
    const n = parseInt(hex.slice(1, 7), 16);
    prefix = `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},`;
    rgbPrefixCache.set(hex, prefix);
  }
  return `${prefix}${a})`;
}

const glowCache = new Map<string, HTMLCanvasElement>();
function glowSprite(color: string): HTMLCanvasElement {
  let c = glowCache.get(color);
  if (!c) {
    c = document.createElement('canvas');
    c.width = c.height = 48;
    const g = c.getContext('2d');
    if (g) {
      const gr = g.createRadialGradient(24, 24, 0, 24, 24, 24);
      gr.addColorStop(0, 'rgba(255, 255, 255, 0.92)');
      gr.addColorStop(0.24, hexA(color, 0.82));
      gr.addColorStop(0.62, hexA(color, 0.22));
      gr.addColorStop(1, hexA(color, 0));
      g.fillStyle = gr;
      g.fillRect(0, 0, 48, 48);
    }
    glowCache.set(color, c);
  }
  return c;
}

export function emitParticle(st: VFXWorldState, o: Partial<Particle>) {
  const cap = effMaxParticles();
  if (cap <= 0 || VFXQ <= 0 || st.particles.length >= cap) return;
  const p: Particle = {
    x: 0, z: 0, y: 0, vx: 0, vz: 0, vy: 0,
    size: 4, color: '#ffffff', life: 0.4, max: 0.4, g: 290, drag: 0,
    shape: 'sq', rot: 0, spin: 0, grow: 0, add: false,
    ...o,
  };
  p.max = p.life;
  st.particles.push(p);
}

export function addRing(st: VFXWorldState, x: number, z: number, r0: number, r1: number, life: number, color: string, w = 4, y = 2) {
  if (st.rings.length >= 18) st.rings.shift();
  st.rings.push({ x, z, y, r0, r1, life, max: life, color, w });
}

export function flashGlow(st: VFXWorldState, x: number, z: number, y: number, color: string, size: number, grow: number, life: number) {
  emitParticle(st, { x, z, y, color, size, grow, life, g: 0, shape: 'glow', add: true });
}

export function typeBurst(st: VFXWorldState, type: TypeKey, x: number, z: number, y: number, count: number, spd: number, dir: number | null = null, spread = TAU) {
  const q = effQ();
  if (q <= 0) return;
  const fx = fxOf(type);
  const n = Math.max(1, Math.min(20, Math.round(count * q)));
  for (let i = 0; i < n; i++) {
    const a = dir === null ? Math.random() * TAU : dir + (Math.random() - 0.5) * spread;
    const s = (0.3 + Math.random() * 0.9) * spd;
    emitParticle(st, {
      x, z, y,
      vx: Math.cos(a) * s,
      vz: Math.sin(a) * s * 0.8,
      vy: (Math.random() * 1.1 - 0.15) * s * 0.7 * fx.up,
      size: fx.size * (0.6 + Math.random() * 0.8),
      color: fx.c[(Math.random() * 3) | 0],
      life: fx.life * (0.6 + Math.random() * 0.7),
      g: fx.g, drag: fx.drag, shape: fx.shape,
      rot: Math.random() * TAU, spin: (Math.random() - 0.5) * 14, add: fx.add,
    });
  }
}

export function sparkBurst(st: VFXWorldState, x: number, z: number, y: number, color: string, count: number, spd: number) {
  const q = effQ();
  if (q <= 0) return;
  const n = Math.max(1, Math.min(14, Math.round(count * q)));
  for (let i = 0; i < n; i++) {
    const a = Math.random() * TAU;
    const s = (0.5 + Math.random() * 0.8) * spd;
    emitParticle(st, {
      x, z, y,
      vx: Math.cos(a) * s, vz: Math.sin(a) * s * 0.8, vy: (Math.random() - 0.3) * s * 0.6,
      size: 1.6 + Math.random() * 1.3, color, life: 0.14 + Math.random() * 0.14,
      g: 0, drag: 2.5, shape: 'spark', add: true,
    });
  }
}

export function chargeFX(st: VFXWorldState, f: Fighter, dt: number) {
  const q = effQ();
  if (q <= 0) return;
  const mv = f.queuedMove;
  if (!mv) return;
  const fx = fxOf(mv.type);
  const ult = mv.isUlt;
  const k = Math.min(4, Math.floor(dt * (ult ? 65 : 34) * q + Math.random() * 0.6));
  for (let i = 0; i < k; i++) {
    const a = Math.random() * TAU;
    const r = (ult ? 76 : 48) + Math.random() * (ult ? 80 : 40);
    const T = 0.11 + Math.random() * 0.07;
    emitParticle(st, {
      x: f.x + Math.cos(a) * r, z: f.z + Math.sin(a) * r * 0.8, y: 8 + Math.random() * 44,
      vx: -Math.cos(a) * r / T, vz: -Math.sin(a) * r * 0.8 / T, vy: 0,
      size: Math.random() < 0.5 ? 2 : 4.5, color: fx.c[(Math.random() * 2) | 0], life: T,
      g: 0, shape: Math.random() < 0.6 ? 'spark' : 'glow', add: true,
    });
  }
}

export function castStartFX(st: VFXWorldState, f: Fighter, mv: MoveDef) {
  const fx = fxOf(mv.type);
  addRing(st, f.x, f.z, mv.isUlt ? 140 : 72, 14, mv.isUlt ? 0.24 : 0.14, fx.c[1], mv.isUlt ? 5 : 3);
  if (mv.isUlt) {
    st.ultDim = 0.5;
    addRing(st, f.x, f.z, 20, 220, 0.48, fx.c[0], 4);
    flashGlow(st, f.x, f.z, 26, fx.c[1], 44, 170, 0.26);
  }
}

export function muzzleFX(st: VFXWorldState, owner: Fighter, mv: MoveDef, ang: number) {
  const fx = fxOf(mv.type);
  const mx = owner.x + Math.cos(ang) * 30;
  const mz = owner.z + Math.sin(ang) * 24;
  flashGlow(st, mx, mz, 22, fx.c[1], 22, 100, 0.12);
  typeBurst(st, mv.type, mx, mz, 22, 4, 195, ang, 1.1);
}

export function trailFX(st: VFXWorldState, p: Projectile, dt: number) {
  const q = effQ();
  if (q <= 0) return;
  const fx = fxOf(p.type);
  const k = Math.min(2, Math.floor(dt * 32 * q + Math.random() * 0.45));
  for (let i = 0; i < k; i++) {
    emitParticle(st, {
      x: p.x + (Math.random() - 0.5) * 12, z: p.z + (Math.random() - 0.5) * 10, y: p.y + (Math.random() - 0.5) * 12,
      vx: -p.vx * 0.10 + (Math.random() - 0.5) * 60,
      vz: -p.vz * 0.10 + (Math.random() - 0.5) * 50,
      vy: (Math.random() - 0.3) * 60 * fx.up,
      size: fx.size * (0.45 + Math.random() * 0.45),
      color: fx.c[(Math.random() * 3) | 0],
      life: fx.life * (0.4 + Math.random() * 0.32),
      g: fx.g * 0.6, drag: fx.drag, shape: fx.shape,
      rot: Math.random() * TAU, spin: (Math.random() - 0.5) * 12, add: fx.add,
    });
  }
}

export function impactFX(st: VFXWorldState, type: TypeKey, x: number, z: number, big: boolean) {
  const fx = fxOf(type);
  flashGlow(st, x, z, 24, fx.c[1], big ? 54 : 30, big ? 240 : 160, big ? 0.26 : 0.16);
  addRing(st, x, z, 12, big ? 160 : 88, big ? 0.44 : 0.28, fx.c[1], big ? 6 : 4);
  if (big) addRing(st, x, z, 12, 235, 0.62, fx.c[0], 3);
  typeBurst(st, type, x, z, 24, big ? 18 : 9, big ? 320 : 225);
  sparkBurst(st, x, z, 24, '#ffffff', big ? 10 : 5, big ? 580 : 410);
}

export function slashFX(st: VFXWorldState, ef: BattleEffect) {
  typeBurst(st, ef.type, ef.x, ef.z, 22, 6, 250, ef.angle, 1.8);
  sparkBurst(st, ef.x, ef.z, 22, fxOf(ef.type).c[0], 4, 360);
}

export function zoneSpawnFX(st: VFXWorldState, ef: BattleEffect) {
  const fx = fxOf(ef.type);
  addRing(st, ef.x, ef.z, 10, ef.radius * 1.05, 0.34, fx.c[1], 5);
  addRing(st, ef.x, ef.z, 10, ef.radius * 1.45, 0.52, fx.c[0], 3);
  flashGlow(st, ef.x, ef.z, 14, fx.c[1], 40, 240, 0.22);
  typeBurst(st, ef.type, ef.x, ef.z, 10, 14, 280);
}

export function zoneTickFX(st: VFXWorldState, ef: BattleEffect, dt: number) {
  const q = effQ();
  if (q <= 0) return;
  const fx = fxOf(ef.type);
  const k = Math.min(3, Math.floor(dt * 42 * q + Math.random() * 0.5));
  for (let i = 0; i < k; i++) {
    const a = Math.random() * TAU;
    const r = Math.sqrt(Math.random()) * ef.radius;
    emitParticle(st, {
      x: ef.x + Math.cos(a) * r, z: ef.z + Math.sin(a) * r, y: 0,
      vx: (Math.random() - 0.5) * 45, vz: (Math.random() - 0.5) * 35,
      vy: 150 + Math.random() * 230,
      size: fx.size * (0.5 + Math.random() * 0.7), color: fx.c[(Math.random() * 3) | 0],
      life: 0.28 + Math.random() * 0.32,
      g: Math.min(fx.g, 200), drag: 1.2, shape: fx.shape,
      rot: Math.random() * TAU, spin: (Math.random() - 0.5) * 12, add: fx.add,
    });
  }
}

export function beamSpawnFX(st: VFXWorldState, ef: BattleEffect) {
  const fx = fxOf(ef.type);
  addRing(st, ef.x, ef.z, 14, 145, 0.38, fx.c[1], 5);
  addRing(st, ef.x, ef.z, 14, 210, 0.55, fx.c[0], 3);
  typeBurst(st, ef.type, ef.x, ef.z, 22, 12, 300, ef.angle + Math.PI, 2.4);
  st.flashAlpha = Math.max(st.flashAlpha, 0.2);
}

export function beamTickFX(st: VFXWorldState, ef: BattleEffect, dt: number) {
  const q = effQ();
  if (q <= 0) return;
  const fx = fxOf(ef.type);
  const ca = Math.cos(ef.angle), sa = Math.sin(ef.angle);
  const range = ef.range || 600;
  const k = Math.min(4, Math.floor(dt * 55 * q + Math.random() * 0.5));
  for (let i = 0; i < k; i++) {
    const u = Math.random() * range;
    const side = Math.random() < 0.5 ? -1 : 1;
    const s = 70 + Math.random() * 170;
    emitParticle(st, {
      x: ef.x + ca * u, z: ef.z + sa * u, y: 22 + (Math.random() - 0.5) * 20,
      vx: -sa * side * s + ca * 120, vz: ca * side * s + sa * 120,
      vy: (Math.random() - 0.3) * 140,
      size: fx.size * (0.5 + Math.random() * 0.65), color: fx.c[(Math.random() * 3) | 0],
      life: 0.20 + Math.random() * 0.26,
      g: fx.g * 0.5, drag: 2, shape: fx.shape,
      rot: Math.random() * TAU, spin: (Math.random() - 0.5) * 12, add: fx.add,
    });
  }
}

export function vortexSpawnFX(st: VFXWorldState, ef: BattleEffect) {
  const fx = fxOf(ef.type);
  addRing(st, ef.x, ef.z, ef.radius * 1.35, 18, 0.42, fx.c[1], 5);
  addRing(st, ef.x, ef.z, ef.radius * 1.05, 14, 0.60, fx.c[0], 3.5);
  flashGlow(st, ef.x, ef.z, 18, fx.c[1], 48, 190, 0.26);
}

export function vortexTickFX(st: VFXWorldState, ef: BattleEffect, dt: number) {
  const q = effQ();
  if (q <= 0) return;
  const fx = fxOf(ef.type);
  const k = Math.min(3, Math.floor(dt * 48 * q + Math.random() * 0.5));
  for (let i = 0; i < k; i++) {
    const a = Math.random() * TAU;
    const r = ef.radius * (0.35 + Math.random() * 0.85);
    const tang = a + Math.PI * 0.56;
    const spd = 210 + Math.random() * 150;
    emitParticle(st, {
      x: ef.x + Math.cos(a) * r,
      z: ef.z + Math.sin(a) * r * 0.86,
      y: 8 + Math.random() * 24,
      vx: Math.cos(tang) * spd - Math.cos(a) * 120,
      vz: Math.sin(tang) * spd * 0.86 - Math.sin(a) * 100,
      vy: 35 + Math.random() * 80,
      size: fx.size * (0.55 + Math.random() * 0.6),
      color: fx.c[(Math.random() * 3) | 0],
      life: 0.24 + Math.random() * 0.22,
      g: -40,
      drag: 1.0,
      shape: fx.shape,
      rot: a,
      spin: 12,
      add: fx.add,
    });
  }
}

export function novaSpawnFX(st: VFXWorldState, ef: BattleEffect) {
  const fx = fxOf(ef.type);
  addRing(st, ef.x, ef.z, 12, ef.radius * 1.25, 0.42, '#ffffff', 6);
  addRing(st, ef.x, ef.z, 16, ef.radius * 1.55, 0.60, fx.c[1], 5);
  flashGlow(st, ef.x, ef.z, 24, fx.c[1], 72, 290, 0.34);
  typeBurst(st, ef.type, ef.x, ef.z, 18, 20, 360);
  sparkBurst(st, ef.x, ef.z, 22, fx.c[0], 12, 620);
  st.flashAlpha = Math.max(st.flashAlpha, 0.22);
}

export function meteorSpawnFX(st: VFXWorldState, ef: BattleEffect) {
  const fx = fxOf(ef.type);
  addRing(st, ef.x, ef.z, ef.radius * 0.95, 18, ef.max * 0.78, fx.c[0], 3.5);
}

export function meteorTickFX(st: VFXWorldState, ef: BattleEffect, dt: number) {
  const q = effQ();
  if (q <= 0) return;
  const fx = fxOf(ef.type);
  const progress = Math.min(1, Math.max(0, 1 - ef.life / ef.max));
  if (progress < 0.78) {
    const fallU = progress / 0.78;
    const wy = 390 * (1 - fallU);
    const wx = ef.x - 165 * (1 - fallU);
    const wz = ef.z - 55 * (1 - fallU);
    const k = Math.min(3, Math.floor(dt * 44 * q + Math.random() * 0.5));
    for (let i = 0; i < k; i++) {
      emitParticle(st, {
        x: wx + (Math.random() - 0.5) * 24,
        z: wz + (Math.random() - 0.5) * 20,
        y: wy + (Math.random() - 0.5) * 20,
        vx: -40 + (Math.random() - 0.5) * 60,
        vz: (Math.random() - 0.5) * 50,
        vy: 130 + Math.random() * 110,
        size: fx.size * (0.65 + Math.random() * 0.7),
        color: fx.c[(Math.random() * 3) | 0],
        life: 0.22 + Math.random() * 0.2,
        g: -80,
        drag: 1.5,
        shape: fx.shape,
        rot: Math.random() * TAU,
        spin: 10,
        add: fx.add,
      });
    }
  }
}

export function dashFX(st: VFXWorldState, f: Fighter, dx: number, dz: number) {
  const fx = fxOf(f.pk.types[0] || 'normal');
  addRing(st, f.x, f.z, 10, 88, 0.26, '#ffffff', 4);
  addRing(st, f.x, f.z, 14, 118, 0.34, fx.c[1], 3);
  flashGlow(st, f.x, f.z, 22, fx.c[0], 30, 150, 0.16);
  const q = effQ();
  if (q <= 0) return;
  const ang = Math.atan2(-dz, -dx);
  const n = Math.min(10, Math.round(12 * q));
  for (let i = 0; i < n; i++) {
    const a = ang + (Math.random() - 0.5) * 0.85;
    const s = 250 + Math.random() * 320;
    emitParticle(st, {
      x: f.x + (Math.random() - 0.5) * 24,
      z: f.z + (Math.random() - 0.5) * 20,
      y: 6 + Math.random() * 34,
      vx: Math.cos(a) * s,
      vz: Math.sin(a) * s,
      vy: (Math.random() - 0.3) * 55,
      size: 2.4,
      color: i % 2 === 0 ? '#ffffff' : fx.c[0],
      life: 0.20 + Math.random() * 0.16,
      g: 0,
      drag: 1.4,
      shape: 'spark',
      add: true,
    });
  }
  typeBurst(st, f.pk.types[0] || 'normal', f.x, f.z, 16, 6, 210, ang, 1.3);
}

export function clashFX(st: VFXWorldState, x: number, z: number) {
  flashGlow(st, x, z, 22, '#ffffff', 38, 260, 0.20);
  addRing(st, x, z, 10, 140, 0.36, '#ffffff', 5);
  addRing(st, x, z, 10, 85, 0.24, '#fde68a', 3.5);
  typeBurst(st, 'normal', x, z, 22, 10, 300);
  sparkBurst(st, x, z, 22, '#fde68a', 8, 560);
}

export function koFX(st: VFXWorldState, f: Fighter, type: TypeKey) {
  const fx = fxOf(type);
  flashGlow(st, f.x, f.z, 26, '#ffffff', 60, 340, 0.34);
  flashGlow(st, f.x, f.z, 26, fx.c[1], 76, 310, 0.46);
  addRing(st, f.x, f.z, 14, 210, 0.52, '#ffffff', 7);
  addRing(st, f.x, f.z, 14, 320, 0.78, fx.c[1], 4.5);
  typeBurst(st, type, f.x, f.z, 26, 22, 390);
  sparkBurst(st, f.x, f.z, 26, '#ffffff', 14, 700);
  st.flashAlpha = Math.max(st.flashAlpha, 0.45);
}

export function updateVfx(st: VFXWorldState, dt: number) {
  const ps = st.particles;
  for (let i = ps.length - 1; i >= 0; i--) {
    const pt = ps[i];
    pt.life -= dt;
    if (pt.life <= 0) {
      ps[i] = ps[ps.length - 1];
      ps.pop();
      continue;
    }
    if (pt.drag) {
      const d = Math.max(0, 1 - pt.drag * dt);
      pt.vx *= d; pt.vz *= d; pt.vy *= d;
    }
    pt.x += pt.vx * dt; pt.z += pt.vz * dt; pt.y += pt.vy * dt;
    pt.vy -= pt.g * dt;
    if (pt.y < 0 && pt.g > 200) {
      pt.y = 0;
      pt.vy *= -0.38;
      pt.vx *= 0.6; pt.vz *= 0.6;
    }
    if (pt.spin) pt.rot += pt.spin * dt;
    if (pt.grow) pt.size += pt.grow * dt;
  }
  for (let i = st.rings.length - 1; i >= 0; i--) {
    st.rings[i].life -= dt;
    if (st.rings[i].life <= 0) st.rings.splice(i, 1);
  }
  for (let i = st.afterimages.length - 1; i >= 0; i--) {
    st.afterimages[i].alpha -= dt * 2.5;
    if (st.afterimages[i].alpha <= 0) st.afterimages.splice(i, 1);
  }
  for (let i = st.popups.length - 1; i >= 0; i--) {
    st.popups[i].y += 35 * dt;
    st.popups[i].life -= dt;
    if (st.popups[i].life <= 0) st.popups.splice(i, 1);
  }
  st.ultDim = Math.max(0, st.ultDim - dt * 1.1);
}

function renderElementalVFX(
  ctx: CanvasRenderingContext2D,
  type: TypeKey,
  sx: number,
  sy: number,
  radius: number,
  angle: number,
  time: number,
  seed = 0
) {
  ctx.save();
  ctx.translate(Math.round(sx), Math.round(sy));
  ctx.rotate(angle);
  const r = Math.max(8, radius);

  if (type === 'fuego') {
    for (let i = 0; i < 4; i++) {
      const ph = time * 14 + i * 1.3 + seed;
      const ox = -i * r * 0.42;
      const oy = Math.sin(ph) * r * 0.22;
      const sz = r * (1.0 - i * 0.16);
      ctx.fillStyle = i < 1 ? '#fef08a' : i < 3 ? '#f97316' : '#dc2626';
      ctx.fillRect(Math.round(ox - sz * 0.5), Math.round(oy - sz * 0.5), Math.round(sz), Math.round(sz));
    }
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(Math.round(-r * 0.22), Math.round(-r * 0.22), Math.round(r * 0.44), Math.round(r * 0.44));
  } else if (type === 'agua') {
    ctx.fillStyle = '#0284c7';
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 1.25, r * 0.72, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.ellipse(r * 0.15, 0, r * 0.85, r * 0.48, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e0f2fe';
    for (let i = 0; i < 3; i++) {
      const bx = -r * (0.4 + i * 0.4);
      const by = Math.sin(time * 12 + i * 2 + seed) * r * 0.4;
      const bs = Math.max(2, Math.round(r * (0.28 - i * 0.04)));
      ctx.fillRect(Math.round(bx), Math.round(by), bs, bs);
    }
  } else if (type === 'electrico') {
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = Math.max(2, r * 0.26);
    ctx.beginPath();
    ctx.moveTo(-r * 1.3, 0);
    ctx.lineTo(-r * 0.5, -r * 0.48);
    ctx.lineTo(0, r * 0.42);
    ctx.lineTo(r * 0.65, -r * 0.32);
    ctx.lineTo(r * 1.2, 0);
    ctx.stroke();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = Math.max(1.5, r * 0.12);
    ctx.stroke();
  } else if (type === 'planta') {
    ctx.rotate(time * 9 + seed);
    for (let i = 0; i < 3; i++) {
      ctx.rotate(TAU / 3);
      ctx.fillStyle = '#15803d';
      ctx.beginPath();
      ctx.ellipse(r * 0.48, 0, r * 0.56, r * 0.26, 0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#4ade80';
      ctx.beginPath();
      ctx.ellipse(r * 0.48, -r * 0.04, r * 0.42, r * 0.14, 0.25, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (type === 'hielo') {
    ctx.fillStyle = '#06b6d4';
    ctx.beginPath();
    ctx.moveTo(r * 1.35, 0);
    ctx.lineTo(0, -r * 0.68);
    ctx.lineTo(-r * 1.1, 0);
    ctx.lineTo(0, r * 0.68);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#cffafe';
    ctx.beginPath();
    ctx.moveTo(r * 0.9, 0);
    ctx.lineTo(0, -r * 0.36);
    ctx.lineTo(-r * 0.6, 0);
    ctx.lineTo(0, r * 0.36);
    ctx.closePath();
    ctx.fill();
  } else if (type === 'psiquico' || type === 'hada') {
    ctx.strokeStyle = type === 'hada' ? '#f472b6' : '#ec4899';
    ctx.lineWidth = Math.max(2, r * 0.22);
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.85, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-3, -3, 6, 6);
  } else if (type === 'dragon') {
    ctx.fillStyle = '#4f46e5';
    ctx.beginPath();
    ctx.moveTo(r * 1.4, 0);
    ctx.lineTo(-r * 0.9, -r * 0.72);
    ctx.lineTo(-r * 0.45, 0);
    ctx.lineTo(-r * 0.9, r * 0.72);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.fillStyle = fxOf(type).c[1];
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-3, -3, 6, 6);
  }

  ctx.restore();
}

export function renderRings(
  ctx: CanvasRenderingContext2D,
  st: VFXWorldState,
  project: ScreenProjector,
  viewW = 4096,
  viewH = 4096
) {
  if (!st.rings.length) return;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < st.rings.length; i++) {
    const r = st.rings[i];
    const t = 1 - r.life / r.max;
    const e = 1 - Math.pow(1 - t, 3);
    const rad = Math.max(1, r.r0 + (r.r1 - r.r0) * e);
    const sp = project(r.x, r.z, r.y);
    const rx = rad * sp.scale;
    if (sp.x + rx < -30 || sp.x - rx > viewW + 30 || sp.y + rx < -30 || sp.y - rx > viewH + 30) continue;
    ctx.globalAlpha = Math.max(0, 1 - t);
    ctx.strokeStyle = r.color;
    ctx.lineWidth = Math.max(1, r.w * (1 - t * 0.7) * sp.scale * 1.4);
    ctx.beginPath();
    ctx.ellipse(sp.x, sp.y, rx, rx * 0.86, 0, 0, TAU);
    ctx.stroke();
  }
  ctx.restore();
}

export function renderParticles(
  ctx: CanvasRenderingContext2D,
  st: VFXWorldState,
  project: ScreenProjector,
  viewW = 4096,
  viewH = 4096
) {
  const ps = st.particles;
  const len = ps.length;
  if (!len) return;
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.lineCap = 'round';
  for (let pass = 0; pass < 2; pass++) {
    const wantAdd = pass === 1;
    let startedPass = false;
    for (let i = 0; i < len; i++) {
      const pt = ps[i];
      if (pt.add !== wantAdd) continue;
      const sp = project(pt.x, pt.z, pt.y);
      const s = Math.max(1, pt.size * sp.scale);
      const pad = s * 2 + 12;
      if (sp.x < -pad || sp.x > viewW + pad || sp.y < -pad || sp.y > viewH + pad) continue;
      if (!startedPass) {
        ctx.globalCompositeOperation = wantAdd ? 'lighter' : 'source-over';
        startedPass = true;
      }
      const k = Math.max(0, pt.life / pt.max);
      switch (pt.shape) {
        case 'glow': {
          const r = pt.grow ? s : s * (0.45 + 0.55 * k);
          ctx.globalAlpha = k;
          ctx.drawImage(glowSprite(pt.color), sp.x - r, sp.y - r, r * 2, r * 2);
          break;
        }
        case 'spark': {
          const tl = project(pt.x - pt.vx * 0.045, pt.z - pt.vz * 0.045, pt.y - pt.vy * 0.045);
          ctx.globalAlpha = k;
          ctx.strokeStyle = pt.color;
          ctx.lineWidth = Math.max(1, s);
          ctx.beginPath();
          ctx.moveTo(tl.x, tl.y);
          ctx.lineTo(sp.x, sp.y);
          ctx.stroke();
          break;
        }
        case 'shard': {
          ctx.globalAlpha = Math.min(1, k * 2);
          ctx.fillStyle = pt.color;
          const c = Math.cos(pt.rot), n = Math.sin(pt.rot);
          ctx.beginPath();
          ctx.moveTo(sp.x + c * s, sp.y + n * s);
          ctx.lineTo(sp.x - n * s * 0.38, sp.y + c * s * 0.38);
          ctx.lineTo(sp.x - c * s, sp.y - n * s);
          ctx.lineTo(sp.x + n * s * 0.38, sp.y - c * s * 0.38);
          ctx.closePath();
          ctx.fill();
          break;
        }
        case 'leaf': {
          ctx.globalAlpha = Math.min(1, k * 2.5);
          ctx.fillStyle = pt.color;
          ctx.beginPath();
          ctx.ellipse(sp.x, sp.y, s, s * 0.42, pt.rot, 0, TAU);
          ctx.fill();
          break;
        }
        case 'star': {
          const r = s * (0.4 + 0.6 * k);
          const c = Math.cos(pt.rot), n = Math.sin(pt.rot);
          ctx.globalAlpha = k;
          ctx.strokeStyle = pt.color;
          ctx.lineWidth = Math.max(1, r * 0.34);
          ctx.beginPath();
          ctx.moveTo(sp.x - c * r, sp.y - n * r); ctx.lineTo(sp.x + c * r, sp.y + n * r);
          ctx.moveTo(sp.x + n * r, sp.y - c * r); ctx.lineTo(sp.x - n * r, sp.y + c * r);
          ctx.stroke();
          break;
        }
        case 'bubble': {
          const r = s * (1.25 - 0.45 * k);
          ctx.globalAlpha = k;
          ctx.strokeStyle = pt.color;
          ctx.lineWidth = Math.max(1, 1.6 * sp.scale);
          ctx.beginPath();
          ctx.arc(sp.x, sp.y, r, 0, TAU);
          ctx.stroke();
          break;
        }
        case 'drop': {
          ctx.globalAlpha = Math.min(1, k * 2.5);
          ctx.fillStyle = pt.color;
          const d = Math.max(2, Math.round(s * 1.1));
          ctx.fillRect(Math.round(sp.x - d * 0.5), Math.round(sp.y - d * 0.5), d, d);
          break;
        }
        case 'smoke': {
          ctx.globalAlpha = k * 0.48;
          ctx.fillStyle = pt.color;
          ctx.beginPath();
          ctx.arc(sp.x, sp.y, s * (1.6 - 0.85 * k), 0, TAU);
          ctx.fill();
          break;
        }
        default: {
          ctx.globalAlpha = Math.min(1, k * 3);
          ctx.fillStyle = pt.color;
          const q = Math.max(2, Math.round(s));
          ctx.fillRect(Math.round(sp.x - q * 0.5), Math.round(sp.y - q * 0.5), q, q);
        }
      }
    }
  }
  ctx.restore();
}

export function renderProjectileFX(
  ctx: CanvasRenderingContext2D,
  st: VFXWorldState,
  p: Projectile,
  project: ScreenProjector,
  viewW = 4096,
  viewH = 4096
) {
  const sp = project(p.x, p.z, p.y);
  if (sp.x < -160 || sp.x > viewW + 160 || sp.y < -160 || sp.y > viewH + 160) return;

  const fx = fxOf(p.type);
  const gnd = project(p.x, p.z, 0);

  if (p.isWave) {
    const w = (p.move.special.waveWidth || 74) * sp.scale;
    const thick = 26 * sp.scale;
    ctx.save();
    ctx.translate(sp.x, sp.y);
    ctx.rotate(p.angle);
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.85;
    ctx.fillStyle = fx.c[2];
    ctx.beginPath();
    ctx.ellipse(0, 0, thick * 1.15, w, 0, -Math.PI * 0.55, Math.PI * 0.55);
    ctx.fill();

    ctx.fillStyle = fx.c[1];
    ctx.beginPath();
    ctx.ellipse(thick * 0.2, 0, thick * 0.82, w * 0.88, 0, -Math.PI * 0.52, Math.PI * 0.52);
    ctx.fill();

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = Math.max(2, 4 * sp.scale);
    ctx.beginPath();
    ctx.ellipse(thick * 0.35, 0, thick * 0.55, w * 0.82, 0, -Math.PI * 0.48, Math.PI * 0.48);
    ctx.stroke();

    ctx.fillStyle = fx.c[0];
    for (let i = -2; i <= 2; i++) {
      const fy = (i / 2.6) * w;
      const fxOff = Math.sin(st.time * 18 + i * 1.4 + p.seed) * 4 * sp.scale;
      ctx.fillRect(Math.round(thick * 0.35 + fxOff), Math.round(fy - 2), Math.max(3, Math.round(6 * sp.scale)), Math.max(3, Math.round(5 * sp.scale)));
    }
    ctx.restore();
    return;
  }

  const r = (p.move.isUlt ? p.radius * 1.22 : p.radius) * sp.scale;
  const dx = Math.cos(p.angle), dy = Math.sin(p.angle) * 0.86;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.imageSmoothingEnabled = false;
  const main = glowSprite(fx.c[1]);
  // Ground glow + 2 compact trail glows + 1 core glow (65% less fill-rate than 7 overlapping blits)
  ctx.globalAlpha = p.move.isUlt ? 0.38 : 0.26;
  ctx.drawImage(main, gnd.x - r * 1.8, gnd.y - r * 0.78, r * 3.6, r * 1.56);
  for (let i = 2; i >= 1; i--) {
    const k = 1 - i * 0.28;
    const rr = r * (p.move.isUlt ? 2.1 : 1.75) * k;
    ctx.globalAlpha = 0.48 * k;
    ctx.drawImage(main, sp.x - dx * i * r * 1.25 - rr, sp.y - dy * i * r * 1.25 - rr, rr * 2, rr * 2);
  }
  const pr = r * (p.move.isUlt ? 2.55 : 2.15) * (1 + Math.sin(st.time * 26 + p.seed) * 0.1);
  ctx.globalAlpha = 0.88;
  ctx.drawImage(main, sp.x - pr, sp.y - pr, pr * 2, pr * 2);
  if (p.move.isUlt) {
    ctx.strokeStyle = fx.c[0];
    ctx.lineWidth = Math.max(2, 2.4 * sp.scale);
    ctx.beginPath();
    ctx.arc(sp.x, sp.y, r * 1.4, 0, TAU);
    ctx.stroke();
  }
  ctx.restore();
  renderElementalVFX(ctx, p.type, sp.x, sp.y, r, p.angle, st.time, p.seed);
}

export function renderSlashFX(ctx: CanvasRenderingContext2D, ef: BattleEffect, project: ScreenProjector) {
  const fx = fxOf(ef.type);
  const sp = project(ef.x, ef.z, 22);
  const s = sp.scale;
  const t = Math.min(1, Math.max(0, 1 - ef.life / ef.max));
  const e = 1 - Math.pow(1 - t, 2.4);
  const R = 76 * s;
  const cx = -R * 0.55;
  const sweep = 2.55;
  const a0 = -sweep / 2;
  const head = a0 + sweep * e;
  const tail = a0 + sweep * Math.pow(t, 1.7) * 0.92;

  ctx.save();
  ctx.translate(sp.x, sp.y);
  ctx.scale(1, 0.9);
  ctx.rotate(ef.angle);
  ctx.scale(1, ef.flip || 1);
  ctx.globalCompositeOperation = 'lighter';
  ctx.lineCap = 'round';

  const fade = Math.max(0, 1 - t * t);
  ctx.globalAlpha = fade * 0.88;
  ctx.strokeStyle = fx.c[1];
  ctx.lineWidth = Math.max(2, 16 * s * (1 - t * 0.45));
  ctx.beginPath();
  ctx.arc(cx, 0, R, tail, head);
  ctx.stroke();

  ctx.globalAlpha = fade;
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = Math.max(1.5, 6.5 * s * (1 - t * 0.5));
  ctx.beginPath();
  ctx.arc(cx, 0, R, tail + (head - tail) * 0.2, head);
  ctx.stroke();

  const hr = 26 * s * (1 - t * 0.6);
  ctx.globalAlpha = 1 - t;
  ctx.drawImage(glowSprite(fx.c[0]), cx + Math.cos(head) * R - hr, Math.sin(head) * R - hr, hr * 2, hr * 2);
  ctx.restore();
}

export function renderZoneFX(ctx: CanvasRenderingContext2D, st: VFXWorldState, ef: BattleEffect, project: ScreenProjector) {
  const fx = fxOf(ef.type);
  const sp = project(ef.x, ef.z, 2);
  const s = sp.scale;
  const R = ef.radius * s;
  const t = Math.min(1, Math.max(0, 1 - ef.life / ef.max));
  const fade = t < 0.12 ? t / 0.12 : Math.max(0, 1 - (t - 0.12) / 0.88);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.translate(sp.x, sp.y);
  ctx.scale(1, 0.86);
  ctx.globalAlpha = 0.72 * fade;
  ctx.drawImage(glowSprite(fx.c[1]), -R, -R, R * 2, R * 2);
  ctx.globalAlpha = fade;
  ctx.strokeStyle = fx.c[0];
  ctx.lineWidth = Math.max(1.5, 3 * s);
  ctx.setLineDash([R * 0.24, R * 0.13]);
  ctx.lineDashOffset = -st.time * 140;
  ctx.beginPath();
  ctx.arc(0, 0, R * 0.92, 0, TAU);
  ctx.stroke();
  ctx.lineDashOffset = st.time * 110;
  ctx.strokeStyle = fx.c[1];
  ctx.beginPath();
  ctx.arc(0, 0, R * 0.58, 0, TAU);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();

  // Fast gradient-free glowing sky pillars
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const seed = ef.seed || 0;
  ctx.fillStyle = fx.c[1];
  for (let i = 0; i < 5; i++) {
    const lt = (t - i * 0.055) / 0.55;
    if (lt <= 0 || lt >= 1) continue;
    const a = seed + i * 2.4;
    const rr = i === 0 ? 0 : R * (0.2 + 0.68 * ((i * 0.37 + seed) % 1));
    const px = sp.x + Math.cos(a) * rr;
    const py = sp.y + Math.sin(a) * rr * 0.86;
    const h = (140 + 50 * (i % 3)) * s * Math.sin(Math.PI * Math.min(1, lt * 1.4) * 0.5);
    const w = (i === 0 ? 22 : 10 + 5 * (i % 2)) * s * (1 - lt);
    ctx.globalAlpha = 0.55 * (1 - lt);
    ctx.fillRect(px - w * 0.5, py - h, w, h);
    ctx.globalAlpha = 0.85 * (1 - lt);
    ctx.fillRect(px - w * 0.32, py - h * 0.55, w * 0.64, h * 0.55);
  }
  ctx.restore();
}

export function renderBeamFX(ctx: CanvasRenderingContext2D, st: VFXWorldState, ef: BattleEffect, project: ScreenProjector) {
  const fx = fxOf(ef.type);
  const t = Math.min(1, Math.max(0, 1 - ef.life / ef.max));
  const w = Math.pow(Math.sin(Math.PI * t), 0.6) * (1 + Math.sin(st.time * 70) * 0.08);
  if (w <= 0.01) return;
  const range = ef.range || 600;
  const pA = project(ef.x, ef.z, 22);
  const pB = project(ef.x + Math.cos(ef.angle) * range, ef.z + Math.sin(ef.angle) * range, 22);
  const s = pA.scale;
  const len = Math.hypot(pB.x - pA.x, pB.y - pA.y) || 1;
  const nx = -(pB.y - pA.y) / len, ny = (pB.x - pA.x) / len;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.lineCap = 'round';
  const layers: Array<[number, string, number]> = [
    [48, fx.c[1], 0.32],
    [24, fx.c[0], 0.82],
    [10, '#ffffff', 1.0],
  ];
  for (const [lw, col, alpha] of layers) {
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = col;
    ctx.lineWidth = Math.max(1, lw * s * w);
    ctx.beginPath();
    ctx.moveTo(pA.x, pA.y);
    ctx.lineTo(pB.x, pB.y);
    ctx.stroke();
  }
  ctx.globalAlpha = 0.85;
  ctx.lineWidth = Math.max(1, 2.4 * s);
  ctx.strokeStyle = fx.c[0];
  ctx.beginPath();
  for (let i = 0; i <= 16; i++) {
    const u = i / 16;
    const off = Math.sin(u * 14 - st.time * 26) * 26 * s * w;
    const x = pA.x + (pB.x - pA.x) * u + nx * off;
    const y = pA.y + (pB.y - pA.y) * u + ny * off;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();

  const g1 = 64 * s * w, g2 = 46 * s * w;
  ctx.globalAlpha = 0.9;
  ctx.drawImage(glowSprite(fx.c[1]), pA.x - g1, pA.y - g1, g1 * 2, g1 * 2);
  ctx.drawImage(glowSprite(fx.c[0]), pB.x - g2, pB.y - g2, g2 * 2, g2 * 2);
  ctx.restore();
}

export function renderVortexFX(ctx: CanvasRenderingContext2D, st: VFXWorldState, ef: BattleEffect, project: ScreenProjector) {
  const fx = fxOf(ef.type);
  const sp = project(ef.x, ef.z, 4);
  const s = sp.scale;
  const R = ef.radius * s;
  const t = Math.min(1, Math.max(0, 1 - ef.life / ef.max));
  const env = Math.sin(Math.PI * Math.pow(t, 0.72));
  const spin = st.time * 6.8 + (ef.seed || 0);

  ctx.save();
  ctx.translate(sp.x, sp.y);
  ctx.scale(1, 0.82);

  // Dark singularity core + cached glow halo
  ctx.globalAlpha = 0.65 * env;
  ctx.fillStyle = fx.c[2];
  ctx.beginPath();
  ctx.arc(0, 0, R * 0.75, 0, TAU);
  ctx.fill();

  ctx.globalAlpha = 0.85 * env;
  ctx.fillStyle = '#040610';
  ctx.beginPath();
  ctx.arc(0, 0, R * 0.34, 0, TAU);
  ctx.fill();

  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = 0.6 * env;
  ctx.drawImage(glowSprite(fx.c[1]), -R, -R, R * 2, R * 2);

  // 4 spiral vortex arms (12 steps each)
  for (let arm = 0; arm < 4; arm++) {
    const baseA = spin + (arm * TAU) / 4;
    ctx.globalAlpha = (arm % 2 === 0 ? 0.9 : 0.8) * env;
    ctx.strokeStyle = arm % 2 === 0 ? fx.c[0] : fx.c[1];
    ctx.lineWidth = Math.max(2, 5 * s * env);
    ctx.beginPath();
    for (let step = 0; step <= 12; step++) {
      const u = step / 12;
      const rad = R * (0.14 + 0.84 * u);
      const a = baseA + u * 2.5;
      const px = Math.cos(a) * rad;
      const py = Math.sin(a) * rad;
      if (step === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
  }

  ctx.globalAlpha = 0.65 * env;
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = Math.max(1.5, 2.6 * s);
  ctx.setLineDash([R * 0.22, R * 0.14]);
  ctx.lineDashOffset = -st.time * 180;
  ctx.beginPath();
  ctx.arc(0, 0, R * 0.96, 0, TAU);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
}

export function renderNovaFX(ctx: CanvasRenderingContext2D, st: VFXWorldState, ef: BattleEffect, project: ScreenProjector) {
  const fx = fxOf(ef.type);
  const sp = project(ef.x, ef.z, 4);
  const s = sp.scale;
  const t = Math.min(1, Math.max(0, 1 - ef.life / ef.max));
  const ease = 1 - Math.pow(1 - t, 2.5);
  const R = ef.radius * s * (0.28 + 0.88 * ease);
  const fade = Math.max(0, 1 - t);

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.translate(sp.x, sp.y);
  ctx.scale(1, 0.84);

  ctx.globalAlpha = 0.88 * fade;
  ctx.drawImage(glowSprite(fx.c[1]), -R, -R, R * 2, R * 2);

  // Starburst spikes
  const rays = 8;
  ctx.lineWidth = Math.max(2, (11 - t * 7) * s);
  for (let i = 0; i < rays; i++) {
    const a = (i * TAU) / rays + (ef.seed || 0) + st.time * 1.4;
    ctx.globalAlpha = 0.78 * fade;
    ctx.strokeStyle = i % 2 === 0 ? '#ffffff' : fx.c[0];
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * R * 0.15, Math.sin(a) * R * 0.15);
    ctx.lineTo(Math.cos(a) * R * 1.1, Math.sin(a) * R * 1.1);
    ctx.stroke();
  }
  ctx.restore();

  // Erupting perimeter sky pillars (gradient-free)
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = fx.c[0];
  for (let i = 0; i < 4; i++) {
    const a = (i * TAU) / 4 + (ef.seed || 0);
    const px = sp.x + Math.cos(a) * R * 0.72;
    const py = sp.y + Math.sin(a) * R * 0.72 * 0.84;
    const h = 190 * s * Math.sin(Math.PI * Math.min(1, t * 1.3));
    const w = 18 * s * fade;
    ctx.globalAlpha = 0.5 * fade;
    ctx.fillRect(px - w * 0.5, py - h, w, h);
    ctx.globalAlpha = 0.82 * fade;
    ctx.fillRect(px - w * 0.3, py - h * 0.55, w * 0.6, h * 0.55);
  }
  ctx.restore();
}

export function renderMeteorFX(ctx: CanvasRenderingContext2D, st: VFXWorldState, ef: BattleEffect, project: ScreenProjector) {
  const fx = fxOf(ef.type);
  const t = Math.min(1, Math.max(0, 1 - ef.life / ef.max));
  const impactU = 0.78;
  const gnd = project(ef.x, ef.z, 2);
  const s = gnd.scale;
  const R = ef.radius * s;

  // Target lock circle on ground
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.translate(gnd.x, gnd.y);
  ctx.scale(1, 0.84);
  if (t < impactU) {
    const lockU = t / impactU;
    ctx.globalAlpha = 0.16 + 0.2 * lockU;
    ctx.fillStyle = fx.c[1];
    ctx.beginPath();
    ctx.arc(0, 0, R, 0, TAU);
    ctx.fill();

    ctx.globalAlpha = 0.9;
    ctx.strokeStyle = fx.c[0];
    ctx.lineWidth = Math.max(2, 3 * s);
    ctx.beginPath();
    ctx.arc(0, 0, R, 0, TAU);
    ctx.stroke();

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = Math.max(1.5, 2.5 * s);
    ctx.beginPath();
    ctx.arc(0, 0, Math.max(6, R * (1 - lockU)), 0, TAU);
    ctx.stroke();
  } else {
    const boomU = (t - impactU) / (1 - impactU);
    const fade = Math.max(0, 1 - boomU);
    const rr = R * (0.8 + 0.5 * boomU);
    ctx.globalAlpha = 0.92 * fade;
    ctx.drawImage(glowSprite(fx.c[0]), -rr, -rr, rr * 2, rr * 2);
  }
  ctx.restore();

  // Falling meteor rock/energy orb from the sky
  if (t < impactU) {
    const fallU = t / impactU;
    const wy = 390 * (1 - fallU);
    const wx = ef.x - 165 * (1 - fallU);
    const wz = ef.z - 55 * (1 - fallU);
    const sky = project(wx, wz, wy);
    const tail = project(wx - 48, wz - 16, wy + 115);

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';
    ctx.globalAlpha = 0.72;
    ctx.strokeStyle = fx.c[1];
    ctx.lineWidth = Math.max(8, 28 * sky.scale);
    ctx.beginPath();
    ctx.moveTo(tail.x, tail.y);
    ctx.lineTo(sky.x, sky.y);
    ctx.stroke();

    ctx.globalAlpha = 0.9;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = Math.max(4, 12 * sky.scale);
    ctx.beginPath();
    ctx.moveTo((tail.x + sky.x) * 0.5, (tail.y + sky.y) * 0.5);
    ctx.lineTo(sky.x, sky.y);
    ctx.stroke();

    const orbR = 28 * sky.scale * (1 + Math.sin(st.time * 40) * 0.08);
    ctx.drawImage(glowSprite(fx.c[1]), sky.x - orbR * 2, sky.y - orbR * 2, orbR * 4, orbR * 4);
    ctx.fillStyle = fx.c[0];
    ctx.beginPath();
    ctx.arc(sky.x, sky.y, orbR * 0.8, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(sky.x, sky.y, orbR * 0.4, 0, TAU);
    ctx.fill();
    ctx.restore();
  }
}

export function renderChargeAura(ctx: CanvasRenderingContext2D, st: VFXWorldState, f: Fighter, gnd: { x: number; y: number; scale: number }) {
  const mv = f.queuedMove;
  if (f.state !== 'STARTUP' || !mv) return;
  const fx = fxOf(mv.type);
  const s = gnd.scale;
  const pulse = 1 + Math.sin(st.time * 40) * 0.14;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const rw = (mv.isUlt ? 88 : 52) * s * pulse;
  ctx.globalAlpha = 0.82;
  ctx.drawImage(glowSprite(fx.c[1]), gnd.x - rw, gnd.y - rw * 0.5, rw * 2, rw);
  if (mv.isUlt) {
    const h = 230 * s, w = 40 * s * pulse;
    ctx.fillStyle = fx.c[1];
    ctx.globalAlpha = 0.42;
    ctx.fillRect(gnd.x - w * 0.5, gnd.y - h, w, h);
    ctx.globalAlpha = 0.72;
    ctx.fillRect(gnd.x - w * 0.28, gnd.y - h * 0.55, w * 0.56, h * 0.55);
  }
  ctx.restore();
}

export function obstacleHitSparkFX(
  st: VFXWorldState,
  x: number,
  z: number,
  kind: ObstacleKind,
  atkType: TypeKey
) {
  const q = effQ();
  if (q <= 0) return;
  const isWood = kind === 'barrel' || kind === 'crate';
  const debrisColors = isWood ? ['#e4b378', '#b76e3a', '#7c4d25'] : ['#cbd5e1', '#94a3b8', '#475569'];
  const n = Math.min(6, Math.round(7 * q));
  for (let i = 0; i < n; i++) {
    const a = Math.random() * TAU;
    const s = 90 + Math.random() * 160;
    emitParticle(st, {
      x: x + (Math.random() - 0.5) * 16,
      z: z + (Math.random() - 0.5) * 12,
      y: 12 + Math.random() * 14,
      vx: Math.cos(a) * s,
      vz: Math.sin(a) * s * 0.8,
      vy: 90 + Math.random() * 130,
      size: 3 + Math.random() * 3,
      color: debrisColors[i % debrisColors.length],
      life: 0.26 + Math.random() * 0.18,
      g: 560,
      drag: 0.6,
      shape: 'sq',
      rot: Math.random() * TAU,
      spin: (Math.random() - 0.5) * 14,
      add: false,
    });
  }
  typeBurst(st, atkType, x, z, 18, 4, 170);
}

export function obstacleBreakFX(st: VFXWorldState, x: number, z: number, kind: ObstacleKind) {
  const isWood = kind === 'barrel' || kind === 'crate';
  const colors = isWood
    ? ['#f3c68f', '#b76e3a', '#683818', '#94a3b8']
    : ['#e2e8f0', '#9a714f', '#78553a', '#fbbf24'];

  addRing(st, x, z, 10, 92, 0.32, isWood ? '#fbbf24' : '#e2e8f0', 4.5);
  flashGlow(st, x, z, 18, isWood ? '#fb923c' : '#cbd5e1', 34, 170, 0.20);

  const q = effQ();
  if (q <= 0) return;
  const pieces = Math.min(12, Math.round(14 * q));
  for (let i = 0; i < pieces; i++) {
    const a = Math.random() * TAU;
    const s = 120 + Math.random() * 220;
    emitParticle(st, {
      x: x + (Math.random() - 0.5) * 20,
      z: z + (Math.random() - 0.5) * 16,
      y: 10 + Math.random() * 20,
      vx: Math.cos(a) * s,
      vz: Math.sin(a) * s * 0.82,
      vy: 150 + Math.random() * 200,
      size: 4 + Math.random() * 4,
      color: colors[i % colors.length],
      life: 0.40 + Math.random() * 0.28,
      g: 620,
      drag: 0.4,
      shape: 'sq',
      rot: Math.random() * TAU,
      spin: (Math.random() - 0.5) * 16,
      add: false,
    });
  }
  sparkBurst(st, x, z, 20, '#fef08a', 6, 400);
}

