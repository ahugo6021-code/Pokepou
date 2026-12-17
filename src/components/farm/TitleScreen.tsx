import React from 'react';
import { ArrowRight, Sparkles } from 'lucide-react';
import titleValleyBg from '../../assets/images/sanctuary_title_valley_1797423680987.jpg';
import type { FarmSaveData } from '../../farm/types';
import { PokemonThumb } from './PokemonThumb';
import { PWAInstallButton } from './PWAInstallButton';

interface TitleScreenProps {
  save: FarmSaveData | null;
  onEnter: () => void;
}

const PREVIEW_STARTERS = [
  { dex: 25, label: 'Pikachu' },
  { dex: 7, label: 'Squirtle' },
  { dex: 4, label: 'Charmander' },
];

export const TitleScreen: React.FC<TitleScreenProps> = ({ save, onEnter }) => {
  const isReturning = Boolean(save && save.starterChosen && save.pokemon.length > 0);
  const previewPets = isReturning && save ? save.pokemon.slice(0, 5) : [];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 overflow-hidden bg-[#0b1526]">
      {/* Bespoke 16-bit Pixel Art Valley Backdrop */}
      <img
        src={titleValleyBg}
        alt="Valle Santuario Valserena al atardecer"
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-cover object-center [image-rendering:pixelated] scale-[1.03] transition-transform duration-1000"
      />

      {/* Warm measured golden-hour atmospheric scrim for high-contrast readability */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(circle at 50% 42%, rgba(10, 18, 42, 0.25) 0%, rgba(7, 13, 32, 0.72) 72%, rgba(5, 9, 24, 0.9) 100%)',
        }}
      />

      {/* Gentle floating sunlight pollen motes (compositor-only transform + opacity) */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden" aria-hidden="true">
        {[
          { left: '14%', top: '24%', delay: '0s', size: 6 },
          { left: '28%', top: '68%', delay: '0.7s', size: 5 },
          { left: '48%', top: '18%', delay: '1.3s', size: 7 },
          { left: '72%', top: '30%', delay: '0.4s', size: 6 },
          { left: '84%', top: '62%', delay: '1.1s', size: 5 },
          { left: '62%', top: '76%', delay: '1.7s', size: 6 },
        ].map((mote, i) => (
          <span
            key={i}
            className="title-mote absolute rounded-full bg-[#fef08a]/85 shadow-[0_0_10px_rgba(254,240,138,0.85)]"
            style={{
              left: mote.left,
              top: mote.top,
              width: mote.size,
              height: mote.size,
              animationDelay: mote.delay,
            }}
          />
        ))}
      </div>

      {/* Centered Cozy Floating Crest Card (never fills 100% of screen, zero cutoff on short landscape!) */}
      <div className="relative z-10 w-full max-w-[560px] max-h-[86%] flex flex-col items-center justify-center rounded-3xl border-[3px] border-[#ffd026]/85 bg-[#0c1633]/82 backdrop-blur-md shadow-[0_24px_60px_rgba(4,8,22,0.85)] px-5 py-5 sm:px-8 sm:py-7 text-center text-white overflow-y-auto">
        {/* Handcrafted Pixel Poké-Leaf Crest */}
        <div className="mb-2.5 flex items-center justify-center">
          <svg
            width="44"
            height="44"
            viewBox="0 0 16 16"
            shapeRendering="crispEdges"
            className="drop-shadow-[0_4px_10px_rgba(255,208,38,0.45)]"
          >
            <rect x="5" y="1" width="6" height="1" fill="#16182c" />
            <rect x="3" y="2" width="10" height="1" fill="#16182c" />
            <rect x="2" y="3" width="12" height="10" fill="#16182c" />
            <rect x="3" y="13" width="10" height="1" fill="#16182c" />
            <rect x="5" y="14" width="6" height="1" fill="#16182c" />
            {/* Top ruby dome */}
            <rect x="5" y="2" width="6" height="1" fill="#ef4444" />
            <rect x="3" y="3" width="10" height="4" fill="#ef4444" />
            <rect x="4" y="3" width="3" height="1" fill="#fca5a5" />
            {/* Center belt */}
            <rect x="3" y="7" width="10" height="2" fill="#16182c" />
            {/* Bottom warm cream dome */}
            <rect x="3" y="9" width="10" height="4" fill="#fef9c3" />
            <rect x="5" y="13" width="6" height="1" fill="#fde68a" />
            {/* Golden core button */}
            <rect x="6" y="6" width="4" height="4" fill="#16182c" />
            <rect x="7" y="7" width="2" height="2" fill="#ffd026" />
            {/* Sprout leaf on top */}
            <rect x="9" y="0" width="3" height="2" fill="#4ade80" />
            <rect x="11" y="1" width="2" height="2" fill="#16a34a" />
          </svg>
        </div>

        <p className="text-[11px] sm:text-xs font-bold tracking-[0.14em] uppercase text-[#fde68a]/95">
          Granja &amp; Refugio Pokémon
        </p>

        <h1 className="font-arcade arcade-text text-3xl sm:text-5xl font-bold text-white leading-tight mt-0.5 text-balance">
          Santuario Valserena
        </h1>

        <p className="text-xs sm:text-sm text-[#dbe8ff]/92 mt-1.5 max-w-md leading-relaxed">
          {isReturning && save
            ? `¡Bienvenido de vuelta, ${save.playerProfile?.name || 'Cuidador'}! Tus Pokémon te esperan en el valle.`
            : 'Construye recintos, cultiva tu huerta, fabrica peluches y convive con tus Pokémon a tu propio ritmo.'}
        </p>

        {/* Live Pokémon Showcase Strip */}
        <div className="mt-4 mb-4 w-full rounded-2xl bg-[#09122b]/75 border border-white/15 px-3 py-2.5 flex flex-col items-center gap-2">
          {isReturning && save ? (
            <>
              <div className="flex items-center justify-center gap-2 sm:gap-3 flex-wrap">
                {previewPets.map((pet) => (
                  <div
                    key={pet.uid}
                    className="w-11 h-11 sm:w-12 sm:h-12 rounded-xl bg-[#162757]/90 border border-[#ffd026]/45 flex items-center justify-center shadow-inner"
                    title={pet.nickname}
                  >
                    <PokemonThumb dex={pet.dex} isShiny={pet.isShiny} size={38} />
                  </div>
                ))}
                {save.pokemon.length > 5 && (
                  <span className="text-xs font-num font-bold text-[#ffd026] px-1">
                    +{save.pokemon.length - 5}
                  </span>
                )}
              </div>
              {/* Clean unboxed typographic metadata */}
              <div className="flex items-center justify-center gap-2 text-xs font-semibold text-[#cde0ff] font-num">
                <span>Nivel {save.level}</span>
                <span aria-hidden="true" className="text-white/35">·</span>
                <span>{save.pokemon.length} Pokémon</span>
                <span aria-hidden="true" className="text-white/35">·</span>
                <span className="text-[#ffd026]">{save.coins} monedas</span>
              </div>
            </>
          ) : (
            <>
              <div className="flex items-center justify-center gap-4">
                {PREVIEW_STARTERS.map((st) => (
                  <div
                    key={st.dex}
                    className="flex flex-col items-center gap-0.5"
                  >
                    <div className="w-12 h-12 rounded-xl bg-[#162757]/85 border border-[#ffd026]/40 flex items-center justify-center">
                      <PokemonThumb dex={st.dex} size={40} />
                    </div>
                    <span className="text-[10px] font-bold text-[#dbe8ff]">{st.label}</span>
                  </div>
                ))}
              </div>
              <div className="flex items-center justify-center gap-2 text-[11px] font-medium text-[#b8cef5]">
                <span>Tiempo real</span>
                <span aria-hidden="true" className="text-white/35">·</span>
                <span>Talleres artesanales</span>
                <span aria-hidden="true" className="text-white/35">·</span>
                <span>Amigos online</span>
              </div>
            </>
          )}
        </div>

        {/* Single Focal Primary CTA */}
        <button
          type="button"
          onClick={onEnter}
          className="arcade-btn-gold w-full sm:w-auto min-w-[240px] rounded-2xl px-7 py-3 font-arcade text-base sm:text-lg font-bold flex items-center justify-center gap-2.5 cursor-pointer"
        >
          <Sparkles className="w-5 h-5 shrink-0" />
          <span>{isReturning ? 'Entrar al Santuario' : '¡Comenzar Aventura!'}</span>
          <ArrowRight className="w-5 h-5 stroke-[2.8] shrink-0" />
        </button>

        <PWAInstallButton variant="title" />
      </div>
    </div>
  );
};
