import React, { useEffect, useRef, useState } from 'react';
import { playSfx } from '../../../pokemate/sound';
import { FoodPixelIcon } from '../../../sanctuary/FoodPixelIcon';
import { PixelCoinIcon } from '../ItemPixelIcon';
import { PixelPokemonSprite } from '../PixelPokemonSprite';
import {
  MinigameResultCard,
  MinigameShell,
  PixelBombIcon,
  PixelHeartIcon,
  PixelRibbonBanner,
  PixelRottenBerryIcon,
} from './minigameTheme';

interface BerryWhackGameProps {
  dex: number;
  nickname: string;
  previousBest?: number;
  onFinish: (score: number, coins: number) => void;
  onClose: () => void;
}

type HoleKind = 'empty' | 'berry' | 'golden' | 'bomb' | 'rotten';

interface HoleSlot {
  kind: HoleKind;
  expiresAt: number;
  popText?: string;
  popTone?: 'good' | 'bad';
  popUntil?: number;
}

const MAX_LIVES = 3;
const ROUND_DURATION_SEC = 35;

export const BerryWhackGame: React.FC<BerryWhackGameProps> = ({
  dex,
  nickname,
  previousBest = 0,
  onFinish,
  onClose,
}) => {
  const [holes, setHoles] = useState<HoleSlot[]>(() =>
    Array.from({ length: 9 }, () => ({ kind: 'empty', expiresAt: 0 }))
  );
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [lives, setLives] = useState(MAX_LIVES);
  const [timeLeft, setTimeLeft] = useState(ROUND_DURATION_SEC);
  const [ended, setEnded] = useState(false);
  const [shakeTick, setShakeTick] = useState(0);

  const scoreRef = useRef(0);
  const livesRef = useRef(MAX_LIVES);
  const endedRef = useRef(false);
  const startMsRef = useRef(Date.now());

  useEffect(() => {
    const iv = window.setInterval(() => {
      if (endedRef.current) return;
      const now = Date.now();
      const elapsed = (now - startMsRef.current) / 1000;
      const remain = Math.max(0, Math.ceil(ROUND_DURATION_SEC - elapsed));
      setTimeLeft(remain);

      if (remain <= 0) {
        endedRef.current = true;
        setEnded(true);
        playSfx('win');
        return;
      }

      const progress = elapsed / ROUND_DURATION_SEC;
      const maxActive = progress > 0.65 ? 4 : progress > 0.3 ? 3 : 2;
      const lifeMs = Math.round(1260 - progress * 520);

      setHoles((prev) => {
        let changed = false;
        const next = prev.map((h) => {
          if (h.kind !== 'empty' && now >= h.expiresAt) {
            changed = true;
            return { ...h, kind: 'empty' as HoleKind, expiresAt: 0 };
          }
          if (h.popText && h.popUntil && now >= h.popUntil) {
            changed = true;
            return { ...h, popText: undefined, popUntil: undefined };
          }
          return h;
        });

        const activeCount = next.filter((h) => h.kind !== 'empty').length;
        if (activeCount < maxActive && Math.random() < 0.38 + progress * 0.25) {
          const emptyIndices = next
            .map((h, i) => (h.kind === 'empty' ? i : -1))
            .filter((i) => i >= 0);
          if (emptyIndices.length > 0) {
            const idx = emptyIndices[Math.floor(Math.random() * emptyIndices.length)];
            const roll = Math.random();
            let kind: HoleKind = 'berry';
            if (roll < 0.15) kind = 'golden';
            else if (roll < 0.34 + progress * 0.12) kind = 'bomb';
            else if (roll < 0.45 + progress * 0.08) kind = 'rotten';
            next[idx] = {
              ...next[idx],
              kind,
              expiresAt: now + (kind === 'golden' ? Math.round(lifeMs * 0.78) : lifeMs),
            };
            changed = true;
          }
        }
        return changed ? next : prev;
      });
    }, 150);

    return () => window.clearInterval(iv);
  }, []);

  const handleTapHole = (idx: number) => {
    if (endedRef.current) return;
    const hole = holes[idx];
    if (hole.kind === 'empty') return;
    const now = Date.now();

    if (hole.kind === 'berry' || hole.kind === 'golden') {
      const nextCombo = combo + 1;
      const mult = nextCombo >= 10 ? 3 : nextCombo >= 5 ? 2 : 1;
      const pts = (hole.kind === 'golden' ? 25 : 10) * mult;
      scoreRef.current += pts;
      setScore(scoreRef.current);
      setCombo(nextCombo);
      setMaxCombo((m) => Math.max(m, nextCombo));
      playSfx(hole.kind === 'golden' ? 'coin' : nextCombo % 5 === 0 ? 'combo' : 'berry');
      setHoles((prev) =>
        prev.map((h, i) =>
          i === idx
            ? {
                kind: 'empty',
                expiresAt: 0,
                popText: `+${pts}`,
                popTone: 'good',
                popUntil: now + 450,
              }
            : h
        )
      );
    } else {
      const nextLives = livesRef.current - 1;
      livesRef.current = nextLives;
      setLives(nextLives);
      setCombo(0);
      setShakeTick((s) => s + 1);
      playSfx(nextLives <= 0 ? 'fail' : 'miss');
      setHoles((prev) =>
        prev.map((h, i) =>
          i === idx
            ? {
                kind: 'empty',
                expiresAt: 0,
                popText: hole.kind === 'bomb' ? '¡BUM!' : '¡PUAJ!',
                popTone: 'bad',
                popUntil: now + 550,
              }
            : h
        )
      );
      if (nextLives <= 0) {
        endedRef.current = true;
        setEnded(true);
      }
    }
  };

  const coinsEarned = Math.max(1, Math.min(10, Math.floor(score / 48) + 1));

  return (
    <MinigameShell
      title="¡Toca la Baya!"
      subtitle={`Toca bayas y monedas rápidas con ${nickname}. ¡Evita bombas y podridas!`}
      badgeText={`${score} pts · ${timeLeft}s`}
      badgeAlert={lives <= 1 || timeLeft <= 5}
      shakeTick={shakeTick}
      maxWidthClass="max-w-[440px]"
      onClose={onClose}
    >
      {/* 16-bit Pixel Garden Sky + Wooden Fence + Checkered Lawn */}
      <div
        className="relative px-3.5 pt-3 pb-3.5 space-y-2.5 overflow-hidden"
        style={{
          background:
            'repeating-linear-gradient(to bottom, #6cc0ec 0px, #6cc0ec 28px, #87d1f4 28px, #87d1f4 56px, #4ba64c 56px, #4ba64c 100%)',
        }}
      >
        {/* Pixel clouds */}
        <div className="pointer-events-none absolute top-3 left-5 w-14 h-3.5 bg-white/90" />
        <div className="pointer-events-none absolute top-2 left-8 w-8 h-2 bg-white" />
        <div className="pointer-events-none absolute top-4 right-7 w-12 h-3 bg-white/85" />

        {/* Cozy Companion Strip & Hearts */}
        <div className="relative z-10 flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-[#24592c]/92 border-2 border-[#16381b] shadow-[0_3px_0_rgba(16,42,20,0.45)]">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 rounded-lg bg-[#6ec452] border-2 border-[#1e4d23] flex items-center justify-center overflow-hidden shrink-0">
              <PixelPokemonSprite
                dex={dex}
                isSleeping={false}
                isDirty={false}
                isExcited={combo >= 3}
                soapLevel={0}
                enableWander={false}
                sizePx={40}
              />
            </div>
            <div className="flex items-center gap-1">
              {Array.from({ length: MAX_LIVES }).map((_, i) => (
                <PixelHeartIcon key={i} active={i < lives} size={16} />
              ))}
            </div>
          </div>

          <PixelRibbonBanner
            text={
              combo >= 3
                ? `Combo x${combo >= 10 ? 3 : combo >= 5 ? 2 : 1} (${combo})`
                : '¡Cosecha rápida!'
            }
            tone={combo >= 5 ? 'gold' : 'blue'}
          />
        </div>

        {/* Wooden Garden Box + 3x3 Pixel Soil Burrows */}
        <div className="relative z-10 p-2 rounded-2xl bg-[#8f5b2e] border-[3px] border-[#4a2610] shadow-[inset_0_3px_0_#c78d56,0_5px_0_rgba(32,58,24,0.45)]">
          <div
            className="grid grid-cols-3 gap-2 p-2 rounded-xl border-2 border-[#205425]"
            style={{
              backgroundColor: '#419446',
              backgroundImage:
                'linear-gradient(45deg, #37823c 25%, transparent 25%), linear-gradient(-45deg, #37823c 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #37823c 75%), linear-gradient(-45deg, transparent 75%, #37823c 75%)',
              backgroundSize: '20px 20px',
              backgroundPosition: '0 0, 0 10px, 10px -10px, -10px 0px',
            }}
          >
            {holes.map((h, idx) => (
              <button
                key={idx}
                type="button"
                onPointerDown={() => handleTapHole(idx)}
                className="relative aspect-square rounded-xl bg-[#2d6e32]/90 border-2 border-[#18401c] shadow-[inset_0_3px_0_#1e4d23,0_3px_0_#153818] flex flex-col items-center justify-end pb-2 cursor-pointer active:scale-95 transition-transform overflow-hidden select-none touch-manipulation"
              >
                {/* Pixel soil mound + dark burrow */}
                <div className="relative w-[80%] h-6 flex flex-col items-center justify-end">
                  <div className="w-full h-4 bg-[#784621] border-2 border-[#3d210d] rounded-md shadow-[inset_0_2px_0_#9c5d30]" />
                  <div className="absolute top-0.5 w-[76%] h-2.5 bg-[#261407] border border-[#4a2610] rounded-sm" />
                </div>

                {/* 16-bit Pixel Pop-up Object */}
                {h.kind !== 'empty' && (
                  <div className="absolute inset-0 flex items-center justify-center pb-3 animate-pet-bounce pointer-events-none">
                    {h.kind === 'berry' && (
                      <div className="w-12 h-12 rounded-xl bg-[#3b74e6] border-2 border-[#172554] shadow-[inset_0_2px_0_#93c5fd,0_3px_0_#111c40] flex items-center justify-center">
                        <FoodPixelIcon foodId="blueberries" size={30} />
                      </div>
                    )}
                    {h.kind === 'golden' && (
                      <div className="w-12 h-12 rounded-xl bg-[#eab308] border-2 border-[#451a03] shadow-[inset_0_2px_0_#fef08a,0_3px_0_#78350f] flex items-center justify-center">
                        <PixelCoinIcon size={30} />
                      </div>
                    )}
                    {h.kind === 'bomb' && (
                      <div className="w-12 h-12 rounded-xl bg-[#334155] border-2 border-[#0f172a] shadow-[inset_0_2px_0_#94a3b8,0_3px_0_#020617] flex items-center justify-center">
                        <PixelBombIcon size={32} />
                      </div>
                    )}
                    {h.kind === 'rotten' && (
                      <div className="w-12 h-12 rounded-xl bg-[#4d7c0f] border-2 border-[#1a2e05] shadow-[inset_0_2px_0_#bef264,0_3px_0_#1a2e05] flex items-center justify-center">
                        <PixelRottenBerryIcon size={30} />
                      </div>
                    )}
                  </div>
                )}

                {h.popText && (
                  <span
                    className={`pointer-events-none absolute top-1.5 font-pixel text-xs font-bold drop-shadow-[0_2px_0_#181c36] ${
                      h.popTone === 'good' ? 'text-[#fef08a]' : 'text-[#fca5a5]'
                    }`}
                  >
                    {h.popText}
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>

        {ended && (
          <div className="absolute inset-0 bg-[#141938]/82 flex items-center justify-center p-4 z-20">
            <MinigameResultCard
              headline={lives > 0 ? '¡Cosecha completada!' : '¡Cuidado con las trampas!'}
              score={score}
              previousBest={previousBest}
              coins={coinsEarned}
              detailLine={`Mejor combo seguido: ${maxCombo}`}
              onClaim={() => onFinish(score, coinsEarned)}
            />
          </div>
        )}
      </div>

      <div className="px-4 py-2.5 bg-[#fbf4e3] border-t-2 border-[#e2d2b0] flex items-center justify-center gap-3 text-[11px] font-pixel font-bold text-[#5e544a]">
        <span className="inline-flex items-center gap-1">
          <FoodPixelIcon foodId="blueberries" size={14} /> +10
        </span>
        <span className="inline-flex items-center gap-1">
          <PixelCoinIcon size={14} /> +25
        </span>
        <span className="inline-flex items-center gap-1 text-[#b91c1c]">
          <PixelBombIcon size={14} /> / <PixelRottenBerryIcon size={14} /> -1 vida
        </span>
      </div>
    </MinigameShell>
  );
};
