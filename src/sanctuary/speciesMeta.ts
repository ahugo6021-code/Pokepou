import { POKEDEX_MAP } from '../game/pokedex';
import type { TypeKey } from '../game/types';
import { FOODS } from './foods';
import type {
  BehaviorState,
  FoodCategory,
  HabitatId,
  HabitatMeta,
  MoodId,
  PersonalityId,
  SanctuaryCreature,
  TimePhase,
  WeatherKind,
} from './types';

// World dimensions: 34 x 24 tiles at 48px = 1632 x 1152 pixels
export const TILE_SIZE = 48;
export const WORLD_COLS = 34;
export const WORLD_ROWS = 24;
export const WORLD_W = WORLD_COLS * TILE_SIZE;
export const WORLD_H = WORLD_ROWS * TILE_SIZE;

export const HABITATS_META: Record<HabitatId, HabitatMeta> = {
  bosque: {
    id: 'bosque',
    name: 'Bosque Susurrante',
    subtitle: 'Arboleda frondosa, bayas silvestres y claro tranquilo',
    accentHex: '#2f9e66',
    favoredTypes: ['planta', 'bicho', 'hada', 'veneno'],
    bounds: { x: 2 * TILE_SIZE, y: 2 * TILE_SIZE, w: 13 * TILE_SIZE, h: 10 * TILE_SIZE },
    center: { x: 8.5 * TILE_SIZE, y: 7 * TILE_SIZE },
    upgradeCosts: [120, 260, 480, 820],
    upgradeDescriptions: [
      'Sendero musgoso y setas aromáticas (+2 capacidad, especies raras)',
      'Cabaña Botánica de tejado verde y arbustos de bayas',
      'Claro encantado con flores luminosas (atrae especies épicas)',
      'Santuario Ancestral del Bosque (atrae legendarios del bosque)',
    ],
  },
  lago: {
    id: 'lago',
    name: 'Lago Cristalino',
    subtitle: 'Aguas serenas, puente de madera e isla soleada',
    accentHex: '#2b8cbe',
    favoredTypes: ['agua', 'hielo'],
    bounds: { x: 18 * TILE_SIZE, y: 2 * TILE_SIZE, w: 14 * TILE_SIZE, h: 10 * TILE_SIZE },
    center: { x: 25 * TILE_SIZE, y: 7 * TILE_SIZE },
    upgradeCosts: [130, 280, 500, 850],
    upgradeDescriptions: [
      'Orilla de arena suave y flores acuáticas (+2 capacidad, especies raras)',
      'Pabellón del Lago de tejado azul y puente ampliado',
      'Jardín de nenúfares y manantial cristalino (atrae especies épicas)',
      'Ensenada Mística del Lago (atrae legendarios acuáticos)',
    ],
  },
  pradera: {
    id: 'pradera',
    name: 'Pradera Soleada',
    subtitle: 'Cabaña principal, fogata cálida y huerta de bayas',
    accentHex: '#d99326',
    favoredTypes: ['normal', 'electrico', 'volador', 'lucha', 'psiquico'],
    bounds: { x: 2 * TILE_SIZE, y: 13 * TILE_SIZE, w: 16 * TILE_SIZE, h: 9 * TILE_SIZE },
    center: { x: 10 * TILE_SIZE, y: 17.5 * TILE_SIZE },
    upgradeCosts: [110, 240, 450, 780],
    upgradeDescriptions: [
      'Jardineras florales y cercado acogedor (+2 capacidad, especies raras)',
      'Cabaña ampliada con chimenea y faroles cálidos',
      'Pradera dorada de descanso (atrae especies épicas)',
      'Corazón del Santuario (atrae legendarios míticos)',
    ],
  },
  cueva: {
    id: 'cueva',
    name: 'Cueva de Cristal',
    subtitle: 'Terraza rocosa, cristales tibios y refugio mineral',
    accentHex: '#a3684a',
    favoredTypes: ['roca', 'tierra', 'acero', 'fuego', 'dragon', 'siniestro', 'fantasma'],
    bounds: { x: 20 * TILE_SIZE, y: 13 * TILE_SIZE, w: 12 * TILE_SIZE, h: 9 * TILE_SIZE },
    center: { x: 26 * TILE_SIZE, y: 17.5 * TILE_SIZE },
    upgradeCosts: [140, 300, 540, 900],
    upgradeDescriptions: [
      'Piedras volcánicas tibias y antorchas (+2 capacidad, especies raras)',
      'Refugio geológico con vetas de cristal brillante',
      'Gruta resonante de gemas (atrae especies épicas)',
      'Caverna Estelar Antigua (atrae dragones y legendarios)',
    ],
  },
};

export const HABITAT_LIST: HabitatMeta[] = [
  HABITATS_META.pradera,
  HABITATS_META.bosque,
  HABITATS_META.lago,
  HABITATS_META.cueva,
];

export interface PersonalityMeta {
  id: PersonalityId;
  label: string;
  summary: string;
  impactText: string;
  hungerRate: number;
  energyRate: number;
  hygieneRate: number;
  stressRate: number;
  moveSpeed: number;
  bondBonus: number;
  productionRate: number;
  coexistenceAura: number; // positive calms pen mates, negative irritates quiet mates
}

export const PERSONALITIES: Record<PersonalityId, PersonalityMeta> = {
  revoltoso: {
    id: 'revoltoso',
    label: 'Revoltoso',
    summary: 'Inquieto y travieso: corre sin parar, se ensucia rápido y molesta a los tranquilos.',
    impactText: 'Suciedad ×1.45 · Energía ×1.35 · +20% en juegos · Choca con Tímido/Tranquilo',
    hungerRate: 1.2,
    energyRate: 1.35,
    hygieneRate: 1.45,
    stressRate: 1.15,
    moveSpeed: 1.38,
    bondBonus: 0.95,
    productionRate: 1.15,
    coexistenceAura: -8,
  },
  tranquilo: {
    id: 'tranquilo',
    label: 'Tranquilo',
    summary: 'Sereno y pacífico: gasta poca energía y calma el ambiente del recinto.',
    impactText: 'Hambre ×0.75 · Energía ×0.72 · Estrés ×0.7 · Calma a sus compañeros (+8%)',
    hungerRate: 0.75,
    energyRate: 0.72,
    hygieneRate: 0.75,
    stressRate: 0.7,
    moveSpeed: 0.76,
    bondBonus: 1.05,
    productionRate: 0.95,
    coexistenceAura: 8,
  },
  enfadica: {
    id: 'enfadica',
    label: 'Enfadica',
    summary: 'Tiene mal genio y se estresa fácil, pero si está feliz produce materiales extra.',
    impactText: 'Estrés ×1.55 · Vínculo más difícil · Choca con otros · +30% producción si está feliz',
    hungerRate: 1.15,
    energyRate: 1.1,
    hygieneRate: 1.15,
    stressRate: 1.55,
    moveSpeed: 1.12,
    bondBonus: 0.78,
    productionRate: 1.3,
    coexistenceAura: -12,
  },
  alegre: {
    id: 'alegre',
    label: 'Alegre',
    summary: 'Contagia optimismo al corral, se recupera rápido del estrés y da más monedas.',
    impactText: 'Estrés ×0.75 · Vínculo ×1.25 · Mejora convivencia (+10%)',
    hungerRate: 1.0,
    energyRate: 1.0,
    hygieneRate: 0.95,
    stressRate: 0.75,
    moveSpeed: 1.14,
    bondBonus: 1.25,
    productionRate: 1.1,
    coexistenceAura: 10,
  },
  jugueton: {
    id: 'jugueton',
    label: 'Juguetón',
    summary: 'Salta sin parar y exige juegos frecuentes para mantenerse contento.',
    impactText: 'Energía ×1.25 · Suciedad ×1.25 · Vínculo ×1.18 en juegos',
    hungerRate: 1.15,
    energyRate: 1.25,
    hygieneRate: 1.25,
    stressRate: 0.95,
    moveSpeed: 1.26,
    bondBonus: 1.18,
    productionRate: 1.05,
    coexistenceAura: 4,
  },
  timido: {
    id: 'timido',
    label: 'Tímido',
    summary: 'Necesita paz y recintos poco poblados; le asustan los Pokémon revoltosos.',
    impactText: 'Sensible a vecinos revoltosos/enfadicas · Gasta poca comida · Adora los mimos',
    hungerRate: 0.85,
    energyRate: 0.88,
    hygieneRate: 0.82,
    stressRate: 1.25,
    moveSpeed: 0.84,
    bondBonus: 1.05,
    productionRate: 0.95,
    coexistenceAura: 2,
  },
  gloton: {
    id: 'gloton',
    label: 'Glotón',
    summary: 'Siempre tiene hambre; adora los platos del Horno y la Pastelería.',
    impactText: 'Hambre ×1.55 · Pide comida a menudo · +35% vínculo con platos elaborados',
    hungerRate: 1.55,
    energyRate: 0.95,
    hygieneRate: 1.2,
    stressRate: 1.05,
    moveSpeed: 0.96,
    bondBonus: 1.2,
    productionRate: 1.15,
    coexistenceAura: 0,
  },
  curioso: {
    id: 'curioso',
    label: 'Curioso',
    summary: 'Explora cada esquina y a veces encuentra semillas o monedas extra.',
    impactText: 'Encuentra recompensas al explorar · Velocidad ×1.15 · Producción ×1.1',
    hungerRate: 1.05,
    energyRate: 1.08,
    hygieneRate: 1.15,
    stressRate: 0.92,
    moveSpeed: 1.15,
    bondBonus: 1.1,
    productionRate: 1.1,
    coexistenceAura: 2,
  },
  carinoso: {
    id: 'carinoso',
    label: 'Cariñoso',
    summary: 'Busca atención constante y crea lazos muy fuertes si cumples sus peticiones.',
    impactText: 'Vínculo ×1.35 · Se entristece más si lo ignoras · Mejora armonía (+6%)',
    hungerRate: 1.0,
    energyRate: 0.95,
    hygieneRate: 0.9,
    stressRate: 1.1,
    moveSpeed: 1.02,
    bondBonus: 1.35,
    productionRate: 1.05,
    coexistenceAura: 6,
  },
  aventurero: {
    id: 'aventurero',
    label: 'Aventurero',
    summary: 'Resiste mejor el mal tiempo pero necesita recintos amplios.',
    impactText: 'Estrés ×0.85 · Energía ×1.18 · Producción ×1.12',
    hungerRate: 1.12,
    energyRate: 1.18,
    hygieneRate: 1.22,
    stressRate: 0.85,
    moveSpeed: 1.28,
    bondBonus: 1.05,
    productionRate: 1.12,
    coexistenceAura: 0,
  },
  sonador: {
    id: 'sonador',
    label: 'Soñador',
    summary: 'Duerme mucho y produce materiales místicos con calma.',
    impactText: 'Energía ×0.8 · Hambre ×0.85 · Estrés ×0.8',
    hungerRate: 0.85,
    energyRate: 0.8,
    hygieneRate: 0.85,
    stressRate: 0.8,
    moveSpeed: 0.82,
    bondBonus: 1.12,
    productionRate: 1.0,
    coexistenceAura: 4,
  },
  orgulloso: {
    id: 'orgulloso',
    label: 'Orgulloso',
    summary: 'Exigente con la comida y el recinto; detesta compartir con otros orgullosos.',
    impactText: 'Exige comida gourmet · Choca con Enfadica/Orgulloso · +25% producción',
    hungerRate: 1.05,
    energyRate: 0.95,
    hygieneRate: 0.8,
    stressRate: 1.3,
    moveSpeed: 1.0,
    bondBonus: 0.85,
    productionRate: 1.25,
    coexistenceAura: -6,
  },
  protector: {
    id: 'protector',
    label: 'Protector',
    summary: 'Cuida a las crías y reduce el estrés de todo su recinto.',
    impactText: 'Reduce estrés grupal (+10% convivencia) · Vínculo ×1.18',
    hungerRate: 1.05,
    energyRate: 0.92,
    hygieneRate: 0.95,
    stressRate: 0.8,
    moveSpeed: 0.96,
    bondBonus: 1.18,
    productionRate: 1.05,
    coexistenceAura: 10,
  },
  travieso: {
    id: 'travieso',
    label: 'Travieso',
    summary: 'Hace bromas a sus vecinos y siempre está tramando algo.',
    impactText: 'Suciedad ×1.35 · Velocidad ×1.24 · Molesta ligeramente a Tímidos',
    hungerRate: 1.15,
    energyRate: 1.2,
    hygieneRate: 1.35,
    stressRate: 1.05,
    moveSpeed: 1.24,
    bondBonus: 1.04,
    productionRate: 1.1,
    coexistenceAura: -5,
  },
};

export const PERSONALITY_IDS = Object.keys(PERSONALITIES) as PersonalityId[];

export const MOOD_META: Record<MoodId, { label: string; toneClass: string; symbol: string }> = {
  radiante: { label: 'Radiante', toneClass: 'text-emerald-300', symbol: '★' },
  contento: { label: 'Contento', toneClass: 'text-lime-300', symbol: '♥' },
  curioso: { label: 'Curioso', toneClass: 'text-sky-300', symbol: '?' },
  jugueton: { label: 'Juguetón', toneClass: 'text-amber-300', symbol: '♪' },
  hambriento: { label: 'Hambriento', toneClass: 'text-orange-300', symbol: '!' },
  sonoliento: { label: 'Soñoliento', toneClass: 'text-indigo-300', symbol: 'zZ' },
  aburrido: { label: 'Aburrido', toneClass: 'text-stone-300', symbol: '…' },
  timido: { label: 'Tímido', toneClass: 'text-pink-300', symbol: '·' },
  nostalgico: { label: 'Fuera de su hábitat', toneClass: 'text-amber-200', symbol: '△' },
  agradecido: { label: 'Agradecido', toneClass: 'text-rose-300', symbol: '♥' },
};

export const BEHAVIOR_LABELS: Record<BehaviorState, string> = {
  explorando: 'Explorando el terreno',
  descansando: 'Descansando tranquilo',
  durmiendo: 'Durmiendo una siesta',
  jugando: 'Jugando alegremente',
  comiendo: 'Saboreando comida',
  socializando: 'Charlando con amigos',
  contemplando: 'Contemplando el paisaje',
  acurrucado: 'Acurrucado cerca de la fogata',
};

export const WEATHER_META: Record<WeatherKind, { label: string; bonusText: string }> = {
  soleado: { label: 'Soleado', bonusText: 'Día radiante · Atrae Pradera, Fuego y Planta' },
  lluvia: { label: 'Lluvia viva', bonusText: 'Riega cultivos solos (×1.6) · Atrae especies de Agua' },
  viento: { label: 'Viento fresco', bonusText: 'Caen hojas y frutos recogibles por toda la granja' },
  arcoiris: { label: 'Arcoíris mágico', bonusText: '¡×2 MONEDAS en todo durante 2 minutos!' },
  estelar: { label: 'Brisa estelar', bonusText: 'Atrae especies místicas, Hada, Psíquico y Fantasma' },
  tormenta: { label: 'Tormenta eléctrica', bonusText: 'Atrae especies Eléctricas, Dragón y raras' },
};

export const TIME_PHASE_LABELS: Record<TimePhase, string> = {
  amanecer: 'Amanecer',
  dia: 'Día',
  atardecer: 'Atardecer',
  noche: 'Noche',
};

export function getTimePhase(gameHours: number): TimePhase {
  const h = ((gameHours % 24) + 24) % 24;
  if (h >= 5.5 && h < 8.5) return 'amanecer';
  if (h >= 8.5 && h < 17.5) return 'dia';
  if (h >= 17.5 && h < 20.5) return 'atardecer';
  return 'noche';
}

export function formatGameClock(gameHours: number): string {
  const norm = ((gameHours % 24) + 24) % 24;
  const hh = Math.floor(norm);
  const mm = Math.floor((norm - hh) * 60);
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

export function getLifeStage(ageDays: number): string {
  if (ageDays < 3) return 'Cría';
  if (ageDays < 9) return 'Joven';
  if (ageDays < 20) return 'Adulto';
  return 'Veterano';
}

export function inferPreferredHabitat(dex: number): HabitatId {
  const sp = POKEDEX_MAP.get(dex);
  if (!sp) return 'pradera';
  const types: TypeKey[] = sp.types;
  if (types.includes('agua') || types.includes('hielo')) return 'lago';
  if (types.includes('planta') || types.includes('bicho') || types.includes('hada') || types.includes('veneno')) {
    return 'bosque';
  }
  if (
    types.includes('roca') ||
    types.includes('tierra') ||
    types.includes('acero') ||
    types.includes('fuego') ||
    types.includes('dragon') ||
    types.includes('siniestro') ||
    types.includes('fantasma')
  ) {
    return 'cueva';
  }
  return 'pradera';
}

export function inferFoodPreferences(dex: number, seed = 0): {
  favoriteFoodId: string;
  likedCategory: FoodCategory;
} {
  const sp = POKEDEX_MAP.get(dex);
  const types = sp?.types || ['normal'];

  let category: FoodCategory = 'fruta';
  if (types.includes('agua') || types.includes('hielo')) category = 'marisco';
  else if (types.includes('planta') || types.includes('tierra') || types.includes('roca')) category = 'verdura';
  else if (types.includes('hada') || types.includes('psiquico') || types.includes('fantasma')) category = 'postre';
  else if (types.includes('fuego') || types.includes('dragon') || types.includes('lucha') || types.includes('siniestro')) {
    category = 'plato';
  } else {
    const cats: FoodCategory[] = ['fruta', 'verdura', 'plato', 'postre'];
    category = cats[(dex + seed) % cats.length];
  }

  const pool = FOODS.filter((f) => f.category === category);
  const fav = pool[(dex * 7 + seed) % pool.length] || FOODS[0];
  return { favoriteFoodId: fav.id, likedCategory: category };
}

export function computeCreatureMood(c: SanctuaryCreature): MoodId {
  if (c.hunger < 28) return 'hambriento';
  if (c.energy < 22) return 'sonoliento';
  if (c.assignedHabitat !== c.preferredHabitat && c.happiness < 68) return 'nostalgico';
  if (c.happiness >= 86 && c.hunger >= 60) return 'radiante';
  if (c.behavior === 'jugando') return 'jugueton';
  if (c.personality === 'timido' && c.bond < 35) return 'timido';
  if (c.happiness < 42) return 'aburrido';
  if (c.happiness >= 68) return 'contento';
  return 'curioso';
}

export function generateCreatureThought(c: SanctuaryCreature, weather: WeatherKind, phase: TimePhase): string {
  const sp = POKEDEX_MAP.get(c.dex);
  const favFood = FOODS.find((f) => f.id === c.favoriteFoodId)?.name || 'bayas';
  const prefHab = HABITATS_META[c.preferredHabitat].name;

  if (c.hunger < 25) {
    return `Me rugen las tripas... ¡sueño con ${favFood.toLowerCase()}!`;
  }
  if (c.energy < 22) {
    return 'Tengo los párpados pesados, necesito una buena siesta.';
  }
  if (c.assignedHabitat !== c.preferredHabitat) {
    return `Aquí se está bien, pero echo de menos el ambiente de ${prefHab}.`;
  }
  if (c.happiness >= 88) {
    if (phase === 'noche') {
      return 'Las luciérnagas y la fogata hacen que esta noche sea mágica.';
    }
    return `¡Me siento en casa! Gracias por cuidarme tan bien.`;
  }
  if (weather === 'lluvia' && c.preferredHabitat === 'lago') {
    return '¡Me encanta el sonido de la lluvia sobre el lago!';
  }
  if (weather === 'estelar') {
    return 'El cielo brilla distinto hoy... parece que vendrán nuevos amigos.';
  }
  if (c.personality === 'gloton') {
    return `¿Huele a ${favFood.toLowerCase()} recién hecho por aquí?`;
  }
  if (c.personality === 'timido' && c.bond < 40) {
    return 'Aún me cuesta acercarme, pero me gusta observarte desde lejos.';
  }
  if (c.personality === 'jugueton') {
    return '¡Vamos a corretear un rato por el santuario!';
  }
  if (c.personality === 'soñador' as PersonalityId || c.personality === 'sonador') {
    return 'Las nubes tienen forma de bayas gigantes hoy...';
  }
  return `Disfrutando de un día tranquilo como ${sp?.name || 'residente'} de la reserva.`;
}
