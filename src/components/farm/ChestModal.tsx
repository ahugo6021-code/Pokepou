import React, { useState } from 'react';
import {
  ArrowLeft,
  Backpack,
  Coins,
  Lock,
  ScrollText,
  Shirt,
  Sparkles,
} from 'lucide-react';
import { FENCES, INTERIOR_ITEMS, MEDICINES, POKEBALLS, PROPS } from '../../farm/catalog';
import {
  CLOTHING_CATEGORY_LABELS,
  CLOTHING_ITEMS,
  CLOTHING_STYLE_LABELS,
} from '../../farm/clothing';
import { getClothingDataUrl } from '../../farm/clothingArt';
import { ACCESSORIES, MATERIALS } from '../../farm/crafting';
import { getInteriorItemDataUrl } from '../../farm/interiorArt';
import {
  getBallDataUrl,
  getFenceDataUrl,
  getMedicineDataUrl,
  getPropDataUrl,
} from '../../farm/pixelArt';
import { FEATURE_UNLOCK_LEVELS } from '../../farm/progression';
import type { FarmSaveData } from '../../farm/types';
import { FOODS } from '../../sanctuary/foods';
import { FoodPixelIcon, MaterialPixelIcon } from '../../sanctuary/FoodPixelIcon';

type ChestTab = 'materials' | 'food' | 'clothing' | 'gear' | 'decor';

interface Props {
  save: FarmSaveData;
  orderAlerts: number;
  onOpenOrders: () => void;
  onSellMaterial: (materialId: string, qty?: number) => void;
  onSellFood: (foodId: string, qty?: number) => void;
  onClose: () => void;
}

export const ChestModal: React.FC<Props> = ({
  save,
  orderAlerts,
  onOpenOrders,
  onSellMaterial,
  onSellFood,
  onClose,
}) => {
  const [tab, setTab] = useState<ChestTab>('materials');

  const ownedMaterials = MATERIALS.filter((m) => (save.materialInventory[m.id] || 0) > 0);
  const ownedFoods = FOODS.filter((f) => (save.foodInventory[f.id] || 0) > 0);
  const ownedClothes = CLOTHING_ITEMS.filter((c) => (save.clothingInventory[c.id] || 0) > 0);
  const ownedAccessories = ACCESSORIES.filter((a) => (save.accessoryInventory[a.id] || 0) > 0);
  const ownedBalls = POKEBALLS.filter((b) => (save.ballInventory[b.id] || 0) > 0);
  const ownedMeds = MEDICINES.filter((m) => (save.medicineInventory[m.id] || 0) > 0);
  const ownedFences = FENCES.filter((f) => (save.fenceInventory[f.id] || 0) > 0);
  const ownedProps = PROPS.filter((p) => (save.decorInventory[p.id] || 0) > 0);
  const ownedInterior = INTERIOR_ITEMS.filter((i) => (save.interiorInventory[i.id] || 0) > 0);

  const ordersUnlocked = save.level >= FEATURE_UNLOCK_LEVELS.orders;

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
            <div>
              <h2 className="font-arcade arcade-text text-xl sm:text-2xl font-bold flex items-center gap-2">
                <Backpack className="w-5 h-5 text-[#ffd026]" />
                <span>Cofre de Objetos</span>
              </h2>
              <p className="text-xs text-[#a9c2f2]">
                Todo lo que has recolectado, cocinado y comprado
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">

            <button
              onClick={() => ordersUnlocked && onOpenOrders()}
              disabled={!ordersUnlocked}
              className={`relative rounded-xl px-3.5 py-2 text-xs font-extrabold border-2 flex items-center gap-1.5 ${
                ordersUnlocked
                  ? 'bg-[#1a2b66] hover:bg-[#243982] border-[#4b6ac7] text-white cursor-pointer'
                  : 'bg-[#0c1330] border-[#25366b] text-slate-400 cursor-not-allowed'
              }`}
            >
              {ordersUnlocked ? <ScrollText className="w-4 h-4 text-[#ffd026]" /> : <Lock className="w-3.5 h-3.5" />}
              <span>{ordersUnlocked ? 'Encargos y Misiones' : `Encargos Nv.${FEATURE_UNLOCK_LEVELS.orders}`}</span>
              {ordersUnlocked && orderAlerts > 0 && (
                <span className="ml-1 rounded-full bg-[#e53935] border border-white px-1.5 py-0.2 text-[10px] font-num font-black text-white">
                  {orderAlerts}
                </span>
              )}
            </button>

            <div className="rounded-xl bg-[#0d1536] border-2 border-[#ffd026]/70 px-3 py-2 text-xs font-num font-extrabold text-[#ffd026] flex items-center gap-1.5">
              <Coins className="w-4 h-4" />
              <span>{save.coins}</span>
            </div>
          </div>
        </div>

        {/* Category Tabs */}
        <div className="flex items-center gap-2 px-5 py-3 bg-[#0e173a] border-b border-[#253670] overflow-x-auto">
          {(
            [
              { id: 'materials', label: `Ingredientes (${ownedMaterials.length})` },
              { id: 'food', label: `Comida y Panadería (${ownedFoods.length})` },
              { id: 'clothing', label: `Ropa Pokémon (${ownedClothes.length + ownedAccessories.length})` },
              { id: 'gear', label: `Balls y Botica (${ownedBalls.length + ownedMeds.length})` },
              { id: 'decor', label: `Muebles y Vallas (${ownedFences.length + ownedProps.length + ownedInterior.length})` },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-extrabold whitespace-nowrap cursor-pointer border-2 transition-all ${
                tab === t.id
                  ? 'bg-[#ffd026] text-[#16182c] border-[#16182c] shadow'
                  : 'bg-[#121d4a] text-[#bfd3fa] border-[#2b4085] hover:bg-[#1a2966]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5">
          {/* 1. INGREDIENTS */}
          {tab === 'materials' && (
            <>
              {ownedMaterials.length === 0 ? (
                <div className="rounded-2xl bg-[#111c42] border-2 border-[#2f468c] p-8 text-center space-y-2">
                  <Sparkles className="w-8 h-8 text-[#ffd026] mx-auto" />
                  <div className="font-arcade text-lg font-bold">Tu despensa de ingredientes está vacía</div>
                  <p className="text-sm text-[#b8cef5] max-w-md mx-auto">
                    Envía a tus Pokémon en <strong>Expediciones de 1 min o 10 min reales</strong> desde su ficha para conseguir Trigo, Fresas, Caña de Azúcar y Hierbas.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {ownedMaterials.map((mat) => {
                    const qty = save.materialInventory[mat.id] || 0;
                    return (
                      <div
                        key={mat.id}
                        className="rounded-2xl bg-[#111c42] border-2 border-[#314891] p-4 flex items-center gap-3.5"
                      >
                        <div className="arcade-icon-box w-14 h-14 rounded-xl flex items-center justify-center shrink-0">
                          <MaterialPixelIcon materialId={mat.id} size={36} />
                        </div>
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="font-arcade text-base font-bold text-white truncate">
                            {mat.name}
                          </div>
                          <div className="text-xs font-num font-bold text-[#ffd026]">
                            Cantidad: ×{qty}
                          </div>
                          <div className="text-[11px] text-[#9eb5e6] truncate">{mat.description}</div>
                        </div>
                        <button
                          onClick={() => onSellMaterial(mat.id, 1)}
                          className="arcade-hud-btn rounded-xl px-3 py-2 text-[11px] font-extrabold text-[#ffd026] shrink-0 cursor-pointer"
                          title="Vender 1 unidad"
                        >
                          +{mat.sellPrice}m
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}

          {/* 2. FOOD & BAKERY */}
          {tab === 'food' && (
            <>
              {ownedFoods.length === 0 ? (
                <div className="rounded-2xl bg-[#111c42] border-2 border-[#2f468c] p-8 text-center space-y-3">
                  <div className="font-arcade text-lg font-bold">No tienes comida en el cofre</div>
                  <p className="text-sm text-[#b8cef5]">
                    Visita el <strong>edificio Tienda Valserena</strong> en tu granja para comprar bayas, o
                    hornea Pan Artesano, Infusiones y Tartas en tus talleres.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {ownedFoods.map((f) => {
                    const qty = save.foodInventory[f.id] || 0;
                    return (
                      <div
                        key={f.id}
                        className="rounded-2xl bg-[#111c42] border-2 border-[#314891] p-4 flex items-center gap-3.5"
                      >
                        <div className="arcade-icon-box w-14 h-14 rounded-xl flex items-center justify-center shrink-0">
                          <FoodPixelIcon foodId={f.id} size={36} />
                        </div>
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="font-arcade text-base font-bold text-white truncate">
                            {f.name}
                          </div>
                          <div className="text-xs font-num font-bold text-[#ffd026]">
                            En cofre: ×{qty}
                          </div>
                          <div className="text-[11px] text-[#9dd6ff]">
                            Saciedad +{f.hungerRestore} · Ánimo +{f.happinessBoost}
                          </div>
                        </div>
                        {f.sellPrice > 0 && (
                          <div className="flex flex-col gap-1 shrink-0">
                            <button
                              onClick={() => onSellFood(f.id, 1)}
                              className="arcade-hud-btn rounded-xl px-3 py-1.5 text-[11px] font-extrabold text-[#ffd026] cursor-pointer"
                              title="Vender 1 unidad"
                            >
                              +{f.sellPrice}m
                            </button>
                            {qty >= 5 && (
                              <button
                                onClick={() => onSellFood(f.id, 5)}
                                className="rounded-lg bg-[#1d2e66] hover:bg-[#273d85] border border-[#4461b8] px-2 py-1 text-[10px] font-bold text-[#86efac] cursor-pointer"
                                title="Vender 5 unidades"
                              >
                                ×5 (+{f.sellPrice * 5}m)
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}

          {/* 3. CLOTHING & ACCESSORIES */}
          {tab === 'clothing' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#1a1847] border-2 border-[#7c3aed] p-4">
                <div className="space-y-0.5">
                  <div className="font-arcade text-base font-bold text-[#f0abfc] flex items-center gap-2">
                    <Shirt className="w-4 h-4" />
                    <span>Armario de Ropa Pokémon</span>
                  </div>
                  <p className="text-xs text-[#ddd6fe]">
                    Para vestir a un Pokémon, toca al Pokémon en tu granja y elige una prenda en su ficha.
                  </p>
                </div>
                <span className="rounded-xl bg-[#0d1536] border border-[#7c3aed]/70 px-3 py-1.5 text-[11px] font-bold text-[#e9d5ff]">
                  {save.level >= FEATURE_UNLOCK_LEVELS.clothing_shop
                    ? 'Disponible en el edificio Tienda'
                    : `Boutique en Nv.${FEATURE_UNLOCK_LEVELS.clothing_shop}`}
                </span>
              </div>

              {ownedClothes.length === 0 && ownedAccessories.length === 0 ? (
                <div className="rounded-2xl bg-[#111c42] border-2 border-[#2f468c] p-8 text-center text-sm text-[#b8cef5]">
                  Aún no tienes prendas guardadas en el cofre. Desbloquea la Boutique de Ropa en{' '}
                  <strong className="text-[#ffd026]">Nivel {FEATURE_UNLOCK_LEVELS.clothing_shop}</strong> o fabrica accesorios en el Taller.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {ownedClothes.map((item) => {
                    const qty = save.clothingInventory[item.id] || 0;
                    const st = CLOTHING_STYLE_LABELS[item.style];
                    return (
                      <div
                        key={item.id}
                        className="rounded-2xl bg-[#111c42] border-2 border-[#314891] p-4 flex items-center gap-3.5"
                      >
                        <div className="arcade-icon-box w-14 h-14 rounded-xl flex items-center justify-center shrink-0">
                          <img
                            src={getClothingDataUrl(item.id)}
                            alt={item.name}
                            className="w-11 h-11 [image-rendering:pixelated]"
                          />
                        </div>
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="font-arcade text-sm font-bold text-white truncate">
                            {item.name}
                          </div>
                          <div className="flex items-center gap-1.5">
                            <span
                              className="rounded-md px-2 py-0.5 text-[10px] font-extrabold text-[#0f172a]"
                              style={{ background: st.color }}
                            >
                              {st.label}
                            </span>
                            <span className="text-xs font-num font-bold text-[#ffd026]">×{qty}</span>
                          </div>
                          <div className="text-[11px] text-[#9eb5e6]">
                            {CLOTHING_CATEGORY_LABELS[item.category]}
                          </div>
                        </div>
                      </div>
                    );
                  })}

                  {ownedAccessories.map((acc) => {
                    const qty = save.accessoryInventory[acc.id] || 0;
                    return (
                      <div
                        key={acc.id}
                        className="rounded-2xl bg-[#111c42] border-2 border-[#314891] p-4 flex items-center gap-3.5"
                      >
                        <div className="arcade-icon-box w-14 h-14 rounded-xl flex items-center justify-center shrink-0">
                          <span
                            className="w-7 h-7 rounded-full border-2 border-white shadow"
                            style={{ background: acc.badgeColor }}
                          />
                        </div>
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="font-arcade text-sm font-bold text-white truncate">
                            {acc.name}
                          </div>
                          <div className="text-xs font-num font-bold text-[#ffd026]">
                            ×{qty} · Confort +{acc.compatBonus}%
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* 4. POKEBALLS & MEDICINE */}
          {tab === 'gear' && (
            <div className="space-y-5">
              {ownedBalls.length === 0 && ownedMeds.length === 0 ? (
                <div className="rounded-2xl bg-[#111c42] border-2 border-[#2f468c] p-8 text-center text-sm text-[#b8cef5]">
                  No tienes Poké Balls ni pociones en el cofre. Visita las Tiendas para equiparte.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {ownedBalls.map((b) => (
                    <div
                      key={b.id}
                      className="rounded-2xl bg-[#111c42] border-2 border-[#314891] p-4 flex items-center gap-3.5"
                    >
                      <div className="arcade-icon-box w-14 h-14 rounded-xl flex items-center justify-center shrink-0">
                        <img
                          src={getBallDataUrl(b.id)}
                          alt={b.name}
                          className="w-10 h-10 [image-rendering:pixelated]"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="font-arcade text-base font-bold text-white truncate">{b.name}</div>
                        <div className="text-xs font-num font-bold text-[#ffd026]">
                          Bolsa: ×{save.ballInventory[b.id] || 0}
                        </div>
                      </div>
                    </div>
                  ))}

                  {ownedMeds.map((m) => (
                    <div
                      key={m.id}
                      className="rounded-2xl bg-[#111c42] border-2 border-[#314891] p-4 flex items-center gap-3.5"
                    >
                      <div className="arcade-icon-box w-14 h-14 rounded-xl flex items-center justify-center shrink-0">
                        <img
                          src={getMedicineDataUrl(m.id)}
                          alt={m.name}
                          className="w-10 h-10 [image-rendering:pixelated]"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="font-arcade text-base font-bold text-white truncate">{m.name}</div>
                        <div className="text-xs font-num font-bold text-[#ffd026]">
                          Botiquín: ×{save.medicineInventory[m.id] || 0}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* 5. FENCES, EXTERIOR & INTERIOR FURNITURE */}
          {tab === 'decor' && (
            <>
              {ownedFences.length === 0 && ownedProps.length === 0 && ownedInterior.length === 0 ? (
                <div className="rounded-2xl bg-[#111c42] border-2 border-[#2f468c] p-8 text-center text-sm text-[#b8cef5]">
                  No tienes vallas ni muebles guardados en stock. Puedes comprarlos en Tiendas o construir directamente desde el menú Construir.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {ownedFences.map((fen) => (
                    <div
                      key={fen.id}
                      className="rounded-2xl bg-[#111c42] border-2 border-[#314891] p-4 flex items-center gap-3.5"
                    >
                      <div className="arcade-icon-box w-14 h-14 rounded-xl flex items-center justify-center shrink-0">
                        <img
                          src={getFenceDataUrl(fen.id)}
                          alt={fen.name}
                          className="w-10 h-10 [image-rendering:pixelated]"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="font-arcade text-sm font-bold text-white truncate">{fen.name}</div>
                        <div className="text-xs font-num font-bold text-[#52e06b]">
                          Stock ×{save.fenceInventory[fen.id] || 0}
                        </div>
                      </div>
                    </div>
                  ))}

                  {ownedProps.map((prop) => (
                    <div
                      key={prop.id}
                      className="rounded-2xl bg-[#111c42] border-2 border-[#314891] p-4 flex items-center gap-3.5"
                    >
                      <div className="arcade-icon-box w-14 h-14 rounded-xl flex items-center justify-center shrink-0">
                        <img
                          src={getPropDataUrl(prop.id)}
                          alt={prop.name}
                          className="max-w-11 max-h-11 object-contain [image-rendering:pixelated]"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="font-arcade text-sm font-bold text-white truncate">{prop.name}</div>
                        <div className="text-xs font-num font-bold text-[#52e06b]">
                          Stock ×{save.decorInventory[prop.id] || 0}
                        </div>
                      </div>
                    </div>
                  ))}

                  {ownedInterior.map((it) => (
                    <div
                      key={it.id}
                      className="rounded-2xl bg-[#111c42] border-2 border-[#314891] p-4 flex items-center gap-3.5"
                    >
                      <div className="arcade-icon-box w-14 h-14 rounded-xl flex items-center justify-center shrink-0">
                        <img
                          src={getInteriorItemDataUrl(it.id)}
                          alt={it.name}
                          className="max-w-11 max-h-11 object-contain [image-rendering:pixelated]"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="font-arcade text-sm font-bold text-white truncate">{it.name}</div>
                        <div className="text-xs font-num font-bold text-[#7dd3fc]">
                          Casa ×{save.interiorInventory[it.id] || 0}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
