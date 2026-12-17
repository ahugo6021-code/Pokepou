import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowUpCircle,
  ChevronDown,
  Cloud,
  Coins,
  Crosshair,
  Gamepad2,
  HelpCircle,
  Lock,
  Maximize2,
  Minimize2,
  Play,
  Settings,
  Share,
  Smartphone,
  Sparkles,
  Terminal,
  Trophy,
  Users,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
import { sfx } from '../game/audio';
import { GAME_MODES } from '../game/engine';
import {
  exitAppFullscreen,
  isAppFullscreen,
  isCoarsePointerDevice,
  lockLandscapeOrientation,
  requestAppFullscreen,
  subscribeFullscreenChange,
  type FullscreenFailureReason,
} from '../game/fullscreen';
import { getPortraitUrl, POKEDEX_MAP } from '../game/pokedex';
import { getLevelUpCost, getPokemonLevel, MAX_POKEMON_LEVEL } from '../game/progression';
import type { AiDifficulty, ProgressionData } from '../game/types';
import { SkinTokenIcon } from './GachaBallArt';
import { GameModeIcon } from './GameModeIcon';

export type LobbyModalType =
  | 'pokedex'
  | 'skins'
  | 'moves'
  | 'modes'
  | 'help'
  | 'avatar'
  | 'multiplayer'
  | 'settings'
  | null;

interface LobbyOverlayProps {
  progression: ProgressionData;
  modeIdx: number;
  aiLevel: AiDifficulty;
  touchMode: boolean;
  tacticalAimEnabled: boolean;
  muted: boolean;
  devAuthorized: boolean;
  devUnlockAll: boolean;
  mpRoomCode: string | null;
  accountLinked: boolean;
  onClickDevButton: () => void;
  onToggleTouch: () => void;
  onToggleAim: () => void;
  onToggleMute: () => void;
  onOpenModal: (modal: LobbyModalType, slot?: number) => void;
  onLevelUpActive: () => void;
  onStartMatch: () => void;
  onRotateLobby: (deltaRad: number) => void;
  onCycleLobbyBattle: () => void;
}

export const LobbyOverlay: React.FC<LobbyOverlayProps> = ({
  progression,
  modeIdx,
  aiLevel,
  touchMode,
  tacticalAimEnabled,
  muted,
  devAuthorized,
  devUnlockAll,
  mpRoomCode,
  accountLinked,
  onClickDevButton,
  onToggleTouch,
  onToggleAim,
  onToggleMute,
  onOpenModal,
  onLevelUpActive,
  onStartMatch,
  onRotateLobby,
  onCycleLobbyBattle,
}) => {
  const dragRef = useRef<{ active: boolean; lastX: number; moved: number }>({
    active: false,
    lastX: 0,
    moved: 0,
  });
  const [isFullscreen, setIsFullscreen] = useState<boolean>(() => isAppFullscreen());
  const [fsHelpReason, setFsHelpReason] = useState<FullscreenFailureReason | null>(null);

  useEffect(() => {
    const syncFs = () => {
      setIsFullscreen(isAppFullscreen());
    };
    syncFs();
    return subscribeFullscreenChange(syncFs);
  }, []);

  const handleToggleFullscreen = async () => {
    // Invoke native fullscreen API synchronously FIRST so the user-gesture token is never consumed
    if (isAppFullscreen()) {
      const exited = await exitAppFullscreen();
      sfx.uiClick();
      if (exited) setIsFullscreen(false);
      return;
    }

    const res = await requestAppFullscreen();
    sfx.uiClick();

    if (res.ok) {
      setIsFullscreen(true);
      setFsHelpReason(null);
      if (isCoarsePointerDevice()) {
        void lockLandscapeOrientation();
      }
      return;
    }

    try {
      window.scrollTo(0, 1);
    } catch {
      // Ignore
    }
    setFsHelpReason(res.reason === 'ios' || res.reason === 'iframe' || res.reason === 'unsupported' ? res.reason : 'denied');
  };

  const p1 = POKEDEX_MAP.get(progression.p1Dex) || POKEDEX_MAP.get(1)!;
  const avatarSp = POKEDEX_MAP.get(progression.playerAvatarDex) || POKEDEX_MAP.get(1)!;
  const p1Level = getPokemonLevel(progression, p1.dex);
  const lvCost = getLevelUpCost(p1Level);
  const canLevelUp = p1Level < MAX_POKEMON_LEVEL && progression.coins >= lvCost;

  const mode = GAME_MODES[modeIdx] || GAME_MODES[0];
  const aiLabel = aiLevel === 'normal' ? 'Normal' : aiLevel === 'veteran' ? 'Veterano' : 'Maestro';

  return (
    <div className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between pt-[max(0.5rem,env(safe-area-inset-top))] pb-[max(0.5rem,env(safe-area-inset-bottom))] pl-[max(0.5rem,env(safe-area-inset-left))] pr-[max(0.5rem,env(safe-area-inset-right))] sm:p-3">
      {/* Clean Top Bar: Profile + Single Unified Economy Block | Utility Icons */}
      <header className="w-full flex items-center justify-between gap-2">
        <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2 overflow-x-auto no-bar py-0.5">
          {/* Compact Player Profile */}
          <button
            type="button"
            onClick={() => onOpenModal('avatar')}
            className={`currency-tile px-2 py-1 flex items-center gap-2 cursor-pointer shrink-0 ${
              progression.playerAvatarShiny ? 'border-amber-300/60' : ''
            }`}
            title="Cambiar icono de jugador (Normal / Shiny ★) y nombre"
          >
            <div
              className={`relative w-7 h-7 rounded-lg overflow-hidden border bg-black/50 shrink-0 ${
                progression.playerAvatarShiny ? 'border-amber-300' : 'border-white/20'
              }`}
            >
              <img
                src={getPortraitUrl(avatarSp.pad, progression.playerAvatarShiny)}
                alt={progression.playerName}
                crossOrigin="anonymous"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
                style={{ imageRendering: 'pixelated' }}
              />
              {progression.playerAvatarShiny && (
                <span className="absolute -top-0.5 right-0 text-[9px] text-amber-300 font-bold leading-none drop-shadow">
                  ★
                </span>
              )}
            </div>
            <div className="text-left leading-tight max-w-[92px]">
              <div className="flex items-center gap-1 text-[11px] font-bold text-slate-50 truncate">
                <span className="truncate">{progression.playerName || 'Entrenador'}</span>
                {accountLinked && (
                  <span title="Progreso vinculado en la nube" className="shrink-0">
                    <Cloud className="w-2.5 h-2.5 text-emerald-400" />
                  </span>
                )}
              </div>
              <div className="flex items-center gap-1 text-[10px] text-amber-200/85 font-num">
                <Trophy className="w-2.5 h-2.5 text-amber-300 shrink-0" />
                <span>{progression.trophies}</span>
              </div>
            </div>
          </button>

          {/* Single Unified Economy Block: Monedas · Estrellas */}
          <div className="currency-tile px-3 py-1.5 flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onOpenModal('pokedex')}
              className="flex items-center gap-1.5 cursor-pointer hover:opacity-90 transition-opacity"
              title="Monedas para comprar Pokémon y subir de nivel"
            >
              <Coins className="w-3.5 h-3.5 text-amber-300 shrink-0" />
              <span className="font-num text-xs sm:text-sm font-extrabold text-amber-300">
                {progression.coins}
              </span>
            </button>

            <span className="w-px h-4 bg-white/15 shrink-0" aria-hidden="true" />

            <button
              type="button"
              onClick={() => onOpenModal('skins')}
              className="flex items-center gap-1.5 cursor-pointer hover:opacity-90 transition-opacity"
              title="Estrellas para desbloquear Skins Shiny ★"
            >
              <SkinTokenIcon className="w-3.5 h-3.5 shrink-0" />
              <span className="font-num text-xs sm:text-sm font-extrabold text-fuchsia-300">
                {progression.skinTokens}
              </span>
            </button>
          </div>
        </div>

        {/* Compact Utility Controls */}
        <div className="pointer-events-auto pv-panel p-1 flex items-center gap-0.5 shrink-0">
          <button
            type="button"
            onClick={onClickDevButton}
            className={`h-7 px-2 rounded-lg flex items-center gap-1 cursor-pointer transition-colors text-[10px] font-bold tracking-wider ${
              devAuthorized && devUnlockAll
                ? 'bg-emerald-500/25 text-emerald-300 border border-emerald-400/45'
                : devAuthorized
                ? 'bg-white/10 text-slate-200 border border-white/15'
                : 'text-slate-400 hover:bg-white/5'
            }`}
            title={
              devAuthorized
                ? devUnlockAll
                  ? 'Modo Dev activo (pulsa para pausar)'
                  : 'Modo Dev pausado (pulsa para activar)'
                : 'Acceso Desarrollador (requiere contraseña)'
            }
          >
            {devAuthorized ? <Terminal className="w-3 h-3" /> : <Lock className="w-3 h-3" />}
            <span>DEV</span>
          </button>
          <button
            type="button"
            onClick={onToggleTouch}
            className={`w-7 h-7 rounded-lg flex items-center justify-center cursor-pointer transition-colors ${
              touchMode ? 'text-amber-300 bg-white/10' : 'text-slate-400 hover:bg-white/5'
            }`}
            title={touchMode ? 'Controles táctiles: ON' : 'Controles táctiles: OFF'}
            aria-label="Táctil"
          >
            <Smartphone className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onToggleAim}
            className={`w-7 h-7 rounded-lg flex items-center justify-center cursor-pointer transition-colors ${
              tacticalAimEnabled ? 'text-amber-300 bg-white/10' : 'text-slate-400 hover:bg-white/5'
            }`}
            title={tacticalAimEnabled ? 'Mira táctica: ON' : 'Mira táctica: OFF'}
            aria-label="Mira táctica"
          >
            <Crosshair className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onToggleMute}
            className={`w-7 h-7 rounded-lg flex items-center justify-center cursor-pointer transition-colors ${
              !muted ? 'text-amber-300 bg-white/10' : 'text-slate-400 hover:bg-white/5'
            }`}
            title={muted ? 'Audio silenciado' : 'Audio activado'}
            aria-label="Sonido"
          >
            {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
          </button>
          <button
            type="button"
            onClick={handleToggleFullscreen}
            className={`w-7 h-7 rounded-lg flex items-center justify-center cursor-pointer transition-colors ${
              isFullscreen ? 'text-amber-300 bg-white/10' : 'text-slate-300 hover:bg-white/10'
            }`}
            title={isFullscreen ? 'Salir de pantalla completa' : 'Pantalla completa'}
            aria-label={isFullscreen ? 'Salir de pantalla completa' : 'Pantalla completa'}
          >
            {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>
          <button
            type="button"
            onClick={() => onOpenModal('settings')}
            className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-200 hover:bg-white/10 hover:text-amber-300 cursor-pointer transition-colors"
            title="Ajustes (Gráficos, Partículas, Sonido y Cuenta)"
            aria-label="Ajustes"
          >
            <Settings className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onOpenModal('help')}
            className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-300 hover:bg-white/10 cursor-pointer transition-colors"
            title="Ayuda"
            aria-label="Ayuda"
          >
            <HelpCircle className="w-3.5 h-3.5" />
          </button>
        </div>
      </header>

      {/* Middle Row: Minimal Slim Left Rail + Wide Open Stage for Giant Pokémon */}
      <div className="flex-1 min-h-0 flex items-center justify-between relative my-1">
        <nav className="pointer-events-auto flex flex-col gap-1.5 w-28 sm:w-32 shrink-0 z-20">
          <button
            type="button"
            onClick={() => onOpenModal('pokedex')}
            className="lobby-rail-btn px-2.5 py-2 flex items-center gap-2 text-left cursor-pointer"
          >
            <Gamepad2 className="w-4 h-4 text-amber-300 shrink-0" />
            <span className="font-display text-xs font-bold text-slate-100 truncate">Pokédex</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenModal('skins')}
            className="lobby-rail-btn px-2.5 py-2 flex items-center gap-2 text-left cursor-pointer"
          >
            <Sparkles className="w-4 h-4 text-fuchsia-300 shrink-0" />
            <span className="font-display text-xs font-bold text-slate-100 truncate">Skins</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenModal('moves')}
            className="lobby-rail-btn px-2.5 py-2 flex items-center gap-2 text-left cursor-pointer"
          >
            <Zap className="w-4 h-4 text-emerald-300 shrink-0" />
            <span className="font-display text-xs font-bold text-slate-100 truncate">Ataques</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenModal('modes')}
            className="lobby-rail-btn px-2.5 py-2 flex items-center gap-2 text-left cursor-pointer"
          >
            <GameModeIcon modeId={mode.id} sizeClass="w-5 h-5" iconSizeClass="w-3 h-3" />
            <span className="font-display text-xs font-bold text-slate-100 truncate">Modos</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenModal('multiplayer')}
            className={`lobby-rail-btn px-2.5 py-2 flex items-center justify-between gap-1.5 text-left cursor-pointer ${
              mpRoomCode ? 'border-indigo-400/55' : ''
            }`}
          >
            <span className="flex items-center gap-2 min-w-0">
              <Users className="w-4 h-4 text-indigo-300 shrink-0" />
              <span className="font-display text-xs font-bold text-slate-100 truncate">
                {mpRoomCode || 'Online'}
              </span>
            </span>
          </button>

          <button
            type="button"
            onClick={() => onOpenModal('settings')}
            className="lobby-rail-btn px-2.5 py-2 flex items-center gap-2 text-left cursor-pointer"
          >
            <Settings className="w-4 h-4 text-slate-300 shrink-0" />
            <span className="font-display text-xs font-bold text-slate-100 truncate">Ajustes</span>
          </button>
        </nav>

        {/* Open Center Stage: Drag to rotate your giant chosen Pokémon · Tap to cycle background fight */}
        <div
          className="pointer-events-auto flex-1 h-full max-w-2xl mx-auto cursor-grab active:cursor-grabbing"
          title="Arrastra para girar a tu Pokémon · Toca para cambiar el combate de fondo"
          onPointerDown={(e) => {
            dragRef.current = { active: true, lastX: e.clientX, moved: 0 };
          }}
          onPointerMove={(e) => {
            if (dragRef.current.active) {
              const dx = e.clientX - dragRef.current.lastX;
              dragRef.current.moved += Math.abs(dx);
              onRotateLobby(dx * 0.025);
              dragRef.current.lastX = e.clientX;
            }
          }}
          onPointerUp={() => {
            if (dragRef.current.active && dragRef.current.moved < 8) {
              onCycleLobbyBattle();
            }
            dragRef.current.active = false;
          }}
          onPointerCancel={() => {
            dragRef.current.active = false;
          }}
        />
      </div>

      {/* Streamlined Bottom Dock */}
      <div className="pointer-events-auto w-full max-w-4xl mx-auto flex items-center gap-2">
        <div className="pv-panel flex-1 px-3 py-1.5 flex items-center justify-between gap-2 overflow-x-auto no-bar">
          {/* Active Pokémon + Quick Level-Up */}
          <div className="flex items-center gap-2 shrink-0">
            <span className="font-num text-xs font-extrabold text-amber-300">Nv.{p1Level}</span>
            <h1 className="font-display text-sm font-bold text-slate-50 whitespace-nowrap">
              {p1.name}
              {progression.p1Shiny ? ' ★' : ''}
            </h1>
            {p1Level < MAX_POKEMON_LEVEL && (
              <button
                type="button"
                onClick={onLevelUpActive}
                disabled={!canLevelUp}
                className={`flex items-center gap-1 px-2 py-0.5 rounded-lg text-[11px] font-bold transition-colors whitespace-nowrap ${
                  canLevelUp
                    ? 'bg-amber-500/25 text-amber-200 hover:bg-amber-500/35 border border-amber-400/40 cursor-pointer'
                    : 'bg-white/5 text-slate-500 cursor-not-allowed'
                }`}
                title={`Subir a Nv.${p1Level + 1} por ${lvCost} monedas`}
              >
                <ArrowUpCircle className="w-3 h-3" />
                <span className="font-num">{lvCost}</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* 3-Pokemon Squad Quick Slots */}
            <div className="flex items-center gap-1 pr-2 border-r border-white/10">
              {progression.teamDexes.map((dex, sIdx) => {
                const sp = POKEDEX_MAP.get(dex) || POKEDEX_MAP.get(1)!;
                return (
                  <button
                    key={`${dex}_${sIdx}`}
                    type="button"
                    onClick={() => onOpenModal('pokedex', sIdx)}
                    className={`relative w-7 h-7 rounded-lg overflow-hidden border cursor-pointer transition-transform hover:scale-105 ${
                      sIdx === 0 ? 'border-amber-400/85 bg-amber-500/20' : 'border-white/20 bg-black/45'
                    }`}
                    title={`Equipo #${sIdx + 1}: ${sp.name} (pulsa para cambiar)`}
                  >
                    <img
                      src={getPortraitUrl(sp.pad, false)}
                      alt={sp.name}
                      crossOrigin="anonymous"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                      style={{ imageRendering: 'pixelated' }}
                    />
                    <span className="absolute bottom-0 right-0 px-0.5 text-[8px] font-bold font-num bg-black/85 text-amber-300 leading-none">
                      {sIdx + 1}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Active Mode */}
            <button
              type="button"
              onClick={() => onOpenModal('modes')}
              className="flex items-center gap-1 px-2 py-1 rounded-lg hover:bg-white/10 text-[11px] font-semibold text-slate-200 cursor-pointer whitespace-nowrap"
            >
              <span>{mode.name}</span>
              {mode.id === 'tower' ? (
                <span className="text-amber-300 font-num text-[10px]">
                  · P{progression.towerBestFloor}
                </span>
              ) : (
                <span className="text-slate-400 text-[10px] hidden sm:inline">· {aiLabel}</span>
              )}
              <ChevronDown className="w-3 h-3 text-slate-400" />
            </button>

            <div className="w-px h-4 bg-white/10" />

            {mode.id === 'tower' ? (
              <span className="text-[11px] font-semibold text-violet-300 whitespace-nowrap font-num">
                4v4 · Récord P{progression.towerBestFloor}
              </span>
            ) : (
              <span className="text-[11px] font-semibold text-slate-300 whitespace-nowrap">
                vs 4 Rivales al azar
              </span>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={onStartMatch}
          className="pv-play-btn h-11 px-6 flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
        >
          <Play className="w-4 h-4 fill-white text-white shrink-0" />
          <span className="font-display text-sm font-bold text-white tracking-widest">JUGAR</span>
        </button>
      </div>

      {/* Fullscreen Fallback Guidance Modal (iPhone / Embedded Frame / Browser Restriction) */}
      {fsHelpReason && (
        <div
          className="pointer-events-auto fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setFsHelpReason(null);
          }}
        >
          <div className="pv-panel pv-sheet max-w-sm w-full space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Maximize2 className="w-4 h-4 text-amber-300 shrink-0" />
                <h3 className="font-display text-sm font-bold text-slate-50">
                  {fsHelpReason === 'ios'
                    ? 'Pantalla completa en iPhone'
                    : fsHelpReason === 'iframe'
                    ? 'Vista integrada sin pantalla completa'
                    : 'Pantalla completa bloqueada'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setFsHelpReason(null)}
                className="pv-icon pv-btn"
                aria-label="Cerrar"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {fsHelpReason === 'ios' ? (
              <>
                <p className="text-xs text-slate-300 leading-relaxed">
                  iOS bloquea el botón de pantalla completa dentro del navegador Safari/Chrome. Para jugar en{' '}
                  <strong className="text-amber-300">pantalla completa real sin barras</strong> en iPhone:
                </p>

                <div className="space-y-2 text-xs text-slate-200">
                  <div className="pv-card px-3 py-2 flex items-center gap-2.5">
                    <span className="w-5 h-5 rounded-full bg-amber-500/25 border border-amber-400/50 text-amber-300 font-num font-bold text-[11px] flex items-center justify-center shrink-0">
                      1
                    </span>
                    <span className="flex items-center gap-1 flex-wrap">
                      Pulsa el botón <strong className="text-sky-300 inline-flex items-center gap-1">Compartir <Share className="w-3.5 h-3.5" /></strong> en Safari.
                    </span>
                  </div>
                  <div className="pv-card px-3 py-2 flex items-center gap-2.5">
                    <span className="w-5 h-5 rounded-full bg-amber-500/25 border border-amber-400/50 text-amber-300 font-num font-bold text-[11px] flex items-center justify-center shrink-0">
                      2
                    </span>
                    <span>
                      Elige <strong className="text-emerald-300">«Añadir a pantalla de inicio»</strong> y abre{' '}
                      <strong>PokéArena</strong> desde ese icono.
                    </span>
                  </div>
                </div>

                <p className="text-[11px] text-slate-400">
                  Consejo rápido: en Safari también puedes pulsar <strong>AA</strong> (o el icono de barra) y elegir <em>Ocultar barra de herramientas</em>.
                </p>
              </>
            ) : fsHelpReason === 'iframe' ? (
              <p className="text-xs text-slate-300 leading-relaxed">
                El contenedor o vista previa actual no permite activar pantalla completa. Abre el enlace del juego directamente en una pestaña de tu navegador (Chrome / Edge / Firefox) para usar la pantalla completa real.
              </p>
            ) : (
              <p className="text-xs text-slate-300 leading-relaxed">
                Tu navegador impidió activar la pantalla completa en este intento. Vuelve a pulsar el botón o pulsa <strong className="text-amber-300">F11</strong> en ordenador.
              </p>
            )}

            <button
              type="button"
              onClick={() => setFsHelpReason(null)}
              className="pv-play-btn w-full py-2 text-xs font-bold text-white cursor-pointer"
            >
              Entendido
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
