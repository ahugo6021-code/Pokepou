import React, { useEffect, useState } from 'react';
import { ArrowLeft, Coins, Lock, Shirt, Sparkles } from 'lucide-react';
import {
  FENCES,
  getStorePrice,
  INTERIOR_ITEMS,
  MEDICINES,
  POKEBALLS,
  PROPS,
  SHINY_CHARM_MIN_LEVEL,
  SHINY_CHARM_PRICE,
} from '../../farm/catalog';
import {
  CLOTHING_CATEGORY_LABELS,
  CLOTHING_ITEMS,
  CLOTHING_STYLE_LABELS,
} from '../../farm/clothing';
import { getClothingDataUrl } from '../../farm/clothingArt';
import { getInteriorItemDataUrl } from '../../farm/interiorArt';
import { getBallDataUrl, getFenceDataUrl, getMedicineDataUrl, getPropDataUrl } from '../../farm/pixelArt';
import { FEATURE_UNLOCK_LEVELS } from '../../farm/progression';
import type {
  BallId,
  ClothingCategory,
  FarmSaveData,
  FenceId,
  InteriorCategory,
  MedicineId,
  PropCategory,
} from '../../farm/types';
import { FOODS, FOOD_CATEGORY_LABELS } from '../../sanctuary/foods';
import { FoodPixelIcon } from '../../sanctuary/FoodPixelIcon';
import type { FoodCategory } from '../../sanctuary/types';

export type ShopTab = 'balls' | 'medicine' | 'food' | 'clothing' | 'decor' | 'interior';

interface Props {
  save: FarmSaveData;
  initialTab?: ShopTab;
  onBuyBall: (ballId: BallId, qty?: number) => void;
  onBuyMedicine: (medId: MedicineId) => void;
  onBuyFood: (foodId: string) => void;
  onBuyClothing: (clothingId: string) => void;
  onBuyProp: (propId: string) => void;
  onBuyFencePack: (fenceId: FenceId, qty?: number) => void;
  onBuyInteriorItem: (itemId: string) => void;
  onBuyShinyCharm?: () => void;
  onClose: () => void;
}

const DECOR_SECTIONS: Array<{ key: 'fences' | PropCategory; label: string }> = [
  { key: 'fences', label: 'Vallas' },
  { key: 'vegetation', label: 'Biomas y Árboles' },
  { key: 'furniture', label: 'Utilería' },
  { key: 'plush', label: 'Peluches' },
  { key: 'house', label: 'Casas' },
];

const INTERIOR_SECTIONS: Array<{ key: InteriorCategory; label: string }> = [
  { key: 'living', label: 'Sala' },
  { key: 'kitchen', label: 'Cocina' },
  { key: 'bathroom', label: 'Baño' },
  { key: 'bedroom', label: 'Dormitorio' },
  { key: 'decor', label: 'Decoración' },
];

const CARD_GRADIENTS = [
  'from-[#df7428] to-[#b84c12]',
  'from-[#8f4ae8] to-[#672ac2]',
  'from-[#3ab554] to-[#218536]',
  'from-[#2da4b5] to-[#19778a]',
  'from-[#357ae8] to-[#1e54ba]',
  'from-[#d99d1a] to-[#b0750a]',
  'from-[#de5252] to-[#b52d2d]',
];

const BALL_GRADIENTS: Record<BallId, string> = {
  pokeball: 'from-[#de5252] to-[#b52d2d]',
  superball: 'from-[#357ae8] to-[#1e54ba]',
  ultraball: 'from-[#d99d1a] to-[#a86e08]',
  lujoball: 'from-[#df7428] to-[#b54d12]',
  masterball: 'from-[#8f4ae8] to-[#6324ba]',
};

const MED_GRADIENTS: Record<MedicineId, string> = {
  pocion: 'from-[#8f4ae8] to-[#672ac2]',
  superpocion: 'from-[#de5252] to-[#b52d2d]',
  curatotal: 'from-[#d99d1a] to-[#b0750a]',
  vitamina: 'from-[#3ab554] to-[#218536]',
  caramelo: 'from-[#2da4b5] to-[#19778a]',
  tonico_evo: 'from-[#d97706] to-[#92400e]',
};

export const ShopsModal: React.FC<Props> = ({
  save,
  initialTab = 'balls',
  onBuyBall,
  onBuyMedicine,
  onBuyFood,
  onBuyClothing,
  onBuyProp,
  onBuyFencePack,
  onBuyInteriorItem,
  onBuyShinyCharm,
  onClose,
}) => {
  const [tab, setTab] = useState<ShopTab>(initialTab);
  const [foodCat, setFoodCat] = useState<'all' | FoodCategory>('all');
  const [clothCat, setClothCat] = useState<'all' | ClothingCategory>('all');
  const [decorCat, setDecorCat] = useState<'fences' | PropCategory>('fences');
  const [intCat, setIntCat] = useState<InteriorCategory>('living');

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  const filteredFoods = foodCat === 'all' ? FOODS : FOODS.filter((f) => f.category === foodCat);
  const filteredClothes =
    clothCat === 'all' ? CLOTHING_ITEMS : CLOTHING_ITEMS.filter((c) => c.category === clothCat);
  const clothingShopUnlocked = save.level >= FEATURE_UNLOCK_LEVELS.clothing_shop;

  const sectionLabel =
    tab === 'balls'
      ? 'Tienda de Poké Balls'
      : tab === 'medicine'
      ? 'Botica y Pociones'
      : tab === 'food'
      ? 'Mercado de Comida'
      : tab === 'clothing'
      ? `Boutique de Ropa Pokémon (Nv.${FEATURE_UNLOCK_LEVELS.clothing_shop}+)`
      : tab === 'interior'
      ? 'Muebles para Mi Casa (Interiores)'
      : 'Exterior: Vallas, Biomas y Casas';

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#070d24]/80 backdrop-blur-sm p-3 sm:p-5">
      <div className="arcade-window w-full max-w-5xl max-h-[92dvh] rounded-2xl flex flex-col overflow-hidden text-white">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-[#283978] bg-[#131d47]">
          <div className="flex items-center gap-3">
            <button
              onClick={onClose}
              aria-label="Volver"
              className="w-10 h-10 rounded-full bg-white border-[2.5px] border-[#0c1229] shadow-md flex items-center justify-center text-[#e53935] hover:scale-105 active:scale-95 transition-transform cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-5 h-5 stroke-[3]" />
            </button>
            <h2 className="font-arcade arcade-text text-xl sm:text-2xl font-bold whitespace-nowrap">
              Tiendas del Santuario
            </h2>
          </div>

          <div className="flex items-center gap-2 overflow-x-auto">
            {(
              [
                { id: 'balls', label: 'Poké Balls' },
                { id: 'medicine', label: 'Botica' },
                { id: 'food', label: 'Comida' },
                {
                  id: 'clothing',
                  label: clothingShopUnlocked ? 'Ropa Pokémon' : `Ropa (Nv.${FEATURE_UNLOCK_LEVELS.clothing_shop})`,
                },
                { id: 'decor', label: 'Exterior' },
                { id: 'interior', label: 'Mi Casa' },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-extrabold whitespace-nowrap cursor-pointer transition-all border-2 ${
                  tab === t.id
                    ? 'bg-[#ffd026] text-[#16182c] border-[#16182c] shadow'
                    : 'bg-[#0d1433] text-[#b4c8f2] border-[#293b7a] hover:bg-[#192659]'
                }`}
              >
                {t.label}
              </button>
            ))}

            <div className="ml-1 rounded-xl bg-[#0d1433] border-2 border-[#ffd026]/70 px-3 py-2 text-xs font-num font-extrabold text-[#ffd026] flex items-center gap-1.5 whitespace-nowrap">
              <Coins className="w-4 h-4" />
              <span>{save.coins}</span>
            </div>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="overflow-y-auto p-5 sm:p-6 space-y-5">
          <div className="flex items-center gap-3">
            <span className="font-arcade text-base sm:text-lg font-bold text-[#ffd026] whitespace-nowrap">
              {sectionLabel}
            </span>
            <div className="h-[2px] flex-1 bg-gradient-to-r from-[#ffd026]/80 to-transparent" />
          </div>

          <div className="rounded-xl bg-amber-950/60 border-2 border-amber-400/70 px-4 py-2.5 text-xs text-amber-100 leading-relaxed">
            🛠️ <strong className="text-[#ffd026]">Precios de importación altos:</strong> Comprar en la tienda es cómodo pero caro. ¡Recolecta nodos naturales en el mapa, envía expediciones y fabrica comidas, pociones, Poké Balls y peluches en tus talleres para ahorrar y ganar mucho más!
          </div>

          {/* 1. POKÉ BALLS */}
          {tab === 'balls' && (
            <div className="space-y-4">
              {onBuyShinyCharm && (
                <div className="rounded-2xl bg-gradient-to-r from-[#4c1d95] to-[#1e1b4b] border-2 border-[#ffd026]/80 p-4 flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-3.5">
                    <div className="w-12 h-12 rounded-xl bg-[#ffd026]/20 border-2 border-[#ffd026] flex items-center justify-center shrink-0">
                      <Sparkles className="w-6 h-6 text-[#ffd026]" />
                    </div>
                    <div>
                      <div className="font-arcade text-base font-bold text-[#fef08a]">
                        Amuleto Iris {save.shinyCharmOwned ? '· ¡Obtenido!' : `(Nv.${SHINY_CHARM_MIN_LEVEL})`}
                      </div>
                      <p className="text-xs text-[#e9d5ff]">
                        Multiplica permanentemente tu probabilidad de encontrar Pokémon Shiny (×2.5).
                      </p>
                    </div>
                  </div>
                  {!save.shinyCharmOwned && (
                    <button
                      onClick={onBuyShinyCharm}
                      disabled={save.level < SHINY_CHARM_MIN_LEVEL || save.coins < SHINY_CHARM_PRICE}
                      className="arcade-btn-gold disabled:opacity-45 rounded-xl px-4 py-2.5 text-xs font-extrabold flex items-center gap-1.5 cursor-pointer shrink-0"
                    >
                      {save.level < SHINY_CHARM_MIN_LEVEL ? (
                        <>
                          <Lock className="w-3.5 h-3.5" />
                          <span>Nv.{SHINY_CHARM_MIN_LEVEL}</span>
                        </>
                      ) : (
                        <>
                          <span className="font-num">{SHINY_CHARM_PRICE}</span>
                          <Coins className="w-3.5 h-3.5" />
                        </>
                      )}
                    </button>
                  )}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {POKEBALLS.map((b) => {
                  const owned = save.ballInventory[b.id] || 0;
                  const unitPrice = getStorePrice(b.price, 'ball');
                  return (
                    <div
                      key={b.id}
                      className={`arcade-card bg-gradient-to-b ${BALL_GRADIENTS[b.id]} p-4 sm:p-5 flex flex-col justify-between gap-4`}
                    >
                      <div className="flex items-start gap-3.5 relative z-10">
                        <div className="arcade-icon-box w-15 h-15 rounded-xl flex items-center justify-center shrink-0">
                          <img
                            src={getBallDataUrl(b.id)}
                            alt={b.name}
                            className="w-11 h-11 [image-rendering:pixelated]"
                          />
                        </div>
                        <div className="min-w-0 flex-1 space-y-1.5">
                          <div className="font-arcade arcade-text text-lg font-bold leading-tight">
                            {b.name}
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="rounded-md bg-[#121a3d]/75 px-2.5 py-0.5 text-[11px] font-bold font-num">
                              {b.guaranteed ? '100% captura' : `×${b.catchRateMult} captura`}
                            </span>
                            <span className="rounded-md bg-black/30 px-2.5 py-0.5 text-[11px] font-bold font-num">
                              Cofre: {owned}
                            </span>
                          </div>
                          <p className="text-xs text-white/92 leading-relaxed">{b.description}</p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2.5 relative z-10">
                        <button
                          onClick={() => onBuyBall(b.id, 1)}
                          disabled={save.coins < unitPrice}
                          className="arcade-btn-gold disabled:opacity-45 flex-1 rounded-xl py-2.5 px-3.5 text-xs font-extrabold flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
                        >
                          <span>Comprar ×1 ·</span>
                          <span className="font-num">{unitPrice}</span>
                          <Coins className="w-3.5 h-3.5" />
                        </button>
                        {!b.guaranteed && (
                          <button
                            onClick={() => onBuyBall(b.id, 5)}
                            disabled={save.coins < unitPrice * 5}
                            className="arcade-hud-btn disabled:opacity-45 rounded-xl py-2.5 px-3.5 text-xs font-extrabold text-[#ffd026] flex items-center justify-center gap-1 whitespace-nowrap cursor-pointer"
                          >
                            <span>×5 ·</span>
                            <span className="font-num">{unitPrice * 5}</span>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* 2. BOTICA */}
          {tab === 'medicine' && (
            <div className="space-y-4">
              <div className="rounded-2xl bg-[#0d1536] border-2 border-[#2d438a] px-4 py-3 text-xs text-[#b8cef5] leading-relaxed">
                Consejo: El <strong className="text-[#ffd026]">Tónico de Evolución (+12h)</strong> se fabrica en la Botica Alquímica (Nv.{FEATURE_UNLOCK_LEVELS.apothecary}) con ingredientes de expedición.
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {MEDICINES.filter((m) => !m.shopHidden).map((m) => {
                  const owned = save.medicineInventory[m.id] || 0;
                  const medPrice = getStorePrice(m.price, 'medicine');
                  return (
                    <div
                      key={m.id}
                      className={`arcade-card bg-gradient-to-b ${MED_GRADIENTS[m.id]} p-4 sm:p-5 flex flex-col justify-between gap-4`}
                    >
                      <div className="flex items-start gap-3.5 relative z-10">
                        <div className="arcade-icon-box w-15 h-15 rounded-xl flex items-center justify-center shrink-0">
                          <img
                            src={getMedicineDataUrl(m.id)}
                            alt={m.name}
                            className="w-11 h-11 [image-rendering:pixelated]"
                          />
                        </div>
                        <div className="min-w-0 flex-1 space-y-1.5">
                          <div className="font-arcade arcade-text text-lg font-bold leading-tight">
                            {m.name}
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="rounded-md bg-[#121a3d]/75 px-2.5 py-0.5 text-[11px] font-bold font-num">
                              Cofre: {owned}
                            </span>
                            {m.curesSick && (
                              <span className="rounded-md bg-[#ffd026] text-[#16182c] px-2.5 py-0.5 text-[11px] font-extrabold">
                                Cura malestar
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-white/92 leading-relaxed">{m.description}</p>
                        </div>
                      </div>

                      <button
                        onClick={() => onBuyMedicine(m.id)}
                        disabled={save.coins < medPrice}
                        className="arcade-btn-gold disabled:opacity-45 relative z-10 w-full rounded-xl py-2.5 px-4 text-xs font-extrabold flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
                      >
                        <span>Comprar ·</span>
                        <span className="font-num">{medPrice}</span>
                        <Coins className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* 3. FOOD */}
          {tab === 'food' && (
            <div className="space-y-4">
              <div className="flex items-center gap-2 overflow-x-auto pb-1">
                <button
                  onClick={() => setFoodCat('all')}
                  className={`px-3.5 py-2 rounded-xl text-xs font-extrabold whitespace-nowrap cursor-pointer border-2 ${
                    foodCat === 'all'
                      ? 'bg-[#ffd026] text-[#16182c] border-[#16182c]'
                      : 'bg-[#0d1433] text-[#b4c8f2] border-[#293b7a] hover:bg-[#182557]'
                  }`}
                >
                  Todo ({FOODS.length})
                </button>
                {(Object.keys(FOOD_CATEGORY_LABELS) as FoodCategory[]).map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setFoodCat(cat)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-extrabold whitespace-nowrap cursor-pointer border-2 ${
                      foodCat === cat
                        ? 'bg-[#ffd026] text-[#16182c] border-[#16182c]'
                        : 'bg-[#0d1433] text-[#b4c8f2] border-[#293b7a] hover:bg-[#182557]'
                    }`}
                  >
                    {FOOD_CATEGORY_LABELS[cat]}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {filteredFoods.map((f, idx) => {
                  const owned = save.foodInventory[f.id] || 0;
                  const foodPrice = getStorePrice(f.buyPrice, 'food');
                  const grad = CARD_GRADIENTS[idx % CARD_GRADIENTS.length];
                  return (
                    <div
                      key={f.id}
                      className={`arcade-card bg-gradient-to-b ${grad} p-4 flex items-center gap-3.5`}
                    >
                      <div className="arcade-icon-box w-14 h-14 rounded-xl flex items-center justify-center shrink-0 relative z-10">
                        <FoodPixelIcon foodId={f.id} size={36} />
                      </div>
                      <div className="min-w-0 flex-1 relative z-10 space-y-1">
                        <div className="font-arcade arcade-text text-base font-bold truncate">
                          {f.name}
                        </div>
                        <div className="text-xs font-bold text-white/90 font-num">
                          Saciedad +{f.hungerRestore} · Ánimo +{f.happinessBoost} · ×{owned}
                        </div>
                      </div>
                      <button
                        onClick={() => onBuyFood(f.id)}
                        disabled={save.coins < foodPrice}
                        className="arcade-btn-gold disabled:opacity-45 relative z-10 rounded-xl px-3.5 py-2.5 text-xs font-extrabold flex items-center gap-1.5 whitespace-nowrap cursor-pointer shrink-0"
                      >
                        <span className="font-num">{foodPrice}</span>
                        <Coins className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* 4. LEVEL-15 POKÉMON CLOTHING BOUTIQUE */}
          {tab === 'clothing' && (
            <div className="space-y-4">
              {!clothingShopUnlocked ? (
                <div className="rounded-2xl bg-gradient-to-r from-[#581c87] to-[#312e81] border-2 border-[#ffd026] p-5 flex items-start gap-4">
                  <div className="w-12 h-12 rounded-xl bg-[#ffd026] text-[#16182c] flex items-center justify-center shrink-0">
                    <Lock className="w-6 h-6" />
                  </div>
                  <div className="space-y-1">
                    <div className="font-arcade text-lg font-bold text-[#fef08a]">
                      Boutique bloqueada hasta Nivel {FEATURE_UNLOCK_LEVELS.clothing_shop}
                    </div>
                    <p className="text-xs text-[#f3e8ff] leading-relaxed">
                      Aquí tienes un adelanto de las 24 prendas y accesorios en pixel art que podrás comprar a tus Pokémon al llegar a Nivel {FEATURE_UNLOCK_LEVELS.clothing_shop}. ¡A cada especie y carácter le encantan unos estilos y detesta otros!
                    </p>
                  </div>
                </div>
              ) : (
                <div className="rounded-2xl bg-[#181f4d] border-2 border-[#a855f7] p-4 flex items-center gap-3 text-xs text-[#f3e8ff]">
                  <Shirt className="w-5 h-5 text-[#f0abfc] shrink-0" />
                  <span>
                    Compra prendas y pruébaselas a tus Pokémon desde su ficha. Si aman el estilo ganarán{' '}
                    <strong className="text-[#86efac]">+12% confort y felicidad</strong>; si lo detestan se enfadarán y subirán su estrés.
                  </span>
                </div>
              )}

              <div className="flex items-center gap-2 overflow-x-auto pb-1">
                <button
                  onClick={() => setClothCat('all')}
                  className={`px-3.5 py-2 rounded-xl text-xs font-extrabold whitespace-nowrap cursor-pointer border-2 ${
                    clothCat === 'all'
                      ? 'bg-[#ffd026] text-[#16182c] border-[#16182c]'
                      : 'bg-[#0d1433] text-[#b4c8f2] border-[#293b7a] hover:bg-[#182557]'
                  }`}
                >
                  Todas ({CLOTHING_ITEMS.length})
                </button>
                {(['sombrero', 'prenda', 'accesorio'] as ClothingCategory[]).map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setClothCat(cat)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-extrabold whitespace-nowrap cursor-pointer border-2 ${
                      clothCat === cat
                        ? 'bg-[#ffd026] text-[#16182c] border-[#16182c]'
                        : 'bg-[#0d1433] text-[#b4c8f2] border-[#293b7a] hover:bg-[#182557]'
                    }`}
                  >
                    {CLOTHING_CATEGORY_LABELS[cat]}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {filteredClothes.map((item, idx) => {
                  const owned = save.clothingInventory[item.id] || 0;
                  const reqLvl = Math.max(FEATURE_UNLOCK_LEVELS.clothing_shop, item.minLevel);
                  const locked = save.level < reqLvl;
                  const styleMeta = CLOTHING_STYLE_LABELS[item.style];
                  const clothPrice = getStorePrice(item.price, 'clothing');
                  const grad = CARD_GRADIENTS[idx % CARD_GRADIENTS.length];
                  return (
                    <div
                      key={item.id}
                      className={`arcade-card bg-gradient-to-b ${grad} p-4 flex items-center gap-3.5 ${
                        locked ? 'opacity-75' : ''
                      }`}
                    >
                      <div className="arcade-icon-box w-14 h-14 rounded-xl flex items-center justify-center shrink-0 relative z-10">
                        <img
                          src={getClothingDataUrl(item.id)}
                          alt={item.name}
                          className="w-11 h-11 [image-rendering:pixelated]"
                        />
                      </div>
                      <div className="min-w-0 flex-1 relative z-10 space-y-1">
                        <div className="font-arcade arcade-text text-base font-bold truncate">
                          {item.name}
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className="rounded-md px-2 py-0.5 text-[10px] font-extrabold text-[#0f172a]"
                            style={{ background: styleMeta.color }}
                          >
                            {styleMeta.label}
                          </span>
                          <span className="rounded-md bg-black/35 px-2 py-0.5 text-[10px] font-num font-bold">
                            Cofre ×{owned}
                          </span>
                        </div>
                        <p className="text-[11px] text-white/90 line-clamp-2 leading-snug">
                          {item.description}
                        </p>
                      </div>
                      <button
                        onClick={() => onBuyClothing(item.id)}
                        disabled={locked || save.coins < clothPrice}
                        className="arcade-btn-gold disabled:opacity-45 relative z-10 rounded-xl px-3.5 py-2.5 text-xs font-extrabold flex items-center gap-1.5 whitespace-nowrap cursor-pointer shrink-0"
                      >
                        {locked ? (
                          <>
                            <Lock className="w-3.5 h-3.5" />
                            <span>Nv.{reqLvl}</span>
                          </>
                        ) : (
                          <>
                            <span className="font-num">{clothPrice}</span>
                            <Coins className="w-3.5 h-3.5" />
                          </>
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* 5. EXTERIOR DECOR & HOUSES */}
          {tab === 'decor' && (
            <div className="space-y-4">
              <div className="flex items-center gap-2 overflow-x-auto pb-1">
                {DECOR_SECTIONS.map((s) => (
                  <button
                    key={s.key}
                    onClick={() => setDecorCat(s.key)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-extrabold whitespace-nowrap cursor-pointer border-2 ${
                      decorCat === s.key
                        ? 'bg-[#ffd026] text-[#16182c] border-[#16182c]'
                        : 'bg-[#0d1433] text-[#b4c8f2] border-[#293b7a] hover:bg-[#182557]'
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>

              {decorCat === 'fences' ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {FENCES.map((fen, idx) => {
                    const owned = save.fenceInventory[fen.id] || 0;
                    const packPrice = getStorePrice(fen.price, 'fence') * 5;
                    const grad = CARD_GRADIENTS[idx % CARD_GRADIENTS.length];
                    return (
                      <div
                        key={fen.id}
                        className={`arcade-card bg-gradient-to-b ${grad} p-4 flex items-center gap-3.5`}
                      >
                        <div className="arcade-icon-box w-14 h-14 rounded-xl flex items-center justify-center shrink-0 relative z-10">
                          <img
                            src={getFenceDataUrl(fen.id)}
                            alt={fen.name}
                            className="w-10 h-10 [image-rendering:pixelated]"
                          />
                        </div>
                        <div className="min-w-0 flex-1 relative z-10 space-y-1">
                          <div className="font-arcade arcade-text text-base font-bold truncate">
                            {fen.name}
                          </div>
                          <div className="text-xs font-bold text-white/90 line-clamp-1">
                            Stock ×{owned} · {fen.description}
                          </div>
                        </div>
                        <button
                          onClick={() => onBuyFencePack(fen.id, 5)}
                          disabled={save.coins < packPrice}
                          className="arcade-btn-gold disabled:opacity-45 relative z-10 rounded-xl px-3.5 py-2.5 text-xs font-extrabold flex items-center gap-1 whitespace-nowrap cursor-pointer shrink-0"
                        >
                          <span>×5 ·</span>
                          <span className="font-num">{packPrice}</span>
                          <Coins className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {PROPS.filter((p) => p.category === decorCat).map((prop, idx) => {
                    const owned = save.decorInventory[prop.id] || 0;
                    const locked = Boolean(prop.requiredLevel && save.level < prop.requiredLevel);
                    const propPrice = getStorePrice(prop.price, 'decor');
                    const grad = CARD_GRADIENTS[idx % CARD_GRADIENTS.length];
                    return (
                      <div
                        key={prop.id}
                        className={`arcade-card bg-gradient-to-b ${grad} p-4 flex items-center gap-3.5 ${
                          locked ? 'opacity-70' : ''
                        }`}
                      >
                        <div className="arcade-icon-box w-14 h-14 rounded-xl flex items-center justify-center shrink-0 relative z-10">
                          <img
                            src={getPropDataUrl(prop.id)}
                            alt={prop.name}
                            className="max-w-11 max-h-11 object-contain [image-rendering:pixelated]"
                          />
                        </div>
                        <div className="min-w-0 flex-1 relative z-10 space-y-1">
                          <div className="font-arcade arcade-text text-base font-bold truncate">
                            {prop.name}
                          </div>
                          <div className="text-xs font-bold text-white/90 line-clamp-1">
                            Stock ×{owned} · Confort +{prop.comfort}
                          </div>
                        </div>
                        <button
                          onClick={() => onBuyProp(prop.id)}
                          disabled={locked || save.coins < propPrice}
                          className="arcade-btn-gold disabled:opacity-45 relative z-10 rounded-xl px-3.5 py-2.5 text-xs font-extrabold flex items-center gap-1.5 whitespace-nowrap cursor-pointer shrink-0"
                        >
                          {locked ? (
                            <>
                              <Lock className="w-3.5 h-3.5" />
                              <span>Nv.{prop.requiredLevel}</span>
                            </>
                          ) : (
                            <>
                              <span className="font-num">{propPrice}</span>
                              <Coins className="w-3.5 h-3.5" />
                            </>
                          )}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* 6. COZY HOUSE INTERIORS SHOP */}
          {tab === 'interior' && (
            <div className="space-y-4">
              <div className="flex items-center gap-2 overflow-x-auto pb-1">
                {INTERIOR_SECTIONS.map((s) => (
                  <button
                    key={s.key}
                    onClick={() => setIntCat(s.key)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-extrabold whitespace-nowrap cursor-pointer border-2 ${
                      intCat === s.key
                        ? 'bg-[#ffd026] text-[#16182c] border-[#16182c]'
                        : 'bg-[#0d1433] text-[#b4c8f2] border-[#293b7a] hover:bg-[#182557]'
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {INTERIOR_ITEMS.filter((it) => it.category === intCat).map((item, idx) => {
                  const owned = save.interiorInventory[item.id] || 0;
                  const intPrice = getStorePrice(item.price, 'interior');
                  const grad = CARD_GRADIENTS[idx % CARD_GRADIENTS.length];
                  return (
                    <div
                      key={item.id}
                      className={`arcade-card bg-gradient-to-b ${grad} p-4 flex items-center gap-3.5`}
                    >
                      <div className="arcade-icon-box w-14 h-14 rounded-xl flex items-center justify-center shrink-0 relative z-10">
                        <img
                          src={getInteriorItemDataUrl(item.id)}
                          alt={item.name}
                          className="max-w-11 max-h-11 object-contain [image-rendering:pixelated]"
                        />
                      </div>
                      <div className="min-w-0 flex-1 relative z-10 space-y-1">
                        <div className="font-arcade arcade-text text-base font-bold truncate">
                          {item.name}
                        </div>
                        <div className="text-xs font-bold text-white/90 line-clamp-1">
                          Cofre ×{owned} · {item.description}
                        </div>
                      </div>
                      <button
                        onClick={() => onBuyInteriorItem(item.id)}
                        disabled={save.coins < intPrice}
                        className="arcade-btn-gold disabled:opacity-45 relative z-10 rounded-xl px-3.5 py-2.5 text-xs font-extrabold flex items-center gap-1.5 whitespace-nowrap cursor-pointer shrink-0"
                      >
                        <span className="font-num">{intPrice}</span>
                        <Coins className="w-3.5 h-3.5" />
                      </button>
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
