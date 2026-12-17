import React, { useEffect, useRef } from 'react';
import {
  getFenceTileSprite,
  getPropSprite,
  getTerrainTileSprite,
} from '../../farm/pixelArt';
import {
  getColoredInteriorItemSprite,
  getHouseFloorSprite,
  getHouseWallStripSprite,
  getInteriorItemSprite,
} from '../../farm/interiorArt';
import type { FurnitureColorId } from '../../farm/types';
import { getDayPeriod, ROOM_DECOR_BY_ID } from '../../pet/catalog';
import type { DecorOffset, GardenBiome, RoomCustomization, RoomDecorSlot, RoomId } from '../../pet/types';

interface PixelRoomCanvasProps {
  room: RoomId;
  gardenBiome: GardenBiome;
  isSleeping: boolean;
  roomStyles?: Record<Exclude<RoomId, 'jardin'>, RoomCustomization>;
  decorColors?: Record<string, FurnitureColorId>;
  decorOffsets?: Record<string, DecorOffset>;
  editingSlot?: RoomDecorSlot | null;
}

const extraSpriteCache = new Map<string, HTMLCanvasElement>();

function makeSprite(w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void): HTMLCanvasElement {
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
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

function getWoodenLanternSprite(lit: boolean): HTMLCanvasElement {
  const key = `wlantern_16bit_${lit ? 1 : 0}`;
  const hit = extraSpriteCache.get(key);
  if (hit) return hit;

  const c = makeSprite(18, 24, (ctx) => {
    px(ctx, 4, 21, 10, 3, 'rgba(20, 30, 42, 0.3)');
    px(ctx, 4, 17, 10, 5, '#2b2b36');
    px(ctx, 5, 18, 8, 3, '#6d707f');
    px(ctx, 6, 18, 6, 1, '#9ca0b0');
    px(ctx, 6, 13, 6, 5, '#2b2b36');
    px(ctx, 7, 13, 4, 5, '#595c6b');
    px(ctx, 4, 5, 10, 9, '#2b2b36');
    px(ctx, 5, 6, 8, 7, lit ? '#ffbe42' : '#94a3b8');
    px(ctx, 6, 7, 6, 5, lit ? '#fff099' : '#cbd5e1');
    if (lit) px(ctx, 7, 8, 4, 3, '#ffffff');
    px(ctx, 2, 4, 14, 2, '#2b2b36');
    px(ctx, 4, 2, 10, 3, '#2b2b36');
    px(ctx, 5, 3, 8, 2, '#7d8091');
    px(ctx, 6, 2, 6, 1, '#b1b5c7');
    px(ctx, 8, 1, 2, 1, '#2b2b36');
  });
  extraSpriteCache.set(key, c);
  return c;
}

function getSteppingStoneSprite(): HTMLCanvasElement {
  const key = 'stepping_stone_16bit';
  const hit = extraSpriteCache.get(key);
  if (hit) return hit;

  const c = makeSprite(18, 12, (ctx) => {
    px(ctx, 3, 9, 12, 3, 'rgba(22, 45, 24, 0.24)');
    px(ctx, 2, 2, 14, 8, '#4a4e5e');
    px(ctx, 1, 4, 16, 4, '#4a4e5e');
    px(ctx, 3, 3, 12, 6, '#9ca3b5');
    px(ctx, 2, 4, 14, 4, '#9ca3b5');
    px(ctx, 4, 3, 8, 3, '#cfd5e3');
    px(ctx, 5, 3, 5, 1, '#edf0f7');
  });
  extraSpriteCache.set(key, c);
  return c;
}

function getSnowmanSprite(): HTMLCanvasElement {
  const key = 'snowman_screenshot';
  const hit = extraSpriteCache.get(key);
  if (hit) return hit;

  const c = makeSprite(20, 26, (ctx) => {
    px(ctx, 4, 22, 12, 3, 'rgba(20, 35, 65, 0.24)');
    px(ctx, 4, 14, 12, 9, '#2b3954');
    px(ctx, 5, 15, 10, 7, '#d4e6f7');
    px(ctx, 5, 15, 9, 5, '#f2f8ff');
    px(ctx, 6, 15, 5, 2, '#ffffff');
    px(ctx, 9, 17, 2, 1, '#1e293b');
    px(ctx, 9, 19, 2, 1, '#1e293b');
    px(ctx, 5, 13, 10, 3, '#7f1d1d');
    px(ctx, 6, 13, 8, 2, '#ef4444');
    px(ctx, 12, 15, 2, 3, '#dc2626');
    px(ctx, 5, 6, 10, 8, '#2b3954');
    px(ctx, 6, 7, 8, 6, '#edf6ff');
    px(ctx, 7, 7, 5, 3, '#ffffff');
    px(ctx, 7, 9, 1, 2, '#1e293b');
    px(ctx, 12, 9, 1, 2, '#1e293b');
    px(ctx, 9, 10, 3, 2, '#f97316');
    px(ctx, 4, 5, 12, 2, '#1e293b');
    px(ctx, 6, 1, 8, 5, '#1e293b');
    px(ctx, 7, 2, 6, 2, '#334155');
    px(ctx, 6, 4, 8, 1, '#dc2626');
  });
  extraSpriteCache.set(key, c);
  return c;
}

function getDesertBoulderSprite(): HTMLCanvasElement {
  const key = 'desert_boulder';
  const hit = extraSpriteCache.get(key);
  if (hit) return hit;

  const c = makeSprite(20, 20, (ctx) => {
    px(ctx, 2, 16, 16, 3, 'rgba(65, 30, 12, 0.28)');
    px(ctx, 4, 1, 12, 17, '#4a1d11');
    px(ctx, 2, 3, 16, 13, '#4a1d11');
    px(ctx, 1, 5, 18, 9, '#4a1d11');
    px(ctx, 4, 2, 12, 15, '#a84f32');
    px(ctx, 2, 4, 16, 11, '#a84f32');
    px(ctx, 4, 2, 12, 12, '#cf6e46');
    px(ctx, 3, 4, 14, 8, '#cf6e46');
    px(ctx, 5, 3, 8, 5, '#ed9661');
    px(ctx, 6, 3, 5, 2, '#fab884');
    px(ctx, 7, 6, 1, 3, '#5c2617');
    px(ctx, 8, 8, 2, 2, '#5c2617');
    px(ctx, 10, 9, 2, 1, '#5c2617');
  });
  extraSpriteCache.set(key, c);
  return c;
}

function getGoldenGrassSprite(): HTMLCanvasElement {
  const key = 'desert_tall_grass';
  const hit = extraSpriteCache.get(key);
  if (hit) return hit;

  const c = makeSprite(20, 20, (ctx) => {
    px(ctx, 0, 0, 20, 20, '#b57f24');
    for (let row = 0; row < 4; row++) {
      const by = row * 5;
      for (let col = 0; col < 5; col++) {
        const bx = (col * 4 + (row % 2 === 0 ? 0 : 2)) % 20;
        px(ctx, bx, by + 3, 3, 2, '#7d5211');
        px(ctx, bx, by + 1, 2, 3, '#dba230');
        px(ctx, (bx + 2) % 20, by + 2, 2, 2, '#c98e22');
        px(ctx, bx, by, 1, 2, '#ffe066');
        px(ctx, (bx + 1) % 20, by + 1, 1, 1, '#fff3a8');
      }
    }
  });
  extraSpriteCache.set(key, c);
  return c;
}

function getSakuraTreeSprite(): HTMLCanvasElement {
  const key = 'sakura_tree';
  const hit = extraSpriteCache.get(key);
  if (hit) return hit;

  const c = makeSprite(28, 34, (ctx) => {
    px(ctx, 6, 29, 16, 4, 'rgba(30, 15, 35, 0.26)');
    px(ctx, 11, 18, 6, 13, '#4a2518');
    px(ctx, 12, 19, 4, 11, '#7c3f29');
    px(ctx, 4, 5, 20, 14, '#7a1c4b');
    px(ctx, 2, 8, 24, 9, '#7a1c4b');
    px(ctx, 5, 6, 18, 12, '#ec4899');
    px(ctx, 3, 9, 22, 7, '#f472b6');
    px(ctx, 6, 6, 14, 7, '#f9a8d4');
    px(ctx, 8, 7, 8, 3, '#fce7f3');
    px(ctx, 7, 13, 2, 2, '#fbcfe8');
    px(ctx, 17, 11, 2, 2, '#fce7f3');
  });
  extraSpriteCache.set(key, c);
  return c;
}

function getAutumnTreeSprite(): HTMLCanvasElement {
  const key = 'autumn_tree';
  const hit = extraSpriteCache.get(key);
  if (hit) return hit;

  const c = makeSprite(28, 34, (ctx) => {
    px(ctx, 6, 29, 16, 4, 'rgba(35, 18, 8, 0.28)');
    px(ctx, 11, 18, 6, 13, '#3b1d0c');
    px(ctx, 12, 19, 4, 11, '#6b3416');
    px(ctx, 4, 5, 20, 14, '#6e210e');
    px(ctx, 2, 8, 24, 9, '#6e210e');
    px(ctx, 5, 6, 18, 12, '#ea580c');
    px(ctx, 3, 9, 22, 7, '#f97316');
    px(ctx, 6, 6, 14, 7, '#fbbf24');
    px(ctx, 8, 7, 8, 3, '#fde047');
  });
  extraSpriteCache.set(key, c);
  return c;
}

function getStarCrystalSprite(): HTMLCanvasElement {
  const key = 'star_crystal';
  const hit = extraSpriteCache.get(key);
  if (hit) return hit;

  const c = makeSprite(20, 24, (ctx) => {
    px(ctx, 4, 20, 12, 3, 'rgba(15, 10, 45, 0.35)');
    px(ctx, 8, 2, 4, 19, '#312e81');
    px(ctx, 5, 7, 10, 14, '#312e81');
    px(ctx, 9, 3, 2, 17, '#c4b5fd');
    px(ctx, 6, 8, 8, 12, '#8b5cf6');
    px(ctx, 7, 8, 4, 8, '#a78bfa');
    px(ctx, 9, 5, 2, 5, '#ffffff');
    px(ctx, 14, 11, 4, 9, '#4c1d95');
    px(ctx, 15, 12, 2, 7, '#67e8f9');
  });
  extraSpriteCache.set(key, c);
  return c;
}

// --- COZY 16-BIT BATHROOM & KITCHEN CENTERPIECE SPRITES (matching reference screenshots!) ---

function drawCurtainedWindow(ctx: CanvasRenderingContext2D, cx: number, y: number, w: number, h: number, night: boolean) {
  const x = Math.round(cx - w / 2);
  // Wooden curtain rod
  px(ctx, x - 9, y - 3, w + 18, 3, '#7b4e2b');
  px(ctx, x - 11, y - 4, 3, 5, '#59361b');
  px(ctx, x + w + 8, y - 4, 3, 5, '#59361b');
  // Outer wooden frame
  px(ctx, x - 2, y, w + 4, h + 4, '#6b4223');
  px(ctx, x - 1, y + 1, w + 2, h + 2, '#a86f3e');
  // Sky & hills inside panes
  px(ctx, x + 2, y + 3, w - 4, h - 2, night ? '#1e2756' : '#bfe5f8');
  if (!night) {
    // Sunny cloud & green hills
    px(ctx, x + 5, y + 6, 10, 3, '#ffffff');
    px(ctx, x + w - 14, y + 9, 9, 3, '#ffffff');
    px(ctx, x + 2, y + h - 8, w - 4, 9, '#88c973');
    px(ctx, x + 6, y + h - 11, Math.round(w * 0.4), 5, '#9ed985');
    px(ctx, x + Math.round(w * 0.45), y + h - 10, Math.round(w * 0.45), 6, '#74b861');
  } else {
    px(ctx, x + 6, y + 6, 2, 2, '#fef08a');
    px(ctx, x + w - 10, y + 9, 2, 2, '#ffffff');
    px(ctx, x + 2, y + h - 7, w - 4, 8, '#283363');
  }
  // Wooden cross mullions
  px(ctx, x + Math.round(w / 2) - 1, y + 2, 3, h, '#8c5a32');
  px(ctx, x + 2, y + Math.round(h * 0.48), w - 4, 3, '#8c5a32');
  // Bottom sill
  px(ctx, x - 4, y + h + 2, w + 8, 4, '#6b4223');
  px(ctx, x - 3, y + h + 3, w + 6, 2, '#c8905a');
  // Cream tie-back curtains left & right
  px(ctx, x - 7, y, 10, h + 6, '#b59d7e');
  px(ctx, x - 6, y + 1, 8, h + 4, '#efe2c8');
  px(ctx, x - 4, y + 1, 3, h + 3, '#faf2df');
  px(ctx, x - 6, y + Math.round(h * 0.62), 8, 2, '#c29963');
  px(ctx, x + w - 3, y, 10, h + 6, '#b59d7e');
  px(ctx, x + w - 2, y + 1, 8, h + 4, '#efe2c8');
  px(ctx, x + w, y + 1, 3, h + 3, '#faf2df');
  px(ctx, x + w - 2, y + Math.round(h * 0.62), 8, 2, '#c29963');
}

function drawHighResBathWindow(
  ctx: CanvasRenderingContext2D,
  cx: number,
  y: number,
  w: number,
  h: number,
  night: boolean
) {
  const x = Math.round(cx - w / 2);
  // Dark espresso curtain rod + turned wooden finials
  px(ctx, x - 14, y - 5, w + 28, 4, '#59361b');
  px(ctx, x - 13, y - 4, w + 26, 2, '#9c6334');
  px(ctx, x - 17, y - 6, 4, 6, '#4a2b14');
  px(ctx, x + w + 13, y - 6, 4, 6, '#4a2b14');

  // Deep molded timber window frame
  px(ctx, x - 4, y - 1, w + 8, h + 7, '#4f2f18');
  px(ctx, x - 3, y, w + 6, h + 5, '#8a552a');
  px(ctx, x - 1, y + 2, w + 2, h + 1, '#b87d4a');

  // Exterior daylight sky & distant rolling countryside or starry dusk
  const gx = x + 3;
  const gy = y + 4;
  const gw = w - 6;
  const gh = h - 4;
  px(ctx, gx, gy, gw, gh, night ? '#1b2452' : '#9ad9f5');
  if (!night) {
    px(ctx, gx, gy + Math.round(gh * 0.35), gw, Math.round(gh * 0.65), '#bae6fd');
    // Crisp layered cumulus clouds
    px(ctx, gx + 6, gy + 6, 16, 4, '#ffffff');
    px(ctx, gx + 9, gy + 3, 10, 4, '#ffffff');
    px(ctx, gx + gw - 22, gy + 10, 14, 4, '#ffffff');
    px(ctx, gx + gw - 19, gy + 8, 8, 3, '#f0f9ff');
    // Layered green hills
    px(ctx, gx, gy + gh - 14, gw, 14, '#79c267');
    px(ctx, gx + 4, gy + gh - 18, Math.round(gw * 0.5), 8, '#90d47b');
    px(ctx, gx + Math.round(gw * 0.42), gy + gh - 16, Math.round(gw * 0.55), 8, '#64ad53');
  } else {
    px(ctx, gx + 8, gy + 6, 3, 3, '#fef08a');
    px(ctx, gx + gw - 14, gy + 11, 2, 2, '#ffffff');
    px(ctx, gx + 20, gy + 16, 2, 2, '#cbd5e1');
    px(ctx, gx, gy + gh - 11, gw, 11, '#253161');
  }

  // Diagonal frosted glass gleam
  ctx.fillStyle = 'rgba(255, 255, 255, 0.24)';
  for (let i = 0; i < 4; i++) {
    px(ctx, gx + 6 + i * 2, gy + 6 + i * 3, 4, 2, 'rgba(255,255,255,0.22)');
  }

  // Crossed wood mullions
  px(ctx, x + Math.round(w / 2) - 2, y + 3, 4, h, '#6e4221');
  px(ctx, x + Math.round(w / 2) - 1, y + 3, 2, h, '#a86f3e');
  px(ctx, gx, y + Math.round(h * 0.48), gw, 4, '#6e4221');
  px(ctx, gx, y + Math.round(h * 0.48) + 1, gw, 2, '#a86f3e');

  // Detailed pleated linen tie-back curtains
  for (const side of [-1, 1] as const) {
    const cx0 = side === -1 ? x - 11 : x + w - 4;
    px(ctx, cx0, y, 15, h + 9, '#9f8769');
    px(ctx, cx0 + 1, y + 1, 13, h + 7, '#ede0c7');
    px(ctx, cx0 + 3, y + 1, 3, h + 6, '#faf4e6');
    px(ctx, cx0 + 8, y + 1, 3, h + 6, '#faf4e6');
    px(ctx, cx0 + 1, y + Math.round(h * 0.64), 13, 3, '#b88b4e');
  }

  // Carved sill + tiny soap & succulent pot
  px(ctx, x - 7, y + h + 3, w + 14, 6, '#59351a');
  px(ctx, x - 6, y + h + 4, w + 12, 4, '#b87d4a');
  px(ctx, x - 5, y + h + 4, w + 10, 1, '#dfa46c');
  // Mini lavender soap bar on sill
  px(ctx, x + 10, y + h + 1, 9, 3, '#c084fc');
  px(ctx, x + 11, y + h + 1, 6, 1, '#e9d5ff');
  // Mini succulent on sill right
  px(ctx, x + w - 19, y + h, 7, 4, '#b45309');
  px(ctx, x + w - 18, y + h - 3, 5, 3, '#4ade80');
  px(ctx, x + w - 17, y + h - 4, 3, 2, '#86efac');
}

function drawBathroom16Bit(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  t: number,
  custom: RoomCustomization | undefined,
  colors: Record<string, FurnitureColorId> | undefined,
  drawProp: (id: string, x: number, y: number, s: number, colorId?: FurnitureColorId, highlight?: boolean) => void,
  resolveDecor: (decorId: string | null | undefined, fallback: string) => { spriteId: string; colorId?: FurnitureColorId },
  getSlotOffset: (slot: RoomDecorSlot) => { dx: number; dy: number },
  editingSlot?: RoomDecorSlot | null
) {
  const tile = 22;
  const wallH = Math.round(H * 0.44);
  const cx = Math.round(W * 0.5);
  const hiScale = W > 370 ? 1.85 : 1.58;
  const isDefaultBathWall = !custom?.wall || custom.wall === 'mint_tile';
  const isDefaultBathFloor = !custom?.floor || custom.floor === 'mint_fresh_tile';

  // --- 16-BIT HIGH-RES BATHROOM WALL ---
  if (isDefaultBathWall) {
    // Upper spa sage-mint plaster with delicate subtle vertical damask shading
    px(ctx, 0, 0, W, wallH, '#bce3d9');
    for (let x = 0; x < W; x += 18) {
      px(ctx, x, 0, 9, wallH, '#b3dcd2');
    }
    px(ctx, 0, 0, W, 16, '#9ecdc2');

    // Ceramic chair rail + glazed porcelain beveled subway wainscoting tiles
    const wainY = Math.round(wallH * 0.52);
    px(ctx, 0, wainY - 4, W, 4, '#5e8f85');
    px(ctx, 0, wainY - 3, W, 2, '#e6f7f3');
    px(ctx, 0, wainY, W, wallH - wainY, '#a6cfc5');

    // Mosaic border strip right below chair rail
    for (let x = 0; x < W; x += 6) {
      px(ctx, x + 1, wainY + 1, 4, 4, (x / 6) % 2 === 0 ? '#67b5b3' : '#e0f4ef');
    }

    // Crisp 12x10 beveled subway tiles with subtle checkerboard speculars
    const tileW = 14;
    const tileH = 10;
    const gridStartY = wainY + 7;
    for (let y = gridStartY, row = 0; y < wallH; y += tileH, row++) {
      const offsetX = (row % 2) * (tileW / 2);
      for (let x = -offsetX; x < W; x += tileW) {
        const rx = Math.round(x);
        const rw = tileW - 1;
        const rh = Math.min(tileH - 1, wallH - y);
        if (rh <= 1) continue;
        px(ctx, rx, y, rw, rh, '#d9f0ea');
        px(ctx, rx, y, rw, 1, '#f2fcf9');
        px(ctx, rx, y, 1, rh, '#eaf9f5');
        px(ctx, rx + rw - 1, y + 1, 1, rh - 1, '#b7ded4');
        px(ctx, rx + 1, y + rh - 1, rw - 1, 1, '#b7ded4');
      }
    }
  } else {
    const wallSprite = getHouseWallStripSprite(custom.wall);
    for (let x = 0; x < W; x += tile) {
      ctx.drawImage(wallSprite, x, 0, tile, wallH);
    }
  }

  // Carved walnut crown molding & crisp baseboard trim
  px(ctx, 0, 0, W, 6, '#59361c');
  px(ctx, 0, 1, W, 3, '#9c6638');
  px(ctx, 0, 1, W, 1, '#c98e59');
  px(ctx, 0, wallH - 5, W, 6, '#59361c');
  px(ctx, 0, wallH - 4, W, 3, '#a87040');
  px(ctx, 0, wallH - 4, W, 1, '#cf9762');

  // --- 16-BIT HIGH-RES MOSAIC TILE FLOOR ---
  if (isDefaultBathFloor) {
    const ts = 24;
    for (let y = wallH; y < H; y += ts) {
      const r = Math.floor((y - wallH) / ts);
      for (let x = 0; x < W; x += ts) {
        const c = Math.floor(x / ts);
        const aqua = (r + c) % 2 === 0;
        px(ctx, x, y, ts, ts, aqua ? '#86bdd1' : '#f3ebd6');
        // Crisp 2px top-left porcelain gleam & bottom-right bevel shadow
        px(ctx, x + 1, y + 1, ts - 3, 2, aqua ? '#acd9e8' : '#fffaf0');
        px(ctx, x + 1, y + 1, 2, ts - 3, aqua ? '#9fcfdf' : '#fcf5e3');
        px(ctx, x + 2, y + ts - 2, ts - 2, 1, aqua ? '#6ea3b7' : '#dfd2b5');
        px(ctx, x + ts - 2, y + 2, 1, ts - 2, aqua ? '#6ea3b7' : '#dfd2b5');
        // Grout line
        px(ctx, x, y + ts - 1, ts, 1, '#688999');
        px(ctx, x + ts - 1, y, 1, ts, '#688999');
        // Diamond accent cabochon on tile corners
        px(ctx, x - 2, y - 2, 4, 4, '#5e7e8f');
        px(ctx, x - 1, y - 1, 2, 2, '#f8fafc');
      }
    }
  } else {
    const floorSprite = getHouseFloorSprite(custom.floor);
    for (let y = wallH; y < H; y += tile) {
      for (let x = 0; x < W; x += tile) {
        ctx.drawImage(floorSprite, x, y, tile, tile);
      }
    }
  }

  // Soft wall-to-floor ambient occlusion gradient
  px(ctx, 0, wallH + 1, W, 6, 'rgba(26, 40, 52, 0.16)');

  // --- SCENIC WINDOW WITH WARM SUNLIGHT SHAFTS ---
  drawHighResBathWindow(ctx, cx, Math.round(wallH * 0.13), 58, 44, getDayPeriod() === 'noche');
  if (getDayPeriod() !== 'noche') {
    ctx.save();
    ctx.fillStyle = 'rgba(255, 253, 232, 0.08)';
    ctx.beginPath();
    ctx.moveTo(cx - 26, Math.round(wallH * 0.55));
    ctx.lineTo(cx + 26, Math.round(wallH * 0.55));
    ctx.lineTo(cx + 58, H);
    ctx.lineTo(cx - 58, H);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // --- LEFT SPA TOWEL SHELF & APOTHECARY BOTTLES ---
  if (custom?.pared_extra) {
    const d = resolveDecor(custom.pared_extra, 'wall_shelf_plants');
    const off = getSlotOffset('pared_extra');
    const px0 = Math.max(2, Math.min(W - 44, 16 + off.dx));
    const py0 = Math.max(4, Math.min(wallH + 14, wallH * 0.20 + off.dy));
    if (/lamp|lantern|chandelier|sconce|neon|candle/i.test(d.spriteId)) {
      const g = ctx.createRadialGradient(px0 + 18, py0 + 10, 4, px0 + 18, py0 + 10, 46);
      g.addColorStop(0, 'rgba(254, 240, 138, 0.34)');
      g.addColorStop(1, 'rgba(254, 240, 138, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(Math.max(0, px0 - 24), 0, 86, wallH + 20);
    }
    drawProp(d.spriteId, px0, py0, hiScale * 0.92, d.colorId, editingSlot === 'pared_extra');
  } else {
    const sx = 16;
    const sy = Math.round(wallH * 0.22);
    // Wall shadow + oak shelf plank + brackets
    px(ctx, sx, sy + 14, 52, 6, '#59351a');
    px(ctx, sx + 1, sy + 15, 50, 4, '#b87d4a');
    px(ctx, sx + 2, sy + 15, 48, 1, '#dfa46c');
    px(ctx, sx + 6, sy + 20, 4, 6, '#59351a');
    px(ctx, sx + 42, sy + 20, 4, 6, '#59351a');
    // Rolled fluffy cotton towels
    px(ctx, sx + 3, sy + 3, 20, 11, '#94a3b8');
    px(ctx, sx + 4, sy + 4, 18, 9, '#f8fafc');
    px(ctx, sx + 6, sy + 7, 14, 2, '#7dd3fc');
    px(ctx, sx + 5, sy - 4, 16, 7, '#64748b');
    px(ctx, sx + 6, sy - 3, 14, 5, '#e0f2fe');
    // Glass shampoo & serum bottles
    px(ctx, sx + 27, sy + 1, 9, 13, '#0284c7');
    px(ctx, sx + 28, sy + 2, 7, 11, '#38bdf8');
    px(ctx, sx + 29, sy + 3, 2, 8, '#e0f2fe');
    px(ctx, sx + 30, sy - 3, 3, 4, '#475569');
    px(ctx, sx + 39, sy + 4, 8, 10, '#be185d');
    px(ctx, sx + 40, sy + 5, 6, 8, '#fb7185');
    px(ctx, sx + 41, sy + 1, 4, 3, '#d97706');
    // Brass towel rail below with hanging mint towel
    px(ctx, sx + 6, sy + 27, 40, 2, '#92400e');
    px(ctx, sx + 12, sy + 28, 22, 16, '#475569');
    px(ctx, sx + 13, sy + 29, 20, 14, '#ccfbf1');
    px(ctx, sx + 14, sy + 29, 6, 13, '#f0fdfa');
    px(ctx, sx + 13, sy + 39, 20, 2, '#5eead4');
  }

  if (custom?.mueble_izq) {
    const d = resolveDecor(custom.mueble_izq, 'hinoki_tub');
    const off = getSlotOffset('mueble_izq');
    const lx0 = Math.max(2, Math.min(W - 54, 12 + off.dx));
    const ly0 = Math.max(wallH - 38, Math.min(H - 36, wallH - 12 * hiScale + off.dy));
    drawProp(d.spriteId, lx0, ly0, hiScale * 0.9, d.colorId, editingSlot === 'mueble_izq');
  }

  // --- RIGHT ARCHED BEVELED MIRROR, SCONCE & OAK VANITY SINK ---
  const vx = W - 68;
  // Wall mirror frame + sparkling reflection
  px(ctx, vx + 10, 14, 36, 42, '#59351a');
  px(ctx, vx + 12, 16, 32, 38, '#9c6334');
  px(ctx, vx + 15, 19, 26, 32, '#cbe7f2');
  px(ctx, vx + 17, 21, 22, 28, '#e3f4fa');
  px(ctx, vx + 19, 23, 5, 22, '#ffffff');
  px(ctx, vx + 26, 25, 3, 14, 'rgba(255,255,255,0.65)');
  // Warm brass wall sconce next to mirror
  px(ctx, vx + 2, 26, 5, 8, '#78350f');
  px(ctx, vx + 3, 22, 4, 5, '#fef08a');

  if (custom?.mueble_der) {
    const d = resolveDecor(custom.mueble_der, 'bathroom_sink');
    const off = getSlotOffset('mueble_der');
    const rx0 = Math.max(2, Math.min(W - 56, W - 66 + off.dx));
    const ry0 = Math.max(wallH - 42, Math.min(H - 38, wallH - 16 * hiScale + off.dy));
    if (/lamp|lantern|chandelier|sconce|neon|candle/i.test(d.spriteId)) {
      const g = ctx.createRadialGradient(rx0 + 20, ry0 + 16, 4, rx0 + 20, ry0 + 16, 44);
      g.addColorStop(0, 'rgba(254, 240, 138, 0.34)');
      g.addColorStop(1, 'rgba(254, 240, 138, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(Math.max(0, rx0 - 26), Math.max(0, ry0 - 30), 92, 92);
    }
    drawProp(d.spriteId, rx0, ry0, hiScale, d.colorId, editingSlot === 'mueble_der');
  } else {
    // Rich oak vanity cabinet + marble sink top + brass gooseneck faucet
    px(ctx, vx + 6, wallH - 21, 44, 32, '#4f2f18');
    px(ctx, vx + 8, wallH - 19, 40, 28, '#a66f3f');
    px(ctx, vx + 10, wallH - 14, 17, 20, '#8c582d');
    px(ctx, vx + 11, wallH - 13, 15, 18, '#ba814f');
    px(ctx, vx + 29, wallH - 14, 17, 20, '#8c582d');
    px(ctx, vx + 30, wallH - 13, 15, 18, '#ba814f');
    px(ctx, vx + 24, wallH - 5, 2, 4, '#fbbf24');
    px(ctx, vx + 31, wallH - 5, 2, 4, '#fbbf24');
    // Marble countertop + oval porcelain basin
    px(ctx, vx + 4, wallH - 26, 48, 7, '#64748b');
    px(ctx, vx + 5, wallH - 25, 46, 5, '#f8fafc');
    px(ctx, vx + 13, wallH - 25, 30, 5, '#93c5fd');
    px(ctx, vx + 15, wallH - 24, 26, 3, '#e0f2fe');
    // Brass curved faucet
    px(ctx, vx + 26, wallH - 35, 4, 10, '#78350f');
    px(ctx, vx + 27, wallH - 34, 2, 9, '#fbbf24');
    px(ctx, vx + 23, wallH - 35, 7, 3, '#fbbf24');
  }

  // Potted spa fern in right corner
  drawProp('potted_plant', W - 38, wallH - 2, hiScale * 0.92);

  // --- PLUSH BATHMAT OR CUSTOM RUG IN FRONT OF TUB ---
  if (custom?.alfombra) {
    const d = resolveDecor(custom.alfombra, 'rug_oval');
    const off = getSlotOffset('alfombra');
    const rug = getColoredInteriorItemSprite(d.spriteId, 0, d.colorId);
    const rw = Math.round(rug.width * hiScale * 1.4);
    const rh = Math.round(rug.height * hiScale * 1.3);
    const rugX = Math.max(8, Math.min(W - rw - 8, Math.round(cx - rw / 2 + off.dx)));
    const rugY = Math.max(wallH + 6, Math.min(H - rh - 6, Math.round(H * 0.74 - rh / 2 + off.dy)));
    ctx.drawImage(rug, rugX, rugY, rw, rh);
    if (editingSlot === 'alfombra') {
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 2;
      ctx.strokeRect(rugX - 2, rugY - 2, rw + 4, rh + 4);
    }
  } else {
    const mx = cx - 44;
    const my = Math.round(H * 0.70);
    px(ctx, mx, my, 88, 22, '#64748b');
    px(ctx, mx + 2, my + 2, 84, 18, '#f8f0dc');
    px(ctx, mx + 4, my + 4, 80, 14, '#e0f2fe');
    px(ctx, mx + 6, my + 6, 76, 3, '#bae6fd');
    px(ctx, mx + 6, my + 12, 76, 3, '#bae6fd');
  }

  // --- HIGH-RES 16-BIT CLAWFOOT SPA BATHTUB & RAIN SHOWER ---
  const tubW = 148;
  const tubH = 54;
  const tx = Math.round(cx - tubW / 2);
  const ty = Math.round(H * 0.50);

  // Antique brass standing rain-shower riser pipe behind left corner of tub
  px(ctx, tx + 11, ty - 34, 5, 36, '#57361a');
  px(ctx, tx + 12, ty - 33, 3, 34, '#e5b85c');
  px(ctx, tx + 13, ty - 33, 1, 34, '#fef08a');
  px(ctx, tx + 14, ty - 36, 20, 4, '#57361a');
  px(ctx, tx + 15, ty - 35, 18, 2, '#e5b85c');
  px(ctx, tx + 29, ty - 32, 11, 4, '#475569');
  px(ctx, tx + 30, ty - 31, 9, 2, '#cbd5e1');
  // Delicate animated rainfall shower sparkles
  for (let i = 0; i < 6; i++) {
    const dropY = ty - 26 + ((t * 36 + i * 7) % 24);
    const dropX = tx + 30 + (i % 3) * 4;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(186, 230, 253, 0.85)' : 'rgba(255, 255, 255, 0.9)';
    ctx.fillRect(Math.round(dropX), Math.round(dropY), 1, 3);
  }

  // Ambient tub contact shadow
  px(ctx, tx + 12, ty + tubH + 5, tubW - 24, 7, 'rgba(34, 56, 74, 0.25)');

  // Sculpted golden lion-claw feet
  for (const fx of [tx + 18, tx + tubW - 30]) {
    px(ctx, fx, ty + tubH - 4, 12, 11, '#5c3c11');
    px(ctx, fx + 1, ty + tubH - 3, 10, 9, '#d6a049');
    px(ctx, fx + 2, ty + tubH - 2, 5, 4, '#fde68a');
    px(ctx, fx + 2, ty + tubH + 4, 8, 2, '#925b19');
  }

  // Multi-layered rich bubble foam cloud inside tub
  const bob = Math.sin(t * 2.5) > 0 ? 1 : 0;
  const foamCircles: Array<[number, number, number, string]> = [
    [tx + 24, ty - 4 - bob, 14, '#bae6fd'],
    [tx + 46, ty - 9, 17, '#e0f2fe'],
    [tx + 72, ty - 11 + bob, 19, '#f0f9ff'],
    [tx + 98, ty - 9, 17, '#e0f2fe'],
    [tx + 122, ty - 5 - bob, 14, '#bae6fd'],
  ];
  for (const [bx, by, br, col] of foamCircles) {
    px(ctx, bx - br, by - Math.round(br * 0.55), br * 2, Math.round(br * 1.1), col);
    px(ctx, bx - br + 3, by - Math.round(br * 0.72), br * 2 - 6, br, '#ffffff');
  }
  px(ctx, tx + 22, ty - 6, tubW - 44, 9, '#ffffff');

  // High-detail 16-bit rubber ducky bobbing in right side foam!
  const dx = tx + tubW - 38;
  const dy = ty - 21 + bob;
  px(ctx, dx + 2, dy + 6, 19, 11, '#713f12');
  px(ctx, dx + 3, dy + 7, 17, 9, '#facc15');
  px(ctx, dx + 5, dy + 8, 10, 4, '#fef08a');
  px(ctx, dx + 6, dy + 10, 8, 4, '#eab308'); // wing
  px(ctx, dx + 4, dy - 1, 11, 9, '#713f12');
  px(ctx, dx + 5, dy, 9, 7, '#facc15');
  px(ctx, dx + 6, dy + 1, 4, 2, '#fef08a');
  px(ctx, dx + 7, dy + 2, 2, 2, '#1e293b'); // dark eye
  px(ctx, dx + 7, dy + 2, 1, 1, '#ffffff'); // eye shine
  px(ctx, dx, dy + 3, 5, 3, '#c2410c');
  px(ctx, dx + 1, dy + 4, 4, 2, '#fb923c'); // orange bill

  // High-resolution beveled porcelain tub rim & rounded belly shading
  px(ctx, tx, ty + 1, tubW, 11, '#574133');
  px(ctx, tx + 2, ty + 2, tubW - 4, 9, '#f5ebd8');
  px(ctx, tx + 4, ty + 3, tubW - 8, 4, '#ffffff');
  px(ctx, tx + 5, ty + 12, tubW - 10, tubH - 12, '#574133');
  px(ctx, tx + 7, ty + 13, tubW - 14, tubH - 14, '#ede0c8');
  px(ctx, tx + 10, ty + 14, tubW - 20, tubH - 22, '#fffcf5');
  // Subtle ribbed porcelain panels & curved bottom shadow
  px(ctx, tx + 10, ty + tubH - 10, tubW - 20, 6, '#dac8ac');
  px(ctx, tx + 16, ty + tubH - 4, tubW - 32, 3, '#c2ad8e');
  // Wooden corner bath caddy with tiny sponge
  px(ctx, tx + 2, ty + 3, 24, 5, '#6e4221');
  px(ctx, tx + 3, ty + 4, 22, 3, '#b87d4a');
  px(ctx, tx + 8, ty - 1, 9, 4, '#fde047');

  // Floating translucent iridescent bath bubbles
  for (let i = 0; i < 12; i++) {
    const bx = Math.round(cx - 72 + ((i * 23) % 144) + Math.sin(t * 2.0 + i) * 7);
    const by = Math.round(H * 0.54 - ((t * 15 + i * 21) % (H * 0.44)));
    const sz = i % 3 === 0 ? 6 : 4;
    px(ctx, bx, by, sz, sz, 'rgba(125, 211, 252, 0.72)');
    px(ctx, bx + 1, by + 1, Math.max(2, sz - 2), Math.max(2, sz - 2), 'rgba(255, 255, 255, 0.92)');
  }
}

function drawKitchenBerryTable(ctx: CanvasRenderingContext2D, cx: number, topY: number) {
  const tw = 56;
  const th = 14;
  const x = Math.round(cx - tw / 2);
  const y = Math.round(topY);

  // Floor shadow
  px(ctx, x + 2, y + th + 12, tw - 4, 4, 'rgba(62, 38, 18, 0.22)');
  // Wooden legs
  px(ctx, x + 4, y + th - 1, 5, 14, '#59351a');
  px(ctx, x + 5, y + th, 3, 12, '#9c6334');
  px(ctx, x + tw - 9, y + th - 1, 5, 14, '#59351a');
  px(ctx, x + tw - 8, y + th, 3, 12, '#9c6334');
  // Tabletop
  px(ctx, x, y, tw, th, '#59351a');
  px(ctx, x + 1, y + 1, tw - 2, th - 3, '#c88c51');
  px(ctx, x + 2, y + 2, tw - 4, 3, '#dfa66b');
  px(ctx, x + 1, y + th - 3, tw - 2, 2, '#8c5528');
  // Checkered cloth runner in center
  const rx = cx - 14;
  for (let cy = 0; cy < 11; cy += 3) {
    for (let cx2 = 0; cx2 < 28; cx2 += 4) {
      const alt = ((cx2 / 4 + cy / 3) % 2) === 0;
      px(ctx, rx + cx2, y + 1 + cy, 4, 3, alt ? '#fff8e8' : '#e6caa1');
    }
  }
  // Ceramic bowl with berries
  px(ctx, cx - 10, y - 5, 20, 9, '#5e4b3c');
  px(ctx, cx - 9, y - 4, 18, 7, '#f8f0df');
  px(ctx, cx - 7, y - 1, 14, 3, '#d9cbb3');
  // Berries in bowl
  px(ctx, cx - 6, y - 7, 4, 4, '#2563eb');
  px(ctx, cx - 5, y - 7, 2, 2, '#93c5fd');
  px(ctx, cx - 1, y - 8, 5, 4, '#dc2626');
  px(ctx, cx, y - 8, 2, 2, '#fca5a5');
  px(ctx, cx + 3, y - 7, 4, 4, '#7c3aed');
  px(ctx, cx + 4, y - 7, 2, 2, '#ddd6fe');
  px(ctx, cx - 3, y - 6, 3, 2, '#22c55e');
}

function drawRetroMintFridge(ctx: CanvasRenderingContext2D, x: number, y: number) {
  px(ctx, x - 1, y + 36, 26, 4, 'rgba(65, 40, 18, 0.22)');
  px(ctx, x, y, 24, 38, '#3f5a57');
  px(ctx, x + 1, y + 1, 22, 36, '#cbe8df');
  px(ctx, x + 2, y + 2, 18, 12, '#e4f5ef');
  px(ctx, x + 2, y + 16, 18, 19, '#dff2ec');
  // Door seam
  px(ctx, x + 1, y + 14, 22, 2, '#739990');
  // Chrome handles
  px(ctx, x + 17, y + 5, 2, 7, '#64748b');
  px(ctx, x + 17, y + 6, 1, 5, '#ffffff');
  px(ctx, x + 17, y + 19, 2, 8, '#64748b');
  px(ctx, x + 17, y + 20, 1, 6, '#ffffff');
  // Tiny fridge magnet
  px(ctx, x + 5, y + 6, 3, 3, '#f59e0b');
}

function drawKitchenStove(ctx: CanvasRenderingContext2D, x: number, y: number) {
  px(ctx, x, y, 26, 26, '#3a3c4a');
  px(ctx, x + 1, y + 1, 24, 5, '#cbd5e1');
  // Burners
  px(ctx, x + 4, y + 2, 6, 2, '#334155');
  px(ctx, x + 15, y + 2, 6, 2, '#334155');
  // Control knobs
  px(ctx, x + 1, y + 6, 24, 4, '#94a3b8');
  px(ctx, x + 4, y + 7, 2, 2, '#1e293b');
  px(ctx, x + 9, y + 7, 2, 2, '#1e293b');
  px(ctx, x + 15, y + 7, 2, 2, '#1e293b');
  px(ctx, x + 20, y + 7, 2, 2, '#1e293b');
  // Oven door window
  px(ctx, x + 2, y + 11, 22, 13, '#64748b');
  px(ctx, x + 4, y + 12, 18, 2, '#e2e8f0');
  px(ctx, x + 5, y + 15, 16, 7, '#272c3d');
  px(ctx, x + 7, y + 16, 5, 2, '#475569');
}

function drawPixelPond(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  wTiles: number,
  hTiles: number,
  tileSize: number,
  frozen: boolean,
  waterFrame: number
) {
  const pw = wTiles * tileSize;
  const ph = hTiles * tileSize;
  ctx.fillStyle = frozen ? '#648db3' : '#9c7d52';
  ctx.fillRect(x - 4, y - 2, pw + 8, ph + 4);
  ctx.fillRect(x - 2, y - 4, pw + 4, ph + 8);
  ctx.fillStyle = frozen ? '#e8f4ff' : '#d8f1ff';
  ctx.fillRect(x - 2, y - 1, pw + 4, ph + 2);
  ctx.fillRect(x - 1, y - 2, pw + 2, ph + 4);

  for (let r = 0; r < hTiles; r++) {
    for (let c = 0; c < wTiles; c++) {
      const variant = (r * 3 + c * 5) % 6;
      const tile = getTerrainTileSprite(frozen ? 'ice' : 'water', variant, waterFrame);
      ctx.drawImage(tile, x + c * tileSize, y + r * tileSize, tileSize, tileSize);
    }
  }
}

export const PixelRoomCanvas: React.FC<PixelRoomCanvasProps> = ({
  room,
  gardenBiome,
  isSleeping,
  roomStyles,
  decorColors,
  decorOffsets,
  editingSlot = null,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef({
    room,
    gardenBiome,
    isSleeping,
    roomStyles,
    decorColors,
    decorOffsets,
    editingSlot,
  });
  stateRef.current = {
    room,
    gardenBiome,
    isSleeping,
    roomStyles,
    decorColors,
    decorOffsets,
    editingSlot,
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const rect = parent.getBoundingClientRect();
      const isBath = stateRef.current.room === 'bano';
      const pixelRatio = isBath ? (rect.width < 520 ? 1.15 : 1.32) : (rect.width < 520 ? 2 : 2.5);
      const lw = Math.max(isBath ? 280 : 180, Math.round(rect.width / pixelRatio));
      const lh = Math.max(isBath ? 220 : 220, Math.round(rect.height / pixelRatio));
      if (canvas.width !== lw || canvas.height !== lh) {
        canvas.width = lw;
        canvas.height = lh;
      }
    };

    resize();
    const ro = new ResizeObserver(resize);
    if (canvas.parentElement) ro.observe(canvas.parentElement);

    let raf = 0;
    const startMs = performance.now();

    const drawPixelHalo = (
      gx: number,
      gy: number,
      t: number,
      strong: boolean,
      rgb = '255, 224, 110'
    ) => {
      const pulse = Math.sin(t * 5 + gx) > 0 ? 1 : 0;
      const outer = (strong ? 26 : 18) + pulse * 2;
      const mid = Math.round(outer * 0.62);
      const cx = Math.round(gx);
      const cy = Math.round(gy);
      ctx.fillStyle = `rgba(${rgb}, ${strong ? 0.16 : 0.1})`;
      ctx.fillRect(cx - outer, cy - Math.round(outer * 0.72), outer * 2, Math.round(outer * 1.44));
      ctx.fillRect(cx - Math.round(outer * 0.72), cy - outer, Math.round(outer * 1.44), outer * 2);
      ctx.fillStyle = `rgba(${rgb}, ${strong ? 0.24 : 0.16})`;
      ctx.fillRect(cx - mid, cy - mid, mid * 2, mid * 2);
    };

    const drawGarden = (W: number, H: number, biome: GardenBiome, t: number) => {
      const tileSize = 20;
      const cols = Math.ceil(W / tileSize) + 1;
      const rows = Math.ceil(H / tileSize) + 1;
      const waterFrame = Math.floor(t * 2.2) % 5;
      const timeBucket = Math.floor(t * 2.5) % 4;
      const lantern = getWoodenLanternSprite(true);
      const period = getDayPeriod();
      const nightGlow = period === 'noche' || period === 'atardecer';

      if (biome === 'estelar') {
        ctx.fillStyle = '#15193d';
        ctx.fillRect(0, 0, W, H);
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            const alt = (c + r) % 2 === 0;
            ctx.fillStyle = alt ? '#1b204d' : '#181c45';
            ctx.fillRect(c * tileSize, r * tileSize, tileSize, tileSize);
            if ((c * 13 + r * 7) % 5 === 0) {
              ctx.fillStyle = '#312e81';
              ctx.fillRect(c * tileSize + 6, r * tileSize + 8, 3, 2);
            }
          }
        }
        const crystal = getStarCrystalSprite();
        ctx.drawImage(crystal, 10, 14, 24, 28);
        ctx.drawImage(crystal, W - 34, 14, 24, 28);
        ctx.drawImage(crystal, 12, H - 52, 22, 26);
        ctx.drawImage(crystal, W - 34, H - 52, 22, 26);
        const ly = Math.round(H * 0.36);
        ctx.drawImage(lantern, 4, ly, 18, 24);
        ctx.drawImage(lantern, W - 22, ly, 18, 24);
        drawPixelHalo(13, ly + 9, t, true, '167, 139, 250');
        drawPixelHalo(W - 13, ly + 9, t, true, '103, 232, 249');
        for (let i = 0; i < 18; i++) {
          const sx = Math.round(((i * 43 + Math.sin(t * 0.8 + i) * 10) % (W - 16)) + 8);
          const sy = Math.round(((i * 29 + Math.cos(t * 1.1 + i) * 8) % (H - 16)) + 8);
          ctx.fillStyle = i % 3 === 0 ? '#fde047' : i % 3 === 1 ? '#67e8f9' : '#f472b6';
          ctx.fillRect(sx, sy, 2, 2);
        }
        return;
      }

      const groundType =
        biome === 'nieve'
          ? 'snow'
          : biome === 'desierto'
          ? 'desert_sand'
          : 'grass';

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const variant = (c * 7 + r * 11) % 6;
          const tile = getTerrainTileSprite(groundType, variant, waterFrame);
          ctx.drawImage(tile, c * tileSize, r * tileSize, tileSize, tileSize);
        }
      }

      if (biome === 'otono') {
        ctx.fillStyle = 'rgba(217, 119, 6, 0.22)';
        ctx.fillRect(0, 0, W, H);
      } else if (biome === 'sakura') {
        ctx.fillStyle = 'rgba(244, 114, 182, 0.09)';
        ctx.fillRect(0, 0, W, H);
      }

      if (biome === 'pradera' || biome === 'sakura') {
        const patchCoords = [
          [1, 2], [2, 2],
          [cols - 3, 2], [cols - 2, 2],
          [1, rows - 3], [2, rows - 3],
          [cols - 3, rows - 3], [cols - 2, rows - 3],
        ];
        for (const [pc, pr] of patchCoords) {
          if (pc >= 0 && pc < cols && pr >= 0 && pr < rows) {
            const tuft = getTerrainTileSprite('flower_grass', (pc + pr) % 4, 0);
            ctx.drawImage(tuft, pc * tileSize, pr * tileSize, tileSize, tileSize);
          }
        }
      } else if (biome === 'desierto' || biome === 'otono') {
        const wheat = getGoldenGrassSprite();
        const spots = [
          [1, 1], [2, 1],
          [cols - 4, 1], [cols - 3, 1],
          [1, rows - 3], [cols - 4, rows - 3],
        ];
        for (const [pc, pr] of spots) {
          if (pc > 0 && pc < cols - 1 && pr > 0 && pr < rows - 1) {
            ctx.drawImage(wheat, pc * tileSize, pr * tileSize, tileSize, tileSize);
          }
        }
      }

      if (biome === 'pradera' || biome === 'nieve' || biome === 'sakura') {
        const pondY = Math.round(H * 0.45);
        const pondW = W > 260 ? 2 : 1;
        drawPixelPond(ctx, -4, pondY, pondW, 2, tileSize, biome === 'nieve', waterFrame);
        drawPixelPond(ctx, W - pondW * tileSize + 4, pondY, pondW, 2, tileSize, biome === 'nieve', waterFrame);
      }

      if (biome === 'pradera') {
        const treeApple = getPropSprite('tree_apple', timeBucket);
        const treeOak = getPropSprite('tree_oak', timeBucket);
        const rockBig = getPropSprite('rock_big', timeBucket);
        const rockSmall = getPropSprite('rock_small', timeBucket);
        const woodFence = getFenceTileSprite('wood_fence', false, false, true, true);
        const stepStone = getSteppingStoneSprite();

        ctx.drawImage(stepStone, Math.round(W * 0.56), 4, 16, 10);
        ctx.drawImage(stepStone, Math.round(W * 0.54), 16, 18, 12);

        const fenceY = Math.round(H * 0.14);
        ctx.drawImage(woodFence, 2, fenceY, 20, 18);
        ctx.drawImage(woodFence, 22, fenceY, 20, 18);
        ctx.drawImage(woodFence, 42, fenceY, 20, 18);
        ctx.drawImage(woodFence, W - 62, fenceY, 20, 18);
        ctx.drawImage(woodFence, W - 42, fenceY, 20, 18);
        ctx.drawImage(woodFence, W - 22, fenceY, 20, 18);

        ctx.drawImage(treeOak, 4, Math.round(H * 0.11), 32, 38);
        ctx.drawImage(treeApple, W - 36, Math.round(H * 0.11), 32, 38);
        ctx.drawImage(treeOak, W - 52, -16, 30, 34);
        ctx.drawImage(treeApple, W - 22, -12, 30, 34);

        ctx.drawImage(rockBig, 16, Math.round(H * 0.27), 24, 24);
        ctx.drawImage(rockSmall, W - 40, Math.round(H * 0.29), 18, 18);
        ctx.drawImage(rockSmall, 16, Math.round(H * 0.72), 20, 20);
        ctx.drawImage(rockBig, W - 40, Math.round(H * 0.70), 24, 24);

        ctx.drawImage(treeOak, -6, H - 38, 32, 38);
        ctx.drawImage(treeApple, W - 26, H - 38, 32, 38);

        const ly = Math.round(H * 0.34);
        ctx.drawImage(lantern, 2, ly, 16, 22);
        ctx.drawImage(lantern, W - 18, ly, 16, 22);
        drawPixelHalo(10, ly + 8, t, nightGlow);
        drawPixelHalo(W - 10, ly + 8, t, nightGlow);

        const flowerSpots = [
          [0.34, 0.22, '#fff7d6'],
          [0.64, 0.26, '#ffd1dc'],
          [0.29, 0.41, '#ffffff'],
          [0.72, 0.42, '#fde047'],
          [0.36, 0.62, '#ffffff'],
          [0.65, 0.60, '#ffb4a2'],
          [0.44, 0.74, '#fff7d6'],
          [0.58, 0.76, '#ffd1dc'],
          [0.24, 0.57, '#fde047'],
          [0.76, 0.56, '#ffffff'],
        ] as const;
        for (const [fx, fy, col] of flowerSpots) {
          const x = Math.round(W * fx);
          const y = Math.round(H * fy);
          ctx.fillStyle = '#3d8f37';
          ctx.fillRect(x, y + 2, 2, 2);
          ctx.fillStyle = col;
          ctx.fillRect(x, y, 2, 2);
          ctx.fillRect(x - 1, y + 1, 1, 1);
          ctx.fillRect(x + 2, y + 1, 1, 1);
        }
      } else if (biome === 'nieve') {
        const snowPine = getPropSprite('tree_pine', timeBucket);
        const snowman = getSnowmanSprite();
        const fenceH = getFenceTileSprite('wood_fence', false, false, true, true);
        ctx.drawImage(snowPine, 4, -2, 34, 42);
        ctx.drawImage(snowPine, W - 38, -2, 34, 42);
        ctx.drawImage(snowPine, -4, H - 44, 32, 40);
        ctx.drawImage(snowPine, W - 28, H - 44, 32, 40);
        const fy = Math.round(H * 0.31);
        ctx.drawImage(fenceH, 14, fy, 20, 20);
        ctx.drawImage(fenceH, W - 34, fy, 20, 20);
        ctx.drawImage(snowman, 8, Math.round(H * 0.64), 22, 28);
        ctx.drawImage(snowman, W - 30, Math.round(H * 0.64), 22, 28);
        const ly = Math.round(H * 0.17);
        ctx.drawImage(lantern, 2, ly, 16, 22);
        ctx.drawImage(lantern, W - 18, ly, 16, 22);
        drawPixelHalo(10, ly + 8, t, true);
        drawPixelHalo(W - 10, ly + 8, t, true);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
        for (let i = 0; i < 18; i++) {
          const sx = Math.round(((i * 47 + t * (8 + (i % 3) * 4)) % (W + 10)) - 5);
          const sy = Math.round(((i * 31 + t * (12 + (i % 4) * 3)) % (H + 10)) - 5);
          ctx.fillRect(sx, sy, 2, 2);
        }
      } else if (biome === 'desierto') {
        const boulder = getDesertBoulderSprite();
        const cactus = getPropSprite('cactus', timeBucket);
        const barrel = getPropSprite('barrel', timeBucket);
        ctx.drawImage(boulder, 4, 14, 24, 24);
        ctx.drawImage(boulder, W - 28, 14, 24, 24);
        ctx.drawImage(cactus, 8, Math.round(H * 0.27), 24, 24);
        ctx.drawImage(cactus, W - 32, Math.round(H * 0.27), 24, 24);
        ctx.drawImage(barrel, 14, Math.round(H * 0.56), 22, 22);
        ctx.drawImage(barrel, W - 36, Math.round(H * 0.56), 22, 22);
        ctx.drawImage(boulder, 6, Math.round(H * 0.72), 24, 24);
        ctx.drawImage(boulder, W - 30, Math.round(H * 0.72), 24, 24);
        const ly = Math.round(H * 0.40);
        ctx.drawImage(lantern, 2, ly, 16, 22);
        ctx.drawImage(lantern, W - 18, ly, 16, 22);
        drawPixelHalo(10, ly + 8, t, nightGlow);
        drawPixelHalo(W - 10, ly + 8, t, nightGlow);
      } else if (biome === 'sakura') {
        const sakura = getSakuraTreeSprite();
        ctx.drawImage(sakura, 4, 2, 36, 44);
        ctx.drawImage(sakura, W - 40, 2, 36, 44);
        ctx.drawImage(sakura, -4, H - 46, 36, 44);
        ctx.drawImage(sakura, W - 32, H - 46, 36, 44);
        const ly = Math.round(H * 0.30);
        ctx.drawImage(lantern, 4, ly, 16, 22);
        ctx.drawImage(lantern, W - 20, ly, 16, 22);
        drawPixelHalo(12, ly + 8, t, true, '249, 168, 212');
        drawPixelHalo(W - 12, ly + 8, t, true, '249, 168, 212');
        for (let i = 0; i < 18; i++) {
          const sx = Math.round(((i * 39 + t * (10 + (i % 3) * 4)) % (W + 10)) - 5);
          const sy = Math.round(((i * 27 + t * (9 + (i % 4) * 3)) % (H + 10)) - 5);
          ctx.fillStyle = i % 2 === 0 ? '#fbcfe8' : '#f472b6';
          ctx.fillRect(sx, sy, 3, 2);
        }
      } else if (biome === 'otono') {
        const autumn = getAutumnTreeSprite();
        const barrel = getPropSprite('barrel', timeBucket);
        ctx.drawImage(autumn, 4, 2, 36, 44);
        ctx.drawImage(autumn, W - 40, 2, 36, 44);
        ctx.drawImage(autumn, -4, H - 46, 36, 44);
        ctx.drawImage(autumn, W - 32, H - 46, 36, 44);
        ctx.drawImage(barrel, 12, Math.round(H * 0.56), 22, 22);
        ctx.drawImage(barrel, W - 34, Math.round(H * 0.56), 22, 22);
        const ly = Math.round(H * 0.30);
        ctx.drawImage(lantern, 4, ly, 16, 22);
        ctx.drawImage(lantern, W - 20, ly, 16, 22);
        drawPixelHalo(12, ly + 8, t, true);
        drawPixelHalo(W - 12, ly + 8, t, true);
        for (let i = 0; i < 16; i++) {
          const sx = Math.round(((i * 41 + t * (11 + (i % 3) * 3)) % (W + 10)) - 5);
          const sy = Math.round(((i * 29 + t * (10 + (i % 3) * 4)) % (H + 10)) - 5);
          ctx.fillStyle = i % 2 === 0 ? '#fbbf24' : '#ea580c';
          ctx.fillRect(sx, sy, 3, 2);
        }
      }

      if (period === 'noche') {
        ctx.fillStyle = 'rgba(15, 24, 58, 0.28)';
        ctx.fillRect(0, 0, W, H);
      } else if (period === 'atardecer') {
        ctx.fillStyle = 'rgba(249, 130, 62, 0.12)';
        ctx.fillRect(0, 0, W, H);
      }
    };

    const drawIndoorRoom = (
      W: number,
      H: number,
      activeRoom: Exclude<RoomId, 'jardin'>,
      sleeping: boolean,
      t: number,
      styles?: Record<Exclude<RoomId, 'jardin'>, RoomCustomization>,
      colors?: Record<string, FurnitureColorId>,
      offsets?: Record<string, DecorOffset>,
      editing?: RoomDecorSlot | null
    ) => {
      const tile = 16;
      const wallH = Math.round(H * 0.44);
      const animFrame = Math.floor(t * 3) % 4;
      const custom = styles?.[activeRoom];
      const cx = Math.round(W * 0.5);
      const scale = W > 250 ? 1.38 : 1.18;
      const offMult = W / 240;

      const getSlotOffset = (slot: RoomDecorSlot) => {
        const raw = offsets?.[`${activeRoom}:${slot}`];
        return {
          dx: Math.round((raw?.dx || 0) * offMult),
          dy: Math.round((raw?.dy || 0) * offMult),
        };
      };

      const drawProp = (
        id: string,
        x: number,
        y: number,
        s = scale,
        colorId?: FurnitureColorId,
        highlight = false
      ) => {
        const spr =
          colorId && colorId !== 'default'
            ? getColoredInteriorItemSprite(id, animFrame, colorId)
            : getInteriorItemSprite(id, animFrame);
        const rx = Math.round(x);
        const ry = Math.round(y);
        const rw = Math.round(spr.width * s);
        const rh = Math.round(spr.height * s);
        ctx.drawImage(spr, rx, ry, rw, rh);
        if (highlight) {
          ctx.strokeStyle = '#facc15';
          ctx.lineWidth = 2;
          ctx.strokeRect(rx - 2, ry - 2, rw + 4, rh + 4);
        }
      };
      const resolveDecor = (decorId: string | null | undefined, fallback: string) => {
        if (!decorId) return { spriteId: fallback, colorId: undefined as FurnitureColorId | undefined };
        return {
          spriteId: ROOM_DECOR_BY_ID.get(decorId)?.spriteId || fallback,
          colorId: colors?.[decorId],
        };
      };

      const isDefaultKitchenWall = activeRoom === 'cocina' && (!custom?.wall || custom.wall === 'cottage_stripes');
      const isDefaultKitchenFloor = activeRoom === 'cocina' && (!custom?.floor || custom.floor === 'honey_pine_wood');
      const isDefaultBathWall = activeRoom === 'bano' && (!custom?.wall || custom.wall === 'mint_tile');
      const isDefaultBathFloor = activeRoom === 'bano' && (!custom?.floor || custom.floor === 'mint_fresh_tile');

      // --- WALLS ---
      if (isDefaultKitchenWall) {
        px(ctx, 0, 0, W, wallH, '#f5ebd1');
        for (let x = 0; x < W; x += 12) {
          px(ctx, x, 0, 6, wallH, '#efe2c3');
        }
        for (let y = 12; y < wallH - 10; y += 14) {
          for (let x = 6; x < W; x += 16) {
            const ox = (Math.floor(y / 14) % 2) * 8;
            px(ctx, x + ox, y, 2, 2, '#d6c198');
          }
        }
      } else if (isDefaultBathWall) {
        px(ctx, 0, 0, W, wallH, '#b8dfd5');
        px(ctx, 0, 0, W, 14, '#a6d2c7');
        const wainY = Math.round(wallH * 0.54);
        px(ctx, 0, wainY - 2, W, 2, '#73a69b');
        px(ctx, 0, wainY, W, wallH - wainY, '#d9f0ea');
        for (let y = wainY; y < wallH; y += 10) {
          px(ctx, 0, y, W, 1, '#a9cfc6');
        }
        for (let x = 0; x < W; x += 12) {
          px(ctx, x, wainY, 1, wallH - wainY, '#a9cfc6');
          px(ctx, x + 5, wainY + 3, 2, 4, '#8dbdb2');
          px(ctx, x + 4, wainY + 4, 4, 2, '#8dbdb2');
        }
      } else {
        const wallId = custom?.wall || 'lavender_dream';
        const wallSprite = getHouseWallStripSprite(wallId);
        for (let x = 0; x < W; x += tile) {
          ctx.drawImage(wallSprite, x, 0, tile, wallH);
        }
      }

      // Warm wooden ceiling trim & baseboard molding
      px(ctx, 0, 0, W, 5, '#6e4524');
      px(ctx, 0, 1, W, 3, '#a66f3f');
      px(ctx, 0, wallH - 3, W, 4, '#6e4524');
      px(ctx, 0, wallH - 2, W, 2, '#b07b4b');

      // --- FLOOR ---
      if (isDefaultKitchenFloor) {
        // Warm horizontal hardwood planks with subtle plank seams & knots (matching kitchen screenshot!)
        const plankH = 12;
        const woodCols = ['#c58c52', '#be844b', '#cc9359', '#b87d44'];
        for (let y = wallH; y < H; y += plankH) {
          const rowIdx = Math.floor((y - wallH) / plankH);
          px(ctx, 0, y, W, plankH, woodCols[rowIdx % woodCols.length]);
          px(ctx, 0, y, W, 1, '#996432');
          px(ctx, 0, y + 1, W, 1, '#d8a268');
          const offset = (rowIdx % 2) * 24;
          for (let sx = offset; sx < W; sx += 44) {
            px(ctx, sx, y, 1, plankH, '#915c2d');
          }
        }
      } else if (isDefaultBathFloor) {
        // Pastel blue & warm cream checkerboard bathroom tiles (matching bathroom screenshot!)
        const ts = 18;
        for (let y = wallH; y < H; y += ts) {
          const r = Math.floor((y - wallH) / ts);
          for (let x = 0; x < W; x += ts) {
            const c = Math.floor(x / ts);
            const blue = (r + c) % 2 === 0;
            px(ctx, x, y, ts, ts, blue ? '#8fc3d6' : '#f4ecd8');
            px(ctx, x + 1, y + 1, ts - 2, 2, blue ? '#aad7e6' : '#fffaf0');
            px(ctx, x, y + ts - 1, ts, 1, '#7999a8');
            px(ctx, x + ts - 1, y, 1, ts, '#7999a8');
          }
        }
      } else {
        const floorId = custom?.floor || 'warm_oak';
        const floorSprite = getHouseFloorSprite(floorId);
        for (let y = wallH; y < H; y += tile) {
          for (let x = 0; x < W; x += tile) {
            ctx.drawImage(floorSprite, x, y, tile, tile);
          }
        }
      }

      // Soft wall-floor ambient shadow
      px(ctx, 0, wallH + 1, W, 4, 'rgba(30, 22, 16, 0.14)');

      // --- ROOM FURNITURE & PROPS ---
      if (activeRoom === 'cocina') {
        // Centered sunny cottage window
        drawCurtainedWindow(ctx, cx, Math.round(wallH * 0.18), 38, 30, getDayPeriod() === 'noche');

        // Wall clock left + berry painting right
        if (custom?.pared_extra) {
          const d = resolveDecor(custom.pared_extra, 'wall_clock');
          const off = getSlotOffset('pared_extra');
          const px0 = Math.max(2, Math.min(W - 34, 12 + off.dx));
          const py0 = Math.max(4, Math.min(wallH + 10, wallH * 0.18 + off.dy));
          if (/lamp|lantern|chandelier|sconce|neon|candle/i.test(d.spriteId)) {
            const g = ctx.createRadialGradient(px0 + 14, py0 + 10, 3, px0 + 14, py0 + 10, 38);
            g.addColorStop(0, 'rgba(254, 240, 138, 0.32)');
            g.addColorStop(1, 'rgba(254, 240, 138, 0)');
            ctx.fillStyle = g;
            ctx.fillRect(Math.max(0, px0 - 16), 0, 72, wallH + 16);
          }
          drawProp(d.spriteId, px0, py0, scale * 0.9, d.colorId, editing === 'pared_extra');
        } else {
          px(ctx, 14, 14, 14, 14, '#6b4223');
          px(ctx, 16, 16, 10, 10, '#fff9eb');
          px(ctx, 20, 18, 1, 4, '#35324a');
          px(ctx, 20, 21, 4, 1, '#35324a');
          const px2 = W - 48;
          px(ctx, px2, 15, 16, 18, '#6b4223');
          px(ctx, px2 + 2, 17, 12, 14, '#fef6e0');
          px(ctx, px2 + 5, 22, 4, 4, '#2563eb');
          px(ctx, px2 + 8, 24, 4, 4, '#3b82f6');
          px(ctx, px2 + 6, 20, 4, 2, '#16a34a');
        }

        // Back wall wooden cabinets running behind Pokémon
        const cabY = wallH - 22;
        px(ctx, 36, cabY, W - 72, 24, '#6b4223');
        px(ctx, 37, cabY + 1, W - 74, 4, '#e6d5b8');
        px(ctx, 37, cabY + 5, W - 74, 18, '#b57b47');
        for (let dx = 42; dx < W - 46; dx += 20) {
          px(ctx, dx, cabY + 7, 16, 14, '#9c6334');
          px(ctx, dx + 1, cabY + 8, 14, 12, '#c58c52');
          px(ctx, dx + 7, cabY + 13, 2, 2, '#59351a');
        }

        // Left retro mint fridge (or player's purchased left furniture!)
        if (custom?.mueble_izq) {
          const d = resolveDecor(custom.mueble_izq, 'fridge');
          const off = getSlotOffset('mueble_izq');
          const lx0 = Math.max(2, Math.min(W - 40, 8 + off.dx));
          const ly0 = Math.max(wallH - 38, Math.min(H - 34, wallH - 24 * scale + off.dy));
          drawProp(d.spriteId, lx0, ly0, scale, d.colorId, editing === 'mueble_izq');
        } else {
          drawRetroMintFridge(ctx, 8, wallH - 34);
        }

        // Right stove/oven (or player's purchased right furniture!)
        if (custom?.mueble_der) {
          const d = resolveDecor(custom.mueble_der, 'stove_oven');
          const off = getSlotOffset('mueble_der');
          const rx0 = Math.max(2, Math.min(W - 44, W - 44 + off.dx));
          const ry0 = Math.max(wallH - 38, Math.min(H - 34, wallH - 20 * scale + off.dy));
          if (/lamp|lantern|chandelier|sconce|neon|candle/i.test(d.spriteId)) {
            const g = ctx.createRadialGradient(rx0 + 14, ry0 + 12, 3, rx0 + 14, ry0 + 12, 36);
            g.addColorStop(0, 'rgba(254, 240, 138, 0.34)');
            g.addColorStop(1, 'rgba(254, 240, 138, 0)');
            ctx.fillStyle = g;
            ctx.fillRect(Math.max(0, rx0 - 24), Math.max(0, ry0 - 24), 72, 72);
          }
          drawProp(d.spriteId, rx0, ry0, scale, d.colorId, editing === 'mueble_der');
        } else {
          drawKitchenStove(ctx, W - 34, wallH - 24);
        }

        // Optional rug if bought
        if (custom?.alfombra) {
          const d = resolveDecor(custom.alfombra, 'rug_oval');
          const off = getSlotOffset('alfombra');
          const rug = getColoredInteriorItemSprite(d.spriteId, 0, d.colorId);
          const rw = Math.round(rug.width * scale * 1.45);
          const rh = Math.round(rug.height * scale * 1.35);
          const rugX = Math.max(6, Math.min(W - rw - 6, Math.round(cx - rw / 2 + off.dx)));
          const rugY = Math.max(wallH + 4, Math.min(H - rh - 4, Math.round(H * 0.65 - rh / 2 + off.dy)));
          ctx.drawImage(rug, rugX, rugY, rw, rh);
          if (editing === 'alfombra') {
            ctx.strokeStyle = '#facc15';
            ctx.lineWidth = 2;
            ctx.strokeRect(rugX - 2, rugY - 2, rw + 4, rh + 4);
          }
        }

        drawKitchenBerryTable(ctx, cx, Math.round(H * 0.65));
        drawProp('potted_plant', 12, H - 56, scale * 0.95);
        drawProp('potted_plant', W - 34, H - 52, scale * 0.8);
      } else if (activeRoom === 'bano') {
        drawBathroom16Bit(ctx, W, H, t, custom, colors, drawProp, resolveDecor, getSlotOffset, editing);
      } else {
        // Dormitorio
        const wallExtra = resolveDecor(custom?.pared_extra, 'wall_poster_pika');
        const wallOff = custom?.pared_extra ? getSlotOffset('pared_extra') : { dx: 0, dy: 0 };
        const wx0 = Math.max(2, Math.min(W - 36, 14 + wallOff.dx));
        const wy0 = Math.max(4, Math.min(wallH + 10, wallH * 0.22 + wallOff.dy));
        if (/lamp|lantern|chandelier|sconce|neon|candle/i.test(wallExtra.spriteId)) {
          const g = ctx.createRadialGradient(wx0 + 14, wy0 + 10, 3, wx0 + 14, wy0 + 10, 38);
          g.addColorStop(0, 'rgba(254, 240, 138, 0.34)');
          g.addColorStop(1, 'rgba(254, 240, 138, 0)');
          ctx.fillStyle = g;
          ctx.fillRect(Math.max(0, wx0 - 16), 0, 74, wallH + 16);
        }
        drawProp(wallExtra.spriteId, wx0, wy0, scale, wallExtra.colorId, editing === 'pared_extra');
        drawCurtainedWindow(ctx, cx, Math.round(wallH * 0.16), 38, 30, sleeping || getDayPeriod() === 'noche');
        drawProp('wall_neon_star', W - 36, wallH * 0.24);

        const leftFurn = resolveDecor(custom?.mueble_izq, 'bed_cozy');
        const leftOff = custom?.mueble_izq ? getSlotOffset('mueble_izq') : { dx: 0, dy: 0 };
        const lx0 = Math.max(2, Math.min(W - 44, 10 + leftOff.dx));
        const ly0 = Math.max(wallH - 36, Math.min(H - 32, wallH - 8 * scale + leftOff.dy));
        drawProp(leftFurn.spriteId, lx0, ly0, scale, leftFurn.colorId, editing === 'mueble_izq');

        const rightFurn = resolveDecor(custom?.mueble_der, 'nightstand_lamp');
        const rightOff = custom?.mueble_der ? getSlotOffset('mueble_der') : { dx: 0, dy: 0 };
        const rx0 = Math.max(2, Math.min(W - 44, W - 44 + rightOff.dx));
        const ry0 = Math.max(wallH - 36, Math.min(H - 32, wallH - 14 * scale + rightOff.dy));
        if (/lamp|lantern|chandelier|sconce|neon|candle/i.test(rightFurn.spriteId)) {
          const g = ctx.createRadialGradient(rx0 + 14, ry0 + 12, 3, rx0 + 14, ry0 + 12, 38);
          g.addColorStop(0, 'rgba(254, 240, 138, 0.36)');
          g.addColorStop(1, 'rgba(254, 240, 138, 0)');
          ctx.fillStyle = g;
          ctx.fillRect(Math.max(0, rx0 - 24), Math.max(0, ry0 - 24), 72, 72);
        }
        drawProp(rightFurn.spriteId, rx0, ry0, scale, rightFurn.colorId, editing === 'mueble_der');

        const rugDec = resolveDecor(custom?.alfombra, sleeping ? 'rug_star' : 'rug_pokeball');
        const rugOff = custom?.alfombra ? getSlotOffset('alfombra') : { dx: 0, dy: 0 };
        const rug = getColoredInteriorItemSprite(rugDec.spriteId, 0, rugDec.colorId);
        const rw = Math.round(rug.width * scale * 1.5);
        const rh = Math.round(rug.height * scale * 1.4);
        const rugX = Math.max(6, Math.min(W - rw - 6, Math.round(cx - rw / 2 + rugOff.dx)));
        const rugY = Math.max(wallH + 4, Math.min(H - rh - 4, Math.round(H * 0.64 - rh / 2 + rugOff.dy)));
        ctx.drawImage(rug, rugX, rugY, rw, rh);
        if (editing === 'alfombra') {
          ctx.strokeStyle = '#facc15';
          ctx.lineWidth = 2;
          ctx.strokeRect(rugX - 2, rugY - 2, rw + 4, rh + 4);
        }

        if (sleeping) {
          ctx.fillStyle = 'rgba(11, 18, 46, 0.54)';
          ctx.fillRect(0, 0, W, H);
          for (let i = 0; i < 10; i++) {
            const alpha = 0.4 + 0.55 * Math.abs(Math.sin(t * 2.1 + i * 1.7));
            ctx.fillStyle = `rgba(254, 243, 199, ${alpha.toFixed(2)})`;
            const sx = Math.round(14 + ((i * 43) % (W - 28)));
            const sy = Math.round(10 + ((i * 23) % Math.max(24, wallH - 22)));
            ctx.fillRect(sx, sy, 2, 2);
          }
        } else {
          drawPixelHalo(W - 24, wallH - 2, t, false);
        }
      }
    };

    const render = (now: number) => {
      resize();
      const {
        room: r,
        gardenBiome: b,
        isSleeping: sl,
        roomStyles: rs,
        decorColors: dc,
        decorOffsets: doff,
        editingSlot: eslot,
      } = stateRef.current;
      const t = (now - startMs) / 1000;
      const W = canvas.width;
      const H = canvas.height;
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, W, H);

      if (r === 'jardin') {
        drawGarden(W, H, b, t);
      } else {
        drawIndoorRoom(W, H, r, sl, t, rs, dc, doff, eslot);
      }

      raf = requestAnimationFrame(render);
    };

    raf = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 w-full h-full pixelated block"
    />
  );
};
