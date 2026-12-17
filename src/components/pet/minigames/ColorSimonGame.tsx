import React, { useCallback, useEffect, useRef, useState } from 'react';
import { playSfx } from '../../../pokemate/sound';
import { PixelPokemonSprite } from '../PixelPokemonSprite';
import { MinigameResultCard, MinigameShell, PixelRibbonBanner } from './minigameTheme';

interface ColorSimonGameProps {
  dex: number;
  nickname: string;
  previousBest?: number;
  onFinish: (score: number, coins: number) => void;
  onClose: () => void;
}

const PADS = [
  { id: 0, name: 'Azul', bg: '#467fd1', lit: '#7ab8ff', border: '#264b85', freq: 330 },
  { id: 1, name: 'Rojo', bg: '#d45151', lit: '#ff8a8a', border: '#822727', freq: 440 },
  { id: 2, name: 'Verde', bg: '#55ad58', lit: '#8ee68a', border: '#29692d', freq: 554 },
  { id: 3, name: 'Ámbar', bg: '#e08b36', lit: '#ffc46e', border: '#8a4a12', freq: 659 },
] as const;

function playTone(freq: number, ms = 220) {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + ms / 1000);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + ms / 1000 + 0.02);
    window.setTimeout(() => ctx.close(), ms + 80);
  } catch {
    // Ignore blocked audio
  }
}

export const ColorSimonGame: React.FC<ColorSimonGameProps> = ({
  dex,
  nickname,
  previousBest = 0,
  onFinish,
  onClose,
}) => {
  const [sequence, setSequence] = useState<number[]>([]);
  const [litPad, setLitPad] = useState<number | null>(null);
  const [phase, setPhase] = useState<'showing' | 'input' | 'gameover'>('showing');
  const [inputIndex, setInputIndex] = useState(0);
  const [round, setRound] = useState(0);
  const [stepClock, setStepClock] = useState(3.2);
  const [shakeTick, setShakeTick] = useState(0);
  const timersRef = useRef<number[]>([]);

  const clearTimers = () => {
    for (const id of timersRef.current) window.clearTimeout(id);
    timersRef.current = [];
  };

  const playSequence = useCallback((seq: number[]) => {
    clearTimers();
    setPhase('showing');
    setInputIndex(0);
    const stepMs = Math.max(240, 500 - seq.length * 24);

    seq.forEach((padId, i) => {
      const tOn = window.setTimeout(() => {
        setLitPad(padId);
        playTone(PADS[padId].freq, stepMs * 0.62);
      }, 360 + i * stepMs);
      const tOff = window.setTimeout(() => {
        setLitPad(null);
      }, 360 + i * stepMs + stepMs * 0.65);
      timersRef.current.push(tOn, tOff);
    });

    const tDone = window.setTimeout(() => {
      setLitPad(null);
      setPhase('input');
    }, 420 + seq.length * stepMs);
    timersRef.current.push(tDone);
  }, []);

  useEffect(() => {
    const first = [Math.floor(Math.random() * 4), Math.floor(Math.random() * 4)];
    setSequence(first);
    setRound(1);
    playSequence(first);
    return clearTimers;
  }, [playSequence]);

  // Per-step countdown so hesitation ends the streak
  useEffect(() => {
    if (phase !== 'input') return;
    const limit = Math.max(2.0, 3.2 - round * 0.12);
    setStepClock(limit);
    const iv = window.setInterval(() => {
      setStepClock((prev) => {
        const next = Math.max(0, +(prev - 0.1).toFixed(1));
        if (next <= 0) {
          window.clearInterval(iv);
          playSfx('fail');
          setShakeTick((n) => n + 1);
          setPhase('gameover');
        }
        return next;
      });
    }, 100);
    return () => window.clearInterval(iv);
  }, [phase, inputIndex, round]);

  const handlePadPress = (padId: number) => {
    if (phase !== 'input') return;
    setLitPad(padId);
    playTone(PADS[padId].freq, 160);
    window.setTimeout(() => setLitPad((cur) => (cur === padId ? null : cur)), 170);

    if (sequence[inputIndex] !== padId) {
      playSfx('fail');
      setShakeTick((n) => n + 1);
      setPhase('gameover');
      return;
    }

    const nextIdx = inputIndex + 1;
    if (nextIdx >= sequence.length) {
      playSfx('combo');
      const nextSeq = [...sequence, Math.floor(Math.random() * 4)];
      setSequence(nextSeq);
      setRound((r) => r + 1);
      setPhase('showing');
      const t = window.setTimeout(() => playSequence(nextSeq), 420);
      timersRef.current.push(t);
    } else {
      setInputIndex(nextIdx);
    }
  };

  const completedRounds = Math.max(0, round - 1);
  // Tightly balanced coin payout: 1 to 9 coins max
  const coinsEarned = completedRounds === 0 ? 1 : Math.min(9, 1 + completedRounds);

  const promptText =
    phase === 'showing'
      ? `Observa a ${nickname}…`
      : phase === 'input'
      ? `¡Tu turno! (${inputIndex}/${sequence.length}) · ${stepClock.toFixed(1)}s`
      : `¡Ups! Superaste ${completedRounds} rondas`;

  return (
    <MinigameShell
      title="Simón de Colores"
      subtitle={`Mira el color que ilumina ${nickname} y repite el orden`}
      badgeText={`Ronda ${round}`}
      shakeTick={shakeTick}
      maxWidthClass="max-w-[420px]"
      onClose={onClose}
    >
      {/* 16-bit Starry Twilight Arcade Tabletop */}
      <div
        className="relative p-4 flex flex-col items-center overflow-hidden"
        style={{
          background:
            'repeating-linear-gradient(to bottom, #1a1e46 0px, #1a1e46 42px, #252c61 42px, #252c61 84px, #343f7e 84px, #343f7e 126px)',
        }}
      >
        <span className="pointer-events-none absolute top-3 left-5 w-1 h-1 bg-[#fef08a]" />
        <span className="pointer-events-none absolute top-7 right-7 w-1.5 h-1.5 bg-[#e0f2fe]" />
        <span className="pointer-events-none absolute bottom-6 left-8 w-1 h-1 bg-[#c7d2fe]" />
        <PixelRibbonBanner
          text={promptText}
          tone={phase === 'gameover' ? 'red' : phase === 'input' ? 'gold' : 'blue'}
          className="mb-3"
        />

        {/* 2x2 Beveled Jewel-Toned Pads inside Wooden Frame */}
        <div className="relative grid grid-cols-2 gap-3 w-full max-w-[310px] aspect-square p-3 rounded-2xl bg-[#8f5b2e] border-[3px] border-[#4a2610] shadow-[inset_0_3px_0_#b57a44,0_4px_0_rgba(68,36,12,0.3)]">
          {PADS.map((pad) => {
            const isLit = litPad === pad.id;
            return (
              <button
                key={pad.id}
                type="button"
                disabled={phase !== 'input'}
                onClick={() => handlePadPress(pad.id)}
                style={{
                  backgroundColor: isLit ? pad.lit : pad.bg,
                  borderColor: isLit ? '#fff9db' : pad.border,
                  boxShadow: isLit
                    ? `0 0 18px ${pad.lit}, inset 0 3px 0 rgba(255,255,255,0.75)`
                    : 'inset 0 3px 0 rgba(255,255,255,0.35), 0 4px 0 rgba(35,24,14,0.45)',
                }}
                className="relative rounded-xl border-[3px] flex flex-col items-center justify-end p-2.5 font-pixel font-bold text-white text-xs sm:text-sm transition-all active:scale-95 cursor-pointer disabled:cursor-default overflow-hidden"
              >
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute top-1.5 left-2 w-6 h-1.5 bg-white/50"
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute top-3.5 left-2 w-2.5 h-1 bg-white/40"
                />
                <span className="drop-shadow-[0_1px_0_rgba(24,28,54,0.65)]">{pad.name}</span>
              </button>
            );
          })}

          {/* Center Cream-and-Gold Medallion with Chosen Pokémon */}
          <div
            style={{
              borderColor: litPad !== null ? PADS[litPad].lit : '#e6b64c',
            }}
            className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-26 h-26 rounded-full bg-[#fffaf0] border-4 shadow-[0_4px_0_rgba(68,36,12,0.45)] flex items-center justify-center transition-colors"
          >
            <PixelPokemonSprite
              dex={dex}
              isSleeping={false}
              isDirty={false}
              isExcited={litPad !== null}
              soapLevel={0}
              enableWander={false}
              sizePx={88}
            />
          </div>
        </div>

        {phase === 'gameover' && (
          <div className="absolute inset-0 z-30 bg-[#1c203b]/80 flex items-center justify-center p-4">
            <MinigameResultCard
              headline="¡Secuencia terminada!"
              score={completedRounds}
              scoreUnit={completedRounds === 1 ? 'ronda' : 'rondas'}
              previousBest={previousBest}
              coins={coinsEarned}
              onClaim={() => onFinish(completedRounds, coinsEarned)}
            />
          </div>
        )}
      </div>

      <div className="px-4 py-3 bg-[#fbf4e3] border-t-2 border-[#e2d2b0] text-center text-xs font-pixel font-bold text-[#5e544a]">
        Azul · Rojo · Verde · Ámbar — Secuencia infinita
      </div>
    </MinigameShell>
  );
};
