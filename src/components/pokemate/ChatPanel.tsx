import React, { useEffect, useRef, useState } from 'react';
import { Send, Sparkles, Volume2, VolumeX, Brain } from 'lucide-react';
import { ROOM_META, WARDROBE_MAP } from '../../pokemate/catalog';
import { deriveBasePersonality } from '../../pokemate/personality';
import { getSpecies } from '../../pokemate/state';
import { getPixelSpriteUrl } from '../../pokemate/spriteLoader';
import type { PokemateSave } from '../../pokemate/types';

interface ChatPanelProps {
  save: PokemateSave;
  isThinking: boolean;
  onSendMessage: (text: string) => void;
  onToggleTts: () => void;
}

const QUICK_PROMPTS = [
  '¿Cómo te encuentras ahora?',
  '¿De qué color es tu gorro?',
  'Te acabo de dar agua',
  'Cuéntame un chiste',
  '¿Qué recuerdos tienes de mí?',
  'Recuerda que me encantan las bayas',
  '¡Te quiero mucho!',
];

export const ChatPanel: React.FC<ChatPanelProps> = ({
  save,
  isThinking,
  onSendMessage,
  onToggleTts,
}) => {
  const [draft, setDraft] = useState('');
  const listRef = useRef<HTMLDivElement | null>(null);
  const sp = getSpecies(save.pet.dex);
  const personality = deriveBasePersonality(sp);

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [save.chatHistory.length, isThinking]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed || isThinking) return;
    setDraft('');
    onSendMessage(trimmed);
  };

  const hat = save.wardrobe.hat ? WARDROBE_MAP.get(save.wardrobe.hat) : null;
  const poopsHere = save.poops.filter((p) => p.room === save.currentRoom).length;

  return (
    <div className="flex flex-col h-full w-full rounded-2xl border-[3px] border-[#0b1024] bg-[#141f42] shadow-[0_6px_0_#0b1024] overflow-hidden">
      {/* Header with visible real-time context */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5 bg-[#1b2957] border-b-[3px] border-[#0b1024]">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-11 h-11 rounded-xl border-2 border-[#ffd026] bg-[#0e1736] flex items-center justify-center shrink-0 overflow-hidden">
            <img
              src={getPixelSpriteUrl(save.pet.dex, save.pet.shiny)}
              alt={save.pet.nickname}
              referrerPolicy="no-referrer"
              className="w-10 h-10 object-contain"
              style={{ imageRendering: 'pixelated' }}
            />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <h2 className="font-arcade text-base text-[#ffd026] truncate">{save.pet.nickname}</h2>
              <span className="text-[11px] px-1.5 py-0.5 rounded bg-[#0e1736] border border-[#3b4e8a] text-sky-300">
                {personality.label}
              </span>
            </div>
            <p className="text-[11px] text-slate-300 truncate">
              {ROOM_META[save.currentRoom].emoji} {ROOM_META[save.currentRoom].shortName} · Tono:{' '}
              <span className="text-amber-300">{save.pet.tone}</span> ·{' '}
              {hat ? `🎩 ${hat.name}` : 'Sin gorro'}
              {poopsHere > 0 ? ` · 💩 ${poopsHere}` : ''}
              {save.activeVisitor ? ` · 🐾 Visita: ${save.activeVisitor.name}` : ''}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <div className="hidden sm:flex items-center gap-1 px-2 py-1 rounded-lg bg-[#0e1736] border border-[#32467e] text-[11px] text-emerald-300">
            <Brain className="w-3.5 h-3.5" />
            <span>{save.memories.length} recuerdos</span>
          </div>
          <button
            type="button"
            onClick={onToggleTts}
            className={`px-2.5 py-1.5 rounded-lg border-2 border-[#0b1024] text-xs font-arcade flex items-center gap-1 cursor-pointer ${
              save.settings.ttsEnabled
                ? 'bg-[#52e06b] text-[#0b1024]'
                : 'bg-[#0e1736] text-slate-300 hover:bg-[#223266]'
            }`}
            title="Activar o desactivar voz hablada en español"
          >
            {save.settings.ttsEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
            <span>Voz</span>
          </button>
        </div>
      </div>

      {/* Chat Messages */}
      <div ref={listRef} className="flex-1 overflow-y-auto p-3 space-y-2.5 bg-[#0f1836]">
        {save.chatHistory.map((m) => {
          const isUser = m.role === 'user';
          return (
            <div key={m.id} className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}>
              <div
                className={`max-w-[86%] sm:max-w-[76%] rounded-xl px-3.5 py-2 border-2 border-[#0b1024] text-sm leading-relaxed shadow-[0_3px_0_#0b1024] ${
                  isUser
                    ? 'bg-[#2563eb] text-white'
                    : 'bg-[#fffdf5] text-[#111936]'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-0.5">
                  <span className={`font-arcade text-[11px] ${isUser ? 'text-sky-200' : 'text-[#2563eb]'}`}>
                    {isUser ? save.settings.playerName : save.pet.nickname}
                  </span>
                  {!isUser && m.emotion && (
                    <span className="text-[10px] px-1.5 py-0.2 rounded bg-amber-100 text-amber-900 font-semibold">
                      {m.emotion.replace('_', ' ')}
                    </span>
                  )}
                </div>
                <p className="whitespace-pre-wrap break-words">{m.text}</p>
                {m.memorySaved && (
                  <div className="mt-1.5 flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-100 border border-emerald-300 rounded px-2 py-0.5">
                    <Sparkles className="w-3 h-3 shrink-0" />
                    <span>Recuerdo guardado: {m.memorySaved}</span>
                  </div>
                )}
              </div>
            </div>
          );
        })}

        {isThinking && (
          <div className="flex items-start">
            <div className="bg-[#fffdf5] text-[#111936] border-2 border-[#0b1024] rounded-xl px-3.5 py-2 text-xs font-arcade shadow-[0_3px_0_#0b1024]">
              {save.pet.nickname} está pensando... ✨
            </div>
          </div>
        )}
      </div>

      {/* Quick Prompt Chips */}
      <div className="px-2.5 py-1.5 bg-[#16234a] border-t-2 border-[#0b1024] flex items-center gap-1.5 overflow-x-auto no-scrollbar">
        {QUICK_PROMPTS.map((q) => (
          <button
            key={q}
            type="button"
            disabled={isThinking}
            onClick={() => onSendMessage(q)}
            className="shrink-0 px-2.5 py-1 rounded-lg border-2 border-[#0b1024] bg-[#21336b] hover:bg-[#2c4287] text-slate-100 text-xs font-medium cursor-pointer disabled:opacity-50"
          >
            {q}
          </button>
        ))}
      </div>

      {/* Input Form */}
      <form onSubmit={handleSubmit} className="p-2.5 bg-[#1b2957] border-t-[3px] border-[#0b1024] flex items-center gap-2">
        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          maxLength={300}
          placeholder={`Escribe algo a ${save.pet.nickname}...`}
          className="flex-1 bg-[#0e1736] text-white placeholder-slate-400 border-2 border-[#0b1024] rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-[#ffd026]"
        />
        <button
          type="submit"
          disabled={isThinking || !draft.trim()}
          className="px-4 py-2 rounded-xl border-2 border-[#0b1024] bg-[#ffd026] hover:bg-[#ffdc52] text-[#0b1024] font-arcade text-sm shadow-[0_3px_0_#9a6f00] active:translate-y-0.5 flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
        >
          <Send className="w-4 h-4" />
          <span className="hidden sm:inline">Enviar</span>
        </button>
      </form>
    </div>
  );
};
