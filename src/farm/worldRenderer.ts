import { POKEDEX_MAP, TIER_LABELS } from '../game/pokedex';
import { renderPokemonSprite } from '../game/sprites';
import { getTimePhase } from '../sanctuary/speciesMeta';
import type { FloatingParticle } from '../sanctuary/worldRenderer';
import { INTERIOR_ITEM_MAP, PROP_MAP } from './catalog';
import {
  ACCESSORY_MAP,
  CROP_PLOT_UNLOCK_LEVELS,
  MACHINE_BY_BUILDING_PROP,
  MATERIAL_MAP,
} from './crafting';
import { getClothingSprite } from './clothingArt';
import { isTileUnlocked, tileIndex } from './enclosures';
import {
  getColoredInteriorItemSprite,
  getHouseFloorSprite,
  getHouseWallStripSprite,
} from './interiorArt';
import {
  getBalloonMerchantSprite,
  getColoredPropSprite,
  getCropStageSprite,
  getFenceTileSprite,
  getPoopSprite,
  getResourceNodeSprite,
  getTerrainTileSprite,
} from './pixelArt';
import { FEATURE_UNLOCK_LEVELS } from './progression';
import {
  ANCESTRAL_TREE_COORDS,
  FARM_PLOT_COLS,
  FARM_PLOT_ORIGIN,
  getVisitorQueuePos,
  VISITOR_QUEUE_ORIGIN,
} from './state';
import {
  HOUSE_COLS,
  HOUSE_PX_H,
  HOUSE_PX_W,
  HOUSE_ROWS,
  HOUSE_TILE_PX,
  HOUSE_WALL_ROWS,
  MAP_COLS,
  MAP_ROWS,
  SECTOR_COLS,
  SECTOR_ROWS,
  TILE_PX,
  WORLD_PX_H,
  WORLD_PX_W,
  type ActiveToolMode,
  type DragCarryState,
  type EnclosureInfo,
  type FarmPokemon,
  type FarmSaveData,
  type FloatingRewardItem,
  type HelperRuntimeEntity,
  type HouseInteriorData,
  type HouseToolMode,
  type OrderRequirement,
  type PokemonPoop,
  type WildPokemonEntity,
} from './types';

export const WILD_COLS = 30;
export const WILD_ROWS = 22;
export const WILD_W = WILD_COLS * TILE_PX;
export const WILD_H = WILD_ROWS * TILE_PX;

interface DepthItem {
  sortY: number;
  draw: (ctx: CanvasRenderingContext2D) => void;
}

function hasReqStock(save: FarmSaveData, reqs: OrderRequirement[]): boolean {
  return reqs.every((r) => {
    if (r.kind === 'material') return (save.materialInventory[r.itemId] || 0) >= r.qty;
    if (r.kind === 'food') return (save.foodInventory[r.itemId] || 0) >= r.qty;
    if (r.kind === 'ball') return (save.ballInventory[r.itemId as keyof typeof save.ballInventory] || 0) >= r.qty;
    if (r.kind === 'medicine')
      return (save.medicineInventory[r.itemId as keyof typeof save.medicineInventory] || 0) >= r.qty;
    if (r.kind === 'accessory') return (save.accessoryInventory[r.itemId] || 0) >= r.qty;
    return false;
  });
}

function drawShinySparkles(ctx: CanvasRenderingContext2D, x: number, y: number, timeSec: number) {
  ctx.save();
  for (let i = 0; i < 4; i++) {
    const ang = timeSec * 2.4 + (i * Math.PI) / 2;
    const rad = 19 + Math.sin(timeSec * 4 + i) * 4;
    const sx = x + Math.cos(ang) * rad;
    const sy = y - 16 + Math.sin(ang) * (rad * 0.55);
    const sz = 3 + Math.sin(timeSec * 7 + i * 2) * 1.5;
    ctx.fillStyle = i % 2 === 0 ? '#fef08a' : '#ffffff';
    ctx.fillRect(sx - sz / 2, sy - 1, sz, 2);
    ctx.fillRect(sx - 1, sy - sz / 2, 2, sz);
  }
  ctx.restore();
}

function drawWorldAlertBadge(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  text: string,
  bgColor: string,
  borderColor: string,
  timeSec: number
) {
  const bob = Math.sin(timeSec * 5.2 + x * 0.03) * 3;
  const by = y + bob;
  ctx.save();
  ctx.font = "800 10.5px 'Plus Jakarta Sans', sans-serif";
  const tw = ctx.measureText(text).width;
  const bw = Math.max(24, tw + 14);
  const bh = 20;
  ctx.fillStyle = 'rgba(15, 23, 42, 0.35)';
  ctx.beginPath();
  ctx.roundRect(x - bw / 2 + 1, by - bh / 2 + 2, bw, bh, 9);
  ctx.fill();

  ctx.fillStyle = bgColor;
  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x - bw / 2, by - bh / 2, bw, bh, 9);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, by + 0.5);
  ctx.restore();
}

function drawComicSpeechBubble(
  ctx: CanvasRenderingContext2D,
  x: number,
  topY: number,
  text: string,
  variant: 'normal' | 'urgent' | 'reward'
) {
  ctx.save();
  ctx.font = "700 10.5px 'Plus Jakarta Sans', sans-serif";
  const maxText = text.length > 28 ? `${text.slice(0, 27)}…` : text;
  const tw = ctx.measureText(maxText).width;
  const bw = Math.max(44, tw + 16);
  const bh = 22;
  const bx = Math.round(x - bw / 2);
  const by = Math.round(topY - bh);

  ctx.fillStyle = 'rgba(15, 23, 42, 0.35)';
  ctx.beginPath();
  ctx.roundRect(bx + 2, by + 2, bw, bh, 9);
  ctx.fill();

  ctx.fillStyle =
    variant === 'urgent' ? '#fff1f2' : variant === 'reward' ? '#fefce8' : '#ffffff';
  ctx.strokeStyle =
    variant === 'urgent' ? '#dc2626' : variant === 'reward' ? '#d97706' : '#0f172a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(bx, by, bw, bh, 9);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle =
    variant === 'urgent' ? '#fff1f2' : variant === 'reward' ? '#fefce8' : '#ffffff';
  ctx.beginPath();
  ctx.moveTo(x - 5, by + bh - 1);
  ctx.lineTo(x + 5, by + bh - 1);
  ctx.lineTo(x, by + bh + 6);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x - 5, by + bh);
  ctx.lineTo(x, by + bh + 6);
  ctx.lineTo(x + 5, by + bh);
  ctx.stroke();

  ctx.fillStyle =
    variant === 'urgent' ? '#b91c1c' : variant === 'reward' ? '#92400e' : '#0f172a';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(maxText, x, by + bh / 2 + 0.5);
  ctx.restore();
}

export function renderFarmWorld(
  ctx: CanvasRenderingContext2D,
  save: FarmSaveData,
  enclosures: EnclosureInfo[],
  helpers: HelperRuntimeEntity[],
  particles: FloatingParticle[],
  floatingRewards: FloatingRewardItem[],
  activeTool: ActiveToolMode,
  selectedPetUid: string | null,
  hoveredPetUid: string | null,
  hoveredTile: { col: number; row: number } | null,
  hoveredObjectUid: string | null,
  timeSec: number,
  camX: number,
  camY: number,
  viewW: number,
  viewH: number,
  zoom: number,
  dragCarry: DragCarryState | null = null
): void {
  ctx.imageSmoothingEnabled = false;

  const waterFrame = Math.floor(timeSec * 2.2) % 4;
  const animBucket = Math.floor(timeSec * 4) % 4;
  const nowMs = Date.now();

  const halfW = viewW / (2 * zoom) + TILE_PX * 3;
  const halfH = viewH / (2 * zoom) + TILE_PX * 3;
  const minCol = Math.max(0, Math.floor((camX - halfW) / TILE_PX));
  const maxCol = Math.min(MAP_COLS - 1, Math.ceil((camX + halfW) / TILE_PX));
  const minRow = Math.max(0, Math.floor((camY - halfH) / TILE_PX));
  const maxRow = Math.min(MAP_ROWS - 1, Math.ceil((camY + halfH) / TILE_PX));

  // 1. Terrain Tile Layer
  for (let r = minRow; r <= maxRow; r++) {
    for (let c = minCol; c <= maxCol; c++) {
      const idx = tileIndex(c, r);
      const ter = save.terrain[idx];
      const spr = getTerrainTileSprite(ter, (c * 3 + r * 5) % 6, waterFrame);
      const tx = c * TILE_PX;
      const ty = r * TILE_PX;
      ctx.drawImage(spr, tx, ty, TILE_PX, TILE_PX);

      if (ter === 'water') {
        const landN = r > 0 && save.terrain[tileIndex(c, r - 1)] !== 'water';
        const landS = r < MAP_ROWS - 1 && save.terrain[tileIndex(c, r + 1)] !== 'water';
        const landW = c > 0 && save.terrain[tileIndex(c - 1, r)] !== 'water';
        const landE = c < MAP_COLS - 1 && save.terrain[tileIndex(c + 1, r)] !== 'water';
        ctx.fillStyle = '#e8f7ff';
        if (landN) ctx.fillRect(tx, ty, TILE_PX, 4);
        if (landS) ctx.fillRect(tx, ty + TILE_PX - 4, TILE_PX, 4);
        if (landW) ctx.fillRect(tx, ty, 4, TILE_PX);
        if (landE) ctx.fillRect(tx + TILE_PX - 4, ty, 4, TILE_PX);
        ctx.fillStyle = '#9dd6ff';
        if (landN) ctx.fillRect(tx, ty + 4, TILE_PX, 3);
        if (landS) ctx.fillRect(tx, ty + TILE_PX - 7, TILE_PX, 3);
        if (landW) ctx.fillRect(tx + 4, ty, 3, TILE_PX);
        if (landE) ctx.fillRect(tx + TILE_PX - 7, ty, 3, TILE_PX);
      }
    }
  }

  // 1b. Visual 4×4 Huerta Crop Plots (only shown once Huerta unlocks at Nv.6 or if any plot unlocked)
  const showCropPlots =
    save.level >= FEATURE_UNLOCK_LEVELS.crop_plots || save.cropPlots.some((p) => p.unlocked);
  for (const plot of showCropPlots ? save.cropPlots : []) {
    const col = FARM_PLOT_ORIGIN.col + (plot.index % FARM_PLOT_COLS);
    const row = FARM_PLOT_ORIGIN.row + Math.floor(plot.index / FARM_PLOT_COLS);
    if (col < minCol - 1 || col > maxCol + 1 || row < minRow - 1 || row > maxRow + 1) continue;
    const tx = col * TILE_PX;
    const ty = row * TILE_PX;

    ctx.save();
    if (!plot.unlocked) {
      const reqLvl = CROP_PLOT_UNLOCK_LEVELS[plot.index] ?? 1;
      const canUnlock = save.level >= reqLvl;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.42)';
      ctx.fillRect(tx + 2, ty + 2, TILE_PX - 4, TILE_PX - 4);
      ctx.strokeStyle = canUnlock ? 'rgba(253, 224, 71, 0.7)' : 'rgba(148, 163, 184, 0.35)';
      ctx.setLineDash([4, 3]);
      ctx.strokeRect(tx + 3, ty + 3, TILE_PX - 6, TILE_PX - 6);
      ctx.setLineDash([]);
      ctx.fillStyle = canUnlock ? '#fde047' : '#cbd5e1';
      ctx.font = "700 9.5px 'Plus Jakarta Sans', sans-serif";
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(canUnlock ? '+ Arar' : `Nv.${reqLvl}`, tx + TILE_PX / 2, ty + TILE_PX / 2);
    } else if (plot.cropId) {
      const pct = plot.durationSec > 0 ? Math.min(1, plot.elapsedSec / plot.durationSec) : 1;
      const stage: 0 | 1 | 2 = plot.ready || pct >= 0.99 ? 2 : pct >= 0.45 ? 1 : 0;
      const cropSpr = getCropStageSprite(plot.cropId, stage);
      const bounce = plot.ready ? Math.abs(Math.sin(timeSec * 5 + plot.index)) * 3 : 0;
      ctx.drawImage(cropSpr, tx, ty - bounce, TILE_PX, TILE_PX);

      if (plot.ready) {
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 2;
        ctx.strokeRect(tx + 2, ty + 2, TILE_PX - 4, TILE_PX - 4);
        drawWorldAlertBadge(ctx, tx + TILE_PX / 2, ty - 2, '★', '#d97706', '#fef08a', timeSec);
      } else {
        // Subtle tiny growth bar
        ctx.fillStyle = 'rgba(15, 23, 42, 0.65)';
        ctx.fillRect(tx + 6, ty + TILE_PX - 6, TILE_PX - 12, 4);
        ctx.fillStyle = '#4ade80';
        ctx.fillRect(tx + 6, ty + TILE_PX - 6, Math.round((TILE_PX - 12) * pct), 4);
      }
    }
    ctx.restore();
  }

  // 1c. Dedicated Visitor Queue Lane ("FILA DE VISITANTES" — neat waiting area for up to 4 visitors)
  {
    const qStartCol = VISITOR_QUEUE_ORIGIN.col;
    const qRow = VISITOR_QUEUE_ORIGIN.row;
    const laneLeft = (qStartCol - 1.1) * TILE_PX;
    const laneTop = (qRow - 0.55) * TILE_PX;
    const laneW = 10.6 * TILE_PX;
    const laneH = 1.65 * TILE_PX;

    ctx.save();
    // Cobblestone waiting promenade
    ctx.fillStyle = 'rgba(214, 198, 165, 0.78)';
    ctx.beginPath();
    ctx.roundRect(laneLeft, laneTop, laneW, laneH, 10);
    ctx.fill();
    ctx.strokeStyle = '#785a37';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Inner stone trim
    ctx.strokeStyle = 'rgba(255, 250, 235, 0.55)';
    ctx.lineWidth = 1;
    ctx.strokeRect(laneLeft + 4, laneTop + 4, laneW - 8, laneH - 8);

    // 4 numbered waiting spots matching getVisitorQueuePos(0..3)
    for (let slot = 0; slot < 4; slot++) {
      const pos = getVisitorQueuePos(slot);
      ctx.fillStyle = 'rgba(120, 90, 55, 0.28)';
      ctx.beginPath();
      ctx.ellipse(pos.x, pos.y + 4, 18, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(254, 240, 138, 0.55)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }

    // Wooden velvet-rope stanchion posts along the back edge
    const postY = laneTop + 3;
    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    for (let i = 0; i < 4; i++) {
      const px1 = laneLeft + 34 + i * 74;
      const px2 = px1 + 74;
      ctx.moveTo(px1, postY + 4);
      ctx.quadraticCurveTo((px1 + px2) / 2, postY + 11, px2, postY + 4);
    }
    ctx.stroke();
    for (let i = 0; i < 5; i++) {
      const px = laneLeft + 34 + i * 74;
      ctx.fillStyle = '#5c3b1e';
      ctx.fillRect(px - 3, postY - 3, 6, 12);
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(px - 4, postY - 6, 8, 4);
    }

    // Pixel Signpost on left end ("FILA")
    const signX = laneLeft + 14;
    const signY = laneTop + laneH / 2;
    ctx.fillStyle = '#5c3b1e';
    ctx.fillRect(signX - 2, signY - 2, 4, 16);
    ctx.fillStyle = '#fef3c7';
    ctx.strokeStyle = '#5c3b1e';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(signX - 18, signY - 18, 36, 17, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#78350f';
    ctx.font = "800 9px 'Plus Jakarta Sans', sans-serif";
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('FILA', signX, signY - 9.5);
    ctx.restore();
  }

  // 2. Build Grid & Enclosure Theme Labels
  const isBuildMode = activeTool.kind !== 'interact';
  if (isBuildMode) {
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.lineWidth = 1;
    for (let c = minCol; c <= maxCol + 1; c++) {
      ctx.beginPath();
      ctx.moveTo(c * TILE_PX, minRow * TILE_PX);
      ctx.lineTo(c * TILE_PX, (maxRow + 1) * TILE_PX);
      ctx.stroke();
    }
    for (let r = minRow; r <= maxRow + 1; r++) {
      ctx.beginPath();
      ctx.moveTo(minCol * TILE_PX, r * TILE_PX);
      ctx.lineTo((maxCol + 1) * TILE_PX, r * TILE_PX);
      ctx.stroke();
    }
    ctx.restore();
  }

  const isDraggingPet = dragCarry?.kind === 'pet';
  for (const enc of enclosures) {
    if (isBuildMode || isDraggingPet) {
      ctx.save();
      const pulse = isDraggingPet ? 0.22 + Math.sin(timeSec * 6) * 0.08 : 0.12;
      ctx.fillStyle = isDraggingPet ? `rgba(52, 211, 153, ${pulse})` : 'rgba(74, 222, 128, 0.12)';
      for (const cell of enc.tiles) {
        ctx.fillRect(cell.col * TILE_PX, cell.row * TILE_PX, TILE_PX, TILE_PX);
      }
      ctx.restore();

      const cx = (enc.centerCol + 0.5) * TILE_PX;
      const cy = (enc.centerRow + 0.5) * TILE_PX;
      const label = isDraggingPet
        ? `Soltar aquí · ${enc.dominantTheme}`
        : `Recinto · ${enc.dominantTheme} (${enc.area})`;
      ctx.save();
      ctx.font = "700 11px 'Plus Jakarta Sans', sans-serif";
      const tw = ctx.measureText(label).width;
      ctx.fillStyle = isDraggingPet ? 'rgba(6, 95, 70, 0.94)' : 'rgba(15, 23, 42, 0.86)';
      ctx.beginPath();
      ctx.roundRect(cx - tw / 2 - 8, cy - 10, tw + 16, 20, 6);
      ctx.fill();
      if (isDraggingPet) {
        ctx.strokeStyle = '#6ee7b7';
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }
      ctx.fillStyle = '#bbf7d0';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, cx, cy);
      ctx.restore();
    }
  }

  // 3. Depth-sorted Layer
  const queue: DepthItem[] = [];

  for (let r = minRow; r <= maxRow; r++) {
    for (let c = minCol; c <= maxCol; c++) {
      const f = save.fences[tileIndex(c, r)];
      if (!f) continue;
      const connN = r > 0 && save.fences[tileIndex(c, r - 1)] !== null;
      const connS = r < MAP_ROWS - 1 && save.fences[tileIndex(c, r + 1)] !== null;
      const connE = c < MAP_COLS - 1 && save.fences[tileIndex(c + 1, r)] !== null;
      const connW = c > 0 && save.fences[tileIndex(c - 1, r)] !== null;
      const spr = getFenceTileSprite(f, connN, connS, connE, connW);
      const tx = c * TILE_PX;
      const ty = r * TILE_PX;
      queue.push({
        sortY: ty + TILE_PX * 0.85,
        draw: (g) => {
          g.drawImage(spr, tx, ty, TILE_PX, TILE_PX);
        },
      });
    }
  }

  const hasReadyEgg = save.eggs.some((e) => e.ready);
  const readyOrdersCount = save.orderBoard.filter((o) => hasReqStock(save, o.requirements)).length;
  const truckCanFill =
    save.deliveryTruck.status === 'parked' &&
    (save.deliveryTruck.crates.every((c) => c.filled) ||
      save.deliveryTruck.crates.some((c) => !c.filled && hasReqStock(save, [c.requirement])));

  for (const obj of save.objects) {
    const isDaycare = obj.propId === 'daycare_house';
    const isPlayerHouse = obj.propId === 'player_house';
    const isStore = obj.propId === 'general_store';
    const isBattleArena = obj.propId === 'battle_arena';
    const def = PROP_MAP.get(obj.propId);
    const wTiles = isDaycare || isPlayerHouse || isStore || isBattleArena ? 3 : def?.widthTiles || 1;
    const hTiles = isDaycare || isPlayerHouse || isStore ? 3 : isBattleArena ? 2 : def?.heightTiles || 1;
    if (
      obj.col + wTiles < minCol - 1 ||
      obj.col > maxCol + 1 ||
      obj.row + hTiles < minRow - 1 ||
      obj.row > maxRow + 1
    ) {
      continue;
    }

    const spr = getColoredPropSprite(obj.propId, animBucket, obj.colorId);
    const x = obj.col * TILE_PX;
    const y = obj.row * TILE_PX;
    const isPicked = activeTool.kind === 'move' && activeTool.pickedUid === obj.uid;
    const isHovObj = hoveredObjectUid === obj.uid;

    queue.push({
      sortY: (obj.row + hTiles) * TILE_PX - 2,
      draw: (g) => {
        g.save();
        if (isPicked) g.globalAlpha = 0.55;
        if (isBattleArena && save.level < FEATURE_UNLOCK_LEVELS.battle_arena) {
          g.globalAlpha = 0.72;
        }

        const isShaking = save.shakingProp?.propUid === obj.uid;
        const wobbleX = isShaking ? Math.sin(timeSec * 28) * 3.2 : 0;
        const wobbleY = isShaking ? Math.abs(Math.cos(timeSec * 28)) * -2 : 0;

        if (obj.propId.startsWith('tree_')) {
          const dw = TILE_PX * 1.5;
          const dh = TILE_PX * 1.88;
          g.drawImage(
            spr,
            Math.round(x - (dw - TILE_PX) / 2 + wobbleX),
            Math.round(y + TILE_PX - dh + 4 + wobbleY),
            dw,
            dh
          );
        } else {
          g.drawImage(spr, x + wobbleX, y + wobbleY, wTiles * TILE_PX, hTiles * TILE_PX);
        }

        if (isShaking) {
          // Rustling leaves + pulsing "!" alert badge
          for (let lf = 0; lf < 3; lf++) {
            const ang = timeSec * 4.5 + lf * 2.1;
            const lx = x + (wTiles * TILE_PX) / 2 + Math.cos(ang) * 20;
            const ly = y + 6 + Math.sin(ang * 1.4) * 10;
            g.fillStyle = lf % 2 === 0 ? '#4ade80' : '#bbf7d0';
            g.beginPath();
            g.ellipse(lx, ly, 4, 2.2, ang, 0, Math.PI * 2);
            g.fill();
          }
          drawWorldAlertBadge(
            g,
            x + (wTiles * TILE_PX) / 2,
            y - 18,
            '🌿 ¡Se mueve!',
            '#15803d',
            '#fef08a',
            timeSec
          );
        }

        if (obj.propId === 'welcome_dish' && save.welcomeDish?.attractedDex) {
          const dishX = x + (wTiles * TILE_PX) / 2 + 12;
          const dishY = y + hTiles * TILE_PX - 6;
          renderPokemonSprite(
            g,
            save.welcomeDish.attractedDex,
            Boolean(save.welcomeDish.attractedShiny),
            dishX,
            dishY,
            0.78,
            -1,
            1,
            timeSec,
            'IDLE',
            0
          );
        }

        if (isHovObj && (activeTool.kind === 'move' || activeTool.kind === 'remove')) {
          g.strokeStyle = activeTool.kind === 'remove' ? '#f87171' : '#fde047';
          g.lineWidth = 2.5;
          g.strokeRect(x + 1, y + 1, wTiles * TILE_PX - 2, hTiles * TILE_PX - 2);
        }

        const cx = x + (wTiles * TILE_PX) / 2;
        const labelY = y - 8;

        // Crisp building plates & EXACT IN-WORLD READY/ALERT BADGES!
        if (isPlayerHouse || isDaycare || isStore || isBattleArena || def?.category === 'facility') {
          let pillText = isPlayerHouse
            ? 'Mi Casa'
            : isDaycare
            ? 'Guardería'
            : isStore
            ? 'Tienda'
            : isBattleArena
            ? 'Campo Batalla'
            : def?.name || '';
          if (pillText.length > 18) pillText = pillText.split(' ').slice(0, 2).join(' ');
          if (obj.propId === 'ancestral_tree') {
            pillText = `Árbol Nv.${save.ancestralTreeLevel}`;
          }

          g.font = "700 10.5px 'Plus Jakarta Sans', sans-serif";
          const tw = g.measureText(pillText).width;
          g.fillStyle = isHovObj
            ? 'rgba(217, 119, 6, 0.96)'
            : isStore
            ? 'rgba(6, 78, 59, 0.92)'
            : isBattleArena
            ? 'rgba(127, 29, 29, 0.92)'
            : 'rgba(17, 27, 64, 0.88)';
          g.beginPath();
          g.roundRect(cx - tw / 2 - 8, labelY - 9, tw + 16, 18, 6);
          g.fill();
          g.strokeStyle = isHovObj
            ? '#fde047'
            : isStore
            ? '#6ee7b7'
            : isBattleArena
            ? '#fca5a5'
            : 'rgba(147, 197, 253, 0.6)';
          g.lineWidth = 1.4;
          g.stroke();
          g.fillStyle = '#f8fafc';
          g.textAlign = 'center';
          g.textBaseline = 'middle';
          g.fillText(pillText, cx, labelY);

          // Exact actionable floating badge directly above THIS building!
          const mDef = MACHINE_BY_BUILDING_PROP.get(obj.propId);
          if (mDef) {
            const st = save.machines[mDef.id];
            const readyCount = st?.jobs.filter((j) => j.ready).length || 0;
            if (readyCount > 0) {
              drawWorldAlertBadge(g, cx, labelY - 22, `¡Listo ×${readyCount}!`, '#d97706', '#fef08a', timeSec);
            } else if (st?.jobs.some((j) => !j.ready)) {
              const cur = st.jobs.find((j) => !j.ready)!;
              const pct = Math.min(1, cur.elapsedSec / Math.max(1, cur.durationSec));
              g.fillStyle = 'rgba(15, 23, 42, 0.8)';
              g.fillRect(cx - 26, labelY - 19, 52, 5);
              g.fillStyle = '#fbbf24';
              g.fillRect(cx - 26, labelY - 19, Math.round(52 * pct), 5);
            }
          } else if (isBattleArena) {
            if (save.level < FEATURE_UNLOCK_LEVELS.battle_arena) {
              drawWorldAlertBadge(g, cx, labelY - 22, '🔒 Nv.2', '#334155', '#cbd5e1', timeSec);
            } else {
              const todayKey = new Date().toISOString().slice(0, 10);
              const used = save.battleDailyDate === todayKey ? save.battleDailyCount || 0 : 0;
              const rem = Math.max(0, 3 - used);
              if (rem > 0) {
                drawWorldAlertBadge(g, cx, labelY - 22, `⚔ ${rem}/3 hoy`, '#b91c1c', '#fef08a', timeSec);
              }
            }
          } else if (isDaycare && hasReadyEgg) {
            drawWorldAlertBadge(g, cx, labelY - 22, '¡Huevo listo!', '#be185d', '#fde047', timeSec);
          } else if (obj.propId === 'pokeball_gachapon') {
            const todayStr = new Date().toISOString().slice(0, 10);
            if (save.lastDailyBallGachaDate !== todayStr) {
              drawWorldAlertBadge(g, cx, labelY - 22, '🎰 ¡GRATIS HOY!', '#e11d48', '#fef08a', timeSec);
            }
          } else if (obj.propId === 'welcome_dish' && save.welcomeDish?.attractedDex) {
            drawWorldAlertBadge(
              g,
              cx,
              labelY - 22,
              save.welcomeDish.secretComboTitle ? '★ ¡SECRETO!' : '🍽️ ¡Visitante!',
              save.welcomeDish.secretComboTitle ? '#7c3aed' : '#db2777',
              '#fef08a',
              timeSec
            );
          } else if (obj.propId === 'order_board' && readyOrdersCount > 0) {
            drawWorldAlertBadge(g, cx, labelY - 22, `! ${readyOrdersCount} Encargo`, '#dc2626', '#fef08a', timeSec);
          } else if (obj.propId === 'delivery_truck') {
            if (save.deliveryTruck.status === 'parked') {
              const remMin = save.deliveryTruck.departsAtMs
                ? Math.max(1, Math.ceil((save.deliveryTruck.departsAtMs - nowMs) / 60000))
                : 0;
              const badgeTxt = truckCanFill
                ? `¡Cargar!${remMin > 0 ? ` ${remMin}m` : ''}`
                : remMin > 0
                ? `🚚 ${remMin}m`
                : '🚚 Listo';
              drawWorldAlertBadge(
                g,
                cx,
                labelY - 22,
                badgeTxt,
                truckCanFill ? '#15803d' : '#1d4ed8',
                truckCanFill ? '#bbf7d0' : '#fde047',
                timeSec
              );
            }
          } else if (obj.propId === 'pokemon_hotel') {
            const hb = save.hotelBreeding;
            if (hb && nowMs >= hb.endsAtMs) {
              drawWorldAlertBadge(g, cx, labelY - 22, '🥚 ¡Cría lista!', '#db2777', '#fde047', timeSec);
            } else if (hb) {
              const pct = Math.min(1, Math.max(0, (nowMs - hb.startedAtMs) / Math.max(1, hb.endsAtMs - hb.startedAtMs)));
              g.fillStyle = 'rgba(15, 23, 42, 0.8)';
              g.fillRect(cx - 26, labelY - 19, 52, 5);
              g.fillStyle = '#f472b6';
              g.fillRect(cx - 26, labelY - 19, Math.round(52 * pct), 5);
            }
          } else if (obj.propId === 'social_nursery') {
            const sn = save.socialNursery;
            if (sn && nowMs >= sn.endsAtMs) {
              drawWorldAlertBadge(g, cx, labelY - 22, '♥ ¡Amigos!', '#0284c7', '#fef08a', timeSec);
            } else if (sn) {
              const pct = Math.min(1, Math.max(0, (nowMs - sn.startedAtMs) / Math.max(1, sn.endsAtMs - sn.startedAtMs)));
              g.fillStyle = 'rgba(15, 23, 42, 0.8)';
              g.fillRect(cx - 26, labelY - 19, 52, 5);
              g.fillStyle = '#38bdf8';
              g.fillRect(cx - 26, labelY - 19, Math.round(52 * pct), 5);
            }
          } else if (obj.propId === 'mystery_vending') {
            drawWorldAlertBadge(g, cx, labelY - 22, '🎲 Gacha', '#db2777', '#fde047', timeSec);
          } else if (
            (obj.propId === 'hot_spring' ||
              obj.propId === 'play_park' ||
              obj.propId === 'infirmary_spa' ||
              obj.propId === 'photo_cabin') &&
            (save.facilityCooldowns[obj.propId] || 0) <= nowMs
          ) {
            const label =
              obj.propId === 'photo_cabin'
                ? '📷 Foto'
                : obj.propId === 'hot_spring'
                ? '♨ Baño'
                : obj.propId === 'play_park'
                ? '♪ Jugar'
                : '✚ Spa';
            drawWorldAlertBadge(g, cx, labelY - 22, label, '#0284c7', '#bae6fd', timeSec);
          }
        }
        g.restore();
      },
    });
  }

  // Sparkling Ground Collectibles (coins, golden berries, mushrooms, clovers!)
  for (const colItem of save.farmCollectibles || []) {
    if (
      colItem.col < minCol - 1 ||
      colItem.col > maxCol + 1 ||
      colItem.row < minRow - 1 ||
      colItem.row > maxRow + 1
    ) {
      continue;
    }
    queue.push({
      sortY: colItem.y + 18,
      draw: (g) => {
        const bob = Math.sin(timeSec * 4.5 + colItem.col * 1.7) * 3.5;
        const cx = colItem.x;
        const cy = colItem.y + bob;
        g.save();

        // Warm golden halo so players easily spot collectibles even near buildings
        const glow = g.createRadialGradient(cx, cy - 2, 2, cx, cy - 2, 22);
        glow.addColorStop(
          0,
          colItem.kind === 'clover'
            ? 'rgba(74, 222, 128, 0.55)'
            : colItem.kind === 'mushroom'
            ? 'rgba(251, 113, 133, 0.5)'
            : 'rgba(250, 204, 21, 0.6)'
        );
        glow.addColorStop(1, 'rgba(250, 204, 21, 0)');
        g.fillStyle = glow;
        g.beginPath();
        g.arc(cx, cy - 2, 22, 0, Math.PI * 2);
        g.fill();

        // Ground shadow
        g.fillStyle = 'rgba(15, 23, 42, 0.34)';
        g.beginPath();
        g.ellipse(cx, colItem.y + 9, 11, 4.5, 0, 0, Math.PI * 2);
        g.fill();

        if (colItem.kind === 'coin_pile') {
          // Gleaming stack of gold coins
          g.fillStyle = '#b45309';
          g.beginPath();
          g.arc(cx - 5, cy + 2, 7, 0, Math.PI * 2);
          g.arc(cx + 5, cy + 3, 6.5, 0, Math.PI * 2);
          g.arc(cx, cy - 4, 7.5, 0, Math.PI * 2);
          g.fill();
          g.fillStyle = '#fbbf24';
          g.beginPath();
          g.arc(cx - 5, cy + 1, 5.5, 0, Math.PI * 2);
          g.arc(cx + 5, cy + 2, 5, 0, Math.PI * 2);
          g.arc(cx, cy - 5, 6, 0, Math.PI * 2);
          g.fill();
          g.fillStyle = '#fef08a';
          g.fillRect(cx - 2, cy - 8, 4, 6);
        } else if (colItem.kind === 'golden_berry') {
          // Plump golden berry + emerald leaf
          g.fillStyle = '#15803d';
          g.beginPath();
          g.ellipse(cx + 3, cy - 11, 6, 3, -0.4, 0, Math.PI * 2);
          g.fill();
          g.fillStyle = '#d97706';
          g.beginPath();
          g.arc(cx, cy - 1, 9.5, 0, Math.PI * 2);
          g.fill();
          g.fillStyle = '#facc15';
          g.beginPath();
          g.arc(cx - 1, cy - 2, 7.8, 0, Math.PI * 2);
          g.fill();
          g.fillStyle = '#fef9c3';
          g.beginPath();
          g.arc(cx - 3.5, cy - 5, 2.6, 0, Math.PI * 2);
          g.fill();
        } else if (colItem.kind === 'mushroom') {
          // Cute spotted sanctuary mushroom
          g.fillStyle = '#fef3c7';
          g.fillRect(cx - 4, cy - 1, 8, 9);
          g.fillStyle = '#e11d48';
          g.beginPath();
          g.arc(cx, cy - 2, 10, Math.PI, 0);
          g.closePath();
          g.fill();
          g.fillStyle = '#ffffff';
          g.beginPath();
          g.arc(cx - 4, cy - 6, 2.2, 0, Math.PI * 2);
          g.arc(cx + 3.5, cy - 5, 2, 0, Math.PI * 2);
          g.arc(cx, cy - 9, 1.8, 0, Math.PI * 2);
          g.fill();
        } else if (colItem.kind === 'wind_leaf') {
          // Swirled emerald breeze leaf
          g.save();
          g.translate(cx, cy);
          g.rotate(Math.sin(timeSec * 5 + colItem.col) * 0.45);
          g.fillStyle = '#16a34a';
          g.beginPath();
          g.ellipse(0, 0, 10, 5.5, -0.35, 0, Math.PI * 2);
          g.fill();
          g.fillStyle = '#86efac';
          g.beginPath();
          g.ellipse(-2, -1.5, 6, 2.5, -0.35, 0, Math.PI * 2);
          g.fill();
          g.strokeStyle = '#dcfce7';
          g.lineWidth = 1.4;
          g.beginPath();
          g.moveTo(-7, 2);
          g.lineTo(7, -2);
          g.stroke();
          g.restore();
        } else if (colItem.kind === 'rainbow_shard') {
          // Prismatic glowing crystal diamond
          const prism = g.createLinearGradient(cx - 8, cy - 10, cx + 8, cy + 8);
          prism.addColorStop(0, '#f43f5e');
          prism.addColorStop(0.28, '#facc15');
          prism.addColorStop(0.55, '#34d399');
          prism.addColorStop(0.8, '#38bdf8');
          prism.addColorStop(1, '#c084fc');
          g.fillStyle = prism;
          g.beginPath();
          g.moveTo(cx, cy - 12);
          g.lineTo(cx + 8, cy - 1);
          g.lineTo(cx, cy + 10);
          g.lineTo(cx - 8, cy - 1);
          g.closePath();
          g.fill();
          g.strokeStyle = '#ffffff';
          g.lineWidth = 1.5;
          g.stroke();
        } else {
          // Vibrant 4-leaf lucky clover
          g.fillStyle = '#15803d';
          g.fillRect(cx - 1.5, cy + 1, 3, 8);
          g.fillStyle = '#22c55e';
          const offs = [
            [-5, -5],
            [5, -5],
            [-5, 2],
            [5, 2],
          ];
          for (const [ox, oy] of offs) {
            g.beginPath();
            g.arc(cx + ox, cy + oy, 5, 0, Math.PI * 2);
            g.fill();
          }
          g.fillStyle = '#bbf7d0';
          g.beginPath();
          g.arc(cx, cy - 1.5, 2.4, 0, Math.PI * 2);
          g.fill();
        }

        // Crisp twinkling sparkle cross
        const spSz = 3.5 + Math.sin(timeSec * 8 + colItem.row) * 1.5;
        g.fillStyle = '#ffffff';
        g.fillRect(cx + 8 - spSz / 2, cy - 12 - 1, spSz, 2);
        g.fillRect(cx + 8 - 1, cy - 12 - spSz / 2, 2, spSz);
        g.restore();
      },
    });
  }

  // Pokémon Defecations on Farm (tap to clean for +3 EXP; >5 causes sickness!)
  const totalPoopCount = (save.poops || []).length;
  for (const poop of save.poops || []) {
    if (poop.location !== 'farm') continue;
    const pSpr = getPoopSprite(animBucket);
    queue.push({
      sortY: poop.y + 8,
      draw: (g) => {
        g.save();
        g.fillStyle = 'rgba(20, 12, 6, 0.3)';
        g.beginPath();
        g.ellipse(poop.x, poop.y + 6, 11, 5, 0, 0, Math.PI * 2);
        g.fill();
        g.imageSmoothingEnabled = false;
        g.drawImage(pSpr, poop.x - 14, poop.y - 16, 28, 28);
        if (totalPoopCount > 5) {
          drawWorldAlertBadge(g, poop.x, poop.y - 24, '🧹 ¡Limpiar!', '#b91c1c', '#fef08a', timeSec);
        }
        g.restore();
      },
    });
  }

  // Weekly Rare Legendary hovering majestically near the Ancestral Tree (Nv.20+ & Tree placed)
  const hasAncestralTree = save.objects.some((o) => o.propId === 'ancestral_tree');
  if (
    !save.weeklyLegendary.claimed &&
    save.level >= FEATURE_UNLOCK_LEVELS.legendary &&
    hasAncestralTree
  ) {
    const treeObj = save.objects.find((o) => o.propId === 'ancestral_tree');
    const lx = (treeObj ? treeObj.col + 1.5 : ANCESTRAL_TREE_COORDS.col + 1.5) * TILE_PX;
    const ly = (treeObj ? treeObj.row - 0.3 : ANCESTRAL_TREE_COORDS.row - 0.3) * TILE_PX;
    const hoverY = Math.sin(timeSec * 2.8) * 6;
    const canClaim =
      save.coins >= save.weeklyLegendary.coinCost && hasReqStock(save, save.weeklyLegendary.requirements);

    queue.push({
      sortY: ly + 40,
      draw: (g) => {
        g.save();
        const grad = g.createRadialGradient(lx, ly + hoverY - 12, 4, lx, ly + hoverY - 12, 34);
        grad.addColorStop(0, 'rgba(250, 204, 21, 0.55)');
        grad.addColorStop(1, 'rgba(250, 204, 21, 0)');
        g.fillStyle = grad;
        g.beginPath();
        g.arc(lx, ly + hoverY - 12, 34, 0, Math.PI * 2);
        g.fill();

        renderPokemonSprite(g, save.weeklyLegendary.dex, false, lx, ly + hoverY, 1.0, 0, 1, timeSec, 'IDLE', 0);
        drawShinySparkles(g, lx, ly + hoverY, timeSec);
        drawWorldAlertBadge(
          g,
          lx,
          ly + hoverY - 48,
          canClaim ? `★ ¡Reclamar ${save.weeklyLegendary.name}!` : `★ Evento: ${save.weeklyLegendary.name}`,
          canClaim ? '#d97706' : '#7c3aed',
          '#fef08a',
          timeSec
        );
        g.restore();
      },
    });
  }

  // Level-Unlocked Helper Pokémon walking in the central plaza!
  for (const h of helpers) {
    queue.push({
      sortY: h.y,
      draw: (g) => {
        const isMoving = Math.hypot(h.targetX - h.x, h.targetY - h.y) > 4;
        g.fillStyle = 'rgba(10, 18, 14, 0.28)';
        g.beginPath();
        g.ellipse(h.x, h.y + 3, 14, 6, 0, 0, Math.PI * 2);
        g.fill();

        renderPokemonSprite(g, h.dex, false, h.x, h.y, 0.82, h.dirX, 1, timeSec, isMoving ? 'MOVE' : 'IDLE', 0);

        if (h.speech && h.speechTimer > 0) {
          drawComicSpeechBubble(g, h.x, h.y - 42, h.speech, 'reward');
        }

        g.save();
        g.font = "700 10px 'Plus Jakarta Sans', sans-serif";
        const tag = `★ ${h.name} · Ayudante`;
        const tw = g.measureText(tag).width;
        g.fillStyle = 'rgba(120, 53, 15, 0.9)';
        g.beginPath();
        g.roundRect(h.x - tw / 2 - 6, h.y + 8, tw + 12, 15, 4);
        g.fill();
        g.strokeStyle = '#fde047';
        g.lineWidth = 1;
        g.stroke();
        g.fillStyle = '#fef08a';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText(tag, h.x, h.y + 15.5);
        g.restore();
      },
    });
  }

  // Wild Harvestable Resource Nodes (Cotton, Copper, Wild Hive, Clay, Silk Tree, Frost Crystal)
  for (const node of save.resourceNodes || []) {
    const nx = (node.col + 0.5) * TILE_PX;
    const ny = (node.row + 0.5) * TILE_PX;
    if (
      nx < minCol * TILE_PX - 64 ||
      nx > (maxCol + 1) * TILE_PX + 64 ||
      ny < minRow * TILE_PX - 64 ||
      ny > (maxRow + 1) * TILE_PX + 64
    ) {
      continue;
    }
    const ready = nowMs >= node.cooldownUntilMs;
    const animFrame = Math.floor(timeSec * 2 + node.col) % 2;
    queue.push({
      sortY: ny + 8,
      draw: (g) => {
        const spr = getResourceNodeSprite(node.kind, ready, animFrame);
        g.save();
        g.imageSmoothingEnabled = false;
        g.fillStyle = 'rgba(10, 18, 14, 0.28)';
        g.beginPath();
        g.ellipse(nx, ny + 12, 16, 6, 0, 0, Math.PI * 2);
        g.fill();
        const bob = ready ? Math.sin(timeSec * 3.4 + node.col) * 1.6 : 0;
        g.drawImage(spr, Math.round(nx - 22), Math.round(ny - 26 - bob), 44, 44);
        if (ready) {
          drawWorldAlertBadge(g, nx, ny - 32 - bob, '✦ Recoger', '#047857', '#fef08a', timeSec);
        } else {
          const remSec = Math.max(1, Math.ceil((node.cooldownUntilMs - nowMs) / 1000));
          const txt = `${Math.floor(remSec / 60)}:${String(remSec % 60).padStart(2, '0')}`;
          g.font = "700 9.5px 'Plus Jakarta Sans', sans-serif";
          const tw = g.measureText(txt).width;
          g.fillStyle = 'rgba(15, 23, 42, 0.78)';
          g.beginPath();
          g.roundRect(nx - tw / 2 - 5, ny - 30, tw + 10, 14, 4);
          g.fill();
          g.fillStyle = '#cbd5e1';
          g.textAlign = 'center';
          g.textBaseline = 'middle';
          g.fillText(txt, nx, ny - 23);
        }
        g.restore();
      },
    });
  }

  // Visiting Trainers & Stray Refuge Pokémon (lined up neatly in the Visitor Queue!)
  for (const v of save.visitors) {
    const canFulfill = hasReqStock(save, [v.requirement]);
    const remMin = Math.max(1, Math.ceil((v.expiresAtMs - nowMs) / 60000));
    queue.push({
      sortY: v.y,
      draw: (g) => {
        g.fillStyle = 'rgba(10, 18, 14, 0.32)';
        g.beginPath();
        g.ellipse(v.x, v.y + 3, 16, 6.5, 0, 0, Math.PI * 2);
        g.fill();

        if (v.kind === 'trainer') {
          // Cute pixel-art visiting Trainer standing next to buddy!
          g.fillStyle = '#1e3a8a';
          g.fillRect(v.x - 16, v.y - 24, 12, 16);
          g.fillStyle = '#fde68a';
          g.fillRect(v.x - 15, v.y - 34, 10, 10);
          g.fillStyle = '#ef4444';
          g.fillRect(v.x - 16, v.y - 38, 12, 5);
        }

        renderPokemonSprite(
          g,
          v.dex,
          v.isShiny,
          v.kind === 'trainer' ? v.x + 8 : v.x,
          v.y,
          0.84,
          0,
          1,
          timeSec,
          'IDLE',
          0
        );
        if (v.isShiny) drawShinySparkles(g, v.x, v.y, timeSec);

        const bobY = v.y - 46 + Math.sin(timeSec * 4 + v.x) * 2;
        drawComicSpeechBubble(g, v.x, bobY, v.speech, canFulfill ? 'reward' : 'normal');

        if (canFulfill) {
          drawWorldAlertBadge(
            g,
            v.x,
            bobY - 28,
            v.kind === 'stray_pokemon' ? '♥ ¡Acoger!' : '! Entregar',
            v.kind === 'stray_pokemon' ? '#db2777' : '#16a34a',
            '#fef08a',
            timeSec
          );
        }

        g.save();
        g.font = "700 10px 'Plus Jakarta Sans', sans-serif";
        const lbl =
          v.kind === 'stray_pokemon'
            ? `🏠 ${v.name} · ${remMin}m`
            : v.kind === 'visiting_pokemon'
            ? `🐾 ${v.name} · ${remMin}m`
            : `🎒 ${v.name} · ${remMin}m`;
        const tw = g.measureText(lbl).width;
        g.fillStyle =
          remMin <= 10
            ? 'rgba(153, 27, 27, 0.92)'
            : v.kind === 'stray_pokemon'
            ? 'rgba(131, 24, 67, 0.9)'
            : v.kind === 'visiting_pokemon'
            ? 'rgba(6, 78, 59, 0.9)'
            : 'rgba(23, 37, 84, 0.9)';
        g.beginPath();
        g.roundRect(v.x - tw / 2 - 6, v.y + 9, tw + 12, 15, 4);
        g.fill();
        g.fillStyle = remMin <= 10 ? '#fef08a' : '#ffffff';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText(lbl, v.x, v.y + 16.5);
        g.restore();
      },
    });
  }

  // Living World Entity 1: Crisp Pixel-Art Hot-Air Balloon Merchant!
  if (save.travelingMerchant) {
    const m = save.travelingMerchant;
    queue.push({
      sortY: m.y + 40,
      draw: (g) => {
        const hover = Math.sin(timeSec * 2.2) * 6;
        const bx = m.x;
        const by = m.y - 36 + hover;
        const animFrame = Math.floor(timeSec * 3) % 2;
        const balloonSpr = getBalloonMerchantSprite(m.balloonColor || '#ec4899', animFrame);
        g.save();
        // Ground shadow shrinks subtly as balloon floats higher
        g.fillStyle = 'rgba(15, 23, 42, 0.28)';
        g.beginPath();
        g.ellipse(bx, m.y + 14, Math.max(16, 26 - hover * 0.45), 9, 0, 0, Math.PI * 2);
        g.fill();

        // Crisp 2x pixel-art hot-air balloon (40x52 -> 80x104 px)
        g.imageSmoothingEnabled = false;
        g.drawImage(balloonSpr, Math.round(bx - 40), Math.round(by - 62), 80, 104);

        const remSec = Math.max(0, Math.ceil((m.expiresAtMs - nowMs) / 1000));
        const remLabel = `${Math.floor(remSec / 60)}:${String(remSec % 60).padStart(2, '0')}`;
        drawWorldAlertBadge(
          g,
          bx,
          by - 72,
          `🎈 ${m.merchantName} · ${remLabel}`,
          '#7e22ce',
          '#fef08a',
          timeSec
        );
        g.restore();
      },
    });
  }

  // Living World Entity 2: Mischievous Pest!
  if (save.mischievousPest) {
    const pest = save.mischievousPest;
    queue.push({
      sortY: pest.y,
      draw: (g) => {
        const hop = -Math.abs(Math.sin(timeSec * 8)) * 9;
        g.fillStyle = 'rgba(15, 23, 42, 0.34)';
        g.beginPath();
        g.ellipse(pest.x, pest.y + 4, 15, 6, 0, 0, Math.PI * 2);
        g.fill();
        renderPokemonSprite(g, pest.dex, false, pest.x, pest.y + hop, 0.86, Math.sin(timeSec * 3), 1, timeSec, 'MOVE', 0);
        const rem = Math.max(1, Math.ceil((pest.expiresAtMs - nowMs) / 1000));
        drawWorldAlertBadge(g, pest.x, pest.y - 46 + hop, `🐾 ¡Travieso! ${rem}s`, '#ea580c', '#ffffff', timeSec);
      },
    });
  }

  // Living World Entity 3: Valley Migration Herd & Glowing Dual-Action Leader!
  if (save.migrationEvent) {
    const mig = save.migrationEvent;
    for (const member of mig.members) {
      if (member.resolved) continue;
      queue.push({
        sortY: member.y,
        draw: (g) => {
          const hop = -Math.abs(Math.sin(member.hopPhase)) * (member.isLeader ? 7 : 5);
          if (member.isLeader) {
            // Radiant golden halo under the Rare Leader!
            const halo = g.createRadialGradient(member.x, member.y - 10, 4, member.x, member.y - 10, 34);
            halo.addColorStop(0, 'rgba(250, 204, 21, 0.65)');
            halo.addColorStop(1, 'rgba(250, 204, 21, 0)');
            g.fillStyle = halo;
            g.beginPath();
            g.arc(member.x, member.y - 10, 34, 0, Math.PI * 2);
            g.fill();
          }
          g.fillStyle = 'rgba(15, 23, 42, 0.35)';
          g.beginPath();
          g.ellipse(member.x, member.y + 4, member.isLeader ? 19 : 14, 6.5, 0, 0, Math.PI * 2);
          g.fill();
          renderPokemonSprite(
            g,
            member.dex,
            member.isShiny,
            member.x,
            member.y + hop,
            member.isLeader ? 1.04 : 0.82,
            member.dirX,
            1,
            timeSec,
            'MOVE',
            0
          );
          if (member.isShiny || member.isLeader) drawShinySparkles(g, member.x, member.y + hop, timeSec);
          if (member.isLeader) {
            const doneCount = (member.action1Done ? 1 : 0) + (member.action2Done ? 1 : 0);
            drawWorldAlertBadge(
              g,
              member.x,
              member.y - 54 + hop,
              `★ LÍDER RARO (${doneCount}/2)`,
              '#b45309',
              '#fef08a',
              timeSec
            );
          } else {
            drawWorldAlertBadge(g, member.x, member.y - 44 + hop, `🌿 Manada`, '#0f766e', '#ccfbf1', timeSec);
          }
        },
      });
    }
  }

  // Living World Entity 4: 3-Step Rescue Chain Pokémon!
  if (save.rescueChain) {
    const rc = save.rescueChain;
    queue.push({
      sortY: rc.y,
      draw: (g) => {
        const pulse = Math.sin(timeSec * 4) * 3;
        const aura = g.createRadialGradient(rc.x, rc.y - 8, 4, rc.x, rc.y - 8, 28);
        aura.addColorStop(0, 'rgba(244, 114, 182, 0.45)');
        aura.addColorStop(1, 'rgba(244, 114, 182, 0)');
        g.fillStyle = aura;
        g.beginPath();
        g.arc(rc.x, rc.y - 8, 28, 0, Math.PI * 2);
        g.fill();
        renderPokemonSprite(g, rc.dex, rc.isShiny, rc.x, rc.y + pulse * 0.4, 0.88, 1, 1, timeSec * 0.6, 'IDLE', 0);
        drawWorldAlertBadge(
          g,
          rc.x,
          rc.y - 48,
          `💚 Rescate ${rc.step}/3`,
          '#be185d',
          '#fce7f3',
          timeSec
        );
      },
    });
  }

  // Owned Fenced Pokémon (skip Pokémon currently on expedition, in Hotel/Nursery, or being lifted!)
  const nurserySet = new Set(save.socialNursery?.petUids || []);
  const hotelSet = new Set(
    save.hotelBreeding ? [save.hotelBreeding.parentAUid, save.hotelBreeding.parentBUid] : []
  );
  const houseMascotUid = save.house?.mascotPetUid || null;
  for (const pet of save.pokemon) {
    if (pet.uid === houseMascotUid) continue;
    if (pet.expedition || nurserySet.has(pet.uid) || hotelSet.has(pet.uid)) continue;
    if (dragCarry?.kind === 'pet' && dragCarry.uid === pet.uid) continue;
    const isSel = pet.uid === selectedPetUid;
    const isHov = pet.uid === hoveredPetUid;
    queue.push({
      sortY: pet.y,
      draw: (g) => {
        const isMoving = Math.hypot(pet.targetX - pet.x, pet.targetY - pet.y) > 5 && pet.behavior !== 'durmiendo';
        const hop = pet.behavior === 'jugando' ? -Math.abs(Math.sin(timeSec * 9 + pet.hopPhase)) * 10 : 0;

        g.fillStyle = 'rgba(10, 18, 14, 0.34)';
        g.beginPath();
        g.ellipse(pet.x, pet.y + 3, 15, 6.5, 0, 0, Math.PI * 2);
        g.fill();

        if (isSel || isHov) {
          g.save();
          g.strokeStyle = isSel ? '#fde047' : 'rgba(255,255,255,0.85)';
          g.lineWidth = isSel ? 2.5 : 1.5;
          g.beginPath();
          g.ellipse(pet.x, pet.y + 3, 21, 9.5, 0, 0, Math.PI * 2);
          g.stroke();
          g.restore();
        }

        renderPokemonSprite(
          g,
          pet.dex,
          pet.isShiny,
          pet.x,
          pet.y + hop,
          0.84,
          pet.dirX,
          pet.dirY,
          pet.behavior === 'durmiendo' ? timeSec * 0.3 : timeSec,
          isMoving ? 'MOVE' : 'IDLE',
          0
        );

        if (pet.isShiny) drawShinySparkles(g, pet.x, pet.y + hop, timeSec);

        // Equipped accessory ribbon/charm badge!
        if (pet.equippedAccessoryId) {
          const acc = ACCESSORY_MAP.get(pet.equippedAccessoryId);
          if (acc) {
            g.fillStyle = acc.badgeColor;
            g.beginPath();
            g.arc(pet.x + 14, pet.y + hop - 24, 5, 0, Math.PI * 2);
            g.fill();
            g.strokeStyle = '#ffffff';
            g.lineWidth = 1.4;
            g.stroke();
          }
        }

        // Equipped boutique clothing crisp pixel-art icon badge!
        if (pet.equippedClothingId) {
          const clothSpr = getClothingSprite(pet.equippedClothingId);
          if (clothSpr) {
            g.save();
            g.fillStyle = 'rgba(15, 23, 42, 0.85)';
            g.beginPath();
            g.roundRect(pet.x - 27, pet.y + hop - 34, 20, 20, 5);
            g.fill();
            g.strokeStyle = '#fde047';
            g.lineWidth = 1.3;
            g.stroke();
            g.imageSmoothingEnabled = false;
            g.drawImage(clothSpr, pet.x - 25, pet.y + hop - 32, 16, 16);
            g.restore();
          }
        }

        if (pet.hygiene < 35) {
          g.fillStyle = '#78350f';
          g.fillRect(pet.x - 10, pet.y - 12, 3, 3);
          g.fillRect(pet.x + 8, pet.y - 18, 3, 3);
        }

        // Comic Speech Bubble + ready drop badge!
        const bobY = pet.y - 46 + Math.sin(timeSec * 3.8 + pet.hopPhase) * 2.2;
        if (pet.health === 'debilitado' || pet.vitality < 40) {
          drawComicSpeechBubble(g, pet.x, bobY, '¡Me debilito! ¡Ayuda!', 'urgent');
        } else if (pet.health !== 'sano') {
          drawComicSpeechBubble(g, pet.x, bobY, `¡Estoy ${pet.health}! ✚`, 'urgent');
        } else if (pet.compatibilityScore < 42) {
          drawComicSpeechBubble(g, pet.x, bobY, '¡Mal entorno / convivencia!', 'urgent');
        } else if (pet.dropReadyQty > 0) {
          const mat = MATERIAL_MAP.get(pet.dropMaterialId);
          drawComicSpeechBubble(g, pet.x, bobY, `★ ${pet.dropReadyQty}× ${mat?.name || 'Recurso'}`, 'reward');
        } else if (pet.speechText && pet.speechTimer > 0) {
          drawComicSpeechBubble(g, pet.x, bobY, pet.speechText, 'normal');
        } else if (pet.activeRequest) {
          drawComicSpeechBubble(g, pet.x, bobY, pet.activeRequest.text, 'normal');
        } else if (pet.hunger < 25) {
          drawComicSpeechBubble(g, pet.x, bobY, '¡Tengo mucha hambre!', 'urgent');
        } else if (pet.hygiene < 28) {
          drawComicSpeechBubble(g, pet.x, bobY, '¡Necesito un baño!', 'normal');
        } else if (pet.behavior === 'durmiendo') {
          drawComicSpeechBubble(g, pet.x, bobY, 'Zzz...', 'normal');
        }

        // Pet Nameplate
        g.save();
        g.font = "600 11px 'Plus Jakarta Sans', sans-serif";
        const label = `${pet.isShiny ? '★ ' : ''}${pet.nickname}`;
        const tw = g.measureText(label).width;
        g.fillStyle = isSel ? 'rgba(20, 32, 64, 0.95)' : 'rgba(14, 20, 36, 0.78)';
        g.beginPath();
        g.roundRect(pet.x - tw / 2 - 6, pet.y + 9, tw + 12, 16, 4);
        g.fill();
        if (isSel || pet.isShiny) {
          g.strokeStyle = '#fde047';
          g.lineWidth = 1.2;
          g.stroke();
        }
        g.fillStyle = pet.isShiny ? '#fef08a' : isSel ? '#ffffff' : '#f4f6f1';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText(label, pet.x, pet.y + 17);
        g.restore();
      },
    });
  }

  queue.sort((a, b) => a.sortY - b.sortY);
  for (const item of queue) item.draw(ctx);

  // 4. Locked Sectors Overlay
  for (const sec of save.sectors) {
    if (sec.unlocked) continue;
    const sx = sec.gridX * SECTOR_COLS * TILE_PX;
    const sy = sec.gridY * SECTOR_ROWS * TILE_PX;
    const sw = SECTOR_COLS * TILE_PX;
    const sh = SECTOR_ROWS * TILE_PX;

    ctx.save();
    ctx.fillStyle = 'rgba(13, 21, 34, 0.56)';
    ctx.fillRect(sx, sy, sw, sh);

    ctx.strokeStyle = 'rgba(250, 204, 21, 0.45)';
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 6]);
    ctx.strokeRect(sx + 3, sy + 3, sw - 6, sh - 6);
    ctx.setLineDash([]);

    const cx = sx + sw / 2;
    const cy = sy + sh / 2;
    const canLevel = save.level >= sec.requiredLevel;
    const canCoin = save.coins >= sec.unlockCost;
    const ready = canLevel || canCoin;

    ctx.fillStyle = 'rgba(17, 27, 64, 0.94)';
    ctx.beginPath();
    ctx.roundRect(cx - 132, cy - 46, 264, 92, 14);
    ctx.fill();
    ctx.strokeStyle = ready ? '#ffd026' : '#3b5299';
    ctx.lineWidth = ready ? 3 : 2;
    ctx.stroke();

    ctx.fillStyle = '#93c5fd';
    ctx.font = "700 10px 'Plus Jakarta Sans', sans-serif";
    ctx.textAlign = 'center';
    ctx.fillText(`BIOMA · ${sec.biomeLabel.toUpperCase()}`, cx, cy - 28);

    ctx.fillStyle = '#ffffff';
    ctx.font = "700 16px 'Pixelify Sans', sans-serif";
    ctx.fillText(sec.name, cx, cy - 9);

    ctx.fillStyle = ready ? '#ffd026' : '#94b0e6';
    ctx.font = "700 12px 'JetBrains Mono', monospace";
    ctx.fillText(
      canLevel
        ? `Desbloquear GRATIS (Nv.${sec.requiredLevel})`
        : `Nv.${sec.requiredLevel} o ${sec.unlockCost} monedas`,
      cx,
      cy + 13
    );

    ctx.fillStyle = '#cbd5e1';
    ctx.font = "600 10px 'Plus Jakarta Sans', sans-serif";
    ctx.fillText('Toca para expandir tu santuario', cx, cy + 31);
    ctx.restore();
  }

  // 5b. Active Long-Press Drag-and-Drop Overlay (Lifted Pokémon, Building, Prop or Fence!)
  if (dragCarry) {
    ctx.save();
    if (dragCarry.kind === 'pet') {
      const pet = save.pokemon.find((p) => p.uid === dragCarry.uid);
      if (pet) {
        const liftBob = Math.sin(timeSec * 10) * 3;
        // Ground target ring
        ctx.fillStyle = dragCarry.validDrop
          ? 'rgba(52, 211, 153, 0.34)'
          : 'rgba(248, 113, 113, 0.34)';
        ctx.beginPath();
        ctx.ellipse(dragCarry.worldX, dragCarry.worldY + 4, 22, 10, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = dragCarry.validDrop ? '#4ade80' : '#f87171';
        ctx.lineWidth = 2.5;
        ctx.stroke();

        // Lifted Pokémon sprite floating above cursor!
        renderPokemonSprite(
          ctx,
          pet.dex,
          pet.isShiny,
          dragCarry.worldX,
          dragCarry.worldY - 18 + liftBob,
          0.95,
          0,
          1,
          timeSec,
          'IDLE',
          0
        );
        drawWorldAlertBadge(
          ctx,
          dragCarry.worldX,
          dragCarry.worldY - 62 + liftBob,
          dragCarry.validDrop ? '✓ Soltar en recinto' : '✕ Requiere recinto vallado',
          dragCarry.validDrop ? '#059669' : '#dc2626',
          '#ffffff',
          timeSec
        );
      }
    } else if (dragCarry.kind === 'object') {
      const draggedObj = save.objects.find((o) => o.uid === dragCarry.uid);
      const isCore3x3 =
        dragCarry.propId === 'daycare_house' ||
        dragCarry.propId === 'player_house' ||
        dragCarry.propId === 'general_store';
      const isCore3x2 = dragCarry.propId === 'battle_arena';
      const def = PROP_MAP.get(dragCarry.propId);
      const wT = isCore3x3 || isCore3x2 ? 3 : def?.widthTiles || 1;
      const hT = isCore3x3 ? 3 : isCore3x2 ? 2 : def?.heightTiles || 1;
      const tx = dragCarry.col * TILE_PX;
      const ty = dragCarry.row * TILE_PX;
      const spr = getColoredPropSprite(dragCarry.propId, 0, draggedObj?.colorId);
      ctx.globalAlpha = 0.82;
      if (dragCarry.propId.startsWith('tree_')) {
        const dw = TILE_PX * 1.5;
        const dh = TILE_PX * 1.88;
        ctx.drawImage(spr, tx - (dw - TILE_PX) / 2, ty + TILE_PX - dh - 4, dw, dh);
      } else {
        ctx.drawImage(spr, tx, ty - 6, wT * TILE_PX, hT * TILE_PX);
      }
      ctx.globalAlpha = 1;
      ctx.strokeStyle = dragCarry.validDrop ? '#4ade80' : '#f87171';
      ctx.lineWidth = 3;
      ctx.strokeRect(tx + 1, ty + 1, wT * TILE_PX - 2, hT * TILE_PX - 2);
      drawWorldAlertBadge(
        ctx,
        tx + (wT * TILE_PX) / 2,
        ty - 16,
        dragCarry.validDrop ? '✓ Soltar aquí' : '✕ Espacio bloqueado',
        dragCarry.validDrop ? '#059669' : '#dc2626',
        '#ffffff',
        timeSec
      );
    } else if (dragCarry.kind === 'fence') {
      const tx = dragCarry.col * TILE_PX;
      const ty = dragCarry.row * TILE_PX;
      const spr = getFenceTileSprite(dragCarry.fenceId, false, false, true, true);
      ctx.globalAlpha = 0.85;
      ctx.drawImage(spr, tx, ty - 5, TILE_PX, TILE_PX);
      ctx.globalAlpha = 1;
      ctx.strokeStyle = dragCarry.validDrop ? '#4ade80' : '#f87171';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(tx + 1, ty + 1, TILE_PX - 2, TILE_PX - 2);
    }
    ctx.restore();
  }

  // 5. Build / Move / Remove Hover Ghost Cursor
  if (!dragCarry && hoveredTile && activeTool.kind !== 'interact') {
    const { col, row } = hoveredTile;
    const unlocked = isTileUnlocked(save, col, row);
    const tx = col * TILE_PX;
    const ty = row * TILE_PX;

    ctx.save();
    if (activeTool.kind === 'prop' || (activeTool.kind === 'move' && activeTool.pickedUid)) {
      const pickedObj =
        activeTool.kind === 'move' && activeTool.pickedUid
          ? save.objects.find((o) => o.uid === activeTool.pickedUid)
          : undefined;
      const pid = activeTool.kind === 'prop' ? activeTool.propId : pickedObj?.propId || 'barrel';
      const cid = activeTool.kind === 'prop' ? activeTool.colorId : pickedObj?.colorId;
      const isCore3x3 = pid === 'daycare_house' || pid === 'player_house' || pid === 'general_store';
      const isCore3x2 = pid === 'battle_arena';
      const def = PROP_MAP.get(pid);
      const wT = isCore3x3 || isCore3x2 ? 3 : def?.widthTiles || 1;
      const hT = isCore3x3 ? 3 : isCore3x2 ? 2 : def?.heightTiles || 1;
      ctx.globalAlpha = 0.68;
      const spr = getColoredPropSprite(pid, 0, cid);
      if (pid.startsWith('tree_')) {
        const dw = TILE_PX * 1.5;
        const dh = TILE_PX * 1.88;
        ctx.drawImage(spr, tx - (dw - TILE_PX) / 2, ty + TILE_PX - dh + 4, dw, dh);
      } else {
        ctx.drawImage(spr, tx, ty, wT * TILE_PX, hT * TILE_PX);
      }
      ctx.globalAlpha = 1;
      ctx.strokeStyle = unlocked ? '#4ade80' : '#f87171';
      ctx.lineWidth = 2;
      ctx.strokeRect(tx + 1, ty + 1, wT * TILE_PX - 2, hT * TILE_PX - 2);
    } else {
      ctx.fillStyle =
        activeTool.kind === 'remove'
          ? 'rgba(239, 68, 68, 0.25)'
          : unlocked
          ? 'rgba(74, 222, 128, 0.24)'
          : 'rgba(239, 68, 68, 0.25)';
      ctx.fillRect(tx, ty, TILE_PX, TILE_PX);
      ctx.strokeStyle =
        activeTool.kind === 'remove' ? '#f87171' : unlocked ? '#4ade80' : '#f87171';
      ctx.lineWidth = 2;
      ctx.strokeRect(tx + 1, ty + 1, TILE_PX - 2, TILE_PX - 2);
    }
    ctx.restore();
  }

  // 6. Particles
  for (const p of particles) {
    const a = Math.max(0, Math.min(1, p.life / p.maxLife));
    ctx.save();
    ctx.globalAlpha = a;
    ctx.font = `700 ${p.size}px 'Plus Jakarta Sans', sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#0f172a';
    ctx.fillText(p.text || '★', p.x + 1, p.y + 1);
    ctx.fillStyle = p.color;
    ctx.fillText(p.text || '★', p.x, p.y);
    ctx.restore();
  }

  // 6b. Floating Visible +EXP & +Coins Popups right over the map!
  for (const fr of floatingRewards) {
    if (fr.worldX === undefined || fr.worldY === undefined) continue;
    const progress = fr.ageSec / 2.4;
    const alpha = progress < 0.7 ? 1 : Math.max(0, (1 - progress) / 0.3);
    const ry = fr.worldY - 26 - progress * 44;
    const parts: string[] = [];
    if (fr.xp > 0) parts.push(`+${fr.xp} EXP`);
    if (fr.coins > 0) parts.push(`+${fr.coins} 🪙`);
    if (parts.length === 0 && fr.label) parts.push(fr.label);
    const txt = parts.join('  ');

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = "800 13px 'Plus Jakarta Sans', sans-serif";
    const tw = ctx.measureText(txt).width;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
    ctx.beginPath();
    ctx.roundRect(fr.worldX - tw / 2 - 9, ry - 11, tw + 18, 22, 10);
    ctx.fill();
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.fillStyle = '#fef08a';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(txt, fr.worldX, ry);
    ctx.restore();
  }

  // 7. Day/Night Lighting
  const phase = getTimePhase(save.gameHours);
  if (phase === 'amanecer') {
    ctx.fillStyle = 'rgba(251, 146, 60, 0.08)';
    ctx.fillRect(0, 0, WORLD_PX_W, WORLD_PX_H);
  } else if (phase === 'atardecer') {
    ctx.fillStyle = 'rgba(217, 119, 6, 0.14)';
    ctx.fillRect(0, 0, WORLD_PX_W, WORLD_PX_H);
  } else if (phase === 'noche') {
    ctx.fillStyle = 'rgba(12, 20, 42, 0.34)';
    ctx.fillRect(0, 0, WORLD_PX_W, WORLD_PX_H);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const obj of save.objects) {
      if (
        obj.propId !== 'lamp_post' &&
        obj.propId !== 'lantern_sakura' &&
        obj.propId !== 'lantern_stone' &&
        obj.propId !== 'campfire' &&
        obj.propId !== 'volcanic_vent'
      ) {
        continue;
      }
      const lx = (obj.col + 0.5) * TILE_PX;
      const ly = (obj.row + 0.5) * TILE_PX;
      const grad = ctx.createRadialGradient(lx, ly, 6, lx, ly, 120);
      grad.addColorStop(0, obj.propId === 'lantern_sakura' ? 'rgba(255, 180, 215, 0.36)' : 'rgba(255, 200, 90, 0.34)');
      grad.addColorStop(1, 'rgba(255, 160, 40, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(lx, ly, 120, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 8. Dynamic Real-Effect Weather Overlays (Rain, Wind, Rainbow!)
  const wViewLeft = camX - viewW / (2 * zoom) - 40;
  const wViewTop = camY - viewH / (2 * zoom) - 40;
  const wViewW = viewW / zoom + 80;
  const wViewH = viewH / zoom + 80;

  if (save.weather === 'lluvia' || save.weather === 'tormenta') {
    ctx.save();
    // Cool rainy atmospheric wash
    ctx.fillStyle = 'rgba(30, 58, 138, 0.14)';
    ctx.fillRect(wViewLeft, wViewTop, wViewW, wViewH);

    // Crisp diagonal rain streaks
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.52)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    const dropCount = 95;
    for (let i = 0; i < dropCount; i++) {
      const seed = i * 97.31;
      const rx = wViewLeft + (((seed * 13.7 + timeSec * 190) % wViewW) + wViewW) % wViewW;
      const ry = wViewTop + (((seed * 29.3 + timeSec * 520) % wViewH) + wViewH) % wViewH;
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 7, ry + 18);
    }
    ctx.stroke();

    // Expanding raindrop puddle ripples across the meadow
    ctx.strokeStyle = 'rgba(224, 242, 254, 0.35)';
    ctx.lineWidth = 1.2;
    for (let i = 0; i < 16; i++) {
      const pPhase = (timeSec * 1.4 + i * 0.37) % 1;
      const px = wViewLeft + (((i * 211.7) % wViewW) + wViewW) % wViewW;
      const py = wViewTop + (((i * 149.3) % wViewH) + wViewH) % wViewH;
      ctx.globalAlpha = (1 - pPhase) * 0.45;
      ctx.beginPath();
      ctx.ellipse(px, py, 3 + pPhase * 12, 1.5 + pPhase * 5, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  } else if (save.weather === 'viento') {
    ctx.save();
    // Sweeping translucent wind ribbons
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 10; i++) {
      const gx = wViewLeft + (((i * 260 + timeSec * 290) % (wViewW + 180)) + wViewW + 180) % (wViewW + 180) - 90;
      const gy = wViewTop + ((i * 137) % wViewH);
      ctx.beginPath();
      ctx.moveTo(gx, gy);
      ctx.bezierCurveTo(gx + 34, gy - 12, gx + 68, gy + 12, gx + 108, gy - 4);
      ctx.stroke();
    }
    // Tumbling leaves carried by the breeze
    for (let i = 0; i < 24; i++) {
      const lx = wViewLeft + (((i * 173 + timeSec * (160 + (i % 5) * 28)) % wViewW) + wViewW) % wViewW;
      const ly =
        wViewTop +
        (((i * 97 + timeSec * 55 + Math.sin(timeSec * 3.5 + i) * 24) % wViewH) + wViewH) % wViewH;
      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(timeSec * 3.2 + i);
      ctx.fillStyle = i % 3 === 0 ? '#86efac' : i % 3 === 1 ? '#4ade80' : '#fbbf24';
      ctx.beginPath();
      ctx.ellipse(0, 0, 5.5, 2.8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  } else if (save.weather === 'arcoiris') {
    ctx.save();
    // Warm sunlit golden tint
    ctx.fillStyle = 'rgba(254, 240, 138, 0.08)';
    ctx.fillRect(wViewLeft, wViewTop, wViewW, wViewH);

    // Sweeping 7-band rainbow arc across the upper sky
    const arcCx = camX;
    const arcCy = camY + wViewH * 0.28;
    const baseR = Math.min(wViewW, wViewH) * 0.56;
    const bands = ['#ef4444', '#f97316', '#facc15', '#22c55e', '#38bdf8', '#6366f1', '#c084fc'];
    ctx.globalAlpha = 0.24 + Math.sin(timeSec * 2) * 0.04;
    bands.forEach((color, idx) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.arc(arcCx, arcCy, baseR - idx * 7.5, Math.PI * 1.12, Math.PI * 1.88);
      ctx.stroke();
    });

    // Floating prismatic sparkles
    ctx.globalAlpha = 0.72;
    for (let i = 0; i < 20; i++) {
      const sx = wViewLeft + (((i * 193 + timeSec * 24) % wViewW) + wViewW) % wViewW;
      const sy = wViewTop + (((i * 127 - timeSec * 30) % wViewH) + wViewH) % wViewH;
      const s = 2.5 + Math.sin(timeSec * 6 + i) * 1.5;
      ctx.fillStyle = bands[i % bands.length];
      ctx.fillRect(sx - s, sy - 0.8, s * 2, 1.6);
      ctx.fillRect(sx - 0.8, sy - s, 1.6, s * 2);
    }
    ctx.restore();
  }
}

// --- PLAYER'S COZY ENTERABLE HOUSE INTERIOR RENDERER ---

export function renderHouseInterior(
  ctx: CanvasRenderingContext2D,
  house: HouseInteriorData,
  houseTool: HouseToolMode,
  hoveredTile: { col: number; row: number } | null,
  hoveredItemUid: string | null,
  particles: FloatingParticle[],
  timeSec: number,
  mascot?: { pet: FarmPokemon; x: number; y: number; dirX: number; isMoving: boolean; selected?: boolean } | null,
  housePoops?: PokemonPoop[],
  totalPoops?: number
): void {
  ctx.imageSmoothingEnabled = false;
  const animFrame = Math.floor(timeSec * 4) % 4;
  const T = HOUSE_TILE_PX;

  ctx.fillStyle = '#241410';
  ctx.beginPath();
  ctx.roundRect(-16, -16, HOUSE_PX_W + 32, HOUSE_PX_H + 32, 16);
  ctx.fill();
  ctx.strokeStyle = '#6e4228';
  ctx.lineWidth = 4;
  ctx.stroke();

  const wallStrip = getHouseWallStripSprite(house.wallId);
  for (let c = 0; c < HOUSE_COLS; c++) {
    ctx.drawImage(wallStrip, c * T, 0, T, HOUSE_WALL_ROWS * T);
  }

  for (const wxCol of [2, 12]) {
    const wx = wxCol * T + 4;
    const wy = 18;
    const ww = T * 2 - 8;
    const wh = T * 1.65;
    ctx.fillStyle = '#361f18';
    ctx.fillRect(wx - 4, wy - 4, ww + 8, wh + 8);
    ctx.fillStyle = '#9e6232';
    ctx.fillRect(wx - 2, wy - 2, ww + 4, wh + 4);
    ctx.fillStyle = '#93d5ff';
    ctx.fillRect(wx, wy, ww, wh);
    ctx.fillStyle = '#5fc444';
    ctx.fillRect(wx, wy + wh - 16, ww, 16);
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.fillRect(wx + 6, wy + 6, 12, 22);
    ctx.fillStyle = '#784621';
    ctx.fillRect(wx + ww / 2 - 2, wy, 4, wh);
    ctx.fillRect(wx, wy + wh / 2 - 2, ww, 4);
  }

  const floorSpr = getHouseFloorSprite(house.floorId);
  for (let r = HOUSE_WALL_ROWS; r < HOUSE_ROWS; r++) {
    for (let c = 0; c < HOUSE_COLS; c++) {
      ctx.drawImage(floorSpr, c * T, r * T, T, T);
    }
  }

  ctx.fillStyle = 'rgba(30, 15, 10, 0.16)';
  ctx.fillRect(0, HOUSE_WALL_ROWS * T, HOUSE_PX_W, 8);

  const doorX = 7 * T;
  const doorY = (HOUSE_ROWS - 1) * T + 8;
  ctx.fillStyle = '#361f18';
  ctx.fillRect(doorX, doorY, T * 2, T - 10);
  ctx.fillStyle = '#b8533b';
  ctx.fillRect(doorX + 3, doorY + 3, T * 2 - 6, T - 16);
  ctx.fillStyle = '#f5e6cc';
  ctx.font = "700 10px 'Plus Jakarta Sans', sans-serif";
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('SALIDA', doorX + T, doorY + (T - 10) / 2);

  if (houseTool.kind !== 'interact') {
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
    ctx.lineWidth = 1;
    for (let c = 0; c <= HOUSE_COLS; c++) {
      ctx.beginPath();
      ctx.moveTo(c * T, 0);
      ctx.lineTo(c * T, HOUSE_PX_H);
      ctx.stroke();
    }
    for (let r = 0; r <= HOUSE_ROWS; r++) {
      ctx.beginPath();
      ctx.moveTo(0, r * T);
      ctx.lineTo(HOUSE_PX_W, r * T);
      ctx.stroke();
    }
    ctx.restore();
  }

  for (const item of house.items) {
    const def = INTERIOR_ITEM_MAP.get(item.itemId);
    if (!def?.rugLayer) continue;
    const spr = getColoredInteriorItemSprite(item.itemId, animFrame, item.colorId);
    const isPicked = houseTool.kind === 'move' && houseTool.pickedUid === item.uid;
    ctx.save();
    if (isPicked) ctx.globalAlpha = 0.5;
    ctx.drawImage(spr, item.col * T, item.row * T, def.widthTiles * T, def.heightTiles * T);
    if (hoveredItemUid === item.uid && (houseTool.kind === 'move' || houseTool.kind === 'remove')) {
      ctx.strokeStyle = houseTool.kind === 'remove' ? '#f87171' : '#fde047';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(item.col * T + 2, item.row * T + 2, def.widthTiles * T - 4, def.heightTiles * T - 4);
    }
    ctx.restore();
  }

  const queue: DepthItem[] = [];
  for (const item of house.items) {
    const def = INTERIOR_ITEM_MAP.get(item.itemId);
    if (!def || def.rugLayer) continue;
    const spr = getColoredInteriorItemSprite(item.itemId, animFrame, item.colorId);
    const x = item.col * T;
    const y = item.row * T;
    const w = def.widthTiles * T;
    const h = def.heightTiles * T;
    const isPicked = houseTool.kind === 'move' && houseTool.pickedUid === item.uid;
    const isHov = hoveredItemUid === item.uid;

    queue.push({
      sortY: def.wallMounted ? 10 : (item.row + def.heightTiles) * T,
      draw: (g) => {
        g.save();
        if (isPicked) g.globalAlpha = 0.5;
        g.drawImage(spr, x, y, w, h);

        if (item.itemId === 'fireplace' || item.itemId === 'floor_lamp' || item.itemId === 'lava_lamp') {
          g.save();
          g.globalCompositeOperation = 'lighter';
          const grad = g.createRadialGradient(x + w / 2, y + h * 0.6, 8, x + w / 2, y + h * 0.6, 110);
          grad.addColorStop(0, 'rgba(255, 195, 95, 0.25)');
          grad.addColorStop(1, 'rgba(255, 160, 50, 0)');
          g.fillStyle = grad;
          g.beginPath();
          g.arc(x + w / 2, y + h * 0.6, 110, 0, Math.PI * 2);
          g.fill();
          g.restore();
        }

        if (isHov && (houseTool.kind === 'move' || houseTool.kind === 'remove')) {
          g.strokeStyle = houseTool.kind === 'remove' ? '#f87171' : '#fde047';
          g.lineWidth = 2.5;
          g.strokeRect(x + 2, y + 2, w - 4, h - 4);
        }
        g.restore();
      },
    });
  }

  // Indoor Poops (if the house mascot left any!)
  if (housePoops && housePoops.length > 0) {
    const pSpr = getPoopSprite(animFrame);
    for (const poop of housePoops) {
      queue.push({
        sortY: poop.y + 8,
        draw: (g) => {
          g.save();
          g.fillStyle = 'rgba(20, 12, 6, 0.28)';
          g.beginPath();
          g.ellipse(poop.x, poop.y + 6, 11, 5, 0, 0, Math.PI * 2);
          g.fill();
          g.imageSmoothingEnabled = false;
          g.drawImage(pSpr, poop.x - 14, poop.y - 16, 28, 28);
          if ((totalPoops || 0) > 5) {
            drawWorldAlertBadge(g, poop.x, poop.y - 24, '🧹 ¡Limpiar!', '#b91c1c', '#fef08a', timeSec);
          }
          g.restore();
        },
      });
    }
  }

  // House Mascot Pokémon roaming happily indoors!
  if (mascot) {
    const { pet, x: mx, y: my, dirX, isMoving, selected } = mascot;
    queue.push({
      sortY: my + 12,
      draw: (g) => {
        const hop = pet.behavior === 'jugando' ? -Math.abs(Math.sin(timeSec * 9 + pet.hopPhase)) * 9 : 0;
        g.save();
        g.fillStyle = 'rgba(15, 10, 8, 0.34)';
        g.beginPath();
        g.ellipse(mx, my + 4, 17, 7, 0, 0, Math.PI * 2);
        g.fill();

        if (selected) {
          g.strokeStyle = '#fde047';
          g.lineWidth = 2.4;
          g.beginPath();
          g.ellipse(mx, my + 4, 23, 10, 0, 0, Math.PI * 2);
          g.stroke();
        }

        renderPokemonSprite(
          g,
          pet.dex,
          pet.isShiny,
          mx,
          my + hop,
          0.95,
          dirX,
          1,
          pet.behavior === 'durmiendo' ? timeSec * 0.3 : timeSec,
          isMoving ? 'MOVE' : 'IDLE',
          0
        );
        if (pet.isShiny) drawShinySparkles(g, mx, my + hop, timeSec);

        const bobY = my - 48 + Math.sin(timeSec * 3.8 + pet.hopPhase) * 2;
        if (pet.health !== 'sano') {
          drawComicSpeechBubble(g, mx, bobY, `¡Estoy ${pet.health}! ✚`, 'urgent');
        } else if (pet.speechText && pet.speechTimer > 0) {
          drawComicSpeechBubble(g, mx, bobY, pet.speechText, 'normal');
        } else if (pet.hunger < 25) {
          drawComicSpeechBubble(g, mx, bobY, '¡Tengo hambre en casita!', 'urgent');
        } else if (pet.hygiene < 28) {
          drawComicSpeechBubble(g, mx, bobY, '¡Necesito un baño!', 'normal');
        }

        // Cozy Mascot Nameplate
        g.font = "700 11px 'Plus Jakarta Sans', sans-serif";
        const label = `🏠 ${pet.isShiny ? '★ ' : ''}${pet.nickname}`;
        const tw = g.measureText(label).width;
        g.fillStyle = 'rgba(120, 53, 15, 0.9)';
        g.beginPath();
        g.roundRect(mx - tw / 2 - 7, my + 10, tw + 14, 17, 6);
        g.fill();
        g.strokeStyle = '#fde047';
        g.lineWidth = 1.2;
        g.stroke();
        g.fillStyle = '#fef3c7';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText(label, mx, my + 18.5);
        g.restore();
      },
    });
  }

  queue.sort((a, b) => a.sortY - b.sortY);
  for (const q of queue) q.draw(ctx);

  if (hoveredTile && houseTool.kind !== 'interact') {
    const { col, row } = hoveredTile;
    ctx.save();
    if (houseTool.kind === 'place' || (houseTool.kind === 'move' && houseTool.pickedUid)) {
      const pickedItem =
        houseTool.kind === 'move' && houseTool.pickedUid
          ? house.items.find((i) => i.uid === houseTool.pickedUid)
          : undefined;
      const iid = houseTool.kind === 'place' ? houseTool.itemId : pickedItem?.itemId || 'potted_plant';
      const cid = houseTool.kind === 'place' ? houseTool.colorId : pickedItem?.colorId;
      const def = INTERIOR_ITEM_MAP.get(iid);
      if (def) {
        const validRow = def.wallMounted
          ? row >= 0 && row < HOUSE_WALL_ROWS - 1
          : row >= HOUSE_WALL_ROWS && row + def.heightTiles <= HOUSE_ROWS;
        const validCol = col >= 0 && col + def.widthTiles <= HOUSE_COLS;
        const ok = validRow && validCol;
        ctx.globalAlpha = 0.68;
        ctx.drawImage(
          getColoredInteriorItemSprite(iid, 0, cid),
          col * T,
          row * T,
          def.widthTiles * T,
          def.heightTiles * T
        );
        ctx.globalAlpha = 1;
        ctx.strokeStyle = ok ? '#4ade80' : '#f87171';
        ctx.lineWidth = 2.5;
        ctx.strokeRect(col * T + 1, row * T + 1, def.widthTiles * T - 2, def.heightTiles * T - 2);
      }
    } else if (houseTool.kind === 'remove') {
      ctx.fillStyle = 'rgba(239, 68, 68, 0.25)';
      ctx.fillRect(col * T, row * T, T, T);
      ctx.strokeStyle = '#f87171';
      ctx.lineWidth = 2;
      ctx.strokeRect(col * T + 1, row * T + 1, T - 2, T - 2);
    }
    ctx.restore();
  }

  for (const p of particles) {
    const a = Math.max(0, Math.min(1, p.life / p.maxLife));
    ctx.save();
    ctx.globalAlpha = a;
    ctx.font = `700 ${p.size}px 'Plus Jakarta Sans', sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillStyle = p.color;
    ctx.fillText(p.text || '★', p.x, p.y);
    ctx.restore();
  }
}

// --- SEPARATE WILD CAPTURE EXPEDITION ZONE ---

export function renderWildZone(
  ctx: CanvasRenderingContext2D,
  wildList: WildPokemonEntity[],
  hoveredWildUid: string | null,
  selectedWildUid: string | null,
  particles: FloatingParticle[],
  timeSec: number
): void {
  ctx.imageSmoothingEnabled = false;
  const waterFrame = Math.floor(timeSec * 2.2) % 4;

  const wildTile = (
    c: number,
    r: number
  ): 'grass' | 'flower_grass' | 'water' | 'sand' | 'dirt_path' | 'autumn_grass' | 'snow' => {
    if (c >= 20 && c <= 25 && r >= 5 && r <= 9) return 'water';
    if (c >= 19 && c <= 26 && r >= 4 && r <= 10) return 'sand';
    if (c >= 4 && c <= 9 && r >= 14 && r <= 18) return 'autumn_grass';
    if (c >= 22 && c <= 27 && r >= 15 && r <= 19) return 'snow';
    if ((c === 14 || c === 15) && r >= 3 && r <= 19) return 'dirt_path';
    if (
      (c >= 5 && c <= 8 && r >= 6 && r <= 8) ||
      (c >= 10 && c <= 12 && r >= 12 && r <= 14) ||
      (c >= 17 && c <= 20 && r >= 14 && r <= 16)
    ) {
      return 'flower_grass';
    }
    return 'grass';
  };

  for (let r = 0; r < WILD_ROWS; r++) {
    for (let c = 0; c < WILD_COLS; c++) {
      const ter = wildTile(c, r);
      const tx = c * TILE_PX;
      const ty = r * TILE_PX;
      const spr = getTerrainTileSprite(ter, (c * 3 + r * 5) % 6, waterFrame);
      ctx.drawImage(spr, tx, ty, TILE_PX, TILE_PX);

      if (ter === 'water') {
        const landN = r > 0 && wildTile(c, r - 1) !== 'water';
        const landS = r < WILD_ROWS - 1 && wildTile(c, r + 1) !== 'water';
        const landW = c > 0 && wildTile(c - 1, r) !== 'water';
        const landE = c < WILD_COLS - 1 && wildTile(c + 1, r) !== 'water';
        ctx.fillStyle = '#e8f7ff';
        if (landN) ctx.fillRect(tx, ty, TILE_PX, 4);
        if (landS) ctx.fillRect(tx, ty + TILE_PX - 4, TILE_PX, 4);
        if (landW) ctx.fillRect(tx, ty, 4, TILE_PX);
        if (landE) ctx.fillRect(tx + TILE_PX - 4, ty, 4, TILE_PX);
      }
    }
  }

  const queue: DepthItem[] = [];
  for (let c = 0; c < WILD_COLS; c += 2) {
    const tId = c % 4 === 0 ? 'tree_pine' : 'tree_oak';
    const spr = getColoredPropSprite(tId, 0);
    queue.push({
      sortY: TILE_PX,
      draw: (g) => g.drawImage(spr, c * TILE_PX, -10, TILE_PX * 1.5, TILE_PX * 1.85),
    });
    queue.push({
      sortY: (WILD_ROWS - 1) * TILE_PX + 20,
      draw: (g) => g.drawImage(spr, c * TILE_PX, (WILD_ROWS - 2) * TILE_PX, TILE_PX * 1.5, TILE_PX * 1.85),
    });
  }

  const wildProps = [
    { id: 'tree_sakura', c: 5, r: 5 },
    { id: 'tree_autumn', c: 6, r: 15 },
    { id: 'tree_palm', c: 20, r: 11 },
    { id: 'tree_palm', c: 25, r: 3 },
    { id: 'tree_pine', c: 25, r: 16 },
    { id: 'snow_rock', c: 23, r: 18 },
    { id: 'rock_big', c: 17, r: 15 },
    { id: 'lilypad', c: 22, r: 7 },
    { id: 'flower_bush', c: 8, r: 9 },
    { id: 'mushrooms', c: 4, r: 10 },
  ];
  for (const wp of wildProps) {
    const spr = getColoredPropSprite(wp.id, 0);
    queue.push({
      sortY: (wp.r + 1) * TILE_PX,
      draw: (g) => {
        if (wp.id.startsWith('tree_')) {
          g.drawImage(spr, wp.c * TILE_PX - 10, wp.r * TILE_PX - 32, TILE_PX * 1.5, TILE_PX * 1.85);
        } else {
          g.drawImage(spr, wp.c * TILE_PX, wp.r * TILE_PX, TILE_PX, TILE_PX);
        }
      },
    });
  }

  for (const w of wildList) {
    const sp = POKEDEX_MAP.get(w.dex);
    const tier = sp ? TIER_LABELS[sp.tier] : TIER_LABELS.common;
    const isHov = w.uid === hoveredWildUid;
    const isSel = w.uid === selectedWildUid;

    queue.push({
      sortY: w.y,
      draw: (g) => {
        const isMoving = Math.hypot(w.targetX - w.x, w.targetY - w.y) > 5;
        g.fillStyle = 'rgba(10, 18, 14, 0.35)';
        g.beginPath();
        g.ellipse(w.x, w.y + 4, 16, 7, 0, 0, Math.PI * 2);
        g.fill();

        g.save();
        g.strokeStyle = w.isShiny
          ? '#ffd026'
          : isSel || isHov
          ? '#ef4444'
          : 'rgba(255, 255, 255, 0.45)';
        g.lineWidth = w.isShiny || isSel || isHov ? 2.6 : 1.5;
        g.setLineDash([5, 4]);
        g.beginPath();
        g.ellipse(w.x, w.y + 4, 22, 10, 0, 0, Math.PI * 2);
        g.stroke();
        g.restore();

        renderPokemonSprite(g, w.dex, w.isShiny, w.x, w.y, 0.9, w.dirX, w.dirY, timeSec, isMoving ? 'MOVE' : 'IDLE', 0);
        if (w.isShiny) drawShinySparkles(g, w.x, w.y, timeSec);

        g.save();
        g.font = "600 11px 'Plus Jakarta Sans', sans-serif";
        const label = `${w.isShiny ? '★ SHINY ' : ''}${sp?.name || 'Salvaje'} · Nv.${w.level}`;
        const tw = g.measureText(label).width;
        g.fillStyle = w.isShiny
          ? 'rgba(146, 64, 14, 0.94)'
          : isSel || isHov
          ? 'rgba(127, 29, 29, 0.92)'
          : 'rgba(15, 23, 36, 0.84)';
        g.beginPath();
        g.roundRect(w.x - tw / 2 - 7, w.y + 10, tw + 14, 17, 4);
        g.fill();
        if (w.isShiny) {
          g.strokeStyle = '#ffd026';
          g.lineWidth = 1.4;
          g.stroke();
        }
        g.fillStyle = w.isShiny
          ? '#fef08a'
          : sp?.tier === 'legendary'
          ? '#fda4af'
          : sp?.tier === 'epic'
          ? '#fde047'
          : '#f8fafc';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText(label, w.x, w.y + 18.5);
        g.restore();
        void tier;
      },
    });
  }

  queue.sort((a, b) => a.sortY - b.sortY);
  for (const item of queue) item.draw(ctx);

  for (const p of particles) {
    const a = Math.max(0, Math.min(1, p.life / p.maxLife));
    ctx.save();
    ctx.globalAlpha = a;
    ctx.font = `700 ${p.size}px 'Plus Jakarta Sans', sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillStyle = p.color;
    ctx.fillText(p.text || '★', p.x, p.y);
    ctx.restore();
  }
}
