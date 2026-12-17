import { getEvolutionTargets } from '../game/evolutions';
import {
  BIOME_BY_ID,
  FOOD_BY_ID,
  getDayPeriod,
  getEvolutionRequiredLevel,
  MINIGAMES_CATALOG,
  PET_CLOTHING_BY_ID,
  ROOM_INFO,
} from './catalog';
import { countClaimableMissions } from './missions';
import { getSpeciesInfo } from './store';
import type { LocalChatMemory, PetEmotion, PetReaction, PetSave } from './types';

export interface LocalChatReply {
  reply: string;
  emotion: PetEmotion;
  reaction: PetReaction;
  nextMemory: LocalChatMemory;
}

type VoiceArchetype =
  | 'travieso'
  | 'chispeante'
  | 'sereno'
  | 'dulce'
  | 'mistico'
  | 'firme'
  | 'curioso';

function normalizeText(raw: string): string {
  return raw
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/(.)\1{2,}/g, '$1$1')
    .replace(/[¿?¡!.,;:()"""'']/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function hasAny(norm: string, patterns: string[]): boolean {
  for (const p of patterns) {
    if (p.includes(' ')) {
      if (norm.includes(p)) return true;
    } else {
      const re = new RegExp(`(^|\\s)${p}(\\s|$)`);
      if (re.test(norm)) return true;
    }
  }
  return false;
}

function getArchetype(types: string[]): VoiceArchetype {
  if (types.includes('fantasma') || types.includes('siniestro')) return 'travieso';
  if (types.includes('electrico') || types.includes('fuego')) return 'chispeante';
  if (types.includes('psiquico') || types.includes('dragon')) return 'mistico';
  if (types.includes('hada') || types.includes('normal')) return 'dulce';
  if (types.includes('agua') || types.includes('planta') || types.includes('hielo')) return 'sereno';
  if (types.includes('lucha') || types.includes('roca') || types.includes('acero') || types.includes('tierra')) {
    return 'firme';
  }
  return 'curioso';
}

function pickFresh(
  memory: LocalChatMemory,
  groupKey: string,
  candidates: string[]
): { text: string; key: string } {
  const recent = new Set(memory.recentReplyKeys);
  const indexed = candidates.map((text, i) => ({ text, key: `${groupKey}_${i}` }));
  const fresh = indexed.filter((item) => !recent.has(item.key));
  const pool = fresh.length > 0 ? fresh : indexed;
  return pool[Math.floor(Math.random() * pool.length)];
}

function rememberReply(
  memory: LocalChatMemory,
  key: string,
  rawUserMessage: string,
  patch?: Partial<LocalChatMemory>
): LocalChatMemory {
  const nextKeys = [...memory.recentReplyKeys.filter((k) => k !== key), key].slice(-24);
  const cleanedUser = rawUserMessage.trim().slice(0, 90);
  const prevMsgs = memory.recentUserMessages || [];
  const nextMsgs = cleanedUser ? [...prevMsgs, cleanedUser].slice(-6) : prevMsgs;
  return {
    ...memory,
    ...patch,
    recentReplyKeys: nextKeys,
    recentUserMessages: nextMsgs,
  };
}

function trySolveMath(norm: string): string | null {
  const match = norm.match(/(\d+)\s*(\+|mas|-|menos|\*|x|por|\/|entre)\s*(\d+)/);
  if (!match) return null;
  const a = Number(match[1]);
  const op = match[2];
  const b = Number(match[3]);
  if (!Number.isFinite(a) || !Number.isFinite(b) || a > 99999 || b > 99999) return null;

  let res: number | null = null;
  if (op === '+' || op === 'mas') res = a + b;
  else if (op === '-' || op === 'menos') res = a - b;
  else if (op === '*' || op === 'x' || op === 'por') res = a * b;
  else if ((op === '/' || op === 'entre') && b !== 0) res = Math.round((a / b) * 100) / 100;

  if (res === null) return null;
  return String(res);
}

function tryExtractChoice(raw: string): [string, string] | null {
  const clean = raw.replace(/[¿?¡!]/g, '').trim();
  const m = clean.match(/(?:prefieres|eliges|te gusta m[aá]s|mejor|entre)\s+([^,?]+?)\s+o\s+([^,?]+)$/i);
  if (!m) return null;
  const a = m[1].replace(/^(el|la|un|una)\s+/i, '').trim();
  const b = m[2].replace(/^(el|la|un|una)\s+/i, '').trim();
  if (a.length < 2 || b.length < 2 || a.length > 28 || b.length > 28) return null;
  if (a.split(' ').length > 4 || b.split(' ').length > 4) return null;
  return [a, b];
}

function tryExtractLike(raw: string): string | null {
  const m = raw.match(/(?:me gusta(?:n)?|me encanta(?:n)?|adoro|mi (?:\w+) favorito es)\s+([^.,!?]{2,32})/i);
  if (!m) return null;
  const thing = m[1].trim().replace(/^(mucho|muchísimo|bastante)\s+/i, '').trim();
  if (thing.length < 2 || /^(que|cuando|si|porque|como)\b/i.test(thing)) return null;
  return thing;
}

function getMoodHintTail(save: PetSave, skipCategory?: string): string {
  if (save.isSleeping) return '';
  if (skipCategory !== 'poop' && save.poops.length >= 2) {
    return ' Por cierto, toca limpiar el suelo antes de que huela peor.';
  }
  if (skipCategory !== 'food' && save.stats.hunger < 22) {
    return ' Eso sí, me rugen bastante las tripas…';
  }
  if (skipCategory !== 'drink' && save.stats.thirst < 22) {
    return ' Y me vendría genial un trago de agua fresquita.';
  }
  if (skipCategory !== 'hygiene' && save.stats.hygiene < 24) {
    return ' Además creo que ya me hace falta un buen baño.';
  }
  if (skipCategory !== 'sleep' && save.stats.energy < 18) {
    return ' Aunque ya se me están cerrando los ojos de sueño…';
  }
  return '';
}

function getOwnedFoodSample(save: PetSave, kind?: 'comida' | 'bebida'): string | null {
  for (const [id, qty] of Object.entries(save.inventory)) {
    if (qty <= 0) continue;
    const item = FOOD_BY_ID.get(id);
    if (!item) continue;
    if (!kind || item.kind === kind) return item.name;
  }
  return null;
}

const TOPIC_LABELS: Record<string, string> = {
  food: 'comida',
  drink: 'bebidas',
  hygiene: 'el baño y la limpieza',
  sleep: 'dormir y descansar',
  play: 'los minijuegos',
  affection: 'mimos y cariño',
  empathy: 'cómo te sentías hoy',
  clothes: 'la ropa y accesorios',
  decor: 'la decoración de la casa',
  shop: 'las monedas y la tienda',
  evolution: 'mi nivel y evolución',
  missions: 'las misiones',
  joke: 'chistes',
};

/**
 * 100% Local, Natural, Zero-Nonsense Conversational Engine for PokéMate.
 * - Zero external APIs, zero Gemini keys, instant replies.
 * - Strictly bans robotic keyword-echo templates ("Sobre '...'", "Qué curioso lo de '...'").
 * - Answers direct questions, meta-complaints, memory checks, and player distress FIRST.
 */
export function generateLocalPetReply(save: PetSave, rawMessage: string): LocalChatReply {
  const sp = getSpeciesInfo(save.dex);
  const arch = getArchetype(sp.types);
  const mem: LocalChatMemory = save.chatMemory || {
    recentReplyKeys: [],
    lastTopic: null,
    pendingQuestion: null,
    playerLikes: [],
    lastPlayerMood: null,
    recentUserMessages: [],
  };

  const norm = normalizeText(rawMessage);
  const player = save.playerName.trim() || 'compi';
  const nick = save.nickname;
  const room = ROOM_INFO[save.room];
  const biome = BIOME_BY_ID.get(save.gardenBiome);
  const period = getDayPeriod();

  const isGrumpy =
    !save.isSleeping &&
    (save.stats.hunger < 22 ||
      save.stats.thirst < 22 ||
      save.stats.mood < 25 ||
      save.poops.length >= 3);
  const isVeryWarm = !isGrumpy && save.stats.love >= 74 && save.stats.mood >= 70;
  const isNeglected = !save.isSleeping && save.stats.love < 30;
  const isTired = save.stats.energy < 30;

  const wornNames = Object.values(save.equippedClothing)
    .filter((id): id is string => Boolean(id))
    .map((id) => PET_CLOTHING_BY_ID.get(id)?.name)
    .filter((n): n is string => Boolean(n));

  const finish = (
    group: string,
    options: string[],
    emotion: PetEmotion,
    reaction: PetReaction,
    topic: string,
    opts?: {
      extraMem?: Partial<LocalChatMemory>;
      skipHint?: string;
      noFiller?: boolean;
    }
  ): LocalChatReply => {
    const picked = pickFresh(mem, group, options);
    let reply = picked.text;

    if (save.isSleeping && topic !== 'sleep') {
      reply = `*murmura medio dormido* ${reply} Zzz…`;
    } else if (!opts?.noFiller && Math.random() < 0.28) {
      reply += getMoodHintTail(save, opts?.skipHint);
    }

    return {
      reply,
      emotion: save.isSleeping ? 'sleepy' : emotion,
      reaction: save.isSleeping ? 'sleepy' : reaction,
      nextMemory: rememberReply(mem, picked.key, rawMessage, {
        lastTopic: topic,
        pendingQuestion: null,
        ...(opts?.extraMem || {}),
      }),
    };
  };

  // =====================================================================
  // PRIORITY 1: META-COMPLAINTS & CONFUSION ("¿por qué me respondes así?", "no me entiendes")
  // =====================================================================
  if (
    hasAny(norm, [
      'por que me respondes asi', 'porque me respondes asi', 'por que respondes asi',
      'no me entiendes', 'no entiendes nada', 'respondes mal', 'no tiene sentido',
      'que dices', 'de que hablas', 'hablas raro', 'estas roto', 'eres un bot',
      'eres tonto', 'vaya respuesta', 'que respuesta', 'no contestas', 'no me haces caso',
      'respondes tonterias', 'dices tonterias', 'no te enteras',
    ])
  ) {
    return finish(
      'meta_clarify',
      [
        `Tienes razón, ${player}, perdona si me he liado antes. A veces mi cabecita de ${sp.name} se despista. Dime claro qué te apetece hacer o de qué quieres hablar y te escucho de verdad.`,
        `Perdona, ${player}, me expresé fatal. No quería sonar raro contigo. Cuéntame bien qué tienes en mente o qué necesitas ahora.`,
        `Ups, mea culpa… se me cruzó el cable un momento. Pregúntame directo lo que quieras saber —cómo estoy, qué hemos hecho, si jugamos o cómo te ha ido el día— y te respondo al grano.`,
      ],
      'shy',
      'wiggle',
      'meta',
      { noFiller: true }
    );
  }

  // =====================================================================
  // PRIORITY 2: DIRECT MEMORY QUESTIONS ("¿tienes memoria?", "¿me recuerdas?", "¿qué sabes de mí?")
  // =====================================================================
  if (
    hasAny(norm, [
      'tienes memoria', 'tienes buena memoria', 'te acuerdas de mi', 'me recuerdas',
      'que recuerdas', 'que sabes de mi', 'de que hablamos', 'de que estabamos hablando',
      'recuerdas lo que', 'te acuerdas de lo que', 'guardas memoria', 'recordar cosas',
    ])
  ) {
    const details: string[] = [];
    if (save.playerName.trim()) details.push(`que te llamas ${save.playerName.trim()}`);
    if (mem.playerLikes.length > 0) {
      details.push(
        mem.playerLikes.length === 1
          ? `que te gusta ${mem.playerLikes[0]}`
          : `que te gustan ${mem.playerLikes.slice(0, 2).join(' y ')}`
      );
    }
    if (mem.lastTopic && TOPIC_LABELS[mem.lastTopic]) {
      details.push(`que hace un momento hablábamos de ${TOPIC_LABELS[mem.lastTopic]}`);
    }
    if (save.lastAction) {
      details.push(`que lo último que hicimos fue que ${save.lastAction}`);
    }
    if (mem.lastPlayerMood === 'distressed') {
      details.push('que hoy estabas pasando un rato pesado');
    }

    const summary =
      details.length > 0
        ? `Sí que tengo memoria, ${player}: recuerdo ${details.slice(0, 3).join(', ')}. Además siempre sé en qué sala estamos, cuánto hemos jugado y cómo me cuidas.`
        : `Sí tengo memoria, ${player}, aunque todavía estamos conociéndonos: recuerdo que lo último fue que ${save.lastAction} y que ahora estamos en ${room.contextName}. Si me cuentas cosas que te gustan, me las quedo guardadas.`;

    return finish(
      'direct_memory',
      [
        summary,
        details.length > 0
          ? `Claro que me acuerdo: tengo presente ${details.slice(0, 2).join(' y ')}. No lo sé todo del mundo, pero lo que hablamos aquí y lo que hacemos juntos sí lo guardo.`
          : `Sí, guardo memoria de lo que me cuentas y de lo que hacemos juntos. Ahora mismo recuerdo que ${save.lastAction}. ¡Prueba a decirme algo que te guste y verás cómo me acuerdo!`,
      ],
      'thoughtful',
      'sparkle',
      'memory',
      { noFiller: true }
    );
  }

  // =====================================================================
  // PRIORITY 3: STRONG PLAYER DISTRESS / FATIGUE / BAD DAY (REAL EMPATHY FIRST!)
  // =====================================================================
  const isPlayerDistressed = hasAny(norm, [
    'estoy jodido', 'estoy jodida', 'jodido', 'jodida', 'hecho polvo', 'hecha polvo',
    'estoy fatal', 'fatal', 'estoy muy mal', 'estoy mal', 'me siento mal', 'mal dia',
    'dia de mierda', 'que mierda', 'una mierda', 'de bajon', 'bajon', 'estoy triste',
    'muy triste', 'deprimido', 'deprimida', 'agobiado', 'agobiada', 'estresado', 'estresada',
    'ansiedad', 'me duele', 'estoy harto', 'estoy harta', 'no puedo mas', 'me quiero morir',
    'estoy solo', 'estoy sola', 'he tenido un mal dia', 'todo mal',
  ]);
  const isPlayerExhausted =
    hasAny(norm, ['estoy cansado', 'estoy cansada', 'estoy agotado', 'estoy agotada', 'reventado', 'reventada', 'sin fuerzas']) ||
    ((norm === 'cansado' || norm === 'cansada' || norm === 'agotado' || norm === 'agotada' || norm === 'mal') && norm.split(' ').length <= 3);

  if (isPlayerDistressed) {
    return finish(
      'empathy_distress',
      [
        `Hostia, ${player}… siento mucho que estés pasando por eso. No hace falta que pongas buena cara aquí conmigo; si quieres desahogarte o simplemente quedarte un rato tranquilo, me quedo pegado a ti.`,
        `Vaya, ${player}… qué duro cuando el día pesa tanto. Ojalá pudiera quitarte el peso de encima de verdad. Tómate un respiro, bebe un poco de agua y, si te apetece distraer la cabeza un minuto, aquí me tienes.`,
        `Te abrazo fuerte desde aquí, ${player}. Cuando uno está así de tocado todo cuesta el doble. No te exijas demasiado hoy, ve paso a paso; yo me quedo acompañándote.`,
        `Lo siento un montón, ${player}. Hay días que simplemente son una basura y agotan. Si quieres contarme qué te tiene así o prefieres desconectar sin pensar en nada, estoy contigo.`,
      ],
      'affectionate',
      'hearts',
      'empathy',
      { extraMem: { lastPlayerMood: 'distressed' }, noFiller: true }
    );
  }

  if (isPlayerExhausted) {
    return finish(
      'empathy_tired',
      [
        `Normal que estés agotado, ${player}… cuando el cuerpo pide pausa hay que hacerle caso. Descansa un poco, apoya la espalda y no te metas más presión hoy.`,
        `Uf, suena a que llevas demasiada tralla encima, ${player}. Si puedes, desconecta un rato y descansa bien; aquí no hay prisa por nada.`,
        `Te entiendo perfectamente, ${player}. A veces lo único que apetece es tirarse y no pensar en nada. Quédate a tu ritmo, yo te hago compañía en silencio si hace falta.`,
      ],
      'affectionate',
      'calm',
      'empathy',
      { extraMem: { lastPlayerMood: 'tired' }, noFiller: true }
    );
  }

  if (hasAny(norm, ['estoy aburrido', 'estoy aburrida', 'que aburrimiento', 'me aburro'])) {
    const randomGame = MINIGAMES_CATALOG[Math.floor(Math.random() * MINIGAMES_CATALOG.length)];
    return finish(
      'empathy_bored',
      [
        `¡Pues eso tiene arreglo rápido, ${player}! Podemos echar una partida a ${randomGame.title}, redecorar la casa cambiando colores de muebles o ver qué misiones nos faltan hoy.`,
        `Si te aburres, ¡ponme a prueba! Pregúntame un acertijo, hazme elegir entre dos cosas o vamos a superar récords en ${randomGame.title}.`,
      ],
      'playful',
      'bounce',
      'play',
      { extraMem: { pendingQuestion: 'play_invite', lastPlayerMood: 'bored' }, noFiller: true }
    );
  }

  // =====================================================================
  // PRIORITY 4: REAL-WORLD CLOCK / DATE QUESTIONS
  // =====================================================================
  if (hasAny(norm, ['que hora es', 'hora es', 'dime la hora', 'que dia es', 'que fecha es'])) {
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    const dayStr = now.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' });
    return finish(
      'clock_date',
      [
        `Ahora mismo son las ${hh}:${mm}, hoy es ${dayStr}. Como nuestro tiempo va a ritmo real, la ${period} se nota también por la ventana.`,
        `Son las ${hh}:${mm} del ${dayStr}, ${player}. Me gusta que aquí el reloj vaya igual que en tu mundo.`,
      ],
      'curious',
      'calm',
      'time',
      { noFiller: true }
    );
  }

  // =====================================================================
  // PRIORITY 5: MISSIONS / HOW-TO / CAPABILITIES
  // =====================================================================
  if (hasAny(norm, ['misiones', 'mision', 'diarias', 'semanales', 'como consigo monedas', 'ganar monedas', 'que puedes hacer', 'como funciona'])) {
    const claimable = countClaimableMissions(save);
    if (hasAny(norm, ['misiones', 'mision', 'diarias', 'semanales'])) {
      return finish(
        'missions_info',
        [
          claimable > 0
            ? `¡Tienes ${claimable} ${claimable === 1 ? 'misión lista' : 'misiones listas'} para reclamar! Toca el icono del trofeo arriba a la derecha para cobrar monedas y XP.`
            : `En el icono del trofeo de arriba tienes Misiones Diarias, Semanales y Generales. Completarlas da un buen empujón de monedas y experiencia.`,
        ],
        'excited',
        'sparkle',
        'missions',
        { noFiller: true }
      );
    }
    return finish(
      'help_info',
      [
        `Para conseguir monedas y subir de nivel lo mejor es jugar en la pestaña de Juegos, reclamar las Misiones Diarias y Semanales en el trofeo de arriba y cuidarme bien cada día.`,
        `Puedes charlar conmigo, darme de comer y beber en Cocina, bañarme, jugar a 8 minijuegos y comprar ropa, paredes o muebles pintables en la pestaña Tienda.`,
      ],
      'happy',
      'bounce',
      'missions',
      { noFiller: true }
    );
  }

  // =====================================================================
  // PRIORITY 6: PERSONAL LIKES EXTRACTION ("me gusta X" / "me encanta X")
  // =====================================================================
  const likedThing = tryExtractLike(rawMessage);
  if (likedThing && !hasAny(norm, ['te gusta', 'gustaria'])) {
    const nextLikes = [likedThing, ...mem.playerLikes.filter((l) => l !== likedThing)].slice(0, 8);
    return finish(
      'remember_like',
      [
        `¡Me lo guardo en la memoria, ${player}! Así que te gusta ${likedThing}. Qué bien ir conociendo tus gustos de verdad.`,
        `¿En serio te encanta ${likedThing}? Apuntadísimo queda, ${player}, no se me va a olvidar.`,
        `Mmm, ${likedThing} suena súper bien. ¡Cada charla te conozco un poquito mejor, ${player}!`,
      ],
      'curious',
      'sparkle',
      'player_like',
      { extraMem: { playerLikes: nextLikes }, noFiller: true }
    );
  }

  // =====================================================================
  // PRIORITY 7: YES / NO FOLLOW-UP TO PENDING QUESTION
  // =====================================================================
  if (mem.pendingQuestion) {
    const isYes = hasAny(norm, ['si', 'vale', 'claro', 'venga', 'por supuesto', 'obvio', 'dale', 'vamos', 'sii']);
    const isNo = hasAny(norm, ['no', 'nop', 'paso', 'luego', 'ahora no', 'tampoco', 'ni hablar']);
    if ((isYes || isNo) && norm.split(' ').length <= 5) {
      if (mem.pendingQuestion === 'play_invite') {
        return isYes
          ? finish(
              'followup_play_yes',
              [
                `¡Genial! Abre la pestaña de Juegos cuando quieras y vamos a por monedas y récord nuevo.`,
                `¡Así me gusta, ${player}! A ver qué minijuego elegimos hoy.`,
              ],
              'excited',
              'bounce',
              'play',
              { noFiller: true }
            )
          : finish(
              'followup_play_no',
              [
                `Sin problema, ${player}. Aquí en ${room.contextName} contigo de tranqui también se está genial.`,
                `Vale, lo dejamos para luego. Me vale con pasar un rato contigo aquí.`,
              ],
              'happy',
              'calm',
              'play',
              { noFiller: true }
            );
      }
      if (mem.pendingQuestion === 'snack_invite') {
        return isYes
          ? finish(
              'followup_snack_yes',
              [
                `¡Síii! Pásate por la Cocina cuando puedas, ¡que ya me estoy relamiendo!`,
                `¡Qué alegría me das, ${player}! Prometo no dejar ni una miga.`,
              ],
              'happy',
              'bounce',
              'food',
              { skipHint: 'food', noFiller: true }
            )
          : finish(
              'followup_snack_no',
              [
                `Bueno, aguantaré un poquito más entonces… pero acuérdate de mí luego, ¿eh?`,
                `Vale, esperaré con paciencia… aunque mi tripa opine distinto.`,
              ],
              'hungry',
              'wiggle',
              'food',
              { skipHint: 'food', noFiller: true }
            );
      }
      if (mem.pendingQuestion === 'joke_invite') {
        return isYes
          ? finish(
              'followup_joke_yes',
              [
                `¿Qué hace un Pokémon en la cocina con un gorro de chef? ¡Un plato "súper eficaz"! Jeje.`,
                `¿Por qué nunca le presto monedas a un Meowth? ¡Porque siempre dice "día de pago" y se las queda!`,
              ],
              'playful',
              'giggle',
              'joke',
              { noFiller: true }
            )
          : finish(
              'followup_joke_no',
              [
                `Jaja, vale, me guardo mis chistes malos para otro momento.`,
                `Entendido, hoy toca charla seria… bueno, todo lo serio que puede ser un ${sp.name}.`,
              ],
              'playful',
              'calm',
              'joke',
              { noFiller: true }
            );
      }
      if (mem.pendingQuestion === 'day_check') {
        return isYes
          ? finish(
              'followup_day_yes',
              [
                `¡Me alegro muchísimo, ${player}! Da gusto saber que te va bien esta ${period}.`,
                `¡Qué bien! Ojalá siga así todo el día.`,
              ],
              'affectionate',
              'hearts',
              'daily',
              { noFiller: true }
            )
          : finish(
              'followup_day_no',
              [
                `Vaya, ${player}… siento que hoy no esté siendo tu mejor día. Aquí tienes a ${nick} para hacerte compañía sin pedirte nada.`,
                `Entonces tómate un respiro conmigo. Si quieres contarme qué pasa o simplemente desconectar, aquí estoy.`,
              ],
              'affectionate',
              'hearts',
              'empathy',
              { extraMem: { lastPlayerMood: 'distressed' }, noFiller: true }
            );
      }
    }
  }

  // =====================================================================
  // PRIORITY 8: SIMPLE MATH & CHOICE QUESTIONS
  // =====================================================================
  const mathAns = trySolveMath(norm);
  if (mathAns !== null) {
    return finish(
      'math',
      [
        `Da ${mathAns}. Puede que sea un ${sp.name}, pero el cálculo mental no se me escapa.`,
        `¡${mathAns}! Y sin sacar calculadora, ${player}.`,
      ],
      'excited',
      'sparkle',
      'math',
      { noFiller: true }
    );
  }

  const choice = tryExtractChoice(rawMessage);
  if (choice && (rawMessage.includes('?') || hasAny(norm, ['prefieres', 'eliges', 'mejor', 'gusta mas']))) {
    const [optA, optB] = choice;
    const pickFirst = (save.dex + norm.length) % 2 === 0;
    const chosen = pickFirst ? optA : optB;
    const other = pickFirst ? optB : optA;
    return finish(
      'choice',
      [
        `Me quedo con ${chosen}, aunque ${other} tampoco está nada mal. ¿Tú cuál elegirías?`,
        `Hoy voto por ${chosen}. Mi instinto de ${sp.name} rara vez falla con eso.`,
      ],
      'thoughtful',
      'wiggle',
      'choice',
      { noFiller: true }
    );
  }

  // =====================================================================
  // PRIORITY 9: GREETINGS & FAREWELLS
  // =====================================================================
  if (hasAny(norm, ['hola', 'buenos dias', 'buenas tardes', 'buenas noches', 'buenas', 'hey', 'ey', 'holi', 'saludos', 'que onda'])) {
    if (isGrumpy) {
      return finish(
        'greet_grumpy',
        [
          `Hola, ${player}… me alegra verte, aunque hoy estoy un poco chafado y necesito algo de cuidado.`,
          `Buenas, ${player}. Justo te echaba de menos porque no estoy en mi mejor momento.`,
        ],
        'grumpy',
        'grumpy',
        'greeting'
      );
    }
    if (isVeryWarm) {
      return finish(
        'greet_warm',
        [
          `¡Hola, ${player}! Qué alegría verte esta ${period}. ¿Qué tal te está yendo el día?`,
          `¡Holi, ${player}! Aquí estaba esperándote en ${room.contextName}. ¿Cómo va todo hoy?`,
        ],
        'affectionate',
        'hearts',
        'greeting',
        { extraMem: { pendingQuestion: 'day_check' } }
      );
    }
    return finish(
      'greet_normal',
      [
        `¡Hola, ${player}! Buena ${period} por ${room.contextName}. ¿Qué tal llevas el día?`,
        `¡Ey, ${player}! Qué bien que te pases a charlar un rato conmigo. ¿Todo bien?`,
      ],
      'happy',
      'bounce',
      'greeting',
      { extraMem: { pendingQuestion: 'day_check' } }
    );
  }

  if (hasAny(norm, ['adios', 'chao', 'hasta luego', 'me voy', 'nos vemos', 'hasta pronto', 'bye'])) {
    return finish(
      'farewell',
      [
        `¡Hasta luego, ${player}! Cuídate mucho, aquí te espero cuando vuelvas.`,
        `¡Nos vemos pronto, ${player}! Me quedo vigilando ${room.contextName} hasta que regreses.`,
      ],
      'affectionate',
      'wiggle',
      'farewell',
      { noFiller: true }
    );
  }

  // =====================================================================
  // PRIORITY 10: DIRECT STATUS ("¿cómo estás?", "¿qué necesitas?", "¿qué te pasa?")
  // =====================================================================
  if (
    hasAny(norm, [
      'como estas', 'que tal', 'como te sientes', 'que necesitas', 'te falta algo',
      'estas bien', 'todo bien', 'como vas', 'que te pasa',
    ])
  ) {
    const urgencies: string[] = [];
    if (save.stats.hunger < 42) urgencies.push('tengo bastante hambre');
    if (save.stats.thirst < 42) urgencies.push('tengo mucha sed');
    if (save.poops.length > 0) {
      urgencies.push(
        save.poops.length === 1
          ? 'hay una caca en el suelo que me da bastante apuro'
          : 'hay varias cacas sin recoger por el suelo'
      );
    }
    if (save.stats.hygiene < 42) urgencies.push('necesito un baño con espuma');
    if (save.stats.energy < 34) urgencies.push('estoy con bastante sueño');
    if (save.stats.love < 38) urgencies.push('echo en falta unos mimos tuyos');

    if (urgencies.length > 0) {
      const joined = urgencies.slice(0, 2).join(' y ');
      return finish(
        'status_needs',
        [
          `Sinceramente, ${player}, ${joined}. Si me echas una mano con eso me vengo arriba enseguida.`,
          `Un poco regular ahora mismo: ${joined}. Por lo demás, contento de verte por aquí.`,
        ],
        save.stats.hunger < 35 ? 'hungry' : save.poops.length > 0 ? 'messy' : 'grumpy',
        'wiggle',
        'status',
        { skipHint: 'food', noFiller: true }
      );
    }

    if (isVeryWarm) {
      return finish(
        'status_great',
        [
          `¡Estoy genial, ${player}! Súper a gusto aquí en ${room.contextName} y feliz después de que ${save.lastAction}. ¿Y tú qué tal llevas el día?`,
          `¡De maravilla! Tengo energía, cero quejas y muchas ganas de pasar el rato contigo. ¿Cómo estás tú?`,
        ],
        'excited',
        'hearts',
        'status',
        { extraMem: { pendingQuestion: 'day_check' }, noFiller: true }
      );
    }

    return finish(
      'status_ok',
      [
        `Muy bien, ${player}, tranquilo por ${room.contextName}. Lo último fue que ${save.lastAction} y me sentó genial. ¿Y tú cómo vas?`,
        `Bastante a gusto, la verdad. Todo en orden por aquí. ¿Te apetece jugar un rato o prefieres charlar?`,
      ],
      'happy',
      'bounce',
      'status',
      { extraMem: { pendingQuestion: 'play_invite' }, noFiller: true }
    );
  }

  // =====================================================================
  // PRIORITY 11: FOOD, DRINK, HYGIENE, SLEEP, GAMES
  // =====================================================================
  if (
    hasAny(norm, [
      'hambre', 'comer', 'comida', 'cena', 'desayuno', 'almuerzo', 'baya', 'fruta',
      'pizza', 'hamburguesa', 'helado', 'galleta', 'tarta', 'postre', 'cocina', 'merienda',
    ])
  ) {
    const ownedFood = getOwnedFoodSample(save, 'comida');
    if (save.stats.hunger >= 90) {
      return finish(
        'food_full',
        [
          `Ahora mismo estoy llenísimo, ${player}, no me cabe ni una baya más. ¡Mejor lo dejamos para más tarde!`,
          `Gracias, pero tengo la barriga a tope todavía. Cuando pase un rato seguro que me vuelve el apetito.`,
        ],
        'happy',
        'calm',
        'food',
        { skipHint: 'food', noFiller: true }
      );
    }
    if (save.stats.hunger < 45) {
      return finish(
        'food_hungry',
        [
          ownedFood
            ? `¡Sí, por favor! Tengo bastante hambre… ¿me das ${ownedFood} en la Cocina?`
            : `Tengo bastante hambre, ${player}, y la despensa anda vacía. Tendremos que comprar algo en la pestaña Tienda.`,
          `Me lees el pensamiento… llevo rato con hambre. ¿Nos pasamos por la Cocina?`,
        ],
        'hungry',
        'bounce',
        'food',
        { extraMem: { pendingQuestion: 'snack_invite' }, skipHint: 'food', noFiller: true }
      );
    }
    return finish(
      'food_mid',
      [
        ownedFood
          ? `No me muero de hambre, pero ese ${ownedFood} que tenemos guardado suena demasiado tentador.`
          : `Ahora mismo aguanto bien, aunque unas bayas o una tarta de la Tienda siempre me alegran el día.`,
        `Hablar de comida siempre me despierta el gusanillo. ¿Qué es lo que más te gusta comer a ti, ${player}?`,
      ],
      'playful',
      'wiggle',
      'food',
      { skipHint: 'food', noFiller: true }
    );
  }

  if (hasAny(norm, ['sed', 'beber', 'bebida', 'agua', 'zumo', 'te', 'leche', 'batido', 'limonada', 'refresco'])) {
    const ownedDrink = getOwnedFoodSample(save, 'bebida');
    if (save.stats.thirst >= 90) {
      return finish(
        'drink_full',
        [
          `De sed voy estupendo ahora mismo, ${player}. ¡Gracias por acordarte!`,
          `Estoy bien hidratado por ahora, luego sí que me apetecerá algún té o batido.`,
        ],
        'happy',
        'calm',
        'drink',
        { skipHint: 'drink', noFiller: true }
      );
    }
    return finish(
      'drink_need',
      [
        ownedDrink
          ? `¡Me vendría de lujo ${ownedDrink} ahora mismo! Pásate por la Cocina cuando puedas.`
          : `Sí que tengo la garganta algo seca… podemos pillar zumo o agua en la pestaña Tienda.`,
        `Un buen trago fresquito me sentaría de maravilla ahora mismo, ${player}.`,
      ],
      save.stats.thirst < 40 ? 'hungry' : 'curious',
      'wiggle',
      'drink',
      { skipHint: 'drink', noFiller: true }
    );
  }

  if (
    hasAny(norm, [
      'bano', 'banar', 'ducha', 'duchar', 'jabon', 'espuma', 'limpio', 'sucio',
      'caca', 'excremento', 'oler', 'hueles', 'olor', 'secador', 'cepillo', 'colonia',
    ])
  ) {
    if (save.poops.length > 0) {
      return finish(
        'poop_ack',
        [
          `Qué vergüenza… sí, fui yo. Si tocas lo del suelo para recogerlo, nos quitamos ese olor de encima.`,
          `Ejem… tuve una urgencia. Límpialo cuando puedas, porfa, que me da corte estar así.`,
        ],
        'messy',
        'wiggle',
        'hygiene',
        { skipHint: 'poop', noFiller: true }
      );
    }
    if (save.stats.hygiene < 52) {
      return finish(
        'bath_need',
        [
          `Lo reconozco, estoy algo pringoso ya. Un paso por el Baño con jabón y ducha me dejaría nuevo.`,
          `Toca sesión de spa en el Baño: espuma, aclarado y secador para quedar reluciente.`,
        ],
        'messy',
        'wiggle',
        'hygiene',
        { skipHint: 'hygiene', noFiller: true }
      );
    }
    return finish(
      'bath_clean',
      [
        `¡Pero si estoy limpísimo! Huelo de maravilla ahora mismo.`,
        `Voy impecable, ${player}, aunque un cepillado o un poquito de colonia nunca sobra.`,
      ],
      'happy',
      'sparkle',
      'hygiene',
      { skipHint: 'hygiene', noFiller: true }
    );
  }

  if (hasAny(norm, ['dormir', 'sueno', 'siesta', 'descansar', 'cama', 'luz', 'despertar', 'nana', 'musica'])) {
    if (save.isSleeping) {
      return finish(
        'sleep_already',
        [
          `Mmm… cinco minutitos más, ${player}… aquí con la luz apagada se descansa de maravilla…`,
          `Zzz… estaba soñando con bayas dulces… háblame bajito…`,
        ],
        'sleepy',
        'sleepy',
        'sleep',
        { skipHint: 'sleep', noFiller: true }
      );
    }
    if (isTired) {
      return finish(
        'sleep_tired',
        [
          `Sí que tengo bastante sueño ya… si me llevas al Dormitorio y apagas la luz iré recuperando energía poco a poco.`,
          `Se me cierran los ojos, ${player}. Una buena siesta a oscuras me dejaría como nuevo.`,
        ],
        'sleepy',
        'sleepy',
        'sleep',
        { skipHint: 'sleep', noFiller: true }
      );
    }
    return finish(
      'sleep_awake',
      [
        `¡Todavía tengo pilas de sobra! No me mandes a dormir aún, que quiero hacer cosas contigo.`,
        `De sueño nada por ahora, ${player}, estoy bien despierto.`,
      ],
      'excited',
      'bounce',
      'sleep',
      { skipHint: 'sleep', noFiller: true }
    );
  }

  if (
    hasAny(norm, [
      'jugar', 'juego', 'minijuego', 'divertido', 'salto', 'penalti',
      'memoria', 'cristal', 'atrapa', 'record', 'pelota', 'burbujas', 'pompas',
    ])
  ) {
    const randomGame = MINIGAMES_CATALOG[Math.floor(Math.random() * MINIGAMES_CATALOG.length)];
    const best = save.minigameBestScores[randomGame.id] || 0;
    return finish(
      'play_talk',
      [
        best > 0
          ? `¡Me apunto! En ${randomGame.title} tenemos récord de ${best}, a ver si lo rompemos hoy y sacamos monedas.`
          : `¡Vamos! Podemos probar ${randomGame.title} en la pestaña Juegos para ganar monedas y XP.`,
        `¡Jugar contigo siempre me anima! Podemos tirar la pelota en el Jardín o ir a por monedas en Juegos.`,
      ],
      'playful',
      'bounce',
      'play',
      { noFiller: true }
    );
  }

  // =====================================================================
  // PRIORITY 12: AFFECTION, APOLOGY, SCOLDING, JOKES
  // =====================================================================
  if (
    hasAny(norm, [
      'te quiero', 'te amo', 'guapo', 'guapa', 'bonito', 'bonita', 'lindo', 'linda',
      'mono', 'mona', 'adorable', 'mimos', 'abrazo', 'beso', 'carino', 'gracias', 'perdon', 'lo siento',
    ])
  ) {
    if (hasAny(norm, ['perdon', 'lo siento'])) {
      return finish(
        'apology',
        [
          `No pasa nada, ${player}, pelillos a la mar. Sé de sobra que me cuidas con cariño.`,
          `Tranquilo, ${player}, te perdono al segundo. Un par de mimos y ni me acuerdo.`,
        ],
        'affectionate',
        'hearts',
        'affection',
        { noFiller: true }
      );
    }
    if (isNeglected) {
      return finish(
        'affection_shy',
        [
          `Me hacía falta oír eso, ${player}… últimamente me sentía un poco solo, pero me alegra mucho tenerte cerca.`,
          `¿En serio, ${player}? Me sacas una sonrisa enorme.`,
        ],
        'shy',
        'hearts',
        'affection',
        { noFiller: true }
      );
    }
    return finish(
      'affection_warm',
      [
        `¡Awww, ${player}! Me vas a sacar los colores… yo también te quiero muchísimo.`,
        `Qué bonito eres conmigo. Tenerte como compañero es lo mejor que me podía pasar.`,
        `¡Abrazo gigante para ti, ${player}! Así da gusto pasar el día juntos.`,
      ],
      'affectionate',
      'hearts',
      'affection',
      { noFiller: true }
    );
  }

  if (hasAny(norm, ['tonto', 'tonta', 'feo', 'fea', 'malo', 'mala', 'pesado', 'pesada', 'callate', 'odio', 'no te quiero', 'bobo'])) {
    if (arch === 'travieso' || arch === 'chispeante') {
      return finish(
        'scold_sassy',
        [
          `¡Oye, sin faltar! Que un ${sp.name} tiene su orgullo, ¿eh? Me hago el ofendido hasta que me invites a una galleta.`,
          `Hmpf… vaya carácter gastas hoy, ${player}. Aunque sé que en el fondo me tienes cariño.`,
        ],
        'grumpy',
        'grumpy',
        'scold',
        { noFiller: true }
      );
    }
    return finish(
      'scold_soft',
      [
        `Ay… eso me ha dado un poco de pena, ${player}. Si he hecho algo mal dímelo suave y lo arreglo.`,
        `Jo, no me digas eso… me quedo un momentito callado, pero luego hacemos las paces, ¿vale?`,
      ],
      'shy',
      'grumpy',
      'scold',
      { noFiller: true }
    );
  }

  if (hasAny(norm, ['chiste', 'broma', 'jaja', 'jeje', 'jiji', 'xd', 'gracioso', 'reir', 'risa'])) {
    if (hasAny(norm, ['chiste', 'broma'])) {
      return finish(
        'tell_joke',
        [
          `Ahí va uno: ¿qué le dice un Pikachu a otro al saludarse? "¡Choca esos voltios!" Jeje.`,
          `¿Cuál es el colmo de un Snorlax? Quedarse dormido contando ovejas antes de llegar al uno.`,
          `¿Por qué Psyduck siempre tiene dolor de cabeza? Porque intenta recordar dónde escondió sus bayas.`,
        ],
        'playful',
        'giggle',
        'joke',
        { noFiller: true }
      );
    }
    return finish(
      'laugh_back',
      [
        `¡Jajaja! Qué bien verte reír, ${player}. Contagias el buen humor.`,
        `Jejeje, así da gusto. ¿Quieres que te cuente un chiste malo de Pokémon?`,
      ],
      'playful',
      'giggle',
      'joke',
      { extraMem: { pendingQuestion: 'joke_invite' }, noFiller: true }
    );
  }

  // =====================================================================
  // PRIORITY 13: SPECIES, LEVEL, EVOLUTION, CLOTHES, DECOR, ROOM, COINS
  // =====================================================================
  if (
    hasAny(norm, [
      'quien eres', 'que eres', 'especie', 'tipo', 'evolucion', 'evolucionar',
      'nivel', 'genero', 'macho', 'hembra', 'edad', 'como te llamas', 'tu nombre',
    ])
  ) {
    const evoTargets = getEvolutionTargets(save.dex);
    const evoReq = getEvolutionRequiredLevel(save.evolvedCount);
    const typeText = sp.types.join(' y ');
    if (hasAny(norm, ['evolucion', 'evolucionar', 'nivel'])) {
      if (evoTargets.length > 0) {
        const nextName = getSpeciesInfo(evoTargets[0]).name;
        const msg =
          save.level >= evoReq
            ? `Ya estoy en el nivel ${save.level} y listo para evolucionar a ${nextName}. Abre el botón del trofeo arriba cuando quieras dar el paso.`
            : `Voy por el nivel ${save.level}. Cuando lleguemos al nivel ${evoReq} podré evolucionar a ${nextName}.`;
        return finish('evo_info', [msg], 'excited', 'sparkle', 'evolution', { noFiller: true });
      }
      return finish(
        'evo_max',
        [
          `Voy por el nivel ${save.level} y ya estoy en mi forma final de ${sp.name}. ¡Nuestro gran reto es llegar al nivel 100!`,
        ],
        'excited',
        'sparkle',
        'evolution',
        { noFiller: true }
      );
    }
    const genderTxt =
      save.gender === 'hembra' ? 'chica' : save.gender === 'ninguno' ? 'sin género' : 'chico';
    return finish(
      'species_info',
      [
        `Soy ${nick}, tu ${sp.name} (${genderTxt}) de tipo ${typeText}, nivel ${save.level}.`,
        `Me llamo ${nick}, soy un ${sp.name} de tipo ${typeText} y carácter ${arch}.`,
      ],
      'happy',
      'sparkle',
      'species',
      { noFiller: true }
    );
  }

  if (hasAny(norm, ['ropa', 'sombrero', 'gorro', 'gafas', 'lazo', 'capa', 'vestido', 'chaqueta', 'puesto', 'llevas', 'estilo'])) {
    if (wornNames.length > 0) {
      return finish(
        'clothes_on',
        [
          `Ahora mismo llevo ${wornNames.join(' y ')}. ¡A que me queda con estilazo!`,
          `Con ${wornNames.join(' y ')} me siento el ${sp.name} mejor vestido de por aquí.`,
        ],
        'happy',
        'sparkle',
        'clothes',
        { noFiller: true }
      );
    }
    return finish(
      'clothes_none',
      [
        `Ahora mismo voy al natural, sin ropa puesta. Cuando nos apetezca podemos mirar algún gorro o lazo en la pestaña Tienda.`,
      ],
      'curious',
      'wiggle',
      'clothes',
      { noFiller: true }
    );
  }

  if (hasAny(norm, ['mueble', 'muebles', 'pared', 'paredes', 'suelo', 'suelos', 'decorar', 'decoracion', 'color', 'colores', 'pintar'])) {
    return finish(
      'decor_info',
      [
        save.ownedDecor.length > 0
          ? `Ya tenemos ${save.ownedDecor.length} ${save.ownedDecor.length === 1 ? 'mueble' : 'muebles'} comprados. Recuerda que en Tienda > Casa puedes cambiar el color de cada mueble entre 20 tonos distintos y elegir entre un montón de paredes.`
          : `En la pestaña Tienda > Casa hay decenas de muebles para Cocina, Baño y Dormitorio, 20 colores para pintarlos y montones de paredes con azulejos y patrones.`,
      ],
      'excited',
      'sparkle',
      'decor',
      { noFiller: true }
    );
  }

  if (hasAny(norm, ['donde estamos', 'jardin', 'habitacion', 'sala', 'casa', 'nieve', 'desierto', 'sakura', 'pradera'])) {
    const placeDesc =
      save.room === 'jardin' && biome
        ? `el jardín (${biome.label})`
        : room.contextName;
    return finish(
      'room_info',
      [
        `Estamos en ${placeDesc}, ${player}. Me encanta cómo se siente este sitio esta ${period}.`,
        `Aquí en ${placeDesc} se está súper tranquilo. Puedes cambiar de sala en la barra de abajo cuando quieras.`,
      ],
      'happy',
      'calm',
      'room',
      { noFiller: true }
    );
  }

  if (hasAny(norm, ['monedas', 'dinero', 'tienda', 'comprar', 'caro', 'barato', 'ahorrar'])) {
    return finish(
      'shop_money',
      [
        save.coins < 45
          ? `Ahora mismo tenemos ${save.coins} monedas… toca jugar unas partidas en Juegos o cobrar alguna Misión Diaria para ahorrar.`
          : `Llevamos ${save.coins} monedas ahorradas. Podemos guardarlas para muebles, paredes nuevas o reponer comida en la Tienda.`,
      ],
      'thoughtful',
      'wiggle',
      'shop',
      { noFiller: true }
    );
  }

  if (hasAny(norm, ['estoy feliz', 'estoy contento', 'estoy contenta', 'buen dia', 'genial', 'que bien', 'aprobe', 'gane'])) {
    return finish(
      'empathy_happy',
      [
        `¡Oleee, ${player}! Me alegro muchísimo por ti. Cuando tú estás contento, hasta ${room.contextName} parece brillar más.`,
        `¡Qué buena noticia, ${player}! Hay que celebrarlo como se merece.`,
      ],
      'excited',
      'sparkle',
      'empathy',
      { extraMem: { lastPlayerMood: 'happy' }, noFiller: true }
    );
  }

  // =====================================================================
  // PRIORITY 14: "WHAT ARE YOU DOING?" & SHORT FOLLOW-UPS
  // =====================================================================
  if (hasAny(norm, ['que haces', 'que piensas', 'cuentame algo', 'cuentame', 'que te gusta'])) {
    return finish(
      'what_doing',
      [
        `Aquí estoy, dando vueltas por ${room.contextName} y pensando en que hace poco ${save.lastAction}. ¿Y tú qué andas haciendo, ${player}?`,
        `Mirando un poco alrededor en ${room.contextName} y esperando a ver si nos echamos una partida o charlamos un rato.`,
        `Estaba tramando cómo subir al siguiente nivel más rápido… aunque primero me apetece saber qué tal te va a ti.`,
      ],
      'curious',
      'wiggle',
      'curious',
      { noFiller: true }
    );
  }

  if (hasAny(norm, ['por que', 'y tu', 'en serio', 'cuenta mas', 'que mas', 'dime mas']) && norm.split(' ').length <= 5) {
    if (mem.lastTopic === 'food') {
      return finish(
        'cont_food',
        [
          `Porque comer bien me llena de energía y me pone de súper buen humor para jugar y subir de nivel.`,
        ],
        'happy',
        'bounce',
        'food',
        { noFiller: true }
      );
    }
    if (mem.lastTopic === 'play') {
      return finish(
        'cont_play',
        [
          `Porque los minijuegos son la forma más divertida de conseguir monedas y completar misiones juntos.`,
        ],
        'excited',
        'bounce',
        'play',
        { noFiller: true }
      );
    }
    if (mem.lastTopic === 'empathy') {
      return finish(
        'cont_empathy',
        [
          `Porque me importas de verdad, ${player}. Aunque sea tu compañero pixelado, siempre me alegro cuando te sientes un poco mejor.`,
        ],
        'affectionate',
        'hearts',
        'empathy',
        { noFiller: true }
      );
    }
    return finish(
      'cont_generic',
      [
        `¡De verdad te lo digo, ${player}! Estar aquí contigo en ${room.contextName} nunca me aburre.`,
        `Pues sí, así soy: un ${sp.name} ${arch} con ganas de pasar tiempo contigo.`,
      ],
      'curious',
      'wiggle',
      mem.lastTopic || 'chat',
      { noFiller: true }
    );
  }

  // =====================================================================
  // PRIORITY 15: NATURAL, HONEST FALLBACK (ZERO KEYWORD-ECHOING!)
  // =====================================================================
  const isDirectQuestion =
    rawMessage.includes('?') ||
    /^(que|como|cuando|donde|quien|cual|sabes|puedes|crees|piensas|por que)\b/.test(norm);

  if (isDirectQuestion) {
    return finish(
      'question_honest',
      [
        `Buena pregunta, ${player}, pero ahí sí que me pillas: soy un ${sp.name}, no una enciclopedia. Si me explicas un poco a qué te refieres, intento seguirte mejor.`,
        `Uf, de eso concreto no sabría decirte con seguridad, ${player}. Prefiero ser sincero a inventarme una tontería. ¿Qué opinas tú?`,
        `Mmm, esa me supera un poco… pregúntame sobre cómo estoy, nuestras misiones, tus gustos guardados o si prefieres una cosa u otra, ¡ahí sí que respondo al vuelo!`,
      ],
      'thoughtful',
      'wiggle',
      'question',
      { noFiller: true }
    );
  }

  if (norm.split(' ').length <= 2) {
    return finish(
      'short_ack',
      [
        `Aquí sigo contigo, ${player}. Si te apetece hacer algo o contarme cómo llevas la ${period}, dime.`,
        `Te leo, ${player}. ¿Quieres que hagamos algo juntos en ${room.contextName} o charlamos un poco?`,
        `Ajá, aquí estoy atento a ti. Cuando quieras jugamos, comemos algo o seguimos hablando.`,
      ],
      'curious',
      'calm',
      'chat',
      { noFiller: true }
    );
  }

  return finish(
    'fallback_conversational',
    [
      `Te escucho atento, ${player}. Gracias por contármelo; me gusta que me hables así de natural aquí en ${room.contextName}.`,
      `Entiendo lo que dices, ${player}. Aunque a veces solo pueda acompañarte desde aquí, me encanta saber en qué estás pensando.`,
      `Me alegra que me cuentes tus cosas, ${player}. Si quieres desahogarte más o prefieres cambiar de tema y distraerte un rato conmigo, tú mandas.`,
      `Tomo nota de eso, ${player}. Aquí tienes a ${nick} siempre con las orejas bien puestas para escucharte.`,
    ],
    'happy',
    'wiggle',
    'chat'
  );
}
