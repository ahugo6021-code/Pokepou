import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  DECOR_MAP,
  DRINK_MAP,
  FLOOR_MAP,
  FOOD_MAP,
  FURNITURE_MAP,
  INITIAL_MISSIONS,
  RECIPE_COMBOS,
  ROOM_META,
  WALL_MAP,
  WARDROBE_MAP,
} from './catalog';
import { sendPetChatMessage } from './chatEngine';
import { deriveBasePersonality } from './personality';
import { playSfx, setSoundPrefs, speakSpanish } from './sound';
import {
  addMemory,
  addXpAndCheckLevel,
  appendChatMessage,
  checkAchievements,
  clamp,
  cleanPoopById,
  completeMinigameReward,
  feedPet,
  getSpecies,
  giveDrink,
  incrementMission,
  loadSave,
  persistSave,
  spawnVisitorForSave,
  tickSimulation,
  uid,
} from './state';
import type {
  ConversationTone,
  LightingId,
  MemoryEntry,
  MinigameId,
  NavTab,
  PokemateSave,
  RoomId,
  VisualAction,
  WardrobeSlot,
} from './types';
import { TopHud, BottomNav } from '../components/pokemate/HudAndNav';
import { RoomCanvas } from '../components/pokemate/RoomCanvas';
import { ChatPanel } from '../components/pokemate/ChatPanel';
import { FeedPanel } from '../components/pokemate/FeedPanel';
import { CarePanel } from '../components/pokemate/CarePanel';
import { MinigamesHub } from '../components/pokemate/MinigamesHub';
import { WardrobePanel } from '../components/pokemate/WardrobePanel';
import { CustomizePanel } from '../components/pokemate/CustomizePanel';
import { ProgressMemoryPanel } from '../components/pokemate/ProgressMemoryPanel';
import { PokemonSelectorModal } from '../components/pokemate/PokemonSelectorModal';
import type { MinigameFinishPayload } from '../components/pokemate/minigames/ArcadeCanvasGames';

export const PokemateApp: React.FC = () => {
  const [save, setSave] = useState<PokemateSave>(() => loadSave());
  const [activeTab, setActiveTab] = useState<NavTab>('casa');
  const [showSelector, setShowSelector] = useState(false);
  const [isThinking, setIsThinking] = useState(false);
  const [speechBubble, setSpeechBubble] = useState<string | null>(null);
  const [visualAction, setVisualAction] = useState<VisualAction>('bounce');
  const [visualPulseKey, setVisualPulseKey] = useState(0);
  const [toast, setToast] = useState<string | null>(null);

  const bubbleTimerRef = useRef<number | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const saveRef = useRef(save);
  saveRef.current = save;

  const showBubble = useCallback((text: string, action: VisualAction = 'bounce', durationMs = 5500) => {
    setSpeechBubble(text);
    setVisualAction(action);
    setVisualPulseKey((k) => k + 1);
    if (bubbleTimerRef.current) window.clearTimeout(bubbleTimerRef.current);
    bubbleTimerRef.current = window.setTimeout(() => setSpeechBubble(null), durationMs);
  }, []);

  const showToast = useCallback((text: string) => {
    setToast(text);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3200);
  }, []);

  // Auto-save whenever state changes
  useEffect(() => {
    persistSave(save);
    setSoundPrefs(save.settings.soundEnabled, save.settings.musicEnabled);
  }, [save]);

  // Real-time simulation loop (every 2 seconds)
  useEffect(() => {
    const iv = window.setInterval(() => {
      setSave((prev) => {
        const { save: next, events } = tickSimulation(prev, Date.now());
        if (events.poopAnticipation) {
          showBubble('¡Uy, uy, uy! Siento un retortijón en la tripa...', 'sweat', 5000);
        } else if (events.spawnedPoop) {
          playSfx('poop');
          const p = deriveBasePersonality(getSpecies(next.pet.dex));
          showBubble(p.poopLines[0], 'stink', 6500);
        } else if (events.spawnedVisitor) {
          playSfx('visitor');
          showBubble(
            `¡Mira! ¡Ha venido ${events.spawnedVisitor.name} a vernos! Tócalo para saludarle.`,
            'sparkles',
            6500
          );
        } else if (events.mischiefText) {
          showBubble(events.mischiefText, 'mischief', 6000);
        }
        return next;
      });
    }, 2000);
    return () => window.clearInterval(iv);
  }, [showBubble]);

  // Welcome greeting on mount
  useEffect(() => {
    const p = deriveBasePersonality(getSpecies(saveRef.current.pet.dex));
    showBubble(p.greetingLines[0], 'bounce', 4800);
  }, [showBubble]);

  const handleChangeRoom = (room: RoomId) => {
    playSfx('tap');
    setSave((prev) => ({ ...prev, currentRoom: room }));
  };

  const handlePetClick = () => {
    playSfx('pet');
    setSave((prev) => {
      const p = deriveBasePersonality(getSpecies(prev.pet.dex));
      const line = p.petLines[Math.floor(Math.random() * p.petLines.length)];
      showBubble(line, 'hearts', 4200);
      let next: PokemateSave = {
        ...prev,
        pet: { ...prev.pet, isSleeping: false },
        needs: {
          ...prev.needs,
          happiness: clamp(prev.needs.happiness + 7),
        },
        habits: { ...prev.habits, totalPets: prev.habits.totalPets + 1 },
      };
      next = incrementMission(next, 'pet', 1);
      const { save: withXp, leveledUp } = addXpAndCheckLevel(next, 6);
      if (leveledUp) {
        playSfx('win');
        showToast(`🎉 ¡${withXp.pet.nickname} subió al Nivel ${withXp.pet.level}!`);
      }
      return withXp;
    });
  };

  const handleCleanPoop = (poopId: string) => {
    playSfx('clean');
    setSave((prev) => {
      const res = cleanPoopById(prev, poopId);
      if (res.coinsEarned > 0) {
        showToast(`🧹 ¡Caca limpiada! +${res.coinsEarned}🪙 y +16 EXP`);
        showBubble('¡Gracias! Ahora huele súper limpio por aquí ✨', 'sparkles', 4200);
      }
      if (res.leveledUp) {
        playSfx('win');
        showToast(`🎉 ¡Nivel ${res.save.pet.level} alcanzado!`);
      }
      return res.save;
    });
  };

  const handleCleanAllPoops = () => {
    playSfx('clean');
    setSave((prev) => {
      let cur = prev;
      let totalCoins = 0;
      for (const p of prev.poops) {
        const res = cleanPoopById(cur, p.id);
        cur = res.save;
        totalCoins += res.coinsEarned;
      }
      if (totalCoins > 0) {
        showToast(`✨ ¡Casa impecable! +${totalCoins}🪙`);
        showBubble('¡Qué gusto da ver toda la casa brillante!', 'sparkles', 4500);
      }
      return cur;
    });
  };

  const handleCollectCoin = (coinId: string) => {
    playSfx('coin');
    setSave((prev) => {
      const coin = prev.droppedCoins.find((c) => c.id === coinId);
      if (!coin) return prev;
      showToast(`🪙 +${coin.amount} PokéMonedas recogidas`);
      return checkAchievements({
        ...prev,
        coins: prev.coins + coin.amount,
        droppedCoins: prev.droppedCoins.filter((c) => c.id !== coinId),
        habits: {
          ...prev.habits,
          totalCoinsEarned: prev.habits.totalCoinsEarned + coin.amount,
        },
      });
    });
  };

  const handleInteractVisitor = () => {
    playSfx('visitor');
    setSave((prev) => {
      const v = prev.activeVisitor;
      if (!v) return prev;
      const now = Date.now();
      const existing = prev.visitorAlbum[v.dex];
      const isFirstClaim = !v.giftClaimed;
      const bonusCoins = isFirstClaim ? 25 : 0;
      const nextFoods = { ...prev.inventory.foods };
      if (isFirstClaim) nextFoods['baya_zidra'] = (nextFoods['baya_zidra'] || 0) + 1;

      showBubble(
        isFirstClaim
          ? `¡Qué majete es ${v.name}! Nos dejó 25🪙 y una Baya Zidra.`
          : `¡${v.name} y yo nos lo estamos pasando genial juntos!`,
        'hearts',
        5500
      );
      if (isFirstClaim) showToast(`🎁 Visita de ${v.name}: +25🪙 y +1 Baya Zidra`);

      let next: PokemateSave = {
        ...prev,
        coins: prev.coins + bonusCoins,
        inventory: { ...prev.inventory, foods: nextFoods },
        needs: { ...prev.needs, happiness: clamp(prev.needs.happiness + (isFirstClaim ? 14 : 4)) },
        activeVisitor: { ...v, giftClaimed: true },
        visitorAlbum: {
          ...prev.visitorAlbum,
          [v.dex]: {
            dex: v.dex,
            name: v.name,
            visits: (existing?.visits || 0) + (isFirstClaim ? 1 : 0),
            firstSeenAt: existing?.firstSeenAt || now,
            lastSeenAt: now,
            giftsGiven: (existing?.giftsGiven || 0) + (isFirstClaim ? 1 : 0),
          },
        },
        habits: {
          ...prev.habits,
          totalVisitorsMet: prev.habits.totalVisitorsMet + (isFirstClaim ? 1 : 0),
          totalCoinsEarned: prev.habits.totalCoinsEarned + bonusCoins,
        },
      };
      if (isFirstClaim) {
        next = incrementMission(next, 'visitor', 1);
        next = appendChatMessage(next, {
          id: uid('msg'),
          role: 'pet',
          text: `¡Oye ${prev.settings.playerName}! Vino ${v.name} de visita a ${ROOM_META[v.room].name} y nos trajo un regalo súper bonito.`,
          timestamp: now,
          emotion: 'emocionado',
          source: 'event',
        });
        next = addXpAndCheckLevel(next, 20).save;
      }
      return checkAchievements(next);
    });
  };

  const handleSummonVisitor = () => {
    playSfx('visitor');
    setSave((prev) => {
      const v = spawnVisitorForSave(prev, true);
      if (!v) return prev;
      showBubble(`¡Mira! ¡Ha llegado ${v.name} de visita a ${ROOM_META[v.room].shortName}!`, 'sparkles', 5500);
      showToast(`🐾 ¡${v.name} está de visita! Tócalo en el escenario.`);
      return { ...prev, activeVisitor: v };
    });
  };

  const handleInteractFurniture = () => {
    playSfx('tap');
    showBubble('¡Boing! Qué divertido jugar con las cosas de la habitación ✨', 'bounce', 3800);
    setSave((prev) => ({
      ...prev,
      needs: { ...prev.needs, happiness: clamp(prev.needs.happiness + 4) },
    }));
  };

  const handleToggleSleep = () => {
    playSfx('sleep');
    setSave((prev) => {
      const nextSleep = !prev.pet.isSleeping;
      showBubble(
        nextSleep ? 'Mmm... buenas noches, a descansar un ratito 💤' : '¡Buenos días! ¡Ya estoy despierto y listo!',
        nextSleep ? 'zzz' : 'bounce',
        4500
      );
      return {
        ...prev,
        pet: { ...prev.pet, isSleeping: nextSleep },
      };
    });
  };

  // Feed & Drink actions
  const handleBuyFood = (foodId: string) => {
    const f = FOOD_MAP.get(foodId);
    if (!f) return;
    setSave((prev) => {
      if (prev.coins < f.price) return prev;
      playSfx('coin');
      showToast(`Comprado: ${f.emoji} ${f.name}`);
      return {
        ...prev,
        coins: prev.coins - f.price,
        inventory: {
          ...prev.inventory,
          foods: { ...prev.inventory.foods, [foodId]: (prev.inventory.foods[foodId] || 0) + 1 },
        },
      };
    });
  };

  const handleFeedFood = (foodId: string) => {
    playSfx('eat');
    setSave((prev) => {
      const res = feedPet(prev, foodId);
      showToast(res.message);
      showBubble(
        res.upsetStomach
          ? 'Ay... mi tripita da vueltas de tanto dulce...'
          : `¡Qué rico estaba ${FOOD_MAP.get(foodId)?.name || 'eso'}! 😋`,
        res.upsetStomach ? 'sweat' : 'hearts',
        4500
      );
      if (res.leveledUp) {
        playSfx('win');
        showToast(`🎉 ¡${res.save.pet.nickname} subió al Nivel ${res.save.pet.level}!`);
      }
      return res.save;
    });
  };

  const handleBuyDrink = (drinkId: string) => {
    const d = DRINK_MAP.get(drinkId);
    if (!d) return;
    setSave((prev) => {
      if (prev.coins < d.price) return prev;
      playSfx('coin');
      showToast(`Comprado: ${d.emoji} ${d.name}`);
      return {
        ...prev,
        coins: prev.coins - d.price,
        inventory: {
          ...prev.inventory,
          drinks: { ...prev.inventory.drinks, [drinkId]: (prev.inventory.drinks[drinkId] || 0) + 1 },
        },
      };
    });
  };

  const handleGiveDrink = (drinkId: string) => {
    playSfx('drink');
    setSave((prev) => {
      const res = giveDrink(prev, drinkId);
      showToast(res.message);
      showBubble(
        res.curedStomach
          ? '¡Aahhh, qué alivio! Ya se me pasó el dolor de tripa.'
          : `¡Glup, glup! Qué fresquito ese ${DRINK_MAP.get(drinkId)?.name || 'trago'} 💧`,
        'sparkles',
        4500
      );
      return res.save;
    });
  };

  const handleServeCombo = (comboId: string) => {
    const combo = RECIPE_COMBOS.find((c) => c.id === comboId);
    if (!combo) return;
    playSfx('win');
    setSave((prev) => {
      const r1 = feedPet(prev, combo.foodId);
      const r2 = giveDrink(r1.save, combo.drinkId);
      const boosted: PokemateSave = {
        ...r2.save,
        needs: {
          ...r2.save.needs,
          happiness: clamp(r2.save.needs.happiness + combo.bonusHappiness),
          energy: clamp(r2.save.needs.energy + combo.bonusEnergy),
        },
      };
      const finalXp = addXpAndCheckLevel(boosted, combo.bonusXp).save;
      showToast(`✨ ¡Combo ${combo.name} servido! +${combo.bonusHappiness} Felicidad`);
      showBubble(`¡Guau! ¡${combo.name} es un festín digno de un rey!`, 'dance', 5000);
      return finalXp;
    });
  };

  // Care actions
  const handleCompleteBath = () => {
    playSfx('bath');
    setSave((prev) => {
      let next: PokemateSave = {
        ...prev,
        pet: { ...prev.pet, dirtyOverlays: 0, isSleeping: false },
        needs: {
          ...prev.needs,
          hygiene: 100,
          happiness: clamp(prev.needs.happiness + 18),
          health: clamp(prev.needs.health + 10),
        },
        habits: { ...prev.habits, totalBaths: prev.habits.totalBaths + 1 },
        recent: { ...prev.recent, lastBathAt: Date.now() },
      };
      next = incrementMission(next, 'bath', 1);
      const res = addXpAndCheckLevel(next, 24);
      showToast('🛁 ¡Baño espumoso completado! Higiene al 100%');
      showBubble('¡Brillo como un diamante recién pulido! ✨🫧', 'sparkles', 5000);
      return res.save;
    });
  };

  const handleUseMedicine = (kind: 'digestivo' | 'vitamina' | 'masaje') => {
    setSave((prev) => {
      const cost = kind === 'digestivo' ? 15 : kind === 'vitamina' ? 20 : 0;
      if (prev.coins < cost) {
        showToast('No tienes suficientes monedas.');
        return prev;
      }
      playSfx('clean');
      const next: PokemateSave = {
        ...prev,
        coins: prev.coins - cost,
        pet: { ...prev.pet, healthStatus: kind === 'masaje' ? prev.pet.healthStatus : 'sano' },
        needs: {
          ...prev.needs,
          health: clamp(prev.needs.health + (kind === 'masaje' ? 12 : 35)),
          happiness: clamp(prev.needs.happiness + 10),
          energy: clamp(prev.needs.energy + (kind === 'vitamina' ? 22 : 6)),
        },
      };
      showToast(
        kind === 'masaje'
          ? '💆 ¡Masaje relajante aplicado!'
          : '💚 ¡Salud recuperada! Tu Pokémon se siente genial.'
      );
      showBubble('¡Mmm, ya me encuentro muchísimo mejor! Gracias 💚', 'hearts', 4200);
      return next;
    });
  };

  const handleDoAffection = (kind: 'acariciar' | 'cepillar' | 'abrazar') => {
    playSfx('pet');
    setSave((prev) => {
      let next: PokemateSave = {
        ...prev,
        pet: { ...prev.pet, isSleeping: false, bond: clamp(prev.pet.bond + 12, 0, 1000) },
        needs: {
          ...prev.needs,
          happiness: clamp(prev.needs.happiness + 12),
          hygiene: clamp(prev.needs.hygiene + (kind === 'cepillar' ? 10 : 0)),
        },
        habits: { ...prev.habits, totalPets: prev.habits.totalPets + 1 },
      };
      next = incrementMission(next, 'pet', 1);
      const msg =
        kind === 'cepillar'
          ? '¡Qué suave me has dejado el pelaje! 🪮'
          : kind === 'abrazar'
          ? '¡Ayyy, el mejor abrazo del mundo! 🤗💖'
          : '¡Mmm, tus mimos siempre me alegran el día! 💖';
      showBubble(msg, 'hearts', 4200);
      showToast(`💖 Vínculo +12`);
      return addXpAndCheckLevel(next, 10).save;
    });
  };

  // AI Chat
  const handleSendChat = async (text: string) => {
    const now = Date.now();
    playSfx('tap');
    const snapshot = saveRef.current;
    const withUser = appendChatMessage(snapshot, {
      id: uid('msg'),
      role: 'user',
      text,
      timestamp: now,
    });
    setSave(withUser);
    setIsThinking(true);

    const reply = await sendPetChatMessage(withUser, text);
    setIsThinking(false);
    playSfx('chat');

    if (saveRef.current.settings.ttsEnabled) {
      speakSpanish(reply.texto, true, saveRef.current.settings.ttsRate);
    }

    showBubble(reply.texto, reply.accionVisual, 6500);

    setSave((prev) => {
      let next = appendChatMessage(prev, {
        id: uid('msg'),
        role: 'pet',
        text: reply.texto,
        timestamp: Date.now(),
        emotion: reply.emocion,
        source: reply.source,
        memorySaved: reply.nuevoRecuerdo,
      });
      if (reply.nuevoRecuerdo) {
        next = addMemory(next, reply.nuevoRecuerdo, 'jugador', 'chat');
      }
      // Apply coherent game-state sync from chat action
      const hapDelta =
        reply.accionJuego === 'reir' || reply.accionJuego === 'bailar' || reply.accionJuego === 'sonrojar'
          ? 8
          : reply.accionJuego === 'enfadar_suave'
          ? -3
          : 4;
      next = {
        ...next,
        needs: { ...next.needs, happiness: clamp(next.needs.happiness + hapDelta) },
        habits: { ...next.habits, totalChats: next.habits.totalChats + 1 },
      };
      next = incrementMission(next, 'chat', 1);
      return addXpAndCheckLevel(next, 10).save;
    });
  };

  // Minigame completion
  const handleCompleteMinigame = (
    gameId: MinigameId,
    gameName: string,
    result: MinigameFinishPayload,
    energyCost: number
  ) => {
    setSave((prev) => {
      const res = completeMinigameReward(
        prev,
        gameId,
        gameName,
        result.score,
        result.coins,
        energyCost,
        result.extraFoodId,
        result.extraDrinkId
      );
      showBubble(
        res.isNewRecord
          ? `¡NUEVO RÉCORD en ${gameName}! ¡Somos imparables! 🏆`
          : `¡Qué divertido estuvo ${gameName}! Ganamos ${result.coins}🪙.`,
        'dance',
        5500
      );
      if (res.leveledUp) {
        showToast(`🎉 ¡${res.save.pet.nickname} subió al Nivel ${res.save.pet.level}!`);
      }
      return res.save;
    });
  };

  // Wardrobe
  const handleBuyOrEquipWardrobe = (itemId: string) => {
    const item = WARDROBE_MAP.get(itemId);
    if (!item) return;
    setSave((prev) => {
      const owned = item.price === 0 || prev.inventory.ownedWardrobe.includes(itemId);
      if (!owned && prev.coins < item.price) return prev;
      playSfx(owned ? 'tap' : 'coin');
      const nextOwned = owned ? prev.inventory.ownedWardrobe : [...prev.inventory.ownedWardrobe, itemId];
      showBubble(`¡Mira cómo me queda mi ${item.name} de color ${item.colorName}! ✨`, 'sparkles', 4500);
      return checkAchievements({
        ...prev,
        coins: owned ? prev.coins : prev.coins - item.price,
        inventory: { ...prev.inventory, ownedWardrobe: nextOwned },
        wardrobe: { ...prev.wardrobe, [item.slot]: itemId },
        habits: {
          ...prev.habits,
          outfitCounts: {
            ...prev.habits.outfitCounts,
            [item.name]: (prev.habits.outfitCounts[item.name] || 0) + 1,
          },
        },
      });
    });
  };

  const handleUnequipSlot = (slot: WardrobeSlot) => {
    playSfx('tap');
    setSave((prev) => ({ ...prev, wardrobe: { ...prev.wardrobe, [slot]: null } }));
  };

  // Room & World Customization
  const handleSelectWall = (wallId: string) => {
    const wall = WALL_MAP.get(wallId);
    if (!wall) return;
    setSave((prev) => {
      const owned = wall.price === 0 || prev.inventory.ownedWalls.includes(wallId);
      if (!owned && prev.coins < wall.price) return prev;
      playSfx(owned ? 'tap' : 'coin');
      return {
        ...prev,
        coins: owned ? prev.coins : prev.coins - wall.price,
        inventory: {
          ...prev.inventory,
          ownedWalls: owned ? prev.inventory.ownedWalls : [...prev.inventory.ownedWalls, wallId],
        },
        rooms: {
          ...prev.rooms,
          [prev.currentRoom]: { ...prev.rooms[prev.currentRoom], wallId },
        },
      };
    });
  };

  const handleSelectFloor = (floorId: string) => {
    const floor = FLOOR_MAP.get(floorId);
    if (!floor) return;
    setSave((prev) => {
      const owned = floor.price === 0 || prev.inventory.ownedFloors.includes(floorId);
      if (!owned && prev.coins < floor.price) return prev;
      playSfx(owned ? 'tap' : 'coin');
      return {
        ...prev,
        coins: owned ? prev.coins : prev.coins - floor.price,
        inventory: {
          ...prev.inventory,
          ownedFloors: owned ? prev.inventory.ownedFloors : [...prev.inventory.ownedFloors, floorId],
        },
        rooms: {
          ...prev.rooms,
          [prev.currentRoom]: { ...prev.rooms[prev.currentRoom], floorId },
        },
      };
    });
  };

  const handleSelectFurniture = (furnId: string) => {
    const furn = FURNITURE_MAP.get(furnId);
    if (!furn) return;
    setSave((prev) => {
      const owned = furn.price === 0 || prev.inventory.ownedFurniture.includes(furnId);
      if (!owned && prev.coins < furn.price) return prev;
      playSfx(owned ? 'tap' : 'coin');
      return {
        ...prev,
        coins: owned ? prev.coins : prev.coins - furn.price,
        inventory: {
          ...prev.inventory,
          ownedFurniture: owned ? prev.inventory.ownedFurniture : [...prev.inventory.ownedFurniture, furnId],
        },
        rooms: {
          ...prev.rooms,
          [prev.currentRoom]: { ...prev.rooms[prev.currentRoom], furnitureId: furnId },
        },
      };
    });
  };

  const handleToggleDecor = (decorId: string) => {
    const dec = DECOR_MAP.get(decorId);
    if (!dec) return;
    setSave((prev) => {
      const owned = dec.price === 0 || prev.inventory.ownedDecor.includes(decorId);
      if (!owned && prev.coins < dec.price) return prev;
      playSfx(owned ? 'tap' : 'coin');
      const curList = prev.rooms[prev.currentRoom].decorIds;
      const nextList = curList.includes(decorId)
        ? curList.filter((id) => id !== decorId)
        : [...curList, decorId];
      return {
        ...prev,
        coins: owned ? prev.coins : prev.coins - dec.price,
        inventory: {
          ...prev.inventory,
          ownedDecor: owned ? prev.inventory.ownedDecor : [...prev.inventory.ownedDecor, decorId],
        },
        rooms: {
          ...prev.rooms,
          [prev.currentRoom]: { ...prev.rooms[prev.currentRoom], decorIds: nextList },
        },
      };
    });
  };

  const handleSelectLighting = (lightingId: LightingId) => {
    playSfx('tap');
    setSave((prev) => ({
      ...prev,
      rooms: {
        ...prev.rooms,
        [prev.currentRoom]: { ...prev.rooms[prev.currentRoom], lightingId },
      },
    }));
  };

  const handleUpdatePetIdentity = (patch: {
    nickname?: string;
    tone?: ConversationTone;
    shiny?: boolean;
    spriteTint?: string;
  }) => {
    playSfx('tap');
    setSave((prev) => ({ ...prev, pet: { ...prev.pet, ...patch } }));
    showToast('✓ Ajustes del Pokémon guardados');
  };

  const handleUpdateSettings = (patch: Partial<PokemateSave['settings']>) => {
    playSfx('tap');
    setSave((prev) => ({ ...prev, settings: { ...prev.settings, ...patch } }));
  };

  // Pokemon Selector (ALL 1,025)
  const handleSelectPokemon = (dex: number, keepMemory: boolean) => {
    const sp = getSpecies(dex);
    playSfx('evolve');
    setShowSelector(false);
    setSave((prev) => {
      const next: PokemateSave = {
        ...prev,
        pet: {
          ...prev.pet,
          dex: sp.dex,
          nickname: keepMemory && prev.pet.nickname !== getSpecies(prev.pet.dex).name ? prev.pet.nickname : sp.name,
          isSleeping: false,
        },
        memories: keepMemory
          ? prev.memories
          : [
              {
                id: uid('mem'),
                text: `¡Hoy conocí a ${prev.settings.playerName} y empecé mi nueva vida como ${sp.name}!`,
                category: 'evento',
                createdAt: Date.now(),
                source: 'auto',
              },
            ],
        chatHistory: keepMemory
          ? [
              ...prev.chatHistory,
              {
                id: uid('msg'),
                role: 'pet' as const,
                text: `¡Hola ${prev.settings.playerName}! Ahora soy ${sp.name}, ¡qué ganas de vivir mil momentos juntos!`,
                timestamp: Date.now(),
                emotion: 'emocionado' as const,
                source: 'event' as const,
              },
            ].slice(-60)
          : [
              {
                id: uid('msg'),
                role: 'pet' as const,
                text: `¡Hola ${prev.settings.playerName}! Soy ${sp.name}. ¡Encantado de vivir contigo en esta casa pixel!`,
                timestamp: Date.now(),
                emotion: 'feliz' as const,
                source: 'event' as const,
              },
            ],
      };
      return next;
    });
    showBubble(`¡Hola! ¡Soy ${sp.name}, tu nuevo compañero! ✨`, 'sparkles', 5000);
    showToast(`🐾 Protagonista cambiado a ${sp.name}`);
  };

  const handleEvolvePet = (targetDex: number) => {
    const target = getSpecies(targetDex);
    playSfx('evolve');
    setSave((prev) => {
      const oldName = getSpecies(prev.pet.dex).name;
      const keepCustomNick = prev.pet.nickname !== oldName;
      let next: PokemateSave = {
        ...prev,
        pet: {
          ...prev.pet,
          dex: target.dex,
          nickname: keepCustomNick ? prev.pet.nickname : target.name,
          evolvedCount: prev.pet.evolvedCount + 1,
        },
        needs: { ...prev.needs, happiness: 100, energy: 100, health: 100 },
      };
      next = addMemory(next, `¡Evolucioné con éxito a ${target.name} junto a ${prev.settings.playerName}!`, 'evento', 'auto');
      return checkAchievements(next);
    });
    showBubble(`¡GUAAAU! ¡He evolucionado a ${target.name}! ✨🌟`, 'dance', 6500);
    showToast(`✨ ¡Evolución completada: ${target.name}!`);
    setActiveTab('casa');
  };

  const handleClaimMission = (missionId: string) => {
    playSfx('win');
    setSave((prev) => {
      const m = prev.missions.find((x) => x.id === missionId);
      if (!m || m.claimed || m.progress < m.target) return prev;
      const next: PokemateSave = {
        ...prev,
        coins: prev.coins + m.rewardCoins,
        habits: { ...prev.habits, totalCoinsEarned: prev.habits.totalCoinsEarned + m.rewardCoins },
        missions: prev.missions.map((x) => (x.id === missionId ? { ...x, claimed: true } : x)),
      };
      showToast(`🎁 Misión reclamada: +${m.rewardCoins}🪙 y +${m.rewardXp} EXP`);
      return addXpAndCheckLevel(next, m.rewardXp).save;
    });
  };

  const unclaimedMissions = save.missions.filter((m) => !m.claimed && m.progress >= m.target).length;

  return (
    <div className="h-[100dvh] w-full flex flex-col bg-[#0e1736] text-white overflow-hidden select-none">
      {/* Top HUD */}
      <TopHud
        save={save}
        onOpenSelector={() => setShowSelector(true)}
        onToggleSound={() => handleUpdateSettings({ soundEnabled: !save.settings.soundEnabled })}
      />

      {/* Main Content Area */}
      <main className="relative flex-1 min-h-0 max-w-6xl w-full mx-auto p-2 sm:p-3 overflow-hidden">
        {activeTab === 'casa' && (
          <RoomCanvas
            save={save}
            speechBubble={speechBubble}
            visualAction={visualAction}
            visualPulseKey={visualPulseKey}
            onChangeRoom={handleChangeRoom}
            onPetClick={handlePetClick}
            onCleanPoop={handleCleanPoop}
            onCollectCoin={handleCollectCoin}
            onInteractVisitor={handleInteractVisitor}
            onInteractFurniture={handleInteractFurniture}
            onSummonVisitor={handleSummonVisitor}
            onQuickSleepToggle={handleToggleSleep}
          />
        )}

        {activeTab === 'chat' && (
          <ChatPanel
            save={save}
            isThinking={isThinking}
            onSendMessage={handleSendChat}
            onToggleTts={() => handleUpdateSettings({ ttsEnabled: !save.settings.ttsEnabled })}
          />
        )}

        {activeTab === 'alimentar' && (
          <FeedPanel
            save={save}
            onBuyFood={handleBuyFood}
            onFeedFood={handleFeedFood}
            onBuyDrink={handleBuyDrink}
            onGiveDrink={handleGiveDrink}
            onServeCombo={handleServeCombo}
          />
        )}

        {activeTab === 'cuidar' && (
          <CarePanel
            save={save}
            onCleanPoop={handleCleanPoop}
            onCleanAllPoops={handleCleanAllPoops}
            onCompleteBath={handleCompleteBath}
            onToggleSleep={handleToggleSleep}
            onUseMedicine={handleUseMedicine}
            onDoAffection={handleDoAffection}
            onJumpToRoom={(room) => {
              handleChangeRoom(room);
              setActiveTab('casa');
            }}
          />
        )}

        {activeTab === 'minijuegos' && (
          <MinigamesHub save={save} onCompleteGame={handleCompleteMinigame} />
        )}

        {activeTab === 'armario' && (
          <WardrobePanel
            save={save}
            onBuyOrEquip={handleBuyOrEquipWardrobe}
            onUnequipSlot={handleUnequipSlot}
            onAdjustFit={(patch) =>
              setSave((prev) => ({ ...prev, wardrobe: { ...prev.wardrobe, ...patch } }))
            }
          />
        )}

        {activeTab === 'personalizar' && (
          <CustomizePanel
            save={save}
            onChangeRoom={handleChangeRoom}
            onSelectWall={handleSelectWall}
            onSelectFloor={handleSelectFloor}
            onSelectFurniture={handleSelectFurniture}
            onToggleDecor={handleToggleDecor}
            onSelectLighting={handleSelectLighting}
            onUpdatePetIdentity={handleUpdatePetIdentity}
            onUpdateSettings={handleUpdateSettings}
            onOpenPokemonSelector={() => setShowSelector(true)}
          />
        )}

        {activeTab === 'progreso' && (
          <ProgressMemoryPanel
            save={save}
            onAddMemory={(txt, cat: MemoryEntry['category']) => {
              playSfx('tap');
              setSave((prev) => addMemory(prev, txt, cat, 'manual'));
              showToast('🧠 Recuerdo guardado en la memoria de tu Pokémon');
            }}
            onDeleteMemory={(id) => {
              playSfx('tap');
              setSave((prev) => ({ ...prev, memories: prev.memories.filter((m) => m.id !== id) }));
            }}
            onClaimMission={handleClaimMission}
            onResetMissions={() => {
              playSfx('tap');
              setSave((prev) => ({ ...prev, missions: INITIAL_MISSIONS.map((m) => ({ ...m })) }));
              showToast('🔄 ¡Nuevas misiones listas!');
            }}
            onEvolvePet={handleEvolvePet}
          />
        )}

        {/* Toast Notification */}
        {toast && (
          <div className="pointer-events-none fixed bottom-20 left-1/2 -translate-x-1/2 z-40 px-4 py-2 rounded-xl border-2 border-[#0b1024] bg-[#ffd026] text-[#0b1024] font-arcade text-xs sm:text-sm shadow-[0_4px_0_#0b1024] max-w-[90vw] text-center">
            {toast}
          </div>
        )}
      </main>

      {/* Bottom 8-Tab Navigation */}
      <BottomNav
        activeTab={activeTab}
        poopCount={save.poops.length}
        unclaimedMissions={unclaimedMissions}
        onSelectTab={(tab) => {
          playSfx('tap');
          setActiveTab(tab);
        }}
      />

      {/* Full 1,025 Pokémon Selector Modal */}
      {showSelector && (
        <PokemonSelectorModal
          currentDex={save.pet.dex}
          favorites={save.favorites}
          onClose={() => setShowSelector(false)}
          onSelectPokemon={handleSelectPokemon}
          onToggleFavorite={(dex) =>
            setSave((prev) => ({
              ...prev,
              favorites: prev.favorites.includes(dex)
                ? prev.favorites.filter((d) => d !== dex)
                : [...prev.favorites, dex],
            }))
          }
        />
      )}
    </div>
  );
};
