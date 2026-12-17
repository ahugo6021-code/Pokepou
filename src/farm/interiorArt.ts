import type { FurnitureColorId, HouseFloorId, HouseWallId } from './types';

// Cozy warm pixel-art interior furniture, floors & wallpapers directly inspired by
// the user's Penzilla 16x16 cozy home reference screenshots (dark-brown outlines,
// olive-green sofas, warm walnut/oak wood, crackling fireplace, lavender bathtub,
// retro kitchen, framed paintings, potted plants, fishbowl, rugs, grandfather clock).

const cache = new Map<string, HTMLCanvasElement>();
const urlCache = new Map<string, string>();

function makeCanvas(w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  draw(ctx);
  return c;
}

function px(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, col: string) {
  ctx.fillStyle = col;
  ctx.fillRect(x, y, w, h);
}

const OUT = '#361f18'; // signature warm dark-brown outline matching the Penzilla cozy style

// --- FLOOR TILES (16x16) ---

export function getHouseFloorSprite(id: HouseFloorId): HTMLCanvasElement {
  const key = `hf_${id}`;
  const hit = cache.get(key);
  if (hit) return hit;

  const c = makeCanvas(16, 16, (ctx) => {
    if (id === 'warm_oak' || id === 'dark_walnut' || id === 'sage_planks') {
      const p =
        id === 'warm_oak'
          ? { base: '#be834e', hi: '#d49a62', sh: '#9e6839', seam: '#754825' }
          : id === 'dark_walnut'
          ? { base: '#6e472d', hi: '#82573a', sh: '#573620', seam: '#3b2314' }
          : { base: '#8da37d', hi: '#a3b893', sh: '#738764', seam: '#556649' };
      px(ctx, 0, 0, 16, 16, p.base);
      for (let y = 0; y < 16; y += 4) {
        px(ctx, 0, y, 16, 1, p.seam);
        px(ctx, 0, y + 1, 16, 1, p.hi);
        px(ctx, 0, y + 3, 16, 1, p.sh);
      }
      px(ctx, 7, 0, 1, 4, p.seam);
      px(ctx, 13, 4, 1, 4, p.seam);
      px(ctx, 4, 8, 1, 4, p.seam);
      px(ctx, 10, 12, 1, 4, p.seam);
    } else if (id === 'checker_tile') {
      px(ctx, 0, 0, 8, 8, '#f2e8d5');
      px(ctx, 8, 8, 8, 8, '#f2e8d5');
      px(ctx, 8, 0, 8, 8, '#8d7261');
      px(ctx, 0, 8, 8, 8, '#8d7261');
      px(ctx, 1, 1, 6, 1, '#fffaf0');
      px(ctx, 9, 9, 6, 1, '#fffaf0');
      px(ctx, 9, 1, 6, 1, '#a38775');
      px(ctx, 1, 9, 6, 1, '#a38775');
    } else if (id === 'cream_carpet') {
      px(ctx, 0, 0, 16, 16, '#ecdec0');
      for (let y = 0; y < 16; y += 2) {
        for (let x = (y % 4 === 0 ? 0 : 1); x < 16; x += 2) {
          px(ctx, x, y, 1, 1, '#dfd0ae');
        }
      }
      px(ctx, 4, 5, 1, 1, '#f7ecd6');
      px(ctx, 12, 11, 1, 1, '#f7ecd6');
    } else if (id === 'terracotta') {
      px(ctx, 0, 0, 16, 16, '#87432a');
      px(ctx, 1, 1, 6, 6, '#c76e4a');
      px(ctx, 1, 1, 6, 1, '#de8864');
      px(ctx, 9, 1, 6, 6, '#bd6440');
      px(ctx, 9, 1, 6, 1, '#d47c57');
      px(ctx, 1, 9, 6, 6, '#bd6440');
      px(ctx, 1, 9, 6, 1, '#d47c57');
      px(ctx, 9, 9, 6, 6, '#c76e4a');
      px(ctx, 9, 9, 6, 1, '#de8864');
    } else if (id === 'marble_cream') {
      px(ctx, 0, 0, 16, 16, '#f4f0e6');
      px(ctx, 0, 0, 16, 1, '#dcd6c8');
      px(ctx, 0, 0, 1, 16, '#dcd6c8');
      px(ctx, 3, 4, 4, 1, '#d1d5db');
      px(ctx, 7, 5, 3, 1, '#cbd5e1');
      px(ctx, 10, 11, 4, 1, '#d1d5db');
    } else if (id === 'tatami_mat') {
      px(ctx, 0, 0, 16, 16, '#c9bf7d');
      for (let y = 1; y < 15; y += 2) px(ctx, 1, y, 14, 1, '#bdb26e');
      px(ctx, 0, 0, 16, 2, '#4f6636');
      px(ctx, 0, 14, 16, 2, '#4f6636');
    } else if (id === 'starry_carpet') {
      px(ctx, 0, 0, 16, 16, '#24315e');
      px(ctx, 3, 3, 2, 2, '#ffd026');
      px(ctx, 11, 10, 2, 2, '#fde047');
      px(ctx, 12, 3, 1, 1, '#93c5fd');
      px(ctx, 4, 12, 1, 1, '#93c5fd');
    } else if (id === 'cherry_wood') {
      px(ctx, 0, 0, 16, 16, '#9c4c48');
      for (let y = 0; y < 16; y += 4) {
        px(ctx, 0, y, 16, 1, '#632927');
        px(ctx, 0, y + 1, 16, 1, '#bd6660');
      }
      px(ctx, 6, 0, 1, 4, '#632927');
      px(ctx, 12, 4, 1, 4, '#632927');
      px(ctx, 4, 8, 1, 4, '#632927');
      px(ctx, 10, 12, 1, 4, '#632927');
    } else if (id === 'pastel_mosaic') {
      px(ctx, 0, 0, 16, 16, '#ffffff');
      px(ctx, 1, 1, 6, 6, '#bae6fd');
      px(ctx, 9, 1, 6, 6, '#fbcfe8');
      px(ctx, 1, 9, 6, 6, '#bbf7d0');
      px(ctx, 9, 9, 6, 6, '#fef08a');
    } else if (id === 'moss_rug_floor') {
      px(ctx, 0, 0, 16, 16, '#4d9b58');
      for (let y = 0; y < 16; y += 2) {
        for (let x = (y % 4 === 0 ? 0 : 1); x < 16; x += 2) {
          px(ctx, x, y, 1, 1, '#3f8449');
        }
      }
      px(ctx, 3, 4, 2, 2, '#86efac');
      px(ctx, 11, 10, 2, 2, '#fde047');
    } else if (id === 'nordic_blue_wood') {
      px(ctx, 0, 0, 16, 16, '#648db3');
      for (let y = 0; y < 16; y += 4) {
        px(ctx, 0, y, 16, 1, '#3b5c7d');
        px(ctx, 0, y + 1, 16, 1, '#85add1');
      }
      px(ctx, 6, 0, 1, 4, '#3b5c7d');
      px(ctx, 12, 4, 1, 4, '#3b5c7d');
      px(ctx, 4, 8, 1, 4, '#3b5c7d');
      px(ctx, 10, 12, 1, 4, '#3b5c7d');
    } else if (id === 'velvet_rose_carpet') {
      px(ctx, 0, 0, 16, 16, '#db87a5');
      for (let y = 0; y < 16; y += 2) {
        for (let x = y % 4 === 0 ? 0 : 1; x < 16; x += 2) {
          px(ctx, x, y, 1, 1, '#c46c8c');
        }
      }
      px(ctx, 5, 6, 2, 1, '#f7bdd2');
      px(ctx, 11, 12, 2, 1, '#f7bdd2');
    } else if (id === 'mint_fresh_tile') {
      px(ctx, 0, 0, 16, 16, '#5bb595');
      px(ctx, 1, 1, 6, 6, '#a7f3d0');
      px(ctx, 9, 1, 6, 6, '#8ee8c2');
      px(ctx, 1, 9, 6, 6, '#8ee8c2');
      px(ctx, 9, 9, 6, 6, '#a7f3d0');
      px(ctx, 1, 1, 6, 1, '#dcfce7');
      px(ctx, 9, 9, 6, 1, '#dcfce7');
    } else if (id === 'honey_pine_wood') {
      px(ctx, 0, 0, 16, 16, '#e3b868');
      for (let y = 0; y < 16; y += 4) {
        px(ctx, 0, y, 16, 1, '#a87c32');
        px(ctx, 0, y + 1, 16, 1, '#f5d287');
      }
      px(ctx, 8, 0, 1, 4, '#a87c32');
      px(ctx, 3, 4, 1, 4, '#a87c32');
      px(ctx, 11, 8, 1, 4, '#a87c32');
      px(ctx, 6, 12, 1, 4, '#a87c32');
    } else if (id === 'lavender_carpet') {
      px(ctx, 0, 0, 16, 16, '#b79ee0');
      for (let y = 0; y < 16; y += 2) {
        for (let x = y % 4 === 0 ? 0 : 1; x < 16; x += 2) {
          px(ctx, x, y, 1, 1, '#a386d1');
        }
      }
      px(ctx, 3, 4, 2, 1, '#dfd0f7');
      px(ctx, 10, 11, 2, 1, '#dfd0f7');
    } else if (id === 'slate_stone_floor') {
      px(ctx, 0, 0, 16, 16, '#334155');
      px(ctx, 1, 1, 14, 6, '#64748b');
      px(ctx, 1, 1, 14, 1, '#94a3b8');
      px(ctx, 1, 9, 6, 6, '#57657a');
      px(ctx, 9, 9, 6, 6, '#6b7b91');
      px(ctx, 9, 9, 6, 1, '#94a3b8');
    } else if (id === 'coral_ceramic') {
      px(ctx, 0, 0, 16, 16, '#9c4338');
      px(ctx, 1, 1, 6, 6, '#f28b79');
      px(ctx, 9, 1, 6, 6, '#e67967');
      px(ctx, 1, 9, 6, 6, '#e67967');
      px(ctx, 9, 9, 6, 6, '#f28b79');
      px(ctx, 1, 1, 6, 1, '#ffb5a8');
      px(ctx, 9, 9, 6, 1, '#ffb5a8');
    } else if (id === 'ebony_parquet') {
      px(ctx, 0, 0, 16, 16, '#2e2930');
      for (let y = 0; y < 16; y += 4) {
        px(ctx, 0, y, 16, 1, '#17131a');
        px(ctx, 0, y + 1, 16, 1, '#443e47');
      }
      px(ctx, 5, 0, 1, 4, '#17131a');
      px(ctx, 11, 4, 1, 4, '#17131a');
      px(ctx, 7, 8, 1, 4, '#17131a');
      px(ctx, 13, 12, 1, 4, '#17131a');
    } else if (id === 'emerald_mosaic') {
      px(ctx, 0, 0, 16, 16, '#0f3d2c');
      px(ctx, 1, 1, 6, 6, '#10b981');
      px(ctx, 9, 1, 6, 6, '#059669');
      px(ctx, 1, 9, 6, 6, '#059669');
      px(ctx, 9, 9, 6, 6, '#34d399');
      px(ctx, 3, 3, 2, 2, '#d1fae5');
      px(ctx, 11, 11, 2, 2, '#d1fae5');
    } else if (id === 'peach_checker') {
      px(ctx, 0, 0, 8, 8, '#ffedd5');
      px(ctx, 8, 8, 8, 8, '#ffedd5');
      px(ctx, 8, 0, 8, 8, '#fdba74');
      px(ctx, 0, 8, 8, 8, '#fdba74');
      px(ctx, 1, 1, 6, 1, '#fff7ed');
      px(ctx, 9, 9, 6, 1, '#fff7ed');
    }
  });

  cache.set(key, c);
  return c;
}

// --- WALLPAPER TILES (16x48 covering the 3-tile back wall) ---

export function getHouseWallStripSprite(id: HouseWallId): HTMLCanvasElement {
  const key = `hw_${id}`;
  const hit = cache.get(key);
  if (hit) return hit;

  const c = makeCanvas(16, 48, (ctx) => {
    if (id === 'cream_plaster') {
      px(ctx, 0, 0, 16, 48, '#f5e8cc');
      px(ctx, 0, 0, 16, 3, '#c9ab81');
      for (let x = 0; x < 16; x += 4) px(ctx, x, 3, 1, 35, '#ebdab7');
    } else if (id === 'warm_wood') {
      px(ctx, 0, 0, 16, 48, '#a66d41');
      for (let x = 0; x < 16; x += 4) {
        px(ctx, x, 0, 1, 40, '#6e4223');
        px(ctx, x + 1, 0, 1, 40, '#bf8252');
      }
    } else if (id === 'sage_stripe') {
      px(ctx, 0, 0, 16, 48, '#839e6d');
      px(ctx, 0, 0, 4, 40, '#728c5c');
      px(ctx, 8, 0, 4, 40, '#728c5c');
      px(ctx, 4, 0, 1, 40, '#9ab584');
      px(ctx, 12, 0, 1, 40, '#9ab584');
    } else if (id === 'sky_pastel') {
      px(ctx, 0, 0, 16, 48, '#a3cce8');
      px(ctx, 0, 0, 16, 4, '#83b2d4');
      px(ctx, 4, 12, 2, 2, '#d4ecfa');
      px(ctx, 11, 24, 2, 2, '#d4ecfa');
    } else if (id === 'blush_floral') {
      px(ctx, 0, 0, 16, 48, '#edb9c6');
      px(ctx, 3, 10, 3, 3, '#f7d9e0');
      px(ctx, 4, 11, 1, 1, '#fde047');
      px(ctx, 10, 24, 3, 3, '#f7d9e0');
      px(ctx, 11, 25, 1, 1, '#fde047');
    } else if (id === 'lavender_dream') {
      px(ctx, 0, 0, 16, 48, '#cbb6eb');
      px(ctx, 0, 0, 16, 4, '#a78bfa');
      for (let x = 0; x < 16; x += 8) px(ctx, x, 4, 3, 36, '#bfa7e3');
    } else if (id === 'midnight_stars') {
      px(ctx, 0, 0, 16, 48, '#1b2854');
      px(ctx, 0, 0, 16, 3, '#314687');
      px(ctx, 4, 10, 2, 2, '#ffd026');
      px(ctx, 11, 18, 2, 2, '#fef08a');
      px(ctx, 6, 28, 1, 1, '#93c5fd');
      px(ctx, 12, 8, 1, 1, '#ffffff');
    } else if (id === 'sunflower_wall') {
      px(ctx, 0, 0, 16, 48, '#f5d782');
      px(ctx, 0, 0, 16, 3, '#d99d1a');
      px(ctx, 3, 12, 3, 3, '#f59e0b');
      px(ctx, 4, 13, 1, 1, '#78350f');
      px(ctx, 10, 25, 3, 3, '#f59e0b');
      px(ctx, 11, 26, 1, 1, '#78350f');
      px(ctx, 11, 24, 3, 3, '#f7d9e0');
      px(ctx, 12, 25, 1, 1, '#fde047');
    } else if (id === 'cozy_brick') {
      px(ctx, 0, 0, 16, 48, '#7a3c2b');
      for (let y = 2; y < 38; y += 6) {
        const off = (y / 6) % 2 === 0 ? 0 : 4;
        for (let x = -4; x < 16; x += 8) {
          px(ctx, x + off + 1, y, 6, 4, '#b55d45');
          px(ctx, x + off + 1, y, 6, 1, '#cc735a');
        }
      }
    } else if (id === 'mint_tile') {
      px(ctx, 0, 0, 16, 48, '#6ee7b7');
      for (let y = 4; y < 38; y += 6) {
        for (let x = 0; x < 16; x += 8) {
          px(ctx, x + 1, y + 1, 6, 4, '#a7f3d0');
          px(ctx, x + 1, y + 1, 6, 1, '#ecfdf5');
        }
      }
    } else if (id === 'sakura_wall') {
      px(ctx, 0, 0, 16, 48, '#fce7f3');
      px(ctx, 0, 14, 16, 2, '#9d6b53');
      px(ctx, 3, 11, 4, 4, '#f472b6');
      px(ctx, 4, 12, 2, 2, '#fbcfe8');
      px(ctx, 10, 13, 4, 4, '#ec4899');
      px(ctx, 11, 14, 2, 2, '#fce7f3');
      px(ctx, 6, 26, 2, 2, '#f9a8d4');
    } else if (id === 'cottage_stripes') {
      px(ctx, 0, 0, 16, 48, '#fef3c7');
      px(ctx, 0, 4, 4, 34, '#dbeafe');
      px(ctx, 8, 4, 4, 34, '#dbeafe');
      px(ctx, 4, 4, 1, 34, '#93c5fd');
      px(ctx, 12, 4, 1, 34, '#93c5fd');
    } else if (id === 'terracotta_wall') {
      px(ctx, 0, 0, 16, 48, '#c96f4d');
      px(ctx, 0, 0, 16, 4, '#9e4d30');
      for (let x = 0; x < 16; x += 6) px(ctx, x, 4, 2, 34, '#be6240');
    } else if (id === 'navy_gold_wall') {
      px(ctx, 0, 0, 16, 48, '#1b2b52');
      px(ctx, 0, 0, 16, 4, '#d9a420');
      px(ctx, 3, 12, 2, 2, '#ffd026');
      px(ctx, 11, 22, 2, 2, '#ffd026');
      px(ctx, 0, 18, 16, 1, '#2a4178');
    } else if (id === 'forest_emerald_wall') {
      px(ctx, 0, 0, 16, 48, '#1e5c42');
      px(ctx, 0, 4, 4, 34, '#184d37');
      px(ctx, 8, 4, 4, 34, '#184d37');
      px(ctx, 4, 4, 1, 34, '#2c7a59');
      px(ctx, 12, 4, 1, 34, '#2c7a59');
    } else if (id === 'butter_yellow_wall') {
      px(ctx, 0, 0, 16, 48, '#fef08a');
      px(ctx, 0, 0, 16, 4, '#eab308');
      px(ctx, 4, 12, 2, 2, '#fefce8');
      px(ctx, 11, 24, 2, 2, '#fefce8');
    } else if (id === 'soft_coral_wall') {
      px(ctx, 0, 0, 16, 48, '#fda4af');
      px(ctx, 0, 0, 16, 4, '#fb7185');
      for (let x = 0; x < 16; x += 8) px(ctx, x, 4, 3, 34, '#f8919e');
    } else if (id === 'peach_cream_wall') {
      px(ctx, 0, 0, 16, 48, '#fed7aa');
      px(ctx, 0, 0, 16, 4, '#fb923c');
      px(ctx, 3, 14, 3, 2, '#ffedd5');
      px(ctx, 10, 26, 3, 2, '#ffedd5');
    } else if (id === 'turquoise_breeze_wall') {
      px(ctx, 0, 0, 16, 48, '#5eead4');
      px(ctx, 0, 0, 16, 4, '#14b8a6');
      for (let y = 8; y < 36; y += 8) {
        px(ctx, 0, y, 16, 1, '#99f6e4');
      }
    } else if (id === 'slate_modern_wall') {
      px(ctx, 0, 0, 16, 48, '#475569');
      px(ctx, 0, 0, 16, 4, '#334155');
      for (let x = 0; x < 16; x += 4) px(ctx, x, 4, 1, 34, '#55667d');
    } else if (id === 'plum_velvet_wall') {
      px(ctx, 0, 0, 16, 48, '#6b2159');
      px(ctx, 0, 0, 16, 4, '#4a123d');
      px(ctx, 4, 12, 2, 3, '#a21caf');
      px(ctx, 11, 24, 2, 3, '#a21caf');
    } else if (id === 'cloud_white_wall') {
      px(ctx, 0, 0, 16, 48, '#f8fafc');
      px(ctx, 0, 0, 16, 3, '#cbd5e1');
      for (let x = 0; x < 16; x += 4) px(ctx, x, 3, 1, 35, '#e2e8f0');
    } else if (id === 'bath_sky_tile') {
      px(ctx, 0, 0, 16, 48, '#7dd3fc');
      for (let y = 4; y < 38; y += 6) {
        for (let x = 0; x < 16; x += 8) {
          px(ctx, x + 1, y + 1, 6, 4, '#bae6fd');
          px(ctx, x + 1, y + 1, 6, 1, '#f0f9ff');
        }
      }
    } else if (id === 'bath_rose_tile') {
      px(ctx, 0, 0, 16, 48, '#f9a8d4');
      for (let y = 4; y < 38; y += 6) {
        for (let x = 0; x < 16; x += 8) {
          px(ctx, x + 1, y + 1, 6, 4, '#fbcfe8');
          px(ctx, x + 1, y + 1, 6, 1, '#fdf2f8');
        }
      }
    } else if (id === 'bath_lavender_tile') {
      px(ctx, 0, 0, 16, 48, '#c4b5fd');
      for (let y = 4; y < 38; y += 6) {
        for (let x = 0; x < 16; x += 8) {
          px(ctx, x + 1, y + 1, 6, 4, '#ddd6fe');
          px(ctx, x + 1, y + 1, 6, 1, '#f5f3ff');
        }
      }
    } else if (id === 'bath_checker_tile') {
      px(ctx, 0, 0, 16, 48, '#d9e6eb');
      for (let y = 4; y < 38; y += 6) {
        const row = Math.floor((y - 4) / 6);
        for (let x = 0; x < 16; x += 8) {
          const col = x / 8;
          const dark = (row + col) % 2 === 0;
          px(ctx, x + 1, y + 1, 6, 4, dark ? '#8fc3d6' : '#f8f4e8');
          px(ctx, x + 1, y + 1, 6, 1, dark ? '#b8dfec' : '#ffffff');
        }
      }
    } else if (id === 'bath_marble_tile') {
      px(ctx, 0, 0, 16, 48, '#edeae2');
      for (let y = 4; y < 38; y += 8) {
        px(ctx, 0, y, 16, 1, '#d5d0c5');
        px(ctx, 0, y + 1, 16, 6, '#f7f5ef');
      }
      px(ctx, 3, 9, 4, 1, '#cbd5e1');
      px(ctx, 7, 10, 3, 1, '#cbd5e1');
      px(ctx, 8, 22, 5, 1, '#cbd5e1');
      px(ctx, 2, 31, 4, 1, '#cbd5e1');
    } else if (id === 'bath_sand_tile') {
      px(ctx, 0, 0, 16, 48, '#d6ba96');
      for (let y = 4; y < 38; y += 6) {
        const off = ((y - 4) / 6) % 2 === 0 ? 0 : 4;
        for (let x = -4; x < 16; x += 8) {
          px(ctx, x + off + 1, y + 1, 6, 4, '#ebd7bb');
          px(ctx, x + off + 1, y + 1, 6, 1, '#faf0e1');
        }
      }
    } else if (id === 'gingham_red_wall') {
      px(ctx, 0, 0, 16, 48, '#fff5f5');
      for (let x = 0; x < 16; x += 8) px(ctx, x, 4, 4, 34, '#fecdd3');
      for (let y = 4; y < 38; y += 8) px(ctx, 0, y, 16, 4, 'rgba(244, 63, 94, 0.24)');
    } else if (id === 'gingham_blue_wall') {
      px(ctx, 0, 0, 16, 48, '#f0f9ff');
      for (let x = 0; x < 16; x += 8) px(ctx, x, 4, 4, 34, '#bae6fd');
      for (let y = 4; y < 38; y += 8) px(ctx, 0, y, 16, 4, 'rgba(56, 189, 248, 0.25)');
    } else if (id === 'polka_cream_wall') {
      px(ctx, 0, 0, 16, 48, '#fdf4dc');
      const dots: Array<[number, number, string]> = [
        [3, 9, '#f472b6'],
        [11, 13, '#38bdf8'],
        [4, 21, '#facc15'],
        [11, 25, '#4ade80'],
        [3, 32, '#a78bfa'],
        [11, 34, '#fb923c'],
      ];
      for (const [dx, dy, col] of dots) {
        px(ctx, dx, dy, 2, 2, col);
      }
    } else if (id === 'clouds_sky_wall') {
      px(ctx, 0, 0, 16, 48, '#93c5fd');
      px(ctx, 0, 4, 16, 14, '#7dd3fc');
      px(ctx, 2, 11, 6, 3, '#ffffff');
      px(ctx, 4, 9, 3, 2, '#ffffff');
      px(ctx, 9, 24, 6, 3, '#ffffff');
      px(ctx, 11, 22, 3, 2, '#ffffff');
    } else if (id === 'botanical_leaves_wall') {
      px(ctx, 0, 0, 16, 48, '#e8f5e3');
      px(ctx, 3, 9, 4, 2, '#4ade80');
      px(ctx, 4, 11, 4, 2, '#22c55e');
      px(ctx, 10, 19, 4, 2, '#16a34a');
      px(ctx, 9, 21, 4, 2, '#4ade80');
      px(ctx, 3, 29, 4, 2, '#22c55e');
      px(ctx, 4, 31, 3, 2, '#86efac');
    } else if (id === 'herringbone_wood_wall') {
      px(ctx, 0, 0, 16, 48, '#b8804e');
      for (let y = 4; y < 38; y += 6) {
        px(ctx, 0, y, 8, 2, '#cc945e');
        px(ctx, 2, y + 2, 6, 2, '#9e683b');
        px(ctx, 8, y + 2, 8, 2, '#cc945e');
        px(ctx, 8, y, 6, 2, '#9e683b');
        px(ctx, 7, y, 1, 6, '#754925');
      }
    } else if (id === 'pastel_brick_wall') {
      px(ctx, 0, 0, 16, 48, '#e2d7d2');
      for (let y = 4; y < 38; y += 6) {
        const off = ((y - 4) / 6) % 2 === 0 ? 0 : 4;
        for (let x = -4; x < 16; x += 8) {
          px(ctx, x + off + 1, y, 6, 4, '#f5d0c5');
          px(ctx, x + off + 1, y, 6, 1, '#fce7df');
        }
      }
    } else if (id === 'starry_pastel_wall') {
      px(ctx, 0, 0, 16, 48, '#3b326b');
      px(ctx, 0, 4, 16, 12, '#4c3f87');
      px(ctx, 3, 10, 2, 2, '#f9a8d4');
      px(ctx, 11, 17, 2, 2, '#fde047');
      px(ctx, 5, 25, 2, 2, '#7dd3fc');
      px(ctx, 12, 31, 1, 1, '#ffffff');
    }

    // Crisp crown molding at top + warm wood baseboard at bottom
    px(ctx, 0, 0, 16, 2, OUT);
    px(ctx, 0, 2, 16, 2, '#d6ad78');
    px(ctx, 0, 38, 16, 1, OUT);
    px(ctx, 0, 39, 16, 8, '#875330');
    px(ctx, 0, 39, 16, 2, '#ad7045');
    px(ctx, 0, 47, 16, 1, OUT);
  });

  cache.set(key, c);
  return c;
}

// --- COZY INTERIOR FURNITURE SPRITES ---

export function getInteriorItemSprite(itemId: string, animFrame = 0): HTMLCanvasElement {
  const animated = itemId === 'fireplace' || itemId === 'fishbowl_stand';
  const key = `int_${itemId}_${animated ? animFrame : 0}`;
  const hit = cache.get(key);
  if (hit) return hit;

  const c = (() => {
    switch (itemId) {
      case 'sofa_green':
        return makeCanvas(32, 18, (ctx) => {
          px(ctx, 2, 15, 28, 3, 'rgba(30,15,10,0.22)');
          px(ctx, 1, 2, 30, 14, OUT);
          // Olive green backrest
          px(ctx, 3, 3, 26, 6, '#6e823b');
          px(ctx, 4, 4, 11, 4, '#889e4b');
          px(ctx, 17, 4, 11, 4, '#889e4b');
          // Seat cushions
          px(ctx, 4, 9, 24, 5, '#9ab356');
          px(ctx, 5, 9, 10, 3, '#b0c969');
          px(ctx, 17, 9, 10, 3, '#b0c969');
          px(ctx, 15, 9, 2, 5, '#596b2d');
          // Rounded arms
          px(ctx, 2, 6, 3, 8, '#596b2d');
          px(ctx, 27, 6, 3, 8, '#596b2d');
          // Wooden legs
          px(ctx, 3, 15, 3, 2, '#693c1e');
          px(ctx, 26, 15, 3, 2, '#693c1e');
        });

      case 'armchair_green':
        return makeCanvas(18, 18, (ctx) => {
          px(ctx, 2, 15, 14, 3, 'rgba(30,15,10,0.22)');
          px(ctx, 2, 2, 14, 14, OUT);
          px(ctx, 4, 3, 10, 6, '#6e823b');
          px(ctx, 5, 4, 8, 4, '#889e4b');
          px(ctx, 4, 9, 10, 5, '#9ab356');
          px(ctx, 5, 9, 8, 3, '#b0c969');
          px(ctx, 3, 6, 2, 8, '#596b2d');
          px(ctx, 13, 6, 2, 8, '#596b2d');
          px(ctx, 4, 15, 2, 2, '#693c1e');
          px(ctx, 12, 15, 2, 2, '#693c1e');
        });

      case 'fireplace':
        return makeCanvas(32, 32, (ctx) => {
          px(ctx, 2, 28, 28, 4, 'rgba(30,15,10,0.25)');
          // Chimney breast
          px(ctx, 5, 1, 22, 12, OUT);
          px(ctx, 6, 2, 20, 10, '#b57b5b');
          px(ctx, 8, 4, 6, 3, '#c98e6d');
          px(ctx, 16, 6, 6, 3, '#9e6548');
          // Wooden mantelpiece
          px(ctx, 2, 11, 28, 4, OUT);
          px(ctx, 3, 12, 26, 2, '#8c5330');
          // Candle & tiny plant on mantel
          px(ctx, 6, 7, 3, 4, '#fff8e1');
          px(ctx, 7, 5, 1, 2, '#facc15');
          px(ctx, 22, 8, 4, 3, '#7a4427');
          px(ctx, 22, 6, 4, 2, '#4ea854');
          // Hearth stone body
          px(ctx, 3, 15, 26, 15, OUT);
          px(ctx, 4, 16, 24, 13, '#9c684c');
          px(ctx, 5, 17, 22, 2, '#ba8264');
          // Firebox opening
          px(ctx, 9, 19, 14, 10, '#241412');
          px(ctx, 10, 26, 12, 3, '#5c3118');
          // Crackling animated flames
          const f = animFrame % 2 === 0;
          px(ctx, 11, 22, 10, 5, '#ea580c');
          px(ctx, 12, f ? 20 : 21, 8, 6, '#f59e0b');
          px(ctx, 14, f ? 22 : 20, 4, 4, '#fef08a');
        });

      case 'bookshelf_dark':
      case 'bookshelf_light': {
        const dark = itemId === 'bookshelf_dark';
        const wMain = dark ? '#6e4228' : '#ba824d';
        const wHi = dark ? '#8a5536' : '#d69f69';
        const wBack = dark ? '#3e2416' : '#784e2a';
        return makeCanvas(18, 32, (ctx) => {
          px(ctx, 2, 29, 14, 3, 'rgba(30,15,10,0.22)');
          px(ctx, 2, 2, 14, 28, OUT);
          px(ctx, 3, 3, 12, 26, wMain);
          px(ctx, 3, 3, 12, 2, wHi);
          // 3 book shelves
          for (const sy of [6, 14, 22]) {
            px(ctx, 4, sy, 10, 6, wBack);
            px(ctx, 4, sy + 5, 10, 1, wHi);
          }
          // Colorful books
          px(ctx, 4, 7, 2, 4, '#e04f4f');
          px(ctx, 6, 8, 2, 3, '#3b82f6');
          px(ctx, 8, 7, 2, 4, '#f59e0b');
          px(ctx, 11, 8, 2, 3, '#22c55e');

          px(ctx, 5, 15, 2, 4, '#a855f7');
          px(ctx, 7, 16, 2, 3, '#ef4444');
          px(ctx, 10, 15, 3, 4, '#38bdf8');

          px(ctx, 4, 23, 3, 4, '#eab308');
          px(ctx, 8, 24, 2, 3, '#ec4899');
          px(ctx, 11, 23, 2, 4, '#4ade80');
        });
      }

      case 'grandfather_clock':
        return makeCanvas(18, 32, (ctx) => {
          px(ctx, 3, 29, 12, 3, 'rgba(30,15,10,0.22)');
          px(ctx, 4, 2, 10, 28, OUT);
          px(ctx, 5, 3, 8, 26, '#7a4526');
          px(ctx, 6, 3, 2, 25, '#9e5d36');
          // Clock face
          px(ctx, 6, 5, 6, 6, '#fff8e1');
          px(ctx, 8, 6, 1, 3, OUT);
          px(ctx, 8, 8, 3, 1, OUT);
          // Pendulum glass
          px(ctx, 6, 13, 6, 11, '#3b2416');
          px(ctx, 8, 14, 2, 7, '#eab308');
          px(ctx, 7, 20, 4, 3, '#ffd026');
          // Base plinth
          px(ctx, 4, 26, 10, 3, '#5c3118');
        });

      case 'floor_lamp':
        return makeCanvas(16, 24, (ctx) => {
          px(ctx, 4, 21, 8, 2, 'rgba(30,15,10,0.2)');
          // Warm cream shade
          px(ctx, 4, 2, 8, 7, OUT);
          px(ctx, 5, 3, 6, 5, '#fef3c7');
          px(ctx, 6, 4, 4, 3, '#fffbeb');
          // Wooden stand
          px(ctx, 7, 9, 2, 12, OUT);
          px(ctx, 7, 10, 1, 10, '#b57b45');
          px(ctx, 5, 20, 6, 2, OUT);
          px(ctx, 6, 20, 4, 1, '#9c6232');
        });

      case 'record_player':
        return makeCanvas(18, 18, (ctx) => {
          px(ctx, 2, 15, 14, 3, 'rgba(30,15,10,0.22)');
          px(ctx, 2, 4, 14, 12, OUT);
          px(ctx, 3, 5, 12, 10, '#8c512c');
          px(ctx, 3, 5, 12, 2, '#b06d40');
          // Spinning black vinyl disc on top
          px(ctx, 4, 2, 10, 5, OUT);
          px(ctx, 5, 3, 8, 3, '#2b2429');
          px(ctx, 8, 4, 2, 1, '#e11d48');
          // Vinyl storage cubby below
          px(ctx, 4, 9, 10, 5, '#472614');
          px(ctx, 5, 10, 1, 4, '#ef4444');
          px(ctx, 7, 10, 1, 4, '#38bdf8');
          px(ctx, 9, 10, 1, 4, '#facc15');
          px(ctx, 11, 10, 1, 4, '#4ade80');
        });

      case 'dining_table':
        return makeCanvas(32, 18, (ctx) => {
          px(ctx, 2, 15, 28, 3, 'rgba(30,15,10,0.22)');
          px(ctx, 2, 3, 28, 9, OUT);
          px(ctx, 3, 4, 26, 7, '#bd7e48');
          px(ctx, 3, 4, 26, 2, '#db9e67');
          // Legs
          px(ctx, 4, 12, 3, 5, OUT);
          px(ctx, 5, 12, 1, 4, '#8c5328');
          px(ctx, 25, 12, 3, 5, OUT);
          px(ctx, 26, 12, 1, 4, '#8c5328');
          // Center runner + little plate
          px(ctx, 13, 4, 6, 7, '#f5ebd6');
          px(ctx, 14, 6, 4, 3, '#e11d48');
        });

      case 'wood_chair':
        return makeCanvas(16, 16, (ctx) => {
          px(ctx, 4, 13, 8, 2, 'rgba(30,15,10,0.2)');
          px(ctx, 4, 2, 8, 12, OUT);
          px(ctx, 5, 3, 6, 4, '#a66838');
          px(ctx, 5, 8, 6, 3, '#c7854e');
          px(ctx, 5, 11, 2, 3, '#784621');
          px(ctx, 9, 11, 2, 3, '#784621');
        });

      case 'rug_striped':
        return makeCanvas(48, 32, (ctx) => {
          px(ctx, 2, 2, 44, 28, OUT);
          px(ctx, 3, 3, 42, 26, '#e8cfa6');
          px(ctx, 3, 6, 42, 4, '#b8533b');
          px(ctx, 3, 14, 42, 4, '#6e8a4a');
          px(ctx, 3, 22, 42, 4, '#b8533b');
          // Tassel fringes on left & right
          for (let y = 4; y < 28; y += 3) {
            px(ctx, 0, y, 2, 2, '#f5e6cc');
            px(ctx, 46, y, 2, 2, '#f5e6cc');
          }
        });

      case 'rug_oval':
        return makeCanvas(32, 32, (ctx) => {
          px(ctx, 4, 6, 24, 20, OUT);
          px(ctx, 2, 9, 28, 14, OUT);
          px(ctx, 5, 7, 22, 18, '#6e8c4b');
          px(ctx, 3, 10, 26, 12, '#6e8c4b');
          px(ctx, 7, 9, 18, 14, '#8db063');
          px(ctx, 10, 12, 12, 8, '#dce8bd');
        });

      case 'fridge':
        return makeCanvas(18, 32, (ctx) => {
          px(ctx, 3, 29, 12, 3, 'rgba(30,15,10,0.22)');
          px(ctx, 3, 2, 12, 28, OUT);
          px(ctx, 4, 3, 10, 26, '#e2e8f0');
          px(ctx, 4, 3, 3, 26, '#ffffff');
          px(ctx, 12, 3, 2, 26, '#cbd5e1');
          // Freezer divider
          px(ctx, 4, 13, 10, 1, '#64748b');
          // Handles & cute sticky notes
          px(ctx, 11, 7, 1, 4, '#475569');
          px(ctx, 11, 16, 1, 5, '#475569');
          px(ctx, 6, 6, 3, 3, '#fde047');
          px(ctx, 6, 16, 3, 2, '#f472b6');
        });

      case 'stove_oven':
        return makeCanvas(18, 18, (ctx) => {
          px(ctx, 2, 15, 14, 3, 'rgba(30,15,10,0.22)');
          px(ctx, 2, 2, 14, 14, OUT);
          px(ctx, 3, 3, 12, 12, '#e8dcc5');
          // 4 dark burners on top
          px(ctx, 4, 4, 4, 3, '#332b2e');
          px(ctx, 10, 4, 4, 3, '#332b2e');
          // Oven window
          px(ctx, 4, 9, 10, 5, '#3b2e33');
          px(ctx, 5, 10, 8, 3, '#524047');
          px(ctx, 6, 11, 4, 1, '#fb923c');
        });

      case 'kitchen_sink':
        return makeCanvas(32, 18, (ctx) => {
          px(ctx, 1, 15, 30, 3, 'rgba(30,15,10,0.22)');
          px(ctx, 1, 2, 30, 14, OUT);
          // Wood counter top + drawers (matching top of Penzilla screenshot!)
          px(ctx, 2, 3, 28, 5, '#c78c56');
          px(ctx, 2, 8, 28, 7, '#87512e');
          // Basin & silver faucet
          px(ctx, 5, 4, 9, 4, '#cbd5e1');
          px(ctx, 6, 5, 7, 2, '#7dd3fc');
          px(ctx, 9, 2, 2, 3, '#94a3b8');
          // Cabinet doors & drawers
          px(ctx, 4, 9, 11, 5, '#734224');
          px(ctx, 17, 9, 11, 2, '#734224');
          px(ctx, 17, 12, 11, 2, '#734224');
          px(ctx, 9, 11, 1, 1, '#ffd026');
          px(ctx, 22, 10, 2, 1, '#ffd026');
          px(ctx, 22, 13, 2, 1, '#ffd026');
        });

      case 'kitchen_counter':
        return makeCanvas(18, 18, (ctx) => {
          px(ctx, 2, 15, 14, 3, 'rgba(30,15,10,0.22)');
          px(ctx, 2, 3, 14, 13, OUT);
          px(ctx, 3, 4, 12, 4, '#c78c56');
          px(ctx, 3, 8, 12, 7, '#87512e');
          px(ctx, 5, 9, 8, 2, '#6e3f21');
          px(ctx, 5, 12, 8, 2, '#6e3f21');
          px(ctx, 8, 10, 2, 1, '#ffd026');
          px(ctx, 8, 13, 2, 1, '#ffd026');
          // Little iron pot on top
          px(ctx, 6, 1, 6, 4, '#362d36');
          px(ctx, 7, 2, 4, 2, '#b55635');
        });

      case 'tea_table':
        return makeCanvas(18, 18, (ctx) => {
          px(ctx, 3, 15, 12, 2, 'rgba(30,15,10,0.2)');
          px(ctx, 3, 6, 12, 10, OUT);
          px(ctx, 4, 7, 10, 5, '#b87b48');
          px(ctx, 4, 12, 2, 3, '#7d4b24');
          px(ctx, 12, 12, 2, 3, '#7d4b24');
          // Green Penzilla teapot & white mug!
          px(ctx, 5, 3, 6, 5, OUT);
          px(ctx, 6, 4, 4, 3, '#6d943b');
          px(ctx, 11, 5, 3, 3, '#f8fafc');
        });

      case 'pie_table':
        return makeCanvas(18, 18, (ctx) => {
          px(ctx, 3, 15, 12, 2, 'rgba(30,15,10,0.2)');
          px(ctx, 3, 6, 12, 10, OUT);
          px(ctx, 4, 7, 10, 5, '#b87b48');
          px(ctx, 4, 12, 2, 3, '#7d4b24');
          px(ctx, 12, 12, 2, 3, '#7d4b24');
          // Warm freshly baked lattice pie!
          px(ctx, 5, 4, 8, 5, OUT);
          px(ctx, 6, 5, 6, 3, '#d98a42');
          px(ctx, 7, 5, 4, 2, '#a8442a');
          px(ctx, 8, 5, 2, 2, '#f5c078');
        });

      case 'bathtub':
        return makeCanvas(32, 18, (ctx) => {
          px(ctx, 2, 15, 28, 3, 'rgba(30,15,10,0.22)');
          // Exact lavender-filled clawfoot bathtub from Penzilla reference!
          px(ctx, 2, 3, 28, 12, OUT);
          px(ctx, 3, 4, 26, 10, '#f0e1cb');
          px(ctx, 3, 11, 26, 3, '#d6c1a5');
          // Lavender scented bathwater + bubbles
          px(ctx, 5, 5, 22, 5, '#8b7ec7');
          px(ctx, 6, 6, 20, 3, '#a79ae0');
          px(ctx, 10, 6, 4, 1, '#e8e2ff');
          px(ctx, 19, 7, 3, 1, '#e8e2ff');
          // Faucet & cute yellow rubber ducky!
          px(ctx, 3, 2, 4, 4, '#64748b');
          px(ctx, 21, 4, 4, 3, '#facc15');
          px(ctx, 24, 5, 1, 1, '#f97316');
          // Feet
          px(ctx, 4, 15, 3, 2, '#b0997a');
          px(ctx, 25, 15, 3, 2, '#b0997a');
        });

      case 'bathroom_sink':
        return makeCanvas(18, 18, (ctx) => {
          px(ctx, 4, 15, 10, 2, 'rgba(30,15,10,0.2)');
          px(ctx, 3, 4, 12, 7, OUT);
          px(ctx, 4, 5, 10, 5, '#f2e8d5');
          px(ctx, 6, 6, 6, 3, '#93c5fd');
          px(ctx, 8, 2, 2, 4, '#64748b');
          px(ctx, 7, 11, 4, 5, OUT);
          px(ctx, 8, 11, 2, 4, '#e2d6c3');
        });

      case 'toilet':
        return makeCanvas(18, 18, (ctx) => {
          px(ctx, 4, 15, 10, 2, 'rgba(30,15,10,0.2)');
          // Tank
          px(ctx, 4, 2, 10, 6, OUT);
          px(ctx, 5, 3, 8, 4, '#f2e8d5');
          // Bowl with wooden seat rim
          px(ctx, 4, 8, 10, 8, OUT);
          px(ctx, 5, 9, 8, 6, '#f2e8d5');
          px(ctx, 6, 9, 6, 4, '#b57b45');
          px(ctx, 7, 10, 4, 2, '#8b7ec7');
        });

      case 'ironing_board':
        return makeCanvas(18, 18, (ctx) => {
          px(ctx, 2, 15, 14, 2, 'rgba(30,15,10,0.2)');
          px(ctx, 2, 6, 14, 4, OUT);
          px(ctx, 3, 7, 12, 2, '#f5e8cc');
          px(ctx, 5, 10, 2, 5, '#594235');
          px(ctx, 11, 10, 2, 5, '#594235');
          px(ctx, 7, 11, 4, 2, '#594235');
          // Little iron on top
          px(ctx, 10, 3, 4, 3, '#475569');
          px(ctx, 11, 4, 2, 1, '#e2e8f0');
        });

      case 'bed_cozy':
        return makeCanvas(32, 32, (ctx) => {
          px(ctx, 2, 28, 28, 4, 'rgba(30,15,10,0.24)');
          // Wooden headboard & frame
          px(ctx, 2, 2, 28, 28, OUT);
          px(ctx, 3, 3, 26, 6, '#87512e');
          px(ctx, 4, 4, 24, 3, '#a86a40');
          // Two fluffy cream pillows
          px(ctx, 5, 8, 10, 6, '#fffaf0');
          px(ctx, 6, 9, 8, 4, '#efe4cc');
          px(ctx, 17, 8, 10, 6, '#fffaf0');
          px(ctx, 18, 9, 8, 4, '#efe4cc');
          // Quilted olive & warm amber blanket
          px(ctx, 3, 14, 26, 14, '#759148');
          px(ctx, 3, 14, 26, 3, '#f2e4c9');
          px(ctx, 5, 19, 22, 7, '#8dad5a');
          px(ctx, 6, 21, 20, 2, '#d98a42');
          // Footboard
          px(ctx, 3, 27, 26, 2, '#693c1e');
        });

      case 'dresser':
        return makeCanvas(32, 18, (ctx) => {
          px(ctx, 2, 15, 28, 3, 'rgba(30,15,10,0.22)');
          px(ctx, 2, 3, 28, 13, OUT);
          px(ctx, 3, 4, 26, 11, '#8c5530');
          px(ctx, 3, 4, 26, 2, '#b87849');
          // Drawers
          for (const dx of [5, 17]) {
            px(ctx, dx, 7, 10, 3, '#6e3f21');
            px(ctx, dx + 4, 8, 2, 1, '#ffd026');
            px(ctx, dx, 11, 10, 3, '#6e3f21');
            px(ctx, dx + 4, 12, 2, 1, '#ffd026');
          }
          // Glowing candle on top
          px(ctx, 7, 1, 3, 3, '#fffbeb');
          px(ctx, 8, 0, 1, 1, '#facc15');
        });

      case 'tall_mirror':
        return makeCanvas(18, 32, (ctx) => {
          px(ctx, 3, 29, 12, 3, 'rgba(30,15,10,0.2)');
          px(ctx, 4, 2, 10, 27, OUT);
          px(ctx, 5, 3, 8, 25, '#8c5328');
          px(ctx, 6, 5, 6, 21, '#bae6fd');
          px(ctx, 7, 7, 2, 8, '#f0f9ff');
          px(ctx, 9, 16, 2, 5, '#e0f2fe');
        });

      case 'pet_cushion_in':
        return makeCanvas(18, 16, (ctx) => {
          px(ctx, 2, 13, 14, 2, 'rgba(30,15,10,0.2)');
          px(ctx, 2, 4, 14, 10, OUT);
          px(ctx, 3, 5, 12, 8, '#9e683b');
          px(ctx, 5, 6, 8, 6, '#7b994b');
          px(ctx, 6, 7, 6, 4, '#95b55e');
        });

      case 'potted_plant':
        return makeCanvas(16, 18, (ctx) => {
          px(ctx, 4, 15, 8, 2, 'rgba(30,15,10,0.2)');
          px(ctx, 4, 9, 8, 7, OUT);
          px(ctx, 5, 10, 6, 5, '#b85c34');
          px(ctx, 5, 10, 6, 1, '#d6784d');
          // Leafy sprout
          px(ctx, 5, 3, 6, 7, '#1d6931');
          px(ctx, 4, 5, 8, 4, '#3fa850');
          px(ctx, 6, 4, 4, 3, '#72d672');
        });

      case 'fishbowl_stand':
        return makeCanvas(18, 20, (ctx) => {
          px(ctx, 3, 17, 12, 2, 'rgba(30,15,10,0.2)');
          px(ctx, 3, 9, 12, 9, OUT);
          px(ctx, 4, 10, 10, 7, '#9e6232');
          // Glass fishbowl from Penzilla screenshot!
          px(ctx, 4, 2, 10, 8, OUT);
          px(ctx, 5, 3, 8, 6, '#bae6fd');
          px(ctx, 5, 5, 8, 4, '#60a5fa');
          const fx = animFrame % 2 === 0 ? 7 : 9;
          px(ctx, fx, 6, 3, 2, '#f97316');
          px(ctx, 6, 4, 2, 1, '#ffffff');
        });

      case 'radio_table':
        return makeCanvas(18, 18, (ctx) => {
          px(ctx, 3, 15, 12, 2, 'rgba(30,15,10,0.2)');
          px(ctx, 3, 8, 12, 8, OUT);
          px(ctx, 4, 9, 10, 6, '#a66838');
          // White retro radio
          px(ctx, 4, 3, 10, 6, OUT);
          px(ctx, 5, 4, 8, 4, '#f1f5f9');
          px(ctx, 6, 5, 3, 2, '#334155');
          px(ctx, 10, 5, 2, 2, '#94a3b8');
          px(ctx, 11, 1, 1, 2, '#475569');
        });

      case 'storage_boxes':
        return makeCanvas(18, 18, (ctx) => {
          px(ctx, 2, 15, 14, 2, 'rgba(30,15,10,0.22)');
          px(ctx, 2, 7, 14, 9, OUT);
          px(ctx, 3, 8, 12, 7, '#a3683b');
          px(ctx, 3, 11, 12, 1, '#6e4221');
          px(ctx, 4, 2, 10, 7, OUT);
          px(ctx, 5, 3, 8, 5, '#ba7c4a');
          px(ctx, 5, 5, 8, 1, '#7d4d28');
        });

      case 'wall_painting':
        return makeCanvas(18, 16, (ctx) => {
          px(ctx, 2, 2, 14, 12, OUT);
          px(ctx, 3, 3, 12, 10, '#8c5328');
          px(ctx, 4, 4, 10, 8, '#7dd3fc');
          px(ctx, 4, 8, 10, 4, '#4ea854');
          px(ctx, 7, 6, 4, 3, '#2e7d32');
          px(ctx, 11, 5, 2, 2, '#fde047');
        });

      case 'wall_clock':
        return makeCanvas(16, 16, (ctx) => {
          px(ctx, 3, 3, 10, 10, OUT);
          px(ctx, 4, 4, 8, 8, '#a66838');
          px(ctx, 5, 5, 6, 6, '#fffbeb');
          px(ctx, 7, 6, 1, 3, OUT);
          px(ctx, 7, 8, 3, 1, OUT);
        });

      case 'wall_utensils':
        return makeCanvas(18, 14, (ctx) => {
          px(ctx, 2, 3, 14, 2, OUT);
          px(ctx, 3, 3, 12, 1, '#a66838');
          // Hanging wooden spoon, spatula & pan
          px(ctx, 4, 5, 2, 7, '#784621');
          px(ctx, 8, 5, 2, 6, '#94a3b8');
          px(ctx, 12, 5, 3, 7, '#475569');
          px(ctx, 11, 9, 5, 4, '#334155');
        });

      // --- 34 NEW COZY HOUSE INTERIOR DECORATIONS ---
      case 'sofa_cream':
      case 'sofa_berry': {
        const main = itemId === 'sofa_cream' ? '#f5efe0' : '#e87996';
        const hi = itemId === 'sofa_cream' ? '#ffffff' : '#f9a8be';
        const sh = itemId === 'sofa_cream' ? '#d8ceb8' : '#be4b69';
        return makeCanvas(32, 18, (ctx) => {
          px(ctx, 2, 15, 28, 3, 'rgba(30,15,10,0.22)');
          px(ctx, 2, 3, 28, 13, OUT);
          px(ctx, 3, 4, 26, 11, main);
          px(ctx, 4, 5, 24, 3, hi);
          px(ctx, 6, 9, 20, 5, sh);
          px(ctx, 15, 5, 2, 9, sh);
          px(ctx, 7, 7, 4, 4, '#ffd026');
        });
      }
      case 'beanbag_blue':
        return makeCanvas(16, 16, (ctx) => {
          px(ctx, 2, 13, 12, 3, 'rgba(30,15,10,0.22)');
          px(ctx, 2, 4, 12, 10, OUT);
          px(ctx, 3, 5, 10, 8, '#3b82f6');
          px(ctx, 4, 6, 7, 4, '#93c5fd');
        });
      case 'coffee_table':
        return makeCanvas(32, 16, (ctx) => {
          px(ctx, 2, 13, 28, 3, 'rgba(30,15,10,0.22)');
          px(ctx, 3, 4, 26, 10, OUT);
          px(ctx, 4, 5, 24, 7, '#b5743e');
          px(ctx, 5, 6, 22, 3, '#d9985c');
          px(ctx, 8, 6, 5, 4, '#fef3c7');
          px(ctx, 19, 6, 4, 4, '#38bdf8');
        });
      case 'tv_retro':
        return makeCanvas(32, 18, (ctx) => {
          px(ctx, 2, 15, 28, 3, 'rgba(30,15,10,0.25)');
          px(ctx, 3, 8, 26, 8, OUT);
          px(ctx, 4, 9, 24, 6, '#784621');
          px(ctx, 8, 2, 16, 10, OUT);
          px(ctx, 9, 3, 14, 8, '#334155');
          px(ctx, 10, 4, 10, 6, '#38bdf8');
          px(ctx, 12, 5, 4, 3, '#fde047');
          px(ctx, 21, 5, 1, 2, '#ef4444');
        });
      case 'piano_wood':
        return makeCanvas(32, 18, (ctx) => {
          px(ctx, 2, 15, 28, 3, 'rgba(30,15,10,0.25)');
          px(ctx, 3, 2, 26, 14, OUT);
          px(ctx, 4, 3, 24, 12, '#5c2d16');
          px(ctx, 6, 8, 20, 4, '#ffffff');
          for (let x = 7; x < 25; x += 3) px(ctx, x, 8, 1, 2, '#111827');
        });
      case 'desk_study':
        return makeCanvas(32, 18, (ctx) => {
          px(ctx, 2, 15, 28, 3, 'rgba(30,15,10,0.22)');
          px(ctx, 2, 5, 28, 11, OUT);
          px(ctx, 3, 6, 26, 9, '#b5743e');
          px(ctx, 10, 3, 10, 7, '#1e293b');
          px(ctx, 11, 4, 8, 5, '#60a5fa');
          px(ctx, 23, 4, 4, 5, '#fde047');
        });
      case 'rug_pokeball':
        return makeCanvas(32, 32, (ctx) => {
          px(ctx, 4, 4, 24, 24, '#111827');
          px(ctx, 6, 6, 20, 9, '#ef4444');
          px(ctx, 6, 17, 20, 9, '#f8fafc');
          px(ctx, 12, 12, 8, 8, '#111827');
          px(ctx, 14, 14, 4, 4, '#ffffff');
        });
      case 'rug_star':
        return makeCanvas(32, 32, (ctx) => {
          px(ctx, 3, 3, 26, 26, '#3b4f94');
          px(ctx, 5, 5, 22, 22, '#24356e');
          px(ctx, 13, 7, 6, 18, '#ffd026');
          px(ctx, 7, 13, 18, 6, '#ffd026');
          px(ctx, 11, 11, 10, 10, '#fef08a');
        });
      case 'coffee_bar':
        return makeCanvas(16, 18, (ctx) => {
          px(ctx, 2, 15, 12, 3, 'rgba(30,15,10,0.22)');
          px(ctx, 2, 7, 12, 9, OUT);
          px(ctx, 3, 8, 10, 7, '#8c5328');
          px(ctx, 4, 3, 7, 6, '#475569');
          px(ctx, 5, 4, 5, 3, '#cbd5e1');
          px(ctx, 11, 6, 2, 3, '#ffffff');
        });
      case 'pantry_shelf':
        return makeCanvas(16, 32, (ctx) => {
          px(ctx, 2, 28, 12, 3, 'rgba(30,15,10,0.25)');
          px(ctx, 2, 2, 12, 27, OUT);
          px(ctx, 3, 3, 10, 25, '#a66838');
          px(ctx, 4, 5, 8, 5, '#5c3317');
          px(ctx, 5, 6, 2, 4, '#ef4444');
          px(ctx, 9, 6, 2, 4, '#facc15');
          px(ctx, 4, 12, 8, 5, '#5c3317');
          px(ctx, 5, 13, 2, 4, '#4ade80');
          px(ctx, 9, 13, 2, 4, '#f472b6');
        });
      case 'kitchen_island':
        return makeCanvas(32, 16, (ctx) => {
          px(ctx, 2, 13, 28, 3, 'rgba(30,15,10,0.24)');
          px(ctx, 2, 3, 28, 11, OUT);
          px(ctx, 3, 4, 26, 9, '#f1ece1');
          px(ctx, 3, 9, 26, 4, '#8c5328');
          px(ctx, 7, 5, 7, 3, '#d97706');
          px(ctx, 19, 5, 5, 3, '#22c55e');
        });
      case 'fruit_basket_table':
        return makeCanvas(16, 16, (ctx) => {
          px(ctx, 2, 13, 12, 3, 'rgba(30,15,10,0.22)');
          px(ctx, 3, 6, 10, 8, OUT);
          px(ctx, 4, 7, 8, 6, '#b5743e');
          px(ctx, 5, 3, 6, 4, '#d97706');
          px(ctx, 6, 4, 2, 2, '#ef4444');
          px(ctx, 9, 4, 2, 2, '#facc15');
        });
      case 'hinoki_tub':
        return makeCanvas(32, 18, (ctx) => {
          px(ctx, 2, 15, 28, 3, 'rgba(30,15,10,0.24)');
          px(ctx, 2, 4, 28, 12, OUT);
          px(ctx, 3, 5, 26, 10, '#d49a60');
          px(ctx, 5, 7, 22, 6, '#38bdf8');
          px(ctx, 7, 8, 10, 2, '#bae6fd');
        });
      case 'towel_rack':
        return makeCanvas(16, 16, (ctx) => {
          px(ctx, 3, 2, 10, 12, OUT);
          px(ctx, 4, 3, 8, 10, '#a66838');
          px(ctx, 5, 4, 6, 3, '#f8fafc');
          px(ctx, 5, 8, 6, 3, '#93c5fd');
        });
      case 'laundry_basket':
        return makeCanvas(16, 16, (ctx) => {
          px(ctx, 3, 13, 10, 3, 'rgba(30,15,10,0.22)');
          px(ctx, 3, 5, 10, 9, OUT);
          px(ctx, 4, 6, 8, 7, '#c7874e');
          px(ctx, 5, 4, 6, 3, '#fef3c7');
        });
      case 'bed_sky':
      case 'bed_sakura': {
        const blanket = itemId === 'bed_sky' ? '#38bdf8' : '#f472b6';
        const hi = itemId === 'bed_sky' ? '#bae6fd' : '#fbcfe8';
        return makeCanvas(32, 32, (ctx) => {
          px(ctx, 2, 27, 28, 4, 'rgba(30,15,10,0.24)');
          px(ctx, 3, 3, 26, 25, OUT);
          px(ctx, 4, 4, 24, 5, '#8c5328');
          px(ctx, 5, 9, 10, 5, '#ffffff');
          px(ctx, 17, 9, 10, 5, '#ffffff');
          px(ctx, 4, 14, 24, 13, blanket);
          px(ctx, 5, 15, 22, 4, hi);
        });
      }
      case 'wardrobe_oak':
        return makeCanvas(32, 32, (ctx) => {
          px(ctx, 2, 28, 28, 3, 'rgba(30,15,10,0.25)');
          px(ctx, 3, 2, 26, 27, OUT);
          px(ctx, 4, 3, 24, 25, '#a66838');
          px(ctx, 15, 4, 2, 23, '#5c3317');
          px(ctx, 13, 14, 1, 3, '#ffd026');
          px(ctx, 18, 14, 1, 3, '#ffd026');
        });
      case 'nightstand_lamp':
        return makeCanvas(16, 18, (ctx) => {
          px(ctx, 2, 15, 12, 3, 'rgba(30,15,10,0.22)');
          px(ctx, 3, 8, 10, 8, OUT);
          px(ctx, 4, 9, 8, 6, '#9e6232');
          px(ctx, 5, 2, 6, 5, '#fde047');
          px(ctx, 7, 7, 2, 2, '#78350f');
        });
      case 'vanity_table':
        return makeCanvas(32, 18, (ctx) => {
          px(ctx, 2, 15, 28, 3, 'rgba(30,15,10,0.22)');
          px(ctx, 10, 1, 12, 8, OUT);
          px(ctx, 11, 2, 10, 6, '#bae6fd');
          px(ctx, 3, 8, 26, 8, OUT);
          px(ctx, 4, 9, 24, 6, '#f8fafc');
          px(ctx, 6, 10, 4, 3, '#f472b6');
        });
      case 'monstera_pot':
        return makeCanvas(16, 18, (ctx) => {
          px(ctx, 4, 15, 8, 3, 'rgba(30,15,10,0.22)');
          px(ctx, 4, 10, 8, 6, '#f5efe0');
          px(ctx, 2, 3, 12, 8, '#15803d');
          px(ctx, 4, 2, 8, 6, '#4ade80');
        });
      case 'bonsai_tree':
        return makeCanvas(16, 18, (ctx) => {
          px(ctx, 3, 15, 10, 3, 'rgba(30,15,10,0.22)');
          px(ctx, 3, 11, 10, 5, '#1e3a8a');
          px(ctx, 7, 7, 3, 5, '#78350f');
          px(ctx, 3, 3, 10, 5, '#f472b6');
          px(ctx, 5, 2, 6, 3, '#fbcfe8');
        });
      case 'aquarium_large':
        return makeCanvas(32, 18, (ctx) => {
          px(ctx, 2, 15, 28, 3, 'rgba(30,15,10,0.24)');
          px(ctx, 2, 2, 28, 14, OUT);
          px(ctx, 3, 11, 26, 4, '#5c3317');
          px(ctx, 3, 3, 26, 8, '#0284c7');
          px(ctx, 5, 5, 4, 2, '#fb923c');
          px(ctx, 18, 6, 4, 2, '#fde047');
          px(ctx, 12, 8, 3, 3, '#4ade80');
        });
      case 'trophy_case':
        return makeCanvas(16, 32, (ctx) => {
          px(ctx, 2, 28, 12, 3, 'rgba(30,15,10,0.25)');
          px(ctx, 2, 2, 12, 27, OUT);
          px(ctx, 3, 3, 10, 25, '#784621');
          px(ctx, 4, 4, 8, 16, '#dbeafe');
          px(ctx, 6, 6, 4, 4, '#ffd026');
          px(ctx, 6, 13, 4, 4, '#f59e0b');
        });
      case 'plush_shelf':
        return makeCanvas(32, 18, (ctx) => {
          px(ctx, 2, 15, 28, 3, 'rgba(30,15,10,0.24)');
          px(ctx, 2, 4, 28, 12, OUT);
          px(ctx, 3, 5, 26, 10, '#a66838');
          px(ctx, 5, 6, 5, 5, '#facc15');
          px(ctx, 13, 6, 5, 5, '#c27b43');
          px(ctx, 21, 6, 5, 5, '#38bdf8');
        });
      case 'guitar_stand':
        return makeCanvas(16, 18, (ctx) => {
          px(ctx, 5, 15, 6, 3, 'rgba(30,15,10,0.22)');
          px(ctx, 7, 2, 2, 7, '#78350f');
          px(ctx, 4, 8, 8, 8, '#d97706');
          px(ctx, 7, 11, 2, 2, '#3b1f0c');
        });
      case 'candle_cluster':
        return makeCanvas(16, 16, (ctx) => {
          px(ctx, 3, 10, 10, 5, '#8c5328');
          px(ctx, 4, 6, 2, 5, '#fffbeb');
          px(ctx, 7, 4, 2, 7, '#fef3c7');
          px(ctx, 10, 7, 2, 4, '#fbcfe8');
          px(ctx, 4, 5, 2, 1, '#f59e0b');
          px(ctx, 7, 3, 2, 1, '#f59e0b');
          px(ctx, 10, 6, 2, 1, '#f59e0b');
        });
      case 'globe_stand':
        return makeCanvas(16, 18, (ctx) => {
          px(ctx, 5, 13, 6, 4, '#78350f');
          px(ctx, 4, 4, 8, 8, '#38bdf8');
          px(ctx, 6, 5, 4, 3, '#22c55e');
          px(ctx, 8, 8, 3, 3, '#4ade80');
        });
      case 'wall_poster_pika':
        return makeCanvas(16, 16, (ctx) => {
          px(ctx, 2, 2, 12, 12, OUT);
          px(ctx, 3, 3, 10, 10, '#38bdf8');
          px(ctx, 5, 5, 6, 6, '#facc15');
          px(ctx, 6, 8, 1, 1, '#ef4444');
          px(ctx, 9, 8, 1, 1, '#ef4444');
        });
      case 'wall_window':
        return makeCanvas(32, 16, (ctx) => {
          px(ctx, 2, 1, 28, 14, OUT);
          px(ctx, 3, 2, 26, 12, '#7dd3fc');
          px(ctx, 15, 2, 2, 12, '#ffffff');
          px(ctx, 3, 7, 26, 2, '#ffffff');
          px(ctx, 3, 2, 4, 12, '#f472b6');
          px(ctx, 25, 2, 4, 12, '#f472b6');
        });
      case 'wall_shelf_plants':
        return makeCanvas(18, 14, (ctx) => {
          px(ctx, 2, 8, 14, 3, '#784621');
          px(ctx, 4, 4, 4, 4, '#22c55e');
          px(ctx, 10, 3, 4, 5, '#4ade80');
        });
      case 'wall_wreath':
        return makeCanvas(16, 16, (ctx) => {
          px(ctx, 3, 3, 10, 10, '#15803d');
          px(ctx, 6, 6, 4, 4, '#f3e5c8');
          px(ctx, 4, 5, 2, 2, '#ef4444');
          px(ctx, 10, 9, 2, 2, '#fde047');
        });
      case 'wall_garland':
        return makeCanvas(32, 12, (ctx) => {
          px(ctx, 1, 3, 30, 1, '#5c3317');
          const cols = ['#ef4444', '#fde047', '#38bdf8', '#4ade80', '#f472b6'];
          for (let i = 0; i < 5; i++) {
            px(ctx, 3 + i * 6, 4, 4, 4, cols[i]);
          }
        });
      case 'sofa_velvet_blue':
        return makeCanvas(32, 18, (ctx) => {
          px(ctx, 2, 15, 28, 3, 'rgba(30,15,10,0.22)');
          px(ctx, 1, 2, 30, 14, OUT);
          px(ctx, 3, 3, 26, 6, '#1d4ed8');
          px(ctx, 4, 4, 24, 3, '#3b82f6');
          px(ctx, 3, 9, 26, 5, '#2563eb');
          px(ctx, 7, 5, 2, 2, '#fde047');
          px(ctx, 15, 5, 2, 2, '#fde047');
          px(ctx, 23, 5, 2, 2, '#fde047');
        });
      case 'arcade_cabinet':
        return makeCanvas(16, 30, (ctx) => {
          px(ctx, 2, 27, 12, 3, 'rgba(20,10,10,0.26)');
          px(ctx, 2, 2, 12, 26, OUT);
          px(ctx, 3, 3, 10, 24, '#312e81');
          px(ctx, 4, 4, 8, 3, '#f43f5e');
          px(ctx, 4, 8, 8, 7, '#0f172a');
          px(ctx, 5, 9, 6, 5, '#38bdf8');
          px(ctx, 7, 11, 2, 2, '#facc15');
          px(ctx, 3, 16, 10, 3, '#4f46e5');
          px(ctx, 5, 17, 2, 1, '#ef4444');
          px(ctx, 9, 17, 2, 1, '#22c55e');
        });
      case 'tea_set_lowtable':
        return makeCanvas(32, 30, (ctx) => {
          px(ctx, 3, 26, 26, 3, 'rgba(30,15,10,0.22)');
          px(ctx, 3, 5, 26, 22, OUT);
          px(ctx, 4, 6, 24, 20, '#e11d48');
          px(ctx, 6, 8, 20, 16, '#fb7185');
          px(ctx, 7, 9, 18, 12, '#a66838');
          px(ctx, 8, 10, 16, 10, '#c98850');
          px(ctx, 13, 12, 5, 5, '#15803d');
          px(ctx, 14, 13, 3, 2, '#4ade80');
          px(ctx, 9, 15, 3, 3, '#fef3c7');
          px(ctx, 20, 15, 3, 3, '#fef3c7');
        });
      case 'indoor_swing_chair':
        return makeCanvas(16, 18, (ctx) => {
          px(ctx, 3, 15, 10, 3, 'rgba(30,15,10,0.22)');
          px(ctx, 7, 1, 2, 4, '#784621');
          px(ctx, 2, 4, 12, 12, OUT);
          px(ctx, 3, 5, 10, 10, '#d6a46c');
          px(ctx, 4, 8, 8, 6, '#fbcfe8');
          px(ctx, 5, 9, 6, 3, '#f472b6');
        });
      case 'canopy_bed':
        return makeCanvas(32, 32, (ctx) => {
          px(ctx, 2, 28, 28, 3, 'rgba(30,15,10,0.24)');
          px(ctx, 2, 2, 28, 27, OUT);
          px(ctx, 3, 3, 26, 5, '#fef3c7');
          px(ctx, 3, 3, 4, 25, '#fde68a');
          px(ctx, 25, 3, 4, 25, '#fde68a');
          px(ctx, 7, 10, 18, 18, '#f8fafc');
          px(ctx, 7, 16, 18, 12, '#8b5cf6');
          px(ctx, 8, 17, 16, 5, '#a78bfa');
          px(ctx, 9, 11, 6, 4, '#fce7f3');
          px(ctx, 17, 11, 6, 4, '#fce7f3');
        });
      case 'sewing_table':
        return makeCanvas(32, 18, (ctx) => {
          px(ctx, 2, 15, 28, 3, 'rgba(30,15,10,0.22)');
          px(ctx, 2, 7, 28, 9, OUT);
          px(ctx, 3, 8, 26, 7, '#b57b45');
          px(ctx, 6, 2, 10, 6, '#38bdf8');
          px(ctx, 8, 4, 6, 3, '#e0f2fe');
          px(ctx, 19, 4, 5, 4, '#f43f5e');
          px(ctx, 24, 5, 4, 3, '#fde047');
        });
      case 'cat_tower':
        return makeCanvas(16, 30, (ctx) => {
          px(ctx, 2, 27, 12, 3, 'rgba(30,15,10,0.24)');
          px(ctx, 2, 22, 12, 6, '#d6b48c');
          px(ctx, 6, 10, 4, 13, '#b8926a');
          px(ctx, 2, 13, 12, 4, '#f3dec2');
          px(ctx, 3, 3, 10, 8, '#e8cda8');
          px(ctx, 5, 5, 6, 4, '#784621');
        });
      case 'indoor_fountain':
        return makeCanvas(16, 18, (ctx) => {
          px(ctx, 2, 15, 12, 3, 'rgba(30,15,10,0.22)');
          px(ctx, 2, 8, 12, 8, '#475569');
          px(ctx, 4, 9, 8, 5, '#38bdf8');
          px(ctx, 10, 3, 2, 8, '#65a30d');
          px(ctx, 6, 5, 5, 2, '#84cc16');
          px(ctx, 6, 7, 2, 4, '#bae6fd');
        });
      case 'terrarium_stand':
        return makeCanvas(16, 18, (ctx) => {
          px(ctx, 3, 15, 10, 3, 'rgba(30,15,10,0.22)');
          px(ctx, 4, 11, 8, 5, '#8c5328');
          px(ctx, 3, 3, 10, 9, '#bae6fd');
          px(ctx, 4, 4, 8, 7, '#e0f2fe');
          px(ctx, 5, 7, 6, 4, '#22c55e');
          px(ctx, 7, 6, 2, 2, '#f472b6');
        });
      case 'wall_neon_star':
        return makeCanvas(16, 16, (ctx) => {
          px(ctx, 7, 2, 2, 12, '#fde047');
          px(ctx, 2, 7, 12, 2, '#fde047');
          px(ctx, 4, 4, 8, 8, '#f59e0b');
          px(ctx, 6, 6, 4, 4, '#fef9c3');
        });
      case 'wall_tapestries':
        return makeCanvas(32, 16, (ctx) => {
          px(ctx, 2, 1, 28, 2, '#784621');
          px(ctx, 4, 3, 24, 12, OUT);
          px(ctx, 5, 4, 22, 10, '#1e3a8a');
          px(ctx, 5, 9, 22, 5, '#15803d');
          px(ctx, 11, 6, 10, 5, '#64748b');
          px(ctx, 21, 5, 3, 3, '#fde047');
        });

      // --- LAMPS & LIGHTING FIXTURES ---
      case 'mushroom_lamp':
        return makeCanvas(16, 18, (ctx) => {
          px(ctx, 4, 15, 8, 2, 'rgba(30,15,10,0.22)');
          // Warm glowing red/coral mushroom cap with cream spots
          px(ctx, 3, 2, 10, 7, OUT);
          px(ctx, 4, 3, 8, 5, '#e85d5d');
          px(ctx, 5, 3, 6, 2, '#f88b7e');
          px(ctx, 5, 4, 2, 2, '#fffbeb');
          px(ctx, 9, 5, 2, 2, '#fef08a');
          // Cream glowing stem & wooden base
          px(ctx, 6, 9, 4, 6, OUT);
          px(ctx, 7, 9, 2, 5, '#fef3c7');
          px(ctx, 5, 14, 6, 2, OUT);
          px(ctx, 6, 14, 4, 1, '#9e6232');
        });

      case 'stained_glass_lamp':
        return makeCanvas(18, 22, (ctx) => {
          px(ctx, 5, 19, 8, 2, 'rgba(30,15,10,0.22)');
          // Tiffany stained glass dome
          px(ctx, 3, 2, 12, 8, OUT);
          px(ctx, 4, 3, 10, 6, '#38bdf8');
          px(ctx, 4, 3, 4, 3, '#facc15');
          px(ctx, 10, 3, 4, 3, '#f472b6');
          px(ctx, 7, 5, 4, 4, '#4ade80');
          px(ctx, 5, 8, 8, 1, '#fef08a');
          // Brass stem & base
          px(ctx, 8, 10, 2, 9, OUT);
          px(ctx, 8, 10, 2, 8, '#d97706');
          px(ctx, 5, 18, 8, 2, OUT);
          px(ctx, 6, 18, 6, 1, '#f59e0b');
        });

      case 'moon_lamp':
        return makeCanvas(16, 18, (ctx) => {
          px(ctx, 4, 15, 8, 2, 'rgba(30,15,10,0.22)');
          // Wooden cradle stand
          px(ctx, 5, 12, 6, 4, OUT);
          px(ctx, 6, 13, 4, 2, '#9e6232');
          // Glowing lunar orb
          px(ctx, 4, 2, 8, 10, OUT);
          px(ctx, 5, 3, 6, 8, '#fef3c7');
          px(ctx, 6, 4, 4, 6, '#fffbeb');
          px(ctx, 6, 5, 2, 2, '#fde68a');
          px(ctx, 9, 8, 2, 2, '#fcd34d');
        });

      case 'sakura_lantern':
        return makeCanvas(16, 26, (ctx) => {
          px(ctx, 4, 23, 8, 2, 'rgba(30,15,10,0.22)');
          // Tall paper lantern shade
          px(ctx, 4, 2, 8, 12, OUT);
          px(ctx, 5, 3, 6, 10, '#fbcfe8');
          px(ctx, 6, 4, 4, 8, '#fdf2f8');
          px(ctx, 5, 6, 6, 1, '#ec4899');
          px(ctx, 5, 10, 6, 1, '#ec4899');
          px(ctx, 7, 5, 2, 2, '#f43f5e');
          // Dark bamboo legs
          px(ctx, 5, 14, 2, 9, OUT);
          px(ctx, 9, 14, 2, 9, OUT);
          px(ctx, 6, 15, 4, 2, '#784621');
        });

      case 'crystal_chandelier':
        return makeCanvas(24, 18, (ctx) => {
          // Brass chain from ceiling
          px(ctx, 11, 0, 2, 4, '#b45309');
          // Curved chandelier arms
          px(ctx, 4, 7, 16, 3, OUT);
          px(ctx, 5, 8, 14, 1, '#f59e0b');
          px(ctx, 10, 4, 4, 7, '#d97706');
          // Glowing candles
          px(ctx, 4, 4, 2, 4, '#fffbeb');
          px(ctx, 11, 2, 2, 4, '#fffbeb');
          px(ctx, 18, 4, 2, 4, '#fffbeb');
          px(ctx, 4, 3, 2, 1, '#fde047');
          px(ctx, 11, 1, 2, 1, '#fde047');
          px(ctx, 18, 3, 2, 1, '#fde047');
          // Hanging sparkle crystals
          px(ctx, 6, 10, 2, 5, '#bae6fd');
          px(ctx, 11, 11, 2, 6, '#e0f2fe');
          px(ctx, 16, 10, 2, 5, '#bae6fd');
        });

      case 'pendant_brass_lamp':
        return makeCanvas(18, 16, (ctx) => {
          px(ctx, 8, 0, 2, 5, '#59351a');
          px(ctx, 4, 5, 10, 6, OUT);
          px(ctx, 5, 6, 8, 4, '#d97706');
          px(ctx, 6, 6, 6, 2, '#fbbf24');
          px(ctx, 7, 10, 4, 3, '#fef08a');
        });

      case 'wall_lantern_sconce':
        return makeCanvas(16, 16, (ctx) => {
          px(ctx, 3, 4, 3, 6, OUT);
          px(ctx, 4, 5, 2, 4, '#784621');
          px(ctx, 6, 5, 6, 2, '#92400e');
          px(ctx, 7, 7, 6, 7, OUT);
          px(ctx, 8, 8, 4, 5, '#fef08a');
          px(ctx, 9, 9, 2, 3, '#ffffff');
        });

      case 'pokeball_lamp':
        return makeCanvas(16, 18, (ctx) => {
          px(ctx, 4, 15, 8, 2, 'rgba(30,15,10,0.22)');
          px(ctx, 4, 3, 8, 9, OUT);
          px(ctx, 5, 4, 6, 4, '#ef4444');
          px(ctx, 5, 8, 6, 3, '#f8fafc');
          px(ctx, 5, 7, 6, 1, OUT);
          px(ctx, 7, 6, 2, 3, '#fef08a');
          px(ctx, 6, 12, 4, 3, OUT);
          px(ctx, 7, 12, 2, 2, '#475569');
        });

      case 'lava_lamp':
        return makeCanvas(14, 22, (ctx) => {
          px(ctx, 4, 19, 6, 2, 'rgba(30,15,10,0.22)');
          // Metal cap & cone base
          px(ctx, 4, 2, 6, 3, OUT);
          px(ctx, 5, 3, 4, 1, '#cbd5e1');
          // Glowing purple-pink glass chamber
          px(ctx, 4, 5, 6, 10, OUT);
          px(ctx, 5, 6, 4, 8, '#7c3aed');
          px(ctx, 5, 7, 2, 3, '#f472b6');
          px(ctx, 7, 11, 2, 3, '#fb7185');
          // Chrome cone base
          px(ctx, 3, 15, 8, 5, OUT);
          px(ctx, 4, 16, 6, 3, '#94a3b8');
        });

      case 'cloud_neon_lamp':
        return makeCanvas(22, 14, (ctx) => {
          px(ctx, 4, 4, 14, 7, OUT);
          px(ctx, 7, 2, 8, 8, OUT);
          px(ctx, 5, 5, 12, 5, '#e0f2fe');
          px(ctx, 8, 3, 6, 6, '#ffffff');
          px(ctx, 7, 7, 8, 2, '#bae6fd');
        });

      // --- ADDITIONAL KITCHEN FURNITURE & DECOR ---
      case 'bakery_display':
        return makeCanvas(24, 24, (ctx) => {
          px(ctx, 2, 21, 20, 3, 'rgba(30,15,10,0.22)');
          px(ctx, 2, 3, 20, 19, OUT);
          px(ctx, 3, 12, 18, 9, '#9e6232');
          px(ctx, 4, 4, 16, 8, '#e0f2fe');
          // Pastries & cupcakes on display shelves
          px(ctx, 5, 6, 3, 2, '#f472b6');
          px(ctx, 10, 6, 4, 2, '#d97706');
          px(ctx, 16, 6, 3, 2, '#fde047');
          px(ctx, 5, 9, 4, 2, '#a16207');
          px(ctx, 11, 9, 3, 2, '#fb7185');
          px(ctx, 15, 9, 4, 2, '#fcd34d');
          px(ctx, 6, 15, 12, 4, '#784621');
        });

      case 'dish_cabinet':
        return makeCanvas(18, 32, (ctx) => {
          px(ctx, 2, 29, 14, 3, 'rgba(30,15,10,0.22)');
          px(ctx, 2, 2, 14, 28, OUT);
          px(ctx, 3, 3, 12, 26, '#c78c56');
          px(ctx, 4, 4, 10, 14, '#e0f2fe');
          // Stacked plates & mugs inside glass
          px(ctx, 5, 6, 4, 3, '#ffffff');
          px(ctx, 10, 7, 3, 2, '#38bdf8');
          px(ctx, 5, 12, 4, 4, '#f8fafc');
          px(ctx, 10, 12, 3, 4, '#f472b6');
          px(ctx, 4, 20, 10, 7, '#8c5328');
          px(ctx, 8, 23, 2, 1, '#ffd026');
        });

      case 'spice_rack_wall':
        return makeCanvas(20, 14, (ctx) => {
          px(ctx, 2, 2, 16, 10, OUT);
          px(ctx, 3, 3, 14, 8, '#a66838');
          px(ctx, 4, 4, 3, 5, '#ef4444');
          px(ctx, 8, 4, 3, 5, '#22c55e');
          px(ctx, 12, 4, 4, 5, '#eab308');
          px(ctx, 3, 9, 14, 2, '#784621');
        });

      case 'wine_berry_rack':
        return makeCanvas(18, 22, (ctx) => {
          px(ctx, 2, 19, 14, 3, 'rgba(30,15,10,0.22)');
          px(ctx, 2, 3, 14, 17, OUT);
          px(ctx, 3, 4, 12, 15, '#784621');
          px(ctx, 4, 5, 10, 11, '#472614');
          px(ctx, 5, 6, 2, 4, '#7c3aed');
          px(ctx, 8, 6, 2, 4, '#e11d48');
          px(ctx, 11, 6, 2, 4, '#16a34a');
          px(ctx, 5, 11, 2, 4, '#f59e0b');
          px(ctx, 8, 11, 2, 4, '#0284c7');
          px(ctx, 11, 11, 2, 4, '#be185d');
        });

      case 'breakfast_nook':
        return makeCanvas(28, 18, (ctx) => {
          px(ctx, 2, 15, 24, 3, 'rgba(30,15,10,0.22)');
          px(ctx, 2, 6, 24, 10, OUT);
          px(ctx, 3, 7, 22, 6, '#e5b87c');
          px(ctx, 3, 7, 22, 2, '#f8e2bd');
          // Pancake stack & orange juice
          px(ctx, 8, 4, 6, 4, '#d97706');
          px(ctx, 9, 3, 4, 2, '#fef08a');
          px(ctx, 17, 3, 3, 5, '#fb923c');
          px(ctx, 5, 13, 3, 3, '#784621');
          px(ctx, 20, 13, 3, 3, '#784621');
        });

      case 'herb_window_box':
        return makeCanvas(20, 14, (ctx) => {
          px(ctx, 2, 7, 16, 6, OUT);
          px(ctx, 3, 8, 14, 4, '#a66838');
          px(ctx, 4, 3, 4, 5, '#15803d');
          px(ctx, 9, 2, 4, 6, '#22c55e');
          px(ctx, 13, 4, 3, 4, '#4ade80');
          px(ctx, 10, 3, 1, 1, '#f472b6');
        });

      case 'rug_gingham':
        return makeCanvas(44, 28, (ctx) => {
          px(ctx, 2, 2, 40, 24, OUT);
          for (let y = 3; y < 25; y += 4) {
            for (let x = 3; x < 41; x += 4) {
              const odd = ((x + y) / 4) % 2 === 0;
              px(ctx, x, y, 4, 4, odd ? '#f87171' : '#fef2f2');
            }
          }
        });

      case 'rug_fruit':
        return makeCanvas(32, 28, (ctx) => {
          px(ctx, 4, 6, 24, 18, OUT);
          px(ctx, 5, 7, 22, 16, '#fb7185');
          px(ctx, 7, 9, 18, 12, '#f43f5e');
          px(ctx, 12, 3, 8, 4, '#22c55e');
          px(ctx, 10, 12, 2, 2, '#fef08a');
          px(ctx, 18, 14, 2, 2, '#fef08a');
          px(ctx, 14, 17, 2, 2, '#fef08a');
        });

      // --- ADDITIONAL BATHROOM FURNITURE & DECOR ---
      case 'jacuzzi_corner':
        return makeCanvas(32, 18, (ctx) => {
          px(ctx, 2, 15, 28, 3, 'rgba(30,15,10,0.22)');
          px(ctx, 2, 4, 28, 12, OUT);
          px(ctx, 3, 5, 26, 10, '#e2e8f0');
          px(ctx, 5, 6, 22, 6, '#38bdf8');
          px(ctx, 7, 7, 5, 2, '#ffffff');
          px(ctx, 16, 7, 6, 2, '#e0f2fe');
          px(ctx, 23, 8, 3, 2, '#ffffff');
          px(ctx, 4, 13, 24, 2, '#94a3b8');
        });

      case 'shower_cabin':
        return makeCanvas(18, 32, (ctx) => {
          px(ctx, 2, 29, 14, 3, 'rgba(30,15,10,0.22)');
          px(ctx, 2, 2, 14, 28, OUT);
          px(ctx, 3, 3, 12, 22, '#bae6fd');
          px(ctx, 4, 4, 10, 20, '#e0f2fe');
          px(ctx, 7, 4, 4, 2, '#94a3b8');
          px(ctx, 7, 8, 1, 5, '#38bdf8');
          px(ctx, 10, 9, 1, 6, '#38bdf8');
          px(ctx, 3, 25, 12, 4, '#f8fafc');
        });

      case 'linen_cabinet':
        return makeCanvas(16, 30, (ctx) => {
          px(ctx, 2, 27, 12, 3, 'rgba(30,15,10,0.22)');
          px(ctx, 2, 2, 12, 26, OUT);
          px(ctx, 3, 3, 10, 24, '#f1f5f9');
          px(ctx, 4, 5, 8, 6, '#cbd5e1');
          px(ctx, 5, 6, 6, 2, '#7dd3fc');
          px(ctx, 5, 9, 6, 2, '#f9a8d4');
          px(ctx, 4, 13, 8, 12, '#cbd5e1');
          px(ctx, 10, 18, 1, 2, '#64748b');
        });

      case 'bath_hamper_wood':
        return makeCanvas(16, 18, (ctx) => {
          px(ctx, 3, 15, 10, 2, 'rgba(30,15,10,0.2)');
          px(ctx, 3, 4, 10, 12, OUT);
          px(ctx, 4, 5, 8, 10, '#c78c56');
          px(ctx, 4, 7, 8, 1, '#8c5328');
          px(ctx, 4, 10, 8, 1, '#8c5328');
          px(ctx, 5, 3, 6, 2, '#a7f3d0');
        });

      case 'wall_tile_mirror':
        return makeCanvas(18, 18, (ctx) => {
          px(ctx, 3, 2, 12, 14, OUT);
          px(ctx, 4, 3, 10, 12, '#fef08a');
          px(ctx, 5, 4, 8, 10, '#bae6fd');
          px(ctx, 6, 5, 2, 6, '#ffffff');
        });

      case 'rug_cloud':
        return makeCanvas(36, 24, (ctx) => {
          px(ctx, 4, 6, 28, 14, OUT);
          px(ctx, 8, 3, 20, 18, OUT);
          px(ctx, 5, 7, 26, 12, '#f8fafc');
          px(ctx, 9, 4, 18, 16, '#ffffff');
          px(ctx, 9, 14, 18, 3, '#e0f2fe');
        });

      case 'rug_waterdrop':
        return makeCanvas(32, 26, (ctx) => {
          px(ctx, 4, 5, 24, 18, OUT);
          px(ctx, 5, 6, 22, 16, '#38bdf8');
          px(ctx, 8, 9, 16, 10, '#7dd3fc');
          px(ctx, 12, 12, 8, 4, '#e0f2fe');
        });

      // --- ADDITIONAL BEDROOM / LIVING FURNITURE & DECOR ---
      case 'bunk_bed':
        return makeCanvas(32, 32, (ctx) => {
          px(ctx, 2, 28, 28, 3, 'rgba(30,15,10,0.24)');
          px(ctx, 2, 2, 28, 27, OUT);
          px(ctx, 3, 3, 26, 25, '#8c5328');
          // Top bunk
          px(ctx, 5, 5, 22, 7, '#f8fafc');
          px(ctx, 10, 7, 17, 5, '#38bdf8');
          // Bottom bunk
          px(ctx, 5, 17, 22, 9, '#f8fafc');
          px(ctx, 10, 19, 17, 7, '#f472b6');
          // Wooden ladder on right
          px(ctx, 24, 6, 2, 22, '#d49a60');
        });

      case 'armchair_tufted':
        return makeCanvas(20, 20, (ctx) => {
          px(ctx, 3, 17, 14, 2, 'rgba(30,15,10,0.22)');
          px(ctx, 2, 3, 16, 15, OUT);
          px(ctx, 3, 4, 14, 12, '#be4b69');
          px(ctx, 4, 5, 12, 4, '#e87996');
          px(ctx, 5, 10, 10, 5, '#9d174d');
          px(ctx, 6, 7, 2, 1, '#fde047');
          px(ctx, 12, 7, 2, 1, '#fde047');
        });

      case 'gaming_pc_desk':
        return makeCanvas(32, 22, (ctx) => {
          px(ctx, 2, 19, 28, 3, 'rgba(30,15,10,0.24)');
          // Desk frame
          px(ctx, 2, 9, 28, 11, OUT);
          px(ctx, 3, 10, 26, 9, '#334155');
          px(ctx, 3, 10, 26, 2, '#64748b');
          // Dual glowing monitors
          px(ctx, 6, 2, 12, 8, OUT);
          px(ctx, 7, 3, 10, 6, '#38bdf8');
          px(ctx, 19, 3, 7, 7, OUT);
          px(ctx, 20, 4, 5, 5, '#a855f7');
          // RGB keyboard glow
          px(ctx, 8, 11, 10, 2, '#22d3ee');
        });

      case 'fireplace_stone':
        return makeCanvas(30, 26, (ctx) => {
          px(ctx, 2, 23, 26, 3, 'rgba(30,15,10,0.24)');
          px(ctx, 3, 2, 24, 22, OUT);
          px(ctx, 4, 3, 22, 20, '#94a3b8');
          px(ctx, 5, 4, 8, 5, '#cbd5e1');
          px(ctx, 15, 5, 10, 4, '#cbd5e1');
          // Hearth & flickering fire
          px(ctx, 8, 12, 14, 11, '#1e293b');
          px(ctx, 10, 16, 10, 7, '#ea580c');
          px(ctx, 12, 14, 6, 8, '#facc15');
          px(ctx, 14, 17, 2, 4, '#fef9c3');
        });

      case 'hanging_macrame_plant':
        return makeCanvas(16, 20, (ctx) => {
          px(ctx, 7, 1, 2, 5, '#d6b48c');
          px(ctx, 5, 6, 6, 5, '#22c55e');
          px(ctx, 3, 8, 10, 4, '#4ade80');
          px(ctx, 4, 11, 8, 5, OUT);
          px(ctx, 5, 12, 6, 3, '#f5efe0');
          px(ctx, 7, 16, 2, 3, '#d6b48c');
        });

      case 'wall_bookshelf_hang':
        return makeCanvas(24, 14, (ctx) => {
          px(ctx, 2, 9, 20, 3, OUT);
          px(ctx, 3, 10, 18, 1, '#9e6232');
          px(ctx, 4, 3, 3, 6, '#ef4444');
          px(ctx, 7, 4, 3, 5, '#38bdf8');
          px(ctx, 10, 2, 3, 7, '#eab308');
          px(ctx, 15, 5, 2, 4, '#fffbeb');
          px(ctx, 15, 4, 2, 1, '#f59e0b');
        });

      case 'wall_dreamcatcher':
        return makeCanvas(16, 18, (ctx) => {
          px(ctx, 4, 2, 8, 8, OUT);
          px(ctx, 5, 3, 6, 6, '#f472b6');
          px(ctx, 6, 4, 4, 4, '#fef3c7');
          px(ctx, 4, 10, 2, 6, '#38bdf8');
          px(ctx, 7, 11, 2, 6, '#fde047');
          px(ctx, 10, 10, 2, 6, '#a855f7');
        });

      case 'wall_cuckoo_clock':
        return makeCanvas(18, 22, (ctx) => {
          px(ctx, 4, 3, 10, 13, OUT);
          px(ctx, 3, 6, 12, 2, '#5c3317');
          px(ctx, 5, 5, 8, 10, '#a66838');
          px(ctx, 7, 7, 4, 4, '#fffbeb');
          px(ctx, 6, 16, 2, 5, '#d97706');
          px(ctx, 10, 16, 2, 4, '#d97706');
        });

      case 'rug_heart':
        return makeCanvas(32, 28, (ctx) => {
          px(ctx, 5, 5, 9, 8, OUT);
          px(ctx, 18, 5, 9, 8, OUT);
          px(ctx, 6, 6, 20, 12, OUT);
          px(ctx, 10, 14, 12, 9, OUT);
          px(ctx, 6, 6, 8, 6, '#f472b6');
          px(ctx, 18, 6, 8, 6, '#f472b6');
          px(ctx, 7, 8, 18, 10, '#fb7185');
          px(ctx, 11, 15, 10, 6, '#fb7185');
        });

      case 'rug_moss':
        return makeCanvas(34, 26, (ctx) => {
          px(ctx, 3, 4, 28, 18, OUT);
          px(ctx, 4, 5, 26, 16, '#15803d');
          px(ctx, 6, 7, 22, 12, '#22c55e');
          px(ctx, 9, 10, 5, 4, '#86efac');
          px(ctx, 20, 12, 4, 3, '#fde047');
        });

      default:
        return makeCanvas(16, 16, (ctx) => {
          px(ctx, 2, 2, 12, 12, OUT);
          px(ctx, 3, 3, 10, 10, '#b57b45');
        });
    }
  })();

  cache.set(key, c);
  return c;
}

const INTERIOR_TINT_RGB: Record<Exclude<FurnitureColorId, 'default'>, [number, number, number]> = {
  cream: [248, 240, 220],
  snow: [245, 248, 252],
  sand: [232, 207, 166],
  butter: [252, 224, 118],
  mustard: [226, 168, 41],
  peach: [253, 186, 140],
  tangerine: [251, 146, 60],
  coral: [248, 134, 116],
  blush: [251, 207, 232],
  rose: [244, 148, 186],
  cherry: [216, 62, 86],
  magenta: [236, 72, 153],
  lilac: [216, 180, 254],
  lavender: [188, 156, 244],
  plum: [132, 68, 156],
  indigo: [79, 70, 229],
  sky: [122, 196, 248],
  cobalt: [37, 99, 235],
  navy: [48, 86, 168],
  turquoise: [56, 206, 198],
  teal: [13, 148, 136],
  mint: [116, 228, 182],
  sage: [138, 174, 126],
  olive: [122, 145, 66],
  emerald: [52, 176, 108],
  terracotta: [204, 106, 72],
  mahogany: [136, 52, 42],
  walnut: [148, 96, 64],
  gold: [245, 196, 62],
  charcoal: [84, 94, 116],
  onyx: [45, 49, 66],
};

export function getColoredInteriorItemSprite(
  itemId: string,
  animFrame = 0,
  colorId?: FurnitureColorId
): HTMLCanvasElement {
  const base = getInteriorItemSprite(itemId, animFrame);
  if (!colorId || colorId === 'default') return base;
  const key = `int_tint_${itemId}_${animFrame % 4}_${colorId}`;
  const hit = cache.get(key);
  if (hit) return hit;

  const rgb = INTERIOR_TINT_RGB[colorId];
  const c = makeCanvas(base.width, base.height, (ctx) => {
    ctx.drawImage(base, 0, 0);
    const img = ctx.getImageData(0, 0, base.width, base.height);
    const d = img.data;
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] < 40) continue;
      const lum = (d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114) / 255;
      if (lum < 0.22) continue; // Preserve warm dark outlines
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

  cache.set(key, c);
  return c;
}

export function getInteriorItemDataUrl(itemId: string, colorId?: FurnitureColorId): string {
  const cId = colorId && colorId !== 'default' ? colorId : 'default';
  const key = `u_int_${itemId}_${cId}`;
  const hit = urlCache.get(key);
  if (hit) return hit;
  const url = getColoredInteriorItemSprite(itemId, 0, cId).toDataURL();
  urlCache.set(key, url);
  return url;
}

export function getHouseFloorDataUrl(id: HouseFloorId): string {
  const key = `u_hf_${id}`;
  const hit = urlCache.get(key);
  if (hit) return hit;
  const url = getHouseFloorSprite(id).toDataURL();
  urlCache.set(key, url);
  return url;
}

export function getHouseWallDataUrl(id: HouseWallId): string {
  const key = `u_hw_${id}`;
  const hit = urlCache.get(key);
  if (hit) return hit;
  const url = getHouseWallStripSprite(id).toDataURL();
  urlCache.set(key, url);
  return url;
}
