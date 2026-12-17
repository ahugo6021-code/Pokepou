import React, { useState } from 'react';
import { ROOM_META } from '../../pokemate/catalog';
import { getPixelSpriteUrl } from '../../pokemate/spriteLoader';
import { playSfx } from '../../pokemate/sound';
import type { PokemateSave, RoomId } from '../../pokemate/types';

interface CarePanelProps {
  save: PokemateSave;
  onCleanPoop: (poopId: string) => void;
  onCleanAllPoops: () => void;
  onCompleteBath: () => void;
  onToggleSleep: () => void;
  onUseMedicine: (kind: 'digestivo' | 'vitamina' | 'masaje') => void;
  onDoAffection: (kind: 'acariciar' | 'cepillar' | 'abrazar') => void;
  onJumpToRoom: (room: RoomId) => void;
}

export const CarePanel: React.FC<CarePanelProps> = ({
  save,
  onCleanPoop,
  onCleanAllPoops,
  onCompleteBath,
  onToggleSleep,
  onUseMedicine,
  onDoAffection,
  onJumpToRoom,
}) => {
  const [bathProgress, setBathProgress] = useState(0);
  const [bathPhase, setBathPhase] = useState<'soap' | 'rinse' | 'done'>('soap');

  const scrub = () => {
    playSfx('bubble');
    setBathProgress((prev) => {
      const next = prev + 25;
      if (bathPhase === 'soap' && next >= 100) {
        setBathPhase('rinse');
        return 0;
      }
      if (bathPhase === 'rinse' && next >= 100) {
        setBathPhase('done');
        onCompleteBath();
        window.setTimeout(() => {
          setBathPhase('soap');
          setBathProgress(0);
        }, 1600);
        return 100;
      }
      return next;
    });
  };

  return (
    <div className="flex flex-col h-full rounded-2xl border-[3px] border-[#0b1024] bg-[#141f42] shadow-[0_6px_0_#0b1024] overflow-hidden">
      <div className="px-3.5 py-2.5 bg-[#1b2957] border-b-[3px] border-[#0b1024] flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-arcade text-base sm:text-lg text-[#ffd026]">🛁 Cuidar, Aseo y Salud</h2>
        <div className="flex items-center gap-2 text-xs font-num">
          <span className="px-2 py-0.5 rounded bg-[#0e1736] text-sky-300">🫧 Higiene {Math.round(save.needs.hygiene)}%</span>
          <span className="px-2 py-0.5 rounded bg-[#0e1736] text-emerald-300">❤️ Salud {Math.round(save.needs.health)}%</span>
          <span className="px-2 py-0.5 rounded bg-[#0e1736] text-indigo-300">⚡ Energía {Math.round(save.needs.energy)}%</span>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-3 grid grid-cols-1 lg:grid-cols-2 gap-3">
        {/* 1. Poop & Environment Cleanup */}
        <div className="p-3.5 rounded-xl border-2 border-[#0b1024] bg-[#1b2957] flex flex-col justify-between gap-2 shadow-[0_4px_0_#0b1024]">
          <div>
            <div className="flex items-center justify-between">
              <h3 className="font-arcade text-sm text-[#ffd026]">💩 Defecaciones y Limpieza</h3>
              <span className="px-2 py-0.5 rounded bg-[#0e1736] font-num text-xs text-white">
                {save.poops.length} en casa
              </span>
            </div>
            <p className="text-xs text-slate-300 mt-1">
              Cuando {save.pet.nickname} come y bebe, hace la digestión ({Math.min(100, Math.round(save.recent.digestionPoints))}%) y deja cacas visibles en el suelo. ¡Recógelas para ganar monedas y evitar malos olores!
            </p>
            {save.poops.length === 0 ? (
              <div className="mt-2.5 p-2.5 rounded-lg bg-emerald-500/15 border border-emerald-400/40 text-xs text-emerald-200">
                ✨ ¡Todas las habitaciones están impecables ahora mismo!
              </div>
            ) : (
              <div className="mt-2 space-y-1.5 max-h-32 overflow-y-auto">
                {save.poops.map((p) => (
                  <div
                    key={p.id}
                    className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-[#0e1736] border border-[#2c3f7a] text-xs"
                  >
                    <span>
                      💩 Caca en <strong>{ROOM_META[p.room].shortName}</strong>
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onJumpToRoom(p.room)}
                        className="px-2 py-0.5 rounded bg-[#243870] text-sky-200 cursor-pointer"
                      >
                        Ir
                      </button>
                      <button
                        type="button"
                        onClick={() => onCleanPoop(p.id)}
                        className="px-2 py-0.5 rounded bg-[#52e06b] text-[#0b1024] font-bold cursor-pointer"
                      >
                        Limpiar (+12🪙)
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
          {save.poops.length > 0 && (
            <button
              type="button"
              onClick={onCleanAllPoops}
              className="w-full py-2 rounded-lg border-2 border-[#0b1024] bg-[#52e06b] text-[#0b1024] font-arcade text-xs cursor-pointer"
            >
              🧹 Limpiar toda la casa ({save.poops.length})
            </button>
          )}
        </div>

        {/* 2. Interactive Soap & Shower Bath */}
        <div className="p-3.5 rounded-xl border-2 border-[#0b1024] bg-[#1b2957] flex flex-col justify-between gap-2 shadow-[0_4px_0_#0b1024]">
          <div className="flex items-center justify-between">
            <h3 className="font-arcade text-sm text-sky-300">🫧 Baño y Ducha Interactiva</h3>
            <span className="text-xs text-slate-300">
              {bathPhase === 'soap' ? 'Paso 1: Enjabonar' : bathPhase === 'rinse' ? 'Paso 2: Aclarar' : '¡Reluciente!'}
            </span>
          </div>
          <div className="flex items-center gap-3 my-1">
            <div className="relative w-16 h-16 rounded-xl border-2 border-[#0b1024] bg-[#38bdf8]/30 flex items-center justify-center shrink-0">
              <img
                src={getPixelSpriteUrl(save.pet.dex, save.pet.shiny)}
                alt={save.pet.nickname}
                referrerPolicy="no-referrer"
                className="w-14 h-14 object-contain"
                style={{ imageRendering: 'pixelated' }}
              />
              {bathPhase !== 'done' && bathProgress > 0 && (
                <span className="absolute -top-1 -right-1 text-lg animate-bounce">🫧</span>
              )}
            </div>
            <div className="flex-1">
              <div className="h-4 rounded-lg border-2 border-[#0b1024] bg-[#0e1736] overflow-hidden">
                <div
                  className="h-full transition-all duration-150"
                  style={{
                    width: `${bathProgress}%`,
                    backgroundColor: bathPhase === 'soap' ? '#38bdf8' : '#52e06b',
                  }}
                />
              </div>
              <p className="text-[11px] text-slate-300 mt-1.5">
                {bathPhase === 'soap'
                  ? 'Pulsa varias veces para llenar a tu Pokémon de espuma tibia.'
                  : bathPhase === 'rinse'
                  ? '¡Ahora aclara con agua limpia para dejarlo brillante!'
                  : '✨ ¡Baño completado! Higiene al 100%.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={bathPhase === 'done'}
            onClick={scrub}
            className="w-full py-2 rounded-lg border-2 border-[#0b1024] bg-[#38bdf8] hover:bg-[#5ccbfd] text-[#0b1024] font-arcade text-xs cursor-pointer"
          >
            {bathPhase === 'soap' ? '🧽 Enjabonar (+25%)' : bathPhase === 'rinse' ? '🚿 Aclarar con ducha (+25%)' : '✨ ¡Limpísimo!'}
          </button>
        </div>

        {/* 3. Sleep & Health Botiquín */}
        <div className="p-3.5 rounded-xl border-2 border-[#0b1024] bg-[#1b2957] flex flex-col justify-between gap-2.5 shadow-[0_4px_0_#0b1024]">
          <div>
            <div className="flex items-center justify-between">
              <h3 className="font-arcade text-sm text-indigo-300">🌙 Sueño y Botiquín</h3>
              <span
                className={`px-2 py-0.5 rounded text-xs font-bold ${
                  save.pet.healthStatus === 'sano'
                    ? 'bg-emerald-500/20 text-emerald-300'
                    : 'bg-rose-500/25 text-rose-200'
                }`}
              >
                Estado: {save.pet.healthStatus}
              </span>
            </div>
            <p className="text-xs text-slate-300 mt-1">
              Dormir recupera energía y calma el malestar. Si se empacha por muchos dulces o se marea por suciedad, usa el botiquín.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onToggleSleep}
              className="col-span-2 py-2 rounded-lg border-2 border-[#0b1024] bg-[#6366f1] hover:bg-[#777af7] text-white font-arcade text-xs cursor-pointer"
            >
              {save.pet.isSleeping ? '☀️ Encender luz y despertar' : '🌙 Apagar luz y dormir siesta'}
            </button>
            <button
              type="button"
              onClick={() => onUseMedicine('digestivo')}
              className="py-2 rounded-lg border-2 border-[#0b1024] bg-[#34d399] text-[#0b1024] font-arcade text-xs cursor-pointer"
            >
              🍵 Remedio Tripa (15🪙)
            </button>
            <button
              type="button"
              onClick={() => onUseMedicine('vitamina')}
              className="py-2 rounded-lg border-2 border-[#0b1024] bg-[#ffd026] text-[#0b1024] font-arcade text-xs cursor-pointer"
            >
              💊 Vitamina Plus (20🪙)
            </button>
          </div>
        </div>

        {/* 4. Mimos & Affection */}
        <div className="p-3.5 rounded-xl border-2 border-[#0b1024] bg-[#1b2957] flex flex-col justify-between gap-2.5 shadow-[0_4px_0_#0b1024]">
          <div>
            <h3 className="font-arcade text-sm text-pink-300">💖 Mimos y Vínculo</h3>
            <p className="text-xs text-slate-300 mt-1">
              Cada gesto de cariño fortalece vuestro vínculo ({save.pet.bond}/1000), sube felicidad y ayuda a que {save.pet.nickname} evolucione y confíe más en ti.
            </p>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => onDoAffection('acariciar')}
              className="py-2.5 rounded-lg border-2 border-[#0b1024] bg-[#f472b6] text-[#0b1024] font-arcade text-xs cursor-pointer"
            >
              ✋ Acariciar
            </button>
            <button
              type="button"
              onClick={() => onDoAffection('cepillar')}
              className="py-2.5 rounded-lg border-2 border-[#0b1024] bg-[#fbbf24] text-[#0b1024] font-arcade text-xs cursor-pointer"
            >
              🪮 Cepillar
            </button>
            <button
              type="button"
              onClick={() => onDoAffection('abrazar')}
              className="py-2.5 rounded-lg border-2 border-[#0b1024] bg-[#a78bfa] text-[#0b1024] font-arcade text-xs cursor-pointer"
            >
              🤗 Abrazar
            </button>
          </div>
          <button
            type="button"
            onClick={() => onUseMedicine('masaje')}
            className="w-full py-1.5 rounded-lg border-2 border-[#0b1024] bg-[#243870] hover:bg-[#314a91] text-slate-100 font-arcade text-xs cursor-pointer"
          >
            💆 Masaje relajante gratis (+Salud y Felicidad)
          </button>
        </div>
      </div>
    </div>
  );
};
