import React from 'react';
import { POKEDEX_MAP, getPortraitUrl } from '../../game/pokedex';

interface PokemonThumbProps {
  dex: number;
  isShiny?: boolean;
  size?: number;
  className?: string;
}

export const PokemonThumb: React.FC<PokemonThumbProps> = ({
  dex,
  isShiny = false,
  size = 56,
  className = '',
}) => {
  const sp = POKEDEX_MAP.get(dex);
  const spriteUrl = `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/${
    isShiny ? 'shiny/' : ''
  }${dex}.gif`;
  const fallbackUrl = sp ? getPortraitUrl(sp.pad, isShiny) : '';

  return (
    <img
      src={spriteUrl}
      alt={sp?.name || `#${dex}`}
      style={{ maxWidth: size, maxHeight: size }}
      onError={(e) => {
        const img = e.currentTarget;
        if (img.dataset.fb !== '1' && fallbackUrl) {
          img.dataset.fb = '1';
          img.src = fallbackUrl;
        }
      }}
      className={`object-contain [image-rendering:pixelated] ${className}`}
    />
  );
};
