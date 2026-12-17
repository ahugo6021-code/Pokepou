import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Lightbulb, Shuffle } from 'lucide-react';
import { playSfx } from '../../../pokemate/sound';
import { FoodPixelIcon } from '../../../sanctuary/FoodPixelIcon';
import { PixelPokemonSprite } from '../PixelPokemonSprite';
import { MinigameResultCard, MinigameShell, PixelRibbonBanner } from './minigameTheme';

interface BerryMatch3GameProps {
  dex: number;
  nickname: string;
  previousBest?: number;
  onFinish: (score: number, coins: number) => void;
  onClose: () => void;
}

const SIZE = 6;

const BERRY_TYPES = [
  {
    id: 'cherry',
    name: 'Zreza',
    bg: '#dc3b4b',
    light: '#f87171',
    dark: '#7f1d1d',
    border: '#3b0c14',
  },
  {
    id: 'blueberries',
    name: 'Aranja',
    bg: '#3b74e6',
    light: '#7cb3ff',
    dark: '#1e3a8a',
    border: '#131f4d',
  },
  {
    id: 'lemon',
    name: 'Zidra',
    bg: '#e5aa17',
    light: '#fde047',
    dark: '#92400e',
    border: '#4a2507',
  },
  {
    id: 'watermelon',
    name: 'Saffra',
    bg: '#28a85a',
    light: '#6ee796',
    dark: '#14532d',
    border: '#0c331c',
  },
  {
    id: 'grapes',
    name: 'Uvilla',
    bg: '#8c4be6',
    light: '#c09eff',
    dark: '#4c1d95',
    border: '#270e52',
  },
] as const;

function findMatches(board: number[]): Set<number> {
  const matched = new Set<number>();
  // Horizontal runs >= 3
  for (let r = 0; r < SIZE; r++) {
    let run = 1;
    for (let c = 1; c < SIZE; c++) {
      if (board[r * SIZE + c] === board[r * SIZE + c - 1]) {
        run++;
      } else {
        if (run >= 3) {
          for (let k = c - run; k < c; k++) matched.add(r * SIZE + k);
        }
        run = 1;
      }
    }
    if (run >= 3) {
      for (let k = SIZE - run; k < SIZE; k++) matched.add(r * SIZE + k);
    }
  }
  // Vertical runs >= 3
  for (let c = 0; c < SIZE; c++) {
    let run = 1;
    for (let r = 1; r < SIZE; r++) {
      if (board[r * SIZE + c] === board[(r - 1) * SIZE + c]) {
        run++;
      } else {
        if (run >= 3) {
          for (let k = r - run; k < r; k++) matched.add(k * SIZE + c);
        }
        run = 1;
      }
    }
    if (run >= 3) {
      for (let k = SIZE - run; k < SIZE; k++) matched.add(k * SIZE + c);
    }
  }
  return matched;
}

function findValidMove(board: number[]): [number, number] | null {
  for (let r = 0; r < SIZE; r++) {
    for (let c = 0; c < SIZE; c++) {
      const idx = r * SIZE + c;
      // Try swap right
      if (c + 1 < SIZE) {
        const right = r * SIZE + (c + 1);
        if (board[idx] !== board[right]) {
          const copy = [...board];
          copy[idx] = board[right];
          copy[right] = board[idx];
          if (findMatches(copy).size > 0) return [idx, right];
        }
      }
      // Try swap down
      if (r + 1 < SIZE) {
        const down = (r + 1) * SIZE + c;
        if (board[idx] !== board[down]) {
          const copy = [...board];
          copy[idx] = board[down];
          copy[down] = board[idx];
          if (findMatches(copy).size > 0) return [idx, down];
        }
      }
    }
  }
  return null;
}

function createPlayableBoard(): number[] {
  for (let attempt = 0; attempt < 40; attempt++) {
    const b = Array.from({ length: SIZE * SIZE }, () =>
      Math.floor(Math.random() * BERRY_TYPES.length)
    );
    let guard = 0;
    while (findMatches(b).size > 0 && guard < 30) {
      for (const idx of findMatches(b)) {
        b[idx] = (b[idx] + 1 + Math.floor(Math.random() * (BERRY_TYPES.length - 1))) % BERRY_TYPES.length;
      }
      guard++;
    }
    if (findMatches(b).size === 0 && findValidMove(b) !== null) {
      return b;
    }
  }
  // Fallback deterministic board with guaranteed valid move
  const fallback = Array.from({ length: SIZE * SIZE }, (_, i) => (i + Math.floor(i / SIZE) * 2) % BERRY_TYPES.length);
  fallback[0] = 0;
  fallback[1] = 0;
  fallback[2] = 1;
  fallback[3] = 0;
  return fallback;
}

function collapseBoard(board: number[], matched: Set<number>): number[] {
  const next = [...board];
  for (let c = 0; c < SIZE; c++) {
    const kept: number[] = [];
    for (let r = SIZE - 1; r >= 0; r--) {
      const idx = r * SIZE + c;
      if (!matched.has(idx)) kept.push(next[idx]);
    }
    let writeR = SIZE - 1;
    for (const val of kept) {
      next[writeR * SIZE + c] = val;
      writeR--;
    }
    while (writeR >= 0) {
      next[writeR * SIZE + c] = Math.floor(Math.random() * BERRY_TYPES.length);
      writeR--;
    }
  }
  return next;
}

export const BerryMatch3Game: React.FC<BerryMatch3GameProps> = ({
  dex,
  nickname,
  previousBest = 0,
  onFinish,
  onClose,
}) => {
  const [board, setBoard] = useState<number[]>(() => createPlayableBoard());
  const [selected, setSelected] = useState<number | null>(null);
  const [matchedFlash, setMatchedFlash] = useState<Set<number>>(() => new Set());
  const [hintPair, setHintPair] = useState<[number, number] | null>(null);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [timeLeft, setTimeLeft] = useState(50);
  const [banner, setBanner] = useState('Desliza o toca 2 bayas vecinas');
  const [bannerTone, setBannerTone] = useState<'blue' | 'gold' | 'red'>('blue');
  const [ended, setEnded] = useState(false);
  const [shakeTick, setShakeTick] = useState(0);

  const boardRef = useRef(board);
  boardRef.current = board;
  const endedRef = useRef(false);
  const busyRef = useRef(false);
  const dragStartRef = useRef<{ idx: number; x: number; y: number; swapped: boolean } | null>(null);
  const suppressClickRef = useRef(false);
  const lastMoveAtRef = useRef(Date.now());
  const timersRef = useRef<number[]>([]);

  useEffect(() => {
    return () => {
      for (const id of timersRef.current) window.clearTimeout(id);
    };
  }, []);

  useEffect(() => {
    const iv = window.setInterval(() => {
      if (endedRef.current) return;
      setTimeLeft((t) => {
        if (t <= 1) {
          endedRef.current = true;
          setEnded(true);
          playSfx('win');
          return 0;
        }
        return t - 1;
      });
      // Auto-hint if idle for 4.5s
      if (!busyRef.current && Date.now() - lastMoveAtRef.current > 4500) {
        const mv = findValidMove(boardRef.current);
        if (mv) setHintPair(mv);
      }
    }, 1000);
    return () => window.clearInterval(iv);
  }, []);

  const attemptSwap = useCallback((idxA: number, idxB: number) => {
    if (endedRef.current || busyRef.current) return;
    if (idxA === idxB) return;

    const r1 = Math.floor(idxA / SIZE);
    const c1 = idxA % SIZE;
    const r2 = Math.floor(idxB / SIZE);
    const c2 = idxB % SIZE;
    if (Math.abs(r1 - r2) + Math.abs(c1 - c2) !== 1) return;

    const swapped = [...boardRef.current];
    const tmp = swapped[idxA];
    swapped[idxA] = swapped[idxB];
    swapped[idxB] = tmp;

    const firstMatches = findMatches(swapped);
    if (firstMatches.size === 0) {
      setSelected(null);
      setShakeTick((s) => s + 1);
      setBanner('¡Ese cambio no enlaza 3!');
      setBannerTone('red');
      playSfx('miss');
      return;
    }

    busyRef.current = true;
    lastMoveAtRef.current = Date.now();
    setSelected(null);
    setHintPair(null);
    setBoard(swapped);
    setMatchedFlash(firstMatches);
    playSfx('berry');

    const resolveCascade = (curBoard: number[], curMatches: Set<number>, chain: number, accPts: number) => {
      const nextChain = chain + 1;
      const gained = curMatches.size * 10 * nextChain;
      const nextAccPts = accPts + gained;

      const t = window.setTimeout(() => {
        if (endedRef.current) return;
        const collapsed = collapseBoard(curBoard, curMatches);
        const followMatches = findMatches(collapsed);

        if (followMatches.size > 0 && nextChain < 8) {
          setBoard(collapsed);
          setMatchedFlash(followMatches);
          playSfx('combo');
          resolveCascade(collapsed, followMatches, nextChain, nextAccPts);
        } else {
          let finalBoard = collapsed;
          let reshuffled = false;
          if (!findValidMove(finalBoard)) {
            finalBoard = createPlayableBoard();
            reshuffled = true;
          }
          setBoard(finalBoard);
          setMatchedFlash(new Set());
          setScore((s) => s + nextAccPts);
          setCombo(nextChain);
          setBanner(
            reshuffled
              ? `¡+${nextAccPts} pts y tablero renovado!`
              : nextChain > 1
              ? `¡Cascada x${nextChain}! +${nextAccPts} pts`
              : `¡Conexión +${nextAccPts} pts!`
          );
          setBannerTone(nextChain > 1 ? 'gold' : 'blue');
          if (nextChain > 1) playSfx('combo');
          busyRef.current = false;
        }
      }, 170);
      timersRef.current.push(t);
    };

    resolveCascade(swapped, firstMatches, 0, 0);
  }, []);

  const handlePointerDown = (idx: number, e: React.PointerEvent<HTMLButtonElement>) => {
    if (endedRef.current || busyRef.current) return;
    dragStartRef.current = { idx, x: e.clientX, y: e.clientY, swapped: false };
    suppressClickRef.current = false;
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragStartRef.current;
    if (!drag || drag.swapped || endedRef.current || busyRef.current) return;
    const dx = e.clientX - drag.x;
    const dy = e.clientY - drag.y;
    if (Math.hypot(dx, dy) < 18) return;

    const r = Math.floor(drag.idx / SIZE);
    const c = drag.idx % SIZE;
    let targetIdx = -1;
    if (Math.abs(dx) > Math.abs(dy)) {
      if (dx > 0 && c + 1 < SIZE) targetIdx = r * SIZE + (c + 1);
      else if (dx < 0 && c - 1 >= 0) targetIdx = r * SIZE + (c - 1);
    } else {
      if (dy > 0 && r + 1 < SIZE) targetIdx = (r + 1) * SIZE + c;
      else if (dy < 0 && r - 1 >= 0) targetIdx = (r - 1) * SIZE + c;
    }

    drag.swapped = true;
    suppressClickRef.current = true;
    dragStartRef.current = null;
    if (targetIdx >= 0) {
      attemptSwap(drag.idx, targetIdx);
    }
  };

  const handlePointerUp = () => {
    dragStartRef.current = null;
  };

  const handleCellTap = (idx: number) => {
    if (suppressClickRef.current) {
      suppressClickRef.current = false;
      return;
    }
    if (endedRef.current || busyRef.current) return;
    if (selected === null) {
      playSfx('tap');
      setSelected(idx);
      return;
    }
    if (selected === idx) {
      setSelected(null);
      return;
    }

    const r1 = Math.floor(selected / SIZE);
    const c1 = selected % SIZE;
    const r2 = Math.floor(idx / SIZE);
    const c2 = idx % SIZE;
    const isAdjacent = Math.abs(r1 - r2) + Math.abs(c1 - c2) === 1;

    if (!isAdjacent) {
      playSfx('tap');
      setSelected(idx);
      return;
    }

    attemptSwap(selected, idx);
  };

  const handleShowHint = () => {
    if (endedRef.current || busyRef.current) return;
    const mv = findValidMove(boardRef.current);
    if (mv) {
      playSfx('tap');
      setHintPair(mv);
      setBanner('¡Mira las bayas doradas!');
      setBannerTone('gold');
    }
  };

  const handleManualReshuffle = () => {
    if (endedRef.current || busyRef.current) return;
    playSfx('tap');
    setSelected(null);
    setHintPair(null);
    setBoard(createPlayableBoard());
    setBanner('¡Tablero mezclado!');
    setBannerTone('blue');
  };

  const coinsEarned = Math.max(1, Math.min(10, Math.floor(score / 85) + 1));

  return (
    <MinigameShell
      title="Conecta-3 Bayas"
      subtitle={`Desliza o toca bayas vecinas con ${nickname} para enlazar 3+`}
      badgeText={`${score} pts · ${timeLeft}s`}
      badgeAlert={timeLeft <= 8}
      shakeTick={shakeTick}
      maxWidthClass="max-w-[440px]"
      onClose={onClose}
    >
      {/* 16-bit Twilight Sanctuary Stage & Wooden Gem Board */}
      <div
        className="relative px-3.5 pt-3 pb-3.5 space-y-2.5 overflow-hidden"
        style={{
          background:
            'repeating-linear-gradient(to bottom, #1b224a 0px, #1b224a 36px, #252f63 36px, #252f63 72px, #313e7a 72px, #313e7a 108px)',
        }}
      >
        {/* Twinkling pixel stars */}
        <span className="pointer-events-none absolute top-3 left-5 w-1 h-1 bg-[#fef08a]" />
        <span className="pointer-events-none absolute top-6 right-9 w-1.5 h-1.5 bg-[#e0f2fe]" />
        <span className="pointer-events-none absolute top-11 left-14 w-1 h-1 bg-[#c7d2fe]" />

        {/* Companion Cheer + Ribbon Banner */}
        <div className="relative z-10 flex items-center gap-2.5 bg-[#141938]/78 border-2 border-[#465394] rounded-xl px-2.5 py-1.5">
          <div className="w-12 h-12 rounded-xl bg-[#273166] border-2 border-[#f4c454] flex items-center justify-center shrink-0 overflow-hidden">
            <PixelPokemonSprite
              dex={dex}
              isSleeping={false}
              isDirty={false}
              isExcited={combo >= 2 || matchedFlash.size > 0}
              soapLevel={0}
              enableWander={false}
              sizePx={46}
            />
          </div>
          <div className="flex-1 min-w-0 flex flex-col items-start gap-1">
            <PixelRibbonBanner text={banner} tone={bannerTone} className="max-w-full" />
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleShowHint}
                className="px-2 py-0.5 rounded-lg bg-[#3b4784] hover:bg-[#49579e] border border-[#7585d1] text-[10px] font-pixel font-bold text-[#fef08a] inline-flex items-center gap-1 cursor-pointer"
              >
                <Lightbulb className="w-3 h-3" /> Pista
              </button>
              <button
                type="button"
                onClick={handleManualReshuffle}
                className="px-2 py-0.5 rounded-lg bg-[#3b4784] hover:bg-[#49579e] border border-[#7585d1] text-[10px] font-pixel font-bold text-[#dbe6ff] inline-flex items-center gap-1 cursor-pointer"
              >
                <Shuffle className="w-3 h-3" /> Mezclar
              </button>
            </div>
          </div>
        </div>

        {/* Carved 16-bit Wooden Tray + Crystal Socket Grid */}
        <div
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className="relative z-10 p-2 rounded-2xl bg-[#8f5b2e] border-[3px] border-[#4a2610] shadow-[inset_0_3px_0_#c78d56,0_5px_0_rgba(12,16,38,0.55)] touch-none select-none"
        >
          <div className="grid grid-cols-6 gap-1.5 p-1.5 rounded-xl bg-[#1a2146] border-2 border-[#394580]">
            {board.map((typeIdx, idx) => {
              const def = BERRY_TYPES[typeIdx] ?? BERRY_TYPES[0];
              const isSel = selected === idx;
              const isMatched = matchedFlash.has(idx);
              const isHint = hintPair !== null && (hintPair[0] === idx || hintPair[1] === idx);

              return (
                <button
                  key={idx}
                  type="button"
                  onPointerDown={(e) => handlePointerDown(idx, e)}
                  onClick={() => handleCellTap(idx)}
                  style={{
                    backgroundColor: isMatched ? '#fef08a' : def.bg,
                    borderColor: isSel
                      ? '#ffffff'
                      : isHint
                      ? '#f4c454'
                      : def.border,
                    boxShadow: isSel
                      ? '0 0 0 2px #f4c454, inset 0 3px 0 rgba(255,255,255,0.65)'
                      : `inset 0 3px 0 ${def.light}, inset 0 -3px 0 ${def.dark}, 0 2px 0 rgba(10,14,32,0.55)`,
                  }}
                  className={`relative aspect-square rounded-lg border-2 flex items-center justify-center cursor-pointer transition-transform touch-none select-none overflow-hidden ${
                    isMatched
                      ? 'scale-110 brightness-125'
                      : isSel
                      ? 'scale-108 z-10'
                      : isHint
                      ? 'animate-pulse ring-2 ring-[#f4c454]/85'
                      : 'active:scale-95'
                  }`}
                >
                  {/* Faceted pixel corner glint */}
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute top-0.5 left-1 w-2.5 h-1 bg-white/55"
                  />
                  <FoodPixelIcon foodId={def.id} size={28} />
                </button>
              );
            })}
          </div>
        </div>

        {ended && (
          <div className="absolute inset-0 bg-[#141938]/82 flex items-center justify-center p-4 z-30">
            <MinigameResultCard
              headline="¡Tiempo agotado!"
              score={score}
              previousBest={previousBest}
              coins={coinsEarned}
              detailLine="¡Las cascadas encadenadas multiplican tus puntos!"
              onClaim={() => onFinish(score, coinsEarned)}
            />
          </div>
        )}
      </div>

      <div className="px-4 py-2.5 bg-[#fbf4e3] border-t-2 border-[#e2d2b0] text-center text-[11px] font-pixel font-bold text-[#5e544a]">
        Desliza una baya hacia otra vecina o tócalas en orden
      </div>
    </MinigameShell>
  );
};
