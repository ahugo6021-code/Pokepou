import React, { useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowUp } from 'lucide-react';
import { loadPokemonSprites, renderPokemonSprite } from '../../../game/sprites';
import { getFitPokemonScale } from '../../../pet/spriteFit';
import { playSfx } from '../../../pokemate/sound';
import {
  drawCozySkyAndMountains,
  drawPixelDirtCliffGround,
  drawPixelGoldCoin,
  drawPixelPineTree,
  drawPixelPurpleBerry,
  drawPixelRoundTree,
  MinigameResultCard,
  MinigameShell,
} from './minigameTheme';

interface ObstacleRunnerGameProps {
  dex: number;
  nickname: string;
  previousBest?: number;
  onFinish: (score: number, coins: number) => void;
  onClose: () => void;
}

interface Obstacle {
  x: number;
  kind: 'rock' | 'bush' | 'branch';
  w: number;
  h: number;
}

interface Collectible {
  x: number;
  y: number;
  kind: 'berry' | 'coin';
  collected: boolean;
}

export const ObstacleRunnerGame: React.FC<ObstacleRunnerGameProps> = ({
  dex,
  nickname,
  previousBest = 0,
  onFinish,
  onClose,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [score, setScore] = useState(0);
  const [ended, setEnded] = useState(false);
  const [shakeTick, setShakeTick] = useState(0);

  const controlsRef = useRef({ jumpQueued: false, ducking: false });

  useEffect(() => {
    void loadPokemonSprites(dex, false);
  }, [dex]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowUp' || e.key === ' ' || e.key === 'w' || e.key === 'W') {
        e.preventDefault();
        controlsRef.current.jumpQueued = true;
      }
      if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        e.preventDefault();
        controlsRef.current.ducking = true;
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        controlsRef.current.ducking = false;
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = 420;
    const H = 256;
    const GROUND_Y = 194;
    const PLAYER_X = 76;
    const petScale = getFitPokemonScale(dex, 50);

    let py = GROUND_Y;
    let vy = 0;
    let dist = 0;
    let bonusPts = 0;
    let lastScore = 0;
    let spawnTimer = 1.05;
    let collectTimer = 1.6;
    let isOver = false;
    const obstacles: Obstacle[] = [];
    const collectibles: Collectible[] = [];

    let raf = 0;
    let lastTs = performance.now();
    const startTs = lastTs;

    const loop = (now: number) => {
      const dt = Math.min(0.04, (now - lastTs) / 1000);
      lastTs = now;
      const elapsed = (now - startTs) / 1000;
      const speed = Math.min(520, 250 + elapsed * 14.5);

      if (!isOver) {
        dist += speed * dt;
        const sc = Math.floor(dist / 16) + bonusPts;
        if (sc !== lastScore) {
          lastScore = sc;
          setScore(sc);
        }

        const isGrounded = py >= GROUND_Y - 1;
        if (controlsRef.current.jumpQueued && isGrounded) {
          vy = -540;
          controlsRef.current.jumpQueued = false;
          playSfx('jump');
        } else {
          controlsRef.current.jumpQueued = false;
        }

        vy += 1720 * dt;
        py = Math.min(GROUND_Y, py + vy * dt);
        if (py >= GROUND_Y) vy = 0;

        spawnTimer -= dt;
        if (spawnTimer <= 0) {
          const r = Math.random();
          if (r < 0.34) {
            obstacles.push({ x: W + 24, kind: 'rock', w: 34, h: 30 });
          } else if (r < 0.68) {
            obstacles.push({ x: W + 24, kind: 'bush', w: 38, h: 30 });
          } else {
            obstacles.push({ x: W + 24, kind: 'branch', w: 58, h: 32 });
          }
          spawnTimer = Math.max(0.52, 1.18 - elapsed * 0.032) + Math.random() * 0.32;
        }

        collectTimer -= dt;
        if (collectTimer <= 0) {
          const high = Math.random() < 0.55;
          collectibles.push({
            x: W + 24,
            y: high ? GROUND_Y - 56 : GROUND_Y - 22,
            kind: Math.random() < 0.65 ? 'berry' : 'coin',
            collected: false,
          });
          collectTimer = 1.2 + Math.random() * 1.1;
        }

        const ducking = controlsRef.current.ducking && py >= GROUND_Y - 2;
        const pTop = ducking ? py - 24 : py - 42;
        const pBottom = py - 4;
        const pLeft = PLAYER_X - 14;
        const pRight = PLAYER_X + 14;

        for (let i = obstacles.length - 1; i >= 0; i--) {
          const ob = obstacles[i];
          ob.x -= speed * dt;

          const oLeft = ob.x + 5;
          const oRight = ob.x + ob.w - 5;
          const oTop = ob.kind === 'branch' ? GROUND_Y - 64 : GROUND_Y - ob.h + 5;
          const oBottom = ob.kind === 'branch' ? GROUND_Y - 30 : GROUND_Y;

          if (pRight > oLeft && pLeft < oRight && pBottom > oTop && pTop < oBottom) {
            isOver = true;
            setShakeTick((n) => n + 1);
            setEnded(true);
            playSfx('fail');
          }

          if (ob.x + ob.w < -24) obstacles.splice(i, 1);
        }

        for (let i = collectibles.length - 1; i >= 0; i--) {
          const c = collectibles[i];
          c.x -= speed * dt;
          if (
            !c.collected &&
            Math.abs(c.x - PLAYER_X) < 24 &&
            Math.abs(c.y - (py - 22)) < 26
          ) {
            c.collected = true;
            bonusPts += c.kind === 'coin' ? 20 : 12;
            playSfx(c.kind === 'coin' ? 'coin' : 'berry');
          }
          if (c.collected || c.x < -20) collectibles.splice(i, 1);
        }
      }

      // 1. Cozy layered sky, fluffy clouds & distant misty mountains (matching reference!)
      ctx.imageSmoothingEnabled = false;
      drawCozySkyAndMountains(ctx, W, GROUND_Y - 8, dist);

      // 2. Parallax pine & round forest trees along the meadow horizon
      for (let i = 0; i < 4; i++) {
        const tx =
          ((((i * 126 + 44 - dist * 0.42) % (W + 110)) + (W + 110)) % (W + 110)) - 55;
        if (i % 2 === 0) {
          drawPixelPineTree(ctx, tx, GROUND_Y - 6, 0.95);
        } else {
          drawPixelRoundTree(ctx, tx, GROUND_Y - 4, 0.92);
        }
      }

      // 3. Textured dirt path, grass tuft rim & rocky brown cliff face
      drawPixelDirtCliffGround(ctx, W, H, GROUND_Y, dist);

      // 4. Collectible purple berries & spinning golden coins
      for (const c of collectibles) {
        const bob = Math.sin(elapsed * 5 + c.x * 0.05) * 3;
        if (c.kind === 'berry') {
          drawPixelPurpleBerry(ctx, c.x, c.y + bob);
        } else {
          drawPixelGoldCoin(ctx, c.x, c.y + bob, elapsed * 5 + c.x * 0.03);
        }
      }

      // 5. Shaded 16-bit obstacles (mossy boulder, thorny bush, overhanging leafy bough)
      for (const ob of obstacles) {
        const ox = Math.round(ob.x);
        if (ob.kind === 'rock') {
          // Ground shadow
          ctx.fillStyle = 'rgba(72, 46, 22, 0.34)';
          ctx.fillRect(ox - 2, GROUND_Y + 1, 36, 5);
          // Outlined faceted pixel boulder with moss
          ctx.fillStyle = '#2d3345';
          ctx.fillRect(ox + 2, GROUND_Y - 26, 28, 26);
          ctx.fillRect(ox + 6, GROUND_Y - 30, 20, 6);
          ctx.fillStyle = '#6c7482';
          ctx.fillRect(ox + 4, GROUND_Y - 24, 24, 22);
          ctx.fillRect(ox + 8, GROUND_Y - 28, 16, 6);
          ctx.fillStyle = '#9aa3b2';
          ctx.fillRect(ox + 6, GROUND_Y - 26, 12, 12);
          ctx.fillStyle = '#c4ccd9';
          ctx.fillRect(ox + 8, GROUND_Y - 26, 7, 5);
          // Moss tufts
          ctx.fillStyle = '#539e48';
          ctx.fillRect(ox + 4, GROUND_Y - 8, 8, 5);
          ctx.fillRect(ox + 18, GROUND_Y - 24, 6, 4);
        } else if (ob.kind === 'bush') {
          ctx.fillStyle = 'rgba(72, 46, 22, 0.34)';
          ctx.fillRect(ox - 2, GROUND_Y + 1, 40, 5);
          // Layered pixel leafy bush with thorns
          ctx.fillStyle = '#1d4d25';
          ctx.fillRect(ox + 2, GROUND_Y - 26, 32, 26);
          ctx.fillRect(ox + 8, GROUND_Y - 30, 20, 6);
          ctx.fillStyle = '#368740';
          ctx.fillRect(ox + 4, GROUND_Y - 24, 28, 22);
          ctx.fillRect(ox + 10, GROUND_Y - 28, 16, 6);
          ctx.fillStyle = '#67ba57';
          ctx.fillRect(ox + 6, GROUND_Y - 24, 18, 10);
          ctx.fillStyle = '#a4e372';
          ctx.fillRect(ox + 10, GROUND_Y - 26, 10, 4);
          // Little thorns & red berries
          ctx.fillStyle = '#d9b56c';
          ctx.fillRect(ox + 12, GROUND_Y - 14, 3, 3);
          ctx.fillRect(ox + 22, GROUND_Y - 18, 3, 3);
          ctx.fillStyle = '#e05252';
          ctx.fillRect(ox + 24, GROUND_Y - 11, 4, 4);
        } else {
          // Overhanging wooden trunk & leafy branch (duck under!)
          ctx.fillStyle = '#4a2511';
          ctx.fillRect(ox + 36, 0, 18, GROUND_Y - 60);
          ctx.fillStyle = '#7c4420';
          ctx.fillRect(ox + 39, 0, 12, GROUND_Y - 60);
          ctx.fillStyle = '#1d4d25';
          ctx.fillRect(ox - 2, GROUND_Y - 66, 58, 36);
          ctx.fillStyle = '#368740';
          ctx.fillRect(ox, GROUND_Y - 64, 54, 32);
          ctx.fillStyle = '#67ba57';
          ctx.fillRect(ox + 4, GROUND_Y - 60, 40, 14);
          ctx.fillStyle = '#f4c454';
          ctx.fillRect(ox + 18, GROUND_Y - 38, 18, 4);
        }
      }

      // 6. Grounded shadow + running/ducking Pokémon
      const airScale = Math.max(0.5, 1 - (GROUND_Y - py) / 140);
      ctx.fillStyle = 'rgba(72, 46, 22, 0.36)';
      ctx.beginPath();
      ctx.ellipse(PLAYER_X, GROUND_Y + 4, 20 * airScale, 5 * airScale, 0, 0, Math.PI * 2);
      ctx.fill();

      const ducking = controlsRef.current.ducking && py >= GROUND_Y - 2;
      ctx.save();
      ctx.translate(PLAYER_X, Math.round(py + 3));
      if (ducking) {
        ctx.scale(1.14, 0.58);
      }
      renderPokemonSprite(ctx, dex, false, 0, 0, petScale, 1, 0.25, elapsed * 2.1, 'MOVE', 0);
      ctx.restore();

      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [dex]);

  // Tightly balanced coin payout: 1 to 9 coins max per run
  const coinsEarned = score < 40 ? 1 : Math.min(9, 1 + Math.floor(score / 65));

  return (
    <MinigameShell
      title="Carrera Salvaje"
      subtitle={`Salta piedras/arbustos y agáchate bajo las ramas con ${nickname}`}
      badgeText={`${score} pts`}
      shakeTick={shakeTick}
      maxWidthClass="max-w-[480px]"
      onClose={onClose}
    >
      <div className="relative bg-[#6cc0ec]">
        <canvas
          ref={canvasRef}
          width={420}
          height={256}
          className="w-full aspect-[420/256] pixelated block"
        />
        {ended && (
          <div className="absolute inset-0 bg-[#1c203b]/80 flex items-center justify-center p-3">
            <MinigameResultCard
              headline="¡Buena carrera!"
              score={score}
              scoreUnit="pts"
              previousBest={previousBest}
              coins={coinsEarned}
              onClaim={() => onFinish(score, coinsEarned)}
            />
          </div>
        )}
      </div>

      <div className="p-3 bg-[#fbf4e3] border-t-2 border-[#e2d2b0] grid grid-cols-2 gap-3">
        <button
          type="button"
          onPointerDown={() => (controlsRef.current.ducking = true)}
          onPointerUp={() => (controlsRef.current.ducking = false)}
          onPointerLeave={() => (controlsRef.current.ducking = false)}
          className="h-12 rounded-xl cozy-blue-btn font-pixel font-bold text-sm inline-flex items-center justify-center gap-2 cursor-pointer select-none"
        >
          <ArrowDown className="w-5 h-5" /> Agacharse
        </button>
        <button
          type="button"
          onPointerDown={() => (controlsRef.current.jumpQueued = true)}
          className="h-12 rounded-xl cozy-green-btn font-pixel font-bold text-sm inline-flex items-center justify-center gap-2 cursor-pointer select-none"
        >
          <ArrowUp className="w-5 h-5" /> Saltar
        </button>
      </div>
    </MinigameShell>
  );
};
