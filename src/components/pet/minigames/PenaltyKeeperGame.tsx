import React, { useEffect, useState } from 'react';
import { playSfx } from '../../../pokemate/sound';
import { PixelPokemonSprite } from '../PixelPokemonSprite';
import {
  MinigameResultCard,
  MinigameShell,
  PixelRibbonBanner,
  PixelSoccerBallIcon,
} from './minigameTheme';

interface PenaltyKeeperGameProps {
  dex: number;
  nickname: string;
  previousBest?: number;
  onFinish: (score: number, coins: number) => void;
  onClose: () => void;
}

const ZONE_LABELS = [
  'Escuadra Izq',
  'Centro Alto Izq',
  'Centro Alto Der',
  'Escuadra Der',
  'Raso Izq',
  'Raso Centro Izq',
  'Raso Centro Der',
  'Raso Der',
];

function getKeeperCoveredZones(primary: number, coverCount: number): number[] {
  const row = primary < 4 ? 0 : 1;
  const col = primary % 4;
  const result = [primary];
  // Adjacent horizontal cover (diving stretch)
  const sideCol = col < 3 ? col + 1 : col - 1;
  result.push(row * 4 + sideCol);
  if (coverCount >= 3) {
    // Vertical reach on same column
    const otherRow = row === 0 ? 1 : 0;
    result.push(otherRow * 4 + col);
  }
  return result;
}

export const PenaltyKeeperGame: React.FC<PenaltyKeeperGameProps> = ({
  dex,
  nickname,
  previousBest = 0,
  onFinish,
  onClose,
}) => {
  const [goals, setGoals] = useState(0);
  const [phase, setPhase] = useState<'aim' | 'shot' | 'saved'>('aim');
  const [shotZone, setShotZone] = useState<number | null>(null);
  const [keeperZone, setKeeperZone] = useState<number | null>(null);
  const [blockedZones, setBlockedZones] = useState<number[]>([]);
  const [shotClock, setShotClock] = useState(3.2);
  const [shakeTick, setShakeTick] = useState(0);
  const [banner, setBanner] = useState<string>('¡Dispara rápido antes de que se agote el tiempo!');

  // Shot clock pressure during aiming
  useEffect(() => {
    if (phase !== 'aim') return;
    const limit = Math.max(2.0, 3.2 - goals * 0.14);
    setShotClock(limit);
    const iv = window.setInterval(() => {
      setShotClock((prev) => {
        const next = Math.max(0, +(prev - 0.1).toFixed(1));
        if (next <= 0) {
          window.clearInterval(iv);
          playSfx('fail');
          setShakeTick((n) => n + 1);
          setPhase('saved');
          setBanner('¡Tiempo agotado! El portero se adelantó');
        }
        return next;
      });
    }, 100);
    return () => window.clearInterval(iv);
  }, [phase, goals]);

  const handleShoot = (zoneIndex: number) => {
    if (phase !== 'aim') return;
    playSfx('tap');
    const coverCount = goals >= 3 ? 3 : 2;
    const dive = Math.floor(Math.random() * 8);
    const covered = getKeeperCoveredZones(dive, coverCount);
    setShotZone(zoneIndex);
    setKeeperZone(dive);
    setBlockedZones(covered);

    if (covered.includes(zoneIndex)) {
      playSfx('fail');
      setShakeTick((n) => n + 1);
      setPhase('saved');
      setBanner(`¡PARADÓN de ${nickname}!`);
    } else {
      playSfx(goals >= 2 ? 'combo' : 'win');
      setPhase('shot');
      setGoals((g) => g + 1);
      setBanner('¡GOLAZO! ¡Cada vez cubre más portería!');
      window.setTimeout(() => {
        setShotZone(null);
        setKeeperZone(null);
        setBlockedZones([]);
        setPhase('aim');
        setBanner('¡Apunta rápido a una de las 8 zonas!');
      }, 880);
    }
  };

  const keeperPos =
    keeperZone === null
      ? { left: '50%', top: '62%' }
      : {
          left: `${12.5 + (keeperZone % 4) * 25}%`,
          top: keeperZone < 4 ? '32%' : '68%',
        };

  // Tightly balanced coin payout: 1 to 9 coins max
  const coinsEarned = goals === 0 ? 1 : Math.min(9, 1 + Math.floor(goals * 1.1));
  const coverCount = goals >= 3 ? 3 : 2;

  return (
    <MinigameShell
      title="Penaltis 8 Zonas"
      subtitle={`${nickname} cubre ${coverCount} zonas al estirarse · ¡Dispara rápido!`}
      badgeText={`Goles: ${goals}`}
      shakeTick={shakeTick}
      maxWidthClass="max-w-[460px]"
      onClose={onClose}
    >
      {/* Cozy 16-bit Pixel Stadium Sky + Stands + Striped Pitch */}
      <div
        className="relative p-4 pb-5 overflow-hidden"
        style={{
          background:
            'repeating-linear-gradient(to bottom, #4b8fe2 0px, #4b8fe2 34px, #6cc0ec 34px, #6cc0ec 68px, #a8e1f9 68px, #a8e1f9 98px, #47993a 98px, #47993a 100%)',
        }}
      >
        {/* Pixel stadium clouds & distant cheering stands */}
        <div className="pointer-events-none absolute top-3 left-6 w-12 h-3.5 bg-white/90" />
        <div className="pointer-events-none absolute top-2 left-9 w-6 h-2 bg-white" />
        <div className="pointer-events-none absolute top-5 right-8 w-14 h-4 bg-white/85" />
        <div
          className="pointer-events-none absolute left-0 right-0 top-[82px] h-5 border-y-2 border-[#232746]"
          style={{
            backgroundColor: '#3b416c',
            backgroundImage:
              'repeating-linear-gradient(to right, #f4c454 0px, #f4c454 4px, #ef4444 4px, #ef4444 8px, #38bdf8 8px, #38bdf8 12px, #3b416c 12px, #3b416c 18px)',
          }}
        />

        {/* RPG Blue-and-Gold Ribbon Prompt */}
        <div className="flex justify-center mb-3 relative z-10">
          <PixelRibbonBanner
            text={phase === 'aim' ? `${banner} (${shotClock.toFixed(1)}s)` : banner}
            tone={phase === 'saved' ? 'red' : phase === 'shot' ? 'gold' : 'blue'}
          />
        </div>

        {/* 2x4 Grid 3D White Pixel Goalpost */}
        <div className="relative mx-auto max-w-[390px] aspect-[16/9] border-[6px] border-b-0 border-[#fffdf5] bg-[#1e3a5f]/55 shadow-[0_6px_0_rgba(24,38,54,0.45)] overflow-hidden">
          <div
            className="pointer-events-none absolute inset-0 opacity-35"
            style={{
              backgroundImage:
                'linear-gradient(to right, #fff 1px, transparent 1px), linear-gradient(to bottom, #fff 1px, transparent 1px)',
              backgroundSize: '16px 16px',
            }}
          />

          <div className="relative z-10 grid grid-cols-4 grid-rows-2 w-full h-full">
            {ZONE_LABELS.map((label, idx) => {
              const isShot = shotZone === idx;
              const isBlocked = blockedZones.includes(idx);
              return (
                <button
                  key={label}
                  type="button"
                  disabled={phase !== 'aim'}
                  onClick={() => handleShoot(idx)}
                  title={label}
                  className={`relative border border-dashed border-white/60 flex items-center justify-center transition-colors cursor-pointer disabled:cursor-default ${
                    isShot && isBlocked
                      ? 'bg-[#ef4444]/65'
                      : isBlocked && phase !== 'aim'
                      ? 'bg-[#f87171]/35'
                      : isShot
                      ? 'bg-[#4ade80]/55'
                      : 'hover:bg-[#f4c454]/40'
                  }`}
                >
                  {phase === 'aim' && (
                    <span className="w-7 h-7 rounded-lg border-2 border-[#fff3c4] bg-[#3b416c]/80 text-white font-num text-xs font-bold flex items-center justify-center shadow-[0_2px_0_#1c203b]">
                      {idx + 1}
                    </span>
                  )}
                  {isShot && (
                    <span className="drop-shadow-[0_3px_0_#1c203b] z-30">
                      <PixelSoccerBallIcon size={28} />
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Chosen Pokémon Goalkeeper */}
          <div
            style={{ left: keeperPos.left, top: keeperPos.top }}
            className="pointer-events-none absolute z-20 -translate-x-1/2 -translate-y-1/2 transition-all duration-250 ease-out"
          >
            <PixelPokemonSprite
              dex={dex}
              isSleeping={false}
              isDirty={false}
              isExcited={phase !== 'aim'}
              soapLevel={0}
              enableWander={false}
              sizePx={96}
            />
          </div>
        </div>

        {/* Striped Penalty Lawn */}
        <div
          className="h-12 border-t-4 border-[#fffdf5] flex items-center justify-center rounded-b-lg"
          style={{
            backgroundImage:
              'repeating-linear-gradient(to right, #4ca840 0px, #4ca840 28px, #5cbd4d 28px, #5cbd4d 56px)',
          }}
        >
          {phase === 'aim' && (
            <span className="drop-shadow-[0_2px_0_rgba(20,45,18,0.55)]">
              <PixelSoccerBallIcon size={24} />
            </span>
          )}
        </div>

        {phase === 'saved' && (
          <div className="absolute inset-0 z-30 bg-[#1c203b]/80 flex items-center justify-center p-4">
            <MinigameResultCard
              headline="¡Tanda terminada!"
              score={goals}
              scoreUnit={goals === 1 ? 'gol' : 'goles'}
              previousBest={previousBest}
              coins={coinsEarned}
              detailLine={banner}
              onClaim={() => onFinish(goals, coinsEarned)}
            />
          </div>
        )}
      </div>

      {/* Cozy Cream Footer */}
      <div className="px-4 py-3 bg-[#fbf4e3] border-t-2 border-[#e2d2b0] text-center text-xs font-pixel font-bold text-[#5e544a]">
        El portero bloquea {coverCount} zonas al estirarse · ¡No agotes el reloj!
      </div>
    </MinigameShell>
  );
};
