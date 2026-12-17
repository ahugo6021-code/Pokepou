// Reliable PokeAPI sprite loader with fallback chain + in-memory cache

const SHOWDOWN_BASE = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown';
const PIXEL_BASE = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon';
const ARTWORK_BASE = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork';

export function getPokemonSpriteUrls(dex: number, shiny = false): string[] {
  const s = shiny ? '/shiny' : '';
  return [
    `${PIXEL_BASE}${s}/${dex}.png`,
    `${SHOWDOWN_BASE}${s}/${dex}.gif`,
    `${ARTWORK_BASE}${s}/${dex}.png`,
  ];
}

export function getAnimatedSpriteUrl(dex: number, shiny = false): string {
  const s = shiny ? '/shiny' : '';
  // Showdown animated sprites exist for almost all Pokémon; fallback handled on img onError
  return `${SHOWDOWN_BASE}${s}/${dex}.gif`;
}

export function getPixelSpriteUrl(dex: number, shiny = false): string {
  const s = shiny ? '/shiny' : '';
  return `${PIXEL_BASE}${s}/${dex}.png`;
}

const imageCache = new Map<string, HTMLImageElement>();
const failedCache = new Set<string>();

export function getCachedPokemonImage(dex: number, shiny = false): HTMLImageElement | null {
  const key = `${dex}_${shiny ? 's' : 'n'}`;
  const cached = imageCache.get(key);
  if (cached && cached.complete && cached.naturalWidth > 0) return cached;
  if (cached || failedCache.has(key)) return null;

  const urls = getPokemonSpriteUrls(dex, shiny);
  let idx = 0;

  const tryLoad = () => {
    if (idx >= urls.length) {
      failedCache.add(key);
      return;
    }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.referrerPolicy = 'no-referrer';
    img.onload = () => {
      imageCache.set(key, img);
    };
    img.onerror = () => {
      idx += 1;
      tryLoad();
    };
    img.src = urls[idx];
    imageCache.set(key, img);
  };

  tryLoad();
  return null;
}
