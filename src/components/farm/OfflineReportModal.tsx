import React from 'react';
import { AlertTriangle, Clock, Egg, Factory, HeartCrack, Sprout, X } from 'lucide-react';
import { formatDurationHMS } from '../../farm/engine';
import type { OfflineReport } from '../../farm/types';

interface OfflineReportModalProps {
  report: OfflineReport;
  onClose: () => void;
}

export const OfflineReportModal: React.FC<OfflineReportModalProps> = ({ report, onClose }) => {
  const hasDanger =
    report.departedNames.length > 0 ||
    report.weakenedNames.length > 0 ||
    report.sickenedNames.length > 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-[#070d1f]/85 backdrop-blur-sm">
      <div className="w-full max-w-md arcade-window rounded-2xl overflow-hidden flex flex-col max-h-[90dvh]">
        <div
          className={`px-4 py-3 border-b-[3px] border-[#0a1026] flex items-center justify-between ${
            hasDanger
              ? 'bg-gradient-to-r from-[#dc2626] to-[#991b1b]'
              : 'bg-gradient-to-r from-[#2f78e8] to-[#194fa8]'
          }`}
        >
          <div className="flex items-center gap-2.5">
            <Clock className="w-6 h-6 text-white" />
            <div>
              <h2 className="font-display text-lg text-white leading-tight">Resumen de tu ausencia</h2>
              <p className="text-[11px] text-white/90 font-semibold">
                Tiempo transcurrido: {formatDurationHMS(report.elapsedSec)}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg bg-black/25 hover:bg-black/40 border border-white/25 flex items-center justify-center text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 bg-[#172452] overflow-y-auto space-y-3 text-xs">
          {/* Good progress while offline */}
          <div className="grid grid-cols-2 gap-2">
            <div className="p-2.5 rounded-xl bg-[#20326c] border border-[#3a549c] flex items-center gap-2">
              <Egg className="w-4 h-4 text-pink-300 shrink-0" />
              <div>
                <div className="text-[10px] text-[#a5bcf0]">Huevos listos</div>
                <div className="font-display text-base text-white">{report.eggsReadyCount}</div>
              </div>
            </div>
            <div className="p-2.5 rounded-xl bg-[#20326c] border border-[#3a549c] flex items-center gap-2">
              <Sprout className="w-4 h-4 text-emerald-300 shrink-0" />
              <div>
                <div className="text-[10px] text-[#a5bcf0]">Cultivos listos</div>
                <div className="font-display text-base text-white">{report.cropsReadyCount}</div>
              </div>
            </div>
            <div className="p-2.5 rounded-xl bg-[#20326c] border border-[#3a549c] flex items-center gap-2">
              <Factory className="w-4 h-4 text-amber-300 shrink-0" />
              <div>
                <div className="text-[10px] text-[#a5bcf0]">Taller terminado</div>
                <div className="font-display text-base text-white">{report.machinesReadyCount}</div>
              </div>
            </div>
            <div className="p-2.5 rounded-xl bg-[#20326c] border border-[#3a549c] flex items-center gap-2">
              <Clock className="w-4 h-4 text-sky-300 shrink-0" />
              <div>
                <div className="text-[10px] text-[#a5bcf0]">Recursos Pokémon</div>
                <div className="font-display text-base text-white">{report.materialsReadyCount}</div>
              </div>
            </div>
          </div>

          {report.sickenedNames.length > 0 && (
            <div className="p-3 rounded-xl bg-amber-950/70 border border-amber-400/60 text-amber-100">
              <div className="font-bold flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 text-amber-300" /> Enfermaron durante tu ausencia:
              </div>
              <p className="mt-0.5 text-[11px]">{report.sickenedNames.join(', ')}</p>
            </div>
          )}

          {report.weakenedNames.length > 0 && (
            <div className="p-3 rounded-xl bg-rose-950/75 border border-rose-400/70 text-rose-100">
              <div className="font-bold flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 text-rose-300" /> ¡Muy debilitados! Cuídalos ya:
              </div>
              <p className="mt-0.5 text-[11px]">{report.weakenedNames.join(', ')}</p>
            </div>
          )}

          {report.departedNames.length > 0 && (
            <div className="p-3 rounded-xl bg-red-950 border-2 border-red-500 text-red-100">
              <div className="font-display text-sm flex items-center gap-1.5">
                <HeartCrack className="w-4 h-4 text-red-400" /> Abandonaron la granja por descuido:
              </div>
              <p className="mt-1 text-[11px] font-bold">{report.departedNames.join(', ')}</p>
              <p className="mt-1 text-[10px] text-red-200">
                Al pasar demasiado tiempo sin comida ni cuidados, su vitalidad llegó a 0 y se marcharon.
              </p>
            </div>
          )}

          <button
            onClick={onClose}
            className="w-full py-2.5 rounded-xl bg-gradient-to-b from-[#ffd026] to-[#d99d1a] text-[#111b40] font-display text-sm border-2 border-[#fff3b0]"
          >
            Volver a mi granja
          </button>
        </div>
      </div>
    </div>
  );
};
