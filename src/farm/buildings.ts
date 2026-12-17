import type { BallId, LureId, MedicineId, OrderRequirement } from './types';

// --- LEVEL-UNLOCKED HELPER POKÉMON (AUTOMATIC FARM ASSISTANTS!) ---

export interface HelperPokemonDef {
  id: string;
  dex: number;
  name: string;
  role: string;
  minLevel: number;
  perkSummary: string;
  comicLines: string[];
  craftSpeedBonus?: number;
  cropSpeedBonus?: number;
  happinessAura?: number;
  healthAura?: number;
  xpBonus?: number;
  coinBonus?: number;
  eggSpeedBonus?: number;
}

export const HELPER_POKEMON: HelperPokemonDef[] = [
  {
    id: 'helper_chansey',
    dex: 113,
    name: 'Chansey',
    role: 'Enfermera del Santuario',
    minLevel: 3,
    perkSummary: 'Cuida la salud de toda la granja y recupera vitalidad poco a poco.',
    comicLines: ['¡Todos sanitos!', '¡Un descanso extra!', '¡Ánimo, amigos!'],
    healthAura: 1,
  },
  {
    id: 'helper_machamp',
    dex: 68,
    name: 'Machamp',
    role: 'Maestro de Fabricación',
    minLevel: 5,
    perkSummary: 'Acelera en +35% todos los hornos, pastelerías y talleres.',
    comicLines: ['¡4 brazos al horno!', '¡Producción a tope!', '¡Más rápido!'],
    craftSpeedBonus: 0.35,
  },
  {
    id: 'helper_sunflora',
    dex: 192,
    name: 'Sunflora',
    role: 'Guardiana de la Huerta',
    minLevel: 8,
    perkSummary: 'Acelera en +30% el crecimiento de trigo, bayas, hierbas y caña.',
    comicLines: ['¡Sol para la huerta!', '¡Qué buena cosecha!', '¡Creced, bayas!'],
    cropSpeedBonus: 0.3,
  },
  {
    id: 'helper_ditto',
    dex: 132,
    name: 'Ditto',
    role: 'Animador y Cómico',
    minLevel: 10,
    perkSummary: 'Hace reír a tus Pokémon con imitaciones: sube felicidad y baja el estrés.',
    comicLines: ['¡Mira a quién imito!', '¡Jajaja, transformación!', '¡Sonrisas para todos!'],
    happinessAura: 1,
  },
  {
    id: 'helper_alakazam',
    dex: 65,
    name: 'Alakazam',
    role: 'Sabio del Mirador',
    minLevel: 13,
    perkSummary: 'Otorga +25% de EXP en toda la granja y atrae visitas raras.',
    comicLines: ['¡Siento un aura rara!', '¡Sabiduría +25%!', '¡Estudia el cielo!'],
    xpBonus: 0.25,
  },
  {
    id: 'helper_snorlax',
    dex: 143,
    name: 'Snorlax',
    role: 'Catador de Encargos',
    minLevel: 16,
    perkSummary: 'Aumenta +25% las monedas de encargos, visitantes y el camión.',
    comicLines: ['¡Qué rico huele!', '¡Propinas dobles!', '¡Ñam ñam!'],
    coinBonus: 0.25,
  },
  {
    id: 'helper_mew',
    dex: 151,
    name: 'Mew',
    role: 'Espíritu Ancestral',
    minLevel: 20,
    perkSummary: 'Acelera huevos +25%, bendice la producción y armoniza toda la reserva.',
    comicLines: ['¡Magia del santuario!', '¡Armonía total!', '¡Mew~ ♪!'],
    eggSpeedBonus: 0.25,
    craftSpeedBonus: 0.15,
    cropSpeedBonus: 0.15,
  },
];

// --- ANCESTRAL TREE / SANCTUARY STATUE (5 LONG-TERM UPGRADE TIERS) ---

export interface AncestralTierDef {
  tier: number;
  title: string;
  costCoins: number;
  materials: Array<{ materialId: string; qty: number }>;
  perk: string;
}

export const ANCESTRAL_TREE_TIERS: AncestralTierDef[] = [
  {
    tier: 1,
    title: 'Brote del Santuario',
    costCoins: 280,
    materials: [
      { materialId: 'trigo', qty: 4 },
      { materialId: 'hierba_menta', qty: 3 },
      { materialId: 'agua_manantial', qty: 2 },
    ],
    perk: '+15% velocidad de cultivos y +10% monedas en toda la granja.',
  },
  {
    tier: 2,
    title: 'Tronco Armónico',
    costCoins: 620,
    materials: [
      { materialId: 'fresa_campo', qty: 4 },
      { materialId: 'miel_dorada', qty: 3 },
      { materialId: 'leche_mu', qty: 3 },
    ],
    perk: 'El hambre y la higiene de tus Pokémon bajan un 15% más lento.',
  },
  {
    tier: 3,
    title: 'Copa Luminosa',
    costCoins: 1150,
    materials: [
      { materialId: 'baya_estrella', qty: 4 },
      { materialId: 'chispa_pura', qty: 3 },
      { materialId: 'mineral_fino', qty: 3 },
    ],
    perk: '+20% EXP global y +20% velocidad de fabricación en todos los edificios.',
  },
  {
    tier: 4,
    title: 'Árbol Milenario',
    costCoins: 2100,
    materials: [
      { materialId: 'baya_dorada', qty: 4 },
      { materialId: 'polvo_estelar', qty: 4 },
      { materialId: 'lana_suave', qty: 4 },
    ],
    perk: 'Probabilidad de Shiny ×1.6 en Guardería, Refugio y Zona Salvaje.',
  },
  {
    tier: 5,
    title: 'Árbol Ancestral Eterno',
    costCoins: 3800,
    materials: [
      { materialId: 'baya_dorada', qty: 6 },
      { materialId: 'polvo_estelar', qty: 6 },
      { materialId: 'escarcha_pura', qty: 4 },
      { materialId: 'brasa_viva', qty: 4 },
    ],
    perk: 'Bendición suprema: +30% monedas, +30% EXP, +25% cultivos y aura dorada.',
  },
];

// --- PUESTO DE CEBOS Y AROMAS ---

export interface LureDef {
  id: LureId;
  name: string;
  durationMin: number;
  costCoins: number;
  materials: Array<{ materialId: string; qty: number }>;
  attractsLabel: string;
  speciesPool: number[];
  shinyBoost: number;
  color: string;
}

export const LURES: LureDef[] = [
  {
    id: 'dulce',
    name: 'Aroma Dulce de Miel',
    durationMin: 30,
    costCoins: 65,
    materials: [
      { materialId: 'miel_dorada', qty: 1 },
      { materialId: 'fresa_campo', qty: 1 },
    ],
    attractsLabel: 'Atrae Pokémon dulces y de bosque (Eevee, Teddiursa, Jigglypuff, Pichu)',
    speciesPool: [133, 216, 39, 172, 175, 415, 702],
    shinyBoost: 1.5,
    color: '#f59e0b',
  },
  {
    id: 'floral',
    name: 'Incienso Floral de Menta',
    durationMin: 30,
    costCoins: 75,
    materials: [
      { materialId: 'hierba_menta', qty: 2 },
      { materialId: 'hoja_aromatica', qty: 1 },
    ],
    attractsLabel: 'Atrae Pokémon Planta y Agua (Bulbasaur, Chikorita, Mudkip, Piplup)',
    speciesPool: [1, 152, 258, 393, 54, 183, 43, 60],
    shinyBoost: 1.6,
    color: '#22c55e',
  },
  {
    id: 'luminoso',
    name: 'Farolillo Chispa',
    durationMin: 40,
    costCoins: 95,
    materials: [
      { materialId: 'chispa_pura', qty: 1 },
      { materialId: 'baya_estrella', qty: 1 },
    ],
    attractsLabel: 'Atrae Eléctricos, Fuego y Hielo (Vulpix, Growlithe, Shinx, Spheal, Mareep)',
    speciesPool: [37, 58, 403, 363, 179, 155, 255, 447],
    shinyBoost: 1.8,
    color: '#38bdf8',
  },
  {
    id: 'mistico',
    name: 'Esencia Mística Estelar',
    durationMin: 45,
    costCoins: 160,
    materials: [
      { materialId: 'polvo_estelar', qty: 2 },
      { materialId: 'baya_dorada', qty: 1 },
    ],
    attractsLabel: 'Atrae especies muy raras (Dratini, Larvitar, Ralts, Bagon, Gible, Zorua)',
    speciesPool: [147, 246, 280, 371, 443, 570, 610, 778],
    shinyBoost: 2.5,
    color: '#c084fc',
  },
];

export const LURE_MAP = new Map<LureId, LureDef>(LURES.map((l) => [l.id, l]));

// --- WEEKLY LEGENDARY EVENT POOL (1 RARE LEGENDARY PER WEEK!) ---

export interface WeeklyLegendaryTemplate {
  dex: number;
  name: string;
  title: string;
  coinCost: number;
  requirements: OrderRequirement[];
}

export const WEEKLY_LEGENDARIES: WeeklyLegendaryTemplate[] = [
  {
    dex: 251,
    name: 'Celebi',
    title: 'Guardián del Bosque Temporal',
    coinCost: 1400,
    requirements: [
      { kind: 'food', itemId: 'berry_tea', label: 'Infusión de Menta', qty: 3 },
      { kind: 'food', itemId: 'golden_jam', label: 'Mermelada Dorada', qty: 2 },
      { kind: 'material', itemId: 'baya_dorada', label: 'Baya Dorada', qty: 4 },
      { kind: 'medicine', itemId: 'tonico_evo', label: 'Tónico de Evolución', qty: 1 },
    ],
  },
  {
    dex: 144,
    name: 'Articuno',
    title: 'Ave Legendaria de la Escarcha',
    coinCost: 1600,
    requirements: [
      { kind: 'food', itemId: 'ice_cream', label: 'Helado de Escarcha', qty: 4 },
      { kind: 'food', itemId: 'berry_smoothie', label: 'Batido Baya Estrella', qty: 3 },
      { kind: 'material', itemId: 'escarcha_pura', label: 'Escarcha Cristalina', qty: 5 },
      { kind: 'material', itemId: 'polvo_estelar', label: 'Polvo Estelar', qty: 3 },
    ],
  },
  {
    dex: 145,
    name: 'Zapdos',
    title: 'Señor de las Tormentas',
    coinCost: 1600,
    requirements: [
      { kind: 'food', itemId: 'pizza', label: 'Pizza al Horno', qty: 4 },
      { kind: 'ball', itemId: 'ultraball', label: 'Ultra Ball', qty: 3 },
      { kind: 'material', itemId: 'chispa_pura', label: 'Chispa Eléctrica', qty: 6 },
      { kind: 'material', itemId: 'baya_dorada', label: 'Baya Dorada', qty: 3 },
    ],
  },
  {
    dex: 146,
    name: 'Moltres',
    title: 'Fénix del Amanecer',
    coinCost: 1600,
    requirements: [
      { kind: 'food', itemId: 'strawberry_tart', label: 'Tarta Real de Fresa', qty: 3 },
      { kind: 'food', itemId: 'burger', label: 'Hamburguesa Granja', qty: 4 },
      { kind: 'material', itemId: 'brasa_viva', label: 'Brasa Viva', qty: 6 },
      { kind: 'medicine', itemId: 'vitamina', label: 'Vitamina Calma', qty: 2 },
    ],
  },
  {
    dex: 245,
    name: 'Suicune',
    title: 'Viento del Norte Cristalino',
    coinCost: 1700,
    requirements: [
      { kind: 'food', itemId: 'berry_smoothie', label: 'Batido Baya Estrella', qty: 4 },
      { kind: 'food', itemId: 'cheese', label: 'Queso Curado Mu-Mu', qty: 4 },
      { kind: 'material', itemId: 'agua_manantial', label: 'Agua Pura', qty: 6 },
      { kind: 'medicine', itemId: 'curatotal', label: 'Cura Total', qty: 3 },
    ],
  },
  {
    dex: 385,
    name: 'Jirachi',
    title: 'Estrella de los Deseos',
    coinCost: 1800,
    requirements: [
      { kind: 'food', itemId: 'cupcake', label: 'Cupcake Glaseado', qty: 4 },
      { kind: 'food', itemId: 'golden_jam', label: 'Mermelada Dorada', qty: 3 },
      { kind: 'material', itemId: 'polvo_estelar', label: 'Polvo Estelar', qty: 5 },
      { kind: 'medicine', itemId: 'tonico_evo', label: 'Tónico de Evolución', qty: 1 },
    ],
  },
  {
    dex: 492,
    name: 'Shaymin',
    title: 'Flor de la Gratitud',
    coinCost: 1500,
    requirements: [
      { kind: 'food', itemId: 'berry_jam', label: 'Mermelada de Fresa', qty: 4 },
      { kind: 'food', itemId: 'herb_salad', label: 'Pan de Hierbas', qty: 4 },
      { kind: 'material', itemId: 'hierba_menta', label: 'Hierba Menta', qty: 8 },
      { kind: 'material', itemId: 'baya_estrella', label: 'Baya Estrella', qty: 5 },
    ],
  },
];

// --- MARKET EXCHANGE DEALS (PUESTO DE INTERCAMBIO) ---

export interface MarketTradeDef {
  id: string;
  title: string;
  costMaterials: Array<{ materialId: string; qty: number }>;
  rewardKind: 'coins' | 'ball' | 'medicine' | 'material';
  rewardId?: BallId | MedicineId | string;
  rewardQty: number;
  description: string;
}

export const MARKET_TRADES: MarketTradeDef[] = [
  {
    id: 'trade_coins_wheat',
    title: 'Lote de Cereales y Menta',
    costMaterials: [
      { materialId: 'trigo', qty: 5 },
      { materialId: 'hierba_menta', qty: 3 },
    ],
    rewardKind: 'coins',
    rewardQty: 185,
    description: 'Vende un lote de cosecha fresca con prima de mercado.',
  },
  {
    id: 'trade_ultraball',
    title: 'Canje: 2× Ultra Ball',
    costMaterials: [
      { materialId: 'fresa_campo', qty: 4 },
      { materialId: 'mineral_fino', qty: 2 },
    ],
    rewardKind: 'ball',
    rewardId: 'ultraball',
    rewardQty: 2,
    description: 'Intercambia bayas y minerales por Ultra Balls.',
  },
  {
    id: 'trade_curatotal',
    title: 'Canje: 2× Cura Total',
    costMaterials: [
      { materialId: 'hierba_menta', qty: 4 },
      { materialId: 'miel_dorada', qty: 2 },
    ],
    rewardKind: 'medicine',
    rewardId: 'curatotal',
    rewardQty: 2,
    description: 'Botiquín rápido a cambio de hierbas y miel.',
  },
  {
    id: 'trade_stardust',
    title: 'Canje: 2× Polvo Estelar',
    costMaterials: [
      { materialId: 'baya_estrella', qty: 4 },
      { materialId: 'cacao_grano', qty: 3 },
    ],
    rewardKind: 'material',
    rewardId: 'polvo_estelar',
    rewardQty: 2,
    description: 'Consigue Polvo Estelar raro para Tónicos y Cebos Místicos.',
  },
  {
    id: 'trade_tonico',
    title: 'Canje: 1× Tónico de Evolución',
    costMaterials: [
      { materialId: 'baya_dorada', qty: 3 },
      { materialId: 'polvo_estelar', qty: 3 },
      { materialId: 'leche_mu', qty: 4 },
    ],
    rewardKind: 'medicine',
    rewardId: 'tonico_evo',
    rewardQty: 1,
    description: 'Intercambio maestro: acelera +12h de crecimiento evolutivo.',
  },
];
