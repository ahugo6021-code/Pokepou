import React, { useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Coins,
  Home,
  Move,
  Palette,
  Trash2,
  X,
} from 'lucide-react';
import { FENCES, FURNITURE_COLORS, PROPS, TERRAINS } from '../../farm/catalog';
import { getFenceDataUrl, getPropDataUrl, getTerrainDataUrl } from '../../farm/pixelArt';
import type {
  ActiveToolMode,
  FarmSaveData,
  FurnitureColorId,
  PropCategory,
} from '../../farm/types';

type BuildTab = 'terrain' | 'fence' | PropCategory;

interface Props {
  save: FarmSaveData;
  activeTool: ActiveToolMode;
  pendingCost: number;
  hasChanges: boolean;
  onSelectTool: (tool: ActiveToolMode) => void;
  onEnterHouse?: () => void;
  onConfirmBuild: () => void;
  onCancelBuild: () => void;
}

const TABS: Array<{ id: BuildTab; label: string }> = [
  { id: 'facility', label: 'Edificios' },
  { id: 'terrain', label: 'Terrenos' },
  { id: 'fence', label: 'Vallas' },
  { id: 'furniture', label: 'Muebles' },
  { id: 'vegetation', label: 'Plantas' },
  { id: 'plush', label: 'Peluches' },
  { id: 'house', label: 'Casetas' },
];

export const BuildToolbar: React.FC<Props> = ({
  save,
  activeTool,
  pendingCost,
  hasChanges,
  onSelectTool,
  onEnterHouse,
  onConfirmBuild,
  onCancelBuild,
}) => {
  const [tab, setTab] = useState<BuildTab>('facility');
  const [collapsed, setCollapsed] = useState(false);
  const [selectedColor, setSelectedColor] = useState<FurnitureColorId>('default');

  const isMove = activeTool.kind === 'move';
  const isRemove = activeTool.kind === 'remove';
  const overBudget = pendingCost > save.coins;
  const remainingCoins = save.coins - pendingCost;

  const showColorStrip =
    !isMove &&
    !isRemove &&
    (tab === 'furniture' || tab === 'plush' || tab === 'house' || tab === 'vegetation');

  const activeLabel = isMove
    ? 'Mover'
    : isRemove
    ? 'Retirar'
    : activeTool.kind === 'terrain'
    ? TERRAINS.find((t) => t.id === activeTool.terrainId)?.name || 'Terreno'
    : activeTool.kind === 'fence'
    ? FENCES.find((f) => f.id === activeTool.fenceId)?.name || 'Valla'
    : activeTool.kind === 'prop'
    ? PROPS.find((p) => p.id === activeTool.propId)?.name || 'Construcción'
    : 'Construir';

  const handleColorPick = (cid: FurnitureColorId) => {
    setSelectedColor(cid);
    if (activeTool.kind === 'prop') {
      onSelectTool({ kind: 'prop', propId: activeTool.propId, colorId: cid });
    }
  };

  return (
    <div className="fixed bottom-2.5 left-1/2 -translate-x-1/2 z-30 w-[min(95vw,900px)] flex flex-col items-center pointer-events-none">
      {/* Compact Floating Action Pill Bar (Always reachable, even when collapsed!) */}
      <div className="pointer-events-auto mb-1.5 flex flex-wrap items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-full bg-[#10183a]/95 border-2 border-[#2d4388] shadow-xl">
        <button
          onClick={() => setCollapsed((c) => !c)}
          className="px-2.5 py-1 rounded-full bg-[#1a285c] hover:bg-[#24387d] border border-[#3f5ab0] text-[11px] font-extrabold text-[#dbe8ff] flex items-center gap-1 cursor-pointer"
          title={collapsed ? 'Mostrar catálogo de construcción' : 'Ocultar catálogo para ver mejor el mapa'}
        >
          {collapsed ? (
            <>
              <ChevronUp className="w-3.5 h-3.5 text-[#ffd026]" />
              <span>Catálogo · {activeLabel}</span>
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
          onClick={onConfirmBuild}
          disabled={overBudget}
          className={`px-3 py-1 rounded-full text-[11px] font-extrabold flex items-center gap-1 cursor-pointer shadow transition-all ${
            overBudget
              ? 'bg-rose-950/90 text-rose-300 border border-rose-500/70 opacity-75 cursor-not-allowed'
              : 'arcade-btn-green'
          }`}
          title={
            overBudget
              ? 'No tienes suficientes monedas. Retira algún objeto o pulsa ✕.'
              : 'Confirmar y pagar los cambios realizados'
          }
        >
          <Check className="w-3.5 h-3.5 stroke-[3]" />
          <span>{pendingCost > 0 ? `Listo (-${pendingCost})` : hasChanges ? 'Listo' : 'Listo'}</span>
        </button>

        <button
          onClick={onCancelBuild}
          aria-label="Salir sin guardar cambios"
          title="Salir del modo construcción sin cobrar nada"
          className="w-7 h-7 rounded-full bg-[#241226] hover:bg-[#e53935] border-2 border-[#f87171]/70 text-rose-200 hover:text-white flex items-center justify-center cursor-pointer transition-colors"
        >
          <X className="w-3.5 h-3.5 stroke-[3]" />
        </button>
      </div>

      {/* Main Clean Construction Dock */}
      {!collapsed && (
        <div className="pointer-events-auto arcade-window w-full rounded-2xl text-white overflow-hidden shadow-2xl">
          {/* Row 1: Category Tabs + Tools (Mover / Retirar / Mi Casa) */}
          <div className="flex items-center justify-between gap-2 px-3 py-2 border-b border-[#253673] bg-[#131d47]">
            <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
              {TABS.map((t) => {
                const active = tab === t.id && !isMove && !isRemove;
                return (
                  <button
                    key={t.id}
                    onClick={() => {
                      setTab(t.id);
                      if (t.id === 'terrain') {
                        onSelectTool({ kind: 'terrain', terrainId: TERRAINS[0].id });
                      } else if (t.id === 'fence') {
                        onSelectTool({ kind: 'fence', fenceId: FENCES[0].id });
                      } else {
                        const firstProp = PROPS.find((p) => p.category === t.id);
                        if (firstProp) {
                          onSelectTool({
                            kind: 'prop',
                            propId: firstProp.id,
                            colorId: selectedColor,
                          });
                        }
                      }
                    }}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold whitespace-nowrap cursor-pointer border transition-colors ${
                      active
                        ? 'bg-[#ffd026] text-[#14182e] border-[#fef08a] shadow-sm'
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
                className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold flex items-center gap-1 whitespace-nowrap cursor-pointer border transition-colors ${
                  isMove
                    ? 'bg-[#38bdf8] text-[#0b1329] border-white shadow-sm'
                    : 'bg-[#0b122e] text-white border-[#263875] hover:bg-[#1a285c]'
                }`}
                title="Mueve cualquier edificio (incluidos Mi Casa y la Tienda), árbol o mueble"
              >
                <Move className="w-3.5 h-3.5" />
                <span>Mover</span>
              </button>

              <button
                onClick={() => onSelectTool({ kind: 'remove' })}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold flex items-center gap-1 whitespace-nowrap cursor-pointer border transition-colors ${
                  isRemove
                    ? 'bg-[#e53935] text-white border-white shadow-sm'
                    : 'bg-[#0b122e] text-[#fca5a5] border-[#263875] hover:bg-[#2a162c]'
                }`}
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Retirar</span>
              </button>

              {onEnterHouse && (
                <button
                  onClick={onEnterHouse}
                  className="px-2.5 py-1 rounded-lg text-[11px] font-extrabold flex items-center gap-1 whitespace-nowrap cursor-pointer border bg-[#261952] text-[#e9d5ff] border-[#7c3aed]/80 hover:bg-[#362375]"
                  title="Entrar a decorar el interior de Mi Casa"
                >
                  <Home className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Interior</span>
                </button>
              )}
            </div>
          </div>

          {/* Row 2: Contextual Hint OR Color Palette Swatches */}
          <div className="px-3 py-1.5 bg-[#0b122e] border-b border-[#223269] flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <span className="font-semibold text-[#b8ccf5] truncate">
              {isMove
                ? activeTool.pickedUid
                  ? '📍 Toca una casilla libre para colocar el edificio o mueble.'
                  : '✋ Toca cualquier edificio (incluso Mi Casa o la Tienda), árbol o mueble para moverlo gratis.'
                : isRemove
                ? '🗑️ Toca cualquier mueble, valla o terreno para retirarlo (no se cobra hasta pulsar Listo).'
                : tab === 'terrain' || tab === 'fence'
                ? '🖌️ Toca o arrastra para pintar · Nada se cobra hasta que pulses "Listo".'
                : '✨ Toca una casilla libre para colocar · Nada se cobra hasta que pulses "Listo".'}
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

          {/* Row 3: Clean Horizontal Item Strip */}
          {!isMove && !isRemove && (
            <div className="flex items-center gap-1.5 px-3 py-2 overflow-x-auto bg-[#0f1738]">
              {tab === 'terrain' &&
                TERRAINS.map((ter) => {
                  const selected = activeTool.kind === 'terrain' && activeTool.terrainId === ter.id;
                  return (
                    <button
                      key={ter.id}
                      onClick={() => onSelectTool({ kind: 'terrain', terrainId: ter.id })}
                      className={`shrink-0 w-22 rounded-xl p-1.5 border-2 text-center transition-all cursor-pointer ${
                        selected
                          ? 'border-[#ffd026] bg-[#213370] shadow-md'
                          : 'border-[#253670] bg-[#0b112b] hover:border-[#4b67bd]'
                      }`}
                    >
                      <div className="h-8 flex items-center justify-center mb-1">
                        <img
                          src={getTerrainDataUrl(ter.id)}
                          alt={ter.name}
                          className="w-7 h-7 rounded border border-black/40 [image-rendering:pixelated]"
                        />
                      </div>
                      <div className="text-[10px] font-bold truncate text-white">{ter.name}</div>
                      <div className="text-[10px] font-num font-bold text-[#ffd026]">{ter.pricePerTile} 🪙</div>
                    </button>
                  );
                })}

              {tab === 'fence' &&
                FENCES.map((fen) => {
                  const selected = activeTool.kind === 'fence' && activeTool.fenceId === fen.id;
                  const stock = save.fenceInventory[fen.id] || 0;
                  return (
                    <button
                      key={fen.id}
                      onClick={() => onSelectTool({ kind: 'fence', fenceId: fen.id })}
                      className={`shrink-0 w-22 rounded-xl p-1.5 border-2 text-center transition-all cursor-pointer ${
                        selected
                          ? 'border-[#ffd026] bg-[#213370] shadow-md'
                          : 'border-[#253670] bg-[#0b112b] hover:border-[#4b67bd]'
                      }`}
                    >
                      <div className="h-8 flex items-center justify-center mb-1">
                        <img
                          src={getFenceDataUrl(fen.id)}
                          alt={fen.name}
                          className="w-7 h-7 [image-rendering:pixelated]"
                        />
                      </div>
                      <div className="text-[10px] font-bold truncate text-white">{fen.name}</div>
                      <div className="text-[10px] font-num font-bold">
                        {stock > 0 ? (
                          <span className="text-[#52e06b]">×{stock}</span>
                        ) : (
                          <span className="text-[#ffd026]">{fen.price} 🪙</span>
                        )}
                      </div>
                    </button>
                  );
                })}

              {tab !== 'terrain' &&
                tab !== 'fence' &&
                [...PROPS.filter((p) => p.category === tab)]
                  .sort((a, b) => {
                    if (tab !== 'facility') return 0;
                    const rankProp = (p: (typeof PROPS)[number]) => {
                      const placed = Boolean(p.uniqueFacility && save.objects.some((o) => o.propId === p.id));
                      const locked = Boolean(!placed && p.requiredLevel && save.level < p.requiredLevel);
                      const reqCur = !placed && !locked && (p.requiredLevel ?? 1) === save.level;
                      if (reqCur) return 0;
                      if (!placed && !locked) return 1;
                      if (placed) return 2;
                      return 3;
                    };
                    return rankProp(a) - rankProp(b);
                  })
                  .map((prop) => {
                  const selected = activeTool.kind === 'prop' && activeTool.propId === prop.id;
                  const stock = save.decorInventory[prop.id] || 0;
                  const alreadyPlaced = Boolean(
                    prop.uniqueFacility && save.objects.some((o) => o.propId === prop.id)
                  );
                  const lockedByLevel = Boolean(
                    !alreadyPlaced && prop.requiredLevel && save.level < prop.requiredLevel && stock <= 0
                  );
                  const requiredToLevelUp = Boolean(
                    tab === 'facility' &&
                      !alreadyPlaced &&
                      !lockedByLevel &&
                      (prop.requiredLevel ?? 1) === save.level
                  );
                  const previewColor = showColorStrip ? selectedColor : 'default';
                  return (
                    <button
                      key={prop.id}
                      onClick={() => {
                        if (alreadyPlaced) {
                          onSelectTool({ kind: 'move', pickedUid: null });
                        } else {
                          onSelectTool({
                            kind: 'prop',
                            propId: prop.id,
                            colorId: previewColor,
                          });
                        }
                      }}
                      className={`shrink-0 w-24 rounded-xl p-1.5 border-2 text-center transition-all cursor-pointer ${
                        lockedByLevel
                          ? 'border-[#223269] bg-[#090e22] opacity-70'
                          : alreadyPlaced
                          ? 'border-[#38bdf8]/75 bg-[#122652] hover:border-[#ffd026]'
                          : selected
                          ? 'border-[#ffd026] bg-[#213370] shadow-md'
                          : requiredToLevelUp
                          ? 'border-[#f59e0b]/85 bg-[#1f264f] hover:border-[#ffd026]'
                          : 'border-[#253670] bg-[#0b112b] hover:border-[#4b67bd]'
                      }`}
                    >
                      <div className="h-8 flex items-center justify-center mb-1 relative">
                        <img
                          src={getPropDataUrl(prop.id, previewColor)}
                          alt={prop.name}
                          className="max-h-8 max-w-8 object-contain [image-rendering:pixelated]"
                        />
                        {lockedByLevel && (
                          <span className="absolute -top-1 -right-1 rounded bg-[#e53935] text-white text-[8px] font-extrabold px-1 py-0.5">
                            Nv.{prop.requiredLevel}
                          </span>
                        )}
                        {requiredToLevelUp && (
                          <span className="absolute -top-1 -right-1 rounded bg-[#ffd026] text-[#111b40] text-[8px] font-black px-1 py-0.5">
                            Req. Nv.{save.level}
                          </span>
                        )}
                        {alreadyPlaced && (
                          <span className="absolute -top-1 -right-1 rounded bg-[#38bdf8] text-[#09132b] text-[8px] font-extrabold px-1 py-0.5">
                            En mapa
                          </span>
                        )}
                      </div>
                      <div className="text-[10px] font-bold truncate text-white">{prop.name}</div>
                      <div className="text-[10px] font-num font-bold">
                        {alreadyPlaced ? (
                          <span className="text-[#7dd3fc]">Mover</span>
                        ) : stock > 0 ? (
                          <span className="text-[#52e06b]">×{stock}</span>
                        ) : lockedByLevel ? (
                          <span className="text-[#ff9c9c]">Bloqueado</span>
                        ) : (
                          <span className="text-[#ffd026]">{prop.price} 🪙</span>
                        )}
                      </div>
                    </button>
                  );
                })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
