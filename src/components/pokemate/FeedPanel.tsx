import React, { useState } from 'react';
import { DRINK_CATALOG, DRINK_MAP, FOOD_CATALOG, FOOD_MAP, RECIPE_COMBOS } from '../../pokemate/catalog';
import type { PokemateSave } from '../../pokemate/types';

interface FeedPanelProps {
  save: PokemateSave;
  onBuyFood: (foodId: string) => void;
  onFeedFood: (foodId: string) => void;
  onBuyDrink: (drinkId: string) => void;
  onGiveDrink: (drinkId: string) => void;
  onServeCombo: (comboId: string) => void;
}

export const FeedPanel: React.FC<FeedPanelProps> = ({
  save,
  onBuyFood,
  onFeedFood,
  onBuyDrink,
  onGiveDrink,
  onServeCombo,
}) => {
  const [subTab, setSubTab] = useState<'comidas' | 'bebidas' | 'combos'>('comidas');

  return (
    <div className="flex flex-col h-full rounded-2xl border-[3px] border-[#0b1024] bg-[#141f42] shadow-[0_6px_0_#0b1024] overflow-hidden">
      <div className="px-3.5 py-2.5 bg-[#1b2957] border-b-[3px] border-[#0b1024] flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          {[
            { id: 'comidas' as const, label: '🍎 Comidas (18)' },
            { id: 'bebidas' as const, label: '💧 Bebidas (12)' },
            { id: 'combos' as const, label: '✨ Combos (6)' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id)}
              className={`px-3 py-1.5 rounded-lg border-2 border-[#0b1024] font-arcade text-xs sm:text-sm cursor-pointer ${
                subTab === t.id
                  ? 'bg-[#ffd026] text-[#0b1024] shadow-[0_3px_0_#9a6f00]'
                  : 'bg-[#0e1736] text-slate-200 hover:bg-[#223266]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 text-xs font-num">
          <span className="px-2 py-1 rounded bg-[#0e1736] border border-[#2c3f7a] text-amber-300">
            🍖 Hambre {Math.round(save.needs.hunger)}%
          </span>
          <span className="px-2 py-1 rounded bg-[#0e1736] border border-[#2c3f7a] text-sky-300">
            💧 Sed {Math.round(save.needs.thirst)}%
          </span>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-3">
        {subTab === 'comidas' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {FOOD_CATALOG.map((food) => {
              const qty = food.price === 0 ? 99 : save.inventory.foods[food.id] || 0;
              const canAfford = save.coins >= food.price;
              return (
                <div
                  key={food.id}
                  className="p-3 rounded-xl border-2 border-[#0b1024] bg-[#1b2957] flex flex-col justify-between gap-2 shadow-[0_3px_0_#0b1024]"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="text-2xl shrink-0">{food.emoji}</span>
                        <div className="min-w-0">
                          <h3 className="font-arcade text-sm text-white truncate">{food.name}</h3>
                          <span className="text-[10px] uppercase tracking-wide text-slate-300">
                            {food.category}
                            {food.sweet ? ' · Dulce' : ''}
                            {food.typeBonus ? ` · +${food.typeBonus}` : ''}
                          </span>
                        </div>
                      </div>
                      <span className="px-2 py-0.5 rounded bg-[#0e1736] font-num text-xs text-emerald-300 shrink-0">
                        {food.price === 0 ? '∞ Gratis' : `x${qty}`}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-300 mt-1.5">{food.description}</p>
                    <div className="flex flex-wrap gap-1.5 mt-2 text-[10px] font-semibold">
                      <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-200">+{food.hunger} Hambre</span>
                      {food.thirst !== 0 && (
                        <span className={`px-1.5 py-0.5 rounded ${food.thirst > 0 ? 'bg-sky-500/20 text-sky-200' : 'bg-rose-500/20 text-rose-200'}`}>
                          {food.thirst > 0 ? `+${food.thirst}` : food.thirst} Sed
                        </span>
                      )}
                      <span className="px-1.5 py-0.5 rounded bg-pink-500/20 text-pink-200">+{food.happiness} Feliz</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 pt-1">
                    <button
                      type="button"
                      disabled={food.price > 0 && qty <= 0}
                      onClick={() => onFeedFood(food.id)}
                      className="flex-1 py-1.5 rounded-lg border-2 border-[#0b1024] bg-[#52e06b] hover:bg-[#6ae880] disabled:bg-slate-600 disabled:text-slate-300 text-[#0b1024] font-arcade text-xs cursor-pointer disabled:cursor-not-allowed"
                    >
                      🍽️ Dar de comer
                    </button>
                    {food.price > 0 && (
                      <button
                        type="button"
                        disabled={!canAfford}
                        onClick={() => onBuyFood(food.id)}
                        className="px-2.5 py-1.5 rounded-lg border-2 border-[#0b1024] bg-[#ffd026] hover:bg-[#ffdc52] disabled:opacity-45 text-[#0b1024] font-arcade text-xs cursor-pointer"
                      >
                        +{food.price}🪙
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {subTab === 'bebidas' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {DRINK_CATALOG.map((drink) => {
              const qty = drink.price === 0 ? 99 : save.inventory.drinks[drink.id] || 0;
              const canAfford = save.coins >= drink.price;
              return (
                <div
                  key={drink.id}
                  className="p-3 rounded-xl border-2 border-[#0b1024] bg-[#1b2957] flex flex-col justify-between gap-2 shadow-[0_3px_0_#0b1024]"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="text-2xl shrink-0">{drink.emoji}</span>
                        <div className="min-w-0">
                          <h3 className="font-arcade text-sm text-white truncate">{drink.name}</h3>
                          <span className="text-[10px] uppercase text-sky-300">
                            {drink.category}
                            {drink.soothesStomach ? ' · Calma tripa' : ''}
                          </span>
                        </div>
                      </div>
                      <span className="px-2 py-0.5 rounded bg-[#0e1736] font-num text-xs text-sky-300 shrink-0">
                        {drink.price === 0 ? '∞ Gratis' : `x${qty}`}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-300 mt-1.5">{drink.description}</p>
                    <div className="flex flex-wrap gap-1.5 mt-2 text-[10px] font-semibold">
                      <span className="px-1.5 py-0.5 rounded bg-sky-500/20 text-sky-200">+{drink.thirst} Sed</span>
                      <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-200">+{drink.health} Salud</span>
                      <span className="px-1.5 py-0.5 rounded bg-pink-500/20 text-pink-200">+{drink.happiness} Feliz</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 pt-1">
                    <button
                      type="button"
                      disabled={drink.price > 0 && qty <= 0}
                      onClick={() => onGiveDrink(drink.id)}
                      className="flex-1 py-1.5 rounded-lg border-2 border-[#0b1024] bg-[#38bdf8] hover:bg-[#5ccbfd] disabled:bg-slate-600 disabled:text-slate-300 text-[#0b1024] font-arcade text-xs cursor-pointer disabled:cursor-not-allowed"
                    >
                      🥤 Dar de beber
                    </button>
                    {drink.price > 0 && (
                      <button
                        type="button"
                        disabled={!canAfford}
                        onClick={() => onBuyDrink(drink.id)}
                        className="px-2.5 py-1.5 rounded-lg border-2 border-[#0b1024] bg-[#ffd026] hover:bg-[#ffdc52] disabled:opacity-45 text-[#0b1024] font-arcade text-xs cursor-pointer"
                      >
                        +{drink.price}🪙
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {subTab === 'combos' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {RECIPE_COMBOS.map((combo) => {
              const food = FOOD_MAP.get(combo.foodId);
              const drink = DRINK_MAP.get(combo.drinkId);
              const hasFood = food ? (food.price === 0 || (save.inventory.foods[food.id] || 0) > 0) : false;
              const hasDrink = drink ? (drink.price === 0 || (save.inventory.drinks[drink.id] || 0) > 0) : false;
              const ready = hasFood && hasDrink;
              return (
                <div
                  key={combo.id}
                  className="p-3.5 rounded-xl border-2 border-[#0b1024] bg-[#1b2957] flex flex-col justify-between gap-2 shadow-[0_4px_0_#0b1024]"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-2xl">{combo.emoji}</span>
                      <h3 className="font-arcade text-base text-[#ffd026]">{combo.name}</h3>
                    </div>
                    <p className="text-xs text-slate-300 mt-1">{combo.description}</p>
                    <div className="flex flex-wrap gap-2 mt-2 text-xs">
                      <span className={`px-2 py-0.5 rounded ${hasFood ? 'bg-emerald-500/20 text-emerald-200' : 'bg-rose-500/20 text-rose-200'}`}>
                        {food?.emoji} {food?.name} ({hasFood ? 'Listo' : 'Falta'})
                      </span>
                      <span className={`px-2 py-0.5 rounded ${hasDrink ? 'bg-emerald-500/20 text-emerald-200' : 'bg-rose-500/20 text-rose-200'}`}>
                        {drink?.emoji} {drink?.name} ({hasDrink ? 'Listo' : 'Falta'})
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={!ready}
                    onClick={() => onServeCombo(combo.id)}
                    className="w-full py-2 rounded-lg border-2 border-[#0b1024] bg-[#ffd026] hover:bg-[#ffdc52] disabled:bg-slate-600 disabled:text-slate-300 text-[#0b1024] font-arcade text-xs cursor-pointer disabled:cursor-not-allowed"
                  >
                    ✨ Servir Combo (+{combo.bonusHappiness} Feliz, +{combo.bonusXp} EXP)
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
