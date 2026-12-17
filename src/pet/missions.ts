import type { MissionScope, MissionsState, MissionTrackEvent, PetSave } from './types';

export interface DailyWeeklyMissionDef {
  id: string;
  scope: 'daily' | 'weekly';
  title: string;
  description: string;
  events: MissionTrackEvent[];
  target: number;
  rewardCoins: number;
  rewardXp: number;
}

export type GeneralMissionCategory = 'cuidados' | 'hogar' | 'arcade' | 'social' | 'progreso';

export interface GeneralMissionDef {
  id: string;
  scope: 'general';
  category: GeneralMissionCategory;
  title: string;
  description: string;
  target: number;
  rewardCoins: number;
  rewardXp: number;
  getValue: (save: PetSave) => number;
}

export const GENERAL_MISSION_CATEGORIES: { id: GeneralMissionCategory; label: string }[] = [
  { id: 'cuidados', label: 'Cuidados' },
  { id: 'hogar', label: 'Hogar' },
  { id: 'arcade', label: 'Arcade' },
  { id: 'social', label: 'Social' },
  { id: 'progreso', label: 'Progreso' },
];

export type AnyMissionDef = DailyWeeklyMissionDef | GeneralMissionDef;

export interface MadridDateParts {
  year: number;
  month: number;
  day: number;
  weekdayNum: number; // 1 = Monday .. 7 = Sunday
  hour: number;
  minute: number;
  second: number;
  dateKey: string;
}

const WEEKDAY_MAP: Record<string, number> = {
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6,
  Sun: 7,
};

export function getMadridDateParts(nowMs = Date.now()): MadridDateParts {
  const dtf = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/Madrid',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });
  const parts = dtf.formatToParts(new Date(nowMs));
  const map: Record<string, string> = {};
  for (const p of parts) {
    map[p.type] = p.value;
  }
  const year = Number(map.year) || 2026;
  const month = Number(map.month) || 1;
  const day = Number(map.day) || 1;
  let hour = Number(map.hour) || 0;
  if (hour === 24) hour = 0;
  const minute = Number(map.minute) || 0;
  const second = Number(map.second) || 0;
  const weekdayNum = WEEKDAY_MAP[map.weekday || 'Mon'] || 1;
  const dateKey = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  return { year, month, day, weekdayNum, hour, minute, second, dateKey };
}

export function getDailyKey(nowMs = Date.now()): string {
  return getMadridDateParts(nowMs).dateKey;
}

export function getMadridYesterdayKey(nowMs = Date.now()): string {
  const m = getMadridDateParts(nowMs);
  const d = new Date(Date.UTC(m.year, m.month - 1, m.day));
  d.setUTCDate(d.getUTCDate() - 1);
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;
}

/**
 * Weekly missions reset every Sunday at 23:59 real Spain time (Europe/Madrid).
 * At Sunday 23:59:00 Madrid time, the anchor rolls immediately to next week's Monday key
 * so Sunday 23:59 -> Monday 00:00 belongs to the same fresh week without double-resetting.
 */
export function getWeeklyKey(nowMs = Date.now()): string {
  const m = getMadridDateParts(nowMs);
  const mondayUtc = new Date(Date.UTC(m.year, m.month - 1, m.day));
  let offsetToMonday = m.weekdayNum - 1;
  if (m.weekdayNum === 7 && m.hour === 23 && m.minute >= 59) {
    offsetToMonday = -1;
  }
  mondayUtc.setUTCDate(mondayUtc.getUTCDate() - offsetToMonday);
  const wy = mondayUtc.getUTCFullYear();
  const wm = String(mondayUtc.getUTCMonth() + 1).padStart(2, '0');
  const wd = String(mondayUtc.getUTCDate()).padStart(2, '0');
  return `ES-${wy}-${wm}-${wd}`;
}

export function getTimeUntilDailyResetLabel(nowMs = Date.now()): string {
  const m = getMadridDateParts(nowMs);
  const minsLeft = Math.max(1, (23 - m.hour) * 60 + (60 - m.minute));
  const h = Math.floor(minsLeft / 60);
  const mins = minsLeft % 60;
  return h > 0
    ? `Cambio a las 00:00 · en ${h}h ${mins}m (hora española)`
    : `Cambio a las 00:00 · en ${mins}m (hora española)`;
}

export function getTimeUntilWeeklyResetLabel(nowMs = Date.now()): string {
  const m = getMadridDateParts(nowMs);
  if (m.weekdayNum === 7 && m.hour === 23 && m.minute >= 59) {
    return 'Reiniciando semana (domingo 23:59 hora española)…';
  }
  const daysLeft = 7 - m.weekdayNum;
  const totalMinsLeft = Math.max(
    1,
    daysLeft * 1440 + (23 - m.hour) * 60 + (59 - m.minute)
  );
  const d = Math.floor(totalMinsLeft / 1440);
  const h = Math.floor((totalMinsLeft % 1440) / 60);
  const mins = totalMinsLeft % 60;
  if (d > 0) return `Dom. 23:59 · en ${d}d ${h}h (hora española)`;
  if (h > 0) return `Dom. 23:59 · en ${h}h ${mins}m (hora española)`;
  return `Dom. 23:59 · en ${mins}m (hora española)`;
}

export const DAILY_MISSIONS: DailyWeeklyMissionDef[] = [
  {
    id: 'd_feed_drink',
    scope: 'daily',
    title: 'Menú del día',
    description: 'Da de comer o beber a tu Pokémon 3 veces hoy.',
    events: ['feed', 'drink'],
    target: 3,
    rewardCoins: 7,
    rewardXp: 16,
  },
  {
    id: 'd_affection',
    scope: 'daily',
    title: 'Dosis de mimos',
    description: 'Acaricia a tu compañero 5 veces hoy.',
    events: ['pet'],
    target: 5,
    rewardCoins: 5,
    rewardXp: 12,
  },
  {
    id: 'd_games',
    scope: 'daily',
    title: 'Rato de arcade',
    description: 'Completa 2 partidas en la zona de Juegos hoy.',
    events: ['minigame'],
    target: 2,
    rewardCoins: 9,
    rewardXp: 20,
  },
  {
    id: 'd_chat',
    scope: 'daily',
    title: 'Charla diaria',
    description: 'Conversa 4 veces con tu Pokémon hoy.',
    events: ['chat'],
    target: 4,
    rewardCoins: 6,
    rewardXp: 14,
  },
  {
    id: 'd_care_clean',
    scope: 'daily',
    title: 'Cuidados al día',
    description: 'Baña, limpia el suelo o usa un artículo de cuidado 2 veces hoy.',
    events: ['bath', 'poop', 'care'],
    target: 2,
    rewardCoins: 8,
    rewardXp: 18,
  },
];

export const WEEKLY_MISSIONS: DailyWeeklyMissionDef[] = [
  {
    id: 'w_games_10',
    scope: 'weekly',
    title: 'Semana de competición',
    description: 'Completa 10 partidas en los minijuegos esta semana.',
    events: ['minigame'],
    target: 10,
    rewardCoins: 28,
    rewardXp: 70,
  },
  {
    id: 'w_meals_18',
    scope: 'weekly',
    title: 'Chef semanal',
    description: 'Sirve 18 comidas o bebidas esta semana.',
    events: ['feed', 'drink'],
    target: 18,
    rewardCoins: 24,
    rewardXp: 56,
  },
  {
    id: 'w_care_10',
    scope: 'weekly',
    title: 'Spa y mimos',
    description: 'Realiza 10 baños, limpiezas o cuidados especiales esta semana.',
    events: ['bath', 'poop', 'care'],
    target: 10,
    rewardCoins: 26,
    rewardXp: 60,
  },
  {
    id: 'w_chat_15',
    scope: 'weekly',
    title: 'Inseparables',
    description: 'Conversa 15 veces con tu compañero esta semana.',
    events: ['chat'],
    target: 15,
    rewardCoins: 20,
    rewardXp: 48,
  },
  {
    id: 'w_coins_250',
    scope: 'weekly',
    title: 'Ahorrador de la semana',
    description: 'Gana 60 monedas jugando minijuegos esta semana.',
    events: ['coins_earned'],
    target: 60,
    rewardCoins: 32,
    rewardXp: 80,
  },
];

const countPlacedDecorSlots = (s: PetSave): number => {
  const rooms = ['cocina', 'bano', 'dormitorio'] as const;
  let total = 0;
  for (const r of rooms) {
    const st = s.roomStyles?.[r];
    if (!st) continue;
    if (st.mueble_izq) total += 1;
    if (st.mueble_der) total += 1;
    if (st.alfombra) total += 1;
    if (st.pared_extra) total += 1;
  }
  return total;
};

const countDecoratedRooms = (s: PetSave): number => {
  const rooms = ['cocina', 'bano', 'dormitorio'] as const;
  let total = 0;
  for (const r of rooms) {
    const st = s.roomStyles?.[r];
    if (!st) continue;
    if (st.mueble_izq || st.mueble_der || st.alfombra || st.pared_extra) {
      total += 1;
    }
  }
  return total;
};

export const GENERAL_MISSIONS: GeneralMissionDef[] = [
  // ==================== CUIDADOS Y VIDA DIARIA (14) ====================
  {
    id: 'g_feeds_15',
    scope: 'general',
    category: 'cuidados',
    title: 'Merienda rica',
    description: 'Sirve 15 comidas en la Cocina.',
    target: 15,
    rewardCoins: 16,
    rewardXp: 34,
    getValue: (s) => s.metrics.feeds,
  },
  {
    id: 'g_drinks_15',
    scope: 'general',
    category: 'cuidados',
    title: 'Hidratación fresca',
    description: 'Sirve 15 bebidas refrescantes a tu compañero.',
    target: 15,
    rewardCoins: 16,
    rewardXp: 34,
    getValue: (s) => s.metrics.drinks,
  },
  {
    id: 'g_feeds_40',
    scope: 'general',
    category: 'cuidados',
    title: 'Gourmet del hogar',
    description: 'Sirve 40 comidas o bebidas en total.',
    target: 40,
    rewardCoins: 30,
    rewardXp: 70,
    getValue: (s) => s.metrics.feeds + s.metrics.drinks,
  },
  {
    id: 'g_feast_120',
    scope: 'general',
    category: 'cuidados',
    title: 'Banquete sin fin',
    description: 'Sirve 120 comidas o bebidas en total.',
    target: 120,
    rewardCoins: 68,
    rewardXp: 140,
    getValue: (s) => s.metrics.feeds + s.metrics.drinks,
  },
  {
    id: 'g_pantry_variety_8',
    scope: 'general',
    category: 'cuidados',
    title: 'Despensa variada',
    description: 'Ten al menos 8 alimentos o bebidas distintos guardados a la vez.',
    target: 8,
    rewardCoins: 22,
    rewardXp: 48,
    getValue: (s) => Object.values(s.inventory).filter((qty) => (qty || 0) > 0).length,
  },
  {
    id: 'g_poops_3',
    scope: 'general',
    category: 'cuidados',
    title: 'Primera limpieza',
    description: 'Recoge 3 excrementos del suelo.',
    target: 3,
    rewardCoins: 12,
    rewardXp: 24,
    getValue: (s) => s.metrics.poopsCleaned,
  },
  {
    id: 'g_poops_20',
    scope: 'general',
    category: 'cuidados',
    title: 'Guardia de la higiene',
    description: 'Recoge 20 excrementos del suelo.',
    target: 20,
    rewardCoins: 36,
    rewardXp: 78,
    getValue: (s) => s.metrics.poopsCleaned,
  },
  {
    id: 'g_baths_5',
    scope: 'general',
    category: 'cuidados',
    title: 'Espuma y agua',
    description: 'Completa 5 baños completos con espuma y ducha.',
    target: 5,
    rewardCoins: 20,
    rewardXp: 44,
    getValue: (s) => s.metrics.baths,
  },
  {
    id: 'g_baths_15',
    scope: 'general',
    category: 'cuidados',
    title: 'Balneario cinco estrellas',
    description: 'Completa 15 baños completos con espuma y ducha.',
    target: 15,
    rewardCoins: 42,
    rewardXp: 90,
    getValue: (s) => s.metrics.baths,
  },
  {
    id: 'g_care_uses_15',
    scope: 'general',
    category: 'cuidados',
    title: 'Mimos de tocador',
    description: 'Usa 15 artículos de cuidado, aseo o entretenimiento.',
    target: 15,
    rewardCoins: 26,
    rewardXp: 58,
    getValue: (s) => s.metrics.careUses,
  },
  {
    id: 'g_care_gear_all',
    scope: 'general',
    category: 'cuidados',
    title: 'Kit permanente completo',
    description: 'Consigue el secador, el cepillo, la pelota y la caja de música.',
    target: 4,
    rewardCoins: 52,
    rewardXp: 110,
    getValue: (s) =>
      (s.hasHairDryer ? 1 : 0) +
      (s.ownedCareTools.cepillo_pelaje ? 1 : 0) +
      (s.ownedCareTools.pelota_jardin ? 1 : 0) +
      (s.ownedCareTools.caja_musica ? 1 : 0),
  },
  {
    id: 'g_medicines_3',
    scope: 'general',
    category: 'cuidados',
    title: 'Botiquín siempre listo',
    description: 'Cura o fortalece a tu Pokémon 3 veces con medicinas.',
    target: 3,
    rewardCoins: 28,
    rewardXp: 60,
    getValue: (s) => s.metrics.medicinesUsed || 0,
  },
  {
    id: 'g_naps_5',
    scope: 'general',
    category: 'cuidados',
    title: 'Dulces sueños',
    description: 'Lleva a tu Pokémon a dormir la siesta 5 veces en el Dormitorio.',
    target: 5,
    rewardCoins: 18,
    rewardXp: 40,
    getValue: (s) => s.metrics.naps,
  },
  {
    id: 'g_full_vitals',
    scope: 'general',
    category: 'cuidados',
    title: 'Cuidado perfecto',
    description: 'Mantén las 6 barras de estado al 85% o más al mismo tiempo.',
    target: 6,
    rewardCoins: 34,
    rewardXp: 74,
    getValue: (s) => Object.values(s.stats).filter((v) => v >= 85).length,
  },

  // ==================== HOGAR, MODA Y MUNDO (15) ====================
  {
    id: 'g_first_decor',
    scope: 'general',
    category: 'hogar',
    title: 'Primer mueble',
    description: 'Compra 1 mueble para tu casa en la Tienda.',
    target: 1,
    rewardCoins: 12,
    rewardXp: 26,
    getValue: (s) => s.ownedDecor.length,
  },
  {
    id: 'g_decor_8',
    scope: 'general',
    category: 'hogar',
    title: 'Casa de ensueño',
    description: 'Colecciona 8 muebles distintos para tus salas.',
    target: 8,
    rewardCoins: 40,
    rewardXp: 90,
    getValue: (s) => s.ownedDecor.length,
  },
  {
    id: 'g_decor_18',
    scope: 'general',
    category: 'hogar',
    title: 'Mansión equipada',
    description: 'Colecciona 18 muebles distintos en la Tienda.',
    target: 18,
    rewardCoins: 75,
    rewardXp: 150,
    getValue: (s) => s.ownedDecor.length,
  },
  {
    id: 'g_all_rooms_decorated',
    scope: 'general',
    category: 'hogar',
    title: 'Hogar con alma',
    description: 'Coloca al menos 1 mueble o adorno en Cocina, Baño y Dormitorio.',
    target: 3,
    rewardCoins: 32,
    rewardXp: 70,
    getValue: countDecoratedRooms,
  },
  {
    id: 'g_placed_slots_8',
    scope: 'general',
    category: 'hogar',
    title: 'Casa viva y amueblada',
    description: 'Mantén 8 espacios de decoración ocupados a la vez entre tus salas.',
    target: 8,
    rewardCoins: 46,
    rewardXp: 96,
    getValue: countPlacedDecorSlots,
  },
  {
    id: 'g_color_artist',
    scope: 'general',
    category: 'hogar',
    title: 'Decorador con color',
    description: 'Personaliza el color de tus muebles 3 veces en la Tienda.',
    target: 3,
    rewardCoins: 14,
    rewardXp: 30,
    getValue: (s) => s.metrics.decorColorChanges || 0,
  },
  {
    id: 'g_color_artist_10',
    scope: 'general',
    category: 'hogar',
    title: 'Paleta infinita',
    description: 'Cambia el color de tus muebles 10 veces para combinar estilos.',
    target: 10,
    rewardCoins: 34,
    rewardXp: 74,
    getValue: (s) => s.metrics.decorColorChanges || 0,
  },
  {
    id: 'g_walls_floors',
    scope: 'general',
    category: 'hogar',
    title: 'Reforma integral',
    description: 'Desbloquea 3 paredes o suelos nuevos para tus habitaciones.',
    target: 3,
    rewardCoins: 20,
    rewardXp: 44,
    getValue: (s) => Math.max(0, s.ownedWalls.length - 3) + Math.max(0, s.ownedFloors.length - 3),
  },
  {
    id: 'g_walls_floors_10',
    scope: 'general',
    category: 'hogar',
    title: 'Arquitecto de interiores',
    description: 'Desbloquea 10 paredes o suelos nuevos en la Tienda.',
    target: 10,
    rewardCoins: 45,
    rewardXp: 95,
    getValue: (s) => Math.max(0, s.ownedWalls.length - 3) + Math.max(0, s.ownedFloors.length - 3),
  },
  {
    id: 'g_wardrobe_4',
    scope: 'general',
    category: 'hogar',
    title: 'Sombrerero con estilo',
    description: 'Consigue 4 sombreros o gafas en la Tienda.',
    target: 4,
    rewardCoins: 28,
    rewardXp: 64,
    getValue: (s) => s.ownedClothing.length,
  },
  {
    id: 'g_wardrobe_10',
    scope: 'general',
    category: 'hogar',
    title: 'Coleccionista de moda',
    description: 'Consigue 10 sombreros o gafas distintos.',
    target: 10,
    rewardCoins: 60,
    rewardXp: 130,
    getValue: (s) => s.ownedClothing.length,
  },
  {
    id: 'g_full_outfit',
    scope: 'general',
    category: 'hogar',
    title: 'Look completo',
    description: 'Equipa un sombrero y unas gafas a la vez en tu compañero.',
    target: 2,
    rewardCoins: 18,
    rewardXp: 40,
    getValue: (s) => (s.equippedClothing.sombrero ? 1 : 0) + (s.equippedClothing.accesorio ? 1 : 0),
  },
  {
    id: 'g_animations_5',
    scope: 'general',
    category: 'hogar',
    title: 'Estrella del escenario',
    description: 'Desbloquea 5 animaciones o trucos distintos para tu Pokémon.',
    target: 5,
    rewardCoins: 42,
    rewardXp: 92,
    getValue: (s) => s.ownedAnimations.length,
  },
  {
    id: 'g_biomes_3',
    scope: 'general',
    category: 'hogar',
    title: 'Explorador de mundos',
    description: 'Desbloquea 3 escenarios distintos para el Jardín.',
    target: 3,
    rewardCoins: 45,
    rewardXp: 105,
    getValue: (s) => s.ownedBiomes.length,
  },
  {
    id: 'g_biomes_6',
    scope: 'general',
    category: 'hogar',
    title: 'Dueño del horizonte',
    description: 'Desbloquea los 6 escenarios del Jardín.',
    target: 6,
    rewardCoins: 95,
    rewardXp: 210,
    getValue: (s) => s.ownedBiomes.length,
  },

  // ==================== ARCADE Y RETOS POR MINIJUEGO (19) ====================
  {
    id: 'g_games_5',
    scope: 'general',
    category: 'arcade',
    title: 'Calentando mandos',
    description: 'Completa 5 partidas en la zona de Juegos.',
    target: 5,
    rewardCoins: 14,
    rewardXp: 30,
    getValue: (s) => s.metrics.minigames,
  },
  {
    id: 'g_games_25',
    scope: 'general',
    category: 'arcade',
    title: 'Veterano del Arcade',
    description: 'Juega 25 partidas en total en la zona de Juegos.',
    target: 25,
    rewardCoins: 32,
    rewardXp: 76,
    getValue: (s) => s.metrics.minigames,
  },
  {
    id: 'g_games_75',
    scope: 'general',
    category: 'arcade',
    title: 'Campeón del salón',
    description: 'Completa 75 partidas en la zona de Juegos.',
    target: 75,
    rewardCoins: 72,
    rewardXp: 165,
    getValue: (s) => s.metrics.minigames,
  },
  {
    id: 'g_games_150',
    scope: 'general',
    category: 'arcade',
    title: 'Leyenda de los recreativos',
    description: 'Completa 150 partidas en la zona de Juegos.',
    target: 150,
    rewardCoins: 120,
    rewardXp: 260,
    getValue: (s) => s.metrics.minigames,
  },
  {
    id: 'g_arcade_variety_4',
    scope: 'general',
    category: 'arcade',
    title: 'Probador curioso',
    description: 'Registra puntuación en 4 minijuegos distintos.',
    target: 4,
    rewardCoins: 20,
    rewardXp: 45,
    getValue: (s) => Object.values(s.minigameBestScores).filter((v) => (v || 0) > 0).length,
  },
  {
    id: 'g_arcade_variety_8',
    scope: 'general',
    category: 'arcade',
    title: 'Todoterreno del Arcade',
    description: 'Registra puntuación en 8 minijuegos distintos.',
    target: 8,
    rewardCoins: 38,
    rewardXp: 85,
    getValue: (s) => Object.values(s.minigameBestScores).filter((v) => (v || 0) > 0).length,
  },
  {
    id: 'g_arcade_variety_12',
    scope: 'general',
    category: 'arcade',
    title: 'Coleccionista de los 12 juegos',
    description: 'Consigue marca en los 12 minijuegos disponibles.',
    target: 12,
    rewardCoins: 70,
    rewardXp: 155,
    getValue: (s) => Object.values(s.minigameBestScores).filter((v) => (v || 0) > 0).length,
  },
  {
    id: 'g_doodle_250',
    scope: 'general',
    category: 'arcade',
    title: 'Escalador de nubes',
    description: 'Alcanza 250 metros en Salto Infinito.',
    target: 250,
    rewardCoins: 26,
    rewardXp: 58,
    getValue: (s) => s.minigameBestScores.doodle_jump || 0,
  },
  {
    id: 'g_berry_catch_120',
    scope: 'general',
    category: 'arcade',
    title: 'Cesta reluciente',
    description: 'Logra 120 puntos en Atrapa-Bayas sin perder tus 3 vidas.',
    target: 120,
    rewardCoins: 26,
    rewardXp: 58,
    getValue: (s) => s.minigameBestScores.berry_catch || 0,
  },
  {
    id: 'g_berry_whack_140',
    scope: 'general',
    category: 'arcade',
    title: 'Reflejos de rayo',
    description: 'Alcanza 140 puntos en ¡Toca la Baya!.',
    target: 140,
    rewardCoins: 26,
    rewardXp: 58,
    getValue: (s) => s.minigameBestScores.berry_whack || 0,
  },
  {
    id: 'g_breakout_160',
    scope: 'general',
    category: 'arcade',
    title: 'Demoledor retro',
    description: 'Consigue 160 puntos en Rompeladrillos.',
    target: 160,
    rewardCoins: 28,
    rewardXp: 62,
    getValue: (s) => s.minigameBestScores.pixel_breakout || 0,
  },
  {
    id: 'g_runner_120',
    scope: 'general',
    category: 'arcade',
    title: 'Velocista salvaje',
    description: 'Supera los 120 puntos en Carrera Salvaje.',
    target: 120,
    rewardCoins: 26,
    rewardXp: 58,
    getValue: (s) => s.minigameBestScores.obstacle_runner || 0,
  },
  {
    id: 'g_rhythm_220',
    scope: 'general',
    category: 'arcade',
    title: 'Oído musical',
    description: 'Alcanza 220 puntos en Ritmo al Compás.',
    target: 220,
    rewardCoins: 28,
    rewardXp: 62,
    getValue: (s) => s.minigameBestScores.rhythm_beat || 0,
  },
  {
    id: 'g_match3_180',
    scope: 'general',
    category: 'arcade',
    title: 'Maestro de combos',
    description: 'Logra 180 puntos en Conecta-3 Bayas.',
    target: 180,
    rewardCoins: 26,
    rewardXp: 58,
    getValue: (s) => s.minigameBestScores.berry_match3 || 0,
  },
  {
    id: 'g_memory_180',
    scope: 'general',
    category: 'arcade',
    title: 'Mente brillante',
    description: 'Consigue 180 puntos en Memorama Pixel.',
    target: 180,
    rewardCoins: 28,
    rewardXp: 62,
    getValue: (s) => s.minigameBestScores.pixel_memory || 0,
  },
  {
    id: 'g_penalty_4',
    scope: 'general',
    category: 'arcade',
    title: 'Muralla en portería',
    description: 'Encadena 4 goles en Penaltis 8 Zonas.',
    target: 4,
    rewardCoins: 24,
    rewardXp: 54,
    getValue: (s) => s.minigameBestScores.penalty_keeper || 0,
  },
  {
    id: 'g_simon_5',
    scope: 'general',
    category: 'arcade',
    title: 'Secuencia perfecta',
    description: 'Completa 5 rondas en Simón de Colores.',
    target: 5,
    rewardCoins: 24,
    rewardXp: 54,
    getValue: (s) => s.minigameBestScores.color_simon || 0,
  },
  {
    id: 'g_cups_4',
    scope: 'general',
    category: 'arcade',
    title: 'Ojo de halcón',
    description: 'Logra una racha de 4 aciertos en ¿Dónde está la Baya?.',
    target: 4,
    rewardCoins: 24,
    rewardXp: 54,
    getValue: (s) => s.minigameBestScores.berry_cups || 0,
  },
  {
    id: 'g_bridge_6',
    scope: 'general',
    category: 'arcade',
    title: 'Pasos de acero',
    description: 'Avanza 6 pasos seguidos en Puente de Cristal.',
    target: 6,
    rewardCoins: 26,
    rewardXp: 58,
    getValue: (s) => s.minigameBestScores.glass_bridge || 0,
  },

  // ==================== SOCIAL, VÍNCULO Y AMIGOS (12) ====================
  {
    id: 'g_pets_60',
    scope: 'general',
    category: 'social',
    title: 'Lluvia de mimos',
    description: 'Acaricia a tu Pokémon 60 veces.',
    target: 60,
    rewardCoins: 26,
    rewardXp: 62,
    getValue: (s) => s.metrics.pets,
  },
  {
    id: 'g_pets_180',
    scope: 'general',
    category: 'social',
    title: 'Amor incondicional',
    description: 'Acaricia a tu Pokémon 180 veces.',
    target: 180,
    rewardCoins: 58,
    rewardXp: 125,
    getValue: (s) => s.metrics.pets,
  },
  {
    id: 'g_chats_40',
    scope: 'general',
    category: 'social',
    title: 'Confidentes inseparables',
    description: 'Mantén 40 diálogos con tu compañero.',
    target: 40,
    rewardCoins: 32,
    rewardXp: 76,
    getValue: (s) => s.metrics.chats,
  },
  {
    id: 'g_chats_100',
    scope: 'general',
    category: 'social',
    title: 'Charlas eternas',
    description: 'Mantén 100 diálogos con tu compañero.',
    target: 100,
    rewardCoins: 65,
    rewardXp: 140,
    getValue: (s) => s.metrics.chats,
  },
  {
    id: 'g_chat_theme',
    scope: 'general',
    category: 'social',
    title: 'Chat a tu medida',
    description: 'Personaliza el color o patrón del chat desde su menú.',
    target: 1,
    rewardCoins: 12,
    rewardXp: 26,
    getValue: (s) => (s.chatTheme && s.chatTheme !== 'crema_clasica' ? 1 : 0),
  },
  {
    id: 'g_throws_fun_5',
    scope: 'general',
    category: 'social',
    title: 'Vuelo acrobático suave',
    description: 'Agarra y lanza suavemente a tu Pokémon 5 veces para divertirlo.',
    target: 5,
    rewardCoins: 22,
    rewardXp: 48,
    getValue: (s) => s.metrics.throwsFun || 0,
  },
  {
    id: 'g_throws_fun_20',
    scope: 'general',
    category: 'social',
    title: 'Campeón del trampolín',
    description: 'Lanza suavemente a tu Pokémon 20 veces sin hacerle daño.',
    target: 20,
    rewardCoins: 48,
    rewardXp: 105,
    getValue: (s) => s.metrics.throwsFun || 0,
  },
  {
    id: 'g_friends_visit',
    scope: 'general',
    category: 'social',
    title: 'Buen vecino',
    description: 'Visita la casa de un amigo desde el menú de Amigos.',
    target: 1,
    rewardCoins: 24,
    rewardXp: 55,
    getValue: (s) => s.metrics.friendsVisited || 0,
  },
  {
    id: 'g_friends_visit_5',
    scope: 'general',
    category: 'social',
    title: 'Visitante habitual',
    description: 'Visita las casas de tus amigos 5 veces.',
    target: 5,
    rewardCoins: 45,
    rewardXp: 98,
    getValue: (s) => s.metrics.friendsVisited || 0,
  },
  {
    id: 'g_friends_gift',
    scope: 'general',
    category: 'social',
    title: 'Corazón generoso',
    description: 'Envía 3 regalos a tus amigos.',
    target: 3,
    rewardCoins: 36,
    rewardXp: 80,
    getValue: (s) => s.metrics.giftsSent || 0,
  },
  {
    id: 'g_friends_gift_10',
    scope: 'general',
    category: 'social',
    title: 'Cartero estrella',
    description: 'Envía 10 regalos a tus amigos.',
    target: 10,
    rewardCoins: 75,
    rewardXp: 165,
    getValue: (s) => s.metrics.giftsSent || 0,
  },
  {
    id: 'g_friends_prank_3',
    scope: 'general',
    category: 'social',
    title: 'Pícaro amistoso',
    description: 'Gasta 3 bromas molestando al Pokémon de un amigo.',
    target: 3,
    rewardCoins: 30,
    rewardXp: 68,
    getValue: (s) => s.metrics.pranksSent || 0,
  },

  // ==================== PROGRESO, NIVELES Y CONSTANCIA (13) ====================
  {
    id: 'g_daily_streak_3',
    scope: 'general',
    category: 'progreso',
    title: 'Tres días juntos',
    description: 'Alcanza una racha de 3 días cobrando el Regalo Diario.',
    target: 3,
    rewardCoins: 22,
    rewardXp: 50,
    getValue: (s) => s.dailyRewardStreak || 0,
  },
  {
    id: 'g_daily_streak_7',
    scope: 'general',
    category: 'progreso',
    title: 'Semana perfecta',
    description: 'Completa la racha máxima de 7 días del Regalo Diario.',
    target: 7,
    rewardCoins: 55,
    rewardXp: 120,
    getValue: (s) => s.dailyRewardStreak || 0,
  },
  {
    id: 'g_coins_reserve_400',
    scope: 'general',
    category: 'progreso',
    title: 'Hucha reluciente',
    description: 'Reúne 400 monedas guardadas en tu monedero.',
    target: 400,
    rewardCoins: 32,
    rewardXp: 70,
    getValue: (s) => s.coins,
  },
  {
    id: 'g_level_5',
    scope: 'general',
    category: 'progreso',
    title: 'Primeros pasos',
    description: 'Alcanza el nivel 5 con tu Pokémon.',
    target: 5,
    rewardCoins: 15,
    rewardXp: 35,
    getValue: (s) => s.level,
  },
  {
    id: 'g_level_10',
    scope: 'general',
    category: 'progreso',
    title: 'Compañero en forma',
    description: 'Sube a tu Pokémon hasta el nivel 10.',
    target: 10,
    rewardCoins: 26,
    rewardXp: 65,
    getValue: (s) => s.level,
  },
  {
    id: 'g_evolve_1',
    scope: 'general',
    category: 'progreso',
    title: 'Gran transformación',
    description: 'Evoluciona a tu Pokémon o alcanza el nivel 25.',
    target: 1,
    rewardCoins: 50,
    rewardXp: 120,
    getValue: (s) => (s.evolvedCount >= 1 || s.level >= 25 ? 1 : 0),
  },
  {
    id: 'g_level_30',
    scope: 'general',
    category: 'progreso',
    title: 'Entrenador constante',
    description: 'Alcanza el nivel 30 con tu Pokémon.',
    target: 30,
    rewardCoins: 75,
    rewardXp: 150,
    getValue: (s) => s.level,
  },
  {
    id: 'g_level_50',
    scope: 'general',
    category: 'progreso',
    title: 'Maestro experimentado',
    description: 'Alcanza el nivel 50 con tu compañero.',
    target: 50,
    rewardCoins: 140,
    rewardXp: 240,
    getValue: (s) => s.level,
  },
  {
    id: 'g_level_80',
    scope: 'general',
    category: 'progreso',
    title: 'Élite de la región',
    description: 'Lleva a tu Pokémon hasta el nivel 80.',
    target: 80,
    rewardCoins: 210,
    rewardXp: 340,
    getValue: (s) => s.level,
  },
  {
    id: 'g_level_100',
    scope: 'general',
    category: 'progreso',
    title: 'Leyenda nivel 100',
    description: 'Alcanza el nivel máximo 100 con tu compañero.',
    target: 100,
    rewardCoins: 320,
    rewardXp: 0,
    getValue: (s) => s.level,
  },
  {
    id: 'g_bond_250',
    scope: 'general',
    category: 'progreso',
    title: 'Chispa de confianza',
    description: 'Alcanza 250 puntos de vínculo con tu compañero.',
    target: 250,
    rewardCoins: 42,
    rewardXp: 85,
    getValue: (s) => s.bond,
  },
  {
    id: 'g_bond_600',
    scope: 'general',
    category: 'progreso',
    title: 'Almas gemelas',
    description: 'Alcanza 600 puntos de vínculo con tu compañero.',
    target: 600,
    rewardCoins: 115,
    rewardXp: 145,
    getValue: (s) => s.bond,
  },
  {
    id: 'g_bond_1000',
    scope: 'general',
    category: 'progreso',
    title: 'Amistad eterna',
    description: 'Alcanza el vínculo máximo de 1000 puntos.',
    target: 1000,
    rewardCoins: 220,
    rewardXp: 300,
    getValue: (s) => s.bond,
  },
];

export function createDefaultMissionsState(nowMs = Date.now()): MissionsState {
  return {
    dailyKey: getDailyKey(nowMs),
    weeklyKey: getWeeklyKey(nowMs),
    dailyProgress: {},
    dailyClaimed: [],
    weeklyProgress: {},
    weeklyClaimed: [],
    generalClaimed: [],
  };
}

export function syncMissionsPeriod(state: PetSave, nowMs = Date.now()): PetSave {
  const cur = state.missions || createDefaultMissionsState(nowMs);
  const dKey = getDailyKey(nowMs);
  const wKey = getWeeklyKey(nowMs);
  const dailyChanged = cur.dailyKey !== dKey;
  const weeklyChanged = cur.weeklyKey !== wKey;
  if (!dailyChanged && !weeklyChanged && state.missions) return state;

  return {
    ...state,
    missions: {
      dailyKey: dKey,
      weeklyKey: wKey,
      dailyProgress: dailyChanged ? {} : cur.dailyProgress || {},
      dailyClaimed: dailyChanged ? [] : cur.dailyClaimed || [],
      weeklyProgress: weeklyChanged ? {} : cur.weeklyProgress || {},
      weeklyClaimed: weeklyChanged ? [] : cur.weeklyClaimed || [],
      generalClaimed: cur.generalClaimed || [],
    },
  };
}

export function trackMissionEvent(
  state: PetSave,
  event: MissionTrackEvent,
  amount = 1,
  nowMs = Date.now()
): PetSave {
  if (amount <= 0) return state;
  const synced = syncMissionsPeriod(state, nowMs);
  const m = synced.missions;
  let dailyChanged = false;
  let weeklyChanged = false;
  const nextDaily = { ...m.dailyProgress };
  const nextWeekly = { ...m.weeklyProgress };

  for (const def of DAILY_MISSIONS) {
    if (def.events.includes(event)) {
      const prev = nextDaily[def.id] || 0;
      if (prev < def.target) {
        nextDaily[def.id] = Math.min(def.target, prev + amount);
        dailyChanged = true;
      }
    }
  }
  for (const def of WEEKLY_MISSIONS) {
    if (def.events.includes(event)) {
      const prev = nextWeekly[def.id] || 0;
      if (prev < def.target) {
        nextWeekly[def.id] = Math.min(def.target, prev + amount);
        weeklyChanged = true;
      }
    }
  }

  if (!dailyChanged && !weeklyChanged) return synced;
  return {
    ...synced,
    missions: {
      ...m,
      dailyProgress: nextDaily,
      weeklyProgress: nextWeekly,
    },
  };
}

export function getMissionProgress(save: PetSave, mission: AnyMissionDef): number {
  if (mission.scope === 'general') {
    return Math.min(mission.target, mission.getValue(save));
  }
  const m = save.missions;
  if (mission.scope === 'daily') {
    return Math.min(mission.target, m?.dailyProgress?.[mission.id] || 0);
  }
  return Math.min(mission.target, m?.weeklyProgress?.[mission.id] || 0);
}

export function isMissionClaimed(save: PetSave, scope: MissionScope, id: string): boolean {
  const m = save.missions;
  if (!m) return false;
  if (scope === 'daily') return m.dailyClaimed.includes(id);
  if (scope === 'weekly') return m.weeklyClaimed.includes(id);
  return m.generalClaimed.includes(id);
}

export function countClaimableMissions(save: PetSave): number {
  let count = 0;
  for (const d of DAILY_MISSIONS) {
    if (!isMissionClaimed(save, 'daily', d.id) && getMissionProgress(save, d) >= d.target) {
      count += 1;
    }
  }
  for (const w of WEEKLY_MISSIONS) {
    if (!isMissionClaimed(save, 'weekly', w.id) && getMissionProgress(save, w) >= w.target) {
      count += 1;
    }
  }
  for (const g of GENERAL_MISSIONS) {
    if (!isMissionClaimed(save, 'general', g.id) && getMissionProgress(save, g) >= g.target) {
      count += 1;
    }
  }
  return count;
}

export function getMissionById(scope: MissionScope, id: string): AnyMissionDef | undefined {
  if (scope === 'daily') return DAILY_MISSIONS.find((m) => m.id === id);
  if (scope === 'weekly') return WEEKLY_MISSIONS.find((m) => m.id === id);
  return GENERAL_MISSIONS.find((m) => m.id === id);
}
