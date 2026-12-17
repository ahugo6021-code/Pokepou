import React, { useEffect, useRef, useState } from 'react';
import { getCachedPokemonImage } from '../../../pokemate/spriteLoader';
import { playSfx } from '../../../pokemate/sound';

export interface MinigameFinishPayload {
  score: number;
  coins: number;
  summary: string;
  extraFoodId?: string;
  extraDrinkId?: string;
}

interface CanvasGameProps {
  dex: number;
  shiny: boolean;
  staminaFactor: number; // 0.7..1.0 based on hunger/energy
  onFinish: (result: MinigameFinishPayload) => void;
  onExit: () => void;
}

// 1. ATRAPA-BAYAS Y BEBIDAS
export const CatcherGame: React.FC<CanvasGameProps> = ({ dex, shiny, staminaFactor, onFinish, onExit }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [hud, setHud] = useState({ score: 0, combo: 0, timeLeft: 28, lives: 3 });
  const playerXRef = useRef(260);
  const keysRef = useRef({ left: false, right: false });
  const finishedRef = useRef(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a') keysRef.current.left = true;
      if (e.key === 'ArrowRight' || e.key === 'd') keysRef.current.right = true;
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a') keysRef.current.left = false;
      if (e.key === 'ArrowRight' || e.key === 'd') keysRef.current.right = false;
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

    interface Drop {
      x: number;
      y: number;
      vy: number;
      kind: 'berry' | 'drink' | 'star' | 'burr';
      emoji: string;
    }

    const drops: Drop[] = [];
    let score = 0;
    let combo = 0;
    let lives = 3;
    let timeLeft = 28;
    let spawnAcc = 0;
    let lastTs = performance.now();
    let hudAcc = 0;
    let rafId = 0;

    const finishNow = () => {
      if (finishedRef.current) return;
      finishedRef.current = true;
      playSfx('win');
      const coins = Math.max(12, Math.round(score * 0.45));
      onFinish({
        score,
        coins,
        summary: `¡Atrapaste ${score} puntos de bayas y zumos!`,
        extraFoodId: score >= 70 ? 'baya_zidra' : undefined,
        extraDrinkId: score >= 110 ? 'zumo_aranja' : undefined,
      });
    };

    const loop = (now: number) => {
      if (finishedRef.current) return;
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      timeLeft -= dt;
      if (timeLeft <= 0 || lives <= 0) {
        finishNow();
        return;
      }

      const speed = 340 * staminaFactor;
      if (keysRef.current.left) playerXRef.current -= speed * dt;
      if (keysRef.current.right) playerXRef.current += speed * dt;
      playerXRef.current = Math.max(36, Math.min(canvas.width - 36, playerXRef.current));

      spawnAcc += dt;
      if (spawnAcc > 0.52) {
        spawnAcc = 0;
        const r = Math.random();
        const kind: Drop['kind'] = r < 0.2 ? 'burr' : r < 0.34 ? 'star' : r < 0.65 ? 'berry' : 'drink';
        const emoji = kind === 'burr' ? '🌵' : kind === 'star' ? '⭐' : kind === 'berry' ? '🍓' : '🧃';
        drops.push({
          x: 34 + Math.random() * (canvas.width - 68),
          y: -18,
          vy: 145 + Math.random() * 115 + (28 - timeLeft) * 3.5,
          kind,
          emoji,
        });
      }

      // Draw pixel meadow background
      ctx.imageSmoothingEnabled = false;
      ctx.fillStyle = '#5bb8f0';
      ctx.fillRect(0, 0, canvas.width, 96);
      ctx.fillStyle = '#76c95b';
      ctx.fillRect(0, 96, canvas.width, canvas.height - 96);
      ctx.fillStyle = '#68ba4f';
      for (let gx = 16; gx < canvas.width; gx += 48) {
        ctx.fillRect(gx, 118, 22, 12);
        ctx.fillRect(gx + 18, 198, 24, 12);
      }
      ctx.fillStyle = '#1b2338';
      ctx.fillRect(0, 94, canvas.width, 4);

      const py = canvas.height - 46;
      for (let i = drops.length - 1; i >= 0; i--) {
        const d = drops[i];
        d.y += d.vy * dt;
        ctx.font = '26px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(d.emoji, d.x, d.y);

        if (Math.abs(d.x - playerXRef.current) < 38 && Math.abs(d.y - py) < 34) {
          drops.splice(i, 1);
          if (d.kind === 'burr') {
            lives -= 1;
            combo = 0;
            playSfx('miss');
          } else {
            combo += 1;
            const pts = (d.kind === 'star' ? 20 : 10) + Math.min(15, combo * 2);
            score += pts;
            playSfx(d.kind === 'star' ? 'combo' : 'coin');
          }
          continue;
        }
        if (d.y > canvas.height + 24) drops.splice(i, 1);
      }

      // Draw Pokémon player
      ctx.fillStyle = 'rgba(20,32,58,0.34)';
      ctx.beginPath();
      ctx.ellipse(playerXRef.current, py + 22, 26, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      const img = getCachedPokemonImage(dex, shiny);
      if (img && img.complete && img.naturalWidth > 0) {
        ctx.drawImage(img, playerXRef.current - 34, py - 34, 68, 68);
      } else {
        ctx.fillStyle = '#ffd026';
        ctx.fillRect(playerXRef.current - 22, py - 22, 44, 44);
      }

      hudAcc += dt;
      if (hudAcc >= 0.1) {
        hudAcc = 0;
        setHud({ score, combo, timeLeft: Math.max(0, Math.ceil(timeLeft)), lives });
      }
      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [dex, shiny, staminaFactor, onFinish]);

  const moveToPointer = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width;
    playerXRef.current = Math.max(36, Math.min(520 - 36, nx * 520));
  };

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-[#162040] border-2 border-[#0b1024] font-arcade text-xs sm:text-sm">
        <span className="text-[#ffd026]">⭐ {hud.score} pts (x{Math.max(1, hud.combo)})</span>
        <span className="text-sky-300">⏱ {hud.timeLeft}s</span>
        <span className="text-rose-400">{'❤️'.repeat(Math.max(0, hud.lives))}</span>
        <button type="button" onClick={onExit} className="px-2 py-0.5 rounded bg-rose-600 text-white text-xs cursor-pointer">
          Salir
        </button>
      </div>
      <canvas
        ref={canvasRef}
        width={520}
        height={300}
        onPointerMove={moveToPointer}
        onPointerDown={moveToPointer}
        className="w-full max-h-[310px] rounded-xl border-[3px] border-[#0b1024] cursor-ew-resize touch-none"
        style={{ imageRendering: 'pixelated' }}
      />
      <p className="text-center text-xs text-slate-300">
        Desliza el dedo / ratón o usa ⬅️ ➡️ para atrapar 🍓 🧃 ⭐ y esquivar los cactus 🌵.
      </p>
    </div>
  );
};

// 6. CARRERA POR EL JARDÍN (PIXEL ENDLESS RUNNER)
export const RunnerGame: React.FC<CanvasGameProps> = ({ dex, shiny, staminaFactor, onFinish, onExit }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [hud, setHud] = useState({ score: 0, timeLeft: 28, jumps: 0 });
  const jumpReqRef = useRef(false);
  const finishedRef = useRef(false);

  const triggerJump = () => {
    jumpReqRef.current = true;
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.key === 'ArrowUp' || e.key === 'w') {
        e.preventDefault();
        jumpReqRef.current = true;
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const groundY = 232;
    let petY = groundY;
    let petVy = 0;
    let jumps = 0;
    let score = 0;
    let timeLeft = 28;
    let scroll = 0;
    let obsAcc = 0;
    let hudAcc = 0;
    let lastTs = performance.now();
    let rafId = 0;

    interface RunnerObj {
      x: number;
      y: number;
      kind: 'rock' | 'puddle' | 'star';
    }
    const objs: RunnerObj[] = [];

    const finishNow = () => {
      if (finishedRef.current) return;
      finishedRef.current = true;
      playSfx('win');
      const coins = Math.max(14, Math.round(score * 0.42));
      onFinish({
        score,
        coins,
        summary: `¡Corriste por el jardín logrando ${score} puntos!`,
      });
    };

    const loop = (now: number) => {
      if (finishedRef.current) return;
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      timeLeft -= dt;
      if (timeLeft <= 0) {
        finishNow();
        return;
      }

      const speed = (220 + (28 - timeLeft) * 4.5) * staminaFactor;
      scroll += speed * dt;
      score += Math.round(dt * 14);

      if (jumpReqRef.current && petY >= groundY - 2) {
        petVy = -470;
        jumps += 1;
        playSfx('tap');
      }
      jumpReqRef.current = false;

      petVy += 1260 * dt;
      petY += petVy * dt;
      if (petY > groundY) {
        petY = groundY;
        petVy = 0;
      }

      obsAcc += dt;
      if (obsAcc > 1.15) {
        obsAcc = 0;
        const r = Math.random();
        if (r < 0.35) {
          objs.push({ x: canvas.width + 30, y: groundY - 58, kind: 'star' });
        } else {
          objs.push({ x: canvas.width + 30, y: groundY, kind: r < 0.72 ? 'rock' : 'puddle' });
        }
      }

      // Draw pixel garden track
      ctx.imageSmoothingEnabled = false;
      ctx.fillStyle = '#5bb8f0';
      ctx.fillRect(0, 0, canvas.width, 145);
      ctx.fillStyle = '#76c95b';
      ctx.fillRect(0, 145, canvas.width, canvas.height - 145);
      ctx.fillStyle = '#5da844';
      ctx.fillRect(0, groundY + 18, canvas.width, 6);
      // Scrolling stone wall blocks
      for (let bx = -((scroll * 0.4) % 44); bx < canvas.width + 44; bx += 44) {
        ctx.fillStyle = '#1b2338';
        ctx.fillRect(Math.round(bx), 120, 42, 26);
        ctx.fillStyle = '#8d98ad';
        ctx.fillRect(Math.round(bx) + 2, 122, 38, 22);
        ctx.fillStyle = '#58a846';
        ctx.fillRect(Math.round(bx) + 5, 122, 12, 5);
      }

      const petX = 96;
      for (let i = objs.length - 1; i >= 0; i--) {
        const o = objs[i];
        o.x -= speed * dt;
        if (o.kind === 'rock') {
          ctx.fillStyle = '#1b2338';
          ctx.fillRect(o.x - 16, o.y - 16, 32, 32);
          ctx.fillStyle = '#7b8599';
          ctx.fillRect(o.x - 14, o.y - 14, 28, 28);
          ctx.fillStyle = '#58a846';
          ctx.fillRect(o.x - 12, o.y - 14, 14, 7);
        } else if (o.kind === 'puddle') {
          ctx.fillStyle = '#1b2338';
          ctx.fillRect(o.x - 20, o.y + 4, 40, 14);
          ctx.fillStyle = '#55c4f0';
          ctx.fillRect(o.x - 18, o.y + 6, 36, 10);
        } else {
          ctx.font = '24px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('⭐', o.x, o.y);
        }

        const hitDist = Math.hypot(o.x - petX, o.y - petY);
        if (hitDist < 30) {
          objs.splice(i, 1);
          if (o.kind === 'star') {
            score += 35;
            playSfx('combo');
          } else {
            score = Math.max(0, score - 18);
            playSfx('miss');
          }
          continue;
        }
        if (o.x < -40) objs.splice(i, 1);
      }

      // Draw Pokémon
      ctx.fillStyle = 'rgba(20,32,58,0.34)';
      ctx.beginPath();
      ctx.ellipse(petX, groundY + 18, 22, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      const img = getCachedPokemonImage(dex, shiny);
      if (img && img.complete && img.naturalWidth > 0) {
        ctx.drawImage(img, petX - 32, petY - 46, 64, 64);
      } else {
        ctx.fillStyle = '#ffd026';
        ctx.fillRect(petX - 20, petY - 36, 40, 40);
      }

      hudAcc += dt;
      if (hudAcc >= 0.12) {
        hudAcc = 0;
        setHud({ score, timeLeft: Math.max(0, Math.ceil(timeLeft)), jumps });
      }
      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [dex, shiny, staminaFactor, onFinish]);

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-[#162040] border-2 border-[#0b1024] font-arcade text-xs sm:text-sm">
        <span className="text-[#ffd026]">🏃 {hud.score} pts</span>
        <span className="text-sky-300">⏱ {hud.timeLeft}s</span>
        <button type="button" onClick={onExit} className="px-2 py-0.5 rounded bg-rose-600 text-white text-xs cursor-pointer">
          Salir
        </button>
      </div>
      <canvas
        ref={canvasRef}
        width={520}
        height={280}
        onPointerDown={triggerJump}
        className="w-full max-h-[290px] rounded-xl border-[3px] border-[#0b1024] cursor-pointer touch-none"
        style={{ imageRendering: 'pixelated' }}
      />
      <button
        type="button"
        onClick={triggerJump}
        className="py-2.5 rounded-xl border-2 border-[#0b1024] bg-[#52e06b] text-[#0b1024] font-arcade text-base shadow-[0_4px_0_#1e7a35] active:translate-y-0.5 cursor-pointer"
      >
        ⬆️ SALTAR (o pulsa Espacio)
      </button>
    </div>
  );
};
