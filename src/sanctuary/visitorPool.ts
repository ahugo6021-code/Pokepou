import { POKEDEX } from '../game/pokedex';
import type { PokemonSpecies, RarityTier } from '../game/types';
import { FOOD_MAP } from './foods';
import {
  HABITATS_META,
  inferFoodPreferences,
  inferPreferredHabitat,
  PERSONALITY_IDS,
  WEATHER_META,
  TIME_PHASE_LABELS,
} from './speciesMeta';
import type { HabitatId, HabitatState, TimePhase, WeatherKind, WildVisitor } from './types';

// Curated iconic pools per weather/time to guarantee charming & thematic encounters alongside all 1025 species
const WEATHER_FAVORITES: Record<WeatherKind, number[]> = {
  soleado: [1, 4, 25, 37, 133, 152, 175, 192, 252, 255, 387, 420, 495, 722, 810, 906],
  lluvia: [7, 54, 60, 131, 134, 183, 194, 258, 270, 350, 393, 418, 501, 656, 704, 816, 912],
  viento: [12, 16, 17, 123, 133, 147, 187, 276, 333, 396, 546, 661, 722, 821],
  arcoiris: [25, 35, 113, 133, 147, 149, 151, 175, 250, 350, 700, 778],
  estelar: [35, 39, 151, 196, 197, 200, 280, 282, 337, 359, 385, 429, 488, 700, 778, 856],
  tormenta: [25, 135, 145, 147, 149, 172, 179, 243, 309, 403, 447, 522, 702, 835, 921],
};

const NIGHT_SPECIES = new Set([
  35, 41, 92, 93, 94, 163, 164, 197, 198, 200, 215, 228, 302, 337, 353, 355, 359, 429, 430, 442, 488, 570, 607, 722, 778, 856,
]);

function allowedTiersForLevel(level: number): RarityTier[] {
  if (level >= 5) return ['common', 'rare', 'epic', 'legendary'];
  if (level >= 4) return ['common', 'rare', 'epic'];
  if (level >= 2) return ['common', 'rare'];
  return ['common'];
}

function pickWeightedTier(level: number, weather: WeatherKind, hasLure: boolean): RarityTier {
  const r = Math.random();
  const rareBoost = (weather === 'estelar' || weather === 'tormenta' ? 0.14 : 0) + (hasLure ? 0.12 : 0);

  if (level >= 5 && r < 0.08 + rareBoost * 0.35) return 'legendary';
  if (level >= 4 && r < 0.24 + rareBoost * 0.6) return 'epic';
  if (level >= 2 && r < 0.56 + rareBoost) return 'rare';
  return 'common';
}

export function spawnWildVisitor(
  habitats: Record<HabitatId, HabitatState>,
  weather: WeatherKind,
  phase: TimePhase,
  activeLureFoodId: string | null,
  existingDexes: Set<number>
): WildVisitor {
  // Pick a habitat weighted slightly by its upgrade level & weather affinity
  const habIds: HabitatId[] = ['pradera', 'bosque', 'lago', 'cueva'];
  const weights = habIds.map((id) => {
    let w = 1 + habitats[id].level * 0.55;
    if (weather === 'lluvia' && id === 'lago') w += 2.2;
    if (weather === 'soleado' && (id === 'pradera' || id === 'bosque')) w += 1.5;
    if (weather === 'estelar' && (id === 'bosque' || id === 'cueva')) w += 1.8;
    if (weather === 'tormenta' && (id === 'cueva' || id === 'pradera')) w += 1.6;
    if (phase === 'noche' && (id === 'cueva' || id === 'bosque')) w += 1.2;
    return w;
  });
  const totalW = weights.reduce((a, b) => a + b, 0);
  let pick = Math.random() * totalW;
  let chosenHab: HabitatId = 'pradera';
  for (let i = 0; i < habIds.length; i++) {
    pick -= weights[i];
    if (pick <= 0) {
      chosenHab = habIds[i];
      break;
    }
  }

  const habLevel = habitats[chosenHab].level;
  const allowedTiers = new Set(allowedTiersForLevel(habLevel));
  const desiredTier = pickWeightedTier(habLevel, weather, Boolean(activeLureFoodId));

  const lureFood = activeLureFoodId ? FOOD_MAP.get(activeLureFoodId) : null;

  // Score candidate species from the full 1025 Pokedex
  const candidates: Array<{ sp: PokemonSpecies; score: number }> = [];
  for (const sp of POKEDEX) {
    if (!allowedTiers.has(sp.tier)) continue;
    const prefHab = inferPreferredHabitat(sp.dex);
    if (prefHab !== chosenHab) continue;

    let score = sp.tier === desiredTier ? 6 : 1.5;
    if (WEATHER_FAVORITES[weather].includes(sp.dex)) score += 9;
    if (phase === 'noche' && NIGHT_SPECIES.has(sp.dex)) score += 7;
    if (!existingDexes.has(sp.dex)) score += 3; // encourage exciting new species!

    if (lureFood) {
      const foodPref = inferFoodPreferences(sp.dex);
      if (foodPref.favoriteFoodId === lureFood.id) score += 16;
      else if (foodPref.likedCategory === lureFood.category) score += 6;
    }
    candidates.push({ sp, score });
  }

  let selectedSp = POKEDEX[0];
  if (candidates.length > 0) {
    // Pick among top weighted candidates for variety + relevance
    const totalScore = candidates.reduce((acc, c) => acc + c.score, 0);
    let r = Math.random() * totalScore;
    selectedSp = candidates[candidates.length - 1].sp;
    for (const c of candidates) {
      r -= c.score;
      if (r <= 0) {
        selectedSp = c.sp;
        break;
      }
    }
  }

  const seed = Math.floor(Math.random() * 1000);
  const { favoriteFoodId, likedCategory } = inferFoodPreferences(selectedSp.dex, seed);
  const personality = PERSONALITY_IDS[Math.floor(Math.random() * PERSONALITY_IDS.length)];
  const isShiny = Math.random() < (weather === 'estelar' ? 0.08 : 0.035);

  const meta = HABITATS_META[chosenHab];
  const spawnX = meta.bounds.x + 80 + Math.random() * Math.max(80, meta.bounds.w - 160);
  const spawnY = meta.bounds.y + 80 + Math.random() * Math.max(80, meta.bounds.h - 160);

  const reasons: string[] = [];
  if (lureFood && (favoriteFoodId === lureFood.id || likedCategory === lureFood.category)) {
    reasons.push(`atraído por el aroma de ${lureFood.name.toLowerCase()}`);
  }
  reasons.push(`${WEATHER_META[weather].label} (${TIME_PHASE_LABELS[phase]})`);
  reasons.push(`${meta.name} Nv.${habLevel}`);

  const requiredTrust =
    selectedSp.tier === 'legendary'
      ? 100
      : selectedSp.tier === 'epic'
      ? 80
      : selectedSp.tier === 'rare'
      ? 60
      : 45;

  return {
    uid: `vis_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    dex: selectedSp.dex,
    isShiny,
    personality,
    preferredHabitat: chosenHab,
    favoriteFoodId,
    likedCategory,
    trust: 15,
    requiredTrust,
    spawnReason: reasons.join(' · '),
    x: spawnX,
    y: spawnY,
    targetX: spawnX,
    targetY: spawnY,
    dirX: 0,
    dirY: 1,
    stayTimerSec: 0,
    maxStaySec: 150,
    emoteIcon: '?',
    emoteTimer: 4,
  };
}
