import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Check,
  Lock,
  Palette,
  RotateCcw,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { getClothingDataUrl } from '../../farm/clothingArt';
import { CLOTHING_CATEGORY_LABELS } from '../../farm/clothing';
import {
  getHouseFloorDataUrl,
  getHouseWallDataUrl,
  getInteriorItemDataUrl,
} from '../../farm/interiorArt';
import type { FurnitureColorId, HouseFloorId, HouseWallId } from '../../farm/types';
import {
  ANIMATION_TRICKS,
  BATH_SUPPLIES,
  FLOOR_CATALOG,
  FOOD_ITEMS,
  FURNITURE_COLORS,
  FURNITURE_RECOLOR_PRICE,
  GARDEN_BIOMES,
  PET_CLOTHING_CATALOG,
  ROOM_DECOR_CATALOG,
  ROOM_INFO,
  SHINY_TRANSFORM_PRICE,
  WALL_CATALOG,
} from '../../pet/catalog';
import type {
  CareSupplyId,
  GardenBiome,
  PetAnimationId,
  PetSave,
  RoomDecorItemDef,
  RoomDecorSlot,
  RoomId,
} from '../../pet/types';
import {
  CareSupplyPixelIcon,
  ItemPixelIcon,
  PixelCoinIcon,
  PixelNavIcon,
  PixelShopTabIcon,
} from './ItemPixelIcon';
import { PixelPortrait } from './PixelPortrait';

export type ShopTabId = 'comida' | 'bano' | 'ropa' | 'muebles' | 'escenarios' | 'animaciones';

interface ShopViewProps {
  save: PetSave;
  initialTab?: ShopTabId;
  onClose?: () => void;
  onBuyFood: (itemId: string) => void;
  onBuyBathSupply: (supplyId: CareSupplyId) => void;
  onBuyOrToggleClothing: (clothingId: string) => void;
  onUnlockOrToggleShiny: () => void;
  onBuyOrEquipBiome: (biome: GardenBiome) => void;
  onBuyOrEquipDecor: (decorId: string, colorId?: FurnitureColorId) => void;
  onChangeDecorColor: (decorId: string, colorId: FurnitureColorId) => void;
  onMoveDecorOffset: (
    room: Exclude<RoomId, 'jardin'>,
    slot: RoomDecorSlot,
    dxDelta: number,
    dyDelta: number,
    reset?: boolean
  ) => void;
  onBuyOrEquipWall: (room: Exclude<RoomId, 'jardin'>, wallId: HouseWallId) => void;
  onBuyOrEquipFloor: (room: Exclude<RoomId, 'jardin'>, floorId: HouseFloorId) => void;
  onBuyOrTriggerAnimation: (animId: PetAnimationId) => void;
}

export const ShopView: React.FC<ShopViewProps> = ({
  save,
  initialTab = 'comida',
  onClose,
  onBuyFood,
  onBuyBathSupply,
  onBuyOrToggleClothing,
  onUnlockOrToggleShiny,
  onBuyOrEquipBiome,
  onBuyOrEquipDecor,
  onChangeDecorColor,
  onMoveDecorOffset,
  onBuyOrEquipWall,
  onBuyOrEquipFloor,
  onBuyOrTriggerAnimation,
}) => {
  const [tab, setTab] = useState<ShopTabId>(initialTab);
  const [foodFilter, setFoodFilter] = useState<'all' | 'comida' | 'bebida' | 'capricho'>('all');
  const [decorRoom, setDecorRoom] = useState<Exclude<RoomId, 'jardin'>>('dormitorio');
  const [decorSubTab, setDecorSubTab] = useState<'muebles' | 'paredes' | 'suelos'>('muebles');
  const [decorSlotFilter, setDecorSlotFilter] = useState<'all' | 'lamparas' | RoomDecorItemDef['slot']>('all');
  const [wallFilter, setWallFilter] = useState<'all' | 'azulejo' | 'patron' | 'madera' | 'liso'>('all');
  const [previewColors, setPreviewColors] = useState<Record<string, FurnitureColorId>>({});
  const [openColorPickerId, setOpenColorPickerId] = useState<string | null>(null);
  const [clothingCat, setClothingCat] = useState<'all' | 'sombrero' | 'accesorio'>('all');

  const buyableFoods = useMemo(
    () =>
      foodFilter === 'all'
        ? FOOD_ITEMS
        : FOOD_ITEMS.filter((f) => f.kind === foodFilter),
    [foodFilter]
  );

  const filteredClothes = useMemo(
    () =>
      clothingCat === 'all'
        ? PET_CLOTHING_CATALOG
        : PET_CLOTHING_CATALOG.filter((c) => c.category === clothingCat),
    [clothingCat]
  );

  const isLampDecor = (d: RoomDecorItemDef) =>
    /lamp|lantern|chandelier|sconce|neon|candle/i.test(d.spriteId) ||
    /lámpara|farol|araña|velas|neón/i.test(d.name);

  const roomDecorItems = useMemo(
    () =>
      ROOM_DECOR_CATALOG.filter((d) => {
        if (d.room !== decorRoom) return false;
        if (decorSlotFilter === 'all') return true;
        if (decorSlotFilter === 'lamparas') return isLampDecor(d);
        return d.slot === decorSlotFilter;
      }),
    [decorRoom, decorSlotFilter]
  );

  const filteredWalls = useMemo(
    () =>
      wallFilter === 'all'
        ? WALL_CATALOG
        : WALL_CATALOG.filter((w) => w.styleTag === wallFilter),
    [wallFilter]
  );

  const tabs: Array<{ id: ShopTabId; label: string }> = [
    { id: 'comida', label: 'Comida' },
    { id: 'bano', label: 'Cuidados' },
    { id: 'ropa', label: 'Gorros y Gafas' },
    { id: 'muebles', label: 'Casa' },
    { id: 'escenarios', label: 'Mundos' },
    { id: 'animaciones', label: 'Animaciones' },
  ];

  const roomLabelMap: Record<'bano' | 'jardin' | 'dormitorio' | 'botiquin', string> = {
    bano: 'Baño',
    jardin: 'Jardín',
    dormitorio: 'Dormitorio',
    botiquin: 'Botiquín',
  };

  return (
    <div className="flex-1 min-h-0 flex flex-col bg-[#f9f1de] text-[#3a3128] overflow-hidden">
      {/* COZY STRIPED PIXEL SHOP AWNING + WOODEN SIGN HEADER */}
      <div className="shrink-0">
        {/* Striped terracotta & cream awning */}
        <div
          className="h-5 w-full border-b-2 border-[#6e4120]"
          style={{
            backgroundImage:
              'repeating-linear-gradient(to right, #d67e3e 0px, #d67e3e 20px, #f7e9cc 20px, #f7e9cc 40px)',
          }}
        />
        {/* Wooden plank storefront sign */}
        <div
          className="px-4 py-3 border-b-2 border-[#5c361a] flex items-center justify-between gap-2 text-[#fff8e8]"
          style={{
            backgroundColor: '#96633b',
            backgroundImage:
              'repeating-linear-gradient(to bottom, rgba(255,255,255,0.06) 0px, rgba(255,255,255,0.06) 2px, transparent 2px, transparent 14px)',
          }}
        >
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <PixelNavIcon tab="tienda" size={22} />
              <h2 className="font-pixel text-lg font-bold tracking-tight drop-shadow-[0_2px_0_#4c2b12] truncate">
                Tienda de PokéMate
              </h2>
            </div>
            <p className="text-[11px] text-[#f5e3c1] leading-snug mt-0.5">
              Comidas, bebidas, cuidados, gorros, gafas, muebles y mundos (Nv. 1–100)
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl cozy-gold-btn text-xs font-num font-bold">
              <PixelCoinIcon size={15} />
              <span>{save.coins}</span>
            </div>
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                aria-label="Cerrar tienda"
                className="w-9 h-9 rounded-xl cozy-cream-btn flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Warm cream pill category tabs with crisp pixel icons */}
      <div className="shrink-0 px-3 py-2.5 bg-[#f4ead2] border-b border-[#dfd0b0] flex items-center gap-1.5 overflow-x-auto no-scrollbar">
        {tabs.map((t) => {
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-3 py-1.5 rounded-full text-xs font-pixel font-bold cursor-pointer whitespace-nowrap inline-flex items-center gap-1.5 transition-all ${
                active
                  ? 'bg-[#fae08c] text-[#4a2e08] border-2 border-[#c88d28] shadow-[inset_0_1px_0_#fff7d6]'
                  : 'bg-[#fffcf5] text-[#5e5245] border-2 border-[#dfd0b0] hover:border-[#bfa67a]'
              }`}
            >
              <PixelShopTabIcon tab={t.id} size={15} />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* Scrollable Catalog */}
      <div className="flex-1 min-h-0 overflow-y-auto p-3 sm:p-4 space-y-3">
        {/* TAB 1: COMIDA, BEBIDAS Y CAPRICHOS */}
        {tab === 'comida' && (
          <div className="space-y-3 max-w-3xl mx-auto">
            <div className="flex items-center gap-1.5 flex-wrap">
              {(
                [
                  ['all', `Todo (${FOOD_ITEMS.length})`],
                  ['comida', 'Comida'],
                  ['bebida', 'Bebidas'],
                  ['capricho', 'Postres'],
                ] as const
              ).map(([cat, label]) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setFoodFilter(cat)}
                  className={`px-3 py-1 rounded-full text-[11px] font-pixel font-bold border-2 cursor-pointer ${
                    foodFilter === cat
                      ? 'bg-[#fae39e] border-[#d49c33] text-[#462e0a]'
                      : 'bg-[#fffcf5] border-[#dfd0b0] text-[#6a5d4e]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {buyableFoods.map((item) => {
                const locked = save.level < item.unlockLevel;
                const qty = save.inventory[item.id] || 0;
                const canAfford = save.coins >= item.price;
                return (
                  <div
                    key={item.id}
                    className={`p-3 rounded-2xl border-2 flex items-center justify-between gap-3 shadow-[0_2px_0_rgba(145,120,82,0.16)] ${
                      locked
                        ? 'bg-[#efe6d0] border-[#dcd0b6] opacity-75'
                        : 'bg-[#fffcf5] border-[#dfd0b0]'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-12 h-12 rounded-xl bg-[#f7eed9] border-2 border-[#e2d2b0] flex items-center justify-center shrink-0">
                        <ItemPixelIcon item={item} size={32} />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-pixel text-sm font-bold text-[#352c22] truncate">
                            {item.name}
                          </span>
                          {qty > 0 && (
                            <span className="text-xs font-num font-bold text-[#c86c22]">
                              x{qty}
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-[#75695b] line-clamp-1">{item.description}</p>
                        <div className="mt-1 flex flex-wrap gap-1">
                          {item.hunger !== 0 && (
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-pixel font-bold ${
                                item.hunger > 0
                                  ? 'bg-[#fce7c8] text-[#8c4f13]'
                                  : 'bg-[#fee2e2] text-[#991b1b]'
                              }`}
                            >
                              {item.hunger > 0 ? `+${item.hunger}` : item.hunger} Hambre
                            </span>
                          )}
                          {item.thirst !== 0 && (
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-pixel font-bold ${
                                item.thirst > 0
                                  ? 'bg-[#d9eefc] text-[#1c5c8a]'
                                  : 'bg-[#fee2e2] text-[#991b1b]'
                              }`}
                            >
                              {item.thirst > 0 ? `+${item.thirst}` : item.thirst} Sed
                            </span>
                          )}
                          {item.energy !== 0 && (
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-pixel font-bold ${
                                item.energy > 0
                                  ? 'bg-[#e8defc] text-[#5330a3]'
                                  : 'bg-[#fee2e2] text-[#991b1b]'
                              }`}
                            >
                              {item.energy > 0 ? `+${item.energy}` : item.energy} Energía
                            </span>
                          )}
                          {item.hygieneDelta !== undefined && item.hygieneDelta !== 0 && (
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-pixel font-bold ${
                                item.hygieneDelta > 0
                                  ? 'bg-[#d5f5f2] text-[#115e59]'
                                  : 'bg-[#fee2e2] text-[#991b1b]'
                              }`}
                            >
                              {item.hygieneDelta > 0 ? `+${item.hygieneDelta}` : item.hygieneDelta} Higiene
                            </span>
                          )}
                          {item.love !== 0 && (
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-pixel font-bold ${
                                item.love > 0
                                  ? 'bg-[#fde0e8] text-[#9f264b]'
                                  : 'bg-[#fee2e2] text-[#991b1b]'
                              }`}
                            >
                              {item.love > 0 ? `+${item.love}` : item.love} Amor
                            </span>
                          )}
                          {item.mood !== 0 && (
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-pixel font-bold ${
                                item.mood > 0
                                  ? 'bg-[#fef3c7] text-[#92400e]'
                                  : 'bg-[#fee2e2] text-[#991b1b]'
                              }`}
                            >
                              {item.mood > 0 ? `+${item.mood}` : item.mood} Ánimo
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                    {locked ? (
                      <span className="shrink-0 px-2.5 py-1.5 rounded-xl bg-[#e6dcc6] text-[#6d667e] text-[11px] font-pixel font-bold inline-flex items-center gap-1">
                        <Lock className="w-3 h-3" /> Nv.{item.unlockLevel}
                      </span>
                    ) : (
                      <button
                        type="button"
                        disabled={!canAfford}
                        onClick={() => onBuyFood(item.id)}
                        className="shrink-0 min-h-[40px] px-3.5 rounded-xl cozy-gold-btn disabled:opacity-45 text-xs font-num font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:cursor-not-allowed"
                      >
                        <PixelCoinIcon size={14} />
                        <span>{item.price}</span>
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 2: CUIDADOS Y JUGUETES (Baño, Jardín y Dormitorio) */}
        {tab === 'bano' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 max-w-3xl mx-auto">
            {BATH_SUPPLIES.map((sup) => {
              const isPermanent = sup.kind === 'herramienta';
              const ownedPermanent =
                isPermanent &&
                (sup.id === 'secador_aire'
                  ? save.hasHairDryer
                  : Boolean(
                      save.ownedCareTools[
                        sup.id as keyof PetSave['ownedCareTools']
                      ]
                    ));
              const locked = !ownedPermanent && save.level < sup.unlockLevel;
              const qty = isPermanent
                ? ownedPermanent
                  ? 1
                  : 0
                : save.bathSupplies[sup.id as keyof PetSave['bathSupplies']] || 0;
              const canAfford = save.coins >= sup.price;

              return (
                <div
                  key={sup.id}
                  className={`p-3.5 rounded-2xl border-2 flex items-center justify-between gap-3 shadow-[0_2px_0_rgba(145,120,82,0.16)] ${
                    ownedPermanent
                      ? 'bg-[#fef6d4] border-[#d9a63a]'
                      : locked
                      ? 'bg-[#efe6d0] border-[#dcd0b6] opacity-75'
                      : 'bg-[#fffcf5] border-[#dfd0b0]'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-12 h-12 rounded-xl bg-[#e8f5fb] border-2 border-[#b7d9ea] flex items-center justify-center shrink-0">
                      <CareSupplyPixelIcon id={sup.id} size={32} />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-pixel text-sm font-bold text-[#352c22]">
                          {sup.name}
                        </span>
                        {!isPermanent && (
                          <span className="text-xs font-num font-bold text-[#1c6d9c]">
                            x{qty}
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-[#75695b] leading-snug mt-0.5">
                        {sup.description}
                      </p>
                      <div className="mt-1 flex flex-wrap gap-1">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-pixel font-bold ${
                            sup.room === 'botiquin'
                              ? 'bg-[#dcfce7] text-[#166534]'
                              : 'bg-[#efe3ca] text-[#5e4726]'
                          }`}
                        >
                          {roomLabelMap[sup.room]}
                        </span>
                        <span className="px-2 py-0.5 rounded-full bg-[#d9eefc] text-[#1c5c8a] text-[10px] font-pixel font-bold">
                          {isPermanent ? 'Permanente' : `+${sup.usesPerBuy} usos`}
                        </span>
                      </div>
                    </div>
                  </div>
                  {locked ? (
                    <span className="shrink-0 px-2.5 py-1.5 rounded-xl bg-[#e6dcc6] text-[#6d667e] text-[11px] font-pixel font-bold inline-flex items-center gap-1">
                      <Lock className="w-3 h-3" /> Nv.{sup.unlockLevel}
                    </span>
                  ) : ownedPermanent ? (
                    <span className="shrink-0 px-3 py-1.5 rounded-xl bg-[#dcfce7] border border-[#86efac] text-[#1f5e24] text-xs font-pixel font-bold inline-flex items-center gap-1">
                      <Check className="w-3.5 h-3.5" /> Tuyo
                    </span>
                  ) : (
                    <button
                      type="button"
                      disabled={!canAfford}
                      onClick={() => onBuyBathSupply(sup.id)}
                      className="shrink-0 min-h-[40px] px-3.5 rounded-xl cozy-gold-btn disabled:opacity-45 text-xs font-num font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:cursor-not-allowed"
                    >
                      <PixelCoinIcon size={14} />
                      <span>{sup.price}</span>
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* TAB 3: SOMBREROS, GAFAS Y FORMA SHINY */}
        {tab === 'ropa' && (
          <div className="space-y-3 max-w-3xl mx-auto">
            {/* Special Shiny Upgrade Card */}
            <div
              className={`p-3 rounded-2xl border-2 flex items-center justify-between gap-3 ${
                save.isShiny
                  ? 'bg-[#fef6d4] border-[#d9a63a]'
                  : 'bg-[#fffcf5] border-[#d8b86a]'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <PixelPortrait
                  dex={save.dex}
                  isShiny={true}
                  alt={`${save.nickname} Shiny`}
                  sizePx={48}
                  shape="square"
                />
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <Sparkles className="w-4 h-4 text-[#d97706] shrink-0" />
                    <span className="font-pixel text-sm font-bold text-[#352c22]">
                      Forma Shiny ({save.nickname})
                    </span>
                  </div>
                  <p className="text-[11px] text-[#75695b] leading-snug mt-0.5">
                    {save.shinyUnlocked
                      ? 'Desbloqueado para siempre: activa o desactiva los colores Shiny y chispas doradas cuando quieras.'
                      : 'Desbloqueo definitivo de colores Shiny y destellos exclusivos para tu compañero.'}
                  </p>
                </div>
              </div>

              {save.shinyUnlocked ? (
                <button
                  type="button"
                  onClick={onUnlockOrToggleShiny}
                  className={`shrink-0 min-h-[40px] px-3.5 rounded-xl text-xs font-pixel font-bold cursor-pointer ${
                    save.isShiny
                      ? 'bg-[#3d426b] text-[#fde68a] border-2 border-[#252947]'
                      : 'cozy-green-btn'
                  }`}
                >
                  {save.isShiny ? 'Shiny Activo' : 'Activar Shiny'}
                </button>
              ) : (
                <button
                  type="button"
                  disabled={save.coins < SHINY_TRANSFORM_PRICE}
                  onClick={onUnlockOrToggleShiny}
                  className="shrink-0 min-h-[40px] px-3.5 rounded-xl cozy-gold-btn disabled:opacity-45 text-xs font-num font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:cursor-not-allowed"
                >
                  <PixelCoinIcon size={14} />
                  <span>{SHINY_TRANSFORM_PRICE}</span>
                </button>
              )}
            </div>

            <div className="flex items-center gap-1.5 flex-wrap">
              {(
                [
                  ['all', `Todo (${PET_CLOTHING_CATALOG.length})`],
                  ['sombrero', 'Sombreros'],
                  ['accesorio', 'Gafas'],
                ] as const
              ).map(([cat, label]) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setClothingCat(cat)}
                  className={`px-3 py-1 rounded-full text-[11px] font-pixel font-bold border-2 cursor-pointer ${
                    clothingCat === cat
                      ? 'bg-[#fae39e] border-[#d49c33] text-[#462e0a]'
                      : 'bg-[#fffcf5] border-[#dfd0b0] text-[#6a5d4e]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {filteredClothes.map((item) => {
                const owned = save.ownedClothing.includes(item.id);
                const equipped = save.equippedClothing[item.category] === item.id;
                const locked = !owned && save.level < item.unlockLevel;
                const canAfford = save.coins >= item.price;

                return (
                  <div
                    key={item.id}
                    className={`p-3 rounded-2xl border-2 flex items-center justify-between gap-2.5 ${
                      equipped
                        ? 'bg-[#fef6d4] border-[#d9a63a]'
                        : locked
                        ? 'bg-[#efe6d0] border-[#dcd0b6] opacity-75'
                        : 'bg-[#fffcf5] border-[#dfd0b0]'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-12 h-12 rounded-xl bg-[#f7eed9] border-2 border-[#e2d2b0] flex items-center justify-center shrink-0">
                        <img
                          src={getClothingDataUrl(item.id)}
                          alt={item.name}
                          className="w-10 h-10 object-contain pixelated"
                        />
                      </div>
                      <div className="min-w-0">
                        <div className="font-pixel text-sm font-bold truncate">{item.name}</div>
                        <div className="text-[11px] text-[#75695b] line-clamp-1">
                          {item.description}
                        </div>
                        <div className="text-[10px] font-pixel text-[#8a7d6f] mt-0.5">
                          {item.category === 'accesorio'
                            ? 'Gafas'
                            : CLOTHING_CATEGORY_LABELS[item.category]}{' '}
                          · Nv.{item.unlockLevel}
                        </div>
                      </div>
                    </div>

                    {locked ? (
                      <span className="shrink-0 px-2.5 py-1.5 rounded-xl bg-[#e6dcc6] text-[#6d667e] text-[11px] font-pixel font-bold inline-flex items-center gap-1">
                        <Lock className="w-3 h-3" /> Nv.{item.unlockLevel}
                      </span>
                    ) : owned ? (
                      <button
                        type="button"
                        onClick={() => onBuyOrToggleClothing(item.id)}
                        className={`shrink-0 min-h-[38px] px-3 rounded-xl text-xs font-pixel font-bold cursor-pointer ${
                          equipped
                            ? 'bg-[#3d426b] text-[#fde68a] border-2 border-[#252947]'
                            : 'cozy-green-btn'
                        }`}
                      >
                        {equipped ? 'Quitar' : 'Poner'}
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={!canAfford}
                        onClick={() => onBuyOrToggleClothing(item.id)}
                        className="shrink-0 min-h-[38px] px-3 rounded-xl cozy-gold-btn disabled:opacity-45 text-xs font-num font-bold inline-flex items-center gap-1 cursor-pointer disabled:cursor-not-allowed"
                      >
                        <PixelCoinIcon size={13} />
                        <span>{item.price}</span>
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 4: MUEBLES, PAREDES Y SUELOS POR HABITACIÓN */}
        {tab === 'muebles' && (
          <div className="space-y-3 max-w-3xl mx-auto">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1">
                {(['cocina', 'bano', 'dormitorio'] as const).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setDecorRoom(r)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-pixel font-bold border-2 cursor-pointer ${
                      decorRoom === r
                        ? 'bg-[#3d426b] border-[#252947] text-[#fde68a]'
                        : 'bg-[#fffcf5] border-[#dfd0b0] text-[#5e5770]'
                    }`}
                  >
                    {ROOM_INFO[r].name}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-1">
                {(
                  [
                    ['muebles', 'Muebles'],
                    ['paredes', 'Paredes'],
                    ['suelos', 'Suelos'],
                  ] as const
                ).map(([st, label]) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setDecorSubTab(st)}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-pixel font-bold border-2 cursor-pointer ${
                      decorSubTab === st
                        ? 'bg-[#fae39e] border-[#d49c33] text-[#462e0a]'
                        : 'bg-[#fffcf5] border-[#dfd0b0] text-[#6a5d4e]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {decorSubTab === 'muebles' && (
              <div className="space-y-2.5">
                <div className="flex items-center gap-1.5 flex-wrap">
                  {(
                    [
                      ['all', `Todos (${ROOM_DECOR_CATALOG.filter((d) => d.room === decorRoom).length})`],
                      ['lamparas', 'Lámparas y luces'],
                      ['mueble_izq', 'Izquierda'],
                      ['mueble_der', 'Derecha'],
                      ['alfombra', 'Alfombras'],
                      ['pared_extra', 'Pared'],
                    ] as const
                  ).map(([slotKey, label]) => (
                    <button
                      key={slotKey}
                      type="button"
                      onClick={() => setDecorSlotFilter(slotKey)}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-pixel font-bold border-2 cursor-pointer ${
                        decorSlotFilter === slotKey
                          ? 'bg-[#fae39e] border-[#d49c33] text-[#462e0a]'
                          : 'bg-[#fffcf5] border-[#dfd0b0] text-[#6a5d4e]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  {roomDecorItems.map((item) => {
                    const owned = save.ownedDecor.includes(item.id);
                    const equipped = save.roomStyles[decorRoom][item.slot] === item.id;
                    const locked = !owned && save.level < item.unlockLevel;
                    const canAfford = save.coins >= item.price;
                    const activeColor: FurnitureColorId = owned
                      ? save.decorColors?.[item.id] || 'default'
                      : previewColors[item.id] || 'default';
                    const colorDef =
                      FURNITURE_COLORS.find((c) => c.id === activeColor) || FURNITURE_COLORS[0];
                    const paletteOpen = openColorPickerId === item.id;

                    return (
                      <div
                        key={item.id}
                        className={`p-3 rounded-2xl border-2 flex flex-col gap-2.5 ${
                          equipped
                            ? 'bg-[#fef6d4] border-[#d9a63a]'
                            : locked
                            ? 'bg-[#efe6d0] border-[#dcd0b6] opacity-75'
                            : 'bg-[#fffcf5] border-[#dfd0b0]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2.5">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div className="w-12 h-12 rounded-xl bg-[#f7eed9] border-2 border-[#e2d2b0] flex items-center justify-center shrink-0">
                              <img
                                src={getInteriorItemDataUrl(item.spriteId, activeColor)}
                                alt={item.name}
                                className="w-10 h-10 object-contain pixelated"
                              />
                            </div>
                            <div className="min-w-0">
                              <div className="font-pixel text-sm font-bold truncate">{item.name}</div>
                              <div className="text-[11px] text-[#75695b] line-clamp-1">
                                {item.description}
                              </div>
                              <div className="mt-0.5 flex items-center gap-1.5 text-[10px] font-pixel text-[#7e6f5e]">
                                <span
                                  className="inline-block w-2.5 h-2.5 rounded-full border border-[#6e563b]"
                                  style={{ backgroundColor: colorDef.hex }}
                                />
                                <span>{colorDef.name}</span>
                                {!locked && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setOpenColorPickerId(paletteOpen ? null : item.id)
                                    }
                                    className="ml-1 px-1.5 py-0.5 rounded-md bg-[#efe3ca] hover:bg-[#e5d2ad] text-[#4e381d] inline-flex items-center gap-1 cursor-pointer"
                                  >
                                    <Palette className="w-3 h-3" />
                                    <span>{paletteOpen ? 'Ocultar' : `${FURNITURE_COLORS.length} colores`}</span>
                                  </button>
                                )}
                              </div>
                            </div>
                          </div>
                          {locked ? (
                            <span className="shrink-0 px-2.5 py-1.5 rounded-xl bg-[#e6dcc6] text-[#6d667e] text-[11px] font-pixel font-bold inline-flex items-center gap-1">
                              <Lock className="w-3 h-3" /> Nv.{item.unlockLevel}
                            </span>
                          ) : owned ? (
                            <button
                              type="button"
                              onClick={() => onBuyOrEquipDecor(item.id, activeColor)}
                              className={`shrink-0 min-h-[38px] px-3 rounded-xl text-xs font-pixel font-bold inline-flex items-center gap-1 cursor-pointer ${
                                equipped
                                  ? 'bg-[#fee2e2] hover:bg-[#fecaca] text-[#991b1b] border-2 border-[#e57373]'
                                  : 'cozy-green-btn'
                              }`}
                            >
                              {equipped ? (
                                <>
                                  <Trash2 className="w-3.5 h-3.5" />
                                  <span>Quitar</span>
                                </>
                              ) : (
                                'Colocar'
                              )}
                            </button>
                          ) : (
                            <button
                              type="button"
                              disabled={!canAfford}
                              onClick={() => onBuyOrEquipDecor(item.id, activeColor)}
                              className="shrink-0 min-h-[38px] px-3 rounded-xl cozy-gold-btn disabled:opacity-45 text-xs font-num font-bold inline-flex items-center gap-1 cursor-pointer disabled:cursor-not-allowed"
                            >
                              <PixelCoinIcon size={13} />
                              <span>{item.price}</span>
                            </button>
                          )}
                        </div>

                        {equipped && (
                          <div className="pt-2 border-t border-[#e5d7b8] flex flex-wrap items-center justify-between gap-2">
                            <span className="text-[10px] font-pixel font-bold text-[#6e5a3f]">
                              Mover posición:
                            </span>
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                aria-label="Mover mueble a la izquierda"
                                onClick={() => onMoveDecorOffset(decorRoom, item.slot, -14, 0)}
                                className="w-7 h-7 rounded-lg bg-[#efe3ca] hover:bg-[#e5d2ad] border border-[#cbb690] flex items-center justify-center cursor-pointer"
                              >
                                <ArrowLeft className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                aria-label="Mover mueble arriba"
                                onClick={() => onMoveDecorOffset(decorRoom, item.slot, 0, -10)}
                                className="w-7 h-7 rounded-lg bg-[#efe3ca] hover:bg-[#e5d2ad] border border-[#cbb690] flex items-center justify-center cursor-pointer"
                              >
                                <ArrowUp className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                aria-label="Mover mueble abajo"
                                onClick={() => onMoveDecorOffset(decorRoom, item.slot, 0, 10)}
                                className="w-7 h-7 rounded-lg bg-[#efe3ca] hover:bg-[#e5d2ad] border border-[#cbb690] flex items-center justify-center cursor-pointer"
                              >
                                <ArrowDown className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                aria-label="Mover mueble a la derecha"
                                onClick={() => onMoveDecorOffset(decorRoom, item.slot, 14, 0)}
                                className="w-7 h-7 rounded-lg bg-[#efe3ca] hover:bg-[#e5d2ad] border border-[#cbb690] flex items-center justify-center cursor-pointer"
                              >
                                <ArrowRight className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                title="Centrar posición original"
                                aria-label="Centrar mueble"
                                onClick={() => onMoveDecorOffset(decorRoom, item.slot, 0, 0, true)}
                                className="px-2 h-7 rounded-lg bg-[#fff8e7] hover:bg-[#f2e2bf] border border-[#cbb690] text-[10px] font-pixel font-bold inline-flex items-center gap-1 cursor-pointer"
                              >
                                <RotateCcw className="w-3 h-3" />
                                <span>Centro</span>
                              </button>
                            </div>
                          </div>
                        )}

                        {paletteOpen && !locked && (
                          <div className="pt-2 border-t border-[#e5d7b8]">
                            <div className="flex items-center justify-between gap-2 text-[10px] font-pixel font-bold text-[#75644f] mb-1.5">
                              <span>Elige color ({colorDef.name}):</span>
                              {owned && (
                                <span className="inline-flex items-center gap-1 text-[#9a6314]">
                                  Pintar: <PixelCoinIcon size={11} /> {FURNITURE_RECOLOR_PRICE}
                                </span>
                              )}
                            </div>
                            <div className="grid grid-cols-8 sm:grid-cols-11 gap-1.5">
                              {FURNITURE_COLORS.map((c) => {
                                const selected = activeColor === c.id;
                                return (
                                  <button
                                    key={c.id}
                                    type="button"
                                    title={c.name}
                                    aria-label={`Color ${c.name}`}
                                    onClick={() => {
                                      if (owned) {
                                        onChangeDecorColor(item.id, c.id);
                                      } else {
                                        setPreviewColors((prev) => ({ ...prev, [item.id]: c.id }));
                                      }
                                    }}
                                    style={{ backgroundColor: c.hex }}
                                    className={`w-6 h-6 rounded-full border-2 transition-transform cursor-pointer flex items-center justify-center ${
                                      selected
                                        ? 'border-[#2b2640] scale-115 ring-2 ring-[#f4c454]'
                                        : 'border-[#8f7a5e] hover:scale-110'
                                    }`}
                                  >
                                    {selected && (
                                      <Check className="w-3 h-3 text-[#1f1c2e] drop-shadow-[0_0_2px_#ffffff]" />
                                    )}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {decorSubTab === 'paredes' && (
              <div className="space-y-2.5">
                <div className="flex items-center gap-1.5 flex-wrap">
                  {(
                    [
                      ['all', `Todas (${WALL_CATALOG.length})`],
                      ['azulejo', 'Azulejos'],
                      ['patron', 'Patrones'],
                      ['madera', 'Madera y Ladrillo'],
                      ['liso', 'Colores'],
                    ] as const
                  ).map(([wf, label]) => (
                    <button
                      key={wf}
                      type="button"
                      onClick={() => setWallFilter(wf)}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-pixel font-bold border-2 cursor-pointer ${
                        wallFilter === wf
                          ? 'bg-[#fae39e] border-[#d49c33] text-[#462e0a]'
                          : 'bg-[#fffcf5] border-[#dfd0b0] text-[#6a5d4e]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  {filteredWalls.map((w) => {
                    const owned = save.ownedWalls.includes(w.id) || w.price === 0;
                    const equipped = save.roomStyles[decorRoom].wall === w.id;
                    const locked = !owned && save.level < w.unlockLevel;
                    const canAfford = save.coins >= w.price;

                    return (
                      <div
                        key={w.id}
                        className={`p-3 rounded-2xl border-2 flex items-center justify-between gap-2.5 ${
                          equipped
                            ? 'bg-[#fef6d4] border-[#d9a63a]'
                            : locked
                            ? 'bg-[#efe6d0] border-[#dcd0b6] opacity-75'
                            : 'bg-[#fffcf5] border-[#dfd0b0]'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <img
                            src={getHouseWallDataUrl(w.id)}
                            alt={w.name}
                            className="w-11 h-11 rounded-xl border-2 border-[#cbb690] object-cover pixelated shrink-0"
                          />
                          <div className="min-w-0">
                            <div className="font-pixel text-sm font-bold truncate">{w.name}</div>
                            <div className="text-[11px] text-[#75695b] line-clamp-1">{w.description}</div>
                          </div>
                        </div>
                        {locked ? (
                          <span className="shrink-0 px-2.5 py-1.5 rounded-xl bg-[#e6dcc6] text-[#6d667e] text-[11px] font-pixel font-bold inline-flex items-center gap-1">
                            <Lock className="w-3 h-3" /> Nv.{w.unlockLevel}
                          </span>
                        ) : owned ? (
                          <button
                            type="button"
                            onClick={() => onBuyOrEquipWall(decorRoom, w.id)}
                            className={`shrink-0 min-h-[38px] px-3 rounded-xl text-xs font-pixel font-bold cursor-pointer ${
                              equipped
                                ? 'bg-[#3d426b] text-[#fde68a] border-2 border-[#252947]'
                                : 'cozy-green-btn'
                            }`}
                          >
                            {equipped ? 'Activa' : 'Aplicar'}
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={!canAfford}
                            onClick={() => onBuyOrEquipWall(decorRoom, w.id)}
                            className="shrink-0 min-h-[38px] px-3 rounded-xl cozy-gold-btn disabled:opacity-45 text-xs font-num font-bold inline-flex items-center gap-1 cursor-pointer disabled:cursor-not-allowed"
                          >
                            <PixelCoinIcon size={13} />
                            <span>{w.price}</span>
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {decorSubTab === 'suelos' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {FLOOR_CATALOG.map((fl) => {
                  const owned = save.ownedFloors.includes(fl.id) || fl.price === 0;
                  const equipped = save.roomStyles[decorRoom].floor === fl.id;
                  const locked = !owned && save.level < fl.unlockLevel;
                  const canAfford = save.coins >= fl.price;

                  return (
                    <div
                      key={fl.id}
                      className={`p-3 rounded-2xl border-2 flex items-center justify-between gap-2.5 ${
                        equipped ? 'bg-[#fef6d4] border-[#d9a63a]' : 'bg-[#fffcf5] border-[#dfd0b0]'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <img
                          src={getHouseFloorDataUrl(fl.id)}
                          alt={fl.name}
                          className="w-11 h-11 rounded-xl border-2 border-[#cbb690] object-cover pixelated shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="font-pixel text-sm font-bold truncate">{fl.name}</div>
                          <div className="text-[11px] text-[#75695b] line-clamp-1">{fl.description}</div>
                        </div>
                      </div>
                      {locked ? (
                        <span className="shrink-0 px-2.5 py-1.5 rounded-xl bg-[#e6dcc6] text-[#6d667e] text-[11px] font-pixel font-bold inline-flex items-center gap-1">
                          <Lock className="w-3 h-3" /> Nv.{fl.unlockLevel}
                        </span>
                      ) : owned ? (
                        <button
                          type="button"
                          onClick={() => onBuyOrEquipFloor(decorRoom, fl.id)}
                          className={`shrink-0 min-h-[38px] px-3 rounded-xl text-xs font-pixel font-bold cursor-pointer ${
                            equipped
                              ? 'bg-[#3d426b] text-[#fde68a] border-2 border-[#252947]'
                              : 'cozy-green-btn'
                          }`}
                        >
                          {equipped ? 'Activo' : 'Aplicar'}
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={!canAfford}
                          onClick={() => onBuyOrEquipFloor(decorRoom, fl.id)}
                          className="shrink-0 min-h-[38px] px-3 rounded-xl cozy-gold-btn disabled:opacity-45 text-xs font-num font-bold inline-flex items-center gap-1 cursor-pointer disabled:cursor-not-allowed"
                        >
                          <PixelCoinIcon size={13} />
                          <span>{fl.price}</span>
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB 5: MUNDOS / ESCENARIOS COMPRABLES */}
        {tab === 'escenarios' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 max-w-3xl mx-auto">
            {GARDEN_BIOMES.map((b) => {
              const owned = save.ownedBiomes.includes(b.id);
              const active = save.gardenBiome === b.id;
              const locked = !owned && save.level < b.unlockLevel;
              const canAfford = save.coins >= b.price;

              return (
                <div
                  key={b.id}
                  className={`p-3.5 rounded-2xl border-2 flex items-center justify-between gap-3 ${
                    active
                      ? 'bg-[#fef6d4] border-[#d9a63a]'
                      : locked
                      ? 'bg-[#efe6d0] border-[#dcd0b6] opacity-75'
                      : 'bg-[#fffcf5] border-[#dfd0b0]'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      style={{ backgroundColor: b.accent }}
                      className="w-11 h-11 rounded-xl border-2 border-[#cbb690] shrink-0 flex items-center justify-center"
                    >
                      <Sparkles className="w-5 h-5 text-[#2c2940]" />
                    </div>
                    <div className="min-w-0">
                      <div className="font-pixel text-sm font-bold">{b.label}</div>
                      <div className="text-[11px] text-[#75695b] leading-snug">{b.description}</div>
                      <div className="text-[10px] font-pixel text-[#8a7d6f] mt-0.5">
                        Escenario exterior · Nv.{b.unlockLevel}
                      </div>
                    </div>
                  </div>

                  {locked ? (
                    <span className="shrink-0 px-2.5 py-1.5 rounded-xl bg-[#e6dcc6] text-[#6d667e] text-[11px] font-pixel font-bold inline-flex items-center gap-1">
                      <Lock className="w-3 h-3" /> Nv.{b.unlockLevel}
                    </span>
                  ) : owned ? (
                    <button
                      type="button"
                      onClick={() => onBuyOrEquipBiome(b.id)}
                      className={`shrink-0 min-h-[38px] px-3 rounded-xl text-xs font-pixel font-bold inline-flex items-center gap-1 cursor-pointer ${
                        active
                          ? 'bg-[#3d426b] text-[#fde68a] border-2 border-[#252947]'
                          : 'cozy-green-btn'
                      }`}
                    >
                      {active ? (
                        <>
                          <Check className="w-3.5 h-3.5" /> Activo
                        </>
                      ) : (
                        'Equipar'
                      )}
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={!canAfford}
                      onClick={() => onBuyOrEquipBiome(b.id)}
                      className="shrink-0 min-h-[38px] px-3 rounded-xl cozy-gold-btn disabled:opacity-45 text-xs font-num font-bold inline-flex items-center gap-1 cursor-pointer disabled:cursor-not-allowed"
                    >
                      <PixelCoinIcon size={13} />
                      <span>{b.price}</span>
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* TAB 6: ANIMACIONES AUTÓNOMAS */}
        {tab === 'animaciones' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 max-w-3xl mx-auto">
            {ANIMATION_TRICKS.map((tr) => {
              const owned = save.ownedAnimations.includes(tr.id);
              const locked = !owned && save.level < tr.unlockLevel;
              const canAfford = save.coins >= tr.price;

              return (
                <div
                  key={tr.id}
                  className={`p-3 rounded-2xl border-2 flex items-center justify-between gap-2.5 ${
                    locked
                      ? 'bg-[#efe6d0] border-[#dcd0b6] opacity-75'
                      : 'bg-[#fffcf5] border-[#dfd0b0]'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-11 h-11 rounded-xl bg-[#f7eed9] border-2 border-[#e2d2b0] flex items-center justify-center text-xl shrink-0">
                      {tr.emoji}
                    </div>
                    <div className="min-w-0">
                      <div className="font-pixel text-sm font-bold truncate">{tr.name}</div>
                      <div className="text-[11px] text-[#75695b] line-clamp-1">{tr.description}</div>
                      <div className="text-[10px] font-pixel text-[#8a7d6f] mt-0.5">
                        La hace solo espontáneamente · Nv.{tr.unlockLevel}
                      </div>
                    </div>
                  </div>
                  {locked ? (
                    <span className="shrink-0 px-2.5 py-1.5 rounded-xl bg-[#e6dcc6] text-[#6d667e] text-[11px] font-pixel font-bold inline-flex items-center gap-1">
                      <Lock className="w-3 h-3" /> Nv.{tr.unlockLevel}
                    </span>
                  ) : owned ? (
                    <span className="shrink-0 px-2.5 py-1.5 rounded-xl bg-[#dcfce7] border border-[#86efac] text-[#1f5e24] text-[11px] font-pixel font-bold inline-flex items-center gap-1">
                      <Check className="w-3.5 h-3.5" /> Aprendida
                    </span>
                  ) : (
                    <button
                      type="button"
                      disabled={!canAfford}
                      onClick={() => onBuyOrTriggerAnimation(tr.id)}
                      className="shrink-0 min-h-[38px] px-3 rounded-xl cozy-gold-btn disabled:opacity-45 text-xs font-num font-bold inline-flex items-center gap-1 cursor-pointer disabled:cursor-not-allowed"
                    >
                      <PixelCoinIcon size={13} />
                      <span>{tr.price}</span>
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
