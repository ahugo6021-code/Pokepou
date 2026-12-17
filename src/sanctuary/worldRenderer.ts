import { fetchDecodedGif, sampleGifFrame, type DecodedGif } from '../game/gifDecoder';
import { POKEDEX_MAP } from '../game/pokedex';
import { renderPokemonSprite } from '../game/sprites';
import { getFoodCanvasSprite } from './FoodPixelIcon';
import {
  getTimePhase,
  HABITATS_META,
  MOOD_META,
  TILE_SIZE,
  WORLD_COLS,
  WORLD_H,
  WORLD_ROWS,
  WORLD_W,
} from './speciesMeta';
import { GARDEN_PLOT_COORDS } from './state';
import type {
  GroundFoodItem,
  HabitatId,
  SanctuaryCreature,
  SanctuarySaveData,
  WildVisitor,
} from './types';

export interface FloatingParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  text?: string;
  color: string;
  size: number;
}

export interface WorldAssets {
  tileset: HTMLImageElement | null;
  campfireGif: DecodedGif | null;
  waterWavesGif: DecodedGif | null;
  doorGif: DecodedGif | null;
  loaded: boolean;
}

const TILESET_URL = '/assets/aistudio/Serene_Village_48x48_57c94f86.png';
const CAMPFIRE_URL = '/assets/aistudio/campfire_48x48_dc254ffe.gif';
const WATER_WAVES_URL = '/assets/aistudio/water_waves_48x48_c86b8535.gif';
const DOOR_URL = '/assets/aistudio/door_48x48_b1dda31a.gif';

export function createWorldAssets(): WorldAssets {
  const assets: WorldAssets = {
    tileset: null,
    campfireGif: null,
    waterWavesGif: null,
    doorGif: null,
    loaded: false,
  };

  const img = new Image();
  img.onload = () => {
    assets.tileset = img;
    assets.loaded = true;
  };
  img.src = TILESET_URL;

  void fetchDecodedGif(CAMPFIRE_URL).then((g) => {
    assets.campfireGif = g;
  });
  void fetchDecodedGif(WATER_WAVES_URL).then((g) => {
    assets.waterWavesGif = g;
  });
  void fetchDecodedGif(DOOR_URL).then((g) => {
    assets.doorGif = g;
  });

  return assets;
}

function drawTile(
  ctx: CanvasRenderingContext2D,
  sheet: HTMLImageElement,
  srcCol: number,
  srcRow: number,
  dstX: number,
  dstY: number,
  wTiles = 1,
  hTiles = 1,
  scale = 1
) {
  ctx.drawImage(
    sheet,
    srcCol * TILE_SIZE,
    srcRow * TILE_SIZE,
    wTiles * TILE_SIZE,
    hTiles * TILE_SIZE,
    Math.round(dstX),
    Math.round(dstY),
    Math.round(wTiles * TILE_SIZE * scale),
    Math.round(hTiles * TILE_SIZE * scale)
  );
}

interface DrawProp {
  sortY: number;
  draw: (ctx: CanvasRenderingContext2D) => void;
}

// Check if tile coordinate is inside the Lago Cristalino water basin
export function isLakeWaterTile(col: number, row: number): boolean {
  if (col < 20 || col > 30 || row < 3 || row > 10) return false;
  // Leave sandy shore / bridge / center island walkable
  if (col >= 24 && col <= 26 && row >= 6 && row <= 7) return false; // center island
  if (col === 25 && row >= 8 && row <= 10) return false; // bridge south
  if (row === 6 && col >= 20 && col <= 23) return false; // bridge west
  return true;
}

export function renderSanctuaryWorld(
  ctx: CanvasRenderingContext2D,
  assets: WorldAssets,
  save: SanctuarySaveData,
  visitors: WildVisitor[],
  groundFoods: GroundFoodItem[],
  particles: FloatingParticle[],
  selectedCreatureUid: string | null,
  selectedVisitorUid: string | null,
  hoveredUid: string | null,
  hoveredPlotIdx: number | null,
  timeSec: number
): void {
  const sheet = assets.tileset;
  ctx.imageSmoothingEnabled = false;

  // 1. Base Ground Layer (Grass across entire sanctuary)
  ctx.fillStyle = '#6db860';
  ctx.fillRect(0, 0, WORLD_W, WORLD_H);

  if (sheet) {
    for (let r = 0; r < WORLD_ROWS; r++) {
      for (let c = 0; c < WORLD_COLS; c++) {
        // Subtle grass texture variation using Serene Village grass tiles (3,0), (4,0), (5,0)
        const variant = (c * 7 + r * 13) % 11 === 0 ? 5 : (c + r) % 3 === 0 ? 3 : 4;
        drawTile(ctx, sheet, variant, 0, c * TILE_SIZE, r * TILE_SIZE);
      }
    }
  }

  // 2. Biome Ground Shading & Distinct Terrains
  // Bosque Susurrante mossy clearing tint
  ctx.save();
  ctx.fillStyle = 'rgba(24, 92, 54, 0.14)';
  ctx.fillRect(1 * TILE_SIZE, 1 * TILE_SIZE, 15 * TILE_SIZE, 11 * TILE_SIZE);
  ctx.restore();

  // Dirt footpaths connecting all 4 biomes smoothly
  const pathColor = '#d4aa6a';
  const pathBorder = '#b5894b';
  const drawPathSegment = (x: number, y: number, w: number, h: number) => {
    ctx.fillStyle = pathBorder;
    ctx.fillRect(x - 3, y - 3, w + 6, h + 6);
    ctx.fillStyle = pathColor;
    ctx.fillRect(x, y, w, h);
    // Subtle pixel pebble accents
    ctx.fillStyle = '#c49655';
    for (let px = x + 10; px < x + w - 10; px += 28) {
      for (let py = y + 10; py < y + h - 10; py += 26) {
        if ((px + py) % 3 === 0) ctx.fillRect(px, py, 4, 4);
      }
    }
  };
  // Central crossroads
  drawPathSegment(15.2 * TILE_SIZE, 6.5 * TILE_SIZE, 1.6 * TILE_SIZE, 12.5 * TILE_SIZE); // N-S avenue
  drawPathSegment(8 * TILE_SIZE, 11.8 * TILE_SIZE, 18.5 * TILE_SIZE, 1.4 * TILE_SIZE); // E-W avenue
  // Branch to Meadow Lodge & Plaza
  drawPathSegment(7 * TILE_SIZE, 14.5 * TILE_SIZE, 9 * TILE_SIZE, 1.6 * TILE_SIZE);
  // Branch to Forest clearing
  drawPathSegment(7 * TILE_SIZE, 6.5 * TILE_SIZE, 8.8 * TILE_SIZE, 1.3 * TILE_SIZE);
  // Branch to Cave terrace
  drawPathSegment(16 * TILE_SIZE, 16.5 * TILE_SIZE, 7.5 * TILE_SIZE, 1.4 * TILE_SIZE);

  // 3. Lago Cristalino (NE) — Animated Water Waves GIF + Shoreline + Wooden Bridges
  const lakeX = 20 * TILE_SIZE;
  const lakeY = 3 * TILE_SIZE;
  const lakeW = 11 * TILE_SIZE;
  const lakeH = 8 * TILE_SIZE;

  // Sandy shore apron around lake
  ctx.fillStyle = '#e5cf8e';
  ctx.fillRect(lakeX - 14, lakeY - 14, lakeW + 28, lakeH + 28);
  ctx.fillStyle = '#53a5e8';
  ctx.fillRect(lakeX, lakeY, lakeW, lakeH);

  // Draw animated water_waves_48x48_c86b8535.gif across lake tiles!
  const waterFrame = assets.waterWavesGif ? sampleGifFrame(assets.waterWavesGif, timeSec, 0.75) : null;
  for (let r = 3; r <= 10; r++) {
    for (let c = 20; c <= 30; c++) {
      const tx = c * TILE_SIZE;
      const ty = r * TILE_SIZE;
      if (waterFrame) {
        ctx.drawImage(waterFrame, tx, ty, TILE_SIZE, TILE_SIZE);
      } else if (sheet) {
        drawTile(ctx, sheet, 12, 1, tx, ty);
      }
    }
  }

  // Soft shoreline rim
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.32)';
  ctx.lineWidth = 3;
  ctx.strokeRect(lakeX + 2, lakeY + 2, lakeW - 4, lakeH - 4);

  // Grassy Island inside the Lake (from Serene Village cols 3..8, rows 4..6)
  if (sheet) {
    drawTile(ctx, sheet, 3, 4, 22.8 * TILE_SIZE, 5.2 * TILE_SIZE, 6, 3, 0.85);
    // Horizontal wooden bridge connecting West shore to island
    drawTile(ctx, sheet, 12, 3, 19.6 * TILE_SIZE, 5.6 * TILE_SIZE, 3, 2, 1.0);
    // Vertical wooden bridge connecting South shore to island
    drawTile(ctx, sheet, 10, 3, 24.4 * TILE_SIZE, 7.6 * TILE_SIZE, 2, 4, 0.92);
  }

  // Lake upgrade visuals (Lv 2+: lily pads & water blossoms, Lv 4+: sparkling spring)
  const lakeLv = save.habitats.lago.level;
  if (lakeLv >= 2) {
    const lilySpots = [
      [21.2, 4.2],
      [28.5, 4.5],
      [29.2, 8.6],
      [21.5, 9.1],
    ];
    for (const [lc, lr] of lilySpots) {
      const lx = lc * TILE_SIZE;
      const ly = lr * TILE_SIZE + Math.sin(timeSec * 2 + lc) * 2;
      ctx.fillStyle = '#2d8a4e';
      ctx.beginPath();
      ctx.arc(lx, ly, 11, 0.25, Math.PI * 1.9);
      ctx.lineTo(lx, ly);
      ctx.fill();
      if (lakeLv >= 4) {
        ctx.fillStyle = '#f9a8d4';
        ctx.beginPath();
        ctx.arc(lx + 2, ly - 2, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // 4. Cueva de Cristal (SE) — Rocky Terrace & Mineral Ground
  const caveX = 21 * TILE_SIZE;
  const caveY = 14 * TILE_SIZE;
  ctx.fillStyle = '#75685d';
  ctx.fillRect(caveX, caveY, 10 * TILE_SIZE, 7.5 * TILE_SIZE);
  ctx.fillStyle = '#5c524a';
  ctx.fillRect(caveX + 12, caveY + 12, 10 * TILE_SIZE - 24, 7.5 * TILE_SIZE - 24);
  if (sheet) {
    // Raised rocky plateau with wooden stairs from Serene_Village (cols 0..5, rows 7..10)
    drawTile(ctx, sheet, 0, 7, 23 * TILE_SIZE, 14.3 * TILE_SIZE, 6, 4, 1.0);
  }

  // Cave crystals that grow with Cave habitat level
  const caveLv = save.habitats.cueva.level;
  const crystalPositions = [
    { x: 22.3 * TILE_SIZE, y: 15.2 * TILE_SIZE, col: '#38bdf8', minLv: 1 },
    { x: 29.8 * TILE_SIZE, y: 15.4 * TILE_SIZE, col: '#c084fc', minLv: 1 },
    { x: 22.0 * TILE_SIZE, y: 19.6 * TILE_SIZE, col: '#f59e0b', minLv: 2 },
    { x: 29.6 * TILE_SIZE, y: 19.2 * TILE_SIZE, col: '#34d399', minLv: 3 },
    { x: 26.0 * TILE_SIZE, y: 14.9 * TILE_SIZE, col: '#f472b6', minLv: 4 },
    { x: 28.4 * TILE_SIZE, y: 17.5 * TILE_SIZE, col: '#60a5fa', minLv: 5 },
  ];
  for (const cr of crystalPositions) {
    if (caveLv < cr.minLv) continue;
    const pulse = 0.72 + Math.sin(timeSec * 2.8 + cr.x * 0.02) * 0.25;
    ctx.save();
    ctx.globalAlpha = pulse * 0.35;
    ctx.fillStyle = cr.col;
    ctx.beginPath();
    ctx.arc(cr.x, cr.y - 6, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    // Pixel crystal spire
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(cr.x - 6, cr.y - 16, 12, 18);
    ctx.fillStyle = cr.col;
    ctx.fillRect(cr.x - 4, cr.y - 14, 8, 14);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(cr.x - 2, cr.y - 12, 2, 7);
    ctx.restore();
  }

  // 5. Interactive Berry Garden Plots (Huerta) in Pradera Soleada
  save.plots.forEach((plot, idx) => {
    const coord = GARDEN_PLOT_COORDS[idx];
    if (!coord) return;
    const px = coord.col * TILE_SIZE;
    const py = coord.row * TILE_SIZE;
    const isHovered = hoveredPlotIdx === idx;

    // Wooden plot frame & soil
    ctx.fillStyle = '#5c3c24';
    ctx.fillRect(px + 2, py + 2, TILE_SIZE - 4, TILE_SIZE - 4);
    ctx.fillStyle = plot.watered ? '#4a2e1b' : '#805533';
    ctx.fillRect(px + 6, py + 6, TILE_SIZE - 12, TILE_SIZE - 12);

    // Soil furrows
    ctx.fillStyle = plot.watered ? '#382112' : '#694326';
    ctx.fillRect(px + 8, py + 13, TILE_SIZE - 16, 3);
    ctx.fillRect(px + 8, py + 23, TILE_SIZE - 16, 3);
    ctx.fillRect(px + 8, py + 33, TILE_SIZE - 16, 3);

    if (plot.cropId) {
      if (plot.growthProgress >= 1) {
        // Ready to harvest! Bobbing pixel food icon + golden glow
        const bob = Math.sin(timeSec * 4.5 + idx) * 2.5;
        ctx.fillStyle = 'rgba(250, 204, 21, 0.28)';
        ctx.beginPath();
        ctx.arc(px + TILE_SIZE / 2, py + TILE_SIZE / 2, 18, 0, Math.PI * 2);
        ctx.fill();
        const icon = getFoodCanvasSprite(plot.cropId);
        ctx.drawImage(icon, px + 10, py + 8 + bob, 28, 28);
      } else if (plot.growthProgress >= 0.45) {
        // Growing lush sprout
        ctx.fillStyle = '#15803d';
        ctx.fillRect(px + 18, py + 18, 12, 12);
        ctx.fillStyle = '#4ade80';
        ctx.fillRect(px + 14, py + 14, 8, 8);
        ctx.fillRect(px + 26, py + 14, 8, 8);
      } else {
        // Young seedling
        ctx.fillStyle = '#4ade80';
        ctx.fillRect(px + 21, py + 22, 6, 8);
        ctx.fillRect(px + 18, py + 19, 4, 4);
        ctx.fillRect(px + 26, py + 19, 4, 4);
      }
      // Subtle progress bar underneath
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      ctx.fillRect(px + 7, py + TILE_SIZE - 9, TILE_SIZE - 14, 4);
      ctx.fillStyle = plot.growthProgress >= 1 ? '#facc15' : '#4ade80';
      ctx.fillRect(px + 7, py + TILE_SIZE - 9, Math.round((TILE_SIZE - 14) * plot.growthProgress), 4);
    }

    if (isHovered) {
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 2;
      ctx.strokeRect(px + 1, py + 1, TILE_SIZE - 2, TILE_SIZE - 2);
    }
  });

  // 6. Habitat Biome Signposts / Subtle Engraved Ground Titles
  const drawBiomeBanner = (id: HabitatId) => {
    const meta = HABITATS_META[id];
    const lv = save.habitats[id].level;
    const bx = meta.center.x;
    const by = meta.bounds.y + 18;
    const label = `${meta.name} · Nv.${lv}`;
    ctx.save();
    ctx.font = "600 12px 'Plus Jakarta Sans', sans-serif";
    const tw = ctx.measureText(label).width;
    ctx.fillStyle = 'rgba(14, 21, 18, 0.72)';
    ctx.beginPath();
    ctx.roundRect(bx - tw / 2 - 12, by - 11, tw + 24, 22, 6);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.16)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = '#f1f5f0';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, bx, by);
    ctx.restore();
  };
  drawBiomeBanner('bosque');
  drawBiomeBanner('lago');
  drawBiomeBanner('pradera');
  drawBiomeBanner('cueva');

  // 7. Depth-Sorted Layer: Trees, Cabins, Campfire, Props, Dropped Food, Creatures, Visitors
  const drawQueue: DrawProp[] = [];

  if (sheet) {
    // Perimeter & Forest Trees
    const treePlacements: Array<{ c: number; r: number; style: number }> = [
      // Top forest border
      { c: 0.5, r: 0.2, style: 0 }, { c: 2.5, r: 0.2, style: 1 }, { c: 4.8, r: 0.1, style: 2 },
      { c: 7.2, r: 0.3, style: 0 }, { c: 9.5, r: 0.1, style: 3 }, { c: 12.0, r: 0.2, style: 1 },
      { c: 14.3, r: 0.3, style: 2 }, { c: 16.8, r: 0.2, style: 0 }, { c: 19.2, r: 0.1, style: 1 },
      { c: 23.0, r: 0.2, style: 2 }, { c: 26.8, r: 0.1, style: 3 }, { c: 30.8, r: 0.3, style: 1 },
      // West border
      { c: 0.2, r: 3.0, style: 2 }, { c: 0.4, r: 6.2, style: 3 }, { c: 0.2, r: 9.4, style: 1 },
      { c: 0.3, r: 13.0, style: 0 }, { c: 0.2, r: 16.8, style: 1 }, { c: 0.4, r: 20.0, style: 0 },
      // East border
      { c: 31.6, r: 3.2, style: 1 }, { c: 31.7, r: 7.5, style: 2 }, { c: 31.5, r: 11.4, style: 0 },
      { c: 31.6, r: 16.2, style: 3 }, { c: 31.5, r: 20.1, style: 2 },
      // Bosque interior trees
      { c: 3.1, r: 3.0, style: 2 }, { c: 11.8, r: 3.2, style: 3 }, { c: 2.8, r: 8.2, style: 1 },
      { c: 12.6, r: 8.0, style: 0 },
      // South meadow accents
      { c: 2.5, r: 20.4, style: 0 }, { c: 15.2, r: 20.5, style: 1 }, { c: 19.2, r: 20.6, style: 2 },
    ];

    for (const tp of treePlacements) {
      const srcCol = 9 + (tp.style % 4) * 2;
      const x = tp.c * TILE_SIZE;
      const y = tp.r * TILE_SIZE;
      drawQueue.push({
        sortY: y + 2.75 * TILE_SIZE,
        draw: (c) => drawTile(c, sheet, srcCol, 12, x, y, 2, 3),
      });
    }

    // Forest Mushrooms & Berry Bushes (richer with Forest level)
    const forestLv = save.habitats.bosque.level;
    const forestDecor = [
      { x: 5.5 * TILE_SIZE, y: 5.2 * TILE_SIZE, sc: 15, sr: 21, minLv: 1 },
      { x: 10.6 * TILE_SIZE, y: 6.0 * TILE_SIZE, sc: 17, sr: 21, minLv: 1 },
      { x: 6.4 * TILE_SIZE, y: 9.2 * TILE_SIZE, sc: 17, sr: 27, minLv: 1 },
      { x: 4.5 * TILE_SIZE, y: 7.4 * TILE_SIZE, sc: 2, sr: 12, minLv: 2 },
      { x: 11.0 * TILE_SIZE, y: 9.6 * TILE_SIZE, sc: 4, sr: 12, minLv: 2 },
      { x: 8.6 * TILE_SIZE, y: 4.5 * TILE_SIZE, sc: 3, sr: 12, minLv: 4 },
    ];
    for (const d of forestDecor) {
      if (forestLv < d.minLv) continue;
      drawQueue.push({
        sortY: d.y + 38,
        draw: (c) => drawTile(c, sheet, d.sc, d.sr, d.x, d.y, 1, 1),
      });
    }

    // Forest Green-Roof Botanical Lodge (unlocks visually at Bosque Lv 3+)
    if (forestLv >= 3) {
      const hx = 6.2 * TILE_SIZE;
      const hy = 2.1 * TILE_SIZE;
      drawQueue.push({
        sortY: hy + 3.6 * TILE_SIZE,
        draw: (c) => drawTile(c, sheet, 6, 29, hx, hy, 4, 4, 0.92),
      });
    }

    // Lake Blue-Roof Pavilion (unlocks visually at Lago Lv 3+)
    if (lakeLv >= 3) {
      const lx = 26.8 * TILE_SIZE;
      const ly = 0.6 * TILE_SIZE;
      drawQueue.push({
        sortY: ly + 3.5 * TILE_SIZE,
        draw: (c) => drawTile(c, sheet, 6, 37, lx, ly, 4, 4, 0.88),
      });
    }

    // Main Sanctuary Red-Roof Lodge in Pradera Soleada
    const praderaLv = save.habitats.pradera.level;
    const mainLodgeX = 3.2 * TILE_SIZE;
    const mainLodgeY = 13.0 * TILE_SIZE;
    drawQueue.push({
      sortY: mainLodgeY + 3.7 * TILE_SIZE,
      draw: (c) => {
        if (praderaLv >= 3) {
          // Upgraded grand cottage
          drawTile(c, sheet, 0, 25, mainLodgeX - 18, mainLodgeY, 5, 4, 0.95);
        } else {
          drawTile(c, sheet, 6, 21, mainLodgeX, mainLodgeY, 4, 4, 0.95);
        }
        // Animated door_48x48_b1dda31a.gif right on the lodge entrance!
        if (assets.doorGif) {
          const doorFrame = sampleGifFrame(assets.doorGif, timeSec, 0.25);
          const doorX = praderaLv >= 3 ? mainLodgeX + 74 : mainLodgeX + 70;
          const doorY = mainLodgeY + 114;
          c.drawImage(doorFrame, doorX, doorY, 36, 36);
        }
      },
    });

    // Meadow flower boxes & signposts (Pradera upgrades!)
    const meadowProps = [
      { x: 7.4 * TILE_SIZE, y: 15.7 * TILE_SIZE, sc: 7, sr: 13, minLv: 1 }, // wooden sign
      { x: 3.4 * TILE_SIZE, y: 17.5 * TILE_SIZE, sc: 2, sr: 12, minLv: 1 }, // pink flowers
      { x: 5.0 * TILE_SIZE, y: 17.5 * TILE_SIZE, sc: 4, sr: 12, minLv: 1 }, // yellow flowers
      { x: 10.1 * TILE_SIZE, y: 16.0 * TILE_SIZE, sc: 5, sr: 12, minLv: 2 }, // white flowers
      { x: 14.3 * TILE_SIZE, y: 17.3 * TILE_SIZE, sc: 3, sr: 12, minLv: 2 }, // blue flowers
      { x: 14.3 * TILE_SIZE, y: 18.4 * TILE_SIZE, sc: 4, sr: 12, minLv: 3 },
      { x: 6.2 * TILE_SIZE, y: 19.6 * TILE_SIZE, sc: 6, sr: 12, minLv: 4 },
    ];
    for (const mp of meadowProps) {
      if (praderaLv < mp.minLv) continue;
      drawQueue.push({
        sortY: mp.y + 38,
        draw: (c) => drawTile(c, sheet, mp.sc, mp.sr, mp.x, mp.y, 1, 1),
      });
    }

    // Cave Boulders around Cueva de Cristal
    const caveRocks = [
      { x: 21.0 * TILE_SIZE, y: 13.8 * TILE_SIZE },
      { x: 29.4 * TILE_SIZE, y: 13.8 * TILE_SIZE },
      { x: 21.2 * TILE_SIZE, y: 19.8 * TILE_SIZE },
      { x: 29.5 * TILE_SIZE, y: 19.6 * TILE_SIZE },
    ];
    for (const rk of caveRocks) {
      drawQueue.push({
        sortY: rk.y + 62,
        draw: (c) => drawTile(c, sheet, 0, 16, rk.x, rk.y, 2, 2, 0.78),
      });
    }
  }

  // Animated Campfire (campfire_48x48_dc254ffe.gif) in Pradera Plaza + Cave Lantern!
  const campfireLocations = [
    { x: 8.6 * TILE_SIZE, y: 17.5 * TILE_SIZE },
    ...(save.habitats.cueva.level >= 2 ? [{ x: 25.8 * TILE_SIZE, y: 18.8 * TILE_SIZE }] : []),
  ];
  const campFrame = assets.campfireGif ? sampleGifFrame(assets.campfireGif, timeSec, 1.0) : null;
  for (const cf of campfireLocations) {
    drawQueue.push({
      sortY: cf.y + 22,
      draw: (c) => {
        // Warm glow ring around campfire
        const flicker = 0.85 + Math.sin(timeSec * 12 + cf.x) * 0.12;
        const grad = c.createRadialGradient(cf.x, cf.y, 4, cf.x, cf.y, 58 * flicker);
        grad.addColorStop(0, 'rgba(255, 168, 52, 0.32)');
        grad.addColorStop(1, 'rgba(255, 140, 40, 0)');
        c.fillStyle = grad;
        c.beginPath();
        c.arc(cf.x, cf.y, 58 * flicker, 0, Math.PI * 2);
        c.fill();

        if (campFrame) {
          c.drawImage(campFrame, Math.round(cf.x - 24), Math.round(cf.y - 26), 48, 48);
        } else {
          c.fillStyle = '#f97316';
          c.beginPath();
          c.arc(cf.x, cf.y, 12, 0, Math.PI * 2);
          c.fill();
        }
      },
    });
  }

  // Ground Food Items dropped for Pokémon
  for (const gf of groundFoods) {
    drawQueue.push({
      sortY: gf.y + 10,
      draw: (c) => {
        const bob = Math.sin(timeSec * 5 + gf.x * 0.05) * 2;
        c.fillStyle = 'rgba(0,0,0,0.28)';
        c.beginPath();
        c.ellipse(gf.x, gf.y + 8, 12, 5, 0, 0, Math.PI * 2);
        c.fill();
        const spr = getFoodCanvasSprite(gf.foodId);
        c.drawImage(spr, Math.round(gf.x - 14), Math.round(gf.y - 16 + bob), 28, 28);
      },
    });
  }

  // Resident Pokémon Creatures
  for (const pet of save.creatures) {
    const isSelected = pet.uid === selectedCreatureUid;
    const isHovered = pet.uid === hoveredUid;
    drawQueue.push({
      sortY: pet.y,
      draw: (c) => {
        const isMoving = Math.hypot(pet.targetX - pet.x, pet.targetY - pet.y) > 8 && pet.behavior !== 'durmiendo';
        const hopOffset =
          pet.behavior === 'jugando'
            ? -Math.abs(Math.sin(timeSec * 9 + pet.hopPhase)) * 12
            : pet.behavior === 'durmiendo'
            ? 2
            : 0;

        // Ground shadow
        c.fillStyle = 'rgba(10, 18, 14, 0.34)';
        c.beginPath();
        c.ellipse(pet.x, pet.y + 4, 18, 8, 0, 0, Math.PI * 2);
        c.fill();

        // Selection / hover halo
        if (isSelected || isHovered) {
          c.save();
          c.strokeStyle = isSelected ? '#fde047' : 'rgba(255,255,255,0.75)';
          c.lineWidth = isSelected ? 2.5 : 1.5;
          c.beginPath();
          c.ellipse(pet.x, pet.y + 4, 24 + Math.sin(timeSec * 5) * 2, 11, 0, 0, Math.PI * 2);
          c.stroke();
          c.restore();
        }

        // Actual Pokémon Sprite (8-directional PMDCollab + PokéAPI fallback)
        renderPokemonSprite(
          c,
          pet.dex,
          pet.isShiny,
          pet.x,
          pet.y + hopOffset,
          0.92,
          pet.dirX,
          pet.dirY,
          pet.behavior === 'durmiendo' ? timeSec * 0.35 : timeSec,
          isMoving ? 'MOVE' : 'IDLE',
          0
        );

        // Shiny sparkle
        if (pet.isShiny && Math.sin(timeSec * 6 + pet.x) > 0.45) {
          c.fillStyle = '#fef08a';
          c.fillRect(pet.x + 14, pet.y - 42, 4, 4);
          c.fillRect(pet.x - 18, pet.y - 30, 3, 3);
        }

        // Emote bubble or low-need indicator above head
        const emoteText =
          pet.emoteTimer > 0 && pet.emoteIcon
            ? pet.emoteIcon
            : pet.behavior === 'durmiendo'
            ? 'zZ'
            : pet.hunger < 26
            ? '!'
            : null;

        if (emoteText) {
          const ebY = pet.y - 62 + Math.sin(timeSec * 4 + pet.hopPhase) * 2.5;
          c.save();
          c.fillStyle = 'rgba(252, 250, 242, 0.95)';
          c.beginPath();
          c.roundRect(pet.x - 13, ebY - 11, 26, 20, 7);
          c.fill();
          c.strokeStyle = '#334155';
          c.lineWidth = 1.5;
          c.stroke();
          c.fillStyle =
            emoteText === '♥'
              ? '#e11d48'
              : emoteText === '!'
              ? '#d97706'
              : emoteText === 'zZ'
              ? '#4f46e5'
              : '#0f766e';
          c.font = "700 12px 'Plus Jakarta Sans', sans-serif";
          c.textAlign = 'center';
          c.textBaseline = 'middle';
          c.fillText(emoteText, pet.x, ebY - 0.5);
          c.restore();
        }

        // Clean pet nameplate below shadow
        c.save();
        c.font = "600 11px 'Plus Jakarta Sans', sans-serif";
        const nameText = pet.isShiny ? `★ ${pet.nickname}` : pet.nickname;
        const tw = c.measureText(nameText).width;
        const tagY = pet.y + 18;
        c.fillStyle = isSelected ? 'rgba(22, 34, 28, 0.94)' : 'rgba(14, 20, 17, 0.72)';
        c.beginPath();
        c.roundRect(pet.x - tw / 2 - 7, tagY - 8, tw + 14, 16, 4);
        c.fill();
        if (isSelected) {
          c.strokeStyle = '#fde047';
          c.lineWidth = 1;
          c.stroke();
        }
        c.fillStyle = isSelected ? '#fef08a' : '#f1f5f0';
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillText(nameText, pet.x, tagY);

        // Mood accent dot only when selected
        if (isSelected) {
          const moodLabel = MOOD_META[pet.mood].label;
          c.font = "500 10px 'Plus Jakarta Sans', sans-serif";
          c.fillStyle = '#cbd5e1';
          c.fillText(moodLabel, pet.x, tagY + 15);
        }
        c.restore();
      },
    });
  }

  // Wild Visitors exploring the Sanctuary
  for (const vis of visitors) {
    const isSelected = vis.uid === selectedVisitorUid;
    const isHovered = vis.uid === hoveredUid;
    const sp = POKEDEX_MAP.get(vis.dex);
    drawQueue.push({
      sortY: vis.y,
      draw: (c) => {
        const isMoving = Math.hypot(vis.targetX - vis.x, vis.targetY - vis.y) > 8;

        // Golden gentle visitor ring
        c.save();
        c.strokeStyle = isSelected ? '#fde047' : 'rgba(250, 204, 21, 0.65)';
        c.lineWidth = isSelected || isHovered ? 2.5 : 1.5;
        c.setLineDash([5, 4]);
        c.beginPath();
        c.ellipse(vis.x, vis.y + 4, 24, 10, 0, 0, Math.PI * 2);
        c.stroke();
        c.restore();

        c.fillStyle = 'rgba(10, 18, 14, 0.3)';
        c.beginPath();
        c.ellipse(vis.x, vis.y + 4, 17, 7, 0, 0, Math.PI * 2);
        c.fill();

        renderPokemonSprite(
          c,
          vis.dex,
          vis.isShiny,
          vis.x,
          vis.y,
          0.92,
          vis.dirX,
          vis.dirY,
          timeSec,
          isMoving ? 'MOVE' : 'IDLE',
          0
        );

        // Visitor badge above head
        const bobY = vis.y - 62 + Math.sin(timeSec * 3.8) * 3;
        c.save();
        c.fillStyle = 'rgba(254, 243, 199, 0.96)';
        c.beginPath();
        c.roundRect(vis.x - 34, bobY - 10, 68, 18, 5);
        c.fill();
        c.strokeStyle = '#b45309';
        c.lineWidth = 1.2;
        c.stroke();
        c.fillStyle = '#78350f';
        c.font = "700 10px 'Plus Jakarta Sans', sans-serif";
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillText('Visitante', vis.x, bobY - 0.5);
        c.restore();

        // Nameplate
        c.save();
        c.font = "600 11px 'Plus Jakarta Sans', sans-serif";
        const label = `${vis.isShiny ? '★ ' : ''}${sp?.name || 'Criatura'}`;
        const tw = c.measureText(label).width;
        c.fillStyle = 'rgba(42, 28, 12, 0.85)';
        c.beginPath();
        c.roundRect(vis.x - tw / 2 - 7, vis.y + 11, tw + 14, 16, 4);
        c.fill();
        c.fillStyle = '#fde68a';
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillText(label, vis.x, vis.y + 19);
        c.restore();
      },
    });
  }

  // Sort by Y so depth overlapping feels natural
  drawQueue.sort((a, b) => a.sortY - b.sortY);
  for (const item of drawQueue) {
    item.draw(ctx);
  }

  // 8. Floating Feedback Particles (Hearts, Stars, Leaves)
  for (const p of particles) {
    const alpha = Math.max(0, Math.min(1, p.life / p.maxLife));
    ctx.save();
    ctx.globalAlpha = alpha;
    if (p.text) {
      ctx.font = `700 ${p.size}px 'Plus Jakarta Sans', sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillStyle = '#0f172a';
      ctx.fillText(p.text, p.x + 1, p.y + 1);
      ctx.fillStyle = p.color;
      ctx.fillText(p.text, p.x, p.y);
    } else {
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
    }
    ctx.restore();
  }

  // 9. Weather & Time-of-Day Atmosphere Overlay
  const phase = getTimePhase(save.gameHours);

  if (save.weather === 'lluvia' || save.weather === 'tormenta') {
    ctx.save();
    ctx.strokeStyle =
      save.weather === 'tormenta' ? 'rgba(186, 230, 253, 0.52)' : 'rgba(186, 230, 253, 0.38)';
    ctx.lineWidth = 1.5;
    const dropCount = save.weather === 'tormenta' ? 140 : 85;
    for (let i = 0; i < dropCount; i++) {
      const rx = ((i * 197 + timeSec * 240) % (WORLD_W + 200)) - 100;
      const ry = ((i * 131 + timeSec * 580) % (WORLD_H + 100)) - 50;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 6, ry + 16);
      ctx.stroke();
    }
    // Occasional gentle storm flash
    if (save.weather === 'tormenta' && Math.sin(timeSec * 0.7) > 0.992) {
      ctx.fillStyle = 'rgba(224, 242, 254, 0.16)';
      ctx.fillRect(0, 0, WORLD_W, WORLD_H);
    }
    ctx.restore();
  } else if (save.weather === 'estelar') {
    // Twinkling starlight motes floating gently across the reserve
    ctx.save();
    for (let i = 0; i < 48; i++) {
      const mx = (i * 173 + Math.sin(timeSec * 0.6 + i) * 30) % WORLD_W;
      const my = (i * 119 + Math.cos(timeSec * 0.5 + i * 1.4) * 24) % WORLD_H;
      const alpha = 0.25 + 0.55 * Math.abs(Math.sin(timeSec * 1.8 + i));
      ctx.fillStyle = i % 2 === 0 ? `rgba(253, 224, 71, ${alpha})` : `rgba(196, 181, 253, ${alpha})`;
      ctx.fillRect(mx, my, 4, 4);
    }
    ctx.restore();
  }

  // Atmospheric color tint by time of day
  if (phase === 'amanecer') {
    ctx.fillStyle = 'rgba(251, 146, 60, 0.12)';
    ctx.fillRect(0, 0, WORLD_W, WORLD_H);
  } else if (phase === 'atardecer') {
    ctx.fillStyle = 'rgba(217, 119, 6, 0.19)';
    ctx.fillRect(0, 0, WORLD_W, WORLD_H);
  } else if (phase === 'noche') {
    ctx.fillStyle = 'rgba(13, 22, 46, 0.42)';
    ctx.fillRect(0, 0, WORLD_W, WORLD_H);

    // Warm campfire & lodge light pools punching through night air
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const cf of campfireLocations) {
      const g = ctx.createRadialGradient(cf.x, cf.y, 10, cf.x, cf.y, 165);
      g.addColorStop(0, 'rgba(255, 175, 70, 0.30)');
      g.addColorStop(1, 'rgba(255, 140, 40, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(cf.x, cf.y, 165, 0, Math.PI * 2);
      ctx.fill();
    }
    // Forest fireflies at night
    for (let i = 0; i < 26; i++) {
      const fx = 110 + ((i * 97) % 620) + Math.sin(timeSec * 1.4 + i) * 18;
      const fy = 110 + ((i * 73) % 460) + Math.cos(timeSec * 1.2 + i) * 16;
      const a = 0.2 + 0.7 * Math.abs(Math.sin(timeSec * 2.5 + i * 2));
      ctx.fillStyle = `rgba(190, 242, 100, ${a})`;
      ctx.fillRect(fx, fy, 4, 4);
    }
    ctx.restore();
  }
}
