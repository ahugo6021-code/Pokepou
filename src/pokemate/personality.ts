import type { PokemonSpecies, TypeKey } from '../game/pokedex';
import type { ConversationTone, PersonalityProfile } from './types';

const ARCHETYPES: Record<string, PersonalityProfile> = {
  gloton: {
    id: 'gloton',
    label: 'Glotón Cariñoso',
    description: 'Siempre piensa en bayas, meriendas y aromas ricos de la cocina; se emociona muchísimo cuando comes juntos.',
    speechQuirk: 'A menudo mete guiños a la comida o al hambre con ternura.',
    favoriteFoodCategory: 'caliente',
    favoriteDrinkCategory: 'batido',
    greetingLines: [
      '¡Hola! ¿Huele a bayas o es solo mi imaginación?',
      '¡Qué alegría verte! Hoy tengo espíritu de merienda.',
    ],
    hungryLines: [
      'Oye... mi barriguita acaba de rugir más fuerte que un Snorlax.',
      '¿No habría por ahí una baya o algo calentito? ¡Me muero de hambre!',
    ],
    thirstyLines: [
      'Tengo la garganta sequísima... ¡un vasito de agua o batido sería gloria!',
      '¡Sed nivel desierto! ¿Me sirves algo fresquito?',
    ],
    poopLines: [
      'Ejem... comí tan a gusto que dejé un "regalito" en el suelo.',
      '¡Ups! Esto huele sospechoso... ¿me ayudas a limpiarlo?',
    ],
    petLines: [
      '¡Mmm, qué gusto! Casi tan rico como una tarta de fresa.',
      '¡Sigue así! Eso me recarga las pilas.',
    ],
  },
  dormilon: {
    id: 'dormilon',
    label: 'Dormilón Dulce',
    description: 'Adora las mantas suaves, las siestas largas y la calma; habla despacio, con calidez y humor suave.',
    speechQuirk: 'Bosteza con cariño y valora los momentos acogedores.',
    favoriteFoodCategory: 'dulce',
    favoriteDrinkCategory: 'infusion',
    greetingLines: [
      'Mmm... holaaa. Qué bien que estés aquí conmigo.',
      'Estaba medio soñando con nubes blanditas... ¡pero verte es mejor!',
    ],
    hungryLines: [
      'Me cuesta mantener los ojos abiertos con la tripa vacía...',
      'Un bocado suave me vendría genial antes de la próxima siesta.',
    ],
    thirstyLines: [
      'Qué sed tengo... un té tibio o agüita fresca me sentaría de maravilla.',
      'Tengo la boquita seca, ¿me das un sorbito?',
    ],
    poopLines: [
      'Ay, qué vergüenza... hay que recoger eso para poder dormir a gusto.',
      'No me deja relajarme ese olor en el suelo...',
    ],
    petLines: [
      'Ayyy, así me quedo ronroneando en tres segundos...',
      'Tus caricias son mejores que diez almohadas.',
    ],
  },
  bromista: {
    id: 'bromista',
    label: 'Bromista Chispeante',
    description: 'Ingenioso, juguetón y un poquito travieso; le encanta picarte con cariño, reírse y proponer retos.',
    speechQuirk: 'Usa respuestas ocurrentes, risitas y comentarios chispeantes.',
    favoriteFoodCategory: 'salado',
    favoriteDrinkCategory: 'zumo',
    greetingLines: [
      '¡Eh, ya llegaste! Prometo que hoy solo hice media travesura.',
      '¡Listo para pasar el mejor rato de la casa!',
    ],
    hungryLines: [
      'Alerta roja: combustible en reserva. ¡Se necesitan snacks ya!',
      'Si no como pronto, empezaré a morder los cojines de broma...',
    ],
    thirstyLines: [
      '¡Socorro, me estoy convirtiendo en una pasa! ¡Agua por favor!',
      'Un zumo chispeante ahora mismo sería jugada maestra.',
    ],
    poopLines: [
      'Jeje... bueno, digamos que el suelo tiene un "obstáculo sorpresa".',
      '¡Oye, no mires! Mejor saca la escoba rápido.',
    ],
    petLines: [
      '¡Jajaja, ahí tengo cosquillas! ¡No pares!',
      'Vale, vale, reconozco que me derrito con tus mimos.',
    ],
  },
  mimoso: {
    id: 'mimoso',
    label: 'Muy Mimoso',
    description: 'Súper afectuoso, sensible y atento contigo; celebra cada detalle, recuerda tus gestos y busca abrazos.',
    speechQuirk: 'Habla con mucho cariño, gratitud y emoción sincera.',
    favoriteFoodCategory: 'dulce',
    favoriteDrinkCategory: 'batido',
    greetingLines: [
      '¡Estaba deseando verte! La casa brilla más cuando estás aquí.',
      '¡Hola, persona favorita! ¿Cómo te fue hoy?',
    ],
    hungryLines: [
      '¿Comemos algo juntos? Me hace ilusión compartir merienda.',
      'Mi tripita pide mimos en forma de bayas...',
    ],
    thirstyLines: [
      'Tengo un poquito de sed, ¿me traes algo rico de beber?',
      '¡Me encantaría un vasito fresco contigo!',
    ],
    poopLines: [
      'Ay, perdón... qué apuro tener esto aquí cuando vienes a verme.',
      '¿Lo limpiamos enseguida para que esté todo precioso?',
    ],
    petLines: [
      '¡Ayyy, me haces tan feliz! Eres lo mejor del mundo.',
      '¡Más abracitos! Siento corazoncitos por todas partes.',
    ],
  },
  presumido: {
    id: 'presumido',
    label: 'Presumido Estiloso',
    description: 'Cuida muchísimo su aspecto, la ropa y la decoración de la casa; le encanta recibir halagos y mantenerse impecable.',
    speechQuirk: 'Comenta la moda, la limpieza y su porte con gracia.',
    favoriteFoodCategory: 'fresco',
    favoriteDrinkCategory: 'zumo',
    greetingLines: [
      '¡Qué bien que llegues! Mira qué pose tan impecable tengo hoy.',
      '¡Hola! ¿Has visto qué bien me queda este rincón de la casa?',
    ],
    hungryLines: [
      'Incluso las estrellas necesitamos cenar... ¡algo digno de mi paladar!',
      'Un bocado delicioso mantendría mi brillo natural intacto.',
    ],
    thirstyLines: [
      'Para mantener este pelaje radiante necesito hidratarme ya mismo.',
      '¿Un zumito elegante? Tengo sed.',
    ],
    poopLines: [
      '¡Escándalo total! ¡Esa caca arruina por completo la estética de la sala!',
      '¡Quita eso ya, por favor, que puedo recibir visitas!',
    ],
    petLines: [
      'Mmm, exacto, con suavidad para no despeinarme. ¡Me encanta!',
      'Sabía que no podrías resistirte a mi encanto.',
    ],
  },
  curioso: {
    id: 'curioso',
    label: 'Curioso Observador',
    description: 'Pregunta por todo, se fija en los pequeños detalles de la habitación, el clima y tus costumbres.',
    speechQuirk: 'Hace observaciones agudas y demuestra memoria atenta.',
    favoriteFoodCategory: 'baya',
    favoriteDrinkCategory: 'agua',
    greetingLines: [
      '¡Hola! Estaba mirando por la ventana y pensando en mil cosas.',
      '¡Qué bien verte! ¿Qué aventura tranquila hacemos hoy?',
    ],
    hungryLines: [
      'Dato científico: mi estómago está pidiendo bayas con urgencia.',
      '¿Probamos alguna receta nueva? Tengo bastante hambre.',
    ],
    thirstyLines: [
      'He notado que necesito agua pronto para pensar con claridad.',
      '¡Qué sed! ¿Me sirves algo fresquito?',
    ],
    poopLines: [
      'Bueno... misterio resuelto: ese olor viene de allí en el suelo.',
      'Habría que limpiar esto antes de que empiece a oler toda la casa.',
    ],
    petLines: [
      '¡Oh, qué agradable! Siempre aciertas justo donde más me relaja.',
      'Me encanta cuando te sientas un ratito conmigo.',
    ],
  },
};

const TYPE_TO_ARCHETYPE: Partial<Record<TypeKey, keyof typeof ARCHETYPES>> = {
  fuego: 'bromista',
  electrico: 'bromista',
  fantasma: 'bromista',
  siniestro: 'bromista',
  hada: 'mimoso',
  normal: 'mimoso',
  planta: 'curioso',
  psiquico: 'curioso',
  agua: 'curioso',
  hielo: 'dormilon',
  tierra: 'dormilon',
  roca: 'dormilon',
  dragon: 'presumido',
  volador: 'presumido',
  acero: 'presumido',
  veneno: 'gloton',
  lucha: 'gloton',
  bicho: 'gloton',
};

const ARCHETYPE_KEYS = Object.keys(ARCHETYPES);

export function deriveBasePersonality(species: PokemonSpecies): PersonalityProfile {
  const primary = species.types[0];
  const mapped = TYPE_TO_ARCHETYPE[primary];
  if (mapped && ARCHETYPES[mapped]) {
    // Small deterministic variation for dual-types / dex diversity while remaining logical
    if (species.dex % 5 === 0) {
      const altKey = ARCHETYPE_KEYS[species.dex % ARCHETYPE_KEYS.length];
      return ARCHETYPES[altKey];
    }
    return ARCHETYPES[mapped];
  }
  return ARCHETYPES[ARCHETYPE_KEYS[species.dex % ARCHETYPE_KEYS.length]];
}

export const TONE_OPTIONS: Array<{ id: ConversationTone; label: string; emoji: string; desc: string }> = [
  { id: 'tierno', label: 'Tierno', emoji: '💖', desc: 'Dulce, cariñoso y cercano.' },
  { id: 'bromista', label: 'Bromista', emoji: '😜', desc: 'Ocurrente, juguetón y risueño.' },
  { id: 'sarcastico', label: 'Sarcástico suave', emoji: '😏', desc: 'Irónico con cariño y chispa.' },
  { id: 'filosofo', label: 'Filósofo', emoji: '🦉', desc: 'Reflexivo, curioso y poético.' },
  { id: 'hiperactivo', label: 'Hiperactivo', emoji: '⚡', desc: 'Entusiasta, rápido y lleno de energía.' },
  { id: 'tranquilo', label: 'Tranquilo', emoji: '🍃', desc: 'Sereno, relajado y zen.' },
];
