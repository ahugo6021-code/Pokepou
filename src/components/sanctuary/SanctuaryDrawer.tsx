import React, { useState } from 'react';
import {
  Bell,
  CloudLightning,
  CloudRain,
  Compass,
  Droplets,
  Flame,
  Sparkles,
  Sun,
  X,
} from 'lucide-react';
import { getPortraitUrl, POKEDEX_MAP, TIER_LABELS } from '../../game/pokedex';
import { FoodPixelIcon } from '../../sanctuary/FoodPixelIcon';
import { COOKABLE_FOODS, FOOD_MAP, FOODS, GROWABLE_FOODS } from '../../sanctuary/foods';
import {
  HABITAT_LIST,
  HABITATS_META,
  MOOD_META,
  PERSONALITIES,
  WEATHER_META,
} from '../../sanctuary/speciesMeta';
import { getMaxSanctuaryCapacity } from '../../sanctuary/state';
import type {
  HabitatId,
  SanctuarySaveData,
  WeatherKind,
  WildVisitor,
} from '../../sanctuary/types';

export type DrawerTab = 'creatures' | 'habitats' | 'garden' | 'pantry' | 'visitors' | 'journal';

interface SanctuaryDrawerProps {
  tab: DrawerTab;
  save: SanctuarySaveData;
  visitors: WildVisitor[];
  selectedPlotIdx: number | null;
  onClose: () => void;
  onFocusCreature: (uid: string) => void;
  onFocusVisitor: (uid: string) => void;
  onFocusHabitat: (id: HabitatId) => void;
  onUpgradeHabitat: (id: HabitatId) => void;
  onBuyAmenity: (key: 'weatherBeacon' | 'autoFeeder' | 'harmonyBell', cost: number) => void;
  onChangeWeather: (w: WeatherKind) => void;
  onRingBell: () => void;
  onPlantPlot: (plotIdx: number, cropId: string) => void;
  onWaterPlot: (plotIdx: number) => void;
  onHarvestPlot: (plotIdx: number) => void;
  onBuyFood: (foodId: string) => void;
  onSellFood: (foodId: string) => void;
  onCookFood: (foodId: string) => void;
  onSetLure: (foodId: string | null) => void;
  onClaimGoal: (goalId: string) => void;
}

const TITLES: Record<DrawerTab, string> = {
  creatures: 'Residentes del santuario',
  habitats: 'Hábitats y mejoras',
  garden: 'Huerta de bayas y cultivos',
  pantry: 'Despensa, cocina y mercado',
  visitors: 'Visitantes silvestres',
  journal: 'Metas y registro de especies',
};

export const SanctuaryDrawer: React.FC<SanctuaryDrawerProps> = ({
  tab,
  save,
  visitors,
  selectedPlotIdx,
  onClose,
  onFocusCreature,
  onFocusVisitor,
  onFocusHabitat,
  onUpgradeHabitat,
  onBuyAmenity,
  onChangeWeather,
  onRingBell,
  onPlantPlot,
  onWaterPlot,
  onHarvestPlot,
  onBuyFood,
  onSellFood,
  onCookFood,
  onSetLure,
  onClaimGoal,
}) => {
  const [pantryView, setPantryView] = useState<'inventory' | 'market' | 'kitchen'>('inventory');
  const [activePlot, setActivePlot] = useState<number>(selectedPlotIdx ?? 0);
  const maxCap = getMaxSanctuaryCapacity(save.habitats);

  const weatherButtons: Array<{ id: WeatherKind; label: string; icon: React.ReactNode }> = [
    { id: 'soleado', label: 'Soleado', icon: <Sun className="w-3.5 h-3.5" /> },
    { id: 'lluvia', label: 'Lluvia', icon: <CloudRain className="w-3.5 h-3.5" /> },
    { id: 'estelar', label: 'Estelar', icon: <Sparkles className="w-3.5 h-3.5" /> },
    { id: 'tormenta', label: 'Tormenta', icon: <CloudLightning className="w-3.5 h-3.5" /> },
  ];

  return (
    <section
      aria-label={TITLES[tab]}
      className="fixed z-30 left-3 bottom-20 sm:top-16 sm:bottom-20 w-[calc(100vw-24px)] sm:w-[420px] max-h-[72dvh] sm:max-h-none flex flex-col bg-[#141d19]/96 border border-stone-200/15 rounded-2xl shadow-2xl overflow-hidden text-stone-100"
    >
      {/* Header */}
      <div className="px-4 py-3.5 border-b border-stone-200/10 flex items-center justify-between gap-4">
        <div>
          <h2 className="font-sanctuary text-base font-semibold text-stone-50">{TITLES[tab]}</h2>
          {tab === 'creatures' && (
            <p className="text-xs text-stone-400 font-num tabular-nums">
              {save.creatures.length} / {maxCap} residentes alojados
            </p>
          )}
          {tab === 'garden' && (
            <p className="text-xs text-stone-400">
              Clima actual: {WEATHER_META[save.weather].label}
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={onClose}
          className="p-1.5 rounded-lg text-stone-400 hover:text-white hover:bg-white/10"
          aria-label="Cerrar panel"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3.5">
        {/* TAB 1: CREATURES */}
        {tab === 'creatures' && (
          <div className="space-y-2">
            {save.creatures.map((pet) => {
              const sp = POKEDEX_MAP.get(pet.dex);
              const hab = HABITATS_META[pet.assignedHabitat];
              const mood = MOOD_META[pet.mood];
              const pers = PERSONALITIES[pet.personality];
              const ideal = pet.assignedHabitat === pet.preferredHabitat;
              return (
                <button
                  key={pet.uid}
                  type="button"
                  onClick={() => onFocusCreature(pet.uid)}
                  className="w-full flex items-center gap-3 p-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-left transition-colors"
                >
                  <img
                    src={
                      sp
                        ? getPortraitUrl(sp.pad, pet.isShiny)
                        : `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${pet.dex}.png`
                    }
                    alt={pet.nickname}
                    referrerPolicy="no-referrer"
                    onError={(e) => {
                      (e.currentTarget as HTMLImageElement).src = `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${pet.dex}.png`;
                    }}
                    className="w-11 h-11 rounded-lg bg-black/30 object-contain shrink-0"
                    style={{ imageRendering: 'pixelated' }}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-sm text-stone-100 truncate">
                        {pet.isShiny ? '★ ' : ''}
                        {pet.nickname}
                      </span>
                      <span className={`text-xs font-medium shrink-0 ${mood.toneClass}`}>
                        {mood.label}
                      </span>
                    </div>
                    <p className="text-xs text-stone-400 truncate mt-0.5">
                      {sp?.name} · {pers.label} · {hab.name.split(' ')[0]}
                      {!ideal ? ' (Prefiere ' + HABITATS_META[pet.preferredHabitat].name.split(' ')[0] + ')' : ''}
                    </p>
                    <p className="text-[11px] font-num tabular-nums text-stone-400 mt-1">
                      Saciedad {Math.round(pet.hunger)}% · Felicidad {Math.round(pet.happiness)}% · Vínculo {Math.round(pet.bond)}%
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {/* TAB 2: HABITATS & AMENITIES */}
        {tab === 'habitats' && (
          <div className="space-y-4">
            <div className="space-y-2.5">
              {HABITAT_LIST.map((meta) => {
                const state = save.habitats[meta.id];
                const isMax = state.level >= 5;
                const cost = isMax ? 0 : meta.upgradeCosts[state.level - 1];
                const nextDesc = isMax ? 'Hábitat en su máximo esplendor.' : meta.upgradeDescriptions[state.level - 1];
                const countHere = save.creatures.filter((c) => c.assignedHabitat === meta.id).length;

                return (
                  <div
                    key={meta.id}
                    className="p-3.5 rounded-xl bg-white/5 border border-white/10 space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-semibold text-stone-100">{meta.name}</h3>
                        <p className="text-xs text-stone-400 mt-0.5 font-num tabular-nums">
                          Nivel {state.level} / 5 · {countHere} residentes · Confort +{state.comfortBonus}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onFocusHabitat(meta.id)}
                        className="px-2.5 py-1 rounded-lg bg-white/8 hover:bg-white/14 text-xs text-stone-200 flex items-center gap-1 shrink-0"
                      >
                        <Compass className="w-3.5 h-3.5" />
                        <span>Ver</span>
                      </button>
                    </div>
                    <p className="text-xs text-stone-300 leading-relaxed">{nextDesc}</p>
                    {!isMax && (
                      <button
                        type="button"
                        disabled={save.leaves < cost}
                        onClick={() => onUpgradeHabitat(meta.id)}
                        className={`w-full py-2 px-3 rounded-lg text-xs font-semibold transition-colors font-num tabular-nums ${
                          save.leaves >= cost
                            ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                            : 'bg-white/6 text-stone-500 cursor-not-allowed'
                        }`}
                      >
                        Mejorar a Nivel {state.level + 1} · {cost} Hojas
                      </button>
                    )}
                  </div>
                );
              })}
            </div>

            <hr className="border-stone-200/10" />

            <div className="space-y-2.5">
              <h3 className="text-xs font-semibold text-stone-300">Instalaciones del parque</h3>

              {/* Weather Beacon */}
              <div className="p-3 rounded-xl bg-white/5 border border-white/10 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="text-sm font-medium text-stone-100">Faro Meteorológico</div>
                    <div className="text-xs text-stone-400">
                      Cambia el clima cuando quieras para atraer especies específicas.
                    </div>
                  </div>
                  {!save.amenities.weatherBeacon && (
                    <button
                      type="button"
                      disabled={save.leaves < 220}
                      onClick={() => onBuyAmenity('weatherBeacon', 220)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold shrink-0 font-num tabular-nums ${
                        save.leaves >= 220
                          ? 'bg-amber-500 hover:bg-amber-400 text-stone-950'
                          : 'bg-white/8 text-stone-500 cursor-not-allowed'
                      }`}
                    >
                      220 Hojas
                    </button>
                  )}
                </div>
                {save.amenities.weatherBeacon && (
                  <div className="grid grid-cols-2 gap-1.5 pt-1">
                    {weatherButtons.map((wb) => (
                      <button
                        key={wb.id}
                        type="button"
                        onClick={() => onChangeWeather(wb.id)}
                        className={`flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg text-xs font-medium border transition-colors ${
                          save.weather === wb.id
                            ? 'bg-emerald-600/30 border-emerald-400 text-emerald-100'
                            : 'bg-white/6 border-white/10 text-stone-300 hover:bg-white/12'
                        }`}
                      >
                        {wb.icon}
                        <span>{wb.label}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Harmony Bell */}
              <div className="p-3 rounded-xl bg-white/5 border border-white/10 flex items-center justify-between gap-3">
                <div>
                  <div className="text-sm font-medium text-stone-100">Campana de Armonía</div>
                  <div className="text-xs text-stone-400">Llama inmediatamente a una criatura visitante.</div>
                </div>
                {save.amenities.harmonyBell ? (
                  <button
                    type="button"
                    onClick={onRingBell}
                    className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center gap-1.5 shrink-0"
                  >
                    <Bell className="w-3.5 h-3.5" />
                    <span>Tocar</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={save.leaves < 180}
                    onClick={() => onBuyAmenity('harmonyBell', 180)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold shrink-0 font-num tabular-nums ${
                      save.leaves >= 180
                        ? 'bg-amber-500 hover:bg-amber-400 text-stone-950'
                        : 'bg-white/8 text-stone-500 cursor-not-allowed'
                    }`}
                  >
                    180 Hojas
                  </button>
                )}
              </div>

              {/* Auto Feeder */}
              <div className="p-3 rounded-xl bg-white/5 border border-white/10 flex items-center justify-between gap-3">
                <div>
                  <div className="text-sm font-medium text-stone-100">Comedero Automático</div>
                  <div className="text-xs text-stone-400">
                    Reparte bayas suaves a criaturas cuando bajan de 30% de saciedad.
                  </div>
                </div>
                {save.amenities.autoFeeder ? (
                  <span className="text-xs font-medium text-emerald-300 shrink-0">Activo</span>
                ) : (
                  <button
                    type="button"
                    disabled={save.leaves < 260}
                    onClick={() => onBuyAmenity('autoFeeder', 260)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold shrink-0 font-num tabular-nums ${
                      save.leaves >= 260
                        ? 'bg-amber-500 hover:bg-amber-400 text-stone-950'
                        : 'bg-white/8 text-stone-500 cursor-not-allowed'
                    }`}
                  >
                    260 Hojas
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: GARDEN */}
        {tab === 'garden' && (
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-2">
              {save.plots.map((plot) => {
                const food = plot.cropId ? FOOD_MAP.get(plot.cropId) : null;
                const ready = plot.cropId && plot.growthProgress >= 1;
                const selected = activePlot === plot.index;
                return (
                  <button
                    key={plot.index}
                    type="button"
                    onClick={() => {
                      if (ready) {
                        onHarvestPlot(plot.index);
                      } else if (plot.cropId && !plot.watered) {
                        onWaterPlot(plot.index);
                      } else {
                        setActivePlot(plot.index);
                      }
                    }}
                    className={`p-2.5 rounded-xl border text-center flex flex-col items-center gap-1.5 transition-colors ${
                      ready
                        ? 'bg-amber-500/20 border-amber-400 text-amber-100'
                        : selected
                        ? 'bg-emerald-600/20 border-emerald-400/70 text-stone-100'
                        : 'bg-white/5 border-white/10 text-stone-300 hover:bg-white/10'
                    }`}
                  >
                    <div className="h-8 flex items-center justify-center">
                      {food ? (
                        <FoodPixelIcon foodId={food.id} size={28} />
                      ) : (
                        <span className="text-xs text-stone-500">Vacía</span>
                      )}
                    </div>
                    <div className="text-[11px] font-medium truncate w-full">
                      {food ? food.name.split(' ')[0] : `Parcela ${plot.index + 1}`}
                    </div>
                    <div className="text-[10px] font-num tabular-nums text-stone-400">
                      {ready
                        ? 'Cosechar'
                        : plot.cropId
                        ? `${Math.round(plot.growthProgress * 100)}%${plot.watered ? '' : ' · Regar'}`
                        : 'Plantar'}
                    </div>
                  </button>
                );
              })}
            </div>

            {save.plots[activePlot]?.cropId ? (
              <div className="p-3 rounded-xl bg-white/5 border border-white/10 flex items-center justify-between gap-2">
                <div className="text-xs text-stone-300">
                  Parcela {activePlot + 1}:{' '}
                  <span className="text-stone-100 font-medium">
                    {FOOD_MAP.get(save.plots[activePlot].cropId!)?.name}
                  </span>{' '}
                  · {Math.round(save.plots[activePlot].growthProgress * 100)}%
                </div>
                {save.plots[activePlot].growthProgress >= 1 ? (
                  <button
                    type="button"
                    onClick={() => onHarvestPlot(activePlot)}
                    className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-stone-950 text-xs font-semibold"
                  >
                    Cosechar
                  </button>
                ) : !save.plots[activePlot].watered ? (
                  <button
                    type="button"
                    onClick={() => onWaterPlot(activePlot)}
                    className="px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold flex items-center gap-1"
                  >
                    <Droplets className="w-3.5 h-3.5" />
                    <span>Regar</span>
                  </button>
                ) : (
                  <span className="text-xs text-emerald-300">Regada</span>
                )}
              </div>
            ) : (
              <div className="space-y-2">
                <div className="text-xs font-medium text-stone-200">
                  Sembrar en Parcela {activePlot + 1}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {GROWABLE_FOODS.map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      disabled={save.leaves < (f.seedPrice || 0)}
                      onClick={() => onPlantPlot(activePlot, f.id)}
                      className="flex items-center gap-2.5 p-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-left disabled:opacity-45 transition-colors"
                    >
                      <FoodPixelIcon foodId={f.id} size={26} />
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-medium text-stone-100 truncate">{f.name}</div>
                        <div className="text-[11px] font-num tabular-nums text-stone-400">
                          {f.seedPrice} Hojas · {f.growMinutes}h
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 4: PANTRY, MARKET & KITCHEN */}
        {tab === 'pantry' && (
          <div className="space-y-3.5">
            {/* Segmented sub-tabs */}
            <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-black/35 border border-white/10">
              {(
                [
                  ['inventory', 'Despensa'],
                  ['kitchen', 'Cocina'],
                  ['market', 'Mercado'],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setPantryView(key)}
                  className={`py-1.5 px-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                    pantryView === key
                      ? 'bg-emerald-600 text-white'
                      : 'text-stone-400 hover:text-stone-100'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {/* Active Lure indicator */}
            <div className="flex items-center justify-between text-xs py-1 border-b border-stone-200/10">
              <span className="text-stone-400">Señuelo activo en la reserva</span>
              {save.activeLureFoodId ? (
                <div className="flex items-center gap-2">
                  <span className="text-amber-200 font-medium">
                    {FOOD_MAP.get(save.activeLureFoodId)?.name}
                  </span>
                  <button
                    type="button"
                    onClick={() => onSetLure(null)}
                    className="text-stone-400 hover:text-white"
                  >
                    Quitar
                  </button>
                </div>
              ) : (
                <span className="text-stone-500">Ninguno</span>
              )}
            </div>

            {pantryView === 'inventory' && (
              <div className="space-y-2">
                {FOODS.filter((f) => (save.inventory[f.id] || 0) > 0).length === 0 ? (
                  <p className="text-xs text-stone-400 py-4 text-center">
                    Tu despensa está vacía. Cosecha bayas en la Huerta o compra en el Mercado.
                  </p>
                ) : (
                  FOODS.filter((f) => (save.inventory[f.id] || 0) > 0).map((f) => (
                    <div
                      key={f.id}
                      className="flex items-center gap-3 p-2.5 rounded-xl bg-white/5 border border-white/10"
                    >
                      <FoodPixelIcon foodId={f.id} size={28} />
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-semibold text-stone-100 truncate">
                          {f.name}{' '}
                          <span className="font-num tabular-nums text-emerald-300">
                            ×{save.inventory[f.id]}
                          </span>
                        </div>
                        <div className="text-[11px] font-num tabular-nums text-stone-400">
                          Saciedad +{f.hungerRestore} · Felicidad +{f.happinessBoost}
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => onSetLure(f.id)}
                          className="px-2 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 text-[11px] font-medium"
                          title="Colocar como señuelo para atraer especies afines"
                        >
                          Señuelo
                        </button>
                        <button
                          type="button"
                          onClick={() => onSellFood(f.id)}
                          className="px-2 py-1 rounded-lg bg-white/8 hover:bg-white/15 text-stone-200 text-[11px] font-num tabular-nums"
                        >
                          +{f.sellPrice}
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}

            {pantryView === 'kitchen' && (
              <div className="space-y-2">
                <p className="text-xs text-stone-400">
                  Combina tus cosechas en la fogata para preparar platos gourmet que encantan a especies raras.
                </p>
                {COOKABLE_FOODS.map((f) => {
                  const canCook = (f.recipe || []).every(
                    (ing) => (save.inventory[ing.foodId] || 0) >= ing.qty
                  );
                  return (
                    <div
                      key={f.id}
                      className="flex items-center gap-3 p-2.5 rounded-xl bg-white/5 border border-white/10"
                    >
                      <FoodPixelIcon foodId={f.id} size={28} />
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-semibold text-stone-100 truncate">{f.name}</div>
                        <div className="text-[11px] text-stone-400 truncate">
                          {(f.recipe || [])
                            .map(
                              (ing) =>
                                `${ing.qty} ${FOOD_MAP.get(ing.foodId)?.name.split(' ')[0]} (${
                                  save.inventory[ing.foodId] || 0
                                })`
                            )
                            .join(' + ')}
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={!canCook}
                        onClick={() => onCookFood(f.id)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 shrink-0 ${
                          canCook
                            ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                            : 'bg-white/6 text-stone-500 cursor-not-allowed'
                        }`}
                      >
                        <Flame className="w-3.5 h-3.5" />
                        <span>Cocinar</span>
                      </button>
                    </div>
                  );
                })}
              </div>
            )}

            {pantryView === 'market' && (
              <div className="space-y-2">
                {FOODS.map((f) => (
                  <div
                    key={f.id}
                    className="flex items-center gap-3 p-2.5 rounded-xl bg-white/5 border border-white/10"
                  >
                    <FoodPixelIcon foodId={f.id} size={26} />
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-semibold text-stone-100 truncate">
                        {f.name}
                        {(save.inventory[f.id] || 0) > 0 && (
                          <span className="ml-1.5 font-num tabular-nums text-stone-400">
                            (tienes {save.inventory[f.id]})
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-stone-400 truncate">{f.description}</div>
                    </div>
                    <button
                      type="button"
                      disabled={save.leaves < f.buyPrice}
                      onClick={() => onBuyFood(f.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold font-num tabular-nums shrink-0 ${
                        save.leaves >= f.buyPrice
                          ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                          : 'bg-white/6 text-stone-500 cursor-not-allowed'
                      }`}
                    >
                      {f.buyPrice} Hojas
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 5: VISITORS */}
        {tab === 'visitors' && (
          <div className="space-y-3">
            <p className="text-xs text-stone-400 leading-relaxed">
              Las criaturas silvestres llegan según el clima ({WEATHER_META[save.weather].label}), la hora del día y el nivel de tus hábitats. Toca un visitante para ofrecerle comida e invitarlo a quedarse.
            </p>
            {visitors.length === 0 ? (
              <div className="py-6 text-center space-y-2">
                <p className="text-sm text-stone-300">No hay visitantes explorando en este momento.</p>
                <p className="text-xs text-stone-500">
                  Coloca un señuelo en la Despensa o construye la Campana de Armonía en Hábitats.
                </p>
              </div>
            ) : (
              visitors.map((v) => {
                const sp = POKEDEX_MAP.get(v.dex);
                const tier = sp ? TIER_LABELS[sp.tier] : TIER_LABELS.common;
                return (
                  <button
                    key={v.uid}
                    type="button"
                    onClick={() => onFocusVisitor(v.uid)}
                    className="w-full flex items-center gap-3 p-3 rounded-xl bg-amber-500/10 hover:bg-amber-500/18 border border-amber-300/25 text-left transition-colors"
                  >
                    <img
                      src={
                        sp
                          ? getPortraitUrl(sp.pad, v.isShiny)
                          : `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${v.dex}.png`
                      }
                      alt={sp?.name || 'Visitante'}
                      referrerPolicy="no-referrer"
                      onError={(e) => {
                        (e.currentTarget as HTMLImageElement).src = `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${v.dex}.png`;
                      }}
                      className="w-12 h-12 rounded-lg bg-black/30 object-contain shrink-0"
                      style={{ imageRendering: 'pixelated' }}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-sm text-amber-100 truncate">
                          {v.isShiny ? '★ ' : ''}
                          {sp?.name || 'Criatura'}
                        </span>
                        <span className={`text-xs ${tier.textClass}`}>{tier.label}</span>
                      </div>
                      <p className="text-xs text-stone-400 truncate mt-0.5">{v.spawnReason}</p>
                      <p className="text-[11px] font-num tabular-nums text-amber-200 mt-1">
                        Confianza {Math.round(v.trust)} / {v.requiredTrust}
                      </p>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        )}

        {/* TAB 6: JOURNAL & GOALS */}
        {tab === 'journal' && (
          <div className="space-y-4">
            <div className="space-y-2">
              <h3 className="text-xs font-semibold text-stone-300">Metas del guardián</h3>
              {save.goals.map((g) => {
                const done = g.progress >= g.target;
                return (
                  <div
                    key={g.id}
                    className="p-3 rounded-xl bg-white/5 border border-white/10 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-xs font-semibold text-stone-100">{g.title}</div>
                        <div className="text-xs text-stone-400 mt-0.5">{g.description}</div>
                      </div>
                      <span className="text-xs font-num tabular-nums text-amber-300 shrink-0">
                        +{g.rewardLeaves} Hojas
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex-1 h-1.5 rounded-full bg-white/10 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-emerald-500"
                          style={{ width: `${Math.min(100, (g.progress / g.target) * 100)}%` }}
                        />
                      </div>
                      {g.claimed ? (
                        <span className="text-[11px] text-emerald-300 font-medium">Completada</span>
                      ) : done ? (
                        <button
                          type="button"
                          onClick={() => onClaimGoal(g.id)}
                          className="px-2.5 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-stone-950 text-xs font-semibold"
                        >
                          Cobrar
                        </button>
                      ) : (
                        <span className="text-[11px] font-num tabular-nums text-stone-400">
                          {g.progress}/{g.target}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            <hr className="border-stone-200/10" />

            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <h3 className="font-semibold text-stone-300">Especies registradas</h3>
                <span className="font-num tabular-nums text-stone-400">
                  {save.discoveredDexes.length} / 1025
                </span>
              </div>
              <div className="grid grid-cols-5 gap-1.5">
                {save.discoveredDexes.map((dex) => {
                  const sp = POKEDEX_MAP.get(dex);
                  return (
                    <div
                      key={dex}
                      title={sp?.name || `#${dex}`}
                      className="p-1.5 rounded-lg bg-white/5 border border-white/10 flex flex-col items-center gap-0.5"
                    >
                      <img
                        src={
                          sp
                            ? getPortraitUrl(sp.pad, false)
                            : `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${dex}.png`
                        }
                        alt={sp?.name || `#${dex}`}
                        referrerPolicy="no-referrer"
                        onError={(e) => {
                          (e.currentTarget as HTMLImageElement).src = `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${dex}.png`;
                        }}
                        className="w-9 h-9 object-contain"
                        style={{ imageRendering: 'pixelated' }}
                      />
                      <span className="text-[10px] text-stone-400 truncate w-full text-center">
                        {sp?.name || `#${dex}`}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
