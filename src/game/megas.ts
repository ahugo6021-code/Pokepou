import { getFamilyEvolutionLine } from './evolutions';
import { POKEDEX_MAP, PORTRAIT_BASE } from './pokedex';
import type { PokemonSpecies } from './types';

export interface OfficialMegaForm {
  formId: string;
  name: string;
  hasSprite: boolean;
  hasPortrait: boolean;
  pokeApiId?: number;
}

export interface MegaStatProfile {
  atkMult: number;
  defMult: number;
  speedMult: number;
  cdMult: number;
  shieldPct: number;
  summary: string;
}

export interface ResolvedMegaInfo {
  isOfficial: boolean;
  displayDex: number;
  displayPad: string;
  formId: string | null;
  pokeApiId: number | null;
  hasOfficialPortrait: boolean;
  name: string;
  buffs: MegaStatProfile;
}

export const MEGA_DURATION_SEC = 15;
export const MEGA_CHARGE_PER_SEC = 3.2; // Reaches 100% passively in ~31s

// Exact Mega Evolution subgroup IDs verified from PMDCollab/SpriteCollab/master/tracker.json
export const OFFICIAL_MEGAS: Record<number, OfficialMegaForm[]> = {
  3: [{ formId: '0001', name: 'Mega Venusaur', hasSprite: false, hasPortrait: true, pokeApiId: 10033 }],
  6: [
    { formId: '0001', name: 'Mega Charizard X', hasSprite: true, hasPortrait: true, pokeApiId: 10034 },
    { formId: '0002', name: 'Mega Charizard Y', hasSprite: false, hasPortrait: true, pokeApiId: 10035 },
  ],
  9: [{ formId: '0001', name: 'Mega Blastoise', hasSprite: false, hasPortrait: true, pokeApiId: 10036 }],
  15: [{ formId: '0001', name: 'Mega Beedrill', hasSprite: false, hasPortrait: true, pokeApiId: 10090 }],
  18: [{ formId: '0001', name: 'Mega Pidgeot', hasSprite: false, hasPortrait: true, pokeApiId: 10073 }],
  26: [
    { formId: '0002', name: 'Mega Raichu X', hasSprite: false, hasPortrait: true },
    { formId: '0003', name: 'Mega Raichu Y', hasSprite: false, hasPortrait: true },
  ],
  36: [{ formId: '0001', name: 'Mega Clefable', hasSprite: false, hasPortrait: true }],
  65: [{ formId: '0001', name: 'Mega Alakazam', hasSprite: true, hasPortrait: true, pokeApiId: 10037 }],
  71: [{ formId: '0001', name: 'Mega Victreebel', hasSprite: false, hasPortrait: true }],
  80: [{ formId: '0002', name: 'Mega Slowbro', hasSprite: true, hasPortrait: true, pokeApiId: 10071 }],
  94: [{ formId: '0001', name: 'Mega Gengar', hasSprite: true, hasPortrait: true, pokeApiId: 10038 }],
  115: [{ formId: '0001', name: 'Mega Kangaskhan', hasSprite: true, hasPortrait: false, pokeApiId: 10039 }],
  121: [{ formId: '0001', name: 'Mega Starmie', hasSprite: false, hasPortrait: true }],
  127: [{ formId: '0001', name: 'Mega Pinsir', hasSprite: false, hasPortrait: true, pokeApiId: 10040 }],
  130: [{ formId: '0001', name: 'Mega Gyarados', hasSprite: false, hasPortrait: true, pokeApiId: 10041 }],
  142: [{ formId: '0001', name: 'Mega Aerodactyl', hasSprite: true, hasPortrait: true, pokeApiId: 10042 }],
  149: [{ formId: '0001', name: 'Mega Dragonite', hasSprite: false, hasPortrait: true }],
  150: [
    { formId: '0002', name: 'Mega Mewtwo Y', hasSprite: true, hasPortrait: true, pokeApiId: 10044 },
    { formId: '0001', name: 'Mega Mewtwo X', hasSprite: false, hasPortrait: true, pokeApiId: 10043 },
  ],
  154: [{ formId: '0001', name: 'Mega Meganium', hasSprite: false, hasPortrait: true }],
  160: [{ formId: '0001', name: 'Mega Feraligatr', hasSprite: false, hasPortrait: true }],
  181: [{ formId: '0001', name: 'Mega Ampharos', hasSprite: false, hasPortrait: true, pokeApiId: 10045 }],
  208: [{ formId: '0001', name: 'Mega Steelix', hasSprite: true, hasPortrait: true, pokeApiId: 10072 }],
  212: [{ formId: '0001', name: 'Mega Scizor', hasSprite: false, hasPortrait: true, pokeApiId: 10046 }],
  214: [{ formId: '0001', name: 'Mega Heracross', hasSprite: false, hasPortrait: true, pokeApiId: 10047 }],
  227: [{ formId: '0001', name: 'Mega Skarmory', hasSprite: true, hasPortrait: true }],
  229: [{ formId: '0001', name: 'Mega Houndoom', hasSprite: true, hasPortrait: true, pokeApiId: 10048 }],
  248: [{ formId: '0001', name: 'Mega Tyranitar', hasSprite: true, hasPortrait: true, pokeApiId: 10049 }],
  254: [{ formId: '0001', name: 'Mega Sceptile', hasSprite: true, hasPortrait: true, pokeApiId: 10065 }],
  257: [{ formId: '0001', name: 'Mega Blaziken', hasSprite: false, hasPortrait: true, pokeApiId: 10050 }],
  260: [{ formId: '0001', name: 'Mega Swampert', hasSprite: false, hasPortrait: true, pokeApiId: 10064 }],
  282: [{ formId: '0001', name: 'Mega Gardevoir', hasSprite: true, hasPortrait: true, pokeApiId: 10051 }],
  302: [{ formId: '0001', name: 'Mega Sableye', hasSprite: true, hasPortrait: true, pokeApiId: 10066 }],
  303: [{ formId: '0001', name: 'Mega Mawile', hasSprite: true, hasPortrait: true, pokeApiId: 10052 }],
  306: [{ formId: '0001', name: 'Mega Aggron', hasSprite: false, hasPortrait: true, pokeApiId: 10053 }],
  308: [{ formId: '0001', name: 'Mega Medicham', hasSprite: true, hasPortrait: true, pokeApiId: 10054 }],
  310: [{ formId: '0001', name: 'Mega Manectric', hasSprite: true, hasPortrait: true, pokeApiId: 10055 }],
  319: [{ formId: '0001', name: 'Mega Sharpedo', hasSprite: true, hasPortrait: true, pokeApiId: 10070 }],
  323: [{ formId: '0001', name: 'Mega Camerupt', hasSprite: true, hasPortrait: true, pokeApiId: 10087 }],
  334: [{ formId: '0001', name: 'Mega Altaria', hasSprite: true, hasPortrait: true, pokeApiId: 10067 }],
  354: [{ formId: '0001', name: 'Mega Banette', hasSprite: true, hasPortrait: true, pokeApiId: 10056 }],
  358: [{ formId: '0001', name: 'Mega Chimecho', hasSprite: true, hasPortrait: true }],
  359: [
    { formId: '0001', name: 'Mega Absol', hasSprite: true, hasPortrait: true, pokeApiId: 10057 },
    { formId: '0002', name: 'Mega Absol Z', hasSprite: false, hasPortrait: true },
  ],
  362: [{ formId: '0001', name: 'Mega Glalie', hasSprite: true, hasPortrait: true, pokeApiId: 10074 }],
  373: [{ formId: '0001', name: 'Mega Salamence', hasSprite: false, hasPortrait: true, pokeApiId: 10089 }],
  376: [{ formId: '0001', name: 'Mega Metagross', hasSprite: false, hasPortrait: true, pokeApiId: 10076 }],
  380: [{ formId: '0001', name: 'Mega Latias', hasSprite: true, hasPortrait: true, pokeApiId: 10062 }],
  381: [{ formId: '0001', name: 'Mega Latios', hasSprite: true, hasPortrait: true, pokeApiId: 10063 }],
  384: [{ formId: '0001', name: 'Mega Rayquaza', hasSprite: true, hasPortrait: true, pokeApiId: 10079 }],
  398: [{ formId: '0001', name: 'Mega Staraptor', hasSprite: false, hasPortrait: true }],
  428: [{ formId: '0001', name: 'Mega Lopunny', hasSprite: true, hasPortrait: true, pokeApiId: 10088 }],
  445: [
    { formId: '0001', name: 'Mega Garchomp', hasSprite: false, hasPortrait: true, pokeApiId: 10058 },
    { formId: '0002', name: 'Mega Garchomp Z', hasSprite: false, hasPortrait: true },
  ],
  448: [
    { formId: '0001', name: 'Mega Lucario', hasSprite: true, hasPortrait: true, pokeApiId: 10059 },
    { formId: '0002', name: 'Mega Lucario Z', hasSprite: false, hasPortrait: true },
  ],
  460: [{ formId: '0001', name: 'Mega Abomasnow', hasSprite: false, hasPortrait: true, pokeApiId: 10060 }],
  475: [{ formId: '0001', name: 'Mega Gallade', hasSprite: true, hasPortrait: true, pokeApiId: 10068 }],
  478: [{ formId: '0001', name: 'Mega Froslass', hasSprite: false, hasPortrait: true }],
  485: [{ formId: '0001', name: 'Mega Heatran', hasSprite: false, hasPortrait: true }],
  491: [{ formId: '0002', name: 'Mega Darkrai', hasSprite: true, hasPortrait: true }],
  500: [{ formId: '0001', name: 'Mega Emboar', hasSprite: false, hasPortrait: true }],
  530: [{ formId: '0001', name: 'Mega Excadrill', hasSprite: true, hasPortrait: true }],
  531: [{ formId: '0001', name: 'Mega Audino', hasSprite: false, hasPortrait: true, pokeApiId: 10069 }],
  545: [{ formId: '0001', name: 'Mega Scolipede', hasSprite: false, hasPortrait: true }],
  560: [{ formId: '0001', name: 'Mega Scrafty', hasSprite: true, hasPortrait: true }],
  604: [{ formId: '0001', name: 'Mega Eelektross', hasSprite: true, hasPortrait: true }],
  609: [{ formId: '0001', name: 'Mega Chandelure', hasSprite: false, hasPortrait: true }],
  623: [{ formId: '0001', name: 'Mega Golurk', hasSprite: false, hasPortrait: true }],
  652: [{ formId: '0001', name: 'Mega Chesnaught', hasSprite: false, hasPortrait: true }],
  655: [{ formId: '0001', name: 'Mega Delphox', hasSprite: false, hasPortrait: true }],
  658: [{ formId: '0002', name: 'Mega Greninja', hasSprite: false, hasPortrait: true }],
  668: [{ formId: '0001', name: 'Mega Pyroar', hasSprite: false, hasPortrait: true }],
  670: [{ formId: '0006', name: 'Mega Floette', hasSprite: true, hasPortrait: true }],
  678: [{ formId: '0001', name: 'Mega Meowstic', hasSprite: false, hasPortrait: true }],
  687: [{ formId: '0001', name: 'Mega Malamar', hasSprite: false, hasPortrait: true }],
  689: [{ formId: '0001', name: 'Mega Barbaracle', hasSprite: false, hasPortrait: true }],
  691: [{ formId: '0001', name: 'Mega Dragalge', hasSprite: true, hasPortrait: true }],
  701: [{ formId: '0001', name: 'Mega Hawlucha', hasSprite: true, hasPortrait: true }],
  718: [{ formId: '0005', name: 'Mega Zygarde', hasSprite: true, hasPortrait: true }],
  719: [{ formId: '0001', name: 'Mega Diancie', hasSprite: true, hasPortrait: true, pokeApiId: 10075 }],
  740: [{ formId: '0001', name: 'Mega Crabominable', hasSprite: false, hasPortrait: true }],
  768: [{ formId: '0001', name: 'Mega Golisopod', hasSprite: false, hasPortrait: true }],
  780: [{ formId: '0001', name: 'Mega Drampa', hasSprite: true, hasPortrait: true }],
  801: [{ formId: '0002', name: 'Mega Magearna', hasSprite: false, hasPortrait: true }],
  807: [{ formId: '0001', name: 'Mega Zeraora', hasSprite: true, hasPortrait: true }],
  870: [{ formId: '0001', name: 'Mega Falinks', hasSprite: false, hasPortrait: true }],
  952: [{ formId: '0001', name: 'Mega Scovillain', hasSprite: false, hasPortrait: true }],
  970: [{ formId: '0001', name: 'Mega Glimmora', hasSprite: false, hasPortrait: true }],
  978: [{ formId: '0003', name: 'Mega Tatsugiri', hasSprite: true, hasPortrait: true }],
  998: [{ formId: '0001', name: 'Mega Baxcalibur', hasSprite: false, hasPortrait: true }],
};

export function getMegaPortraitUrl(pad: string, formId: string, isShiny = false): string {
  return `${PORTRAIT_BASE}/${pad}/${formId}/${isShiny ? '0001/' : ''}Normal.png`;
}

export function getMegaBuffsForSpecies(pk: PokemonSpecies, isOfficial: boolean): MegaStatProfile {
  // Subtle species-specific variation so every Pokémon feels distinct in Mega form
  const bonus = isOfficial ? 0.04 : 0;
  switch (pk.archetype) {
    case 'Velocista':
      return {
        atkMult: 1.24 + bonus,
        defMult: 1.12,
        speedMult: 1.24,
        cdMult: 0.78,
        shieldPct: 0.08,
        summary: `+${Math.round((0.24 + bonus) * 100)}% ATQ · +24% VEL · -22% CD`,
      };
    case 'Tanque':
      return {
        atkMult: 1.2 + bonus,
        defMult: 1.38 + bonus,
        speedMult: 1.12,
        cdMult: 0.86,
        shieldPct: 0.16,
        summary: `+${Math.round((0.38 + bonus) * 100)}% DEF · +${Math.round((0.2 + bonus) * 100)}% ATQ · +16% PS`,
      };
    case 'Artillero':
      return {
        atkMult: 1.32 + bonus,
        defMult: 1.16,
        speedMult: 1.14,
        cdMult: 0.8,
        shieldPct: 0.1,
        summary: `+${Math.round((0.32 + bonus) * 100)}% ATQ · -20% CD · +14% VEL`,
      };
    case 'Asesino':
      return {
        atkMult: 1.3 + bonus,
        defMult: 1.14,
        speedMult: 1.22,
        cdMult: 0.82,
        shieldPct: 0.08,
        summary: `+${Math.round((0.3 + bonus) * 100)}% ATQ · +22% VEL · -18% CD`,
      };
    case 'Equilibrado':
    default:
      return {
        atkMult: 1.25 + bonus,
        defMult: 1.24 + bonus,
        speedMult: 1.18,
        cdMult: 0.84,
        shieldPct: 0.12,
        summary: `+${Math.round((0.25 + bonus) * 100)}% ATQ · +${Math.round((0.24 + bonus) * 100)}% DEF · +18% VEL`,
      };
  }
}

export function resolveMegaForFighter(currentDex: number, evoChain: number[]): ResolvedMegaInfo {
  // Check current species first, then final species in the battle evolution chain
  const candidates = [currentDex, ...[...evoChain].reverse()];
  for (const d of candidates) {
    const forms = OFFICIAL_MEGAS[d];
    if (forms && forms.length > 0) {
      const form = forms[0];
      const sp = POKEDEX_MAP.get(d) || POKEDEX_MAP.get(currentDex)!;
      return {
        isOfficial: true,
        displayDex: sp.dex,
        displayPad: sp.pad,
        formId: form.formId,
        pokeApiId: form.pokeApiId ?? null,
        hasOfficialPortrait: form.hasPortrait,
        name: form.name,
        buffs: getMegaBuffsForSpecies(sp, true),
      };
    }
  }

  // Universal Mega Evolution for species without an official Mega form
  const sp = POKEDEX_MAP.get(currentDex) || POKEDEX_MAP.get(1)!;
  return {
    isOfficial: false,
    displayDex: sp.dex,
    displayPad: sp.pad,
    formId: null,
    pokeApiId: null,
    hasOfficialPortrait: false,
    name: `Mega ${sp.name}`,
    buffs: getMegaBuffsForSpecies(sp, false),
  };
}

export function getFamilyOfficialMega(baseDex: number): { dex: number; pad: string; form: OfficialMegaForm; buffs: MegaStatProfile } | null {
  const line = getFamilyEvolutionLine(baseDex);
  for (const d of [...line.allDexes].reverse()) {
    const forms = OFFICIAL_MEGAS[d];
    if (forms && forms.length > 0) {
      const sp = POKEDEX_MAP.get(d);
      if (sp) {
        return {
          dex: sp.dex,
          pad: sp.pad,
          form: forms[0],
          buffs: getMegaBuffsForSpecies(sp, true),
        };
      }
    }
  }
  return null;
}
