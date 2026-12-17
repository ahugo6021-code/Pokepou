import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { loadPokemonSprites, renderPokemonSprite } from '../../../game/sprites';
import { getFitPokemonScale } from '../../../pet/spriteFit';
import { playSfx } from '../../../pokemate/sound';
import { MinigameResultCard, MinigameShell } from './minigameTheme';

interface GlassBridgeGameProps {
  dex: number;
  nickname: string;
  previousBest?: number;
  onFinish: (score: number, coins: number) => void;
  onClose: () => void;
}

interface BridgeRow {
  rowNum: number;
  safeSide: 0 | 1; // 100% independently random per row!
  state: 'unknown' | 'safe_left' | 'safe_right' | 'broken_left' | 'broken_right';
}

interface CrystalShard {
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  color: string;
  life: number;
}

function makeFreshRow(rowNum: number): BridgeRow {
  return {
    rowNum,
    safeSide: Math.random() < 0.5 ? 0 : 1,
    state: 'unknown',
  };
}

/**
 * Full 16-bit Pixel-Art Crystal Bridge Minigame:
 * Stepped twilight starry sky, drifting pixel clouds, ornate golden-lantern bridge rails,
 * faceted sparkling cyan crystal tiles in perspective, animated jumping Pokémon,
 * and pixel crystal-shatter physics on fragile tiles!
 */
export const GlassBridgeGame: React.FC<GlassBridgeGameProps> = ({
  dex,
  nickname,
  previousBest = 0,
  onFinish,
  onClose,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [steps, setSteps] = useState(0);
  const [phase, setPhase] = useState<'choose' | 'jumping' | 'fallen'>('choose');
  const [stepClock, setStepClock] = useState(3.4);
  const [shakeTick, setShakeTick] = useState(0);
  const [showResult, setShowResult] = useState(false);

  // Mutable animation engine state kept in ref for crisp 60fps canvas rendering
  const engineRef = useRef({
    rows: [
      makeFreshRow(1),
      makeFreshRow(2),
      makeFreshRow(3),
      makeFreshRow(4),
      makeFreshRow(5),
    ] as BridgeRow[],
    phase: 'choose' as 'choose' | 'jumping' | 'scrolling' | 'fallen',
    petLane: 0.5, // 0 = left tile, 0.5 = center start platform, 1 = right tile
    fromLane: 0.5,
    toLane: 0.5,
    animT: 0,
    scrollOffset: 0,
    fallY: 0,
    fallRot: 0,
    shards: [] as CrystalShard[],
    sparkles: [] as CrystalShard[],
    steps: 0,
  });

  useEffect(() => {
    void loadPokemonSprites(dex, false);
  }, [dex]);

  // Row geometry helper (slot 0 = current active row nearest player; slot 4 = farthest visible row)
  const getRowGeom = (slot: number, W: number) => {
    // slot goes from -0.2 (scrolling off bottom) up to 4.5 (horizon)
    const t = Math.max(0, Math.min(1, slot / 4.2));
    const y = 258 - slot * 44 + slot * slot * 1.8;
    const bridgeHalfW = 136 - t * 52;
    const tileH = Math.max(20, Math.round(36 - t * 14));
    const gap = Math.max(8, Math.round(16 - t * 6));
    const tileW = Math.round(bridgeHalfW - gap / 2);
    const leftX = Math.round(W / 2 - gap / 2 - tileW);
    const rightX = Math.round(W / 2 + gap / 2);
    return { y: Math.round(y), tileW, tileH, leftX, rightX, bridgeHalfW: Math.round(bridgeHalfW) };
  };

  const triggerStep = useCallback((side: 0 | 1) => {
    const eng = engineRef.current;
    if (eng.phase !== 'choose') return;

    const current = eng.rows[0];
    eng.fromLane = eng.petLane;
    eng.toLane = side;
    eng.animT = 0;

    if (side === current.safeSide) {
      playSfx(eng.steps >= 3 ? 'combo' : 'jump');
      current.state = side === 0 ? 'safe_left' : 'safe_right';
      eng.phase = 'jumping';
      eng.steps += 1;
      setSteps(eng.steps);
      setPhase('jumping');

      // Spawn golden-cyan pixel sparkles on landing tile
      const g = getRowGeom(0, 380);
      const cx = side === 0 ? g.leftX + g.tileW / 2 : g.rightX + g.tileW / 2;
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        eng.sparkles.push({
          x: cx,
          y: g.y + g.tileH / 2,
          vx: Math.cos(a) * (45 + Math.random() * 55),
          vy: Math.sin(a) * (35 + Math.random() * 45) - 30,
          w: 4,
          h: 4,
          color: i % 2 === 0 ? '#fde68a' : '#7ef9ff',
          life: 0.55,
        });
      }
    } else {
      playSfx('fail');
      setShakeTick((n) => n + 1);
      current.state = side === 0 ? 'broken_left' : 'broken_right';
      eng.phase = 'fallen';
      eng.fallY = 0;
      eng.fallRot = 0;
      setPhase('fallen');
      window.setTimeout(() => setShowResult(true), 600);

      // Shatter fragile crystal into sparkling 16-bit glass shards!
      const g = getRowGeom(0, 380);
      const tileX = side === 0 ? g.leftX : g.rightX;
      for (let i = 0; i < 20; i++) {
        eng.shards.push({
          x: tileX + Math.random() * g.tileW,
          y: g.y + Math.random() * g.tileH,
          vx: (Math.random() - 0.5) * 180,
          vy: -60 + Math.random() * 110,
          w: 4 + Math.floor(Math.random() * 5),
          h: 4 + Math.floor(Math.random() * 5),
          color: i % 3 === 0 ? '#ffffff' : i % 3 === 1 ? '#8be9fd' : '#38bdf8',
          life: 1.1,
        });
      }
    }
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') triggerStep(0);
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') triggerStep(1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [triggerStep]);

  // Decision clock: hesitating too long cracks the tile under your feet!
  useEffect(() => {
    if (phase !== 'choose') return;
    const limit = Math.max(2.1, 3.4 - steps * 0.14);
    setStepClock(limit);
    const iv = window.setInterval(() => {
      setStepClock((prev) => {
        const next = Math.max(0, +(prev - 0.1).toFixed(1));
        if (next <= 0) {
          window.clearInterval(iv);
          const eng = engineRef.current;
          if (eng.phase === 'choose') {
            const wrongSide: 0 | 1 = eng.rows[0].safeSide === 0 ? 1 : 0;
            triggerStep(wrongSide);
          }
        }
        return next;
      });
    }, 100);
    return () => window.clearInterval(iv);
  }, [phase, steps, triggerStep]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = 380;
    const H = 370;
    const petScale = getFitPokemonScale(dex, 60);

    let raf = 0;
    let lastTs = performance.now();
    const startTs = lastTs;

    const drawCrystalTile = (
      x: number,
      y: number,
      w: number,
      h: number,
      variant: 'idle' | 'active' | 'safe' | 'broken',
      t: number,
      rowNum: number,
      side: 0 | 1
    ) => {
      if (variant === 'broken') {
        // Empty dark outline frame with jagged broken corner shards left behind
        ctx.fillStyle = '#252947';
        ctx.fillRect(x, y, w, 3);
        ctx.fillRect(x, y + h - 3, w, 3);
        ctx.fillRect(x, y, 3, h);
        ctx.fillRect(x + w - 3, y, 3, h);
        // Jagged crystal splinters clinging to corners
        ctx.fillStyle = '#7dd3fc';
        ctx.fillRect(x + 3, y + 3, 8, 5);
        ctx.fillRect(x + w - 11, y + h - 8, 8, 5);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(x + 3, y + 3, 4, 2);
        return;
      }

      // 3D beveled thickness under crystal panel
      const depth = Math.max(4, Math.round(h * 0.22));
      ctx.fillStyle = '#182442';
      ctx.fillRect(x - 2, y - 2, w + 4, h + depth + 4);

      if (variant === 'safe') {
        ctx.fillStyle = '#267855';
        ctx.fillRect(x, y + h, w, depth);
        ctx.fillStyle = '#5eead4';
        ctx.fillRect(x, y, w, h);
        ctx.fillStyle = '#99f6e4';
        ctx.fillRect(x + 3, y + 3, w - 6, h - 6);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(x + 6, y + 5, Math.round(w * 0.4), 3);
        return;
      }

      // Faceted 16-bit crystal glass panel
      const pulse = variant === 'active' && Math.sin(t * 5 + side) > 0;
      ctx.fillStyle = variant === 'active' ? '#337cb0' : '#2a5a8a';
      ctx.fillRect(x, y + h, w, depth);

      // Base translucent crystal tone
      ctx.fillStyle = variant === 'active' ? '#6cd4f5' : '#4fa6d6';
      ctx.fillRect(x, y, w, h);

      // Inner lighter glass face
      ctx.fillStyle = variant === 'active' ? '#9be7ff' : '#7ac7ed';
      ctx.fillRect(x + 3, y + 3, w - 6, h - 6);

      // Faceted darker bottom-right corner shade
      ctx.fillStyle = variant === 'active' ? '#58c0e6' : '#4093c4';
      ctx.fillRect(x + Math.round(w * 0.55), y + Math.round(h * 0.5), Math.round(w * 0.45) - 3, Math.round(h * 0.5) - 3);

      // Crisp 16-bit diagonal shine streaks!
      ctx.fillStyle = '#e8fbff';
      ctx.fillRect(x + 6, y + 4, Math.round(w * 0.36), 3);
      ctx.fillRect(x + 12, y + 8, Math.round(w * 0.22), 2);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(x + 6, y + 4, 10, 2);

      // Subtle golden pixel corner brackets on the active selectable pair
      if (variant === 'active') {
        ctx.fillStyle = pulse ? '#fef08a' : '#f4c454';
        ctx.fillRect(x - 2, y - 2, 10, 3);
        ctx.fillRect(x - 2, y - 2, 3, 10);
        ctx.fillRect(x + w - 8, y - 2, 10, 3);
        ctx.fillRect(x + w - 1, y - 2, 3, 10);
        ctx.fillRect(x - 2, y + h - 1, 10, 3);
        ctx.fillRect(x + w - 8, y + h - 1, 10, 3);

        // Crisp pixel directional label inside active tile
        ctx.fillStyle = '#183754';
        ctx.font = 'bold 11px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(side === 0 ? '◀ IZQ' : 'DER ▶', x + Math.round(w / 2), y + Math.round(h / 2) + 4);
      } else {
        // Subtle sparkle pixel twinkle on upcoming crystals
        if (((Math.floor(t * 3) + rowNum + side) % 4) === 0) {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(x + w - 12, y + 6, 3, 3);
        }
      }
    };

    const loop = (now: number) => {
      const dt = Math.min(0.04, (now - lastTs) / 1000);
      lastTs = now;
      const t = (now - startTs) / 1000;
      const eng = engineRef.current;

      // Advance jump / scroll / fall animation state machine
      if (eng.phase === 'jumping') {
        eng.animT += dt * 3.4;
        eng.petLane = eng.fromLane + (eng.toLane - eng.fromLane) * Math.min(1, eng.animT);
        if (eng.animT >= 1) {
          eng.petLane = eng.toLane;
          eng.phase = 'scrolling';
          eng.scrollOffset = 0;
        }
      } else if (eng.phase === 'scrolling') {
        eng.scrollOffset += dt * 4.2;
        if (eng.scrollOffset >= 1) {
          eng.scrollOffset = 0;
          eng.rows = [
            ...eng.rows.slice(1),
            makeFreshRow(eng.rows[eng.rows.length - 1].rowNum + 1),
          ];
          eng.phase = 'choose';
          setPhase('choose');
        }
      } else if (eng.phase === 'fallen') {
        eng.animT = Math.min(1, eng.animT + dt * 4);
        eng.petLane = eng.fromLane + (eng.toLane - eng.fromLane) * eng.animT;
        if (eng.animT >= 0.45) {
          eng.fallY += 290 * dt;
          eng.fallRot += 4.5 * dt;
        }
      }

      // Update shards & sparkles
      for (let i = eng.shards.length - 1; i >= 0; i--) {
        const s = eng.shards[i];
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.vy += 460 * dt;
        s.life -= dt;
        if (s.life <= 0) eng.shards.splice(i, 1);
      }
      for (let i = eng.sparkles.length - 1; i >= 0; i--) {
        const s = eng.sparkles[i];
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.life -= dt;
        if (s.life <= 0) eng.sparkles.splice(i, 1);
      }

      ctx.imageSmoothingEnabled = false;

      // 1. STEPPED 16-BIT TWILIGHT SKY (NO smooth blurry gradients!)
      const skyBands = ['#1a1e46', '#252c61', '#343f7e', '#48569c', '#6375bd', '#899cd8'];
      const bh = Math.ceil(H / skyBands.length);
      for (let i = 0; i < skyBands.length; i++) {
        ctx.fillStyle = skyBands[i];
        ctx.fillRect(0, i * bh, W, bh);
      }

      // Twinkling pixel stars in upper sky
      for (let i = 0; i < 24; i++) {
        const sx = (i * 53 + 17) % (W - 12);
        const sy = (i * 29 + 11) % 150;
        const twinkle = Math.sin(t * 2.5 + i * 1.9) > 0.2;
        ctx.fillStyle = twinkle ? '#fef08a' : '#c7d2fe';
        ctx.fillRect(sx, sy, twinkle ? 3 : 2, twinkle ? 3 : 2);
      }

      // Crescent pixel moon top-right
      ctx.fillStyle = '#fef3c7';
      ctx.fillRect(W - 58, 22, 22, 22);
      ctx.fillRect(W - 54, 18, 14, 30);
      ctx.fillRect(W - 62, 26, 30, 14);
      ctx.fillStyle = '#1a1e46';
      ctx.fillRect(W - 48, 20, 16, 18);

      // Drifting 16-bit pixel clouds
      for (let i = 0; i < 4; i++) {
        const cx = Math.round(((i * 115 + t * (8 + i * 2)) % (W + 80)) - 40);
        const cy = 62 + i * 34;
        ctx.fillStyle = 'rgba(205, 220, 255, 0.32)';
        ctx.fillRect(cx, cy + 6, 56, 8);
        ctx.fillStyle = 'rgba(240, 246, 255, 0.45)';
        ctx.fillRect(cx + 4, cy, 46, 8);
        ctx.fillRect(cx + 12, cy - 5, 28, 6);
      }

      // 2. ORNATE BRIDGE SIDE BEAMS & GOLDEN LANTERNS IN PERSPECTIVE
      const farG = getRowGeom(4.4, W);
      const nearG = getRowGeom(-0.6, W);

      // Left & right stepped dark-iron + gold bridge rails
      for (let step = 0; step <= 28; step++) {
        const p = step / 28;
        const y = Math.round(farG.y + (nearG.y - farG.y) * p);
        const halfW = Math.round(farG.bridgeHalfW + (nearG.bridgeHalfW - farG.bridgeHalfW) * p) + 12;
        const lx = W / 2 - halfW;
        const rx = W / 2 + halfW;
        // Left rail
        ctx.fillStyle = '#1a1d36';
        ctx.fillRect(lx - 4, y - 4, 10, 10);
        ctx.fillStyle = '#6f779e';
        ctx.fillRect(lx - 2, y - 2, 6, 6);
        // Right rail
        ctx.fillStyle = '#1a1d36';
        ctx.fillRect(rx - 6, y - 4, 10, 10);
        ctx.fillStyle = '#6f779e';
        ctx.fillRect(rx - 4, y - 2, 6, 6);
      }

      // Golden pixel rail posts & glowing lanterns at each row
      for (let slot = 4; slot >= 0; slot--) {
        const effSlot = slot - eng.scrollOffset;
        const g = getRowGeom(effSlot, W);
        const postL = W / 2 - g.bridgeHalfW - 14;
        const postR = W / 2 + g.bridgeHalfW + 8;

        for (const pxPos of [postL, postR]) {
          // Stepped pixel halo
          ctx.fillStyle = 'rgba(254, 240, 138, 0.22)';
          ctx.fillRect(pxPos - 5, g.y - 17, 16, 16);
          // Iron post + warm golden lantern
          ctx.fillStyle = '#1a1d36';
          ctx.fillRect(pxPos, g.y - 12, 6, 18);
          ctx.fillStyle = '#f4c454';
          ctx.fillRect(pxPos + 1, g.y - 11, 4, 6);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(pxPos + 2, g.y - 10, 2, 3);
        }
      }

      // 3. DRAW CRYSTAL ROWS (far to near so perspective overlaps cleanly!)
      for (let i = eng.rows.length - 1; i >= 0; i--) {
        const row = eng.rows[i];
        const effSlot = i - eng.scrollOffset;
        if (effSlot < -0.7) continue;
        const g = getRowGeom(effSlot, W);

        const isCurrent = i === 0 && eng.phase === 'choose';
        const leftState =
          row.state === 'broken_left'
            ? 'broken'
            : row.state === 'safe_left'
            ? 'safe'
            : isCurrent
            ? 'active'
            : 'idle';
        const rightState =
          row.state === 'broken_right'
            ? 'broken'
            : row.state === 'safe_right'
            ? 'safe'
            : isCurrent
            ? 'active'
            : 'idle';

        drawCrystalTile(g.leftX, g.y, g.tileW, g.tileH, leftState, t, row.rowNum, 0);
        drawCrystalTile(g.rightX, g.y, g.tileW, g.tileH, rightState, t, row.rowNum, 1);
      }

      // 4. STARTING / STANDING STONE LEDGE AT BOTTOM
      const ledgeY = 314;
      ctx.fillStyle = '#252947';
      ctx.fillRect(W / 2 - 144, ledgeY - 2, 288, 36);
      ctx.fillStyle = '#6c7296';
      ctx.fillRect(W / 2 - 142, ledgeY, 284, 32);
      ctx.fillStyle = '#9aa1c7';
      ctx.fillRect(W / 2 - 138, ledgeY + 2, 276, 8);
      ctx.fillStyle = '#f4c454';
      ctx.fillRect(W / 2 - 142, ledgeY + 26, 284, 4);

      // 5. POKÉMON POSITION & JUMP ARC
      const curG = getRowGeom(0 - eng.scrollOffset, W);
      const laneToX = (lane: number) => {
        if (lane <= 0.05) return curG.leftX + curG.tileW / 2;
        if (lane >= 0.95) return curG.rightX + curG.tileW / 2;
        return W / 2;
      };
      const startX = laneToX(eng.fromLane);
      const endX = laneToX(eng.toLane);
      const petX =
        eng.phase === 'jumping' || eng.phase === 'fallen'
          ? startX + (endX - startX) * Math.min(1, eng.animT)
          : laneToX(eng.petLane);

      let petBaseY = ledgeY + 14;
      let jumpArcY = 0;
      if (eng.phase === 'jumping') {
        const p = Math.min(1, eng.animT);
        petBaseY = ledgeY + 14 + (curG.y + curG.tileH * 0.65 - (ledgeY + 14)) * p;
        jumpArcY = -Math.sin(p * Math.PI) * 44;
      } else if (eng.phase === 'scrolling') {
        petBaseY = curG.y + curG.tileH * 0.65;
      } else if (eng.phase === 'fallen') {
        const p = Math.min(1, eng.animT);
        petBaseY = ledgeY + 14 + (curG.y + curG.tileH * 0.65 - (ledgeY + 14)) * p + eng.fallY;
        jumpArcY = -Math.sin(p * Math.PI) * 28;
      }

      // Shadow when standing on ledge or safe tile
      if (eng.phase !== 'fallen') {
        ctx.fillStyle = 'rgba(20, 26, 54, 0.35)';
        ctx.beginPath();
        ctx.ellipse(petX, petBaseY + 2, 24, 6, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Draw Pokémon cleanly centered & never clipped!
      ctx.save();
      ctx.translate(Math.round(petX), Math.round(petBaseY + jumpArcY));
      if (eng.phase === 'fallen' && eng.fallY > 2) {
        ctx.rotate(eng.fallRot);
      }
      renderPokemonSprite(
        ctx,
        dex,
        false,
        0,
        0,
        petScale,
        0,
        -1, // Facing forward along the crystal path!
        t * (eng.phase === 'jumping' ? 2.2 : 1.0),
        eng.phase === 'jumping' ? 'MOVE' : 'IDLE',
        0
      );
      ctx.restore();

      // 6. SHATTERED CRYSTAL SHARDS & SPARKLES
      for (const s of eng.shards) {
        ctx.fillStyle = '#182442';
        ctx.fillRect(Math.round(s.x) - 1, Math.round(s.y) - 1, s.w + 2, s.h + 2);
        ctx.fillStyle = s.color;
        ctx.fillRect(Math.round(s.x), Math.round(s.y), s.w, s.h);
      }
      for (const s of eng.sparkles) {
        ctx.fillStyle = s.color;
        ctx.fillRect(Math.round(s.x), Math.round(s.y), s.w, s.h);
      }

      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [dex]);

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (phase !== 'choose') return;
    const rect = e.currentTarget.getBoundingClientRect();
    const rx = (e.clientX - rect.left) / rect.width;
    triggerStep(rx < 0.5 ? 0 : 1);
  };

  // Tightly balanced coin payout: 1 to 9 coins max
  const coinsEarned = steps === 0 ? 1 : Math.min(9, 1 + Math.floor(steps * 1.15));

  return (
    <MinigameShell
      title="Puente de Cristal"
      subtitle={`Decide antes de que ceda el cristal (${stepClock.toFixed(1)}s) con ${nickname}`}
      badgeText={`Pasos: ${steps}`}
      badgeAlert={phase === 'choose' && stepClock <= 1.2}
      shakeTick={shakeTick}
      maxWidthClass="max-w-[420px]"
      onClose={onClose}
    >
      {/* Crisp 16-Bit Pixel-Art Crystal Bridge Canvas */}
      <div className="relative bg-[#1a1e46] flex justify-center">
        <canvas
          ref={canvasRef}
          width={380}
          height={370}
          onClick={handleCanvasClick}
          className="w-full max-w-[380px] aspect-[380/370] pixelated block cursor-pointer"
        />

        {showResult && (
          <div className="absolute inset-0 z-30 bg-[#1c203b]/80 flex items-center justify-center p-4">
            <MinigameResultCard
              headline="¡CRAC! Cristal roto"
              score={steps}
              scoreUnit={steps === 1 ? 'paso' : 'pasos'}
              previousBest={previousBest}
              coins={coinsEarned}
              onClaim={() => onFinish(steps, coinsEarned)}
            />
          </div>
        )}
      </div>

      <div className="p-3 bg-[#fbf4e3] border-t-2 border-[#e2d2b0] grid grid-cols-2 gap-3">
        <button
          type="button"
          disabled={phase !== 'choose'}
          onClick={() => triggerStep(0)}
          className="h-11 rounded-xl cozy-blue-btn disabled:opacity-50 font-pixel font-bold text-sm inline-flex items-center justify-center gap-1 cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4" /> Cristal Izquierdo
        </button>
        <button
          type="button"
          disabled={phase !== 'choose'}
          onClick={() => triggerStep(1)}
          className="h-11 rounded-xl cozy-green-btn disabled:opacity-50 font-pixel font-bold text-sm inline-flex items-center justify-center gap-1 cursor-pointer"
        >
          Cristal Derecho <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </MinigameShell>
  );
};
