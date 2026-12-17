import React, { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, ChevronUp, MessageCircle, Palette, RefreshCw, RotateCcw } from 'lucide-react';
import {
  TONE_LABELS,
  type DialogueChoice,
  type DialogueToneFilter,
} from '../../pet/dialogueEngine';
import type { ChatThemeId, ChatTurn } from '../../pet/types';
import { CHAT_THEMES, getChatTheme } from './chatThemes';

const FILTER_TABS: Array<{ id: DialogueToneFilter; label: string }> = [
  { id: 'all', label: 'Todos' },
  { id: 'carinoso', label: 'Cariño' },
  { id: 'divertido', label: 'Broma' },
  { id: 'curioso', label: 'Charla' },
  { id: 'directo', label: 'Directo' },
  { id: 'serio', label: 'Serio' },
];

interface ChatDrawerProps {
  nickname: string;
  history: ChatTurn[];
  choices: DialogueChoice[];
  inFollowUp: boolean;
  toneFilter: DialogueToneFilter;
  chatTheme?: ChatThemeId;
  isThinking: boolean;
  onSelectChoice: (choice: DialogueChoice) => void;
  onChangeToneFilter: (tone: DialogueToneFilter) => void;
  onChangeChatTheme: (theme: ChatThemeId) => void;
  onRerollChoices: () => void;
  onExitChain: () => void;
  onCloseMobile?: () => void;
  variant: 'sidebar' | 'sheet';
}

export const ChatDrawer: React.FC<ChatDrawerProps> = ({
  nickname,
  history,
  choices,
  inFollowUp,
  toneFilter,
  chatTheme,
  isThinking,
  onSelectChoice,
  onChangeToneFilter,
  onChangeChatTheme,
  onRerollChoices,
  onExitChain,
  onCloseMobile,
  variant,
}) => {
  const endRef = useRef<HTMLDivElement | null>(null);
  const [themePickerOpen, setThemePickerOpen] = useState(false);

  const theme = getChatTheme(chatTheme);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [history.length, isThinking]);

  const isSheet = variant === 'sheet';

  return (
    <div
      style={{
        backgroundColor: theme.shellBg,
        borderColor: theme.shellBorder,
      }}
      className={
        isSheet
          ? 'flex flex-col min-h-0 h-[39dvh] min-h-[246px] max-h-[320px] rounded-t-2xl border-t border-x shadow-[0_-6px_22px_rgba(37,41,71,0.16)] overflow-hidden'
          : 'flex flex-col min-h-0 h-full border-l overflow-hidden'
      }
    >
      {/* Slim Single-Row Header with Theme Picker & Minimize */}
      <div
        style={{
          backgroundColor: theme.headerBg,
          borderColor: theme.headerBorder,
        }}
        className="px-3 py-1.5 flex items-center justify-between gap-2 border-b shrink-0"
      >
        <div className="min-w-0 flex items-center gap-1.5">
          <MessageCircle
            style={{ color: theme.headerTitle }}
            className="w-3.5 h-3.5 shrink-0 opacity-85"
          />
          <h2
            style={{ color: theme.headerTitle }}
            className="text-[13px] font-semibold truncate leading-tight"
          >
            Chat con {nickname}
          </h2>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => setThemePickerOpen((o) => !o)}
            aria-label="Color y patrón del chat"
            title="Cambiar color o patrón del chat"
            style={{
              color: theme.headerTitle,
              backgroundColor: themePickerOpen ? theme.headerBtnHover : 'transparent',
            }}
            className="w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer transition-colors"
          >
            <Palette className="w-4 h-4" />
          </button>

          {isSheet && onCloseMobile && (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Minimizar chat"
              title="Minimizar chat"
              style={{ color: theme.headerTitle }}
              className="w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer transition-colors hover:opacity-75"
            >
              <ChevronDown className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Inline Clean Color & Pattern Theme Selector */}
      {themePickerOpen && (
        <div
          style={{
            backgroundColor: theme.footerBg,
            borderColor: theme.headerBorder,
          }}
          className="px-3 py-2 border-b shrink-0 space-y-1.5 max-h-[160px] overflow-y-auto"
        >
          <div className="flex items-center justify-between">
            <span
              style={{ color: theme.headerTitle }}
              className="text-[11px] font-semibold"
            >
              Color y patrón del chat
            </span>
            <span style={{ color: theme.headerSub }} className="text-[10px]">
              {theme.name}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {CHAT_THEMES.map((t) => {
              const selected = t.id === theme.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    onChangeChatTheme(t.id);
                    setThemePickerOpen(false);
                  }}
                  style={{
                    backgroundColor: theme.choiceBg,
                    borderColor: selected ? theme.userBubbleBg : theme.choiceBorder,
                    color: theme.choiceText,
                  }}
                  className="px-2 py-1 rounded-xl border text-left flex items-center gap-2 cursor-pointer transition-transform active:scale-[0.98]"
                >
                  <span
                    className="w-4 h-4 rounded border border-black/15 shrink-0 flex items-center justify-center"
                    style={{
                      backgroundColor: t.bodyBg,
                      ...t.bodyPatternStyle,
                    }}
                  >
                    {selected && (
                      <Check
                        className={`w-2.5 h-2.5 ${t.isDark ? 'text-white' : 'text-[#1e293b]'}`}
                      />
                    )}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[10.5px] font-semibold truncate leading-tight">
                      {t.name}
                    </span>
                    <span
                      style={{ color: theme.choiceToneText }}
                      className="block text-[9px] truncate leading-tight"
                    >
                      {t.patternLabel}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Generous Scrollable Conversation Transcript */}
      <div
        style={{
          backgroundColor: theme.bodyBg,
          ...theme.bodyPatternStyle,
        }}
        className="flex-1 min-h-[76px] overflow-y-auto overscroll-contain px-2.5 py-2 space-y-1.5"
      >
        {history.length === 0 ? (
          <div className="min-h-full flex flex-col items-center justify-center text-center px-3 py-2">
            <div
              style={{
                backgroundColor: theme.petBubbleBg,
                borderColor: theme.petBubbleBorder,
              }}
              className="px-3 py-2 rounded-xl border max-w-[230px]"
            >
              <p style={{ color: theme.petBubbleText }} className="text-[11.5px] font-semibold">
                Conversación con {nickname}
              </p>
              <p
                style={{ color: theme.headerSub }}
                className="text-[10.5px] mt-0.5 leading-snug"
              >
                Elige una frase abajo para charlar mientras lo ves arriba.
              </p>
            </div>
          </div>
        ) : (
          history.map((turn) => {
            const isUser = turn.role === 'user';
            return (
              <div
                key={turn.id}
                className={`flex w-full ${isUser ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  style={
                    isUser
                      ? {
                          backgroundColor: theme.userBubbleBg,
                          color: theme.userBubbleText,
                        }
                      : {
                          backgroundColor: theme.petBubbleBg,
                          borderColor: theme.petBubbleBorder,
                          color: theme.petBubbleText,
                        }
                  }
                  className={`max-w-[88%] rounded-xl px-2.5 py-1.5 text-[12px] sm:text-[12.5px] leading-snug break-words shadow-xs ${
                    isUser ? 'rounded-br-sm' : 'border rounded-bl-sm'
                  }`}
                >
                  {turn.text}
                </div>
              </div>
            );
          })
        )}

        {isThinking && (
          <div className="flex w-full justify-start">
            <div
              style={{
                backgroundColor: theme.petBubbleBg,
                borderColor: theme.petBubbleBorder,
                color: theme.headerSub,
              }}
              className="border rounded-xl rounded-bl-sm px-2.5 py-1 text-[11.5px]"
            >
              {nickname} está pensando…
            </div>
          </div>
        )}
        <div ref={endRef} className="h-0.5 shrink-0" />
      </div>

      {/* Compact Choice Dock (2-col grid on sheet keeps transcript readable & stage visible) */}
      <div
        style={{
          backgroundColor: theme.footerBg,
          borderColor: theme.footerBorder,
        }}
        className={`px-2.5 py-1.5 border-t space-y-1.5 shrink-0 overflow-y-auto ${
          isSheet ? 'max-h-[130px]' : 'max-h-[42%]'
        }`}
      >
        <div className="flex items-center justify-between gap-1.5">
          <div
            style={{ backgroundColor: theme.tabStripBg }}
            className="flex items-center gap-0.5 p-0.5 rounded-lg overflow-x-auto no-scrollbar"
          >
            {FILTER_TABS.map((t) => {
              const active = toneFilter === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => onChangeToneFilter(t.id)}
                  style={
                    active
                      ? { backgroundColor: theme.tabActiveBg, color: theme.tabActiveText }
                      : { color: theme.tabIdleText }
                  }
                  className={`px-2 py-0.5 rounded text-[10.5px] font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    active ? 'shadow-xs' : ''
                  }`}
                >
                  {t.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={inFollowUp ? onExitChain : onRerollChoices}
            title={inFollowUp ? 'Cambiar de tema' : 'Ver otras opciones'}
            style={{ color: theme.tabIdleText }}
            className="px-1.5 py-0.5 rounded text-[10.5px] font-medium inline-flex items-center gap-1 cursor-pointer shrink-0 whitespace-nowrap transition-opacity hover:opacity-80"
          >
            {inFollowUp ? (
              <>
                <RotateCcw className="w-3 h-3" />
                <span>Otro tema</span>
              </>
            ) : (
              <>
                <RefreshCw className="w-3 h-3" />
                <span>Otras</span>
              </>
            )}
          </button>
        </div>

        <div className={choices.length >= 2 && isSheet ? 'grid grid-cols-2 gap-1.5' : 'space-y-1.5'}>
          {choices.map((choice, idx) => {
            const spanFull = isSheet && choices.length % 2 === 1 && idx === 0;
            return (
              <button
                key={choice.id}
                type="button"
                disabled={isThinking}
                onClick={() => onSelectChoice(choice)}
                title={choice.replyToSnippet ? `Respondiendo a: «${choice.replyToSnippet}»` : choice.label}
                style={{
                  backgroundColor: theme.choiceBg,
                  borderColor: choice.replyToSnippet ? theme.userBubbleBg : theme.choiceBorder,
                  color: theme.choiceText,
                }}
                className={`w-full min-h-[40px] text-left px-2.5 py-1.5 rounded-xl border transition-all cursor-pointer disabled:opacity-50 active:scale-[0.98] flex flex-col justify-center gap-0.5 ${
                  spanFull ? 'col-span-2' : ''
                }`}
              >
                <span className="text-[11px] sm:text-[11.5px] font-semibold leading-tight line-clamp-2">
                  {choice.label}
                </span>
                <span className="flex items-center justify-between gap-1 text-[9.5px] leading-none">
                  <span
                    style={{ color: theme.choiceToneText }}
                    className="truncate font-medium opacity-90"
                  >
                    {choice.replyToSnippet ? '↩ Responder' : ''}
                  </span>
                  <span
                    style={{ color: theme.choiceToneText }}
                    className="shrink-0 font-medium opacity-80"
                  >
                    {TONE_LABELS[choice.tone].short}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

interface MobileDialogueBarProps {
  nickname: string;
  lastPetLine: string | null;
  isDarkSurface: boolean;
  onOpenSheet: () => void;
}

export const MobileDialogueBar: React.FC<MobileDialogueBarProps> = ({
  nickname,
  lastPetLine,
  isDarkSurface,
  onOpenSheet,
}) => {
  return (
    <div
      className={`lg:hidden shrink-0 z-20 px-2.5 py-1 border-t transition-colors ${
        isDarkSurface
          ? 'bg-[#1c2142] border-[#2e3661]'
          : 'bg-[#f6eedb] border-[#e4d6b8]'
      }`}
    >
      <button
        type="button"
        onClick={onOpenSheet}
        className={`w-full h-9 px-2.5 rounded-xl border flex items-center justify-between gap-2 text-left cursor-pointer transition-colors ${
          isDarkSurface
            ? 'bg-[#252c54] hover:bg-[#2d3564] border-[#3d467a] text-[#e2e8f0]'
            : 'bg-[#fffdf8] hover:bg-[#fffaf0] border-[#dfd1b5] text-[#453d33]'
        }`}
      >
        <span className="inline-flex items-center gap-1.5 min-w-0">
          <MessageCircle
            className={`w-3.5 h-3.5 shrink-0 ${
              isDarkSurface ? 'text-[#a5b4fc]' : 'text-[#87745b]'
            }`}
          />
          <span className="text-[11.5px] font-medium truncate">
            {lastPetLine ? lastPetLine : `Hablar con ${nickname}`}
          </span>
        </span>
        <span
          className={`inline-flex items-center gap-0.5 text-[11px] font-semibold shrink-0 whitespace-nowrap ${
            isDarkSurface ? 'text-[#c7d2fe]' : 'text-[#6c5d49]'
          }`}
        >
          <span>Chat</span>
          <ChevronUp className="w-3.5 h-3.5" />
        </span>
      </button>
    </div>
  );
};
