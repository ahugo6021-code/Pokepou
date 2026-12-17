import React, { useEffect, useState } from 'react';
import { Sparkles, X } from 'lucide-react';
import { getPortraitUrl, POKEDEX_MAP, TIER_LABELS, TYPES } from '../../game/pokedex';
import { FoodPixelIcon } from '../../sanctuary/FoodPixelIcon';
import { FOOD_MAP, FOODS } from '../../sanctuary/foods';
import { HABITATS_META, PERSONALITIES } from '../../sanctuary/speciesMeta';
import type { WildVisitor } from '../../sanctuary/types';

interface VisitorInspectorProps {
  visitor: WildVisitor;
  inventory: Record<string, number>;
  canAdoptSpace: boolean;
  onClose: () => void;
  onFeedVisitor: (foodId: string) => void;
  onAdoptVisitor: () => void;
}

export const VisitorInspector: React.FC<VisitorInspectorProps> = ({
  visitor,
  inventory,
  canAdoptSpace,
  onClose,
  onFeedVisitor,
  onAdoptVisitor,
}) => {
  const sp = POKEDEX_MAP.get(visitor.dex);
  const personality = PERSONALITIES[visitor.personality];
  const prefHab = HABITATS_META[visitor.preferredHabitat];
  const favFood = FOOD_MAP.get(visitor.favoriteFoodId);
  const tier = sp ? TIER_LABELS[sp.tier] : TIER_LABELS.common;

  const fallbackUrl = `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${
    visitor.isShiny ? 'shiny/' : ''
  }${visitor.dex}.png`;

  const [imgSrc, setImgSrc] = useState(() =>
    sp ? getPortraitUrl(sp.pad, visitor.isShiny) : fallbackUrl
  );

  useEffect(() => {
    setImgSrc(sp ? getPortraitUrl(sp.pad, visitor.isShiny) : fallbackUrl);
  }, [visitor.uid, visitor.dex, visitor.isShiny, sp, fallbackUrl]);

  const availableFoods = FOODS.filter((f) => (inventory[f.id] || 0) > 0).sort((a, b) => {
    const scoreA = a.id === visitor.favoriteFoodId ? 2 : a.category === visitor.likedCategory ? 1 : 0;
    const scoreB = b.id === visitor.favoriteFoodId ? 2 : b.category === visitor.likedCategory ? 1 : 0;
    return scoreB - scoreA;
  });

  const readyToAdopt = visitor.trust >= visitor.requiredTrust;
  const remainingSec = Math.max(0, Math.round(visitor.maxStaySec - visitor.stayTimerSec));

  return (
    <aside
      aria-label={`Visitante ${sp?.name || 'silvestre'}`}
      className="fixed z-30 right-3 bottom-20 sm:top-16 sm:bottom-auto w-[calc(100vw-24px)] sm:w-[370px] max-h-[72dvh] flex flex-col bg-[#161e1a]/96 border border-amber-300/25 rounded-2xl shadow-2xl overflow-hidden text-stone-100"
    >
      <div className="p-4 border-b border-stone-200/10 flex items-start gap-3.5">
        <div className="w-16 h-16 rounded-xl bg-black/35 border border-amber-300/20 flex items-center justify-center shrink-0">
          <img
            src={imgSrc}
            alt={sp?.name || 'Visitante'}
            referrerPolicy="no-referrer"
            onError={() => {
              if (imgSrc !== fallbackUrl) setImgSrc(fallbackUrl);
            }}
            className="w-14 h-14 object-contain"
            style={{ imageRendering: 'pixelated' }}
          />
        </div>
        <div className="min-w-0 flex-1">
          <h2 className="font-sanctuary text-lg font-semibold text-amber-100 truncate">
            {visitor.isShiny ? '★ ' : ''}
            {sp?.name || 'Criatura silvestre'}
          </h2>
          <p className="text-xs text-stone-400 mt-0.5">
            Visitante silvestre · <span className={tier.textClass}>{tier.label}</span> ·{' '}
            {sp?.types.map((t) => TYPES[t]?.name || t).join(' / ')}
          </p>
          <p className="text-xs text-stone-400 mt-0.5 font-num tabular-nums">
            Se quedará ~{remainingSec}s más
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="p-1.5 rounded-lg text-stone-400 hover:text-white hover:bg-white/10"
          aria-label="Cerrar panel de visitante"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="p-4 space-y-3.5 overflow-y-auto">
        <p className="text-xs text-stone-300 leading-relaxed">
          Llegó por: <span className="text-stone-100">{visitor.spawnReason}</span>.
        </p>

        <div className="space-y-1">
          <div className="flex items-baseline justify-between text-xs">
            <span className="font-medium text-stone-200">Confianza para quedarse</span>
            <span className="font-num tabular-nums text-amber-200">
              {Math.round(visitor.trust)} / {visitor.requiredTrust}
            </span>
          </div>
          <div className="h-2.5 w-full rounded-full bg-white/10 overflow-hidden">
            <div
              className="h-full rounded-full bg-amber-400 transition-all duration-200"
              style={{ width: `${Math.min(100, (visitor.trust / visitor.requiredTrust) * 100)}%` }}
            />
          </div>
        </div>

        <div className="space-y-1.5 text-xs">
          <div className="flex justify-between">
            <span className="text-stone-400">Carácter</span>
            <span className="text-stone-100 font-medium">{personality.label}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-stone-400">Hábitat favorito</span>
            <span className="text-stone-100 font-medium">{prefHab.name}</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-stone-400">Comida favorita</span>
            <span className="flex items-center gap-1.5 text-amber-200 font-medium">
              {favFood && <FoodPixelIcon foodId={favFood.id} size={18} />}
              {favFood?.name || 'Bayas'}
            </span>
          </div>
        </div>

        <hr className="border-stone-200/10" />

        <div className="space-y-2">
          <div className="text-xs font-medium text-stone-200">Ofrecer comida para ganar confianza</div>
          {availableFoods.length === 0 ? (
            <p className="text-xs text-stone-400">
              No tienes comida en tu despensa. Cosecha o compra alimentos primero.
            </p>
          ) : (
            <div className="grid grid-cols-2 gap-1.5 max-h-40 overflow-y-auto">
              {availableFoods.slice(0, 8).map((f) => {
                const isFav = f.id === visitor.favoriteFoodId;
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => onFeedVisitor(f.id)}
                    className={`flex items-center gap-2 p-2 rounded-lg border text-left transition-colors ${
                      isFav
                        ? 'bg-amber-500/15 border-amber-400/50 hover:bg-amber-500/25'
                        : 'bg-white/5 border-white/10 hover:bg-white/10'
                    }`}
                  >
                    <FoodPixelIcon foodId={f.id} size={22} />
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-medium text-stone-100 truncate">{f.name}</div>
                      <div className="text-[11px] font-num tabular-nums text-stone-400">
                        x{inventory[f.id] || 0}
                        {isFav ? ' · Le encanta' : ''}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <button
          type="button"
          disabled={!readyToAdopt || !canAdoptSpace}
          onClick={onAdoptVisitor}
          className={`w-full py-2.5 px-4 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 transition-colors ${
            readyToAdopt && canAdoptSpace
              ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
              : 'bg-white/8 text-stone-400 cursor-not-allowed'
          }`}
        >
          <Sparkles className="w-4 h-4" />
          <span>
            {!canAdoptSpace
              ? 'Santuario lleno (mejora un hábitat)'
              : readyToAdopt
              ? 'Invitar a vivir en el santuario'
              : `Necesita ${Math.max(0, Math.round(visitor.requiredTrust - visitor.trust))} más de confianza`}
          </span>
        </button>
      </div>
    </aside>
  );
};
