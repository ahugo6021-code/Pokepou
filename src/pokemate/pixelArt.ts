import {
  DECOR_MAP,
  FLOOR_MAP,
  FURNITURE_MAP,
  LIGHTING_META,
  WALL_MAP,
  WARDROBE_MAP,
} from './catalog';
import type {
  FloorDef,
  FurnitureDef,
  LightingId,
  RoomCustomization,
  WallDef,
  WardrobeEquipped,
  WardrobeItemDef,
  WeatherKind,
} from './types';

export const PIXEL_OUTLINE = '#1b2338';
export const PIXEL_SHADOW = 'rgba(20, 32, 58, 0.34)';

function rect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, fill: string) {
  ctx.fillStyle = fill;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

function outlinedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  fill: string,
  border = 2
) {
  rect(ctx, x - border, y - border, w + border * 2, h + border * 2, PIXEL_OUTLINE);
  rect(ctx, x, y, w, h, fill);
}

export function drawShadow(ctx: CanvasRenderingContext2D, cx: number, cy: number, rx: number, ry: number) {
  ctx.save();
  ctx.fillStyle = PIXEL_SHADOW;
  ctx.beginPath();
  ctx.ellipse(Math.round(cx), Math.round(cy), Math.round(rx), Math.round(ry), 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawFloor(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  horizonY: number,
  floor: FloorDef,
  timeSec: number
) {
  rect(ctx, 0, horizonY, w, h - horizonY, floor.baseColor);
  const tile = 24;

  if (floor.pattern === 'grass') {
    // Exact screenshot meadow grass: lush #76c95b base, #68ba4f patches, #88d968 tufts & tiny wildflowers
    for (let y = horizonY; y < h; y += tile) {
      for (let x = 0; x < w; x += tile) {
        const hash = ((x * 37 + y * 91) >>> 0) % 19;
        if (hash < 6) {
          rect(ctx, x + 2, y + 4, 14, 10, floor.altColor);
        }
        if (hash === 7 || hash === 12) {
          rect(ctx, x + 6, y + 8, 2, 5, '#88d968');
          rect(ctx, x + 9, y + 6, 2, 7, '#88d968');
          rect(ctx, x + 12, y + 9, 2, 4, '#56a642');
        }
        if (hash === 3) {
          // Tiny pixel flowers like the screenshot
          rect(ctx, x + 10, y + 10, 4, 4, '#fff8e7');
          rect(ctx, x + 11, y + 11, 2, 2, '#ffd026');
        } else if (hash === 16) {
          rect(ctx, x + 8, y + 12, 4, 4, '#ff7b7b');
          rect(ctx, x + 9, y + 13, 2, 2, '#ffe066');
        }
      }
    }
    // Tall grass clusters along the bottom corners like screenshot
    drawTallGrassPatch(ctx, 24, h - 54, 48, 30, timeSec);
    drawTallGrassPatch(ctx, w - 76, h - 52, 48, 30, timeSec + 1.2);
  } else if (floor.pattern === 'snow') {
    for (let y = horizonY; y < h; y += tile) {
      for (let x = 0; x < w; x += tile) {
        const hash = ((x * 29 + y * 53) >>> 0) % 17;
        if (hash < 5) {
          rect(ctx, x + 3, y + 6, 16, 8, floor.altColor);
        }
        if (hash === 9 || hash === 14) {
          rect(ctx, x + 6, y + 10, 8, 3, '#edf6fc');
          rect(ctx, x + 8, y + 13, 4, 2, '#b4d6f0');
        }
      }
    }
  } else if (floor.pattern === 'sand') {
    for (let y = horizonY; y < h; y += tile) {
      for (let x = 0; x < w; x += tile) {
        const hash = ((x * 41 + y * 71) >>> 0) % 15;
        if (hash < 4) {
          rect(ctx, x + 2, y + 6, 18, 6, floor.altColor);
        }
        if (hash === 8) {
          rect(ctx, x + 8, y + 12, 8, 3, '#f9cc82');
        }
      }
    }
  } else if (floor.pattern === 'wood') {
    for (let y = horizonY; y < h; y += 16) {
      rect(ctx, 0, y, w, 14, (Math.floor(y / 16) % 2 === 0) ? floor.baseColor : floor.altColor);
      rect(ctx, 0, y + 14, w, 2, '#7d4a23');
      for (let x = ((y * 3) % 48); x < w; x += 64) {
        rect(ctx, x, y, 2, 14, '#8d562b');
      }
    }
  } else if (floor.pattern === 'checker' || floor.pattern === 'tile') {
    for (let y = horizonY; y < h; y += tile) {
      for (let x = 0; x < w; x += tile) {
        const alt = ((Math.floor(x / tile) + Math.floor(y / tile)) % 2) === 0;
        rect(ctx, x, y, tile, tile, alt ? floor.baseColor : floor.altColor);
        if (floor.pattern === 'tile') {
          rect(ctx, x, y, tile, 1, 'rgba(255,255,255,0.45)');
          rect(ctx, x, y, 1, tile, 'rgba(255,255,255,0.35)');
        }
      }
    }
  } else if (floor.pattern === 'stone') {
    for (let y = horizonY; y < h; y += 22) {
      for (let x = 0; x < w; x += 34) {
        const ox = (Math.floor(y / 22) % 2) * 16;
        outlinedRect(ctx, x + ox + 2, y + 2, 28, 16, ((x + y) % 3 === 0) ? floor.altColor : floor.baseColor, 1);
      }
    }
  } else if (floor.pattern === 'neon') {
    for (let y = horizonY; y < h; y += 26) {
      rect(ctx, 0, y, w, 1, 'rgba(56, 189, 248, 0.28)');
    }
    for (let x = 0; x < w; x += 34) {
      rect(ctx, x, horizonY, 1, h - horizonY, 'rgba(255, 208, 38, 0.2)');
    }
  } else {
    // carpet / cloud
    for (let y = horizonY; y < h; y += 14) {
      for (let x = 0; x < w; x += 18) {
        if (((x + y) % 36) === 0) {
          rect(ctx, x + 4, y + 4, 8, 4, floor.altColor);
        }
      }
    }
  }
}

function drawTallGrassPatch(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, t: number) {
  const sway = Math.round(Math.sin(t * 2.5) * 1.2);
  rect(ctx, x, y + h - 6, w, 6, '#1f4f33');
  for (let gx = x + 2; gx < x + w - 4; gx += 7) {
    rect(ctx, gx, y + 4, 5, h - 8, '#2b6e44');
    rect(ctx, gx + 1 + sway, y, 3, h - 10, '#58b847');
    rect(ctx, gx + 2 + sway, y - 2, 2, 6, '#9be061');
  }
}

export function drawWallBackdrop(
  ctx: CanvasRenderingContext2D,
  w: number,
  horizonY: number,
  wall: WallDef,
  timeOfDay: 'dia' | 'atardecer' | 'noche',
  timeSec: number
) {
  const skyTop =
    timeOfDay === 'noche' ? '#131d40' : timeOfDay === 'atardecer' ? '#d96b43' : '#58b8f0';
  const skyBot =
    timeOfDay === 'noche' ? '#24356b' : timeOfDay === 'atardecer' ? '#f7b267' : '#a8e2ff';

  if (wall.biome === 'pradera' || wall.biome === 'nieve' || wall.biome === 'desierto' || wall.biome === 'otono') {
    const grad = ctx.createLinearGradient(0, 0, 0, horizonY);
    grad.addColorStop(0, skyTop);
    grad.addColorStop(1, skyBot);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, horizonY);

    // Pixel clouds or twinkling stars
    if (timeOfDay === 'noche') {
      for (let i = 0; i < 20; i++) {
        const sx = (i * 53 + 17) % (w - 16);
        const sy = (i * 29 + 11) % Math.max(24, horizonY - 40);
        const blink = Math.sin(timeSec * 3 + i) > 0.2 ? '#fff4b8' : '#7ea2ff';
        rect(ctx, sx, sy, 3, 3, blink);
      }
      // Pixel crescent moon
      rect(ctx, w - 62, 16, 18, 18, '#ffe680');
      rect(ctx, w - 56, 18, 12, 12, skyTop);
    } else {
      const drift = (timeSec * 4) % (w + 90);
      drawPixelCloud(ctx, (drift - 60), 18);
      drawPixelCloud(ctx, ((drift + w * 0.48) % (w + 90)) - 60, 32);
    }

    // Border stone wall / fence / treeline matching the exact screenshots
    const wallTop = horizonY - 36;
    if (wall.biome === 'pradera') {
      // Distant tree silhouettes + stone retaining wall with warm lantern accents
      for (let tx = -8; tx < w + 20; tx += 46) {
        drawPixelCanopy(ctx, tx + 22, wallTop - 8, 22, '#2d7a47', '#4cb551', '#7ee063');
      }
      for (let sx = 0; sx < w; sx += 34) {
        outlinedRect(ctx, sx + 1, wallTop, 30, 34, '#8d98ad', 2);
        rect(ctx, sx + 3, wallTop + 2, 26, 6, '#adb7c9');
        rect(ctx, sx + 3, wallTop + 26, 26, 6, '#646e82');
        if (sx % 68 === 0) {
          // Green moss tuft on stone
          rect(ctx, sx + 6, wallTop + 1, 10, 4, '#58a846');
          rect(ctx, sx + 8, wallTop + 5, 5, 3, '#3c8536');
        }
      }
    } else if (wall.biome === 'nieve') {
      // Snow-capped pines + wooden ranch fence like Screenshot 2!
      for (let tx = 8; tx < w; tx += 52) {
        drawSnowPine(ctx, tx + 20, horizonY - 8);
      }
      // Wooden fence strip
      for (let fx = 10; fx < w - 10; fx += 44) {
        outlinedRect(ctx, fx, horizonY - 24, 8, 24, '#c47e45', 2);
        rect(ctx, fx + 2, horizonY - 24, 4, 4, '#e6f5ff'); // snow cap
        outlinedRect(ctx, fx + 8, horizonY - 18, 36, 5, '#b06a34', 1);
        outlinedRect(ctx, fx + 8, horizonY - 10, 36, 5, '#91522b', 1);
      }
    } else if (wall.biome === 'desierto') {
      // Distant sandstone dunes + terracotta rocky ridge
      for (let rx = 0; rx < w; rx += 54) {
        outlinedRect(ctx, rx + 2, wallTop + 8, 46, 26, '#d97e4a', 2);
        rect(ctx, rx + 4, wallTop + 10, 42, 6, '#f2a76f');
        rect(ctx, rx + 4, wallTop + 26, 42, 6, '#b35c35');
      }
    } else {
      // Autumn trees
      for (let tx = -8; tx < w + 20; tx += 46) {
        drawPixelCanopy(ctx, tx + 22, wallTop - 6, 22, '#9e3c24', '#d96b30', '#ffb84d');
      }
      rect(ctx, 0, wallTop + 12, w, 24, '#8c5838');
      rect(ctx, 0, wallTop + 12, w, 3, PIXEL_OUTLINE);
    }
  } else {
    // Cozy indoor pixel wall with baseboard and window
    rect(ctx, 0, 0, w, horizonY, wall.previewColor);
    if (wall.biome === 'madera') {
      for (let x = 0; x < w; x += 28) {
        rect(ctx, x, 0, 2, horizonY, '#804c28');
      }
    } else if (wall.biome === 'mosaico' || wall.biome === 'spa') {
      for (let y = 0; y < horizonY; y += 18) {
        for (let x = 0; x < w; x += 22) {
          rect(ctx, x, y, 20, 16, ((x + y) % 40 === 0) ? wall.accentColor : wall.previewColor);
        }
      }
    } else if (wall.biome === 'estrellas') {
      for (let i = 0; i < 24; i++) {
        const sx = (i * 47 + 12) % (w - 12);
        const sy = (i * 23 + 10) % Math.max(20, horizonY - 24);
        rect(ctx, sx, sy, 3, 3, Math.sin(timeSec * 2.4 + i) > 0 ? '#ffd026' : '#93c5fd');
      }
    } else if (wall.biome === 'arcade') {
      rect(ctx, 0, 24, w, 3, '#38bdf8');
      rect(ctx, 0, horizonY - 22, w, 3, '#ffd026');
    } else if (wall.biome === 'pastel') {
      drawPixelCloud(ctx, 44, 24);
      drawPixelCloud(ctx, w - 120, 30);
    }

    // Pixel window showing outside sky & time of day
    const winW = 74;
    const winH = 54;
    const winX = Math.round(w * 0.5 - winW / 2);
    const winY = Math.max(14, Math.round(horizonY * 0.2));
    outlinedRect(ctx, winX, winY, winW, winH, skyTop, 3);
    rect(ctx, winX + 2, winY + winH / 2, winW - 4, winH / 2 - 2, skyBot);
    if (timeOfDay === 'noche') {
      rect(ctx, winX + 14, winY + 12, 4, 4, '#ffe680');
      rect(ctx, winX + 52, winY + 18, 3, 3, '#ffffff');
    } else {
      rect(ctx, winX + 46, winY + 10, 14, 14, '#ffd026');
    }
    // Window cross frame
    rect(ctx, winX + winW / 2 - 2, winY, 4, winH, '#5c3b24');
    rect(ctx, winX, winY + winH / 2 - 2, winW, 4, '#5c3b24');
    outlinedRect(ctx, winX - 6, winY + winH + 2, winW + 12, 7, '#a86b3d', 2);

    // Indoor baseboard
    rect(ctx, 0, horizonY - 10, w, 10, '#5e3c24');
    rect(ctx, 0, horizonY - 12, w, 2, PIXEL_OUTLINE);
    rect(ctx, 0, horizonY - 2, w, 2, PIXEL_OUTLINE);
  }
}

function drawPixelCloud(ctx: CanvasRenderingContext2D, x: number, y: number) {
  rect(ctx, x + 8, y, 28, 10, '#ffffff');
  rect(ctx, x, y + 6, 44, 10, '#ffffff');
  rect(ctx, x + 4, y + 14, 36, 4, '#dceefa');
}

function drawPixelCanopy(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  dark: string,
  mid: string,
  light: string
) {
  rect(ctx, cx - r - 2, cy - r * 0.7 - 2, r * 2 + 4, r * 1.4 + 4, PIXEL_OUTLINE);
  rect(ctx, cx - r, cy - r * 0.7, r * 2, r * 1.4, dark);
  rect(ctx, cx - r + 3, cy - r * 0.65, r * 2 - 6, r * 1.0, mid);
  rect(ctx, cx - r + 6, cy - r * 0.55, r * 1.2, r * 0.5, light);
}

function drawSnowPine(ctx: CanvasRenderingContext2D, cx: number, baseY: number) {
  drawShadow(ctx, cx, baseY + 2, 16, 5);
  outlinedRect(ctx, cx - 4, baseY - 10, 8, 10, '#6b3e2e', 2);
  // 3 snowy pine tiers matching screenshot 2
  const tiers = [
    { y: baseY - 22, w: 34, h: 14 },
    { y: baseY - 34, w: 26, h: 13 },
    { y: baseY - 45, w: 16, h: 12 },
  ];
  for (const t of tiers) {
    outlinedRect(ctx, cx - t.w / 2, t.y, t.w, t.h, '#235269', 2);
    rect(ctx, cx - t.w / 2 + 2, t.y + 1, t.w - 4, 5, '#ffffff');
    rect(ctx, cx - t.w / 2 + 4, t.y + 6, t.w - 8, 3, '#b4d6f0');
  }
}

export function drawFurniture(
  ctx: CanvasRenderingContext2D,
  w: number,
  horizonY: number,
  furn: FurnitureDef,
  timeSec: number
) {
  const cx = Math.round(w * 0.5);
  const fy = Math.round(horizonY + 18);

  if (furn.kind === 'sofa') {
    drawShadow(ctx, cx, fy + 26, 54, 10);
    outlinedRect(ctx, cx - 48, fy - 14, 96, 22, furn.primaryHex, 2);
    outlinedRect(ctx, cx - 54, fy - 4, 12, 26, furn.primaryHex, 2);
    outlinedRect(ctx, cx + 42, fy - 4, 12, 26, furn.primaryHex, 2);
    outlinedRect(ctx, cx - 42, fy + 4, 84, 18, furn.secondaryHex, 2);
    rect(ctx, cx - 2, fy + 4, 3, 18, '#b58d47');
  } else if (furn.kind === 'bed') {
    drawShadow(ctx, cx, fy + 28, 56, 10);
    outlinedRect(ctx, cx - 46, fy - 18, 92, 16, '#8f563b', 2);
    outlinedRect(ctx, cx - 46, fy - 2, 92, 28, furn.secondaryHex, 2);
    outlinedRect(ctx, cx - 46, fy + 6, 92, 20, furn.primaryHex, 2);
    outlinedRect(ctx, cx - 38, fy - 10, 26, 12, '#ffffff', 2);
    outlinedRect(ctx, cx + 12, fy - 10, 26, 12, '#ffffff', 2);
  } else if (furn.kind === 'table') {
    drawShadow(ctx, cx, fy + 24, 46, 10);
    outlinedRect(ctx, cx - 34, fy + 8, 8, 16, furn.secondaryHex, 2);
    outlinedRect(ctx, cx + 26, fy + 8, 8, 16, furn.secondaryHex, 2);
    outlinedRect(ctx, cx - 44, fy - 4, 88, 16, furn.primaryHex, 2);
    rect(ctx, cx - 40, fy - 2, 80, 4, '#d99b66');
    // Pixel berry bowl on table
    outlinedRect(ctx, cx - 12, fy - 12, 24, 9, '#ef4444', 2);
    rect(ctx, cx - 8, fy - 15, 6, 5, '#60a5fa');
    rect(ctx, cx + 1, fy - 16, 6, 6, '#facc15');
  } else if (furn.kind === 'tub') {
    drawShadow(ctx, cx, fy + 26, 54, 10);
    outlinedRect(ctx, cx - 48, fy - 4, 96, 28, furn.primaryHex, 2);
    rect(ctx, cx - 44, fy, 88, 12, furn.secondaryHex);
    // Animated soap bubbles
    for (let i = 0; i < 6; i++) {
      const bx = cx - 34 + i * 13;
      const by = fy - 4 - Math.round(Math.abs(Math.sin(timeSec * 2 + i)) * 6);
      outlinedRect(ctx, bx, by, 8, 8, '#ffffff', 1);
    }
  } else if (furn.kind === 'arcade') {
    drawShadow(ctx, cx, fy + 26, 32, 9);
    outlinedRect(ctx, cx - 26, fy - 34, 52, 58, furn.primaryHex, 2);
    outlinedRect(ctx, cx - 20, fy - 26, 40, 24, '#0f172a', 2);
    const pulse = Math.sin(timeSec * 5) > 0 ? '#52e06b' : '#ffd026';
    rect(ctx, cx - 14, fy - 18, 28, 8, pulse);
    outlinedRect(ctx, cx - 22, fy + 2, 44, 10, furn.secondaryHex, 2);
    rect(ctx, cx - 12, fy + 4, 6, 6, '#ef4444');
    rect(ctx, cx + 6, fy + 4, 6, 6, '#38bdf8');
  } else if (furn.kind === 'picnic') {
    // Checkered pixel picnic mat
    outlinedRect(ctx, cx - 50, fy + 2, 100, 30, furn.secondaryHex, 2);
    for (let px = cx - 48; px < cx + 44; px += 12) {
      for (let py = fy + 4; py < fy + 28; py += 10) {
        if (((px + py) % 24) < 12) rect(ctx, px, py, 10, 8, furn.primaryHex);
      }
    }
  } else if (furn.kind === 'fireplace') {
    drawShadow(ctx, cx, fy + 24, 42, 8);
    outlinedRect(ctx, cx - 36, fy - 26, 72, 48, furn.primaryHex, 2);
    outlinedRect(ctx, cx - 20, fy - 4, 40, 24, '#1b2338', 2);
    const flicker = Math.round(Math.sin(timeSec * 12) * 3);
    rect(ctx, cx - 12, fy + 6 - flicker, 24, 12 + flicker, '#ff7722');
    rect(ctx, cx - 7, fy + 10 - flicker, 14, 8 + flicker, '#ffd026');
  } else if (furn.kind === 'hammock') {
    drawShadow(ctx, cx, fy + 24, 52, 8);
    outlinedRect(ctx, cx - 52, fy - 14, 8, 36, '#8f563b', 2);
    outlinedRect(ctx, cx + 44, fy - 14, 8, 36, '#8f563b', 2);
    outlinedRect(ctx, cx - 44, fy - 2, 88, 16, furn.primaryHex, 2);
    rect(ctx, cx - 40, fy + 2, 80, 5, furn.secondaryHex);
  }
}

export function drawDecorProp(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  kind: string,
  timeSec: number,
  ballBounce = 0
) {
  if (kind === 'lantern') {
    // Warm wooden glowing lantern from the screenshots!
    drawShadow(ctx, x, y + 18, 12, 5);
    const glowR = 26 + Math.sin(timeSec * 3) * 3;
    const grad = ctx.createRadialGradient(x, y - 4, 2, x, y - 4, glowR);
    grad.addColorStop(0, 'rgba(255, 216, 107, 0.55)');
    grad.addColorStop(1, 'rgba(255, 216, 107, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y - 4, glowR, 0, Math.PI * 2);
    ctx.fill();

    outlinedRect(ctx, x - 3, y + 2, 6, 16, '#8f563b', 2);
    outlinedRect(ctx, x - 9, y - 14, 18, 16, '#ffd86b', 2);
    rect(ctx, x - 5, y - 10, 10, 8, '#fff7cc');
    outlinedRect(ctx, x - 12, y - 19, 24, 6, '#9b643b', 2);
  } else if (kind === 'pond') {
    // Sparkling blue pond with white foam & pink lilypads from Screenshot 1!
    outlinedRect(ctx, x - 32, y - 18, 64, 38, '#35a3db', 3);
    rect(ctx, x - 29, y - 15, 58, 32, '#55c4f0');
    rect(ctx, x - 24, y - 11, 48, 22, '#2a8bc7');
    // White shoreline foam
    rect(ctx, x - 30, y - 16, 60, 3, '#e6f9ff');
    rect(ctx, x - 30, y + 14, 60, 3, '#e6f9ff');
    // Animated water shimmer
    const shift = Math.round(Math.sin(timeSec * 2) * 3);
    rect(ctx, x - 16 + shift, y - 2, 16, 3, '#9ce4ff');
    rect(ctx, x + 4 - shift, y + 5, 14, 3, '#9ce4ff');
    // Lilypads + pink lotus
    outlinedRect(ctx, x - 20, y - 9, 12, 8, '#58c958', 1);
    rect(ctx, x - 16, y - 11, 6, 5, '#ff8fb8');
    outlinedRect(ctx, x + 10, y - 10, 11, 7, '#58c958', 1);
    rect(ctx, x + 14, y - 12, 5, 4, '#ff8fb8');
  } else if (kind === 'mossrock') {
    // Mossy stone boulder from Screenshot 1!
    drawShadow(ctx, x, y + 14, 20, 7);
    outlinedRect(ctx, x - 18, y - 16, 36, 28, '#7b8599', 2);
    rect(ctx, x - 16, y - 14, 32, 12, '#9fa8ba');
    rect(ctx, x - 16, y + 4, 32, 6, '#576075');
    // Green pixel moss patch
    rect(ctx, x - 14, y - 15, 14, 6, '#58a846');
    rect(ctx, x - 12, y - 9, 8, 4, '#3c8536');
  } else if (kind === 'snowman') {
    // Cute snowman with top hat & red scarf from Screenshot 2!
    drawShadow(ctx, x, y + 18, 16, 6);
    outlinedRect(ctx, x - 14, y - 2, 28, 18, '#edf6fc', 2);
    rect(ctx, x - 12, y + 8, 24, 6, '#c7e0f4');
    outlinedRect(ctx, x - 10, y - 18, 20, 16, '#ffffff', 2);
    // Red scarf
    outlinedRect(ctx, x - 11, y - 4, 22, 5, '#d93b3b', 1);
    rect(ctx, x + 5, y + 1, 5, 9, '#d93b3b');
    // Eyes & carrot nose
    rect(ctx, x - 5, y - 13, 3, 3, PIXEL_OUTLINE);
    rect(ctx, x + 2, y - 13, 3, 3, PIXEL_OUTLINE);
    rect(ctx, x - 1, y - 9, 6, 3, '#ff8822');
    // Black top hat
    outlinedRect(ctx, x - 12, y - 21, 24, 4, '#20273c', 1);
    outlinedRect(ctx, x - 8, y - 31, 16, 10, '#2b344f', 2);
    rect(ctx, x - 8, y - 24, 16, 3, '#d93b3b');
  } else if (kind === 'barrel') {
    // Desert oasis wooden barrel with iron hoops from Screenshot 3!
    drawShadow(ctx, x, y + 15, 15, 6);
    outlinedRect(ctx, x - 13, y - 16, 26, 28, '#8f563b', 2);
    rect(ctx, x - 9, y - 14, 18, 24, '#b8764b');
    rect(ctx, x - 13, y - 10, 26, 4, '#4d5a73');
    rect(ctx, x - 13, y + 3, 26, 4, '#4d5a73');
  } else if (kind === 'cactus') {
    // Ribbed green desert cactus with pink flower bud!
    drawShadow(ctx, x, y + 16, 14, 5);
    outlinedRect(ctx, x - 7, y - 22, 14, 36, '#409e4e', 2);
    rect(ctx, x - 3, y - 20, 5, 32, '#68c962');
    outlinedRect(ctx, x - 17, y - 12, 10, 8, '#409e4e', 2);
    outlinedRect(ctx, x - 17, y - 18, 6, 8, '#409e4e', 2);
    outlinedRect(ctx, x + 7, y - 6, 10, 8, '#409e4e', 2);
    outlinedRect(ctx, x + 11, y - 14, 6, 10, '#409e4e', 2);
    // Pink cactus flower on top
    outlinedRect(ctx, x - 4, y - 28, 8, 6, '#ff6b8b', 1);
    rect(ctx, x - 2, y - 27, 4, 3, '#ffd026');
  } else if (kind === 'plant') {
    drawShadow(ctx, x, y + 15, 13, 5);
    outlinedRect(ctx, x - 10, y - 2, 20, 14, '#c46c3b', 2);
    outlinedRect(ctx, x - 14, y - 20, 28, 18, '#3ea34b', 2);
    rect(ctx, x - 10, y - 18, 18, 8, '#76d663');
  } else if (kind === 'plushie') {
    // Cute green Substitute-style pixel plushie!
    drawShadow(ctx, x, y + 12, 14, 5);
    outlinedRect(ctx, x - 11, y - 14, 22, 24, '#58c968', 2);
    rect(ctx, x - 7, y - 4, 14, 12, '#fef3c7');
    rect(ctx, x - 6, y - 10, 3, 3, PIXEL_OUTLINE);
    rect(ctx, x + 3, y - 10, 3, 3, PIXEL_OUTLINE);
  } else if (kind === 'ball') {
    const by = y - Math.round(ballBounce);
    drawShadow(ctx, x, y + 11, 11, 4);
    outlinedRect(ctx, x - 10, by - 10, 20, 20, '#ffffff', 2);
    rect(ctx, x - 10, by - 10, 20, 10, '#ef4444');
    rect(ctx, x - 10, by - 1, 20, 3, PIXEL_OUTLINE);
    outlinedRect(ctx, x - 3, by - 3, 6, 6, '#ffffff', 2);
  } else if (kind === 'lamp') {
    drawShadow(ctx, x, y + 18, 11, 4);
    outlinedRect(ctx, x - 3, y - 4, 6, 20, '#eab308', 2);
    outlinedRect(ctx, x - 12, y - 20, 24, 16, '#fef08a', 2);
  } else if (kind === 'painting') {
    outlinedRect(ctx, x - 24, y - 16, 48, 32, '#ffd026', 2);
    rect(ctx, x - 20, y - 12, 40, 24, '#60a5fa');
    rect(ctx, x - 20, y + 2, 40, 10, '#58b847');
    rect(ctx, x + 6, y - 8, 8, 8, '#fde047');
  } else if (kind === 'rug') {
    outlinedRect(ctx, x - 48, y - 14, 96, 28, '#e53935', 2);
    rect(ctx, x - 46, y + 1, 92, 11, '#ffffff');
    rect(ctx, x - 46, y - 1, 92, 3, PIXEL_OUTLINE);
    outlinedRect(ctx, x - 8, y - 6, 16, 12, '#ffffff', 2);
  } else if (kind === 'bookshelf') {
    outlinedRect(ctx, x - 18, y - 24, 36, 44, '#8f563b', 2);
    rect(ctx, x - 14, y - 18, 8, 10, '#ef4444');
    rect(ctx, x - 4, y - 18, 7, 10, '#3b82f6');
    rect(ctx, x + 5, y - 18, 8, 10, '#22c55e');
    rect(ctx, x - 14, y - 2, 9, 10, '#f59e0b');
    rect(ctx, x - 3, y - 2, 8, 10, '#a855f7');
    rect(ctx, x + 7, y - 2, 6, 10, '#ec4899');
  } else if (kind === 'bonsai') {
    drawShadow(ctx, x, y + 15, 14, 5);
    outlinedRect(ctx, x - 12, y + 2, 24, 10, '#334155', 2);
    outlinedRect(ctx, x - 3, y - 10, 6, 12, '#78350f', 2);
    outlinedRect(ctx, x - 16, y - 24, 32, 16, '#f472b6', 2);
    rect(ctx, x - 12, y - 22, 18, 6, '#fbcfe8');
  }
}

export function drawPixelPoop(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: 'small' | 'normal' | 'big',
  timeSec: number
) {
  const s = size === 'big' ? 1.2 : size === 'small' ? 0.85 : 1.0;
  drawShadow(ctx, x, y + 8 * s, 14 * s, 5 * s);
  // 3 stacked cozy pixel swirls with dark outline
  outlinedRect(ctx, x - 12 * s, y, 24 * s, 8 * s, '#7c4a26', 2);
  rect(ctx, x - 10 * s, y + 1 * s, 16 * s, 3 * s, '#9c6238');
  outlinedRect(ctx, x - 8 * s, y - 7 * s, 16 * s, 7 * s, '#7c4a26', 2);
  rect(ctx, x - 6 * s, y - 6 * s, 10 * s, 3 * s, '#9c6238');
  outlinedRect(ctx, x - 4 * s, y - 12 * s, 8 * s, 5 * s, '#8b552e', 2);
  // Animated green stink waves!
  const waveY = (timeSec * 14) % 12;
  ctx.fillStyle = 'rgba(132, 204, 22, 0.85)';
  rect(ctx, x - 7, y - 17 - waveY, 3, 5, 'rgba(132, 204, 22, 0.85)');
  rect(ctx, x + 4, y - 15 - ((waveY + 6) % 12), 3, 5, 'rgba(132, 204, 22, 0.85)');
}

export function drawPixelCoin(ctx: CanvasRenderingContext2D, x: number, y: number, timeSec: number) {
  const bob = Math.round(Math.sin(timeSec * 4 + x) * 3);
  drawShadow(ctx, x, y + 10, 9, 3);
  outlinedRect(ctx, x - 8, y - 8 + bob, 16, 16, '#ffd026', 2);
  rect(ctx, x - 5, y - 5 + bob, 10, 10, '#fff199');
  rect(ctx, x - 2, y - 4 + bob, 4, 8, '#eab308');
}

export function drawWardrobeLayers(
  ctx: CanvasRenderingContext2D,
  petCx: number,
  petCy: number,
  petSize: number,
  wardrobe: WardrobeEquipped
) {
  const cx = petCx + wardrobe.offsetX;
  const cy = petCy + wardrobe.offsetY;
  const sc = (petSize / 96) * wardrobe.scale;

  const drawItem = (item: WardrobeItemDef | undefined) => {
    if (!item) return;
    if (item.slot === 'outfit') {
      const ow = 36 * sc;
      const oh = 22 * sc;
      outlinedRect(ctx, cx - ow / 2, cy + 12 * sc, ow, oh, item.primaryHex, 2);
      rect(ctx, cx - ow / 2 + 5 * sc, cy + 16 * sc, ow - 10 * sc, 6 * sc, item.secondaryHex);
    } else if (item.slot === 'neck') {
      if (item.styleKey === 'bowtie') {
        outlinedRect(ctx, cx - 12 * sc, cy + 8 * sc, 10 * sc, 7 * sc, item.primaryHex, 2);
        outlinedRect(ctx, cx + 2 * sc, cy + 8 * sc, 10 * sc, 7 * sc, item.primaryHex, 2);
        outlinedRect(ctx, cx - 3 * sc, cy + 9 * sc, 6 * sc, 5 * sc, item.secondaryHex, 1);
      } else if (item.styleKey === 'bell') {
        outlinedRect(ctx, cx - 16 * sc, cy + 8 * sc, 32 * sc, 5 * sc, item.primaryHex, 2);
        outlinedRect(ctx, cx - 4 * sc, cy + 11 * sc, 8 * sc, 8 * sc, item.secondaryHex, 2);
      } else {
        outlinedRect(ctx, cx - 18 * sc, cy + 7 * sc, 36 * sc, 8 * sc, item.primaryHex, 2);
        outlinedRect(ctx, cx + 8 * sc, cy + 14 * sc, 8 * sc, 12 * sc, item.primaryHex, 2);
        rect(ctx, cx - 14 * sc, cy + 9 * sc, 28 * sc, 3 * sc, item.secondaryHex);
      }
    } else if (item.slot === 'glasses') {
      const gy = cy - 10 * sc;
      if (item.styleKey === 'visor') {
        outlinedRect(ctx, cx - 20 * sc, gy - 4 * sc, 40 * sc, 10 * sc, item.primaryHex, 2);
        rect(ctx, cx - 15 * sc, gy - 2 * sc, 16 * sc, 4 * sc, item.secondaryHex);
      } else if (item.styleKey === 'monocle') {
        outlinedRect(ctx, cx + 3 * sc, gy - 5 * sc, 12 * sc, 11 * sc, item.secondaryHex, 2);
        rect(ctx, cx + 15 * sc, gy + 4 * sc, 2 * sc, 14 * sc, item.primaryHex);
      } else {
        outlinedRect(ctx, cx - 18 * sc, gy - 5 * sc, 14 * sc, 10 * sc, item.primaryHex, 2);
        outlinedRect(ctx, cx + 4 * sc, gy - 5 * sc, 14 * sc, 10 * sc, item.primaryHex, 2);
        rect(ctx, cx - 4 * sc, gy - 1 * sc, 8 * sc, 3 * sc, PIXEL_OUTLINE);
        rect(ctx, cx - 15 * sc, gy - 3 * sc, 6 * sc, 4 * sc, item.secondaryHex);
        rect(ctx, cx + 7 * sc, gy - 3 * sc, 6 * sc, 4 * sc, item.secondaryHex);
      }
    } else if (item.slot === 'hat') {
      const hy = cy - 36 * sc;
      if (item.styleKey === 'crown') {
        outlinedRect(ctx, cx - 15 * sc, hy, 30 * sc, 12 * sc, item.primaryHex, 2);
        outlinedRect(ctx, cx - 15 * sc, hy - 8 * sc, 7 * sc, 8 * sc, item.primaryHex, 2);
        outlinedRect(ctx, cx - 4 * sc, hy - 11 * sc, 8 * sc, 11 * sc, item.primaryHex, 2);
        outlinedRect(ctx, cx + 8 * sc, hy - 8 * sc, 7 * sc, 8 * sc, item.primaryHex, 2);
        rect(ctx, cx - 2 * sc, hy + 3 * sc, 4 * sc, 5 * sc, item.secondaryHex);
      } else if (item.styleKey === 'tophat') {
        outlinedRect(ctx, cx - 20 * sc, hy + 6 * sc, 40 * sc, 5 * sc, item.primaryHex, 2);
        outlinedRect(ctx, cx - 13 * sc, hy - 14 * sc, 26 * sc, 20 * sc, item.primaryHex, 2);
        rect(ctx, cx - 13 * sc, hy + 1 * sc, 26 * sc, 4 * sc, item.secondaryHex);
      } else if (item.styleKey === 'bow') {
        outlinedRect(ctx, cx - 16 * sc, hy + 2 * sc, 13 * sc, 11 * sc, item.primaryHex, 2);
        outlinedRect(ctx, cx + 3 * sc, hy + 2 * sc, 13 * sc, 11 * sc, item.primaryHex, 2);
        outlinedRect(ctx, cx - 4 * sc, hy + 4 * sc, 8 * sc, 7 * sc, item.secondaryHex, 2);
      } else if (item.styleKey === 'wizard') {
        outlinedRect(ctx, cx - 22 * sc, hy + 7 * sc, 44 * sc, 5 * sc, item.primaryHex, 2);
        outlinedRect(ctx, cx - 14 * sc, hy - 4 * sc, 28 * sc, 11 * sc, item.primaryHex, 2);
        outlinedRect(ctx, cx - 8 * sc, hy - 16 * sc, 16 * sc, 12 * sc, item.primaryHex, 2);
        rect(ctx, cx - 3 * sc, hy - 9 * sc, 5 * sc, 5 * sc, item.secondaryHex);
      } else if (item.styleKey === 'chef') {
        outlinedRect(ctx, cx - 15 * sc, hy + 2 * sc, 30 * sc, 10 * sc, item.primaryHex, 2);
        outlinedRect(ctx, cx - 18 * sc, hy - 10 * sc, 36 * sc, 13 * sc, item.primaryHex, 2);
      } else if (item.styleKey === 'straw') {
        outlinedRect(ctx, cx - 24 * sc, hy + 6 * sc, 48 * sc, 5 * sc, item.primaryHex, 2);
        outlinedRect(ctx, cx - 14 * sc, hy - 6 * sc, 28 * sc, 12 * sc, item.primaryHex, 2);
        rect(ctx, cx - 14 * sc, hy + 2 * sc, 28 * sc, 4 * sc, item.secondaryHex);
      } else {
        // cap / beanie
        outlinedRect(ctx, cx - 16 * sc, hy - 4 * sc, 32 * sc, 15 * sc, item.primaryHex, 2);
        rect(ctx, cx - 12 * sc, hy - 1 * sc, 14 * sc, 6 * sc, item.secondaryHex);
        outlinedRect(ctx, cx - 6 * sc, hy + 7 * sc, 26 * sc, 5 * sc, item.primaryHex, 2);
      }
    }
  };

  drawItem(wardrobe.outfit ? WARDROBE_MAP.get(wardrobe.outfit) : undefined);
  drawItem(wardrobe.neck ? WARDROBE_MAP.get(wardrobe.neck) : undefined);
  drawItem(wardrobe.glasses ? WARDROBE_MAP.get(wardrobe.glasses) : undefined);
  drawItem(wardrobe.hat ? WARDROBE_MAP.get(wardrobe.hat) : undefined);
}

export function drawFallbackPixelPet(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number, colorHex: string) {
  const r = size * 0.32;
  outlinedRect(ctx, cx - r, cy - r, r * 2, r * 1.9, colorHex, 3);
  rect(ctx, cx - r * 0.45, cy - r * 0.25, 6, 6, PIXEL_OUTLINE);
  rect(ctx, cx + r * 0.25, cy - r * 0.25, 6, 6, PIXEL_OUTLINE);
  rect(ctx, cx - r * 0.65, cy + r * 0.05, 6, 4, '#ff7b9c');
  rect(ctx, cx + r * 0.45, cy + r * 0.05, 6, 4, '#ff7b9c');
  rect(ctx, cx - 4, cy + r * 0.15, 8, 3, PIXEL_OUTLINE);
}

export function drawWeatherOverlay(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  weather: WeatherKind,
  timeSec: number
) {
  if (weather === 'lluvia') {
    ctx.fillStyle = 'rgba(120, 195, 255, 0.72)';
    for (let i = 0; i < 36; i++) {
      const rx = ((i * 37 + timeSec * 70) % (w + 40)) - 20;
      const ry = ((i * 59 + timeSec * 210) % (h + 30)) - 15;
      ctx.fillRect(Math.round(rx), Math.round(ry), 2, 10);
    }
  } else if (weather === 'nieve') {
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 34; i++) {
      const sx = ((i * 43 + Math.sin(timeSec * 1.5 + i) * 18) % w + w) % w;
      const sy = ((i * 53 + timeSec * 42) % (h + 20)) - 10;
      ctx.fillRect(Math.round(sx), Math.round(sy), 4, 4);
    }
  } else if (weather === 'brisa') {
    for (let i = 0; i < 14; i++) {
      const lx = ((i * 61 + timeSec * 58) % (w + 30)) - 15;
      const ly = ((i * 47 + Math.sin(timeSec * 2 + i) * 20) % h + h) % h;
      rect(ctx, lx, ly, 5, 3, i % 2 === 0 ? '#9be061' : '#ffb8d1');
    }
  }
}

export function drawLightingOverlay(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  lightingId: LightingId,
  isSleeping: boolean
) {
  const light = LIGHTING_META[lightingId] || LIGHTING_META.soleado;
  ctx.save();
  ctx.globalAlpha = light.opacity;
  ctx.fillStyle = light.tint;
  ctx.fillRect(0, 0, w, h);
  if (isSleeping) {
    ctx.globalAlpha = 0.42;
    ctx.fillStyle = '#0b1024';
    ctx.fillRect(0, 0, w, h);
  }
  ctx.restore();
}

export function resolveRoomAssets(room: RoomCustomization) {
  return {
    wall: WALL_MAP.get(room.wallId) || WALL_MAP.get('wall_pradera')!,
    floor: FLOOR_MAP.get(room.floorId) || FLOOR_MAP.get('floor_grass')!,
    furniture: FURNITURE_MAP.get(room.furnitureId) || FURNITURE_MAP.get('furn_sofa')!,
    decors: room.decorIds.map((id) => DECOR_MAP.get(id)).filter((d): d is NonNullable<typeof d> => Boolean(d)),
  };
}
