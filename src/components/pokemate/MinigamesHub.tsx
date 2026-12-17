import React, { useState } from 'react';
import { Trophy, Play } from 'lucide-react';
import { MINIGAME_META } from '../../pokemate/catalog';
import type { MinigameId, PokemateSave } from '../../pokemate/types';
import { CatcherGame, RunnerGame, type MinigameFinishPayload } from './minigames/ArcadeCanvasGames';
import {
  BubblesGame,
  CoinRainGame,
  CupsGame,
  ExpressionsGame,
  KitchenGame,
  RhythmGame,
} from './minigames/InteractiveGames';

interface MinigamesHubProps {
  save: PokemateSave;
  onCompleteGame: (
    gameId: MinigameId,
    gameName: string,
    result: MinigameFinishPayload,
    energyCost: number
  ) => void;
}

const GAME_ORDER: MinigameId[] = [
  'catcher',
  'bubbles',
  'rhythm',
  'cups',
  'kitchen',
  'runner',
  'expressions',
  'coinrain',
];

export const MinigamesHub: React.FC<MinigamesHubProps> = ({ save, onCompleteGame }) => {
  const [activeGame, setActiveGame] = useState<MinigameId | null>(null);
  const [lastResult, setLastResult] = useState<{
    gameName: string;
    payload: MinigameFinishPayload;
  } | null>(null);

  const staminaFactor =
    save.needs.energy < 20 || save.needs.hunger < 20 ? 0.75 : save.needs.energy < 40 ? 0.88 : 1.0;

  const handleFinish = (gameId: MinigameId, payload: MinigameFinishPayload) => {
    const meta = MINIGAME_META[gameId];
    setActiveGame(null);
    setLastResult({ gameName: meta.name, payload });
    onCompleteGame(gameId, meta.name, payload, meta.energyCost);
  };

  if (activeGame) {
    return (
      <div className="h-full overflow-y-auto p-3 rounded-2xl border-[3px] border-[#0b1024] bg-[#141f42] shadow-[0_6px_0_#0b1024]">
        <h2 className="font-arcade text-lg text-[#ffd026] mb-2">
          {MINIGAME_META[activeGame].emoji} {MINIGAME_META[activeGame].name}
        </h2>
        {activeGame === 'catcher' && (
          <CatcherGame
            dex={save.pet.dex}
            shiny={save.pet.shiny}
            staminaFactor={staminaFactor}
            onFinish={(r) => handleFinish('catcher', r)}
            onExit={() => setActiveGame(null)}
          />
        )}
        {activeGame === 'runner' && (
          <RunnerGame
            dex={save.pet.dex}
            shiny={save.pet.shiny}
            staminaFactor={staminaFactor}
            onFinish={(r) => handleFinish('runner', r)}
            onExit={() => setActiveGame(null)}
          />
        )}
        {activeGame === 'bubbles' && (
          <BubblesGame onFinish={(r) => handleFinish('bubbles', r)} onExit={() => setActiveGame(null)} />
        )}
        {activeGame === 'rhythm' && (
          <RhythmGame onFinish={(r) => handleFinish('rhythm', r)} onExit={() => setActiveGame(null)} />
        )}
        {activeGame === 'cups' && (
          <CupsGame onFinish={(r) => handleFinish('cups', r)} onExit={() => setActiveGame(null)} />
        )}
        {activeGame === 'kitchen' && (
          <KitchenGame onFinish={(r) => handleFinish('kitchen', r)} onExit={() => setActiveGame(null)} />
        )}
        {activeGame === 'expressions' && (
          <ExpressionsGame onFinish={(r) => handleFinish('expressions', r)} onExit={() => setActiveGame(null)} />
        )}
        {activeGame === 'coinrain' && (
          <CoinRainGame onFinish={(r) => handleFinish('coinrain', r)} onExit={() => setActiveGame(null)} />
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full rounded-2xl border-[3px] border-[#0b1024] bg-[#141f42] shadow-[0_6px_0_#0b1024] overflow-hidden">
      <div className="px-3.5 py-2.5 bg-[#1b2957] border-b-[3px] border-[#0b1024] flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-arcade text-base sm:text-lg text-[#ffd026]">🕹️ Sala de 8 Minijuegos</h2>
          <p className="text-xs text-slate-300">
            Gana PokéMonedas, comida, bebidas, vínculo y EXP jugando con {save.pet.nickname}.
          </p>
        </div>
        {(save.needs.energy < 25 || save.needs.hunger < 25) && (
          <span className="px-2.5 py-1 rounded-lg bg-amber-500/20 border border-amber-400 text-amber-200 text-xs font-semibold">
            ⚡ Tiene poca energía/hambre: rinde un poco menos
          </span>
        )}
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {lastResult && (
          <div className="p-3 rounded-xl border-2 border-[#ffd026] bg-[#1e2f66] flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="font-arcade text-sm text-[#ffd026]">
                🏆 ¡Partida terminada en {lastResult.gameName}!
              </div>
              <p className="text-xs text-slate-200">{lastResult.payload.summary}</p>
            </div>
            <div className="flex items-center gap-2 font-arcade text-sm">
              <span className="px-2.5 py-1 rounded-lg bg-[#ffd026] text-[#0b1024]">
                +{lastResult.payload.coins} 🪙
              </span>
              <button
                type="button"
                onClick={() => setLastResult(null)}
                className="text-xs text-slate-300 underline cursor-pointer"
              >
                Cerrar
              </button>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {GAME_ORDER.map((id) => {
            const meta = MINIGAME_META[id];
            const rec = save.minigameRecords[id] || { bestScore: 0, plays: 0 };
            return (
              <div
                key={id}
                className="flex flex-col justify-between p-3 rounded-xl border-2 border-[#0b1024] bg-[#1b2957] shadow-[0_4px_0_#0b1024]"
              >
                <div>
                  <div className="flex items-center justify-between gap-1 mb-1">
                    <span className="text-2xl">{meta.emoji}</span>
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#0e1736] text-[11px] font-num text-[#ffd026]">
                      <Trophy className="w-3 h-3" /> {rec.bestScore}
                    </span>
                  </div>
                  <h3 className="font-arcade text-sm text-white leading-tight">{meta.name}</h3>
                  <p className="text-[11px] text-slate-300 mt-1 leading-snug">{meta.tagline}</p>
                </div>

                <div className="mt-3 pt-2 border-t border-[#2c3f7a] flex items-center justify-between gap-2">
                  <span className="text-[10px] text-emerald-300 font-semibold">{meta.rewardHint}</span>
                  <button
                    type="button"
                    onClick={() => setActiveGame(id)}
                    style={{ backgroundColor: meta.accent }}
                    className="px-3 py-1.5 rounded-lg border-2 border-[#0b1024] text-[#0b1024] font-arcade text-xs shadow-[0_3px_0_#0b1024] active:translate-y-0.5 inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Play className="w-3 h-3 fill-current" /> Jugar
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
