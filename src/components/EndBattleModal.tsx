import React from 'react';
import { Coins, Trophy } from 'lucide-react';
import type { BattleResultSummary } from '../game/types';
import { SkinTokenIcon } from './GachaBallArt';

interface EndBattleModalProps {
  result: BattleResultSummary;
  onPrimary: () => void;
  onToLobby: () => void;
}

export const EndBattleModal: React.FC<EndBattleModalProps> = ({
  result,
  onPrimary,
  onToLobby,
}) => {
  const primaryLabel = result.isMultiplayer
    ? 'Volver a la Sala'
    : result.isTower && result.playerWon
    ? `Siguiente Piso (P${(result.towerFloor || 1) + 1})`
    : result.isCup && result.playerWon && !result.cupCompleted
    ? `Siguiente (${result.cupRound + 1}/3)`
    : result.playerWon
    ? 'Revancha'
    : 'Reintentar';

  return (
    <div className="fixed inset-0 z-40 bg-black/60 flex items-center justify-center p-4">
      <div
        className="pv-panel end-pop max-w-[360px] w-full p-5 text-center"
        style={{ background: 'var(--glass-strong)' }}
      >
        <div className="text-xs font-semibold uppercase tracking-widest text-slate-400 mb-1">
          {result.isMultiplayer
            ? result.mpMode === 'coop'
              ? 'Multijugador · Co-op 2v2'
              : 'Multijugador · PvP 1v1'
            : result.isTower
            ? `Torre Batalla 4v4 · Piso ${result.towerFloor || 1}`
            : 'Combate 4v4 · Entrenador vs Entrenador'}
        </div>
        <h2
          className={`font-display text-2xl font-bold mb-1 ${
            result.playerWon ? 'text-slate-50' : 'text-slate-300'
          }`}
        >
          {result.playerWon ? '¡VICTORIA!' : 'DERROTA'}
        </h2>
        {result.isNewTowerRecord && (
          <div className="inline-block px-2.5 py-0.5 mb-2 rounded-full bg-amber-400/20 border border-amber-300/60 text-[11px] font-bold text-amber-300">
            ¡NUEVO RÉCORD · PISO {result.towerFloor}!
          </div>
        )}
        <p className="text-xs text-slate-400 mb-4">
          {result.isMultiplayer
            ? result.mpMode === 'coop'
              ? result.playerWon
                ? '¡Victoria cooperativa! Derrotasteis juntos a los Jefes.'
                : 'Los Jefes superaron a vuestro dúo en el estadio.'
              : result.playerWon
              ? '¡Ganaste el duelo en tiempo real contra tu rival!'
              : 'Tu rival se llevó la victoria en el duelo multijugador.'
            : result.isTower
            ? result.playerWon
              ? `Piso ${result.towerFloor} superado. Tu equipo recupera +40% PS al subir al siguiente entrenador 4v4.`
              : `Has caído en el Piso ${result.towerFloor} de la Torre Batalla.`
            : result.playerWon
            ? 'Derrotaste a los 4 Pokémon del entrenador rival.'
            : 'El entrenador rival derrotó a tus 4 Pokémon.'}
        </p>

        {!result.isTraining && (
          <div className="mb-4">
            <div className="grid grid-cols-3 gap-2 p-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-xs">
              <div className="flex flex-col items-center gap-1">
                <Coins className="w-4 h-4 text-amber-300" />
                <span className="font-num font-bold text-amber-300">+{result.coinsEarned}</span>
                <span className="text-[10px] text-slate-400">Monedas</span>
              </div>
              <div className="flex flex-col items-center gap-1">
                <SkinTokenIcon className="w-4 h-4" />
                <span className="font-num font-bold text-fuchsia-300">+{result.skinTokensEarned}</span>
                <span className="text-[10px] text-slate-400">Estrellas</span>
              </div>
              <div className="flex flex-col items-center gap-1">
                <Trophy className="w-4 h-4 text-amber-400" />
                <span
                  className={`font-num font-bold ${
                    result.trophyDelta >= 0 ? 'text-emerald-300' : 'text-rose-300'
                  }`}
                >
                  {result.trophyDelta >= 0 ? `+${result.trophyDelta}` : result.trophyDelta}
                </span>
                <span className="text-[10px] text-slate-400">Trofeos</span>
              </div>
            </div>
          </div>
        )}

        <div className="flex flex-col gap-2">
          <button
            type="button"
            onClick={onPrimary}
            className="pv-play-btn px-4 py-2.5 font-display font-bold text-xs uppercase tracking-widest text-white cursor-pointer"
          >
            {primaryLabel}
          </button>
          <button
            type="button"
            onClick={onToLobby}
            className="pv-btn px-4 py-2 font-semibold text-xs text-slate-200 cursor-pointer"
          >
            Volver al lobby
          </button>
        </div>
      </div>
    </div>
  );
};
