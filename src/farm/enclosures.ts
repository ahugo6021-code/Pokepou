import { POKEDEX_MAP } from '../game/pokedex';
import { PROP_MAP } from './catalog';
import { CLOTHING_MAP, evaluateClothingReaction } from './clothing';
import { ACCESSORY_MAP } from './crafting';
import {
  MAP_COLS,
  MAP_ROWS,
  SECTOR_COLS,
  SECTOR_ROWS,
  TILE_PX,
  type DominantTheme,
  type EnclosureCompatibility,
  type EnclosureInfo,
  type FarmPokemon,
  type FarmSaveData,
} from './types';

export function tileIndex(col: number, row: number): number {
  return row * MAP_COLS + col;
}

export function friendshipPairKey(uidA: string, uidB: string): string {
  return uidA < uidB ? `${uidA}__${uidB}` : `${uidB}__${uidA}`;
}

export type RelationshipTier = 'archenemy' | 'enemy' | 'neutral' | 'friend' | 'best_friend';

export interface RelationshipMeta {
  tier: RelationshipTier;
  label: string;
  shortLabel: string;
  badgeClass: string;
  textColor: string;
  icon: string;
}

export function getRelationshipMeta(score: number): RelationshipMeta {
  if (score <= -60) {
    return {
      tier: 'archenemy',
      label: 'Archienemigos',
      shortLabel: 'Archienemigo',
      badgeClass: 'bg-rose-950/90 border-rose-500/70 text-rose-200',
      textColor: '#fb7185',
      icon: '⚡',
    };
  }
  if (score <= -20) {
    return {
      tier: 'enemy',
      label: 'Enemigos',
      shortLabel: 'Enemigo',
      badgeClass: 'bg-orange-950/85 border-orange-500/60 text-orange-200',
      textColor: '#fb923c',
      icon: '💢',
    };
  }
  if (score >= 60) {
    return {
      tier: 'best_friend',
      label: 'Mejores Amigos',
      shortLabel: 'Mejor Amigo',
      badgeClass: 'bg-pink-950/85 border-pink-400/70 text-pink-200',
      textColor: '#f472b6',
      icon: '💖',
    };
  }
  if (score >= 20) {
    return {
      tier: 'friend',
      label: 'Amigos',
      shortLabel: 'Amigo',
      badgeClass: 'bg-emerald-950/85 border-emerald-400/60 text-emerald-200',
      textColor: '#34d399',
      icon: '♥',
    };
  }
  return {
    tier: 'neutral',
    label: 'Neutrales',
    shortLabel: 'Neutral',
    badgeClass: 'bg-slate-800/80 border-slate-500/50 text-slate-300',
    textColor: '#94a3b8',
    icon: '·',
  };
}

export function computeNaturalPairAffinity(petA: FarmPokemon, petB: FarmPokemon): number {
  const spA = POKEDEX_MAP.get(petA.dex);
  const spB = POKEDEX_MAP.get(petB.dex);
  const typesA = spA?.types || ['normal'];
  const typesB = spB?.types || ['normal'];

  let score = 0;

  const elemClash =
    (typesA.includes('fuego') && (typesB.includes('agua') || typesB.includes('hielo') || typesB.includes('roca'))) ||
    (typesA.includes('agua') && (typesB.includes('fuego') || typesB.includes('electrico') || typesB.includes('tierra'))) ||
    (typesA.includes('electrico') && (typesB.includes('agua') || typesB.includes('tierra') || typesB.includes('roca'))) ||
    (typesA.includes('planta') && (typesB.includes('fuego') || typesB.includes('hielo') || typesB.includes('veneno') || typesB.includes('bicho'))) ||
    (typesA.includes('hielo') && (typesB.includes('fuego') || typesB.includes('lucha') || typesB.includes('acero'))) ||
    (typesA.includes('hada') && (typesB.includes('fantasma') || typesB.includes('siniestro') || typesB.includes('veneno') || typesB.includes('acero'))) ||
    ((typesA.includes('fantasma') || typesA.includes('siniestro')) && (typesB.includes('hada') || typesB.includes('lucha'))) ||
    (typesA.includes('dragon') && (typesB.includes('hielo') || typesB.includes('hada'))) ||
    (typesA.includes('roca') && (typesB.includes('agua') || typesB.includes('planta') || typesB.includes('lucha'))) ||
    (typesA.includes('bicho') && (typesB.includes('fuego') || typesB.includes('volador')));

  if (elemClash) {
    score -= 48;
  } else if (typesA.some((t) => typesB.includes(t))) {
    score += 18;
  } else if (petA.preferredTheme !== petB.preferredTheme) {
    // Different preferred biomes naturally make Pokémon uneasy sharing the exact same pen
    score -= 14;
  }

  const rowdy = new Set(['revoltoso', 'enfadica', 'travieso']);
  const quiet = new Set(['timido', 'tranquilo', 'sonador']);
  const proud = new Set(['enfadica', 'orgulloso']);
  const warm = new Set(['alegre', 'protector', 'tranquilo']);

  if ((quiet.has(petA.personality) && rowdy.has(petB.personality)) || (quiet.has(petB.personality) && rowdy.has(petA.personality))) {
    score -= 30;
  }
  if (proud.has(petA.personality) && (proud.has(petB.personality) || petB.personality === 'revoltoso' || petB.personality === 'travieso')) {
    score -= 28;
  }
  if (petA.personality === 'timido' && petB.personality === 'timido') {
    score += 10;
  }
  if (warm.has(petA.personality) && warm.has(petB.personality)) {
    score += 16;
  } else if (warm.has(petA.personality) || warm.has(petB.personality)) {
    score += 4;
  }

  return Math.max(-80, Math.min(35, Math.round(score)));
}

export function getEffectivePairScore(
  save: FarmSaveData,
  petA: FarmPokemon,
  petB: FarmPokemon
): number {
  const key = friendshipPairKey(petA.uid, petB.uid);
  if (save.petFriendships && typeof save.petFriendships[key] === 'number') {
    return Math.max(-100, Math.min(100, Math.round(save.petFriendships[key])));
  }
  return computeNaturalPairAffinity(petA, petB);
}

export function findEnclosureAtTile(
  enclosures: EnclosureInfo[],
  col: number,
  row: number
): EnclosureInfo | null {
  for (const enc of enclosures) {
    if (enc.tiles.some((t) => t.col === col && t.row === row)) {
      return enc;
    }
  }
  return null;
}

export function getSectorAtTile(save: FarmSaveData, col: number, row: number) {
  if (col < 0 || col >= MAP_COLS || row < 0 || row >= MAP_ROWS) return null;
  const gx = Math.floor(col / SECTOR_COLS);
  const gy = Math.floor(row / SECTOR_ROWS);
  return save.sectors.find((s) => s.gridX === gx && s.gridY === gy) || null;
}

export function isTileUnlocked(save: FarmSaveData, col: number, row: number): boolean {
  const sec = getSectorAtTile(save, col, row);
  return Boolean(sec && sec.unlocked);
}

export function inferPreferredTheme(dex: number): DominantTheme {
  const sp = POKEDEX_MAP.get(dex);
  if (!sp) return 'Pradera';
  const t = sp.types;
  if (t.includes('hielo')) return 'Nevado';
  if (t.includes('agua')) return 'Acuático';
  if (t.includes('fuego')) return 'Volcánico';
  if (t.includes('roca') || t.includes('tierra')) return 'Árido';
  if (t.includes('planta') || t.includes('bicho')) return 'Jungla';
  if (t.includes('fantasma') || t.includes('siniestro') || t.includes('veneno')) return 'Otoñal';
  if (t.includes('hada') || t.includes('psiquico')) return 'Acogedor';
  if (t.includes('dragon') || t.includes('acero')) return 'Volcánico';
  return 'Pradera';
}

// Flood-fill detects every closed fenced enclosure on the map!
export function detectEnclosures(save: FarmSaveData): EnclosureInfo[] {
  const visited = new Uint8Array(MAP_COLS * MAP_ROWS);
  const enclosures: EnclosureInfo[] = [];

  const propsByTile = new Map<number, string[]>();
  for (const obj of save.objects) {
    const def = PROP_MAP.get(obj.propId);
    if (
      obj.propId === 'daycare_house' ||
      obj.propId === 'player_house' ||
      obj.propId === 'general_store' ||
      obj.propId === 'battle_arena' ||
      def?.category === 'facility'
    ) {
      continue;
    }
    const idx = tileIndex(obj.col, obj.row);
    const list = propsByTile.get(idx) || [];
    list.push(obj.propId);
    propsByTile.set(idx, list);
  }

  for (let r = 1; r < MAP_ROWS - 1; r++) {
    for (let c = 1; c < MAP_COLS - 1; c++) {
      const startIdx = tileIndex(c, r);
      if (visited[startIdx]) continue;
      if (save.fences[startIdx] !== null) {
        visited[startIdx] = 1;
        continue;
      }

      const queue: number[] = [startIdx];
      visited[startIdx] = 1;
      const cells: Array<{ col: number; row: number }> = [];
      let leaksOutside = false;

      let head = 0;
      while (head < queue.length) {
        const cur = queue[head++];
        const cc = cur % MAP_COLS;
        const cr = Math.floor(cur / MAP_COLS);
        cells.push({ col: cc, row: cr });

        if (cc === 0 || cc === MAP_COLS - 1 || cr === 0 || cr === MAP_ROWS - 1) {
          leaksOutside = true;
        }
        if (cells.length > 480) {
          leaksOutside = true;
        }

        const neighbors = [
          [cc + 1, cr],
          [cc - 1, cr],
          [cc, cr + 1],
          [cc, cr - 1],
        ];
        for (const [nc, nr] of neighbors) {
          if (nc < 0 || nc >= MAP_COLS || nr < 0 || nr >= MAP_ROWS) {
            leaksOutside = true;
            continue;
          }
          const nIdx = tileIndex(nc, nr);
          if (visited[nIdx]) continue;
          if (save.fences[nIdx] !== null) continue;
          visited[nIdx] = 1;
          queue.push(nIdx);
        }
      }

      if (leaksOutside || cells.length < 4) continue;

      let sumC = 0;
      let sumR = 0;
      let waterCount = 0;
      let sandCount = 0;
      let desertCount = 0;
      let autumnCount = 0;
      let jungleCount = 0;
      let snowCount = 0;
      let volcanicCount = 0;
      let grassCount = 0;
      let mudCount = 0;
      let propCount = 0;
      const propIds: string[] = [];
      let comfortScore = 10;

      const themeScores: Record<DominantTheme, number> = {
        Acuático: 0,
        Boscoso: 0,
        Árido: 0,
        Pradera: 2,
        Acogedor: 0,
        Nevado: 0,
        Otoñal: 0,
        Jungla: 0,
        Volcánico: 0,
      };

      let minC = MAP_COLS;
      let minR = MAP_ROWS;
      for (const cell of cells) {
        sumC += cell.col;
        sumR += cell.row;
        if (cell.col < minC) minC = cell.col;
        if (cell.row < minR) minR = cell.row;

        const ter = save.terrain[tileIndex(cell.col, cell.row)];
        if (ter === 'water') {
          waterCount++;
          themeScores.Acuático += 4.5;
        } else if (ter === 'desert_sand') {
          desertCount++;
          sandCount++;
          themeScores.Árido += 4.5;
        } else if (ter === 'sand') {
          sandCount++;
          themeScores.Árido += 2.5;
          themeScores.Acuático += 1.0;
        } else if (ter === 'autumn_grass') {
          autumnCount++;
          themeScores.Otoñal += 4.2;
        } else if (ter === 'jungle_grass') {
          jungleCount++;
          themeScores.Jungla += 4.2;
          themeScores.Boscoso += 1.5;
        } else if (ter === 'snow' || ter === 'ice') {
          snowCount++;
          themeScores.Nevado += 4.6;
        } else if (ter === 'volcanic') {
          volcanicCount++;
          themeScores.Volcánico += 4.8;
        } else if (ter === 'mud') {
          mudCount++;
          themeScores.Acuático += 1.2;
          themeScores.Árido += 1.2;
        } else if (ter === 'flower_grass' || ter === 'sakura_grass' || ter === 'clover_meadow') {
          grassCount++;
          themeScores.Pradera += 3.0;
          comfortScore += 1.5;
        } else if (ter === 'moss_stone') {
          themeScores.Boscoso += 3.2;
          comfortScore += 1;
        } else if (ter === 'wood_deck' || ter === 'cobble_warm' || ter === 'white_marble' || ter === 'golden_wheat_floor') {
          themeScores.Acogedor += 3.4;
          comfortScore += 1.5;
        } else {
          grassCount++;
          themeScores.Pradera += 1;
        }

        const propsHere = propsByTile.get(tileIndex(cell.col, cell.row));
        if (propsHere) {
          for (const pid of propsHere) {
            propCount++;
            propIds.push(pid);
            const def = PROP_MAP.get(pid);
            if (def) {
              comfortScore += def.comfort;
              if (def.biomeAffinity === 'agua') themeScores.Acuático += 9;
              else if (def.biomeAffinity === 'bosque') themeScores.Boscoso += 8;
              else if (def.biomeAffinity === 'desierto') themeScores.Árido += 9;
              else if (def.biomeAffinity === 'hogar') themeScores.Acogedor += 8;
              else if (def.biomeAffinity === 'pradera') themeScores.Pradera += 6;
              else if (def.biomeAffinity === 'nieve') themeScores.Nevado += 10;
              else if (def.biomeAffinity === 'otono') themeScores.Otoñal += 9;
              else if (def.biomeAffinity === 'jungla') themeScores.Jungla += 10;
              else if (def.biomeAffinity === 'volcan') themeScores.Volcánico += 10;
            }
          }
        }
      }

      const centerCol = Math.round(sumC / cells.length);
      const centerRow = Math.round(sumR / cells.length);
      if (!isTileUnlocked(save, centerCol, centerRow)) continue;

      let dominantTheme: DominantTheme = 'Pradera';
      let bestScore = -1;
      (Object.keys(themeScores) as DominantTheme[]).forEach((k) => {
        if (themeScores[k] > bestScore) {
          bestScore = themeScores[k];
          dominantTheme = k;
        }
      });

      enclosures.push({
        id: `pen_${minC}_${minR}`,
        tiles: cells,
        centerCol,
        centerRow,
        area: cells.length,
        waterCount,
        sandCount,
        desertCount,
        autumnCount,
        jungleCount,
        snowCount,
        volcanicCount,
        grassCount,
        mudCount,
        propIds,
        propCount,
        comfortScore: Math.min(100, comfortScore),
        dominantTheme,
      });
    }
  }

  return enclosures;
}

// --- STRICT SPECIES ENVIRONMENTAL SENSITIVITY EVALUATOR ---
// Evaluates exact terrain, nearby hazards (even 1 tile outside the fence!), props, and space for every Pokémon type!

function countNearbyTerrain(save: FarmSaveData, enc: EnclosureInfo, target: string[]): number {
  const insideSet = new Set(enc.tiles.map((t) => tileIndex(t.col, t.row)));
  const checked = new Set<number>();
  let count = 0;

  for (const cell of enc.tiles) {
    for (let dr = -2; dr <= 2; dr++) {
      for (let dc = -2; dc <= 2; dc++) {
        const nc = cell.col + dc;
        const nr = cell.row + dr;
        if (nc < 0 || nc >= MAP_COLS || nr < 0 || nr >= MAP_ROWS) continue;
        const idx = tileIndex(nc, nr);
        if (insideSet.has(idx) || checked.has(idx)) continue;
        checked.add(idx);
        if (target.includes(save.terrain[idx])) count++;
      }
    }
  }
  return count;
}

export function evaluateEnclosureCompatibility(
  pet: FarmPokemon,
  enc: EnclosureInfo | null,
  save: FarmSaveData
): EnclosureCompatibility {
  if (!enc) {
    return {
      score: 20,
      status: 'peligroso',
      pros: [],
      cons: ['Sin recinto vallado asignado (-50%)'],
    };
  }

  const sp = POKEDEX_MAP.get(pet.dex);
  const types = sp?.types || ['normal'];
  const pros: string[] = [];
  const cons: string[] = [];
  // Demanding baseline: player must genuinely tailor terrain, space, props & companions!
  let score = 44;

  const hasProp = (prefixOrId: string) =>
    enc.propIds.some((id) => id === prefixOrId || id.startsWith(prefixOrId));
  const nearbyWater = countNearbyTerrain(save, enc, ['water']);
  const nearbySnow = countNearbyTerrain(save, enc, ['snow', 'ice']);
  const nearbyVolcanic = countNearbyTerrain(save, enc, ['volcanic']);

  const area = Math.max(1, enc.area);
  const waterPct = enc.waterCount / area;
  const desertPct = (enc.desertCount + enc.sandCount * 0.7) / area;
  const snowPct = enc.snowCount / area;
  const volcanicPct = enc.volcanicCount / area;
  const junglePct = enc.jungleCount / area;
  const autumnPct = enc.autumnCount / area;
  const grassPct = enc.grassCount / area;

  // Strict space & overcrowding check (requires at least 12 tiles, and 9 tiles per Pokémon!)
  if (enc.area < 12) {
    score -= 24;
    cons.push(`Recinto demasiado pequeño (${enc.area} casillas, mín. 12) (-24%)`);
  } else if (enc.area >= 24) {
    score += 8;
    pros.push('Recinto espacioso para pasear (+8%)');
  }

  const roommates = save.pokemon.filter((p) => p.enclosureId === enc.id && p.uid !== pet.uid);
  const occupants = roommates.length + 1;
  const recommendedMax = Math.max(1, Math.floor(enc.area / 9));
  if (occupants > recommendedMax) {
    const over = occupants - recommendedMax;
    const pen = Math.min(36, 16 + over * 10);
    score -= pen;
    cons.push(`Hacinamiento: ${occupants} Pokémon para ${enc.area} casillas (-${pen}%)`);
  }
  // Shy & Proud Pokémon hate overcrowded pens even more!
  if ((pet.personality === 'timido' || pet.personality === 'orgulloso') && roommates.length >= 3) {
    score -= 14;
    cons.push(`Su carácter ${pet.personality} se agobia con tantos vecinos (-14%)`);
  }

  // VERY STRICT COEXISTENCE & SIGNED FRIENDSHIP/ENMITY SYSTEM (-100..+100)
  if (roommates.length > 0) {
    let coexDelta = 0;
    const conflictNames: string[] = [];
    const friendNames: string[] = [];
    let mismatchBiomes = 0;

    for (const mate of roommates) {
      const relScore = getEffectivePairScore(save, pet, mate);
      const rel = getRelationshipMeta(relScore);

      if (rel.tier === 'archenemy') {
        coexDelta -= 38;
        conflictNames.push(`${mate.nickname} (Archienemigo ${relScore})`);
      } else if (rel.tier === 'enemy') {
        coexDelta -= 24;
        conflictNames.push(`${mate.nickname} (Enemigo ${relScore})`);
      } else if (rel.tier === 'best_friend') {
        coexDelta += 14;
        friendNames.push(`${mate.nickname} 💖`);
      } else if (rel.tier === 'friend') {
        coexDelta += 8;
        friendNames.push(`${mate.nickname} ♥`);
      } else if (mate.preferredTheme !== pet.preferredTheme) {
        mismatchBiomes++;
      }
    }

    if (mismatchBiomes > 0 && coexDelta <= 0) {
      const pen = Math.min(18, mismatchBiomes * 8);
      coexDelta -= pen;
      cons.push(`Vecinos de distinto bioma no encajan bien (-${pen}%)`);
    }

    if (coexDelta < 0) {
      const clamped = Math.max(-55, coexDelta);
      score += clamped;
      if (conflictNames.length > 0) {
        cons.push(`Mala convivencia con ${conflictNames.slice(0, 2).join(', ')} (${clamped}%)`);
      }
    } else if (coexDelta > 0) {
      const bonus = Math.min(18, coexDelta);
      score += bonus;
      pros.push(`Gran amistad en el corral con ${friendNames.slice(0, 2).join(', ')} (+${bonus}%)`);
    }
  } else if (pet.personality === 'alegre' || pet.personality === 'protector') {
    score -= 6;
    cons.push('Echa de menos compartir recinto con un compañero compatible (-6%)');
  }

  // Basic comfort props (mandatory for high comfort)
  if (hasProp('pet_bed') || hasProp('plush_') || hasProp('house_') || hasProp('gazebo')) {
    score += 8;
    pros.push('Tiene refugio o cama acogedora (+8%)');
  } else {
    score -= 10;
    cons.push('Falta una cama, peluche o cabaña (-10%)');
  }
  if (hasProp('feeder_bowl')) {
    score += 5;
    pros.push('Comedero disponible (+5%)');
  } else {
    score -= 5;
    cons.push('Sin comedero propio en el corral (-5%)');
  }

  // VERY STRICT TYPE-SPECIFIC TERRAIN COVERAGE & HAZARD RULES
  if (types.includes('fuego')) {
    if (enc.waterCount > 0) {
      score -= 48;
      cons.push('¡Peligro! Agua dentro del recinto de Fuego (-48%)');
    } else if (nearbyWater >= 2) {
      score -= 22;
      cons.push('Humedad o agua demasiado cerca de la valla (-22%)');
    }
    if (enc.snowCount > 0 || nearbySnow >= 3) {
      score -= 42;
      cons.push('El frío y la nieve apagan su llama (-42%)');
    }
    if (volcanicPct >= 0.45 || desertPct >= 0.5) {
      score += 26;
      pros.push('Suelo cálido volcánico o árido dominante (+26%)');
    } else if (enc.volcanicCount >= 3 || enc.desertCount >= 3) {
      score += 10;
      pros.push('Algo de suelo cálido (+10%, necesita más cobertura)');
    } else {
      score -= 26;
      cons.push('¡Exige al menos 45% de suelo volcánico o desierto! (-26%)');
    }
    if (hasProp('campfire') || hasProp('volcanic_vent') || hasProp('bonfire_pit')) {
      score += 12;
      pros.push('Fuente de calor/hoguera cerca (+12%)');
    } else {
      cons.push('Añade una hoguera o fumarola volcánica');
    }
  }

  if (types.includes('electrico')) {
    if (enc.waterCount > 0) {
      score -= 40;
      cons.push('¡Inseguro! Agua dentro del recinto Eléctrico (-40%)');
    } else if (nearbyWater >= 2) {
      score -= 18;
      cons.push('Agua demasiado próxima a su valla (-18%)');
    }
    if (enc.mudCount >= 1) {
      score -= 20;
      cons.push('Detesta el barro húmedo (-20%)');
    }
    if (grassPct >= 0.45 && (hasProp('lamp_post') || hasProp('flower_bush') || hasProp('wind_chime_post'))) {
      score += 24;
      pros.push('Pradera seca, despejada y luminosa (+24%)');
    } else if (grassPct >= 0.4) {
      score += 10;
      cons.push('Añade farolas o flores para iluminar su pradera');
    } else {
      score -= 20;
      cons.push('Necesita pradera seca de césped (+45% suelo) (-20%)');
    }
  }

  if (types.includes('agua')) {
    if (waterPct >= 0.35 && enc.waterCount >= 4) {
      score += 28;
      pros.push('Amplio estanque de agua fresca dentro (+28%)');
    } else if (enc.waterCount >= 2 || hasProp('fountain')) {
      score += 10;
      cons.push('Quiere un estanque más grande (≥35% agua)');
    } else {
      score -= 38;
      cons.push('¡Exige estanque de Agua (≥35% del suelo)! (-38%)');
    }
    if (enc.volcanicCount > 0 || hasProp('campfire') || hasProp('volcanic_vent')) {
      score -= 38;
      cons.push('El calor volcánico/hoguera lo reseca gravemente (-38%)');
    }
    if (enc.desertCount >= 2) {
      score -= 28;
      cons.push('El desierto es demasiado árido para tipo Agua (-28%)');
    }
  }

  if (types.includes('hielo')) {
    if (snowPct >= 0.5 && (hasProp('snow_rock') || hasProp('tree_pine') || hasProp('tree_crystal'))) {
      score += 28;
      pros.push('Entorno glaciar completo de nieve y hielo (+28%)');
    } else if (snowPct >= 0.35) {
      score += 12;
      cons.push('Falta más nieve (≥50%) y pinos/rocas heladas');
    } else {
      score -= 34;
      cons.push('¡Exige al menos 50% de suelo de Nieve o Hielo! (-34%)');
    }
    if (enc.volcanicCount > 0 || nearbyVolcanic >= 2 || hasProp('campfire') || enc.desertCount >= 1) {
      score -= 44;
      cons.push('¡Demasiado calor (hoguera/desierto/volcán)! (-44%)');
    }
  }

  if (types.includes('planta') || types.includes('bicho')) {
    const hasTrees =
      hasProp('tree_oak') ||
      hasProp('tree_jungle') ||
      hasProp('tree_sakura') ||
      hasProp('tree_bamboo') ||
      hasProp('tree_willow') ||
      hasProp('tree_apple');
    if ((junglePct >= 0.45 || grassPct >= 0.55) && hasTrees) {
      score += 24;
      pros.push('Vegetación frondosa y árboles naturales (+24%)');
    } else {
      score -= 24;
      cons.push('¡Exige suelo de jungla/pradera (≥45%) Y árboles dentro! (-24%)');
    }
    if (enc.volcanicCount > 0 || hasProp('campfire') || hasProp('bonfire_pit')) {
      score -= 40;
      cons.push('El fuego y suelo volcánico lo aterran (-40%)');
    }
    if (enc.snowCount >= 1) {
      score -= 26;
      cons.push('La nieve marchita su hábitat natural (-26%)');
    }
  }

  if (types.includes('roca') || types.includes('tierra')) {
    if ((desertPct >= 0.45 || volcanicPct >= 0.45) && (hasProp('rock_big') || hasProp('rock_small') || hasProp('cactus'))) {
      score += 26;
      pros.push('Terreno rocoso/árido con peñascos ideal (+26%)');
    } else if (desertPct >= 0.3 || volcanicPct >= 0.3) {
      score += 10;
      cons.push('Añade más arena/desierto (≥45%) y rocas o cactus');
    } else {
      score -= 26;
      cons.push('¡Exige suelo de desierto, arena o volcánico (≥45%)! (-26%)');
    }
    if (enc.waterCount >= 1) {
      score -= 34;
      cons.push('¡El agua en su corral lo incomoda muchísimo! (-34%)');
    }
  }

  if (types.includes('fantasma') || types.includes('siniestro') || types.includes('veneno')) {
    if (autumnPct >= 0.45 && (hasProp('tree_autumn') || hasProp('mushrooms') || hasProp('glow_mushrooms') || hasProp('house_purple'))) {
      score += 26;
      pros.push('Ambiente otoñal y misterioso perfecto (+26%)');
    } else if (autumnPct >= 0.25) {
      score += 10;
      cons.push('Añade más suelo otoñal (≥45%) y setas o árboles otoñales');
    } else {
      score -= 24;
      cons.push('¡Exige suelo otoñal (≥45%) y ambiente sombrío! (-24%)');
    }
  }

  if (types.includes('hada') || types.includes('psiquico')) {
    const cozyProps =
      hasProp('tree_sakura') ||
      hasProp('flower_bush') ||
      hasProp('flower_arch') ||
      hasProp('house_pink') ||
      hasProp('plush_') ||
      hasProp('crystal_cluster');
    if (cozyProps && (enc.dominantTheme === 'Acogedor' || enc.dominantTheme === 'Pradera')) {
      score += 24;
      pros.push('Entorno sereno, mágico y florido (+24%)');
    } else {
      score -= 22;
      cons.push('¡Exige flores, cerezos, tarima acogedora o cristales! (-22%)');
    }
    if (enc.mudCount >= 1 || enc.volcanicCount >= 1) {
      score -= 28;
      cons.push('Detesta el barro y el suelo volcánico (-28%)');
    }
  }

  if (types.includes('dragon') || types.includes('acero')) {
    if (volcanicPct >= 0.4 || desertPct >= 0.4 || hasProp('rock_big') || hasProp('crystal_cluster')) {
      score += 22;
      pros.push('Terreno imponente digno de su especie (+22%)');
    } else {
      score -= 20;
      cons.push('Exige terreno volcánico/rocoso o cristales nobles (-20%)');
    }
  }

  if (types.includes('normal') || types.includes('volador') || types.includes('lucha')) {
    if (enc.dominantTheme === pet.preferredTheme && enc.propCount >= 3) {
      score += 20;
      pros.push(`Hábitat ${enc.dominantTheme} completo y bien equipado (+20%)`);
    } else if (enc.propCount < 2) {
      score -= 14;
      cons.push('Necesita al menos 3 decoraciones/muebles en su recinto (-14%)');
    }
  }

  // Strict Dominant Theme Match Bonus vs Mismatch Penalty
  if (enc.dominantTheme === pet.preferredTheme) {
    if (!pros.some((p) => p.includes('Hábitat') || p.includes('Temática'))) {
      score += 12;
      pros.push(`Bioma dominante ${enc.dominantTheme} coincide (+12%)`);
    }
  } else {
    score -= 14;
    cons.push(`El corral es ${enc.dominantTheme}, pero prefiere ${pet.preferredTheme} (-14%)`);
  }

  // Equipped craftable accessory bonus
  if (pet.equippedAccessoryId) {
    const acc = ACCESSORY_MAP.get(pet.equippedAccessoryId);
    if (acc) {
      score += acc.compatBonus;
      pros.push(`${acc.name} equipado (+${acc.compatBonus}%)`);
    }
  }

  // Equipped boutique clothing reaction (likes / dislikes!)
  if (pet.equippedClothingId) {
    const cloth = CLOTHING_MAP.get(pet.equippedClothingId);
    if (cloth) {
      const react = evaluateClothingReaction(pet, pet.equippedClothingId);
      score += react.compatBonus;
      if (react.compatBonus > 0) {
        pros.push(`${cloth.name} le encanta (+${react.compatBonus}%)`);
      } else if (react.compatBonus < 0) {
        cons.push(`No le gusta llevar ${cloth.name} (${react.compatBonus}%)`);
      }
    }
  }

  const finalScore = Math.max(0, Math.min(100, Math.round(score)));
  const status: EnclosureCompatibility['status'] =
    finalScore >= 80
      ? 'ideal'
      : finalScore >= 56
      ? 'aceptable'
      : finalScore >= 34
      ? 'incomodo'
      : 'peligroso';

  return { score: finalScore, status, pros, cons };
}

export function pickPointInsideEnclosure(
  enc: EnclosureInfo,
  save: FarmSaveData,
  allowWater: boolean
): { x: number; y: number } {
  const candidates = enc.tiles.filter((t) => {
    const ter = save.terrain[tileIndex(t.col, t.row)];
    if (!allowWater && ter === 'water') return false;
    return true;
  });
  const pool = candidates.length > 0 ? candidates : enc.tiles;
  const pick = pool[Math.floor(Math.random() * pool.length)];
  return {
    x: (pick.col + 0.5) * TILE_PX + (Math.random() - 0.5) * 10,
    y: (pick.row + 0.5) * TILE_PX + (Math.random() - 0.5) * 10,
  };
}
