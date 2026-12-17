import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ShieldAlert } from 'lucide-react';
import { FOOD_BY_ID, FOOD_ITEMS } from '../../../pet/catalog';
import { playSfx } from '../../../pokemate/sound';
import { ItemPixelIcon, PixelPokeballIcon } from '../ItemPixelIcon';
import { MinigameResultCard, MinigameShell } from './minigameTheme';

interface PixelMemoryGameProps {
  nickname: string;
  previousBest?: number;
  onFinish: (score: number, coins: number) => void;
  onClose: () => void;
}

interface CardTile {
  uid: number;
  foodId: string;
  matched: boolean;
}

const TOTAL_SECONDS = 55;

// 12 distinct pixel food icons -> 24 cards (6x4 grid)
const MEMORY_FOOD_IDS = [
  'baya_aranja',
  'manzana',
  'platano',
  'zanahoria',
  'sandia',
  'huevo_frito',
  'onigiri',
  'ramen',
  'curry_especial',
  'zumo_baya',
  'pina_tropical',
  'queso_artesano',
] as const;

function buildDeck(): CardTile[] {
  const raw = [...MEMORY_FOOD_IDS, ...MEMORY_FOOD_IDS].map((foodId, i) => ({
    uid: i,
    foodId,
    matched: false,
  }));
  for (let i = raw.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [raw[i], raw[j]] = [raw[j], raw[i]];
  }
  return raw;
}

export const PixelMemoryGame: React.FC<PixelMemoryGameProps> = ({
  nickname,
  previousBest = 0,
  onFinish,
  onClose,
}) => {
  const [deck, setDeck] = useState<CardTile[]>(() => buildDeck());
  const [flipped, setFlipped] = useState<number[]>([]);
  const [moves, setMoves] = useState(0);
  const [streak, setStreak] = useState(0);
  const [wrongStreak, setWrongStreak] = useState(0);
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(TOTAL_SECONDS);
  const [busy, setBusy] = useState(false);
  const [spamLocked, setSpamLocked] = useState(false);
  const [penaltyFlash, setPenaltyFlash] = useState<string | null>(null);
  const [shakeTick, setShakeTick] = useState(0);

  // Synchronous anti-spam locks so rapid taps can never bypass state updates
  const lockRef = useRef(false);
  const lastClickTsRef = useRef(0);
  const timersRef = useRef<number[]>([]);

  const matchedPairs = useMemo(() => deck.filter((c) => c.matched).length / 2, [deck]);
  const allMatched = matchedPairs === MEMORY_FOOD_IDS.length;
  const timedOut = !allMatched && timeLeft <= 0;
  const gameEnded = allMatched || timedOut;

  // Cleanup any pending timeouts on unmount
  useEffect(() => {
    return () => {
      for (const id of timersRef.current) window.clearTimeout(id);
    };
  }, []);

  // Countdown timer
  useEffect(() => {
    if (gameEnded) return;
    const interval = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          playSfx('fail');
          setShakeTick((n) => n + 1);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [gameEnded]);

  const schedule = (fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms);
    timersRef.current.push(id);
  };

  const handleFlip = (idx: number) => {
    const now = performance.now();
    // Anti-spam debounce (minimum 180ms between clicks) + strict lock during pair resolution or cooldown
    if (lockRef.current || busy || spamLocked || gameEnded) return;
    if (now - lastClickTsRef.current < 180) return;
    if (deck[idx].matched || flipped.includes(idx)) return;
    if (flipped.length >= 2) return;

    lastClickTsRef.current = now;
    playSfx('tap');
    const nextFlipped = [...flipped, idx];
    setFlipped(nextFlipped);

    if (nextFlipped.length === 2) {
      lockRef.current = true;
      setBusy(true);
      setMoves((m) => m + 1);
      const [a, b] = nextFlipped;

      if (deck[a].foodId === deck[b].foodId) {
        const nextStreak = streak + 1;
        playSfx(nextStreak >= 2 ? 'combo' : 'berry');
        setStreak(nextStreak);
        setWrongStreak(0);
        setScore((s) => s + 30 + nextStreak * 10);
        setDeck((prev) =>
          prev.map((c, i) => (i === a || i === b ? { ...c, matched: true } : c))
        );
        schedule(() => {
          setFlipped([]);
          setBusy(false);
          lockRef.current = false;
        }, 240);
      } else {
        const nextWrong = wrongStreak + 1;
        setStreak(0);
        setWrongStreak(nextWrong);
        setShakeTick((n) => n + 1);

        // Penalize blind clicking: -3s on every miss, and extra lockout + -5s on 2 misses in a row
        const isSpam = nextWrong >= 2;
        const timePenalty = isSpam ? 5 : 3;
        setTimeLeft((t) => Math.max(0, t - timePenalty));
        setPenaltyFlash(
          isSpam ? '¡No toques a lo loco! -5s y pausa' : '-3s por fallo'
        );
        if (isSpam) {
          setSpamLocked(true);
          setWrongStreak(0);
          playSfx('fail');
        } else {
          playSfx('miss');
        }

        schedule(() => {
          setFlipped([]);
          if (isSpam) {
            schedule(() => {
              setSpamLocked(false);
              setBusy(false);
              setPenaltyFlash(null);
              lockRef.current = false;
            }, 1050);
          } else {
            setBusy(false);
            setPenaltyFlash(null);
            lockRef.current = false;
          }
        }, 720);
      }
    }
  };

  const timeBonus = allMatched ? timeLeft * 8 : 0;
  const totalScore = score + timeBonus;
  // Tightly balanced coin payout: 1 to 10 coins max
  const coinsEarned = allMatched
    ? Math.max(5, Math.min(10, Math.round(totalScore / 85)))
    : Math.max(1, Math.min(4, Math.floor(matchedPairs / 3)));

  return (
    <MinigameShell
      title="Memorama Pixel"
      subtitle={`12 parejas contrarreloj con ${nickname}`}
      badgeText={`${timeLeft}s`}
      badgeAlert={timeLeft <= 15 && !gameEnded}
      shakeTick={shakeTick}
      maxWidthClass="max-w-[460px]"
      onClose={onClose}
    >
      {/* Status & anti-spam feedback strip */}
      <div className="px-3.5 py-1.5 bg-[#f3e6ca] border-b border-[#dfd0b0] flex items-center justify-between gap-2 text-[11px] font-pixel font-bold text-[#5d546d]">
        <span>
          Parejas: {matchedPairs}/{MEMORY_FOOD_IDS.length} · Turnos: {moves}
        </span>
        {penaltyFlash ? (
          <span className="text-[#b91c1c] inline-flex items-center gap-1">
            <ShieldAlert className="w-3.5 h-3.5" /> {penaltyFlash}
          </span>
        ) : (
          <span className="text-[#8a6a35]">Fallo = -3s</span>
        )}
      </div>

      {/* Warm Cozy Wooden & Green-Sage Felt Card Tabletop */}
      <div
        className="relative p-3 sm:p-4"
        style={{
          background: 'linear-gradient(to bottom, #729c68 0%, #588250 100%)',
        }}
      >
        <div className="p-2.5 rounded-2xl bg-[#9e693a] border-[3px] border-[#4a2610] shadow-[inset_0_3px_0_#c78d56]">
          <div className="grid grid-cols-6 gap-1.5 sm:gap-2 max-w-[410px] mx-auto">
            {deck.map((card, idx) => {
              const revealed = card.matched || flipped.includes(idx);
              const item = FOOD_BY_ID.get(card.foodId) || FOOD_ITEMS[0];
              return (
                <button
                  key={card.uid}
                  type="button"
                  disabled={busy || spamLocked || card.matched || gameEnded}
                  onClick={() => handleFlip(idx)}
                  className={`aspect-square rounded-xl border-2 flex items-center justify-center transition-all shadow-[0_2px_0_rgba(45,28,12,0.35)] ${
                    card.matched
                      ? 'bg-[#dcfce7] border-[#2e8540] cursor-default'
                      : revealed
                      ? 'bg-[#fff9db] border-[#d49c33] cursor-default'
                      : spamLocked
                      ? 'bg-[#7c2d2d] border-[#fca5a5] cursor-not-allowed opacity-75'
                      : busy
                      ? 'bg-[#3b416c] border-[#252947] cursor-wait'
                      : 'bg-[#46518a] hover:bg-[#5764a6] border-[#252947] cursor-pointer active:translate-y-0.5'
                  }`}
                >
                  {revealed ? (
                    <ItemPixelIcon item={item} size={30} />
                  ) : (
                    <PixelPokeballIcon size={24} />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {spamLocked && !gameEnded && (
          <div className="mt-2.5 px-3 py-1.5 rounded-xl bg-[#7f1d1d]/92 border-2 border-[#fca5a5] text-center text-[11px] font-pixel font-bold text-[#fef2f2]">
            ¡Calma! Memoriza antes de tocar (pausa anti-spam)
          </div>
        )}

        {gameEnded && (
          <div className="absolute inset-0 z-30 bg-[#1c203b]/82 flex items-center justify-center p-4">
            <MinigameResultCard
              headline={allMatched ? '¡Tablero completado!' : '¡Tiempo agotado!'}
              score={totalScore}
              scoreUnit="pts"
              previousBest={previousBest}
              coins={coinsEarned}
              detailLine={`${matchedPairs}/${MEMORY_FOOD_IDS.length} parejas en ${moves} turnos`}
              onClaim={() => onFinish(totalScore, coinsEarned)}
            />
          </div>
        )}
      </div>

      <div className="px-4 py-3 bg-[#fbf4e3] border-t-2 border-[#e2d2b0] flex items-center justify-between text-xs font-pixel font-bold text-[#5e544a]">
        <span>Puntos: {score}</span>
        <span>Racha x{Math.max(1, streak)}</span>
      </div>
    </MinigameShell>
  );
};
