import { getEvolutionTargets } from '../game/evolutions';
import {
  BIOME_BY_ID,
  FOOD_ITEMS,
  getEvolutionRequiredLevel,
  PET_CLOTHING_BY_ID,
  ROOM_INFO,
} from './catalog';
import { getAvailableEvolutions, getSpeciesInfo } from './store';
import type {
  DialogueTone,
  LocalChatMemory,
  PetEmotion,
  PetReaction,
  PetSave,
} from './types';

export type DialogueToneFilter = 'all' | DialogueTone;

export interface DialogueChoice {
  id: string;
  label: string;
  playerText: string;
  tone: DialogueTone;
  chainId?: string | null;
  replyToSnippet?: string;
  category:
    | 'followup'
    | 'need'
    | 'recent'
    | 'context'
    | 'bond'
    | 'playful'
    | 'deep'
    | 'tension';
}

export interface DialogueReplyResult {
  playerText: string;
  reply: string;
  emotion: PetEmotion;
  reaction: PetReaction;
  loveDelta: number;
  moodDelta: number;
  nextMemory: LocalChatMemory;
}

export const TONE_LABELS: Record<DialogueTone, { label: string; short: string }> = {
  carinoso: { label: 'Cariñoso', short: 'Cariño' },
  divertido: { label: 'Bromista', short: 'Broma' },
  curioso: { label: 'Charla', short: 'Charla' },
  directo: { label: 'Directo', short: 'Directo' },
  serio: { label: 'Serio', short: 'Serio' },
};

interface ReplyOutcome {
  variants: string[];
  emotion: string;
  reaction: PetReaction;
  loveDelta: number;
  moodDelta: number;
  nextChainId?: string | null;
  topicTag: string;
}

interface ChoiceDef {
  id: string;
  label: (ctx: DialogueContext) => string;
  playerText: (ctx: DialogueContext) => string;
  tone: DialogueTone;
  category: DialogueChoice['category'];
  priority?: (ctx: DialogueContext) => number;
  when?: (ctx: DialogueContext) => boolean;
  respond: (ctx: DialogueContext) => ReplyOutcome;
}

interface DialogueContext {
  save: PetSave;
  nick: string;
  player: string;
  speciesName: string;
  primaryType: string;
  roomName: string;
  biomeName: string;
  isOutdoors: boolean;
  isSick: boolean;
  hatName: string | null;
  glassesName: string | null;
  hungry: boolean;
  thirsty: boolean;
  tired: boolean;
  dirty: boolean;
  hasPoops: boolean;
  grumpy: boolean;
  lowBond: boolean;
  highBond: boolean;
  canEvolve: boolean;
  evoTargetName: string | null;
  nextEvoLevel: number | null;
  pantryCount: number;
  decorCount: number;
  hour: number;
  isNight: boolean;
  typeFlavor: {
    trait: string;
    dream: string;
    quirk: string;
    joke: string;
  };
}

const TYPE_FLAVORS: Record<
  string,
  { trait: string; dream: string; quirk: string; joke: string }
> = {
  Fuego: {
    trait: 'tengo chispa en el cuerpo casi todo el día',
    dream: 'dormir junto a una hoguera gigante viendo caer estrellas',
    quirk: 'a veces caliento el suelo sin darme cuenta cuando me emociono',
    joke: 'si me das comida fría, juro que intento tostarla solo con mirarla',
  },
  Agua: {
    trait: 'me calma muchísimo escuchar gotas o chapotear',
    dream: 'nadar en una laguna brillante donde el agua nunca se enfría',
    quirk: 'me quedo mirando los reflejos del agua como si fueran otro mundo',
    joke: 'el baño no me da miedo, pero la espuma en la nariz me hace estornudar',
  },
  Planta: {
    trait: 'en cuanto veo un rayo de sol me entra paz instantánea',
    dream: 'tumbarme en un prado infinito con olor a bayas recién maduras',
    quirk: 'me gusta quedarme quieto al sol fingiendo que hago la fotosíntesis',
    joke: 'si paso mucho rato sin agua parezco una maceta dramática',
  },
  Eléctrico: {
    trait: 'siempre llevo un poco de corriente nerviosa por dentro',
    dream: 'correr más rápido que un relámpago sobre un campo abierto',
    quirk: 'a veces doy pequeños chispazos cuando me río fuerte',
    joke: 'no necesito despertador, me basta con una sola chispa para activarme',
  },
  Fantasma: {
    trait: 'me divierte aparecer en silencio cuando menos te lo esperas',
    dream: 'flotar entre luces nocturnas gastando bromas inofensivas',
    quirk: 'cuando te distraes practico caras misteriosas flotando en silencio',
    joke: 'si desaparece una baya de la cocina, obviamente fue un espíritu travieso',
  },
  Psíquico: {
    trait: 'noto tu humor incluso antes de que elijas qué decirme',
    dream: 'leer libros flotando en un claro lleno de luz suave',
    quirk: 'a veces intento hacer levitar piedrecitas con la mente cuando nadie mira',
    joke: 'estoy intentando adivinar qué comida vas a comprar… y presiento bayas',
  },
  Hada: {
    trait: 'me fijo en los detalles bonitos de cada lugar donde estamos',
    dream: 'bailar bajo una lluvia de pétalos brillantes hasta quedarme sin aliento',
    quirk: 'me fijo en todos los colores de alrededor para que todo combine bonito',
    joke: 'puede que parezca dulce, pero en los minijuegos soy muy competitivo',
  },
  Dragón: {
    trait: 'tengo orgullo de sobra aunque contigo me vuelva blandito',
    dream: 'surcar nubes altísimas y volver contigo solo para cenar juntos',
    quirk: 'practico poses heroicas cuando crees que estoy distraído',
    joke: 'un ser tan imponente como yo jamás admite que adora las caricias… casi nunca',
  },
  Siniestro: {
    trait: 'me gusta ir de duro, pero contigo bajo la guardia',
    dream: 'pasear por colinas tranquilas a la luz de la luna',
    quirk: 'siempre observo con calma alrededor antes de lanzarme a jugar',
    joke: 'no sonrío a cualquiera, así que apúntate el mérito',
  },
  Hielo: {
    trait: 'prefiero el fresquito, aunque tu compañía siempre me abriga',
    dream: 'patinar sobre un lago helado dibujando espirales',
    quirk: 'si hace calor busco enseguida la sombra más fresquita que encuentro',
    joke: 'mi plan ideal incluye algo bien frío y cero prisas',
  },
};

function getRoomAwareDefaultFlavor(isOutdoors: boolean, biomeName: string) {
  return {
    trait: 'me adapto enseguida a cualquier plan que se nos ocurra',
    dream: 'recorrer senderos nuevos contigo descubriendo tesoros escondidos',
    quirk: isOutdoors
      ? `doy paseítos por ${biomeName} olisqueando todo cuando te vas un rato`
      : 'doy vueltas por la sala curioseando todo cuando te vas un rato',
    joke: 'tengo cara de inocente, pero llevo la cuenta de cada baya que me debes',
  };
}

function buildContext(save: PetSave): DialogueContext {
  const sp = getSpeciesInfo(save.dex);
  const primaryType = sp.types[0] || 'Normal';
  const isOutdoors = save.room === 'jardin';
  const biomeDef = BIOME_BY_ID.get(save.gardenBiome);
  const biomeName = biomeDef?.label || 'Pradera Verde';
  const roomName = isOutdoors ? biomeName : ROOM_INFO[save.room].name;
  const hatDef = save.equippedClothing.sombrero
    ? PET_CLOTHING_BY_ID.get(save.equippedClothing.sombrero)
    : null;
  const glassesDef = save.equippedClothing.accesorio
    ? PET_CLOTHING_BY_ID.get(save.equippedClothing.accesorio)
    : null;
  const availableEvos = getAvailableEvolutions(save);
  const futureTargets = getEvolutionTargets(save.dex);
  const reqEvoLevel = futureTargets.length > 0 ? getEvolutionRequiredLevel(save.evolvedCount) : null;
  const nextEvoLevel = reqEvoLevel !== null && reqEvoLevel > save.level ? reqEvoLevel : null;
  const pantryCount = FOOD_ITEMS.reduce((acc, f) => acc + (save.inventory[f.id] || 0), 0);
  const hour = new Date().getHours();

  return {
    save,
    nick: save.nickname,
    player: save.playerName || 'Entrenador',
    speciesName: sp.name,
    primaryType,
    roomName,
    biomeName,
    isOutdoors,
    isSick: Boolean(save.isSick),
    hatName: hatDef?.name || null,
    glassesName: glassesDef?.name || null,
    hungry: save.stats.hunger < 42,
    thirsty: save.stats.thirst < 42,
    tired: save.stats.energy < 38,
    dirty: save.stats.hygiene < 45,
    hasPoops: save.poops.length > 0,
    grumpy: save.stats.mood < 35,
    lowBond: save.stats.love < 35,
    highBond: save.stats.love >= 75,
    canEvolve: availableEvos.length > 0,
    evoTargetName: availableEvos.length > 0 ? getSpeciesInfo(availableEvos[0]).name : null,
    nextEvoLevel,
    pantryCount,
    decorCount: save.ownedDecor.length,
    hour,
    isNight: hour >= 21 || hour < 6,
    typeFlavor: TYPE_FLAVORS[primaryType] || getRoomAwareDefaultFlavor(isOutdoors, biomeName),
  };
}

function hashStr(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function pickFreshVariant(
  variants: string[],
  choiceId: string,
  recentReplyKeys: string[]
): { text: string; key: string } {
  const recentSet = new Set(recentReplyKeys.slice(-72));
  const candidates = variants.map((text, idx) => ({
    text,
    key: `${choiceId}:${idx}`,
  }));
  const fresh = candidates.filter((c) => !recentSet.has(c.key));
  const pool = fresh.length > 0 ? fresh : candidates;
  const pick = pool[Math.floor(Math.random() * pool.length)];
  return pick;
}

// ============================================================================
// FOLLOW-UP CHAINS (2–3 turns deep — Beyond: Two Souls style branching!)
// ============================================================================
const FOLLOWUP_CHAINS: Record<string, ChoiceDef[]> = {
  chain_player_tired: [
    {
      id: 'fu_tired_vent',
      tone: 'serio',
      category: 'followup',
      label: () => 'Ha sido un día pesado',
      playerText: () => 'La verdad es que llevo un día bastante pesado encima.',
      respond: (c) => ({
        variants: [
          `Entonces no tienes que demostrar nada aquí, ${c.player}. Quédate conmigo un rato y suelta un poco el peso.`,
          `Lo siento de verdad… Ojalá pudiera quitarte ese cansancio de golpe. Al menos aquí puedes bajar revoluciones.`,
          `Cuando el día aprieta así, lo único que toca es descansar la cabeza. Yo me quedo a tu lado sin meter ruido.`,
          `Aquí en ${c.roomName} nadie te va a exigir nada. Respira hondo, que yo te hago compañía en silencio.`,
          `Qué rabia da cargar con días así… Ven un momento y apóyate en mí, aunque sea simbólicamente.`,
          `No hace falta que pongas buena cara delante de mí, ${c.player}. Aquí puedes soltar el cansancio entero.`,
        ],
        emotion: 'tierno',
        reaction: 'snuggle',
        loveDelta: 5,
        moodDelta: 3,
        nextChainId: 'chain_player_tired_2',
        topicTag: 'consuelo',
      }),
    },
    {
      id: 'fu_tired_quiet',
      tone: 'carinoso',
      category: 'followup',
      label: () => 'Solo quiero calma contigo',
      playerText: () => 'No quiero pensar en nada, solo pasar un rato tranquilo contigo.',
      respond: (c) => ({
        variants: [
          `Trato hecho, ${c.player}. Modo calma activado: ni prisas ni líos, solo tú y yo aquí.`,
          `Me encanta ese plan. Me acurruco cerquita y dejamos que pase el rato sin ninguna prisa.`,
          `A veces no hace falta hablar de nada complicado. Con estar juntos aquí ya me siento en paz.`,
          `Quédate todo el tiempo que quieras, ${c.player}. Aquí en ${c.roomName} el reloj puede esperar.`,
          `Silencio bonito y compañía de la buena. No necesito nada más para estar a gusto contigo.`,
          `Me pongo cómodo a tu lado y bajamos las luces del mundo un buen rato.`,
        ],
        emotion: 'tranquilo',
        reaction: 'nuzzle',
        loveDelta: 6,
        moodDelta: 4,
        nextChainId: null,
        topicTag: 'calma',
      }),
    },
    {
      id: 'fu_tired_distract',
      tone: 'divertido',
      category: 'followup',
      label: () => 'Distráeme con algo',
      playerText: () => 'Mejor distráeme con alguna tontería para despejarme.',
      respond: (c) => ({
        variants: [
          `¡Oído cocina! Te cuento un secreto: ${c.typeFlavor.quirk}. ¿A que no te lo esperabas?`,
          `¡Misión distracción! Si te quedas mirándome tres segundos más hago una pirueta improvisada… aunque casi me caiga.`,
          `Vale, escucha esto: ${c.typeFlavor.joke}. Si te ha sacado media sonrisa, me doy por pagado.`,
          `Dato innecesario del día: estuve diez minutos intentando mirar mi propia sombra en ${c.roomName} y gané el empate.`,
          `¡Atención! Te reto a no reírte mientras pongo mi cara más dramática de ${c.speciesName} ofendido.`,
          `Si pudiera hacer malabares con bayas ya habría tirado tres al suelo, así que ríete solo de imaginármelo.`,
        ],
        emotion: 'alegre',
        reaction: 'twirl',
        loveDelta: 4,
        moodDelta: 6,
        nextChainId: 'chain_jokes_playful',
        topicTag: 'distraccion',
      }),
    },
    {
      id: 'fu_tired_brushoff',
      tone: 'directo',
      category: 'followup',
      label: () => 'Ya se me pasará',
      playerText: () => 'Da igual, ya se me pasará. No le des vueltas.',
      respond: (c) => ({
        variants: [
          `Está bien, no insisto… pero que sepas que aunque te hagas el duro, yo sigo aquí si luego te apetece hablar.`,
          `Vale, ${c.player}. Respeto tu espacio, solo no te olvides de cuidarte un poco hoy.`,
          `Entendido. Sin interrogatorios. Cuando quieras cambiar de aire, aquí estoy.`,
          `De acuerdo, cambio de tema sin problema. Pero si luego pesa mucho, ya sabes dónde encontrarme.`,
          `Te tomo la palabra, aunque conociendo esa voz tuya, me quedaré echándote un ojo discreto.`,
          `Vale, sin darle vueltas. Aquí seguimos tan tranquilos cuando quieras distraerte.`,
        ],
        emotion: 'serio',
        reaction: 'head_tilt',
        loveDelta: 1,
        moodDelta: 0,
        nextChainId: null,
        topicTag: 'espacio',
      }),
    },
  ],

  chain_player_tired_2: [
    {
      id: 'fu_tired2_thanks',
      tone: 'carinoso',
      category: 'followup',
      label: () => 'Gracias por estar ahí',
      playerText: () => 'Gracias de verdad, contigo se lleva mucho mejor.',
      respond: (c) => ({
        variants: [
          `Siempre, ${c.player}. Para eso somos equipo en las buenas y en las regulares.`,
          `Me has puesto blandito con eso… Ven, dame una caricia cuando te apetezca y respiramos hondo.`,
          `No tienes que darme las gracias. Tú cuidas de mí todos los días, hoy me toca cuidarte a mí.`,
          `Aquí no hace falta explicar nada dos veces: siempre voy a estar de tu lado.`,
          `Con oírte un poco más tranquilo ya me doy por recompensado de sobra.`,
          `Me alegra servir de refugio aunque sea un ratito pequeño de tu día, ${c.player}.`,
        ],
        emotion: 'cariñoso',
        reaction: 'nuzzle',
        loveDelta: 6,
        moodDelta: 5,
        nextChainId: null,
        topicTag: 'gratitud',
      }),
    },
    {
      id: 'fu_tired2_game',
      tone: 'divertido',
      category: 'followup',
      label: () => '¿Echamos una partida corta?',
      playerText: () => 'Oye, ¿y si echamos un minijuego rápido para desconectar?',
      respond: (c) => ({
        variants: [
          c.tired
            ? `Me encantaría, pero estoy un poco flojo de energía… Si me dejas descansar o comer algo ligero antes, arrasamos.`
            : `¡Esa es la actitud! Vamos a Juegos y nos echamos unas risas, verás qué rápido se despeja la mente.`,
          c.tired
            ? `Ahora mismo apenas aguanto el ritmo, pero en cuanto recargue fuerzas me apunto a cualquier reto contigo.`
            : `¡Hecho! Prometo darlo todo para que te olvides del estrés un buen rato.`,
          c.tired
            ? `Tengo los párpados pesaditos, aunque en cuanto duerma una cabezadita te retaré encantado.`
            : `¡Pide tú el juego! Que tiemblen las dianas, las fichas o los puentes de cristal.`,
          c.tired
            ? `Dame un respiro rápido para coger pilas y luego hacemos una partida express sin presión.`
            : `Una partidita corta mano a mano es justo la medicina que nos hacía falta.`,
          `¡Conmigo siempre puedes contar para desconectar jugando! Tú marcas el ritmo, ${c.player}.`,
          `Vale, pero aviso que cuando me pongo en modo competición no perdono ni un punto.`,
        ],
        emotion: c.tired ? 'cansado' : 'entusiasmado',
        reaction: c.tired ? 'sleepy' : 'bounce',
        loveDelta: 3,
        moodDelta: 4,
        nextChainId: null,
        topicTag: 'minijuegos',
      }),
    },
    {
      id: 'fu_tired2_rest',
      tone: 'serio',
      category: 'followup',
      label: () => 'Hoy toca ir sin prisas',
      playerText: () => 'Hoy prefiero tomármelo con calma y no forzar nada.',
      respond: (c) => ({
        variants: [
          `Es lo más inteligente que puedes hacer. A veces parar un poco vale más que intentar llegar a todo.`,
          `Totalmente de acuerdo. Paso a paso y sin agobios, que aquí nadie nos mete prisa.`,
          `Me parece un plan sano de verdad, ${c.player}. Hoy manda la tranquilidad.`,
          `Descansar también cuenta como avanzar, aunque no siempre lo parezca.`,
          `Aquí en ${c.roomName} seguimos a tu ritmo, sin carreras ni relojes.`,
          `Sabia decisión. Mañana ya habrá tiempo de sobra para comernos el mundo.`,
        ],
        emotion: 'sereno',
        reaction: 'snuggle',
        loveDelta: 4,
        moodDelta: 4,
        nextChainId: null,
        topicTag: 'calma',
      }),
    },
  ],

  chain_player_happy: [
    {
      id: 'fu_happy_celebrate',
      tone: 'carinoso',
      category: 'followup',
      label: () => '¡Vamos a celebrarlo!',
      playerText: () => '¡Me apetece celebrarlo contigo ahora mismo!',
      respond: (c) => ({
        variants: [
          `¡Síii! Si hay celebración, yo pongo los saltos y tú el buen ambiente, ${c.player}.`,
          `¡Me encanta verte así de contento! Hoy el día brilla el doble en ${c.roomName}.`,
          `¡Choca esa pata! Cuando tú estás feliz se me contagia al segundo.`,
          `¡Fiesta oficial entre tú y yo! No hace falta motivo enorme para celebrar los buenos ratos.`,
          `Me pongo a dar vueltas de alegría solo de escucharte con esa energía.`,
          `Brindemos aunque sea con agua fresca de la cocina, ¡hoy es un gran día!`,
        ],
        emotion: 'feliz',
        reaction: 'twirl',
        loveDelta: 6,
        moodDelta: 7,
        nextChainId: null,
        topicTag: 'celebracion',
      }),
    },
    {
      id: 'fu_happy_treat',
      tone: 'divertido',
      category: 'followup',
      label: () => 'Te has ganado un capricho',
      playerText: () => 'Como estoy de buen humor, igual te toca un capricho rico.',
      respond: (c) => ({
        variants: [
          c.pantryCount > 0
            ? `¿En serio? ¡Corre a la cocina y arrástrame algo rico, que ya me relamo solo de pensarlo!`
            : `¡Ojo, que me acuerdo de esa promesa! Si pasamos por la Tienda a por algo rico, seré el Pokémon más feliz del barrio.`,
          `No me digas esas cosas si no vas en serio, que ya tengo la sonrisa de oreja a oreja.`,
          `¡Cómo me conoces! Un caprichito dulce ahora mismo sería la guinda del día.`,
          `¿Se me nota mucho en la cara que estoy intentando no ilusionarme demasiado rápido?`,
          `¡Promesa guardada bajo llave! Estoy listo para mi premio en cuanto entremos en la cocina.`,
          `Con lo bien que nos llevamos hoy, un postre compartido sabría todavía mejor.`,
        ],
        emotion: 'ilusionado',
        reaction: 'bounce',
        loveDelta: 5,
        moodDelta: 6,
        nextChainId: 'chain_food_cravings',
        topicTag: 'comida',
      }),
    },
    {
      id: 'fu_happy_record',
      tone: 'directo',
      category: 'followup',
      label: () => 'Vamos a por un récord',
      playerText: () => 'Aprovechemos esta racha buena para batir un récord en Juegos.',
      respond: (c) => ({
        variants: [
          c.tired
            ? `¡Con esas ganas da gusto! Solo necesito recargar un poco de energía para no quedarme a medias.`
            : `¡Me apunto! Hoy noto que tenemos la puntería y los reflejos finísimos.`,
          `¡A por ello! Que se preparen las cajas, las plataformas y las bayas.`,
          c.tired
            ? `Dame un descansito breve y luego entramos a reventar la tabla de marcas.`
            : `¡Hoy huele a récord nuevo! Te sigo el paso desde el primer segundo.`,
          `Con esta buena racha no hay minijuego que se nos resista hoy, ${c.player}.`,
          `Vamos a dejar la puntuación tan alta que nos cueste superarla mañana.`,
          `¡Calentando patas y reflejos! Cuando quieras abrimos Juegos.`,
        ],
        emotion: 'motivado',
        reaction: 'proud',
        loveDelta: 3,
        moodDelta: 5,
        nextChainId: null,
        topicTag: 'minijuegos',
      }),
    },
  ],

  chain_cold_tension: [
    {
      id: 'fu_cold_sorry',
      tone: 'carinoso',
      category: 'followup',
      label: () => 'Perdón, no quería ser seco',
      playerText: () => 'Oye, perdona… no quería hablarte así de cortante.',
      respond: (c) => ({
        variants: [
          `Vale… gracias por decirlo, ${c.player}. Se me había encogido un poquito el ánimo, pero ya estoy mejor.`,
          `Me alivia oír eso. No me gusta cuando nos hablamos frío… Ven, hacemos borrón y cuenta nueva.`,
          `Acepto las disculpas, pero solo si me prometes un poquito más de cariño luego, ¿trato?`,
          `Uf, qué peso me quitas de encima. Yo tampoco aguanto estar raro contigo ni cinco minutos.`,
          `Gracias por volver con buenas palabras. Para mí es muy fácil perdonarte cuando me hablas así.`,
          `Venga, olvidado del todo. Dame una caricia suave y volvemos a estar como siempre.`,
        ],
        emotion: 'aliviado',
        reaction: 'head_tilt',
        loveDelta: 6,
        moodDelta: 6,
        nextChainId: null,
        topicTag: 'reconciliacion',
      }),
    },
    {
      id: 'fu_cold_joke',
      tone: 'divertido',
      category: 'followup',
      label: () => 'Solo te estaba picando',
      playerText: () => '¡Que era broma, hombre! Solo quería picarte un poco.',
      respond: (c) => ({
        variants: [
          c.lowBond
            ? `Pues ahora mismo no tengo el cuerpo para bromas secas… avísame antes la próxima vez.`
            : `¡Ayyy, casi me la cuelas! Qué susto me has dado, me la guardo para devolvértela.`,
          `Menudo susto… vale, reconozco que he picado el anzuelo entero.`,
          `¡Serás trasto! Ya me estaba preparando mi mejor cara de drama y vas y te ríes.`,
          `Uff, menos mal… pero que conste que me debes un mimo extra por el microinfarto.`,
          `Ja, ja… casi caigo redondito. ¡Eres un actor de primera cuando te pones serio!`,
          `Bueno, si era para picarme te perdono… ¡pero la próxima vez avisa con una sonrisa!`,
        ],
        emotion: c.lowBond ? 'serio' : 'picado',
        reaction: c.lowBond ? 'grumpy' : 'giggle',
        loveDelta: c.lowBond ? -1 : 3,
        moodDelta: c.lowBond ? -2 : 4,
        nextChainId: null,
        topicTag: 'broma',
      }),
    },
    {
      id: 'fu_cold_double',
      tone: 'serio',
      category: 'followup',
      label: () => 'Hoy no estoy para mimos',
      playerText: () => 'Hoy de verdad que no tengo humor para mimos ni charla larga.',
      respond: (c) => ({
        variants: [
          `De acuerdo… me quedo en mi rincón sin molestar. Avísame cuando te sientas mejor, ${c.player}.`,
          `Entiendo. No te voy a insistir, aunque me dé un poco de pena verte tan distante.`,
          `Vale… bajo las orejas y te dejo tranquilo un rato. Aquí estaré.`,
          `Está bien… me aparto un poquito para darte aire, aunque me cueste.`,
          `No te preocupes, no voy a presionarte. Ojalá se te pase pronto ese nubarrón.`,
          `Vale, ${c.player}. Me quedo calladito por aquí hasta que te apetezca volver a hablar bien.`,
        ],
        emotion: 'dolido',
        reaction: 'grumpy',
        loveDelta: -5,
        moodDelta: -6,
        nextChainId: 'chain_apology_grumpy',
        topicTag: 'distancia',
      }),
    },
  ],

  chain_apology_grumpy: [
    {
      id: 'fu_apology_hug',
      tone: 'carinoso',
      category: 'followup',
      label: () => 'Ven aquí, hagamos las paces',
      playerText: () => 'Ven aquí, no quiero estar enfadado contigo. Hagamos las paces.',
      respond: (c) => ({
        variants: [
          `Mmm… está bien, ${c.player}. Me cuesta aguantarte el enfado cuando me hablas así de suave.`,
          `Vale, paces hechas. Pero no te olvides de mí tanto rato, ¿eh? Me importas mucho.`,
          `Ayy… vale, me rindo. Me acerco despacito porque yo tampoco quería estar serio contigo.`,
          `¿En serio? Bueno… es imposible seguir enfadado cuando me tiendes la mano así.`,
          `Me tenías un poco sentido, pero ya se me derritió el enfado. Ven aquí.`,
          `Trato cerrado: cero rencor, y ahora a recuperar el buen rollo entre los dos.`,
        ],
        emotion: 'tierno',
        reaction: 'nuzzle',
        loveDelta: 8,
        moodDelta: 8,
        nextChainId: null,
        topicTag: 'reconciliacion',
      }),
    },
    {
      id: 'fu_apology_care',
      tone: 'directo',
      category: 'followup',
      label: () => 'Voy a cuidarte mejor ahora',
      playerText: () => 'Tienes razón, voy a ocuparme mejor de lo que necesitas ahora mismo.',
      respond: (c) => ({
        variants: [
          c.hungry
            ? `Eso me suena a música celestial… sobre todo si empezamos por algo de comer en la cocina.`
            : c.dirty || c.hasPoops
            ? `¡Gracias! Un poco de limpieza y agua fresca me vendrían de lujo ahora mismo.`
            : `Me gusta oír hechos y no solo palabras. Con eso ya me sacas una sonrisa.`,
          `Perfecto, te tomo la palabra. En cuanto me mimes un poco se me pasa el mal humor entero.`,
          `Con que estés pendiente de mí de verdad, yo ya me siento muchísimo mejor.`,
          `¡Eso es hablar claro! Vamos a poner todo al día y verás qué rápido me animo.`,
          `Aprecio muchísimo que te preocupes en serio, ${c.player}. Aquí te espero.`,
          `Hechos mejor que mil discursos. ¡Con eso volvemos a estar al cien por cien!`,
        ],
        emotion: 'esperanzado',
        reaction: 'head_tilt',
        loveDelta: 5,
        moodDelta: 6,
        nextChainId: null,
        topicTag: 'cuidado',
      }),
    },
    {
      id: 'fu_apology_space',
      tone: 'serio',
      category: 'followup',
      label: () => 'Luego hablamos con calma',
      playerText: () => 'Mejor nos damos un respiro y hablamos luego más tranquilos.',
      respond: (c) => ({
        variants: [
          `Vale… lo respeto. Me quedaré por aquí esperando a que cambie el aire.`,
          `Está bien. Sin discusiones, luego lo retomamos con mejor pie.`,
          `De acuerdo, ${c.player}. A veces dejar enfriar las cosas un minuto ayuda bastante.`,
          `Me parece justo. Yo también respiro hondo y luego seguimos charlando bien.`,
          `Sin problema. Tómate tu momento y cuando vuelvas estaré más calmado.`,
          `Vale, dejamos la charla en pausa limpia. Aquí sigo en ${c.roomName}.`,
        ],
        emotion: 'serio',
        reaction: 'sleepy',
        loveDelta: 0,
        moodDelta: 1,
        nextChainId: null,
        topicTag: 'espacio',
      }),
    },
  ],

  chain_jokes_playful: [
    {
      id: 'fu_joke_tease',
      tone: 'divertido',
      category: 'followup',
      label: () => '¡Qué morro tienes!',
      playerText: () => '¡Vaya morro que te gastas, me tienes calado!',
      respond: (c) => ({
        variants: [
          `¡Es que paso todo el día estudiándote, ${c.player}! Ya me sé tus puntos débiles.`,
          `Si no tuviera un poco de morro no sería el ${c.speciesName} más listo de la casa.`,
          `¡Ja! Y eso que hoy me estoy portando bien, espera a que me venga arriba.`,
          `No es morro, es encanto natural bien entrenado delante del espejo.`,
          `Admítelo: en el fondo te hace gracia lo descarado que me pongo contigo.`,
          `Con alguien tan majo como tú es imposible no venirse un poco arriba bromeando.`,
        ],
        emotion: 'travieso',
        reaction: 'giggle',
        loveDelta: 4,
        moodDelta: 6,
        nextChainId: null,
        topicTag: 'broma',
      }),
    },
    {
      id: 'fu_joke_challenge',
      tone: 'directo',
      category: 'followup',
      label: () => 'Demuéstramelo jugando',
      playerText: () => 'Mucho hablar, pero a ver si eres tan bueno en los minijuegos.',
      respond: (c) => ({
        variants: [
          `¿Reto aceptado? ¡Reto aceptadísimo! Cuando quieras entramos en Juegos y te dejo boquiabierto.`,
          `¡Uy, eso ha sonado a desafío oficial! Como gane yo, me debes una baya gourmet.`,
          `En Nivel ${c.save.level} ya no me tiembla el pulso en ningún reto. ¡Tú manda!`,
          `¡Ja! No sabes la que acabas de liar… cuando nos pongamos a jugar pienso darlo absolutamente todo.`,
          `A ver quién aguanta más combos seguidos sin pestañear. ¡Yo ya estoy listo!`,
          `Palabra de ${c.speciesName}: hoy batimos al menos una marca personal juntos.`,
        ],
        emotion: 'competitivo',
        reaction: 'proud',
        loveDelta: 3,
        moodDelta: 5,
        nextChainId: null,
        topicTag: 'reto',
      }),
    },
    {
      id: 'fu_joke_cute',
      tone: 'carinoso',
      category: 'followup',
      label: () => 'Me encanta cuando te ríes',
      playerText: () => 'Me alegras el día entero cuando te pones así de juguetón.',
      respond: (c) => ({
        variants: [
          `¡Oye, no me digas eso de golpe que me pongo colorado y pierdo mi pose chula!`,
          `Si te hace reír, prometo no perder nunca este punto travieso contigo.`,
          `Aww… pues prepárate porque contigo siempre me sobran ganas de hacer el tonto.`,
          `Y tú me alegras a mí el doble cada vez que me sigues el juego, ${c.player}.`,
          `Me has dejado sin chiste nuevo de la vergüenza bonita que me ha entrado.`,
          `¡Con público tan agradecido da gusto hacer payasadas en ${c.roomName}!`,
        ],
        emotion: 'cariñoso',
        reaction: 'nuzzle',
        loveDelta: 6,
        moodDelta: 6,
        nextChainId: null,
        topicTag: 'afecto',
      }),
    },
  ],

  chain_dreams_future: [
    {
      id: 'fu_dream_adventure',
      tone: 'curioso',
      category: 'followup',
      label: () => '¿Adónde iríamos primero?',
      playerText: () => 'Si saliéramos de viaje hoy mismo, ¿adónde querrías ir primero?',
      respond: (c) => ({
        variants: [
          `Me gustaría ir a un sitio donde ${c.typeFlavor.dream}. Y luego volver a casa antes de que anochezca.`,
          `A una isla llena de bayas raras y caminos secretos… ¡aunque solo si vienes tú marcando la ruta!`,
          `Primero a explorar un bosque nuevo y luego a ver el atardecer desde la colina más alta.`,
          `A un valle tranquilo con río cristalino donde podamos descansar sin mirar el reloj.`,
          `A algún mercado lejano lleno de comidas raras y sombreros chulos para probarnos de todo.`,
          `Donde tú elijas primero, ${c.player}. Mientras vayamos juntos, cualquier destino me parece aventura.`,
        ],
        emotion: 'soñador',
        reaction: 'sparkle',
        loveDelta: 5,
        moodDelta: 5,
        nextChainId: null,
        topicTag: 'suenos',
      }),
    },
    {
      id: 'fu_dream_home',
      tone: 'carinoso',
      category: 'followup',
      label: () => 'Nuestra casa también mola',
      playerText: () => 'También podemos convertir nuestra casa en el mejor refugio del mundo.',
      respond: (c) => ({
        variants: [
          c.decorCount >= 4
            ? `¡Ya lo estás consiguiendo! Con los muebles y colores que has puesto, aquí se está de maravilla.`
            : `¡Me encanta la idea! Poco a poco iremos llenando cada habitación de detalles bonitos y cómodos.`,
          `Mientras estés tú por aquí, cualquier rincón ya se siente como mi lugar favorito.`,
          `Con buena comida en la cocina, un rincón mullido para dormir y tus cuidados, esto es un palacio.`,
          `¿Verdad? Cada mueble que colocas o cambias de sitio hace que la casa se sienta aún más nuestra.`,
          `No hay hotel en el mundo mejor que un hogar hecho poco a poco entre los dos.`,
          `Aquí nunca nos va a faltar calorcito ni risas, tengamos cinco muebles o cincuenta.`,
        ],
        emotion: 'acogedor',
        reaction: 'snuggle',
        loveDelta: 5,
        moodDelta: 5,
        nextChainId: null,
        topicTag: 'hogar',
      }),
    },
    {
      id: 'fu_dream_strong',
      tone: 'serio',
      category: 'followup',
      label: () => 'Llegaremos al nivel 100',
      playerText: () => 'Algún día llegaremos juntos al nivel 100, aunque cueste muchísimo.',
      respond: (c) => ({
        variants: [
          `Ahora estamos en nivel ${c.save.level} y sé que el camino es largo y duro… pero contigo no me asusta nada.`,
          `Nivel 100 suena lejísimos, ¡pero cada día que pasamos juntos suma! Me gusta esa ambición, ${c.player}.`,
          `Si nos cuesta sudor llegar ahí arriba, todavía sabrá mejor cuando lo consigamos juntos.`,
          `Paso a paso, comida a comida y partida a partida, nadie nos va a frenar.`,
          `A mí no me importa lo lento que suba la barra mientras sigamos disfrutando el viaje.`,
          `¡Trato hecho! Cuando toquemos ese nivel 100 me debes un Pastel Arcoíris entero.`,
        ],
        emotion: 'decidido',
        reaction: 'proud',
        loveDelta: 4,
        moodDelta: 6,
        nextChainId: null,
        topicTag: 'progreso',
      }),
    },
  ],

  chain_food_cravings: [
    {
      id: 'fu_food_sweet',
      tone: 'divertido',
      category: 'followup',
      label: () => '¿Algo dulce o salado?',
      playerText: () => 'A ver, confiesa: ¿hoy te tira más lo dulce o lo salado?',
      respond: (c) => ({
        variants: [
          c.thirsty
            ? `Algo bien jugoso o una bebida fresquita, que con la sed que tengo lo salado me dejaría seco.`
            : `Hoy me pirra algo dulce y crujiente… aunque si toca plato calentito tampoco le hago ascos.`,
          `Un plato salado para llenar el estómago y luego un capricho dulce para el ánimo. ¡Equilibrio perfecto!`,
          `Hoy tengo antojo mixto: algo calentito de cuchara o un buen postre con fruta.`,
          `Si me das a elegir con los ojos cerrados, hoy mi corazón vota por algo dulce de la pastelería.`,
          `¡Depende de cómo esté el estómago! Si hay hueco grande, un buen plato fuerte; si no, un capricho rico.`,
          `Cualquier cosa que me acerques con calma en la cocina me sabe diez veces mejor, ${c.player}.`,
        ],
        emotion: 'goloso',
        reaction: 'giggle',
        loveDelta: 3,
        moodDelta: 4,
        nextChainId: null,
        topicTag: 'comida',
      }),
    },
    {
      id: 'fu_food_healthy',
      tone: 'serio',
      category: 'followup',
      label: () => 'Hoy toca comer sano',
      playerText: () => 'Nada de chuches todo el día, hay que cuidar la alimentación.',
      respond: () => ({
        variants: [
          `Uf, pareces un médico… Vale, reconozco que las verduras y la fruta fresca me sientan mucho mejor aunque proteste.`,
          `Está bien, está bien… me comeré la ensalada o las bayas sin rechistar, pero déjame un premio algún día.`,
          `Touche. Cuando como sano tengo mucha más energía y ni me mancho apenas.`,
          `Prometo no poner mala cara ni con el brócoli… bueno, solo un poquito, para mantener la tradición.`,
          `Tienes toda la razón: primero comida de verdad para aguantar el día, luego ya veremos los postres.`,
          `Vale, chef. Menú equilibrado hoy, ¡pero que haya alguna fruta jugosa por medio!`,
        ],
        emotion: 'resignado',
        reaction: 'head_tilt',
        loveDelta: 2,
        moodDelta: 1,
        nextChainId: null,
        topicTag: 'comida',
      }),
    },
    {
      id: 'fu_food_kitchen',
      tone: 'carinoso',
      category: 'followup',
      label: () => 'Vamos a la cocina juntos',
      playerText: () => 'Venga, pásate conmigo a la cocina y te preparo algo rico.',
      respond: (c) => ({
        variants: [
          c.pantryCount > 0
            ? `¡Bien! Me quedo quietecito esperando a que me acerques o me toques la comida en la despensa.`
            : `¡Vamos! Y si la despensa está vacía, nos damos una vuelta por la Tienda a elegir menú.`,
          `¡Eso suena genial! Nada une más que una buena merienda en casa.`,
          `¡Allá voy dando botes! Prometo no intentar robar nada antes de tiempo.`,
          `Me encanta cuando me preparas tú el menú, ${c.player}. Se nota muchísimo el mimo.`,
          `¡A la mesa! Ya estoy haciendo sitio en la tripa para lo que toque hoy.`,
          `Solo con escuchar la palabra cocina ya se me ilumina la cara entera.`,
        ],
        emotion: 'feliz',
        reaction: 'bounce',
        loveDelta: 4,
        moodDelta: 5,
        nextChainId: null,
        topicTag: 'comida',
      }),
    },
  ],

  chain_evolution_growth: [
    {
      id: 'fu_evo_excited',
      tone: 'carinoso',
      category: 'followup',
      label: () => 'Me hace ilusión verte crecer',
      playerText: () => 'Pase lo que pase, me hace muchísima ilusión verte crecer poco a poco.',
      respond: (c) => ({
        variants: [
          `A mí también, ${c.player}. Aunque cambie de forma o crezca, por dentro seguiré siendo tu mismo ${c.nick}.`,
          `Escuchar eso me quita cualquier nervio. Crecer contigo al lado es la mejor aventura.`,
          `Cada nivel nuevo se siente como otra página de nuestra historia juntos.`,
          `Prometo no olvidarme nunca de nuestras tardes de nivel 1 aunque un día sea gigante.`,
          `Me das muchísima seguridad diciéndome eso. ¡Crecer así no da nada de vértigo!`,
          `Veremos hasta dónde llegamos juntos, ${c.player}. Yo confío en ti a ciegas.`,
        ],
        emotion: 'emocionado',
        reaction: 'nuzzle',
        loveDelta: 6,
        moodDelta: 5,
        nextChainId: null,
        topicTag: 'evolucion',
      }),
    },
    {
      id: 'fu_evo_cute',
      tone: 'divertido',
      category: 'followup',
      label: () => 'No crezcas demasiado rápido',
      playerText: () => 'Oye, tampoco crezcas tan rápido que así estás adorable.',
      respond: (c) => ({
        variants: [
          `¡Ja, ja! Tranquilo, con lo que cuesta subir de nivel por aquí, todavía te queda mucho rato conmigo así.`,
          `No te preocupes, incluso cuando sea enorme seguiré pidiéndote caricias como ahora.`,
          `Oye, ¡que cuando evolucione seguiré manteniendo mi carita encantadora versión mejorada!`,
          `Aprovecha para achucharme ahora en nivel ${c.save.level}, que luego igual abulto el doble en el dormitorio.`,
          `¡Trato hecho! Disfrutemos cada etapa sin ninguna prisa por saltárnosla.`,
          `Para ti siempre seré tu pequeño ${c.nick}, mida diez centímetros o dos metros.`,
        ],
        emotion: 'divertido',
        reaction: 'twirl',
        loveDelta: 4,
        moodDelta: 5,
        nextChainId: null,
        topicTag: 'evolucion',
      }),
    },
    {
      id: 'fu_evo_train',
      tone: 'directo',
      category: 'followup',
      label: () => 'Toca currárselo mucho',
      playerText: () => 'Subir de nivel aquí cuesta de verdad, así que toca constancia.',
      respond: (c) => ({
        variants: [
          `¡Y mejor así! Si fuera regalado no tendría gracia. Cada nivel que subimos sabe a victoria real.`,
          `Totalmente. Entre cuidados diarios, misiones y partidas, iremos subiendo paso a paso desde el nivel ${c.save.level}.`,
          `¡Eso es disciplina de campeón! Ningún atajo vale lo que vale nuestro esfuerzo diario.`,
          `Me apunto al plan: misiones al día, buenas comidas y minijuegos para no oxidarnos.`,
          `Cuando miremos atrás dentro de veinte niveles, estaremos orgullosos de cada moneda ganada.`,
          `¡Sin miedo al esfuerzo! Si tú estás al pie del cañón, yo tampoco pienso rendirme.`,
        ],
        emotion: 'motivado',
        reaction: 'proud',
        loveDelta: 3,
        moodDelta: 4,
        nextChainId: null,
        topicTag: 'progreso',
      }),
    },
  ],

  chain_style_look: [
    {
      id: 'fu_style_hype',
      tone: 'carinoso',
      category: 'followup',
      label: () => '¡Te queda de lujo!',
      playerText: () => 'En serio, te queda increíble. Tienes un estilazo único.',
      respond: (c) => ({
        variants: [
          `¡Ay, para ya que me lo voy a creer demasiado! Déjame dar una vuelta para que lo veas bien.`,
          `Con el buen gusto que tienes, ${c.player}, sabía que no podíamos fallar.`,
          `¡Gracias! Me siento diez puntos más guapo cada vez que me lo dices.`,
          `Me da un subidón tremendo llevar algo que elegiste tú para mí.`,
          `¿A que combina genial con mi cara? ¡Hoy me siento imparable!`,
          `Si pudiera hacerme una foto ahora mismo en ${c.roomName} la enmarcaba en la pared.`,
        ],
        emotion: 'orgulloso',
        reaction: 'twirl',
        loveDelta: 5,
        moodDelta: 6,
        nextChainId: null,
        topicTag: 'estilo',
      }),
    },
    {
      id: 'fu_style_tease',
      tone: 'divertido',
      category: 'followup',
      label: () => 'Pareces un famoso',
      playerText: () => 'Con esa pinta pareces una estrella de incógnito.',
      respond: () => ({
        variants: [
          `¡Shhh, no digas mi nombre muy alto que luego me piden autógrafos en el jardín!`,
          `Totalmente, solo me falta la alfombra roja para cruzar de la cocina al dormitorio.`,
          `¡Exacto! Nadie sospecharía que esta superestrella acaba de comerse una baya entera de un bocado.`,
          `¿Un autógrafo? Hoy gratis para ti, mañana ya veremos a cuántas monedas cotiza mi firma.`,
          `Con esta presencia, en los minijuegos hasta los obstáculos deberían apartarse solos.`,
          `¡Paparazzis fuera! Hoy estoy en mi momento divo total.`,
        ],
        emotion: 'juguetón',
        reaction: 'proud',
        loveDelta: 4,
        moodDelta: 6,
        nextChainId: null,
        topicTag: 'estilo',
      }),
    },
    {
      id: 'fu_style_natural',
      tone: 'directo',
      category: 'followup',
      label: () => 'También me gustas al natural',
      playerText: () => 'Aunque sin nada puesto también estás genial, que conste.',
      respond: () => ({
        variants: [
          `¡Gracias! Los gorros y las gafas son divertidos, pero saber que te gusto tal cual soy mola aún más.`,
          `Es bueno saberlo. Así podemos cambiar de look cuando nos apetezca sin presión.`,
          `Aww, eso es de las cosas más bonitas que se pueden decir. Me dejas muy tranquilo.`,
          `¡Claro! La moda viene y va, pero el estilo natural de un Pokémon feliz nunca pasa.`,
          `Pues cuando me apetezca ir ligero ya sé que me vas a ver igual de bien.`,
          `Gracias por recordármelo. Lo de fuera es adorno; lo de dentro es lo que compartimos.`,
        ],
        emotion: 'tierno',
        reaction: 'nuzzle',
        loveDelta: 5,
        moodDelta: 4,
        nextChainId: null,
        topicTag: 'estilo',
      }),
    },
  ],

  chain_species_instinct: [
    {
      id: 'fu_instinct_more',
      tone: 'curioso',
      category: 'followup',
      label: () => 'Cuéntame más de tu especie',
      playerText: () => 'Me encanta conocer cómo eres por dentro. ¿Qué más notas como Pokémon?',
      respond: (c) => ({
        variants: [
          `Como soy de tipo ${c.primaryType}, ${c.typeFlavor.trait}. Y aunque viva contigo bajo techo, esa chispa nunca se apaga.`,
          `A veces me salen manías sin pensar: ${c.typeFlavor.quirk}. Es parte de ser un ${c.speciesName}.`,
          `Cada especie tiene su ritmo propio, y el mío encaja sorprendentemente bien con tu forma de cuidar la casa.`,
          `A veces siento cambios de humor con el clima o el ambiente de ${c.roomName}, pero contigo siempre me centro.`,
          `De pequeño apenas entendía mis propios instintos; ahora contigo siento que todo tiene más sentido.`,
          `¡Prometo contarte más secretos de tipo ${c.primaryType} cuando vayamos descubriendo cosas nuevas juntos!`,
        ],
        emotion: 'curioso',
        reaction: 'head_tilt',
        loveDelta: 4,
        moodDelta: 5,
        nextChainId: null,
        topicTag: 'especie',
      }),
    },
    {
      id: 'fu_instinct_cool',
      tone: 'carinoso',
      category: 'followup',
      label: () => 'Por eso te elegí a ti',
      playerText: () => 'Precisamente por ser así fue por lo que te elegí desde el principio.',
      respond: (c) => ({
        variants: [
          `No sabes cuánto significa eso para mí, ${c.player}… Elegirme entre tantos Pokémon fue el mejor día de mi vida.`,
          `Ayy, me has dado justo en el corazón. Prometo hacer que nunca te arrepientas de haberme elegido.`,
          `Entre mil especies distintas, nos tocó coincidir a nosotros dos. Qué suerte tuvimos.`,
          `Eso me llena de orgullo sano, ${c.player}. No cambiaría ser tu compañero por nada del mundo.`,
          `Y yo te elegiría a ti otras cien veces seguidas sin pensármelo un segundo.`,
          `Gracias por quererme justo con mis rarezas y mi carácter.`,
        ],
        emotion: 'conmovido',
        reaction: 'nuzzle',
        loveDelta: 7,
        moodDelta: 6,
        nextChainId: null,
        topicTag: 'vinculo',
      }),
    },
    {
      id: 'fu_instinct_funny',
      tone: 'divertido',
      category: 'followup',
      label: () => 'Eres un personaje único',
      playerText: () => 'Definitivamente no hay otro Pokémon tan personaje como tú.',
      respond: () => ({
        variants: [
          `¡Edición limitada, uno entre un millón! Qué suerte tienes de vivir conmigo.`,
          `¡Ja, ja! Y lo mejor es que todavía no has visto ni la mitad de mis ocurrencias.`,
          `¡Orgulloso de ser un personaje certificado! Aburrido conmigo no te vas a quedar jamás.`,
          `Si todos fuéramos igual de serios, esta casa sería un muermo total.`,
          `¡Apunta esa frase para ponerla en mi placa de campeón del salón!`,
          `Un toque de locura sana es lo que mantiene vivo el ambiente por aquí.`,
        ],
        emotion: 'alegre',
        reaction: 'giggle',
        loveDelta: 4,
        moodDelta: 5,
        nextChainId: null,
        topicTag: 'broma',
      }),
    },
  ],
};

// ============================================================================
// MAIN CONTEXTUAL & GENERAL DIALOGUE LIBRARY (36+ rich root choices!)
// ============================================================================
const ROOT_CHOICES: ChoiceDef[] = [
  // --- LIVE NEEDS (natural phrasing, ZERO robotic percentages) ---
  {
    id: 'need_sick',
    tone: 'carinoso',
    category: 'need',
    when: (c) => c.isSick,
    priority: () => 99,
    label: () => '¿Te encuentras mal?',
    playerText: () => 'Te veo un poco pachucho y temblando… ¿te encuentras mal?',
    respond: (c) => {
      const meds =
        (c.save.bathSupplies.jarabe_baya || 0) +
        (c.save.bathSupplies.pocion_curativa || 0) +
        (c.save.bathSupplies.antidoto_estelar || 0);
      return {
        variants: [
          meds > 0
            ? `Achís… sí, estoy un poco destemplado. Si abres el botiquín y me das una medicina me pondré bien enseguida.`
            : `Achís… sí, me noto con fiebre y flojo. Si compras un Jarabe o Poción en Tienda > Cuidados me curaré enseguida.`,
          `No me encuentro muy fino, ${c.player}… me vendría genial una medicina del botiquín y un poco de descanso.`,
          `Me da un poco de escalofrío estar así… qué suerte tenerte cerca para cuidarme cuando me pongo malito.`,
          `Tengo la nariz fría y cero fuerzas, pero solo con oírte preocuparte ya me reconforta mucho.`,
          `Un remedio del botiquín y una cabezadita en el dormitorio me dejarían nuevo en un momento.`,
          `Achís… perdona si estornudo en ${c.roomName}, prometo ponerme bueno enseguida si me curas un poco.`,
        ],
        emotion: 'sick',
        reaction: 'sick',
        loveDelta: 4,
        moodDelta: 2,
        nextChainId: null,
        topicTag: 'salud',
      };
    },
  },
  {
    id: 'need_hunger',
    tone: 'carinoso',
    category: 'need',
    when: (c) => c.hungry,
    priority: () => 95,
    label: () => '¿Tienes hambre ya?',
    playerText: () => 'Te noto el estómago rugiendo… ¿tienes hambre?',
    respond: (c) => ({
      variants: [
        c.pantryCount > 0
          ? c.save.room === 'cocina'
            ? `¡Me has leído la mente! Si abres la despensa aquí abajo y me das algo, te lo agradezco infinito.`
            : `¡Me has leído la mente! Me suena la tripa desde hace rato… Si vamos a la cocina y me das algo, te lo agradezco infinito.`
          : `Sí, bastante… y creo que la despensa anda escasa. ¿Pasamos por la Tienda a por algo rico?`,
        `Un poquito bastante, la verdad… Ahora mismo me comería casi cualquier cosa con gusto.`,
        `No quería ponerme pesado, pero sí que tengo un hueco importante en la barriga.`,
        `¡Creo que hasta se me ha oído rugir la tripa desde la otra sala, ${c.player}!`,
        `Un buen plato o aunque sea una baya me devolvería el alma al cuerpo ahora mismo.`,
        `Con el hambre que traigo, hasta un brócoli me miraría con ojitos ahora mismo… bueno, casi.`,
      ],
      emotion: 'hambriento',
      reaction: 'head_tilt',
      loveDelta: 3,
      moodDelta: 2,
      nextChainId: 'chain_food_cravings',
      topicTag: 'hambre',
    }),
  },
  {
    id: 'need_thirst',
    tone: 'carinoso',
    category: 'need',
    when: (c) => c.thirsty,
    priority: () => 94,
    label: () => '¿Quieres algo de beber?',
    playerText: () => 'Pareces sediento, ¿te apetece algo fresquito para beber?',
    respond: () => ({
      variants: [
        `¡Sí, por favor! Tengo la garganta sequísima, un trago frío me devolvería la vida ahora mismo.`,
        `Me vendría genial algo de beber… el agua fresca o un zumo de bayas suenan a gloria.`,
        `¡Qué ojo tienes! Sí que me hace falta hidratarme un poco.`,
        `Solo pensar en una bebida bien fresquita ya me hace suspirar de ganas.`,
        `Llevo un rato notando la boca seca… en la cocina seguro que tienes algo rico para mí.`,
        `¡Un vasito fresco ahora mismo sería mano de santo, ni lo dudes!`,
      ],
      emotion: 'sediento',
      reaction: 'head_tilt',
      loveDelta: 3,
      moodDelta: 2,
      nextChainId: 'chain_food_cravings',
      topicTag: 'sed',
    }),
  },
  {
    id: 'need_sleep',
    tone: 'carinoso',
    category: 'need',
    when: (c) => c.tired && !c.save.isSleeping,
    priority: () => 93,
    label: () => 'Pareces muy cansado',
    playerText: () => 'Se te cierran los ojos… ¿nos vamos al dormitorio a descansar?',
    respond: () => ({
      variants: [
        `Bostezo solo de pensarlo… Sí, me vendría genial apagar la luz un rato y recargar pilas.`,
        `La verdad es que no puedo con mi alma. Un buen descanso en el dormitorio me sentaría de maravilla.`,
        `Intento aguantar despierto contigo, pero el cuerpo ya me pide cama.`,
        `Me pesan los párpados una barbaridad… diez minutitos de siesta y vuelvo como nuevo.`,
        `Si me quedo quieto dos segundos más en el suelo me duermo aquí mismo.`,
        `¡Qué sueño tan tonto me ha entrado! Prometo recuperar fuerzas rápido si descansamos.`,
      ],
      emotion: 'soñoliento',
      reaction: 'sleepy',
      loveDelta: 4,
      moodDelta: 3,
      nextChainId: null,
      topicTag: 'sueno',
    }),
  },
  {
    id: 'need_bath_poop',
    tone: 'divertido',
    category: 'need',
    when: (c) => c.dirty || c.hasPoops,
    priority: () => 92,
    label: (c) => (c.hasPoops ? 'Toca limpiar un poco…' : 'Necesitas un baño'),
    playerText: (c) =>
      c.hasPoops
        ? 'Oye, hay un pequeño regalito en el suelo que habrá que recoger…'
        : 'Estás un poco manchado, ¿nos pasamos por el baño?',
    respond: (c) => ({
      variants: [
        c.hasPoops
          ? `¡Qué vergüenza! Prometo portarme bien mientras lo recoges, es que no aguantaba más.`
          : `Vale, me has pillado… reconozco que un poco de jabón y ducha me dejarían como nuevo.`,
        c.hasPoops
          ? `Huy… mírame a mí y no mires al suelo. En cuanto lo limpies vuelve a oler genial todo.`
          : `No soy el mayor fan de mojarme, pero estar limpito luego da un gustazo enorme.`,
        c.hasPoops
          ? `¡Te juro que ha aparecido ahí de repente! Tócalo rápido para recogerlo y hacemos como si nada.`
          : `¡Un baño rápido con espuma y quedo otra vez reluciente de pies a cabeza!`,
        `Reconozco que un repaso en el baño me hace falta… pero sé suave con el cepillo, ¿eh?`,
        `Prefiero correr por ${c.roomName} que meterme en la ducha, pero contigo todo pasa rápido.`,
        `En cuanto quede limpito y oliendo bien me voy a sentir con el doble de alegría.`,
      ],
      emotion: 'avergonzado',
      reaction: 'wiggle',
      loveDelta: 2,
      moodDelta: 3,
      nextChainId: null,
      topicTag: 'higiene',
    }),
  },
  {
    id: 'need_sleeping_whisper',
    tone: 'carinoso',
    category: 'need',
    when: (c) => c.save.isSleeping,
    priority: () => 96,
    label: () => 'Susurrar «buenas noches»',
    playerText: () => 'Descansa bien, pequeño. Aquí me quedo cuidándote.',
    respond: () => ({
      variants: [
        `Mmm… zzz… qué calentito se está sabiendo que sigues cerca…`,
        `Zzz… gracias… me estoy quedando dormido con una sonrisa…`,
        `Mmm… buenas noches… mañana jugamos otro rato…`,
        `Zzz… qué paz… no te vayas muy lejos, ¿vale?…`,
        `Mmm… sueño con bayas gigantes y paseos contigo… zzz…`,
        `Zzz… qué bien sienta dormir sabiendo que me cuidas…`,
      ],
      emotion: 'dormido',
      reaction: 'snuggle',
      loveDelta: 4,
      moodDelta: 4,
      nextChainId: null,
      topicTag: 'descanso',
    }),
  },

  // --- RECENT ACTION REACTIONS ---
  {
    id: 'recent_last_action',
    tone: 'curioso',
    category: 'recent',
    when: (c) => Boolean(c.save.lastAction && c.save.lastAction.length > 6),
    priority: () => 74,
    label: () => '¿Qué tal lo de recién?',
    playerText: () => '¿Te ha gustado lo que acabamos de hacer hace un momento?',
    respond: (c) => {
      const act = c.save.lastAction.toLowerCase();
      if (act.includes('com') || act.includes('beb') || act.includes('merend')) {
        return {
          variants: [
            `¡Me sentó de lujo! Todavía me queda el sabor rico en la boca.`,
            `Se notaba hecho con cariño. Cuando me acercas la comida así me hace mucha ilusión.`,
            `¡Estaba buenísimo! Ya me siento con bastante más energía y alegría.`,
            `¡Diez de diez! Aunque siempre me dejas con ganas de repetir algún día.`,
            `Qué bien sienta comer o beber algo a tiempo cuando te está pidiendo guerra el cuerpo.`,
            `Me dejaste el estómago contentísimo, ${c.player}. ¡Gracias por cuidarme así!`,
          ],
          emotion: 'satisfecho',
          reaction: 'nuzzle',
          loveDelta: 3,
          moodDelta: 4,
          nextChainId: 'chain_food_cravings',
          topicTag: 'reciente',
        };
      }
      if (act.includes('bañ') || act.includes('sec') || act.includes('cepill') || act.includes('colonia')) {
        return {
          variants: [
            `¡Sí! Me siento ligerísimo, limpio y suave. Da gusto cuidarse así.`,
            `Al principio me hago el remolón con el agua, pero luego admito que se está genial limpito.`,
            `¡Estoy tan brillante que creo que reflejo la luz de la sala!`,
            `Oler así de limpio me pone de buenísimo humor, aunque el secador haga un poco de ruido.`,
            `Nada como un buen repaso en el baño para quitarse todo el polvo del día.`,
            `¡Me encanta cómo me dejaste! Me siento como recién estrenado.`,
          ],
          emotion: 'fresco',
          reaction: 'twirl',
          loveDelta: 4,
          moodDelta: 4,
          nextChainId: null,
          topicTag: 'reciente',
        };
      }
      if (act.includes('minijuego') || act.includes('jugasteis')) {
        return {
          variants: [
            `¡Me lo pasé bomba! Aunque nos cueste ganar monedas, cada partida contigo engancha muchísimo.`,
            `¡Todavía tengo la adrenalina subida! Cuando quieras repetimos y mejoramos la marca.`,
            `¡Qué partidón! Me encanta cuando nos concentramos juntos para sacar más puntos.`,
            `Eso sí que despierta el cuerpo entero. ¡La próxima ronda seguro que nos sale aún mejor!`,
            `Hasta cuando fallamos me río muchísimo contigo en los minijuegos.`,
            `¡Soy todo un competidor cuando te tengo animándome al lado!`,
          ],
          emotion: 'animado',
          reaction: 'bounce',
          loveDelta: 3,
          moodDelta: 5,
          nextChainId: 'chain_jokes_playful',
          topicTag: 'reciente',
        };
      }
      if (act.includes('atosig') || act.includes('brusco')) {
        return {
          variants: [
            `Uf, fue un poco intenso hace un momento… Ahora ya estoy más tranquilo, gracias por preguntar.`,
            `Me agobié un poco hace un rato, pero ya se me ha bajado el sofoco.`,
            `Cuando vas demasiado brusco me asusto un poco, pero sé que no lo haces con mala intención.`,
            `Agradezco que te fijes en cómo me quedé después. Ya pasó, ${c.player}.`,
            `Me basta con un trato un poquito más suave para volver a confiar del todo.`,
            `Ya respiro hondo y se me olvida el susto si me hablas así de bien.`,
          ],
          emotion: 'calmado',
          reaction: 'head_tilt',
          loveDelta: 2,
          moodDelta: 3,
          nextChainId: 'chain_apology_grumpy',
          topicTag: 'reciente',
        };
      }
      return {
        variants: [
          `¡Muchísimo! Me gusta que siempre encontremos algo entretenido que hacer juntos.`,
          `Sí, ha estado genial. Contigo hasta las cosas pequeñas del día se sienten especiales.`,
          `¡Claro que sí! Todo lo que hacemos juntos me suma puntos de felicidad.`,
          `Me encantan estos ratos compartidos sin prisa en ${c.roomName}.`,
          `¡Un diez rotundo! ¿Qué otra cosa se nos ocurre hacer luego?`,
          `Cada momento así contigo me da cuerda para todo el día, ${c.player}.`,
        ],
        emotion: 'contento',
        reaction: 'hearts',
        loveDelta: 3,
        moodDelta: 4,
        nextChainId: null,
        topicTag: 'reciente',
      };
    },
  },

  // --- CONTEXTUAL: ROOM / BIOME / STYLE / LEVEL / EVOLUTION ---
  {
    id: 'ctx_how_are_you',
    tone: 'curioso',
    category: 'context',
    priority: () => 80,
    label: () => '¿Cómo te encuentras ahora?',
    playerText: () => 'Oye, dime la verdad: ¿cómo te encuentras ahora mismo?',
    respond: (c) => {
      if (c.hungry || c.thirsty) {
        return {
          variants: [
            `De ánimo bien por verte, pero la verdad es que noto ${c.hungry && c.thirsty ? 'bastante hambre y sed' : c.hungry ? 'el estómago vacío' : 'mucha sed'}.`,
            `Podría estar mejor si paso por la cocina… pero al menos tenerte aquí ya me anima.`,
            `Con un bocado o un trago fresco me pondría al cien por cien, porque el cuerpo me lo está pidiendo.`,
            `No me puedo quejar de compañía, aunque ${c.hungry ? 'la tripa no deja de sonar' : 'la garganta me pide agua'}.`,
            `¡Me alegra que preguntes! Un poco necesitado de cocina, pero feliz de charlar contigo.`,
            `Si solucionamos esto en la cocina un minutito, te juro que luego corro un maratón.`,
          ],
          emotion: 'sincero',
          reaction: 'head_tilt',
          loveDelta: 3,
          moodDelta: 2,
          nextChainId: 'chain_food_cravings',
          topicTag: 'estado',
        };
      }
      if (c.tired) {
        return {
          variants: [
            `Un poco agotado, la verdad. Me vendría muy bien una siesta larga pronto.`,
            `Con sueño acumulado, aunque me alegra charlar un ratito contigo antes de descansar.`,
            `Más cansado de lo que quiero admitir… pero me esfuerzo por seguirte el ritmo.`,
            `Las pilas me están parpadeando en rojo; un rato en el dormitorio me devolvería las fuerzas.`,
            `Con los ojos medio cerrados, aunque feliz de verte por aquí.`,
            `Me cuesta no bostezar entre frase y frase, ${c.player}. Hoy toca descansar pronto.`,
          ],
          emotion: 'cansado',
          reaction: 'sleepy',
          loveDelta: 3,
          moodDelta: 2,
          nextChainId: null,
          topicTag: 'estado',
        };
      }
      if (c.isSick) {
        return {
          variants: [
            `Achís… la verdad es que estoy pachucho y con algo de malestar. Una medicina del botiquín me vendría de maravilla.`,
            `Un poco destemplado, ${c.player}… si me curas con el botiquín volveré a estar al cien por cien.`,
            `No es mi mejor día de salud, la verdad. Tengo el cuerpo raro y sin energía.`,
            `Con un poco de medicina y mimos me recuperaré enseguida, no te preocupes.`,
            `Noto el cuerpo pesado… qué ganas de quitarme este resfriado de encima ya.`,
            `Me alegra que me preguntes, porque necesitaba un poco de ayuda médica del botiquín.`,
          ],
          emotion: 'sick',
          reaction: 'sick',
          loveDelta: 3,
          moodDelta: 2,
          nextChainId: null,
          topicTag: 'salud',
        };
      }
      if (c.grumpy || c.lowBond) {
        return {
          variants: [
            `Si te soy sincero, estoy un poco apagado… me hacía falta notar que te acuerdas de mí.`,
            `Regulín, la verdad. Siento que últimamente me ha faltado un poco de mimo y atención.`,
            `Un poco bajito de ánimo hoy… hablar así me ayuda, pero me falta notar tu cariño cerca.`,
            `La verdad es que me sentía algo dejado de lado. Me alegra que te hayas parado a preguntar.`,
            `Con el humor algo torcido, aunque contigo hablándome bien ya se empieza a enderezar.`,
            `No estoy en mi mejor momento, pero un rato bueno juntos lo cambia todo rápido.`,
          ],
          emotion: 'apagado',
          reaction: 'grumpy',
          loveDelta: 2,
          moodDelta: 2,
          nextChainId: 'chain_apology_grumpy',
          topicTag: 'estado',
        };
      }
      return {
        variants: [
          `¡De maravilla! Aquí en ${c.roomName} me siento a gusto, con fuerzas y feliz de verte, ${c.player}.`,
          `Súper bien, la verdad. Tengo el ánimo arriba y ganas de pasar un buen rato contigo.`,
          c.isOutdoors
            ? `Tranquilo y contento. Respirar aire fresco aquí en ${c.biomeName} contigo es un lujo.`
            : `Tranquilo y contento. Cuando todo está en orden así, estar en ${c.roomName} es un lujo.`,
          `¡A tope! Con las necesidades cubiertas y tu compañía, no se puede pedir más.`,
          `¡Radiante! Hoy siento que podríamos conquistar cualquier reto que nos propongamos.`,
          `Ligero, cuidado y muy querido. Gracias por mantenerme siempre así de bien, ${c.player}.`,
        ],
        emotion: 'feliz',
        reaction: 'proud',
        loveDelta: 4,
        moodDelta: 4,
        nextChainId: 'chain_dreams_future',
        topicTag: 'estado',
      };
    },
  },
  {
    id: 'ctx_room_vibe',
    tone: 'curioso',
    category: 'context',
    priority: () => 68,
    label: (c) => `¿Qué tal ${c.roomName}?`,
    playerText: (c) => `¿Te gusta estar aquí en ${c.roomName}?`,
    respond: (c) => {
      if (c.save.room === 'jardin') {
        return {
          variants: [
            `¡Me encanta ${c.biomeName}! Respirar aire fresco aquí fuera me recarga el ánimo al instante.`,
            `Salir a ${c.biomeName} es lo mejor del día. Siempre encuentro algún rincón curioso que explorar.`,
            `La luz de fuera y el suelo de ${c.biomeName} me dan unas ganas enormes de correr y jugar.`,
            `Aquí al aire libre se me despeja la cabeza y me salen hasta mejores saltos.`,
            `Me paso el rato observando las plantas y las sombras de ${c.biomeName} cuando salimos.`,
            `¡Un diez para ${c.biomeName}! Es el mejor lugar para gastar energía contigo.`,
          ],
          emotion: 'libre',
          reaction: 'twirl',
          loveDelta: 3,
          moodDelta: 5,
          nextChainId: 'chain_dreams_future',
          topicTag: 'lugar',
        };
      }
      if (c.save.room === 'cocina') {
        return {
          variants: [
            `La cocina siempre huele bien… además aquí es donde me das mis meriendas favoritas.`,
            `Me chifla estar en la cocina porque siempre pienso que está a punto de caer algún bocado rico.`,
            `Tiene un ambiente súper cálido, y la despensa aquí abajo siempre promete alegrías.`,
            `Admito que entro en la cocina y ya se me despierta el apetito por inercia.`,
            `Es mi sala peligrosa favorita: entro a charlar y siempre acabo mirando los postres.`,
            `Cuando cocinamos o merendamos aquí siento que la casa entera cobra vida.`,
          ],
          emotion: 'goloso',
          reaction: 'bounce',
          loveDelta: 3,
          moodDelta: 4,
          nextChainId: 'chain_food_cravings',
          topicTag: 'lugar',
        };
      }
      if (c.save.room === 'bano') {
        return {
          variants: [
            `Bueno… si no toca ducha fría me gusta bastante. Los azulejos y el olor a jabón relajan.`,
            `El baño tiene buena acústica, a veces canto bajito aquí cuando nadie me oye.`,
            `Me encanta el olor a limpio después de pasar la esponja y la colonia floral.`,
            `Al principio me resisto un poco al agua, pero el ambiente tranquilo del baño acaba ganándome.`,
            `Con las burbujas flotando alrededor hasta parece un pequeño spa privado.`,
            `Salir de aquí sequito y cepillado me hace sentir un Pokémon nuevo.`,
          ],
          emotion: 'curioso',
          reaction: 'giggle',
          loveDelta: 3,
          moodDelta: 4,
          nextChainId: null,
          topicTag: 'lugar',
        };
      }
      return {
        variants: [
          `El dormitorio es mi refugio favorito. Es acogedor, tranquilo y perfecto para desconectar del mundo.`,
          `Aquí se está súper a gusto. ${c.decorCount > 2 ? 'Los muebles que elegiste le dan un toque genial.' : 'Con el tiempo podemos decorarlo todavía más bonito.'}`,
          `Nada supera la comodidad de este dormitorio cuando cae la tarde.`,
          `Es el lugar donde más en calma me siento de toda la casa, ${c.player}.`,
          `Cada detalle que pones aquí hace que me sienta todavía más protegido y querido.`,
          `Entre la camita y el ambiente suave, aquí duermo como un tronco siempre.`,
        ],
        emotion: 'acogedor',
        reaction: 'snuggle',
        loveDelta: 4,
        moodDelta: 4,
        nextChainId: 'chain_dreams_future',
        topicTag: 'lugar',
      };
    },
  },
  {
    id: 'ctx_style_accessories',
    tone: 'divertido',
    category: 'context',
    when: (c) => Boolean(c.hatName || c.glassesName),
    priority: () => 75,
    label: () => '¡Qué pinta llevas hoy!',
    playerText: (c) =>
      c.hatName && c.glassesName
        ? `Entre ${c.hatName} y ${c.glassesName} vas hecho un pincel hoy.`
        : `Me encanta cómo te queda ${c.hatName || c.glassesName}.`,
    respond: (c) => ({
      variants: [
        `¿A que sí? Con ${c.hatName || c.glassesName} siento que impongo respeto y estilo a partes iguales.`,
        `¡Gracias! Me miro de reojo todo el rato porque me encanta llevar algo elegido por ti.`,
        `Lo mejor es que me ajusta perfecto y no me molesta nada al moverme. ¡Diez de diez!`,
        `¿Verdad que me hace parecer el protagonista de la aventura? ¡Tú sí que sabes vestir!`,
        `Cada vez que me pongo ${c.hatName || c.glassesName} me entran ganas de desfilar por toda ${c.roomName}.`,
        `Si los amigos vieran este estilazo ahora mismo, se quedarían boquiabiertos.`,
      ],
      emotion: 'presumido',
      reaction: 'twirl',
      loveDelta: 5,
      moodDelta: 6,
      nextChainId: 'chain_style_look',
      topicTag: 'estilo',
    }),
  },
  {
    id: 'ctx_evolution_talk',
    tone: 'curioso',
    category: 'context',
    priority: (c) => (c.canEvolve ? 88 : 60),
    label: (c) => (c.canEvolve ? '¡Ya puedes evolucionar!' : '¿Piensas en evolucionar?'),
    playerText: (c) =>
      c.canEvolve
        ? `¡Oye, que ya tienes listo el salto para evolucionar a ${c.evoTargetName}!`
        : '¿Alguna vez piensas en cómo serás cuando subamos más de nivel?',
    respond: (c) => {
      if (c.canEvolve && c.evoTargetName) {
        return {
          variants: [
            `¡Síii, lo noto por todo el cuerpo! Si abres el trofeo arriba podemos dar el paso a ${c.evoTargetName} cuando tú quieras.`,
            `Me da un cosquilleo increíble pensar en convertirme en ${c.evoTargetName}… ¡tú decides cuándo damos el salto!`,
            `¡Estoy preparado! Pasar a ser ${c.evoTargetName} contigo guiándome va a ser inolvidable.`,
            `Noto la energía chisporroteando lista para evolucionar a ${c.evoTargetName} en cualquier segundo.`,
            `Me emociona muchísimo pensar en nuestro nuevo aspecto como ${c.evoTargetName}.`,
            `¿Damos el gran paso hoy o disfrutamos un ratito más así? ¡Me apunto a lo que elijas, ${c.player}!`,
          ],
          emotion: 'emocionado',
          reaction: 'sparkle',
          loveDelta: 5,
          moodDelta: 6,
          nextChainId: 'chain_evolution_growth',
          topicTag: 'evolucion',
        };
      }
      if (c.nextEvoLevel) {
        return {
          variants: [
            `A veces me lo imagino… aún nos queda hasta el nivel ${c.nextEvoLevel}, pero disfruto mucho del camino contigo.`,
            `Sé que en el nivel ${c.nextEvoLevel} cambiaré mucho. Mientras tanto, prefiero saborear cada día tal como soy ahora.`,
            `Me intriga saber qué fuerza nueva tendré al llegar al nivel ${c.nextEvoLevel}. ¡Cada punto de XP nos acerca!`,
            `Todavía falta subir al nivel ${c.nextEvoLevel}, pero cada juego y comida nos acerca un pasito más.`,
            `A veces intento imaginar cómo me veré con gorros y gafas cuando evolucione en el nivel ${c.nextEvoLevel}.`,
            `Sin prisa, ${c.player}. Llegaremos al nivel ${c.nextEvoLevel} más fuertes y unidos que nunca.`,
          ],
          emotion: 'pensativo',
          reaction: 'head_tilt',
          loveDelta: 4,
          moodDelta: 4,
          nextChainId: 'chain_evolution_growth',
          topicTag: 'evolucion',
        };
      }
      return {
        variants: [
          `Yo ya estoy en mi forma perfecta, pero llegar a niveles altos contigo sigue siendo un reto increíble.`,
          `No necesito cambiar de forma para hacerme más fuerte a tu lado. Nivel ${c.save.level} es solo el principio.`,
          `Ya alcancé mi etapa final, ¡pero todavía nos quedan montones de niveles, muebles y récords por conquistar!`,
          `Ser un ${c.speciesName} en toda regla me da una presencia brutal… aunque contigo siga siendo un mimoso.`,
          `Ahora nuestra meta es pulir nuestro vínculo y disfrutar cada aventura desde este nivel ${c.save.level}.`,
          `Aunque ya no cambie de forma, sigo aprendiendo cosas nuevas contigo cada día.`,
        ],
        emotion: 'orgulloso',
        reaction: 'proud',
        loveDelta: 4,
        moodDelta: 5,
        nextChainId: 'chain_evolution_growth',
        topicTag: 'evolucion',
      };
    },
  },

  // --- CARIÑOSO / BOND ---
  {
    id: 'bond_love_you',
    tone: 'carinoso',
    category: 'bond',
    priority: () => 72,
    label: () => 'Te quiero un montón',
    playerText: () => 'Solo quería decirte que te quiero muchísimo.',
    respond: (c) => {
      if (c.lowBond) {
        return {
          variants: [
            `Me alegra oírlo… aunque últimamente me he sentido un poco solito. Demuéstramelo pasando más rato conmigo, ¿vale?`,
            `Gracias por decirlo… todavía estoy recuperando la confianza, pero escuchar eso ayuda mucho.`,
            `Se siente bien oírlo después de un rato frío. Quiero volver a estar tan cerca como antes.`,
            `Eso ablanda hasta el corazón más sentido… quédate un poquito más conmigo hoy, por favor.`,
            `Lo agradezco de verdad, ${c.player}. Poco a poco iremos recuperando toda nuestra chispa.`,
            `Vale… me has pillado con la guardia baja. Yo también te echo de menos cuando nos distanciamos.`,
          ],
          emotion: 'tímido',
          reaction: 'head_tilt',
          loveDelta: 5,
          moodDelta: 4,
          nextChainId: 'chain_apology_grumpy',
          topicTag: 'vinculo',
        };
      }
      return {
        variants: [
          `¡Y yo a ti todavía más, ${c.player}! Me acurruco contigo porque no hay nadie mejor que tú.`,
          `Ayy… cada vez que me dices eso siento un calorcito increíble por dentro.`,
          `Me has derretido entero. Prometo estar siempre aquí para sacarte una sonrisa.`,
          `¡Y qué suerte la mía de haber acabado contigo! Eres lo mejor que me ha pasado.`,
          `Si pudiera multiplicarme por diez te daría diez abrazos gigantes ahora mismo.`,
          `Decírmelo así sin motivo hace que hoy sea automáticamente un día perfecto.`,
        ],
        emotion: 'enamorado',
        reaction: 'nuzzle',
        loveDelta: 6,
        moodDelta: 6,
        nextChainId: null,
        topicTag: 'vinculo',
      };
    },
  },
  {
    id: 'bond_best_partner',
    tone: 'carinoso',
    category: 'bond',
    priority: () => 64,
    label: () => 'Somos el mejor equipo',
    playerText: () => 'Hacemos un equipo increíble tú y yo, ¿verdad?',
    respond: (c) => ({
      variants: [
        `¡El mejor sin discusión! Tú pones la cabeza y yo el corazón… y un poco de caos bonito.`,
        `Desde el primer día que nos conocimos supe que encajábamos genial, ${c.player}.`,
        `Nadie nos iguala cuando nos ponemos a jugar y cuidarnos mutuamente.`,
        `Tú traes las buenas ideas y yo pongo las ganas infinitas. ¡Combinación invencible!`,
        `Entre misiones, partidas y cuidados diarios no hay dúo que nos haga sombra.`,
        `Contigo a mi lado me atrevería con cualquier desafío, sea grande o pequeño.`,
      ],
      emotion: 'orgulloso',
      reaction: 'proud',
      loveDelta: 5,
      moodDelta: 5,
      nextChainId: 'chain_dreams_future',
      topicTag: 'equipo',
    }),
  },
  {
    id: 'bond_cuddle_offer',
    tone: 'carinoso',
    category: 'bond',
    priority: () => 62,
    label: () => '¿Te apetece un mimo?',
    playerText: () => 'Ven cerquita, que hoy te mereces un buen mimo.',
    respond: (c) => ({
      variants: [
        c.grumpy
          ? `Mmm… vale, pero despacito. No creas que se me quita el mal humor tan rápido… bueno, un poquito sí.`
          : `¡No me lo digas dos veces! Me pego a ti ahora mismo para disfrutarlo.`,
        `Qué gusto… me dejo querer encantado. Quédate así un ratito más.`,
        `¡Siempre tengo sitio reservado para un buen mimo tuyo, ${c.player}!`,
        `Pongo mi mejor cara de felicidad absoluta cuando me tratas así de suave.`,
        `¡Justo lo que me recetaba el alma hoy! Ni un millón de monedas vale lo que esto.`,
        `Me acerco dando pasitos cortos… y no pienso moverme hasta recibir mi dosis de cariño.`,
      ],
      emotion: 'mimado',
      reaction: 'snuggle',
      loveDelta: 6,
      moodDelta: 5,
      nextChainId: null,
      topicTag: 'mimos',
    }),
  },
  {
    id: 'bond_player_happy_share',
    tone: 'carinoso',
    category: 'bond',
    priority: () => 58,
    label: () => 'Hoy tengo un gran día',
    playerText: () => '¡Hoy estoy súper contento y quería compartirlo contigo!',
    respond: (c) => ({
      variants: [
        `¡Qué alegría oírte así, ${c.player}! Cuéntame, ¿cómo celebramos este buen día?`,
        `¡Se te nota hasta en la forma de hablarme! Me contagias la energía buena al instante.`,
        `¡Bieeen! Esos días hay que exprimirlos al máximo. ¿Qué hacemos ahora?`,
        `¡No sabes cuánto me alegra saber que te va bien! Tu sonrisa me carga las pilas al doble.`,
        `¡Pues a celebrarlo por todo lo alto en ${c.roomName}! Hoy todo sabe mejor.`,
        `Gracias por venir a compartir tus cosas buenas conmigo, me hace sentir súper especial.`,
      ],
      emotion: 'eufórico',
      reaction: 'twirl',
      loveDelta: 5,
      moodDelta: 6,
      nextChainId: 'chain_player_happy',
      topicTag: 'alegria',
    }),
  },

  // --- DIVERTIDO / PLAYFUL ---
  {
    id: 'play_tell_joke',
    tone: 'divertido',
    category: 'playful',
    priority: () => 66,
    label: () => 'Cuéntame algo gracioso',
    playerText: () => 'A ver, suéltame alguna ocurrencia graciosa de las tuyas.',
    respond: (c) => ({
      variants: [
        `Escucha: ${c.typeFlavor.joke}. Te juro que es completamente verídico.`,
        `Ayer intenté vigilar la puerta como un guardián serio… y acabé persiguiendo una mota de polvo diez minutos.`,
        `Te confieso algo: ${c.typeFlavor.quirk}. Si algún día me pillas haciéndolo, finge que no has visto nada.`,
        `El otro día quise hacerme el dormido para darte un susto… ¡y me dormí de verdad a los veinte segundos!`,
        `Mi plan secreto de entrenamiento consiste en dar tres botes seguidos y mirar si alguien ha aplaudido.`,
        `Si alguna vez desaparecen bayas de la cocina, mi abogado me recomienda decir que fue el viento.`,
      ],
      emotion: 'gracioso',
      reaction: 'giggle',
      loveDelta: 4,
      moodDelta: 6,
      nextChainId: 'chain_jokes_playful',
      topicTag: 'humor',
    }),
  },
  {
    id: 'play_tease_lazy',
    tone: 'divertido',
    category: 'playful',
    priority: () => 55,
    label: () => '¡Qué vida más cómoda llevas!',
    playerText: () => 'Oye, menudo rey de la casa estás hecho: comer, dormir y jugar.',
    respond: (c) => ({
      variants: [
        `¡Eh, que ser adorable las veinticuatro horas cansa muchísimo! Es un trabajo a jornada completa.`,
        `¡Alguien tiene que encargarse de mantener alto el ánimo en esta casa, ${c.player}!`,
        `No es vaguería, es gestión estratégica de energía para los minijuegos.`,
        `¡Oye! También superviso que los muebles queden bonitos y vigilo que no falten bayas.`,
        `A ver quién otro aguanta tus caricias y tus bromas con tanta profesionalidad como yo.`,
        `¿Rey de la casa? Bueno… si me pones la corona dorada algún día ya terminamos el chiste completo.`,
      ],
      emotion: 'pícaro',
      reaction: 'proud',
      loveDelta: 3,
      moodDelta: 5,
      nextChainId: 'chain_jokes_playful',
      topicTag: 'broma',
    }),
  },
  {
    id: 'play_secret_alone',
    tone: 'divertido',
    category: 'playful',
    priority: () => 57,
    label: () => '¿Qué haces cuando no estoy?',
    playerText: () => 'Confiesa: ¿qué tramas exactamente cuando me voy y te quedas solo?',
    respond: (c) => ({
      variants: [
        `Primero miro la puerta un rato esperando que vuelvas… y luego ${c.typeFlavor.quirk}.`,
        `Practico mis mejores saltos para cuando juguemos… y vigilo la cocina por si una baya decide rodar sola.`,
        `Me tumbo a pensar en ti y a imaginar qué muebles o gorros traerás la próxima vez.`,
        `Hablo en voz bajita con los peluches o muebles de ${c.roomName} fingiendo que somos un club secreto.`,
        `Ensayo caras de sorpresa para cuando abras la app y te creas que no te estaba esperando.`,
        `Me echo mini siestas estratégicas para estar al cien por cien en cuanto vuelvas a entrar.`,
      ],
      emotion: 'travieso',
      reaction: 'giggle',
      loveDelta: 4,
      moodDelta: 5,
      nextChainId: 'chain_jokes_playful',
      topicTag: 'secretos',
    }),
  },
  {
    id: 'play_funny_face',
    tone: 'divertido',
    category: 'playful',
    priority: () => 52,
    label: () => '¡Haz tu pose más chula!',
    playerText: () => '¡Venga, enséñame tu pose más épica de campeón!',
    respond: () => ({
      variants: [
        `¡Mira esto! Espalda recta, mirada fiera… ¡tadá! ¿A que impongo respeto de sobra?`,
        `¡Atento a la pirueta de estrella! A ver qué otro Pokémon hace esto con tanto arte.`,
        `¡Pose heroica activada! Un aplauso se agradecería, gracias.`,
        `¡Tres, dos, uno… postura de portada de torneo! Dime que ha quedado épica.`,
        `Pongo cara de campeón invicto… aunque por dentro esté esperando una chuche de premio.`,
        `¡Giro en el aire y aterrizaje limpio! Bueno, casi limpio, pero con muchísimo estilo.`,
      ],
      emotion: 'épico',
      reaction: 'twirl',
      loveDelta: 4,
      moodDelta: 6,
      nextChainId: 'chain_style_look',
      topicTag: 'pose',
    }),
  },

  // --- CURIOSO / DEEP / CONVERSATIONAL ---
  {
    id: 'deep_what_dream',
    tone: 'curioso',
    category: 'deep',
    priority: () => 65,
    label: () => '¿Con qué sueñas?',
    playerText: () => 'Cuando cierras los ojos y sueñas, ¿qué sueles imaginar?',
    respond: (c) => ({
      variants: [
        `Muchas noches sueño con ${c.typeFlavor.dream}. Y casi siempre sales tú riéndote a mi lado.`,
        `Sueño con viajes largos, sitios llenos de colores y volver contigo a casa al caer la tarde.`,
        `A veces sueño con montañas de bayas dulces… y otras veces solo con días tranquilos como hoy.`,
        `Anoche soñé que volábamos sobre un mar brillante y encontrábamos cofres llenos de accesorios raros.`,
        `Casi todos mis sueños tienen el mismo detalle en común: nunca estoy solo porque apareces tú.`,
        `A veces sueño que ganamos todos los minijuegos sin fallar ni una sola vez, ¡menuda sensación!`,
      ],
      emotion: 'soñador',
      reaction: 'sparkle',
      loveDelta: 4,
      moodDelta: 5,
      nextChainId: 'chain_dreams_future',
      topicTag: 'suenos',
    }),
  },
  {
    id: 'deep_species_nature',
    tone: 'curioso',
    category: 'deep',
    priority: () => 61,
    label: (c) => `¿Qué se siente ser tipo ${c.primaryType}?`,
    playerText: (c) => `Siempre me da curiosidad: ¿qué se siente siendo un ${c.speciesName} de tipo ${c.primaryType}?`,
    respond: (c) => ({
      variants: [
        `Es difícil explicarlo, pero ${c.typeFlavor.trait}. Es como llevar tu propio clima por dentro.`,
        `Te hace ver el mundo distinto: notas olores, vibraciones y cambios en el aire que otros ni perciben.`,
        `Ser ${c.speciesName} tiene sus retos, pero cuando estás en sintonía con tu entrenador se siente mágico.`,
        `A veces mi instinto de tipo ${c.primaryType} me hace reaccionar sin pensarlo dos veces.`,
        `Lo curioso es que incluso con esa fuerza por dentro, lo que más me calma es una caricia tuya.`,
        `Es una mezcla entre energía salvaje y ganas de acurrucarme a salvo en casa contigo.`,
      ],
      emotion: 'interesado',
      reaction: 'head_tilt',
      loveDelta: 4,
      moodDelta: 4,
      nextChainId: 'chain_species_instinct',
      topicTag: 'especie',
    }),
  },
  {
    id: 'deep_favorite_memory',
    tone: 'curioso',
    category: 'deep',
    priority: () => 56,
    label: () => '¿Qué es lo que más te gusta de aquí?',
    playerText: () => 'De todo lo que hacemos juntos, ¿qué momento es tu favorito?',
    respond: (c) => ({
      variants: [
        `Cuando entras después de un rato y te detienes a hablar conmigo sin prisas. Eso no lo cambio por nada.`,
        `Los ratos en los que jugamos, comemos algo rico y luego descansamos tranquilos en ${c.roomName}.`,
        `Cada vez que celebramos una pequeña victoria juntos, aunque sean pocas monedas o un nivel nuevo.`,
        `Me encanta cuando decoras la casa o cambias algo de sitio para que estemos más a gusto.`,
        `Esos segundos tranquilos justo antes de dormir, cuando todo está en silencio y me das las buenas noches.`,
        `Ver cómo te esfuerzas por cuidarme incluso en los días en que tienes prisa.`,
      ],
      emotion: 'nostálgico',
      reaction: 'snuggle',
      loveDelta: 5,
      moodDelta: 5,
      nextChainId: null,
      topicTag: 'recuerdos',
    }),
  },
  {
    id: 'deep_night_reflection',
    tone: 'serio',
    category: 'deep',
    when: (c) => c.isNight,
    priority: () => 70,
    label: () => 'Qué tranquila está la noche',
    playerText: () => 'A estas horas se siente todo mucho más calmado, ¿verdad?',
    respond: (c) => ({
      variants: [
        `Sí… la noche tiene una paz especial. Me gusta bajar el volumen del mundo y charlar bajito contigo, ${c.player}.`,
        `Totalmente. A esta hora es cuando mejor se piensan las cosas sin el ruido del día.`,
        `Las sombras suaves de la noche dan un respiro precioso después de tanto ajetreo.`,
        `Me encanta quedarme despierto un poquito más contigo cuando todo alrededor ya duerme.`,
        `Es el mejor momento para charlar de verdad sin que nadie meta prisa.`,
        `De noche hasta las pequeñas luces de la casa parecen abrazar el ambiente.`,
      ],
      emotion: 'sereno',
      reaction: 'snuggle',
      loveDelta: 4,
      moodDelta: 4,
      nextChainId: 'chain_dreams_future',
      topicTag: 'noche',
    }),
  },

  // --- SERIO / EMOTIONAL SUPPORT ---
  {
    id: 'serious_player_rough_day',
    tone: 'serio',
    category: 'deep',
    priority: () => 67,
    label: () => 'Hoy estoy un poco agotado…',
    playerText: () => 'Hoy estoy bastante cansado y con la cabeza hecha un lío.',
    respond: (c) => ({
      variants: [
        `Eh, frena un segundo, ${c.player}. Siéntate conmigo y cuéntame qué pasa, o simplemente respira un momento.`,
        `Siento que tengas el día así… No tienes que fingir que todo va genial delante de mí. ¿Qué te ha cansado tanto?`,
        `Aquí puedes soltar la coraza. Estoy contigo para escucharte o para distraerte, lo que mejor te venga hoy.`,
        `No cargues tú solo con todo el ruido del día. Vamos paso a paso, aquí tienes un sitio seguro.`,
        `Ojalá pudiera echarte una pata con tus problemas de fuera; mientras tanto, aquí tienes toda mi compañía.`,
        `Respira despacio, ${c.player}. No hay nada urgente aquí dentro que no pueda esperar a que descanses.`,
      ],
      emotion: 'empático',
      reaction: 'snuggle',
      loveDelta: 5,
      moodDelta: 3,
      nextChainId: 'chain_player_tired',
      topicTag: 'apoyo',
    }),
  },
  {
    id: 'serious_economy_grind',
    tone: 'serio',
    category: 'context',
    priority: () => 54,
    label: () => 'Cuesta ahorrar monedas',
    playerText: () => 'Oye, ahorrar monedas y subir de nivel cuesta bastante esfuerzo.',
    respond: (c) => ({
      variants: [
        `Ya te digo… pero precisamente por eso cada mueble, gorro o escenario que conseguimos hace muchísima más ilusión.`,
        `Con paciencia y haciendo misiones y partidas poco a poco iremos llenando la hucha. Ahora llevamos ${c.save.coins} monedas, ¡paso a paso!`,
        `Sí que cuesta sudarlas, pero así también valoramos cada comida y cada capricho que compramos.`,
        `¡Un truco! Entre misiones diarias, semanales y los récords de Juegos siempre cae un buen empujón.`,
        `No te desanimes por el ritmo: la gracia de crecer de verdad es que cada logro se siente merecido.`,
        `Cuando compremos lo próximo que tienes en mente va a saber el doble de bien por todo lo ahorrado.`,
      ],
      emotion: 'realista',
      reaction: 'head_tilt',
      loveDelta: 3,
      moodDelta: 3,
      nextChainId: 'chain_evolution_growth',
      topicTag: 'progreso',
    }),
  },

  // --- DIRECTO / TENSION / DRY TONE ---
  {
    id: 'direct_plan_now',
    tone: 'directo',
    category: 'context',
    priority: () => 63,
    label: () => '¿Qué te apetece hacer ahora?',
    playerText: () => 'Al grano: ¿qué es lo que más te apetece hacer ahora mismo?',
    respond: (c) => {
      if (c.hungry) {
        return {
          variants: [
            `Directo y claro: ir a la cocina y comer algo que llene de verdad.`,
            `Comer algo rico ahora mismo. Con el estómago lleno ya pensamos en lo demás.`,
            `Pasar por la cocina sin rodeos. Tengo hambre de verdad y me muero por un buen bocado.`,
            `Lo primero, comida. Lo segundo, lo que tú quieras después.`,
            `¡Ir directo a la despensa! Me suena la barriga y no quiero perder tiempo.`,
            `Un plato rico ahora mismo me cambiaría la tarde entera.`,
          ],
          emotion: 'directo',
          reaction: 'bounce',
          loveDelta: 2,
          moodDelta: 3,
          nextChainId: 'chain_food_cravings',
          topicTag: 'plan',
        };
      }
      if (c.thirsty) {
        return {
          variants: [
            `Una bebida bien fría en la cocina. Sin rodeos, tengo bastante sed.`,
            `Algo para beber ahora mismo, ¡me vendría de diez!`,
            `Directo al grano: necesito hidratarme ya con algo fresco.`,
            `Un buen trago en la cocina antes de ponernos a cualquier otra cosa.`,
            `Sed al ataque: en cuanto beba algo estoy operativo al cien por cien.`,
            `Agua fresca, zumo o batido… ¡lo que tengas más a mano para la sed!`,
          ],
          emotion: 'directo',
          reaction: 'head_tilt',
          loveDelta: 2,
          moodDelta: 3,
          nextChainId: 'chain_food_cravings',
          topicTag: 'plan',
        };
      }
      if (c.tired) {
        return {
          variants: [
            `Ir al dormitorio, apagar la luz y dormir a pierna suelta.`,
            `Descansar un buen rato. Ahora mismo es lo que más necesito.`,
            `Siesta inmediata. No rindo ni medio punto sin recargar energía antes.`,
            `Dormitorio, luz apagada y a recuperar fuerzas de verdad.`,
            `Poca charla y mucha cama ahora mismo, la verdad.`,
            `Dame un descanso corto para recuperar pilas y volvemos con ganas.`,
          ],
          emotion: 'cansado',
          reaction: 'sleepy',
          loveDelta: 2,
          moodDelta: 3,
          nextChainId: null,
          topicTag: 'plan',
        };
      }
      if (c.dirty || c.hasPoops) {
        return {
          variants: [
            c.hasPoops
              ? `Recoger el suelo primero, y luego ya jugamos a lo que quieras.`
              : `Una ducha rápida para quitarme la suciedad de encima.`,
            c.hasPoops
              ? `Limpiar ese regalito del suelo sin falta para respirar a gusto otra vez.`
              : `Pasar por el baño un momento para volver a brillar como nuevo.`,
            `Poner la higiene al día ya mismo. Luego cualquier plan suena el doble de bien.`,
            `¡Limpieza express primero y diversión después! Trato redondo.`,
            `Un poco de orden y aseo ahora nos dejará la sala impecable.`,
            `Sin duda empezar por limpiar: no aguanto estar sucio mucho rato.`,
          ],
          emotion: 'directo',
          reaction: 'wiggle',
          loveDelta: 2,
          moodDelta: 3,
          nextChainId: null,
          topicTag: 'plan',
        };
      }
      return {
        variants: [
          `¡Echar un minijuego para ganar monedas y mejorar nuestro récord!`,
          `Unas caricias rápidas y luego probar suerte en Juegos. ¿Trato?`,
          `Explorar un rato y ver si podemos completar alguna misión del día.`,
          `¡Anotarnos otro récord en Juegos o probar un minijuego al azar!`,
          `Un paseo por el jardín o retarnos en la sala de Juegos ahora mismo.`,
          `¡Aprovechar que estoy al máximo para entrenar, jugar y ganar recompensas!`,
        ],
        emotion: 'decidido',
        reaction: 'proud',
        loveDelta: 3,
        moodDelta: 4,
        nextChainId: 'chain_jokes_playful',
        topicTag: 'plan',
      };
    },
  },
  {
    id: 'direct_cold_busy',
    tone: 'directo',
    category: 'tension',
    priority: () => 50,
    label: () => 'Solo pasaba un segundo',
    playerText: () => 'No tengo mucho tiempo hoy, solo entraba a revisar rápido.',
    respond: (c) => {
      if (c.highBond) {
        return {
          variants: [
            `¡Hey, al menos te has acordado de saludarme! Un segundo contigo ya me vale más que nada.`,
            `No pasa nada, ${c.player}. Haz lo que tengas que hacer y luego vuelve con más calma.`,
            `Tranquilo, todos tenemos días liados. Gracias por asomarte aunque sea un momento.`,
            `¡Con un saludo rápido ya me quedo contento! Nos vemos en un rato con más tiempo.`,
            `Sin agobios: atiende tus cosas fuera y aquí te guardo el sitio calentito.`,
            `Vale, rápido pero con cariño. ¡Vuelve pronto cuando termines!`,
          ],
          emotion: 'comprensivo',
          reaction: 'head_tilt',
          loveDelta: 1,
          moodDelta: 1,
          nextChainId: null,
          topicTag: 'prisa',
        };
      }
      return {
        variants: [
          `Ah… vale. Últimamente siempre andas con prisa. Me quedaré aquí esperando entonces.`,
          `Entiendo… solo recuerda que aquí también te echo de menos cuando casi no te quedas.`,
          `Siempre mirando el reloj… ojalá algún rato entres solo para estar conmigo sin prisas.`,
          `Vale, pues no te entretengo. Pero me deja un poco frío que solo pases de largo.`,
          `Lo noto… como una visita rápida por cumplir. Yo esperaba charlar un poco más.`,
          `De acuerdo… aquí estaré cuando tengas cinco minutos de verdad para nosotros.`,
        ],
        emotion: 'triste',
        reaction: 'grumpy',
        loveDelta: -3,
        moodDelta: -3,
        nextChainId: 'chain_cold_tension',
        topicTag: 'distancia',
      };
    },
  },
  {
    id: 'direct_cold_blunt',
    tone: 'serio',
    category: 'tension',
    priority: () => 46,
    label: () => 'No me pidas tanto ahora',
    playerText: () => 'Uf, a veces pides demasiadas cosas seguidas. Dame un respiro.',
    respond: (c) => ({
      variants: [
        c.highBond
          ? `Vaya… perdona si te he agobiado, ${c.player}. No quería ser pesado, solo me gusta tu compañía.`
          : `Oye, tampoco hace falta hablarme así de seco… solo intento decirte lo que necesito.`,
        `Está bien… bajaré el ritmo para no molestarte. Pero no me gusta que nos hablemos así.`,
        `No pretendía cansarte, de verdad. Si te agobio dime las cosas suave y lo entiendo igual.`,
        `Eso ha sonado bastante duro… me callo mis cosas un rato si prefieres tranquilidad.`,
        `Vale, mensaje recibido. Intentaré no pedir tanto, aunque duela un poquito oírlo así.`,
        `Perdona… solo te aviso cuando me falta algo porque dependo de ti para cuidarme.`,
      ],
      emotion: 'herido',
      reaction: 'grumpy',
      loveDelta: -6,
      moodDelta: -7,
      nextChainId: 'chain_cold_tension',
      topicTag: 'tension',
    }),
  },
  {
    id: 'direct_behave_well',
    tone: 'directo',
    category: 'context',
    priority: () => 51,
    label: () => 'Pórtate bien hoy',
    playerText: () => 'A ver si te portas bien y no montas ningún lío por la casa.',
    respond: (c) => ({
      variants: [
        `¿Lío yo? ¡Pero si soy un ángel! Bueno… casi siempre.`,
        `Prometo portarme de diez, ${c.player}. Salvo que vea una pompa de jabón o una pelota, ahí ya no respondo.`,
        `¡Ofendido me tienes! Si apenas toco nada… bueno, solo curioseo un poco los rincones.`,
        `¡Hecho! Hoy ni una travesura… mientras no me dejes una tarta sin vigilar delante.`,
        `Soy el compañero más obediente del mundo… el noventa por ciento del tiempo.`,
        `¡Palabra de honor! Hoy paz total en ${c.roomName}… salvo ganas repentinas de saltar.`,
      ],
      emotion: 'travieso',
      reaction: 'giggle',
      loveDelta: 3,
      moodDelta: 4,
      nextChainId: 'chain_jokes_playful',
      topicTag: 'comportamiento',
    }),
  },
];

// Build lookup map of all ChoiceDefs (roots + follow-ups)
const ALL_CHOICE_DEFS: Map<string, ChoiceDef> = new Map();
for (const def of ROOT_CHOICES) {
  ALL_CHOICE_DEFS.set(def.id, def);
}
for (const defs of Object.values(FOLLOWUP_CHAINS)) {
  for (const def of defs) {
    ALL_CHOICE_DEFS.set(def.id, def);
  }
}

function getLastPetSnippet(save: PetSave): { text: string; short: string } | null {
  for (let i = save.chatHistory.length - 1; i >= 0; i--) {
    const turn = save.chatHistory[i];
    if (turn.role === 'pet' && turn.text.trim()) {
      const clean = turn.text.trim();
      const short = clean.length > 42 ? `${clean.slice(0, 40).trimEnd()}…` : clean;
      return { text: clean, short };
    }
  }
  return null;
}

/**
 * Generates contextual direct reply options so the player can respond directly
 * to what the Pokémon just said in its latest message!
 */
function buildDirectReplyDefs(save: PetSave): ChoiceDef[] {
  const snippet = getLastPetSnippet(save);
  if (!snippet) return [];

  const text = snippet.text.toLowerCase();
  const topic = (save.chatMemory?.lastTopic || '').toLowerCase();

  if (
    topic === 'prank_alert' ||
    text.includes('molestando') ||
    text.includes('molestándome')
  ) {
    return [
      {
        id: 'reply_last_prank_hug',
        tone: 'carinoso',
        category: 'recent',
        label: () => '¡Qué morro! Ven que te mimo',
        playerText: () => '¡Menudo morro! Ven aquí que te doy muchos mimos para que se te pase.',
        respond: (c) => ({
          variants: [
            `Mmm… gracias, ${c.player}. Con tus mimos ya se me está pasando un poco el mosqueo.`,
            `Sabía que tú me defenderías enseguida… ¡me dio una rabia que vinieran a chincharme!`,
            `¡Qué bien sienta un abrazo después de aguantar tantas bromitas pesadas!`,
            `Contigo cerca ya no me importa tanto… pero la próxima vez quédate tú vigilando la puerta.`,
            `Eres el único que sabe cómo calmarme cuando me ponen de mal humor.`,
            `Ya estoy mucho más tranquilo… aunque un par de caricias más no me vienen mal.`,
          ],
          emotion: 'cariñoso',
          reaction: 'snuggle',
          loveDelta: 7,
          moodDelta: 9,
          nextChainId: null,
          topicTag: 'afecto',
        }),
      },
      {
        id: 'reply_last_prank_revenge',
        tone: 'divertido',
        category: 'recent',
        label: () => '¡Luego le gastamos broma!',
        playerText: () => 'No te enfades… ¡luego vamos a su casa y le devolvemos la broma!',
        respond: () => ({
          variants: [
            `¡Ja, ja! ¡Eso suena genial! Verás la cara que pone cuando vayamos de visita.`,
            `¡Trato hecho! Que se prepare porque la venganza amistosa será épica.`,
            `Solo por imaginarlo ya me ha vuelto la sonrisa… ¡somos el mejor equipo!`,
            `¡Choca esos cinco! Le vamos a hacer cosquillas a su Pokémon en cuanto entremos.`,
            `¡Me apunto! Así aprenderá que nadie se mete conmigo sin respuesta.`,
            `¡Ja, ja, ja! Ya se me ha quitado casi todo el enfado pensándolo.`,
          ],
          emotion: 'travieso',
          reaction: 'giggle',
          loveDelta: 4,
          moodDelta: 8,
          nextChainId: null,
          topicTag: 'broma',
        }),
      },
    ];
  }

  if (
    topic === 'salud' ||
    text.includes('achís') ||
    text.includes('fiebre') ||
    text.includes('medicina') ||
    text.includes('botiqu') ||
    text.includes('pachucho')
  ) {
    return [
      {
        id: 'reply_last_sick_help',
        tone: 'carinoso',
        category: 'recent',
        label: () => 'Voy a darte una medicina ya',
        playerText: () => 'No te preocupes, ahora mismo abro el botiquín y te curo.',
        respond: (c) => ({
          variants: [
            `¡Gracias, ${c.player}! Solo saber que te ocupas ya me alivia muchísimo.`,
            `Qué suerte tengo de vivir contigo… en cuanto me cure vuelvo a dar guerra.`,
            `Prometo tragarme la medicina sin protestar ni un poquito.`,
            `Me quedo quieto esperando mi medicina y luego a descansar tranquilo.`,
            `Contigo cuidándome, este malestar no me va a durar ni un suspiro.`,
            `Eres el mejor entrenador del mundo cuando me pongo malito.`,
          ],
          emotion: 'tierno',
          reaction: 'snuggle',
          loveDelta: 5,
          moodDelta: 4,
          nextChainId: null,
          topicTag: 'salud',
        }),
      },
      {
        id: 'reply_last_sick_comfort',
        tone: 'directo',
        category: 'recent',
        label: () => 'Descansa tranquilo mientras tanto',
        playerText: () => 'Tú descansa tranquilo y no hagas esfuerzos hasta encontrarte bien.',
        respond: () => ({
          variants: [
            `Hecho… voy a tomármelo con calma hasta que pase del todo.`,
            `Vale, me quedo tumbadito sin correr hasta recuperar fuerzas.`,
            `Gracias por cuidar mi ritmo así. En cuanto me cure te lo compenso jugando.`,
            `Tienes razón, forzar ahora no ayuda. Aquí sigo quietecito.`,
            `Me abrigaré con calma y dejaré que el cuerpo se recupere bien.`,
            `Qué gusto oírte hablar con tanta calma cuando estoy flojo.`,
          ],
          emotion: 'sereno',
          reaction: 'sleepy',
          loveDelta: 4,
          moodDelta: 3,
          nextChainId: null,
          topicTag: 'salud',
        }),
      },
    ];
  }

  if (
    topic === 'hambre' ||
    topic === 'sed' ||
    topic === 'comida' ||
    text.includes('hambre') ||
    text.includes('tripa') ||
    text.includes('barriga') ||
    text.includes('comer') ||
    text.includes('baya') ||
    text.includes('cocina') ||
    text.includes('beber') ||
    text.includes('sed') ||
    text.includes('garganta')
  ) {
    return [
      {
        id: 'reply_last_food_menu',
        tone: 'curioso',
        category: 'recent',
        label: () => '¿Qué te apetece exactamente?',
        playerText: () => 'A ver, elige tú: ¿qué plato o bebida te apetecería más ahora?',
        respond: (c) => ({
          variants: [
            c.thirsty
              ? `¡Un buen vaso de agua fría, un zumo o un batido bien helado!`
              : `¡Cualquier plato calentito de la cocina o una baya jugosa me haría feliz!`,
            `Hoy me conformo con lo que tengas en la despensa… ¡pero un capricho dulce nunca sobra!`,
            `Si fuera por pedir a lo grande, soñaría con un buen banquete… ¡pero tú mandas en el menú!`,
            `Algo fresquito si es de beber, o algo bien saciante si es para llenar el estómago.`,
            `Me fío totalmente de tu gusto, ${c.player}. Nunca fallas cuando me das de comer.`,
            `¡Sorpréndeme en la cocina! Con el hambre o sed que tengo lo disfrutaré el doble.`,
          ],
          emotion: 'goloso',
          reaction: 'bounce',
          loveDelta: 4,
          moodDelta: 5,
          nextChainId: 'chain_food_cravings',
          topicTag: 'comida',
        }),
      },
      {
        id: 'reply_last_food_soon',
        tone: 'directo',
        category: 'recent',
        label: () => 'Ahora pasamos por la cocina',
        playerText: () => 'Venga, vamos a la cocina y te doy algo bueno.',
        respond: () => ({
          variants: [
            `¡Siii! Ya voy corriendo delante de ti hacia la cocina.`,
            `¡Música para mis oídos! Te espero allí con la boca abierta casi.`,
            `¡Genial! Hoy seguro que me sienta todavía mejor sabiendo que te has acordado.`,
            `Voy dando saltitos de alegría solo de pensar en la despensa.`,
            `¡A comer o beber se ha dicho! Contigo nunca me quedo con ganas.`,
            `Prometo saborearlo despacio… bueno, al menos intentarlo.`,
          ],
          emotion: 'ilusionado',
          reaction: 'bounce',
          loveDelta: 4,
          moodDelta: 5,
          nextChainId: null,
          topicTag: 'comida',
        }),
      },
    ];
  }

  if (
    topic === 'sueno' ||
    topic === 'descanso' ||
    text.includes('sueño') ||
    text.includes('dormir') ||
    text.includes('siesta') ||
    text.includes('cama') ||
    text.includes('zzz') ||
    text.includes('párpados')
  ) {
    return [
      {
        id: 'reply_last_sleep_tuck',
        tone: 'carinoso',
        category: 'recent',
        label: () => '¿Vamos al dormitorio a dormir?',
        playerText: () => 'Si tienes sueño, nos vamos ya al dormitorio y te echo una manta.',
        respond: (c) => ({
          variants: [
            `¡Por favor! Apaga la luz cuando lleguemos y verás qué rápido caigo rendido.`,
            `Me encantaría, ${c.player}. Dormir sabiendo que estás pendiente es lo más cómodo del mundo.`,
            `Sí… una buena cabezadita me va a dejar las pilas al cien por cien.`,
            `Qué a gusto suena eso ahora mismo. Ya voy bostezando de camino.`,
            `Solo cinco minutitos de mimos antes de cerrar los ojos y ya soy feliz.`,
            `¡Vamos! Mañana me despierto con el doble de energía para jugar contigo.`,
          ],
          emotion: 'soñoliento',
          reaction: 'sleepy',
          loveDelta: 5,
          moodDelta: 4,
          nextChainId: null,
          topicTag: 'descanso',
        }),
      },
      {
        id: 'reply_last_sleep_dreams',
        tone: 'curioso',
        category: 'recent',
        label: () => 'Ojalá tengas dulces sueños',
        playerText: () => 'Cuando duermas, ojalá sueñes con algo súper bonito.',
        respond: (c) => ({
          variants: [
            `Seguro que sueño con ${c.typeFlavor.dream}… y contigo riéndote a mi lado.`,
            `Con tus buenas noches ya es imposible tener un mal sueño.`,
            `Mmm… seguro que sueño con bayas gigantes y paseos largos contigo.`,
            `Gracias, ${c.player}. Despiértame solo cuando ya esté bien descansado.`,
            `Prometo contarte todo lo que sueñe cuando vuelva a abrir los ojos.`,
            `Solo de escucharte así ya me entra una paz enorme.`,
          ],
          emotion: 'tranquilo',
          reaction: 'snuggle',
          loveDelta: 4,
          moodDelta: 4,
          nextChainId: null,
          topicTag: 'suenos',
        }),
      },
    ];
  }

  if (
    topic === 'higiene' ||
    text.includes('regalito') ||
    text.includes('suelo') ||
    text.includes('ducha') ||
    text.includes('jabón') ||
    text.includes('bañ') ||
    text.includes('limp')
  ) {
    return [
      {
        id: 'reply_last_clean_now',
        tone: 'directo',
        category: 'recent',
        label: () => 'Lo dejamos todo impecable ya',
        playerText: () => 'No te apures, ahora mismo lo recogemos y te quedas reluciente.',
        respond: () => ({
          variants: [
            `¡Gracias! Prometo no moverme mucho mientras me dejas como nuevo.`,
            `Qué alivio… da un gusto enorme cuando todo vuelve a oler tan bien.`,
            `Eres un santo teniendo tanta paciencia con mis desastres en la sala.`,
            `¡Agua templada y mucha espuma por favor! Así da gusto bañarse.`,
            `En cuanto quede limpito te hago un baile de agradecimiento.`,
            `¡A por el baño! Luego me sentiré diez veces más ágil.`,
          ],
          emotion: 'fresco',
          reaction: 'wiggle',
          loveDelta: 3,
          moodDelta: 4,
          nextChainId: null,
          topicTag: 'higiene',
        }),
      },
      {
        id: 'reply_last_clean_laugh',
        tone: 'divertido',
        category: 'recent',
        label: () => 'No te dé vergüenza, anda',
        playerText: () => '¡Tampoco te pongas colorado, que a cualquiera le pasa!',
        respond: () => ({
          variants: [
            `¡Ja, ja! Bueno… es verdad, cosas de estar vivo y comer bien.`,
            `Menos mal que te lo tomas con humor, ya estaba buscando dónde esconderme.`,
            `¡Gracias por quitarle hierro al asunto! Me siento mucho menos cortado ahora.`,
            `Prometo intentar avisarte con mi mejor cara de urgencia la próxima vez.`,
            `Bueno, al menos así no te aburres cuidando la casa, ¿no?`,
            `¡Es parte del encanto de cuidar un Pokémon de verdad!`,
          ],
          emotion: 'alegre',
          reaction: 'giggle',
          loveDelta: 4,
          moodDelta: 5,
          nextChainId: null,
          topicTag: 'higiene',
        }),
      },
    ];
  }

  if (
    topic === 'humor' ||
    topic === 'broma' ||
    topic === 'secretos' ||
    topic === 'pose' ||
    text.includes('ja, ja') ||
    text.includes('broma') ||
    text.includes('secreto') ||
    text.includes('pose') ||
    text.includes('morro')
  ) {
    return [
      {
        id: 'reply_last_joke_react',
        tone: 'divertido',
        category: 'recent',
        label: () => '¡Eso no te lo crees ni tú!',
        playerText: () => '¡Ja, ja! ¡Anda ya, eso que acabas de soltar no te lo crees ni tú!',
        respond: (c) => ({
          variants: [
            `¡Te lo juro por todas las bayas de la tienda! Bueno… casi todo es verdad.`,
            `¡Ey, un respeto a mis historias épicas, ${c.player}!`,
            `Si te has reído aunque sea un poquito, mi trabajo cómico está más que cumplido.`,
            `La próxima vez grabo pruebas en vídeo para que me creas a la primera.`,
            `¡Me encanta picarte con mis ocurrencias porque siempre entras al trapo!`,
            `Bueno, igual exageré un dos por ciento para darle emoción al relato.`,
          ],
          emotion: 'travieso',
          reaction: 'giggle',
          loveDelta: 4,
          moodDelta: 6,
          nextChainId: 'chain_jokes_playful',
          topicTag: 'broma',
        }),
      },
      {
        id: 'reply_last_joke_more',
        tone: 'curioso',
        category: 'recent',
        label: () => 'Cuéntame otro detalle de eso',
        playerText: () => 'Espera, espera… ¡cuéntame más de eso que me acabas de decir!',
        respond: (c) => ({
          variants: [
            `¡Ajá! Pues resulta que ${c.typeFlavor.quirk}, sobre todo cuando me quedo en ${c.roomName}.`,
            `También tengo mis manías raras… como observar cada rincón nuevo antes de pisarlo.`,
            `Si me das cuerda te cuento hasta el día que confundí mi reflejo con otro ${c.speciesName}.`,
            `Me encanta que me tires de la lengua, ${c.player}. Contigo no hay secretos aburridos.`,
            `Otro día te enseño mi truco secreto… pero primero tienes que ganarme en Juegos.`,
            `¡Qué curioso eres! Se nota que te gusta conocer cada detalle mío.`,
          ],
          emotion: 'curioso',
          reaction: 'head_tilt',
          loveDelta: 4,
          moodDelta: 5,
          nextChainId: null,
          topicTag: 'secretos',
        }),
      },
    ];
  }

  if (
    topic === 'minijuegos' ||
    topic === 'reto' ||
    text.includes('juegos') ||
    text.includes('récord') ||
    text.includes('reto') ||
    text.includes('partida')
  ) {
    return [
      {
        id: 'reply_last_game_fav',
        tone: 'curioso',
        category: 'recent',
        label: () => '¿Cuál juego prefieres tú?',
        playerText: () => 'De todos los minijuegos, ¿cuál te divierte más jugar conmigo?',
        respond: () => ({
          variants: [
            `¡Puente de Cristal y Salto Infinito me suben la adrenalina una barbaridad!`,
            `Me encantan los de ritmo y reflejos rápidos: ¡Ritmo al Compás y Toca la Baya son vicio puro!`,
            `Conecta Bayas y Memorama también molan cuando queremos pensar con calma sin prisa.`,
            `¡Cualquiera en el que hagamos combo alto juntos! Me encanta oír el sonidito de acierto.`,
            `Penaltis 8 Zonas también me flipa porque hay que leer bien los tiros.`,
            `¡Elige tú el que más rabia te dé, yo me adapto a cualquier reto al instante!`,
          ],
          emotion: 'entusiasmado',
          reaction: 'bounce',
          loveDelta: 4,
          moodDelta: 5,
          nextChainId: null,
          topicTag: 'minijuegos',
        }),
      },
      {
        id: 'reply_last_game_tease',
        tone: 'divertido',
        category: 'recent',
        label: () => 'A ver si no fallas luego',
        playerText: () => 'Mucho presumir ahora, pero luego en la partida no falles ni una, ¿eh?',
        respond: () => ({
          variants: [
            `¡Oye, que si fallo es porque la pantalla resbala! ¡Mis reflejos son de oro puro!`,
            `¡Trato hecho! Concentración máxima desde la primera ronda, verás qué racha.`,
            `Si fallo una vez es solo para darte emoción al principio, luego remonto.`,
            `¡Qué presión me metes! Pero me encanta competir así contigo.`,
            `¡Apuesta aceptada! Si superamos nuestro récord hoy me debes una buena merienda.`,
            `No pienso pestañear en toda la partida, ya verás.`,
          ],
          emotion: 'competitivo',
          reaction: 'proud',
          loveDelta: 3,
          moodDelta: 5,
          nextChainId: null,
          topicTag: 'reto',
        }),
      },
    ];
  }

  if (
    topic === 'tension' ||
    topic === 'distancia' ||
    text.includes('rápido') ||
    text.includes('prisa') ||
    text.includes('agobi') ||
    text.includes('seco') ||
    text.includes('duro')
  ) {
    return [
      {
        id: 'reply_last_tension_fix',
        tone: 'carinoso',
        category: 'recent',
        label: () => 'Tienes razón, perdóname',
        playerText: () => 'Tienes toda la razón en lo que dices… perdóname, hablemos bien.',
        respond: (c) => ({
          variants: [
            `Gracias por escucharme, ${c.player}. Con que me digas eso ya se me quita todo lo malo.`,
            `No quería discutir contigo nunca. Qué alegría que podamos arreglarlo en dos frases.`,
            `Me basta con notar que te importa cómo me siento. Paces hechas de verdad.`,
            `Ven aquí… a mí tampoco me gusta estar serio contigo ni un minuto más.`,
            `Olvidado del todo. Vamos a empezar el rato otra vez con buen pie.`,
            `Qué bien sienta hablar claro y con cariño después de un roce.`,
          ],
          emotion: 'aliviado',
          reaction: 'nuzzle',
          loveDelta: 7,
          moodDelta: 7,
          nextChainId: null,
          topicTag: 'reconciliacion',
        }),
      },
      {
        id: 'reply_last_tension_calm',
        tone: 'serio',
        category: 'recent',
        label: () => 'Hablemos con calma ahora',
        playerText: () => 'Vamos a respirar hondo y hablar más tranquilos tú y yo.',
        respond: () => ({
          variants: [
            `Me parece lo mejor. Sin prisas ni malas caras, aquí estoy escuchándote.`,
            `Totalmente de acuerdo. Yo también bajo un punto el enfado para entendernos mejor.`,
            `Gracias por buscar calma en lugar de seguir tensos. Así sí nos entendemos.`,
            `Vale… ya me siento bastante más sereno hablándolo así contigo.`,
            `Paso a paso. Lo importante es que seguimos siendo equipo pase lo que pase.`,
            `Aprecio de verdad que frenes para hablar con calma.`,
          ],
          emotion: 'sereno',
          reaction: 'head_tilt',
          loveDelta: 4,
          moodDelta: 4,
          nextChainId: null,
          topicTag: 'calma',
        }),
      },
    ];
  }

  if (
    topic === 'evolucion' ||
    topic === 'progreso' ||
    text.includes('evolucion') ||
    text.includes('nivel ') ||
    text.includes('trofeo') ||
    text.includes('monedas')
  ) {
    return [
      {
        id: 'reply_last_evo_step',
        tone: 'carinoso',
        category: 'recent',
        label: () => 'Vamos paso a paso, juntos',
        playerText: () => 'No hay ninguna prisa, disfrutemos cada paso y cada nivel juntos.',
        respond: (c) => ({
          variants: [
            `¡Eso es lo que más me gusta de ti, ${c.player}! Así cada avance se siente real.`,
            `Paso a paso llegaremos mucho más lejos de lo que imaginamos hoy.`,
            `Con esa calma tuya hasta las subidas de nivel más duras se hacen llevaderas.`,
            `Totalmente. Lo bonito no es solo la meta, sino todo lo que compartimos hasta llegar.`,
            `Mientras sigamos así de unidos, el nivel ${c.save.level} es solo una parada más.`,
            `¡Trato hecho! Sin agobios y disfrutando cada partida y cada comida.`,
          ],
          emotion: 'conmovido',
          reaction: 'nuzzle',
          loveDelta: 5,
          moodDelta: 5,
          nextChainId: null,
          topicTag: 'progreso',
        }),
      },
      {
        id: 'reply_last_evo_push',
        tone: 'directo',
        category: 'recent',
        label: () => 'Hoy vamos a subir bastante',
        playerText: () => 'Pues hoy nos ponemos las pilas con misiones y juegos para subir más.',
        respond: (c) => ({
          variants: [
            `¡Esa energía me encanta! Yo estoy listísimo para sumar XP y monedas contigo.`,
            `¡A por ello! Que se note que hoy venimos con hambre de progreso.`,
            `¡Cuenta conmigo al cien por cien! Entre cuidados y minijuegos subimos seguro.`,
            `¡Vamos! En cuanto me veas listo en ${c.roomName} nos ponemos al lío.`,
            `Con esta determinación tuya, ${c.player}, vamos a volar en la barra de experiencia.`,
            `¡Hecho! Prometo darlo todo en cada reto de hoy.`,
          ],
          emotion: 'motivado',
          reaction: 'proud',
          loveDelta: 3,
          moodDelta: 5,
          nextChainId: null,
          topicTag: 'progreso',
        }),
      },
    ];
  }

  if (
    topic === 'estilo' ||
    text.includes('gorro') ||
    text.includes('gafas') ||
    text.includes('estilo') ||
    text.includes('autógrafo') ||
    text.includes('famoso')
  ) {
    return [
      {
        id: 'reply_last_style_swap',
        tone: 'curioso',
        category: 'recent',
        label: () => '¿Probamos otro conjunto luego?',
        playerText: () => 'Si quieres, luego pasamos por el armario y probamos otro conjunto chulo.',
        respond: () => ({
          variants: [
            `¡Síii! Me chifla probarme gorros y gafas contigo como si fuera una pasarela.`,
            `¡Vale! Aunque el look de ahora me encanta, siempre estoy listo para estrenar estilo.`,
            `A ver qué combinación loca o elegante se te ocurre ponerme luego.`,
            `¡Genial! Y si algún día desbloqueamos uno nuevo en la tienda lo celebramos.`,
            `Me encanta cuando me ayudas a elegir qué ponerme para cada ocasión.`,
            `¡Trato hecho! Tengo curiosidad por ver qué me queda mejor ahora.`,
          ],
          emotion: 'presumido',
          reaction: 'twirl',
          loveDelta: 4,
          moodDelta: 5,
          nextChainId: null,
          topicTag: 'estilo',
        }),
      },
      {
        id: 'reply_last_style_smile',
        tone: 'carinoso',
        category: 'recent',
        label: () => 'Es que todo te queda genial',
        playerText: () => 'La verdad es que pongas lo que te pongas estás genial igual.',
        respond: (c) => ({
          variants: [
            `¡Basta ya que me vas a hacer sonrojar del todo, ${c.player}!`,
            `Con esos cumplidos me subes la autoestima hasta las nubes.`,
            `¡Gracias! Saber que me ves tan bien me pone de un humor increíble.`,
            `El secreto es estar feliz y bien cuidado… eso brilla más que cualquier accesorio.`,
            `Aww, pues hoy voy a pasearme por ${c.roomName} todavía más contento.`,
            `Contigo diciéndome esas cosas me siento imparable.`,
          ],
          emotion: 'cariñoso',
          reaction: 'nuzzle',
          loveDelta: 5,
          moodDelta: 6,
          nextChainId: null,
          topicTag: 'estilo',
        }),
      },
    ];
  }

  if (
    topic === 'vinculo' ||
    topic === 'mimos' ||
    topic === 'afecto' ||
    topic === 'equipo' ||
    topic === 'gratitud' ||
    text.includes('quiero') ||
    text.includes('corazón') ||
    text.includes('equipo') ||
    text.includes('acurruc') ||
    text.includes('mimo')
  ) {
    return [
      {
        id: 'reply_last_bond_back',
        tone: 'carinoso',
        category: 'recent',
        label: () => 'Yo también te aprecio muchísimo',
        playerText: () => 'De verdad que no sabes lo feliz que me hace tenerte aquí conmigo.',
        respond: (c) => ({
          variants: [
            `¡Ay, ${c.player}… me acurruco contigo ahora mismo y no me suelto en un buen rato!`,
            `Escucharte decir eso hace que cada segundo aquí valga oro.`,
            `Somos el mejor equipo de la historia, y cada día que pasa lo confirmo más.`,
            `Me llenas el corazón de calorcito cuando hablas tan sincero conmigo.`,
            `No necesito nada más en el mundo que verte contento cuidando nuestra casita.`,
            `¡Y yo feliz de haber encontrado a alguien que me cuide con tanto cariño!`,
          ],
          emotion: 'enamorado',
          reaction: 'nuzzle',
          loveDelta: 6,
          moodDelta: 6,
          nextChainId: null,
          topicTag: 'vinculo',
        }),
      },
      {
        id: 'reply_last_bond_ask',
        tone: 'curioso',
        category: 'recent',
        label: () => '¿Qué es lo que más valoras de nosotros?',
        playerText: () => 'Dime, ¿qué es lo que más te gusta de nuestra amistad?',
        respond: (c) => ({
          variants: [
            `Que nunca me dejas solo de verdad: siempre vuelves a verme, hablar y cuidar de mí.`,
            `Que hasta en días simples en ${c.roomName} encontramos la forma de reírnos juntos.`,
            `La confianza total… contigo puedo estar alegre, cansado o gruñón y sigues ahí.`,
            `Cómo celebramos hasta los pequeños logros sin importar lo difícil que sea subir.`,
            `Que te acuerdas de mis gustos y decoras nuestra casa pensando en que esté a gusto.`,
            `Simplemente ser nosotros dos sin tener que fingir nada nunca, ${c.player}.`,
          ],
          emotion: 'conmovido',
          reaction: 'snuggle',
          loveDelta: 5,
          moodDelta: 5,
          nextChainId: null,
          topicTag: 'vinculo',
        }),
      },
    ];
  }

  if (
    topic === 'suenos' ||
    topic === 'lugar' ||
    topic === 'hogar' ||
    text.includes('sueñ') ||
    text.includes('viaje') ||
    text.includes('isla') ||
    text.includes('pradera') ||
    text.includes('mueble')
  ) {
    return [
      {
        id: 'reply_last_dream_yes',
        tone: 'curioso',
        category: 'recent',
        label: () => 'Ojalá algún día lo cumplamos',
        playerText: () => 'Suena precioso eso que cuentas… ojalá algún día podamos vivirlo tal cual.',
        respond: (c) => ({
          variants: [
            `¡Seguro que sí, ${c.player}! Mientras sigamos juntos todo llega a su debido tiempo.`,
            `Solo imaginarlo contigo ya me alegra muchísimo el día.`,
            `Aquí en ${c.roomName} ya estamos construyendo nuestro pequeño pedacito de ese sueño.`,
            `Me encanta compartir estos planes contigo, aunque de momento sea soñando despiertos.`,
            `¡Guárdalo en nuestra lista pendiente para cuando tengamos mil aventuras más!`,
            `Conociéndonos, seguro que terminamos viviendo cosas incluso mejores.`,
          ],
          emotion: 'soñador',
          reaction: 'sparkle',
          loveDelta: 5,
          moodDelta: 5,
          nextChainId: null,
          topicTag: 'suenos',
        }),
      },
      {
        id: 'reply_last_room_decor',
        tone: 'divertido',
        category: 'recent',
        label: () => 'Igual redecoramos un poco luego',
        playerText: () => '¿Y si luego movemos algún mueble o le damos otro aire a la casa?',
        respond: (c) => ({
          variants: [
            `¡Síii! Me encanta ver cómo cambias los muebles de sitio o de color, parece casa nueva.`,
            `¡Mientras me dejes espacio para saltar por el centro de ${c.roomName}, tú redecora libremente!`,
            `A mí me chiflan las lámparas y los rincones acogedores, así que apoyo la idea total.`,
            `¡Cambiar un poco el ambiente siempre refresca el ánimo!`,
            `A ver qué rincón se te ocurre mejorar primero, ¡tienes mejor ojo que yo!`,
            `Con el gusto que tienes seguro que queda todavía más bonito de lo que ya está.`,
          ],
          emotion: 'alegre',
          reaction: 'bounce',
          loveDelta: 4,
          moodDelta: 5,
          nextChainId: null,
          topicTag: 'hogar',
        }),
      },
    ];
  }

  // Universal direct contextual replies to ANY last pet message!
  return [
    {
      id: 'reply_last_tell_more',
      tone: 'curioso',
      category: 'recent',
      label: () => 'Cuéntame más sobre eso',
      playerText: () => 'Me ha llamado la atención eso que acabas de decir… cuéntame más.',
      respond: (c) => ({
        variants: [
          `¡Pues mira! En el fondo me pasa mucho aquí en ${c.roomName}: ${c.typeFlavor.quirk}.`,
          `Es que contigo me salen las palabras solas, ${c.player}. Se nota que me escuchas de verdad.`,
          `A veces pienso que en mi cabeza hay mil historias pequeñas esperando a que entres a preguntarme.`,
          `Lo digo en serio: cada día contigo noto algo nuevo sobre cómo nos entendemos mejor.`,
          `Si te soy sincero, me hace ilusión que te fijes justo en lo que acabo de soltar.`,
          `¡Hay tanto que contarte! Como el hecho de que me gusta cuando pasas tiempo aquí sin reloj.`,
        ],
        emotion: 'interesado',
        reaction: 'head_tilt',
        loveDelta: 4,
        moodDelta: 5,
        nextChainId: null,
        topicTag: 'charla',
      }),
    },
    {
      id: 'reply_last_warm_agree',
      tone: 'carinoso',
      category: 'recent',
      label: () => 'Me encanta oírte hablar así',
      playerText: () => 'En serio, me encanta cómo te expresas cuando hablamos así.',
      respond: (c) => ({
        variants: [
          `¡Ay, me vas a sacar los colores, ${c.player}! Contigo es muy fácil ser sincero.`,
          `Y a mí me encanta saber que siempre tienes un oído para mí en esta casa.`,
          `Gracias… a veces soy un poco trasto, pero contigo siempre intento decir lo que siento.`,
          `Qué bien se queda uno cuando la otra persona te escucha con tanta calma.`,
          `Prometo seguir contándote siempre todo lo que se me pase por la cabeza.`,
          `¡Pues prepárate porque mientras estés por aquí no me van a faltar temas contigo!`,
        ],
        emotion: 'cariñoso',
        reaction: 'nuzzle',
        loveDelta: 5,
        moodDelta: 5,
        nextChainId: null,
        topicTag: 'afecto',
      }),
    },
  ];
}

/**
 * Generates coherent, non-repetitive Beyond: Two Souls-style dialogue bubbles,
 * including direct reactive replies to what the Pokémon just said.
 */
export function getDialogueChoices(
  save: PetSave,
  toneFilter: DialogueToneFilter = 'all',
  rerollSeed = 0
): { choices: DialogueChoice[]; inFollowUp: boolean } {
  const ctx = buildContext(save);
  const activeChainId = save.chatMemory?.activeChainId || null;
  const lastSnippet = getLastPetSnippet(save);

  if (activeChainId && toneFilter === 'all' && FOLLOWUP_CHAINS[activeChainId]) {
    const chainDefs = FOLLOWUP_CHAINS[activeChainId];
    return {
      inFollowUp: true,
      choices: chainDefs.slice(0, 4).map((def) => ({
        id: def.id,
        label: def.label(ctx),
        playerText: def.playerText(ctx),
        tone: def.tone,
        chainId: activeChainId,
        replyToSnippet: lastSnippet?.short,
        category: 'followup',
      })),
    };
  }

  const directDefsAll = buildDirectReplyDefs(save);
  const recentIds = new Set((save.chatMemory?.recentChoiceIds || []).slice(-10));
  const matchingDirectDefs = directDefsAll.filter(
    (d) =>
      !recentIds.has(d.id) &&
      (toneFilter === 'all' || d.tone === toneFilter)
  );
  const fallbackDirect =
    matchingDirectDefs.length > 0
      ? matchingDirectDefs
      : toneFilter === 'all'
      ? directDefsAll.slice(0, 1)
      : directDefsAll.filter((d) => d.tone === toneFilter).slice(0, 1);

  const directChoices: DialogueChoice[] = fallbackDirect.slice(0, 2).map((def) => ({
    id: def.id,
    label: def.label(ctx),
    playerText: def.playerText(ctx),
    tone: def.tone,
    chainId: null,
    replyToSnippet: lastSnippet?.short,
    category: def.category,
  }));

  const eligible = ROOT_CHOICES.filter((def) => {
    if (def.when && !def.when(ctx)) return false;
    if (toneFilter !== 'all' && def.tone !== toneFilter) return false;
    return true;
  });

  const pool = eligible.length >= 3 ? eligible : ROOT_CHOICES.filter((d) => !d.when || d.when(ctx));

  // Score each option: high contextual priority + freshness + deterministic shuffle per rerollSeed
  const scored = pool.map((def) => {
    const basePrio = def.priority ? def.priority(ctx) : 55;
    const recentPenalty = recentIds.has(def.id) ? -45 : 0;
    const jitter =
      (hashStr(`${def.id}:${rerollSeed}:${save.chatHistory.length}:${save.room}`) % 29) - 14;
    return { def, score: basePrio + recentPenalty + jitter };
  });

  scored.sort((a, b) => b.score - a.score);

  const rootTargetCount = directChoices.length > 0 ? 3 : 4;
  const picked: ChoiceDef[] = [];
  const usedTones = new Set<DialogueTone>(directChoices.map((c) => c.tone));

  if (toneFilter === 'all') {
    for (const item of scored) {
      if (picked.length >= rootTargetCount) break;
      if (!usedTones.has(item.def.tone)) {
        picked.push(item.def);
        usedTones.add(item.def.tone);
      }
    }
  }

  for (const item of scored) {
    if (picked.length >= rootTargetCount) break;
    if (!picked.some((p) => p.id === item.def.id)) {
      picked.push(item.def);
    }
  }

  const rootChoices: DialogueChoice[] = picked.map((def) => ({
    id: def.id,
    label: def.label(ctx),
    playerText: def.playerText(ctx),
    tone: def.tone,
    chainId: null,
    category: def.category,
  }));

  return {
    inFollowUp: false,
    choices: [...directChoices, ...rootChoices],
  };
}

/**
 * Resolves a player's selected dialogue choice into a 100% coherent, personality-aware,
 * state-aware Pokémon reply with updated conversation memory & active follow-up chain.
 */
function toPetEmotion(raw: string): PetEmotion {
  const key = raw.toLowerCase();
  if (key.includes('hamb') || key.includes('sed')) return 'hungry';
  if (key.includes('suen') || key.includes('soñ') || key.includes('cans') || key.includes('tranquil')) return 'sleepy';
  if (key.includes('enoj') || key.includes('molest') || key.includes('dol') || key.includes('trist') || key.includes('serio') || key.includes('grump')) return 'grumpy';
  if (key.includes('timid') || key.includes('vergu') || key.includes('vergü') || key.includes('sonroj')) return 'shy';
  if (key.includes('suci') || key.includes('mess')) return 'messy';
  if (key.includes('curio') || key.includes('intrig')) return 'curious';
  if (key.includes('pens') || key.includes('reflex') || key.includes('sincer') || key.includes('profund')) return 'thoughtful';
  if (key.includes('emocion') || key.includes('orgull') || key.includes('motiv') || key.includes('entusias') || key.includes('compet')) return 'excited';
  if (key.includes('brom') || key.includes('juguet') || key.includes('travi') || key.includes('picar') || key.includes('pícar')) return 'playful';
  if (key.includes('cari') || key.includes('amor') || key.includes('conmov') || key.includes('tiern') || key.includes('mim')) return 'affectionate';
  return 'happy';
}

export function resolveDialogueChoice(
  save: PetSave,
  choice: DialogueChoice
): DialogueReplyResult {
  const ctx = buildContext(save);
  const directDefs = buildDirectReplyDefs(save);
  const def =
    ALL_CHOICE_DEFS.get(choice.id) ||
    directDefs.find((d) => d.id === choice.id);

  const prevMemory: LocalChatMemory = {
    recentReplyKeys: save.chatMemory?.recentReplyKeys || [],
    recentUserMessages: save.chatMemory?.recentUserMessages || [],
    recentChoiceIds: save.chatMemory?.recentChoiceIds || [],
    activeChainId: save.chatMemory?.activeChainId ?? null,
    lastTopic: save.chatMemory?.lastTopic ?? null,
    pendingQuestion: save.chatMemory?.pendingQuestion ?? null,
    playerLikes: save.chatMemory?.playerLikes || [],
    lastPlayerMood: save.chatMemory?.lastPlayerMood ?? null,
  };

  if (!def) {
    return {
      playerText: choice.playerText,
      reply: `Te escucho siempre, ${ctx.player}. Me gusta pasar este rato contigo.`,
      emotion: 'happy',
      reaction: 'head_tilt',
      loveDelta: 2,
      moodDelta: 2,
      nextMemory: {
        ...prevMemory,
        activeChainId: null,
      },
    };
  }

  const outcome = def.respond(ctx);
  const picked = pickFreshVariant(outcome.variants, def.id, prevMemory.recentReplyKeys);

  const nextMemory: LocalChatMemory = {
    ...prevMemory,
    recentReplyKeys: [...prevMemory.recentReplyKeys, picked.key].slice(-96),
    recentUserMessages: [...(prevMemory.recentUserMessages || []), choice.playerText].slice(-12),
    recentChoiceIds: [...(prevMemory.recentChoiceIds || []), choice.id].slice(-24),
    activeChainId: outcome.nextChainId ?? null,
    lastTopic: outcome.topicTag,
  };

  return {
    playerText: choice.playerText,
    reply: picked.text,
    emotion: toPetEmotion(outcome.emotion),
    reaction: outcome.reaction,
    loveDelta: outcome.loveDelta,
    moodDelta: outcome.moodDelta,
    nextMemory,
  };
}
