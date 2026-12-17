import React, { useState } from 'react';
import {
  Check,
  Copy,
  Globe,
  Hash,
  LogOut,
  Play,
  RefreshCw,
  Shield,
  Swords,
  Users,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import { getPortraitUrl, POKEDEX_MAP } from '../game/pokedex';
import type {
  MultiplayerMode,
  MultiplayerPublicRoomSummary,
  MultiplayerRoomState,
} from '../game/types';

interface MultiplayerModalProps {
  connected: boolean;
  clientId: string | null;
  room: MultiplayerRoomState | null;
  publicRooms: MultiplayerPublicRoomSummary[];
  errorMsg: string | null;
  onQuickMatch: (mode: MultiplayerMode) => void;
  onCreateRoom: (isPublic: boolean, mode: MultiplayerMode) => void;
  onJoinRoom: (code: string) => void;
  onRefreshRooms: () => void;
  onSetRoomMode: (mode: MultiplayerMode) => void;
  onToggleReady: (ready: boolean) => void;
  onStartMatch: () => void;
  onLeaveRoom: () => void;
  onClose: () => void;
}

export const MultiplayerModal: React.FC<MultiplayerModalProps> = ({
  connected,
  clientId,
  room,
  publicRooms,
  errorMsg,
  onQuickMatch,
  onCreateRoom,
  onJoinRoom,
  onRefreshRooms,
  onSetRoomMode,
  onToggleReady,
  onStartMatch,
  onLeaveRoom,
  onClose,
}) => {
  const [selectedMode, setSelectedMode] = useState<MultiplayerMode>('pvp');
  const [codeInput, setCodeInput] = useState('');
  const [copied, setCopied] = useState(false);

  const me = room?.players.find((p) => p.id === clientId) || null;
  const isHost = Boolean(me?.isHost);
  const canStart = Boolean(room && room.players.length === 2 && isHost);

  const handleCopyCode = () => {
    if (!room) return;
    navigator.clipboard?.writeText(room.code).catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const handleJoinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = codeInput.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (clean.length >= 4) {
      onJoinRoom(clean);
    }
  };

  return (
    <div className="pv-panel pv-sheet max-w-2xl w-full max-h-[88vh] flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-white/10">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-indigo-500/20 border border-indigo-400/45 flex items-center justify-center shrink-0">
            <Users className="w-4 h-4 text-indigo-300" />
          </div>
          <div className="min-w-0">
            <h2 className="font-display text-sm sm:text-base font-bold text-slate-50 truncate">
              Multijugador · Online y Código
            </h2>
            <div className="flex items-center gap-1.5 text-[11px]">
              {connected ? (
                <>
                  <Wifi className="w-3 h-3 text-emerald-400" />
                  <span className="text-emerald-300 font-semibold">Conectado al servidor</span>
                </>
              ) : (
                <>
                  <WifiOff className="w-3 h-3 text-amber-400" />
                  <span className="text-amber-300 font-semibold">Reconectando...</span>
                </>
              )}
            </div>
          </div>
        </div>
        <button type="button" onClick={onClose} className="pv-icon pv-btn" aria-label="Cerrar">
          <X className="w-4 h-4" />
        </button>
      </div>

      {errorMsg && (
        <div className="mt-2.5 px-3 py-2 rounded-xl bg-rose-500/20 border border-rose-400/45 text-xs text-rose-200 font-semibold">
          {errorMsg}
        </div>
      )}

      {/* ACTIVE ROOM VIEW */}
      {room ? (
        <div className="flex-1 overflow-y-auto py-3 space-y-3" style={{ touchAction: 'pan-y' }}>
          {/* Room Code + Mode Header */}
          <div className="pv-card p-3 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">
                {room.isPublic ? 'Sala Pública Online' : 'Sala Privada / Local por Código'}
              </div>
              <div className="flex items-center gap-2 mt-1">
                <span className="font-display font-extrabold text-xl tracking-[0.2em] text-amber-300 font-num">
                  {room.code}
                </span>
                <button
                  type="button"
                  onClick={handleCopyCode}
                  className="pv-btn px-2.5 py-1 text-[11px] font-semibold text-slate-200 flex items-center gap-1 cursor-pointer"
                >
                  {copied ? <Check className="w-3 h-3 text-emerald-300" /> : <Copy className="w-3 h-3" />}
                  <span>{copied ? 'Copiado' : 'Copiar'}</span>
                </button>
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5">
                Comparte este código con tu amigo para jugar juntos o enfrentaros.
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={!isHost}
                onClick={() => onSetRoomMode('pvp')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 border transition-colors ${
                  room.matchMode === 'pvp'
                    ? 'bg-indigo-500/25 border-indigo-400/60 text-indigo-200'
                    : 'bg-white/5 border-white/10 text-slate-400'
                } ${isHost ? 'cursor-pointer hover:bg-indigo-500/20' : 'cursor-default opacity-80'}`}
              >
                <Swords className="w-3.5 h-3.5" />
                <span>Contra (PvP)</span>
              </button>
              <button
                type="button"
                disabled={!isHost}
                onClick={() => onSetRoomMode('coop')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 border transition-colors ${
                  room.matchMode === 'coop'
                    ? 'bg-emerald-500/25 border-emerald-400/60 text-emerald-200'
                    : 'bg-white/5 border-white/10 text-slate-400'
                } ${isHost ? 'cursor-pointer hover:bg-emerald-500/20' : 'cursor-default opacity-80'}`}
              >
                <Shield className="w-3.5 h-3.5" />
                <span>Con Amigos (Co-op)</span>
              </button>
            </div>
          </div>

          {/* 2 Player Slots */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {[0, 1].map((slotIdx) => {
              const pl = room.players.find((p) => p.slot === slotIdx);
              if (!pl) {
                return (
                  <div
                    key={slotIdx}
                    className="pv-card p-4 border-dashed flex flex-col items-center justify-center text-center min-h-[132px]"
                  >
                    <Users className="w-6 h-6 text-slate-500 mb-1.5" />
                    <div className="text-xs font-bold text-slate-300">Esperando jugador...</div>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      Pasa el código <span className="text-amber-300 font-num font-bold">{room.code}</span>
                    </div>
                  </div>
                );
              }

              const avatarSp = POKEDEX_MAP.get(pl.avatarDex) || POKEDEX_MAP.get(251)!;
              const isMe = pl.id === clientId;

              return (
                <div
                  key={pl.id}
                  className={`pv-card p-3 flex flex-col justify-between gap-2.5 ${
                    isMe ? 'border-amber-400/50 bg-amber-500/[0.06]' : ''
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className={`relative w-11 h-11 rounded-xl overflow-hidden border shrink-0 bg-black/50 ${
                          pl.avatarShiny ? 'border-amber-300' : 'border-white/20'
                        }`}
                      >
                        <img
                          src={getPortraitUrl(avatarSp.pad, pl.avatarShiny)}
                          alt={pl.name}
                          crossOrigin="anonymous"
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                          style={{ imageRendering: 'pixelated' }}
                        />
                        {pl.avatarShiny && (
                          <span className="absolute top-0 right-0.5 text-[10px] text-amber-300 font-bold">
                            ★
                          </span>
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-slate-50 truncate">
                          {pl.name} {isMe ? '(Tú)' : ''}
                        </div>
                        <div className="text-[10px] text-slate-400 font-semibold">
                          {pl.isHost ? 'Anfitrión · J1' : 'Invitado · J2'}
                        </div>
                      </div>
                    </div>

                    <span
                      className={`px-2 py-0.5 rounded-md text-[10px] font-bold shrink-0 ${
                        pl.ready
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40'
                          : 'bg-white/5 text-slate-400 border border-white/10'
                      }`}
                    >
                      {pl.ready ? 'LISTO ✓' : 'PREPARANDO'}
                    </span>
                  </div>

                  {/* Player's 3-Pokémon Squad */}
                  <div className="flex items-center gap-1.5 pt-2 border-t border-white/10">
                    {pl.teamDexes.map((dex, idx) => {
                      const sp = POKEDEX_MAP.get(dex) || POKEDEX_MAP.get(251)!;
                      const lv = pl.teamLevels[idx] || 1;
                      const sh = Boolean(pl.teamShinies[idx]);
                      return (
                        <div
                          key={`${dex}_${idx}`}
                          className="flex-1 flex items-center gap-1.5 px-1.5 py-1 rounded-lg bg-black/40 border border-white/10 min-w-0"
                        >
                          <img
                            src={getPortraitUrl(sp.pad, sh)}
                            alt={sp.name}
                            crossOrigin="anonymous"
                            referrerPolicy="no-referrer"
                            className="w-6 h-6 rounded bg-black/50 object-cover shrink-0"
                            style={{ imageRendering: 'pixelated' }}
                          />
                          <div className="min-w-0">
                            <div className="text-[10px] font-semibold text-slate-100 truncate">
                              {sp.name}
                            </div>
                            <div className="text-[9px] text-amber-300 font-num">Nv.{lv}</div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Room Action Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <button
              type="button"
              onClick={onLeaveRoom}
              className="pv-btn px-3.5 py-2 text-xs font-semibold text-rose-300 flex items-center gap-1.5 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Salir de Sala</span>
            </button>

            <div className="flex items-center gap-2">
              {me && (
                <button
                  type="button"
                  onClick={() => onToggleReady(!me.ready)}
                  className={`px-4 py-2 rounded-xl text-xs font-bold cursor-pointer border transition-colors ${
                    me.ready
                      ? 'bg-emerald-500/25 border-emerald-400/55 text-emerald-200'
                      : 'bg-white/10 border-white/20 text-slate-100 hover:bg-white/15'
                  }`}
                >
                  {me.ready ? 'Listo ✓ (Cancelar)' : '¡Estoy Listo!'}
                </button>
              )}

              {isHost && (
                <button
                  type="button"
                  disabled={!canStart}
                  onClick={onStartMatch}
                  className={`px-5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 ${
                    canStart
                      ? 'pv-play-btn text-white cursor-pointer'
                      : 'bg-white/10 text-slate-500 cursor-not-allowed'
                  }`}
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>Iniciar Partida</span>
                </button>
              )}
            </div>
          </div>
        </div>
      ) : (
        /* MATCHMAKING & ROOM BROWSER VIEW */
        <div className="flex-1 overflow-y-auto py-3 space-y-3" style={{ touchAction: 'pan-y' }}>
          {/* Mode Selector: PvP vs Co-op */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setSelectedMode('pvp')}
              className={`pv-card p-3 text-left cursor-pointer transition-all ${
                selectedMode === 'pvp'
                  ? 'border-indigo-400/70 bg-indigo-500/15'
                  : 'hover:bg-white/[0.06]'
              }`}
            >
              <div className="flex items-center gap-2">
                <Swords className="w-4 h-4 text-indigo-300" />
                <span className="font-display text-xs font-bold text-slate-50">
                  Contra Amigos (PvP 1v1)
                </span>
              </div>
              <p className="text-[11px] text-slate-400 mt-1">
                Enfréntate en tiempo real con tu equipo de 3 Pokémon.
              </p>
            </button>

            <button
              type="button"
              onClick={() => setSelectedMode('coop')}
              className={`pv-card p-3 text-left cursor-pointer transition-all ${
                selectedMode === 'coop'
                  ? 'border-emerald-400/70 bg-emerald-500/15'
                  : 'hover:bg-white/[0.06]'
              }`}
            >
              <div className="flex items-center gap-2">
                <Shield className="w-4 h-4 text-emerald-300" />
                <span className="font-display text-xs font-bold text-slate-50">
                  Con Amigos (Co-op 2v2)
                </span>
              </div>
              <p className="text-[11px] text-slate-400 mt-1">
                Forma equipo con un amigo contra una pareja de Jefes legendarios.
              </p>
            </button>
          </div>

          {/* Online + Local/Private Code Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {/* Online QuickMatch */}
            <div className="pv-card p-3 space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-bold text-sky-300">
                <Globe className="w-4 h-4" />
                <span>Partida En Línea</span>
              </div>
              <p className="text-[11px] text-slate-400">
                Únete automáticamente a una sala pública o crea una abierta para cualquiera.
              </p>
              <div className="flex flex-col gap-1.5">
                <button
                  type="button"
                  disabled={!connected}
                  onClick={() => onQuickMatch(selectedMode)}
                  className={`py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 ${
                    connected
                      ? 'pv-play-btn text-white cursor-pointer'
                      : 'bg-white/10 text-slate-500 cursor-not-allowed'
                  }`}
                >
                  <Globe className="w-3.5 h-3.5" />
                  <span>Búsqueda Rápida ({selectedMode === 'pvp' ? 'PvP' : 'Co-op'})</span>
                </button>
                <button
                  type="button"
                  disabled={!connected}
                  onClick={() => onCreateRoom(true, selectedMode)}
                  className="pv-btn py-1.5 px-3 text-xs font-semibold text-sky-200 cursor-pointer disabled:opacity-50"
                >
                  Crear Sala Pública
                </button>
              </div>
            </div>

            {/* Private / Local by Code */}
            <div className="pv-card p-3 space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-bold text-amber-300">
                <Hash className="w-4 h-4" />
                <span>Local / Privada por Código</span>
              </div>
              <p className="text-[11px] text-slate-400">
                Crea una sala con código de 5 letras o introduce el código de tu amigo.
              </p>
              <button
                type="button"
                disabled={!connected}
                onClick={() => onCreateRoom(false, selectedMode)}
                className="w-full py-2 px-3 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/45 text-xs font-bold text-amber-200 cursor-pointer disabled:opacity-50"
              >
                Crear Sala con Código
              </button>
              <form onSubmit={handleJoinSubmit} className="flex items-center gap-1.5">
                <input
                  type="text"
                  maxLength={6}
                  value={codeInput}
                  onChange={(e) => setCodeInput(e.target.value.toUpperCase())}
                  placeholder="CÓDIGO (ej. K7M4P)"
                  className="pv-input flex-1 min-w-0 py-1.5 text-xs font-num uppercase tracking-widest"
                />
                <button
                  type="submit"
                  disabled={!connected || codeInput.trim().length < 4}
                  className="pv-btn px-3 py-1.5 text-xs font-bold text-slate-100 cursor-pointer disabled:opacity-50"
                >
                  Unirse
                </button>
              </form>
            </div>
          </div>

          {/* Open Public Rooms List */}
          <div className="pv-card p-3">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-slate-200">
                Salas Públicas Abiertas ({publicRooms.length})
              </span>
              <button
                type="button"
                onClick={onRefreshRooms}
                className="pv-btn px-2 py-1 text-[11px] text-slate-300 flex items-center gap-1 cursor-pointer"
              >
                <RefreshCw className="w-3 h-3" />
                <span>Actualizar</span>
              </button>
            </div>

            {publicRooms.length === 0 ? (
              <div className="py-5 text-center text-xs text-slate-500">
                No hay salas públicas esperando ahora mismo. ¡Crea una o usa Búsqueda Rápida!
              </div>
            ) : (
              <div className="space-y-1.5">
                {publicRooms.map((r) => {
                  const hostSp = POKEDEX_MAP.get(r.hostAvatarDex) || POKEDEX_MAP.get(251)!;
                  return (
                    <div
                      key={r.code}
                      className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl bg-black/40 border border-white/10"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <img
                          src={getPortraitUrl(hostSp.pad, r.hostAvatarShiny)}
                          alt={r.hostName}
                          crossOrigin="anonymous"
                          referrerPolicy="no-referrer"
                          className="w-8 h-8 rounded-lg bg-black/50 object-cover border border-white/15 shrink-0"
                          style={{ imageRendering: 'pixelated' }}
                        />
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-slate-100 truncate">
                            {r.hostName}
                          </div>
                          <div className="flex items-center gap-1.5 text-[10px] text-slate-400">
                            <span className="font-num text-amber-300 font-bold">{r.code}</span>
                            <span>·</span>
                            <span
                              className={
                                r.matchMode === 'coop' ? 'text-emerald-300' : 'text-indigo-300'
                              }
                            >
                              {r.matchMode === 'coop' ? 'Co-op 2v2' : 'PvP 1v1'}
                            </span>
                            <span>· {r.playerCount}/2</span>
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onJoinRoom(r.code)}
                        className="pv-play-btn px-3 py-1.5 text-[11px] font-bold text-white cursor-pointer shrink-0"
                      >
                        Unirse
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
