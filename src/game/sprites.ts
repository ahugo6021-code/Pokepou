import { fetchDecodedGif, sampleGifFrame, type DecodedGif } from './gifDecoder';
import { getPokemonHeightScale } from './heights';
import { POKEDEX_MAP, SPRITE_BASE, TYPES } from './pokedex';
import type { FighterState, PokemonSpecies } from './types';

interface AnimSheet {
  img: HTMLImageElement;
  fw: number;
  fh: number;
  cols: number;
  rows: number;
  contentH: number;
}

interface CropRect {
  sx: number;
  sy: number;
  sw: number;
  sh: number;
}

interface SpriteEntry {
  status: 'loading' | 'ready' | 'fallback';
  anims: Partial<Record<'IDLE' | 'WALK' | 'ATTACK' | 'HURT', AnimSheet>>;
  showdownFront: DecodedGif | null;
  showdownBack: DecodedGif | null;
  showdownFrontCrop: CropRect | null;
  showdownBackCrop: CropRect | null;
  staticImg: HTMLImageElement | null;
  staticBackImg: HTMLImageElement | null;
  staticCrop: CropRect | null;
  staticBackCrop: CropRect | null;
}

const spriteCache = new Map<string, SpriteEntry>();
const tintCanvas = document.createElement('canvas');
tintCanvas.width = 256;
tintCanvas.height = 256;
const tintCtx = tintCanvas.getContext('2d');
const probeCanvas = document.createElement('canvas');
probeCanvas.width = 256;
probeCanvas.height = 256;
const probeCtx = probeCanvas.getContext('2d', { willReadFrequently: true });

function fetchImage(url: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.referrerPolicy = 'no-referrer';
    img.onload = () => (img.naturalWidth > 0 ? resolve(img) : resolve(null));
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

function getPokeApiSpriteUrl(dex: number, isShiny: boolean, back = false): string {
  return `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${
    back ? 'back/' : ''
  }${isShiny ? 'shiny/' : ''}${dex}.png`;
}

function getShowdownGifUrl(dex: number, isShiny: boolean, back = false): string {
  return `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/${
    back ? 'back/' : ''
  }${isShiny ? 'shiny/' : ''}${dex}.gif`;
}

function computeOpaqueCrop(source: HTMLImageElement | HTMLCanvasElement, w: number, h: number): CropRect | null {
  if (!probeCtx || w <= 0 || h <= 0) return null;
  try {
    if (probeCanvas.width < w) probeCanvas.width = w;
    if (probeCanvas.height < h) probeCanvas.height = h;
    probeCtx.clearRect(0, 0, w, h);
    probeCtx.drawImage(source, 0, 0);
    const data = probeCtx.getImageData(0, 0, w, h).data;
    let minX = w;
    let minY = h;
    let maxX = -1;
    let maxY = -1;
    const step = w > 96 || h > 96 ? 2 : 1;
    for (let y = 0; y < h; y += step) {
      const rowOff = y * w;
      for (let x = 0; x < w; x += step) {
        if (data[(rowOff + x) * 4 + 3] > 16) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }
    if (maxX < minX || maxY < minY) return null;
    const pad = 2 + (step - 1);
    const sx = Math.max(0, minX - pad);
    const sy = Math.max(0, minY - pad);
    const sw = Math.min(w - sx, maxX - minX + 1 + pad * 2);
    const sh = Math.min(h - sy, maxY - minY + 1 + pad * 2);
    return { sx, sy, sw, sh };
  } catch {
    return null;
  }
}

function computeGifCrop(gif: DecodedGif): CropRect | null {
  if (!gif.frames.length) return null;
  // Sample up to 4 frames across the loop to get a stable union bounding box with zero jitter
  const sampleIdxs = Array.from(
    new Set([
      0,
      Math.floor(gif.frames.length * 0.25),
      Math.floor(gif.frames.length * 0.5),
      Math.floor(gif.frames.length * 0.75),
    ])
  );
  let minX = gif.width;
  let minY = gif.height;
  let maxX = -1;
  let maxY = -1;
  for (const idx of sampleIdxs) {
    const f = gif.frames[idx];
    if (!f) continue;
    const c = computeOpaqueCrop(f.canvas, gif.width, gif.height);
    if (c) {
      minX = Math.min(minX, c.sx);
      minY = Math.min(minY, c.sy);
      maxX = Math.max(maxX, c.sx + c.sw);
      maxY = Math.max(maxY, c.sy + c.sh);
    }
  }
  if (maxX <= minX || maxY <= minY) return null;
  return { sx: minX, sy: minY, sw: maxX - minX, sh: maxY - minY };
}

async function fetchAnimDataMap(baseFolder: string): Promise<Map<string, { fw: number; fh: number }>> {
  const map = new Map<string, { fw: number; fh: number }>();
  try {
    const res = await fetch(`${baseFolder}AnimData.xml`, { cache: 'default' });
    if (!res.ok) return map;
    const xmlText = await res.text();
    const parser = new DOMParser();
    const doc = parser.parseFromString(xmlText, 'application/xml');
    const animNodes = doc.querySelectorAll('Anim');
    animNodes.forEach((node) => {
      const nameEl = node.querySelector('Name');
      const fwEl = node.querySelector('FrameWidth');
      const fhEl = node.querySelector('FrameHeight');
      if (nameEl && fwEl && fhEl) {
        const key = (nameEl.textContent || '').trim().toLowerCase();
        const fw = parseInt((fwEl.textContent || '').trim(), 10);
        const fh = parseInt((fhEl.textContent || '').trim(), 10);
        if (fw > 0 && fh > 0) map.set(key, { fw, fh });
      }
    });
  } catch {
    // Fallback to pixel analysis if XML is unavailable
  }
  return map;
}

function measureFrameContentHeight(img: HTMLImageElement, fw: number, fh: number): number {
  if (!probeCtx || fw <= 0 || fh <= 0) return Math.round(fh * 0.72);
  try {
    const sw = Math.min(fw, img.naturalWidth);
    const sh = Math.min(fh, img.naturalHeight);
    if (sw <= 0 || sh <= 0) return Math.round(fh * 0.72);
    if (probeCanvas.width < sw) probeCanvas.width = sw;
    if (probeCanvas.height < sh) probeCanvas.height = sh;
    probeCtx.clearRect(0, 0, sw, sh);
    probeCtx.drawImage(img, 0, 0, sw, sh, 0, 0, sw, sh);
    const data = probeCtx.getImageData(0, 0, sw, sh).data;
    let minY = sh;
    let maxY = -1;
    for (let y = 0; y < sh; y += 2) {
      const rowOff = y * sw;
      for (let x = 0; x < sw; x += 2) {
        if (data[(rowOff + x) * 4 + 3] > 20) {
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
          break;
        }
      }
    }
    if (maxY >= minY) {
      const h = maxY - minY + 2;
      return Math.max(Math.round(fh * 0.44), Math.min(fh, h));
    }
  } catch {
    // Ignore CORS/readback issues
  }
  return Math.round(fh * 0.72);
}

function detectSingleFrameBounds(
  img: HTMLImageElement,
  animName: string,
  xmlInfo: Map<string, { fw: number; fh: number }>
): AnimSheet {
  const w = img.naturalWidth;
  const h = img.naturalHeight;

  const key = animName.toLowerCase();
  if (xmlInfo.has(key)) {
    const info = xmlInfo.get(key)!;
    if (info.fw > 0 && info.fh > 0 && info.fw <= w && info.fh <= h) {
      const cols = Math.max(1, Math.floor(w / info.fw));
      const rows = Math.max(1, Math.floor(h / info.fh));
      const finalRows = h >= 128 && rows < 8 && h % 8 === 0 ? 8 : rows;
      const finalFh = finalRows === rows ? info.fh : Math.floor(h / finalRows);
      const contentH = measureFrameContentHeight(img, info.fw, finalFh);
      return { img, fw: info.fw, fh: finalFh, cols, rows: finalRows, contentH };
    }
  }

  const rows = h >= 128 && h % 8 === 0 ? 8 : 1;
  const fh = Math.max(16, Math.floor(h / rows));

  if (probeCtx) {
    try {
      // Only read the first row (w * fh) instead of the entire 8-row sprite sheet!
      if (probeCanvas.width < w) probeCanvas.width = w;
      if (probeCanvas.height < fh) probeCanvas.height = fh;
      probeCtx.clearRect(0, 0, w, fh);
      probeCtx.drawImage(img, 0, 0, w, fh, 0, 0, w, fh);
      const data = probeCtx.getImageData(0, 0, w, fh).data;

      const colHasPixel = new Uint8Array(w);
      for (let x = 0; x < w; x++) {
        for (let y = 0; y < fh; y += 2) {
          if (data[(y * w + x) * 4 + 3] > 18) {
            colHasPixel[x] = 1;
            break;
          }
        }
      }

      const spans: Array<{ start: number; len: number }> = [];
      let start = -1;
      for (let x = 0; x < w; x++) {
        if (colHasPixel[x] && start === -1) start = x;
        else if (!colHasPixel[x] && start !== -1) {
          spans.push({ start, len: x - start });
          start = -1;
        }
      }
      if (start !== -1) spans.push({ start, len: w - start });

      if (spans.length >= 2) {
        const centers = spans.map((s) => s.start + s.len * 0.5);
        const diffs: number[] = [];
        for (let i = 1; i < centers.length; i++) diffs.push(centers[i] - centers[i - 1]);
        diffs.sort((a, b) => a - b);
        const pitch = diffs[Math.floor(diffs.length / 2)];
        const commonSizes = [24, 32, 40, 48, 56, 64, 72, 80, 88, 96, 112, 128];
        let bestFw = Math.round(pitch);
        let bestErr = 9999;
        for (const s of commonSizes) {
          if (s <= w && w % s === 0 && Math.abs(s - pitch) < bestErr) {
            bestFw = s;
            bestErr = Math.abs(s - pitch);
          }
        }
        if (bestFw > 0 && w % bestFw === 0) {
          const contentH = measureFrameContentHeight(img, bestFw, fh);
          return { img, fw: bestFw, fh, cols: Math.max(1, Math.floor(w / bestFw)), rows, contentH };
        }
      }
    } catch {
      // Fallback to divisor matching
    }
  }

  let fw = fh;
  if (w % fh !== 0) {
    const sizes = [32, 40, 48, 56, 64, 72, 80, 24, 88, 96, 112, 128];
    let best = fh;
    let bestDiff = 9999;
    for (const s of sizes) {
      if (s <= w && w % s === 0 && Math.abs(s - fh) < bestDiff) {
        best = s;
        bestDiff = Math.abs(s - fh);
      }
    }
    fw = best;
  }

  const cols = Math.max(1, Math.floor(w / fw));
  const contentH = measureFrameContentHeight(img, fw, fh);
  return { img, fw, fh, cols, rows, contentH };
}

export async function loadPokemonSprites(
  dex: number,
  isShiny = false,
  formId?: string | null,
  pokeApiFallbackId?: number | null
): Promise<SpriteEntry | null> {
  const pk = POKEDEX_MAP.get(dex);
  if (!pk) return null;
  const normForm = formId && formId !== '0000' ? formId : null;
  const key = `${pk.pad}_${normForm || '0000'}_${isShiny ? 'S' : 'N'}`;
  const cached = spriteCache.get(key);
  if (cached) return cached;

  const rec: SpriteEntry = {
    status: 'loading',
    anims: {},
    showdownFront: null,
    showdownBack: null,
    showdownFrontCrop: null,
    showdownBackCrop: null,
    staticImg: null,
    staticBackImg: null,
    staticCrop: null,
    staticBackCrop: null,
  };
  spriteCache.set(key, rec);

  const root = `${SPRITE_BASE}/${pk.pad}/`;
  const formRoot = normForm ? `${root}${normForm}/` : root;
  const folder = normForm
    ? isShiny
      ? `${formRoot}0001/`
      : formRoot
    : isShiny
    ? `${root}0000/0001/`
    : root;

  const staticDexId = normForm && pokeApiFallbackId ? pokeApiFallbackId : pk.dex;
  // Start static front + back PokeAPI fallback fetches immediately
  const staticPromise = Promise.all([
    fetchImage(getPokeApiSpriteUrl(staticDexId, isShiny, false)).then(async (img) => {
      const resolved =
        img || (staticDexId !== pk.dex ? await fetchImage(getPokeApiSpriteUrl(pk.dex, isShiny, false)) : null);
      if (resolved) {
        rec.staticImg = resolved;
        rec.staticCrop = computeOpaqueCrop(resolved, resolved.naturalWidth, resolved.naturalHeight);
        if (rec.status === 'loading') rec.status = 'ready';
      }
    }),
    normForm && pokeApiFallbackId
      ? fetchImage(getPokeApiSpriteUrl(staticDexId, isShiny, true)).then((img) => {
          if (img) {
            rec.staticBackImg = img;
            rec.staticBackCrop = computeOpaqueCrop(img, img.naturalWidth, img.naturalHeight);
          }
        })
      : Promise.resolve(),
  ]);

  // For Mega forms with a PokeAPI ID, also fetch animated Showdown front + back GIFs
  const showdownPromise =
    normForm && pokeApiFallbackId
      ? Promise.all([
          fetchDecodedGif(getShowdownGifUrl(staticDexId, isShiny, false)).then(async (gif) => {
            const resolved =
              gif || (isShiny ? await fetchDecodedGif(getShowdownGifUrl(staticDexId, false, false)) : null);
            if (resolved) {
              rec.showdownFront = resolved;
              rec.showdownFrontCrop = computeGifCrop(resolved);
              rec.status = 'ready';
            }
          }),
          fetchDecodedGif(getShowdownGifUrl(staticDexId, isShiny, true)).then(async (gif) => {
            const resolved =
              gif || (isShiny ? await fetchDecodedGif(getShowdownGifUrl(staticDexId, false, true)) : null);
            if (resolved) {
              rec.showdownBack = resolved;
              rec.showdownBackCrop = computeGifCrop(resolved);
            }
          }),
        ])
      : Promise.resolve();

  // Fetch AnimData.xml once so sheets don't get double-probed
  const xmlPromise = (async () => {
    const m = await fetchAnimDataMap(folder);
    if (m.size > 0 || folder === formRoot) return m;
    const m2 = await fetchAnimDataMap(formRoot);
    if (m2.size > 0 || formRoot === root) return m2;
    return fetchAnimDataMap(root);
  })();

  const specs: Array<{ id: 'IDLE' | 'WALK' | 'ATTACK' | 'HURT'; files: string[] }> = [
    { id: 'IDLE', files: ['Idle-Anim.png', 'Walk-Anim.png'] },
    { id: 'WALK', files: ['Walk-Anim.png', 'Idle-Anim.png'] },
    { id: 'ATTACK', files: ['Attack-Anim.png', 'Strike-Anim.png', 'Shoot-Anim.png', 'SpAttack-Anim.png'] },
    { id: 'HURT', files: ['Hurt-Anim.png'] },
  ];

  await Promise.all([
    staticPromise,
    showdownPromise,
    ...specs.map(async (sp) => {
      for (const fn of sp.files) {
        let img = await fetchImage(folder + fn);
        if (!img && normForm && isShiny) img = await fetchImage(formRoot + fn);
        if (!img && (!normForm || !pokeApiFallbackId)) {
          if (isShiny) img = await fetchImage(`${root}0000/0001/${fn}`);
          if (!img) img = await fetchImage(root + fn);
          if (!img && !isShiny) img = await fetchImage(`${root}0000/${fn}`);
        }
        if (img) {
          const xmlMap = await xmlPromise;
          const animKey = fn.replace('-Anim.png', '');
          rec.anims[sp.id] = detectSingleFrameBounds(img, animKey, xmlMap);
          rec.status = 'ready';
          break;
        }
      }
    }),
  ]);

  rec.status =
    Object.keys(rec.anims).length > 0 || rec.showdownFront || rec.staticImg ? 'ready' : 'fallback';
  return rec;
}

function directionToRow8(dx: number, dz: number): number {
  const ang = Math.atan2(dz, dx);
  const shifted = Math.PI / 2 - ang;
  const norm = ((shifted % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
  return Math.round(norm / (Math.PI / 4)) % 8;
}

function drawTintedFrame(
  ctx: CanvasRenderingContext2D,
  source: CanvasImageSource,
  srcX: number,
  srcY: number,
  sw: number,
  sh: number,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
  hurtFlash: number
) {
  if (hurtFlash <= 0 || !tintCtx || sw <= 0 || sh <= 0) return;
  if (tintCanvas.width < sw) tintCanvas.width = sw;
  if (tintCanvas.height < sh) tintCanvas.height = sh;
  tintCtx.imageSmoothingEnabled = false;
  tintCtx.clearRect(0, 0, sw, sh);
  tintCtx.drawImage(source, srcX, srcY, sw, sh, 0, 0, sw, sh);
  tintCtx.globalCompositeOperation = 'source-atop';
  tintCtx.fillStyle = `rgba(255, 255, 255, ${Math.min(0.82, hurtFlash)})`;
  tintCtx.fillRect(0, 0, sw, sh);
  tintCtx.globalCompositeOperation = 'source-over';
  ctx.drawImage(tintCanvas, 0, 0, sw, sh, dx, dy, dw, dh);
}

function computeDynamicMotion(animState: FighterState, time: number, scale: number) {
  let sx = 1;
  let sy = 1;
  let rot = 0;
  let offX = 0;
  let offY = 0;

  if (animState === 'MOVE') {
    const stride = time * 11.5;
    const bounce = Math.abs(Math.sin(stride));
    offY = -bounce * 6.5 * scale;
    sx = 1 + (0.5 - bounce) * 0.09;
    sy = 1 - (0.5 - bounce) * 0.09;
    rot = Math.sin(stride) * 0.075;
  } else if (animState === 'DASH') {
    sx = 1.18;
    sy = 0.86;
    rot = -0.14;
    offY = -4 * scale;
  } else if (animState === 'STARTUP') {
    const pulse = Math.sin(time * 26) * 0.04;
    sx = 1.12 + pulse;
    sy = 0.87 - pulse;
    rot = 0.1;
    offX = 3.5 * scale;
  } else if (animState === 'RECOVERY') {
    sx = 1.14;
    sy = 0.92;
    rot = -0.11;
    offX = -6.5 * scale;
    offY = -2 * scale;
  } else if (animState === 'STUNNED') {
    rot = Math.sin(time * 42) * 0.18;
    offX = Math.sin(time * 48) * 3.5 * scale;
    sx = 0.94;
    sy = 1.07;
  } else {
    // Expressive IDLE breathing cadence
    const breath = Math.sin(time * 4.2);
    sx = 1 + breath * 0.032;
    sy = 1 - breath * 0.036;
    offY = -Math.max(0, breath) * 1.8 * scale;
  }

  return { sx, sy, rot, offX, offY };
}

function drawEmergencyFallbackSprite(
  ctx: CanvasRenderingContext2D,
  pk: PokemonSpecies,
  isShiny: boolean,
  scale: number,
  time: number
) {
  const tCol = isShiny ? '#facc15' : (TYPES[pk.types[0]] || TYPES.normal).hex;
  const bob = Math.sin(time * 5) * 2.5 * scale;
  const r = 16 * scale;

  ctx.strokeStyle = tCol;
  ctx.lineWidth = Math.max(2, 2.5 * scale);
  ctx.beginPath();
  ctx.arc(0, -r - bob, r, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#0f1318';
  ctx.beginPath();
  ctx.arc(0, -r - bob, r * 0.85, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = tCol;
  ctx.font = `700 ${Math.max(10, Math.round(12 * scale))}px 'Chakra Petch', sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(pk.name.slice(0, 3).toUpperCase(), 0, -r - bob);
}

export function renderPokemonSprite(
  ctx: CanvasRenderingContext2D,
  dex: number,
  isShiny: boolean,
  sx: number,
  sy: number,
  scale: number,
  dirX: number,
  dirZ: number,
  time: number,
  animState: FighterState = 'IDLE',
  hurtFlash = 0,
  formId?: string | null,
  pokeApiFallbackId?: number | null
): void {
  const pk = POKEDEX_MAP.get(dex);
  if (!pk) return;

  const normForm = formId && formId !== '0000' ? formId : null;
  const hScale = getPokemonHeightScale(dex, pokeApiFallbackId);
  const key = `${pk.pad}_${normForm || '0000'}_${isShiny ? 'S' : 'N'}`;
  let entry = spriteCache.get(key);
  if (!entry) {
    loadPokemonSprites(dex, isShiny, normForm, pokeApiFallbackId);
    entry = spriteCache.get(key);
  }

  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.translate(Math.round(sx), Math.round(sy));

  let targetAnim: 'IDLE' | 'WALK' | 'ATTACK' | 'HURT' = 'IDLE';
  if (animState === 'MOVE' || animState === 'DASH') targetAnim = 'WALK';
  else if (animState === 'STARTUP' || animState === 'RECOVERY') targetAnim = 'ATTACK';
  else if (animState === 'STUNNED') targetAnim = 'HURT';

  const sheet = entry
    ? entry.anims[targetAnim] ||
      entry.anims.IDLE ||
      entry.anims.WALK ||
      Object.values(entry.anims)[0]
    : undefined;

  if (!sheet) {
    // Prefer animated Showdown front/back GIFs (for Megas like Mega Venusaur, Mega Blastoise, etc.)
    const facingAway = dirZ < -0.32;
    const gif = facingAway
      ? entry?.showdownBack || entry?.showdownFront
      : entry?.showdownFront;
    const gifCrop = facingAway
      ? entry?.showdownBack
        ? entry.showdownBackCrop
        : entry?.showdownFrontCrop
      : entry?.showdownFrontCrop;

    const animSpeed =
      animState === 'DASH'
        ? 1.55
        : animState === 'MOVE'
        ? 1.25
        : animState === 'STARTUP' || animState === 'RECOVERY'
        ? 1.4
        : 1.0;

    const motion = computeDynamicMotion(animState, time, scale * hScale);
    // Front Showdown/PokeAPI sprites face left; back sprites face right-away
    const isUsingBack = Boolean(facingAway && (entry?.showdownBack || entry?.staticBackImg));
    const flip = isUsingBack ? (dirX < 0 ? -1 : 1) : dirX > 0 ? -1 : 1;

    if (gif) {
      const frameCanvas = sampleGifFrame(gif, time, animSpeed);
      const crop = gifCrop || { sx: 0, sy: 0, sw: gif.width, sh: gif.height };
      const targetH = 60 * hScale * scale;
      const aspect = crop.sw / Math.max(1, crop.sh);
      const dh = Math.round(targetH);
      const dw = Math.round(targetH * aspect);
      const dx = -Math.floor(dw / 2);
      const dy = -Math.floor(dh * 0.92);

      ctx.save();
      ctx.translate(motion.offX * (flip < 0 ? -1 : 1), motion.offY);
      ctx.scale(flip * motion.sx, motion.sy);
      ctx.rotate(motion.rot);
      ctx.drawImage(frameCanvas, crop.sx, crop.sy, crop.sw, crop.sh, dx, dy, dw, dh);
      drawTintedFrame(ctx, frameCanvas, crop.sx, crop.sy, crop.sw, crop.sh, dx, dy, dw, dh, hurtFlash);
      ctx.restore();
    } else if (entry?.staticImg) {
      const img = facingAway && entry.staticBackImg ? entry.staticBackImg : entry.staticImg;
      const crop =
        (facingAway && entry.staticBackImg ? entry.staticBackCrop : entry.staticCrop) || {
          sx: 0,
          sy: 0,
          sw: img.naturalWidth,
          sh: img.naturalHeight,
        };
      const targetH = 58 * hScale * scale;
      const aspect = crop.sw / Math.max(1, crop.sh);
      const dh = Math.round(targetH);
      const dw = Math.round(targetH * aspect);
      const dx = -Math.floor(dw / 2);
      const dy = -Math.floor(dh * 0.92);

      ctx.save();
      ctx.translate(motion.offX * (flip < 0 ? -1 : 1), motion.offY);
      ctx.scale(flip * motion.sx, motion.sy);
      ctx.rotate(motion.rot);
      ctx.drawImage(img, crop.sx, crop.sy, crop.sw, crop.sh, dx, dy, dw, dh);
      drawTintedFrame(ctx, img, crop.sx, crop.sy, crop.sw, crop.sh, dx, dy, dw, dh, hurtFlash);
      ctx.restore();
    } else {
      drawEmergencyFallbackSprite(ctx, pk, isShiny, scale * hScale, time);
    }
    ctx.restore();
    return;
  }

  const fps = animState === 'DASH' ? 14 : targetAnim === 'ATTACK' ? 12 : 7;
  const col = Math.floor(time * fps) % sheet.cols;
  const row = sheet.rows >= 8 ? directionToRow8(dirX, dirZ) : 0;

  const srcX = col * sheet.fw;
  const srcY = row * sheet.fh;
  const sw = Math.min(sheet.fw, sheet.img.naturalWidth - srcX);
  const sh = Math.min(sheet.fh, sheet.img.naturalHeight - srcY);

  // Scale visible opaque Pokémon body height monotonically by real WikiDex height
  const desiredBodyH = 60 * hScale * scale;
  const ratio = desiredBodyH / Math.max(14, sheet.contentH || sh * 0.72);
  const dw = Math.round(sw * ratio);
  const dh = Math.round(sh * ratio);
  const dx = -Math.floor(dw / 2);
  const dy = -Math.floor(dh * 0.85);

  // If a community PMD sheet has only 1 direction or 1 frame, enhance it with smooth facing flip & dynamic motion
  if (sheet.rows < 8 || sheet.cols <= 1) {
    const motion = computeDynamicMotion(animState, time, scale * hScale);
    const flip = sheet.rows < 8 && dirX < -0.15 ? -1 : 1;
    ctx.save();
    ctx.translate(motion.offX * flip, motion.offY);
    ctx.scale(flip * motion.sx, motion.sy);
    ctx.rotate(motion.rot);
    ctx.drawImage(sheet.img, srcX, srcY, sw, sh, dx, dy, dw, dh);
    drawTintedFrame(ctx, sheet.img, srcX, srcY, sw, sh, dx, dy, dw, dh, hurtFlash);
    ctx.restore();
  } else {
    ctx.drawImage(sheet.img, srcX, srcY, sw, sh, dx, dy, dw, dh);
    drawTintedFrame(ctx, sheet.img, srcX, srcY, sw, sh, dx, dy, dw, dh, hurtFlash);
  }

  ctx.restore();
}

export function renderDummySprite(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  scale: number,
  time: number,
  kind: 'static' | 'moving' | 'armored' = 'static',
  animState: FighterState = 'IDLE',
  hurtFlash = 0
): void {
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.translate(Math.round(sx), Math.round(sy));

  const wobble =
    animState === 'STUNNED'
      ? Math.sin(time * 38) * 0.22
      : kind === 'moving'
      ? Math.sin(time * 5.2) * 0.06
      : 0;
  ctx.rotate(wobble);

  const px = Math.max(2, Math.round(2.7 * scale));
  const isArmored = kind === 'armored';
  const isMoving = kind === 'moving';

  // Wooden base stand + post
  ctx.fillStyle = '#29170e';
  ctx.fillRect(-7 * px, -3 * px, 14 * px, 3 * px);
  ctx.fillRect(-2 * px, -8 * px, 4 * px, 6 * px);
  ctx.fillStyle = '#8d5b37';
  ctx.fillRect(-6 * px, -2 * px, 12 * px, 2 * px);
  ctx.fillRect(-1 * px, -8 * px, 2 * px, 6 * px);

  // Arms crossbar
  ctx.fillStyle = '#1e1b18';
  ctx.fillRect(-9 * px, -16 * px, 18 * px, 3 * px);
  ctx.fillStyle = isArmored ? '#64748b' : '#b77942';
  ctx.fillRect(-8 * px, -15 * px, 16 * px, 2 * px);

  // Torso body (armored steel vs canvas sack vs sky agility sack)
  const bodyDark = isArmored ? '#334155' : isMoving ? '#0f766e' : '#854d0e';
  const bodyMain = isArmored ? '#94a3b8' : isMoving ? '#2dd4bf' : '#eab308';
  const bodyLight = isArmored ? '#cbd5e1' : isMoving ? '#99f6e4' : '#fef08a';

  ctx.fillStyle = '#0f172a';
  ctx.fillRect(-6 * px, -22 * px, 12 * px, 15 * px);
  ctx.fillStyle = bodyDark;
  ctx.fillRect(-5 * px, -21 * px, 10 * px, 13 * px);
  ctx.fillStyle = bodyMain;
  ctx.fillRect(-5 * px, -21 * px, 9 * px, 11 * px);
  ctx.fillStyle = bodyLight;
  ctx.fillRect(-4 * px, -20 * px, 4 * px, 3 * px);

  // Head knob / helmet
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(-4 * px, -27 * px, 8 * px, 6 * px);
  ctx.fillStyle = bodyMain;
  ctx.fillRect(-3 * px, -26 * px, 6 * px, 4 * px);
  ctx.fillStyle = bodyLight;
  ctx.fillRect(-2 * px, -26 * px, 3 * px, 2 * px);

  // Armored crest or stitched eyes
  if (isArmored) {
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(-2 * px, -24 * px, 4 * px, 1 * px);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(-1 * px, -28 * px, 2 * px, 2 * px);
  } else {
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(-2 * px, -25 * px, 1 * px, 1 * px);
    ctx.fillRect(1 * px, -25 * px, 1 * px, 1 * px);
  }

  // Bullseye target emblem on chest
  ctx.fillStyle = '#ef4444';
  ctx.fillRect(-3 * px, -16 * px, 6 * px, 6 * px);
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(-2 * px, -15 * px, 4 * px, 4 * px);
  ctx.fillStyle = '#ef4444';
  ctx.fillRect(-1 * px, -14 * px, 2 * px, 2 * px);

  if (hurtFlash > 0) {
    ctx.fillStyle = `rgba(255, 255, 255, ${Math.min(0.85, hurtFlash * 1.4)})`;
    ctx.fillRect(-7 * px, -27 * px, 14 * px, 24 * px);
  }

  ctx.restore();
}
