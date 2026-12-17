import React, { useState } from 'react';
import { Gamepad2, Play, Trophy } from 'lucide-react';
import { MINIGAMES_CATALOG } from '../../pet/catalog';
import type { MinigameId, PetSave } from '../../pet/types';
import { playSfx } from '../../pokemate/sound';
import { BerryCatchModal } from './BerryCatchModal';
import { MinigamePixelEmblem } from './ItemPixelIcon';
import { BerryCupsGame } from './minigames/BerryCupsGame';
import { BerryMatch3Game } from './minigames/BerryMatch3Game';
import { BerryWhackGame } from './minigames/BerryWhackGame';
import { ColorSimonGame } from './minigames/ColorSimonGame';
import { DoodleJumpGame } from './minigames/DoodleJumpGame';
import { GlassBridgeGame } from './minigames/GlassBridgeGame';
import { ObstacleRunnerGame } from './minigames/ObstacleRunnerGame';
import { PenaltyKeeperGame } from './minigames/PenaltyKeeperGame';
import { PixelBreakoutGame } from './minigames/PixelBreakoutGame';
import { PixelMemoryGame } from './minigames/PixelMemoryGame';
import { RhythmBeatGame } from './minigames/RhythmBeatGame';

interface GamesHubProps {
  save: PetSave;
  onCompleteGame: (gameId: MinigameId, score: number, coins: number) => void;
}

export const GamesHub: React.FC<GamesHubProps> = ({ save, onCompleteGame }) => {
  const [activeGame, setActiveGame] = useState<MinigameId | null>(null);

  const handleOpenGame = (gameId: MinigameId) => {
    playSfx('tap');
    setActiveGame(gameId);
  };

  const handleFinish = (gameId: MinigameId, score: number, coins: number) => {
    setActiveGame(null);
    onCompleteGame(gameId, score, coins);
  };

  return (
    <div className="flex-1 min-h-0 flex flex-col bg-[#151c48] text-white overflow-hidden border-t-[3px] border-[#e5484d]">
      {/* Screenshot-matched Deep Navy Arcade Header Bar */}
      <div className="shrink-0 px-3.5 sm:px-5 py-2.5 bg-[#10163b] border-b-2 border-[#2a3575] flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-full bg-[#fffdf5] border-2 border-[#0b102c] shadow-[0_2px_0_#0b102c] flex items-center justify-center shrink-0">
            <Gamepad2 className="w-5 h-5 text-[#e5484d]" />
          </div>
          <div className="min-w-0">
            <h2 className="font-pixel text-base sm:text-lg font-bold text-white leading-tight truncate drop-shadow-[0_2px_0_#090d26]">
              Modos de juego
            </h2>
            <p className="text-[11px] text-[#b4c2f0] truncate">
              Juega con {save.nickname} · Premios en monedas y EXP
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#1a2358] border-2 border-[#34428c] text-[11px] font-pixel font-bold text-[#dbe6ff]">
            <span>{MINIGAMES_CATALOG.length} minijuegos</span>
          </div>
          <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#f4c454] border-2 border-[#8c5b0b] text-[#2c1903] text-[11px] font-pixel font-bold shadow-[inset_0_2px_0_#fff3c4,0_2px_0_#090d26]">
            <Trophy className="w-3.5 h-3.5 text-[#8c5b0b]" />
            <span className="font-num">{save.metrics.minigames}</span>
          </div>
        </div>
      </div>

      {/* Scrollable Vibrant 2-Column Diagonal-Striped Banner Grid */}
      <div className="flex-1 min-h-0 overflow-y-auto px-3 sm:px-5 py-3.5">
        <div className="max-w-5xl mx-auto">
          {/* Gold Section Heading + Gold Hairline Rule */}
          <div className="flex items-center gap-3 mb-3">
            <span className="font-pixel text-xs sm:text-sm font-bold text-[#f4c454] tracking-wide shrink-0 drop-shadow-[0_1px_0_#090d26]">
              Todos los minijuegos
            </span>
            <div className="h-[2px] flex-1 bg-gradient-to-r from-[#d4a72c] via-[#d4a72c]/70 to-transparent rounded-full" />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {MINIGAMES_CATALOG.map((g) => {
              const best = save.minigameBestScores[g.id] || 0;
              return (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => handleOpenGame(g.id)}
                  style={{ backgroundColor: g.accent }}
                  className="arcade-stripe-card group relative text-left p-3 sm:p-3.5 rounded-2xl border-[2.5px] border-[#0b102c]/65 shadow-[inset_0_3px_0_rgba(255,255,255,0.34),0_4px_0_rgba(8,12,34,0.62)] hover:brightness-105 active:translate-y-0.5 transition-all flex items-center gap-3 cursor-pointer"
                >
                  {/* Left Tilted Framed Pixel Emblem */}
                  <div className="relative z-10 w-14 h-14 -rotate-3 group-hover:rotate-0 transition-transform rounded-xl bg-[#0f172a]/32 border-2 border-white/65 shadow-[0_3px_0_rgba(11,16,44,0.5)] flex items-center justify-center shrink-0">
                    <MinigamePixelEmblem id={g.id} size={38} />
                  </div>

                  {/* Center Title, Translucent Stat Chips & Crisp Description */}
                  <div className="relative z-10 flex-1 min-w-0">
                    <div className="font-pixel text-[15px] sm:text-base font-bold text-white leading-tight truncate drop-shadow-[0_2px_0_rgba(11,16,44,0.88)]">
                      {g.title}
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 mt-1">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#0f172a]/55 border border-white/20 text-[10px] font-num font-bold text-white">
                        <Trophy className="w-2.5 h-2.5 text-[#fde047]" />
                        <span>Récord: {best}</span>
                      </span>
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#0f172a]/45 border border-white/15 text-[10px] font-pixel font-bold text-[#e2ffe8]">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#4ade80] shrink-0" />
                        <span>{g.controlHint || g.badge}</span>
                      </span>
                    </div>

                    <p className="text-[11px] sm:text-xs text-white/95 leading-snug mt-1.5 line-clamp-2 drop-shadow-[0_1px_0_rgba(11,16,44,0.65)]">
                      {g.subtitle}
                    </p>
                  </div>

                  {/* Top-Right Crisp White Circular Play Accent (matching screenshot 'i' badge) */}
                  <div className="relative z-10 self-start w-7 h-7 rounded-full bg-white text-[#1e293b] border border-[#0b102c]/25 shadow-[0_2px_0_rgba(11,16,44,0.45)] flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                    <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Active Minigame Modals (All 12 Games) */}
      {activeGame === 'doodle_jump' && (
        <DoodleJumpGame
          dex={save.dex}
          nickname={save.nickname}
          previousBest={save.minigameBestScores.doodle_jump || 0}
          onFinish={(s, c) => handleFinish('doodle_jump', s, c)}
          onClose={() => setActiveGame(null)}
        />
      )}
      {activeGame === 'penalty_keeper' && (
        <PenaltyKeeperGame
          dex={save.dex}
          nickname={save.nickname}
          previousBest={save.minigameBestScores.penalty_keeper || 0}
          onFinish={(s, c) => handleFinish('penalty_keeper', s, c)}
          onClose={() => setActiveGame(null)}
        />
      )}
      {activeGame === 'color_simon' && (
        <ColorSimonGame
          dex={save.dex}
          nickname={save.nickname}
          previousBest={save.minigameBestScores.color_simon || 0}
          onFinish={(s, c) => handleFinish('color_simon', s, c)}
          onClose={() => setActiveGame(null)}
        />
      )}
      {activeGame === 'obstacle_runner' && (
        <ObstacleRunnerGame
          dex={save.dex}
          nickname={save.nickname}
          previousBest={save.minigameBestScores.obstacle_runner || 0}
          onFinish={(s, c) => handleFinish('obstacle_runner', s, c)}
          onClose={() => setActiveGame(null)}
        />
      )}
      {activeGame === 'berry_cups' && (
        <BerryCupsGame
          dex={save.dex}
          nickname={save.nickname}
          previousBest={save.minigameBestScores.berry_cups || 0}
          onFinish={(s, c) => handleFinish('berry_cups', s, c)}
          onClose={() => setActiveGame(null)}
        />
      )}
      {activeGame === 'glass_bridge' && (
        <GlassBridgeGame
          dex={save.dex}
          nickname={save.nickname}
          previousBest={save.minigameBestScores.glass_bridge || 0}
          onFinish={(s, c) => handleFinish('glass_bridge', s, c)}
          onClose={() => setActiveGame(null)}
        />
      )}
      {activeGame === 'berry_catch' && (
        <BerryCatchModal
          dex={save.dex}
          nickname={save.nickname}
          gardenBiome={
            save.gardenBiome === 'nieve' || save.gardenBiome === 'desierto'
              ? save.gardenBiome
              : 'pradera'
          }
          previousBest={save.minigameBestScores.berry_catch || 0}
          onFinish={(s, c) => handleFinish('berry_catch', s, c)}
          onClose={() => setActiveGame(null)}
        />
      )}
      {activeGame === 'pixel_memory' && (
        <PixelMemoryGame
          nickname={save.nickname}
          previousBest={save.minigameBestScores.pixel_memory || 0}
          onFinish={(s, c) => handleFinish('pixel_memory', s, c)}
          onClose={() => setActiveGame(null)}
        />
      )}
      {activeGame === 'berry_whack' && (
        <BerryWhackGame
          dex={save.dex}
          nickname={save.nickname}
          previousBest={save.minigameBestScores.berry_whack || 0}
          onFinish={(s, c) => handleFinish('berry_whack', s, c)}
          onClose={() => setActiveGame(null)}
        />
      )}
      {activeGame === 'pixel_breakout' && (
        <PixelBreakoutGame
          dex={save.dex}
          nickname={save.nickname}
          previousBest={save.minigameBestScores.pixel_breakout || 0}
          onFinish={(s, c) => handleFinish('pixel_breakout', s, c)}
          onClose={() => setActiveGame(null)}
        />
      )}
      {activeGame === 'rhythm_beat' && (
        <RhythmBeatGame
          dex={save.dex}
          nickname={save.nickname}
          previousBest={save.minigameBestScores.rhythm_beat || 0}
          onFinish={(s, c) => handleFinish('rhythm_beat', s, c)}
          onClose={() => setActiveGame(null)}
        />
      )}
      {activeGame === 'berry_match3' && (
        <BerryMatch3Game
          dex={save.dex}
          nickname={save.nickname}
          previousBest={save.minigameBestScores.berry_match3 || 0}
          onFinish={(s, c) => handleFinish('berry_match3', s, c)}
          onClose={() => setActiveGame(null)}
        />
      )}
    </div>
  );
};
