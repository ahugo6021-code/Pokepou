import React, { useCallback, useEffect, useRef, useState } from 'react';
import { loadPokemonSprites, renderPokemonSprite } from '../../../game/sprites';
import { getFitPokemonScale } from '../../../pet/spriteFit';
import { playSfx } from '../../../pokemate/sound';
import { FoodPixelIcon, getFoodCanvasSprite } from '../../../sanctuary/FoodPixelIcon';
import {
  MinigameResultCard,
  MinigameShell,
  PixelHeartIcon,
  PixelRibbonBanner,
} from './minigameTheme';

interface RhythmBeatGameProps {
  dex: number;
  nickname: string;
  previousBest?: number;
  onFinish: (score: number, coins: number) => void;
  onClose: () => void;
}

interface BeatNote {
  id: number;
  lane: 0 | 1 | 2;
  y: number; // 0..H px on canvas
}

interface StageSpark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  size: number;
  life: number;
}

const LANE_DEFS = [
  {
    name: 'Aranja',
    foodId: 'blueberries',
    bg: '#3b74e6',
    light: '#93c5fd',
    dark: '#1d4ed8',
    border: '#172554',
  },
  {
    name: 'Zreza',
    foodId: 'cherry',
    bg: '#dc3b4b',
    light: '#fda4af',
    dark: '#991b1b',
    border: '#450a0a',
  },
  {
    name: 'Zidra',
    foodId: 'lemon',
    bg: '#e5aa17',
    light: '#fef08a',
    dark: '#a16207',
    border: '#451a03',
  },
] as const;

const W = 340;
const H = 310;
const STAGE_TOP_H = 74;
const HIT_LINE_Y = 258;
const MAX_MISSES = 3;
const DURATION_SEC = 36;

export const RhythmBeatGame: React.FC<RhythmBeatGameProps> = ({
  dex,
  nickname,
  previousBest = 0,
  onFinish,
  onClose,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [misses, setMisses] = useState(0);
  const [timeLeft, setTimeLeft] = useState(DURATION_SEC);
  const [judge, setJudge] = useState<{ text: string; tone: 'perfect' | 'good' | 'miss' } | null>(null);
  const [flashLane, setFlashLane] = useState<number | null>(null);
  const [ended, setEnded] = useState(false);
  const [endReason, setEndReason] = useState<'time' | 'misses'>('time');
  const [shakeTick, setShakeTick] = useState(0);

  const notesRef = useRef<BeatNote[]>([]);
  const sparksRef = useRef<StageSpark[]>([]);
  const lanePulseRef = useRef<[number, number, number]>([0, 0, 0]);
  const nextIdRef = useRef(1);
  const scoreRef = useRef(0);
  const comboRef = useRef(0);
  const missesRef = useRef(0);
  const danceBoostRef = useRef(0);
  const endedRef = useRef(false);
  const startMsRef = useRef(Date.now());
  const nextSpawnAtRef = useRef(Date.now() + 550);

  useEffect(() => {
    void loadPokemonSprites(dex, false);
  }, [dex]);

  const registerMiss = useCallback((label: string, fxX?: number, fxY?: number) => {
    if (endedRef.current) return;
    const nextMisses = missesRef.current + 1;
    missesRef.current = nextMisses;
    setMisses(nextMisses);
    comboRef.current = 0;
    setCombo(0);
    setShakeTick((s) => s + 1);
    setJudge({
      text: `${label} (${nextMisses}/${MAX_MISSES})`,
      tone: 'miss',
    });

    if (fxX !== undefined && fxY !== undefined) {
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI * 2 * i) / 6;
        sparksRef.current.push({
          x: fxX,
          y: fxY,
          vx: Math.cos(a) * 65,
          vy: Math.sin(a) * 55 - 20,
          color: '#f87171',
          size: 4,
          life: 0.35,
        });
      }
    }

    if (nextMisses >= MAX_MISSES) {
      endedRef.current = true;
      setEndReason('misses');
      setEnded(true);
      playSfx('fail');
    } else {
      playSfx('miss');
    }
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const petScale = getFitPokemonScale(dex, 48);
    const laneW = W / 3;
    let raf = 0;
    let last = performance.now();
    const startTs = last;

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const t = (now - startTs) / 1000;

      if (!endedRef.current) {
        const wallNow = Date.now();
        const elapsed = (wallNow - startMsRef.current) / 1000;
        const remain = Math.max(0, Math.ceil(DURATION_SEC - elapsed));
        setTimeLeft(remain);

        if (elapsed >= DURATION_SEC) {
          endedRef.current = true;
          setEndReason('time');
          setEnded(true);
          playSfx('win');
        } else {
          const progress = elapsed / DURATION_SEC;
          const speedPxPerSec = 128 + progress * 76;

          if (wallNow >= nextSpawnAtRef.current && elapsed < DURATION_SEC - 1.5) {
            const lane = Math.floor(Math.random() * 3) as 0 | 1 | 2;
            notesRef.current.push({ id: nextIdRef.current++, lane, y: STAGE_TOP_H + 8 });
            const intervalMs = Math.max(360, 680 - progress * 270);
            nextSpawnAtRef.current = wallNow + intervalMs;
          }

          let missedLane: (0 | 1 | 2) | null = null;
          const updated: BeatNote[] = [];
          for (const n of notesRef.current) {
            const ny = n.y + speedPxPerSec * dt;
            if (ny > H - 14) {
              if (missedLane === null) missedLane = n.lane;
            } else {
              updated.push({ ...n, y: ny });
            }
          }
          notesRef.current = updated;

          if (missedLane !== null) {
            registerMiss('FALLO', (missedLane + 0.5) * laneW, HIT_LINE_Y);
          }
        }
      }

      // Decay lane flashes, dance bounce, and sparks
      for (let i = 0; i < 3; i++) {
        lanePulseRef.current[i] = Math.max(0, lanePulseRef.current[i] - dt * 5);
      }
      danceBoostRef.current = Math.max(0, danceBoostRef.current - dt * 4);
      for (let i = sparksRef.current.length - 1; i >= 0; i--) {
        const sp = sparksRef.current[i];
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        sp.vy += 190 * dt;
        sp.life -= dt;
        if (sp.life <= 0) sparksRef.current.splice(i, 1);
      }

      // --- DRAW 16-BIT PIXEL CONCERT STAGE ---
      ctx.imageSmoothingEnabled = false;

      // 1. Stepped twilight sky backdrop
      const bands = ['#1a1e46', '#242b61', '#313c7d', '#3e4d96'];
      const bh = Math.ceil(H / bands.length);
      for (let i = 0; i < bands.length; i++) {
        ctx.fillStyle = bands[i];
        ctx.fillRect(0, i * bh, W, bh);
      }

      // Stage spotlight beams sweeping across the top stage
      for (let s = 0; s < 3; s++) {
        const beamX = Math.round(56 + s * 114 + Math.sin(t * 2.1 + s) * 18);
        ctx.fillStyle = s === 1 ? 'rgba(253, 224, 71, 0.12)' : 'rgba(125, 211, 252, 0.12)';
        ctx.beginPath();
        ctx.moveTo(beamX, 0);
        ctx.lineTo(beamX - 38, STAGE_TOP_H);
        ctx.lineTo(beamX + 38, STAGE_TOP_H);
        ctx.closePath();
        ctx.fill();
      }

      // Twinkling pixel stars in top backdrop
      for (let i = 0; i < 16; i++) {
        const sx = 12 + ((i * 61 + 17) % (W - 24));
        const sy = 8 + ((i * 23 + 7) % (STAGE_TOP_H - 18));
        ctx.fillStyle = Math.sin(t * 3 + i) > 0 ? '#fef08a' : '#c7d2fe';
        ctx.fillRect(sx, sy, 2, 2);
      }

      // Concert Speakers left & right on stage
      for (const spkX of [16, W - 46]) {
        ctx.fillStyle = '#12152e';
        ctx.fillRect(spkX, 16, 30, 44);
        ctx.fillStyle = '#334155';
        ctx.fillRect(spkX + 2, 18, 26, 40);
        const pulse = Math.sin(t * 10) > 0 ? 1 : 0;
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(spkX + 6 - pulse, 24 - pulse, 18 + pulse * 2, 16 + pulse * 2);
        ctx.fillStyle = '#f4c454';
        ctx.fillRect(spkX + 12, 29, 6, 6);
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(spkX + 8, 44, 14, 10);
      }

      // Wooden concert stage deck & Pokémon dancer
      ctx.fillStyle = '#4a2610';
      ctx.fillRect(0, STAGE_TOP_H - 12, W, 14);
      ctx.fillStyle = '#8f5b2e';
      ctx.fillRect(0, STAGE_TOP_H - 10, W, 8);
      ctx.fillStyle = '#f4c454';
      ctx.fillRect(0, STAGE_TOP_H - 2, W, 3);

      const danceBounce = Math.abs(Math.sin(t * 5.2)) * 5 + danceBoostRef.current * 6;
      renderPokemonSprite(
        ctx,
        dex,
        false,
        Math.round(W / 2),
        Math.round(STAGE_TOP_H - 10 - danceBounce),
        petScale,
        Math.sin(t * 2.5) * 0.4,
        -0.2,
        t * 1.6,
        comboRef.current >= 4 ? 'DASH' : 'IDLE',
        0
      );

      // 2. Three crystal rhythm lanes
      for (let i = 0; i < 3; i++) {
        const lx = Math.round(i * laneW);
        const lw = Math.round(laneW);
        const def = LANE_DEFS[i];
        const pulse = lanePulseRef.current[i];

        ctx.fillStyle = i % 2 === 0 ? '#181e42' : '#1d244d';
        ctx.fillRect(lx, STAGE_TOP_H + 1, lw, H - STAGE_TOP_H - 1);

        if (pulse > 0) {
          ctx.fillStyle = `rgba(255, 255, 255, ${pulse * 0.22})`;
          ctx.fillRect(lx + 2, STAGE_TOP_H + 1, lw - 4, H - STAGE_TOP_H - 1);
        }

        // Lane divider pillar
        if (i > 0) {
          ctx.fillStyle = '#111533';
          ctx.fillRect(lx - 2, STAGE_TOP_H + 1, 4, H - STAGE_TOP_H);
          ctx.fillStyle = '#4f5ea3';
          ctx.fillRect(lx - 1, STAGE_TOP_H + 1, 2, H - STAGE_TOP_H);
        }

        // Target crystal receptor on HIT_LINE_Y
        const rx = lx + 14;
        const rw = lw - 28;
        const ry = HIT_LINE_Y - 17;
        const rh = 34;
        ctx.fillStyle = '#111533';
        ctx.fillRect(rx - 2, ry - 2, rw + 4, rh + 4);
        ctx.fillStyle = pulse > 0.2 ? def.light : '#293369';
        ctx.fillRect(rx, ry, rw, rh);
        ctx.fillStyle = pulse > 0.2 ? '#ffffff' : def.bg;
        ctx.fillRect(rx + 3, ry + 3, rw - 6, rh - 6);
        ctx.fillStyle = '#1c234d';
        ctx.fillRect(rx + 6, ry + 6, rw - 12, rh - 12);
      }

      // Golden pixel hit line across all 3 lanes
      ctx.fillStyle = 'rgba(244, 196, 84, 0.22)';
      ctx.fillRect(0, HIT_LINE_Y - 16, W, 32);
      ctx.fillStyle = '#f4c454';
      ctx.fillRect(0, HIT_LINE_Y - 2, W, 4);
      ctx.fillStyle = '#fef9c3';
      ctx.fillRect(0, HIT_LINE_Y - 1, W, 1);

      // 3. Falling 16-bit crystal berry notes
      for (const n of notesRef.current) {
        const def = LANE_DEFS[n.lane];
        const cx = Math.round((n.lane + 0.5) * laneW);
        const cy = Math.round(n.y);
        const nw = 54;
        const nh = 34;
        const nx = cx - nw / 2;
        const ny = cy - nh / 2;

        ctx.fillStyle = def.border;
        ctx.fillRect(nx - 2, ny - 2, nw + 4, nh + 5);
        ctx.fillStyle = def.dark;
        ctx.fillRect(nx, ny + nh - 3, nw, 4);
        ctx.fillStyle = def.bg;
        ctx.fillRect(nx, ny, nw, nh - 2);
        ctx.fillStyle = def.light;
        ctx.fillRect(nx + 2, ny + 2, nw - 4, 4);

        const berrySpr = getFoodCanvasSprite(def.foodId);
        ctx.drawImage(berrySpr, cx - 12, cy - 12, 24, 24);
      }

      // 4. Hit/miss pixel sparks
      for (const sp of sparksRef.current) {
        ctx.fillStyle = '#12152e';
        ctx.fillRect(Math.round(sp.x) - 1, Math.round(sp.y) - 1, sp.size + 2, sp.size + 2);
        ctx.fillStyle = sp.color;
        ctx.fillRect(Math.round(sp.x), Math.round(sp.y), sp.size, sp.size);
      }

      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [dex, registerMiss]);

  const tapLane = useCallback(
    (lane: 0 | 1 | 2) => {
      if (endedRef.current) return;
      setFlashLane(lane);
      lanePulseRef.current[lane] = 1;
      window.setTimeout(() => setFlashLane((cur) => (cur === lane ? null : cur)), 130);

      // Find closest note in this lane near HIT_LINE_Y
      let bestIdx = -1;
      let bestDist = 999;
      notesRef.current.forEach((n, i) => {
        if (n.lane !== lane) return;
        const dist = Math.abs(n.y - HIT_LINE_Y);
        if (dist < bestDist) {
          bestDist = dist;
          bestIdx = i;
        }
      });

      const laneCenterX = (lane + 0.5) * (W / 3);
      if (bestIdx >= 0 && bestDist <= 38) {
        notesRef.current.splice(bestIdx, 1);
        const perfect = bestDist <= 18;
        const nextCombo = comboRef.current + 1;
        comboRef.current = nextCombo;
        setCombo(nextCombo);
        setMaxCombo((m) => Math.max(m, nextCombo));
        danceBoostRef.current = 1;
        const mult = nextCombo >= 12 ? 3 : nextCombo >= 6 ? 2 : 1;
        const pts = (perfect ? 20 : 10) * mult;
        scoreRef.current += pts;
        setScore(scoreRef.current);
        setJudge({
          text: perfect ? `¡PERFECTO! +${pts}` : `¡BIEN! +${pts}`,
          tone: perfect ? 'perfect' : 'good',
        });

        for (let i = 0; i < (perfect ? 10 : 6); i++) {
          const a = (Math.PI * 2 * i) / (perfect ? 10 : 6);
          sparksRef.current.push({
            x: laneCenterX,
            y: HIT_LINE_Y,
            vx: Math.cos(a) * (65 + Math.random() * 55),
            vy: Math.sin(a) * (55 + Math.random() * 45) - 25,
            color: perfect ? '#fde047' : LANE_DEFS[lane].light,
            size: 4,
            life: 0.42,
          });
        }
        playSfx(perfect ? 'combo' : 'berry');
      } else {
        registerMiss('A destiempo', laneCenterX, HIT_LINE_Y);
      }
    },
    [registerMiss]
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (e.key === '1' || e.key === 'ArrowLeft') tapLane(0);
      if (e.key === '2' || e.key === 'ArrowDown' || e.key === ' ') {
        if (e.key === ' ') e.preventDefault();
        tapLane(1);
      }
      if (e.key === '3' || e.key === 'ArrowRight') tapLane(2);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [tapLane]);

  const handleCanvasPointer = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width;
    const lane = nx < 1 / 3 ? 0 : nx < 2 / 3 ? 1 : 2;
    tapLane(lane as 0 | 1 | 2);
  };

  const coinsEarned = Math.max(1, Math.min(10, Math.floor(score / 110) + 1));

  return (
    <MinigameShell
      title="Ritmo al Compás"
      subtitle={`Toca las 3 pistas con ${nickname} justo en la línea dorada (máx. 3 fallos)`}
      badgeText={`${score} pts · ${timeLeft}s`}
      badgeAlert={misses >= 2 || timeLeft <= 5}
      shakeTick={shakeTick}
      maxWidthClass="max-w-[400px]"
      onClose={onClose}
    >
      <div className="relative p-3 bg-[#1a1e46] space-y-2.5">
        {/* Hearts (Max 3 Misses), Combo & Judgment strip */}
        <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-[#252c61] border-2 border-[#465394] text-xs font-pixel text-white min-h-[34px]">
          <div className="flex items-center gap-1.5">
            {Array.from({ length: MAX_MISSES }).map((_, i) => (
              <PixelHeartIcon key={i} active={i < MAX_MISSES - misses} size={15} />
            ))}
            <span className="font-num text-[11px] text-[#fca5a5] ml-0.5">
              {misses}/{MAX_MISSES}
            </span>
          </div>

          <span className="text-[#fde047] font-num font-bold">
            {combo >= 2 ? `Racha x${combo}` : '3 pistas'}
          </span>

          {judge && (
            <span
              className={`font-bold truncate ${
                judge.tone === 'perfect'
                  ? 'text-[#fde047]'
                  : judge.tone === 'good'
                  ? 'text-[#86efac]'
                  : 'text-[#fca5a5]'
              }`}
            >
              {judge.text}
            </span>
          )}
        </div>

        {/* 16-bit Pixel Concert Stage & Falling Note Canvas */}
        <canvas
          ref={canvasRef}
          width={W}
          height={H}
          onPointerDown={handleCanvasPointer}
          className="w-full max-w-[340px] mx-auto aspect-[340/310] rounded-xl border-2 border-[#465394] pixelated touch-none block cursor-pointer shadow-[0_5px_0_#10132e]"
        />

        {/* Chunky Beveled 16-bit Berry Tap Pads */}
        <div className="grid grid-cols-3 gap-2">
          {LANE_DEFS.map((laneDef, laneIdx) => {
            const active = flashLane === laneIdx;
            return (
              <button
                key={laneDef.name}
                type="button"
                onPointerDown={() => tapLane(laneIdx as 0 | 1 | 2)}
                style={{
                  backgroundColor: active ? laneDef.light : laneDef.bg,
                  borderColor: laneDef.border,
                  boxShadow: active
                    ? 'inset 0 2px 0 rgba(255,255,255,0.85)'
                    : `inset 0 3px 0 ${laneDef.light}, 0 4px 0 ${laneDef.dark}`,
                }}
                className={`h-13 rounded-xl border-2 flex items-center justify-center gap-1.5 font-pixel text-xs font-bold text-white cursor-pointer select-none touch-manipulation transition-transform ${
                  active ? 'translate-y-0.5' : ''
                }`}
              >
                <FoodPixelIcon foodId={laneDef.foodId} size={22} />
                <span className="drop-shadow-[0_1px_0_rgba(18,22,44,0.75)]">{laneDef.name}</span>
              </button>
            );
          })}
        </div>

        {ended && (
          <div className="absolute inset-0 bg-[#141938]/84 flex items-center justify-center p-4 z-30">
            <MinigameResultCard
              headline={endReason === 'misses' ? '¡3 fallos! Fin del ritmo' : '¡Gran concierto!'}
              score={score}
              previousBest={previousBest}
              coins={coinsEarned}
              detailLine={`Mejor racha: ${maxCombo} · Fallos: ${misses}/${MAX_MISSES}`}
              onClaim={() => onFinish(score, coinsEarned)}
            />
          </div>
        )}
      </div>

      <div className="px-4 py-2.5 bg-[#fbf4e3] border-t-2 border-[#e2d2b0] text-center text-[11px] font-pixel font-bold text-[#5e544a]">
        <PixelRibbonBanner text="3 fallos = Fin de partida" tone={misses >= 2 ? 'red' : 'blue'} />
      </div>
    </MinigameShell>
  );
};
