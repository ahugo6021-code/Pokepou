import React, { useState } from 'react';
import { ArrowRight, Check, Sparkles } from 'lucide-react';
import titleValleyBg from '../../assets/images/sanctuary_title_valley_1797423680987.jpg';
import { POKEDEX_MAP, TYPES, getPortraitUrl } from '../../game/pokedex';

interface StarterOption {
  dex: 25 | 7 | 4;
  title: string;
  theme: string;
  drop: string;
  tagline: string;
  gradient: string;
  accentRing: string;
}

const STARTERS: StarterOption[] = [
  {
    dex: 25,
    title: 'Pikachu',
    theme: 'Pradera',
    drop: 'Chispas Eléctricas',
    tagline: 'Alegre y veloz. Ama las praderas floridas y evita los charcos profundos.',
    gradient: 'from-[#e5a817] to-[#a86a07]',
    accentRing: 'ring-[#fde047]',
  },
  {
    dex: 7,
    title: 'Squirtle',
    theme: 'Acuático',
    drop: 'Agua Pura',
    tagline: 'Tranquilo y cariñoso. Disfruta los estanques frescos y nenúfares.',
    gradient: 'from-[#2e7cf0] to-[#1a4da8]',
    accentRing: 'ring-[#7dd3fc]',
  },
  {
    dex: 4,
    title: 'Charmander',
    theme: 'Árido',
    drop: 'Brasa Viva',
    tagline: 'Valiente y cálido. Prefiere suelos soleados y fogatas acogedoras.',
    gradient: 'from-[#e86724] to-[#a83b0a]',
    accentRing: 'ring-[#fdba74]',
  },
];

interface Props {
  onSelect: (dex: 25 | 7 | 4, nickname: string) => void;
}

export const StarterSelectModal: React.FC<Props> = ({ onSelect }) => {
  const [selectedDex, setSelectedDex] = useState<25 | 7 | 4>(25);
  const [nickname, setNickname] = useState('Pikachu');

  const handlePick = (opt: StarterOption) => {
    setSelectedDex(opt.dex);
    setNickname(opt.title);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSelect(selectedDex, nickname.trim() || POKEDEX_MAP.get(selectedDex)?.name || 'Compañero');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 overflow-hidden bg-[#081024]">
      {/* Sunlit Sanctuary Valley Backdrop */}
      <img
        src={titleValleyBg}
        alt="Valle Santuario Valserena"
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-cover object-center [image-rendering:pixelated] brightness-75 scale-[1.02]"
      />
      <div className="absolute inset-0 bg-[#070d24]/60 backdrop-blur-[3px] pointer-events-none" />

      <form
        onSubmit={handleSubmit}
        className="arcade-window relative z-10 w-full max-w-[760px] max-h-[84%] flex flex-col rounded-2xl text-white overflow-hidden"
      >
        {/* Compact Header */}
        <div className="px-4 sm:px-5 py-3 border-b border-[#283978] bg-gradient-to-r from-[#131d47] via-[#1b2c66] to-[#131d47] shrink-0 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#fde68a]">
              <Sparkles className="w-3.5 h-3.5 shrink-0" />
              <span>Santuario Valserena · Primer Compañero</span>
            </div>
            <h1 className="font-arcade arcade-text text-lg sm:text-2xl font-bold leading-tight truncate">
              Elige con quién empezar tu granja
            </h1>
          </div>
          <span className="hidden sm:inline text-xs font-semibold text-[#b8cef5] shrink-0">
            Paso 1 de 1
          </span>
        </div>

        {/* Scrollable Starter Cards */}
        <div className="flex-1 min-h-0 overflow-y-auto p-3.5 sm:p-5">
          <div className="grid grid-cols-3 gap-2.5 sm:gap-4">
            {STARTERS.map((opt) => {
              const sp = POKEDEX_MAP.get(opt.dex);
              const isSelected = selectedDex === opt.dex;
              const typeNames = (sp?.types || []).map((t) => TYPES[t]?.name || t).join(' · ');
              const spriteUrl = `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/${opt.dex}.gif`;
              const fallbackUrl = sp ? getPortraitUrl(sp.pad, false) : '';

              return (
                <button
                  key={opt.dex}
                  type="button"
                  onClick={() => handlePick(opt)}
                  className={`arcade-card bg-gradient-to-b ${opt.gradient} p-2.5 sm:p-3.5 text-left transition-all cursor-pointer flex flex-col ${
                    isSelected
                      ? `ring-[3px] ${opt.accentRing} brightness-105`
                      : 'opacity-82 hover:opacity-100'
                  }`}
                >
                  {isSelected && (
                    <span className="absolute top-2 right-2 z-20 w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-[#ffd026] border-2 border-[#16182c] text-[#16182c] flex items-center justify-center shadow">
                      <Check className="w-3 h-3 sm:w-3.5 sm:h-3.5 stroke-[3]" />
                    </span>
                  )}

                  <div className="arcade-icon-box h-16 sm:h-24 rounded-xl flex items-center justify-center mb-2 relative z-10">
                    <img
                      src={spriteUrl}
                      alt={opt.title}
                      onError={(e) => {
                        const img = e.currentTarget;
                        if (img.dataset.fb !== '1' && fallbackUrl) {
                          img.dataset.fb = '1';
                          img.src = fallbackUrl;
                        }
                      }}
                      className="max-h-13 sm:max-h-20 max-w-13 sm:max-w-20 object-contain [image-rendering:pixelated]"
                    />
                  </div>

                  <div className="font-arcade arcade-text text-base sm:text-xl font-bold leading-tight relative z-10">
                    {opt.title}
                  </div>
                  <div className="text-[10.5px] sm:text-xs font-semibold text-white/90 mt-0.5 relative z-10">
                    {typeNames} · {opt.theme}
                  </div>
                  <p className="hidden sm:block text-xs text-white/90 mt-1.5 leading-snug relative z-10">
                    {opt.tagline}
                  </p>
                  <div className="hidden sm:block text-[11px] font-bold text-[#fef08a] mt-auto pt-2 relative z-10">
                    Produce: {opt.drop}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Always-Visible Pinned Footer (Never Cut Off!) */}
        <div className="shrink-0 px-3.5 sm:px-5 py-3 border-t border-[#283978] bg-[#0e1738] flex flex-row items-end gap-2.5 sm:gap-3">
          <div className="flex-1 min-w-0">
            <label
              htmlFor="starter-nickname"
              className="block text-[11px] font-bold text-[#ffd026] mb-1"
            >
              Nombre de tu compañero
            </label>
            <input
              id="starter-nickname"
              type="text"
              maxLength={18}
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              placeholder="Ponle un nombre especial..."
              className="w-full rounded-xl border-2 border-[#2a3c7c] bg-[#091028] px-3 py-2 text-xs sm:text-sm font-semibold text-white placeholder:text-[#6d84b8] focus:outline-none focus:border-[#ffd026]"
            />
          </div>

          <button
            type="submit"
            className="arcade-btn-gold rounded-xl font-arcade text-sm sm:text-base font-bold px-4 sm:px-6 py-2 sm:py-2.5 whitespace-nowrap cursor-pointer flex items-center gap-1.5 shrink-0"
          >
            <span>¡Comenzar granja!</span>
            <ArrowRight className="w-4 h-4 stroke-[2.8]" />
          </button>
        </div>
      </form>
    </div>
  );
};
