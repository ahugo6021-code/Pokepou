import React, { useCallback, useEffect, useRef, useState } from 'react';
import { FOOD_ITEMS } from '../../../pet/catalog';
import { playSfx } from '../../../pokemate/sound';
import { ItemPixelIcon } from '../ItemPixelIcon';
import { PixelPokemonSprite } from '../PixelPokemonSprite';
import { MinigameResultCard, MinigameShell, PixelRibbonBanner } from './minigameTheme';

interface BerryCupsGameProps {
  dex: number;
  nickname: string;
  previousBest?: number;
  onFinish: (score: number, coins: number) => void;
  onClose: () => void;
}

/**
 * Crisp 16-bit wooden mystery crate sprite rendered with pure pixel geometry
 * matching the reference mockup (corner brackets, beveled planks, bold `?`, motion lines).
 */
const PixelMysteryCrate: React.FC<{
  highlighted: boolean;
  shuffling: boolean;
  lifted: boolean;
}> = ({ highlighted, shuffling, lifted }) => {
  return (
    <div
      className={`relative w-16 h-16 transition-transform duration-300 ${
        lifted ? '-translate-y-8' : 'translate-y-0'
      }`}
    >
      {/* Animated motion lines on sides while shuffling */}
      {shuffling && (
        <>
          <span className="pointer-events-none absolute -left-2.5 top-3 w-1.5 h-6 border-l-2 border-[#fff8dc]/80 rounded-full" />
          <span className="pointer-events-none absolute -right-2.5 top-3 w-1.5 h-6 border-r-2 border-[#fff8dc]/80 rounded-full" />
        </>
      )}
      <svg
        viewBox="0 0 24 24"
        className="w-full h-full pixelated drop-shadow-[0_4px_0_rgba(68,36,12,0.45)]"
        shapeRendering="crispEdges"
      >
        {/* Outer dark wood border */}
        <rect x="1" y="1" width="22" height="22" fill="#4a2610" />
        {/* Top light bevel plank */}
        <rect x="2" y="2" width="20" height="3" fill={highlighted ? '#fde047' : '#e0a557'} />
        {/* Frame inner rim */}
        <rect x="2" y="5" width="20" height="17" fill={highlighted ? '#eab308' : '#b87234'} />
        {/* Recessed plank center */}
        <rect x="5" y="6" width="14" height="13" fill={highlighted ? '#ca8a04' : '#965624'} />
        {/* Horizontal plank grooves */}
        <rect x="5" y="10" width="14" height="1" fill="#6b3a17" />
        <rect x="5" y="14" width="14" height="1" fill="#6b3a17" />
        {/* Corner wooden rivets */}
        <rect x="3" y="3" width="2" height="2" fill="#6b3a17" />
        <rect x="19" y="3" width="2" height="2" fill="#6b3a17" />
        <rect x="3" y="19" width="2" height="2" fill="#6b3a17" />
        <rect x="19" y="19" width="2" height="2" fill="#6b3a17" />
        {/* Bold Pixel Question Mark '?' */}
        <rect x="9" y="7" width="6" height="2" fill="#fff3c4" />
        <rect x="8" y="8" width="2" height="2" fill="#fff3c4" />
        <rect x="14" y="8" width="2" height="3" fill="#fff3c4" />
        <rect x="11" y="11" width="4" height="2" fill="#fff3c4" />
        <rect x="11" y="13" width="2" height="2" fill="#fff3c4" />
        <rect x="11" y="16" width="2" height="2" fill="#fff3c4" />
        {/* Question mark dark drop shadow */}
        <rect x="15" y="9" width="1" height="3" fill="#4a2610" />
        <rect x="13" y="13" width="1" height="2" fill="#4a2610" />
        <rect x="13" y="16" width="1" height="2" fill="#4a2610" />
      </svg>
    </div>
  );
};

export const BerryCupsGame: React.FC<BerryCupsGameProps> = ({
  dex,
  nickname,
  previousBest = 0,
  onFinish,
  onClose,
}) => {
  const [streak, setStreak] = useState(0);
  const [cupCount, setCupCount] = useState(3);
  const [slotOrder, setSlotOrder] = useState<number[]>([0, 1, 2]);
  const [berryCupId, setBerryCupId] = useState(1);
  const [phase, setPhase] = useState<'reveal' | 'shuffling' | 'guess' | 'won' | 'lost'>('reveal');
  const [liftedCup, setLiftedCup] = useState<number | null>(null);
  const [swapSpeedMs, setSwapSpeedMs] = useState(410);
  const [shakeTick, setShakeTick] = useState(0);
  const [showResult, setShowResult] = useState(false);
  const timersRef = useRef<number[]>([]);

  const clearTimers = () => {
    for (const id of timersRef.current) window.clearTimeout(id);
    timersRef.current = [];
  };

  const startRound = useCallback((nextStreak: number) => {
    clearTimers();
    const count = nextStreak >= 3 ? 5 : nextStreak >= 1 ? 4 : 3;
    const initialOrder = Array.from({ length: count }, (_, i) => i);
    const chosenBerryCup = Math.floor(Math.random() * count);
    const speed = Math.max(105, 300 - nextStreak * 38);
    const swaps = 7 + Math.min(12, nextStreak * 3);

    setCupCount(count);
    setSlotOrder(initialOrder);
    setBerryCupId(chosenBerryCup);
    setLiftedCup(chosenBerryCup);
    setSwapSpeedMs(speed);
    setPhase('reveal');

    const tHide = window.setTimeout(() => {
      setLiftedCup(null);
      setPhase('shuffling');

      let currentOrder = [...initialOrder];
      for (let s = 0; s < swaps; s++) {
        const tSwap = window.setTimeout(() => {
          const a = Math.floor(Math.random() * count);
          let b = Math.floor(Math.random() * count);
          while (b === a) b = Math.floor(Math.random() * count);
          const next = [...currentOrder];
          const tmp = next[a];
          next[a] = next[b];
          next[b] = tmp;
          currentOrder = next;
          setSlotOrder(next);
          playSfx('tap');
        }, 200 + s * (speed + 20));
        timersRef.current.push(tSwap);
      }

      const tReady = window.setTimeout(() => {
        setPhase('guess');
      }, 260 + swaps * (speed + 20));
      timersRef.current.push(tReady);
    }, 720);
    timersRef.current.push(tHide);
  }, []);

  useEffect(() => {
    startRound(0);
    return clearTimers;
  }, [startRound]);

  const handlePickCup = (cupId: number) => {
    if (phase !== 'guess') return;
    setLiftedCup(cupId);
    if (cupId === berryCupId) {
      const nextStreak = streak + 1;
      playSfx(nextStreak >= 3 ? 'combo' : 'win');
      setStreak(nextStreak);
      setPhase('won');
      const tNext = window.setTimeout(() => startRound(nextStreak), 1100);
      timersRef.current.push(tNext);
    } else {
      playSfx('fail');
      setShakeTick((n) => n + 1);
      setPhase('lost');
      const tShow = window.setTimeout(() => setShowResult(true), 700);
      timersRef.current.push(tShow);
    }
  };

  // Tightly balanced coin payout: 1 to 9 coins max
  const coinsEarned = streak === 0 ? 1 : Math.min(9, 1 + Math.floor(streak * 1.4));

  const promptText =
    phase === 'reveal'
      ? `¡Atento! ${nickname} esconde la baya…`
      : phase === 'shuffling'
      ? '¡Sigue la caja con la vista!'
      : phase === 'guess'
      ? '¿En qué caja está la baya?'
      : phase === 'won'
      ? '¡Acertaste! Ahora más rápido…'
      : '¡Fallaste! Estaba en la caja dorada';

  return (
    <MinigameShell
      title="¿Dónde está la Baya?"
      subtitle={`${nickname} esconde la baya y mezcla las cajas cada vez más rápido`}
      badgeText={`Racha: ${streak}`}
      shakeTick={shakeTick}
      maxWidthClass="max-w-[460px]"
      onClose={onClose}
    >
      {/* Warm Golden-Cream Stage matching Reference Mockup */}
      <div
        className="relative px-4 pt-4 pb-6 flex flex-col items-center overflow-hidden"
        style={{
          background: 'linear-gradient(to bottom, #fdf0c9 0%, #f8db9e 68%, #f1c474 100%)',
        }}
      >
        {/* 16-Bit RPG Blue-and-Gold Ribbon Prompt */}
        <PixelRibbonBanner
          text={promptText}
          tone={phase === 'lost' ? 'red' : phase === 'won' ? 'gold' : 'blue'}
          className="mb-1"
        />

        {/* Chosen Pokémon hovering/standing behind table */}
        <div className="-mb-3 z-10">
          <PixelPokemonSprite
            dex={dex}
            isSleeping={false}
            isDirty={false}
            isExcited={phase === 'shuffling' || phase === 'won'}
            soapLevel={0}
            enableWander={false}
            sizePx={112}
          />
        </div>

        {/* Pixel-Art Wooden Table with Checkered Tablecloth & Sturdy Legs */}
        <div className="relative w-full max-w-[390px] pt-2">
          {/* Table top surface */}
          <div className="relative w-full h-32 rounded-t-xl border-[3px] border-[#4a2610] bg-[#c98b4c] shadow-[inset_0_4px_0_#e4ad6d,0_5px_0_#6b3b18] overflow-visible">
            {/* Subtle wood grain lines */}
            <div
              className="pointer-events-none absolute inset-0 opacity-25 rounded-t-lg"
              style={{
                backgroundImage:
                  'repeating-linear-gradient(to bottom, #6b3b18 0px, #6b3b18 2px, transparent 2px, transparent 16px)',
              }}
            />

            {/* Diagonal Peach-and-White Checkered Pixel Tablecloth */}
            <div className="pointer-events-none absolute left-1/2 top-2 -translate-x-1/2 w-44 h-28 overflow-hidden flex items-center justify-center">
              <div
                className="w-28 h-28 rotate-45 border-2 border-[#c77d50] shadow-xs"
                style={{
                  backgroundColor: '#fff9ef',
                  backgroundImage:
                    'linear-gradient(45deg, #f3bd96 25%, transparent 25%), linear-gradient(-45deg, #f3bd96 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #f3bd96 75%), linear-gradient(-45deg, transparent 75%, #f3bd96 75%)',
                  backgroundSize: '16px 16px',
                  backgroundPosition: '0 0, 0 8px, 8px -8px, -8px 0px',
                }}
              />
            </div>

            {/* Sliding Pixel Wooden Mystery Crates */}
            {Array.from({ length: cupCount }, (_, cupId) => {
              const slot = slotOrder[cupId] ?? cupId;
              const leftPct = ((slot + 0.5) / cupCount) * 100;
              const isLifted =
                liftedCup === cupId || (phase === 'lost' && cupId === berryCupId);
              const hasBerry = cupId === berryCupId;

              return (
                <button
                  key={cupId}
                  type="button"
                  disabled={phase !== 'guess'}
                  onClick={() => handlePickCup(cupId)}
                  style={{
                    left: `${leftPct}%`,
                    transitionDuration: `${swapSpeedMs}ms`,
                  }}
                  className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-16 h-20 flex flex-col items-center justify-end transition-all ease-in-out cursor-pointer disabled:cursor-default focus:outline-none"
                >
                  {/* Hidden Berry underneath */}
                  {hasBerry && (isLifted || phase === 'lost') && (
                    <div className="absolute bottom-1 left-1/2 -translate-x-1/2 z-0">
                      <ItemPixelIcon item={FOOD_ITEMS[0]} size={30} />
                    </div>
                  )}

                  <div className="relative z-10">
                    <PixelMysteryCrate
                      highlighted={phase === 'lost' && hasBerry}
                      shuffling={phase === 'shuffling'}
                      lifted={isLifted}
                    />
                  </div>
                </button>
              );
            })}
          </div>

          {/* Front Wooden Apron & Legs */}
          <div className="w-full h-3.5 bg-[#8f5528] border-x-[3px] border-b-[3px] border-[#4a2610]" />
          <div className="px-6 flex justify-between">
            <div className="w-5 h-6 bg-[#6e3e1a] border-x-[3px] border-b-[3px] border-[#4a2610]" />
            <div className="w-5 h-6 bg-[#6e3e1a] border-x-[3px] border-b-[3px] border-[#4a2610]" />
          </div>
        </div>

        {showResult && (
          <div className="absolute inset-0 z-30 bg-[#1c203b]/80 flex items-center justify-center p-4">
            <MinigameResultCard
              headline="¡Se escondió bien!"
              score={streak}
              scoreUnit={streak === 1 ? 'acierto' : 'aciertos'}
              previousBest={previousBest}
              coins={coinsEarned}
              onClaim={() => onFinish(streak, coinsEarned)}
            />
          </div>
        )}
      </div>

      {/* Cozy Cream Footer */}
      <div className="px-4 py-3 bg-[#fbf4e3] border-t-2 border-[#e2d2b0] text-center text-xs font-pixel font-bold text-[#5e544a]">
        {cupCount} cajas en mesa · Gana rondas para añadir más cajas y velocidad
      </div>
    </MinigameShell>
  );
};
