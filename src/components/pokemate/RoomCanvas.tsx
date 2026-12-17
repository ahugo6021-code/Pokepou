import React, { useEffect, useRef, useState } from 'react';
import { ROOM_META, ROOM_ORDER, getLifeStage } from '../../pokemate/catalog';
import {
  drawDecorProp,
  drawFallbackPixelPet,
  drawFloor,
  drawFurniture,
  drawLightingOverlay,
  drawPixelCoin,
  drawPixelPoop,
  drawShadow,
  drawWallBackdrop,
  drawWardrobeLayers,
  drawWeatherOverlay,
  resolveRoomAssets,
} from '../../pokemate/pixelArt';
import { getCachedPokemonImage } from '../../pokemate/spriteLoader';
import { getEffectiveTimeOfDay, getSpecies } from '../../pokemate/state';
import type { PokemateSave, RoomId, VisualAction } from '../../pokemate/types';
import { TYPES } from '../../game/pokedex';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  kind: 'heart' | 'sparkle' | 'bubble' | 'coin' | 'zzz' | 'stink';
}

interface RoomCanvasProps {
  save: PokemateSave;
  speechBubble: string | null;
  visualAction: VisualAction;
  visualPulseKey: number;
  onChangeRoom: (room: RoomId) => void;
  onPetClick: () => void;
  onCleanPoop: (poopId: string) => void;
  onCollectCoin: (coinId: string) => void;
  onInteractVisitor: () => void;
  onInteractFurniture: () => void;
  onSummonVisitor: () => void;
  onQuickSleepToggle: () => void;
}

export const RoomCanvas: React.FC<RoomCanvasProps> = ({
  save,
  speechBubble,
  visualAction,
  visualPulseKey,
  onChangeRoom,
  onPetClick,
  onCleanPoop,
  onCollectCoin,
  onInteractVisitor,
  onInteractFurniture,
  onSummonVisitor,
  onQuickSleepToggle,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<Particle[]>([]);
  const squashRef = useRef<{ scaleX: number; scaleY: number; hopY: number }>({
    scaleX: 1,
    scaleY: 1,
    hopY: 0,
  });
  const ballBounceRef = useRef(0);
  const petPosRef = useRef({ x: 0.48, y: 0.72, targetX: 0.48, targetY: 0.72 });
  const [toolMode, setToolMode] = useState<'hand' | 'broom'>('hand');
  const saveRef = useRef(save);
  saveRef.current = save;

  const spawnParticles = (x: number, y: number, kind: Particle['kind'], count = 7) => {
    for (let i = 0; i < count; i++) {
      particlesRef.current.push({
        x: x + (Math.random() - 0.5) * 34,
        y: y + (Math.random() - 0.5) * 20,
        vx: (Math.random() - 0.5) * 46,
        vy: -32 - Math.random() * 48,
        life: 0,
        maxLife: 0.9 + Math.random() * 0.5,
        kind,
      });
    }
  };

  useEffect(() => {
    if (visualPulseKey === 0) return;
    squashRef.current = { scaleX: 1.24, scaleY: 0.78, hopY: -22 };
    const canvas = canvasRef.current;
    if (!canvas) return;
    const px = petPosRef.current.x * canvas.width;
    const py = petPosRef.current.y * canvas.height - 28;
    if (visualAction === 'hearts' || visualAction === 'blush') spawnParticles(px, py, 'heart', 9);
    else if (visualAction === 'sparkles' || visualAction === 'dance') spawnParticles(px, py, 'sparkle', 11);
    else if (visualAction === 'zzz') spawnParticles(px, py - 14, 'zzz', 4);
    else if (visualAction === 'stink') spawnParticles(px, py, 'stink', 6);
    else spawnParticles(px, py, 'sparkle', 6);
  }, [visualPulseKey, visualAction]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastTs = performance.now();

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      const t = now / 1000;
      const cur = saveRef.current;

      const w = canvas.width;
      const h = canvas.height;
      const horizonY = Math.round(h * 0.43);

      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, w, h);

      const roomCfg = cur.rooms[cur.currentRoom];
      const { wall, floor, furniture, decors } = resolveRoomAssets(roomCfg);
      const timeOfDay = getEffectiveTimeOfDay(cur.settings.timeMode);

      // 1. Wall / Sky & Floor
      drawWallBackdrop(ctx, w, horizonY, wall, timeOfDay, t);
      drawFloor(ctx, w, h, horizonY, floor, t);

      // 2. Main Furniture
      drawFurniture(ctx, w, horizonY, furniture, t);

      // 3. Background & Floor Decor
      ballBounceRef.current = Math.max(0, ballBounceRef.current - dt * 52);
      for (const dec of decors) {
        drawDecorProp(
          ctx,
          Math.round(dec.slotX * w),
          Math.round(dec.slotY * h),
          dec.kind,
          t,
          dec.kind === 'ball' ? ballBounceRef.current : 0
        );
      }

      // 4. Dropped Coins in current room
      const roomCoins = cur.droppedCoins.filter((c) => c.room === cur.currentRoom);
      for (const coin of roomCoins) {
        drawPixelCoin(ctx, coin.x * w, coin.y * h, t);
      }

      // 5. Visible Poops in current room
      const roomPoops = cur.poops.filter((p) => p.room === cur.currentRoom);
      for (const poop of roomPoops) {
        drawPixelPoop(ctx, poop.x * w, poop.y * h, poop.size, t);
      }

      // 6. Active Visitor Pokémon if in current room
      if (cur.activeVisitor && cur.activeVisitor.room === cur.currentRoom) {
        const vx = Math.round(cur.activeVisitor.x * w);
        const vy = Math.round(cur.activeVisitor.y * h);
        const vBob = Math.round(Math.sin(t * 4.5) * 4);
        drawShadow(ctx, vx, vy + 24, 26, 9);
        const vImg = getCachedPokemonImage(cur.activeVisitor.dex, false);
        if (vImg && vImg.complete && vImg.naturalWidth > 0) {
          ctx.drawImage(vImg, vx - 36, vy - 44 + vBob, 72, 72);
        } else {
          drawFallbackPixelPet(ctx, vx, vy - 8 + vBob, 66, '#60a5fa');
        }
        // Greeting badge above visitor
        const badgeText = cur.activeVisitor.giftClaimed ? '👋 ¡Hola!' : '🎁 ¡Tócame!';
        ctx.font = 'bold 11px "Pixelify Sans", monospace';
        const tw = ctx.measureText(badgeText).width + 14;
        ctx.fillStyle = '#162040';
        ctx.fillRect(Math.round(vx - tw / 2 - 2), Math.round(vy - 62 + vBob - 2), Math.round(tw + 4), 22);
        ctx.fillStyle = cur.activeVisitor.giftClaimed ? '#38bdf8' : '#ffd026';
        ctx.fillRect(Math.round(vx - tw / 2), Math.round(vy - 62 + vBob), Math.round(tw), 18);
        ctx.fillStyle = '#0b1024';
        ctx.textAlign = 'center';
        ctx.fillText(badgeText, vx, vy - 49 + vBob);
      }

      // 7. Protagonist Pokémon gentle wandering & squash-stretch physics
      if (!cur.pet.isSleeping) {
        if (Math.random() < dt * 0.28) {
          petPosRef.current.targetX = 0.32 + Math.random() * 0.36;
          petPosRef.current.targetY = 0.67 + Math.random() * 0.11;
        }
      } else {
        petPosRef.current.targetX = 0.5;
        petPosRef.current.targetY = 0.66;
      }
      petPosRef.current.x += (petPosRef.current.targetX - petPosRef.current.x) * Math.min(1, dt * 1.6);
      petPosRef.current.y += (petPosRef.current.targetY - petPosRef.current.y) * Math.min(1, dt * 1.6);

      squashRef.current.scaleX += (1 - squashRef.current.scaleX) * Math.min(1, dt * 8);
      squashRef.current.scaleY += (1 - squashRef.current.scaleY) * Math.min(1, dt * 8);
      squashRef.current.hopY += (0 - squashRef.current.hopY) * Math.min(1, dt * 7);

      const petCx = Math.round(petPosRef.current.x * w);
      const petCy = Math.round(petPosRef.current.y * h);
      const stage = getLifeStage(cur.pet.level);
      const baseSize = Math.round(98 * stage.scaleMult);
      const breathe = cur.pet.isSleeping
        ? Math.sin(t * 2) * 0.04
        : Math.sin(t * 4.2) * 0.035;
      const poopWiggle = cur.recent.needsToPoopAt ? Math.sin(t * 24) * 4 : 0;
      const sickShiver = cur.pet.healthStatus !== 'sano' ? Math.sin(t * 18) * 2 : 0;
      const idleHop = !cur.pet.isSleeping && cur.needs.happiness > 70 ? -Math.abs(Math.sin(t * 3.1)) * 5 : 0;

      drawShadow(ctx, petCx, petCy + Math.round(baseSize * 0.34), Math.round(baseSize * 0.34), 10);

      ctx.save();
      ctx.translate(petCx + poopWiggle + sickShiver, petCy + squashRef.current.hopY + idleHop);
      ctx.scale(squashRef.current.scaleX + breathe, squashRef.current.scaleY - breathe);

      const sp = getSpecies(cur.pet.dex);
      const spriteImg = getCachedPokemonImage(cur.pet.dex, cur.pet.shiny);
      if (spriteImg && spriteImg.complete && spriteImg.naturalWidth > 0) {
        if (cur.pet.spriteTint !== 'none') {
          ctx.filter =
            cur.pet.spriteTint === 'warm'
              ? 'sepia(0.28) saturate(1.25)'
              : cur.pet.spriteTint === 'cool'
              ? 'hue-rotate(190deg) saturate(1.1)'
              : cur.pet.spriteTint === 'pastel'
              ? 'brightness(1.12) saturate(0.85)'
              : 'none';
        }
        ctx.drawImage(spriteImg, -baseSize / 2, -baseSize / 2, baseSize, baseSize);
        ctx.filter = 'none';
      } else {
        const typeColor = TYPES[sp.types[0]]?.hex || '#facc15';
        drawFallbackPixelPet(ctx, 0, 0, baseSize, typeColor);
      }

      // Dirt spots on pet if hygiene is low
      if (cur.pet.dirtyOverlays > 15) {
        ctx.fillStyle = 'rgba(108, 72, 42, 0.72)';
        const spots = Math.min(5, Math.ceil(cur.pet.dirtyOverlays / 20));
        for (let i = 0; i < spots; i++) {
          ctx.fillRect(-16 + i * 8, 2 + ((i % 2) * 7), 6, 5);
        }
      }

      // Layered Pixel Wardrobe (Hat, Glasses, Neck, Outfit)
      drawWardrobeLayers(ctx, 0, 0, baseSize, cur.wardrobe);
      ctx.restore();

      // Status micro-icons above pet
      if (cur.pet.isSleeping) {
        const zOff = (t * 16) % 18;
        ctx.font = 'bold 14px "Pixelify Sans", monospace';
        ctx.fillStyle = '#93c5fd';
        ctx.fillText('Z', petCx + 28, petCy - 34 - zOff);
        ctx.font = 'bold 11px "Pixelify Sans", monospace';
        ctx.fillText('z', petCx + 38, petCy - 46 - ((zOff + 9) % 18));
      } else if (cur.recent.needsToPoopAt) {
        ctx.font = 'bold 12px "Pixelify Sans", monospace';
        ctx.fillStyle = '#fde047';
        ctx.textAlign = 'center';
        ctx.fillText('💦 ¡Apuro!', petCx, petCy - baseSize * 0.58);
      } else if (cur.pet.healthStatus !== 'sano') {
        ctx.font = 'bold 12px "Pixelify Sans", monospace';
        ctx.fillStyle = '#fca5a5';
        ctx.textAlign = 'center';
        ctx.fillText(`🤒 ${cur.pet.healthStatus}`, petCx, petCy - baseSize * 0.58);
      }

      // 8. Weather & Lighting
      drawWeatherOverlay(ctx, w, h, cur.settings.weather, t);
      drawLightingOverlay(ctx, w, h, roomCfg.lightingId, cur.pet.isSleeping);

      // 9. Particles
      const alive: Particle[] = [];
      for (const p of particlesRef.current) {
        p.life += dt;
        if (p.life >= p.maxLife) continue;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        const alpha = 1 - p.life / p.maxLife;
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.font = '15px sans-serif';
        ctx.textAlign = 'center';
        const glyph =
          p.kind === 'heart'
            ? '💖'
            : p.kind === 'bubble'
            ? '🫧'
            : p.kind === 'coin'
            ? '🪙'
            : p.kind === 'zzz'
            ? '💤'
            : p.kind === 'stink'
            ? '💨'
            : '✨';
        ctx.fillText(glyph, p.x, p.y);
        ctx.restore();
        alive.push(p);
      }
      particlesRef.current = alive;

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const handleCanvasPointer = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rectBounds = canvas.getBoundingClientRect();
    const x = ((e.clientX - rectBounds.left) / rectBounds.width) * canvas.width;
    const y = ((e.clientY - rectBounds.top) / rectBounds.height) * canvas.height;
    const nx = x / canvas.width;
    const ny = y / canvas.height;

    // 1. Check Poops first (always cleanable by tap or broom!)
    const roomPoops = save.poops.filter((p) => p.room === save.currentRoom);
    for (const poop of roomPoops) {
      const dx = x - poop.x * canvas.width;
      const dy = y - poop.y * canvas.height;
      if (Math.hypot(dx, dy) < 34) {
        spawnParticles(poop.x * canvas.width, poop.y * canvas.height, 'sparkle', 10);
        spawnParticles(poop.x * canvas.width, poop.y * canvas.height - 10, 'coin', 4);
        onCleanPoop(poop.id);
        return;
      }
    }

    // 2. Check Dropped Coins
    const roomCoins = save.droppedCoins.filter((c) => c.room === save.currentRoom);
    for (const coin of roomCoins) {
      const dx = x - coin.x * canvas.width;
      const dy = y - coin.y * canvas.height;
      if (Math.hypot(dx, dy) < 28) {
        spawnParticles(coin.x * canvas.width, coin.y * canvas.height, 'coin', 7);
        onCollectCoin(coin.id);
        return;
      }
    }

    // 3. Check Active Visitor
    if (save.activeVisitor && save.activeVisitor.room === save.currentRoom) {
      const vx = save.activeVisitor.x * canvas.width;
      const vy = save.activeVisitor.y * canvas.height;
      if (Math.hypot(x - vx, y - vy) < 46) {
        spawnParticles(vx, vy - 18, 'heart', 8);
        onInteractVisitor();
        return;
      }
    }

    // 4. Check Protagonist Pokémon
    const petX = petPosRef.current.x * canvas.width;
    const petY = petPosRef.current.y * canvas.height;
    if (Math.hypot(x - petX, y - petY) < 58) {
      squashRef.current = { scaleX: 1.26, scaleY: 0.76, hopY: -18 };
      spawnParticles(petX, petY - 26, 'heart', 8);
      onPetClick();
      return;
    }

    // 5. Check interactive Ball decor
    const decors = save.rooms[save.currentRoom].decorIds;
    if (decors.includes('dec_ball') && Math.hypot(nx - 0.3, ny - 0.78) < 0.09) {
      ballBounceRef.current = 32;
      spawnParticles(0.3 * canvas.width, 0.76 * canvas.height, 'sparkle', 6);
      onInteractFurniture();
      return;
    }

    // 6. Check main furniture area
    if (ny > 0.36 && ny < 0.58 && nx > 0.34 && nx < 0.66) {
      spawnParticles(x, y, 'sparkle', 6);
      onInteractFurniture();
      return;
    }

    // 7. Otherwise walk the Pokémon gently to the tapped floor spot!
    if (ny > 0.55 && !save.pet.isSleeping) {
      petPosRef.current.targetX = Math.max(0.18, Math.min(0.82, nx));
      petPosRef.current.targetY = Math.max(0.62, Math.min(0.84, ny));
      if (toolMode === 'broom' && roomPoops.length > 0) {
        const nearest = roomPoops[0];
        spawnParticles(nearest.x * canvas.width, nearest.y * canvas.height, 'sparkle', 10);
        onCleanPoop(nearest.id);
      }
    }
  };

  const roomPoopCount = save.poops.filter((p) => p.room === save.currentRoom).length;

  return (
    <div className="flex flex-col h-full w-full gap-2">
      {/* Room Switcher Strip — pixel-framed navy tabs */}
      <div className="flex items-center justify-between gap-1.5 px-1 overflow-x-auto no-scrollbar">
        <div className="flex items-center gap-1.5">
          {ROOM_ORDER.map((rid) => {
            const meta = ROOM_META[rid];
            const active = save.currentRoom === rid;
            const hasPoop = save.poops.some((p) => p.room === rid);
            return (
              <button
                key={rid}
                type="button"
                onClick={() => onChangeRoom(rid)}
                className={`relative shrink-0 px-2.5 py-1.5 rounded-lg border-2 border-[#0b1024] font-arcade text-xs sm:text-sm transition-transform active:translate-y-0.5 cursor-pointer ${
                  active
                    ? 'bg-[#ffd026] text-[#0b1024] shadow-[0_3px_0_#9a6f00]'
                    : 'bg-[#1a264d] text-slate-200 hover:bg-[#243466] shadow-[0_3px_0_#0b1024]'
                }`}
              >
                <span className="mr-1">{meta.emoji}</span>
                <span>{meta.shortName}</span>
                {hasPoop && (
                  <span
                    className="absolute -top-1.5 -right-1.5 px-1 rounded bg-[#ef4444] text-[10px] text-white border border-[#0b1024]"
                    title="¡Hay cacas aquí!"
                  >
                    💩
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Quick stage tools */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setToolMode((m) => (m === 'hand' ? 'broom' : 'hand'))}
            className={`px-2.5 py-1.5 rounded-lg border-2 border-[#0b1024] font-arcade text-xs cursor-pointer ${
              toolMode === 'broom'
                ? 'bg-[#52e06b] text-[#0b1024]'
                : 'bg-[#1a264d] text-slate-200 hover:bg-[#243466]'
            }`}
            title="Cambiar entre mano para acariciar o escoba rápida"
          >
            {toolMode === 'broom' ? '🧹 Escoba' : '✋ Mimos'}
          </button>
          <button
            type="button"
            onClick={onQuickSleepToggle}
            className={`px-2.5 py-1.5 rounded-lg border-2 border-[#0b1024] font-arcade text-xs cursor-pointer ${
              save.pet.isSleeping
                ? 'bg-[#6366f1] text-white'
                : 'bg-[#1a264d] text-slate-200 hover:bg-[#243466]'
            }`}
            title="Dormir o despertar"
          >
            {save.pet.isSleeping ? '☀️ Despertar' : '🌙 Siesta'}
          </button>
          {!save.activeVisitor && (
            <button
              type="button"
              onClick={onSummonVisitor}
              className="px-2.5 py-1.5 rounded-lg border-2 border-[#0b1024] bg-[#243870] hover:bg-[#2f478a] text-[#ffd026] font-arcade text-xs cursor-pointer"
              title="Invitar a un Pokémon visitante"
            >
              🐾 Invitar
            </button>
          )}
        </div>
      </div>

      {/* Main Interactive Pixel-Art Viewport */}
      <div className="relative flex-1 min-h-[260px] rounded-2xl border-[3px] border-[#0b1024] bg-[#162040] shadow-[0_6px_0_#0b1024] overflow-hidden">
        <canvas
          ref={canvasRef}
          width={680}
          height={400}
          onPointerDown={handleCanvasPointer}
          className="w-full h-full object-cover select-none cursor-pointer"
          style={{
            imageRendering: 'pixelated',
            filter:
              save.settings.tintFilter === 'warm'
                ? 'sepia(0.16) saturate(1.12)'
                : save.settings.tintFilter === 'retro'
                ? 'contrast(1.08) saturate(1.18)'
                : save.settings.tintFilter === 'pastel'
                ? 'brightness(1.06) saturate(0.9)'
                : save.settings.tintFilter === 'vivid'
                ? 'saturate(1.28)'
                : 'none',
          }}
        />

        {/* In-Scene Pixel Speech Bubble */}
        {speechBubble && (
          <div className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 max-w-[92%] sm:max-w-[78%] z-10 animate-[fadeIn_0.2s_ease-out]">
            <div className="bg-[#fffdf5] text-[#121a33] border-[3px] border-[#0b1024] rounded-xl px-3.5 py-2 shadow-[0_4px_0_#0b1024] text-xs sm:text-sm font-semibold leading-snug text-center">
              <span className="font-arcade text-[#2563eb] mr-1.5">{save.pet.nickname}:</span>
              {speechBubble}
            </div>
          </div>
        )}

        {/* Bottom-left room hint pill (crisp pixel box) */}
        <div className="pointer-events-none absolute bottom-2.5 left-2.5 flex flex-wrap items-center gap-1.5">
          <div className="bg-[#111936]/90 border-2 border-[#0b1024] rounded-lg px-2.5 py-1 text-[11px] text-slate-200 font-medium">
            {ROOM_META[save.currentRoom].emoji} {ROOM_META[save.currentRoom].name}
          </div>
          {roomPoopCount > 0 && (
            <div className="bg-[#ef4444]/95 border-2 border-[#0b1024] rounded-lg px-2.5 py-1 text-[11px] text-white font-bold">
              💩 {roomPoopCount} {roomPoopCount === 1 ? 'caca — ¡tócala!' : 'cacas — ¡tócalas!'}
            </div>
          )}
          {save.activeVisitor && save.activeVisitor.room === save.currentRoom && (
            <div className="bg-[#ffd026] border-2 border-[#0b1024] rounded-lg px-2.5 py-1 text-[11px] text-[#0b1024] font-bold">
              🐾 Visita: {save.activeVisitor.name}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
