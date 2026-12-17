import type { BallId, FenceId, FurnitureColorId, MedicineId, ResourceNodeKind, TerrainId } from './types';

// High-craft vibrant pixel-art sprite generator inspired directly by the user's reference screenshots:
// Finely dithered lush meadows, crisp pale-foam rimmed water with lily pads, volumetric berry/autumn/snow trees,
// cracked 3D blue-grey boulders, detailed barrels & supply crates, and dark-outlined tactile props.

const tileCache = new Map<string, HTMLCanvasElement>();

function makeCanvas(w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  draw(ctx);
  return c;
}

function px(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

function hash2d(x: number, y: number, seed: number): number {
  let n = (x * 374761393 + y * 668265263 + seed * 1442695041) | 0;
  n = (n ^ (n >>> 13)) * 1274126177;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

function drawCrossFlower(ctx: CanvasRenderingContext2D, cx: number, cy: number, petal: string, center: string) {
  px(ctx, cx, cy - 1, 1, 1, petal);
  px(ctx, cx, cy + 1, 1, 1, petal);
  px(ctx, cx - 1, cy, 1, 1, petal);
  px(ctx, cx + 1, cy, 1, 1, petal);
  px(ctx, cx, cy, 1, 1, center);
}

// --- TERRAIN TILES (20x20 finely dithered pixel art!) ---

export function getTerrainTileSprite(id: TerrainId, variant: number, waterFrame = 0): HTMLCanvasElement {
  const key = `ter2_${id}_${variant}_${id === 'water' ? waterFrame : 0}`;
  const hit = tileCache.get(key);
  if (hit) return hit;

  const S = 20;
  const c = makeCanvas(S, S, (ctx) => {
    if (id === 'grass') {
      // Vibrant sunlit spring meadow with rich micro-dithering (Matches Reference Images 1 & 4)
      const palette = ['#5fc444', '#69cd4c', '#55b53c', '#74d656', '#4da836'];
      for (let y = 0; y < S; y++) {
        for (let x = 0; x < S; x++) {
          const r = hash2d(x, y, variant * 17 + 3);
          const col =
            r < 0.44
              ? palette[0]
              : r < 0.72
              ? palette[1]
              : r < 0.87
              ? palette[2]
              : r < 0.96
              ? palette[3]
              : palette[4];
          px(ctx, x, y, 1, 1, col);
        }
      }
      // Sparse dainty wildflowers across certain tiles
      if (variant === 0) {
        drawCrossFlower(ctx, 5, 6, '#ff8cb8', '#fff07c');
      } else if (variant === 2) {
        drawCrossFlower(ctx, 14, 12, '#ffffff', '#ffd447');
      } else if (variant === 4) {
        drawCrossFlower(ctx, 11, 5, '#ff6859', '#ffe066');
      } else if (variant === 5) {
        drawCrossFlower(ctx, 6, 15, '#ffe047', '#ff9800');
      }
    } else if (id === 'flower_grass') {
      // Lush layered tall grass patch (Matches Reference Images 1 & 4)
      px(ctx, 0, 0, S, S, '#2b7a34');
      for (let row = 0; row < 4; row++) {
        const by = row * 5;
        for (let col = 0; col < 5; col++) {
          const bx = col * 4 + (row % 2 === 0 ? 0 : 2);
          const x = bx % S;
          // Dark base blade shadow
          px(ctx, x, by + 3, 3, 2, '#1f5e27');
          // Mid emerald blade
          px(ctx, x, by + 1, 2, 3, '#3c9c43');
          px(ctx, (x + 2) % S, by + 2, 2, 2, '#348a3b');
          // Bright sunlit tip
          px(ctx, x, by, 1, 2, '#64d154');
          px(ctx, (x + 1) % S, by + 1, 1, 1, '#7de065');
        }
      }
      if (variant % 2 === 0) {
        drawCrossFlower(ctx, 7, 8, '#ff9ec4', '#fff275');
        drawCrossFlower(ctx, 15, 14, '#fef08a', '#fb923c');
      } else {
        drawCrossFlower(ctx, 13, 6, '#ffffff', '#facc15');
      }
    } else if (id === 'farmland') {
      // Rich plowed farmland furrows for planting crops!
      px(ctx, 0, 0, S, S, '#7a4824');
      for (let y = 1; y < S; y += 4) {
        px(ctx, 0, y, S, 1, '#573116');
        px(ctx, 0, y + 1, S, 2, '#91582e');
        px(ctx, 0, y + 3, S, 1, '#693c1c');
      }
      for (let y = 0; y < S; y += 3) {
        for (let x = 0; x < S; x += 4) {
          if (hash2d(x, y, variant + 91) > 0.65) px(ctx, x, y, 1, 1, '#b07243');
        }
      }
    } else if (id === 'water') {
      // Vibrant cerulean water with crisp animated wave glints & occasional lily pad (Images 2, 5, 6)
      const baseCols = ['#3c86e0', '#4590e8', '#3379d1', '#549ef2'];
      for (let y = 0; y < S; y++) {
        for (let x = 0; x < S; x++) {
          const r = hash2d(x, y, variant * 13 + 9);
          const col = r < 0.5 ? baseCols[0] : r < 0.8 ? baseCols[1] : r < 0.93 ? baseCols[2] : baseCols[3];
          px(ctx, x, y, 1, 1, col);
        }
      }
      // Flowing wavy ripples
      const sh = (waterFrame * 4) % S;
      px(ctx, (2 + sh) % 15, 4, 5, 1, '#84c5ff');
      px(ctx, (3 + sh) % 15, 5, 3, 1, '#c2e4ff');
      px(ctx, (10 + sh) % 14, 11, 5, 1, '#84c5ff');
      px(ctx, (11 + sh) % 14, 12, 3, 1, '#c2e4ff');
      px(ctx, (6 + sh) % 14, 16, 4, 1, '#286bc0');

      // Charming tiny floating lilypad on select tiles
      if (variant === 1) {
        px(ctx, 6, 7, 6, 4, '#1b6e34');
        px(ctx, 7, 7, 4, 3, '#43b854');
        px(ctx, 10, 8, 2, 1, '#3c86e0');
        px(ctx, 8, 7, 2, 2, '#ff9ec4');
      }
    } else if (id === 'sand') {
      // Warm golden savanna / autumn meadow sand (Matches Images 2 & 6!)
      const palette = ['#d6c26e', '#c9b461', '#e2ce7c', '#baa454', '#ead98c'];
      for (let y = 0; y < S; y++) {
        for (let x = 0; x < S; x++) {
          const r = hash2d(x, y, variant * 23 + 5);
          const col =
            r < 0.42
              ? palette[0]
              : r < 0.7
              ? palette[1]
              : r < 0.88
              ? palette[2]
              : r < 0.96
              ? palette[3]
              : palette[4];
          px(ctx, x, y, 1, 1, col);
        }
      }
      if (variant === 0 || variant === 3) {
        drawCrossFlower(ctx, 6, 12, '#ff9642', '#fff3a1');
      }
    } else if (id === 'mud') {
      // Rich textured dark earth / mud
      const palette = ['#875a3a', '#784e30', '#966644', '#694227', '#a67450'];
      for (let y = 0; y < S; y++) {
        for (let x = 0; x < S; x++) {
          const r = hash2d(x, y, variant * 19 + 11);
          const col = r < 0.45 ? palette[0] : r < 0.72 ? palette[1] : r < 0.88 ? palette[2] : r < 0.96 ? palette[3] : palette[4];
          px(ctx, x, y, 1, 1, col);
        }
      }
      px(ctx, 4, 5, 5, 3, '#633c22');
      px(ctx, 5, 6, 3, 1, '#7a4d2f');
      px(ctx, 12, 13, 5, 3, '#633c22');
    } else if (id === 'dirt_path') {
      // Crisp rustic warm ochre path
      const palette = ['#d4a464', '#c59454', '#e0b374', '#b58446'];
      for (let y = 0; y < S; y++) {
        for (let x = 0; x < S; x++) {
          const r = hash2d(x, y, variant * 29 + 7);
          const col = r < 0.46 ? palette[0] : r < 0.75 ? palette[1] : r < 0.92 ? palette[2] : palette[3];
          px(ctx, x, y, 1, 1, col);
        }
      }
      px(ctx, 3, 4, 3, 2, '#b07f42');
      px(ctx, 13, 13, 3, 2, '#e8be82');
    } else if (id === 'stone_path') {
      // Clean blue-slate cobblestones matching reference boulders
      px(ctx, 0, 0, S, S, '#434d5e');
      const stones = [
        { x: 1, y: 1, w: 8, h: 8, c: '#8c97ab', hi: '#b4bfd1', lo: '#6d778a' },
        { x: 10, y: 1, w: 9, h: 8, c: '#7f8a9e', hi: '#a7b2c4', lo: '#616b7d' },
        { x: 1, y: 10, w: 10, h: 9, c: '#828da1', hi: '#aab5c7', lo: '#636d80' },
        { x: 12, y: 10, w: 7, h: 9, c: '#8f9aae', hi: '#b8c3d4', lo: '#6f798c' },
      ];
      for (const st of stones) {
        px(ctx, st.x, st.y, st.w, st.h, st.c);
        px(ctx, st.x, st.y, st.w, 2, st.hi);
        px(ctx, st.x, st.y + st.h - 2, st.w, 2, st.lo);
      }
    } else if (id === 'brick_path') {
      // Warm terracotta courtyard brick paving
      px(ctx, 0, 0, S, S, '#59291d');
      for (let row = 0; row < 4; row++) {
        const y = row * 5;
        const off = row % 2 === 0 ? 0 : 5;
        for (let bx = -5; bx < S; bx += 10) {
          const x = bx + off;
          px(ctx, x + 1, y + 1, 8, 4, (row + bx) % 2 === 0 ? '#c46347' : '#b5543a');
          px(ctx, x + 1, y + 1, 8, 1, '#de8264');
        }
      }
    } else if (id === 'wood_deck') {
      // Crisp warm timber planks with iron nail dots
      px(ctx, 0, 0, S, S, '#ad713c');
      for (let y = 0; y < S; y += 5) {
        px(ctx, 0, y, S, 1, '#4f2d14');
        px(ctx, 0, y + 1, S, 1, '#cc8e54');
        px(ctx, 0, y + 4, S, 1, '#8c5629');
      }
      px(ctx, 8, 1, 1, 4, '#4f2d14');
      px(ctx, 15, 6, 1, 4, '#4f2d14');
      px(ctx, 5, 11, 1, 4, '#4f2d14');
      px(ctx, 13, 16, 1, 4, '#4f2d14');
      // Nails
      px(ctx, 2, 2, 1, 1, '#3b2414');
      px(ctx, 17, 2, 1, 1, '#3b2414');
      px(ctx, 10, 7, 1, 1, '#3b2414');
      px(ctx, 3, 12, 1, 1, '#3b2414');
    } else if (id === 'desert_sand') {
      // Sun-baked ochre desert dunes with warm ripple bands
      const palette = ['#e6ac50', '#d99a3e', '#f0bc66', '#c98932', '#f7cc7e'];
      for (let y = 0; y < S; y++) {
        for (let x = 0; x < S; x++) {
          const wave = ((y + Math.floor(x / 5)) % 7 === 0);
          const r = hash2d(x, y, variant * 31 + 13);
          const col = wave
            ? palette[2]
            : r < 0.45
            ? palette[0]
            : r < 0.75
            ? palette[1]
            : r < 0.92
            ? palette[3]
            : palette[4];
          px(ctx, x, y, 1, 1, col);
        }
      }
      if (variant === 1 || variant === 4) {
        px(ctx, 7, 11, 2, 1, '#a66d24');
        px(ctx, 14, 5, 2, 1, '#f7cc7e');
      }
    } else if (id === 'autumn_grass') {
      // Rich copper-amber autumn meadow with fallen leaves
      const palette = ['#d47e36', '#c46b29', '#e39344', '#b35c20', '#edaa53'];
      for (let y = 0; y < S; y++) {
        for (let x = 0; x < S; x++) {
          const r = hash2d(x, y, variant * 19 + 41);
          const col =
            r < 0.44 ? palette[0] : r < 0.74 ? palette[1] : r < 0.89 ? palette[2] : r < 0.96 ? palette[3] : palette[4];
          px(ctx, x, y, 1, 1, col);
        }
      }
      if (variant % 2 === 0) {
        px(ctx, 5, 6, 2, 2, '#dc2626');
        px(ctx, 6, 7, 1, 1, '#facc15');
        px(ctx, 14, 13, 2, 1, '#f97316');
      } else {
        px(ctx, 11, 5, 2, 2, '#facc15');
        px(ctx, 4, 14, 2, 1, '#b91c1c');
      }
    } else if (id === 'jungle_grass') {
      // Deep tropical emerald jungle floor with lush ferns
      const palette = ['#248244', '#1d6e38', '#2e9950', '#16592d', '#3db55d'];
      for (let y = 0; y < S; y++) {
        for (let x = 0; x < S; x++) {
          const r = hash2d(x, y, variant * 23 + 71);
          const col =
            r < 0.42 ? palette[0] : r < 0.72 ? palette[1] : r < 0.88 ? palette[2] : r < 0.95 ? palette[3] : palette[4];
          px(ctx, x, y, 1, 1, col);
        }
      }
      if (variant === 0 || variant === 3) {
        // Tropical fern frond
        px(ctx, 5, 10, 6, 2, '#134d25');
        px(ctx, 6, 9, 5, 2, '#4ad167');
        px(ctx, 8, 8, 3, 1, '#82eb8c');
      }
      if (variant === 2) {
        drawCrossFlower(ctx, 14, 7, '#ff5c8d', '#fde047');
      }
    } else if (id === 'snow') {
      // Soft crisp winter snowfield with pale ice-blue shadows
      const palette = ['#eef6fd', '#e0eef9', '#ffffff', '#cbe1f5', '#d5e7f7'];
      for (let y = 0; y < S; y++) {
        for (let x = 0; x < S; x++) {
          const r = hash2d(x, y, variant * 17 + 89);
          const col =
            r < 0.45 ? palette[0] : r < 0.74 ? palette[1] : r < 0.9 ? palette[2] : r < 0.96 ? palette[3] : palette[4];
          px(ctx, x, y, 1, 1, col);
        }
      }
      if (variant % 2 === 0) {
        px(ctx, 5, 6, 4, 1, '#bdd6ee');
        px(ctx, 12, 14, 4, 1, '#ffffff');
      }
    } else if (id === 'ice') {
      // Shimmering glacial ice sheet with diagonal specular streaks
      px(ctx, 0, 0, S, S, '#7ccbf7');
      for (let y = 0; y < S; y++) {
        for (let x = 0; x < S; x++) {
          const r = hash2d(x, y, variant * 11 + 53);
          if (r > 0.78) px(ctx, x, y, 1, 1, '#9be0ff');
          else if (r < 0.18) px(ctx, x, y, 1, 1, '#5bb5eb');
        }
      }
      // Crisp diagonal sheen
      for (let i = 0; i < 6; i++) {
        px(ctx, 3 + i, 8 - i, 2, 1, '#e0f7ff');
        px(ctx, 11 + i, 17 - i, 2, 1, '#c8efff');
      }
    } else if (id === 'volcanic') {
      // Dark obsidian/basalt volcanic ground with faint glowing ember veins
      const palette = ['#46383b', '#3a2d30', '#544448', '#2d2225', '#634f52'];
      for (let y = 0; y < S; y++) {
        for (let x = 0; x < S; x++) {
          const r = hash2d(x, y, variant * 37 + 19);
          const col =
            r < 0.45 ? palette[0] : r < 0.74 ? palette[1] : r < 0.9 ? palette[2] : r < 0.96 ? palette[3] : palette[4];
          px(ctx, x, y, 1, 1, col);
        }
      }
      if (variant === 0 || variant === 3) {
        px(ctx, 6, 9, 4, 1, '#ea580c');
        px(ctx, 7, 10, 3, 1, '#f97316');
        px(ctx, 8, 9, 1, 1, '#fde047');
      } else if (variant === 5) {
        px(ctx, 13, 6, 3, 1, '#dc2626');
        px(ctx, 14, 6, 1, 1, '#fb923c');
      }
    } else if (id === 'moss_stone') {
      px(ctx, 0, 0, S, S, '#4a5568');
      px(ctx, 1, 1, 8, 8, '#718096');
      px(ctx, 10, 1, 9, 8, '#64748b');
      px(ctx, 1, 10, 9, 9, '#6b7280');
      px(ctx, 11, 10, 8, 9, '#788496');
      px(ctx, 2, 7, 5, 3, '#38a169');
      px(ctx, 12, 2, 5, 3, '#48bb78');
      px(ctx, 9, 14, 4, 3, '#2f855a');
    } else if (id === 'sakura_grass') {
      const palette = ['#64c454', '#57b547', '#71d160', '#4ca63d'];
      for (let y = 0; y < S; y++) {
        for (let x = 0; x < S; x++) {
          const r = hash2d(x, y, variant * 13 + 97);
          px(ctx, x, y, 1, 1, palette[r < 0.45 ? 0 : r < 0.75 ? 1 : r < 0.92 ? 2 : 3]);
        }
      }
      px(ctx, 4, 5, 2, 2, '#f9a8d4');
      px(ctx, 13, 12, 2, 2, '#fbcfe8');
      if (variant % 2 === 0) px(ctx, 11, 4, 2, 1, '#f472b6');
      else px(ctx, 6, 14, 2, 1, '#fbcfe8');
    } else if (id === 'cobble_warm') {
      px(ctx, 0, 0, S, S, '#785732');
      const stones = [
        { x: 1, y: 1, w: 8, h: 8, c: '#d1a86e', hi: '#e6c38d' },
        { x: 10, y: 1, w: 9, h: 8, c: '#c4985e', hi: '#dbb47b' },
        { x: 1, y: 10, w: 10, h: 9, c: '#c99e63', hi: '#e0ba82' },
        { x: 12, y: 10, w: 7, h: 9, c: '#d6ae76', hi: '#ebd0a0' },
      ];
      for (const st of stones) {
        px(ctx, st.x, st.y, st.w, st.h, st.c);
        px(ctx, st.x, st.y, st.w, 2, st.hi);
      }
    } else if (id === 'white_marble') {
      px(ctx, 0, 0, S, S, '#d6cfc2');
      px(ctx, 1, 1, 18, 18, '#f5f2eb');
      px(ctx, 2, 2, 16, 2, '#ffffff');
      px(ctx, 4, 7, 5, 1, '#e2ddd1');
      px(ctx, 11, 13, 5, 1, '#e2ddd1');
      px(ctx, 17, 17, 2, 2, '#e6c36e');
    } else if (id === 'clover_meadow') {
      px(ctx, 0, 0, S, S, '#2da64f');
      for (let y = 0; y < S; y += 5) {
        for (let x = (y % 10 === 0 ? 1 : 3); x < S; x += 6) {
          px(ctx, x, y + 1, 3, 2, '#4ade80');
          px(ctx, x + 1, y, 1, 4, '#22c55e');
        }
      }
      if (variant === 0) px(ctx, 9, 9, 2, 2, '#fef08a');
    } else if (id === 'golden_wheat_floor') {
      px(ctx, 0, 0, S, S, '#d9ad45');
      for (let y = 0; y < S; y += 3) {
        for (let x = 0; x < S; x += 4) {
          const r = hash2d(x, y, variant * 17 + 31);
          px(ctx, x, y, 3, 1, r > 0.5 ? '#f0ca65' : '#b88a28');
        }
      }
    }
  });

  tileCache.set(key, c);
  return c;
}

// --- AUTO-CONNECTING FENCE TILES (20x20 crisp outlined pixel art!) ---

export function getFenceTileSprite(
  id: FenceId,
  connN: boolean,
  connS: boolean,
  connE: boolean,
  connW: boolean
): HTMLCanvasElement {
  const mask = (connN ? 1 : 0) | (connS ? 2 : 0) | (connE ? 4 : 0) | (connW ? 8 : 0);
  const key = `fen2_${id}_${mask}`;
  const hit = tileCache.get(key);
  if (hit) return hit;

  const c = makeCanvas(20, 20, (ctx) => {
    const palettes: Record<FenceId, { out: string; dark: string; main: string; light: string; cap: string }> = {
      wood_fence: { out: '#381e0c', dark: '#73421e', main: '#ab6835', light: '#d18f54', cap: '#e6ac70' },
      white_fence: { out: '#2d3748', dark: '#94a3b8', main: '#e2e8f0', light: '#ffffff', cap: '#ffffff' },
      hedge_fence: { out: '#10361b', dark: '#1c5e2c', main: '#329644', light: '#56c45c', cap: '#80e075' },
      stone_wall: { out: '#252c3b', dark: '#545f73', main: '#828da3', light: '#aeb9cc', cap: '#cdd6e6' },
      wood_gate: { out: '#381e0c', dark: '#7c471e', main: '#bd763a', light: '#e3a262', cap: '#ffd026' },
      bamboo_fence: { out: '#1f3b14', dark: '#4d7c0f', main: '#65a30d', light: '#a3e635', cap: '#d9f99d' },
      iron_fence: { out: '#0f172a', dark: '#1e293b', main: '#334155', light: '#64748b', cap: '#fbbf24' },
      sakura_hedge: { out: '#501936', dark: '#be185d', main: '#f472b6', light: '#f9a8d4', cap: '#fce7f3' },
      pastel_pink_fence: { out: '#5e213d', dark: '#d6749c', main: '#f6a8c6', light: '#ffd4e6', cap: '#fff0f6' },
      sky_blue_fence: { out: '#1a3859', dark: '#4c8cc4', main: '#82c4f8', light: '#bce1ff', cap: '#e6f5ff' },
      mint_fence: { out: '#144533', dark: '#3ba67e', main: '#6ee7b7', light: '#a7f3d0', cap: '#dcfce7' },
      lavender_fence: { out: '#36215c', dark: '#8868c9', main: '#b99cf5', light: '#ddd0ff', cap: '#f3edff' },
      sunshine_fence: { out: '#593d08', dark: '#d49d1a', main: '#fbd34d', light: '#fef08a', cap: '#fefce8' },
      coral_fence: { out: '#592018', dark: '#d9604c', main: '#fb8c78', light: '#ffc0b3', cap: '#ffe4de' },
      red_barn_fence: { out: '#421010', dark: '#991b1b', main: '#dc2626', light: '#f87171', cap: '#fee2e2' },
      gold_royal_fence: { out: '#3b2406', dark: '#a16207', main: '#eab308', light: '#fde047', cap: '#ffffff' },
      teal_fence: { out: '#103b3e', dark: '#0f766e', main: '#2dd4bf', light: '#99f6e4', cap: '#ccfbf1' },
      walnut_fence: { out: '#1f1008', dark: '#452411', main: '#6b3a1d', light: '#8c5330', cap: '#b87d56' },
    };
    const p = palettes[id];

    // Subtle ground drop shadow
    px(ctx, 3, 16, 14, 3, 'rgba(10, 18, 28, 0.25)');

    if (id === 'hedge_fence' || id === 'sakura_hedge') {
      px(ctx, 2, 3, 16, 14, p.out);
      px(ctx, 3, 4, 14, 12, p.dark);
      px(ctx, 3, 4, 14, 9, p.main);
      px(ctx, 4, 4, 12, 5, p.light);
      px(ctx, 6, 5, 4, 2, p.cap);
      if (connW) {
        px(ctx, 0, 3, 4, 14, p.out);
        px(ctx, 0, 4, 4, 12, p.main);
        px(ctx, 0, 4, 4, 5, p.light);
      }
      if (connE) {
        px(ctx, 16, 3, 4, 14, p.out);
        px(ctx, 16, 4, 4, 12, p.main);
        px(ctx, 16, 4, 4, 5, p.light);
      }
      if (connN) {
        px(ctx, 2, 0, 16, 5, p.out);
        px(ctx, 3, 0, 14, 5, p.light);
      }
      if (connS) {
        px(ctx, 2, 15, 16, 5, p.out);
        px(ctx, 3, 15, 14, 5, p.dark);
      }
      px(ctx, 5, 10, 2, 2, id === 'sakura_hedge' ? '#ffffff' : '#ef4444');
      px(ctx, 13, 8, 2, 2, id === 'sakura_hedge' ? '#fde047' : '#ef4444');
      return;
    }

    if (id === 'stone_wall') {
      px(ctx, 2, 4, 16, 13, p.out);
      px(ctx, 3, 5, 14, 11, p.dark);
      px(ctx, 3, 5, 14, 8, p.main);
      px(ctx, 3, 5, 14, 3, p.light);
      if (connW) {
        px(ctx, 0, 4, 4, 13, p.out);
        px(ctx, 0, 5, 4, 11, p.main);
        px(ctx, 0, 5, 4, 3, p.light);
      }
      if (connE) {
        px(ctx, 16, 4, 4, 13, p.out);
        px(ctx, 16, 5, 4, 11, p.main);
        px(ctx, 16, 5, 4, 3, p.light);
      }
      if (connN) {
        px(ctx, 2, 0, 16, 6, p.out);
        px(ctx, 3, 0, 14, 6, p.main);
      }
      if (connS) {
        px(ctx, 2, 15, 16, 5, p.out);
        px(ctx, 3, 15, 14, 5, p.dark);
      }
      px(ctx, 9, 9, 1, 7, p.out);
      px(ctx, 3, 10, 14, 1, p.out);
      return;
    }

    // Rails
    if (connW) {
      px(ctx, 0, 6, 8, 4, p.out);
      px(ctx, 0, 7, 8, 2, p.light);
      px(ctx, 0, 12, 8, 4, p.out);
      px(ctx, 0, 13, 8, 2, p.main);
    }
    if (connE) {
      px(ctx, 12, 6, 8, 4, p.out);
      px(ctx, 12, 7, 8, 2, p.light);
      px(ctx, 12, 12, 8, 4, p.out);
      px(ctx, 12, 13, 8, 2, p.main);
    }
    if (connN) {
      px(ctx, 6, 0, 8, 7, p.out);
      px(ctx, 7, 0, 6, 7, p.main);
      px(ctx, 7, 0, 2, 7, p.light);
    }
    if (connS) {
      px(ctx, 6, 13, 8, 7, p.out);
      px(ctx, 7, 13, 6, 7, p.main);
      px(ctx, 7, 13, 2, 7, p.light);
    }

    if (id === 'wood_gate') {
      px(ctx, 1, 4, 18, 13, p.out);
      px(ctx, 2, 5, 7, 11, p.main);
      px(ctx, 11, 5, 7, 11, p.main);
      px(ctx, 2, 5, 7, 3, p.light);
      px(ctx, 11, 5, 7, 3, p.light);
      px(ctx, 9, 5, 2, 11, p.out);
      px(ctx, 8, 9, 4, 3, p.cap);
      return;
    }

    // Center post with beveled cap
    px(ctx, 6, 2, 8, 15, p.out);
    px(ctx, 7, 3, 6, 13, p.main);
    px(ctx, 7, 3, 2, 12, p.light);
    px(ctx, 11, 3, 2, 13, p.dark);
    px(ctx, 7, 3, 6, 2, p.cap);
  });

  tileCache.set(key, c);
  return c;
}

// --- HIGH-CRAFT PIXEL PROPS (Boulders, Berry Trees, Autumn Trees, Snow Pines, Barrels, Crates, Houses, Plushies) ---

export function getPropSprite(propId: string, timeBucket = 0): HTMLCanvasElement {
  const animated =
    propId === 'campfire' ||
    propId === 'fountain' ||
    propId === 'volcanic_vent' ||
    propId === 'house_windmill' ||
    propId === 'ancestral_tree' ||
    propId === 'hot_spring' ||
    propId === 'battle_arena';
  const key = `prop2_${propId}_${animated ? timeBucket : 0}`;
  const hit = tileCache.get(key);
  if (hit) return hit;

  // Tienda Valserena (48x48 pixel-art general store with striped awning, display window & golden coin crest)
  if (propId === 'general_store') {
    const c = makeCanvas(48, 48, (ctx) => {
      // Ground drop shadow
      px(ctx, 3, 42, 42, 5, 'rgba(10, 18, 30, 0.34)');
      // Main timber-framed cream walls
      px(ctx, 4, 20, 40, 24, '#2d1a0d');
      px(ctx, 5, 21, 38, 22, '#f9edd6');
      px(ctx, 5, 21, 38, 3, '#dec398');
      px(ctx, 5, 40, 38, 3, '#7c4d28');
      // Corner timber beams
      px(ctx, 5, 21, 3, 22, '#8b4e24');
      px(ctx, 40, 21, 3, 22, '#8b4e24');
      px(ctx, 6, 21, 1, 21, '#ba733b');
      px(ctx, 41, 21, 1, 21, '#ba733b');

      // Deep emerald & teal pitched roof
      for (let row = 0; row < 14; row++) {
        const inset = Math.max(0, 12 - row);
        const rx = 2 + inset;
        const rw = 44 - inset * 2;
        const col =
          row === 0 || row === 13
            ? '#0c3631'
            : row % 3 === 1
            ? '#34d399'
            : row % 3 === 0
            ? '#0f766e'
            : '#10b981';
        px(ctx, rx, 7 + row, rw, 1, col);
        px(ctx, rx, 7 + row, 2, 1, '#0c3631');
        px(ctx, rx + rw - 2, 7 + row, 2, 1, '#0c3631');
      }
      px(ctx, 13, 6, 22, 2, '#0c3631');
      px(ctx, 14, 7, 20, 1, '#6ee7b7');

      // Golden coin & Poké Ball emblem sign on roof
      px(ctx, 18, 9, 12, 10, '#3b1c08');
      px(ctx, 19, 10, 10, 8, '#f59e0b');
      px(ctx, 20, 11, 8, 6, '#fde047');
      px(ctx, 22, 12, 4, 4, '#ef4444');
      px(ctx, 22, 14, 4, 2, '#ffffff');
      px(ctx, 22, 14, 4, 1, '#1e293b');
      px(ctx, 23, 13, 2, 2, '#ffffff');

      // Classic red & cream striped market awning across front
      px(ctx, 4, 21, 40, 6, '#3b150c');
      for (let i = 0; i < 9; i++) {
        const ax = 5 + i * 4;
        const aw = i === 8 ? 6 : 4;
        const isRed = i % 2 === 0;
        px(ctx, ax, 22, aw, 4, isRed ? '#e11d48' : '#fffbeb');
        px(ctx, ax, 25, aw, 2, isRed ? '#9f1239' : '#e7d5b2');
      }

      // Left shop door
      px(ctx, 9, 29, 10, 14, '#2d1a0d');
      px(ctx, 10, 30, 8, 13, '#9a5426');
      px(ctx, 11, 31, 6, 5, '#7dd3fc');
      px(ctx, 11, 31, 2, 2, '#e0f2fe');
      px(ctx, 16, 37, 2, 2, '#fbbf24');

      // Right wide display window showing Poké Ball & glowing potion
      px(ctx, 22, 29, 16, 10, '#2d1a0d');
      px(ctx, 23, 30, 14, 8, '#1e3a5f');
      px(ctx, 23, 30, 14, 2, '#38bdf8');
      px(ctx, 24, 31, 3, 1, '#e0f2fe');
      // Mini Poké Ball on shelf
      px(ctx, 25, 33, 4, 4, '#0f172a');
      px(ctx, 25, 33, 4, 2, '#ef4444');
      px(ctx, 25, 35, 4, 2, '#ffffff');
      // Mini Potion on shelf
      px(ctx, 32, 32, 3, 5, '#a855f7');
      px(ctx, 33, 31, 1, 1, '#e2e8f0');
      px(ctx, 32, 33, 1, 2, '#f5d0fe');
      // Wooden window counter & crate
      px(ctx, 21, 39, 18, 2, '#78350f');
      px(ctx, 22, 39, 16, 1, '#d97706');
      // Outdoor berry basket beside door
      px(ctx, 2, 37, 6, 6, '#451a03');
      px(ctx, 3, 38, 4, 4, '#b45309');
      px(ctx, 3, 36, 2, 2, '#ef4444');
      px(ctx, 5, 36, 2, 2, '#3b82f6');
    });
    tileCache.set(key, c);
    return c;
  }

  // Campo de Batalla (72x48 pixel-art 3x2 stadium arena with red/blue battlefield & flickering torches!)
  if (propId === 'battle_arena') {
    const c = makeCanvas(72, 48, (ctx) => {
      const flicker = timeBucket % 2 === 0;
      // Ground shadow
      px(ctx, 3, 42, 66, 5, 'rgba(10, 15, 28, 0.38)');
      // Stone outer colosseum perimeter
      px(ctx, 3, 8, 66, 36, '#1e293b');
      px(ctx, 4, 9, 64, 34, '#64748b');
      px(ctx, 5, 10, 62, 3, '#cbd5e1');
      px(ctx, 5, 40, 62, 3, '#334155');
      // Stone brickwork texture on outer rim
      for (let x = 8; x < 64; x += 8) {
        px(ctx, x, 10, 1, 3, '#475569');
        px(ctx, x + 4, 40, 1, 3, '#1e293b');
      }

      // Arena battlefield floor (sandy gold with red left & blue right zones)
      px(ctx, 8, 14, 56, 25, '#334155');
      px(ctx, 9, 15, 54, 23, '#e7d2a4');
      // Red corner & Blue corner halves
      px(ctx, 9, 15, 25, 23, '#f3d2c6');
      px(ctx, 38, 15, 25, 23, '#cbe3f8');
      px(ctx, 9, 15, 54, 2, '#c8b083');
      // Crisp white arena boundary lines
      px(ctx, 11, 17, 50, 1, '#ffffff');
      px(ctx, 11, 35, 50, 1, '#ffffff');
      px(ctx, 11, 17, 1, 19, '#ffffff');
      px(ctx, 60, 17, 1, 19, '#ffffff');
      // Center vertical line
      px(ctx, 35, 17, 2, 19, '#ffffff');
      // Center Poké Ball emblem ring
      px(ctx, 30, 21, 12, 11, '#ffffff');
      px(ctx, 31, 22, 10, 4, '#ef4444');
      px(ctx, 31, 27, 10, 4, '#3b82f6');
      px(ctx, 30, 26, 12, 1, '#1e293b');
      px(ctx, 34, 24, 4, 5, '#1e293b');
      px(ctx, 35, 25, 2, 3, '#ffffff');

      // Left & Right Trainer Combat Boxes
      px(ctx, 14, 23, 8, 7, '#ef4444');
      px(ctx, 15, 24, 6, 5, '#fca5a5');
      px(ctx, 50, 23, 8, 7, '#2563eb');
      px(ctx, 51, 24, 6, 5, '#93c5fd');

      // Top Archway Banner with Crossed Swords Crest
      px(ctx, 25, 2, 22, 11, '#1e293b');
      px(ctx, 26, 3, 20, 9, '#991b1b');
      px(ctx, 27, 4, 18, 7, '#dc2626');
      px(ctx, 27, 4, 18, 2, '#f87171');
      // Golden crossed swords icon in banner
      px(ctx, 32, 5, 2, 2, '#fde047');
      px(ctx, 38, 5, 2, 2, '#fde047');
      px(ctx, 34, 7, 4, 2, '#facc15');
      px(ctx, 32, 9, 2, 2, '#f59e0b');
      px(ctx, 38, 9, 2, 2, '#f59e0b');

      // Entrance steps at bottom center
      px(ctx, 29, 39, 14, 6, '#1e293b');
      px(ctx, 30, 40, 12, 2, '#cbd5e1');
      px(ctx, 30, 42, 12, 2, '#94a3b8');

      // Four Corner Stone Braziers with Animated Flickering Torches!
      const torches = [
        [6, 10],
        [62, 10],
        [6, 38],
        [62, 38],
      ];
      for (const [tx, ty] of torches) {
        px(ctx, tx - 1, ty, 6, 5, '#1e293b');
        px(ctx, tx, ty + 1, 4, 3, '#475569');
        px(ctx, tx, ty - 2, 4, 3, '#f97316');
        px(ctx, tx + (flicker ? 1 : 0), ty - 4, 3, 3, '#facc15');
        px(ctx, tx + 1, ty - (flicker ? 5 : 4), 2, 2, '#fef08a');
      }
    });
    tileCache.set(key, c);
    return c;
  }

  // Houses, Player House, Workshop & La Guardería (48x48 crisp shaded pixel cottages)
  if (
    propId.startsWith('house_') ||
    propId === 'daycare_house' ||
    propId === 'player_house' ||
    propId === 'workshop_house'
  ) {
    const c = makeCanvas(48, 48, (ctx) => {
      const roofStyles: Record<
        string,
        { out: string; dark: string; main: string; light: string; wall?: string; wallSh?: string }
      > = {
        player_house: { out: '#3b150c', dark: '#a82c24', main: '#dc3d2d', light: '#ff7a59', wall: '#faebd0', wallSh: '#dec59c' },
        workshop_house: { out: '#422006', dark: '#b45309', main: '#f59e0b', light: '#fde047', wall: '#f5e1be', wallSh: '#d4b483' },
        house_red: { out: '#4a0d16', dark: '#a61c28', main: '#e53935', light: '#ff7066' },
        house_cottage: { out: '#52340b', dark: '#b58428', main: '#deb34b', light: '#fae082', wall: '#f7ebd2', wallSh: '#decba4' },
        house_barn: { out: '#4a0d12', dark: '#8f1d22', main: '#c92a2a', light: '#ff6b6b', wall: '#b82525', wallSh: '#8a1919' },
        house_windmill: { out: '#2e1c0e', dark: '#6b4226', main: '#9c6239', light: '#cc8c5a', wall: '#efe6d5', wallSh: '#d1c2a9' },
        house_greenhouse: { out: '#103b30', dark: '#2c8a7a', main: '#7be3d0', light: '#d7fff7', wall: '#c7f5ed', wallSh: '#8fd4c8' },
        house_pagoda: { out: '#381210', dark: '#8f241c', main: '#c93a2b', light: '#f2725b', wall: '#f7ead6', wallSh: '#dbc5a7' },
        house_blue: { out: '#10214a', dark: '#1c4da8', main: '#3278e8', light: '#73b0ff' },
        house_green: { out: '#0e361b', dark: '#1b7a37', main: '#32b852', light: '#6ce67e' },
        house_yellow: { out: '#4f2c07', dark: '#b8760b', main: '#f2b818', light: '#ffe266' },
        house_purple: { out: '#2d104a', dark: '#6d28d9', main: '#9333ea', light: '#c084fc', wall: '#ece3f7', wallSh: '#d4c3e8' },
        house_pink: { out: '#5e143a', dark: '#c93878', main: '#f472b6', light: '#fbcfe8', wall: '#fff0f5', wallSh: '#edd4de' },
        house_snow: { out: '#1e3a5f', dark: '#6488b0', main: '#dceeff', light: '#ffffff', wall: '#d7c3a8', wallSh: '#b89f82' },
        house_cabin: { out: '#2e160a', dark: '#6e3b1c', main: '#9c5a2b', light: '#c98047', wall: '#b87b48', wallSh: '#945c30' },
        house_stone: { out: '#1e2430', dark: '#475266', main: '#717f96', light: '#a2b0c7', wall: '#c7cfd9', wallSh: '#9faab8' },
        daycare_house: { out: '#4c1138', dark: '#a8226b', main: '#ec4899', light: '#ff92cb' },
      };
      const r = roofStyles[propId] || roofStyles.house_red;

      // Ground drop shadow
      px(ctx, 3, 42, 42, 5, 'rgba(10, 18, 30, 0.34)');
      // Outer cabin walls
      px(ctx, 5, 22, 38, 22, '#2d1a0d');
      px(ctx, 6, 23, 36, 20, r.wall || '#f2dcb3');
      px(ctx, 6, 23, 36, 4, r.wallSh || '#d9ba86');
      px(ctx, 6, 40, 36, 3, '#8f5d34');
      // Corner timber beams
      px(ctx, 6, 23, 3, 20, propId === 'house_barn' ? '#f8fafc' : '#8f552b');
      px(ctx, 39, 23, 3, 20, propId === 'house_barn' ? '#f8fafc' : '#8f552b');
      px(ctx, 7, 23, 1, 19, propId === 'house_barn' ? '#ffffff' : '#b87744');
      px(ctx, 40, 23, 1, 19, propId === 'house_barn' ? '#ffffff' : '#b87744');

      // Stone chimney
      if (propId !== 'house_greenhouse' && propId !== 'house_windmill') {
        px(ctx, 33, 5, 7, 13, '#252e3d');
        px(ctx, 34, 6, 5, 11, '#8c97ab');
        px(ctx, 34, 6, 2, 10, '#b8c3d6');
        px(ctx, 32, 4, 9, 2, '#252e3d');
        px(ctx, 33, 4, 7, 1, '#cdd7e8');
      }

      // Pitched scalloped roof with bright highlights
      for (let row = 0; row < 16; row++) {
        const inset = Math.max(0, 14 - row);
        const rx = 2 + inset;
        const rw = 44 - inset * 2;
        const col =
          row === 0 || row === 15
            ? r.out
            : row % 3 === 1
            ? r.light
            : row % 3 === 0
            ? r.dark
            : r.main;
        px(ctx, rx, 8 + row, rw, 1, col);
        px(ctx, rx, 8 + row, 2, 1, r.out);
        px(ctx, rx + rw - 2, 8 + row, 2, 1, r.out);
      }
      px(ctx, 15, 7, 18, 2, r.out);
      px(ctx, 16, 8, 16, 1, r.light);

      // Doorway with warm wood paneling
      px(ctx, 19, 29, 10, 14, '#2d1a0d');
      px(ctx, 20, 30, 8, 13, propId === 'player_house' ? '#b8682d' : '#9e5c2b');
      px(ctx, 21, 31, 6, 5, propId === 'player_house' ? '#e39652' : '#c47d43');
      px(ctx, 26, 36, 2, 2, '#ffd026');

      // Barn X cross trim on doors
      if (propId === 'house_barn') {
        px(ctx, 20, 30, 8, 1, '#ffffff');
        px(ctx, 20, 42, 8, 1, '#ffffff');
        px(ctx, 21, 32, 2, 2, '#ffffff');
        px(ctx, 25, 32, 2, 2, '#ffffff');
        px(ctx, 23, 35, 2, 2, '#ffffff');
        px(ctx, 21, 38, 2, 2, '#ffffff');
        px(ctx, 25, 38, 2, 2, '#ffffff');
      }

      // Warm lit windows + flower boxes
      const drawWin = (wx: number) => {
        px(ctx, wx, 28, 7, 7, '#2d1a0d');
        px(ctx, wx + 1, 29, 5, 5, propId === 'house_greenhouse' ? '#bbf7d0' : '#ffe873');
        px(ctx, wx + 1, 29, 2, 2, '#ffffff');
        px(ctx, wx + 3, 29, 1, 5, '#784620');
        px(ctx, wx + 1, 31, 5, 1, '#784620');
        px(ctx, wx, 35, 7, 2, '#6e3716');
        px(ctx, wx + 1, 34, 2, 1, '#3ec456');
        px(ctx, wx + 4, 34, 2, 1, '#ff688c');
      };
      drawWin(10);
      drawWin(31);

      // Animated Windmill sails!
      if (propId === 'house_windmill') {
        const diag = timeBucket % 2 === 0;
        px(ctx, 21, 13, 6, 6, '#3b1d0b');
        px(ctx, 22, 14, 4, 4, '#ffd026');
        if (diag) {
          px(ctx, 10, 4, 12, 3, '#fff7e6');
          px(ctx, 26, 21, 12, 3, '#fff7e6');
          px(ctx, 26, 4, 12, 3, '#e8d2a8');
          px(ctx, 10, 21, 12, 3, '#e8d2a8');
        } else {
          px(ctx, 22, 2, 4, 11, '#fff7e6');
          px(ctx, 22, 19, 4, 11, '#e8d2a8');
          px(ctx, 9, 14, 12, 4, '#fff7e6');
          px(ctx, 27, 14, 12, 4, '#e8d2a8');
        }
      }

      // Workshop Bakery/Craft wheat badge on roof
      if (propId === 'workshop_house') {
        px(ctx, 19, 11, 10, 10, '#422006');
        px(ctx, 20, 12, 8, 8, '#fef3c7');
        px(ctx, 22, 13, 4, 6, '#d97706');
        px(ctx, 23, 14, 2, 4, '#fde047');
      }

      // Player House welcome mat & golden roof heart/home crest
      if (propId === 'player_house') {
        px(ctx, 18, 43, 12, 3, '#4f2810');
        px(ctx, 19, 43, 10, 2, '#ffd026');
        px(ctx, 20, 12, 8, 8, '#3b150c');
        px(ctx, 21, 13, 6, 6, '#ffd026');
        px(ctx, 23, 14, 2, 4, '#fff7cc');
        px(ctx, 22, 15, 4, 2, '#fff7cc');
      }

      // Guardería Egg Badge on roof
      if (propId === 'daycare_house') {
        px(ctx, 19, 12, 10, 11, '#2d1a0d');
        px(ctx, 20, 13, 8, 9, '#fffbeb');
        px(ctx, 21, 14, 2, 2, '#22c55e');
        px(ctx, 25, 17, 2, 2, '#38bdf8');
        px(ctx, 22, 19, 2, 2, '#f59e0b');
        px(ctx, 22, 12, 4, 1, '#fffbeb');
      }
    });
    tileCache.set(key, c);
    return c;
  }

  // Tall Volumetric Pixel Trees (28x34 — straight from Reference Images 3, 4, 5, 6!)
  if (propId.startsWith('tree_')) {
    const c = makeCanvas(28, 34, (ctx) => {
      // Cast shadow on ground
      px(ctx, 5, 29, 18, 4, 'rgba(12, 20, 28, 0.30)');

      if (propId === 'tree_pine') {
        // Frosted Snowy Pine Tree (Reference Images 3 & 5!)
        px(ctx, 11, 25, 6, 7, '#331c0d');
        px(ctx, 12, 25, 4, 6, '#7a4924');
        px(ctx, 12, 25, 2, 6, '#a36636');
        const tiers = [
          { y: 18, w: 22 },
          { y: 12, w: 18 },
          { y: 6, w: 14 },
          { y: 2, w: 8 },
        ];
        for (const t of tiers) {
          const x = Math.floor((28 - t.w) / 2);
          px(ctx, x, t.y, t.w, 8, '#0c2b22');
          px(ctx, x + 1, t.y + 1, t.w - 2, 6, '#17543f');
          px(ctx, x + 2, t.y + 1, t.w - 4, 4, '#247858');
          // Crisp snow cap draped over each branch tier!
          px(ctx, x + 2, t.y + 1, t.w - 4, 2, '#f0f7ff');
          px(ctx, x + 3, t.y + 3, t.w - 7, 1, '#c6ddf5');
        }
        px(ctx, 13, 0, 2, 3, '#f0f7ff');
        return;
      }

      if (propId === 'tree_palm') {
        px(ctx, 12, 12, 5, 19, '#3d2210');
        px(ctx, 13, 13, 3, 17, '#c4864b');
        for (let y = 15; y < 29; y += 3) {
          px(ctx, 12, y, 5, 1, '#7a4924');
        }
        // Sweeping layered palm fronds
        px(ctx, 2, 8, 11, 5, '#124f24');
        px(ctx, 3, 7, 10, 4, '#36b04d');
        px(ctx, 5, 7, 6, 2, '#7ce66e');
        px(ctx, 15, 8, 11, 5, '#124f24');
        px(ctx, 15, 7, 10, 4, '#36b04d');
        px(ctx, 17, 7, 6, 2, '#7ce66e');
        px(ctx, 6, 2, 16, 6, '#16632c');
        px(ctx, 7, 3, 14, 4, '#44c758');
        px(ctx, 9, 3, 9, 2, '#8ef07a');
        px(ctx, 10, 11, 3, 3, '#5c2d0e');
        px(ctx, 15, 11, 3, 3, '#5c2d0e');
        return;
      }

      if (propId === 'tree_bamboo') {
        for (const sx of [7, 13, 19]) {
          px(ctx, sx, 4, 4, 27, '#113b1c');
          px(ctx, sx + 1, 5, 2, 25, '#3cb552');
          for (let y = 9; y < 29; y += 5) px(ctx, sx, y, 4, 1, '#7ce66e');
        }
        px(ctx, 3, 6, 8, 4, '#24853b');
        px(ctx, 17, 9, 8, 4, '#4ed160');
        px(ctx, 9, 2, 10, 4, '#6be070');
        return;
      }

      if (propId === 'tree_cypress') {
        px(ctx, 12, 25, 4, 7, '#361d0d');
        px(ctx, 13, 25, 2, 6, '#7a4924');
        px(ctx, 8, 14, 12, 13, '#0d301d');
        px(ctx, 9, 15, 10, 11, '#1b5e36');
        px(ctx, 10, 6, 8, 12, '#0d301d');
        px(ctx, 11, 7, 6, 10, '#277d47');
        px(ctx, 12, 2, 4, 6, '#3ea35f');
        return;
      }

      const palMap: Record<string, { out: string; deep: string; mid: string; bright: string; berry: string; trunk?: string }> = {
        tree_oak: { out: '#10361a', deep: '#1e6e2e', mid: '#36a646', bright: '#6cd65c', berry: '#f03e3e' },
        tree_apple: { out: '#10361a', deep: '#1f702e', mid: '#3eb049', bright: '#7ee068', berry: '#ff2e2e' },
        tree_birch: { out: '#5c3c09', deep: '#ba7e14', mid: '#eab308', bright: '#fef08a', berry: '#fde047', trunk: '#e2e8f0' },
        tree_willow: { out: '#0e3b2e', deep: '#1c785c', mid: '#3bb58e', bright: '#86efac', berry: '#bbf7d0' },
        tree_jungle: { out: '#0a2917', deep: '#125932', mid: '#1e8a4a', bright: '#4cd97b', berry: '#ffd026' },
        tree_autumn: { out: '#4a170a', deep: '#a33210', mid: '#de621b', bright: '#f7a034', berry: '#ff4d4d' },
        tree_sakura: { out: '#5e143a', deep: '#bf266e', mid: '#f065a8', bright: '#ffb8dc', berry: '#fff0f6' },
      };
      const pal = palMap[propId] || palMap.tree_oak;

      // Sturdy dark-outlined shaded trunk
      px(ctx, 10, 22, 8, 10, '#361d0d');
      px(ctx, 11, 22, 6, 9, pal.trunk || '#8c5328');
      px(ctx, 12, 23, 2, 7, pal.trunk ? '#ffffff' : '#ba7843');
      if (pal.trunk) {
        px(ctx, 12, 25, 3, 1, '#475569');
        px(ctx, 14, 28, 2, 1, '#475569');
      }

      // Double-tiered sculpted pixel canopy
      px(ctx, 3, 10, 22, 14, pal.out);
      px(ctx, 4, 11, 20, 12, pal.deep);
      px(ctx, 4, 11, 20, 9, pal.mid);
      px(ctx, 6, 12, 14, 5, pal.bright);
      px(ctx, 6, 2, 16, 12, pal.out);
      px(ctx, 7, 3, 14, 10, pal.mid);
      px(ctx, 8, 4, 11, 6, pal.bright);
      if (propId === 'tree_willow') {
        px(ctx, 4, 20, 3, 8, pal.mid);
        px(ctx, 21, 20, 3, 8, pal.mid);
        px(ctx, 8, 22, 2, 6, pal.bright);
      }
      px(ctx, 9, 5, 4, 2, '#ffffff44');
      px(ctx, 8, 15, 2, 2, pal.berry);
      px(ctx, 17, 13, 2, 2, pal.berry);
      px(ctx, 13, 8, 2, 2, pal.berry);
      if (propId === 'tree_apple') {
        px(ctx, 15, 17, 3, 3, '#ef4444');
        px(ctx, 7, 12, 3, 3, '#ef4444');
      }
    });
    tileCache.set(key, c);
    return c;
  }

  // Large 2x2 Fountain
  if (propId === 'fountain') {
    const c = makeCanvas(36, 36, (ctx) => {
      px(ctx, 3, 27, 30, 7, 'rgba(10,18,30,0.30)');
      px(ctx, 3, 13, 30, 17, '#273042');
      px(ctx, 4, 14, 28, 15, '#8c97ab');
      px(ctx, 5, 14, 26, 3, '#b8c3d6');
      px(ctx, 6, 17, 24, 10, '#3682db');
      px(ctx, 7, 18, 22, 8, '#5aa4f5');
      // Center stone pillar
      px(ctx, 14, 7, 8, 14, '#273042');
      px(ctx, 15, 8, 6, 12, '#aeb9cc');
      px(ctx, 16, 8, 2, 11, '#dce4f2');
      const sp = timeBucket % 2 === 0;
      px(ctx, 17, sp ? 2 : 3, 2, 6, '#e6f5ff');
      px(ctx, 12, sp ? 5 : 6, 5, 2, '#a8dcff');
      px(ctx, 19, sp ? 5 : 6, 5, 2, '#a8dcff');
      px(ctx, 9, 21, 4, 1, '#ffffff');
      px(ctx, 23, 23, 4, 1, '#ffffff');
    });
    tileCache.set(key, c);
    return c;
  }

  // 2x1 Picnic Table
  if (propId === 'picnic_table') {
    const c = makeCanvas(36, 20, (ctx) => {
      px(ctx, 2, 16, 32, 3, 'rgba(10,18,30,0.28)');
      px(ctx, 5, 2, 26, 4, '#381e0c');
      px(ctx, 6, 3, 24, 2, '#d18f54');
      px(ctx, 5, 14, 26, 4, '#381e0c');
      px(ctx, 6, 15, 24, 2, '#d18f54');
      px(ctx, 2, 6, 32, 9, '#381e0c');
      px(ctx, 3, 7, 30, 7, '#bd763a');
      px(ctx, 3, 7, 30, 2, '#e3a262');
      // Crisp red-white checkered cloth
      px(ctx, 14, 7, 8, 7, '#e53935');
      px(ctx, 15, 8, 2, 2, '#ffffff');
      px(ctx, 19, 8, 2, 2, '#ffffff');
      px(ctx, 17, 10, 2, 2, '#ffffff');
    });
    tileCache.set(key, c);
    return c;
  }

  // 2x1 Wooden Wagon
  if (propId === 'wagon_wood') {
    const c = makeCanvas(36, 20, (ctx) => {
      px(ctx, 4, 16, 28, 3, 'rgba(10,18,30,0.28)');
      px(ctx, 4, 4, 24, 11, '#3b1f0c');
      px(ctx, 5, 5, 22, 9, '#b5743e');
      px(ctx, 6, 6, 20, 3, '#eab308');
      px(ctx, 8, 5, 6, 3, '#ef4444');
      px(ctx, 16, 5, 6, 3, '#4ade80');
      px(ctx, 28, 9, 6, 2, '#6e3d1a');
      px(ctx, 6, 13, 6, 6, '#27170d');
      px(ctx, 8, 15, 2, 2, '#d49a60');
      px(ctx, 20, 13, 6, 6, '#27170d');
      px(ctx, 22, 15, 2, 2, '#d49a60');
    });
    tileCache.set(key, c);
    return c;
  }

  // 2x2 Garden Gazebo
  if (propId === 'gazebo') {
    const c = makeCanvas(36, 36, (ctx) => {
      px(ctx, 3, 29, 30, 5, 'rgba(10,18,30,0.30)');
      px(ctx, 4, 24, 28, 7, '#4a250e');
      px(ctx, 5, 25, 26, 5, '#c7874e');
      px(ctx, 6, 13, 3, 14, '#7d4a22');
      px(ctx, 27, 13, 3, 14, '#7d4a22');
      px(ctx, 11, 22, 14, 4, '#d9985c');
      px(ctx, 2, 7, 32, 8, '#361a0a');
      px(ctx, 4, 5, 28, 8, '#b54524');
      px(ctx, 8, 2, 20, 6, '#e06738');
      px(ctx, 14, 1, 8, 3, '#ffd026');
    });
    tileCache.set(key, c);
    return c;
  }

  // 2x1 Flower Arch
  if (propId === 'flower_arch') {
    const c = makeCanvas(36, 20, (ctx) => {
      px(ctx, 3, 16, 6, 3, 'rgba(10,18,30,0.25)');
      px(ctx, 27, 16, 6, 3, 'rgba(10,18,30,0.25)');
      px(ctx, 4, 4, 4, 14, '#5c3317');
      px(ctx, 28, 4, 4, 14, '#5c3317');
      px(ctx, 4, 2, 28, 5, '#1f6f36');
      px(ctx, 6, 1, 24, 4, '#3ab54d');
      px(ctx, 9, 2, 3, 3, '#f43f5e');
      px(ctx, 17, 1, 3, 3, '#fde047');
      px(ctx, 24, 2, 3, 3, '#f472b6');
      px(ctx, 5, 8, 3, 2, '#f43f5e');
      px(ctx, 28, 8, 3, 2, '#f472b6');
    });
    tileCache.set(key, c);
    return c;
  }

  // 2x1 Tablón de Encargos
  if (propId === 'order_board') {
    const c = makeCanvas(36, 20, (ctx) => {
      px(ctx, 4, 16, 28, 3, 'rgba(10,18,30,0.28)');
      px(ctx, 6, 11, 3, 7, '#4a250e');
      px(ctx, 27, 11, 3, 7, '#4a250e');
      px(ctx, 3, 2, 30, 12, '#3b1e0a');
      px(ctx, 4, 3, 28, 10, '#a86936');
      px(ctx, 2, 1, 32, 3, '#6b3b18');
      // Pinned order papers
      px(ctx, 6, 5, 6, 6, '#fffbeb');
      px(ctx, 7, 4, 2, 2, '#ef4444');
      px(ctx, 15, 5, 6, 6, '#fef3c7');
      px(ctx, 17, 4, 2, 2, '#3b82f6');
      px(ctx, 24, 5, 6, 6, '#ecfdf5');
      px(ctx, 26, 4, 2, 2, '#22c55e');
    });
    tileCache.set(key, c);
    return c;
  }

  // 2x1 Plato de Bienvenida / Altar de Merienda
  if (propId === 'welcome_dish') {
    const c = makeCanvas(36, 20, (ctx) => {
      px(ctx, 3, 15, 30, 4, 'rgba(10,18,30,0.28)');
      px(ctx, 4, 7, 28, 10, '#5c3317');
      px(ctx, 5, 8, 26, 8, '#c2834b');
      px(ctx, 6, 8, 24, 2, '#e2a96f');
      // Ceramic ornate plate in center
      px(ctx, 11, 5, 14, 10, '#1e3a8a');
      px(ctx, 12, 6, 12, 8, '#f8fafc');
      px(ctx, 14, 8, 8, 4, '#fde047');
      // Decorative side lanterns/flowers
      px(ctx, 6, 5, 3, 4, '#f472b6');
      px(ctx, 27, 5, 3, 4, '#38bdf8');
    });
    tileCache.set(key, c);
    return c;
  }

  // 2x1 New Exterior Decor Props
  if (
    propId === 'wooden_bridge_decor' ||
    propId === 'hammock_cozy' ||
    propId === 'berry_cart' ||
    propId === 'flower_cart' ||
    propId === 'bonfire_pit'
  ) {
    const c = makeCanvas(36, 20, (ctx) => {
      if (propId === 'wooden_bridge_decor') {
        px(ctx, 2, 14, 32, 4, 'rgba(10,18,30,0.28)');
        px(ctx, 2, 6, 32, 10, '#4a250e');
        px(ctx, 3, 7, 30, 8, '#b5743e');
        for (let x = 5; x < 31; x += 4) px(ctx, x, 7, 1, 8, '#6e3d19');
        px(ctx, 2, 3, 32, 3, '#78411b');
        px(ctx, 4, 2, 3, 13, '#5c3012');
        px(ctx, 29, 2, 3, 13, '#5c3012');
      } else if (propId === 'hammock_cozy') {
        px(ctx, 4, 15, 28, 3, 'rgba(10,18,30,0.22)');
        px(ctx, 3, 3, 3, 15, '#5c3317');
        px(ctx, 30, 3, 3, 15, '#5c3317');
        px(ctx, 6, 7, 24, 7, '#f43f5e');
        px(ctx, 8, 8, 20, 5, '#fef3c7');
        px(ctx, 12, 8, 4, 5, '#38bdf8');
        px(ctx, 20, 8, 4, 5, '#fb923c');
      } else if (propId === 'berry_cart' || propId === 'flower_cart') {
        px(ctx, 4, 16, 28, 3, 'rgba(10,18,30,0.26)');
        px(ctx, 4, 8, 26, 8, '#5c3317');
        px(ctx, 5, 9, 24, 6, '#b5743e');
        // Wheels
        px(ctx, 7, 14, 5, 5, '#291508');
        px(ctx, 24, 14, 5, 5, '#291508');
        // Goods + canopy
        px(ctx, 3, 2, 28, 4, propId === 'berry_cart' ? '#dc2626' : '#ec4899');
        px(ctx, 6, 6, 5, 4, propId === 'berry_cart' ? '#ef4444' : '#fde047');
        px(ctx, 14, 6, 6, 4, propId === 'berry_cart' ? '#3b82f6' : '#f472b6');
        px(ctx, 22, 6, 5, 4, propId === 'berry_cart' ? '#facc15' : '#4ade80');
      } else if (propId === 'bonfire_pit') {
        px(ctx, 4, 14, 28, 5, 'rgba(10,18,30,0.28)');
        px(ctx, 10, 9, 16, 8, '#475569');
        px(ctx, 12, 10, 12, 6, '#78350f');
        px(ctx, 14, 4, 8, 9, '#ea580c');
        px(ctx, 16, 6, 4, 6, '#fde047');
        px(ctx, 3, 12, 6, 4, '#8c5328');
        px(ctx, 27, 12, 6, 4, '#8c5328');
      }
    });
    tileCache.set(key, c);
    return c;
  }

  // 2x2 New Multi-Tile Decor & Nature Props
  if (
    propId === 'tree_cherry_blossom_big' ||
    propId === 'tent_camping' ||
    propId === 'wooden_pergola'
  ) {
    const c = makeCanvas(36, 36, (ctx) => {
      if (propId === 'tree_cherry_blossom_big') {
        px(ctx, 6, 29, 24, 5, 'rgba(10,18,30,0.28)');
        px(ctx, 14, 18, 8, 14, '#5c3317');
        px(ctx, 15, 19, 3, 12, '#854d27');
        px(ctx, 4, 5, 28, 18, '#be185d');
        px(ctx, 6, 3, 24, 18, '#f472b6');
        px(ctx, 9, 5, 18, 12, '#f9a8d4');
        px(ctx, 12, 6, 10, 6, '#fce7f3');
        px(ctx, 7, 25, 3, 2, '#fbcfe8');
        px(ctx, 26, 27, 3, 2, '#f9a8d4');
      } else if (propId === 'tent_camping') {
        px(ctx, 3, 28, 30, 5, 'rgba(10,18,30,0.28)');
        for (let row = 0; row < 20; row++) {
          const inset = Math.max(0, 12 - Math.floor(row * 0.7));
          px(ctx, 4 + inset, 8 + row, 28 - inset * 2, 1, row % 4 === 0 ? '#166534' : '#22c55e');
        }
        px(ctx, 14, 17, 8, 11, '#0f172a');
        px(ctx, 16, 19, 4, 8, '#fde047');
      } else {
        // wooden_pergola
        px(ctx, 3, 29, 30, 4, 'rgba(10,18,30,0.25)');
        px(ctx, 5, 10, 3, 21, '#6b3b18');
        px(ctx, 28, 10, 3, 21, '#6b3b18');
        px(ctx, 2, 5, 32, 7, '#7c471e');
        px(ctx, 4, 4, 28, 6, '#a855f7');
        px(ctx, 6, 8, 4, 8, '#c084fc');
        px(ctx, 16, 8, 4, 9, '#d8b4fe');
        px(ctx, 26, 8, 4, 7, '#a855f7');
      }
    });
    tileCache.set(key, c);
    return c;
  }

  // 3x3 New Special Houses
  if (
    propId === 'house_mushroom' ||
    propId === 'house_treehouse' ||
    propId === 'house_beach_hut' ||
    propId === 'house_bakery_cottage' ||
    propId === 'house_observatory'
  ) {
    const c = makeCanvas(48, 48, (ctx) => {
      px(ctx, 4, 41, 40, 5, 'rgba(10,18,30,0.32)');
      if (propId === 'house_mushroom') {
        px(ctx, 12, 22, 24, 21, '#473022');
        px(ctx, 13, 23, 22, 19, '#fef3c7');
        px(ctx, 19, 30, 10, 12, '#78350f');
        px(ctx, 15, 26, 4, 4, '#38bdf8');
        px(ctx, 29, 26, 4, 4, '#38bdf8');
        // Big spotted red mushroom cap
        px(ctx, 4, 8, 40, 17, '#7f1d1d');
        px(ctx, 6, 6, 36, 17, '#dc2626');
        px(ctx, 10, 4, 28, 15, '#ef4444');
        px(ctx, 11, 9, 5, 5, '#ffffff');
        px(ctx, 23, 7, 6, 5, '#ffffff');
        px(ctx, 34, 12, 5, 5, '#ffffff');
      } else if (propId === 'house_treehouse') {
        px(ctx, 18, 22, 12, 21, '#5c3317');
        px(ctx, 20, 23, 5, 19, '#854d27');
        px(ctx, 6, 4, 36, 20, '#14532d');
        px(ctx, 8, 6, 32, 16, '#22c55e');
        px(ctx, 14, 12, 20, 14, '#78350f');
        px(ctx, 15, 13, 18, 12, '#c2834b');
        px(ctx, 19, 16, 4, 4, '#fde047');
        px(ctx, 26, 16, 4, 4, '#fde047');
        // Rope ladder
        px(ctx, 22, 25, 1, 16, '#eab308');
        px(ctx, 26, 25, 1, 16, '#eab308');
        for (let y = 27; y < 40; y += 3) px(ctx, 22, y, 5, 1, '#fef08a');
      } else if (propId === 'house_beach_hut') {
        px(ctx, 8, 22, 32, 20, '#78350f');
        px(ctx, 10, 23, 28, 18, '#d9a76a');
        px(ctx, 19, 29, 10, 12, '#0284c7');
        px(ctx, 4, 8, 40, 15, '#92400e');
        px(ctx, 6, 10, 36, 12, '#eab308');
        px(ctx, 8, 12, 32, 5, '#fde047');
        px(ctx, 11, 26, 5, 5, '#7dd3fc');
        px(ctx, 32, 26, 5, 5, '#7dd3fc');
      } else if (propId === 'house_bakery_cottage') {
        px(ctx, 8, 20, 32, 22, '#5c2c16');
        px(ctx, 9, 21, 30, 20, '#b45309');
        px(ctx, 19, 29, 10, 12, '#ec4899');
        px(ctx, 4, 8, 40, 14, '#7c2d12');
        px(ctx, 6, 7, 36, 12, '#ffffff');
        px(ctx, 10, 12, 4, 4, '#ef4444');
        px(ctx, 22, 10, 4, 4, '#38bdf8');
        px(ctx, 34, 12, 4, 4, '#22c55e');
        px(ctx, 12, 26, 5, 5, '#fef08a');
        px(ctx, 31, 26, 5, 5, '#fef08a');
      } else {
        // house_observatory
        px(ctx, 8, 22, 32, 20, '#1e293b');
        px(ctx, 10, 23, 28, 18, '#e2e8f0');
        px(ctx, 19, 30, 10, 11, '#1e3a8a');
        // Sapphire dome
        px(ctx, 8, 7, 32, 16, '#1e3a8a');
        px(ctx, 12, 4, 24, 18, '#2563eb');
        px(ctx, 16, 6, 6, 14, '#60a5fa');
        // Golden telescope sticking out
        px(ctx, 30, 3, 10, 4, '#f59e0b');
        px(ctx, 38, 2, 3, 6, '#fde047');
      }
    });
    tileCache.set(key, c);
    return c;
  }

  // 2x2 Camión Mensajero
  if (propId === 'delivery_truck') {
    const c = makeCanvas(36, 36, (ctx) => {
      px(ctx, 3, 28, 30, 5, 'rgba(10,18,30,0.32)');
      // Cargo box (warm wood & emerald trim)
      px(ctx, 3, 9, 20, 18, '#1a2238');
      px(ctx, 4, 10, 18, 16, '#2bb673');
      px(ctx, 5, 11, 16, 4, '#52e096');
      px(ctx, 7, 16, 12, 7, '#fef3c7');
      px(ctx, 10, 18, 6, 3, '#f59e0b');
      // Cabin (red/cream van front)
      px(ctx, 22, 13, 11, 14, '#1a2238');
      px(ctx, 23, 14, 9, 12, '#e53935');
      px(ctx, 24, 15, 7, 5, '#93c5fd');
      px(ctx, 29, 22, 3, 2, '#fde047');
      // Wheels
      px(ctx, 7, 25, 6, 6, '#111827');
      px(ctx, 9, 27, 2, 2, '#cbd5e1');
      px(ctx, 24, 25, 6, 6, '#111827');
      px(ctx, 26, 27, 2, 2, '#cbd5e1');
    });
    tileCache.set(key, c);
    return c;
  }

  // 3x3 Árbol Ancestral del Santuario (Monument!)
  if (propId === 'ancestral_tree') {
    const c = makeCanvas(54, 54, (ctx) => {
      const glow = timeBucket % 2 === 0;
      px(ctx, 6, 45, 42, 7, 'rgba(10,18,30,0.32)');
      // Stone sanctuary pedestal ring
      px(ctx, 9, 39, 36, 9, '#475569');
      px(ctx, 11, 40, 32, 6, '#94a3b8');
      px(ctx, 15, 41, 24, 4, '#cbd5e1');
      // Massive ancient golden-bark trunk
      px(ctx, 20, 22, 14, 21, '#3b1f0c');
      px(ctx, 22, 23, 10, 19, '#7c4a26');
      px(ctx, 24, 24, 4, 17, '#a86a3a');
      // Glowing sanctuary rune inside trunk
      px(ctx, 25, 31, 4, 5, glow ? '#ffd026' : '#38bdf8');
      // Majestic layered emerald + sakura + golden canopy
      px(ctx, 6, 12, 42, 18, '#0f3d22');
      px(ctx, 8, 10, 38, 17, '#1f7a42');
      px(ctx, 11, 6, 32, 15, '#34b35c');
      px(ctx, 16, 3, 22, 10, '#5ae07c');
      // Radiant blossoms & golden orbs
      px(ctx, 12, 15, 3, 3, '#f472b6');
      px(ctx, 38, 14, 3, 3, '#f472b6');
      px(ctx, 20, 8, 3, 3, '#ffd026');
      px(ctx, 31, 9, 3, 3, '#ffd026');
      px(ctx, 26, 17, 3, 3, glow ? '#fef08a' : '#7dd3fc');
      px(ctx, 16, 20, 2, 2, glow ? '#7dd3fc' : '#fef08a');
      px(ctx, 35, 20, 2, 2, '#fef08a');
    });
    tileCache.set(key, c);
    return c;
  }

  // 3x2 Hotel Pokémon (Boutique Breeding Hotel!)
  if (propId === 'pokemon_hotel') {
    const c = makeCanvas(54, 36, (ctx) => {
      const glow = timeBucket % 2 === 0;
      px(ctx, 3, 30, 48, 5, 'rgba(10,18,30,0.32)');
      // Grand burgundy & gold mansard roof
      px(ctx, 2, 6, 50, 11, '#581c3a');
      px(ctx, 4, 4, 46, 11, '#be185d');
      px(ctx, 7, 3, 40, 5, '#f472b6');
      px(ctx, 4, 14, 46, 2, '#facc15');
      // Cream luxury walls
      px(ctx, 5, 16, 44, 15, '#4c1d3d');
      px(ctx, 6, 17, 42, 13, '#fff7ed');
      // Twin upstairs lit windows
      px(ctx, 9, 19, 7, 5, '#78350f');
      px(ctx, 10, 20, 5, 3, glow ? '#fef08a' : '#fde047');
      px(ctx, 38, 19, 7, 5, '#78350f');
      px(ctx, 39, 20, 5, 3, glow ? '#fde047' : '#fef08a');
      // Grand arched central lobby entrance + red carpet
      px(ctx, 20, 18, 14, 13, '#7c2d12');
      px(ctx, 22, 19, 10, 12, '#fef3c7');
      px(ctx, 24, 21, 6, 10, '#f59e0b');
      px(ctx, 23, 30, 8, 3, '#dc2626');
      // Striped rose/white entrance awning
      for (let x = 19; x < 35; x += 4) px(ctx, x, 17, 2, 3, '#e11d48');
      // Golden Heart-Star Hotel Crest on roof
      px(ctx, 21, 6, 12, 7, '#78350f');
      px(ctx, 22, 7, 10, 5, '#fde047');
      px(ctx, 25, 8, 4, 3, '#ef4444');
      // Potted topiaries flanking the door
      px(ctx, 15, 25, 3, 5, '#15803d');
      px(ctx, 36, 25, 3, 5, '#15803d');
    });
    tileCache.set(key, c);
    return c;
  }

  // 2x2 Standalone Placeable Sanctuary Facility Buildings!
  const facilityDrawers: Record<string, (ctx: CanvasRenderingContext2D, af: number) => void> = {
    mill_building: (ctx, af) => {
      px(ctx, 3, 30, 30, 5, 'rgba(10,18,30,0.32)');
      // Stone & timber windmill tower
      px(ctx, 10, 8, 16, 23, '#3b1f0c');
      px(ctx, 11, 9, 14, 21, '#e7e5e4');
      px(ctx, 11, 22, 14, 8, '#a8a29e');
      // Pointed wooden cap roof
      px(ctx, 8, 4, 20, 6, '#7c2d12');
      px(ctx, 11, 2, 14, 4, '#c2410c');
      // Wooden door & wheat sacks
      px(ctx, 15, 23, 6, 7, '#78350f');
      px(ctx, 5, 25, 6, 5, '#eab308');
      px(ctx, 6, 26, 4, 3, '#fef08a');
      px(ctx, 25, 25, 6, 5, '#eab308');
      // Animated spinning windmill sails!
      const tilt = af % 2 === 0;
      px(ctx, 16, 10, 4, 4, '#78350f');
      if (tilt) {
        // + orientation sails
        px(ctx, 17, 1, 2, 9, '#fef3c7');
        px(ctx, 19, 2, 3, 7, '#fde68a');
        px(ctx, 17, 14, 2, 9, '#fef3c7');
        px(ctx, 14, 15, 3, 7, '#fde68a');
        px(ctx, 6, 11, 10, 2, '#fef3c7');
        px(ctx, 7, 8, 8, 3, '#fde68a');
        px(ctx, 20, 11, 10, 2, '#fef3c7');
        px(ctx, 21, 13, 8, 3, '#fde68a');
      } else {
        // X orientation sails
        for (let i = 1; i <= 7; i++) {
          px(ctx, 17 - i, 11 - i, 3, 2, '#fef3c7');
          px(ctx, 17 + i, 11 + i, 3, 2, '#fde68a');
          px(ctx, 17 + i, 11 - i, 3, 2, '#fef3c7');
          px(ctx, 17 - i, 11 + i, 3, 2, '#fde68a');
        }
      }
      px(ctx, 17, 11, 2, 2, '#f59e0b');
    },
    lumber_mill: (ctx, af) => {
      px(ctx, 3, 30, 30, 5, 'rgba(10,18,30,0.32)');
      // Sturdy dark cedar workshop roof
      px(ctx, 2, 7, 32, 10, '#3b1f0c');
      px(ctx, 4, 5, 28, 10, '#92400e');
      px(ctx, 6, 4, 24, 4, '#d97706');
      // Log cabin shed walls
      px(ctx, 5, 16, 26, 15, '#291508');
      px(ctx, 6, 17, 24, 13, '#b45309');
      for (let y = 19; y < 30; y += 3) px(ctx, 6, y, 24, 1, '#78350f');
      // Spinning metallic saw blade on side
      px(ctx, 19, 19, 9, 9, '#334155');
      px(ctx, 20, 20, 7, 7, af % 2 === 0 ? '#e2e8f0' : '#cbd5e1');
      px(ctx, 22, 22, 3, 3, '#64748b');
      // Stacked oak logs in front left
      px(ctx, 7, 23, 9, 7, '#451a03');
      px(ctx, 8, 24, 3, 3, '#f5d08a');
      px(ctx, 12, 24, 3, 3, '#f5d08a');
      px(ctx, 10, 27, 3, 3, '#f5d08a');
    },
    mystery_vending: (ctx, af) => {
      px(ctx, 5, 30, 26, 5, 'rgba(10,18,30,0.32)');
      // Colorful retro gachapon machine cabinet!
      px(ctx, 7, 4, 22, 27, '#1e1b4b');
      px(ctx, 8, 5, 20, 25, '#ec4899');
      px(ctx, 9, 6, 18, 3, '#f9a8d4');
      // Glass dome filled with vibrant prize capsules
      px(ctx, 10, 9, 16, 10, '#0f172a');
      px(ctx, 11, 10, 14, 8, '#bae6fd');
      px(ctx, 12, 13, 3, 3, '#ef4444');
      px(ctx, 16, 14, 3, 3, '#facc15');
      px(ctx, 20, 13, 3, 3, '#22c55e');
      px(ctx, 14, 11, 3, 3, '#a855f7');
      px(ctx, 19, 11, 3, 3, '#38bdf8');
      px(ctx, 12, 10, 3, 1, '#ffffff');
      // Gold coin crank & prize chute
      px(ctx, 10, 21, 6, 6, '#1e1b4b');
      px(ctx, 11, 22, 4, 4, '#334155');
      px(ctx, 19, 21, 6, 6, '#facc15');
      px(ctx, 21, 22, 2, 4, '#b45309');
      // Flashing top marquee light
      px(ctx, 13, 2, 10, 3, af % 2 === 0 ? '#fde047' : '#38bdf8');
    },
    apiary_hive: (ctx, af) => {
      px(ctx, 3, 30, 30, 5, 'rgba(10,18,30,0.28)');
      // Floral pergola awning
      px(ctx, 3, 6, 30, 7, '#713f12');
      px(ctx, 4, 5, 28, 6, '#eab308');
      px(ctx, 6, 4, 24, 3, '#fef08a');
      px(ctx, 5, 13, 3, 17, '#78350f');
      px(ctx, 28, 13, 3, 17, '#78350f');
      // Twin golden hexagonal beehive boxes
      for (const hx of [9, 19]) {
        px(ctx, hx, 16, 8, 13, '#78350f');
        px(ctx, hx + 1, 17, 6, 11, '#f59e0b');
        px(ctx, hx + 1, 20, 6, 1, '#fde047');
        px(ctx, hx + 1, 24, 6, 1, '#fde047');
        px(ctx, hx + 3, 25, 2, 3, '#451a03');
      }
      // Tiny buzzing bees
      px(ctx, 14 + (af % 2), 12, 2, 2, '#facc15');
      px(ctx, 24 - (af % 2), 10, 2, 2, '#facc15');
      px(ctx, 15, 28, 3, 2, '#f43f5e');
    },
    social_nursery: (ctx) => {
      px(ctx, 3, 30, 30, 5, 'rgba(10,18,30,0.30)');
      // Pastel sky-blue & coral playhouse roof
      px(ctx, 2, 8, 32, 10, '#0369a1');
      px(ctx, 4, 6, 28, 10, '#38bdf8');
      px(ctx, 6, 5, 24, 4, '#bae6fd');
      // Warm cream playhouse walls
      px(ctx, 5, 17, 26, 14, '#1e3a8a');
      px(ctx, 6, 18, 24, 12, '#fefce8');
      // Twin heart friendship crest on roof
      px(ctx, 12, 8, 5, 4, '#fb7185');
      px(ctx, 19, 8, 5, 4, '#f472b6');
      px(ctx, 16, 10, 4, 3, '#fde047');
      // Playroom arch door & sunny window
      px(ctx, 8, 21, 8, 6, '#0284c7');
      px(ctx, 9, 22, 6, 4, '#fde047');
      px(ctx, 19, 21, 8, 9, '#f97316');
      px(ctx, 20, 22, 6, 8, '#fed7aa');
    },
    greenhouse_building: (ctx, af) => {
      px(ctx, 3, 30, 30, 5, 'rgba(10,18,30,0.30)');
      // Arched luminous glass conservatory dome!
      px(ctx, 4, 7, 28, 23, '#0f766e');
      px(ctx, 6, 5, 24, 24, '#67e8f9');
      px(ctx, 8, 7, 20, 20, '#cffafe');
      // Glass mullions
      px(ctx, 17, 5, 2, 24, '#0f766e');
      px(ctx, 5, 16, 26, 2, '#0f766e');
      // Lush emerald plants & glowing berries inside glass
      px(ctx, 8, 18, 8, 9, '#16a34a');
      px(ctx, 10, 20, 2, 2, af % 2 === 0 ? '#facc15' : '#38bdf8');
      px(ctx, 20, 18, 8, 9, '#15803d');
      px(ctx, 22, 19, 3, 3, '#f43f5e');
      // Glass glint
      px(ctx, 10, 9, 4, 2, '#ffffff');
      px(ctx, 21, 10, 3, 2, '#ffffff');
    },
    fruit_dryer: (ctx, af) => {
      px(ctx, 3, 30, 30, 5, 'rgba(10,18,30,0.30)');
      // Terracotta solar drying roof
      px(ctx, 2, 7, 32, 10, '#7c2d12');
      px(ctx, 4, 5, 28, 10, '#d97706');
      px(ctx, 6, 4, 24, 4, '#fbbf24');
      // Open-air slatted timber drying frame
      px(ctx, 5, 16, 26, 15, '#451a03');
      px(ctx, 6, 17, 24, 13, '#92400e');
      // Hanging fruit & tea drying racks
      px(ctx, 8, 19, 20, 2, '#fef3c7');
      px(ctx, 9, 21, 3, 3, '#e11d48');
      px(ctx, 14, 21, 3, 3, '#10b981');
      px(ctx, 19, 21, 3, 3, '#f43f5e');
      px(ctx, 24, 21, 3, 3, '#22c55e');
      px(ctx, 8, 25, 20, 2, '#fef3c7');
      px(ctx, 11, 27, 4, 2, '#fb923c');
      px(ctx, 20, 27, 4, 2, '#34d399');
      // Sun crest on roof
      px(ctx, 15, 7, 6, 6, af % 2 === 0 ? '#fef08a' : '#fde047');
    },
    toy_workshop: (ctx) => {
      px(ctx, 3, 30, 30, 5, 'rgba(10,18,30,0.32)');
      // Cheerful indigo & rainbow artisan studio roof
      px(ctx, 2, 8, 32, 10, '#312e81');
      px(ctx, 4, 6, 28, 10, '#4f46e5');
      px(ctx, 6, 5, 24, 4, '#818cf8');
      // Warm cream studio walls
      px(ctx, 5, 17, 26, 14, '#1e1b4b');
      px(ctx, 6, 18, 24, 12, '#fffbeb');
      // Rainbow ball & toy sign on roof
      px(ctx, 14, 8, 8, 7, '#ffffff');
      px(ctx, 15, 9, 3, 2, '#ef4444');
      px(ctx, 18, 9, 3, 2, '#facc15');
      px(ctx, 15, 11, 3, 3, '#22c55e');
      px(ctx, 18, 11, 3, 3, '#38bdf8');
      // Showcase window with toys + blue door
      px(ctx, 8, 21, 9, 6, '#3730a3');
      px(ctx, 9, 22, 7, 4, '#fef08a');
      px(ctx, 11, 23, 3, 2, '#ec4899');
      px(ctx, 20, 21, 7, 9, '#4338ca');
      px(ctx, 21, 22, 5, 8, '#a5b4fc');
    },
    plush_workshop: (ctx, af) => {
      px(ctx, 3, 30, 30, 5, 'rgba(10,18,30,0.32)');
      // Pastel berry & cream plushie boutique roof
      px(ctx, 2, 8, 32, 10, '#831843');
      px(ctx, 4, 6, 28, 10, '#ec4899');
      px(ctx, 6, 5, 24, 4, '#f9a8d4');
      // Striped scalloped awning
      px(ctx, 5, 17, 26, 14, '#500724');
      px(ctx, 6, 18, 24, 12, '#fff1f2');
      for (let x = 6; x < 30; x += 4) px(ctx, x, 17, 2, 3, '#f43f5e');
      // Cute yellow Pikachu-ear plushie crest on roof!
      px(ctx, 14, 7, 8, 7, '#facc15');
      px(ctx, 14, 5, 2, 2, '#1e293b');
      px(ctx, 20, 5, 2, 2, '#1e293b');
      px(ctx, 15, 10, 1, 1, '#1e293b');
      px(ctx, 20, 10, 1, 1, '#1e293b');
      px(ctx, 15, 12, 2, 1, '#ef4444');
      px(ctx, 19, 12, 2, 1, '#ef4444');
      // Display window with plushies + ribbon door
      px(ctx, 8, 21, 10, 7, '#9d174d');
      px(ctx, 9, 22, 8, 5, '#fef3c7');
      px(ctx, 10, 23, 3, 3, '#facc15');
      px(ctx, 14, 23, 2, 3, af % 2 === 0 ? '#f472b6' : '#38bdf8');
      px(ctx, 20, 21, 7, 9, '#be185d');
      px(ctx, 21, 22, 5, 8, '#fbcfe8');
      px(ctx, 22, 25, 2, 2, '#fde047');
    },
    mineral_forge: (ctx, af) => {
      px(ctx, 3, 30, 30, 5, 'rgba(10,18,30,0.34)');
      // Stone chimney with glowing forge sparks
      px(ctx, 24, 2, 6, 14, '#334155');
      px(ctx, 25, 3, 4, 12, '#64748b');
      px(ctx, 26 + (af % 2), 0, 3, 2, af % 2 === 0 ? '#fb923c' : '#fde047');
      // Dark slate pitched smithy roof
      px(ctx, 2, 8, 32, 10, '#1e293b');
      px(ctx, 4, 6, 28, 10, '#475569');
      px(ctx, 6, 5, 24, 4, '#94a3b8');
      // Stone masonry walls
      px(ctx, 5, 17, 26, 14, '#0f172a');
      px(ctx, 6, 18, 24, 12, '#64748b');
      // Glowing molten furnace hearth
      px(ctx, 8, 20, 10, 9, '#1e293b');
      px(ctx, 9, 21, 8, 7, '#ea580c');
      px(ctx, 10, 23, 6, 5, af % 2 === 0 ? '#fde047' : '#fb923c');
      // Copper anvil & quartz gem on roof crest
      px(ctx, 20, 24, 8, 5, '#334155');
      px(ctx, 21, 23, 6, 2, '#cbd5e1');
      px(ctx, 15, 8, 6, 5, '#ea580c');
      px(ctx, 16, 9, 4, 3, '#f9a8d4');
    },
    candle_atelier: (ctx, af) => {
      px(ctx, 3, 30, 30, 5, 'rgba(10,18,30,0.32)');
      // Lavender cottage roof
      px(ctx, 2, 8, 32, 10, '#3b0764');
      px(ctx, 4, 6, 28, 10, '#7e22ce');
      px(ctx, 6, 5, 24, 4, '#c084fc');
      // Warm beeswax walls
      px(ctx, 5, 17, 26, 14, '#3b0764');
      px(ctx, 6, 18, 24, 12, '#fef9c3');
      // Glowing pixel candle emblem on roof
      px(ctx, 16, 8, 4, 6, '#f8fafc');
      px(ctx, 17, 5, 2, 3, af % 2 === 0 ? '#fde047' : '#fb923c');
      // Lavender flower boxes + cozy arched door
      px(ctx, 8, 21, 8, 6, '#581c87');
      px(ctx, 9, 22, 6, 4, '#fde68a');
      px(ctx, 8, 27, 8, 2, '#a855f7');
      px(ctx, 20, 21, 7, 9, '#6b21a8');
      px(ctx, 21, 22, 5, 8, '#d8b4fe');
    },
    pottery_kiln: (ctx, af) => {
      px(ctx, 3, 30, 30, 5, 'rgba(10,18,30,0.32)');
      // Terracotta clay dome kiln roof
      px(ctx, 4, 9, 28, 10, '#7c2d12');
      px(ctx, 6, 6, 24, 10, '#c2410c');
      px(ctx, 10, 4, 16, 4, '#ea580c');
      // Kiln flue
      px(ctx, 15, 1, 6, 4, '#7c2d12');
      px(ctx, 16 + (af % 2), 0, 3, 2, '#e2e8f0');
      // Adobe ceramic studio base
      px(ctx, 5, 18, 26, 13, '#451a03');
      px(ctx, 6, 19, 24, 11, '#fed7aa');
      // Indigo glazed vase sign + pottery shelf
      px(ctx, 15, 9, 6, 7, '#312e81');
      px(ctx, 16, 10, 4, 5, '#6366f1');
      px(ctx, 17, 11, 2, 2, '#e0f2fe');
      // Kiln door & terracotta pots
      px(ctx, 8, 22, 8, 8, '#451a03');
      px(ctx, 9, 23, 6, 6, af % 2 === 0 ? '#f97316' : '#facc15');
      px(ctx, 19, 23, 4, 5, '#ea580c');
      px(ctx, 24, 22, 4, 6, '#4f46e5');
    },
    loom_atelier: (ctx, af) => {
      px(ctx, 3, 30, 30, 5, 'rgba(10,18,30,0.32)');
      // Royal indigo & rose weaver roof
      px(ctx, 2, 8, 32, 10, '#1e1b4b');
      px(ctx, 4, 6, 28, 10, '#4338ca');
      px(ctx, 6, 5, 24, 4, '#818cf8');
      // Cream timber atelier walls
      px(ctx, 5, 17, 26, 14, '#1e1b4b');
      px(ctx, 6, 18, 24, 12, '#f8fafc');
      // Colorful woven tapestry banner hanging under roof
      px(ctx, 11, 8, 14, 7, '#f43f5e');
      px(ctx, 13, 9, 10, 5, '#facc15');
      px(ctx, 15, 10, 6, 3, '#38bdf8');
      // Silk bolts in window + door
      px(ctx, 8, 21, 9, 6, '#312e81');
      px(ctx, 9, 22, 2, 4, '#f472b6');
      px(ctx, 12, 22, 2, 4, af % 2 === 0 ? '#fde047' : '#34d399');
      px(ctx, 15, 22, 2, 4, '#818cf8');
      px(ctx, 20, 21, 7, 9, '#3730a3');
      px(ctx, 21, 22, 5, 8, '#c7d2fe');
    },
    choco_parlor: (ctx, af) => {
      px(ctx, 3, 30, 30, 5, 'rgba(10,18,30,0.32)');
      // Rich cocoa drip roof with frosty mint accents
      px(ctx, 2, 8, 32, 10, '#3b1f0c');
      px(ctx, 4, 6, 28, 10, '#78350f');
      px(ctx, 6, 5, 24, 4, '#b45309');
      // Frosty pastel walls
      px(ctx, 5, 17, 26, 14, '#451a03');
      px(ctx, 6, 18, 24, 12, '#e0f2fe');
      // Chocolate drizzle overhang
      for (let x = 6; x < 30; x += 4) px(ctx, x, 17, 2, 3, '#78350f');
      // Giant ice-cream + choco bar roof emblem
      px(ctx, 15, 7, 6, 7, '#38bdf8');
      px(ctx, 16, 6, 4, 3, '#fff1f2');
      px(ctx, 17, 5, 2, 2, af % 2 === 0 ? '#ef4444' : '#fde047');
      // Gelato window + cocoa door
      px(ctx, 8, 21, 9, 6, '#0369a1');
      px(ctx, 9, 22, 7, 4, '#bae6fd');
      px(ctx, 10, 23, 2, 2, '#f472b6');
      px(ctx, 13, 23, 2, 2, '#fde047');
      px(ctx, 20, 21, 7, 9, '#78350f');
      px(ctx, 21, 22, 5, 8, '#d97706');
    },
    bakery_building: (ctx, af) => {
      px(ctx, 3, 30, 30, 5, 'rgba(10,18,30,0.32)');
      // Brick oven chimney + puff
      px(ctx, 25, 3, 6, 12, '#7c2d12');
      px(ctx, 26, 4, 4, 10, '#c2410c');
      px(ctx, 26 + (af % 2), 0, 4, 3, '#f1f5f9');
      // Warm terracotta roof & striped awning
      px(ctx, 2, 9, 32, 10, '#7c2d12');
      px(ctx, 4, 7, 28, 10, '#ea580c');
      px(ctx, 6, 6, 24, 5, '#fb923c');
      // Cream bakery walls
      px(ctx, 5, 18, 26, 14, '#451a03');
      px(ctx, 6, 19, 24, 12, '#fef3c7');
      // Striped red/cream awning
      for (let x = 6; x < 30; x += 4) px(ctx, x, 18, 2, 4, '#dc2626');
      // Bread display window + door
      px(ctx, 8, 23, 8, 6, '#78350f');
      px(ctx, 9, 24, 6, 4, '#fde68a');
      px(ctx, 10, 25, 4, 2, '#d97706');
      px(ctx, 20, 23, 7, 8, '#78350f');
      px(ctx, 21, 24, 5, 7, '#b45309');
      // Golden croissant sign on roof
      px(ctx, 14, 10, 8, 5, '#fde047');
      px(ctx, 15, 11, 6, 3, '#b45309');
    },
    pastry_building: (ctx) => {
      px(ctx, 3, 30, 30, 5, 'rgba(10,18,30,0.32)');
      // Pastel pink frosting roof
      px(ctx, 2, 8, 32, 11, '#831843');
      px(ctx, 4, 6, 28, 11, '#ec4899');
      px(ctx, 6, 5, 24, 5, '#f9a8d4');
      // Cream cake-shop walls
      px(ctx, 5, 18, 26, 14, '#4c1d3d');
      px(ctx, 6, 19, 24, 12, '#fff1f2');
      // Cupcake sign
      px(ctx, 14, 9, 8, 6, '#ffffff');
      px(ctx, 15, 10, 6, 3, '#f472b6');
      px(ctx, 17, 9, 2, 2, '#ef4444');
      // Cake window + door
      px(ctx, 8, 22, 9, 6, '#be185d');
      px(ctx, 9, 23, 7, 4, '#fbcfe8');
      px(ctx, 20, 22, 7, 9, '#9d174d');
      px(ctx, 21, 23, 5, 8, '#f472b6');
    },
    cafe_building: (ctx, af) => {
      px(ctx, 3, 30, 30, 5, 'rgba(10,18,30,0.32)');
      // Emerald tea-house roof
      px(ctx, 2, 8, 32, 11, '#064e3b');
      px(ctx, 4, 6, 28, 11, '#10b981');
      px(ctx, 6, 5, 24, 5, '#6ee7b7');
      // Warm wood walls
      px(ctx, 5, 18, 26, 14, '#3b1f0c');
      px(ctx, 6, 19, 24, 12, '#d6a46f');
      // Steaming cup emblem on roof
      px(ctx, 14, 9, 8, 6, '#ffffff');
      px(ctx, 15, 10, 6, 2, '#34d399');
      px(ctx, 16 + (af % 2), 6, 1, 3, '#ecfdf5');
      px(ctx, 19, 6, 1, 3, '#ecfdf5');
      // Window + door
      px(ctx, 8, 22, 9, 6, '#065f46');
      px(ctx, 9, 23, 7, 4, '#a7f3d0');
      px(ctx, 20, 22, 7, 9, '#5c3317');
      px(ctx, 21, 23, 5, 8, '#9e6232');
    },
    dairy_jam_building: (ctx) => {
      px(ctx, 3, 30, 30, 5, 'rgba(10,18,30,0.32)');
      // Cobalt-blue dairy chalet roof
      px(ctx, 2, 8, 32, 11, '#1e3a8a');
      px(ctx, 4, 6, 28, 11, '#2563eb');
      px(ctx, 6, 5, 24, 5, '#60a5fa');
      // White milk-barn walls
      px(ctx, 5, 18, 26, 14, '#1e293b');
      px(ctx, 6, 19, 24, 12, '#f8fafc');
      // Milk bottle & jam jar emblem
      px(ctx, 13, 9, 4, 6, '#ffffff');
      px(ctx, 19, 10, 5, 5, '#f43f5e');
      px(ctx, 19, 9, 5, 2, '#fde047');
      // Barn door + cheese window
      px(ctx, 8, 22, 8, 6, '#1d4ed8');
      px(ctx, 9, 23, 6, 4, '#fde047');
      px(ctx, 19, 22, 8, 9, '#9a3412');
      px(ctx, 20, 23, 6, 8, '#ea580c');
    },
    accessory_workshop: (ctx) => {
      px(ctx, 3, 30, 30, 5, 'rgba(10,18,30,0.32)');
      // Violet-magenta boutique roof
      px(ctx, 2, 8, 32, 11, '#581c87');
      px(ctx, 4, 6, 28, 11, '#c026d3');
      px(ctx, 6, 5, 24, 5, '#f0abfc');
      // Ivory atelier walls
      px(ctx, 5, 18, 26, 14, '#3b0764');
      px(ctx, 6, 19, 24, 12, '#fdf4ff');
      // Ribbon bow emblem
      px(ctx, 13, 10, 10, 4, '#ef4444');
      px(ctx, 16, 9, 4, 6, '#fde047');
      // Boutique display window + door
      px(ctx, 8, 22, 9, 6, '#701a75');
      px(ctx, 9, 23, 7, 4, '#f5d0fe');
      px(ctx, 20, 22, 7, 9, '#6b21a8');
      px(ctx, 21, 23, 5, 8, '#a855f7');
    },
    clothing_boutique: (ctx) => {
      px(ctx, 3, 30, 30, 5, 'rgba(10,18,30,0.32)');
      // Chic pastel rose-navy boutique roof
      px(ctx, 2, 8, 32, 11, '#4c1d95');
      px(ctx, 4, 6, 28, 11, '#ec4899');
      px(ctx, 6, 5, 24, 5, '#fbcfe8');
      // Boutique walls
      px(ctx, 5, 18, 26, 14, '#1e1b4b');
      px(ctx, 6, 19, 24, 12, '#fff7ed');
      // Striped rose/white awning
      for (let x = 6; x < 30; x += 4) px(ctx, x, 18, 2, 4, '#f43f5e');
      // Hat & dress boutique emblem on roof
      px(ctx, 13, 9, 10, 6, '#1e1b4b');
      px(ctx, 15, 10, 6, 4, '#fde047');
      px(ctx, 14, 13, 8, 2, '#f59e0b');
      // Mannequin showcase window + boutique door
      px(ctx, 8, 23, 9, 6, '#312e81');
      px(ctx, 9, 24, 7, 4, '#bfdbfe');
      px(ctx, 11, 24, 3, 4, '#f472b6');
      px(ctx, 20, 22, 7, 9, '#be185d');
      px(ctx, 21, 23, 5, 8, '#f9a8d4');
      px(ctx, 24, 26, 1, 2, '#fde047');
    },
    apothecary_building: (ctx, af) => {
      px(ctx, 3, 30, 30, 5, 'rgba(10,18,30,0.32)');
      // Deep purple alchemist pointed roof
      px(ctx, 3, 9, 30, 10, '#2e1065');
      px(ctx, 6, 5, 24, 10, '#6d28d9');
      px(ctx, 11, 2, 14, 6, '#a78bfa');
      // Stone walls
      px(ctx, 5, 18, 26, 14, '#1e1b4b');
      px(ctx, 6, 19, 24, 12, '#cbd5e1');
      // Glowing potion flask sign
      px(ctx, 15, 9, 6, 6, af % 2 === 0 ? '#34d399' : '#f472b6');
      px(ctx, 16, 7, 4, 2, '#f8fafc');
      px(ctx, 9, 22, 7, 6, '#312e81');
      px(ctx, 10, 23, 5, 4, '#c084fc');
      px(ctx, 20, 22, 7, 9, '#4c1d95');
    },
    ballsmith_building: (ctx) => {
      px(ctx, 3, 30, 30, 5, 'rgba(10,18,30,0.32)');
      // Forged slate & gold roof
      px(ctx, 2, 8, 32, 11, '#1e293b');
      px(ctx, 4, 6, 28, 11, '#475569');
      px(ctx, 6, 5, 24, 4, '#f59e0b');
      // Workshop walls
      px(ctx, 5, 18, 26, 14, '#0f172a');
      px(ctx, 6, 19, 24, 12, '#e2e8f0');
      // Giant Poké Ball crest on roof!
      px(ctx, 14, 8, 8, 8, '#111827');
      px(ctx, 15, 9, 6, 3, '#ef4444');
      px(ctx, 15, 13, 6, 2, '#ffffff');
      px(ctx, 17, 11, 2, 2, '#fde047');
      px(ctx, 8, 22, 8, 6, '#334155');
      px(ctx, 9, 23, 6, 4, '#fb923c');
      px(ctx, 20, 22, 7, 9, '#475569');
    },
    hot_spring: (ctx, af) => {
      // Natural stone thermal pool with bamboo spout & rising steam!
      px(ctx, 2, 28, 32, 6, 'rgba(10,18,30,0.28)');
      px(ctx, 2, 10, 32, 22, '#334155');
      px(ctx, 4, 12, 28, 18, '#94a3b8');
      px(ctx, 6, 14, 24, 14, '#38bdf8');
      px(ctx, 8, 16, 20, 10, '#7dd3fc');
      px(ctx, 10, 18, 8, 2, '#e0f2fe');
      // Bamboo water spout
      px(ctx, 25, 6, 4, 10, '#15803d');
      px(ctx, 21, 9, 6, 3, '#4ade80');
      // Rising steam puffs
      px(ctx, 11, 7 - (af % 2), 3, 4, 'rgba(255,255,255,0.85)');
      px(ctx, 18, 5 + (af % 2), 3, 4, 'rgba(255,255,255,0.85)');
      // Wooden duck & warm lantern
      px(ctx, 12, 22, 4, 3, '#facc15');
      px(ctx, 4, 8, 4, 5, '#f59e0b');
    },
    play_park: (ctx) => {
      // Colorful Pokémon Playground (swing, slide, bouncy ball!)
      px(ctx, 2, 28, 32, 5, 'rgba(10,18,30,0.24)');
      px(ctx, 3, 18, 30, 13, '#fef08a'); // Sandbox / soft turf
      px(ctx, 4, 19, 28, 11, '#86efac');
      // Red/Blue Swing frame
      px(ctx, 5, 5, 3, 20, '#dc2626');
      px(ctx, 19, 5, 3, 20, '#dc2626');
      px(ctx, 5, 5, 17, 3, '#ef4444');
      px(ctx, 10, 8, 1, 10, '#cbd5e1');
      px(ctx, 15, 8, 1, 10, '#cbd5e1');
      px(ctx, 9, 17, 8, 3, '#f59e0b');
      // Mini yellow slide
      px(ctx, 24, 10, 4, 14, '#2563eb');
      px(ctx, 26, 13, 7, 4, '#facc15');
      px(ctx, 28, 17, 6, 4, '#facc15');
      // Bouncy rainbow ball
      px(ctx, 10, 24, 5, 5, '#ec4899');
      px(ctx, 11, 25, 2, 2, '#fde047');
    },
    infirmary_spa: (ctx) => {
      px(ctx, 3, 30, 30, 5, 'rgba(10,18,30,0.30)');
      // Mint & coral healing spa roof
      px(ctx, 2, 8, 32, 11, '#0f766e');
      px(ctx, 4, 6, 28, 11, '#2dd4bf');
      px(ctx, 6, 5, 24, 5, '#99f6e4');
      // Clean white clinic walls
      px(ctx, 5, 18, 26, 14, '#134e4a');
      px(ctx, 6, 19, 24, 12, '#f0fdfa');
      // Red heart-cross emblem
      px(ctx, 16, 8, 4, 8, '#ef4444');
      px(ctx, 14, 10, 8, 4, '#ef4444');
      // Cozy windows & door
      px(ctx, 8, 22, 8, 6, '#0d9488');
      px(ctx, 9, 23, 6, 4, '#fef08a');
      px(ctx, 20, 22, 7, 9, '#0f766e');
      px(ctx, 21, 23, 5, 8, '#5eead4');
    },
    watch_tower: (ctx, af) => {
      // Tall wooden lookout tower with brass telescope & alert bell!
      px(ctx, 5, 30, 26, 5, 'rgba(10,18,30,0.32)');
      // Support stilts
      px(ctx, 8, 17, 4, 15, '#5c3317');
      px(ctx, 24, 17, 4, 15, '#5c3317');
      px(ctx, 11, 22, 14, 2, '#8c5328');
      px(ctx, 15, 18, 6, 14, '#a66838'); // Ladder
      // Lookout deck
      px(ctx, 4, 12, 28, 7, '#4a250e');
      px(ctx, 5, 13, 26, 5, '#c7874e');
      // Pointed canopy roof
      px(ctx, 3, 5, 30, 6, '#1e3a8a');
      px(ctx, 7, 2, 22, 5, '#3b82f6');
      // Brass telescope & ringing bell
      px(ctx, 22, 9, 8, 3, '#facc15');
      px(ctx, 10, 9, 4, 4, af % 2 === 0 ? '#fde047' : '#f59e0b');
    },
    bait_stall: (ctx, af) => {
      // Fragrant Lure & Aroma Stall with glowing lanterns
      px(ctx, 3, 30, 30, 5, 'rgba(10,18,30,0.28)');
      px(ctx, 4, 17, 28, 14, '#4a250e');
      px(ctx, 5, 18, 26, 12, '#b5743e');
      // Colorful striped awning
      px(ctx, 2, 8, 32, 9, '#7c2d12');
      for (let x = 3; x < 33; x += 6) {
        px(ctx, x, 9, 3, 7, '#f59e0b');
        px(ctx, x + 3, 9, 3, 7, '#fef3c7');
      }
      // Aroma jars on counter
      px(ctx, 8, 20, 4, 5, '#f472b6');
      px(ctx, 15, 20, 4, 5, '#4ade80');
      px(ctx, 22, 20, 4, 5, '#c084fc');
      // Glowing lantern hanging
      px(ctx, 16, 4, 4, 5, af % 2 === 0 ? '#fde047' : '#fb923c');
    },
    refuge_hut: (ctx) => {
      // Warm timber Pokémon Adoption / Refuge Hut with heart wreath
      px(ctx, 3, 30, 30, 5, 'rgba(10,18,30,0.32)');
      px(ctx, 2, 9, 32, 10, '#365314');
      px(ctx, 4, 6, 28, 10, '#65a30d');
      px(ctx, 6, 5, 24, 5, '#a3e635');
      px(ctx, 5, 18, 26, 14, '#451a03');
      px(ctx, 6, 19, 24, 12, '#d6a46f');
      // Heart shelter emblem
      px(ctx, 14, 9, 8, 6, '#fef08a');
      px(ctx, 15, 10, 6, 4, '#ef4444');
      // Cozy open shelter arch + bowl
      px(ctx, 13, 21, 10, 10, '#3b1f0c');
      px(ctx, 14, 22, 8, 9, '#fef3c7');
      px(ctx, 8, 27, 4, 3, '#38bdf8');
    },
    photo_cabin: (ctx) => {
      // Charming Photographer's Studio & Album Cabin
      px(ctx, 3, 30, 30, 5, 'rgba(10,18,30,0.32)');
      px(ctx, 2, 8, 32, 11, '#0c4a6e');
      px(ctx, 4, 6, 28, 11, '#0284c7');
      px(ctx, 6, 5, 24, 5, '#38bdf8');
      px(ctx, 5, 18, 26, 14, '#1e293b');
      px(ctx, 6, 19, 24, 12, '#fef9c3');
      // Vintage Camera Sign on roof!
      px(ctx, 12, 9, 12, 7, '#1e293b');
      px(ctx, 15, 10, 6, 5, '#7dd3fc');
      px(ctx, 17, 11, 2, 2, '#ffffff');
      px(ctx, 21, 8, 2, 2, '#fde047');
      px(ctx, 8, 22, 9, 6, '#334155');
      px(ctx, 9, 23, 7, 4, '#bae6fd');
      px(ctx, 20, 22, 7, 9, '#78350f');
    },
    market_stall: (ctx) => {
      // Striped Exchange & Surplus Market Stall
      px(ctx, 3, 30, 30, 5, 'rgba(10,18,30,0.30)');
      px(ctx, 4, 17, 28, 14, '#3b1f0c');
      px(ctx, 5, 18, 26, 12, '#a86936');
      // Red & white market awning
      px(ctx, 2, 7, 32, 10, '#7f1d1d');
      for (let x = 3; x < 33; x += 6) {
        px(ctx, x, 8, 3, 8, '#ef4444');
        px(ctx, x + 3, 8, 3, 8, '#ffffff');
      }
      // Coin banner & crates of goods
      px(ctx, 15, 4, 6, 5, '#ffd026');
      px(ctx, 7, 20, 6, 5, '#4ade80');
      px(ctx, 15, 20, 6, 5, '#facc15');
      px(ctx, 23, 20, 6, 5, '#fb7185');
    },
    pokeball_gachapon: (ctx) => {
      // Iconic Pokéball Daily Gachapon Capsule Machine (36x36)
      px(ctx, 5, 30, 26, 5, 'rgba(10,18,30,0.32)');
      // Red/gold vending pedestal
      px(ctx, 7, 19, 22, 13, '#1e1b4b');
      px(ctx, 8, 20, 20, 11, '#dc2626');
      px(ctx, 10, 22, 16, 3, '#f87171');
      // Golden coin dial + dispenser chute
      px(ctx, 15, 23, 6, 5, '#facc15');
      px(ctx, 17, 24, 2, 3, '#92400e');
      px(ctx, 22, 26, 5, 4, '#0f172a');
      // Giant transparent glass dome filled with colorful Pokéball capsules!
      px(ctx, 7, 4, 22, 16, '#1e293b');
      px(ctx, 8, 5, 20, 14, '#e0f2fe');
      px(ctx, 10, 6, 5, 4, '#ffffff');
      // Mini capsules inside dome
      px(ctx, 10, 11, 5, 5, '#ef4444');
      px(ctx, 10, 14, 5, 2, '#ffffff');
      px(ctx, 16, 12, 5, 5, '#3b82f6');
      px(ctx, 16, 15, 5, 2, '#ffffff');
      px(ctx, 21, 10, 5, 5, '#facc15');
      px(ctx, 21, 13, 5, 2, '#ffffff');
      px(ctx, 14, 7, 5, 5, '#a855f7');
      px(ctx, 14, 10, 5, 2, '#ffffff');
      // Red dome cap with golden star
      px(ctx, 10, 2, 16, 4, '#b91c1c');
      px(ctx, 16, 1, 4, 3, '#fde047');
    },
    rescue_raffle: (ctx) => {
      // Mystery Egg Rescue Raffle Booth (36x36)
      px(ctx, 3, 30, 30, 5, 'rgba(10,18,30,0.30)');
      px(ctx, 4, 17, 28, 14, '#311b47');
      px(ctx, 5, 18, 26, 12, '#6d28d9');
      px(ctx, 6, 19, 24, 3, '#8b5cf6');
      // Purple & gold striped awning
      px(ctx, 2, 7, 32, 10, '#1e1b4b');
      for (let x = 3; x < 33; x += 6) {
        px(ctx, x, 8, 3, 8, '#a855f7');
        px(ctx, x + 3, 8, 3, 8, '#fde047');
      }
      // 3 Patterned Mystery Eggs displayed on cushion
      px(ctx, 8, 20, 5, 7, '#fef3c7');
      px(ctx, 9, 22, 2, 2, '#ec4899');
      px(ctx, 15, 19, 6, 8, '#bae6fd');
      px(ctx, 17, 21, 2, 3, '#f59e0b');
      px(ctx, 23, 20, 5, 7, '#bbf7d0');
      px(ctx, 24, 22, 2, 2, '#8b5cf6');
    },
    music_stage: (ctx) => {
      // Sanctuary Music Stage (36x36)
      px(ctx, 3, 30, 30, 5, 'rgba(10,18,30,0.30)');
      px(ctx, 3, 18, 30, 13, '#4a250e');
      px(ctx, 4, 19, 28, 11, '#c2834b');
      px(ctx, 5, 20, 26, 2, '#e2a96f');
      // Back arch with string lights + musical note emblem
      px(ctx, 5, 6, 3, 14, '#5c3317');
      px(ctx, 28, 6, 3, 14, '#5c3317');
      px(ctx, 4, 5, 28, 4, '#db2777');
      px(ctx, 8, 6, 2, 2, '#fde047');
      px(ctx, 17, 6, 2, 2, '#38bdf8');
      px(ctx, 26, 6, 2, 2, '#4ade80');
      // Cute mic & speaker on stage
      px(ctx, 17, 13, 2, 9, '#cbd5e1');
      px(ctx, 16, 11, 4, 3, '#facc15');
      px(ctx, 9, 21, 5, 6, '#1e293b');
      px(ctx, 22, 21, 5, 6, '#1e293b');
    },
  };

  if (facilityDrawers[propId]) {
    const c = makeCanvas(36, 36, (ctx) => facilityDrawers[propId](ctx, timeBucket));
    tileCache.set(key, c);
    return c;
  }

  // Standard 1x1 Props (20x20 high-craft pixel art matching reference rocks, barrels, crates!)
  const c = makeCanvas(20, 20, (ctx) => {
    switch (propId) {
      case 'rock_small':
      case 'rock_big': {
        // Chunky cracked 3D blue-grey boulder (IDENTICAL to Reference Images 1–6!)
        const pad = propId === 'rock_big' ? 1 : 3;
        const w = 20 - pad * 2;
        const h = 20 - pad * 2;
        px(ctx, pad + 1, 16, w - 2, 3, 'rgba(10, 18, 30, 0.30)');
        // Rounded pixel boulder silhouette
        px(ctx, pad + 3, pad, w - 6, h, '#303848');
        px(ctx, pad + 1, pad + 2, w - 2, h - 4, '#303848');
        px(ctx, pad, pad + 4, w, h - 8, '#303848');
        // Deep lower shadow stone
        px(ctx, pad + 3, pad + 1, w - 6, h - 2, '#626c80');
        px(ctx, pad + 1, pad + 3, w - 2, h - 6, '#626c80');
        // Main mid-tone stone
        px(ctx, pad + 3, pad + 1, w - 6, h - 5, '#8690a3');
        px(ctx, pad + 2, pad + 3, w - 4, h - 8, '#8690a3');
        // Bright sunlit top-left facet
        px(ctx, pad + 4, pad + 2, Math.max(4, w - 10), Math.max(3, h - 11), '#aeb8c9');
        px(ctx, pad + 5, pad + 2, 3, 2, '#ced6e6');
        // Crisp diagonal rock crack
        px(ctx, pad + 6, pad + 5, 1, 3, '#3b4354');
        px(ctx, pad + 7, pad + 7, 2, 2, '#3b4354');
        px(ctx, pad + 9, pad + 8, 2, 1, '#3b4354');
        if (propId === 'rock_small') {
          px(ctx, pad + 10, pad + 10, 2, 2, '#49b550'); // touch of moss
        }
        break;
      }
      case 'barrel':
        // Detailed curved wooden barrel with iron bands (Matches Reference Image 2!)
        px(ctx, 4, 16, 12, 3, 'rgba(10, 18, 30, 0.30)');
        px(ctx, 4, 2, 12, 16, '#331c0d');
        px(ctx, 3, 4, 14, 12, '#331c0d');
        // Wood body staves
        px(ctx, 4, 4, 12, 12, '#9e6232');
        px(ctx, 5, 3, 10, 14, '#b5743e');
        px(ctx, 6, 3, 4, 14, '#cf8e55');
        px(ctx, 13, 4, 2, 12, '#7d4b24');
        // Top barrel rim
        px(ctx, 5, 2, 10, 3, '#522e14');
        px(ctx, 6, 3, 8, 1, '#d99e66');
        // Two steel hoops with specular shine
        px(ctx, 3, 6, 14, 2, '#3d4759');
        px(ctx, 5, 6, 4, 1, '#94a3b8');
        px(ctx, 3, 13, 14, 2, '#3d4759');
        px(ctx, 5, 13, 4, 1, '#94a3b8');
        break;
      case 'crate':
        // Chunky wooden supply crate with bright front emblem (Matches Reference Images 2, 3, 5, 6!)
        px(ctx, 3, 16, 14, 3, 'rgba(10, 18, 30, 0.30)');
        px(ctx, 2, 2, 16, 16, '#361e0e');
        // Outer wooden frame
        px(ctx, 3, 3, 14, 14, '#b5743e');
        px(ctx, 3, 3, 14, 2, '#dba065');
        px(ctx, 3, 15, 14, 2, '#7d4a22');
        // Inner inset panel
        px(ctx, 5, 5, 10, 10, '#593317');
        px(ctx, 6, 6, 8, 8, '#e8e2d5');
        // Crisp Poké/gem emblem in center of crate
        px(ctx, 8, 8, 4, 4, '#2563eb');
        px(ctx, 9, 9, 2, 2, '#93c5fd');
        // Corner metal rivets
        px(ctx, 4, 4, 1, 1, '#475569');
        px(ctx, 15, 4, 1, 1, '#475569');
        px(ctx, 4, 15, 1, 1, '#475569');
        px(ctx, 15, 15, 1, 1, '#475569');
        break;
      case 'cactus':
        px(ctx, 5, 16, 10, 3, 'rgba(10, 18, 30, 0.28)');
        px(ctx, 7, 3, 6, 14, '#103b1e');
        px(ctx, 8, 4, 4, 12, '#2ea84b');
        px(ctx, 9, 4, 2, 11, '#5cd669');
        // Left arm
        px(ctx, 3, 7, 4, 6, '#103b1e');
        px(ctx, 4, 8, 3, 4, '#3ec456');
        // Right arm
        px(ctx, 13, 6, 4, 6, '#103b1e');
        px(ctx, 13, 7, 3, 4, '#3ec456');
        // Yellow desert bloom on top
        px(ctx, 8, 1, 4, 3, '#ffd026');
        px(ctx, 9, 2, 2, 1, '#fff8b8');
        break;
      case 'bush':
      case 'flower_bush':
        px(ctx, 2, 15, 16, 3, 'rgba(10, 18, 30, 0.28)');
        px(ctx, 2, 5, 16, 12, '#10381b');
        px(ctx, 3, 6, 14, 10, '#1f6e30');
        px(ctx, 4, 5, 12, 8, '#38a848');
        px(ctx, 5, 6, 9, 4, '#6cd65c');
        if (propId === 'flower_bush') {
          drawCrossFlower(ctx, 6, 10, '#ff8cb8', '#fff07c');
          drawCrossFlower(ctx, 13, 8, '#ffe047', '#ff9800');
          drawCrossFlower(ctx, 11, 13, '#ffffff', '#60a5fa');
        }
        break;
      case 'autumn_bush':
        px(ctx, 2, 15, 16, 3, 'rgba(10, 18, 30, 0.28)');
        px(ctx, 2, 5, 16, 12, '#4a170a');
        px(ctx, 3, 6, 14, 10, '#9c2d14');
        px(ctx, 4, 5, 12, 8, '#d95e1a');
        px(ctx, 5, 6, 9, 4, '#f59e0b');
        px(ctx, 6, 10, 2, 2, '#fde047');
        px(ctx, 13, 9, 2, 2, '#ef4444');
        break;
      case 'snow_rock':
        // Glacial ice crystal cluster
        px(ctx, 3, 16, 14, 3, 'rgba(10, 25, 45, 0.26)');
        px(ctx, 7, 2, 6, 15, '#1e3a5f');
        px(ctx, 8, 3, 4, 13, '#7dd3fc');
        px(ctx, 9, 3, 2, 11, '#e0f7ff');
        px(ctx, 3, 7, 5, 10, '#1e3a5f');
        px(ctx, 4, 8, 3, 8, '#38bdf8');
        px(ctx, 4, 8, 1, 6, '#bae6fd');
        px(ctx, 12, 6, 5, 11, '#1e3a5f');
        px(ctx, 13, 7, 3, 9, '#38bdf8');
        px(ctx, 13, 7, 1, 7, '#e0f7ff');
        break;
      case 'volcanic_vent': {
        const glow = timeBucket % 2 === 0;
        px(ctx, 2, 15, 16, 3, 'rgba(10, 12, 18, 0.36)');
        px(ctx, 2, 6, 16, 11, '#1f171a');
        px(ctx, 3, 7, 14, 9, '#4a3538');
        px(ctx, 4, 7, 12, 4, '#6b4f54');
        px(ctx, 6, 5, 8, 5, '#1f171a');
        px(ctx, 7, 6, 6, 4, '#dc2626');
        px(ctx, 8, 6, 4, 3, glow ? '#f97316' : '#facc15');
        px(ctx, 9, 7, 2, 1, '#fef08a');
        px(ctx, 6, 11, 2, 3, '#ea580c');
        px(ctx, 12, 10, 2, 3, '#f97316');
        break;
      }
      case 'mushrooms':
        px(ctx, 3, 15, 14, 3, 'rgba(10, 18, 30, 0.24)');
        px(ctx, 5, 11, 5, 5, '#3b2414');
        px(ctx, 6, 11, 3, 4, '#f8fafc');
        px(ctx, 2, 5, 11, 7, '#5c1018');
        px(ctx, 3, 6, 9, 5, '#ef4444');
        px(ctx, 4, 6, 7, 2, '#ff7373');
        px(ctx, 5, 7, 2, 2, '#ffffff');
        px(ctx, 9, 9, 2, 1, '#ffffff');
        px(ctx, 13, 13, 3, 3, '#f8fafc');
        px(ctx, 11, 9, 7, 4, '#dc2626');
        px(ctx, 13, 10, 2, 1, '#ffffff');
        break;
      case 'lilypad':
        px(ctx, 2, 5, 16, 11, '#125225');
        px(ctx, 3, 6, 14, 9, '#39b54a');
        px(ctx, 4, 7, 10, 4, '#66d668');
        px(ctx, 13, 9, 5, 2, '#3c86e0');
        px(ctx, 7, 7, 5, 5, '#ff85b3');
        px(ctx, 8, 8, 3, 3, '#ffe066');
        break;
      case 'bench':
        px(ctx, 1, 16, 18, 3, 'rgba(10, 18, 30, 0.28)');
        px(ctx, 1, 5, 18, 5, '#361e0e');
        px(ctx, 2, 6, 16, 3, '#c78348');
        px(ctx, 2, 6, 16, 1, '#e6a86c');
        px(ctx, 1, 10, 18, 4, '#361e0e');
        px(ctx, 2, 11, 16, 2, '#d9985c');
        px(ctx, 3, 14, 3, 3, '#2d3748');
        px(ctx, 14, 14, 3, 3, '#2d3748');
        break;
      case 'lamp_post':
        px(ctx, 6, 16, 8, 3, 'rgba(10, 18, 30, 0.28)');
        px(ctx, 8, 6, 4, 11, '#1e293b');
        px(ctx, 9, 6, 2, 10, '#475569');
        px(ctx, 6, 15, 8, 2, '#1e293b');
        px(ctx, 5, 1, 10, 7, '#1e293b');
        px(ctx, 6, 2, 8, 5, '#ffe047');
        px(ctx, 7, 3, 4, 3, '#ffffff');
        break;
      case 'campfire': {
        const f = timeBucket % 2 === 0;
        px(ctx, 2, 14, 16, 4, '#3b4354');
        px(ctx, 4, 13, 12, 4, '#78350f');
        px(ctx, 4, 7, 12, 7, '#ea580c');
        px(ctx, 6, f ? 4 : 6, 8, 8, '#f59e0b');
        px(ctx, 7, f ? 6 : 4, 6, 6, '#fef08a');
        px(ctx, f ? 6 : 12, 2, 2, 2, '#fde047');
        break;
      }
      case 'pet_bed':
        px(ctx, 1, 15, 18, 3, 'rgba(10, 18, 30, 0.25)');
        px(ctx, 1, 5, 18, 11, '#5e141a');
        px(ctx, 2, 6, 16, 9, '#e53935');
        px(ctx, 4, 8, 12, 5, '#fff3c4');
        px(ctx, 5, 9, 10, 3, '#ffe082');
        break;
      case 'feeder_bowl':
        px(ctx, 2, 15, 16, 3, 'rgba(10, 18, 30, 0.25)');
        px(ctx, 2, 8, 16, 8, '#361e0e');
        px(ctx, 3, 9, 14, 6, '#bd763a');
        px(ctx, 4, 6, 4, 4, '#ef4444');
        px(ctx, 8, 5, 4, 4, '#3b82f6');
        px(ctx, 12, 6, 4, 4, '#facc15');
        break;
      case 'flower_pot':
        px(ctx, 4, 11, 12, 7, '#5c200b');
        px(ctx, 5, 12, 10, 5, '#d95b26');
        px(ctx, 5, 7, 10, 5, '#248a3b');
        drawCrossFlower(ctx, 7, 6, '#ff688c', '#fff07c');
        drawCrossFlower(ctx, 13, 7, '#ffe047', '#f97316');
        break;
      case 'signpost':
        px(ctx, 8, 10, 4, 8, '#361e0e');
        px(ctx, 9, 10, 2, 7, '#9e6232');
        px(ctx, 2, 3, 16, 8, '#361e0e');
        px(ctx, 3, 4, 14, 6, '#dfa262');
        px(ctx, 5, 6, 9, 1, '#5c3317');
        px(ctx, 5, 8, 6, 1, '#5c3317');
        break;
      case 'plush_pikachu':
        px(ctx, 4, 16, 12, 3, 'rgba(10, 18, 30, 0.25)');
        px(ctx, 4, 2, 3, 5, '#1e293b');
        px(ctx, 13, 2, 3, 5, '#1e293b');
        px(ctx, 4, 5, 3, 2, '#facc15');
        px(ctx, 13, 5, 3, 2, '#facc15');
        px(ctx, 4, 6, 12, 11, '#5c3409');
        px(ctx, 5, 7, 10, 9, '#ffda29');
        px(ctx, 6, 11, 2, 2, '#ef4444');
        px(ctx, 12, 11, 2, 2, '#ef4444');
        px(ctx, 7, 9, 2, 2, '#1e293b');
        px(ctx, 11, 9, 2, 2, '#1e293b');
        break;
      case 'plush_eevee':
        px(ctx, 4, 16, 12, 3, 'rgba(10, 18, 30, 0.25)');
        px(ctx, 3, 2, 4, 5, '#5c2d10');
        px(ctx, 13, 2, 4, 5, '#5c2d10');
        px(ctx, 4, 6, 12, 11, '#4a250e');
        px(ctx, 5, 7, 10, 9, '#c27b43');
        px(ctx, 5, 12, 10, 4, '#fff4d2');
        px(ctx, 7, 9, 2, 2, '#1e293b');
        px(ctx, 11, 9, 2, 2, '#1e293b');
        break;
      case 'plush_snorlax':
        px(ctx, 2, 16, 16, 3, 'rgba(10, 18, 30, 0.28)');
        px(ctx, 2, 3, 16, 14, '#162f4a');
        px(ctx, 3, 4, 14, 12, '#2b7a8c');
        px(ctx, 5, 8, 10, 7, '#fff4d2');
        px(ctx, 6, 5, 8, 4, '#fff4d2');
        px(ctx, 7, 7, 2, 1, '#1e293b');
        px(ctx, 11, 7, 2, 1, '#1e293b');
        break;
      case 'plush_pokeball':
        px(ctx, 3, 16, 14, 3, 'rgba(10, 18, 30, 0.25)');
        px(ctx, 3, 3, 14, 14, '#111827');
        px(ctx, 4, 4, 12, 5, '#ef4444');
        px(ctx, 4, 11, 12, 5, '#f8fafc');
        px(ctx, 8, 8, 4, 4, '#111827');
        px(ctx, 9, 9, 2, 2, '#ffffff');
        break;
      case 'berry_bush':
        px(ctx, 2, 15, 16, 3, 'rgba(10, 18, 30, 0.28)');
        px(ctx, 2, 5, 16, 12, '#0f361a');
        px(ctx, 3, 6, 14, 10, '#227536');
        px(ctx, 4, 5, 12, 7, '#3ab54d');
        px(ctx, 5, 8, 2, 2, '#3b82f6');
        px(ctx, 12, 7, 2, 2, '#ef4444');
        px(ctx, 9, 12, 2, 2, '#3b82f6');
        px(ctx, 14, 11, 2, 2, '#facc15');
        break;
      case 'rose_bush':
        px(ctx, 2, 15, 16, 3, 'rgba(10, 18, 30, 0.28)');
        px(ctx, 2, 5, 16, 12, '#0f3318');
        px(ctx, 3, 6, 14, 10, '#1e6b31');
        px(ctx, 5, 7, 3, 3, '#e11d48');
        px(ctx, 11, 6, 3, 3, '#f43f5e');
        px(ctx, 8, 11, 3, 3, '#be123c');
        px(ctx, 13, 11, 2, 2, '#fb7185');
        break;
      case 'lavender_bush':
        px(ctx, 3, 15, 14, 3, 'rgba(10, 18, 30, 0.25)');
        px(ctx, 4, 11, 12, 6, '#237037');
        px(ctx, 5, 4, 2, 8, '#a855f7');
        px(ctx, 9, 3, 2, 9, '#c084fc');
        px(ctx, 13, 5, 2, 7, '#9333ea');
        break;
      case 'fern_bush':
        px(ctx, 2, 14, 16, 3, 'rgba(10, 18, 30, 0.24)');
        px(ctx, 3, 7, 14, 9, '#0d3b22');
        px(ctx, 2, 9, 7, 4, '#279e54');
        px(ctx, 11, 9, 7, 4, '#279e54');
        px(ctx, 6, 4, 8, 8, '#4ade80');
        break;
      case 'sunflower_patch':
        px(ctx, 4, 15, 12, 3, 'rgba(10, 18, 30, 0.24)');
        px(ctx, 6, 9, 2, 8, '#228b3b');
        px(ctx, 12, 10, 2, 7, '#228b3b');
        px(ctx, 4, 4, 6, 6, '#facc15');
        px(ctx, 6, 6, 2, 2, '#78350f');
        px(ctx, 10, 6, 6, 6, '#fde047');
        px(ctx, 12, 8, 2, 2, '#78350f');
        break;
      case 'wheat_bale':
        px(ctx, 2, 15, 16, 3, 'rgba(10, 18, 30, 0.28)');
        px(ctx, 2, 5, 16, 11, '#5c3c09');
        px(ctx, 3, 6, 14, 9, '#eab308');
        px(ctx, 3, 6, 14, 3, '#fde047');
        px(ctx, 6, 6, 1, 9, '#b45309');
        px(ctx, 13, 6, 1, 9, '#b45309');
        break;
      case 'scarecrow':
        px(ctx, 8, 11, 4, 7, '#5c3317');
        px(ctx, 2, 8, 16, 2, '#9e6232');
        px(ctx, 6, 7, 8, 6, '#2563eb');
        px(ctx, 7, 3, 6, 5, '#f5d08a');
        px(ctx, 5, 2, 10, 2, '#d97706');
        px(ctx, 8, 5, 1, 1, '#1e293b');
        px(ctx, 11, 5, 1, 1, '#1e293b');
        break;
      case 'water_trough':
        px(ctx, 1, 15, 18, 3, 'rgba(10, 18, 30, 0.25)');
        px(ctx, 1, 6, 18, 10, '#3b1f0c');
        px(ctx, 2, 7, 16, 8, '#9e6232');
        px(ctx, 4, 8, 12, 5, '#38bdf8');
        px(ctx, 5, 9, 5, 2, '#bae6fd');
        break;
      case 'well_stone':
        px(ctx, 3, 16, 14, 3, 'rgba(10, 18, 30, 0.30)');
        px(ctx, 3, 10, 14, 7, '#334155');
        px(ctx, 4, 11, 12, 5, '#94a3b8');
        px(ctx, 5, 11, 10, 2, '#38bdf8');
        px(ctx, 5, 5, 2, 6, '#78350f');
        px(ctx, 13, 5, 2, 6, '#78350f');
        px(ctx, 2, 2, 16, 4, '#991b1b');
        px(ctx, 4, 1, 12, 2, '#ef4444');
        break;
      case 'swing_wood':
        px(ctx, 3, 16, 14, 3, 'rgba(10, 18, 30, 0.25)');
        px(ctx, 3, 3, 2, 14, '#5c3317');
        px(ctx, 15, 3, 2, 14, '#5c3317');
        px(ctx, 3, 3, 14, 2, '#8c5328');
        px(ctx, 7, 5, 1, 8, '#cbd5e1');
        px(ctx, 12, 5, 1, 8, '#cbd5e1');
        px(ctx, 6, 12, 8, 3, '#d97706');
        break;
      case 'lantern_sakura':
        px(ctx, 7, 16, 6, 3, 'rgba(10,18,30,0.25)');
        px(ctx, 9, 8, 2, 10, '#5c3317');
        px(ctx, 6, 3, 8, 6, '#be185d');
        px(ctx, 7, 4, 6, 4, '#fbcfe8');
        px(ctx, 8, 5, 4, 2, '#fff1f2');
        break;
      case 'lantern_stone':
        px(ctx, 6, 16, 8, 3, 'rgba(10,18,30,0.25)');
        px(ctx, 7, 11, 6, 6, '#64748b');
        px(ctx, 6, 6, 8, 6, '#94a3b8');
        px(ctx, 8, 7, 4, 4, '#fde047');
        px(ctx, 4, 3, 12, 4, '#475569');
        break;
      case 'park_bench_fancy':
        px(ctx, 2, 15, 16, 3, 'rgba(10,18,30,0.25)');
        px(ctx, 3, 7, 14, 4, '#1e293b');
        px(ctx, 4, 8, 12, 2, '#d97706');
        px(ctx, 2, 11, 16, 3, '#334155');
        px(ctx, 3, 12, 14, 2, '#b45309');
        px(ctx, 4, 14, 2, 3, '#1e293b');
        px(ctx, 14, 14, 2, 3, '#1e293b');
        break;
      case 'mailbox':
        px(ctx, 7, 16, 6, 3, 'rgba(10,18,30,0.25)');
        px(ctx, 9, 10, 2, 8, '#5c3317');
        px(ctx, 5, 4, 10, 7, '#b91c1c');
        px(ctx, 6, 5, 8, 5, '#ef4444');
        px(ctx, 14, 5, 2, 4, '#fde047');
        break;
      case 'birdbath':
        px(ctx, 5, 16, 10, 3, 'rgba(10,18,30,0.25)');
        px(ctx, 8, 10, 4, 7, '#94a3b8');
        px(ctx, 3, 5, 14, 6, '#cbd5e1');
        px(ctx, 5, 6, 10, 3, '#38bdf8');
        px(ctx, 12, 4, 3, 3, '#60a5fa');
        break;
      case 'tree_lemon':
      case 'tree_orange': {
        px(ctx, 4, 16, 12, 3, 'rgba(10,18,30,0.25)');
        px(ctx, 8, 11, 4, 7, '#6b3b18');
        px(ctx, 3, 2, 14, 11, '#166534');
        px(ctx, 4, 3, 12, 9, '#22c55e');
        const fruit = propId === 'tree_lemon' ? '#fde047' : '#fb923c';
        px(ctx, 5, 5, 3, 3, fruit);
        px(ctx, 11, 4, 3, 3, fruit);
        px(ctx, 8, 8, 3, 3, fruit);
        break;
      }
      case 'tree_wisteria':
        px(ctx, 4, 16, 12, 3, 'rgba(10,18,30,0.25)');
        px(ctx, 8, 11, 4, 7, '#5c3317');
        px(ctx, 2, 2, 16, 10, '#6b21a8');
        px(ctx, 3, 3, 14, 8, '#a855f7');
        px(ctx, 4, 9, 3, 5, '#d8b4fe');
        px(ctx, 9, 10, 3, 5, '#e9d5ff');
        px(ctx, 13, 9, 3, 5, '#c084fc');
        break;
      case 'tree_crystal':
        px(ctx, 4, 16, 12, 3, 'rgba(10,18,30,0.25)');
        px(ctx, 8, 11, 4, 7, '#0369a1');
        px(ctx, 3, 2, 14, 11, '#0284c7');
        px(ctx, 4, 3, 12, 9, '#38bdf8');
        px(ctx, 6, 4, 6, 4, '#e0f2fe');
        break;
      case 'tulip_patch':
        px(ctx, 2, 12, 16, 5, '#15803d');
        px(ctx, 4, 6, 3, 5, '#ef4444');
        px(ctx, 9, 5, 3, 5, '#fde047');
        px(ctx, 14, 7, 3, 5, '#a855f7');
        px(ctx, 5, 11, 1, 5, '#22c55e');
        px(ctx, 10, 10, 1, 6, '#22c55e');
        px(ctx, 15, 12, 1, 4, '#22c55e');
        break;
      case 'hydrangea_bush':
        px(ctx, 3, 14, 14, 4, '#166534');
        px(ctx, 2, 6, 16, 10, '#1d4ed8');
        px(ctx, 4, 5, 6, 6, '#60a5fa');
        px(ctx, 10, 6, 6, 6, '#93c5fd');
        px(ctx, 7, 9, 6, 5, '#38bdf8');
        break;
      case 'glow_mushrooms':
        px(ctx, 3, 15, 14, 3, 'rgba(56,189,248,0.35)');
        px(ctx, 5, 10, 3, 6, '#e0f2fe');
        px(ctx, 3, 6, 7, 5, '#06b6d4');
        px(ctx, 5, 7, 2, 2, '#cffafe');
        px(ctx, 12, 11, 3, 5, '#f3e8ff');
        px(ctx, 10, 8, 7, 4, '#a855f7');
        px(ctx, 13, 9, 2, 1, '#f5d0fe');
        break;
      case 'moss_boulder':
        px(ctx, 2, 15, 16, 3, 'rgba(10,18,30,0.28)');
        px(ctx, 2, 5, 16, 12, '#475569');
        px(ctx, 3, 6, 14, 9, '#64748b');
        px(ctx, 4, 5, 11, 5, '#22c55e');
        px(ctx, 6, 4, 7, 3, '#4ade80');
        break;
      case 'zen_rocks':
        px(ctx, 4, 15, 12, 3, 'rgba(10,18,30,0.25)');
        px(ctx, 3, 11, 14, 5, '#64748b');
        px(ctx, 5, 7, 10, 4, '#94a3b8');
        px(ctx, 7, 4, 6, 3, '#cbd5e1');
        break;
      case 'crystal_cluster':
        px(ctx, 4, 15, 12, 3, 'rgba(168,85,247,0.35)');
        px(ctx, 7, 3, 6, 13, '#7e22ce');
        px(ctx, 8, 4, 4, 11, '#c084fc');
        px(ctx, 3, 8, 5, 8, '#9333ea');
        px(ctx, 12, 7, 5, 9, '#a855f7');
        px(ctx, 9, 5, 2, 4, '#f3e8ff');
        break;
      case 'reed_patch':
        px(ctx, 4, 6, 2, 12, '#16a34a');
        px(ctx, 9, 4, 2, 14, '#15803d');
        px(ctx, 14, 7, 2, 11, '#22c55e');
        px(ctx, 4, 5, 2, 3, '#78350f');
        px(ctx, 9, 3, 2, 4, '#92400e');
        px(ctx, 14, 6, 2, 3, '#78350f');
        break;
      case 'statue_pikachu':
        px(ctx, 4, 15, 12, 4, '#64748b');
        px(ctx, 6, 7, 8, 9, '#fde047');
        px(ctx, 5, 2, 3, 6, '#facc15');
        px(ctx, 12, 2, 3, 6, '#facc15');
        px(ctx, 5, 2, 2, 2, '#1e293b');
        px(ctx, 13, 2, 2, 2, '#1e293b');
        px(ctx, 7, 10, 2, 2, '#ef4444');
        px(ctx, 11, 10, 2, 2, '#ef4444');
        break;
      case 'statue_eevee':
        px(ctx, 4, 15, 12, 4, '#64748b');
        px(ctx, 6, 7, 8, 9, '#b45309');
        px(ctx, 5, 2, 3, 6, '#92400e');
        px(ctx, 12, 2, 3, 6, '#92400e');
        px(ctx, 6, 11, 8, 4, '#fef3c7');
        break;
      case 'wind_chime_post':
        px(ctx, 8, 4, 2, 14, '#78411b');
        px(ctx, 8, 4, 7, 2, '#78411b');
        px(ctx, 12, 6, 4, 4, '#38bdf8');
        px(ctx, 13, 10, 2, 4, '#f472b6');
        break;
      case 'plush_jigglypuff':
        px(ctx, 4, 15, 12, 3, 'rgba(10,18,30,0.22)');
        px(ctx, 4, 5, 12, 11, '#f9a8d4');
        px(ctx, 6, 4, 8, 12, '#fbcfe8');
        px(ctx, 6, 8, 2, 2, '#0284c7');
        px(ctx, 12, 8, 2, 2, '#0284c7');
        break;
      case 'plush_bulbasaur':
        px(ctx, 3, 15, 14, 3, 'rgba(10,18,30,0.22)');
        px(ctx, 4, 8, 12, 8, '#4ade80');
        px(ctx, 6, 4, 8, 6, '#15803d');
        px(ctx, 6, 10, 2, 2, '#ef4444');
        px(ctx, 11, 10, 2, 2, '#ef4444');
        break;
      default:
        px(ctx, 4, 4, 12, 12, '#94a3b8');
        break;
    }
  });

  tileCache.set(key, c);
  return c;
}

// --- 3-STAGE PIXEL-ART CROP SPRITES (TRIGO, HIERBA MENTA, CAÑA, BAYA FRESA, BAYA ESTRELLA, CACAO, BAYA DORADA) ---

export function getCropStageSprite(cropId: string, stage: 0 | 1 | 2): HTMLCanvasElement {
  const key = `crop_v1_${cropId}_${stage}`;
  const hit = tileCache.get(key);
  if (hit) return hit;

  const c = makeCanvas(18, 18, (ctx) => {
    if (stage === 0) {
      // Tiny fresh green sprout shoots
      px(ctx, 5, 12, 2, 3, '#15803d');
      px(ctx, 4, 10, 4, 2, '#4ade80');
      px(ctx, 11, 13, 2, 3, '#15803d');
      px(ctx, 10, 11, 4, 2, '#4ade80');
      return;
    }

    if (cropId === 'trigo') {
      // Golden Wheat Stalks!
      const h = stage === 2 ? 12 : 7;
      const top = 16 - h;
      const stalkCol = stage === 2 ? '#ca8a04' : '#65a30d';
      const headCol = stage === 2 ? '#fde047' : '#a3e635';
      for (const x of [3, 7, 11, 14]) {
        px(ctx, x, top + 3, 2, h - 3, stalkCol);
        px(ctx, x - 1, top, 3, 5, headCol);
        if (stage === 2) px(ctx, x, top - 1, 2, 2, '#fef9c3');
      }
    } else if (cropId === 'cana_azucar') {
      // Tall Segmented Green Sugar Cane!
      const h = stage === 2 ? 14 : 8;
      const top = 16 - h;
      for (const x of [4, 8, 12]) {
        px(ctx, x, top, 2, h, '#22c55e');
        px(ctx, x, top + 3, 2, 1, '#dcfce7');
        px(ctx, x, top + 7, 2, 1, '#dcfce7');
        if (stage === 2) {
          px(ctx, x - 2, top + 1, 2, 2, '#86efac');
          px(ctx, x + 2, top + 2, 2, 2, '#86efac');
        }
      }
    } else if (cropId === 'hierba_menta') {
      // Lush Mint Herb Bush!
      px(ctx, 3, stage === 2 ? 6 : 9, 12, stage === 2 ? 10 : 7, '#047857');
      px(ctx, 4, stage === 2 ? 5 : 8, 10, stage === 2 ? 9 : 6, '#10b981');
      px(ctx, 5, stage === 2 ? 4 : 9, 8, 4, '#6ee7b7');
      if (stage === 2) {
        px(ctx, 5, 7, 2, 2, '#ecfdf5');
        px(ctx, 11, 6, 2, 2, '#ecfdf5');
        px(ctx, 8, 10, 2, 2, '#a7f3d0');
      }
    } else if (cropId === 'fresa_campo') {
      // Berry Bush with bright red strawberries!
      px(ctx, 2, 7, 14, 9, '#166534');
      px(ctx, 4, 5, 10, 9, '#22c55e');
      if (stage === 2) {
        px(ctx, 4, 8, 3, 4, '#ef4444');
        px(ctx, 5, 9, 1, 1, '#fecaca');
        px(ctx, 11, 7, 3, 4, '#f43f5e');
        px(ctx, 7, 11, 3, 4, '#e11d48');
      } else {
        px(ctx, 5, 8, 2, 2, '#ffffff');
        px(ctx, 11, 9, 2, 2, '#ffffff');
      }
    } else if (cropId === 'baya_estrella') {
      // Star Berry Plant (glowing cyan star berries!)
      px(ctx, 3, 7, 12, 9, '#1e3a8a');
      px(ctx, 4, 6, 10, 8, '#16a34a');
      if (stage === 2) {
        px(ctx, 4, 6, 3, 3, '#38bdf8');
        px(ctx, 5, 5, 1, 5, '#bae6fd');
        px(ctx, 11, 7, 3, 3, '#38bdf8');
        px(ctx, 12, 6, 1, 5, '#e0f2fe');
        px(ctx, 8, 11, 3, 3, '#60a5fa');
      } else {
        px(ctx, 6, 8, 2, 2, '#7dd3fc');
        px(ctx, 10, 9, 2, 2, '#7dd3fc');
      }
    } else if (cropId === 'cacao_grano') {
      // Exotic Cacao Pods!
      px(ctx, 7, 5, 4, 11, '#78350f');
      px(ctx, 3, 4, 12, 6, '#15803d');
      if (stage === 2) {
        px(ctx, 4, 9, 4, 5, '#92400e');
        px(ctx, 5, 10, 2, 3, '#d97706');
        px(ctx, 10, 9, 4, 5, '#7c2d12');
        px(ctx, 11, 10, 2, 3, '#ea580c');
      }
    } else {
      // Baya Dorada (Golden Glowing Berry Tree!)
      px(ctx, 3, 6, 12, 10, '#166534');
      px(ctx, 4, 5, 10, 9, '#22c55e');
      if (stage === 2) {
        px(ctx, 4, 6, 4, 4, '#f59e0b');
        px(ctx, 5, 7, 2, 2, '#fef08a');
        px(ctx, 10, 7, 4, 4, '#eab308');
        px(ctx, 11, 8, 2, 2, '#fef9c3');
        px(ctx, 7, 11, 4, 4, '#facc15');
      } else {
        px(ctx, 6, 8, 2, 2, '#fde047');
        px(ctx, 10, 9, 2, 2, '#fde047');
      }
    }
  });

  tileCache.set(key, c);
  return c;
}

export function getCropDataUrl(cropId: string): string {
  const key = `url_crop_${cropId}`;
  const hit = dataUrlCache.get(key);
  if (hit) return hit;
  const url = getCropStageSprite(cropId, 2).toDataURL();
  dataUrlCache.set(key, url);
  return url;
}

// React helper data URLs for crisp UI thumbnails
const dataUrlCache = new Map<string, string>();

export function getPropDataUrl(propId: string, colorId?: FurnitureColorId): string {
  const cId = colorId && colorId !== 'default' ? colorId : 'default';
  const key = `url2_prop_${propId}_${cId}`;
  const hit = dataUrlCache.get(key);
  if (hit) return hit;
  const url = getColoredPropSprite(propId, 0, cId).toDataURL();
  dataUrlCache.set(key, url);
  return url;
}

export function getTerrainDataUrl(id: TerrainId): string {
  const key = `url2_ter_${id}`;
  const hit = dataUrlCache.get(key);
  if (hit) return hit;
  const url = getTerrainTileSprite(id, 0, 0).toDataURL();
  dataUrlCache.set(key, url);
  return url;
}

export function getFenceDataUrl(id: FenceId): string {
  const key = `url2_fen_${id}`;
  const hit = dataUrlCache.get(key);
  if (hit) return hit;
  const url = getFenceTileSprite(id, false, false, true, true).toDataURL();
  dataUrlCache.set(key, url);
  return url;
}

export function getBallDataUrl(id: BallId): string {
  const key = `url2_ball_${id}`;
  const hit = dataUrlCache.get(key);
  if (hit) return hit;
  const c = makeCanvas(16, 16, (ctx) => {
    const top =
      id === 'pokeball'
        ? '#ef4444'
        : id === 'superball'
        ? '#2563eb'
        : id === 'ultraball'
        ? '#1e293b'
        : id === 'lujoball'
        ? '#27272a'
        : '#7c3aed';
    const accent =
      id === 'superball'
        ? '#ef4444'
        : id === 'ultraball'
        ? '#facc15'
        : id === 'lujoball'
        ? '#f59e0b'
        : id === 'masterball'
        ? '#f472b6'
        : null;

    px(ctx, 4, 2, 8, 12, '#0f172a');
    px(ctx, 2, 4, 12, 8, '#0f172a');
    px(ctx, 4, 3, 8, 5, top);
    px(ctx, 3, 4, 10, 4, top);
    if (accent) {
      px(ctx, 4, 4, 2, 2, accent);
      px(ctx, 10, 4, 2, 2, accent);
    }
    px(ctx, 4, 9, 8, 4, '#f8fafc');
    px(ctx, 3, 9, 10, 3, '#f8fafc');
    px(ctx, 3, 7, 10, 2, '#0f172a');
    px(ctx, 6, 6, 4, 4, '#0f172a');
    px(ctx, 7, 7, 2, 2, id === 'lujoball' ? '#fbbf24' : '#ffffff');
    px(ctx, 5, 4, 2, 1, 'rgba(255,255,255,0.65)');
  });
  const url = c.toDataURL();
  dataUrlCache.set(key, url);
  return url;
}

export function getMedicineDataUrl(id: MedicineId): string {
  const key = `url2_med_${id}`;
  const hit = dataUrlCache.get(key);
  if (hit) return hit;
  const c = makeCanvas(16, 16, (ctx) => {
    const col =
      id === 'pocion'
        ? '#a855f7'
        : id === 'superpocion'
        ? '#f43f5e'
        : id === 'curatotal'
        ? '#eab308'
        : id === 'vitamina'
        ? '#22c55e'
        : id === 'tonico_evo'
        ? '#ec4899'
        : '#38bdf8';

    if (id === 'caramelo') {
      px(ctx, 4, 4, 8, 8, '#0f172a');
      px(ctx, 5, 5, 6, 6, col);
      px(ctx, 6, 6, 2, 2, '#e0f2fe');
      px(ctx, 2, 6, 2, 4, '#0284c7');
      px(ctx, 12, 6, 2, 4, '#0284c7');
    } else {
      px(ctx, 6, 2, 4, 3, '#334155');
      px(ctx, 7, 2, 2, 2, '#cbd5e1');
      px(ctx, 4, 5, 8, 9, '#0f172a');
      px(ctx, 5, 6, 6, 7, col);
      px(ctx, 6, 7, 2, 4, 'rgba(255,255,255,0.55)');
      px(ctx, 5, 10, 6, 2, '#f8fafc');
    }
  });
  const url = c.toDataURL();
  dataUrlCache.set(key, url);
  return url;
}

// --- CRISP 24x24 PIXEL-ART INTERACTIVE RESOURCE NODES ON THE FARM MAP ---

export function getResourceNodeSprite(
  kind: ResourceNodeKind,
  ready: boolean,
  animFrame: number
): HTMLCanvasElement {
  const af = ready ? animFrame % 2 : 0;
  const key = `resnode_${kind}_${ready ? 1 : 0}_${af}`;
  const hit = tileCache.get(key);
  if (hit) return hit;

  const c = makeCanvas(24, 24, (ctx) => {
    // Ground contact shadow
    px(ctx, 4, 19, 16, 3, 'rgba(10,18,30,0.32)');

    if (kind === 'cotton_bush') {
      // Bush base + fluffy white cotton puffs & lavender sprigs
      px(ctx, 4, 11, 16, 9, '#14532d');
      px(ctx, 5, 9, 14, 10, '#16a34a');
      px(ctx, 7, 7, 10, 8, '#22c55e');
      if (ready) {
        // Fluffy cotton bolls + purple lavender flowers
        px(ctx, 6, 10, 4, 4, '#f8fafc');
        px(ctx, 7, 11, 2, 2, '#e2e8f0');
        px(ctx, 13, 9, 4, 4, '#ffffff');
        px(ctx, 14, 10, 2, 2, '#cbd5e1');
        px(ctx, 10, 14, 4, 3, '#f8fafc');
        px(ctx, 8, 6, 2, 4, '#c084fc');
        px(ctx, 15, 6, 2, 3, '#a855f7');
        if (af === 1) px(ctx, 11, 4, 2, 2, '#fef08a');
      }
    } else if (kind === 'copper_vein') {
      // Jagged slate rock with glowing copper & rose quartz veins
      px(ctx, 3, 12, 18, 9, '#1e293b');
      px(ctx, 4, 9, 16, 11, '#475569');
      px(ctx, 7, 6, 10, 10, '#64748b');
      px(ctx, 9, 7, 6, 3, '#94a3b8');
      if (ready) {
        // Copper ore chunks
        px(ctx, 6, 13, 4, 3, '#ea580c');
        px(ctx, 7, 13, 2, 1, '#fdba74');
        px(ctx, 13, 14, 4, 3, '#c2410c');
        px(ctx, 14, 14, 2, 1, '#fb923c');
        // Rose quartz & astral gem spikes
        px(ctx, 10, 5, 3, 6, '#f472b6');
        px(ctx, 11, 5, 1, 3, '#fdf2f8');
        px(ctx, 14, 7, 3, 4, '#818cf8');
        if (af === 1) px(ctx, 11, 3, 2, 2, '#ffffff');
      }
    } else if (kind === 'wild_hive') {
      // Tree stump with golden hanging honeycomb hive
      px(ctx, 7, 10, 10, 11, '#451a03');
      px(ctx, 8, 11, 8, 9, '#92400e');
      px(ctx, 4, 4, 16, 8, '#15803d');
      px(ctx, 6, 3, 12, 7, '#22c55e');
      if (ready) {
        // Golden dripping wild honeycomb
        px(ctx, 10, 10, 7, 7, '#78350f');
        px(ctx, 11, 11, 5, 5, '#f59e0b');
        px(ctx, 12, 12, 3, 2, '#fde047');
        px(ctx, 13, 16, 2, 2, '#fbbf24');
        // Buzzing pixel bees
        px(ctx, 5 + af, 7, 2, 2, '#fde047');
        px(ctx, 18 - af, 9, 2, 2, '#facc15');
      }
    } else if (kind === 'clay_bank') {
      // River pool rim with rich terracotta clay & sparkling crystal sand
      px(ctx, 2, 12, 20, 8, '#0369a1');
      px(ctx, 3, 13, 18, 6, '#38bdf8');
      px(ctx, 4, 9, 10, 7, '#7c2d12');
      px(ctx, 5, 10, 8, 5, '#c2410c');
      if (ready) {
        px(ctx, 6, 10, 5, 3, '#ea580c');
        px(ctx, 13, 12, 6, 4, '#bae6fd');
        px(ctx, 14, 13, 4, 2, '#ffffff');
        px(ctx, 8, 15, 4, 3, '#4f46e5');
        if (af === 1) px(ctx, 15, 10, 2, 2, '#e0f2fe');
      }
    } else if (kind === 'silk_tree') {
      // Slender mulberry/silk tree with luminous silk cocoons & gold thread
      px(ctx, 10, 12, 4, 9, '#5c3317');
      px(ctx, 11, 12, 2, 9, '#92400e');
      px(ctx, 4, 4, 16, 10, '#1e3a8a');
      px(ctx, 5, 3, 14, 9, '#4f46e5');
      px(ctx, 7, 4, 10, 6, '#818cf8');
      if (ready) {
        // Silky pearl cocoons hanging from branches
        px(ctx, 6, 11, 3, 4, '#f8fafc');
        px(ctx, 7, 12, 1, 2, '#f0abfc');
        px(ctx, 15, 10, 3, 4, '#fef08a');
        px(ctx, 16, 11, 1, 2, '#f59e0b');
        px(ctx, 11, 8, 3, 3, '#e0f2fe');
        if (af === 1) px(ctx, 7, 2, 2, 2, '#fde047');
      }
    } else {
      // frost_crystal: glistening ice cluster & soft alpine wool tuft
      px(ctx, 4, 13, 16, 7, '#0c4a6e');
      px(ctx, 5, 11, 14, 8, '#0284c7');
      px(ctx, 8, 6, 8, 10, '#38bdf8');
      if (ready) {
        px(ctx, 9, 4, 4, 9, '#bae6fd');
        px(ctx, 10, 4, 2, 6, '#ffffff');
        px(ctx, 14, 8, 4, 6, '#7dd3fc');
        px(ctx, 5, 12, 4, 4, '#fff1f2');
        px(ctx, 6, 13, 2, 2, '#fb7185');
        if (af === 1) px(ctx, 11, 2, 2, 2, '#ffffff');
      }
    }
  });

  tileCache.set(key, c);
  return c;
}

// --- AUTHENTIC CRISP PIXEL-ART HOT-AIR BALLOON MERCHANT SPRITE (40x52) ---

export function getBalloonMerchantSprite(
  primaryColor = '#e11d48',
  animFrame = 0
): HTMLCanvasElement {
  const af = animFrame % 2;
  const key = `pixel_balloon_v2_${primaryColor}_${af}`;
  const hit = tileCache.get(key);
  if (hit) return hit;

  // Derive complementary pixel-art shades cleanly
  const main = primaryColor || '#e11d48';
  const darkOutline = '#1e1b4b';
  const cream = '#fef3c7';
  const gold = '#f59e0b';
  const goldLight = '#fde047';

  const c = makeCanvas(40, 52, (ctx) => {
    // Top fluttering pixel pennant flag
    px(ctx, 19, 0, 2, 4, '#78350f');
    px(ctx, 21, 0, 5, 2, '#facc15');
    px(ctx, 24 + af, 1, 3, 2, '#f43f5e');

    // Classic teardrop hot-air balloon canopy silhouette (dark 1px pixel outline)
    const rows: Array<[number, number, number]> = [
      // [y, halfW, isBand]
      [3, 5, 0],
      [4, 8, 0],
      [5, 10, 0],
      [6, 12, 0],
      [7, 13, 0],
      [8, 14, 0],
      [9, 15, 0],
      [10, 15, 0],
      [11, 16, 0],
      [12, 16, 0],
      [13, 16, 0],
      [14, 16, 1], // Decorative gold trim
      [15, 16, 2], // Pokéball dark belt
      [16, 16, 2],
      [17, 15, 1], // Decorative gold trim
      [18, 15, 0],
      [19, 14, 0],
      [20, 14, 0],
      [21, 13, 0],
      [22, 12, 0],
      [23, 11, 0],
      [24, 10, 0],
      [25, 9, 0],
      [26, 8, 0],
      [27, 7, 0],
      [28, 6, 0],
      [29, 5, 0],
    ];

    // 1. Outline pass
    for (const [y, hw] of rows) {
      px(ctx, 20 - hw - 1, y, hw * 2 + 2, 1, darkOutline);
    }
    px(ctx, 15, 2, 10, 1, darkOutline);
    px(ctx, 15, 30, 10, 1, darkOutline);

    // 2. Paneled silk stripes + pixel shading pass
    for (const [y, hw, band] of rows) {
      for (let dx = -hw; dx < hw; dx++) {
        const x = 20 + dx;
        let col = main;
        if (band === 1) {
          col = dx % 2 === 0 ? goldLight : gold;
        } else if (band === 2) {
          col = '#0f172a';
        } else {
          // Vertical curved gore panels!
          const ratio = dx / Math.max(1, hw);
          if (Math.abs(ratio) < 0.24) {
            col = cream;
          } else if (Math.abs(ratio) < 0.56) {
            col = main;
          } else if (Math.abs(ratio) < 0.78) {
            col = '#fbbf24';
          } else {
            col = main;
          }
          // Subtle right-side shadow & left-side highlight for crisp pixel depth
          if (dx >= hw - 3) {
            col = band === 0 && col === cream ? '#e5d199' : '#6d1633';
          } else if (dx <= -hw + 2 && y >= 6 && y <= 14) {
            col = '#ffffff';
          }
        }
        px(ctx, x, y, 1, 1, col);
      }
    }

    // Center pixel Pokéball crest emblem on the equatorial band
    px(ctx, 17, 13, 6, 6, '#0f172a');
    px(ctx, 18, 14, 4, 2, '#ef4444');
    px(ctx, 18, 16, 4, 2, '#f8fafc');
    px(ctx, 19, 15, 2, 2, '#fde047');

    // Balloon throat skirt
    px(ctx, 15, 30, 10, 2, '#78350f');
    px(ctx, 16, 30, 8, 1, '#b45309');

    // Flickering warm pixel burner flame inside the throat!
    px(ctx, 18, 32, 4, 3, '#f97316');
    px(ctx, 19, 32, 2, 2 + af, '#fef08a');
    if (af === 1) px(ctx, 19, 31, 2, 1, '#ffffff');

    // Taut pixel suspension ropes (4 crisp lines connecting skirt to basket)
    for (let i = 0; i < 8; i++) {
      const ly = 32 + i;
      const lx = 15 + Math.floor(i * 0.22);
      const rx = 24 - Math.floor(i * 0.22);
      px(ctx, lx, ly, 1, 1, '#fde68a');
      px(ctx, rx, ly, 1, 1, '#fde68a');
      if (i % 2 === 0) {
        px(ctx, lx + 2, ly, 1, 1, '#d97706');
        px(ctx, rx - 2, ly, 1, 1, '#d97706');
      }
    }

    // Merchant peeking cheerfully from the basket!
    px(ctx, 17, 36, 6, 4, '#3b0764'); // Merchant cap
    px(ctx, 18, 35, 4, 2, '#a855f7');
    px(ctx, 18, 38, 4, 2, '#fed7aa'); // Face

    // Woven wicker wooden basket with dark pixel outline + sandbags!
    px(ctx, 13, 39, 14, 11, '#291508');
    px(ctx, 14, 40, 12, 9, '#b45309');
    // Basket rim
    px(ctx, 12, 39, 16, 2, '#451a03');
    px(ctx, 13, 40, 14, 1, '#f59e0b');
    // Pixel wicker weave crosshatch
    for (let wy = 42; wy <= 47; wy += 2) {
      for (let wx = 15; wx <= 24; wx += 2) {
        px(ctx, wx + ((wy / 2) % 2), wy, 1, 1, '#78350f');
        px(ctx, wx + 1 - ((wy / 2) % 2), wy, 1, 1, '#d97706');
      }
    }
    // Cute hanging ballast sandbags on both sides of the basket
    px(ctx, 11, 43, 2, 4, '#5c3317');
    px(ctx, 11, 44, 2, 2, '#eab308');
    px(ctx, 27, 43, 2, 4, '#5c3317');
    px(ctx, 27, 44, 2, 2, '#eab308');
  });

  tileCache.set(key, c);
  return c;
}

const PROP_TINT_RGB: Record<Exclude<FurnitureColorId, 'default'>, [number, number, number]> = {
  cream: [248, 240, 220],
  snow: [244, 248, 252],
  sand: [232, 207, 166],
  butter: [252, 224, 118],
  mustard: [226, 168, 41],
  peach: [252, 188, 148],
  tangerine: [251, 146, 60],
  coral: [248, 140, 122],
  blush: [251, 207, 232],
  rose: [244, 152, 188],
  cherry: [204, 62, 86],
  magenta: [236, 72, 153],
  lilac: [216, 180, 254],
  lavender: [188, 156, 244],
  plum: [134, 82, 154],
  indigo: [79, 70, 229],
  sky: [130, 198, 248],
  cobalt: [37, 99, 235],
  navy: [66, 98, 158],
  turquoise: [78, 206, 212],
  teal: [13, 148, 136],
  mint: [116, 228, 182],
  sage: [148, 186, 144],
  olive: [122, 145, 66],
  emerald: [64, 178, 112],
  terracotta: [204, 114, 78],
  mahogany: [136, 52, 42],
  walnut: [152, 100, 68],
  gold: [245, 196, 62],
  charcoal: [92, 102, 124],
  onyx: [45, 49, 66],
};

export function getColoredPropSprite(
  propId: string,
  animFrame = 0,
  colorId?: FurnitureColorId
): HTMLCanvasElement {
  const base = getPropSprite(propId, animFrame);
  if (!colorId || colorId === 'default') return base;
  const key = `prop_tint_${propId}_${animFrame % 2}_${colorId}`;
  const hit = tileCache.get(key);
  if (hit) return hit;

  const rgb = PROP_TINT_RGB[colorId];
  const c = makeCanvas(base.width, base.height, (ctx) => {
    ctx.drawImage(base, 0, 0);
    const img = ctx.getImageData(0, 0, base.width, base.height);
    const d = img.data;
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] < 40) continue;
      const lum = (d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114) / 255;
      // Preserve crisp dark pixel-art outlines
      if (lum < 0.22) continue;
      const blend = 0.56;
      const tr = rgb[0] * (0.45 + lum * 0.72);
      const tg = rgb[1] * (0.45 + lum * 0.72);
      const tb = rgb[2] * (0.45 + lum * 0.72);
      d[i] = Math.min(255, Math.round(d[i] * (1 - blend) + tr * blend));
      d[i + 1] = Math.min(255, Math.round(d[i + 1] * (1 - blend) + tg * blend));
      d[i + 2] = Math.min(255, Math.round(d[i + 2] * (1 - blend) + tb * blend));
    }
    ctx.putImageData(img, 0, 0);
  });

  tileCache.set(key, c);
  return c;
}

export function getPoopSprite(animFrame = 0): HTMLCanvasElement {
  const af = animFrame % 2;
  const key = `poop_spr_${af}`;
  const hit = tileCache.get(key);
  if (hit) return hit;

  const c = makeCanvas(16, 16, (ctx) => {
    // Soft ground shadow
    px(ctx, 3, 13, 10, 2, 'rgba(15, 23, 42, 0.3)');
    // Crisp dark outline swirl
    px(ctx, 7, 4, 2, 2, '#2d160a');
    px(ctx, 5, 6, 6, 3, '#2d160a');
    px(ctx, 3, 9, 10, 5, '#2d160a');
    // Warm chocolate brown tiers + cute highlight
    px(ctx, 7, 5, 2, 1, '#9c5a2c');
    px(ctx, 6, 7, 4, 2, '#7c431d');
    px(ctx, 6, 7, 2, 1, '#b56e3a');
    px(ctx, 4, 10, 8, 3, '#6b3716');
    px(ctx, 4, 10, 5, 1, '#9c5a2c');
    px(ctx, 5, 11, 2, 1, '#c98249');
    // Subtle animated green stink wisps above
    px(ctx, 4, af === 0 ? 2 : 1, 1, 2, '#84cc16');
    px(ctx, 11, af === 0 ? 1 : 2, 1, 2, '#a3e635');
    px(ctx, 8, af === 0 ? 1 : 0, 1, 2, '#bef264');
  });

  tileCache.set(key, c);
  return c;
}
