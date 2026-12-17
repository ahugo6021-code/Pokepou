import React, { useEffect, useRef, useState } from 'react';
import { WARDROBE_CATALOG } from '../../pokemate/catalog';
import { drawFallbackPixelPet, drawWardrobeLayers } from '../../pokemate/pixelArt';
import { getCachedPokemonImage } from '../../pokemate/spriteLoader';
import type { PokemateSave, WardrobeSlot } from '../../pokemate/types';

interface WardrobePanelProps {
  save: PokemateSave;
  onBuyOrEquip: (itemId: string) => void;
  onUnequipSlot: (slot: WardrobeSlot) => void;
  onAdjustFit: (patch: { offsetX?: number; offsetY?: number; scale?: number }) => void;
}

const SLOTS: Array<{ id: WardrobeSlot; label: string; emoji: string }> = [
  { id: 'hat', label: 'Gorros', emoji: '🎩' },
  { id: 'glasses', label: 'Gafas', emoji: '🕶️' },
  { id: 'neck', label: 'Cuello', emoji: '🧣' },
  { id: 'outfit', label: 'Trajes', emoji: '👕' },
];

export const WardrobePanel: React.FC<WardrobePanelProps> = ({
  save,
  onBuyOrEquip,
  onUnequipSlot,
  onAdjustFit,
}) => {
  const [slot, setSlot] = useState<WardrobeSlot>('hat');
  const previewRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = previewRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    const render = () => {
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = '#1b2957';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = '#253875';
      ctx.fillRect(0, 125, canvas.width, 55);

      const cx = canvas.width / 2;
      const cy = 104;
      const img = getCachedPokemonImage(save.pet.dex, save.pet.shiny);
      if (img && img.complete && img.naturalWidth > 0) {
        ctx.drawImage(img, cx - 54, cy - 54, 108, 108);
      } else {
        drawFallbackPixelPet(ctx, cx, cy, 102, '#ffd026');
      }
      drawWardrobeLayers(ctx, cx, cy, 108, save.wardrobe);
      raf = requestAnimationFrame(render);
    };
    raf = requestAnimationFrame(render);
    return () => cancelAnimationFrame(raf);
  }, [save.pet.dex, save.pet.shiny, save.wardrobe]);

  const items = WARDROBE_CATALOG.filter((i) => i.slot === slot);

  return (
    <div className="flex flex-col h-full rounded-2xl border-[3px] border-[#0b1024] bg-[#141f42] shadow-[0_6px_0_#0b1024] overflow-hidden">
      <div className="px-3.5 py-2.5 bg-[#1b2957] border-b-[3px] border-[#0b1024] flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          {SLOTS.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setSlot(s.id)}
              className={`px-3 py-1.5 rounded-lg border-2 border-[#0b1024] font-arcade text-xs sm:text-sm cursor-pointer ${
                slot === s.id
                  ? 'bg-[#ffd026] text-[#0b1024] shadow-[0_3px_0_#9a6f00]'
                  : 'bg-[#0e1736] text-slate-200 hover:bg-[#223266]'
              }`}
            >
              {s.emoji} {s.label}
            </button>
          ))}
        </div>
        {save.wardrobe[slot] && (
          <button
            type="button"
            onClick={() => onUnequipSlot(slot)}
            className="px-2.5 py-1 rounded-lg border-2 border-[#0b1024] bg-rose-600 text-white font-arcade text-xs cursor-pointer"
          >
            Quitar capa
          </button>
        )}
      </div>

      <div className="flex-1 overflow-y-auto p-3 grid grid-cols-1 md:grid-cols-[220px_1fr] gap-3">
        {/* Live Preview + Fine Position/Scale Sliders */}
        <div className="p-3 rounded-xl border-2 border-[#0b1024] bg-[#1b2957] flex flex-col gap-2.5 h-fit">
          <canvas
            ref={previewRef}
            width={196}
            height={176}
            className="w-full rounded-xl border-2 border-[#0b1024]"
            style={{ imageRendering: 'pixelated' }}
          />
          <div className="space-y-2 text-xs">
            <div>
              <div className="flex justify-between text-slate-300">
                <span>Ajuste Horizontal (X)</span>
                <span className="font-num text-[#ffd026]">{save.wardrobe.offsetX}px</span>
              </div>
              <input
                type="range"
                min={-18}
                max={18}
                value={save.wardrobe.offsetX}
                onChange={(e) => onAdjustFit({ offsetX: Number(e.target.value) })}
                className="w-full accent-[#ffd026]"
              />
            </div>
            <div>
              <div className="flex justify-between text-slate-300">
                <span>Ajuste Vertical (Y)</span>
                <span className="font-num text-[#ffd026]">{save.wardrobe.offsetY}px</span>
              </div>
              <input
                type="range"
                min={-18}
                max={18}
                value={save.wardrobe.offsetY}
                onChange={(e) => onAdjustFit({ offsetY: Number(e.target.value) })}
                className="w-full accent-[#ffd026]"
              />
            </div>
            <div>
              <div className="flex justify-between text-slate-300">
                <span>Tamaño Accesorios</span>
                <span className="font-num text-[#ffd026]">{Math.round(save.wardrobe.scale * 100)}%</span>
              </div>
              <input
                type="range"
                min={75}
                max={130}
                value={Math.round(save.wardrobe.scale * 100)}
                onChange={(e) => onAdjustFit({ scale: Number(e.target.value) / 100 })}
                className="w-full accent-[#ffd026]"
              />
            </div>
          </div>
          <p className="text-[11px] text-slate-300 leading-snug">
            💬 ¡Tu Pokémon sabe exactamente qué ropa y colores lleva puestos en el Chat IA!
          </p>
        </div>

        {/* Item Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 content-start">
          {items.map((item) => {
            const owned = item.price === 0 || save.inventory.ownedWardrobe.includes(item.id);
            const equipped = save.wardrobe[item.slot] === item.id;
            const canAfford = save.coins >= item.price;
            return (
              <div
                key={item.id}
                className={`p-3 rounded-xl border-2 flex flex-col justify-between gap-2 shadow-[0_3px_0_#0b1024] ${
                  equipped
                    ? 'border-[#ffd026] bg-[#243978]'
                    : 'border-[#0b1024] bg-[#1b2957]'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="w-7 h-7 rounded-lg border-2 border-[#0b1024] shrink-0"
                      style={{
                        background: `linear-gradient(135deg, ${item.primaryHex} 60%, ${item.secondaryHex} 60%)`,
                      }}
                    />
                    <span className="text-[10px] px-2 py-0.5 rounded bg-[#0e1736] text-slate-200">
                      {item.colorName}
                    </span>
                  </div>
                  <h3 className="font-arcade text-sm text-white mt-2">{item.name}</h3>
                  <p className="text-[11px] text-slate-300 mt-0.5">{item.description}</p>
                </div>
                <button
                  type="button"
                  disabled={!owned && !canAfford}
                  onClick={() => onBuyOrEquip(item.id)}
                  className={`w-full py-1.5 rounded-lg border-2 border-[#0b1024] font-arcade text-xs cursor-pointer disabled:opacity-45 ${
                    equipped
                      ? 'bg-[#52e06b] text-[#0b1024]'
                      : owned
                      ? 'bg-[#38bdf8] text-[#0b1024]'
                      : 'bg-[#ffd026] text-[#0b1024]'
                  }`}
                >
                  {equipped ? '✓ Puesto' : owned ? 'Ponerse' : `Comprar (${item.price}🪙)`}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
