import React, { useState } from 'react';
import {
  BookOpen,
  Camera,
  CheckCircle2,
  Clock,
  Coins,
  Compass,
  Crown,
  Dices,
  Flame,
  Gift,
  Heart,
  Lock,
  RefreshCw,
  ScrollText,
  Shirt,
  Sparkles,
  Sprout,
  Store,
  Truck,
  Users,
  X,
} from 'lucide-react';
import {
  ANCESTRAL_TREE_TIERS,
  HELPER_POKEMON,
  LURE_MAP,
  LURES,
  MARKET_TRADES,
} from '../../farm/buildings';
import { BALL_MAP, MEDICINE_MAP, PROP_MAP } from '../../farm/catalog';
import { CLOTHING_ITEMS, describeMaterialSources } from '../../farm/clothing';
import { getClothingDataUrl } from '../../farm/clothingArt';
import {
  ACCESSORY_MAP,
  CRAFT_RECIPES,
  CROP_MAP,
  CROP_PLOT_UNLOCK_COSTS,
  CROP_PLOT_UNLOCK_LEVELS,
  CROPS,
  describeRequirementSource,
  MACHINE_BY_BUILDING_PROP,
  MATERIAL_MAP,
  MATERIALS,
  RECIPE_MAP,
} from '../../farm/crafting';
import { friendshipPairKey } from '../../farm/enclosures';
import {
  formatDurationHMS,
  type BuildingTrigger,
  type FarmEngine,
  type MysteryVendingResult,
} from '../../farm/engine';
import {
  getBallDataUrl,
  getCropDataUrl,
  getMedicineDataUrl,
  getPropDataUrl,
} from '../../farm/pixelArt';
import type { BallId, FarmSaveData, MedicineId, OrderRequirement } from '../../farm/types';
import { getFamilyEvolutionLine } from '../../game/evolutions';
import { POKEDEX_MAP } from '../../game/pokedex';
import { FoodPixelIcon, MaterialPixelIcon } from '../../sanctuary/FoodPixelIcon';
import { formatGameClock, WEATHER_META } from '../../sanctuary/speciesMeta';
import { PokemonThumb } from './PokemonThumb';

interface BuildingActionModalProps {
  trigger: BuildingTrigger;
  save: FarmSaveData;
  engine: FarmEngine;
  wildCaptureCooldownMs: number;
  onOpenClothingShop?: () => void;
  onOpenAlbum?: () => void;
  onClose: () => void;
}

const renderRecipeOutputIcon = (
  rec: (typeof CRAFT_RECIPES)[number] | undefined,
  size = 34
): React.ReactNode => {
  if (!rec) return <Sparkles className="w-5 h-5 text-[#ffd026]" />;
  if (rec.outputKind === 'food') {
    return <FoodPixelIcon foodId={rec.outputId} size={size} />;
  }
  if (rec.outputKind === 'material') {
    return <MaterialPixelIcon materialId={rec.outputId} size={size} />;
  }
  if (rec.outputKind === 'ball') {
    return (
      <img
        src={getBallDataUrl(rec.outputId as BallId)}
        alt={rec.name}
        style={{ width: size, height: size }}
        className="object-contain [image-rendering:pixelated]"
      />
    );
  }
  if (rec.outputKind === 'medicine') {
    return (
      <img
        src={getMedicineDataUrl(rec.outputId as MedicineId)}
        alt={rec.name}
        style={{ width: size, height: size }}
        className="object-contain [image-rendering:pixelated]"
      />
    );
  }
  if (rec.outputKind === 'prop') {
    return (
      <img
        src={getPropDataUrl(rec.outputId)}
        alt={rec.name}
        style={{ width: size, height: size }}
        className="object-contain [image-rendering:pixelated]"
      />
    );
  }
  const acc = ACCESSORY_MAP.get(rec.outputId);
  return (
    <span
      className="rounded-full border-2 border-white shadow inline-block"
      style={{
        width: Math.max(20, size - 8),
        height: Math.max(20, size - 8),
        background: acc?.badgeColor || '#f472b6',
      }}
    />
  );
};

const RequirementChips: React.FC<{
  reqs: OrderRequirement[];
  engine: FarmEngine;
}> = ({ reqs, engine }) => {
  const missing = reqs.filter((req) => engine.getRequirementStock(req) < req.qty);
  return (
    <div className="space-y-1.5">
      <div className="flex flex-wrap gap-1.5">
        {reqs.map((req, idx) => {
          const have = engine.getRequirementStock(req);
          const ok = have >= req.qty;
          return (
            <span
              key={`${req.kind}_${req.itemId}_${idx}`}
              className={`px-2 py-0.5 rounded-lg border text-[11px] font-bold ${
                ok
                  ? 'bg-emerald-950/70 border-emerald-400 text-emerald-200'
                  : 'bg-rose-950/70 border-rose-400 text-rose-200'
              }`}
            >
              {req.label}: {have}/{req.qty}
            </span>
          );
        })}
      </div>
      {missing.length > 0 && (
        <div className="space-y-0.5 text-[10px] text-[#a6c2f5] leading-snug">
          {missing.map((req, idx) => (
            <div key={`src_${req.kind}_${req.itemId}_${idx}`}>
              💡 <strong className="text-[#ffd026]">{req.label}:</strong> {describeRequirementSource(req)}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export const BuildingActionModal: React.FC<BuildingActionModalProps> = ({
  trigger,
  save,
  engine,
  wildCaptureCooldownMs,
  onOpenClothingShop,
  onOpenAlbum,
  onClose,
}) => {
  const [selectedSeedId, setSelectedSeedId] = useState<string>('trigo');
  const [vendingResult, setVendingResult] = useState<MysteryVendingResult | null>(null);
  const [socialPicked, setSocialPicked] = useState<string[]>([]);
  const [hotelA, setHotelA] = useState<string | null>(null);
  const [hotelB, setHotelB] = useState<string | null>(null);
  const [hotelBabyName, setHotelBabyName] = useState<string>('');
  const nowMs = Date.now();
  const buffs = engine.getBuffs();

  // Resolve header metadata
  let headerTitle = 'Edificio del Santuario';
  let headerSubtitle = '';
  let headerGrad = 'from-[#357ae8] to-[#1e54ba]';
  let iconNode: React.ReactNode = <Sparkles className="w-5 h-5 text-[#ffd026]" />;

  if (trigger.kind === 'huerta') {
    headerTitle = 'Huerta del Santuario';
    headerSubtitle = 'Planta bayas, hierbas y cereales · Desliza el dedo sobre parcelas maduras para barrer';
    headerGrad = 'from-[#2e963d] to-[#1a6e28]';
    iconNode = <Sprout className="w-5 h-5 text-[#fef08a]" />;
  } else if (trigger.kind === 'legendary') {
    headerTitle = `Evento Semanal: ${save.weeklyLegendary.name}`;
    headerSubtitle = save.weeklyLegendary.title;
    headerGrad = 'from-[#d97706] via-[#f59e0b] to-[#b45309]';
    iconNode = <Crown className="w-5 h-5 text-white" />;
  } else if (trigger.kind === 'visitor') {
    const v = save.visitors.find((item) => item.uid === trigger.targetId);
    headerTitle = v
      ? v.kind === 'stray_pokemon'
        ? `Pokémon Curioso: ${v.name}`
        : v.kind === 'visiting_pokemon'
        ? `Pokémon de Visita: ${v.name}`
        : `Visitante: ${v.name}`
      : 'Visitante de la Plaza';
    headerSubtitle =
      v?.kind === 'stray_pokemon'
        ? 'Dale su antojo para que se quede a vivir en tu santuario'
        : v?.kind === 'visiting_pokemon'
        ? 'Está de paso por tu granja: dale su antojo y te dejará monedas y regalo (no se queda)'
        : 'Cumple su encargo para ganar monedas, EXP y materiales raros';
    headerGrad =
      v?.kind === 'stray_pokemon'
        ? 'from-[#ec4899] to-[#be185d]'
        : v?.kind === 'visiting_pokemon'
        ? 'from-[#10b981] to-[#047857]'
        : 'from-[#0284c7] to-[#1d4ed8]';
    iconNode = <Gift className="w-5 h-5 text-[#ffd026]" />;
  } else {
    const pDef = PROP_MAP.get(trigger.targetId);
    const mDef = MACHINE_BY_BUILDING_PROP.get(trigger.targetId);
    headerTitle = mDef?.name || pDef?.name || 'Edificio';
    headerSubtitle = mDef?.subtitle || pDef?.description || '';
    if (mDef) headerGrad = mDef.gradient;
    else if (trigger.targetId === 'ancestral_tree') headerGrad = 'from-[#d97706] to-[#92400e]';
    else if (trigger.targetId === 'hot_spring') headerGrad = 'from-[#0ea5e9] to-[#0369a1]';
    else if (trigger.targetId === 'play_park') headerGrad = 'from-[#22c55e] to-[#15803d]';
    else if (trigger.targetId === 'infirmary_spa') headerGrad = 'from-[#f43f5e] to-[#be123c]';
    else if (trigger.targetId === 'bait_stall') headerGrad = 'from-[#a855f7] to-[#7e22ce]';
    else if (trigger.targetId === 'delivery_truck') headerGrad = 'from-[#ea580c] to-[#9a3412]';
    else if (trigger.targetId === 'order_board') headerGrad = 'from-[#b45309] to-[#78350f]';
    else if (trigger.targetId === 'clothing_boutique') headerGrad = 'from-[#ec4899] to-[#be185d]';
    else if (trigger.targetId === 'mystery_vending') headerGrad = 'from-[#9333ea] via-[#ec4899] to-[#7e22ce]';
    else if (trigger.targetId === 'social_nursery') headerGrad = 'from-[#f43f5e] to-[#e11d48]';
    else if (trigger.targetId === 'pokemon_hotel') headerGrad = 'from-[#d97706] via-[#f59e0b] to-[#b45309]';
    iconNode = (
      <img
        src={getPropDataUrl(trigger.targetId)}
        alt={headerTitle}
        className="w-8 h-8 object-contain [image-rendering:pixelated]"
      />
    );
  }

  const renderBody = () => {
    // 1. HUERTA QUICK PANEL
    if (trigger.kind === 'huerta') {
      const readyCount = save.cropPlots.filter((p) => p.unlocked && p.ready).length;
      return (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl bg-[#1e2f68] border-2 border-[#3954a6]">
            <div className="text-xs text-[#dce8ff]">
              Velocidad cultivos:{' '}
              <strong className="text-[#52e06b]">×{buffs.cropSpeed.toFixed(2)}</strong> · Toca o barre en el mapa para cosechar al instante.
            </div>
            {readyCount > 0 && (
              <button
                onClick={() => engine.harvestAllCrops()}
                className="arcade-btn-gold px-3.5 py-1.5 rounded-xl text-xs font-extrabold cursor-pointer"
              >
                Cosechar todo ({readyCount})
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {CROPS.map((crop) => {
              const locked = save.level < crop.minLevel;
              const active = selectedSeedId === crop.id;
              return (
                <button
                  key={crop.id}
                  disabled={locked}
                  onClick={() => setSelectedSeedId(crop.id)}
                  className={`p-2 rounded-xl border-2 text-left flex items-center gap-2 transition-all ${
                    locked
                      ? 'bg-[#111a38] border-[#25366b] opacity-55 cursor-not-allowed'
                      : active
                      ? 'bg-[#2a4594] border-[#ffd026] cursor-pointer'
                      : 'bg-[#1c2d63] hover:bg-[#24397d] border-[#3852a3] cursor-pointer'
                  }`}
                >
                  <img
                    src={getCropDataUrl(crop.id)}
                    alt={crop.name}
                    className="w-8 h-8 [image-rendering:pixelated] shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="font-display text-[11px] text-white truncate">{crop.name}</div>
                    <div className="text-[10px] font-mono text-[#ffd026]">
                      {locked ? `Nv.${crop.minLevel}` : `${crop.seedPrice}m · ${formatDurationHMS(crop.growSec)}`}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-4 gap-2">
            {save.cropPlots.map((plot) => {
              const minLvl = CROP_PLOT_UNLOCK_LEVELS[plot.index] ?? 1;
              const cost = CROP_PLOT_UNLOCK_COSTS[plot.index] ?? 250;
              const crop = plot.cropId ? CROP_MAP.get(plot.cropId) : null;
              const rem = Math.max(0, plot.durationSec - plot.elapsedSec);
              const pct = plot.durationSec > 0 ? Math.min(100, (plot.elapsedSec / plot.durationSec) * 100) : 0;

              if (!plot.unlocked) {
                const lvlLocked = save.level < minLvl;
                return (
                  <button
                    key={plot.index}
                    onClick={() => engine.unlockCropPlot(plot.index)}
                    className={`p-2 rounded-xl border-2 border-dashed flex flex-col items-center justify-center gap-1 min-h-[82px] cursor-pointer ${
                      lvlLocked
                        ? 'bg-[#0e1633] border-[#334680] opacity-70'
                        : 'bg-[#162350] hover:bg-[#1e316e] border-[#ffd026]'
                    }`}
                  >
                    <Lock className="w-3.5 h-3.5 text-[#ffd026]" />
                    <div className="text-[10px] font-bold text-white">Parcela #{plot.index + 1}</div>
                    <div className="text-[9px] font-mono text-[#ffd026]">
                      {lvlLocked ? `Nv.${minLvl}` : `${cost}m`}
                    </div>
                  </button>
                );
              }

              if (!plot.cropId) {
                return (
                  <button
                    key={plot.index}
                    onClick={() => engine.plantCrop(plot.index, selectedSeedId)}
                    className="p-2 rounded-xl bg-[#4d331d] hover:bg-[#614125] border-2 border-[#8c5d32] flex flex-col items-center justify-center gap-1 min-h-[82px] cursor-pointer"
                  >
                    <Sprout className="w-4 h-4 text-emerald-300" />
                    <div className="font-display text-[11px] text-amber-100">Plantar</div>
                  </button>
                );
              }

              return (
                <button
                  key={plot.index}
                  onClick={() => plot.ready && engine.harvestCrop(plot.index)}
                  className={`p-2 rounded-xl border-2 flex flex-col items-center justify-between min-h-[82px] cursor-pointer ${
                    plot.ready
                      ? 'bg-emerald-900/75 border-[#ffd026]'
                      : 'bg-[#2a3b20] border-[#4d6e3a]'
                  }`}
                >
                  <img
                    src={getCropDataUrl(plot.cropId)}
                    alt={crop?.name || 'Cultivo'}
                    className="w-7 h-7 [image-rendering:pixelated]"
                  />
                  <div className="text-[10px] font-bold text-white truncate max-w-full">{crop?.name}</div>
                  {plot.ready ? (
                    <span className="px-1.5 py-0.5 rounded bg-[#ffd026] text-[#111b40] font-extrabold text-[9px]">
                      COSECHAR
                    </span>
                  ) : (
                    <div className="w-full space-y-0.5">
                      <div className="h-1 rounded-full bg-black/40 overflow-hidden">
                        <div className="h-full bg-emerald-400" style={{ width: `${pct}%` }} />
                      </div>
                      <div className="text-[9px] font-mono text-emerald-200">{formatDurationHMS(rem)}</div>
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      );
    }

    // 2. VISITOR (TRAINER OR STRAY REFUGE POKÉMON)
    if (trigger.kind === 'visitor') {
      const visitor = save.visitors.find((v) => v.uid === trigger.targetId);
      if (!visitor) {
        return (
          <div className="p-6 text-center text-xs text-[#b8cef5]">
            Este visitante ya ha completado su visita. ¡Pronto llegarán nuevos viajeros al Refugio!
          </div>
        );
      }
      const canFulfill = engine.hasRequirements([visitor.requirement]);
      const sp = POKEDEX_MAP.get(visitor.dex);
      return (
        <div className="space-y-3">
          <div className="rounded-2xl bg-[#111b40] border-2 border-[#3852a3] p-4 flex flex-col sm:flex-row items-center gap-4">
            <div className="w-24 h-24 rounded-2xl bg-[#1d2e68] border-2 border-[#ffd026] flex items-center justify-center shrink-0">
              <PokemonThumb dex={visitor.dex} isShiny={visitor.isShiny} size={82} />
            </div>
            <div className="flex-1 space-y-2 text-center sm:text-left">
              <div className="inline-block rounded-xl bg-white text-[#0f172a] border-2 border-[#0f172a] px-3 py-1.5 text-xs font-extrabold shadow">
                “{visitor.speech}”
              </div>
              <div className="text-xs text-[#cde0ff]">
                {visitor.kind === 'stray_pokemon' ? (
                  <>
                    <strong>{sp?.name || visitor.name}</strong> {visitor.isShiny ? '★ SHINY ' : ''}
                    quiere unirse a tu reserva si le entregas su pedido.
                  </>
                ) : visitor.kind === 'visiting_pokemon' ? (
                  <>
                    <strong>{sp?.name || visitor.name}</strong> solo viene de visita (no se queda), pero te
                    dejará <strong className="text-[#ffd026]">{visitor.rewardCoins} monedas</strong>,{' '}
                    <strong className="text-[#52e06b]">+{visitor.rewardXp} EXP</strong> y un regalo.
                  </>
                ) : (
                  <>
                    El entrenador <strong>{visitor.name}</strong> te pagará{' '}
                    <strong className="text-[#ffd026]">{visitor.rewardCoins} monedas</strong> y{' '}
                    <strong className="text-[#52e06b]">+{visitor.rewardXp} EXP</strong>.
                  </>
                )}
              </div>
              <RequirementChips reqs={[visitor.requirement]} engine={engine} />
            </div>
          </div>

          <button
            disabled={!canFulfill}
            onClick={() => {
              engine.fulfillVisitor(visitor.uid);
              onClose();
            }}
            className={`w-full py-3 rounded-xl font-arcade text-base font-bold cursor-pointer ${
              canFulfill
                ? 'arcade-btn-gold'
                : 'bg-[#1a2652] border-2 border-[#2f4382] text-slate-400 cursor-not-allowed'
            }`}
          >
            {visitor.kind === 'stray_pokemon'
              ? canFulfill
                ? `¡Dar regalo y acoger a ${visitor.name}!`
                : 'Te falta el artículo pedido'
              : canFulfill
              ? `Entregar encargo (+${visitor.rewardCoins}m / +${visitor.rewardXp} EXP)`
              : 'Te falta el artículo pedido'}
          </button>
        </div>
      );
    }

    // 3. WEEKLY LEGENDARY EVENT
    if (trigger.kind === 'legendary') {
      const leg = save.weeklyLegendary;
      const hasItems = engine.hasRequirements(leg.requirements);
      const hasCoins = save.coins >= leg.coinCost;
      const canClaim = !leg.claimed && hasItems && hasCoins;
      return (
        <div className="space-y-3">
          <div className="rounded-2xl bg-gradient-to-b from-[#2b2056] to-[#131a40] border-2 border-[#ffd026] p-4 flex flex-col sm:flex-row items-center gap-4">
            <div className="w-28 h-28 rounded-2xl bg-[#0e1538] border-2 border-[#ffd026] flex items-center justify-center shrink-0 shadow-[0_0_24px_rgba(255,208,38,0.35)]">
              <PokemonThumb dex={leg.dex} isShiny={false} size={96} />
            </div>
            <div className="flex-1 space-y-2 text-center sm:text-left">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-[#ffd026] text-[#111b40] text-[11px] font-extrabold">
                <Crown className="w-3.5 h-3.5" />
                <span>EVENTO LEGENDARIO SEMANAL</span>
              </div>
              <h3 className="font-arcade text-xl text-white">
                {leg.name} · <span className="text-[#ffd026]">{leg.title}</span>
              </h3>
              <p className="text-xs text-[#d6e4ff]">
                Una criatura legendaria ha aparecido junto al Árbol Ancestral. Completa esta ofrenda especial antes de que cambie la semana para acogerla para siempre.
              </p>
            </div>
          </div>

          <div className="rounded-xl bg-[#111b40] border-2 border-[#344d96] p-3.5 space-y-2.5">
            <div className="flex items-center justify-between text-xs font-bold">
              <span className="text-[#ffd026]">Ofrenda requerida:</span>
              <span className={hasCoins ? 'text-[#52e06b]' : 'text-rose-300'}>
                Monedas: {save.coins} / {leg.coinCost}
              </span>
            </div>
            <RequirementChips reqs={leg.requirements} engine={engine} />
          </div>

          {leg.claimed ? (
            <div className="p-3 rounded-xl bg-emerald-950/70 border-2 border-emerald-400 text-center text-xs font-bold text-emerald-200 flex items-center justify-center gap-2">
              <CheckCircle2 className="w-4 h-4" />
              <span>¡Ya has acogido a {leg.name} esta semana! Un nuevo legendario llegará la próxima semana.</span>
            </div>
          ) : (
            <button
              disabled={!canClaim}
              onClick={() => {
                engine.claimWeeklyLegendary();
                onClose();
              }}
              className={`w-full py-3 rounded-xl font-arcade text-base font-bold cursor-pointer ${
                canClaim
                  ? 'arcade-btn-gold'
                  : 'bg-[#1a2652] border-2 border-[#2f4382] text-slate-400 cursor-not-allowed'
              }`}
            >
              {canClaim
                ? `¡Acoger a ${leg.name} en mi Santuario!`
                : 'Reúne todos los objetos y monedas para acogerlo'}
            </button>
          )}
        </div>
      );
    }

    // 4. ANY OF THE 7 CRAFTING BUILDINGS (Bakery, Cafe, Dairy, Pastry, Accessories, Apothecary, Ballsmith)
    const mDef = MACHINE_BY_BUILDING_PROP.get(trigger.targetId);
    if (mDef) {
      const st = save.machines[mDef.id];
      const recipes = CRAFT_RECIPES.filter((r) => r.machineId === mDef.id);
      return (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-[#1e2f68] border-2 border-[#3954a6] text-xs">
            <span className="text-[#dce8ff]">
              Velocidad taller: <strong className="text-[#52e06b]">×{buffs.craftSpeed.toFixed(2)}</strong> · Cola activa:{' '}
              <strong className="text-[#ffd026]">{st?.jobs.length || 0}/3</strong>
            </span>
            <span className="text-[11px] text-[#9dd6ff]">
              Manda Pokémon a expediciones (1m / 10m) para conseguir ingredientes frescos.
            </span>
          </div>

          {st && st.jobs.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {st.jobs.map((job) => {
                const rec = RECIPE_MAP.get(job.recipeId);
                const rem = Math.max(0, job.durationSec - job.elapsedSec);
                const pct = Math.min(100, (job.elapsedSec / Math.max(1, job.durationSec)) * 100);
                return (
                  <div
                    key={job.uid}
                    className={`p-3 rounded-xl border-2 flex items-center justify-between gap-2.5 ${
                      job.ready ? 'bg-emerald-950/75 border-[#ffd026]' : 'bg-[#111c42] border-[#324a94]'
                    }`}
                  >
                    <div className="w-10 h-10 rounded-lg bg-[#0b1330] border border-[#2d438c] flex items-center justify-center shrink-0">
                      {renderRecipeOutputIcon(rec, 30)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-bold text-white truncate">{rec?.name || job.recipeId}</div>
                      {job.ready ? (
                        <div className="text-[10px] font-bold text-[#ffd026]">¡Listo!</div>
                      ) : (
                        <div className="mt-1 space-y-0.5">
                          <div className="h-1.5 rounded-full bg-black/40 overflow-hidden">
                            <div className="h-full bg-amber-400" style={{ width: `${pct}%` }} />
                          </div>
                          <div className="text-[10px] font-mono text-[#a6bdf0]">{formatDurationHMS(rem)}</div>
                        </div>
                      )}
                    </div>
                    {job.ready && (
                      <button
                        onClick={() => engine.collectMachineJob(mDef.id, job.uid)}
                        className="arcade-btn-gold px-2.5 py-1.5 rounded-lg text-[11px] font-extrabold cursor-pointer shrink-0"
                      >
                        Recoger
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {recipes.map((rec) => {
              const canCraft =
                Boolean(st?.built) &&
                st.jobs.length < 3 &&
                rec.ingredients.every((ing) => (save.materialInventory[ing.materialId] || 0) >= ing.qty);
              return (
                <div
                  key={rec.id}
                  className="p-4 rounded-2xl bg-[#111c42] border-2 border-[#344d96] flex flex-col justify-between gap-3"
                >
                  <div className="space-y-2">
                    <div className="flex items-start gap-3">
                      <div className="w-12 h-12 rounded-xl bg-[#0b1330] border-2 border-[#2f458c] flex items-center justify-center shrink-0">
                        {renderRecipeOutputIcon(rec, 36)}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <div className="font-display text-sm text-white truncate">
                            {rec.name} (×{rec.outputQty})
                          </div>
                          <span className="text-[10px] font-mono text-[#9dd6ff] shrink-0">
                            {formatDurationHMS(rec.durationSec / buffs.craftSpeed)}
                          </span>
                        </div>
                        <p className="text-[11px] text-[#b4c8f2] mt-0.5 leading-snug">{rec.description}</p>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {rec.ingredients.map((ing) => {
                        const mat = MATERIAL_MAP.get(ing.materialId);
                        const have = save.materialInventory[ing.materialId] || 0;
                        return (
                          <span
                            key={ing.materialId}
                            className={`px-2 py-1 rounded-lg text-[10px] font-bold border inline-flex items-center gap-1.5 ${
                              have >= ing.qty
                                ? 'bg-emerald-950/60 border-emerald-500/70 text-emerald-200'
                                : 'bg-rose-950/60 border-rose-500/70 text-rose-200'
                            }`}
                          >
                            <MaterialPixelIcon materialId={ing.materialId} size={15} />
                            <span>
                              {mat?.name}: {have}/{ing.qty}
                            </span>
                          </span>
                        );
                      })}
                    </div>
                    {rec.ingredients.some((ing) => (save.materialInventory[ing.materialId] || 0) < ing.qty) && (
                      <div className="space-y-0.5 text-[10px] text-[#9ebef2] leading-snug">
                        {rec.ingredients
                          .filter((ing) => (save.materialInventory[ing.materialId] || 0) < ing.qty)
                          .map((ing) => (
                            <div key={`hint_${ing.materialId}`}>
                              💡 <strong className="text-[#ffd026]">{MATERIAL_MAP.get(ing.materialId)?.name}:</strong>{' '}
                              {describeMaterialSources(ing.materialId)}
                            </div>
                          ))}
                      </div>
                    )}
                  </div>
                  <button
                    disabled={!canCraft}
                    onClick={() => engine.startMachineRecipe(mDef.id, rec.id)}
                    className={`w-full py-2.5 rounded-xl font-display text-xs cursor-pointer ${
                      canCraft
                        ? 'arcade-btn-green'
                        : 'bg-[#1a2652] border-2 border-[#2e407a] text-slate-400 cursor-not-allowed'
                    }`}
                  >
                    Fabricar (+{rec.xpReward} EXP)
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      );
    }

    // 4B. BOUTIQUE DE ROPA POKÉMON (Nivel 15)
    if (trigger.targetId === 'clothing_boutique') {
      return (
        <div className="space-y-4">
          <div className="rounded-2xl bg-gradient-to-b from-[#3b154d] to-[#171c45] border-2 border-[#f472b6] p-5 flex flex-col sm:flex-row items-center gap-4">
            <img
              src={getPropDataUrl('clothing_boutique')}
              alt="Boutique de Ropa"
              className="w-20 h-20 object-contain [image-rendering:pixelated] shrink-0"
            />
            <div className="space-y-1.5 text-center sm:text-left">
              <div className="font-arcade text-lg text-[#ffd026] flex items-center justify-center sm:justify-start gap-2">
                <Shirt className="w-5 h-5" />
                <span>Boutique de Moda Pokémon</span>
              </div>
              <p className="text-xs text-[#e9d5ff] leading-relaxed">
                Compra sombreros, camisetas, chaquetas, botas y accesorios pixel-art. Cada Pokémon tiene estilos que adora y otros que detesta: ¡pruébalos en su ficha!
              </p>
            </div>
          </div>

          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
            {CLOTHING_ITEMS.slice(0, 6).map((item) => (
              <div
                key={item.id}
                className="rounded-xl bg-[#111c42] border-2 border-[#344d96] p-2.5 flex flex-col items-center gap-1.5"
              >
                <img
                  src={getClothingDataUrl(item.id)}
                  alt={item.name}
                  className="w-10 h-10 object-contain [image-rendering:pixelated]"
                />
                <span className="text-[10px] font-bold text-[#dbe8ff] truncate max-w-full">
                  {item.name}
                </span>
              </div>
            ))}
          </div>

          {onOpenClothingShop && (
            <button
              onClick={onOpenClothingShop}
              className="arcade-btn-gold w-full py-3 rounded-xl font-arcade text-base font-bold flex items-center justify-center gap-2 cursor-pointer"
            >
              <Shirt className="w-5 h-5" />
              <span>Abrir Tienda de Ropa Pokémon (24 prendas)</span>
            </button>
          )}
        </div>
      );
    }

    // 4C. MÁQUINA EXPENDEDORA MISTERIOSA (Gachapon sorpresa!)
    if (trigger.targetId === 'mystery_vending') {
      const berryIds = ['fresa_campo', 'blueberries', 'baya_estrella', 'bayas_secas'];
      const berryTotal = berryIds.reduce((s, id) => s + (save.materialInventory[id] || 0), 0);
      const scrapTotal = save.materialInventory['chatarra_antigua'] || 0;
      const handleSpin = (payment: 'coins' | 'berries' | 'scrap') => {
        const res = engine.spinMysteryVending(payment);
        if (res) setVendingResult(res);
      };
      return (
        <div className="space-y-4">
          <div className="rounded-2xl bg-gradient-to-br from-[#3b0764] via-[#4c1d95] to-[#1e1b4b] border-2 border-[#f472b6] p-4 flex flex-col sm:flex-row items-center gap-4">
            <img
              src={getPropDataUrl('mystery_vending')}
              alt="Expendedora Misteriosa"
              className="w-20 h-20 object-contain [image-rendering:pixelated] shrink-0"
            />
            <div className="space-y-1 text-center sm:text-left">
              <div className="font-arcade text-lg text-[#fde047] flex items-center justify-center sm:justify-start gap-1.5">
                <Dices className="w-5 h-5" />
                <span>Gachapon Misterioso · {save.vendingSpinsCount} tiradas</span>
              </div>
              <p className="text-xs text-[#f3e8ff] leading-relaxed">
                Introduce monedas, bayas frescas o chatarra antigua: la máquina escupirá ingredientes del Molino, caramelos, ropa sorpresa, ¡tesoros como Ultra/Master Balls o algún cacharro chistoso!
              </p>
            </div>
          </div>

          {vendingResult && (
            <div
              className={`rounded-2xl p-4 border-2 flex items-center gap-3.5 ${
                vendingResult.rarity === 'tesoro'
                  ? 'bg-amber-950/80 border-[#ffd026]'
                  : vendingResult.rarity === 'raro'
                  ? 'bg-purple-950/80 border-[#e879f9]'
                  : vendingResult.rarity === 'gracioso'
                  ? 'bg-pink-950/75 border-pink-400'
                  : 'bg-emerald-950/75 border-emerald-400'
              }`}
            >
              <div className="w-12 h-12 rounded-xl bg-black/35 border border-white/25 flex items-center justify-center shrink-0">
                {vendingResult.iconKind === 'ball' && vendingResult.iconId ? (
                  <img
                    src={getBallDataUrl(vendingResult.iconId as BallId)}
                    alt={vendingResult.title}
                    className="w-9 h-9 [image-rendering:pixelated]"
                  />
                ) : vendingResult.iconKind === 'medicine' && vendingResult.iconId ? (
                  <img
                    src={getMedicineDataUrl(vendingResult.iconId as MedicineId)}
                    alt={vendingResult.title}
                    className="w-9 h-9 [image-rendering:pixelated]"
                  />
                ) : vendingResult.iconKind === 'material' && vendingResult.iconId ? (
                  <MaterialPixelIcon materialId={vendingResult.iconId} size={34} />
                ) : vendingResult.iconKind === 'clothing' && vendingResult.iconId ? (
                  <img
                    src={getClothingDataUrl(vendingResult.iconId)}
                    alt={vendingResult.title}
                    className="w-9 h-9 [image-rendering:pixelated]"
                  />
                ) : (
                  <Sparkles className="w-7 h-7 text-[#ffd026]" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <span className="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded bg-black/40 text-[#ffd026]">
                  {vendingResult.rarity === 'tesoro'
                    ? '★ TESORO'
                    : vendingResult.rarity === 'raro'
                    ? '✦ RARO'
                    : vendingResult.rarity === 'gracioso'
                    ? '😆 SORPRESA GRACIOSA'
                    : '✓ BUEN HALLAZGO'}
                </span>
                <div className="font-display text-base text-white mt-1">{vendingResult.title}</div>
                <div className="text-xs text-[#e2e8f0]">{vendingResult.subtitle}</div>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <button
              disabled={save.coins < 280}
              onClick={() => handleSpin('coins')}
              className={`p-3 rounded-xl border-2 flex flex-col items-center gap-1 cursor-pointer ${
                save.coins >= 280
                  ? 'arcade-btn-gold'
                  : 'bg-[#1a2652] border-[#2e407a] text-slate-400 cursor-not-allowed'
              }`}
            >
              <Coins className="w-5 h-5" />
              <span className="font-display text-xs">Meter 280 Monedas</span>
              <span className="text-[10px] opacity-85">Tienes: {save.coins}</span>
            </button>

            <button
              disabled={berryTotal < 3}
              onClick={() => handleSpin('berries')}
              className={`p-3 rounded-xl border-2 flex flex-col items-center gap-1 cursor-pointer ${
                berryTotal >= 3
                  ? 'arcade-btn-green'
                  : 'bg-[#1a2652] border-[#2e407a] text-slate-400 cursor-not-allowed'
              }`}
            >
              <Sparkles className="w-5 h-5" />
              <span className="font-display text-xs">Meter 3 Bayas</span>
              <span className="text-[10px] opacity-85">Tienes: {berryTotal} bayas</span>
            </button>

            <button
              disabled={scrapTotal < 2}
              onClick={() => handleSpin('scrap')}
              className={`p-3 rounded-xl border-2 flex flex-col items-center gap-1 cursor-pointer ${
                scrapTotal >= 2
                  ? 'bg-gradient-to-b from-[#a855f7] to-[#7e22ce] border-[#f0abfc] text-white'
                  : 'bg-[#1a2652] border-[#2e407a] text-slate-400 cursor-not-allowed'
              }`}
            >
              <Dices className="w-5 h-5" />
              <span className="font-display text-xs">Meter 2 Chatarra</span>
              <span className="text-[10px] opacity-85">Tienes: {scrapTotal}</span>
            </button>
          </div>
        </div>
      );
    }

    // 4D. GUARDERÍA SOCIAL (Amistad entre especies y fin de rivalidades)
    if (trigger.targetId === 'social_nursery') {
      const sn = save.socialNursery;
      const remSec = sn ? Math.max(0, Math.ceil((sn.endsAtMs - nowMs) / 1000)) : 0;
      const idleHealthy = save.pokemon.filter((p) => !engine.isPetBusy(p.uid) && p.health === 'sano');
      const togglePick = (uid: string) => {
        setSocialPicked((prev) =>
          prev.includes(uid)
            ? prev.filter((x) => x !== uid)
            : prev.length < 4
            ? [...prev, uid]
            : prev
        );
      };

      return (
        <div className="space-y-4">
          <div className="p-3 rounded-xl bg-[#1e2f68] border-2 border-[#3954a6] text-xs text-[#dce8ff]">
            Envía de <strong>2 a 4 Pokémon</strong> durante <strong>3 minutos reales</strong> (120 monedas) para que jueguen juntos. Cuando su amistad alcance <strong>35+</strong>, ¡dejarán de pelearse aunque sean tipos rivales y ganarán bono de convivencia!
          </div>

          {sn ? (
            <div className="p-4 rounded-2xl bg-[#111c42] border-2 border-[#f472b6] space-y-3 text-center">
              <div className="font-arcade text-base text-[#ffd026] flex items-center justify-center gap-2">
                <Users className="w-5 h-5" />
                <span>{remSec === 0 ? '¡Sesión de juegos completada!' : 'Jugando juntos en la Guardería Social'}</span>
              </div>
              <div className="flex items-center justify-center gap-3 flex-wrap">
                {sn.petUids.map((uid) => {
                  const pet = save.pokemon.find((p) => p.uid === uid);
                  if (!pet) return null;
                  return (
                    <div key={uid} className="p-2 rounded-xl bg-[#1b2c63] border border-[#4c6bc2] flex flex-col items-center">
                      <PokemonThumb dex={pet.dex} isShiny={pet.isShiny} size={46} />
                      <span className="text-[10px] font-bold text-white mt-0.5">{pet.nickname}</span>
                    </div>
                  );
                })}
              </div>
              {remSec > 0 ? (
                <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#0c1433] border border-[#3a559e] font-mono text-sm text-[#ffd026]">
                  <Clock className="w-4 h-4" /> {formatDurationHMS(remSec)}
                </div>
              ) : (
                <button
                  onClick={() => engine.finishSocialNursery()}
                  className="arcade-btn-gold w-full py-3 rounded-xl font-arcade text-base font-bold cursor-pointer"
                >
                  ¡Recoger Pokémon y subir amistad!
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              <div className="text-xs font-bold text-[#ffd026]">
                Selecciona 2 a 4 Pokémon sanos ({socialPicked.length}/4):
              </div>
              {idleHealthy.length < 2 ? (
                <div className="p-5 rounded-xl bg-[#111c42] border border-[#2f458c] text-center text-xs text-[#9eb5e6]">
                  Necesitas al menos 2 Pokémon sanos y libres en tu granja para iniciar una sesión social.
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {idleHealthy.map((p) => {
                    const picked = socialPicked.includes(p.uid);
                    return (
                      <button
                        key={p.uid}
                        onClick={() => togglePick(p.uid)}
                        className={`p-2 rounded-xl border-2 flex items-center gap-2 text-left cursor-pointer ${
                          picked
                            ? 'bg-[#2a428f] border-[#ffd026]'
                            : 'bg-[#111c42] border-[#324a94] hover:border-[#5b7de0]'
                        }`}
                      >
                        <PokemonThumb dex={p.dex} isShiny={p.isShiny} size={38} />
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-bold text-white truncate">{p.nickname}</div>
                          <div className="text-[10px] text-[#9eb5e6]">Estrés {Math.round(p.stress)}%</div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}

              <button
                disabled={socialPicked.length < 2 || save.coins < 120}
                onClick={() => {
                  engine.startSocialNursery(socialPicked);
                  setSocialPicked([]);
                }}
                className={`w-full py-3 rounded-xl font-arcade text-base font-bold cursor-pointer ${
                  socialPicked.length >= 2 && save.coins >= 120
                    ? 'arcade-btn-gold'
                    : 'bg-[#1a2652] border-2 border-[#2e407a] text-slate-400 cursor-not-allowed'
                }`}
              >
                Iniciar Sesión Social (120 monedas · 3 min)
              </button>
            </div>
          )}

          {/* Existing friendships */}
          {Object.keys(save.petFriendships).length > 0 && (
            <div className="p-3 rounded-xl bg-[#111c42] border border-[#2f458c] space-y-1.5">
              <div className="text-[11px] font-bold text-pink-300">Amistades forjadas en el Santuario:</div>
              <div className="flex flex-wrap gap-1.5">
                {Object.entries(save.petFriendships).map(([k, score]) => {
                  const [u1, u2] = k.split('__');
                  const p1 = save.pokemon.find((x) => x.uid === u1);
                  const p2 = save.pokemon.find((x) => x.uid === u2);
                  if (!p1 || !p2) return null;
                  return (
                    <span
                      key={k}
                      className="px-2 py-1 rounded-lg bg-[#1b2c63] border border-pink-400/50 text-[10px] text-white font-bold"
                    >
                      {p1.nickname} ♥ {p2.nickname}: <strong className="text-[#ffd026]">{score}/100</strong>
                    </span>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      );
    }

    // 4E. HOTEL POKÉMON (Cría garantizada entre dos Pokémon de la misma familia!)
    if (trigger.targetId === 'pokemon_hotel') {
      const hb = save.hotelBreeding;
      const remSec = hb ? Math.max(0, Math.ceil((hb.endsAtMs - nowMs) / 1000)) : 0;
      const idleHealthy = save.pokemon.filter((p) => !engine.isPetBusy(p.uid) && p.health === 'sano');
      const selectedA = hotelA ? idleHealthy.find((p) => p.uid === hotelA) || null : null;
      const familyA = selectedA ? getFamilyEvolutionLine(selectedA.dex).stage1 || selectedA.dex : null;

      const compatibleB = selectedA
        ? idleHealthy.filter((p) => {
            if (p.uid === selectedA.uid) return false;
            const famB = getFamilyEvolutionLine(p.dex).stage1 || p.dex;
            return famB === familyA;
          })
        : [];

      const babySpeciesName = hb
        ? POKEDEX_MAP.get(hb.speciesDex)?.name || 'Cría'
        : familyA
        ? POKEDEX_MAP.get(familyA)?.name || 'Cría'
        : null;

      return (
        <div className="space-y-4">
          <div className="p-3 rounded-xl bg-gradient-to-r from-[#451a03]/80 to-[#1e2f68] border-2 border-[#f59e0b] text-xs text-[#fef3c7]">
            Aloja una pareja de <strong>la misma especie o familia evolutiva</strong> (por ejemplo Pikachu + Pikachu, o Charmander + Charizard) durante <strong>10 minutos reales</strong> (450 monedas). ¡Criarán un bebé garantizado de su especie base con <strong>×3 suerte Shiny</strong>!
          </div>

          {hb ? (
            <div className="p-4 rounded-2xl bg-[#111c42] border-2 border-[#ffd026] space-y-3 text-center">
              <div className="font-arcade text-base text-[#ffd026]">
                {remSec === 0
                  ? `¡Ha nacido un ${babySpeciesName} en el Hotel!`
                  : `Suite Romántica ocupada · Cría esperada: ${babySpeciesName}`}
              </div>
              <div className="flex items-center justify-center gap-4">
                {[hb.parentAUid, hb.parentBUid].map((uid) => {
                  const p = save.pokemon.find((x) => x.uid === uid);
                  if (!p) return null;
                  return (
                    <div key={uid} className="p-2 rounded-xl bg-[#1c2d63] border border-[#4967bf] flex flex-col items-center">
                      <PokemonThumb dex={p.dex} isShiny={p.isShiny} size={50} />
                      <span className="text-[11px] font-bold text-white">{p.nickname}</span>
                    </div>
                  );
                })}
              </div>

              {remSec > 0 ? (
                <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#0c1433] border border-[#3a559e] font-mono text-sm text-[#ffd026]">
                  <Clock className="w-4 h-4" /> {formatDurationHMS(remSec)}
                </div>
              ) : (
                <div className="space-y-2.5 max-w-sm mx-auto">
                  <input
                    type="text"
                    value={hotelBabyName}
                    onChange={(e) => setHotelBabyName(e.target.value)}
                    placeholder={`Nombre para tu nuevo ${babySpeciesName}...`}
                    maxLength={18}
                    className="w-full px-3 py-2 rounded-xl bg-[#0b1330] border-2 border-[#3b57a8] text-xs text-white placeholder-[#7d97d1]"
                  />
                  <button
                    onClick={() => {
                      engine.claimHotelBaby(hotelBabyName);
                      setHotelBabyName('');
                    }}
                    className="arcade-btn-gold w-full py-3 rounded-xl font-arcade text-base font-bold cursor-pointer"
                  >
                    ¡Recibir a mi nuevo {babySpeciesName}! ♥
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              <div>
                <div className="text-xs font-bold text-[#ffd026] mb-1.5">1. Elige el primer Pokémon:</div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {idleHealthy.map((p) => {
                    const active = hotelA === p.uid;
                    const fam = getFamilyEvolutionLine(p.dex).stage1 || p.dex;
                    const hasMate = idleHealthy.some(
                      (o) => o.uid !== p.uid && (getFamilyEvolutionLine(o.dex).stage1 || o.dex) === fam
                    );
                    return (
                      <button
                        key={p.uid}
                        onClick={() => {
                          setHotelA(p.uid);
                          setHotelB(null);
                        }}
                        className={`p-2 rounded-xl border-2 flex items-center gap-2 text-left cursor-pointer ${
                          active
                            ? 'bg-[#2a428f] border-[#ffd026]'
                            : hasMate
                            ? 'bg-[#111c42] border-emerald-500/60 hover:border-[#ffd026]'
                            : 'bg-[#111c42] border-[#2c3f7a] opacity-70'
                        }`}
                      >
                        <PokemonThumb dex={p.dex} isShiny={p.isShiny} size={36} />
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-bold text-white truncate">{p.nickname}</div>
                          <div className={`text-[10px] font-bold ${hasMate ? 'text-emerald-300' : 'text-slate-400'}`}>
                            {hasMate ? '✓ Tiene pareja' : 'Sin pareja aún'}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {selectedA && (
                <div>
                  <div className="text-xs font-bold text-[#ffd026] mb-1.5">
                    2. Elige pareja de la familia {babySpeciesName}:
                  </div>
                  {compatibleB.length === 0 ? (
                    <div className="p-3 rounded-xl bg-rose-950/50 border border-rose-400/50 text-xs text-rose-200">
                      No tienes otro Pokémon de la familia de {selectedA.nickname}. ¡Atrapa o incuba otro de su misma línea evolutiva!
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {compatibleB.map((p) => {
                        const active = hotelB === p.uid;
                        const friendScore = save.petFriendships[friendshipPairKey(selectedA.uid, p.uid)] || 0;
                        return (
                          <button
                            key={p.uid}
                            onClick={() => setHotelB(p.uid)}
                            className={`p-2 rounded-xl border-2 flex items-center gap-2 text-left cursor-pointer ${
                              active
                                ? 'bg-[#2a428f] border-[#ffd026]'
                                : 'bg-[#111c42] border-emerald-500/60 hover:border-[#ffd026]'
                            }`}
                          >
                            <PokemonThumb dex={p.dex} isShiny={p.isShiny} size={36} />
                            <div className="min-w-0 flex-1">
                              <div className="text-xs font-bold text-white truncate">{p.nickname}</div>
                              <div className="text-[10px] text-pink-200">Amistad {friendScore}</div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              <button
                disabled={!hotelA || !hotelB || save.coins < 450}
                onClick={() => {
                  if (hotelA && hotelB) {
                    engine.startHotelBreeding(hotelA, hotelB);
                    setHotelA(null);
                    setHotelB(null);
                  }
                }}
                className={`w-full py-3 rounded-xl font-arcade text-base font-bold cursor-pointer ${
                  hotelA && hotelB && save.coins >= 450
                    ? 'arcade-btn-gold'
                    : 'bg-[#1a2652] border-2 border-[#2e407a] text-slate-400 cursor-not-allowed'
                }`}
              >
                Reservar Suite de Cría (450 monedas · 10 min)
              </button>
            </div>
          )}
        </div>
      );
    }

    // 5. GROUP WELLNESS BUILDINGS (Hot Spring, Play Park, Infirmary Spa)
    if (
      trigger.targetId === 'hot_spring' ||
      trigger.targetId === 'play_park' ||
      trigger.targetId === 'infirmary_spa'
    ) {
      const readyAt = save.facilityCooldowns[trigger.targetId] || 0;
      const remSec = Math.max(0, Math.ceil((readyAt - nowMs) / 1000));
      const cfg =
        trigger.targetId === 'hot_spring'
          ? {
              effect: 'Limpia a todos tus Pokémon (+36 Higiene), baja el estrés (-32), recarga energía (+26) y da +24 EXP.',
              btn: 'Iniciar Baño Termal en Grupo',
              action: () => engine.useHotSpring(),
            }
          : trigger.targetId === 'play_park'
          ? {
              effect: 'Sesión de columpios y pelotas: +26 Felicidad, +10 Vínculo y -18 Estrés para todos tus Pokémon + 28 EXP.',
              btn: 'Abrir Sesión de Juegos en Grupo',
              action: () => engine.usePlayPark(),
            }
          : {
              effect: 'Reposo con camitas e infusiones: sana resfriados/fatiga/estrés, +38 Energía y +34 Vitalidad para todos + 30 EXP.',
              btn: 'Atender a Todos en la Enfermería',
              action: () => engine.useInfirmarySpa(),
            };

      return (
        <div className="space-y-3">
          <div className="rounded-2xl bg-[#111c42] border-2 border-[#3852a3] p-4 flex items-center gap-4">
            <img
              src={getPropDataUrl(trigger.targetId)}
              alt={headerTitle}
              className="w-16 h-16 object-contain [image-rendering:pixelated] shrink-0"
            />
            <div className="space-y-1">
              <div className="font-arcade text-base text-[#ffd026]">Cuidado Colectivo del Santuario</div>
              <p className="text-xs text-[#d6e4ff] leading-relaxed">{cfg.effect}</p>
              <div className="text-[11px] text-[#9dd6ff]">
                Afecta a tus <strong>{save.pokemon.length}</strong> Pokémon al instante.
              </div>
            </div>
          </div>

          <button
            disabled={remSec > 0 || save.pokemon.length === 0}
            onClick={cfg.action}
            className={`w-full py-3 rounded-xl font-arcade text-base font-bold flex items-center justify-center gap-2 cursor-pointer ${
              remSec === 0 && save.pokemon.length > 0
                ? 'arcade-btn-gold'
                : 'bg-[#1a2652] border-2 border-[#2f4382] text-slate-300 cursor-not-allowed'
            }`}
          >
            {remSec > 0 ? (
              <>
                <Clock className="w-4 h-4" />
                <span>Disponible en {formatDurationHMS(remSec)}</span>
              </>
            ) : (
              <>
                <Heart className="w-4 h-4" />
                <span>{cfg.btn}</span>
              </>
            )}
          </button>
        </div>
      );
    }

    // 6. TORRE DE OBSERVACIÓN / MIRADOR
    if (trigger.targetId === 'watch_tower') {
      const lureDef = save.activeLure ? LURE_MAP.get(save.activeLure.lureId) : null;
      const lureRem = save.activeLure ? Math.max(0, Math.ceil((save.activeLure.expiresAtMs - nowMs) / 1000)) : 0;
      return (
        <div className="space-y-3 text-xs">
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            <div className="p-3 rounded-xl bg-[#111c42] border-2 border-[#344d96]">
              <div className="text-[#9dd6ff] font-bold">Clima y Hora</div>
              <div className="font-arcade text-base text-white mt-0.5">
                {WEATHER_META[save.weather]?.label || save.weather}
              </div>
              <div className="text-[11px] text-[#ffd026] font-mono">
                Día {save.day} · {formatGameClock(save.gameHours)}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-[#111c42] border-2 border-[#344d96]">
              <div className="text-[#9dd6ff] font-bold">Zona Salvaje (24h)</div>
              <div className="font-arcade text-base text-white mt-0.5">
                {wildCaptureCooldownMs > 0 ? 'En descanso' : '¡Captura lista!'}
              </div>
              <div className="text-[11px] text-[#52e06b] font-mono">
                {wildCaptureCooldownMs > 0
                  ? formatDurationHMS(wildCaptureCooldownMs / 1000)
                  : '1 captura disponible'}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-[#111c42] border-2 border-[#344d96] col-span-2 sm:col-span-1">
              <div className="text-[#9dd6ff] font-bold">Suerte Shiny Total</div>
              <div className="font-arcade text-base text-[#ffd026] mt-0.5">
                ×{buffs.shinyMult.toFixed(1)}
              </div>
              <div className="text-[11px] text-[#c7d8fa]">
                {lureDef && lureRem > 0 ? `Cebo: ${lureDef.name}` : 'Sin cebo activo'}
              </div>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-[#111c42] border-2 border-[#344d96] space-y-2">
            <div className="font-arcade text-sm text-[#ffd026] flex items-center gap-1.5">
              <Compass className="w-4 h-4" />
              <span>Bonificaciones Activas del Santuario</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 font-mono text-[11px]">
              <div className="p-2 rounded-lg bg-[#0b1330] border border-[#2c438a]">
                Cultivos: <strong className="text-[#52e06b]">×{buffs.cropSpeed.toFixed(2)}</strong>
              </div>
              <div className="p-2 rounded-lg bg-[#0b1330] border border-[#2c438a]">
                Talleres: <strong className="text-[#38bdf8]">×{buffs.craftSpeed.toFixed(2)}</strong>
              </div>
              <div className="p-2 rounded-lg bg-[#0b1330] border border-[#2c438a]">
                EXP: <strong className="text-[#ffd026]">×{buffs.xpMult.toFixed(2)}</strong>
              </div>
              <div className="p-2 rounded-lg bg-[#0b1330] border border-[#2c438a]">
                Monedas: <strong className="text-[#fde047]">×{buffs.coinMult.toFixed(2)}</strong>
              </div>
            </div>
            <div className="text-[11px] text-[#b8cef5]">
              Ayudantes activos: <strong>{buffs.unlockedHelpers.length}/{HELPER_POKEMON.length}</strong> · Legendario semanal:{' '}
              <strong className="text-[#ffd026]">
                {save.weeklyLegendary.name} ({save.weeklyLegendary.claimed ? 'Acogido' : 'Esperando en el Árbol'})
              </strong>
            </div>
          </div>
        </div>
      );
    }

    // 7. PUESTO DE CEBOS Y AROMAS
    if (trigger.targetId === 'bait_stall') {
      const activeLure = save.activeLure ? LURE_MAP.get(save.activeLure.lureId) : null;
      const remSec = save.activeLure ? Math.max(0, Math.ceil((save.activeLure.expiresAtMs - nowMs) / 1000)) : 0;
      return (
        <div className="space-y-3">
          {activeLure && remSec > 0 && (
            <div className="p-3 rounded-xl bg-purple-950/75 border-2 border-purple-400 flex items-center justify-between gap-2 text-xs">
              <div>
                <div className="font-arcade text-sm text-[#f0abfc]">Aroma Activo: {activeLure.name}</div>
                <div className="text-[#e9d5ff]">{activeLure.attractsLabel}</div>
              </div>
              <span className="px-2.5 py-1 rounded-lg bg-[#0f172a] font-mono text-[#ffd026] font-bold shrink-0">
                {formatDurationHMS(remSec)}
              </span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {LURES.map((lure) => {
              const hasMats = lure.materials.every(
                (m) => (save.materialInventory[m.materialId] || 0) >= m.qty
              );
              const canBuy = save.coins >= lure.costCoins && hasMats;
              return (
                <div
                  key={lure.id}
                  className="p-3 rounded-xl bg-[#111c42] border-2 border-[#344d96] flex flex-col justify-between gap-2"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display text-sm text-white flex items-center gap-1.5">
                        <span
                          className="w-3 h-3 rounded-full inline-block border border-white"
                          style={{ background: lure.color }}
                        />
                        {lure.name}
                      </span>
                      <span className="text-[10px] font-mono text-[#ffd026]">{lure.durationMin}m</span>
                    </div>
                    <p className="text-[11px] text-[#b4c8f2] mt-1">{lure.attractsLabel}</p>
                    <div className="flex flex-wrap gap-1 mt-2">
                      <span
                        className={`px-1.5 py-0.5 rounded text-[10px] font-bold border ${
                          save.coins >= lure.costCoins
                            ? 'bg-emerald-950/60 border-emerald-500 text-emerald-200'
                            : 'bg-rose-950/60 border-rose-500 text-rose-200'
                        }`}
                      >
                        {lure.costCoins} monedas
                      </span>
                      {lure.materials.map((m) => {
                        const mat = MATERIAL_MAP.get(m.materialId);
                        const have = save.materialInventory[m.materialId] || 0;
                        return (
                          <span
                            key={m.materialId}
                            className={`px-1.5 py-0.5 rounded text-[10px] font-bold border ${
                              have >= m.qty
                                ? 'bg-emerald-950/60 border-emerald-500 text-emerald-200'
                                : 'bg-rose-950/60 border-rose-500 text-rose-200'
                            }`}
                          >
                            {mat?.name}: {have}/{m.qty}
                          </span>
                        );
                      })}
                    </div>
                    {lure.materials.some((m) => (save.materialInventory[m.materialId] || 0) < m.qty) && (
                      <div className="mt-1.5 space-y-0.5 text-[10px] text-[#9ebef2] leading-snug">
                        {lure.materials
                          .filter((m) => (save.materialInventory[m.materialId] || 0) < m.qty)
                          .map((m) => (
                            <div key={`lh_${m.materialId}`}>
                              💡 <strong className="text-[#ffd026]">{MATERIAL_MAP.get(m.materialId)?.name}:</strong>{' '}
                              {describeMaterialSources(m.materialId)}
                            </div>
                          ))}
                      </div>
                    )}
                  </div>
                  <button
                    disabled={!canBuy}
                    onClick={() => engine.activateLure(lure.id)}
                    className={`w-full py-2 rounded-xl font-display text-xs cursor-pointer ${
                      canBuy
                        ? 'arcade-btn-gold'
                        : 'bg-[#1a2652] border-2 border-[#2e407a] text-slate-400 cursor-not-allowed'
                    }`}
                  >
                    Activar Cebo (Shiny ×{lure.shinyBoost})
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      );
    }

    // 8. REFUGIO / CASETA DE ACOGIDA
    if (trigger.targetId === 'refuge_hut') {
      return (
        <div className="space-y-3">
          <div className="p-2.5 rounded-xl bg-[#1e2f68] border-2 border-[#3954a6] text-xs text-[#dce8ff]">
            Las criaturas curiosas y viajeros se acercan a tu plaza. Activa aromas en el <strong>Puesto de Cebos</strong> para atraer especies raras al Refugio.
          </div>

          {save.visitors.length === 0 ? (
            <div className="p-6 text-center rounded-xl bg-[#111c42] border-2 border-[#324a94] text-xs text-[#9eb5e6]">
              Ahora mismo no hay visitas en la plaza. ¡Pronto llegará un nuevo Pokémon curioso o entrenador!
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-2.5">
              {save.visitors.map((v) => {
                const ok = engine.hasRequirements([v.requirement]);
                return (
                  <div
                    key={v.uid}
                    className="p-3 rounded-xl bg-[#111c42] border-2 border-[#3852a3] flex flex-wrap items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <div className="w-14 h-14 rounded-xl bg-[#1d2d66] border border-[#ffd026] flex items-center justify-center shrink-0">
                        <PokemonThumb dex={v.dex} isShiny={v.isShiny} size={48} />
                      </div>
                      <div className="min-w-0 space-y-1">
                        <div className="font-display text-sm text-white flex items-center gap-1.5">
                          <span>{v.name}</span>
                          <span
                            className={`text-[10px] px-1.5 py-0.5 rounded font-bold ${
                              v.kind === 'stray_pokemon'
                                ? 'bg-pink-600 text-white'
                                : v.kind === 'visiting_pokemon'
                                ? 'bg-emerald-600 text-white'
                                : 'bg-sky-600 text-white'
                            }`}
                          >
                            {v.kind === 'stray_pokemon'
                              ? 'Refugio'
                              : v.kind === 'visiting_pokemon'
                              ? 'De Visita'
                              : 'Entrenador'}
                          </span>
                        </div>
                        <div className="text-[11px] text-[#c7d8fa]">“{v.speech}”</div>
                        <RequirementChips reqs={[v.requirement]} engine={engine} />
                      </div>
                    </div>
                    <button
                      disabled={!ok}
                      onClick={() => engine.fulfillVisitor(v.uid)}
                      className={`px-3.5 py-2 rounded-xl font-display text-xs cursor-pointer shrink-0 ${
                        ok
                          ? 'arcade-btn-gold'
                          : 'bg-[#1a2652] border-2 border-[#2e407a] text-slate-400 cursor-not-allowed'
                      }`}
                    >
                      {v.kind === 'stray_pokemon' ? 'Acoger' : `Entregar (+${v.rewardCoins}m)`}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      );
    }

    // 9. CABAÑA DEL FOTÓGRAFO / ÁLBUM
    if (trigger.targetId === 'photo_cabin') {
      const readyAt = save.facilityCooldowns.photo_cabin || 0;
      const remSec = Math.max(0, Math.ceil((readyAt - nowMs) / 1000));
      return (
        <div className="space-y-3">
          <div className="p-3 rounded-xl bg-[#111c42] border-2 border-[#3852a3] space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="font-arcade text-sm text-[#ffd026] flex items-center gap-1.5">
                <Camera className="w-4 h-4" />
                <span>Fotografiar a un Pokémon (+22 EXP / +25m)</span>
              </div>
              {remSec > 0 && (
                <span className="text-[11px] font-mono text-amber-300">
                  Carrete listo en {formatDurationHMS(remSec)}
                </span>
              )}
            </div>
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              {save.pokemon.map((p) => (
                <button
                  key={p.uid}
                  disabled={remSec > 0}
                  onClick={() => engine.takePhotoMoment(p.uid)}
                  className={`shrink-0 p-2 rounded-xl border-2 flex flex-col items-center gap-1 cursor-pointer ${
                    remSec > 0
                      ? 'bg-[#0b122e] border-[#25366b] opacity-55 cursor-not-allowed'
                      : 'bg-[#1a2b63] hover:border-[#ffd026] border-[#3852a3]'
                  }`}
                >
                  <PokemonThumb dex={p.dex} isShiny={p.isShiny} size={40} />
                  <span className="text-[10px] font-bold text-white max-w-[70px] truncate">
                    {p.nickname}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-[#9dd6ff]">
              <span>Álbum de Recuerdos ({save.photoAlbum.length} fotos)</span>
              <div className="flex items-center gap-2">
                <span>Especies: {save.discoveredDexes.length} · Shinies: {save.stats.shinyFoundCount}</span>
                {onOpenAlbum && (
                  <button
                    onClick={() => {
                      onClose();
                      onOpenAlbum();
                    }}
                    className="px-2.5 py-1 rounded-lg bg-[#0d9488] hover:bg-[#0f766e] border border-[#5eead4] text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <BookOpen className="w-3.5 h-3.5" /> Abrir Álbum Completo
                  </button>
                )}
              </div>
            </div>
            {save.photoAlbum.length === 0 ? (
              <div className="p-5 text-center rounded-xl bg-[#111c42] border border-[#2f458c] text-xs text-[#9eb5e6]">
                Aún no has guardado fotos. ¡Toca un Pokémon arriba para inmortalizar vuestro primer recuerdo!
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {save.photoAlbum.map((ph) => (
                  <div
                    key={ph.id}
                    className="p-2.5 rounded-xl bg-[#fdfbf7] text-[#111b40] border-2 border-[#0c1229] shadow flex flex-col items-center text-center gap-1"
                  >
                    <div className="w-full h-16 rounded-lg bg-gradient-to-b from-[#bae6fd] to-[#bbf7d0] flex items-center justify-center border border-[#94a3b8]">
                      <PokemonThumb dex={ph.dex} isShiny={ph.isShiny} size={52} />
                    </div>
                    <div className="text-[10px] font-extrabold leading-snug line-clamp-2">
                      {ph.caption}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      );
    }

    // 10. PUESTO DE INTERCAMBIO / MERCADO LOCAL
    if (trigger.targetId === 'market_stall') {
      return (
        <div className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {MARKET_TRADES.map((tr) => {
              const canTrade = tr.costMaterials.every(
                (c) => (save.materialInventory[c.materialId] || 0) >= c.qty
              );
              const rewardLabel =
                tr.rewardKind === 'coins'
                  ? `${tr.rewardQty} monedas`
                  : tr.rewardKind === 'ball'
                  ? `${tr.rewardQty}× ${BALL_MAP.get(tr.rewardId as never)?.name || tr.rewardId}`
                  : tr.rewardKind === 'medicine'
                  ? `${tr.rewardQty}× ${MEDICINE_MAP.get(tr.rewardId as never)?.name || tr.rewardId}`
                  : `${tr.rewardQty}× ${MATERIAL_MAP.get(tr.rewardId || '')?.name || tr.rewardId}`;

              return (
                <div
                  key={tr.id}
                  className="p-3 rounded-xl bg-[#111c42] border-2 border-[#344d96] flex flex-col justify-between gap-2"
                >
                  <div>
                    <div className="font-display text-sm text-white flex items-center gap-1.5">
                      <Store className="w-4 h-4 text-[#ffd026] shrink-0" />
                      <span>{tr.title}</span>
                    </div>
                    <p className="text-[11px] text-[#b4c8f2] mt-0.5">{tr.description}</p>
                    <div className="flex flex-wrap gap-1 mt-2">
                      {tr.costMaterials.map((c) => {
                        const mat = MATERIAL_MAP.get(c.materialId);
                        const have = save.materialInventory[c.materialId] || 0;
                        return (
                          <span
                            key={c.materialId}
                            className={`px-1.5 py-0.5 rounded text-[10px] font-bold border ${
                              have >= c.qty
                                ? 'bg-emerald-950/60 border-emerald-500 text-emerald-200'
                                : 'bg-rose-950/60 border-rose-500 text-rose-200'
                            }`}
                          >
                            {mat?.name}: {have}/{c.qty}
                          </span>
                        );
                      })}
                    </div>
                    {tr.costMaterials.some((c) => (save.materialInventory[c.materialId] || 0) < c.qty) && (
                      <div className="mt-1.5 space-y-0.5 text-[10px] text-[#9ebef2] leading-snug">
                        {tr.costMaterials
                          .filter((c) => (save.materialInventory[c.materialId] || 0) < c.qty)
                          .map((c) => (
                            <div key={`mh_${c.materialId}`}>
                              💡 <strong className="text-[#ffd026]">{MATERIAL_MAP.get(c.materialId)?.name}:</strong>{' '}
                              {describeMaterialSources(c.materialId)}
                            </div>
                          ))}
                      </div>
                    )}
                  </div>
                  <button
                    disabled={!canTrade}
                    onClick={() => engine.executeMarketTrade(tr.id)}
                    className={`w-full py-2 rounded-xl font-display text-xs cursor-pointer ${
                      canTrade
                        ? 'arcade-btn-gold'
                        : 'bg-[#1a2652] border-2 border-[#2e407a] text-slate-400 cursor-not-allowed'
                    }`}
                  >
                    Canjear → {rewardLabel}
                  </button>
                </div>
              );
            })}
          </div>

          <div className="p-3 rounded-xl bg-[#111c42] border border-[#2f458c] space-y-2">
            <div className="text-xs font-bold text-[#ffd026]">Venta rápida de materiales sobrantes</div>
            <div className="flex flex-wrap gap-1.5">
              {MATERIALS.filter((m) => (save.materialInventory[m.id] || 0) > 0).map((m) => {
                const qty = save.materialInventory[m.id] || 0;
                return (
                  <button
                    key={m.id}
                    onClick={() => engine.sellMaterial(m.id, 1)}
                    className="px-2.5 py-1 rounded-lg bg-[#1d2e66] hover:bg-[#273d85] border border-[#4461b8] text-[11px] font-bold text-white cursor-pointer"
                  >
                    {m.name} (×{qty}) · +{m.sellPrice}m
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      );
    }

    // 11. TABLÓN DE ENCARGOS
    if (trigger.targetId === 'order_board') {
      return (
        <div className="space-y-2.5">
          {save.orderBoard.map((ord) => {
            const ready = engine.hasRequirements(ord.requirements);
            return (
              <div
                key={ord.uid}
                className={`p-3 rounded-xl border-2 flex flex-col gap-2 ${
                  ord.isSpecial
                    ? 'bg-[#2a2258] border-[#ffd026]'
                    : 'bg-[#111c42] border-[#3852a3]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-11 h-11 rounded-xl bg-[#1c2d63] border border-[#4967bf] flex items-center justify-center shrink-0">
                      <PokemonThumb dex={ord.requesterDex} isShiny={false} size={38} />
                    </div>
                    <div className="min-w-0">
                      <div className="font-display text-sm text-white truncate flex items-center gap-1.5">
                        <ScrollText className="w-3.5 h-3.5 text-[#ffd026] shrink-0" />
                        <span>{ord.title}</span>
                      </div>
                      <div className="text-[11px] text-[#b4c8f2]">
                        {ord.requesterName} · Recompensa:{' '}
                        <strong className="text-[#ffd026]">{ord.rewardCoins}m</strong> ·{' '}
                        <strong className="text-[#52e06b]">+{ord.rewardXp} EXP</strong>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      disabled={save.coins < 100}
                      onClick={() => engine.discardOrderBoard(ord.uid)}
                      title="Cambiar encargo (100 monedas)"
                      className={`px-2 py-1.5 rounded-lg border text-[11px] font-bold flex items-center gap-1 transition-colors ${
                        save.coins >= 100
                          ? 'bg-[#1c2b5e] hover:bg-[#283c80] border-[#3e58ad] text-[#ffd026] cursor-pointer'
                          : 'bg-[#141e42] border-[#263566] text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      <RefreshCw className="w-3 h-3" />
                      <span className="font-mono">100m</span>
                    </button>
                    <button
                      disabled={!ready}
                      onClick={() => engine.fulfillOrderBoard(ord.uid)}
                      className={`px-3.5 py-2 rounded-xl font-display text-xs cursor-pointer ${
                        ready
                          ? 'arcade-btn-gold'
                          : 'bg-[#1a2652] border-2 border-[#2e407a] text-slate-400 cursor-not-allowed'
                      }`}
                    >
                      Entregar
                    </button>
                  </div>
                </div>
                <RequirementChips reqs={ord.requirements} engine={engine} />
              </div>
            );
          })}
        </div>
      );
    }

    // 12. CAMIÓN DE REPARTO (EL ENVÍO GRANDE)
    if (trigger.targetId === 'delivery_truck') {
      const truck = save.deliveryTruck;
      const allFilled = truck.crates.every((c) => c.filled);
      const remSec = Math.max(0, Math.ceil((truck.returnsAtMs - nowMs) / 1000));
      const departSec =
        truck.departsAtMs && truck.departsAtMs > nowMs
          ? Math.max(0, Math.ceil((truck.departsAtMs - nowMs) / 1000))
          : 0;
      const jackpotMat = MATERIAL_MAP.get(truck.jackpotMaterialId);

      if (truck.status === 'away') {
        return (
          <div className="p-6 rounded-2xl bg-[#111c42] border-2 border-[#3852a3] text-center space-y-2">
            <Truck className="w-10 h-10 text-[#ffd026] mx-auto" />
            <div className="font-arcade text-lg text-white">El Envío Grande está en ruta</div>
            <p className="text-xs text-[#b4c8f2]">
              Regresará con 3–4 cajas nuevas y cofre gordo de monedas en{' '}
              <strong className="text-[#ffd026] font-mono">{formatDurationHMS(remSec)}</strong>.
            </p>
            <div className="text-[11px] text-[#9dd6ff]">
              Viajes completados: <strong>{truck.tripsCompleted}</strong>
            </div>
          </div>
        );
      }

      return (
        <div className="space-y-3">
          <div className="p-3 rounded-xl bg-[#1e2f68] border-2 border-[#3954a6] text-xs text-[#dce8ff] flex flex-wrap items-center justify-between gap-2">
            <span>
              <strong>El Envío Grande ({truck.crates.length} cajas):</strong> Llénalas antes de que parta para abrir el cofre:{' '}
              <strong className="text-[#ffd026]">+{truck.jackpotCoins}m</strong>,{' '}
              <strong className="text-[#52e06b]">+{truck.jackpotXp} EXP</strong> y{' '}
              <strong>1× {jackpotMat?.name || 'Polvo Estelar'}</strong>.
            </span>
            {departSec > 0 && (
              <span className="px-2.5 py-1 rounded-lg bg-[#0c1433] border border-[#ffd026] font-mono text-[#ffd026] font-bold shrink-0">
                ⏱ Sale en {formatDurationHMS(departSec)}
              </span>
            )}
          </div>

          <div
            className={`grid grid-cols-1 gap-2.5 ${
              truck.crates.length >= 4 ? 'sm:grid-cols-2' : 'sm:grid-cols-3'
            }`}
          >
            {truck.crates.map((crate, idx) => {
              const canFill = !crate.filled && engine.hasRequirements([crate.requirement]);
              return (
                <div
                  key={crate.id}
                  className={`p-3 rounded-xl border-2 flex flex-col justify-between gap-2 ${
                    crate.filled
                      ? 'bg-emerald-950/70 border-emerald-400'
                      : 'bg-[#111c42] border-[#3852a3]'
                  }`}
                >
                  <div className="space-y-1.5">
                    <div className="font-display text-xs text-[#ffd026]">Caja #{idx + 1}</div>
                    <RequirementChips reqs={[crate.requirement]} engine={engine} />
                    <div className="text-[11px] text-[#b4c8f2]">
                      +{crate.rewardCoins}m · +{crate.rewardXp} EXP
                    </div>
                  </div>
                  {crate.filled ? (
                    <div className="text-center py-1.5 rounded-lg bg-emerald-800/70 text-emerald-100 text-xs font-bold">
                      ✓ Cargada
                    </div>
                  ) : (
                    <button
                      disabled={!canFill}
                      onClick={() => engine.fillTruckCrate(crate.id)}
                      className={`w-full py-2 rounded-xl font-display text-xs cursor-pointer ${
                        canFill
                          ? 'arcade-btn-green'
                          : 'bg-[#1a2652] border-2 border-[#2e407a] text-slate-400 cursor-not-allowed'
                      }`}
                    >
                      Cargar Caja
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          <button
            disabled={!allFilled}
            onClick={() => engine.dispatchTruck()}
            className={`w-full py-3 rounded-xl font-arcade text-base font-bold flex items-center justify-center gap-2 cursor-pointer ${
              allFilled
                ? 'arcade-btn-gold'
                : 'bg-[#1a2652] border-2 border-[#2e407a] text-slate-400 cursor-not-allowed'
            }`}
          >
            <Truck className="w-5 h-5" />
            <span>
              {allFilled
                ? `¡Enviar Camión y cobrar cofre (+${truck.jackpotCoins}m)!`
                : `Carga las ${truck.crates.length} cajas para enviar`}
            </span>
          </button>
        </div>
      );
    }

    // 13. ÁRBOL ANCESTRAL DEL SANTUARIO
    if (trigger.targetId === 'ancestral_tree') {
      const curTier = save.ancestralTreeLevel;
      const nextTier = ANCESTRAL_TREE_TIERS.find((t) => t.tier === curTier + 1) || null;
      const canUpgrade =
        Boolean(nextTier) &&
        save.coins >= (nextTier?.costCoins || 0) &&
        (nextTier?.materials.every((m) => (save.materialInventory[m.materialId] || 0) >= m.qty) ||
          false);

      return (
        <div className="space-y-3">
          <div className="p-3.5 rounded-2xl bg-gradient-to-b from-[#2b2256] to-[#121a3d] border-2 border-[#ffd026] flex items-center gap-3.5">
            <img
              src={getPropDataUrl('ancestral_tree')}
              alt="Árbol Ancestral"
              className="w-16 h-16 object-contain [image-rendering:pixelated] shrink-0"
            />
            <div>
              <div className="font-arcade text-lg text-[#ffd026]">
                Árbol Ancestral · Nivel {curTier} / 5
              </div>
              <p className="text-xs text-[#d6e4ff]">
                Monumento central de tu reserva. Cada nivel otorga bonificaciones permanentes a toda la granja.
              </p>
            </div>
          </div>

          <div className="space-y-1.5">
            {ANCESTRAL_TREE_TIERS.map((t) => {
              const unlocked = curTier >= t.tier;
              const isNext = curTier + 1 === t.tier;
              return (
                <div
                  key={t.tier}
                  className={`p-2.5 rounded-xl border-2 text-xs flex flex-col gap-1.5 ${
                    unlocked
                      ? 'bg-emerald-950/60 border-emerald-400'
                      : isNext
                      ? 'bg-[#1a2960] border-[#ffd026]'
                      : 'bg-[#0f1738] border-[#25366e] opacity-70'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display text-white">
                      Nivel {t.tier}: {t.title}
                    </span>
                    <span className="text-[10px] font-bold text-[#ffd026]">
                      {unlocked ? '✓ ACTIVO' : `${t.costCoins} monedas`}
                    </span>
                  </div>
                  <div className="text-[11px] text-[#c7d8fa]">{t.perk}</div>
                  {isNext && (
                    <div className="space-y-1.5 pt-1">
                      <div className="flex flex-wrap gap-1">
                        {t.materials.map((m) => {
                          const mat = MATERIAL_MAP.get(m.materialId);
                          const have = save.materialInventory[m.materialId] || 0;
                          return (
                            <span
                              key={m.materialId}
                              className={`px-1.5 py-0.5 rounded text-[10px] font-bold border ${
                                have >= m.qty
                                  ? 'bg-emerald-950/70 border-emerald-400 text-emerald-200'
                                  : 'bg-rose-950/70 border-rose-400 text-rose-200'
                              }`}
                            >
                              {mat?.name}: {have}/{m.qty}
                            </span>
                          );
                        })}
                      </div>
                      {t.materials.some((m) => (save.materialInventory[m.materialId] || 0) < m.qty) && (
                        <div className="space-y-0.5 text-[10px] text-[#9ebef2] leading-snug">
                          {t.materials
                            .filter((m) => (save.materialInventory[m.materialId] || 0) < m.qty)
                            .map((m) => (
                              <div key={`ah_${m.materialId}`}>
                                💡 <strong className="text-[#ffd026]">{MATERIAL_MAP.get(m.materialId)?.name}:</strong>{' '}
                                {describeMaterialSources(m.materialId)}
                              </div>
                            ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {nextTier && (
            <button
              disabled={!canUpgrade}
              onClick={() => engine.upgradeAncestralTree()}
              className={`w-full py-3 rounded-xl font-arcade text-base font-bold flex items-center justify-center gap-2 cursor-pointer ${
                canUpgrade
                  ? 'arcade-btn-gold'
                  : 'bg-[#1a2652] border-2 border-[#2f4382] text-slate-400 cursor-not-allowed'
              }`}
            >
              <Flame className="w-5 h-5" />
              <span>
                {canUpgrade
                  ? `Elevar a Nivel ${nextTier.tier} (${nextTier.costCoins}m)`
                  : 'Reúne los materiales y monedas para elevar el Árbol'}
              </span>
            </button>
          )}
        </div>
      );
    }

    return (
      <div className="p-6 text-center text-xs text-[#b8cef5]">
        Este edificio está activo en tu santuario. Puedes moverlo cuando quieras desde el botón Construir → Mover.
      </div>
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2.5 bg-[#070d1f]/82 backdrop-blur-sm">
      <div className="w-full max-w-2xl arcade-window rounded-2xl overflow-hidden flex flex-col max-h-[92dvh] text-white">
        {/* Header */}
        <div
          className={`px-4 py-2.5 bg-gradient-to-r ${headerGrad} border-b-[3px] border-[#0a1026] flex items-center justify-between gap-2 shrink-0`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-black/25 border-2 border-white/30 flex items-center justify-center shrink-0">
              {iconNode}
            </div>
            <div className="min-w-0">
              <h2 className="font-arcade arcade-text text-lg text-white leading-tight truncate">
                {headerTitle}
              </h2>
              {headerSubtitle && (
                <p className="text-[11px] text-white/90 font-semibold truncate">{headerSubtitle}</p>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <div className="px-2.5 py-1 rounded-lg bg-[#0d1533] border border-[#ffd026]/60 text-[#ffd026] font-mono text-xs font-bold flex items-center gap-1">
              <Coins className="w-3.5 h-3.5" /> {save.coins}
            </div>
            <button
              onClick={onClose}
              aria-label="Cerrar panel"
              className="w-8 h-8 rounded-full bg-white border-2 border-[#0c1229] flex items-center justify-center text-[#e53935] cursor-pointer"
            >
              <X className="w-4 h-4 stroke-[3]" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-5 bg-[#16224c] overflow-y-auto flex-1">{renderBody()}</div>
      </div>
    </div>
  );
};
