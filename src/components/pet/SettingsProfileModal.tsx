import React, { useState } from 'react';
import { Lock, MessageSquareOff, RotateCcw, Volume2, VolumeX, X } from 'lucide-react';
import { getSpeciesInfo } from '../../pet/store';
import type { PetSave } from '../../pet/types';
import { PWAInstallButton } from '../farm/PWAInstallButton';
import { PixelPortrait } from './PixelPortrait';

interface SettingsProfileModalProps {
  save: PetSave;
  onClose: () => void;
  onOpenProfilePortrait?: () => void;
  onUpdateProfile: (patch: {
    playerName?: string;
    soundEnabled?: boolean;
    musicEnabled?: boolean;
  }) => void;
  onClearChat: () => void;
  onResetAdventure: () => void;
}

export const SettingsProfileModal: React.FC<SettingsProfileModalProps> = ({
  save,
  onClose,
  onOpenProfilePortrait,
  onUpdateProfile,
  onClearChat,
  onResetAdventure,
}) => {
  const [player, setPlayer] = useState(save.playerName);
  const [confirmReset, setConfirmReset] = useState(false);

  const sp = getSpeciesInfo(save.dex);
  const genderLabel =
    save.gender === 'macho'
      ? 'Macho ♂'
      : save.gender === 'hembra'
      ? 'Hembra ♀'
      : 'Sin género';
  const musicOn = save.musicEnabled !== false && save.soundEnabled;

  return (
    <div className="fixed inset-0 z-50 bg-[#1c203b]/65 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="w-full sm:max-w-md max-h-[88vh] flex flex-col bg-[#fbf4e3] rounded-t-2xl sm:rounded-2xl cozy-card overflow-hidden">
        {/* Header */}
        <div className="px-5 py-3.5 bg-[#3d426b] border-b-2 border-[#252947] flex items-center justify-between text-white shrink-0">
          <h2 className="text-base font-pixel font-bold">Ajustes</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar ajustes"
            className="w-9 h-9 rounded-xl cozy-cream-btn flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4 text-[#4a4463]" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4 text-[#35324a]">
          {/* Pokémon Identity Card + Pixel Profile Portrait Button */}
          <div className="p-3.5 rounded-2xl bg-[#f4ead2] border-2 border-[#dfd0b0] flex items-center gap-3">
            <button
              type="button"
              onClick={onOpenProfilePortrait}
              disabled={!onOpenProfilePortrait}
              title="Cambiar foto de perfil"
              className="rounded-full shrink-0 cursor-pointer disabled:cursor-default focus:outline-none hover:scale-105 transition-transform"
            >
              <PixelPortrait
                dex={save.avatarDex ?? save.dex}
                isShiny={Boolean(save.avatarShiny)}
                alt={save.nickname}
                sizePx={52}
                shape="circle"
                showEditBadge={Boolean(onOpenProfilePortrait)}
              />
            </button>
            <div className="min-w-0 flex-1">
              <div className="font-pixel text-sm font-bold text-[#35324a] truncate">
                {save.nickname}
              </div>
              <div className="text-xs text-[#69627a]">
                {sp.name} · {genderLabel} · Nv. {save.level}
              </div>
              <div className="mt-1 inline-flex items-center gap-1 text-[10px] font-pixel text-[#7a6d5d]">
                <Lock className="w-3 h-3" />
                <span>Nombre y género fijados al inicio</span>
              </div>
            </div>
            {onOpenProfilePortrait && (
              <button
                type="button"
                onClick={onOpenProfilePortrait}
                className="shrink-0 px-2.5 py-1.5 rounded-xl cozy-gold-btn text-[11px] font-pixel font-bold cursor-pointer"
              >
                Foto
              </button>
            )}
          </div>

          {/* Player Name */}
          <div>
            <label className="block text-xs font-pixel font-bold text-[#5e5770] mb-1">
              Tu nombre (como te llama {save.nickname})
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={player}
                maxLength={22}
                placeholder="Ej. Álex"
                onChange={(e) => setPlayer(e.target.value)}
                className="flex-1 min-h-[42px] bg-[#fffcf5] border-2 border-[#d9c7a6] rounded-xl px-3.5 text-sm text-[#35324a] focus:outline-none focus:border-[#c99532]"
              />
              <button
                type="button"
                onClick={() => onUpdateProfile({ playerName: player.trim() })}
                className="px-4 rounded-xl cozy-gold-btn text-xs font-pixel font-bold cursor-pointer"
              >
                Guardar
              </button>
            </div>
          </div>

          {/* Sound Toggle */}
          <div className="border-t border-[#e8dab9] pt-3 flex items-center justify-between gap-2">
            <div>
              <div className="text-sm font-pixel font-bold">Sonidos</div>
              <div className="text-xs text-[#726a82]">Efectos retro al cuidar y jugar</div>
            </div>
            <button
              type="button"
              onClick={() => onUpdateProfile({ soundEnabled: !save.soundEnabled })}
              className={`min-h-[40px] px-3.5 rounded-xl text-xs font-pixel font-bold inline-flex items-center gap-1.5 cursor-pointer ${
                save.soundEnabled ? 'cozy-green-btn' : 'cozy-cream-btn'
              }`}
            >
              {save.soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
              <span>{save.soundEnabled ? 'Activado' : 'Silenciado'}</span>
            </button>
          </div>

          {/* Soft Ambient BGM Toggle */}
          <div className="border-t border-[#e8dab9] pt-3 flex items-center justify-between gap-2">
            <div>
              <div className="text-sm font-pixel font-bold">Música ambiental</div>
              <div className="text-xs text-[#726a82]">Melodía lo-fi suave (se para al salir)</div>
            </div>
            <button
              type="button"
              disabled={!save.soundEnabled}
              onClick={() =>
                onUpdateProfile({ musicEnabled: save.musicEnabled === false ? true : false })
              }
              className={`min-h-[40px] px-3.5 rounded-xl text-xs font-pixel font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 ${
                musicOn ? 'cozy-green-btn' : 'cozy-cream-btn'
              }`}
            >
              {musicOn ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
              <span>{musicOn ? 'Suave' : 'Apagada'}</span>
            </button>
          </div>

          {/* Clear Chat History */}
          {save.chatHistory.length > 0 && (
            <div className="border-t border-[#e8dab9] pt-3 flex items-center justify-between gap-2">
              <div>
                <div className="text-sm font-pixel font-bold">Historial de charla</div>
                <div className="text-xs text-[#726a82]">
                  Limpia los mensajes visibles del chat
                </div>
              </div>
              <button
                type="button"
                onClick={onClearChat}
                className="shrink-0 min-h-[38px] px-3 rounded-xl cozy-cream-btn text-xs font-pixel font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <MessageSquareOff className="w-3.5 h-3.5" />
                <span>Limpiar</span>
              </button>
            </div>
          )}

          {/* PWA Install */}
          <div className="border-t border-[#e8dab9] pt-3 flex items-center justify-between gap-2">
            <div className="text-xs text-[#726a82]">Instalar app en tu móvil</div>
            <PWAInstallButton />
          </div>

          {/* Reset Adventure */}
          <div className="border-t border-[#e8dab9] pt-3 flex items-center justify-between gap-2">
            <div>
              <div className="text-xs font-pixel font-bold text-[#a32c2c]">Nueva aventura</div>
              <div className="text-[11px] text-[#726a82]">
                Reinicia la partida para elegir otro Pokémon inicial.
              </div>
            </div>
            {confirmReset ? (
              <button
                type="button"
                onClick={onResetAdventure}
                className="shrink-0 px-3 py-2 rounded-xl bg-[#dc4c4c] text-white border-2 border-[#992525] text-xs font-pixel font-bold cursor-pointer"
              >
                ¿Confirmar reinicio?
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="shrink-0 px-3 py-2 rounded-xl bg-[#fee2e2] hover:bg-[#fecaca] text-[#991b1b] border border-[#f5b4b4] text-xs font-pixel font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Reiniciar
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
