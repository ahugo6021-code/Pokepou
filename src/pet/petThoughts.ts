import { BIOME_BY_ID, getDayPeriod, PET_CLOTHING_BY_ID } from './catalog';
import { getSpeciesInfo } from './store';
import type { PetSave } from './types';

const TYPE_FACTS_OUTDOORS: Record<string, string[]> = {
  fuego: [
    '¿Sabías que mi calor corporal sube cuando estoy muy feliz?',
    'Me encanta sentir el sol calentito aquí fuera.',
  ],
  agua: [
    '¿Sabías que me encanta chapotear aunque ya esté limpio?',
    'Me pregunto cómo será nadar en el océano contigo.',
  ],
  planta: [
    'La luz natural aquí fuera me pone de súper buen humor.',
    'El olor a hierba recién mojada es mi favorito.',
  ],
  electrico: [
    '¡A veces me salen mini chispitas cuando me emociono!',
    'Tengo energía de sobra para batir un récord hoy.',
  ],
  fantasma: [
    '¿Sabías que floto un poquito más alto cuando estoy contento?',
    '¡Buu! Jeje, ¿te asusté aunque fuera un poquito?',
  ],
  psiquico: [
    'Creo que hoy estás pensando en algo muy interesante…',
    'Siento tu buen ánimo incluso antes de que me hables.',
  ],
  hada: [
    '¿Sabías que los postres dulces brillan un poquito más para mí?',
    'El aire libre aquí huele genial a flores y bayas.',
  ],
  hielo: [
    'El aire fresco me sienta de maravilla, ¡y tu compañía más!',
    '¿Sabías que los helados me saben todavía mejor?',
  ],
  dragon: [
    'Algún día seré tan fuerte y sabio como un dragón legendario.',
    '¿Crees que llegaremos juntos al nivel 100?',
  ],
  siniestro: [
    'No lo digas muy alto… pero me encantan tus caricias.',
    'Hago cara seria, pero contigo me lo paso genial.',
  ],
  veneno: [
    '¿Sabías que tengo un olfato increíble para detectar bayas?',
    'Respirar aire libre me sienta genial para estirar un poco.',
  ],
  roca: [
    'Pareceré duro por fuera, ¡pero me encantan los mimos!',
    'Me gusta descansar tranquilo sin prisas bajo el cielo.',
  ],
  tierra: [
    '¡Me encanta cavar hoyos imaginarios aquí en el suelo!',
    'Nada supera una buena merienda después de pasear.',
  ],
  acero: [
    'Estoy entrenando para resistir cualquier minijuego.',
    '¿Sabías que me gusta coleccionar monedas brillantes?',
  ],
  volador: [
    '¡En Salto Infinito siento que puedo llegar hasta las nubes!',
    'La brisa de aquí fuera me despeina un poco, jeje.',
  ],
  bicho: [
    '¡Las bayas dulces son mi debilidad número uno!',
    'Me encanta explorar cada rincón de este paraje.',
  ],
  lucha: [
    '¡Estoy listo para entrenar en los minijuegos cuando digas!',
    '¿Hacemos una partida rápida para entrar en calor?',
  ],
  normal: [
    '¡Lo mejor de mi día siempre es pasar rato contigo!',
    '¿Qué nos apetece hacer ahora? Yo me apunto a todo.',
  ],
};

const TYPE_FACTS_INDOORS: Record<string, string[]> = {
  ...TYPE_FACTS_OUTDOORS,
  veneno: [
    'Prometo portarme bien y dejar todo impecable aquí dentro.',
    '¿Sabías que tengo un olfato increíble para detectar bayas?',
  ],
  dragon: [
    'Algún día seré tan fuerte y sabio como un dragón legendario.',
    'Me gusta vigilar esta sala como si fuera nuestro tesoro.',
  ],
  normal: [
    '¡Lo mejor de mi día siempre es pasar rato contigo!',
    'Esta salita nuestra es súper acogedora.',
  ],
};

const recentLines: string[] = [];

function pickFresh(candidates: string[]): string {
  const fresh = candidates.filter((c) => !recentLines.includes(c));
  const pool = fresh.length > 0 ? fresh : candidates;
  const chosen = pool[Math.floor(Math.random() * pool.length)];
  recentLines.push(chosen);
  if (recentLines.length > 12) recentLines.shift();
  return chosen;
}

export function generateLocalPetThought(save: PetSave): string {
  const sp = getSpeciesInfo(save.dex);
  const owner = save.playerName?.trim() || 'tú';
  const period = getDayPeriod();
  const isOutdoors = save.room === 'jardin';
  const biomeLabel = BIOME_BY_ID.get(save.gardenBiome)?.label || 'Pradera Verde';

  if (save.isSleeping) {
    return pickFresh([
      'Zzz… soñando con montañas de bayas…',
      'Mmm… cinco minutitos más… zzz…',
      'Qué tranquilo se duerme aquí… zzz…',
    ]);
  }

  // Top priority: sickness!
  if (save.isSick) {
    return pickFresh([
      'Achís… no me encuentro nada bien… ¿tienes medicina en el botiquín?',
      `Oye ${owner}, tengo un poco de fiebre… un jarabe o poción me curaría.`,
      'Estoy pachucho y destemplado… ¿me das algo del botiquín?',
    ]);
  }

  // Urgent contextual needs come next so the Pokémon genuinely reflects how it feels
  if (save.poops.length >= 2) {
    return pickFresh([
      '¡Puaj! Hay regalitos en el suelo… ¿los recogemos?',
      'Huele un poco raro por aquí… creo que toca limpiar el suelo.',
      'Me da vergüenza, pero hace falta recoger esto.',
    ]);
  }
  if (save.stats.hunger < 30) {
    return pickFresh(
      save.room === 'cocina'
        ? [
            'Mi barriguita ruge… ¿me arrastras algo rico de la despensa?',
            '¡Qué bien huele aquí! Me muero de hambre ya…',
          ]
        : [
            'Mi barriguita está rugiendo… ¿vamos a la cocina?',
            `Oye ${owner}, tengo bastante hambre ya…`,
            'Solo puedo pensar en un onigiri o unas bayas ahora mismo.',
          ]
    );
  }
  if (save.stats.thirst < 30) {
    return pickFresh(
      save.room === 'cocina'
        ? [
            'Tengo la garganta seca… ¿me acercas una bebida de la despensa?',
            'Un trago fresquito ahora mismo me sabría a gloria.',
          ]
        : [
            'Tengo la garganta seca… ¿me das algo fresquito en la cocina?',
            'Un vasito de agua o un zumo de bayas me vendría genial.',
          ]
    );
  }
  if (save.stats.energy < 28) {
    return pickFresh(
      save.room === 'dormitorio'
        ? [
            'Bostezo… ¿apagamos la luz para descansar un ratito?',
            'Tengo los ojos súper pesados… necesito dormir.',
          ]
        : [
            'Bostezo… me estoy quedando sin pilas…',
            '¿Vamos al dormitorio a descansar un ratito?',
          ]
    );
  }
  if (save.stats.hygiene < 35) {
    return pickFresh(
      save.room === 'bano'
        ? [
            'Estoy un poco pringoso… ¿me das jabón y ducha?',
            '¡Un buen baño con espuma aquí me dejaría nuevo!',
          ]
        : [
            'Estoy un poco pringoso… ¿pasamos por el baño?',
            '¡Necesito jabón y una buena ducha pronto!',
          ]
    );
  }
  if (save.stats.love < 35) {
    return pickFresh([
      `Oye ${owner}, ¿me haces un poquito de caso?`,
      'Llevo un rato solito… ¿charlamos o jugamos?',
      'Unas caricias suaves me alegrarían mucho el día.',
    ]);
  }

  // Otherwise mix room-coherent thoughts, species facts, and accessories
  const pool: string[] = [
    `Oye ${owner}, ¿cuál es tu comida favorita en la vida real?`,
    '¿Qué tal va tu día hoy? ¡Elige un tema para charlar!',
    '¿Cuál es tu favorito de los 12 minijuegos?',
    'Me pregunto qué se sentirá llegar juntos al nivel 100…',
    'Si pudieras viajar a cualquier sitio hoy, ¿adónde irías?',
  ];

  const factTable = isOutdoors ? TYPE_FACTS_OUTDOORS : TYPE_FACTS_INDOORS;
  for (const t of sp.types) {
    const facts = factTable[t.toLowerCase()];
    if (facts) pool.push(...facts);
  }

  // Strictly room-coherent thoughts
  if (save.room === 'cocina') {
    pool.push('¡Qué bien huele la cocina! Me dan ganas de merendar.');
    pool.push('¿Qué plato rico probamos hoy de la tienda?');
  } else if (save.room === 'bano') {
    pool.push('¡Mira el patito de goma en la bañera! Qué mono es.');
    pool.push('Las burbujas del baño siempre me hacen cosquillas.');
  } else if (save.room === 'dormitorio') {
    pool.push('Este dormitorio es súper acogedor para descansar y charlar.');
    pool.push('Me encanta lo tranquilo que se está aquí en el dormitorio.');
  } else {
    pool.push(`¡Qué a gusto se está al aire libre en ${biomeLabel}!`);
    pool.push(`Me encanta pasear por ${biomeLabel} y ver qué pasa alrededor.`);
  }

  const wornId = save.equippedClothing.sombrero || save.equippedClothing.accesorio;
  if (wornId) {
    const item = PET_CLOTHING_BY_ID.get(wornId);
    if (item) {
      pool.push(`¿A que me queda genial mi ${item.name}?`);
    }
  }

  if (period === 'mañana') {
    pool.push('¡Buenos días! ¿Listo para cuidar y jugar un rato?');
  } else if (period === 'noche') {
    pool.push('Qué tranquila es la noche cuando estamos juntos.');
  }

  return pickFresh(pool);
}
