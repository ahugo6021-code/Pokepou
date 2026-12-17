import React, { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Smartphone } from 'lucide-react';
import { loadPokemonSprites, renderPokemonSprite } from '../../../game/sprites';
import { getFitPokemonScale } from '../../../pet/spriteFit';
import { playSfx } from '../../../pokemate/sound';
import { MinigameResultCard, MinigameShell } from './minigameTheme';

interface DoodleJumpGameProps {
  dex: number;
  nickname: string;
  previousBest?: number;
  onFinish: (score: number, coins: number) => void;
  onClose: () => void;
}

interface Platform {
  x: number;
  y: number;
  w: number;
  kind: 'solid' | 'moving' | 'breakable';
  vx: number;
  broken: boolean;
  breakTimer: number;
  powerup?: 'spring' | 'jetpack';
}

interface Shard {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
}

export const DoodleJumpGame: React.FC<DoodleJumpGameProps> = ({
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
  const [tiltEnabled, setTiltEnabled] = useState(false);
  const [tiltStatus, setTiltStatus] = useState<'idle' | 'active' | 'unsupported'>('idle');

  const inputRef = useRef({ left: false, right: false, tiltX: 0, pointerX: null as number | null });

  useEffect(() => {
    void loadPokemonSprites(dex, false);
  }, [dex]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') inputRef.current.left = true;
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') inputRef.current.right = true;
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') inputRef.current.left = false;
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') inputRef.current.right = false;
    };
    const onOrientation = (e: DeviceOrientationEvent) => {
      if (typeof e.gamma === 'number') {
        const norm = Math.max(-1, Math.min(1, e.gamma / 26));
        inputRef.current.tiltX = Math.abs(norm) < 0.08 ? 0 : norm;
        setTiltStatus('active');
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    if (tiltEnabled && typeof window !== 'undefined' && 'DeviceOrientationEvent' in window) {
      window.addEventListener('deviceorientation', onOrientation);
    }
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('deviceorientation', onOrientation);
    };
  }, [tiltEnabled]);

  const requestTiltPermission = async () => {
    try {
      const devOri = window.DeviceOrientationEvent as unknown as {
        requestPermission?: () => Promise<'granted' | 'denied'>;
      };
      if (devOri && typeof devOri.requestPermission === 'function') {
        const res = await devOri.requestPermission();
        if (res === 'granted') {
          setTiltEnabled(true);
          setTiltStatus('active');
        } else {
          setTiltStatus('unsupported');
        }
      } else if ('DeviceOrientationEvent' in window) {
        setTiltEnabled(true);
        setTiltStatus('active');
      } else {
        setTiltStatus('unsupported');
      }
    } catch {
      setTiltStatus('unsupported');
    }
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = 340;
    const H = 480;
    const GRAVITY = 940;
    const JUMP_VY = -545; // Max jump height ~158px
    const FOOT_HALF_W = 21; // Clean, responsive foot hitbox

    let playerX = W / 2;
    let playerY = H - 72;
    let vx = 0;
    let vy = JUMP_VY;
    let facing = 1;
    let jetpackTimer = 0;
    let maxHeight = 0;
    let lastShownScore = 0;
    let isOver = false;
    let consecutiveBreakables = 0;
    let platformsSincePowerup = 0;

    const petScale = getFitPokemonScale(dex, 48);
    const shards: Shard[] = [];

    const makePlatform = (y: number, heightScore: number): Platform => {
      // Steep challenge scaling from 0m to 900m
      const diff = Math.min(1, heightScore / 900);
      const w = Math.round(60 - diff * 18); // 60px -> 42px
      const x = 12 + Math.random() * (W - w - 24);
      const r = Math.random();

      // Higher breakable & moving platform pressure
      const breakChance =
        consecutiveBreakables >= 2 ? 0 : 0.24 + diff * 0.38;
      const moveChance = 0.2 + diff * 0.28;

      let kind: Platform['kind'] = 'solid';
      if (r < breakChance) kind = 'breakable';
      else if (r < breakChance + moveChance) kind = 'moving';

      if (kind === 'breakable') {
        consecutiveBreakables += 1;
      } else {
        consecutiveBreakables = 0;
      }

      // Very rare power-ups
      platformsSincePowerup += 1;
      let powerup: Platform['powerup'] = undefined;
      if (kind !== 'breakable' && platformsSincePowerup >= 22) {
        const pr = Math.random();
        if (heightScore >= 240 && pr < 0.005) {
          powerup = 'jetpack';
          platformsSincePowerup = 0;
        } else if (pr < 0.025) {
          powerup = 'spring';
          platformsSincePowerup = 0;
        }
      }

      const moveSpeed = 92 + diff * 82;

      return {
        x,
        y,
        w,
        kind,
        vx: kind === 'moving' ? (Math.random() < 0.5 ? moveSpeed : -moveSpeed) : 0,
        broken: false,
        breakTimer: 0,
        powerup,
      };
    };

    const platforms: Platform[] = [
      { x: W / 2 - 48, y: H - 36, w: 96, kind: 'solid', vx: 0, broken: false, breakTimer: 0 },
    ];
    for (let y = H - 102; y > -40; y -= 68) {
      platforms.push(makePlatform(y, 0));
    }

    let raf = 0;
    let lastTs = performance.now();
    const startTs = lastTs;

    const loop = (now: number) => {
      const dt = Math.min(0.032, (now - lastTs) / 1000);
      lastTs = now;
      const elapsed = (now - startTs) / 1000;

      if (!isOver) {
        const inp = inputRef.current;
        if (inp.pointerX !== null) {
          const diff = inp.pointerX - playerX;
          vx = Math.max(-350, Math.min(350, diff * 8));
        } else if (Math.abs(inp.tiltX) > 0.05) {
          vx = inp.tiltX * 360;
        } else {
          const dir = (inp.right ? 1 : 0) - (inp.left ? 1 : 0);
          vx = dir * 290;
        }
        if (Math.abs(vx) > 12) facing = vx > 0 ? 1 : -1;

        playerX += vx * dt;
        if (playerX < -10) playerX = W + 10;
        if (playerX > W + 10) playerX = -10;

        if (jetpackTimer > 0) {
          jetpackTimer -= dt;
          vy = -650;
        } else {
          vy += GRAVITY * dt;
        }

        const prevY = playerY;
        playerY += vy * dt;

        // Move moving platforms & animate cracked platforms falling
        for (const p of platforms) {
          if (p.broken) {
            p.breakTimer += dt;
            p.y += 185 * dt;
            continue;
          }
          if (p.kind === 'moving') {
            p.x += p.vx * dt;
            if (p.x < 8) {
              p.x = 8;
              p.vx = Math.abs(p.vx);
            } else if (p.x + p.w > W - 8) {
              p.x = W - 8 - p.w;
              p.vx = -Math.abs(p.vx);
            }
          }
        }

        // Rock-solid swept foot landing collision across ALL platforms
        if (vy > 0 && jetpackTimer <= 0) {
          let landed: Platform | null = null;
          for (const p of platforms) {
            if (p.broken) continue;
            const horizHit =
              (playerX + FOOT_HALF_W >= p.x && playerX - FOOT_HALF_W <= p.x + p.w) ||
              (playerX + W + FOOT_HALF_W >= p.x && playerX + W - FOOT_HALF_W <= p.x + p.w) ||
              (playerX - W + FOOT_HALF_W >= p.x && playerX - W - FOOT_HALF_W <= p.x + p.w);
            if (!horizHit) continue;

            if (prevY <= p.y + 14 && playerY >= p.y - 6) {
              if (!landed || p.y < landed.y) {
                landed = p;
              }
            }
          }

          if (landed) {
            playerY = landed.y;
            if (landed.kind === 'breakable') {
              landed.broken = true;
              vy = JUMP_VY * 0.96; // Crisp single bounce before breaking!
              playSfx('jump');
              for (let s = 0; s < 7; s++) {
                shards.push({
                  x: landed.x + Math.random() * landed.w,
                  y: landed.y + 4,
                  vx: (Math.random() - 0.5) * 140,
                  vy: -40 + Math.random() * 90,
                  size: 4 + Math.floor(Math.random() * 3),
                  color: s % 2 === 0 ? '#c98838' : '#7a4919',
                  life: 0.65,
                });
              }
            } else if (landed.powerup === 'jetpack') {
              landed.powerup = undefined;
              jetpackTimer = 1.85;
              vy = -650;
              playSfx('win');
            } else if (landed.powerup === 'spring') {
              vy = JUMP_VY * 1.58;
              playSfx('combo');
            } else {
              vy = JUMP_VY;
              playSfx('jump');
            }
          }
        }

        // Scroll camera upward when climbing above upper 42%
        const camLine = H * 0.42;
        if (playerY < camLine) {
          const shift = camLine - playerY;
          playerY = camLine;
          maxHeight += shift;
          for (const p of platforms) p.y += shift;
          for (const s of shards) s.y += shift;
          const sc = Math.floor(maxHeight / 4);
          if (sc !== lastShownScore) {
            lastShownScore = sc;
            setScore(sc);
          }
        }

        // Fewer platforms & larger vertical gaps as height increases (max 124px < 158px jump peak!)
        let highestY = H;
        for (const p of platforms) {
          if (!p.broken && p.y < highestY) highestY = p.y;
        }
        const diff = Math.min(1, lastShownScore / 900);
        while (highestY > -24) {
          const minGap = 72 + diff * 36; // 72px -> 108px
          const randRange = 20 + diff * 10; // up to 138px (< 158px jump peak)
          const gap = minGap + Math.random() * randRange;
          highestY -= gap;
          platforms.push(makePlatform(highestY, lastShownScore));
        }
        for (let i = platforms.length - 1; i >= 0; i--) {
          if (platforms[i].y > H + 40) platforms.splice(i, 1);
        }

        if (playerY > H + 52) {
          isOver = true;
          setShakeTick((n) => n + 1);
          setEnded(true);
          playSfx('fail');
        }
      }

      // Update wood splinters
      for (let i = shards.length - 1; i >= 0; i--) {
        const s = shards[i];
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.vy += 420 * dt;
        s.life -= dt;
        if (s.life <= 0) shards.splice(i, 1);
      }

      // --- DRAW COZY 16-BIT STEPPED SKY, FLUFFY CLOUDS & PIXEL PLATFORMS ---
      ctx.imageSmoothingEnabled = false;
      const skyBands = ['#58a6e2', '#70bce9', '#8fd1f2', '#afe2f8', '#ccf0fd', '#e2f7fe'];
      const bandH = Math.ceil(H / skyBands.length);
      for (let i = 0; i < skyBands.length; i++) {
        ctx.fillStyle = skyBands[i];
        ctx.fillRect(0, i * bandH, W, bandH);
      }

      // Soft distant hills near ground level (fades away as you climb!)
      if (maxHeight < 220) {
        const hillY = H - 28 + maxHeight * 0.6;
        ctx.fillStyle = '#8cc2b4';
        for (let i = 0; i < 6; i++) {
          ctx.fillRect(i * 64 - 10, Math.round(hillY - 26 - (i % 2) * 14), 70, 56);
        }
        ctx.fillStyle = '#6db36c';
        ctx.fillRect(0, Math.round(hillY), W, 40);
      }

      // Crisp fluffy pixel clouds
      for (let i = 0; i < 6; i++) {
        const cx = Math.round((i * 77 + 16) % (W - 50));
        const cy = Math.round(((i * 96 + maxHeight * 0.22) % (H + 64)) - 32);
        ctx.fillStyle = '#d3edfc';
        ctx.fillRect(cx + 2, cy + 5, 48, 10);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(cx, cy, 48, 10);
        ctx.fillRect(cx + 8, cy - 6, 32, 8);
        ctx.fillRect(cx + 16, cy - 10, 16, 5);
      }

      // Platforms + rare Springs & Jetpacks
      for (const p of platforms) {
        const px = Math.round(p.x);
        const py = Math.round(p.y);
        if (p.broken) {
          const split = Math.min(18, Math.round(p.breakTimer * 48));
          const half = Math.round(p.w / 2) - 2;
          ctx.fillStyle = '#4a2511';
          ctx.fillRect(px - split, py, half, 10);
          ctx.fillRect(px + half + 4 + split, py, half, 10);
          ctx.fillStyle = '#b9772d';
          ctx.fillRect(px - split + 2, py + 2, half - 4, 6);
          ctx.fillRect(px + half + 6 + split, py + 2, half - 4, 6);
          continue;
        }

        ctx.fillStyle = '#252947';
        ctx.fillRect(px - 2, py - 2, p.w + 4, 16);
        if (p.kind === 'solid') {
          ctx.fillStyle = '#3b9b49';
          ctx.fillRect(px, py, p.w, 12);
          ctx.fillStyle = '#6ad46e';
          ctx.fillRect(px + 2, py + 1, p.w - 4, 5);
          ctx.fillStyle = '#a8f0a4';
          ctx.fillRect(px + 4, py + 1, p.w - 8, 2);
        } else if (p.kind === 'moving') {
          ctx.fillStyle = '#2a7cb8';
          ctx.fillRect(px, py, p.w, 12);
          ctx.fillStyle = '#5bb8f0';
          ctx.fillRect(px + 2, py + 1, p.w - 4, 5);
          ctx.fillStyle = '#b4e3fc';
          ctx.fillRect(px + 4, py + 1, p.w - 8, 2);
        } else {
          ctx.fillStyle = '#7d4a1e';
          ctx.fillRect(px, py, p.w, 12);
          ctx.fillStyle = '#c4833b';
          ctx.fillRect(px + 2, py + 1, p.w - 4, 5);
          ctx.fillStyle = '#3b1e0a';
          const mid = px + Math.round(p.w / 2);
          ctx.fillRect(mid - 2, py, 3, 5);
          ctx.fillRect(mid, py + 5, 3, 7);
        }

        if (p.powerup === 'spring') {
          const sx = px + Math.round(p.w / 2) - 9;
          ctx.fillStyle = '#252947';
          ctx.fillRect(sx - 1, py - 12, 20, 12);
          ctx.fillStyle = '#f4c454';
          ctx.fillRect(sx, py - 11, 18, 4);
          ctx.fillStyle = '#d1d5db';
          ctx.fillRect(sx + 3, py - 7, 12, 6);
        } else if (p.powerup === 'jetpack') {
          const jx = px + Math.round(p.w / 2) - 10;
          ctx.fillStyle = '#252947';
          ctx.fillRect(jx - 1, py - 20, 22, 20);
          ctx.fillStyle = '#e05252';
          ctx.fillRect(jx, py - 19, 9, 16);
          ctx.fillRect(jx + 11, py - 19, 9, 16);
          ctx.fillStyle = '#fde047';
          ctx.fillRect(jx + 2, py - 15, 5, 6);
          ctx.fillRect(jx + 13, py - 15, 5, 6);
        }
      }

      // Draw wood splinters
      for (const s of shards) {
        ctx.fillStyle = s.color;
        ctx.fillRect(Math.round(s.x), Math.round(s.y), s.size, s.size);
      }

      // Jetpack flame trail
      if (jetpackTimer > 0) {
        const fl = 14 + Math.sin(elapsed * 40) * 6;
        ctx.fillStyle = '#f97316';
        ctx.fillRect(Math.round(playerX - 14), Math.round(playerY - 2), 10, Math.round(fl));
        ctx.fillRect(Math.round(playerX + 4), Math.round(playerY - 2), 10, Math.round(fl));
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(Math.round(playerX - 12), Math.round(playerY - 2), 6, Math.round(fl * 0.6));
        ctx.fillRect(Math.round(playerX + 6), Math.round(playerY - 2), 6, Math.round(fl * 0.6));
      }

      // Normalized Pokémon sprite
      renderPokemonSprite(
        ctx,
        dex,
        false,
        Math.round(playerX),
        Math.round(playerY + 2),
        petScale,
        facing * 0.55,
        0.8,
        elapsed * 1.4,
        jetpackTimer > 0 ? 'DASH' : 'MOVE',
        0
      );

      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [dex]);

  // Tightly balanced coin payout: 1 to 10 coins max
  const coinsEarned = score < 80 ? 1 : Math.min(10, 1 + Math.floor(score / 95));
  const diffLabel =
    score >= 900 ? 'Experto' : score >= 500 ? 'Difícil' : score >= 200 ? 'Medio' : 'Normal';

  const handlePointerMove = (clientX: number) => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;
    inputRef.current.pointerX = ((clientX - rect.left) / rect.width) * 340;
  };

  return (
    <MinigameShell
      title="Salto Infinito"
      subtitle={`${nickname} · Dificultad: ${diffLabel}`}
      badgeText={`${score}m`}
      shakeTick={shakeTick}
      maxWidthClass="max-w-[390px]"
      onClose={onClose}
    >
      <div className="px-3 py-1.5 bg-[#f3e6ca] border-b border-[#dfd0b0] flex items-center justify-between gap-2 text-[11px]">
        <span className="font-pixel text-[#5e5770]">
          Verde: fija · Azul: móvil · Madera: frágil
        </span>
        <button
          type="button"
          onClick={requestTiltPermission}
          className={`px-2 py-1 rounded-lg font-pixel font-bold inline-flex items-center gap-1 cursor-pointer shrink-0 ${
            tiltStatus === 'active' ? 'cozy-green-btn' : 'cozy-cream-btn'
          }`}
        >
          <Smartphone className="w-3 h-3" />
          <span>{tiltStatus === 'active' ? 'Giroscopio ON' : 'Inclinación'}</span>
        </button>
      </div>

      <div className="relative bg-[#58a6e2] flex justify-center">
        <canvas
          ref={canvasRef}
          width={340}
          height={480}
          onPointerDown={(e) => handlePointerMove(e.clientX)}
          onPointerMove={(e) => {
            if (e.buttons > 0 || e.pointerType === 'touch') handlePointerMove(e.clientX);
          }}
          onPointerUp={() => {
            inputRef.current.pointerX = null;
          }}
          onPointerLeave={() => {
            inputRef.current.pointerX = null;
          }}
          className="w-full max-w-[340px] aspect-[340/480] touch-none pixelated block cursor-pointer"
        />

        {ended && (
          <div className="absolute inset-0 bg-[#1c203b]/80 flex items-center justify-center p-4">
            <MinigameResultCard
              headline="¡Gran ascenso!"
              score={score}
              scoreUnit="m"
              previousBest={previousBest}
              coins={coinsEarned}
              detailLine={`Dificultad alcanzada: ${diffLabel}`}
              onClaim={() => onFinish(score, coinsEarned)}
            />
          </div>
        )}
      </div>

      <div className="p-2.5 bg-[#fbf4e3] border-t-2 border-[#e2d2b0] grid grid-cols-2 gap-2.5">
        <button
          type="button"
          onPointerDown={() => (inputRef.current.left = true)}
          onPointerUp={() => (inputRef.current.left = false)}
          onPointerLeave={() => (inputRef.current.left = false)}
          className="h-11 rounded-xl cozy-blue-btn flex items-center justify-center font-pixel text-xs font-bold gap-1 cursor-pointer select-none"
        >
          <ChevronLeft className="w-4 h-4" /> Izquierda
        </button>
        <button
          type="button"
          onPointerDown={() => (inputRef.current.right = true)}
          onPointerUp={() => (inputRef.current.right = false)}
          onPointerLeave={() => (inputRef.current.right = false)}
          className="h-11 rounded-xl cozy-green-btn flex items-center justify-center font-pixel text-xs font-bold gap-1 cursor-pointer select-none"
        >
          Derecha <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </MinigameShell>
  );
};
