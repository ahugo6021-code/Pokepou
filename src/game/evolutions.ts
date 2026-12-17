import { EVO_EDGES_6_9 } from './pokedexGen6to9';

const EVO_EDGES: Record<number, number[]> = {
  // Gen 1 + cross-gen
  1: [2], 2: [3],
  4: [5], 5: [6],
  7: [8], 8: [9],
  10: [11], 11: [12],
  13: [14], 14: [15],
  16: [17], 17: [18],
  19: [20],
  21: [22],
  23: [24],
  172: [25], 25: [26],
  27: [28],
  29: [30], 30: [31],
  32: [33], 33: [34],
  173: [35], 35: [36],
  37: [38],
  174: [39], 39: [40],
  41: [42], 42: [169],
  43: [44], 44: [45, 182],
  46: [47],
  48: [49],
  50: [51],
  52: [53],
  54: [55],
  56: [57],
  58: [59],
  60: [61], 61: [62, 186],
  63: [64], 64: [65],
  66: [67], 67: [68],
  69: [70], 70: [71],
  72: [73],
  74: [75], 75: [76],
  77: [78],
  79: [80, 199],
  81: [82], 82: [462],
  84: [85],
  86: [87],
  88: [89],
  90: [91],
  92: [93], 93: [94],
  95: [208],
  96: [97],
  98: [99],
  100: [101],
  102: [103],
  104: [105],
  236: [106, 107, 237],
  108: [463],
  109: [110],
  111: [112], 112: [464],
  440: [113], 113: [242],
  114: [465],
  116: [117], 117: [230],
  118: [119],
  120: [121],
  439: [122],
  123: [212],
  238: [124],
  239: [125], 125: [466],
  240: [126], 126: [467],
  129: [130],
  133: [134, 135, 136, 196, 197, 470, 471],
  137: [233], 233: [474],
  138: [139],
  140: [141],
  446: [143],
  147: [148], 148: [149],

  // Gen 2 + cross-gen
  152: [153], 153: [154],
  155: [156], 156: [157],
  158: [159], 159: [160],
  161: [162],
  163: [164],
  165: [166],
  167: [168],
  170: [171],
  175: [176], 176: [468],
  177: [178],
  179: [180], 180: [181],
  298: [183], 183: [184],
  438: [185],
  187: [188], 188: [189],
  190: [424],
  191: [192],
  193: [469],
  194: [195],
  198: [430],
  200: [429],
  360: [202],
  204: [205],
  207: [472],
  209: [210],
  215: [461],
  216: [217],
  218: [219],
  220: [221], 221: [473],
  223: [224],
  458: [226],
  228: [229],
  231: [232],
  246: [247], 247: [248],

  // Gen 3 + cross-gen
  252: [253], 253: [254],
  255: [256], 256: [257],
  258: [259], 259: [260],
  261: [262],
  263: [264],
  265: [266, 268], 266: [267], 268: [269],
  270: [271], 271: [272],
  273: [274], 274: [275],
  276: [277],
  278: [279],
  280: [281], 281: [282, 475],
  283: [284],
  285: [286],
  287: [288], 288: [289],
  290: [291, 292],
  293: [294], 294: [295],
  296: [297],
  299: [476],
  300: [301],
  304: [305], 305: [306],
  307: [308],
  309: [310],
  406: [315], 315: [407],
  316: [317],
  318: [319],
  320: [321],
  322: [323],
  325: [326],
  328: [329], 329: [330],
  331: [332],
  333: [334],
  339: [340],
  341: [342],
  343: [344],
  345: [346],
  347: [348],
  349: [350],
  353: [354],
  355: [356], 356: [477],
  433: [358],
  361: [362, 478],
  363: [364], 364: [365],
  366: [367, 368],
  371: [372], 372: [373],
  374: [375], 375: [376],

  // Gen 4
  387: [388], 388: [389],
  390: [391], 391: [392],
  393: [394], 394: [395],
  396: [397], 397: [398],
  399: [400],
  401: [402],
  403: [404], 404: [405],
  408: [409],
  410: [411],
  412: [413, 414],
  415: [416],
  418: [419],
  420: [421],
  422: [423],
  425: [426],
  427: [428],
  431: [432],
  434: [435],
  436: [437],
  443: [444], 444: [445],
  447: [448],
  449: [450],
  451: [452],
  453: [454],
  456: [457],
  459: [460],

  // Gen 5
  495: [496], 496: [497],
  498: [499], 499: [500],
  501: [502], 502: [503],
  504: [505],
  506: [507], 507: [508],
  509: [510],
  511: [512],
  513: [514],
  515: [516],
  517: [518],
  519: [520], 520: [521],
  522: [523],
  524: [525], 525: [526],
  527: [528],
  529: [530],
  532: [533], 533: [534],
  535: [536], 536: [537],
  540: [541], 541: [542],
  543: [544], 544: [545],
  546: [547],
  548: [549],
  551: [552], 552: [553],
  554: [555],
  557: [558],
  559: [560],
  562: [563],
  564: [565],
  566: [567],
  568: [569],
  570: [571],
  572: [573],
  574: [575], 575: [576],
  577: [578], 578: [579],
  580: [581],
  582: [583], 583: [584],
  585: [586],
  588: [589],
  590: [591],
  592: [593],
  595: [596],
  597: [598],
  599: [600], 600: [601],
  602: [603], 603: [604],
  605: [606],
  607: [608], 608: [609],
  610: [611], 611: [612],
  613: [614],
  616: [617],
  619: [620],
  622: [623],
  624: [625],
  627: [628],
  629: [630],
  633: [634], 634: [635],
  636: [637],
};

// Merge Gen 6–9 and cross-gen evolution edges cleanly without overwriting existing branches
for (const [parentStr, children] of Object.entries(EVO_EDGES_6_9)) {
  const parent = Number(parentStr);
  const existing = EVO_EDGES[parent] || [];
  const merged = Array.from(new Set([...existing, ...children]));
  EVO_EDGES[parent] = merged;
}

const PARENT_MAP = new Map<number, number>();
for (const [parentStr, children] of Object.entries(EVO_EDGES)) {
  const parent = Number(parentStr);
  for (const child of children) {
    PARENT_MAP.set(child, parent);
  }
}

export function getBaseDex(dex: number): number {
  let cur = dex;
  let guard = 0;
  while (PARENT_MAP.has(cur) && guard < 5) {
    cur = PARENT_MAP.get(cur)!;
    guard++;
  }
  return cur;
}

export function isBaseForm(dex: number): boolean {
  return getBaseDex(dex) === dex;
}

export function getEvolutionTargets(dex: number): number[] {
  return EVO_EDGES[dex] ? [...EVO_EDGES[dex]] : [];
}

export interface FamilyEvolutionLine {
  baseDex: number;
  hasEvolution: boolean;
  maxStages: number;
  stage1: number;
  stage2: number[];
  stage3: number[];
  allDexes: number[];
}

const familyCache = new Map<number, FamilyEvolutionLine>();

export function getFamilyEvolutionLine(anyDex: number): FamilyEvolutionLine {
  const baseDex = getBaseDex(anyDex);
  const cached = familyCache.get(baseDex);
  if (cached) return cached;

  const stage2 = EVO_EDGES[baseDex] ? [...EVO_EDGES[baseDex]] : [];
  const stage3Set = new Set<number>();
  for (const s2 of stage2) {
    const next = EVO_EDGES[s2];
    if (next) {
      for (const s3 of next) stage3Set.add(s3);
    }
  }
  const stage3 = Array.from(stage3Set);
  const hasEvolution = stage2.length > 0;
  const maxStages = stage3.length > 0 ? 3 : stage2.length > 0 ? 2 : 1;
  const allDexes = [baseDex, ...stage2, ...stage3];

  const info: FamilyEvolutionLine = {
    baseDex,
    hasEvolution,
    maxStages,
    stage1: baseDex,
    stage2,
    stage3,
    allDexes,
  };
  familyCache.set(baseDex, info);
  return info;
}

export function rollBattleEvoChain(anyDex: number): {
  baseDex: number;
  hasEvolution: boolean;
  chain: number[];
  thresholds: number[];
} {
  const line = getFamilyEvolutionLine(anyDex);
  if (!line.hasEvolution) {
    // No evolution: 3 awakening tiers (Base -> Despertar I -> Despertar II) to equalize pacing
    return {
      baseDex: line.baseDex,
      hasEvolution: false,
      chain: [line.baseDex],
      thresholds: [90, 195],
    };
  }

  const chain: number[] = [line.stage1];
  const s2Choices = EVO_EDGES[line.stage1] || [];
  if (s2Choices.length > 0) {
    const s2 = s2Choices[Math.floor(Math.random() * s2Choices.length)];
    chain.push(s2);
    const s3Choices = EVO_EDGES[s2] || [];
    if (s3Choices.length > 0) {
      const s3 = s3Choices[Math.floor(Math.random() * s3Choices.length)];
      chain.push(s3);
    }
  }

  const thresholds = chain.length >= 3 ? [95, 210] : [115];
  return {
    baseDex: line.baseDex,
    hasEvolution: true,
    chain,
    thresholds,
  };
}

export interface StageStatProfile {
  stage: number;
  hpMult: number;
  powerMult: number;
  defMult: number;
  speedMult: number;
  title: string;
}

export function getStageStatProfile(
  stage: number,
  maxStages: number,
  hasEvolution: boolean
): StageStatProfile {
  if (!hasEvolution) {
    // Starts on par with evolving lines and scales smoothly through Awakening stages
    if (stage <= 1) {
      return { stage: 1, hpMult: 0.94, powerMult: 0.95, defMult: 0.96, speedMult: 0.97, title: 'Base' };
    }
    if (stage === 2) {
      return { stage: 2, hpMult: 1.04, powerMult: 1.05, defMult: 1.03, speedMult: 1.02, title: 'Despertar I' };
    }
    return { stage: 3, hpMult: 1.14, powerMult: 1.14, defMult: 1.10, speedMult: 1.07, title: 'Despertar II' };
  }

  if (maxStages >= 3) {
    if (stage <= 1) {
      return { stage: 1, hpMult: 0.94, powerMult: 0.95, defMult: 0.96, speedMult: 0.97, title: 'Etapa 1/3' };
    }
    if (stage === 2) {
      return { stage: 2, hpMult: 1.05, powerMult: 1.05, defMult: 1.04, speedMult: 1.02, title: 'Etapa 2/3' };
    }
    return { stage: 3, hpMult: 1.15, powerMult: 1.14, defMult: 1.10, speedMult: 1.07, title: 'Etapa 3/3' };
  }

  // 2-stage line
  if (stage <= 1) {
    return { stage: 1, hpMult: 0.95, powerMult: 0.96, defMult: 0.97, speedMult: 0.98, title: 'Etapa 1/2' };
  }
  return { stage: 2, hpMult: 1.14, powerMult: 1.13, defMult: 1.09, speedMult: 1.06, title: 'Etapa 2/2' };
}
