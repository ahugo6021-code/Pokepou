import { LIGHTING_META, ROOM_META, WARDROBE_MAP, getLifeStage } from './catalog';
import { deriveBasePersonality } from './personality';
import { getEffectiveTimeOfDay, getSpecies } from './state';
import type { ChatGameAction, PetEmotion, PokemateSave, VisualAction } from './types';

export interface AiChatReply {
  texto: string;
  emocion: PetEmotion;
  accionVisual: VisualAction;
  nuevoRecuerdo: string | null;
  accionJuego: ChatGameAction;
  source: 'gemini' | 'local';
}

function getTopHabit(counts: Record<string, number>): string | null {
  let best: string | null = null;
  let max = 0;
  for (const [k, v] of Object.entries(counts)) {
    if (v > max) {
      max = v;
      best = k;
    }
  }
  return best;
}

export function buildHabitsSummary(save: PokemateSave): string {
  const parts: string[] = [];
  const favFood = getTopHabit(save.habits.foodCounts);
  const favDrink = getTopHabit(save.habits.drinkCounts);
  const favGame = getTopHabit(save.habits.minigameCounts);
  const favHour = getTopHabit(save.habits.hourBuckets);
  if (favFood) parts.push(`comida más dada: ${favFood}`);
  if (favDrink) parts.push(`bebida favorita: ${favDrink}`);
  if (favGame) parts.push(`minijuego favorito: ${favGame}`);
  if (favHour) parts.push(`suele jugar de ${favHour}`);
  return parts.length > 0 ? parts.join(', ') : 'todavía estamos conociendo nuestras costumbres';
}

function describeWardrobeSlot(id: string | null): string {
  if (!id) return 'ninguno';
  const item = WARDROBE_MAP.get(id);
  if (!item) return 'ninguno';
  return `${item.name} (color ${item.colorName})`;
}

export async function sendPetChatMessage(
  save: PokemateSave,
  userMessage: string
): Promise<AiChatReply> {
  const now = Date.now();
  const sp = getSpecies(save.pet.dex);
  const personality = deriveBasePersonality(sp);
  const stage = getLifeStage(save.pet.level);
  const roomCfg = save.rooms[save.currentRoom];
  const poopsInRoom = save.poops.filter((p) => p.room === save.currentRoom).length;

  const secondsSinceFed = save.recent.lastFedAt ? Math.round((now - save.recent.lastFedAt) / 1000) : 99999;
  const secondsSinceDrank = save.recent.lastDrankAt ? Math.round((now - save.recent.lastDrankAt) / 1000) : 99999;
  const secondsSinceBath = save.recent.lastBathAt ? Math.round((now - save.recent.lastBathAt) / 1000) : 99999;
  const secondsSinceCleaned = save.recent.lastCleanedPoopAt
    ? Math.round((now - save.recent.lastCleanedPoopAt) / 1000)
    : 99999;

  const contextPayload = {
    speciesName: sp.name,
    nickname: save.pet.nickname,
    types: sp.types,
    playerName: save.settings.playerName,
    level: save.pet.level,
    stageName: stage.name,
    personalityLabel: personality.label,
    personalityDesc: personality.description,
    tone: save.pet.tone,
    roomName: ROOM_META[save.currentRoom].name,
    lightingName: LIGHTING_META[roomCfg.lightingId].name,
    timeOfDay: getEffectiveTimeOfDay(save.settings.timeMode),
    weather: save.settings.weather,
    isSleeping: save.pet.isSleeping,
    healthStatus: save.pet.healthStatus,
    needs: {
      hunger: Math.round(save.needs.hunger),
      thirst: Math.round(save.needs.thirst),
      hygiene: Math.round(save.needs.hygiene),
      energy: Math.round(save.needs.energy),
      happiness: Math.round(save.needs.happiness),
      health: Math.round(save.needs.health),
    },
    poopsInRoom,
    totalPoops: save.poops.length,
    needsToPoopSoon: Boolean(save.recent.needsToPoopAt),
    wardrobe: {
      hat: describeWardrobeSlot(save.wardrobe.hat),
      glasses: describeWardrobeSlot(save.wardrobe.glasses),
      neck: describeWardrobeSlot(save.wardrobe.neck),
      outfit: describeWardrobeSlot(save.wardrobe.outfit),
    },
    recent: {
      lastFoodName: save.recent.lastFoodName,
      secondsSinceFed,
      lastDrinkName: save.recent.lastDrinkName,
      secondsSinceDrank,
      secondsSinceBath,
      secondsSinceCleaned,
      lastMinigame: save.recent.lastMinigameName,
    },
    visitorText: save.activeVisitor
      ? `${save.activeVisitor.name} está de visita en ${ROOM_META[save.activeVisitor.room].name}`
      : 'ninguna',
    habitsSummary: buildHabitsSummary(save),
    memories: save.memories.slice(0, 14).map((m) => m.text),
  };

  try {
    const resp = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        userMessage,
        context: contextPayload,
        history: save.chatHistory.slice(-10).map((m) => ({ role: m.role, text: m.text })),
      }),
    });

    if (resp.ok) {
      const data = (await resp.json()) as {
        ok?: boolean;
        reply?: Omit<AiChatReply, 'source'>;
      };
      if (data.ok && data.reply && data.reply.texto) {
        return { ...data.reply, source: 'gemini' };
      }
    }
  } catch {
    // Graceful fallback to state-grounded local logical engine
  }

  return runLogicalLocalBrain(save, userMessage, {
    secondsSinceFed,
    secondsSinceDrank,
    poopsInRoom,
  });
}

function applyToneFlavor(base: string, tone: PokemateSave['pet']['tone']): string {
  if (tone === 'hiperactivo') return `${base} ¡Woooow! ⚡`;
  if (tone === 'filosofo') return `${base} Al fin y al cabo, cada momento en esta casa cuenta.`;
  if (tone === 'tranquilo') return `${base} Qué paz da charlar contigo así.`;
  return base;
}

function runLogicalLocalBrain(
  save: PokemateSave,
  rawMsg: string,
  timing: { secondsSinceFed: number; secondsSinceDrank: number; poopsInRoom: number }
): AiChatReply {
  const msg = rawMsg.trim();
  const lower = msg.toLowerCase();
  const player = save.settings.playerName || 'Entrenador';
  const nick = save.pet.nickname;
  const sp = getSpecies(save.pet.dex);
  const personality = deriveBasePersonality(sp);
  const hat = save.wardrobe.hat ? WARDROBE_MAP.get(save.wardrobe.hat) : null;
  const glasses = save.wardrobe.glasses ? WARDROBE_MAP.get(save.wardrobe.glasses) : null;
  const neck = save.wardrobe.neck ? WARDROBE_MAP.get(save.wardrobe.neck) : null;
  const outfit = save.wardrobe.outfit ? WARDROBE_MAP.get(save.wardrobe.outfit) : null;

  // 1. Explicit memory capture ("recuerda que...", "mi comida favorita...", "me gusta...")
  let extractedMemory: string | null = null;
  const rememberMatch = msg.match(/(?:recuerda que|acuérdate de que|acuerdate de que|no olvides que)\s+(.+)/i);
  if (rememberMatch && rememberMatch[1]) {
    extractedMemory = rememberMatch[1].trim().slice(0, 90);
    return {
      texto: applyToneFlavor(
        `¡Anotado en mi corazoncito, ${player}! Recordaré siempre que ${extractedMemory}.`,
        save.pet.tone
      ),
      emocion: 'feliz',
      accionVisual: 'sparkles',
      nuevoRecuerdo: `${player}: ${extractedMemory}`,
      accionJuego: 'none',
      source: 'local',
    };
  }
  const likeMatch = msg.match(/(?:me encanta|me gusta mucho|mi .* favorit[oa] es)\s+(.+)/i);
  if (likeMatch && likeMatch[1]) {
    extractedMemory = `A ${player} le encanta ${likeMatch[1].replace(/[.!?]+$/, '').trim()}`.slice(0, 90);
  }

  // 2. Contradiction check: "te acabo de dar agua / bebida"
  if (/(acabo de dar|ya te di|ya bebiste).*(agua|beber|bebida|zumo|batido)/i.test(lower)) {
    if (timing.secondsSinceDrank < 180 && save.recent.lastDrinkName) {
      return {
        texto: `¡Sí, es verdad! Todavía saboreo ese ${save.recent.lastDrinkName} que me diste hace nada. ¡Qué fresquito estaba!`,
        emocion: 'feliz',
        accionVisual: 'bounce',
        nuevoRecuerdo: extractedMemory,
        accionJuego: 'none',
        source: 'local',
      };
    }
    return {
      texto: `¡Ey, ${player}, no me líes! Mi cuenco de agua está más seco que el desierto (sed al ${Math.round(save.needs.thirst)}%). ¡No me diste bebida hace poco!`,
      emocion: 'sediento',
      accionVisual: 'sweat',
      nuevoRecuerdo: extractedMemory,
      accionJuego: 'pedir_bebida',
      source: 'local',
    };
  }

  // 3. Contradiction check: "ya comiste / te acabo de dar de comer"
  if (/(acabo de dar|ya te di|ya comiste).*(comer|comida|baya|cenar|desayunar)/i.test(lower)) {
    if (timing.secondsSinceFed < 180 && save.recent.lastFoodName) {
      return {
        texto: `Jeje, cierto, ¡ese ${save.recent.lastFoodName} estuvo riquísimo! Todavía tengo la barriguita contenta (${Math.round(save.needs.hunger)}%).`,
        emocion: 'feliz',
        accionVisual: 'hearts',
        nuevoRecuerdo: extractedMemory,
        accionJuego: 'none',
        source: 'local',
      };
    }
    return {
      texto: `¡Mmm, eso es trampa, ${player}! Mi tripa dice que estoy al ${Math.round(save.needs.hunger)}% de hambre y hace rato que no pruebo bocado.`,
      emocion: 'hambriento',
      accionVisual: 'grump',
      nuevoRecuerdo: extractedMemory,
      accionJuego: 'pedir_comida',
      source: 'local',
    };
  }

  // 4. Wardrobe & exact colors questions
  if (/(gorro|gorra|sombrero|corona|lazo|gafas|bufanda|ropa|traje|color.*llevas|qu[eé] llevas puesto)/i.test(lower)) {
    if (/gorro|gorra|sombrero|corona|lazo/.test(lower)) {
      if (hat) {
        return {
          texto: `¡Llevo puesto mi ${hat.name} de color ${hat.colorName}! ¿A que me queda genial, ${player}?`,
          emocion: 'sonrojado',
          accionVisual: 'sparkles',
          nuevoRecuerdo: extractedMemory,
          accionJuego: 'sonrojar',
          source: 'local',
        };
      }
      return {
        texto: `Ahora mismo no llevo ningún gorro ni sombrero en la cabeza, ${player}. ¡Si quieres podemos ir al Armario a elegir uno!`,
        emocion: 'curioso',
        accionVisual: 'bounce',
        nuevoRecuerdo: extractedMemory,
        accionJuego: 'none',
        source: 'local',
      };
    }
    const worn = [
      hat ? `${hat.name} (${hat.colorName})` : null,
      glasses ? `${glasses.name} (${glasses.colorName})` : null,
      neck ? `${neck.name} (${neck.colorName})` : null,
      outfit ? `${outfit.name} (${outfit.colorName})` : null,
    ].filter(Boolean);
    if (worn.length === 0) {
      return {
        texto: `Voy al natural sin accesorios ahora mismo, ${player}. ¡Cómodo y fresquito!`,
        emocion: 'curioso',
        accionVisual: 'bounce',
        nuevoRecuerdo: extractedMemory,
        accionJuego: 'none',
        source: 'local',
      };
    }
    return {
      texto: `Ahora mismo llevo: ${worn.join(', ')}. ¡Todo combinado a mi estilo!`,
      emocion: 'emocionado',
      accionVisual: 'dance',
      nuevoRecuerdo: extractedMemory,
      accionJuego: 'bailar',
      source: 'local',
    };
  }

  // 5. Poop / Cleaning questions
  if (/(caca|olor|huele|limpi|sucio|ba[ñn]o|ducha)/i.test(lower)) {
    if (timing.poopsInRoom > 0 || save.poops.length > 0) {
      return {
        texto: `Ay qué apuro, ${player}... hay ${save.poops.length} ${save.poops.length === 1 ? 'caca' : 'cacas'} esperando limpieza (${timing.poopsInRoom} en esta habitación). ¡Si la tocas en la casa queda todo reluciente!`,
        emocion: 'sucio',
        accionVisual: 'stink',
        nuevoRecuerdo: extractedMemory,
        accionJuego: 'pedir_limpieza',
        source: 'local',
      };
    }
    if (save.needs.hygiene < 55) {
      return {
        texto: `No hay cacas en el suelo, ¡pero sí que necesito un bañito con espuma! Mi higiene está al ${Math.round(save.needs.hygiene)}%.`,
        emocion: 'sucio',
        accionVisual: 'sweat',
        nuevoRecuerdo: extractedMemory,
        accionJuego: 'pedir_bano',
        source: 'local',
      };
    }
    return {
      texto: `¡Todo está súper limpio y huelo de maravilla (${Math.round(save.needs.hygiene)}% higiene)! Gracias por cuidarme tan bien.`,
      emocion: 'feliz',
      accionVisual: 'sparkles',
      nuevoRecuerdo: extractedMemory,
      accionJuego: 'none',
      source: 'local',
    };
  }

  // 6. Visitor questions
  if (/(visita|visitante|invitado|qui[eé]n vino|amigo)/i.test(lower)) {
    if (save.activeVisitor) {
      return {
        texto: `¡Mira! ${save.activeVisitor.name} está de visita en ${ROOM_META[save.activeVisitor.room].name}. ¡Tócalo en el escenario para saludarle y ver qué regalo nos trajo!`,
        emocion: 'emocionado',
        accionVisual: 'bounce',
        nuevoRecuerdo: extractedMemory,
        accionJuego: 'bailar',
        source: 'local',
      };
    }
    const albumCount = Object.keys(save.visitorAlbum).length;
    return {
      texto:
        albumCount > 0
          ? `Ahora mismo no hay nadie de visita, pero ya han pasado ${albumCount} Pokémon distintos por casa. ¡Puedes invitar a uno desde el Jardín!`
          : `Todavía no ha llegado ninguna visita ahora, pero si vamos al Jardín y ponemos decoración bonita seguro que pronto viene alguien.`,
      emocion: 'curioso',
      accionVisual: 'idle',
      nuevoRecuerdo: extractedMemory,
      accionJuego: 'none',
      source: 'local',
    };
  }

  // 7. How are you / status check
  if (/(c[oó]mo est[aá]s|qu[eé] tal|c[oó]mo te encuentras|qu[eé] necesitas|tienes hambre|tienes sed)/i.test(lower)) {
    if (save.pet.healthStatus !== 'sano') {
      return {
        texto: `Pues la verdad es que me siento un poquito ${save.pet.healthStatus}... Un Té de Menta o descansar en la pestaña Cuidar me devolvería el ánimo.`,
        emocion: 'enfermo',
        accionVisual: 'sweat',
        nuevoRecuerdo: extractedMemory,
        accionJuego: 'pedir_bebida',
        source: 'local',
      };
    }
    if (save.needs.thirst < 40) {
      return {
        texto: `${personality.thirstyLines[0]} (Sed al ${Math.round(save.needs.thirst)}%).`,
        emocion: 'sediento',
        accionVisual: 'sweat',
        nuevoRecuerdo: extractedMemory,
        accionJuego: 'pedir_bebida',
        source: 'local',
      };
    }
    if (save.needs.hunger < 40) {
      return {
        texto: `${personality.hungryLines[0]} (Hambre al ${Math.round(save.needs.hunger)}%).`,
        emocion: 'hambriento',
        accionVisual: 'sweat',
        nuevoRecuerdo: extractedMemory,
        accionJuego: 'pedir_comida',
        source: 'local',
      };
    }
    if (save.needs.energy < 32) {
      return {
        texto: `Bostezo gigante... estoy bastante cansado (${Math.round(save.needs.energy)}% energía). ¿Echamos una siesta en el dormitorio?`,
        emocion: 'cansado',
        accionVisual: 'zzz',
        nuevoRecuerdo: extractedMemory,
        accionJuego: 'pedir_dormir',
        source: 'local',
      };
    }
    return {
      texto: applyToneFlavor(
        `¡Estoy genial en ${ROOM_META[save.currentRoom].name}, ${player}! Hambre ${Math.round(save.needs.hunger)}%, sed ${Math.round(save.needs.thirst)}% y felicidad ${Math.round(save.needs.happiness)}%.`,
        save.pet.tone
      ),
      emocion: 'feliz',
      accionVisual: 'bounce',
      nuevoRecuerdo: extractedMemory,
      accionJuego: 'none',
      source: 'local',
    };
  }

  // 8. Jokes / playful
  if (/(chiste|broma|hazme re[ií]r|gracioso|jaja)/i.test(lower)) {
    const jokes = [
      '¿Qué le dice un Pikachu a otro cuando le da un calambre? —¡Oye, qué chispa tienes hoy! ⚡',
      '¿Cuál es el colmo de un Snorlax? —Quedarse dormido contando las bayas del desayuno. 💤',
      '¿Por qué nunca se pierde un Psyduck en casa? —¡Porque sigue el olor de la cocina! 🍜',
    ];
    return {
      texto: jokes[Math.floor(Math.random() * jokes.length)],
      emocion: 'emocionado',
      accionVisual: 'laugh',
      nuevoRecuerdo: extractedMemory,
      accionJuego: 'reir',
      source: 'local',
    };
  }

  // 9. Affection / compliments
  if (/(te quiero|guap[oa]|bonit[oa]|lind[oa]|adorable|mejor|abrazo|beso|mimos)/i.test(lower)) {
    return {
      texto: applyToneFlavor(
        `¡Ayyy, ${player}! Me pongo todo colorado cuando me dices eso. ¡Yo también te quiero muchísimo!`,
        save.pet.tone
      ),
      emocion: 'sonrojado',
      accionVisual: 'hearts',
      nuevoRecuerdo: extractedMemory,
      accionJuego: 'sonrojar',
      source: 'local',
    };
  }

  // 10. Scolding / grumpy cute reaction
  if (/(malo|tonto|feo|portaste mal|travesura|castigado|regañ)/i.test(lower)) {
    return {
      texto: `Oye... tampoco hacía falta decirlo tan serio, ${player}. Pongo morritos un segundo, pero prometo portarme mejor... si me das un mimo luego.`,
      emocion: 'enfadado_suave',
      accionVisual: 'grump',
      nuevoRecuerdo: extractedMemory,
      accionJuego: 'enfadar_suave',
      source: 'local',
    };
  }

  // 11. Memory recall question
  if (/(qu[eé] recuerdas|te acuerdas|memoria|qu[eé] sabes de m[ií])/i.test(lower)) {
    const latest = save.memories.slice(0, 3).map((m) => `"${m.text}"`).join(' · ');
    return {
      texto: latest
        ? `¡Claro que tengo buena memoria, ${player}! Recuerdo cosas como: ${latest}.`
        : `Todavía estamos creando recuerdos nuevos juntos, ¡cuéntame cosas sobre ti y las guardaré!`,
      emocion: 'curioso',
      accionVisual: 'sparkles',
      nuevoRecuerdo: extractedMemory,
      accionJuego: 'none',
      source: 'local',
    };
  }

  // 12. Games / dance / boredom
  if (/(jugar|minijuego|baila|baile|aburrido)/i.test(lower)) {
    return {
      texto: `¡Sííí! Me apunto a jugar o bailar ahora mismo, ${player}. ¡En la pestaña Minijuegos tenemos 8 juegos distintos para ganar monedas!`,
      emocion: 'emocionado',
      accionVisual: 'dance',
      nuevoRecuerdo: extractedMemory,
      accionJuego: 'bailar',
      source: 'local',
    };
  }

  // 13. Contextual thoughtful default honoring actual message & state
  const contextNote =
    timing.poopsInRoom > 0
      ? ' Por cierto, hay una caca en el suelo mirándonos mal...'
      : save.needs.thirst < 42
      ? ' Hablando de todo un poco, ¡tengo bastante sed!'
      : save.needs.hunger < 42
      ? ' Oye, me ha entrado un hambre tremenda charlando.'
      : '';

  const replyCore =
    extractedMemory
      ? `¡Qué guay saber eso, ${player}! Me lo guardo en mi memoria para no olvidarlo.`
      : `Te escucho con toda atención, ${player}. Como buen ${sp.name} ${personality.label.toLowerCase()}, me encanta cuando me cuentas cosas como "${msg.slice(0, 48)}${msg.length > 48 ? '...' : ''}".`;

  return {
    texto: applyToneFlavor(`${replyCore}${contextNote}`, save.pet.tone),
    emocion: 'curioso',
    accionVisual: 'bounce',
    nuevoRecuerdo: extractedMemory,
    accionJuego: 'none',
    source: 'local',
  };
}
