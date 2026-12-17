import React from 'react';
import { ArrowRight, Bot, CheckCircle2, Sparkles, X } from 'lucide-react';
import { getMilestoneForLevel, MAX_LEVEL } from '../../farm/progression';
import type { LevelUnlockMilestone } from '../../farm/types';
import { PokemonThumb } from './PokemonThumb';

interface Props {
  level: number;
  onDismiss: () => void;
  onAction: (actionKind: LevelUnlockMilestone['actionKind']) => void;
}

export const LevelUnlockBotModal: React.FC<Props> = ({ level, onDismiss, onAction }) => {
  const milestone = getMilestoneForLevel(level);
  if (!milestone) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#070d24]/82 backdrop-blur-sm p-4 sm:p-6">
      <div className="arcade-window w-full max-w-xl max-h-[84%] flex flex-col rounded-2xl overflow-hidden text-white shadow-2xl">
        {/* Header */}
        <div className="bg-gradient-to-r from-[#2563eb] via-[#4f46e5] to-[#7c3aed] px-4 sm:px-5 py-3 border-b-2 border-[#0c1229] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#ffd026] text-[#16182c] border-2 border-[#0c1229] flex items-center justify-center shrink-0 shadow">
              <Bot className="w-5 h-5 stroke-[2.5]" />
            </div>
            <div className="min-w-0">
              <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#fef08a] flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Guía del Santuario · Nivel {milestone.level} / {MAX_LEVEL}</span>
              </div>
              <h2 className="font-arcade arcade-text text-lg sm:text-xl font-bold truncate">
                {milestone.title}
              </h2>
            </div>
          </div>

          <button
            onClick={onDismiss}
            aria-label="Cerrar guía"
            className="w-8 h-8 rounded-full bg-white border-2 border-[#0c1229] text-[#e53935] flex items-center justify-center hover:scale-105 active:scale-95 transition-transform cursor-pointer shrink-0"
          >
            <X className="w-4 h-4 stroke-[3]" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-5 space-y-3.5">
          {/* Mascot & Intro Speech */}
          <div className="flex flex-col sm:flex-row items-center gap-3.5 rounded-2xl bg-[#111c42] border-2 border-[#344d96] p-3.5">
            <div className="w-16 h-16 rounded-2xl bg-[#1b2c68] border-2 border-[#ffd026] flex items-center justify-center shrink-0 shadow">
              <PokemonThumb dex={milestone.guideDex} size={56} />
            </div>
            <p className="text-xs sm:text-sm text-[#e2ecff] leading-relaxed text-center sm:text-left">
              {milestone.summary}
            </p>
          </div>

          {/* Unlocked Items List */}
          <div className="rounded-2xl bg-[#0d1536] border-2 border-[#2a3f82] p-3.5 space-y-2">
            <div className="font-arcade text-sm font-bold text-[#ffd026]">
              Qué has desbloqueado:
            </div>
            <ul className="space-y-1.5">
              {milestone.unlocks.map((line, idx) => (
                <li key={idx} className="flex items-start gap-2 text-xs sm:text-sm text-white leading-snug">
                  <CheckCircle2 className="w-4 h-4 text-[#4ade80] shrink-0 mt-0.5" />
                  <span>{line}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* How To Use Interactive Explanation */}
          <div className="rounded-2xl bg-[#172554] border-2 border-[#38bdf8]/60 p-3.5 space-y-1">
            <div className="text-[11px] font-extrabold uppercase tracking-wide text-[#7dd3fc]">
              Cómo usarlo paso a paso
            </div>
            <p className="text-xs sm:text-sm text-[#e0f2fe] leading-relaxed">{milestone.howToUse}</p>
          </div>
        </div>

        {/* Always-Visible Pinned Footer */}
        <div className="shrink-0 px-4 sm:px-5 py-3 border-t border-[#283978] bg-[#0e1738] flex flex-row items-center gap-2.5">
          <button
            onClick={() => onAction(milestone.actionKind)}
            className="arcade-btn-gold flex-1 rounded-xl py-2.5 px-4 font-arcade text-sm sm:text-base font-bold flex items-center justify-center gap-2 cursor-pointer"
          >
            <span>{milestone.actionLabel}</span>
            <ArrowRight className="w-4 h-4 stroke-[3]" />
          </button>

          <button
            onClick={onDismiss}
            className="arcade-hud-btn rounded-xl py-2.5 px-4 text-xs sm:text-sm font-extrabold text-[#cde0ff] hover:text-white cursor-pointer shrink-0"
          >
            Entendido
          </button>
        </div>
      </div>
    </div>
  );
};
