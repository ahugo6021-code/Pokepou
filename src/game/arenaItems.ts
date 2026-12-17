import type { ArenaItemKind } from './types';

export const ITEMS_SHEET_URL =
  '/assets/aistudio/Screenshot_20261214_191654_com_android_chrome_ChromeTabbedActivity_2adf6acc.jpg';

export interface ArenaItemSprites {
  loaded: boolean;
  potion: HTMLCanvasElement | null;
  ether: HTMLCanvasElement | null;
}

let cachedItemSprites: ArenaItemSprites | null = null;

function extractItemFromRegion(
  srcData: Uint8ClampedArray,
  imgW: number,
  x0: number,
  y0: number,
  x1: number,
  y1: number
): HTMLCanvasElement | null {
  const w = Math.max(1, x1 - x0);
  const h = Math.max(1, y1 - y0);
  const alpha = new Uint8Array(w * h);
  alpha.fill(255);

  const visited = new Uint8Array(w * h);
  const queue: number[] = [];

  const isDarkBg = (r: number, g: number, b: number) => Math.max(r, g, b) < 42;

  const tryPush = (lx: number, ly: number) => {
    if (lx < 0 || ly < 0 || lx >= w || ly >= h) return;
    const idx = ly * w + lx;
    if (visited[idx]) return;
    const off = ((y0 + ly) * imgW + (x0 + lx)) * 4;
    if (isDarkBg(srcData[off], srcData[off + 1], srcData[off + 2])) {
      visited[idx] = 1;
      queue.push(idx);
    }
  };

  for (let x = 0; x < w; x++) {
    tryPush(x, 0);
    tryPush(x, h - 1);
  }
  for (let y = 0; y < h; y++) {
    tryPush(0, y);
    tryPush(w - 1, y);
  }

  let head = 0;
  while (head < queue.length) {
    const idx = queue[head++];
    alpha[idx] = 0;
    const lx = idx % w;
    const ly = Math.floor(idx / w);
    tryPush(lx - 1, ly);
    tryPush(lx + 1, ly);
    tryPush(lx, ly - 1);
    tryPush(lx, ly + 1);
  }

  // Keep only the largest foreground component
  const compId = new Int32Array(w * h);
  compId.fill(-1);
  let bestComp = -1;
  let bestSize = 0;
  let compSeq = 0;

  for (let i = 0; i < w * h; i++) {
    if (alpha[i] === 0 || compId[i] !== -1) continue;
    const cQueue = [i];
    compId[i] = compSeq;
    let cHead = 0;
    while (cHead < cQueue.length) {
      const cur = cQueue[cHead++];
      const lx = cur % w;
      const ly = Math.floor(cur / w);
      const neighbors = [
        lx > 0 ? cur - 1 : -1,
        lx + 1 < w ? cur + 1 : -1,
        ly > 0 ? cur - w : -1,
        ly + 1 < h ? cur + w : -1,
      ];
      for (const n of neighbors) {
        if (n !== -1 && alpha[n] > 0 && compId[n] === -1) {
          compId[n] = compSeq;
          cQueue.push(n);
        }
      }
    }
    if (cQueue.length > bestSize) {
      bestSize = cQueue.length;
      bestComp = compSeq;
    }
    compSeq++;
  }

  if (bestComp === -1) return null;

  let minX = w;
  let maxX = 0;
  let minY = h;
  let maxY = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = y * w + x;
      if (compId[idx] !== bestComp) {
        alpha[idx] = 0;
      } else {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  const bw = maxX - minX + 1;
  const bh = maxY - minY + 1;
  const side = Math.max(bw, bh) + 12;
  const offX = Math.floor((side - bw) / 2);
  const offY = Math.floor((side - bh) / 2);

  const out = document.createElement('canvas');
  out.width = side;
  out.height = side;
  const ctx = out.getContext('2d');
  if (!ctx) return null;

  const imgData = ctx.createImageData(side, side);
  const dst = imgData.data;

  for (let y = 0; y < bh; y++) {
    for (let x = 0; x < bw; x++) {
      const lx = minX + x;
      const ly = minY + y;
      if (alpha[ly * w + lx] === 0) continue;
      const srcOff = ((y0 + ly) * imgW + (x0 + lx)) * 4;
      const dstOff = ((offY + y) * side + (offX + x)) * 4;
      dst[dstOff] = srcData[srcOff];
      dst[dstOff + 1] = srcData[srcOff + 1];
      dst[dstOff + 2] = srcData[srcOff + 2];
      dst[dstOff + 3] = 255;
    }
  }
  ctx.putImageData(imgData, 0, 0);

  // Downscale cleanly to crisp 96x96 sprite canvas without edge clipping
  const finalCanvas = document.createElement('canvas');
  finalCanvas.width = 96;
  finalCanvas.height = 96;
  const fctx = finalCanvas.getContext('2d');
  if (fctx) {
    fctx.imageSmoothingEnabled = true;
    fctx.imageSmoothingQuality = 'high';
    fctx.drawImage(out, 0, 0, side, side, 0, 0, 96, 96);
  }
  return finalCanvas;
}

function findVerticalDarkWindow(
  data: Uint8ClampedArray,
  w: number,
  h: number,
  x0: number,
  x1: number
): { topBlack: number; splitY: number; botBlack: number } {
  const isRowAllDark = (y: number) => {
    for (let x = x0; x < x1; x += 3) {
      const off = (y * w + x) * 4;
      if (Math.max(data[off], data[off + 1], data[off + 2]) >= 45) return false;
    }
    return true;
  };

  // Find top dark canvas start (below browser bar)
  let topBlack = Math.round(h * 0.125);
  for (let y = Math.round(h * 0.08); y < Math.round(h * 0.25); y++) {
    if (isRowAllDark(y)) {
      topBlack = y;
      break;
    }
  }

  // Find bottom dark canvas end (above nav bar)
  let botBlack = Math.round(h * 0.90);
  for (let y = Math.round(h * 0.95); y > Math.round(h * 0.78); y--) {
    if (isRowAllDark(y)) {
      botBlack = y;
      break;
    }
  }

  // Find thickest dark gap in middle between top Potion and bottom Ether
  let bestStart = -1;
  let bestLen = 0;
  let curStart = -1;
  const searchMin = Math.round(h * 0.40);
  const searchMax = Math.round(h * 0.60);
  for (let y = searchMin; y <= searchMax; y++) {
    if (isRowAllDark(y)) {
      if (curStart === -1) curStart = y;
    } else if (curStart !== -1) {
      const len = y - curStart;
      if (len > bestLen) {
        bestLen = len;
        bestStart = curStart;
      }
      curStart = -1;
    }
  }
  if (curStart !== -1) {
    const len = searchMax - curStart + 1;
    if (len > bestLen) {
      bestLen = len;
      bestStart = curStart;
    }
  }

  const splitY = bestStart !== -1 ? bestStart + Math.floor(bestLen / 2) : Math.round(h * 0.49);
  return { topBlack, splitY, botBlack };
}

export function loadArenaItemSprites(): ArenaItemSprites {
  if (cachedItemSprites) return cachedItemSprites;

  const sprites: ArenaItemSprites = {
    loaded: false,
    potion: null,
    ether: null,
  };
  cachedItemSprites = sprites;

  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = () => {
    try {
      const w = img.naturalWidth || 1264;
      const h = img.naturalHeight || 2728;
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      const ctx = c.getContext('2d');
      if (!ctx) return;
      ctx.drawImage(img, 0, 0, w, h);
      const data = ctx.getImageData(0, 0, w, h).data;

      // Safe horizontal band skipping the partial edge sprite on x < 0.11
      const x0 = Math.round(w * 0.14);
      const x1 = Math.round(w * 0.88);
      const { topBlack, splitY, botBlack } = findVerticalDarkWindow(data, w, h, x0, x1);

      sprites.potion = extractItemFromRegion(
        data,
        w,
        x0,
        topBlack,
        x1,
        Math.max(topBlack + 20, splitY)
      );
      sprites.ether = extractItemFromRegion(
        data,
        w,
        x0,
        Math.min(botBlack - 20, splitY),
        x1,
        botBlack
      );
      sprites.loaded = true;
    } catch {
      // Fallback handled by canvas renderer
    }
  };
  img.src = ITEMS_SHEET_URL;
  return sprites;
}

export function getArenaItemLabel(kind: ArenaItemKind): string {
  return kind === 'potion' ? 'Poción (+20% PS)' : 'Éter (Recarga Ataques)';
}
