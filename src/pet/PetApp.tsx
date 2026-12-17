import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  Settings,
  Sparkles,
  Users,
} from 'lucide-react';
import type { FurnitureColorId, HouseFloorId, HouseWallId } from '../farm/types';
import { subscribeAuthState } from '../game/firebase';
import {
  ANIMATION_TRICK_BY_ID,
  BATH_SUPPLY_BY_ID,
  BIOME_BY_ID,
  FLOOR_CATALOG,
  FOOD_BY_ID,
  FURNITURE_COLORS,
  FURNITURE_RECOLOR_PRICE,
  MAX_LEVEL,
  MINIGAMES_CATALOG,
  PET_CLOTHING_BY_ID,
  ROOM_DECOR_BY_ID,
  ROOM_INFO,
  SHINY_TRANSFORM_PRICE,
  WALL_CATALOG,
  xpForNextLevel,
} from './catalog';
import {
  getDialogueChoices,
  resolveDialogueChoice,
  type DialogueChoice,
  type DialogueToneFilter,
} from './dialogueEngine';
import {
  claimPokemateInteraction,
  makePokemateFriendCode,
  subscribeIncomingInteractions,
  subscribePokemateFriendRequests,
  syncMyPokemateProfile,
  type PokemateFriendRequestDoc,
  type PokemateGiftCategory,
} from './friendsService';
import { countClaimableMissions, trackMissionEvent } from './missions';
import { generateLocalPetThought } from './petThoughts';
import { pickStatRefusalLine } from './statRefusals';
import {
  applyAchievements,
  canClaimDailyReward,
  claimDailyLoginReward,
  claimMissionReward,
  clamp,
  cleanPoopById,
  createDefaultSave,
  curePetWithMedicine,
  feedItem,
  getAvailableEvolutions,
  getSpeciesInfo,
  grantXp,
  loadPetSave,
  makeId,
  savePetState,
  tickPetNeeds,
} from './store';
import type {
  CareSupplyId,
  GardenBiome,
  MinigameId,
  MissionScope,
  NavTabId,
  PetAnimationId,
  PetReaction,
  PetSave,
  RoomDecorSlot,
  RoomId,
} from './types';
import { playSfx, setSoundPrefs, stopGentleMusic } from '../pokemate/sound';
import { PetStage, type StageParticle } from '../components/pet/PetStage';
import { ChatDrawer, MobileDialogueBar } from '../components/pet/ChatDrawer';
import { ShopView } from '../components/pet/ShopView';
import { GamesHub } from '../components/pet/GamesHub';
import { SettingsProfileModal } from '../components/pet/SettingsProfileModal';
import { AchievementsModal } from '../components/pet/AchievementsModal';
import { FriendsModal } from '../components/pet/FriendsModal';
import { ProfilePortraitModal } from '../components/pet/ProfilePortraitModal';
import { PixelPortrait } from '../components/pet/PixelPortrait';
import { PixelStatsDropdown } from '../components/pet/PixelStatsDropdown';
import { StarterPickerScreen } from '../components/pet/StarterPickerScreen';
import {
  PixelCoinIcon,
  PixelNavIcon,
  PixelTrophyIcon,
} from '../components/pet/ItemPixelIcon';

const AFFECTION_CYCLE: Array<{
  reaction: PetReaction;
  particles: string[];
  line: string;
}> = [
  { reaction: 'nuzzle', particles: ['❤️', '✨'], line: 'Mmm… qué calentita tu mano.' },
  { reaction: 'twirl', particles: ['🎵', '✨'], line: '¡Bieeen, una vuelta de alegría!' },
  { reaction: 'snuggle', particles: ['💛', '🌸'], line: 'Me quedo acurrucado así un ratito…' },
  { reaction: 'head_tilt', particles: ['✨', '💗'], line: '¿Otro mimo más? ¡Sí, por favor!' },
  { reaction: 'proud', particles: ['⭐', '✨'], line: '¡Me siento el Pokémon más querido!' },
  { reaction: 'giggle', particles: ['😄', '✨'], line: '¡Ji, ji, ahí me haces cosquillas!' },
  { reaction: 'hearts', particles: ['❤️', '💛'], line: '¡Te quiero un montón!' },
];

export const PetApp: React.FC = () => {
  const initialAbsenceHoursRef = useRef<number>(0);
  const [save, setSave] = useState<PetSave>(() => {
    const loaded = loadPetSave();
    const now = Date.now();
    const elapsedHours = Math.max(0, (now - (loaded.lastTickAt || now)) / 3_600_000);
    initialAbsenceHoursRef.current = loaded.onboardingComplete ? elapsedHours : 0;
    return tickPetNeeds(loaded, now);
  });
  const [activeTab, setActiveTab] = useState<NavTabId>('jardin');
  const [mobileChatOpen, setMobileChatOpen] = useState(false);
  const [dialogueToneFilter, setDialogueToneFilter] = useState<DialogueToneFilter>('all');
  const [dialogueRerollSeed, setDialogueRerollSeed] = useState(0);
  const [showSettings, setShowSettings] = useState(false);
  const [showAchievements, setShowAchievements] = useState(false);
  const [showFriends, setShowFriends] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [friendRequests, setFriendRequests] = useState<PokemateFriendRequestDoc[]>([]);

  const [isThinking, setIsThinking] = useState(false);

  const [reaction, setReaction] = useState<PetReaction | null>(null);
  const [reactionTick, setReactionTick] = useState(0);
  const [activeTrick, setActiveTrick] = useState<PetAnimationId | null>(null);
  const [trickTick, setTrickTick] = useState(0);
  const [particles, setParticles] = useState<StageParticle[]>([]);
  const [briefFeedback, setBriefFeedback] = useState<string | null>(null);
  const [speechBubble, setSpeechBubble] = useState<string | null>(null);
  const [soapLevel, setSoapLevel] = useState(0);
  const [justRinsed, setJustRinsed] = useState(false);

  const saveRef = useRef(save);
  saveRef.current = save;
  const activeTabRef = useRef<NavTabId>(activeTab);
  activeTabRef.current = activeTab;
  const particleIdRef = useRef(1);
  const feedbackTimerRef = useRef<number | null>(null);
  const bubbleTimerRef = useRef<number | null>(null);
  const priorityBubbleUntilRef = useRef<number>(0);
  const careCooldownRef = useRef<Record<string, number>>({});
  const lastChatXpRef = useRef<number>(0);
  const lastThrowXpRef = useRef<number>(0);
  const affectionIndexRef = useRef<number>(0);
  const claimedInteractionIdsRef = useRef<Set<string>>(new Set());

  const dialoguePack = useMemo(
    () => getDialogueChoices(save, dialogueToneFilter, dialogueRerollSeed),
    [save, dialogueToneFilter, dialogueRerollSeed]
  );

  // Sync audio prefs (including gentle background music) & auto-save persistently
  useEffect(() => {
    savePetState(save);
    setSoundPrefs(save.soundEnabled, save.musicEnabled !== false);
  }, [save]);

  useEffect(() => {
    return () => {
      stopGentleMusic();
    };
  }, []);

  // Subscribe to Firebase Auth state for Friends & Visits
  useEffect(() => {
    return subscribeAuthState((user) => setAuthUser(user));
  }, []);

  // Real-time 1:1 hourly needs + natural sleep recovery + mission reset check (every 5 seconds)
  useEffect(() => {
    const iv = window.setInterval(() => {
      setSave((prev) => tickPetNeeds(prev, Date.now()));
    }, 5000);
    return () => window.clearInterval(iv);
  }, []);

  const prevPoopsCountRef = useRef<number>(save.poops.length);
  useEffect(() => {
    if (!save.onboardingComplete) {
      prevPoopsCountRef.current = save.poops.length;
      return;
    }
    if (save.poops.length > prevPoopsCountRef.current) {
      playSfx('tap');
      showBubble('¡Ups… acabo de dejar un regalito en el suelo!', 4200);
    }
    prevPoopsCountRef.current = save.poops.length;
  }, [save.poops.length, save.onboardingComplete]);

  const flashFeedback = useCallback((text: string, ms = 2500) => {
    setBriefFeedback(text);
    if (feedbackTimerRef.current) window.clearTimeout(feedbackTimerRef.current);
    feedbackTimerRef.current = window.setTimeout(() => setBriefFeedback(null), ms);
  }, []);

  const showBubble = useCallback((text: string, ms = 6800, priority = false) => {
    const now = Date.now();
    if (!priority && now < priorityBubbleUntilRef.current) return;
    if (priority) {
      priorityBubbleUntilRef.current = now + Math.min(ms, 12000);
    }
    setSpeechBubble(text);
    if (bubbleTimerRef.current) window.clearTimeout(bubbleTimerRef.current);
    bubbleTimerRef.current = window.setTimeout(() => setSpeechBubble(null), ms);
  }, []);

  // Real-time absence welcome-back reaction when returning after hours away
  useEffect(() => {
    if (!save.onboardingComplete) return;
    const hoursAway = initialAbsenceHoursRef.current;
    if (hoursAway >= 3) {
      initialAbsenceHoursRef.current = 0;
      const rounded = Math.round(hoursAway);
      let welcomeLine: string;
      if (hoursAway >= 24) {
        welcomeLine = `¡Has tardado más de un día! Te eché muchísimo de menos… necesito comida, agua y un buen cuidado.`;
      } else if (hoursAway >= 12) {
        welcomeLine = `¡Por fin vuelves tras ${rounded} horas! Ya se me nota bastante el hambre y el cansancio.`;
      } else {
        welcomeLine = `¡Hola de nuevo! Han pasado unas ${rounded} horas, me alegro mucho de verte por aquí.`;
      }
      const timer = window.setTimeout(() => {
        if ((saveRef.current.pendingPrankFrom?.length || 0) > 0) return;
        showBubble(welcomeLine, 7500);
      }, 900);
      return () => window.clearTimeout(timer);
    }
  }, [save.onboardingComplete, showBubble]);

  // Autonomous periodic contextual speech bubbles (100% local)
  useEffect(() => {
    if (!save.onboardingComplete) return;
    const triggerThought = () => {
      showBubble(generateLocalPetThought(saveRef.current), 6600);
    };

    const initialTimer = window.setTimeout(triggerThought, 11000);
    const interval = window.setInterval(triggerThought, 26000);

    return () => {
      window.clearTimeout(initialTimer);
      window.clearInterval(interval);
    };
  }, [save.onboardingComplete, showBubble]);

  const triggerParticles = useCallback((emojis: string[], count = 4) => {
    const batch: StageParticle[] = [];
    for (let i = 0; i < count; i++) {
      batch.push({
        id: particleIdRef.current++,
        emoji: emojis[i % emojis.length],
        leftPct: 26 + Math.random() * 48,
        topPct: 16 + Math.random() * 34,
      });
    }
    setParticles((prev) => [...prev, ...batch]);
    window.setTimeout(() => {
      const ids = new Set(batch.map((b) => b.id));
      setParticles((prev) => prev.filter((p) => !ids.has(p.id)));
    }, 1200);
  }, []);

  const triggerReaction = useCallback((kind: PetReaction) => {
    setReaction(kind);
    setReactionTick((t) => t + 1);
  }, []);

  // Sync PokéMate public profile (decorated house, biome, Pokémon, hats) to Firestore when signed in
  useEffect(() => {
    if (!authUser || !save.onboardingComplete) return;
    const timer = window.setTimeout(() => {
      void syncMyPokemateProfile(authUser, saveRef.current).catch(() => {});
    }, 1400);
    return () => window.clearTimeout(timer);
  }, [
    authUser,
    save.onboardingComplete,
    save.playerName,
    save.nickname,
    save.gender,
    save.dex,
    save.isShiny,
    save.level,
    save.bond,
    save.stats.mood,
    save.evolvedCount,
    save.gardenBiome,
    save.equippedClothing,
    save.roomStyles,
    save.decorColors,
    save.decorOffsets,
  ]);

  // Subscribe to friend requests & incoming pranks/gifts from friends
  useEffect(() => {
    if (!authUser || !save.onboardingComplete) {
      setFriendRequests([]);
      return;
    }
    const formatNames = (names: string[]): string => {
      const unique = Array.from(new Set(names.map((n) => n.trim()).filter(Boolean)));
      if (unique.length === 0) return 'Un amigo';
      if (unique.length === 1) return unique[0];
      return `${unique.slice(0, -1).join(', ')} y ${unique[unique.length - 1]}`;
    };

    const unsubReqs = subscribePokemateFriendRequests(authUser.uid, setFriendRequests);
    const unsubInteractions = subscribeIncomingInteractions(authUser.uid, (pending) => {
      const newPranks: typeof pending = [];
      const newGifts: typeof pending = [];

      for (const ev of pending) {
        if (claimedInteractionIdsRef.current.has(ev.id)) continue;
        claimedInteractionIdsRef.current.add(ev.id);

        void claimPokemateInteraction(ev.id).catch(() => {
          claimedInteractionIdsRef.current.delete(ev.id);
        });

        if (ev.kind === 'prank') newPranks.push(ev);
        else if (ev.kind === 'gift') newGifts.push(ev);
      }

      if (newPranks.length > 0) {
        const senderNames = Array.from(
          new Set(newPranks.map((p) => (p.fromName || 'Tu amigo').trim()).filter(Boolean))
        );
        const namesText = formatNames(senderNames);
        const complaintText =
          senderNames.length === 1
            ? `¡Grrr! ¡${namesText} me ha estado molestando mientras no estabas!`
            : `¡Grrr! ¡${namesText} me han estado molestando mientras no estabas!`;
        const curTab = activeTabRef.current;
        const onRoomStage =
          curTab === 'jardin' ||
          curTab === 'cocina' ||
          curTab === 'bano' ||
          curTab === 'dormitorio';

        if (onRoomStage) {
          playSfx('fail');
          triggerReaction('grumpy');
          triggerParticles(['💢', '💧'], 5);
          showBubble(complaintText, 12_000, true);
          flashFeedback(`💢 ¡${namesText} molestó a ${saveRef.current.nickname}!`, 4800);
        }

        const now = Date.now();
        setSave((prev) => {
          const lastTurn = prev.chatHistory[prev.chatHistory.length - 1];
          const shouldLogChat =
            !lastTurn ||
            lastTurn.role !== 'pet' ||
            lastTurn.text !== complaintText ||
            now - lastTurn.timestamp > 15_000;
          const nextHistory = shouldLogChat
            ? [
                ...prev.chatHistory,
                {
                  id: makeId('p'),
                  role: 'pet' as const,
                  text: complaintText,
                  timestamp: now,
                  emotion: 'grumpy' as const,
                },
              ].slice(-40)
            : prev.chatHistory;

          const nextPending = onRoomStage
            ? []
            : Array.from(new Set([...(prev.pendingPrankFrom || []), ...senderNames])).slice(0, 8);

          return {
            ...prev,
            isSleeping: false,
            angryUntil: now + 60_000,
            pendingPrankFrom: nextPending,
            lastAction: `${namesText} lo molestó y está enfadado`,
            chatHistory: nextHistory,
            chatMemory: {
              ...prev.chatMemory,
              activeChainId: null,
              lastTopic: 'prank_alert',
            },
            stats: {
              ...prev.stats,
              mood: clamp(prev.stats.mood - Math.min(28, 12 * newPranks.length)),
              love: clamp(prev.stats.love - Math.min(18, 6 * newPranks.length)),
            },
          };
        });
      }

      for (const ev of newGifts) {
        playSfx('win');
        triggerReaction('hearts');
        triggerParticles(['🎁', '✨', '💛'], 6);
        showBubble(
          `🎁 ¡Mira! ¡${ev.fromName} me ha mandado ${ev.qty}× ${ev.itemLabel}!${
            ev.note ? ` («${ev.note}»)` : ''
          }`,
          7500
        );
        flashFeedback(`🎁 Regalo de ${ev.fromName}: +${ev.qty} ${ev.itemLabel}`, 4200);
        setSave((prev) => {
          let nextCoins = prev.coins;
          let nextInv = prev.inventory;
          let nextSupplies = prev.bathSupplies;
          if (ev.giftCategory === 'coins') {
            nextCoins += ev.qty;
          } else if (ev.giftCategory === 'food' && ev.itemId) {
            nextInv = { ...prev.inventory, [ev.itemId]: (prev.inventory[ev.itemId] || 0) + ev.qty };
          } else if (ev.giftCategory === 'supply' && ev.itemId in prev.bathSupplies) {
            const sk = ev.itemId as keyof PetSave['bathSupplies'];
            nextSupplies = { ...prev.bathSupplies, [sk]: (prev.bathSupplies[sk] || 0) + ev.qty };
          }
          return applyAchievements({
            ...prev,
            coins: nextCoins,
            inventory: nextInv,
            bathSupplies: nextSupplies,
            lastAction: `recibió un regalo de ${ev.fromName}: ${ev.itemLabel}`,
            stats: {
              ...prev.stats,
              mood: clamp(prev.stats.mood + 8),
              love: clamp(prev.stats.love + 6),
            },
          }).state;
        });
      }
    });

    return () => {
      unsubReqs();
      unsubInteractions();
    };
  }, [authUser, save.onboardingComplete, flashFeedback, showBubble, triggerParticles, triggerReaction]);

  // Announce queued offline/deferred friend prank as soon as the player is on a room stage
  useEffect(() => {
    if (!save.onboardingComplete) return;
    const isRoom =
      activeTab === 'jardin' ||
      activeTab === 'cocina' ||
      activeTab === 'bano' ||
      activeTab === 'dormitorio';
    const pendingNames = save.pendingPrankFrom || [];
    if (!isRoom || pendingNames.length === 0) return;

    const unique = Array.from(new Set(pendingNames.map((n) => n.trim()).filter(Boolean)));
    const namesText =
      unique.length <= 1
        ? unique[0] || 'Un amigo'
        : `${unique.slice(0, -1).join(', ')} y ${unique[unique.length - 1]}`;
    const complaintText =
      unique.length <= 1
        ? `¡Grrr! ¡${namesText} me ha estado molestando mientras no estabas!`
        : `¡Grrr! ¡${namesText} me han estado molestando mientras no estabas!`;

    playSfx('fail');
    triggerReaction('grumpy');
    triggerParticles(['💢', '💧'], 5);
    showBubble(complaintText, 12_000, true);
    flashFeedback(`💢 ¡${namesText} molestó a ${saveRef.current.nickname}!`, 4800);

    setSave((prev) => ({
      ...prev,
      pendingPrankFrom: [],
    }));
  }, [
    activeTab,
    save.onboardingComplete,
    save.pendingPrankFrom,
    flashFeedback,
    showBubble,
    triggerParticles,
    triggerReaction,
  ]);

  // First-time onboarding screen
  if (!save.onboardingComplete) {
    return (
      <StarterPickerScreen
        onConfirmStarter={({ dex, nickname, gender, playerName }) => {
          playSfx('win');
          const fresh = createDefaultSave(dex, {
            onboardingComplete: true,
            nickname,
            gender,
            playerName,
          });
          setSave(fresh);
          setActiveTab('jardin');
          flashFeedback(`¡Bienvenido, ${fresh.nickname}!`, 3000);
        }}
      />
    );
  }

  const handleNavSelect = (tab: NavTabId) => {
    playSfx('tap');
    setMobileChatOpen(false);
    setActiveTab(tab);
    if (tab === 'jardin' || tab === 'cocina' || tab === 'bano' || tab === 'dormitorio') {
      setSave((prev) => ({
        ...prev,
        room: tab,
        isSleeping: tab === 'dormitorio' ? prev.isSleeping : false,
      }));
    }
  };

  // Hold-Grab & Throw reaction (soft = fun, hard = hurt & grumpy)
  const handlePetThrow = (intensity: 'soft' | 'hard') => {
    const now = Date.now();
    if (intensity === 'hard') {
      playSfx('fail');
      triggerReaction('grumpy');
      triggerParticles(['💢', '💧'], 5);
      showBubble('¡Ay! ¡Me dolió! No me lances tan brusco…', 5200);
      flashFeedback(`💢 ¡A ${saveRef.current.nickname} le dolió ese lanzamiento!`, 2800);
      setSave((prev) =>
        applyAchievements({
          ...prev,
          isSleeping: false,
          angryUntil: now + 28_000,
          lastAction: 'lo lanzaste muy fuerte y se enfadó porque le dolió',
          stats: {
            ...prev.stats,
            mood: clamp(prev.stats.mood - 12),
            love: clamp(prev.stats.love - 8),
          },
          metrics: {
            ...prev.metrics,
            throwsHard: (prev.metrics.throwsHard || 0) + 1,
          },
        }).state
      );
      return;
    }

    if (saveRef.current.stats.mood >= 98 && saveRef.current.stats.love >= 98) {
      playSfx('tap');
      triggerReaction('head_tilt');
      triggerParticles(['😅', '✨'], 3);
      showBubble(pickStatRefusalLine('mood'), 4200);
      flashFeedback('¡Ya está contentísimo!', 2000);
      return;
    }

    playSfx('jump');
    triggerReaction('giggle');
    triggerParticles(['✨', '😄', '🎵'], 5);
    showBubble('¡Wheee! ¡Qué divertido volar suave así!', 4000);
    const canGainXp = now - lastThrowXpRef.current >= 9000;
    if (canGainXp) lastThrowXpRef.current = now;

    setSave((prev) => {
      const deservesXp = canGainXp && prev.stats.love < 94;
      const base: PetSave = {
        ...prev,
        isSleeping: false,
        lastAction: 'jugasteis a lanzarlo suavemente por el aire',
        stats: {
          ...prev.stats,
          mood: clamp(prev.stats.mood + 4),
          love: clamp(prev.stats.love + 2),
        },
        metrics: {
          ...prev.metrics,
          throwsFun: (prev.metrics.throwsFun || 0) + 1,
        },
      };
      const res = deservesXp
        ? grantXp(base, 2, 2)
        : { state: applyAchievements(base).state, leveledUp: false, coinBonus: 0 };
      if (res.leveledUp) {
        playSfx('levelup');
        flashFeedback(`¡Nivel ${res.state.level}! +${res.coinBonus} monedas`, 3200);
      }
      return res.state;
    });
  };

  // Gentle, varied affection petting (refuses playfully when love is maxed out)
  const handlePetTap = () => {
    const cur = saveRef.current;
    const stillAngry = (cur.angryUntil || 0) > Date.now();
    if (!cur.isSleeping && !cur.isSick && !stillAngry && cur.stats.love >= 98) {
      playSfx('tap');
      triggerReaction('head_tilt');
      triggerParticles(['😅', '💗'], 3);
      showBubble(pickStatRefusalLine('love'), 4400);
      flashFeedback('¡Demasiados mimos por ahora!', 2000);
      return;
    }

    playSfx('pet');
    if (cur.isSleeping) {
      triggerReaction('snuggle');
      triggerParticles(['💤', '💛'], 3);
    } else if (cur.isSick) {
      triggerReaction('snuggle');
      triggerParticles(['💛', '🌡️'], 3);
      showBubble('Gracias por los mimos… pero creo que necesito medicina del botiquín.', 4500);
    } else if (stillAngry) {
      triggerReaction('head_tilt');
      triggerParticles(['💛', '💧'], 3);
      showBubble('Mmmf… sigo un poco enfadado, pero esos mimos ayudan.', 4200);
    } else {
      const anim = AFFECTION_CYCLE[affectionIndexRef.current % AFFECTION_CYCLE.length];
      affectionIndexRef.current += 1;
      triggerReaction(anim.reaction);
      triggerParticles(anim.particles, 4);
      if (affectionIndexRef.current % 2 === 1) {
        showBubble(anim.line, 3800);
      }
    }

    setSave((prev) => {
      const deservesXp = prev.stats.love < 90;
      const now = Date.now();
      const softenedAngryUntil =
        (prev.angryUntil || 0) > now ? Math.max(now, (prev.angryUntil || 0) - 10_000) : 0;
      const base: PetSave = {
        ...prev,
        angryUntil: softenedAngryUntil,
        lastAction: prev.isSleeping
          ? 'lo acariciaste suavemente mientras dormía'
          : 'lo acariciaste con cariño',
        stats: {
          ...prev.stats,
          love: clamp(prev.stats.love + 3),
          mood: clamp(prev.stats.mood + 2),
        },
        metrics: { ...prev.metrics, pets: prev.metrics.pets + 1 },
      };
      const { state, leveledUp, coinBonus } = deservesXp
        ? grantXp(base, 2, 2)
        : { state: applyAchievements(base).state, leveledUp: false, coinBonus: 0 };
      if (leveledUp) {
        playSfx('levelup');
        flashFeedback(`¡Nivel ${state.level}! +${coinBonus} monedas`, 3200);
      }
      return trackMissionEvent(state, 'pet', 1);
    });
  };

  const handleCleanPoop = (poopId: string) => {
    playSfx('clean');
    triggerParticles(['✨', '🫧', '🪙'], 5);
    setSave((prev) => {
      const res = cleanPoopById(prev, poopId);
      if (!res.ok) return prev;
      flashFeedback(
        res.leveledUp
          ? `¡Nivel ${res.state.level}! +${res.coinBonus + 2} monedas`
          : '¡Limpio! +2 monedas · +4 XP'
      );
      return trackMissionEvent(res.state, 'poop', 1);
    });
  };

  const handleCompleteGame = (gameId: MinigameId, score: number, rawCoins: number) => {
    const meta = MINIGAMES_CATALOG.find((g) => g.id === gameId);
    const coins = Math.max(1, Math.min(10, Math.round(rawCoins)));
    playSfx('win');
    triggerReaction('twirl');
    triggerParticles(['🪙', '⭐', '✨'], 5);
    setSave((prev) => {
      const prevBest = prev.minigameBestScores[gameId] || 0;
      const xpGain = Math.min(26, 6 + Math.round(coins * 1.8));
      const base: PetSave = {
        ...prev,
        isSleeping: false,
        coins: prev.coins + coins,
        lastAction: `jugasteis a ${meta?.title || 'un minijuego'} y lograsteis ${score} puntos`,
        minigameBestScores: {
          ...prev.minigameBestScores,
          [gameId]: Math.max(prevBest, score),
        },
        stats: {
          ...prev.stats,
          energy: clamp(prev.stats.energy - 15),
          hunger: clamp(prev.stats.hunger - 10),
          thirst: clamp(prev.stats.thirst - 12),
          hygiene: clamp(prev.stats.hygiene - 9),
          love: clamp(prev.stats.love + 8),
          mood: clamp(prev.stats.mood + 14),
        },
        metrics: {
          ...prev.metrics,
          minigames: prev.metrics.minigames + 1,
          bestMinigameScore: Math.max(prev.metrics.bestMinigameScore, score),
        },
      };
      const { state, leveledUp, coinBonus } = grantXp(base, xpGain, 6);
      const tracked = trackMissionEvent(
        trackMissionEvent(state, 'minigame', 1),
        'coins_earned',
        coins + coinBonus
      );
      flashFeedback(
        leveledUp
          ? `¡Nivel ${state.level}! +${coins + coinBonus} monedas`
          : `+${coins} monedas · +${xpGain} XP`,
        3200
      );
      return tracked;
    });
  };

  const handleFeed = (itemId: string) => {
    const item = FOOD_BY_ID.get(itemId);
    if (!item) return;
    const cur = saveRef.current;
    if ((cur.inventory[itemId] || 0) <= 0) {
      flashFeedback('Sin existencias · Cómpralo en la pestaña Tienda');
      return;
    }
    const isDrink = item.kind === 'bebida';
    if ((isDrink && cur.stats.thirst >= 98) || (!isDrink && cur.stats.hunger >= 98)) {
      playSfx('tap');
      triggerReaction('grumpy');
      triggerParticles(['🙅', '💭'], 3);
      showBubble(pickStatRefusalLine(isDrink ? 'thirst' : 'hunger'), 4400);
      flashFeedback(isDrink ? '¡Bebida al máximo!' : '¡Comida al máximo!', 2200);
      return;
    }

    const preview = feedItem(cur, itemId);
    if (!preview.ok) return;

    playSfx(preview.leveledUp ? 'levelup' : isDrink ? 'drink' : 'eat');
    triggerReaction(isDrink ? 'drink' : 'eat');
    triggerParticles(
      isDrink ? [item.emoji, '💧', '✨', '😋'] : [item.emoji, '✨', '😋', '💛'],
      5
    );
    if (preview.leveledUp) {
      flashFeedback(`¡Nivel ${preview.state.level}! +${preview.coinBonus} monedas`, 3200);
    } else {
      showBubble(
        isDrink
          ? `¡Mmm, qué fresquito está ${item.name.toLowerCase()}!`
          : `¡Ñam, ñam! ¡Qué rico sabe ${item.name.toLowerCase()}!`,
        3400
      );
      flashFeedback(`${item.emoji} ${item.name} (-1)`);
    }

    setSave((prev) => {
      const res = feedItem(prev, itemId);
      if (!res.ok) return prev;
      return trackMissionEvent(res.state, isDrink ? 'drink' : 'feed', 1);
    });
  };

  // Consumable bath actions: soap & shower water are consumed on use; dryer must be bought in Shop!
  const handleBathAction = (tool: 'soap' | 'rinse' | 'dry') => {
    const cur = saveRef.current;

    if (tool === 'soap') {
      if (soapLevel >= 70) {
        flashFeedback('¡Ya tiene mucha espuma! Ahora dale Ducha');
        return;
      }
      if (cur.stats.hygiene >= 98 && soapLevel === 0) {
        playSfx('tap');
        triggerReaction('grumpy');
        triggerParticles(['🫧', '🙅'], 3);
        showBubble(pickStatRefusalLine('hygiene'), 4400);
        flashFeedback('¡Higiene al máximo!', 2200);
        return;
      }
      if (cur.bathSupplies.jabon_espuma <= 0) {
        playSfx('tap');
        flashFeedback('Sin Jabón · Cómpralo en Tienda > Cuidados', 3000);
        return;
      }
      playSfx('bubble');
      setSoapLevel(80);
      setJustRinsed(false);
      triggerReaction('wiggle');
      triggerParticles(['🫧', '🫧'], 5);
      setSave((prev) => ({
        ...prev,
        bathSupplies: {
          ...prev.bathSupplies,
          jabon_espuma: Math.max(0, prev.bathSupplies.jabon_espuma - 1),
        },
      }));
      flashFeedback('¡Enjabonado! Usa Ducha para aclarar');
      return;
    }

    if (tool === 'rinse') {
      const hadSoap = soapLevel >= 35;
      if (!hadSoap && cur.stats.hygiene >= 98) {
        playSfx('tap');
        triggerReaction('grumpy');
        triggerParticles(['💧', '🙅'], 3);
        showBubble(pickStatRefusalLine('hygiene'), 4400);
        flashFeedback('¡Ya está limpísimo!', 2200);
        return;
      }
      if (cur.bathSupplies.agua_ducha <= 0) {
        playSfx('tap');
        flashFeedback('Sin Agua de Ducha · Cómprala en Tienda > Cuidados', 3000);
        return;
      }
      playSfx('bath');
      const alreadyClean = !hadSoap && cur.stats.hygiene >= 94;
      setSoapLevel(0);
      setJustRinsed(true);
      triggerReaction('sparkle');
      triggerParticles(['💧', '✨'], 5);
      const predicted = (() => {
        const gain = hadSoap ? 32 : 14;
        const base: PetSave = {
          ...cur,
          isSleeping: false,
          bathSupplies: {
            ...cur.bathSupplies,
            agua_ducha: Math.max(0, cur.bathSupplies.agua_ducha - 1),
          },
          lastAction: hadSoap
            ? 'le diste un baño completo con espuma y ducha'
            : 'le diste un aclarado con agua de ducha',
          stats: {
            ...cur.stats,
            hygiene: clamp(cur.stats.hygiene + gain),
            mood: clamp(cur.stats.mood + (hadSoap ? 6 : 3)),
            love: clamp(cur.stats.love + (hadSoap ? 4 : 1)),
          },
          metrics: {
            ...cur.metrics,
            baths: cur.metrics.baths + (hadSoap ? 1 : 0),
          },
        };
        if (alreadyClean) return { state: base, leveledUp: false };
        return grantXp(base, hadSoap ? 8 : 3, hadSoap ? 4 : 2);
      })();
      if (alreadyClean) {
        flashFeedback('Ya estaba limpio (-1 Ducha)');
      } else {
        flashFeedback(
          predicted.leveledUp
            ? `¡Nivel ${predicted.state.level}!`
            : hadSoap
            ? '¡Aclarado! Ahora puedes secar'
            : 'Aclarado (-1 Ducha)'
        );
      }

      setSave((prev) => {
        if ((prev.bathSupplies.agua_ducha || 0) <= 0) return prev;
        const gain = hadSoap ? 32 : 14;
        const base: PetSave = {
          ...prev,
          isSleeping: false,
          bathSupplies: {
            ...prev.bathSupplies,
            agua_ducha: Math.max(0, prev.bathSupplies.agua_ducha - 1),
          },
          lastAction: hadSoap
            ? 'le diste un baño completo con espuma y ducha'
            : 'le diste un aclarado con agua de ducha',
          stats: {
            ...prev.stats,
            hygiene: clamp(prev.stats.hygiene + gain),
            mood: clamp(prev.stats.mood + (hadSoap ? 6 : 3)),
            love: clamp(prev.stats.love + (hadSoap ? 4 : 1)),
          },
          metrics: {
            ...prev.metrics,
            baths: prev.metrics.baths + (hadSoap ? 1 : 0),
          },
        };
        if (alreadyClean) return base;
        const { state } = grantXp(base, hadSoap ? 8 : 3, hadSoap ? 4 : 2);
        return trackMissionEvent(state, hadSoap ? 'bath' : 'care', 1);
      });
      return;
    }

    // Dry requires purchasing the Hair Dryer in Shop!
    if (!cur.hasHairDryer) {
      playSfx('tap');
      flashFeedback('Compra el Secador en Tienda > Cuidados', 3000);
      return;
    }

    if (!justRinsed && cur.stats.hygiene >= 92) {
      playSfx('tap');
      triggerReaction('head_tilt');
      showBubble(pickStatRefusalLine('hygiene'), 4200);
      flashFeedback('Ya está sequito y suave');
      return;
    }

    playSfx('clean');
    setSoapLevel(0);
    setJustRinsed(false);
    triggerReaction('nuzzle');
    triggerParticles(['✨', '💛'], 5);
    flashFeedback('¡Seco y reluciente! ✨');
    setSave((prev) => {
      const base: PetSave = {
        ...prev,
        isSleeping: false,
        lastAction: 'lo secaste con el secador calentito',
        stats: {
          ...prev.stats,
          hygiene: clamp(prev.stats.hygiene + 10),
          mood: clamp(prev.stats.mood + 6),
          love: clamp(prev.stats.love + 4),
        },
        metrics: { ...prev.metrics, careUses: prev.metrics.careUses + 1 },
      };
      const { state } = grantXp(base, 4, 3);
      return trackMissionEvent(state, 'care', 1);
    });
  };

  // Interactive care tools & consumables across Baño, Jardín y Dormitorio
  const handleCareAction = (supplyId: CareSupplyId) => {
    const cur = saveRef.current;
    const sup = BATH_SUPPLY_BY_ID.get(supplyId);
    if (!sup) return;

    // Refuse cleanly BEFORE consuming supplies or triggering tool cooldown when target stats are already maxed
    if (supplyId === 'cepillo_pelaje' && cur.stats.hygiene >= 98 && cur.stats.love >= 98) {
      playSfx('tap');
      triggerReaction('head_tilt');
      showBubble(pickStatRefusalLine('love'), 4200);
      flashFeedback('¡Ya brilla y tiene mucho cariño!', 2200);
      return;
    }
    if (supplyId === 'colonia_floral' && cur.stats.hygiene >= 98 && cur.stats.mood >= 98) {
      playSfx('tap');
      triggerReaction('grumpy');
      showBubble(pickStatRefusalLine('hygiene'), 4200);
      flashFeedback('¡Higiene y ánimo al máximo!', 2200);
      return;
    }
    if (supplyId === 'pelota_jardin' && cur.stats.mood >= 98) {
      playSfx('tap');
      triggerReaction('head_tilt');
      showBubble(pickStatRefusalLine('mood'), 4200);
      flashFeedback('¡Ánimo al máximo!', 2200);
      return;
    }
    if (supplyId === 'burbujero' && cur.stats.mood >= 98 && cur.stats.love >= 98) {
      playSfx('tap');
      triggerReaction('head_tilt');
      showBubble(pickStatRefusalLine('mood'), 4200);
      flashFeedback('¡Ánimo y amor al máximo!', 2200);
      return;
    }
    if (supplyId === 'vitamina_baya' && cur.stats.energy >= 98) {
      playSfx('tap');
      triggerReaction('bounce');
      showBubble(pickStatRefusalLine('energy'), 4200);
      flashFeedback('¡Energía al máximo!', 2200);
      return;
    }
    if (supplyId === 'caja_musica' && cur.stats.energy >= 98 && cur.stats.mood >= 98) {
      playSfx('tap');
      triggerReaction('head_tilt');
      showBubble(pickStatRefusalLine('energy'), 4200);
      flashFeedback('¡Descansado y feliz al 100%!', 2200);
      return;
    }
    if (
      (supplyId === 'jarabe_baya' ||
        supplyId === 'pocion_curativa' ||
        supplyId === 'antidoto_estelar') &&
      !cur.isSick &&
      cur.stats.energy >= 98 &&
      cur.stats.mood >= 98 &&
      cur.stats.hygiene >= 98
    ) {
      playSfx('tap');
      triggerReaction('grumpy');
      showBubble(pickStatRefusalLine('healthy'), 4200);
      flashFeedback('¡Está sanísimo!', 2200);
      return;
    }

    const now = Date.now();
    if (sup.kind === 'herramienta') {
      const owned =
        supplyId === 'secador_aire'
          ? cur.hasHairDryer
          : Boolean(cur.ownedCareTools[supplyId as keyof PetSave['ownedCareTools']]);
      if (!owned) {
        playSfx('tap');
        flashFeedback(`Compra ${sup.name} en Tienda > Cuidados`, 2800);
        return;
      }
      const lastUsed = careCooldownRef.current[supplyId] || 0;
      if (now - lastUsed < 12000) {
        const secs = Math.ceil((12000 - (now - lastUsed)) / 1000);
        flashFeedback(`Espera ${secs}s para volver a usar ${sup.name}`, 1800);
        return;
      }
      careCooldownRef.current[supplyId] = now;
    } else {
      const stockKey = supplyId as keyof PetSave['bathSupplies'];
      if ((cur.bathSupplies[stockKey] || 0) <= 0) {
        playSfx('tap');
        flashFeedback(`Sin ${sup.name.split(' (')[0]} · Cómpralo en Tienda > Cuidados`, 2800);
        return;
      }
    }

    if (supplyId === 'cepillo_pelaje') {
      playSfx('pet');
      triggerReaction('snuggle');
      triggerParticles(['✨', '💛'], 5);
      showBubble('¡Mmm, qué gusto da el cepillo suave!', 4200);
      flashFeedback('¡Pelaje brillante! ✨');
      setSave((prev) => {
        const base: PetSave = {
          ...prev,
          isSleeping: false,
          lastAction: 'lo cepillaste suavemente hasta dejarlo brillante',
          stats: {
            ...prev.stats,
            hygiene: clamp(prev.stats.hygiene + 6),
            love: clamp(prev.stats.love + 9),
            mood: clamp(prev.stats.mood + 5),
          },
          metrics: { ...prev.metrics, careUses: prev.metrics.careUses + 1 },
        };
        const { state } = grantXp(base, 4, 3);
        return trackMissionEvent(state, 'care', 1);
      });
      return;
    }

    if (supplyId === 'colonia_floral') {
      playSfx('bubble');
      triggerReaction('twirl');
      triggerParticles(['🌸', '✨', '💛'], 5);
      showBubble('¡Huelo a flores recién cortadas!', 4200);
      flashFeedback('¡Aroma floral! 🌸 (-1)');
      setSave((prev) => {
        if ((prev.bathSupplies.colonia_floral || 0) <= 0) return prev;
        const base: PetSave = {
          ...prev,
          isSleeping: false,
          bathSupplies: {
            ...prev.bathSupplies,
            colonia_floral: Math.max(0, prev.bathSupplies.colonia_floral - 1),
          },
          lastAction: 'le pusiste colonia floral de bayas',
          stats: {
            ...prev.stats,
            hygiene: clamp(prev.stats.hygiene + 14),
            mood: clamp(prev.stats.mood + 13),
            love: clamp(prev.stats.love + 4),
          },
          metrics: { ...prev.metrics, careUses: prev.metrics.careUses + 1 },
        };
        const { state } = grantXp(base, 5, 3);
        return trackMissionEvent(state, 'care', 1);
      });
      return;
    }

    if (supplyId === 'pelota_jardin') {
      if (cur.stats.energy < 16) {
        playSfx('tap');
        showBubble('Estoy demasiado cansado para correr tras la pelota…', 4200);
        flashFeedback('Necesita dormir antes de jugar');
        return;
      }
      playSfx('pet');
      triggerReaction('bounce');
      triggerParticles(['⚽', '✨', '💛'], 5);
      showBubble('¡Tírala otra vez, casi la atrapo al vuelo!', 4200);
      flashFeedback('¡Partidito en el jardín! ⚽');
      setSave((prev) => {
        const base: PetSave = {
          ...prev,
          isSleeping: false,
          lastAction: 'jugasteis a la pelota en el jardín',
          stats: {
            ...prev.stats,
            energy: clamp(prev.stats.energy - 14),
            thirst: clamp(prev.stats.thirst - 10),
            hygiene: clamp(prev.stats.hygiene - 6),
            mood: clamp(prev.stats.mood + 15),
            love: clamp(prev.stats.love + 8),
          },
          metrics: { ...prev.metrics, careUses: prev.metrics.careUses + 1 },
        };
        const { state } = grantXp(base, 5, 3);
        return trackMissionEvent(state, 'care', 1);
      });
      return;
    }

    if (supplyId === 'burbujero') {
      playSfx('bubble');
      triggerReaction('giggle');
      triggerParticles(['🫧', '✨', '🌈'], 6);
      showBubble('¡Mira cuántas pompas de colores, ji ji!', 4200);
      flashFeedback('¡Lluvia de pompas! 🫧 (-1)');
      setSave((prev) => {
        if ((prev.bathSupplies.burbujero || 0) <= 0) return prev;
        const base: PetSave = {
          ...prev,
          isSleeping: false,
          bathSupplies: {
            ...prev.bathSupplies,
            burbujero: Math.max(0, prev.bathSupplies.burbujero - 1),
          },
          lastAction: 'soplasteis pompas mágicas en el jardín',
          stats: {
            ...prev.stats,
            energy: clamp(prev.stats.energy - 5),
            mood: clamp(prev.stats.mood + 14),
            love: clamp(prev.stats.love + 8),
          },
          metrics: { ...prev.metrics, careUses: prev.metrics.careUses + 1 },
        };
        const { state } = grantXp(base, 5, 3);
        return trackMissionEvent(state, 'care', 1);
      });
      return;
    }

    if (supplyId === 'vitamina_baya') {
      playSfx('eat');
      triggerReaction('proud');
      triggerParticles(['⚡', '🍇', '✨'], 5);
      showBubble('¡Uf, qué amarga, pero menuda recarga de energía!', 4200);
      flashFeedback('¡Energía +22! ⚡ (-1)');
      setSave((prev) => {
        if ((prev.bathSupplies.vitamina_baya || 0) <= 0) return prev;
        const base: PetSave = {
          ...prev,
          isSleeping: false,
          bathSupplies: {
            ...prev.bathSupplies,
            vitamina_baya: Math.max(0, prev.bathSupplies.vitamina_baya - 1),
          },
          lastAction: 'tomó una vitamina natural de bayas',
          stats: {
            ...prev.stats,
            energy: clamp(prev.stats.energy + 22),
            hunger: clamp(prev.stats.hunger + 4),
            mood: clamp(prev.stats.mood - 4),
          },
          metrics: { ...prev.metrics, careUses: prev.metrics.careUses + 1 },
        };
        const { state } = grantXp(base, 4, 2);
        return trackMissionEvent(state, 'care', 1);
      });
      return;
    }

    if (
      supplyId === 'jarabe_baya' ||
      supplyId === 'pocion_curativa' ||
      supplyId === 'antidoto_estelar'
    ) {
      const preview = curePetWithMedicine(cur, supplyId);
      if (!preview.ok) {
        playSfx('tap');
        flashFeedback('Sin medicina · Cómprala en Tienda > Cuidados', 2600);
        return;
      }
      playSfx(preview.leveledUp ? 'levelup' : 'heal');
      triggerReaction('heal');
      triggerParticles(['💚', '✨', '⭐', '💛'], 6);
      showBubble(
        preview.wasSick
          ? '¡Uf, qué alivio! Ya me encuentro muchísimo mejor, gracias.'
          : '¡Qué sabor más refrescante! Me siento con fuerza.',
        4400
      );
      flashFeedback(
        preview.leveledUp ? `¡Curado y Nivel ${preview.state.level}!` : `${preview.message} (-1)`,
        3000
      );
      setSave((prev) => {
        const res = curePetWithMedicine(prev, supplyId);
        if (!res.ok) return prev;
        return trackMissionEvent(res.state, 'care', 1);
      });
      return;
    }

    if (supplyId === 'caja_musica') {
      playSfx('sleep');
      triggerReaction('snuggle');
      triggerParticles(['🎵', '🌙', '✨'], 5);
      showBubble('Esa melodía es tan tranquila… me relaja muchísimo.', 4500);
      flashFeedback('Nana sonando… 🎵');
      setSave((prev) => {
        const base: PetSave = {
          ...prev,
          lastAction: 'pusiste la caja musical de nanas en el dormitorio',
          stats: {
            ...prev.stats,
            energy: clamp(prev.stats.energy + 10),
            love: clamp(prev.stats.love + 7),
            mood: clamp(prev.stats.mood + 6),
          },
          metrics: { ...prev.metrics, careUses: prev.metrics.careUses + 1 },
        };
        const { state } = grantXp(base, 4, 3);
        return trackMissionEvent(state, 'care', 1);
      });
    }
  };

  const handleQuickHeal = () => {
    const cur = saveRef.current;
    if ((cur.bathSupplies.jarabe_baya || 0) > 0) {
      handleCareAction('jarabe_baya');
    } else if ((cur.bathSupplies.pocion_curativa || 0) > 0) {
      handleCareAction('pocion_curativa');
    } else if ((cur.bathSupplies.antidoto_estelar || 0) > 0) {
      handleCareAction('antidoto_estelar');
    } else {
      playSfx('tap');
      flashFeedback('Sin medicinas · Ve a Tienda > Cuidados para comprar', 3200);
      setActiveTab('tienda');
    }
  };

  const handleClaimDailyReward = () => {
    setSave((prev) => {
      const res = claimDailyLoginReward(prev);
      if (!res.ok) return prev;
      playSfx(res.leveledUp ? 'levelup' : 'win');
      triggerReaction('sparkle');
      triggerParticles(['🎁', '🪙', '⭐', '✨'], 6);
      flashFeedback(
        res.leveledUp
          ? `¡Regalo Día ${res.streak} y Nivel ${res.state.level}! +${res.coins} monedas`
          : `¡Regalo Día ${res.streak}! +${res.coins} monedas · +${res.xp} XP`,
        3400
      );
      showBubble('¡Bieeen! Qué ilusión nuestra recompensa diaria juntos.', 4800);
      return res.state;
    });
  };

  const handleToggleSleep = () => {
    const cur = saveRef.current;
    if (!cur.isSleeping && cur.stats.energy >= 98) {
      playSfx('tap');
      triggerReaction('bounce');
      triggerParticles(['⚡', '😄'], 4);
      showBubble(pickStatRefusalLine('energy'), 4600);
      flashFeedback('¡Energía al 100%, no quiere dormir!', 2400);
      return;
    }
    playSfx('sleep');
    setSave((prev) => {
      const sleeping = !prev.isSleeping;
      if (sleeping) {
        triggerParticles(['💤', '🌙'], 3);
        flashFeedback('Descansando poco a poco…');
      } else {
        triggerReaction('bounce');
        flashFeedback('¡Buenos días!');
      }
      return {
        ...prev,
        isSleeping: sleeping,
        lastAction: sleeping
          ? 'apagaste la luz para que duerma tranquilamente'
          : 'encendiste la luz para despertarlo',
        metrics: { ...prev.metrics, naps: prev.metrics.naps + (sleeping ? 1 : 0) },
      };
    });
  };

  // --- SHOP ACTIONS ---
  const handleBuyFood = (itemId: string) => {
    const item = FOOD_BY_ID.get(itemId);
    if (!item) return;
    setSave((prev) => {
      if (prev.level < item.unlockLevel || prev.coins < item.price) return prev;
      playSfx('coin');
      flashFeedback(`Comprado: ${item.name}`);
      return {
        ...prev,
        coins: prev.coins - item.price,
        inventory: {
          ...prev.inventory,
          [itemId]: (prev.inventory[itemId] || 0) + 1,
        },
      };
    });
  };

  const handleBuyBathSupply = (supplyId: CareSupplyId) => {
    const sup = BATH_SUPPLY_BY_ID.get(supplyId);
    if (!sup) return;
    setSave((prev) => {
      if (prev.level < sup.unlockLevel || prev.coins < sup.price) return prev;
      if (sup.kind === 'herramienta') {
        const toolKey = supplyId as keyof PetSave['ownedCareTools'];
        const alreadyOwned =
          supplyId === 'secador_aire' ? prev.hasHairDryer : Boolean(prev.ownedCareTools[toolKey]);
        if (alreadyOwned) return prev;
        playSfx('win');
        flashFeedback(`¡${sup.name} desbloqueado!`);
        const nextTools =
          supplyId === 'secador_aire'
            ? prev.ownedCareTools
            : { ...prev.ownedCareTools, [toolKey]: true };
        return applyAchievements({
          ...prev,
          coins: prev.coins - sup.price,
          hasHairDryer: supplyId === 'secador_aire' ? true : prev.hasHairDryer,
          ownedCareTools: nextTools,
          lastAction: `compraste ${sup.name}`,
        }).state;
      }
      playSfx('coin');
      flashFeedback(`+${sup.usesPerBuy} ${sup.name.split(' (')[0]}`);
      const stockKey = supplyId as keyof PetSave['bathSupplies'];
      return {
        ...prev,
        coins: prev.coins - sup.price,
        bathSupplies: {
          ...prev.bathSupplies,
          [stockKey]: (prev.bathSupplies[stockKey] || 0) + sup.usesPerBuy,
        },
      };
    });
  };

  const handleBuyOrToggleClothing = (clothingId: string) => {
    const item = PET_CLOTHING_BY_ID.get(clothingId);
    if (!item) return;
    setSave((prev) => {
      const owned = prev.ownedClothing.includes(clothingId);
      if (owned) {
        playSfx('tap');
        const currentlyOn = prev.equippedClothing[item.category] === clothingId;
        flashFeedback(currentlyOn ? `Quitado: ${item.name}` : `Puesto: ${item.name}`);
        return {
          ...prev,
          lastAction: currentlyOn
            ? `le quitaste ${item.name}`
            : `le pusiste ${item.name} y le queda genial`,
          equippedClothing: {
            ...prev.equippedClothing,
            [item.category]: currentlyOn ? null : clothingId,
          },
        };
      }
      if (prev.level < item.unlockLevel || prev.coins < item.price) return prev;
      playSfx('win');
      flashFeedback(`¡Comprado y puesto: ${item.name}!`);
      const next: PetSave = {
        ...prev,
        coins: prev.coins - item.price,
        ownedClothing: [...prev.ownedClothing, clothingId],
        equippedClothing: {
          ...prev.equippedClothing,
          [item.category]: clothingId,
        },
        lastAction: `le compraste y estrenó ${item.name}`,
      };
      return applyAchievements(next).state;
    });
  };

  const handleUnlockOrToggleShiny = () => {
    const cur = saveRef.current;
    if (cur.shinyUnlocked) {
      const nextShiny = !cur.isShiny;
      playSfx(nextShiny ? 'win' : 'tap');
      if (nextShiny) {
        triggerReaction('sparkle');
        triggerParticles(['✨', '🌟', '⭐'], 6);
        showBubble('¡Brillo con mis colores Shiny especiales!', 4200);
      }
      flashFeedback(nextShiny ? '✨ Forma Shiny activada' : 'Aspecto normal activado', 2200);
      setSave((prev) => ({
        ...prev,
        isShiny: !prev.isShiny,
        lastAction: !prev.isShiny ? 'activaste su forma Shiny' : 'volvió a su color clásico',
      }));
      return;
    }

    if (cur.coins < SHINY_TRANSFORM_PRICE) {
      playSfx('tap');
      flashFeedback(`Necesitas ${SHINY_TRANSFORM_PRICE} monedas para hacerlo Shiny`, 2600);
      return;
    }

    playSfx('win');
    triggerReaction('sparkle');
    triggerParticles(['✨', '🌟', '⭐', '💛'], 8);
    showBubble('¡Uaaau! ¡Soy Shiny! ¡Mira cómo destello!', 5000);
    flashFeedback('✨ ¡Pokémon convertido en Shiny para siempre!', 3200);
    setSave((prev) => {
      if (prev.shinyUnlocked || prev.coins < SHINY_TRANSFORM_PRICE) return prev;
      const next: PetSave = {
        ...prev,
        coins: prev.coins - SHINY_TRANSFORM_PRICE,
        isShiny: true,
        shinyUnlocked: true,
        lastAction: 'lo convertiste en Pokémon Shiny',
      };
      return applyAchievements(next).state;
    });
  };

  const handleBuyOrEquipBiome = (biome: GardenBiome) => {
    const def = BIOME_BY_ID.get(biome);
    if (!def) return;
    setSave((prev) => {
      const owned = prev.ownedBiomes.includes(biome);
      if (owned) {
        playSfx('tap');
        flashFeedback(`Escenario: ${def.label}`);
        return { ...prev, gardenBiome: biome, room: 'jardin' };
      }
      if (prev.level < def.unlockLevel || prev.coins < def.price) return prev;
      playSfx('win');
      flashFeedback(`¡Nuevo mundo desbloqueado: ${def.label}!`, 3000);
      const next: PetSave = {
        ...prev,
        coins: prev.coins - def.price,
        ownedBiomes: [...prev.ownedBiomes, biome],
        gardenBiome: biome,
        lastAction: `desbloqueaste el escenario ${def.label}`,
      };
      return applyAchievements(next).state;
    });
  };

  const handleBuyOrEquipDecor = (decorId: string, colorId?: FurnitureColorId) => {
    const item = ROOM_DECOR_BY_ID.get(decorId);
    if (!item) return;
    setSave((prev) => {
      const owned = prev.ownedDecor.includes(decorId);
      const curRoom = prev.roomStyles[item.room];
      if (owned) {
        playSfx('tap');
        const active = curRoom[item.slot] === decorId;
        flashFeedback(active ? `Quitado: ${item.name}` : `Colocado: ${item.name}`);
        return {
          ...prev,
          decorColors:
            !active && colorId
              ? { ...prev.decorColors, [decorId]: colorId }
              : prev.decorColors,
          lastAction: active
            ? `quitaste ${item.name} de ${ROOM_INFO[item.room].name}`
            : `colocaste ${item.name} en ${ROOM_INFO[item.room].name}`,
          roomStyles: {
            ...prev.roomStyles,
            [item.room]: { ...curRoom, [item.slot]: active ? null : decorId },
          },
        };
      }
      if (prev.level < item.unlockLevel || prev.coins < item.price) return prev;
      playSfx('win');
      flashFeedback(`¡Colocado en ${ROOM_INFO[item.room].name}: ${item.name}!`);
      const next: PetSave = {
        ...prev,
        coins: prev.coins - item.price,
        ownedDecor: [...prev.ownedDecor, decorId],
        decorColors: colorId
          ? { ...prev.decorColors, [decorId]: colorId }
          : prev.decorColors,
        lastAction: `compraste y colocaste ${item.name} en ${ROOM_INFO[item.room].name}`,
        roomStyles: {
          ...prev.roomStyles,
          [item.room]: { ...curRoom, [item.slot]: decorId },
        },
      };
      return applyAchievements(next).state;
    });
  };

  const handleChangeDecorColor = (decorId: string, colorId: FurnitureColorId) => {
    const item = ROOM_DECOR_BY_ID.get(decorId);
    if (!item) return;
    const cur = saveRef.current;
    const currentColor = cur.decorColors?.[decorId] || 'default';
    if (currentColor === colorId) {
      playSfx('tap');
      return;
    }
    if (cur.coins < FURNITURE_RECOLOR_PRICE) {
      playSfx('tap');
      flashFeedback(`Necesitas ${FURNITURE_RECOLOR_PRICE} monedas para pintar`, 2400);
      return;
    }
    const colorDef = FURNITURE_COLORS.find((c) => c.id === colorId);
    playSfx('coin');
    flashFeedback(
      `${item.name}: ${colorDef?.name ?? colorId} (-${FURNITURE_RECOLOR_PRICE}🪙)`,
      2200
    );
    setSave((prev) => {
      if (prev.coins < FURNITURE_RECOLOR_PRICE) return prev;
      const next: PetSave = {
        ...prev,
        coins: prev.coins - FURNITURE_RECOLOR_PRICE,
        decorColors: { ...prev.decorColors, [decorId]: colorId },
        lastAction: `pintaste ${item.name} de color ${colorDef?.name ?? colorId}`,
        metrics: {
          ...prev.metrics,
          decorColorChanges: (prev.metrics.decorColorChanges || 0) + 1,
        },
      };
      return applyAchievements(next).state;
    });
  };

  const handleMoveDecor = (
    room: Exclude<RoomId, 'jardin'>,
    slot: RoomDecorSlot,
    dxDelta: number,
    dyDelta: number,
    reset = false
  ) => {
    playSfx('tap');
    const key = `${room}:${slot}`;
    setSave((prev) => {
      const existing = prev.decorOffsets?.[key] || { dx: 0, dy: 0 };
      const nextOffsets = { ...(prev.decorOffsets || {}) };
      if (reset) {
        delete nextOffsets[key];
      } else {
        nextOffsets[key] = {
          dx: clamp(existing.dx + dxDelta, -110, 110),
          dy: clamp(existing.dy + dyDelta, -45, 45),
        };
      }
      return {
        ...prev,
        decorOffsets: nextOffsets,
      };
    });
    if (reset) flashFeedback('Mueble centrado', 1500);
  };

  const handleRemoveDecor = (room: Exclude<RoomId, 'jardin'>, slot: RoomDecorSlot) => {
    playSfx('tap');
    const key = `${room}:${slot}`;
    setSave((prev) => {
      const curRoom = prev.roomStyles[room];
      const removedId = curRoom[slot];
      const removedName = removedId ? ROOM_DECOR_BY_ID.get(removedId)?.name : null;
      const nextOffsets = { ...(prev.decorOffsets || {}) };
      delete nextOffsets[key];
      if (removedName) flashFeedback(`Retirado: ${removedName}`, 1800);
      return {
        ...prev,
        decorOffsets: nextOffsets,
        roomStyles: {
          ...prev.roomStyles,
          [room]: { ...curRoom, [slot]: null },
        },
      };
    });
  };

  const handleBuyOrEquipWall = (room: Exclude<RoomId, 'jardin'>, wallId: HouseWallId) => {
    const def = WALL_CATALOG.find((w) => w.id === wallId);
    if (!def) return;
    setSave((prev) => {
      const owned = prev.ownedWalls.includes(wallId) || def.price === 0;
      if (!owned && (prev.level < def.unlockLevel || prev.coins < def.price)) return prev;
      playSfx(owned ? 'tap' : 'coin');
      flashFeedback(`Pared "${def.name}" aplicada en ${ROOM_INFO[room].name}`);
      const next: PetSave = {
        ...prev,
        coins: owned ? prev.coins : prev.coins - def.price,
        ownedWalls: owned ? prev.ownedWalls : [...prev.ownedWalls, wallId],
        lastAction: `decoraste las paredes de ${ROOM_INFO[room].name} con ${def.name}`,
        roomStyles: {
          ...prev.roomStyles,
          [room]: { ...prev.roomStyles[room], wall: wallId },
        },
      };
      return applyAchievements(next).state;
    });
  };

  const handleBuyOrEquipFloor = (room: Exclude<RoomId, 'jardin'>, floorId: HouseFloorId) => {
    const def = FLOOR_CATALOG.find((f) => f.id === floorId);
    if (!def) return;
    setSave((prev) => {
      const owned = prev.ownedFloors.includes(floorId) || def.price === 0;
      if (!owned && (prev.level < def.unlockLevel || prev.coins < def.price)) return prev;
      playSfx(owned ? 'tap' : 'coin');
      flashFeedback(`Suelo "${def.name}" aplicado en ${ROOM_INFO[room].name}`);
      const next: PetSave = {
        ...prev,
        coins: owned ? prev.coins : prev.coins - def.price,
        ownedFloors: owned ? prev.ownedFloors : [...prev.ownedFloors, floorId],
        lastAction: `cambiaste el suelo de ${ROOM_INFO[room].name} a ${def.name}`,
        roomStyles: {
          ...prev.roomStyles,
          [room]: { ...prev.roomStyles[room], floor: floorId },
        },
      };
      return applyAchievements(next).state;
    });
  };

  const handleClaimMission = (scope: MissionScope, missionId: string) => {
    setSave((prev) => {
      const res = claimMissionReward(prev, scope, missionId);
      if (!res.ok) return prev;
      playSfx('win');
      triggerReaction('sparkle');
      triggerParticles(['🪙', '⭐', '✨'], 6);
      flashFeedback(
        res.leveledUp
          ? `¡Misión cobrada y Nivel ${res.state.level}! +${res.coins} monedas`
          : `¡Misión cobrada! +${res.coins} monedas · +${res.xp} XP`,
        3200
      );
      showBubble('¡Bien! Misión completada y recompensa en el bolsillo.', 5000);
      return res.state;
    });
  };

  const handleBuyAnimation = (animId: PetAnimationId) => {
    const def = ANIMATION_TRICK_BY_ID.get(animId);
    if (!def) return;
    if (save.ownedAnimations.includes(animId)) return;
    if (save.level < def.unlockLevel || save.coins < def.price) return;
    playSfx('win');
    setSave((prev) => ({
      ...prev,
      coins: prev.coins - def.price,
      ownedAnimations: [...prev.ownedAnimations, animId],
      lastAction: `aprendió la animación ${def.name}`,
    }));
    setActiveTrick(animId);
    setTrickTick((t) => t + 1);
    flashFeedback(`¡${save.nickname} aprendió ${def.name}! La hará solo.`);
  };

  // --- BEYOND: TWO SOULS-STYLE CHOICE DIALOGUE SYSTEM (100% LOCAL) ---
  const handleSelectDialogueChoice = (choice: DialogueChoice) => {
    if (isThinking) return;
    const snapshot = saveRef.current;
    const userTurn = {
      id: makeId('u'),
      role: 'user' as const,
      text: choice.playerText,
      tone: choice.tone,
      timestamp: Date.now(),
    };

    const withUser: PetSave = {
      ...snapshot,
      chatHistory: [...snapshot.chatHistory, userTurn].slice(-40),
    };
    setSave(withUser);
    setIsThinking(true);

    window.setTimeout(() => {
      const result = resolveDialogueChoice(withUser, choice);
      setIsThinking(false);

      playSfx('chat');
      triggerReaction(result.reaction);
      if (
        result.reaction === 'hearts' ||
        result.reaction === 'nuzzle' ||
        result.reaction === 'snuggle'
      ) {
        triggerParticles(['❤️', '✨'], 4);
      } else if (result.reaction === 'sparkle' || result.reaction === 'proud') {
        triggerParticles(['✨', '⭐'], 4);
      } else if (result.reaction === 'twirl' || result.reaction === 'giggle') {
        triggerParticles(['🎵', '✨'], 3);
      } else if (result.reaction === 'grumpy') {
        triggerParticles(['💢', '💧'], 2);
      }
      showBubble(result.reply.slice(0, 140), 7000);

      const now = Date.now();
      const canGainXp = now - lastChatXpRef.current >= 8000;
      if (canGainXp) lastChatXpRef.current = now;

      setSave((prev) => {
        const petTurn = {
          id: makeId('p'),
          role: 'pet' as const,
          text: result.reply,
          timestamp: now,
          emotion: result.emotion,
        };
        const base: PetSave = {
          ...prev,
          chatHistory: [...prev.chatHistory, petTurn].slice(-40),
          chatMemory: result.nextMemory,
          stats: {
            ...prev.stats,
            love: clamp(prev.stats.love + result.loveDelta),
            mood: clamp(prev.stats.mood + result.moodDelta),
          },
          metrics: { ...prev.metrics, chats: prev.metrics.chats + 1 },
        };
        const progressed = canGainXp
          ? grantXp(base, 2, 2).state
          : applyAchievements(base).state;
        return trackMissionEvent(progressed, 'chat', 1);
      });
    }, 260);
  };

  const handleExitDialogueChain = () => {
    playSfx('tap');
    setSave((prev) => ({
      ...prev,
      chatMemory: {
        ...prev.chatMemory,
        activeChainId: null,
      },
    }));
    setDialogueRerollSeed((s) => s + 1);
  };

  const handleEvolve = (targetDex: number) => {
    const target = getSpeciesInfo(targetDex);
    playSfx('evolve');
    setSave((prev) => {
      const oldSp = getSpeciesInfo(prev.dex);
      const customNick = prev.nickname !== oldSp.name;
      const evolved: PetSave = {
        ...prev,
        dex: target.dex,
        nickname: customNick ? prev.nickname : target.name,
        evolvedCount: prev.evolvedCount + 1,
        lastAction: `¡evolucionó a ${target.name}!`,
        stats: { hunger: 100, thirst: 100, energy: 100, hygiene: 100, love: 100, mood: 100 },
      };
      return applyAchievements(evolved).state;
    });
    setShowAchievements(false);
    setShowSettings(false);
    triggerReaction('sparkle');
    triggerParticles(['✨', '⭐', '💛'], 7);
    flashFeedback(`¡Evolucionó a ${target.name}!`, 3800);
  };

  const handleResetAdventure = () => {
    setShowAchievements(false);
    setShowSettings(false);
    setMobileChatOpen(false);
    setSave(createDefaultSave(1, { onboardingComplete: false }));
  };

  const xpMax = xpForNextLevel(save.level);
  const xpPct = save.level >= MAX_LEVEL ? 100 : Math.min(100, (save.xp / xpMax) * 100);
  const availableEvos = getAvailableEvolutions(save);
  const dailyBonusReady = canClaimDailyReward(save);
  const claimableMissions = countClaimableMissions(save) + (dailyBonusReady ? 1 : 0);
  const isRoomTab =
    activeTab === 'jardin' ||
    activeTab === 'cocina' ||
    activeTab === 'bano' ||
    activeTab === 'dormitorio';
  const isDarkSurface = isRoomTab && save.room === 'dormitorio' && save.isSleeping;
  const genderSymbol = save.gender === 'macho' ? '♂' : save.gender === 'hembra' ? '♀' : '';

  const lastPetLine =
    [...save.chatHistory].reverse().find((t) => t.role === 'pet')?.text ?? null;

  return (
    <div className="h-[100dvh] w-full flex flex-col bg-[#fbf4e3] text-[#35324a] overflow-hidden">
      {/* Main Responsive Split: Stage/Games/Shop (left) + Compact Integrated Dialogue Sidebar (desktop right) */}
      <div className="flex-1 min-h-0 flex flex-col lg:grid lg:grid-cols-[1fr_296px] xl:grid-cols-[1fr_320px] overflow-hidden">
        {/* LEFT / PRIMARY COLUMN */}
        <div className="relative flex-1 min-h-0 flex flex-col overflow-hidden">
          {/* CALM COZY SLATE-INDIGO HEADER */}
          <header
            className={`shrink-0 z-20 transition-colors duration-500 ${
              isDarkSurface ? 'cozy-header-dark text-white' : 'cozy-header text-white'
            }`}
          >
            <div className="max-w-2xl mx-auto px-3 py-2 flex items-center justify-between gap-2.5">
              {/* Left: Clickable 16-bit Pixel Portrait + Name + Gender + Nv. Pill + Sleek Gold XP Bar */}
              <div className="min-w-0 flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    playSfx('tap');
                    setShowProfileModal(true);
                  }}
                  aria-label="Cambiar foto de perfil"
                  title="Perfil y foto pixel art"
                  className="rounded-full transition-transform hover:scale-105 active:scale-95 cursor-pointer shrink-0 focus:outline-none"
                >
                  <PixelPortrait
                    dex={save.avatarDex ?? save.dex}
                    isShiny={Boolean(save.avatarShiny)}
                    alt={save.nickname}
                    sizePx={46}
                    shape="circle"
                    showEditBadge
                  />
                </button>
                <div className="min-w-0 flex flex-col gap-1">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-base sm:text-lg font-bold tracking-tight truncate leading-none">
                      {save.nickname}
                    </span>
                    {genderSymbol && (
                      <span
                        className={`text-sm font-bold leading-none ${
                          save.gender === 'macho' ? 'text-[#6ec5ff]' : 'text-[#f9a8d4]'
                        }`}
                      >
                        {genderSymbol}
                      </span>
                    )}
                    <span className="px-2 py-0.5 rounded-md bg-[#f4c454] text-[#422c0c] text-[11px] font-bold leading-none shadow-[0_1px_0_#b5801e]">
                      Nv. {save.level}
                    </span>
                    {availableEvos.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setShowAchievements(true)}
                        className="px-2 py-0.5 rounded-md bg-[#7ed17b] text-[#173617] text-[10px] font-bold inline-flex items-center gap-0.5 cursor-pointer animate-pulse"
                      >
                        <Sparkles className="w-3 h-3" /> ¡Evoluciona!
                      </button>
                    )}
                  </div>
                  <div className="w-28 sm:w-36 h-2 rounded-full bg-[#262a4b] border border-[#1d203d] overflow-hidden p-[1px]">
                    <div
                      className="h-full rounded-full bg-[#f4c454] transition-all duration-300"
                      style={{ width: `${Math.max(4, xpPct)}%` }}
                    />
                  </div>
                </div>
              </div>

              {/* Right: Coin Counter + Friends + Achievements Trophy + Gear Settings */}
              <div className="flex items-center gap-1.5 shrink-0">
                <div className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl cozy-gold-btn text-sm font-num font-bold leading-none">
                  <PixelCoinIcon size={15} />
                  <span>{save.coins}</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    playSfx('tap');
                    setShowFriends(true);
                  }}
                  aria-label="Amigos y visitas"
                  title="Amigos y visitas"
                  className="relative w-9 h-9 sm:w-10 sm:h-10 rounded-xl cozy-cream-btn flex items-center justify-center cursor-pointer"
                >
                  <Users className="w-4 h-4 sm:w-5 sm:h-5 text-[#494b68]" />
                  {friendRequests.filter(
                    (r) => r.status === 'pending' && authUser && r.toUid === authUser.uid
                  ).length > 0 && (
                    <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#ef4444] text-white text-[10px] font-num font-bold leading-none flex items-center justify-center border border-[#7f1d1d] shadow-sm">
                      {
                        friendRequests.filter(
                          (r) => r.status === 'pending' && authUser && r.toUid === authUser.uid
                        ).length
                      }
                    </span>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playSfx('tap');
                    setShowAchievements(true);
                  }}
                  aria-label="Misiones y logros"
                  title="Misiones y logros"
                  className="relative w-9 h-9 sm:w-10 sm:h-10 rounded-xl cozy-cream-btn flex items-center justify-center cursor-pointer"
                >
                  <PixelTrophyIcon size={18} />
                  {claimableMissions > 0 ? (
                    <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#ef4444] text-white text-[10px] font-num font-bold leading-none flex items-center justify-center border border-[#7f1d1d] shadow-sm">
                      {claimableMissions > 9 ? '9+' : claimableMissions}
                    </span>
                  ) : availableEvos.length > 0 ? (
                    <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-[#4ade80] border border-[#14532d]" />
                  ) : null}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playSfx('tap');
                    setShowSettings(true);
                  }}
                  aria-label="Ajustes"
                  title="Ajustes"
                  className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl cozy-cream-btn flex items-center justify-center cursor-pointer"
                >
                  <Settings className="w-4 h-4 sm:w-5 sm:h-5 text-[#494b68]" />
                </button>
              </div>
            </div>

            {/* COLLAPSIBLE 16-BIT PIXEL NEEDS DROPDOWN (saves vertical space on screen) */}
            <PixelStatsDropdown
              save={save}
              isDarkSurface={isDarkSurface}
              onQuickHeal={handleQuickHeal}
            />
          </header>

          {/* MAIN BODY: LIVING STAGE | 8-GAME ARCADE | COZY PIXEL SHOP */}
          {activeTab === 'juegos' ? (
            <GamesHub save={save} onCompleteGame={handleCompleteGame} />
          ) : activeTab === 'tienda' ? (
            <ShopView
              save={save}
              onBuyFood={handleBuyFood}
              onBuyBathSupply={handleBuyBathSupply}
              onBuyOrToggleClothing={handleBuyOrToggleClothing}
              onUnlockOrToggleShiny={handleUnlockOrToggleShiny}
              onBuyOrEquipBiome={handleBuyOrEquipBiome}
              onBuyOrEquipDecor={handleBuyOrEquipDecor}
              onChangeDecorColor={handleChangeDecorColor}
              onMoveDecorOffset={handleMoveDecor}
              onBuyOrEquipWall={handleBuyOrEquipWall}
              onBuyOrEquipFloor={handleBuyOrEquipFloor}
              onBuyOrTriggerAnimation={handleBuyAnimation}
            />
          ) : (
            <PetStage
              save={save}
              reaction={reaction}
              reactionTick={reactionTick}
              activeTrick={activeTrick}
              trickTick={trickTick}
              particles={particles}
              briefFeedback={briefFeedback}
              speechBubble={speechBubble}
              soapLevel={soapLevel}
              isAngry={(save.angryUntil || 0) > Date.now()}
              compactChatMode={mobileChatOpen}
              onPetTap={handlePetTap}
              onPetThrow={handlePetThrow}
              onTapSpeechBubble={() => {
                setSpeechBubble(null);
                setMobileChatOpen(true);
              }}
              onCleanPoop={handleCleanPoop}
              onFeed={handleFeed}
              onFeedDragHint={() =>
                flashFeedback(`Arrastra el plato hasta ${save.nickname} para darle de comer`, 2600)
              }
              onBathAction={handleBathAction}
              onCareAction={handleCareAction}
              onToggleSleep={handleToggleSleep}
              onChangeBiome={(biome) => {
                if (!save.ownedBiomes.includes(biome)) return;
                playSfx('tap');
                setSave((prev) => ({ ...prev, gardenBiome: biome }));
              }}
              onEquipDecor={(decorId) => handleBuyOrEquipDecor(decorId)}
              onRemoveDecor={handleRemoveDecor}
              onMoveDecor={handleMoveDecor}
              onChangeDecorColor={handleChangeDecorColor}
            />
          )}

          {/* QUIET SLIM MOBILE DIALOGUE TRIGGER (opens full choice sheet on tap) */}
          {isRoomTab && !mobileChatOpen && (
            <MobileDialogueBar
              nickname={save.nickname}
              lastPetLine={lastPetLine}
              isDarkSurface={isDarkSurface}
              onOpenSheet={() => {
                playSfx('tap');
                setMobileChatOpen(true);
              }}
            />
          )}

          {/* MOBILE EXPANDED DIALOGUE SHEET */}
          {mobileChatOpen && (
            <div className="lg:hidden shrink-0 z-30">
              <ChatDrawer
                nickname={save.nickname}
                history={save.chatHistory}
                choices={dialoguePack.choices}
                inFollowUp={dialoguePack.inFollowUp}
                toneFilter={dialogueToneFilter}
                chatTheme={save.chatTheme}
                isThinking={isThinking}
                onSelectChoice={handleSelectDialogueChoice}
                onChangeToneFilter={(tone) => {
                  playSfx('tap');
                  setDialogueToneFilter(tone);
                }}
                onChangeChatTheme={(chatTheme) => {
                  playSfx('tap');
                  setSave((prev) => ({ ...prev, chatTheme }));
                }}
                onRerollChoices={() => {
                  playSfx('tap');
                  setDialogueRerollSeed((s) => s + 1);
                }}
                onExitChain={handleExitDialogueChain}
                onCloseMobile={() => setMobileChatOpen(false)}
                variant="sheet"
              />
            </div>
          )}

          {/* CALM 6-TAB PIXEL-ART BOTTOM NAVIGATION BAR */}
          <nav
            className={`shrink-0 z-30 border-t transition-colors duration-500 ${
              isDarkSurface
                ? 'bg-[#1a1f3d] border-[#2f3661]'
                : 'bg-[#fbf4e3] border-[#e2d2b2]'
            }`}
          >
            <div className="max-w-xl mx-auto grid grid-cols-6 h-16 px-1.5 py-1.5 gap-1">
              {(
                [
                  { id: 'jardin' as const, label: ROOM_INFO.jardin.label },
                  { id: 'cocina' as const, label: ROOM_INFO.cocina.label },
                  { id: 'bano' as const, label: ROOM_INFO.bano.label },
                  { id: 'dormitorio' as const, label: ROOM_INFO.dormitorio.label },
                  { id: 'juegos' as const, label: 'Juegos' },
                  { id: 'tienda' as const, label: 'Tienda' },
                ] as const
              ).map(({ id, label }) => {
                const active = activeTab === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => handleNavSelect(id)}
                    className={`flex flex-col items-center justify-center gap-0.5 rounded-xl transition-all cursor-pointer ${
                      active
                        ? isDarkSurface
                          ? 'bg-[#343c6b] text-[#fde68a] border-2 border-[#6a74b0]'
                          : 'bg-[#fae39e] text-[#4a320e] border-2 border-[#d9a63a] shadow-[inset_0_1px_0_#fff5cf]'
                        : isDarkSurface
                        ? 'text-[#9aa3c7] hover:text-white'
                        : 'text-[#5b5568] hover:bg-[#f2e7ce]'
                    }`}
                  >
                    <PixelNavIcon tab={id} size={23} />
                    <span className="text-[11px] font-bold leading-none whitespace-nowrap">
                      {label}
                    </span>
                  </button>
                );
              })}
            </div>
          </nav>
        </div>

        {/* DESKTOP RIGHT INTEGRATED BEYOND-STYLE DIALOGUE SIDEBAR */}
        <aside className="hidden lg:flex flex-col h-full min-h-0">
          <ChatDrawer
            nickname={save.nickname}
            history={save.chatHistory}
            choices={dialoguePack.choices}
            inFollowUp={dialoguePack.inFollowUp}
            toneFilter={dialogueToneFilter}
            chatTheme={save.chatTheme}
            isThinking={isThinking}
            onSelectChoice={handleSelectDialogueChoice}
            onChangeToneFilter={(tone) => {
              playSfx('tap');
              setDialogueToneFilter(tone);
            }}
            onChangeChatTheme={(chatTheme) => {
              playSfx('tap');
              setSave((prev) => ({ ...prev, chatTheme }));
            }}
            onRerollChoices={() => {
              playSfx('tap');
              setDialogueRerollSeed((s) => s + 1);
            }}
            onExitChain={handleExitDialogueChain}
            variant="sidebar"
          />
        </aside>
      </div>

      {/* FRIENDS, VISITS, PRANKS & GIFTS MODAL */}
      {showFriends && (
        <FriendsModal
          save={save}
          authUser={authUser}
          requests={friendRequests}
          onClose={() => setShowFriends(false)}
          onVisitedFriend={() => {
            setSave((prev) =>
              applyAchievements({
                ...prev,
                metrics: {
                  ...prev.metrics,
                  friendsVisited: (prev.metrics.friendsVisited || 0) + 1,
                },
              }).state
            );
          }}
          onSentPrank={(friendName) => {
            setSave((prev) =>
              applyAchievements({
                ...prev,
                lastAction: `molestaste al Pokémon de ${friendName}`,
                metrics: {
                  ...prev.metrics,
                  pranksSent: (prev.metrics.pranksSent || 0) + 1,
                },
              }).state
            );
          }}
          onSentGift={(category: Exclude<PokemateGiftCategory, 'none'>, itemId, itemLabel, qty, friendName) => {
            setSave((prev) => {
              let nextCoins = prev.coins;
              let nextInv = prev.inventory;
              let nextSupplies = prev.bathSupplies;
              if (category === 'coins') {
                nextCoins = Math.max(0, prev.coins - qty);
              } else if (category === 'food') {
                nextInv = {
                  ...prev.inventory,
                  [itemId]: Math.max(0, (prev.inventory[itemId] || 0) - qty),
                };
              } else if (category === 'supply' && itemId in prev.bathSupplies) {
                const sk = itemId as keyof PetSave['bathSupplies'];
                nextSupplies = {
                  ...prev.bathSupplies,
                  [sk]: Math.max(0, (prev.bathSupplies[sk] || 0) - qty),
                };
              }
              return applyAchievements({
                ...prev,
                coins: nextCoins,
                inventory: nextInv,
                bathSupplies: nextSupplies,
                lastAction: `enviaste ${qty}× ${itemLabel} a ${friendName}`,
                metrics: {
                  ...prev.metrics,
                  giftsSent: (prev.metrics.giftsSent || 0) + 1,
                },
              }).state;
            });
          }}
        />
      )}

      {/* STANDALONE MISSIONS, DAILY REWARD, ACHIEVEMENTS, LEVEL & EVOLUTIONS MODAL */}
      {showAchievements && (
        <AchievementsModal
          save={save}
          onClose={() => setShowAchievements(false)}
          onEvolve={handleEvolve}
          onClaimMission={handleClaimMission}
          onClaimDailyReward={handleClaimDailyReward}
        />
      )}

      {/* CLEAN SETTINGS MODAL (name & gender locked) */}
      {showSettings && (
        <SettingsProfileModal
          save={save}
          onClose={() => setShowSettings(false)}
          onOpenProfilePortrait={() => {
            setShowSettings(false);
            setShowProfileModal(true);
          }}
          onUpdateProfile={(patch) => {
            setSave((prev) => ({ ...prev, ...patch }));
            flashFeedback('Ajustes guardados');
          }}
          onClearChat={() => {
            setSave((prev) => ({
              ...prev,
              chatHistory: [],
              chatMemory: {
                recentReplyKeys: [],
                recentUserMessages: [],
                recentChoiceIds: [],
                activeChainId: null,
                lastTopic: null,
                pendingQuestion: null,
                playerLikes: prev.chatMemory.playerLikes,
                lastPlayerMood: null,
              },
            }));
            setDialogueToneFilter('all');
            setDialogueRerollSeed((s) => s + 1);
            flashFeedback('Diálogo reiniciado');
          }}
          onResetAdventure={handleResetAdventure}
        />
      )}

      {/* PIXEL-ART PROFILE PORTRAIT PICKER */}
      {showProfileModal && (
        <ProfilePortraitModal
          save={save}
          friendCode={authUser ? makePokemateFriendCode(authUser.uid) : null}
          onSavePortrait={({ avatarDex, avatarShiny, playerName }) => {
            setSave((prev) => ({
              ...prev,
              avatarDex,
              avatarShiny,
              playerName: playerName !== undefined ? playerName : prev.playerName,
            }));
            flashFeedback('Foto de perfil actualizada');
          }}
          onClose={() => setShowProfileModal(false)}
        />
      )}
    </div>
  );
};
