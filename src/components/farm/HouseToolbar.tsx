import React, { useState } from 'react';
import {
  ArrowLeft,
  Check,
  ChevronDown,
  ChevronUp,
  Coins,
  Hammer,
  Heart,
  Home,
  Move,
  Palette,
  Trash2,
  X,
} from 'lucide-react';
import {
  FURNITURE_COLORS,
  HOUSE_FLOORS,
  HOUSE_WALLS,
  INTERIOR_ITEMS,
} from '../../farm/catalog';
import {
  getHouseFloorDataUrl,
  getHouseWallDataUrl,
  getInteriorItemDataUrl,
} from '../../farm/interiorArt';
import type {
  FarmSaveData,
  FurnitureColorId,
  HouseFloorId,
  HouseToolMode,
  HouseWallId,
  InteriorCategory,
} from '../../farm/types';
import { PokemonThumb } from './PokemonThumb';

interface Props {
  save: FarmSaveData;
  houseTool: HouseToolMode;
  isDecorating: boolean;
  pendingCost: number;
  hasChanges: boolean;
  onStartDecorate: () => void;
  onConfirmDecorate: () => void;
  onCancelDecorate: () => void;
  onSelectTool: (tool: HouseToolMode) => void;
  onSelectFloor: (id: HouseFloorId) => void;
  onSelectWall: (id: HouseWallId) => void;
  onSetMascot: (petUid: string | null) => void;
  onExitHouse: () => void;
}

type DockTab = 'floors' | 'walls' | InteriorCategory;

const TABS: Array<{ id: DockTab; label: string }> = [
  { id: 'living', label: 'Sala' },
  { id: 'bedroom', label: 'Dormitorio' },
  { id: 'kitchen', label: 'Cocina' },
  { id: 'bathroom', label: 'Baño' },
  { id: 'decor', label: 'Decoración' },
  { id: 'floors', label: 'Suelos' },
  { id: 'walls', label: 'Paredes' },
];

export const HouseToolbar: React.FC<Props> = ({
  save,
  houseTool,
  isDecorating,
  pendingCost,
  hasChanges,
  onStartDecorate,
  onConfirmDecorate,
  onCancelDecorate,
  onSelectTool,
  onSelectFloor,
  onSelectWall,
  onSetMascot,
  onExitHouse,
}) => {
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [tab, setTab] = useState<DockTab>('living');
  const [selectedColor, setSelectedColor] = useState<FurnitureColorId>('default');
  const [showMascotPicker, setShowMascotPicker] = useState(false);

  const overBudget = pendingCost > save.coins;
  const remainingCoins = save.coins - pendingCost;
  const currentMascot = save.house.mascotPetUid
    ? save.pokemon.find((p) => p.uid === save.house.mascotPetUid) || null
    : null;

  const isMove = houseTool.kind === 'move';
  const isRemove = houseTool.kind === 'remove';
  const showColorStrip = !isMove && !isRemove && tab !== 'floors' && tab !== 'walls';

  const handleColorPick = (cid: FurnitureColorId) => {
    setSelectedColor(cid);
    if (houseTool.kind === 'place') {
      onSelectTool({ kind: 'place', itemId: houseTool.itemId, colorId: cid });
    }
  };

  return (
    <>
      {/* Top-Left Compact House Header Bar */}
      <div className="fixed top-2.5 left-2.5 z-20 flex flex-wrap items-center gap-1.5 rounded-xl bg-[#131d47]/95 border-2 border-[#0b1024] px-3 py-1.5 shadow-xl text-white">
        <div className="flex items-center gap-1.5 pr-1">
          <Home className="w-4 h-4 text-[#ffd026]" />
          <span className="font-arcade text-sm font-bold">Mi Casa</span>
          <span className="rounded bg-[#0a1029] px-2 py-0.5 text-[11px] font-num font-bold text-[#9fc2ff]">
            {save.house.items.length} muebles
          </span>
        </div>

        <div className="flex items-center gap-1 rounded bg-[#0a1029] px-2 py-0.5 text-xs font-num font-extrabold text-[#ffd026]">
          <Coins className="w-3.5 h-3.5" />
          <span>{save.coins}</span>
        </div>

        <button
          onClick={() => setShowMascotPicker(true)}
          className="rounded-lg text-xs font-extrabold px-2.5 py-1 flex items-center gap-1.5 cursor-pointer border-2 bg-[#2d1a4d] hover:bg-[#3f246b] text-[#f5d0fe] border-[#a855f7]/80 transition-colors"
          title="Elegir qué Pokémon vive dentro de tu casa (hábitat 100% ideal)"
        >
          <Heart className="w-3.5 h-3.5 text-[#f472b6]" />
          <span>{currentMascot ? `Mascota: ${currentMascot.nickname}` : 'Elegir Mascota'}</span>
        </button>

        {!isDecorating && (
          <button
            onClick={() => {
              setDockCollapsed(false);
              onStartDecorate();
            }}
            className="arcade-btn-gold rounded-lg text-xs font-extrabold px-2.5 py-1 flex items-center gap-1.5 cursor-pointer"
          >
            <Hammer className="w-3.5 h-3.5" />
            <span>Decorar</span>
          </button>
        )}

        <button
          onClick={() => {
            if (isDecorating) onCancelDecorate();
            onExitHouse();
          }}
          className="arcade-btn-green rounded-lg text-xs font-extrabold px-2.5 py-1 flex items-center gap-1 cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Salir</span>
        </button>
      </div>

      {/* House Mascot Picker Modal */}
      {showMascotPicker && (
        <div
          className="fixed inset-0 z-45 bg-[#060a1c]/75 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setShowMascotPicker(false)}
        >
          <div
            className="arcade-window w-full max-w-md max-h-[82%] rounded-2xl flex flex-col overflow-hidden text-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3 bg-[#19255a] border-b-2 border-[#0b1024] flex items-center justify-between gap-2 shrink-0">
              <div className="min-w-0">
                <h3 className="font-arcade text-base font-extrabold text-[#ffd026] flex items-center gap-1.5">
                  <Home className="w-4 h-4" />
                  <span>Mascota de Mi Casa</span>
                </h3>
                <p className="text-[11px] text-[#b8ccf5]">
                  Vivirá dentro de tu casa, no saldrá fuera y su hábitat será siempre 100% ideal.
                </p>
              </div>
              <button
                onClick={() => setShowMascotPicker(false)}
                className="w-8 h-8 rounded-xl bg-[#0e1636] border-2 border-[#2c4382] hover:border-[#ffd026] flex items-center justify-center cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto p-3 space-y-2 bg-[#10183a]">
              {currentMascot && (
                <button
                  onClick={() => {
                    onSetMascot(null);
                    setShowMascotPicker(false);
                  }}
                  className="w-full rounded-xl bg-rose-950/60 hover:bg-rose-900/70 border-2 border-rose-400/60 px-3 py-2 text-xs font-extrabold text-rose-100 flex items-center justify-between cursor-pointer"
                >
                  <span>🌿 Devolver a {currentMascot.nickname} a la granja</span>
                  <span className="text-[10px] opacity-80">Quitar de casa</span>
                </button>
              )}

              {save.pokemon.length === 0 ? (
                <div className="text-center py-6 text-xs text-[#9eb5e6]">
                  Aún no tienes Pokémon en tu santuario.
                </div>
              ) : (
                save.pokemon.map((pet) => {
                  const isCurrent = save.house.mascotPetUid === pet.uid;
                  const busy = Boolean(
                    pet.expedition ||
                      save.socialNursery?.petUids.includes(pet.uid) ||
                      save.hotelBreeding?.parentAUid === pet.uid ||
                      save.hotelBreeding?.parentBUid === pet.uid
                  );
                  return (
                    <button
                      key={pet.uid}
                      disabled={busy}
                      onClick={() => {
                        onSetMascot(pet.uid);
                        setShowMascotPicker(false);
                      }}
                      className={`w-full rounded-xl p-2.5 border-2 flex items-center justify-between gap-2.5 text-left transition-all ${
                        isCurrent
                          ? 'border-[#ffd026] bg-[#213370]'
                          : busy
                          ? 'border-[#223061] bg-[#0b1026] opacity-55 cursor-not-allowed'
                          : 'border-[#273a78] bg-[#0d1536] hover:border-[#60a5fa] cursor-pointer'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-10 h-10 rounded-xl bg-[#090f26] border border-[#2c4382] flex items-center justify-center shrink-0">
                          <PokemonThumb dex={pet.dex} isShiny={pet.isShiny} size={36} />
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs font-extrabold text-white truncate">
                            {pet.isShiny ? '★ ' : ''}
                            {pet.nickname}
                          </div>
                          <div className="text-[10.5px] text-[#9eb5e6]">
                            {busy
                              ? 'Ocupado (expedición/hotel/guardería)'
                              : isCurrent
                              ? '🏠 Vive en Mi Casa · Hábitat 100% ideal'
                              : `Vínculo ${Math.round(pet.bond)} · Hábitat actual ${Math.round(pet.compatibilityScore)}%`}
                          </div>
                        </div>
                      </div>
                      <span
                        className={`px-2.5 py-1 rounded-lg text-[10.5px] font-extrabold shrink-0 ${
                          isCurrent
                            ? 'bg-[#ffd026] text-[#14182e]'
                            : 'bg-[#1c2d66] text-[#dbe8ff]'
                        }`}
                      >
                        {isCurrent ? 'En casa' : 'Elegir'}
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* Bottom Interior Customization Dock (Deferred Payment: nothing charged until "Listo"!) */}
      {isDecorating && (
        <div className="fixed bottom-2.5 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center w-[min(95vw,880px)] pointer-events-none">
          {/* Compact Checkout & Collapse Pill */}
          <div className="pointer-events-auto mb-1.5 flex flex-wrap items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-full bg-[#10183a]/95 border-2 border-[#2d4388] shadow-xl">
            <button
              onClick={() => setDockCollapsed((c) => !c)}
              className="px-2.5 py-1 rounded-full bg-[#1a285c] hover:bg-[#24387d] border border-[#3f5ab0] text-[11px] font-extrabold text-[#dbe8ff] flex items-center gap-1 cursor-pointer"
            >
              {dockCollapsed ? (
                <>
                  <ChevronUp className="w-3.5 h-3.5 text-[#ffd026]" />
                  <span>Mostrar catálogo</span>
                </>
              ) : (
                <>
                  <ChevronDown className="w-3.5 h-3.5 text-[#ffd026]" />
                  <span>Ocultar</span>
                </>
              )}
            </button>

            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#090f26] border border-[#243773] text-[11px] font-num font-extrabold">
              <Coins className="w-3.5 h-3.5 text-[#ffd026]" />
              <span className="text-[#ffd026]">{save.coins}</span>
              {pendingCost > 0 && (
                <span
                  className={`pl-1.5 border-l border-white/15 ${
                    overBudget ? 'text-[#f87171]' : 'text-[#7dd3fc]'
                  }`}
                >
                  -{pendingCost} ({overBudget ? `Faltan ${pendingCost - save.coins}` : `Quedan ${remainingCoins}`})
                </span>
              )}
            </div>

            <button
              onClick={onConfirmDecorate}
              disabled={overBudget}
              className={`px-3 py-1 rounded-full text-[11px] font-extrabold flex items-center gap-1 cursor-pointer shadow ${
                overBudget
                  ? 'bg-rose-950/90 text-rose-300 border border-rose-500/70 opacity-75 cursor-not-allowed'
                  : 'arcade-btn-green'
              }`}
            >
              <Check className="w-3.5 h-3.5 stroke-[3]" />
              <span>{pendingCost > 0 ? `Listo (-${pendingCost})` : hasChanges ? 'Listo' : 'Listo'}</span>
            </button>

            <button
              onClick={onCancelDecorate}
              aria-label="Cancelar decoración"
              title="Salir de decorar sin cobrar nada"
              className="w-7 h-7 rounded-full bg-[#241226] hover:bg-[#e53935] border-2 border-[#f87171]/70 text-rose-200 hover:text-white flex items-center justify-center cursor-pointer transition-colors"
            >
              <X className="w-3.5 h-3.5 stroke-[3]" />
            </button>
          </div>

          {!dockCollapsed && (
            <div className="pointer-events-auto arcade-window w-full rounded-2xl text-white overflow-hidden shadow-2xl">
              {/* Row 1: Category Tabs + Move / Remove */}
              <div className="flex items-center justify-between gap-2 px-3 py-2 border-b border-[#253673] bg-[#131d47]">
                <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
                  {TABS.map((t) => {
                    const active = tab === t.id && !isMove && !isRemove;
                    return (
                      <button
                        key={t.id}
                        onClick={() => {
                          setTab(t.id);
                          if (t.id !== 'floors' && t.id !== 'walls') {
                            const firstItem = INTERIOR_ITEMS.find((it) => it.category === t.id);
                            if (firstItem) {
                              onSelectTool({
                                kind: 'place',
                                itemId: firstItem.id,
                                colorId: selectedColor,
                              });
                            }
                          }
                        }}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold whitespace-nowrap cursor-pointer border transition-colors ${
                          active
                            ? 'bg-[#ffd026] text-[#14182e] border-[#fef08a]'
                            : 'bg-[#0b122e] text-[#b4c8f2] border-[#263875] hover:bg-[#1a285c] hover:text-white'
                        }`}
                      >
                        {t.label}
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center gap-1 shrink-0 pl-2 border-l border-[#283a7a]">
                  <button
                    onClick={() => onSelectTool({ kind: 'move', pickedUid: null })}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold flex items-center gap-1 cursor-pointer border ${
                      isMove
                        ? 'bg-[#38bdf8] text-[#0b1329] border-white'
                        : 'bg-[#0b122e] text-white border-[#263875] hover:bg-[#1a285c]'
                    }`}
                  >
                    <Move className="w-3.5 h-3.5" />
                    <span>Mover</span>
                  </button>
                  <button
                    onClick={() => onSelectTool({ kind: 'remove' })}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold flex items-center gap-1 cursor-pointer border ${
                      isRemove
                        ? 'bg-[#e53935] text-white border-white'
                        : 'bg-[#0b122e] text-[#fca5a5] border-[#263875] hover:bg-[#2a162c]'
                    }`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Retirar</span>
                  </button>
                </div>
              </div>

              {/* Row 2: Hint + 12-Color Furniture Swatches */}
              <div className="px-3 py-1.5 bg-[#0b122e] border-b border-[#223269] flex flex-wrap items-center justify-between gap-2 text-[11px]">
                <span className="font-semibold text-[#b8ccf5] truncate">
                  {isMove
                    ? '✋ Toca un mueble y luego su nueva casilla.'
                    : isRemove
                    ? '🗑️ Toca un mueble para retirarlo.'
                    : tab === 'floors' || tab === 'walls'
                    ? '🎨 Prueba suelos y paredes libremente · Solo se cobra al pulsar "Listo".'
                    : '✨ Elige color y toca dentro de la casa · Solo se cobra al pulsar "Listo".'}
                </span>

                {showColorStrip && (
                  <div className="flex items-center gap-1 shrink-0">
                    <Palette className="w-3.5 h-3.5 text-[#ffd026] mr-0.5" />
                    {FURNITURE_COLORS.map((col) => {
                      const isSel = selectedColor === col.id;
                      return (
                        <button
                          key={col.id}
                          type="button"
                          onClick={() => handleColorPick(col.id)}
                          title={`Color: ${col.name}`}
                          className={`w-4.5 h-4.5 rounded-full border-2 cursor-pointer transition-transform ${
                            isSel
                              ? 'border-white scale-120 ring-2 ring-[#ffd026]'
                              : 'border-black/60 hover:scale-110'
                          }`}
                          style={{ backgroundColor: col.hex }}
                        />
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Row 3: Item Strip */}
              {!isMove && !isRemove && (
                <div className="p-2 flex items-center gap-1.5 overflow-x-auto bg-[#0f1738]">
                  {tab === 'floors' &&
                    HOUSE_FLOORS.map((fl) => {
                      const unlocked = save.house.unlockedFloors.includes(fl.id);
                      const active = save.house.floorId === fl.id;
                      return (
                        <button
                          key={fl.id}
                          onClick={() => onSelectFloor(fl.id)}
                          className={`shrink-0 w-22 rounded-xl p-1.5 border-2 flex flex-col items-center gap-1 cursor-pointer transition-all ${
                            active
                              ? 'border-[#ffd026] bg-[#213370]'
                              : 'border-[#253670] bg-[#0b112b] hover:border-[#4b67bd]'
                          }`}
                        >
                          <img
                            src={getHouseFloorDataUrl(fl.id)}
                            alt={fl.name}
                            className="w-8 h-8 rounded-md border border-black/40 [image-rendering:pixelated]"
                          />
                          <span className="text-[10px] font-bold truncate w-full text-center">{fl.name}</span>
                          <span className="text-[10px] font-num font-extrabold text-[#ffd026]">
                            {active ? 'Activo' : unlocked ? 'Usar' : `${fl.price} 🪙`}
                          </span>
                        </button>
                      );
                    })}

                  {tab === 'walls' &&
                    HOUSE_WALLS.map((wl) => {
                      const unlocked = save.house.unlockedWalls.includes(wl.id);
                      const active = save.house.wallId === wl.id;
                      return (
                        <button
                          key={wl.id}
                          onClick={() => onSelectWall(wl.id)}
                          className={`shrink-0 w-22 rounded-xl p-1.5 border-2 flex flex-col items-center gap-1 cursor-pointer transition-all ${
                            active
                              ? 'border-[#ffd026] bg-[#213370]'
                              : 'border-[#253670] bg-[#0b112b] hover:border-[#4b67bd]'
                          }`}
                        >
                          <img
                            src={getHouseWallDataUrl(wl.id)}
                            alt={wl.name}
                            className="w-8 h-8 rounded-md object-cover border border-black/40 [image-rendering:pixelated]"
                          />
                          <span className="text-[10px] font-bold truncate w-full text-center">{wl.name}</span>
                          <span className="text-[10px] font-num font-extrabold text-[#ffd026]">
                            {active ? 'Activa' : unlocked ? 'Usar' : `${wl.price} 🪙`}
                          </span>
                        </button>
                      );
                    })}

                  {tab !== 'floors' &&
                    tab !== 'walls' &&
                    INTERIOR_ITEMS.filter((it) => it.category === tab).map((item) => {
                      const stock = save.interiorInventory[item.id] || 0;
                      const active = houseTool.kind === 'place' && houseTool.itemId === item.id;
                      return (
                        <button
                          key={item.id}
                          onClick={() =>
                            onSelectTool({
                              kind: 'place',
                              itemId: item.id,
                              colorId: selectedColor,
                            })
                          }
                          className={`shrink-0 w-22 rounded-xl p-1.5 border-2 flex flex-col items-center gap-1 cursor-pointer transition-all ${
                            active
                              ? 'border-[#ffd026] bg-[#213370]'
                              : 'border-[#253670] bg-[#0b112b] hover:border-[#4b67bd]'
                          }`}
                        >
                          <div className="w-8 h-8 flex items-center justify-center">
                            <img
                              src={getInteriorItemDataUrl(item.id, selectedColor)}
                              alt={item.name}
                              className="max-w-8 max-h-8 object-contain [image-rendering:pixelated]"
                            />
                          </div>
                          <span className="text-[10px] font-bold truncate w-full text-center">{item.name}</span>
                          <span
                            className={`text-[10px] font-num font-extrabold ${
                              stock > 0 ? 'text-[#52e06b]' : 'text-[#ffd026]'
                            }`}
                          >
                            {stock > 0 ? `×${stock}` : `${item.price} 🪙`}
                          </span>
                        </button>
                      );
                    })}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </>
  );
};
