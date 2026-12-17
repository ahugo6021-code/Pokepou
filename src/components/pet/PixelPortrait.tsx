import React, { useEffect, useState } from 'react';
import { Pencil } from 'lucide-react';
import { getPortraitUrl, POKEDEX_MAP } from '../../game/pokedex';

interface PixelPortraitProps {
  dex: number;
  isShiny?: boolean;
  alt?: string;
  sizePx?: number;
  fluid?: boolean;
  shape?: 'circle' | 'square';
  selected?: boolean;
  showEditBadge?: boolean;
  lazy?: boolean;
  className?: string;
  title?: string;
}

export const PixelPortrait: React.FC<PixelPortraitProps> = ({
  dex,
  isShiny = false,
  alt,
  sizePx = 44,
  fluid = false,
  shape = 'circle',
  selected = false,
  showEditBadge = false,
  lazy = false,
  className = '',
  title,
}) => {
  const safeDex = Math.max(1, Math.min(1025, Math.round(dex || 25)));
  const species = POKEDEX_MAP.get(safeDex);
  const pad = species?.pad ?? String(safeDex).padStart(4, '0');
  const label = alt || species?.name || `#${pad}`;

  // 0 = PMDCollab 16-bit portrait, 1 = PokeAPI pixel sprite (shiny/normal), 2 = PokeAPI normal fallback
  const [fallbackStage, setFallbackStage] = useState<0 | 1 | 2>(0);

  useEffect(() => {
    setFallbackStage(0);
  }, [safeDex, isShiny]);

  const src =
    fallbackStage === 0
      ? getPortraitUrl(pad, isShiny)
      : fallbackStage === 1
      ? `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${
          isShiny ? 'shiny/' : ''
        }${safeDex}.png`
      : `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${safeDex}.png`;

  const handleError = () => {
    setFallbackStage((prev) => {
      if (prev === 0) return 1;
      if (prev === 1 && isShiny) return 2;
      return prev;
    });
  };

  const radiusClass = shape === 'circle' ? 'rounded-full' : 'rounded-lg';
  const borderStyle =
    shape === 'circle'
      ? 'border-2 border-[#f4c454] shadow-[0_0_0_2px_#1b1f40]'
      : selected
      ? 'border-2 border-[#f5c956] ring-2 ring-[#f5c956]/80 shadow-[0_0_12px_rgba(245,201,86,0.5)]'
      : 'border-2 border-[#394275]';

  // Classic PMD pixel sky-and-horizon portrait backdrop so transparent corners match pixel portraits
  const backdropStyle: React.CSSProperties = {
    background: isShiny
      ? 'linear-gradient(180deg, #3c5499 0%, #638bd9 62%, #b09446 62%, #856c2a 100%)'
      : 'linear-gradient(180deg, #4f8ec9 0%, #86c3eb 62%, #75aa6b 62%, #598a50 100%)',
  };

  const badgeDim = Math.max(18, Math.round(sizePx * 0.36));

  return (
    <div
      title={title || label}
      style={fluid ? undefined : { width: sizePx, height: sizePx }}
      className={`relative inline-flex items-center justify-center shrink-0 select-none ${
        fluid ? 'w-full h-full' : ''
      } ${className}`}
    >
      <div
        style={backdropStyle}
        className={`w-full h-full overflow-hidden flex items-center justify-center ${radiusClass} ${borderStyle}`}
      >
        <img
          src={src}
          alt={label}
          loading={lazy ? 'lazy' : undefined}
          crossOrigin="anonymous"
          referrerPolicy="no-referrer"
          draggable={false}
          onError={handleError}
          style={{ imageRendering: 'pixelated' }}
          className={
            fallbackStage === 0
              ? 'w-full h-full object-cover pixelated'
              : 'w-[92%] h-[92%] object-contain pixelated'
          }
        />
      </div>

      {isShiny && (
        <span
          aria-hidden="true"
          className="absolute top-0.5 right-0.5 text-[10px] leading-none font-bold text-[#fde047] drop-shadow-[0_1px_1px_#1b1f40] pointer-events-none"
        >
          ✦
        </span>
      )}

      {showEditBadge && (
        <span
          aria-hidden="true"
          style={{ width: badgeDim, height: badgeDim }}
          className="absolute -bottom-0.5 -right-0.5 rounded-[5px] bg-[#f4c454] border-2 border-[#1b1f40] text-[#1b1f40] flex items-center justify-center shadow-xs pointer-events-none"
        >
          <Pencil className="w-2.5 h-2.5 stroke-[2.6]" />
        </span>
      )}
    </div>
  );
};
