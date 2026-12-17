import React, { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Coins,
  Factory,
  Hammer,
  HeartPulse,
  Home,
  Lock,
  Map as MapIcon,
  Package,
  ShoppingBag,
  Sparkles,
  Sprout,
  X,
} from 'lucide-react';
import { HELPER_POKEMON } from '../../farm/buildings';
import {
  CRAFT_RECIPES,
  CROP_MAP,
  CROP_PLOT_UNLOCK_COSTS,
  CROP_PLOT_UNLOCK_LEVELS,
  CROPS,
  MACHINES,
  MATERIAL_MAP,
  MATERIALS,
  RECIPE_MAP,
} from '../../farm/crafting';
import { formatDurationHMS } from '../../farm/engine';
import { getCropDataUrl, getPropDataUrl } from '../../farm/pixelArt';
import type { FarmSaveData, MachineId } from '../../farm/types';
import { PERSONALITIES } from '../../sanctuary/speciesMeta';
import { PokemonThumb } from './PokemonThumb';

export type FarmOverviewTab = 'estado' | 'huerta' | 'maquinas' | 'ayudantes' | 'almacen';

interface FarmOverviewModalProps {
  save: FarmSaveData;
  initialTab?: FarmOverviewTab;
  onFocusPet: (uid: string) => void;
  onCollectPokemonDrop: (uid: string) => void;
  onCollectAllDrops: () => void;
  onUnlockPlot: (index: number) => void;
  onPlantCrop: (index: number, cropId: string) => void;
  onHarvestCrop: (index: number) => void;
  onHarvestAllCrops: () => void;
  onBuildMachine: (machineId: MachineId) => void;
  onStartRecipe: (machineId: MachineId, recipeId: string) => void;
  onCollectJob: (machineId: MachineId, jobUid: string) => void;
  onSellMaterial: (materialId: string, qty: number) => void;
  onOpenBuild: () => void;
  onOpenHouse: () => void;
  onOpenSectors: () => void;
  onOpenShops: () => void;
  onClose: () => void;
}

export const FarmOverviewModal: React.FC<FarmOverviewModalProps> = ({
  save,
  initialTab = 'estado',
  onFocusPet,
  onCollectPokemonDrop,
  onCollectAllDrops,
  onUnlockPlot,
  onPlantCrop,
  onHarvestCrop,
  onHarvestAllCrops,
  onBuildMachine,
  onStartRecipe,
  onCollectJob,
  onSellMaterial,
  onOpenBuild,
  onOpenHouse,
  onOpenSectors,
  onOpenShops,
  onClose,
}) => {
  const [tab, setTab] = useState<FarmOverviewTab>(initialTab);
  const [selectedSeedId, setSelectedSeedId] = useState<string>('trigo');

  const readyDropsTotal = save.pokemon.reduce((acc, p) => acc + p.dropReadyQty, 0);
  const readyCropsCount = save.cropPlots.filter((p) => p.unlocked && p.ready).length;
  const readyJobsCount = Object.values(save.machines).reduce(
    (acc, m) => acc + (m.built ? m.jobs.filter((j) => j.ready).length : 0),
    0
  );
  const urgentPetsCount = save.pokemon.filter(
    (p) => p.health !== 'sano' || p.vitality < 55 || p.hunger < 25 || p.compatibilityScore < 45
  ).length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2.5 bg-[#070d1f]/82 backdrop-blur-sm">
      <div className="w-full max-w-4xl arcade-window rounded-2xl overflow-hidden flex flex-col max-h-[92dvh]">
        {/* Header */}
        <div className="px-4 py-2.5 bg-gradient-to-r from-[#2e963d] to-[#1a6e28] border-b-[3px] border-[#0a1026] flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-black/25 border-2 border-white/30 flex items-center justify-center shrink-0">
              <Factory className="w-5 h-5 text-white" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-lg text-white leading-tight truncate">
                Estado de la Granja y Taller
              </h2>
              <p className="text-[11px] text-white/90 font-semibold truncate">
                {save.pokemon.length} Pokémon · Cultivos, Máquinas Artesanales y Gestión del Santuario
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <div className="px-2.5 py-1 rounded-lg bg-[#0d1533] border border-[#ffd026]/60 text-[#ffd026] font-mono text-xs font-bold flex items-center gap-1">
              <Coins className="w-3.5 h-3.5" /> {save.coins}
            </div>
            <button
              onClick={onClose}
              className="w-8 h-8 rounded-lg bg-black/25 hover:bg-black/40 border border-white/25 flex items-center justify-center text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="px-3 py-2 bg-[#111b40] border-b-2 border-[#2a3f78] flex items-center gap-1.5 overflow-x-auto shrink-0">
          {[
            { id: 'estado' as const, label: 'Estado Pokémon', icon: HeartPulse, badge: urgentPetsCount + readyDropsTotal },
            { id: 'huerta' as const, label: 'Huerta (16)', icon: Sprout, badge: readyCropsCount },
            { id: 'maquinas' as const, label: 'Edificios Taller', icon: Factory, badge: readyJobsCount },
            { id: 'ayudantes' as const, label: 'Ayudantes', icon: Sparkles, badge: 0 },
            { id: 'almacen' as const, label: 'Almacén', icon: Package, badge: 0 },
          ].map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`relative px-3 py-1.5 rounded-xl text-xs font-display whitespace-nowrap flex items-center gap-1.5 border-2 transition-all ${
                  active
                    ? 'bg-gradient-to-b from-[#ffd026] to-[#d99d1a] text-[#111b40] border-[#fff3b0]'
                    : 'bg-[#1e2f66] hover:bg-[#283e85] text-[#d6e4ff] border-[#38529e]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {t.label}
                {t.badge > 0 && (
                  <span className="ml-0.5 px-1.5 py-0.2 rounded-full bg-rose-600 text-white text-[10px] font-mono font-bold border border-white">
                    !{t.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Content */}
        <div className="p-3.5 bg-[#16224c] overflow-y-auto flex-1 space-y-3">
          {/* TAB 1: ESTADO GENERAL DE TODOS LOS POKÉMON + ACCESOS DE GRANJA */}
          {tab === 'estado' && (
            <>
              {/* Quick Farm Management Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <button
                  onClick={() => {
                    onClose();
                    onOpenBuild();
                  }}
                  className="arcade-card bg-gradient-to-b from-[#2e963d] to-[#1a6e28] rounded-xl p-2.5 text-left flex items-center gap-2 text-white"
                >
                  <Hammer className="w-5 h-5 shrink-0" />
                  <div className="min-w-0">
                    <div className="font-display text-xs leading-tight">Construir</div>
                    <div className="text-[10px] text-white/85 truncate">Vallas, árboles, casas</div>
                  </div>
                </button>
                <button
                  onClick={() => {
                    onClose();
                    onOpenHouse();
                  }}
                  className="arcade-card bg-gradient-to-b from-[#df7428] to-[#b54c12] rounded-xl p-2.5 text-left flex items-center gap-2 text-white"
                >
                  <Home className="w-5 h-5 shrink-0" />
                  <div className="min-w-0">
                    <div className="font-display text-xs leading-tight">Mi Casa</div>
                    <div className="text-[10px] text-white/85 truncate">Decorar interior</div>
                  </div>
                </button>
                <button
                  onClick={() => {
                    onClose();
                    onOpenSectors();
                  }}
                  className="arcade-card bg-gradient-to-b from-[#357ae8] to-[#1e54ba] rounded-xl p-2.5 text-left flex items-center gap-2 text-white"
                >
                  <MapIcon className="w-5 h-5 shrink-0" />
                  <div className="min-w-0">
                    <div className="font-display text-xs leading-tight">Biomas</div>
                    <div className="text-[10px] text-white/85 truncate">
                      {save.sectors.filter((s) => s.unlocked).length}/9 sectores
                    </div>
                  </div>
                </button>
                <button
                  onClick={() => {
                    onClose();
                    onOpenShops();
                  }}
                  className="arcade-card bg-gradient-to-b from-[#8f4ae8] to-[#672ac2] rounded-xl p-2.5 text-left flex items-center gap-2 text-white"
                >
                  <ShoppingBag className="w-5 h-5 shrink-0" />
                  <div className="min-w-0">
                    <div className="font-display text-xs leading-tight">Tiendas</div>
                    <div className="text-[10px] text-white/85 truncate">Comida, decoración</div>
                  </div>
                </button>
              </div>

              {/* Collect All Drops Banner */}
              <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl bg-[#1e2f68] border-2 border-[#3954a6]">
                <div className="text-xs text-[#dce8ff]">
                  <span className="font-display text-[#ffd026]">Resumen general:</span>{' '}
                  {urgentPetsCount > 0
                    ? `${urgentPetsCount} Pokémon requieren atención urgente.`
                    : 'Todos tus Pokémon están estables.'}
                  {save.lostPokemonNames.length > 0 && (
                    <span className="ml-2 text-rose-300 font-bold">
                      (Marchados por descuido: {save.lostPokemonNames.length})
                    </span>
                  )}
                </div>
                {readyDropsTotal > 0 && (
                  <button
                    onClick={onCollectAllDrops}
                    className="px-3 py-1.5 rounded-xl bg-gradient-to-b from-[#ffd026] to-[#d99d1a] text-[#111b40] font-display text-xs border-2 border-[#fff3b0] flex items-center gap-1"
                  >
                    <Sparkles className="w-3.5 h-3.5" /> Recoger {readyDropsTotal} recursos
                  </button>
                )}
              </div>

              {/* Pokémon Status Table / Cards */}
              {save.pokemon.length === 0 ? (
                <div className="p-6 rounded-xl bg-[#1a2859] border-2 border-[#324a94] text-center text-xs text-[#b8cef5]">
                  No tienes Pokémon en la granja ahora mismo. ¡Ve a la Zona Salvaje o la Guardería!
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  {save.pokemon.map((p) => {
                    const pMeta = PERSONALITIES[p.personality];
                    const mat = MATERIAL_MAP.get(p.dropMaterialId);
                    const isUrgent =
                      p.health !== 'sano' || p.vitality < 55 || p.hunger < 25 || p.compatibilityScore < 45;
                    return (
                      <div
                        key={p.uid}
                        className={`p-3 rounded-xl border-2 flex flex-col gap-2 ${
                          isUrgent
                            ? 'bg-rose-950/55 border-rose-400'
                            : 'bg-[#20326c] border-[#3852a3]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <div className="w-12 h-12 rounded-xl bg-[#111c42] border border-[#3a549c] flex items-center justify-center shrink-0">
                              <PokemonThumb dex={p.dex} isShiny={p.isShiny} size={44} />
                            </div>
                            <div className="min-w-0">
                              <div className="font-display text-sm text-white truncate flex items-center gap-1">
                                {p.isShiny && <span className="text-[#ffd026]">★</span>}
                                {p.nickname}
                                {isUrgent && <AlertCircle className="w-3.5 h-3.5 text-rose-400 shrink-0" />}
                              </div>
                              <div className="text-[10px] text-[#b8cef5]">
                                {pMeta.label} · {p.health === 'sano' ? 'Sano' : `⚠ ${p.health.toUpperCase()}`} · Hábitat {Math.round(p.compatibilityScore)}%
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            {p.dropReadyQty > 0 && (
                              <button
                                onClick={() => onCollectPokemonDrop(p.uid)}
                                className="px-2 py-1 rounded-lg bg-[#ffd026] text-[#111b40] font-bold text-[10px] border border-white"
                                title={`Recoger ${mat?.name}`}
                              >
                                +{p.dropReadyQty} {mat?.name.split(' ')[0]}
                              </button>
                            )}
                            <button
                              onClick={() => {
                                onClose();
                                onFocusPet(p.uid);
                              }}
                              className="px-2.5 py-1.5 rounded-lg bg-[#357ae8] hover:bg-[#4288f5] text-white font-display text-[11px] border border-white/30"
                            >
                              Atender
                            </button>
                          </div>
                        </div>

                        {/* Compact 4-bar Status */}
                        <div className="grid grid-cols-4 gap-1.5 text-[10px]">
                          {[
                            { label: 'Vitalidad', val: p.vitality, color: p.vitality < 45 ? '#ef4444' : '#22c55e' },
                            { label: 'Hambre', val: p.hunger, color: p.hunger < 30 ? '#f59e0b' : '#38bdf8' },
                            { label: 'Higiene', val: p.hygiene, color: p.hygiene < 30 ? '#f97316' : '#60a5fa' },
                            { label: 'Ánimo', val: p.happiness, color: '#f472b6' },
                          ].map((b) => (
                            <div key={b.label} className="bg-[#111c42] rounded-lg p-1.5 border border-[#2a3f78]">
                              <div className="flex justify-between text-[#c8daf8] mb-0.5">
                                <span>{b.label}</span>
                                <span className="font-mono font-bold">{Math.round(b.val)}%</span>
                              </div>
                              <div className="h-1.5 rounded-full bg-black/40 overflow-hidden">
                                <div
                                  className="h-full rounded-full"
                                  style={{ width: `${Math.max(4, Math.min(100, b.val))}%`, background: b.color }}
                                />
                              </div>
                            </div>
                          ))}
                        </div>

                        {p.activeRequest && (
                          <div className="text-[10px] px-2 py-1 rounded-lg bg-white text-[#0f172a] font-bold border border-[#0f172a] truncate">
                            💬 Petición: “{p.activeRequest.text}”
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}

          {/* TAB 2: HUERTA (TIERRA DE PLANTAR) */}
          {tab === 'huerta' && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl bg-[#1e2f68] border-2 border-[#3954a6]">
                <div className="text-xs text-[#dce8ff]">
                  <span className="font-display text-[#ffd026]">Elige semilla y toca una parcela libre.</span>{' '}
                  Los cultivos crecen en tiempo real (¡incluso al cerrar el juego!).
                </div>
                {readyCropsCount > 0 && (
                  <button
                    onClick={onHarvestAllCrops}
                    className="px-3.5 py-1.5 rounded-xl bg-gradient-to-b from-[#ffd026] to-[#d99d1a] text-[#111b40] font-display text-xs border-2 border-[#fff3b0]"
                  >
                    Cosechar todo ({readyCropsCount})
                  </button>
                )}
              </div>

              {/* Seed Selector (7 crops with pixel art!) */}
              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
                {CROPS.map((crop) => {
                  const locked = save.level < crop.minLevel;
                  const active = selectedSeedId === crop.id;
                  return (
                    <button
                      key={crop.id}
                      disabled={locked}
                      onClick={() => setSelectedSeedId(crop.id)}
                      className={`p-2 rounded-xl border-2 text-left transition-all ${
                        locked
                          ? 'bg-[#111a38] border-[#25366b] opacity-55 cursor-not-allowed'
                          : active
                          ? 'bg-[#2a4594] border-[#ffd026] shadow-md cursor-pointer'
                          : 'bg-[#1c2d63] hover:bg-[#24397d] border-[#3852a3] cursor-pointer'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <img
                          src={getCropDataUrl(crop.id)}
                          alt={crop.name}
                          className="w-7 h-7 [image-rendering:pixelated] shrink-0"
                        />
                        <span className="font-mono text-[10px] font-bold text-[#ffd026]">
                          {locked ? `Nv.${crop.minLevel}` : `${crop.seedPrice}m`}
                        </span>
                      </div>
                      <div className="font-display text-xs text-white mt-1 truncate">{crop.name}</div>
                      <div className="text-[10px] text-[#b4c8f2]">
                        {formatDurationHMS(crop.growSec)} · ×{crop.yieldQty}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* 16 Crop Plots Grid */}
              <div className="grid grid-cols-4 gap-2">
                {save.cropPlots.map((plot) => {
                  const minLvl = CROP_PLOT_UNLOCK_LEVELS[plot.index] ?? 1;
                  const cost = CROP_PLOT_UNLOCK_COSTS[plot.index] ?? 300;
                  const crop = plot.cropId ? CROP_MAP.get(plot.cropId) : null;
                  const rem = Math.max(0, plot.durationSec - plot.elapsedSec);
                  const pct = plot.durationSec > 0 ? Math.min(100, (plot.elapsedSec / plot.durationSec) * 100) : 0;

                  if (!plot.unlocked) {
                    const lvlLocked = save.level < minLvl;
                    return (
                      <button
                        key={plot.index}
                        onClick={() => onUnlockPlot(plot.index)}
                        className={`p-2.5 rounded-xl border-2 border-dashed flex flex-col items-center justify-center gap-1 text-center min-h-[92px] cursor-pointer ${
                          lvlLocked
                            ? 'bg-[#0e1633] border-[#334680] opacity-75'
                            : 'bg-[#14204a] hover:bg-[#1d2f6b] border-[#ffd026]'
                        }`}
                      >
                        <Lock className="w-4 h-4 text-[#ffd026]" />
                        <div className="text-[10px] font-bold text-white">Parcela #{plot.index + 1}</div>
                        <div className="text-[10px] font-mono text-[#ffd026]">
                          {lvlLocked ? `Nv.${minLvl} · ${cost}m` : `${cost} monedas`}
                        </div>
                      </button>
                    );
                  }

                  if (!plot.cropId) {
                    return (
                      <button
                        key={plot.index}
                        onClick={() => onPlantCrop(plot.index, selectedSeedId)}
                        className="p-2.5 rounded-xl bg-[#4d331d] hover:bg-[#614125] border-2 border-[#8c5d32] flex flex-col items-center justify-center gap-1 text-center min-h-[92px] cursor-pointer"
                      >
                        <Sprout className="w-5 h-5 text-emerald-300" />
                        <div className="font-display text-xs text-amber-100">Plantar</div>
                        <div className="text-[10px] text-amber-200/80 truncate max-w-full">
                          {CROP_MAP.get(selectedSeedId)?.name}
                        </div>
                      </button>
                    );
                  }

                  return (
                    <button
                      key={plot.index}
                      onClick={() => plot.ready && onHarvestCrop(plot.index)}
                      className={`p-2.5 rounded-xl border-2 flex flex-col items-center justify-between text-center min-h-[92px] cursor-pointer ${
                        plot.ready
                          ? 'bg-emerald-900/75 border-[#ffd026]'
                          : 'bg-[#2a3b20] border-[#4d6e3a]'
                      }`}
                    >
                      <img
                        src={getCropDataUrl(plot.cropId)}
                        alt={crop?.name || 'Cultivo'}
                        className="w-8 h-8 [image-rendering:pixelated]"
                      />
                      <div className="font-display text-[11px] text-white leading-tight truncate max-w-full">
                        {crop?.name}
                      </div>
                      {plot.ready ? (
                        <span className="px-2 py-0.5 rounded bg-[#ffd026] text-[#111b40] font-bold text-[10px]">
                          ¡COSECHAR!
                        </span>
                      ) : (
                        <div className="w-full space-y-1">
                          <div className="h-1.5 rounded-full bg-black/40 overflow-hidden">
                            <div className="h-full bg-emerald-400" style={{ width: `${pct}%` }} />
                          </div>
                          <div className="text-[10px] font-mono text-emerald-200">{formatDurationHMS(rem)}</div>
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 3: MÁQUINAS ARTESANALES (HORNO, QUESERÍA, PASTELERÍA, BOTICA, TALLER BALLS) */}
          {tab === 'maquinas' && (
            <div className="space-y-3">
              {MACHINES.map((mDef) => {
                const st = save.machines[mDef.id];
                const locked = save.level < mDef.minLevel;
                const recipes = CRAFT_RECIPES.filter((r) => r.machineId === mDef.id);

                return (
                  <div
                    key={mDef.id}
                    className="rounded-2xl border-2 border-[#3852a3] bg-[#1c2c60] overflow-hidden"
                  >
                    <div
                      className={`px-3.5 py-2 bg-gradient-to-r ${mDef.gradient} border-b-2 border-[#0a1026] flex flex-wrap items-center justify-between gap-2`}
                    >
                      <div className="flex items-center gap-2.5">
                        <img
                          src={getPropDataUrl(mDef.buildingPropId)}
                          alt={mDef.name}
                          className="w-9 h-9 object-contain [image-rendering:pixelated] bg-black/20 rounded-lg p-1 border border-white/25 shrink-0"
                        />
                        <div>
                          <div className="font-display text-base text-white flex items-center gap-2">
                            {mDef.name}
                            {!st?.built && (
                              <span className="text-[10px] px-2 py-0.5 rounded bg-black/30 font-mono">
                                Nv.{mDef.minLevel}
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-white/90">{mDef.subtitle}</p>
                        </div>
                      </div>

                      {!st?.built ? (
                        <button
                          disabled={locked}
                          onClick={() => onBuildMachine(mDef.id)}
                          className={`px-3 py-1.5 rounded-xl font-display text-xs border-2 ${
                            locked
                              ? 'bg-black/35 border-white/20 text-white/60 cursor-not-allowed'
                              : 'bg-[#ffd026] hover:bg-[#ffe066] text-[#111b40] border-white'
                          }`}
                        >
                          {locked ? `Requiere Nv.${mDef.minLevel}` : `Construir (${mDef.buildCostCoins}m)`}
                        </button>
                      ) : (
                        <span className="px-2.5 py-1 rounded-lg bg-black/25 text-white font-mono text-[11px] font-bold">
                          Cola: {st.jobs.length}/3
                        </span>
                      )}
                    </div>

                    <div className="p-3 space-y-2.5">
                      {!st?.built ? (
                        <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#d6e4ff]">
                          <span className="font-bold text-[#ffd026]">Materiales requeridos:</span>
                          {mDef.buildMaterials.map((req) => {
                            const mat = MATERIAL_MAP.get(req.materialId);
                            const have = save.materialInventory[req.materialId] || 0;
                            const ok = have >= req.qty;
                            return (
                              <span
                                key={req.materialId}
                                className={`px-2 py-0.5 rounded-lg border text-[10px] font-bold ${
                                  ok
                                    ? 'bg-emerald-950/70 border-emerald-400 text-emerald-200'
                                    : 'bg-rose-950/70 border-rose-400 text-rose-200'
                                }`}
                              >
                                {mat?.name || req.materialId}: {have}/{req.qty}
                              </span>
                            );
                          })}
                        </div>
                      ) : (
                        <>
                          {/* Active Queue */}
                          {st.jobs.length > 0 && (
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                              {st.jobs.map((job) => {
                                const rec = RECIPE_MAP.get(job.recipeId);
                                const rem = Math.max(0, job.durationSec - job.elapsedSec);
                                const pct = Math.min(100, (job.elapsedSec / job.durationSec) * 100);
                                return (
                                  <div
                                    key={job.uid}
                                    className={`p-2 rounded-xl border-2 flex items-center justify-between gap-2 ${
                                      job.ready
                                        ? 'bg-emerald-950/70 border-[#ffd026]'
                                        : 'bg-[#121d42] border-[#324a94]'
                                    }`}
                                  >
                                    <div className="min-w-0 flex-1">
                                      <div className="text-xs font-bold text-white truncate">
                                        {rec?.name || job.recipeId}
                                      </div>
                                      {job.ready ? (
                                        <div className="text-[10px] text-[#ffd026] font-bold">
                                          ¡Listo para recoger!
                                        </div>
                                      ) : (
                                        <div className="mt-1 space-y-0.5">
                                          <div className="h-1.5 rounded-full bg-black/40 overflow-hidden">
                                            <div className="h-full bg-amber-400" style={{ width: `${pct}%` }} />
                                          </div>
                                          <div className="text-[10px] font-mono text-[#a6bdf0]">
                                            {formatDurationHMS(rem)}
                                          </div>
                                        </div>
                                      )}
                                    </div>
                                    {job.ready && (
                                      <button
                                        onClick={() => onCollectJob(mDef.id, job.uid)}
                                        className="px-2.5 py-1.5 rounded-lg bg-[#ffd026] text-[#111b40] font-display text-[11px] shrink-0"
                                      >
                                        Recoger
                                      </button>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          )}

                          {/* Recipes */}
                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                            {recipes.map((rec) => {
                              const canCraft =
                                st.jobs.length < 3 &&
                                rec.ingredients.every(
                                  (ing) => (save.materialInventory[ing.materialId] || 0) >= ing.qty
                                );
                              return (
                                <div
                                  key={rec.id}
                                  className="p-2.5 rounded-xl bg-[#132048] border border-[#344d96] flex flex-col justify-between gap-2"
                                >
                                  <div>
                                    <div className="flex items-center justify-between gap-1">
                                      <div className="font-display text-xs text-white truncate">
                                        {rec.name} (×{rec.outputQty})
                                      </div>
                                      <span className="text-[10px] font-mono text-[#9eb5e6] shrink-0">
                                        {formatDurationHMS(rec.durationSec)}
                                      </span>
                                    </div>
                                    <p className="text-[10px] text-[#b4c8f2] mt-0.5">{rec.description}</p>
                                    <div className="flex flex-wrap gap-1 mt-1.5">
                                      {rec.ingredients.map((ing) => {
                                        const mat = MATERIAL_MAP.get(ing.materialId);
                                        const have = save.materialInventory[ing.materialId] || 0;
                                        return (
                                          <span
                                            key={ing.materialId}
                                            className={`px-1.5 py-0.5 rounded text-[9px] font-bold border ${
                                              have >= ing.qty
                                                ? 'bg-emerald-950/60 border-emerald-500/60 text-emerald-200'
                                                : 'bg-rose-950/60 border-rose-500/60 text-rose-200'
                                            }`}
                                          >
                                            {mat?.name}: {have}/{ing.qty}
                                          </span>
                                        );
                                      })}
                                    </div>
                                  </div>
                                  <button
                                    disabled={!canCraft}
                                    onClick={() => onStartRecipe(mDef.id, rec.id)}
                                    className={`w-full py-1.5 rounded-lg font-display text-[11px] border ${
                                      canCraft
                                        ? 'bg-gradient-to-b from-[#3ec24b] to-[#22852d] text-white border-[#a7f3d0]'
                                        : 'bg-[#1a2652] text-slate-400 border-[#2e407a] cursor-not-allowed'
                                    }`}
                                  >
                                    Fabricar
                                  </button>
                                </div>
                              );
                            })}
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* TAB 4: AYUDANTES POKÉMON DE LA GRANJA */}
          {tab === 'ayudantes' && (
            <div className="space-y-3">
              <div className="text-xs text-[#cde0ff] p-2.5 rounded-xl bg-[#1e2f68] border border-[#3852a3]">
                Al subir de nivel, estos Pokémon Ayudantes se mudan automáticamente a tu granja, pasean por la plaza y potencian tu producción, huerta y bienestar.
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {HELPER_POKEMON.map((h) => {
                  const active = save.level >= h.minLevel;
                  return (
                    <div
                      key={h.id}
                      className={`p-3 rounded-xl border-2 flex items-center gap-3 ${
                        active
                          ? 'bg-[#1c2f66] border-[#ffd026]'
                          : 'bg-[#10183a] border-[#283978] opacity-70'
                      }`}
                    >
                      <div className="w-14 h-14 rounded-xl bg-[#0e1636] border border-[#3b54a3] flex items-center justify-center shrink-0">
                        <PokemonThumb dex={h.dex} isShiny={false} size={46} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <div className="font-display text-sm text-white truncate">
                            {h.name} · <span className="text-[#ffd026]">{h.role}</span>
                          </div>
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-extrabold shrink-0 ${
                              active ? 'bg-emerald-500 text-[#052e16]' : 'bg-[#1e2c5c] text-[#ffd026]'
                            }`}
                          >
                            {active ? 'ACTIVO' : `Nv.${h.minLevel}`}
                          </span>
                        </div>
                        <p className="text-[11px] text-[#c7d8fa] mt-1 leading-snug">{h.perkSummary}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 5: ALMACÉN DE MATERIALES */}
          {tab === 'almacen' && (
            <div className="space-y-3">
              <div className="text-xs text-[#cde0ff] p-2.5 rounded-xl bg-[#1e2f68] border border-[#3852a3]">
                Aquí se guardan los materiales producidos por tus Pokémon (Leche Mu-Mu, Esencia Venenosa, Chispas, Miel...) y tus cosechas de la Huerta. Úsalos en las Máquinas del Taller o vende excedentes.
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {MATERIALS.map((mat) => {
                  const qty = save.materialInventory[mat.id] || 0;
                  return (
                    <div
                      key={mat.id}
                      className="p-2.5 rounded-xl bg-[#20326c] border-2 border-[#3852a3] flex items-center justify-between gap-2"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div
                          className="w-9 h-9 rounded-xl border-2 border-white/60 flex items-center justify-center shrink-0 font-display text-xs text-[#0f172a]"
                          style={{ background: mat.color }}
                        >
                          {mat.source === 'crop' ? '🌾' : '✦'}
                        </div>
                        <div className="min-w-0">
                          <div className="font-display text-xs text-white truncate">{mat.name}</div>
                          <div className="text-[10px] text-[#b4c8f2] truncate">
                            {mat.source === 'crop' ? 'Cultivo' : 'Recurso Pokémon'} · Valor {mat.sellPrice}m
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className="px-2 py-0.5 rounded bg-[#0e1736] border border-[#3852a3] font-mono text-xs font-bold text-[#ffd026]">
                          ×{qty}
                        </span>
                        {qty > 0 && (
                          <button
                            onClick={() => onSellMaterial(mat.id, 1)}
                            className="px-2 py-1 rounded-lg bg-[#d99d1a] hover:bg-[#eab308] text-[#111b40] font-bold text-[10px]"
                          >
                            Vender
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
