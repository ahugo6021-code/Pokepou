import React, { useEffect, useRef, useState } from 'react';
import { loadPokemonSprites, renderPokemonSprite } from '../../../game/sprites';
import { getFitPokemonScale } from '../../../pet/spriteFit';
import { playSfx } from '../../../pokemate/sound';
import {
  drawPixelGoldCoin,
  MinigameResultCard,
  MinigameShell,
  PixelHeartIcon,
} from './minigameTheme';

interface PixelBreakoutGameProps {
  dex: number;
  nickname: string;
  previousBest?: number;
  onFinish: (score: number, coins: number) => void;
  onClose: () => void;
}

interface Brick {
  x: number;
  y: number;
  w: number;
  h: number;
  hp: number;
  maxHp: number;
  color: string;
  hi: string;
  dark: string;
  alive: boolean;
}

interface DropBonus {
  x: number;
  y: number;
  kind: 'coin' | 'wide';
}

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  size: number;
  life: number;
}

const W = 340;
const H = 400;
const WALL_W = 10;
const TOP_WALL_H = 12;
const GRIMER_DEX = 88;

const ROW_PALETTES = [
  { color: '#e04f5f', hi: '#fda4af', dark: '#9f1239' },
  { color: '#f08a35', hi: '#fed7aa', dark: '#9a3412' },
  { color: '#eab320', hi: '#fef08a', dark: '#a16207' },
  { color: '#3bb55d', hi: '#86efac', dark: '#166534' },
  { color: '#3fa9e6', hi: '#bae6fd', dark: '#0369a1' },
];

function createBricks(wave: number): Brick[] {
  const cols = 6;
  const rows = 4 + (wave % 2);
  const pad = 6;
  const innerW = W - WALL_W * 2 - 12;
  const bw = Math.floor((innerW - pad * (cols - 1)) / cols);
  const bh = 20;
  const startX = Math.floor((W - (cols * bw + (cols - 1) * pad)) / 2);
  const list: Brick[] = [];
  for (let r = 0; r < rows; r++) {
    const pal = ROW_PALETTES[r % ROW_PALETTES.length];
    const hp = r === 0 && wave > 1 ? 2 : 1;
    for (let c = 0; c < cols; c++) {
      list.push({
        x: startX + c * (bw + pad),
        y: 36 + r * (bh + 7),
        w: bw,
        h: bh,
        hp,
        maxHp: hp,
        color: pal.color,
        hi: pal.hi,
        dark: pal.dark,
        alive: true,
      });
    }
  }
  return list;
}

export const PixelBreakoutGame: React.FC<PixelBreakoutGameProps> = ({
  previousBest = 0,
  onFinish,
  onClose,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(2);
  const [combo, setCombo] = useState(0);
  const [waveNum, setWaveNum] = useState(1);
  const [ended, setEnded] = useState(false);
  const [shakeTick, setShakeTick] = useState(0);

  const stateRef = useRef({
    paddleX: W / 2,
    prevPaddleX: W / 2,
    paddleW: 84,
    facing: 1,
    wideUntil: 0,
    bounceSquash: 0,
    ballX: W / 2,
    ballY: H - 68,
    vx: 165,
    vy: -225,
    trail: [] as Array<{ x: number; y: number }>,
    wave: 1,
    bricks: createBricks(1),
    drops: [] as DropBonus[],
    sparks: [] as Spark[],
    score: 0,
    lives: 2,
    combo: 0,
    ended: false,
  });

  useEffect(() => {
    void loadPokemonSprites(GRIMER_DEX, false);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const grimerScale = getFitPokemonScale(GRIMER_DEX, 52);
    let raf = 0;
    let last = performance.now();
    const startTs = last;

    const spawnSparks = (x: number, y: number, color: string, count = 8) => {
      for (let i = 0; i < count; i++) {
        const a = (Math.PI * 2 * i) / count + Math.random() * 0.4;
        stateRef.current.sparks.push({
          x,
          y,
          vx: Math.cos(a) * (65 + Math.random() * 85),
          vy: Math.sin(a) * (65 + Math.random() * 85) - 20,
          color,
          size: i % 2 === 0 ? 4 : 3,
          life: 0.42,
        });
      }
    };

    const loop = (now: number) => {
      const dt = Math.min(0.032, (now - last) / 1000);
      last = now;
      const t = (now - startTs) / 1000;
      const st = stateRef.current;

      if (st.bounceSquash > 0) {
        st.bounceSquash = Math.max(0, st.bounceSquash - dt * 5.2);
      }

      if (!st.ended) {
        st.paddleW = now < st.wideUntil ? 114 : 84;
        const dxPaddle = st.paddleX - st.prevPaddleX;
        if (Math.abs(dxPaddle) > 0.6) {
          st.facing = dxPaddle > 0 ? 1 : -1;
        }
        st.prevPaddleX = st.paddleX;

        // Trail
        st.trail.push({ x: st.ballX, y: st.ballY });
        if (st.trail.length > 5) st.trail.shift();

        // Move ball
        st.ballX += st.vx * dt;
        st.ballY += st.vy * dt;

        // Side & top wall collisions
        const minX = WALL_W + 7;
        const maxX = W - WALL_W - 7;
        const minY = TOP_WALL_H + 7;
        if (st.ballX < minX) {
          st.ballX = minX;
          st.vx = Math.abs(st.vx);
          playSfx('tap');
        } else if (st.ballX > maxX) {
          st.ballX = maxX;
          st.vx = -Math.abs(st.vx);
          playSfx('tap');
        }
        if (st.ballY < minY) {
          st.ballY = minY;
          st.vy = Math.abs(st.vy);
          playSfx('tap');
        }

        // Grimer slime pad collision
        const padTop = H - 46;
        const padBottom = H - 22;
        if (
          st.vy > 0 &&
          st.ballY + 7 >= padTop &&
          st.ballY - 7 <= padBottom &&
          st.ballX >= st.paddleX - st.paddleW / 2 - 5 &&
          st.ballX <= st.paddleX + st.paddleW / 2 + 5
        ) {
          const hitNorm = Math.max(-1, Math.min(1, (st.ballX - st.paddleX) / (st.paddleW / 2)));
          const speed = Math.min(370, Math.hypot(st.vx, st.vy) + 4);
          const angle = hitNorm * 1.08;
          st.vx = Math.sin(angle) * speed;
          st.vy = -Math.max(155, Math.cos(angle) * speed);
          st.ballY = padTop - 7;
          st.bounceSquash = 1;
          st.combo = 0;
          setCombo(0);
          spawnSparks(st.ballX, padTop, '#c084fc', 6);
          playSfx('jump');
        }

        // Brick collisions
        let remaining = 0;
        for (const b of st.bricks) {
          if (!b.alive) continue;
          remaining++;
          if (
            st.ballX + 7 > b.x &&
            st.ballX - 7 < b.x + b.w &&
            st.ballY + 7 > b.y &&
            st.ballY - 7 < b.y + b.h
          ) {
            b.hp -= 1;
            const overlapX = Math.min(st.ballX + 7 - b.x, b.x + b.w - (st.ballX - 7));
            const overlapY = Math.min(st.ballY + 7 - b.y, b.y + b.h - (st.ballY - 7));
            if (overlapX < overlapY) st.vx = -st.vx;
            else st.vy = -st.vy;

            if (b.hp <= 0) {
              b.alive = false;
              remaining--;
              st.combo += 1;
              setCombo(st.combo);
              const pts = 10 + Math.min(16, st.combo * 2);
              st.score += pts;
              setScore(st.score);
              spawnSparks(b.x + b.w / 2, b.y + b.h / 2, b.color, 9);
              playSfx(st.combo >= 4 ? 'combo' : 'berry');
              if (Math.random() < 0.24) {
                st.drops.push({
                  x: b.x + b.w / 2,
                  y: b.y + b.h / 2,
                  kind: Math.random() < 0.62 ? 'coin' : 'wide',
                });
              }
            } else {
              spawnSparks(b.x + b.w / 2, b.y + b.h / 2, '#e2e8f0', 5);
              playSfx('tap');
            }
            break;
          }
        }

        // Wave cleared!
        if (remaining === 0) {
          st.wave += 1;
          setWaveNum(st.wave);
          st.score += 50;
          setScore(st.score);
          st.bricks = createBricks(st.wave);
          st.ballX = st.paddleX;
          st.ballY = H - 68;
          st.trail = [];
          st.vy = -Math.min(315, 230 + st.wave * 18);
          spawnSparks(st.paddleX, H - 56, '#fde047', 12);
          playSfx('win');
        }

        // Drops
        for (let i = st.drops.length - 1; i >= 0; i--) {
          const d = st.drops[i];
          d.y += 126 * dt;
          if (
            d.y >= padTop - 8 &&
            d.y <= padBottom + 6 &&
            Math.abs(d.x - st.paddleX) <= st.paddleW / 2 + 10
          ) {
            if (d.kind === 'coin') {
              st.score += 25;
              setScore(st.score);
              spawnSparks(d.x, padTop, '#fde047', 8);
              playSfx('coin');
            } else {
              st.wideUntil = now + 7500;
              spawnSparks(d.x, padTop, '#7dd3fc', 10);
              playSfx('combo');
            }
            st.drops.splice(i, 1);
          } else if (d.y > H + 12) {
            st.drops.splice(i, 1);
          }
        }

        // Bottom miss
        if (st.ballY > H + 12) {
          st.lives -= 1;
          setLives(st.lives);
          st.combo = 0;
          setCombo(0);
          setShakeTick((s) => s + 1);
          if (st.lives <= 0) {
            st.ended = true;
            setEnded(true);
            playSfx('fail');
          } else {
            playSfx('miss');
            st.ballX = st.paddleX;
            st.ballY = H - 68;
            st.trail = [];
            st.vx = (Math.random() > 0.5 ? 1 : -1) * 165;
            st.vy = -225;
          }
        }
      }

      // Sparks update
      for (let i = st.sparks.length - 1; i >= 0; i--) {
        const sp = st.sparks[i];
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        sp.vy += 260 * dt;
        sp.life -= dt;
        if (sp.life <= 0) st.sparks.splice(i, 1);
      }

      // --- 16-BIT PIXEL ART RENDER ---
      ctx.imageSmoothingEnabled = false;

      // 1. Stepped twilight starry sky
      const skyBands = ['#1a1e46', '#232a5e', '#2f3a78', '#3e4c91', '#5162ab'];
      const bandH = Math.ceil(H / skyBands.length);
      for (let i = 0; i < skyBands.length; i++) {
        ctx.fillStyle = skyBands[i];
        ctx.fillRect(0, i * bandH, W, bandH);
      }

      // Twinkling pixel stars
      for (let i = 0; i < 24; i++) {
        const sx = 16 + ((i * 53 + 13) % (W - 32));
        const sy = 18 + ((i * 37 + 9) % (H - 120));
        const twinkle = Math.sin(t * 2.4 + i * 1.7) > 0.25;
        ctx.fillStyle = twinkle ? '#fef08a' : '#c7d2fe';
        ctx.fillRect(sx, sy, twinkle ? 3 : 2, twinkle ? 3 : 2);
      }

      // Distant crescent moon & drifting twilight cloud
      ctx.fillStyle = '#fef3c7';
      ctx.fillRect(W - 56, 28, 18, 18);
      ctx.fillRect(W - 52, 24, 10, 26);
      ctx.fillStyle = '#1a1e46';
      ctx.fillRect(W - 47, 26, 12, 16);

      const cloudX = Math.round(((t * 9) % (W + 70)) - 35);
      ctx.fillStyle = 'rgba(205, 220, 255, 0.22)';
      ctx.fillRect(cloudX, 155, 58, 10);
      ctx.fillRect(cloudX + 10, 149, 34, 8);

      // 2. Ornate 16-bit dungeon stone borders & golden wall torches
      ctx.fillStyle = '#161b36';
      ctx.fillRect(0, 0, WALL_W, H);
      ctx.fillRect(W - WALL_W, 0, WALL_W, H);
      ctx.fillRect(0, 0, W, TOP_WALL_H);
      for (let y = 0; y < H; y += 16) {
        ctx.fillStyle = (y / 16) % 2 === 0 ? '#5c668f' : '#464f73';
        ctx.fillRect(2, y + 1, WALL_W - 4, 13);
        ctx.fillRect(W - WALL_W + 2, y + 1, WALL_W - 4, 13);
        ctx.fillStyle = '#8d98c4';
        ctx.fillRect(2, y + 1, 2, 11);
        ctx.fillRect(W - WALL_W + 2, y + 1, 2, 11);
      }
      for (let x = 0; x < W; x += 20) {
        ctx.fillStyle = (x / 20) % 2 === 0 ? '#5c668f' : '#464f73';
        ctx.fillRect(x + 1, 2, 17, TOP_WALL_H - 4);
        ctx.fillStyle = '#8d98c4';
        ctx.fillRect(x + 1, 2, 15, 2);
      }
      // Subtle floor twilight abyss trim
      ctx.fillStyle = 'rgba(15, 18, 40, 0.5)';
      ctx.fillRect(WALL_W, H - 14, W - WALL_W * 2, 14);

      // 3. Faceted 16-bit crystal/gem bricks
      for (const b of st.bricks) {
        if (!b.alive) continue;
        // Dark crisp pixel outline
        ctx.fillStyle = '#121730';
        ctx.fillRect(b.x - 1, b.y - 1, b.w + 2, b.h + 4);
        // Bottom 3D bevel
        ctx.fillStyle = b.dark;
        ctx.fillRect(b.x, b.y + b.h - 3, b.w, 5);
        // Main face
        ctx.fillStyle = b.color;
        ctx.fillRect(b.x, b.y, b.w, b.h - 2);
        // Bright highlight bar & corner glint
        ctx.fillStyle = b.hi;
        ctx.fillRect(b.x + 2, b.y + 2, b.w - 4, 4);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(b.x + 3, b.y + 2, Math.max(4, Math.floor(b.w * 0.3)), 2);

        if (b.maxHp > 1) {
          // Reinforced crystal steel rivets or cracks
          ctx.fillStyle = b.hp > 1 ? '#f8fafc' : '#1e293b';
          ctx.fillRect(b.x + 4, b.y + b.h - 8, 3, 3);
          ctx.fillRect(b.x + b.w - 7, b.y + b.h - 8, 3, 3);
          if (b.hp === 1) {
            ctx.fillStyle = '#0f172a';
            ctx.fillRect(b.x + Math.floor(b.w / 2) - 1, b.y + 3, 2, 8);
            ctx.fillRect(b.x + Math.floor(b.w / 2) + 1, b.y + 9, 2, 6);
          }
        }
      }

      // 4. Collectible Drops (Spinning Coin & Toxic Cyan Crystal Boost)
      for (const d of st.drops) {
        if (d.kind === 'coin') {
          drawPixelGoldCoin(ctx, d.x, d.y, t * 7 + d.y * 0.05);
        } else {
          const dx = Math.round(d.x);
          const dy = Math.round(d.y);
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(dx - 8, dy - 8, 16, 16);
          ctx.fillStyle = '#0284c7';
          ctx.fillRect(dx - 6, dy - 6, 12, 12);
          ctx.fillStyle = '#7dd3fc';
          ctx.fillRect(dx - 4, dy - 5, 8, 6);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(dx - 3, dy - 1, 6, 2);
          ctx.fillRect(dx - 1, dy - 3, 2, 6);
        }
      }

      // 5. Grimer Bouncy Slime Paddle + Grimer Sprite!
      const isWide = now < st.wideUntil;
      const padLeft = Math.round(st.paddleX - st.paddleW / 2);
      const padTop = H - 36;
      const squashY = st.bounceSquash * 4;
      const stretchX = st.bounceSquash * 5;
      const drawW = st.paddleW + stretchX * 2;
      const drawX = Math.round(st.paddleX - drawW / 2);
      const drawY = Math.round(padTop + squashY * 0.6);

      // Slime cushion base showing exact bounce zone width
      ctx.fillStyle = '#181433';
      ctx.fillRect(drawX - 2, drawY - 2, drawW + 4, 18);
      ctx.fillStyle = isWide ? '#0369a1' : '#581c87';
      ctx.fillRect(drawX, drawY + 4, drawW, 10);
      ctx.fillStyle = isWide ? '#38bdf8' : '#9333ea';
      ctx.fillRect(drawX + 2, drawY, drawW - 4, 10);
      ctx.fillStyle = isWide ? '#bae6fd' : '#d8b4fe';
      ctx.fillRect(drawX + 6, drawY + 1, drawW - 12, 3);
      // Bubbling slime blobs on left/right edges
      ctx.fillStyle = isWide ? '#7dd3fc' : '#a855f7';
      ctx.fillRect(padLeft + 4, drawY - 3, 8, 4);
      ctx.fillRect(padLeft + st.paddleW - 12, drawY - 3, 8, 4);

      // Render Grimer right in the center of the slime pad!
      ctx.save();
      ctx.translate(Math.round(st.paddleX), Math.round(H - 22 + squashY * 0.5));
      ctx.scale(1 + st.bounceSquash * 0.22, 1 - st.bounceSquash * 0.24);
      renderPokemonSprite(
        ctx,
        GRIMER_DEX,
        false,
        0,
        0,
        grimerScale,
        st.facing * 0.55,
        0.5,
        t * 1.4,
        st.bounceSquash > 0.15 ? 'DASH' : 'MOVE',
        0
      );
      ctx.restore();

      // 6. Glowing Pokéball with motion trail
      for (let i = 0; i < st.trail.length; i++) {
        const tr = st.trail[i];
        const alpha = (i + 1) / (st.trail.length + 2) * 0.32;
        ctx.fillStyle = `rgba(192, 132, 252, ${alpha})`;
        ctx.fillRect(Math.round(tr.x - 4), Math.round(tr.y - 4), 8, 8);
      }

      const bx = Math.round(st.ballX);
      const by = Math.round(st.ballY);
      ctx.fillStyle = '#121730';
      ctx.fillRect(bx - 7, by - 7, 14, 14);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(bx - 5, by - 5, 10, 5);
      ctx.fillStyle = '#fca5a5';
      ctx.fillRect(bx - 4, by - 4, 4, 2);
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(bx - 5, by + 1, 10, 4);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(bx - 5, by, 10, 1);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(bx - 1, by - 1, 3, 3);

      // 7. Particle sparks
      for (const sp of st.sparks) {
        ctx.fillStyle = '#121730';
        ctx.fillRect(Math.round(sp.x) - 1, Math.round(sp.y) - 1, sp.size + 2, sp.size + 2);
        ctx.fillStyle = sp.color;
        ctx.fillRect(Math.round(sp.x), Math.round(sp.y), sp.size, sp.size);
      }

      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  const handlePointer = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * W;
    const hw = stateRef.current.paddleW / 2;
    stateRef.current.paddleX = Math.max(WALL_W + hw + 2, Math.min(W - WALL_W - hw - 2, x));
  };

  const coinsEarned = Math.max(1, Math.min(10, Math.floor(score / 65) + 1));

  return (
    <MinigameShell
      title="Rompeladrillos"
      subtitle="Desliza a Grimer para rebotar la Pokéball y romper los cristales"
      badgeText={`${score} pts`}
      badgeAlert={lives <= 1}
      shakeTick={shakeTick}
      maxWidthClass="max-w-[400px]"
      onClose={onClose}
    >
      <div className="relative p-3 bg-[#1a1e46] flex flex-col items-center gap-2">
        <div className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-xl bg-[#252c61] border-2 border-[#465394] text-xs font-pixel text-white">
          <div className="flex items-center gap-1.5">
            {Array.from({ length: 2 }).map((_, i) => (
              <PixelHeartIcon key={i} active={i < lives} size={16} />
            ))}
          </div>
          <span className="text-[#fde047] font-num font-bold">
            {combo >= 3 ? `Combo x${combo} · Oleada ${waveNum}` : `Oleada ${waveNum} · Grimer`}
          </span>
        </div>

        <canvas
          ref={canvasRef}
          width={W}
          height={H}
          onPointerDown={handlePointer}
          onPointerMove={handlePointer}
          className="w-full max-w-[340px] aspect-[340/400] rounded-xl border-2 border-[#465394] pixelated touch-none cursor-ew-resize shadow-[0_6px_0_#10132e]"
        />

        {ended && (
          <div className="absolute inset-0 bg-[#141938]/82 flex items-center justify-center p-4 z-20">
            <MinigameResultCard
              headline="¡Buena partida!"
              score={score}
              previousBest={previousBest}
              coins={coinsEarned}
              detailLine="¡Atrapa cristales azules para ensanchar a Grimer!"
              onClaim={() => onFinish(score, coinsEarned)}
            />
          </div>
        )}
      </div>

      <div className="px-4 py-2.5 bg-[#fbf4e3] border-t-2 border-[#e2d2b0] text-center text-[11px] font-pixel font-bold text-[#5e544a]">
        Desliza a Grimer con 1 dedo · Bloques grises resisten 2 golpes
      </div>
    </MinigameShell>
  );
};
