import React, { useEffect, useRef, useState } from 'react';
import { getPoopSprite } from '../../farm/pixelArt';
import { loadPokemonSprites, renderPokemonSprite } from '../../game/sprites';
import { getFoodCanvasSprite } from '../../sanctuary/FoodPixelIcon';
import { getFitPokemonScale } from '../../pet/spriteFit';
import { playSfx } from '../../pokemate/sound';
import type { GardenBiome } from '../../pet/types';
import { FoodPixelIcon } from '../../sanctuary/FoodPixelIcon';
import {
  drawCozySkyAndMountains,
  drawPixelDirtCliffGround,
  drawPixelPineTree,
  drawPixelRoundTree,
  MinigameResultCard,
  MinigameShell,
  PixelHeartIcon,
} from './minigames/minigameTheme';

interface BerryCatchModalProps {
  dex: number;
  nickname: string;
  gardenBiome: GardenBiome;
  previousBest?: number;
  onFinish: (score: number, coins: number) => void;
  onClose: () => void;
}

const FRUIT_IDS = ['blueberries', 'cherry', 'watermelon', 'banana', 'strawberry_tart'] as const;

export const BerryCatchModal: React.FC<BerryCatchModalProps> = ({
  dex,
  nickname,
  gardenBiome,
  previousBest = 0,
  onFinish,
  onClose,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const playerXRef = useRef(190);
  const lastXRef = useRef(190);
  const dirXRef = useRef(0);
  const keysRef = useRef({ left: false, right: false });
  const doneRef = useRef(false);
  const onFinishRef = useRef(onFinish);
  onFinishRef.current = onFinish;

  const [hud, setHud] = useState({
    score: 0,
    fruitsMissed: 0,
    poopsEaten: 0,
  });
  const [shakeTick, setShakeTick] = useState(0);
  const [gameOver, setGameOver] = useState<{
    reason: string;
    score: number;
    coins: number;
  } | null>(null);

  useEffect(() => {
    void loadPokemonSprites(dex, false);
  }, [dex]);

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keysRef.current.left = true;
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keysRef.current.right = true;
    };
    const up = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keysRef.current.left = false;
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keysRef.current.right = false;
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    doneRef.current = false;

    interface Drop {
      x: number;
      y: number;
      vy: number;
      kind: 'fruit' | 'poop';
      foodId: string;
      pts: number;
    }
    interface Pop {
      x: number;
      y: number;
      text: string;
      life: number;
      color: string;
    }

    const drops: Drop[] = [];
    const pops: Pop[] = [];
    let score = 0;
    let fruitsMissed = 0;
    let poopsEaten = 0;
    let hurtFlash = 0;
    let spawnAcc = 0;
    let hudAcc = 0;
    let lastSpawnX = canvas.width / 2;
    let lastTs = performance.now();
    const startTs = lastTs;
    let raf = 0;

    const W = canvas.width;
    const H = canvas.height;
    const GROUND_Y = H - 44;
    const petScale = getFitPokemonScale(dex, 52);

    const endGame = (reason: string) => {
      if (doneRef.current) return;
      doneRef.current = true;
      playSfx('fail');
      setShakeTick((n) => n + 1);
      // Tightly balanced coin payout: 1 to 9 coins max
      const coins = score < 30 ? 1 : Math.min(9, 1 + Math.floor(score / 60));
      setHud({ score, fruitsMissed, poopsEaten });
      setGameOver({ reason, score, coins });
    };

    const loop = (now: number) => {
      if (doneRef.current) return;
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      const t = (now - startTs) / 1000;
      lastTs = now;

      if (hurtFlash > 0) hurtFlash = Math.max(0, hurtFlash - dt * 2.8);

      if (keysRef.current.left) playerXRef.current -= 300 * dt;
      if (keysRef.current.right) playerXRef.current += 300 * dt;
      playerXRef.current = Math.max(32, Math.min(W - 32, playerXRef.current));

      const vx = playerXRef.current - lastXRef.current;
      lastXRef.current = playerXRef.current;
      const isMoving = Math.abs(vx) > 0.35;
      if (Math.abs(vx) > 0.35) dirXRef.current = vx > 0 ? 1 : -1;

      const difficulty = Math.min(1, score / 280);
      const spawnInterval = Math.max(0.28, 0.62 - difficulty * 0.30);

      spawnAcc += dt;
      if (spawnAcc >= spawnInterval) {
        spawnAcc = 0;
        let x = 28 + Math.random() * (W - 56);
        if (Math.abs(x - lastSpawnX) < 34) {
          x = ((x + 120) % (W - 56)) + 28;
        }
        lastSpawnX = x;

        const poopChance = 0.33 + difficulty * 0.17;
        const isPoop = Math.random() < poopChance;

        if (isPoop) {
          drops.push({
            x,
            y: -16,
            vy: 160 + difficulty * 115 + Math.random() * 65,
            kind: 'poop',
            foodId: 'poop',
            pts: 0,
          });
        } else {
          const isGold = Math.random() < 0.1;
          const fruitId = isGold
            ? 'golden_jam'
            : FRUIT_IDS[Math.floor(Math.random() * FRUIT_IDS.length)];
          drops.push({
            x,
            y: -16,
            vy: 150 + difficulty * 110 + Math.random() * 65,
            kind: 'fruit',
            foodId: fruitId,
            pts: isGold ? 25 : 10,
          });
        }
      }

      ctx.imageSmoothingEnabled = false;

      // Scenic 16-bit orchard backdrop matching Carrera Salvaje!
      drawCozySkyAndMountains(ctx, W, GROUND_Y - 8, t * 14);
      drawPixelPineTree(ctx, 36, GROUND_Y - 6, 0.9);
      drawPixelRoundTree(ctx, W - 36, GROUND_Y - 4, 0.92);
      drawPixelDirtCliffGround(ctx, W, H, GROUND_Y, 0);

      const py = GROUND_Y + 4;
      const poopAnim = Math.floor(t * 4) % 2;

      for (let i = drops.length - 1; i >= 0; i--) {
        const d = drops[i];
        d.y += d.vy * dt;

        if (d.kind === 'poop') {
          const poopSpr = getPoopSprite(poopAnim);
          ctx.fillStyle = 'rgba(70, 38, 18, 0.35)';
          ctx.fillRect(Math.round(d.x - 11), Math.round(d.y + 10), 22, 4);
          ctx.drawImage(poopSpr, Math.round(d.x - 14), Math.round(d.y - 14), 28, 28);
        } else {
          const spr = getFoodCanvasSprite(d.foodId);
          ctx.fillStyle = 'rgba(20, 30, 42, 0.25)';
          ctx.fillRect(Math.round(d.x - 10), Math.round(d.y + 10), 20, 4);
          ctx.drawImage(spr, Math.round(d.x - 14), Math.round(d.y - 14), 28, 28);
        }

        const catchRadiusX = d.kind === 'poop' ? 27 : 28;
        if (Math.abs(d.x - playerXRef.current) < catchRadiusX && Math.abs(d.y - (py - 20)) < 30) {
          if (d.kind === 'poop') {
            poopsEaten += 1;
            hurtFlash = 1;
            setShakeTick((n) => n + 1);
            playSfx('miss');
            pops.push({
              x: d.x,
              y: d.y - 8,
              text: '¡Puaj! 💩',
              life: 0.85,
              color: '#fca5a5',
            });
            drops.splice(i, 1);
            if (poopsEaten >= 2) {
              endGame(`¡${nickname} comió 2 excrementos!`);
              return;
            }
          } else {
            score += d.pts;
            playSfx(d.pts >= 25 ? 'combo' : 'berry');
            pops.push({
              x: d.x,
              y: d.y - 8,
              text: `+${d.pts}`,
              life: 0.7,
              color: d.pts >= 25 ? '#fde047' : '#ffffff',
            });
            drops.splice(i, 1);
          }
          continue;
        }

        if (d.y > GROUND_Y + 14) {
          if (d.kind === 'fruit') {
            fruitsMissed += 1;
            hurtFlash = 0.75;
            setShakeTick((n) => n + 1);
            playSfx('miss');
            pops.push({
              x: Math.max(36, Math.min(W - 36, d.x)),
              y: GROUND_Y - 10,
              text: '¡Escapó!',
              life: 0.85,
              color: '#fdba74',
            });
            drops.splice(i, 1);
            if (fruitsMissed >= 3) {
              endGame('¡Se escaparon 3 frutas!');
              return;
            }
          } else {
            drops.splice(i, 1);
          }
        }
      }

      // Ground shadow + Pokémon
      ctx.fillStyle = 'rgba(72, 46, 22, 0.36)';
      ctx.beginPath();
      ctx.ellipse(playerXRef.current, py + 4, 22, 6, 0, 0, Math.PI * 2);
      ctx.fill();

      renderPokemonSprite(
        ctx,
        dex,
        false,
        Math.round(playerXRef.current),
        Math.round(py + 2),
        petScale,
        isMoving ? dirXRef.current : 0,
        isMoving ? 0.3 : 1,
        t,
        isMoving ? 'MOVE' : 'IDLE',
        0
      );

      if (hurtFlash > 0) {
        ctx.fillStyle = `rgba(220, 38, 38, ${hurtFlash * 0.28})`;
        ctx.fillRect(0, 0, W, H);
      }

      ctx.font = 'bold 13px monospace';
      ctx.textAlign = 'center';
      for (let i = pops.length - 1; i >= 0; i--) {
        const p = pops[i];
        p.y -= 34 * dt;
        p.life -= dt;
        if (p.life <= 0) {
          pops.splice(i, 1);
          continue;
        }
        ctx.fillStyle = '#1f233b';
        ctx.fillText(p.text, Math.round(p.x) + 1, Math.round(p.y) + 1);
        ctx.fillStyle = p.color;
        ctx.fillText(p.text, Math.round(p.x), Math.round(p.y));
      }

      hudAcc += dt;
      if (hudAcc >= 0.08) {
        hudAcc = 0;
        setHud({ score, fruitsMissed, poopsEaten });
      }
      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [dex, gardenBiome, nickname]);

  const handleMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width;
    playerXRef.current = Math.max(32, Math.min(380 - 32, nx * 380));
  };

  return (
    <MinigameShell
      title="Atrapa-Bayas"
      subtitle={`Atrapa frutas con ${nickname} y esquiva los excrementos`}
      badgeText={`${hud.score} pts`}
      shakeTick={shakeTick}
      maxWidthClass="max-w-md"
      onClose={onClose}
    >
      {/* Lives strip */}
      <div className="px-3.5 py-2 bg-[#f3e6ca] border-b border-[#dfd0b0] flex items-center justify-between gap-2 text-[11px] font-pixel font-bold">
        <div className="flex items-center gap-1.5 text-[#7c2d12]">
          <FoodPixelIcon foodId="cherry" size={16} />
          <span>Vidas fruta:</span>
          <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-lg bg-[#fffcf5] border border-[#dcc8a0]">
            {Array.from({ length: 3 }).map((_, i) => (
              <PixelHeartIcon key={i} active={i < 3 - hud.fruitsMissed} size={13} />
            ))}
          </span>
        </div>
        <div className="flex items-center gap-1.5 text-[#5c3d22]">
          <span>Trampas:</span>
          <span className="px-2 py-0.5 rounded-lg bg-[#fffcf5] border border-[#dcc8a0] font-num">
            {hud.poopsEaten}/2
          </span>
        </div>
      </div>

      <div className="relative bg-[#6cc0ec]">
        <canvas
          ref={canvasRef}
          width={380}
          height={280}
          onPointerMove={handleMove}
          onPointerDown={handleMove}
          className="w-full pixelated touch-none cursor-ew-resize block"
        />

        {gameOver && (
          <div className="absolute inset-0 bg-[#1c203b]/80 flex items-center justify-center p-3">
            <MinigameResultCard
              headline="¡Fin de partida!"
              score={gameOver.score}
              scoreUnit="pts"
              previousBest={previousBest}
              coins={gameOver.coins}
              detailLine={gameOver.reason}
              onClaim={() => onFinishRef.current(gameOver.score, gameOver.coins)}
            />
          </div>
        )}
      </div>

      <div className="px-4 py-2.5 bg-[#fbf4e3] border-t-2 border-[#e2d2b0] text-center text-xs font-pixel text-[#5e544a]">
        Desliza para mover a {nickname} · Pierdes con 3 frutas perdidas o 2 excrementos
      </div>
    </MinigameShell>
  );
};
