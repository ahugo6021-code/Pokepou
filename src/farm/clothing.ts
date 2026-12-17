import { POKEDEX_MAP } from '../game/pokedex';
import type { PersonalityId } from '../sanctuary/types';
import { inferPokemonDropMaterial } from './crafting';
import type {
  ClothingCategory,
  ClothingItemDef,
  ClothingStyle,
  FarmPokemon,
} from './types';

export const CLOTHING_STYLE_LABELS: Record<ClothingStyle, { label: string; color: string }> = {
  elegante: { label: 'Elegante', color: '#facc15' },
  adorable: { label: 'Adorable', color: '#f472b6' },
  aventurero: { label: 'Aventurero', color: '#fb923c' },
  abrigado: { label: 'Abrigado', color: '#38bdf8' },
  rebelde: { label: 'Rebelde', color: '#a855f7' },
  magico: { label: 'Mágico', color: '#818cf8' },
};

export const CLOTHING_CATEGORY_LABELS: Record<ClothingCategory, string> = {
  sombrero: 'Sombreros',
  prenda: 'Prendas y Abrigos',
  accesorio: 'Accesorios',
};

// 24 crisp 16×16 pixel-art Pokémon clothing items inspired by the user's pixel clothing reference sheets!
export const CLOTHING_ITEMS: ClothingItemDef[] = [
  // --- SOMBREROS (8) ---
  {
    id: 'hat_pompom_beanie',
    name: 'Gorro Pompón Rayado',
    category: 'sombrero',
    style: 'abrigado',
    price: 290,
    minLevel: 15,
    description: 'Gorro de lana suave con pompón mullido ideal para días frescos.',
  },
  {
    id: 'hat_straw',
    name: 'Sombrero de Paja',
    category: 'sombrero',
    style: 'aventurero',
    price: 320,
    minLevel: 15,
    description: 'Sombrero campestre de granja con cinta marrón trenzada.',
  },
  {
    id: 'hat_cat_ears',
    name: 'Diadema Orejas Gato',
    category: 'sombrero',
    style: 'adorable',
    price: 380,
    minLevel: 16,
    description: 'Diadema rosada súper tierna con orejitas puntiagudas.',
  },
  {
    id: 'hat_cowboy',
    name: 'Sombrero Vaquero',
    category: 'sombrero',
    style: 'aventurero',
    price: 475,
    minLevel: 18,
    description: 'Sombrero clásico de cuero para espíritus exploradores.',
  },
  {
    id: 'hat_skull_beanie',
    name: 'Gorro Calavera Oscuro',
    category: 'sombrero',
    style: 'rebelde',
    price: 540,
    minLevel: 20,
    description: 'Gorro negro con emblema punk para criaturas con carácter fuerte.',
  },
  {
    id: 'hat_green_tophat',
    name: 'Chistera Esmeralda',
    category: 'sombrero',
    style: 'elegante',
    price: 670,
    minLevel: 24,
    description: 'Sombrero de copa verde con hebilla dorada de gala.',
  },
  {
    id: 'hat_wizard_blue',
    name: 'Sombrero de Mago Azul',
    category: 'sombrero',
    style: 'magico',
    price: 870,
    minLevel: 30,
    description: 'Puntiagudo y bordado con magia estelar para almas místicas.',
  },
  {
    id: 'hat_royal_tophat',
    name: 'Chistera Real Negra',
    category: 'sombrero',
    style: 'elegante',
    price: 1650,
    minLevel: 50,
    description: 'Alta costura oscura de terciopelo reservada a maestros.',
  },

  // --- PRENDAS Y ABRIGOS (9) ---
  {
    id: 'top_forest_tee',
    name: 'Camiseta Bosque',
    category: 'prenda',
    style: 'aventurero',
    price: 305,
    minLevel: 15,
    description: 'Camiseta verde bosque cómoda con mangas ribeteadas.',
  },
  {
    id: 'top_overalls',
    name: 'Peto de Granjero',
    category: 'prenda',
    style: 'aventurero',
    price: 360,
    minLevel: 15,
    description: 'Peto marrón clásico con bolsillo frontal de trabajo.',
  },
  {
    id: 'top_pastel_dress',
    name: 'Vestido Pastel Nube',
    category: 'prenda',
    style: 'adorable',
    price: 480,
    minLevel: 17,
    description: 'Vestidito celeste y rosa con vuelo encantador.',
  },
  {
    id: 'top_plaid_jacket',
    name: 'Chaqueta de Cuadros',
    category: 'prenda',
    style: 'abrigado',
    price: 530,
    minLevel: 19,
    description: 'Sobrecamisa otoñal de franela tejida a cuadros.',
  },
  {
    id: 'top_jersey_35',
    name: 'Chaleco Deportivo 35',
    category: 'prenda',
    style: 'rebelde',
    price: 615,
    minLevel: 22,
    description: 'Camiseta urbana sin mangas con dorsal #35 de competición.',
  },
  {
    id: 'top_blue_puffer',
    name: 'Plumífero Azul Nieve',
    category: 'prenda',
    style: 'abrigado',
    price: 780,
    minLevel: 28,
    description: 'Abrigo acolchado ultracálido para cumbres nevadas.',
  },
  {
    id: 'top_leather_jacket',
    name: 'Cazadora de Cuero',
    category: 'prenda',
    style: 'rebelde',
    price: 960,
    minLevel: 35,
    description: 'Chaqueta negra de rockero con cremallera metálica.',
  },
  {
    id: 'top_burgundy_coat',
    name: 'Abrigo Burdeos Gala',
    category: 'prenda',
    style: 'elegante',
    price: 1290,
    minLevel: 45,
    description: 'Abrigo largo de etiqueta con botones dorados.',
  },
  {
    id: 'top_golden_cape',
    name: 'Túnica Dorada Mística',
    category: 'prenda',
    style: 'magico',
    price: 2500,
    minLevel: 80,
    description: 'Capa áurea tejida con hilo de estrellas de prestigio.',
  },

  // --- ACCESORIOS (7) ---
  {
    id: 'acc_glasses',
    name: 'Gafas de Intelectual',
    category: 'accesorio',
    style: 'elegante',
    price: 270,
    minLevel: 15,
    description: 'Montura retro oscura que da aire sabio y distinguido.',
  },
  {
    id: 'acc_blue_scarf',
    name: 'Bufanda Azul Marino',
    category: 'accesorio',
    style: 'abrigado',
    price: 340,
    minLevel: 16,
    description: 'Bufanda gruesa de punto azul que abriga con estilo.',
  },
  {
    id: 'acc_cat_mask',
    name: 'Antifaz Felino Rosa',
    category: 'accesorio',
    style: 'adorable',
    price: 430,
    minLevel: 18,
    description: 'Máscara coqueta rosa con bigotitos y toque misterioso.',
  },
  {
    id: 'acc_explorer_belt',
    name: 'Cinturón Explorador',
    category: 'accesorio',
    style: 'aventurero',
    price: 500,
    minLevel: 20,
    description: 'Cinturón de cuero con hebilla reforzada de expedición.',
  },
  {
    id: 'acc_pastel_umbrella',
    name: 'Sombrilla Pastel',
    category: 'accesorio',
    style: 'adorable',
    price: 650,
    minLevel: 25,
    description: 'Paraguas colorido para pasear bajo sol o lluvia.',
  },
  {
    id: 'acc_emerald_earrings',
    name: 'Pendientes Esmeralda',
    category: 'accesorio',
    style: 'magico',
    price: 1050,
    minLevel: 40,
    description: 'Joyas verdes centelleantes que irradian serenidad.',
  },
  {
    id: 'acc_silver_ring',
    name: 'Anillo de Plata Lunar',
    category: 'accesorio',
    style: 'magico',
    price: 2050,
    minLevel: 65,
    description: 'Aro plateado forjado a la luz de la luna de colección.',
  },
  // --- 10 NUEVAS PRENDAS Y ACCESORIOS ---
  {
    id: 'hat_flower_crown',
    name: 'Corona de Flores',
    category: 'sombrero',
    style: 'adorable',
    price: 260,
    minLevel: 15,
    description: 'Guirnalda fresca de margaritas y flores rosadas de pradera.',
  },
  {
    id: 'hat_beret_red',
    name: 'Boina de Artista Roja',
    category: 'sombrero',
    style: 'elegante',
    price: 340,
    minLevel: 16,
    description: 'Boina francesa carmesí para criaturas creativas y coquetas.',
  },
  {
    id: 'hat_chef_toque',
    name: 'Gorro de Chef Pastelero',
    category: 'sombrero',
    style: 'adorable',
    price: 390,
    minLevel: 17,
    description: 'Gorro blanco esponjoso de maestro panadero del santuario.',
  },
  {
    id: 'hat_crown_gold',
    name: 'Corona Dorada Real',
    category: 'sombrero',
    style: 'elegante',
    price: 1180,
    minLevel: 32,
    description: 'Corona reluciente con rubí central para reyes del corral.',
  },
  {
    id: 'top_raincoat_yellow',
    name: 'Chubasquero Amarillo',
    category: 'prenda',
    style: 'abrigado',
    price: 350,
    minLevel: 15,
    description: 'Impermeable alegre ideal para saltar en charcos los días de lluvia.',
  },
  {
    id: 'top_kimono_sakura',
    name: 'Kimono Flor de Cerezo',
    category: 'prenda',
    style: 'elegante',
    price: 680,
    minLevel: 21,
    description: 'Prenda tradicional rosa sakura con faja dorada bordada.',
  },
  {
    id: 'top_sweater_berry',
    name: 'Jersey Punto Bayas',
    category: 'prenda',
    style: 'abrigado',
    price: 440,
    minLevel: 16,
    description: 'Suéter calentito tejido a mano con cenefa de bayas.',
  },
  {
    id: 'top_star_poncho',
    name: 'Poncho Constelación',
    category: 'prenda',
    style: 'magico',
    price: 890,
    minLevel: 27,
    description: 'Capa estrellada azul noche con borlas doradas brillantes.',
  },
  {
    id: 'acc_ribbon_bow',
    name: 'Lazo de Seda Carmesí',
    category: 'accesorio',
    style: 'adorable',
    price: 245,
    minLevel: 15,
    description: 'Lazo clásico esponjoso que alegra a cualquier Pokémon.',
  },
  {
    id: 'acc_fairy_wings',
    name: 'Alitas de Hada Brillo',
    category: 'accesorio',
    style: 'magico',
    price: 920,
    minLevel: 28,
    description: 'Alas translúcidas iridiscentes que destellan al caminar.',
  },
  {
    id: 'acc_sunglasses',
    name: 'Gafas de Sol Pixel',
    category: 'accesorio',
    style: 'rebelde',
    price: 360,
    minLevel: 4,
    description: 'Gafas oscuras con reflejo nítido que quedan geniales en cualquier cara.',
  },
  {
    id: 'acc_round_gold_glasses',
    name: 'Gafas Redondas Doradas',
    category: 'accesorio',
    style: 'elegante',
    price: 540,
    minLevel: 9,
    description: 'Montura fina de oro con cristales celestes de aire clásico.',
  },
  {
    id: 'acc_heart_glasses',
    name: 'Gafas Corazón Rosa',
    category: 'accesorio',
    style: 'adorable',
    price: 680,
    minLevel: 14,
    description: 'Montura en forma de corazón súper coqueta y alegre.',
  },
  {
    id: 'acc_star_glasses',
    name: 'Gafas Estrella Dorada',
    category: 'accesorio',
    style: 'magico',
    price: 1120,
    minLevel: 24,
    description: 'Gafas con forma de estrella brillante reservadas para auténticas estrellas.',
  },
  // --- 16 NUEVOS GORROS Y GAFAS EXCLUSIVOS ---
  {
    id: 'hat_red_cap',
    name: 'Gorra Entrenador Roja',
    category: 'sombrero',
    style: 'aventurero',
    price: 240,
    minLevel: 1,
    description: 'Gorra clásica roja y blanca con visera para aventureros natos.',
  },
  {
    id: 'hat_party_cone',
    name: 'Gorrito Fiesta Estrellas',
    category: 'sombrero',
    style: 'adorable',
    price: 280,
    minLevel: 3,
    description: 'Cono festivo colorido con pompón amarillo en la punta.',
  },
  {
    id: 'hat_sailor',
    name: 'Gorro Marinero Azul',
    category: 'sombrero',
    style: 'abrigado',
    price: 330,
    minLevel: 4,
    description: 'Gorro blanco de marinero con cinta azul y ancla bordada.',
  },
  {
    id: 'hat_pirate',
    name: 'Sombrero Pirata',
    category: 'sombrero',
    style: 'rebelde',
    price: 490,
    minLevel: 7,
    description: 'Tricorne oscuro con emblema calavera para capitanes intrépidos.',
  },
  {
    id: 'hat_panda_hood',
    name: 'Gorrito Panda Tierno',
    category: 'sombrero',
    style: 'adorable',
    price: 560,
    minLevel: 9,
    description: 'Capucha mullida blanca y negra con orejitas de panda.',
  },
  {
    id: 'hat_frog_beanie',
    name: 'Gorro Ranita Verde',
    category: 'sombrero',
    style: 'adorable',
    price: 620,
    minLevel: 11,
    description: 'Gorro de lana verde alegre con ojitos saltones de rana.',
  },
  {
    id: 'hat_santa',
    name: 'Gorro Invierno Rojo',
    category: 'sombrero',
    style: 'abrigado',
    price: 690,
    minLevel: 13,
    description: 'Gorro mullido carmesí con borde nevado y pompón esponjoso.',
  },
  {
    id: 'hat_viking',
    name: 'Casco Vikingo Cuernos',
    category: 'sombrero',
    style: 'aventurero',
    price: 840,
    minLevel: 16,
    description: 'Yelmo de hierro pulido con cuernos curvos de explorador nórdico.',
  },
  {
    id: 'hat_halo_angel',
    name: 'Aureola Dorada',
    category: 'sombrero',
    style: 'magico',
    price: 1160,
    minLevel: 22,
    description: 'Aro de luz celestial flotando suavemente sobre la cabeza.',
  },
  {
    id: 'hat_devil_horns',
    name: 'Cuernos Diablillo',
    category: 'sombrero',
    style: 'rebelde',
    price: 1320,
    minLevel: 26,
    description: 'Pequeños cuernos escarlata traviesos con toque pícaro.',
  },
  {
    id: 'acc_pixel_visor',
    name: 'Visor Cibernético Neón',
    category: 'accesorio',
    style: 'rebelde',
    price: 460,
    minLevel: 6,
    description: 'Visor futurista de neón cian que brilla al instante.',
  },
  {
    id: 'acc_monocle_gold',
    name: 'Monóculo Caballero',
    category: 'accesorio',
    style: 'elegante',
    price: 520,
    minLevel: 8,
    description: 'Cristal único engarzado en oro con cadenita distinguida.',
  },
  {
    id: 'acc_sleep_mask',
    name: 'Antifaz Nube Dormir',
    category: 'accesorio',
    style: 'abrigado',
    price: 590,
    minLevel: 10,
    description: 'Antifaz acolchado celeste con estrellitas para siestas largas.',
  },
  {
    id: 'acc_squirtle_shades',
    name: 'Gafas Puntiagudas Squad',
    category: 'accesorio',
    style: 'rebelde',
    price: 720,
    minLevel: 12,
    description: 'Gafas negras triangulares icónicas de auténtico líder.',
  },
  {
    id: 'acc_aviator_shades',
    name: 'Gafas Aviador Oro',
    category: 'accesorio',
    style: 'aventurero',
    price: 810,
    minLevel: 14,
    description: 'Montura dorada de piloto con cristales ámbar degradados.',
  },
  {
    id: 'acc_rainbow_glasses',
    name: 'Gafas Arcoíris Pop',
    category: 'accesorio',
    style: 'magico',
    price: 960,
    minLevel: 18,
    description: 'Cristales degradados arcoíris vibrantes para brillar en cada sala.',
  },
];

export const CLOTHING_MAP = new Map<string, ClothingItemDef>(
  CLOTHING_ITEMS.map((item) => [item.id, item])
);

// --- PERSONALITY & TYPE CLOTHING LIKES / DISLIKES ---

const PERSONALITY_STYLE_PREF: Record<
  PersonalityId,
  { loves: ClothingStyle[]; hates: ClothingStyle[] }
> = {
  revoltoso: { loves: ['rebelde', 'aventurero'], hates: ['elegante'] },
  tranquilo: { loves: ['abrigado', 'elegante'], hates: ['rebelde'] },
  enfadica: { loves: ['rebelde'], hates: ['adorable', 'magico'] },
  alegre: { loves: ['adorable', 'aventurero'], hates: ['rebelde'] },
  jugueton: { loves: ['aventurero', 'adorable'], hates: ['elegante'] },
  timido: { loves: ['abrigado', 'adorable'], hates: ['rebelde', 'aventurero'] },
  gloton: { loves: ['adorable', 'abrigado'], hates: ['elegante'] },
  curioso: { loves: ['magico', 'aventurero'], hates: ['abrigado'] },
  carinoso: { loves: ['adorable', 'abrigado'], hates: ['rebelde'] },
  aventurero: { loves: ['aventurero', 'rebelde'], hates: ['elegante'] },
  sonador: { loves: ['magico', 'elegante'], hates: ['rebelde'] },
  orgulloso: { loves: ['elegante', 'magico'], hates: ['adorable'] },
  protector: { loves: ['abrigado', 'aventurero'], hates: ['magico'] },
  travieso: { loves: ['rebelde', 'magico'], hates: ['abrigado'] },
};

export interface ClothingReactionResult {
  reaction: 'ama' | 'gusta' | 'odia';
  moodDelta: number;
  bondDelta: number;
  stressDelta: number;
  compatBonus: number;
  reason: string;
  bubble: string;
}

export function getPokemonClothingPreferences(pet: Pick<FarmPokemon, 'dex' | 'personality'>): {
  lovedStyles: ClothingStyle[];
  hatedStyles: ClothingStyle[];
} {
  const sp = POKEDEX_MAP.get(pet.dex);
  const types = sp?.types || ['normal'];
  const base = PERSONALITY_STYLE_PREF[pet.personality] || {
    loves: ['adorable'],
    hates: ['rebelde'],
  };
  const loves = new Set<ClothingStyle>(base.loves);
  const hates = new Set<ClothingStyle>(base.hates);

  if (types.includes('hada') || types.includes('normal')) loves.add('adorable');
  if (types.includes('psiquico') || types.includes('fantasma') || types.includes('dragon')) {
    loves.add('magico');
    loves.add('elegante');
  }
  if (types.includes('fuego') || types.includes('lucha') || types.includes('siniestro') || types.includes('veneno')) {
    loves.add('rebelde');
    hates.delete('rebelde');
  }
  if (types.includes('hielo') || types.includes('agua')) {
    loves.add('abrigado');
    hates.delete('abrigado');
  }
  if (types.includes('planta') || types.includes('bicho') || types.includes('tierra') || types.includes('volador')) {
    loves.add('aventurero');
    hates.delete('aventurero');
  }
  // Fuego dislikes overly heavy winter clothes unless also timid/calm
  if (types.includes('fuego') && !loves.has('abrigado')) {
    hates.add('abrigado');
  }

  for (const s of loves) hates.delete(s);

  return {
    lovedStyles: Array.from(loves),
    hatedStyles: Array.from(hates),
  };
}

export function evaluateClothingReaction(
  pet: Pick<FarmPokemon, 'dex' | 'personality'>,
  clothingId: string
): ClothingReactionResult {
  const item = CLOTHING_MAP.get(clothingId);
  if (!item) {
    return {
      reaction: 'gusta',
      moodDelta: 0,
      bondDelta: 0,
      stressDelta: 0,
      compatBonus: 0,
      reason: 'Sin prenda equipada.',
      bubble: '¡Qué cómodo!',
    };
  }
  const prefs = getPokemonClothingPreferences(pet);
  if (prefs.lovedStyles.includes(item.style)) {
    return {
      reaction: 'ama',
      moodDelta: 18,
      bondDelta: 6,
      stressDelta: -10,
      compatBonus: 12,
      reason: `¡Adora el estilo ${CLOTHING_STYLE_LABELS[item.style].label}! (+12% confort)`,
      bubble: `¡Me encanta mi ${item.name}! ♥`,
    };
  }
  if (prefs.hatedStyles.includes(item.style)) {
    return {
      reaction: 'odia',
      moodDelta: -18,
      bondDelta: -3,
      stressDelta: 18,
      compatBonus: -10,
      reason: `Detesta el estilo ${CLOTHING_STYLE_LABELS[item.style].label} (-10% confort, +estrés).`,
      bubble: '¡Puaj! ¡Quítame esta ropa!',
    };
  }
  return {
    reaction: 'gusta',
    moodDelta: 6,
    bondDelta: 2,
    stressDelta: -2,
    compatBonus: 4,
    reason: `Le sienta bien el estilo ${CLOTHING_STYLE_LABELS[item.style].label} (+4% confort).`,
    bubble: '¡No está nada mal!',
  };
}

// --- REAL-TIME POKÉMON FORAGING EXPEDITIONS (1 MIN OR 10 MIN REAL TIME!) ---

export interface ExpeditionLootProfile {
  primaryItems: string[]; // Guaranteed pool on 1 min & 10 min
  bonusItems: string[]; // Extra finds on 10 min expeditions
  zoneName: string;
}

export function getPokemonExpeditionLootTable(dex: number): ExpeditionLootProfile {
  const sp = POKEDEX_MAP.get(dex);
  const types = sp?.types || ['normal'];
  const drop = inferPokemonDropMaterial(dex);

  if (types.includes('planta') || types.includes('bicho')) {
    return {
      zoneName: 'Pradera y Fresales',
      primaryItems: ['trigo', 'fresa_campo', 'hierba_menta', drop],
      bonusItems: ['cana_azucar', 'baya_estrella', 'miel_dorada', 'baya_dorada'],
    };
  }
  if (types.includes('agua') || types.includes('hielo')) {
    return {
      zoneName: 'Riberas y Cañaverales',
      primaryItems: ['cana_azucar', 'agua_manantial', 'hierba_menta', drop],
      bonusItems: ['fresa_campo', 'baya_estrella', 'escarcha_pura', 'baya_dorada'],
    };
  }
  if (types.includes('fuego') || types.includes('dragon')) {
    return {
      zoneName: 'Laderas Soleadas',
      primaryItems: ['trigo', 'cacao_grano', 'brasa_viva', drop],
      bonusItems: ['cana_azucar', 'baya_dorada', 'polvo_estelar', 'fresa_campo'],
    };
  }
  if (types.includes('electrico') || types.includes('volador')) {
    return {
      zoneName: 'Colinas de Bayas',
      primaryItems: ['trigo', 'fresa_campo', 'baya_estrella', drop],
      bonusItems: ['cana_azucar', 'huevo_fresco', 'baya_dorada', 'chispa_pura'],
    };
  }
  if (types.includes('roca') || types.includes('tierra') || types.includes('acero') || types.includes('lucha')) {
    return {
      zoneName: 'Canteras y Campos',
      primaryItems: ['trigo', 'mineral_fino', 'chatarra_antigua', drop],
      bonusItems: ['cacao_grano', 'baya_dorada', 'cana_azucar', 'leche_mu'],
    };
  }
  if (types.includes('psiquico') || types.includes('hada') || types.includes('fantasma') || types.includes('siniestro') || types.includes('veneno')) {
    return {
      zoneName: 'Claro Estelar',
      primaryItems: ['hierba_menta', 'baya_estrella', 'lavanda_seca', 'seda_silvestre', drop],
      bonusItems: ['polvo_estelar', 'gema_astral', 'hilo_dorado', 'boton_nacar'],
    };
  }
  // Normal & generalists
  return {
    zoneName: 'Campos de Valserena',
    primaryItems: ['trigo', 'fresa_campo', 'algodon_suave', 'cera_abeja', drop],
    bonusItems: ['vainilla_silvestre', 'arcilla_rio', 'mineral_cobre', 'lana_esponjosa'],
  };
}

export function getExpeditionLoseChance(
  pet: Pick<FarmPokemon, 'bond' | 'energy' | 'hunger' | 'health'>,
  durationMin: 1 | 10,
  totalPokemonOwned: number
): number {
  // Never lose the player's very last Pokémon!
  if (totalPokemonOwned <= 1) return 0;

  let base = durationMin === 10 ? 0.06 : 0.015;
  if (pet.energy < 35 || pet.hunger < 35) base += durationMin === 10 ? 0.06 : 0.025;
  if (pet.health !== 'sano') base += 0.04;
  if (pet.bond >= 80 && pet.health === 'sano' && pet.energy >= 55) {
    base = durationMin === 10 ? 0.02 : 0;
  }
  return Math.min(0.18, Math.max(0, base));
}

export function getExpeditionExhaustion(durationMin: 1 | 10): {
  energyLoss: number;
  hungerLoss: number;
  hygieneLoss: number;
  stressGain: number;
  minQty: number;
  maxQty: number;
  xpReward: number;
} {
  if (durationMin === 10) {
    return {
      energyLoss: 62,
      hungerLoss: 22,
      hygieneLoss: 35,
      stressGain: 18,
      minQty: 4,
      maxQty: 7,
      xpReward: 78,
    };
  }
  return {
    energyLoss: 26,
    hungerLoss: 9,
    hygieneLoss: 14,
    stressGain: 6,
    minQty: 1,
    maxQty: 2,
    xpReward: 26,
  };
}

export function describeMaterialSources(materialId: string): string {
  switch (materialId) {
    case 'trigo':
      return 'Expediciones de tipo Planta, Eléctrico, Fuego, Normal o Roca (1m / 10m).';
    case 'fresa_campo':
      return 'Expediciones de tipo Planta, Bicho, Eléctrico, Volador o Normal.';
    case 'cana_azucar':
      return 'Expediciones de tipo Agua, Hielo, Normal, Roca o salidas de 10m.';
    case 'hierba_menta':
      return 'Expediciones de tipo Planta, Agua, Hada, Psíquico o Fantasma.';
    case 'baya_estrella':
      return 'Expediciones de tipo Eléctrico, Psíquico, Hada o salidas de 10m.';
    case 'cacao_grano':
      return 'Expediciones de tipo Fuego, Dragón, Siniestro, Psíquico o salidas de 10m.';
    case 'baya_dorada':
      return 'Botín raro en Expediciones de 10 minutos reales (todas las especies).';
    case 'leche_mu':
      return 'Producida en granja y expediciones por Miltank, Mareep y tipo Normal.';
    case 'miel_dorada':
      return 'Producida por tipo Bicho (Caterpie, Combee, Teddiursa) y expediciones.';
    case 'chispa_pura':
      return 'Producida por Pikachu y tipo Eléctrico en recinto o expedición.';
    case 'brasa_viva':
      return 'Producida por Charmander y tipo Fuego en recinto o expedición.';
    case 'agua_manantial':
      return 'Producida por Squirtle y tipo Agua en recinto o expedición.';
    case 'huevo_fresco':
      return 'Producido por Pidgey, Chansey y tipo Volador.';
    case 'hoja_aromatica':
      return 'Producida por Bulbasaur y tipo Planta.';
    case 'veneno_puro':
      return 'Producida por Zubat, Ekans y tipo Veneno.';
    case 'mineral_fino':
      return 'Producido por tipo Roca, Tierra y Acero en recinto o expedición.';
    case 'escarcha_pura':
      return 'Producida por tipo Hielo y expediciones de Agua/Hielo de 10m.';
    case 'lana_suave':
      return 'Producida por Eevee, Wooloo y tipo Normal.';
    case 'polvo_estelar':
      return 'Producido por Hada, Psíquico, Fantasma, Dragón y expediciones de 10m.';
    case 'harina_trigo':
      return 'Se muele en el Molino de Grano (Nv.2) a partir de Trigo. Esencial para la Panadería y Pastelería.';
    case 'azucar_refinado':
      return 'Se refina en el Molino de Grano (Nv.2) usando Caña de Azúcar.';
    case 'polvo_baya':
      return 'Se muele en el Molino de Grano (Nv.2) con Fresas o Bayas Secas del Secadero.';
    case 'bayas_secas':
      return 'Se producen en el Secadero de Frutas (Nv.9) para multiplicar Polvo de Baya y postres.';
    case 'te_seco':
      return 'Se seca en el Secadero de Frutas (Nv.9) usando Hierba Menta y Hoja Aromática.';
    case 'jalea_real':
      return 'Elixir dorado fabricado en el Colmenar Artesanal (Nv.6) con Miel Dorada y Bayas.';
    case 'madera_pulida':
      return 'Se talla en el Aserradero y Cantera (Nv.4) para crear juguetes y accesorios.';
    case 'chatarra_antigua':
      return 'Recogida en el Aserradero (Nv.4) o expediciones de Roca/Acero. ¡Úsala en la Expendedora Misteriosa!';
    case 'sal_marina':
      return 'Se refina en el Molino de Grano (Nv.2) con Agua Pura y Mineral Puro.';
    case 'aceite_baya':
      return 'Se prensa en el Molino de Grano (Nv.2) con Baya Fresa y Trigo Dorado.';
    case 'arcilla_roja':
      return 'Se moldea en el Aserradero y Cantera (Nv.4) usando Agua Pura y Mineral Puro.';
    case 'fibra_seda':
      return 'Se cura en el Secadero de Frutas (Nv.9) con Lana Suave y Miel Dorada.';
    case 'gema_combate':
      return 'Se gana en el Campo de Batalla (Nv.2) o se talla en el Aserradero (Nv.4).';
    case 'piedra_brillante':
      return 'Propina especial que sueltan tus Pokémon cuando los dejas felices al mimarlos, bañarlos o jugar.';
    case 'algodon_suave':
    case 'vainilla_silvestre':
    case 'lavanda_seca':
      return 'Recógelo tocando los Arbustos de Algodón y Lavanda del mapa, plantándolo en la Huerta o en Expediciones.';
    case 'mineral_cobre':
    case 'cuarzo_brillante':
    case 'gema_astral':
      return 'Extráelo tocando las Vetas de Cobre y Cuarzo del mapa o en Expediciones.';
    case 'cera_abeja':
    case 'polen_dorado':
      return 'Recógelo tocando los Árboles con Panal Silvestre del mapa o en Expediciones.';
    case 'arcilla_rio':
    case 'arena_cristalina':
    case 'pigmento_indigo':
      return 'Recógelo tocando las Orillas de Arcilla y Cristal del mapa o en Expediciones.';
    case 'seda_silvestre':
    case 'hilo_dorado':
    case 'boton_nacar':
      return 'Recógelo tocando los Árboles de Seda y Capullos del mapa o en Expediciones.';
    case 'hielo_eterno':
    case 'lana_esponjosa':
    case 'tinte_bayas':
      return 'Recógelo tocando los Brotes de Hielo y Lana del mapa o en Expediciones.';
    case 'peluche_artesanal':
      return 'Cosido a mano en la Juguetería de Peluches (Nv.4).';
    case 'lingote_cobre':
    case 'lampara_cuarzo':
    case 'campana_bronce':
    case 'medallon_estelar':
      return 'Forjado en la Forja de Minerales (Nv.5).';
    case 'vela_lavanda':
    case 'balsamo_cera':
    case 'incienso_valle':
      return 'Moldeado en el Taller de Velas y Aromas (Nv.6).';
    case 'maceta_terracota':
    case 'tetera_porcelana':
    case 'jarron_valle':
    case 'estatuilla_pokemon':
      return 'Horneado en el Horno de Alfarería (Nv.7).';
    case 'bufanda_lana':
    case 'manta_nube':
    case 'tapiz_santuario':
      return 'Tejido en el Telar Artesanal (Nv.8).';
    case 'tableta_cacao':
    case 'bombones_fresa':
    case 'copa_suprema':
      return 'Elaborado en la Chocolatería y Heladería (Nv.10).';
    default:
      return 'Se consigue tocando nodos de recursos en el mapa, en expediciones o en talleres de la granja.';
  }
}
