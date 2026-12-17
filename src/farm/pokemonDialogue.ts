import { POKEDEX_MAP } from '../game/pokedex';
import { FOOD_MAP } from '../sanctuary/foods';
import type { BehaviorState, PersonalityId, WeatherKind } from '../sanctuary/types';
import { CLOTHING_MAP, evaluateClothingReaction } from './clothing';
import { getEffectivePairScore } from './enclosures';
import type { EnclosureInfo, FarmPokemon, FarmSaveData } from './types';

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

// ============================================================================
// SPECIES-SPECIFIC SIGNATURE LINES (Makes iconic Pokémon feel truly one-of-a-kind!)
// ============================================================================

const SPECIES_LINES: Record<number, string[]> = {
  1: [
    '¡Mi bulbo brilla más cuando tomo el sol! ☀',
    'A veces siento el polen cosquillearme la espalda.',
    '¡Las raíces del suelo me cuentan secretos del valle!',
  ],
  2: ['¡Mi capullo ya huele a primavera!', 'Un poco más de sol y floreceré de maravilla.'],
  3: ['¡Mi gran flor perfuma toda la granja!', 'Me encanta proteger a los pequeños bajo mi sombra.'],
  4: [
    '¡Que nadie apague la llama de mi cola!',
    '¡Chispas! Me encanta el calorcito seco.',
    'Si mi cola brilla fuerte, es que soy súper feliz 🔥',
  ],
  5: ['¡No me subestimes, mi fuego arde al máximo!', 'Busco un rival digno para entrenar mis garras.'],
  6: ['¡Desde aquí arriba controlo todo el santuario!', '¡Un rugido de fuego para saludar el día! 🔥'],
  7: [
    '¡Me encanta deslizarme sobre mi caparazón!',
    '¿Podemos chapotear un rato en el agua? 💧',
    '¡Glup glup! Nada supera un estanque fresquito.',
  ],
  8: ['¡Mis orejas peludas detectan la lluvia antes que nadie!', '¡Mi cola ondulada está reluciente hoy!'],
  9: ['¡Cañones listos para regar las flores de la granja!', 'Mi caparazón es tan duro como mi lealtad.'],
  25: [
    '¡Pika-pi! ¡Siento cosquillitas eléctricas en las mejillas! ⚡',
    '¿Tienes ketchup o bayas dulces por ahí?',
    '¡Chispa feliz! Hoy tengo energía para correr mil vueltas.',
  ],
  26: ['¡Mi cola a tierra descarga el doble de energía!', '¡Bzzzt! Que nadie toque mis bayas.'],
  35: ['¡Cuando sale la luna me dan ganas de bailar! 🌙', 'Dicen que vengo de las estrellas... ¡y es verdad!'],
  37: ['¡Cepíllame las seis colas, porfa! Son muy suaves.', 'Mis colitas guardan un calor muy agradable.'],
  39: ['¡Laa-la-laa! ♪ ¡No te duermas si canto!', 'Si inflo los mofletes floto un poquito.'],
  52: ['¡Ooh! ¿Brilla una moneda por el suelo? ¡Mía! 🪙', 'El amuleto de mi frente presiente riquezas hoy.'],
  54: ['Ay... ¿qué estaba haciendo? ¡Me duele un poco la cabeza!', 'Cuac... el agua fresca me despeja la mente.'],
  58: ['¡Guau! ¡Nadie toca esta granja mientras yo vigile!', '¡Soy el compañero más fiel de todo el valle!'],
  63: ['Duermo 18 horas al día... pero te escucho con mi mente.', 'Si pestañeas, me teletransporto a la siesta.'],
  79: ['Mmm... creo que hace cinco minutos vi una nube bonita...', 'Mi cola pescará algo... algún día...'],
  92: ['¡Jijiji! ¡Bú! ¿Te asusté, cuidador?', 'Floto entre las sombras buscando travesuras 👻'],
  94: ['¡Jejeje! La sombra detrás de ti soy yo 👻', 'Me encanta enfriar el aire solo para gastar bromas.'],
  104: ['Miro las estrellas recordando a mi mamá...', 'Contigo en este santuario ya no me siento solo ♥'],
  113: ['¡Toma una sonrisa! Si alguien está triste, yo lo cuido.', 'Mi huevito trae buena suerte a toda la granja.'],
  129: ['¡Plaf! ¡Plaf! ¡Algún día saltaré una montaña entera!', '¡Chapoteo épico! ¡Mírame saltar!'],
  130: ['¡GRRR! Solo tú sabes calmar mi temperamento.', 'Surcaría los siete mares por defender este corral.'],
  131: ['¡Sube a mi lomo si quieres pasear por el lago! ♪', 'Mi canto resuena suave sobre el agua.'],
  133: [
    '¡Puedo ser lo que quiera cuando crezca! ★',
    '¡Mi collar de pelo está súper esponjoso hoy!',
    '¡A veces sueño con ocho futuros distintos!',
  ],
  134: ['¡Puedo fundirme con el agua y desaparecer!', 'Mis aletas brillan como cristal azul.'],
  135: ['¡Bzzz! ¡A que no me alcanzas en una carrera! ⚡', 'Mi pelaje erizado chisporrotea de emoción.'],
  136: ['¡Soy una bolita de calor perfecta para abrazar! 🔥', 'Mi melena esponjosa calienta hasta el invierno.'],
  143: [
    '¿Ya es hora de merendar? ¿Y de la segunda merienda? 🍞',
    'Zzz... soñaba con una montaña de pan artesano...',
    'Comer, dormir, sonreír... ¡vida perfecta!',
  ],
  147: ['Dicen que soy muy raro de ver... ¡qué suerte tienes!', 'Mis escamas azules brillan con el rocío.'],
  149: ['¡Puedo dar la vuelta al mundo y volver a tiempo para cenar!', 'Soy grande pero doy los mejores abrazos ♥'],
  150: ['Tu santuario tiene una paz inusual... me quedaré.', 'Observo a los demás desde la calma absoluta.'],
  151: ['¡Miu! ¡Floto en burbujas rosas porque sí! ✨', '¡Me sé todos los trucos, pero prefiero jugar contigo!'],
  152: ['¡Mi hoja gira cuando detecto un buen aroma!'],
  155: ['¡Cuando me emociono se enciende mi lomo! 🔥'],
  158: ['¡Ñam ñam! ¡Quiero morder todo jugando!'],
  175: ['¡Pii-prii! ¡Traigo alegría en mi cascarón! ♥'],
  197: ['¡Mis anillos brillan más cuando cae la noche! 🌙'],
  252: ['Desde una rama alta se ve toda la granja con estilo.'],
  255: ['¡Pío pío! ¡Camino rapidito detrás de ti!'],
  258: ['¡Mi aleta percibe hasta la brisa más suave!'],
  282: ['Siento tus emociones y siempre cuidaré tu corazón ✨'],
  393: ['¡Aunque tropiece, jamás perderé mi orgullo!'],
  445: ['¡Nadie corta el viento más rápido que mis aletas!'],
  448: ['Siento un aura muy noble en este santuario.'],
  658: ['Silencioso como el agua, veloz como el viento.'],
  700: ['¡Mis lazos sienten cuando estás feliz! 💖'],
  778: ['¿Te gusta mi disfraz...? Solo quiero caer bien ♥'],
};

// ============================================================================
// ELEMENTAL TYPE DIALOGUES (Covers ALL 18 Pokémon types!)
// ============================================================================

const TYPE_LINES: Record<string, string[]> = {
  fuego: [
    '¡Me encanta el calorcito seco bajo las patas! 🔥',
    '¿Oíste ese chisporroteo? ¡Soy yo entrando en calor!',
    'Si el suelo está caliente, mi ánimo sube por las nubes.',
    '¡Nada de charcos cerca, por favor!',
  ],
  agua: [
    '¡Qué ganas de meter las patitas en un buen estanque! 💧',
    'El sonido del agua corriendo me relaja muchísimo.',
    '¡Ojalá llueva pronto para chapotear sin parar!',
    'El aire seco me reseca, pero el agua me da vida.',
  ],
  planta: [
    '¡Hacer la fotosíntesis aquí es un lujazo! 🌿',
    'El aroma de los árboles y las flores me llena de paz.',
    'Siento cómo crecen las raíces bajo este suelo.',
    '¡Qué bien sienta la brisa entre las hojas!',
  ],
  electrico: [
    '¡Zzzap! ¡Hoy estoy cargadísimo de energía! ⚡',
    'Siento estática en el aire... ¡se avecina algo emocionante!',
    '¡Vamos a correr! No puedo quedarme quieto mucho rato.',
    '¡Cuidado al acariciarme, a veces doy mini chispitas!',
  ],
  hielo: [
    '¡Brrr, qué delicia cuando hace fresquito! ❄️',
    'Extraño el crujido de la nieve fresca bajo mis pies.',
    '¡El calor me derrite las ganas de moverme!',
    'Un cubito de hielo o un buen pino nevado me hacen feliz.',
  ],
  roca: [
    '¡Un buen peñasco donde apoyarme y no necesito más! 🪨',
    'La arena seca y las rocas sólidas son mi paraíso.',
    '¡Qué horror mojarme! Prefiero tierra firme y seca.',
    'Soy duro por fuera, pero tus mimos me ablandan.',
  ],
  tierra: [
    '¡Qué gusto da escarbar un poquito en la arena! 🏜️',
    'Siento las vibraciones de toda la granja bajo mis patas.',
    'El polvo dorado del desierto me sienta de maravilla.',
    '¡Los charcos me arruinan los túneles!',
  ],
  fantasma: [
    '¡Jijiji! ¿Viste moverse esa sombra? Quizá fui yo 👻',
    'El otoño y las setas brillantes tienen un encanto especial.',
    'Me encanta aparecer por sorpresa cuando menos lo esperas.',
    'Las noches tranquilas son mi momento favorito del día.',
  ],
  siniestro: [
    'Hmph... no es que me guste que me mimes, ¡pero no pares!',
    'Vigilo el horizonte con estilo desde mi esquina.',
    'Prefiero el ambiente misterioso y tranquilo del otoño.',
    'Solo confío de verdad en los cuidadores pacientes.',
  ],
  hada: [
    '¡Siento brillitos mágicos flotando por el aire! ✨',
    '¡Las flores y los cerezos hacen que todo sea de cuento!',
    '¡Qué horror el barro! Me mancha todo el estilo.',
    'Si cantamos juntos, seguro que todo florece más bonito 💖',
  ],
  psiquico: [
    'Acabo de leer tus pensamientos... ¡ibas a darme un premio!',
    'La serenidad de un corral ordenado calma mi mente ✨',
    'Puedo sentir el ánimo de todos los Pokémon del valle.',
    'El ruido excesivo rompe mi concentración.',
  ],
  dragon: [
    '¡Un recinto digno y espacioso hace justicia a mi linaje! 🐉',
    'Entreno en silencio para volverme cada día más fuerte.',
    'El calor volcánico y los cristales despiertan mi poder.',
    '¡Algún día seré la leyenda de tu santuario!',
  ],
  bicho: [
    '¡Bzz! ¡Las hojas frescas y los árboles son lo mejor! 🐛',
    'Me encanta esconderme entre arbustos y flores.',
    '¡Qué miedo da el fuego! Mantenlo bien lejos de aquí.',
    '¡Hoy encontré una ramita súper interesante!',
  ],
  volador: [
    '¡Qué ganas de desplegar las alas con esta brisa! 🍃',
    'Desde el cielo tu granja se ve cada vez más grande.',
    '¡El viento suave me despeina las plumas de maravilla!',
    'Me gusta tener espacio amplio para dar saltitos.',
  ],
  lucha: [
    '¡Uno, dos, uno, dos! ¡Hay que entrenar cada día! 🥊',
    '¡Cuando quieras vamos al Campo de Batalla a lucirnos!',
    'Un buen entrenamiento y luego un plato nutritivo: ¡ideal!',
    '¡Nunca me rindo, cuidador!',
  ],
  veneno: [
    '¡Mmm, qué aroma tan curioso tienen estas setas! 🍄',
    'No te preocupes, contigo siempre guardo mis púas.',
    'Los rincones otoñales y húmedos tienen mucho carácter.',
    '¡Nadie se mete con mis amigos del corral!',
  ],
  acero: [
    '¡Clink! Un buen cepillado me deja reluciente como espejo ⚙️',
    'Firme, constante y listo para cualquier aventura.',
    'Me encantan las rocas y minerales brillantes.',
    '¡Mi armadura brilla con el sol de la tarde!',
  ],
  normal: [
    '¡Qué vida tan a gusto se respira en esta granja! ☀',
    'Me encanta curiosear todo lo nuevo que construyes.',
    'Un buen paseo, buena comida y buena compañía: ¡qué más pedir!',
    '¿Jugamos un ratito pronto? ¡Me apetece muchísimo!',
  ],
};

// ============================================================================
// PERSONALITY QUIRK LINES
// ============================================================================

const PERSONALITY_LINES: Record<PersonalityId, string[]> = {
  alegre: [
    '¡Yuju! ¡Hoy es el mejor día de todos! ♪',
    '¡Me encanta verte pasar por aquí, cuidador!',
    '¡Todo es más divertido si sonreímos juntos! ♥',
    '¡Ojalá hagamos una fiesta en el corral!',
  ],
  tranquilo: [
    'Respira hondo... qué paz se siente aquí.',
    'No hay prisa, disfrutemos el paisaje sin correr.',
    'Ver pasar las nubes es mi pasatiempo favorito.',
    'Un rincón silencioso vale más que mil monedas.',
  ],
  travieso: [
    '¡Jejeje! Escondí una piedrita y nadie la ha visto aún.',
    '¿Y si salto la valla... broma, broma! 😜',
    '¡Aburrirse está prohibido mientras yo esté cerca!',
    '¡Oye! ¿Qué hay dentro de ese cofre tuyo?',
  ],
  timido: [
    'E-eh... hola... gracias por venir a verme...',
    'Me pongo nervioso si hay demasiada gente cerca...',
    'Me siento seguro cuando me cuidas con suavidad ♥',
    'A veces me escondo tras los árboles para pensar.',
  ],
  orgulloso: [
    '¡Admira mi porte impecable! Merezco lo mejor ★',
    'Solo acepto un hábitat de primera categoría.',
    'Hmph, tengo clase hasta cuando duermo la siesta.',
    'Con un cuidador a mi altura llegaremos a la cima.',
  ],
  protector: [
    'Todo despejado por la valla. ¡Nadie pasará sin permiso!',
    'Mientras yo esté aquí, todos en el corral están a salvo.',
    'Cuido de los más pequeños como si fueran mi familia ♥',
    'Avísame si necesitas ayuda en una expedición.',
  ],
  sonador: [
    'Estaba imaginando que las nubes saben a algodón dulce...',
    '¿Tú crees que los Pokémon legendarios sueñan con nosotros?',
    'A veces invento canciones en mi cabeza ♪',
    'Siento que hoy va a pasar algo mágico ✨',
  ],
  revoltoso: [
    '¡Venga, venga! ¡Corre, salta, da vueltas! ⚡',
    '¡No puedo estar quieto ni tres segundos!',
    '¡Quiero jugar, explorar y dar mil volteretas!',
    '¡Más espacio! ¡Quiero correr a toda velocidad!',
  ],
  enfadica: [
    '¡Grr! ¡Que nadie me moleste sin motivo!',
    'Hmph... bueno, contigo sí hago una excepción.',
    'Si este corral no está a mi gusto, ¡se va a notar!',
    '¡No me mires así, que estoy entrenando mi cara seria!',
  ],
  jugueton: [
    '¡A que no me pillas! ¡Soy rapidísimo! ♪',
    '¿Jugamos a lanzar la pelota por el prado?',
    '¡Me inventé un juego nuevo con las hojas secas!',
    '¡Cada día en esta granja es un recreo gigante! ★',
  ],
  gloton: [
    'Mmm... ¿huele a comida recién hecha por aquí? 🤤',
    '¡Si sobra algún bocado en la panadería, yo me ofrezco!',
    'Acabo de comer y ya estoy pensando en la merienda...',
    '¡Una baya más nunca hace daño a nadie! ♥',
  ],
  curioso: [
    '¿Qué habrá más allá de la valla del fondo? 🔎',
    '¡Oye! ¿Por qué las nubes cambian de forma todo el rato?',
    'He estado investigando este guijarro... ¡es fascinante!',
    '¡Cuéntame qué has construido nuevo hoy!',
  ],
  carinoso: [
    '¡Ven aquí, que te doy un achuchón gigante! 💖',
    'Me encanta estar cerquita de ti y de mis amigos ♥',
    '¿Sabías que eres mi persona favorita en el valle?',
    '¡Qué calentito es compartir siesta con quien quieres!',
  ],
  aventurero: [
    '¡Mándame de expedición! ¡Quiero descubrir tesoros! 🧭',
    '¡Huelo aventura al norte de la granja!',
    'Nada como volver cansado pero con la mochila llena ★',
    '¡Entreno cada día para explorar tierras más lejanas!',
  ],
};

// ============================================================================
// CONTEXTUAL RICH SPEECH GENERATOR
// ============================================================================

export interface DialogueContext {
  pet: FarmPokemon;
  save: FarmSaveData;
  enclosure: EnclosureInfo | null;
  penmates: FarmPokemon[];
  weather: WeatherKind;
  gameHours: number;
  evoPct: number;
  lastLine?: string | null;
}

export function generateRichPokemonDialogue(ctx: DialogueContext): string {
  const { pet, save, enclosure, penmates, weather, gameHours, evoPct, lastLine } = ctx;
  const sp = POKEDEX_MAP.get(pet.dex);
  const types = sp?.types || ['normal'];
  const favFood = FOOD_MAP.get(pet.favoriteFoodId);
  const hatedFood = FOOD_MAP.get(pet.dislikedFoodId);

  const urgentLines: string[] = [];
  const socialLines: string[] = [];
  const habitatLines: string[] = [];
  const tasteLines: string[] = [];
  const moodAndWorldLines: string[] = [];
  const uniqueLines: string[] = [];

  // 1. URGENT NEEDS & FEELINGS
  if (pet.health !== 'sano') {
    urgentLines.push(
      `Uf... me siento ${pet.health}... ¿me ayudas, porfa? ✚`,
      'No tengo fuerzas hoy... una medicina me vendría genial.',
      'Necesito descansar y recuperarme en la Enfermería...'
    );
  }
  if (pet.hunger < 30) {
    urgentLines.push(
      '¡Mi barriga ruge como un Gyarados! Tengo mucha hambre...',
      favFood ? `¡Qué hambre! Soñaría con un poco de ${favFood.name}...` : '¡Necesito comer algo pronto!',
      '¿Falta mucho para la cena? ¡Me muero de hambre!'
    );
  } else if (pet.hunger > 90) {
    moodAndWorldLines.push('¡Uf, qué panzada! Estoy llenísimo y feliz.', '¡Qué bien se come en esta granja!');
  }

  if (pet.hygiene < 30) {
    urgentLines.push(
      '¡Qué picor! Estoy lleno de polvo, necesito un baño ya 🫧',
      '¡Brrr, estoy súper sucio! ¿Me cepillas pronto?',
      '¡Me da vergüenza que me vean tan despeinado!'
    );
  } else if (pet.hygiene > 92) {
    moodAndWorldLines.push('¡Mírame brillar! ¡Estoy reluciente! ✨');
  }

  if (pet.energy < 25) {
    urgentLines.push(
      'Bostezo... me pesan muchísimo los párpados... 💤',
      'Estoy agotado... necesito una buena siesta.',
      'Si cierro los ojos un segundo me duermo de pie...'
    );
  }

  if (pet.stress > 68) {
    urgentLines.push(
      'Estoy súper agobiado aquí... necesito calma 💢',
      'Algo en este corral me pone los nervios de punta...',
      '¡Uf, demasiado estrés! Revisa mi hábitat o mis vecinos.'
    );
  }

  if ((pet.consecutiveExpeditions || 0) >= 2) {
    moodAndWorldLines.push(
      'Tengo las patitas cansadas de tantas expediciones seguidas...',
      '¡Qué aventuras viví fuera! Pero ya me toca descansar.'
    );
  }

  // 2. PENMATE SOCIAL INTERACTIONS (Naming actual neighbors!)
  if (penmates.length > 0) {
    const mate = pick(penmates);
    const fScore = getEffectivePairScore(save, pet, mate);
    if (fScore <= -50) {
      socialLines.push(
        `¡No aguanto ni un minuto más con ${mate.nickname}! 💢`,
        `¡Sepárame de ${mate.nickname}, por favor! ¡Vamos a pelear!`,
        `¡Grr! ¡${mate.nickname} me quita la paz todo el día!`
      );
    } else if (fScore <= -20) {
      socialLines.push(
        `Mmm... ${mate.nickname} y yo no encajamos nada bien.`,
        `¡Oye, ${mate.nickname}, respeta mi lado del corral! 💢`,
        `No me fío mucho de ${mate.nickname}...`
      );
    } else if (fScore >= 60) {
      socialLines.push(
        `¡${mate.nickname} es mi mejor amigo en el mundo! 💖`,
        `¡Eh, ${mate.nickname}! ¿Hacemos una carrera alrededor de la valla?`,
        `Con ${mate.nickname} a mi lado siempre estoy de buen humor ♥`,
        `¡${mate.nickname} y yo somos un equipo imparable!`
      );
    } else if (fScore >= 20) {
      socialLines.push(
        `¡Qué bien me cae ${mate.nickname}! Nos llevamos genial ♥`,
        `${mate.nickname} me contó un chiste buenísimo hace un rato.`,
        `Me alegra compartir este recinto con ${mate.nickname}.`
      );
    } else {
      socialLines.push(
        `Hola ${mate.nickname}, ¿te apetece jugar un rato?`,
        `Aún estoy conociendo a ${mate.nickname}, parece majo.`,
        `${mate.nickname} tiene unas costumbres curiosas...`
      );
    }
  } else {
    if (pet.personality === 'timido' || pet.personality === 'tranquilo') {
      socialLines.push('Qué gustito tener todo el corral tranquilito para mí.');
    } else {
      socialLines.push(
        'A veces echo de menos tener un compi compatible por aquí...',
        '¿Vendrá pronto algún amigo nuevo a este corral?'
      );
    }
  }

  // 3. HABITAT & TERRAIN OPINIONS
  if (enclosure) {
    if (pet.compatibilityScore >= 85) {
      habitatLines.push(
        `¡Este recinto ${enclosure.dominantTheme} es un auténtico paraíso! ★`,
        `¡Acertaste al 100% con el terreno! Me encanta vivir aquí ♥`,
        '¡No cambiaría este hogar por nada del mundo!'
      );
    } else if (pet.compatibilityScore < 45) {
      habitatLines.push(
        `¡Uf! Este suelo ${enclosure.dominantTheme} no es para mí, quiero ${pet.preferredTheme}...`,
        `No estoy nada cómodo aquí... extraño un entorno ${pet.preferredTheme}.`,
        '¡Porfa, mejora mi terreno o separa a los vecinos con los que choco!'
      );
    } else if (enclosure.dominantTheme !== pet.preferredTheme) {
      habitatLines.push(
        `No está mal, pero sería mucho más feliz en un bioma ${pet.preferredTheme}.`,
        `¿Podrías ponerme suelo de tipo ${pet.preferredTheme} por aquí?`
      );
    }
    if (enclosure.area < 12) {
      habitatLines.push('Este corral me queda un poco apretado para estirarme...');
    }
  }

  // 4. FOOD LIKES & DISLIKES (Naming exact foods!)
  if (favFood) {
    tasteLines.push(
      `¡Si me traes ${favFood.name} te querré el doble! ★`,
      `Mmm... llevo todo el rato pensando en ${favFood.name} 🤤`,
      `Nada en la granja sabe tan rico como ${favFood.name}.`
    );
  }
  if (hatedFood) {
    tasteLines.push(
      `¡Por lo que más quieras, nunca me des ${hatedFood.name}! ¡Puaj!`,
      `Solo de oler ${hatedFood.name} se me quita el apetito...`
    );
  }

  // 5. EVOLUTION, BOND, BATTLES & CLOTHING
  if (evoPct >= 70 && evoPct < 100) {
    moodAndWorldLines.push(
      '¡Siento una energía increíble creciendo en mí! ¡Casi puedo evolucionar! ✨',
      '¡Un poco más de cariño y aventuras y cambiaré de forma! ★'
    );
  } else if (evoPct >= 100) {
    moodAndWorldLines.push('¡Estoy listo para EVOLUCIONAR! ¡Abre mi ficha! ★');
  }
  if ((pet.battleWins || 0) >= 2) {
    moodAndWorldLines.push(`¡Ya llevo ${pet.battleWins} victorias en el Campo de Batalla! ⚔`);
  }
  if (pet.bond >= 85) {
    moodAndWorldLines.push(
      '¡Eres el mejor cuidador que podría haber soñado! 💖',
      'Confío en ti con los ojos cerrados ♥'
    );
  }
  if (pet.equippedClothingId) {
    const cloth = CLOTHING_MAP.get(pet.equippedClothingId);
    if (cloth) {
      const react = evaluateClothingReaction(pet, pet.equippedClothingId);
      if (react.reaction === 'ama' || react.reaction === 'gusta') {
        moodAndWorldLines.push(`¡Mira qué estilo tengo con mi ${cloth.name}! ✨`);
      } else if (react.reaction === 'odia') {
        urgentLines.push(`¡Quítame este ${cloth.name}, no va nada conmigo!`);
      }
    }
  }

  // 6. WEATHER & REAL-TIME CLOCK & NEARBY BUILDINGS
  if (weather === 'lluvia') {
    if (types.includes('agua') || types.includes('planta')) {
      moodAndWorldLines.push('¡Bieeen, lluvia fresca! ¡Qué maravilla! 🌧️');
    } else if (types.includes('fuego')) {
      moodAndWorldLines.push('¡Brrr, lluvia! ¡A cubierto que se me moja la llama! 🌧️');
    } else {
      moodAndWorldLines.push('¡Plip, plop! Me gusta escuchar caer la lluvia 🌧️');
    }
  } else if (weather === 'viento') {
    moodAndWorldLines.push('¡Qué brisa tan fresca corre hoy por el valle! 🍃', '¡Atrapemos las hojas que trae el viento!');
  } else if (weather === 'arcoiris') {
    moodAndWorldLines.push('¡Mira el cielo, un ARCOÍRIS mágico! ¡Qué suerte! 🌈', '¡Hoy todo brilla el doble bajo el arcoíris! 🌈');
  }

  if (gameHours >= 21 || gameHours < 6) {
    moodAndWorldLines.push('¡Qué cielo tan estrellado esta noche! ✦', 'La granja de noche tiene una magia especial 🌙');
  } else if (gameHours < 11) {
    moodAndWorldLines.push('¡Buenos días, cuidador! ¿Qué haremos hoy? ☀', '¡Qué fresquito el rocío de la mañana!');
  } else if (gameHours >= 18) {
    moodAndWorldLines.push('¡Qué bonito color tiene el atardecer hoy! 🌇');
  }

  if (save.objects.some((o) => o.propId === 'bakery_oven')) {
    moodAndWorldLines.push('¡Mmm, llega un olor riquísimo desde la Panadería! 🍞');
  }
  if (save.objects.some((o) => o.propId === 'mill_building')) {
    moodAndWorldLines.push('¡Me hipnotiza ver girar las aspas del Molino!');
  }
  if (save.objects.some((o) => o.propId === 'hot_spring')) {
    moodAndWorldLines.push('¡Qué ganas de darme un chapuzón en la Fuente Termal! ♨');
  }

  // 7. SPECIES + TYPE + PERSONALITY UNIQUE LINES
  if (SPECIES_LINES[pet.dex]) {
    uniqueLines.push(...SPECIES_LINES[pet.dex]);
  }
  for (const t of types) {
    if (TYPE_LINES[t]) uniqueLines.push(...TYPE_LINES[t]);
  }
  if (PERSONALITY_LINES[pet.personality]) {
    uniqueLines.push(...PERSONALITY_LINES[pet.personality]);
  }

  // Weighted category selection so urgent & social feel responsive while keeping HUGE variety!
  const roll = Math.random();
  let chosenPool: string[] = uniqueLines;

  if (urgentLines.length > 0 && roll < 0.42) {
    chosenPool = urgentLines;
  } else if (socialLines.length > 0 && roll < 0.62) {
    chosenPool = socialLines;
  } else if (habitatLines.length > 0 && roll < 0.74) {
    chosenPool = habitatLines;
  } else if (tasteLines.length > 0 && roll < 0.84) {
    chosenPool = tasteLines;
  } else if (moodAndWorldLines.length > 0 && roll < 0.93) {
    chosenPool = moodAndWorldLines;
  } else {
    chosenPool = uniqueLines;
  }

  if (chosenPool.length === 0) chosenPool = uniqueLines;
  const filtered = lastLine ? chosenPool.filter((l) => l !== lastLine) : chosenPool;
  const finalPool = filtered.length > 0 ? filtered : chosenPool;
  return pick(finalPool) || '¡Hola, cuidador! ♥';
}

// ============================================================================
// PERSONALITY-DRIVEN UNIQUE IDLE BEHAVIORS
// ============================================================================

export function choosePersonalityIdleBehavior(
  pet: FarmPokemon
): { behavior: BehaviorState; durationSec: number; speedMult: number; emote?: string } {
  if (pet.energy < 22 || pet.health === 'fatigado' || pet.health === 'debilitado') {
    return { behavior: 'durmiendo', durationSec: 7 + Math.random() * 5, speedMult: 0, emote: 'zZ' };
  }

  const r = Math.random();
  switch (pet.personality) {
    case 'revoltoso':
    case 'travieso':
    case 'jugueton':
      if (r < 0.48) return { behavior: 'jugando', durationSec: 3 + Math.random() * 3, speedMult: 1.35, emote: '♪' };
      if (r < 0.88) return { behavior: 'explorando', durationSec: 2.5 + Math.random() * 2.5, speedMult: 1.22 };
      return { behavior: 'descansando', durationSec: 2 + Math.random() * 2, speedMult: 0 };

    case 'alegre':
    case 'carinoso':
      if (r < 0.42) return { behavior: 'jugando', durationSec: 3.5 + Math.random() * 3, speedMult: 1.18, emote: '♥' };
      if (r < 0.82) return { behavior: 'explorando', durationSec: 3 + Math.random() * 3, speedMult: 1.1 };
      return { behavior: 'descansando', durationSec: 3 + Math.random() * 2.5, speedMult: 0 };

    case 'tranquilo':
    case 'sonador':
    case 'gloton':
      if (r < 0.42) return { behavior: 'descansando', durationSec: 5.5 + Math.random() * 4.5, speedMult: 0 };
      if (r < 0.64) return { behavior: 'durmiendo', durationSec: 6 + Math.random() * 4, speedMult: 0, emote: 'zZ' };
      return { behavior: 'explorando', durationSec: 4 + Math.random() * 4, speedMult: 0.78 };

    case 'timido':
      if (r < 0.45) return { behavior: 'descansando', durationSec: 4.5 + Math.random() * 4, speedMult: 0 };
      return { behavior: 'explorando', durationSec: 3 + Math.random() * 3, speedMult: 0.88 };

    case 'curioso':
    case 'aventurero':
      if (r < 0.72) return { behavior: 'explorando', durationSec: 2.8 + Math.random() * 2.8, speedMult: 1.2, emote: '!' };
      if (r < 0.88) return { behavior: 'jugando', durationSec: 3 + Math.random() * 2.5, speedMult: 1.15 };
      return { behavior: 'descansando', durationSec: 2.5 + Math.random() * 2, speedMult: 0 };

    case 'protector':
    case 'orgulloso':
      if (r < 0.65) return { behavior: 'explorando', durationSec: 3.5 + Math.random() * 3.5, speedMult: 1.05 };
      if (r < 0.82) return { behavior: 'jugando', durationSec: 3 + Math.random() * 2.5, speedMult: 1.08 };
      return { behavior: 'descansando', durationSec: 3.5 + Math.random() * 3, speedMult: 0 };

    case 'enfadica':
      if (r < 0.55) return { behavior: 'explorando', durationSec: 2.8 + Math.random() * 2.8, speedMult: 1.18 };
      return { behavior: 'descansando', durationSec: 4 + Math.random() * 3, speedMult: 0 };

    default:
      if (r < 0.25) return { behavior: 'descansando', durationSec: 4 + Math.random() * 3, speedMult: 0 };
      if (r < 0.48) return { behavior: 'jugando', durationSec: 3.5 + Math.random() * 3, speedMult: 1.12 };
      return { behavior: 'explorando', durationSec: 3.5 + Math.random() * 3.5, speedMult: 1 };
  }
}
