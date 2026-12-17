import React from 'react';
import { X } from 'lucide-react';
import { FOOD_ITEMS } from '../../pet/catalog';
import type { PetSave } from '../../pet/types';
import { ItemPixelIcon, PixelCoinIcon } from './ItemPixelIcon';

interface FoodShopModalProps {
  save: PetSave;
  onBuy: (itemId: string) => void;
  onClose: () => void;
}

export const FoodShopModal: React.FC<FoodShopModalProps> = ({ save, onBuy, onClose }) => {
  const buyables = FOOD_ITEMS.filter((i) => i.price > 0);

  return (
    <div className="fixed inset-0 z-50 bg-[#0e1429]/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="w-full sm:max-w-lg max-h-[82vh] flex flex-col bg-[#fdf7e7] rounded-t-2xl sm:rounded-2xl pixel-panel overflow-hidden">
        <div className="px-5 py-3.5 border-b-2 border-[#e5d9b8] flex items-center justify-between">
          <div>
            <h2 className="text-base font-pixel font-bold text-[#232a3b]">Tienda de cocina</h2>
            <p className="text-xs text-[#64748b] inline-flex items-center gap-1 mt-0.5">
              <span>Tienes</span>
              <PixelCoinIcon size={14} />
              <span className="font-num font-bold text-[#b45309]">{save.coins} monedas</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar tienda"
            className="w-9 h-9 rounded-xl bg-[#f3e7c9] hover:bg-[#e8d7b0] pixel-btn flex items-center justify-center text-[#232a3b] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-[#e9dec2] px-5 py-2">
          {buyables.map((item) => {
            const owned = save.inventory[item.id] || 0;
            const canBuy = save.coins >= item.price;
            return (
              <div key={item.id} className="py-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-11 h-11 rounded-xl bg-[#fff8e6] border-2 border-[#232a3b] flex items-center justify-center shrink-0">
                    <ItemPixelIcon item={item} size={28} />
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-pixel font-bold text-[#232a3b] truncate">
                      {item.name}{' '}
                      <span className="text-xs font-sans font-normal text-[#64748b]">· tienes {owned}</span>
                    </div>
                    <p className="text-xs text-[#64748b] truncate">{item.description}</p>
                    <div className="text-[11px] text-[#5a6375] mt-0.5">
                      Hambre +{item.hunger} · Energía +{item.energy} · Ánimo +{item.mood}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={!canBuy}
                  onClick={() => onBuy(item.id)}
                  className="shrink-0 min-h-[40px] px-3 rounded-xl bg-[#facc15] hover:bg-[#eab308] disabled:bg-[#ebe1c7] disabled:text-[#94a3b8] text-[#232a3b] text-xs font-num font-bold pixel-btn inline-flex items-center gap-1 cursor-pointer disabled:cursor-not-allowed"
                >
                  <span>{item.price}</span>
                  <PixelCoinIcon size={14} />
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
