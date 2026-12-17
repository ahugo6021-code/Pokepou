import { getPokemonHeightScale } from '../game/heights';
import { renderPokemonSprite } from '../game/sprites';

/**
 * Computes a normalized `scale` argument for `renderPokemonSprite` so that ANY of the 1,025 Pokémon
 * (from tiny 0.1m Joltik to colossal 20m Eternatus) renders at a harmonious, well-proportioned height
 * around `targetBodyPx` without ever clipping outside its canvas or container.
 */
export function getFitPokemonScale(dex: number, targetBodyPx: number): number {
  const hScale = Math.max(0.55, getPokemonHeightScale(dex));
  const gentleRatio = Math.max(0.9, Math.min(1.1, Math.pow(hScale, 0.12)));
  const desiredPx = targetBodyPx * gentleRatio;
  return desiredPx / (60 * hScale);
}

export interface PokemonSilhouetteBounds {
  minX: number; // full sprite bounds relative to origin (0, 0)
  maxX: number;
  minY: number;
  maxY: number;
  width: number;
  height: number;
  centerX: number;
  // Dense solid core bounds (excludes wispy smoke/gas clouds like Gastly, thin tails, flames)
  coreMinX: number;
  coreMaxX: number;
  coreMinY: number;
  coreMaxY: number;
  coreWidth: number;
  coreHeight: number;
  coreCenterX: number;
  headCenterX: number;
  headTopY: number;
  headWidth: number;
  torsoTopY: number;
  chinY: number;
}

const DEFAULT_BOUNDS: PokemonSilhouetteBounds = {
  minX: -48,
  maxX: 48,
  minY: -124,
  maxY: -4,
  width: 96,
  height: 120,
  centerX: 0,
  coreMinX: -38,
  coreMaxX: 38,
  coreMinY: -112,
  coreMaxY: -8,
  coreWidth: 76,
  coreHeight: 104,
  coreCenterX: 0,
  headCenterX: 0,
  headTopY: -112,
  headWidth: 64,
  torsoTopY: -42,
  chinY: -28,
};

const silhouetteCache = new Map<string, PokemonSilhouetteBounds>();
let scratchCanvas: HTMLCanvasElement | null = null;
let scratchCtx: CanvasRenderingContext2D | null = null;

function ensureScratch(): CanvasRenderingContext2D | null {
  if (typeof document === 'undefined') return null;
  if (!scratchCanvas) {
    scratchCanvas = document.createElement('canvas');
    scratchCanvas.width = 320;
    scratchCanvas.height = 320;
    scratchCtx = scratchCanvas.getContext('2d', { willReadFrequently: true });
  }
  return scratchCtx;
}

export function clearSilhouetteCache(dex: number) {
  for (const key of Array.from(silhouetteCache.keys())) {
    if (key.startsWith(`${dex}_`)) {
      silhouetteCache.delete(key);
    }
  }
}

/**
 * Measures both the outer silhouette AND the dense solid body core of ANY Pokémon sprite
 * (ignoring translucent gas/smoke/flames and wispy extremities) so hats sit neatly on top
 * of the head, bowties tuck right under the chin, and outfits rest cleanly on the lower torso
 * without EVER covering the Pokémon's face!
 */
export function getPokemonSilhouetteBounds(
  dex: number,
  fitScale: number
): PokemonSilhouetteBounds {
  const key = `${dex}_${Math.round(fitScale * 100)}`;
  const cached = silhouetteCache.get(key);
  if (cached) return cached;

  const ctx = ensureScratch();
  if (!ctx) return DEFAULT_BOUNDS;

  const CX = 160;
  const FY = 260;
  ctx.clearRect(0, 0, 320, 320);
  ctx.imageSmoothingEnabled = false;
  renderPokemonSprite(ctx, dex, false, CX, FY, fitScale, 0, 1, 0, 'IDLE', 0);

  const rowCounts = new Int32Array(160); // sampled every 2px
  const colCounts = new Int32Array(160);
  let minX = 320;
  let maxX = 0;
  let minY = 320;
  let maxY = 0;
  let opaqueCount = 0;

  try {
    const img = ctx.getImageData(0, 0, 320, 320).data;
    for (let yi = 0; yi < 160; yi++) {
      const y = yi * 2;
      for (let xi = 0; xi < 160; xi++) {
        const x = xi * 2;
        const a = img[(y * 320 + x) * 4 + 3];
        if (a > 40) {
          opaqueCount++;
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
          // Count solid body pixels (high opacity) for core detection
          if (a >= 210) {
            rowCounts[yi]++;
            colCounts[xi]++;
          }
        }
      }
    }

    if (opaqueCount < 25 || maxX <= minX || maxY <= minY) {
      return DEFAULT_BOUNDS;
    }

    // Find max density in rows & cols to filter out sparse gas wisps / thin antennae / tails
    let maxRow = 0;
    for (let i = 0; i < 160; i++) if (rowCounts[i] > maxRow) maxRow = rowCounts[i];
    let maxCol = 0;
    for (let i = 0; i < 160; i++) if (colCounts[i] > maxCol) maxCol = colCounts[i];

    const rowThresh = Math.max(3, Math.floor(maxRow * 0.28));
    const colThresh = Math.max(3, Math.floor(maxCol * 0.25));

    let cMinY = maxY;
    let cMaxY = minY;
    for (let yi = 0; yi < 160; yi++) {
      if (rowCounts[yi] >= rowThresh) {
        const y = yi * 2;
        if (y < cMinY) cMinY = y;
        if (y > cMaxY) cMaxY = y;
      }
    }
    let cMinX = maxX;
    let cMaxX = minX;
    for (let xi = 0; xi < 160; xi++) {
      if (colCounts[xi] >= colThresh) {
        const x = xi * 2;
        if (x < cMinX) cMinX = x;
        if (x > cMaxX) cMaxX = x;
      }
    }

    if (cMaxX <= cMinX) {
      cMinX = minX;
      cMaxX = maxX;
    }
    if (cMaxY <= cMinY) {
      cMinY = minY;
      cMaxY = maxY;
    }

    // Measure upper-head solid band (top 28% of solid core) for exact hat & eyewear centering
    const headBandMaxY = cMinY + (cMaxY - cMinY) * 0.28;
    let hMinX = 320;
    let hMaxX = 0;
    for (let y = cMinY; y <= headBandMaxY; y += 2) {
      for (let x = cMinX; x <= cMaxX; x += 2) {
        const a = img[(y * 320 + x) * 4 + 3];
        if (a >= 200) {
          if (x < hMinX) hMinX = x;
          if (x > hMaxX) hMaxX = x;
        }
      }
    }

    const relMinX = minX - CX;
    const relMaxX = maxX - CX;
    const relMinY = minY - FY;
    const relMaxY = maxY - FY;
    const width = Math.max(36, relMaxX - relMinX);
    const height = Math.max(40, relMaxY - relMinY);
    const centerX = (relMinX + relMaxX) * 0.5;

    const coreMinX = cMinX - CX;
    const coreMaxX = cMaxX - CX;
    const coreMinY = cMinY - FY;
    const coreMaxY = cMaxY - FY;
    const coreWidth = Math.max(36, coreMaxX - coreMinX);
    const coreHeight = Math.max(38, coreMaxY - coreMinY);
    const coreCenterX = (coreMinX + coreMaxX) * 0.5;

    const headCenterX = hMaxX > hMinX ? (hMinX + hMaxX) * 0.5 - CX : coreCenterX;
    const headWidth = hMaxX > hMinX ? Math.max(32, hMaxX - hMinX) : coreWidth * 0.72;
    const headTopY = coreMinY;
    // Lower torso strictly below eyes/mouth (68% down the solid core)
    const torsoTopY = coreMinY + coreHeight * 0.68;
    // Chin/collar line right at lower edge of face (78% down the solid core)
    const chinY = coreMinY + coreHeight * 0.78;

    const bounds: PokemonSilhouetteBounds = {
      minX: relMinX,
      maxX: relMaxX,
      minY: relMinY,
      maxY: relMaxY,
      width,
      height,
      centerX,
      coreMinX,
      coreMaxX,
      coreMinY,
      coreMaxY,
      coreWidth,
      coreHeight,
      coreCenterX,
      headCenterX,
      headTopY,
      headWidth,
      torsoTopY,
      chinY,
    };

    silhouetteCache.set(key, bounds);
    return bounds;
  } catch {
    return DEFAULT_BOUNDS;
  }
}
