import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Armchair,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Check,
  ChevronDown,
  ChevronUp,
  Hand,
  HeartPulse,
  Lock,
  Moon,
  Palette,
  RotateCcw,
  Sprout,
  Sun,
  Trash2,
  Utensils,
  X,
} from 'lucide-react';
import { getInteriorItemDataUrl } from '../../farm/interiorArt';
import { getPoopSprite } from '../../farm/pixelArt';
import type { FurnitureColorId } from '../../farm/types';
import {
  FOOD_BY_ID,
  FOOD_ITEMS,
  FURNITURE_COLORS,
  FURNITURE_RECOLOR_PRICE,
  GARDEN_BIOMES,
  ROOM_DECOR_BY_ID,
  ROOM_DECOR_CATALOG,
} from '../../pet/catalog';
import type {
  CareSupplyId,
  GardenBiome,
  PetAnimationId,
  PetReaction,
  PetSave,
  RoomDecorSlot,
  RoomId,
} from '../../pet/types';
import { CareSupplyPixelIcon, ItemPixelIcon, PixelCoinIcon } from './ItemPixelIcon';
import { PixelPokemonSprite } from './PixelPokemonSprite';
import { PixelRoomCanvas } from './PixelRoomCanvas';

export interface StageParticle {
  id: number;
  emoji: string;
  leftPct: number;
  topPct: number;
}

interface PetStageProps {
  save: PetSave;
  reaction: PetReaction | null;
  reactionTick: number;
  activeTrick: PetAnimationId | null;
  trickTick: number;
  particles: StageParticle[];
  briefFeedback: string | null;
  speechBubble: string | null;
  soapLevel: number;
  isAngry?: boolean;
  compactChatMode?: boolean;
  onPetTap: () => void;
  onPetThrow?: (intensity: 'soft' | 'hard') => void;
  onTapSpeechBubble: () => void;
  onCleanPoop: (poopId: string) => void;
  onFeed: (itemId: string) => void;
  onFeedDragHint?: () => void;
  onBathAction: (tool: 'soap' | 'rinse' | 'dry') => void;
  onCareAction: (supplyId: CareSupplyId) => void;
  onToggleSleep: () => void;
  onChangeBiome: (biome: GardenBiome) => void;
  onEquipDecor?: (decorId: string) => void;
  onRemoveDecor?: (room: Exclude<RoomId, 'jardin'>, slot: RoomDecorSlot) => void;
  onMoveDecor?: (
    room: Exclude<RoomId, 'jardin'>,
    slot: RoomDecorSlot,
    dxDelta: number,
    dyDelta: number,
    reset?: boolean
  ) => void;
  onChangeDecorColor?: (decorId: string, colorId: FurnitureColorId) => void;
}

interface ActiveFoodDrag {
  itemId: string;
  startX: number;
  startY: number;
  x: number;
  y: number;
  moved: boolean;
  overPet: boolean;
}

type DrawerTab = 'accion' | 'botiquin' | 'muebles' | null;

const ROOM_DRAWER_LABEL: Record<RoomId, string> = {
  jardin: 'Cuidados',
  cocina: 'Despensa',
  bano: 'Baño',
  dormitorio: 'Descanso',
};

const SLOT_LABELS: Array<{ id: RoomDecorSlot; short: string }> = [
  { id: 'mueble_izq', short: 'Izq' },
  { id: 'mueble_der', short: 'Der' },
  { id: 'alfombra', short: 'Alf.' },
  { id: 'pared_extra', short: 'Pared' },
];

export const PetStage: React.FC<PetStageProps> = ({
  save,
  reaction,
  reactionTick,
  activeTrick,
  trickTick,
  particles,
  briefFeedback,
  speechBubble,
  soapLevel,
  isAngry = false,
  compactChatMode = false,
  onPetTap,
  onPetThrow,
  onTapSpeechBubble,
  onCleanPoop,
  onFeed,
  onFeedDragHint,
  onBathAction,
  onCareAction,
  onToggleSleep,
  onChangeBiome,
  onEquipDecor,
  onRemoveDecor,
  onMoveDecor,
  onChangeDecorColor,
}) => {
  const [animClass, setAnimClass] = useState('');
  const [isExcited, setIsExcited] = useState(false);
  const [poopFrame, setPoopFrame] = useState(0);
  const [foodDrag, setFoodDrag] = useState<ActiveFoodDrag | null>(null);
  const [drawerTab, setDrawerTab] = useState<DrawerTab>(null);
  const [selectedSlot, setSelectedSlot] = useState<RoomDecorSlot>('mueble_izq');
  const [colorOpen, setColorOpen] = useState(false);
  const [lookTargetX, setLookTargetX] = useState<number | null>(null);
  const [isGrabbed, setIsGrabbed] = useState(false);
  const [throwShake, setThrowShake] = useState(false);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const lookTimerRef = useRef<number | null>(null);
  const petDropZoneRef = useRef<HTMLDivElement | null>(null);
  const petTransformRef = useRef<HTMLDivElement | null>(null);
  const foodDragRef = useRef<ActiveFoodDrag | null>(null);
  foodDragRef.current = foodDrag;
  const throwRafRef = useRef<number | null>(null);
  const shakeTimerRef = useRef<number | null>(null);
  const onPetTapRef = useRef(onPetTap);
  onPetTapRef.current = onPetTap;
  const onPetThrowRef = useRef(onPetThrow);
  onPetThrowRef.current = onPetThrow;
  const onFeedRef = useRef(onFeed);
  onFeedRef.current = onFeed;
  const onFeedDragHintRef = useRef(onFeedDragHint);
  onFeedDragHintRef.current = onFeedDragHint;

  // Collapse the room actions menu whenever changing rooms or opening mobile chat
  useEffect(() => {
    setDrawerTab(null);
    setColorOpen(false);
  }, [save.room, compactChatMode]);

  useEffect(() => {
    return () => {
      if (lookTimerRef.current) window.clearTimeout(lookTimerRef.current);
      if (throwRafRef.current) cancelAnimationFrame(throwRafRef.current);
      if (shakeTimerRef.current) window.clearTimeout(shakeTimerRef.current);
    };
  }, []);

  const updateLookFromClientX = (clientX: number) => {
    const el = stageRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0) return;
    const norm = ((clientX - rect.left) / rect.width) * 2 - 1;
    setLookTargetX(Math.max(-1, Math.min(1, norm)));
    if (lookTimerRef.current) window.clearTimeout(lookTimerRef.current);
    lookTimerRef.current = window.setTimeout(() => setLookTargetX(null), 2800);
  };

  const poopDataUrls = useMemo(() => {
    return [getPoopSprite(0).toDataURL(), getPoopSprite(1).toDataURL()];
  }, []);

  useEffect(() => {
    if (save.poops.length === 0) return;
    const iv = window.setInterval(() => setPoopFrame((f) => (f + 1) % 2), 650);
    return () => window.clearInterval(iv);
  }, [save.poops.length]);

  useEffect(() => {
    if (reactionTick === 0 || !reaction) return;
    setIsExcited(true);
    if (
      reaction === 'bounce' ||
      reaction === 'sparkle' ||
      reaction === 'hearts' ||
      reaction === 'proud' ||
      reaction === 'heal'
    ) {
      setAnimClass('animate-pet-bounce');
    } else if (
      reaction === 'wiggle' ||
      reaction === 'giggle' ||
      reaction === 'grumpy' ||
      reaction === 'eat' ||
      reaction === 'drink'
    ) {
      setAnimClass('animate-pet-wiggle');
    }
    const timer = window.setTimeout(() => {
      setAnimClass('');
      setIsExcited(false);
    }, 660);
    return () => window.clearTimeout(timer);
  }, [reaction, reactionTick]);

  // Global pointer drag listeners for Tap-or-Drag Feeding in Cocina (stable across parent re-renders)
  useEffect(() => {
    if (!foodDrag) return;

    const isPointOverPet = (clientX: number, clientY: number): boolean => {
      const el = petDropZoneRef.current;
      if (!el) return false;
      const rect = el.getBoundingClientRect();
      const pad = 44;
      return (
        clientX >= rect.left - pad &&
        clientX <= rect.right + pad &&
        clientY >= rect.top - pad &&
        clientY <= rect.bottom + pad
      );
    };

    const handleMove = (e: PointerEvent) => {
      const cur = foodDragRef.current;
      if (!cur) return;
      const dx = e.clientX - cur.startX;
      const dy = e.clientY - cur.startY;
      const dist = Math.hypot(dx, dy);

      // Horizontal swipe inside the pantry scroll strip should scroll smoothly instead of locking drag
      if (!cur.moved && dist > 9 && Math.abs(dx) > Math.abs(dy) * 1.35 && dy > -10) {
        setFoodDrag(null);
        return;
      }

      const moved = cur.moved || dist > 8;
      if (moved) {
        e.preventDefault();
      }
      const overPet = moved && isPointOverPet(e.clientX, e.clientY);
      setFoodDrag({
        ...cur,
        x: e.clientX,
        y: e.clientY,
        moved,
        overPet,
      });
    };

    const handleUp = (e: PointerEvent) => {
      const cur = foodDragRef.current;
      setFoodDrag(null);
      if (!cur) return;
      if (e.type === 'pointercancel') {
        if (cur.moved && isPointOverPet(cur.x, cur.y)) {
          onFeedRef.current(cur.itemId);
        }
        return;
      }
      // Clean tap/click feeds directly; dragging feeds when released onto the pet
      if (!cur.moved) {
        onFeedRef.current(cur.itemId);
        return;
      }
      if (isPointOverPet(e.clientX, e.clientY) || cur.overPet) {
        onFeedRef.current(cur.itemId);
      } else {
        onFeedDragHintRef.current?.();
      }
    };

    window.addEventListener('pointermove', handleMove, { passive: false });
    window.addEventListener('pointerup', handleUp);
    window.addEventListener('pointercancel', handleUp);
    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
      window.removeEventListener('pointercancel', handleUp);
    };
  }, [Boolean(foodDrag)]);

  const startFoodDrag = (itemId: string, e: React.PointerEvent) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    setFoodDrag({
      itemId,
      startX: e.clientX,
      startY: e.clientY,
      x: e.clientX,
      y: e.clientY,
      moved: false,
      overPet: false,
    });
  };

  const applyPetTransform = (x: number, y: number, rotDeg: number, scale = 1) => {
    const el = petTransformRef.current;
    if (!el) return;
    if (x === 0 && y === 0 && rotDeg === 0 && scale === 1) {
      el.style.transform = '';
      return;
    }
    el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) rotate(${rotDeg.toFixed(1)}deg) scale(${scale.toFixed(3)})`;
  };

  const triggerStageShake = () => {
    setThrowShake(true);
    if (shakeTimerRef.current) window.clearTimeout(shakeTimerRef.current);
    shakeTimerRef.current = window.setTimeout(() => setThrowShake(false), 380);
  };

  const startThrowPhysics = (
    startX: number,
    startY: number,
    initVx: number,
    initVy: number,
    releaseSpeed: number
  ) => {
    if (throwRafRef.current) cancelAnimationFrame(throwRafRef.current);

    const stageRect = stageRef.current?.getBoundingClientRect();
    const maxX = Math.max(80, (stageRect?.width ?? 360) * 0.4);
    const minY = -Math.max(95, (stageRect?.height ?? 380) * 0.52);
    const floorY = 14;

    let px = startX;
    let py = Math.min(floorY, startY);
    let vx = initVx;
    let vy = initVy;
    let rot = Math.max(-18, Math.min(18, vx * 0.012));
    let maxImpact = releaseSpeed;
    let lastTs = performance.now();
    const startTs = lastTs;
    let settling = false;
    let settleStartTs = 0;
    let settleFromX = 0;
    let settleFromY = 0;
    let settleFromRot = 0;

    if (releaseSpeed > 880) {
      triggerStageShake();
    }

    const step = (now: number) => {
      const dt = Math.min(0.032, Math.max(0.004, (now - lastTs) / 1000));
      lastTs = now;

      if (!settling) {
        vy += 1980 * dt;
        vx *= Math.pow(0.92, dt * 60);
        px += vx * dt;
        py += vy * dt;
        rot = Math.max(-24, Math.min(24, vx * 0.015));

        if (px < -maxX) {
          px = -maxX;
          const impact = Math.abs(vx);
          if (impact > maxImpact) maxImpact = impact;
          if (impact > 760) triggerStageShake();
          vx = Math.abs(vx) * 0.58;
        } else if (px > maxX) {
          px = maxX;
          const impact = Math.abs(vx);
          if (impact > maxImpact) maxImpact = impact;
          if (impact > 760) triggerStageShake();
          vx = -Math.abs(vx) * 0.58;
        }

        if (py < minY) {
          py = minY;
          const impact = Math.abs(vy);
          if (impact > maxImpact) maxImpact = impact;
          if (impact > 760) triggerStageShake();
          vy = Math.abs(vy) * 0.52;
        } else if (py >= floorY) {
          py = floorY;
          const impact = Math.abs(vy);
          if (impact > maxImpact) maxImpact = impact;
          if (impact > 760) triggerStageShake();
          if (impact > 180) {
            vy = -impact * 0.46;
            vx *= 0.8;
          } else {
            vy = 0;
            vx *= 0.72;
          }
        }

        applyPetTransform(px, py, rot, 1);

        const elapsed = now - startTs;
        const atRest = Math.abs(py - floorY) < 2 && Math.abs(vy) < 40 && Math.abs(vx) < 45;
        if (atRest || elapsed > 900) {
          settling = true;
          settleStartTs = now;
          settleFromX = px;
          settleFromY = py;
          settleFromRot = rot;
        }
        throwRafRef.current = requestAnimationFrame(step);
      } else {
        const p = Math.min(1, (now - settleStartTs) / 260);
        const ease = 1 - Math.pow(1 - p, 3);
        applyPetTransform(
          settleFromX * (1 - ease),
          settleFromY * (1 - ease),
          settleFromRot * (1 - ease),
          1
        );
        if (p < 1) {
          throwRafRef.current = requestAnimationFrame(step);
        } else {
          applyPetTransform(0, 0, 0, 1);
          throwRafRef.current = null;
        }
      }
    };

    throwRafRef.current = requestAnimationFrame(step);
  };

  const handlePetPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (foodDragRef.current) return;
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    e.stopPropagation();

    if (throwRafRef.current) {
      cancelAnimationFrame(throwRafRef.current);
      throwRafRef.current = null;
      applyPetTransform(0, 0, 0, 1);
    }

    const startClientX = e.clientX;
    const startClientY = e.clientY;
    const stageRect = stageRef.current?.getBoundingClientRect();
    const maxX = Math.max(80, (stageRect?.width ?? 360) * 0.4);
    const minY = -Math.max(95, (stageRect?.height ?? 380) * 0.52);
    const maxY = 18;

    let grabbed = false;
    let curX = 0;
    let curY = 0;
    let maxDist = 0;
    const samples: Array<{ x: number; y: number; t: number }> = [
      { x: 0, y: 0, t: performance.now() },
    ];

    const activateGrab = () => {
      if (grabbed) return;
      grabbed = true;
      setIsGrabbed(true);
      applyPetTransform(curX, curY - 12, 0, 1.04);
    };

    const holdTimer = window.setTimeout(activateGrab, 155);

    const onMove = (ev: PointerEvent) => {
      const dx = ev.clientX - startClientX;
      const dy = ev.clientY - startClientY;
      const dist = Math.hypot(dx, dy);
      if (dist > maxDist) maxDist = dist;

      if (!grabbed && dist > 10) {
        window.clearTimeout(holdTimer);
        activateGrab();
      }

      if (grabbed) {
        ev.preventDefault();
        curX = Math.max(-maxX, Math.min(maxX, dx));
        curY = Math.max(minY, Math.min(maxY, dy - 12));
        const tilt = Math.max(-16, Math.min(16, dx * 0.08));
        applyPetTransform(curX, curY, tilt, 1.04);

        const now = performance.now();
        samples.push({ x: curX, y: curY, t: now });
        while (samples.length > 2 && now - samples[0].t > 95) {
          samples.shift();
        }
      }
    };

    const cleanup = () => {
      window.clearTimeout(holdTimer);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };

    const onUp = () => {
      cleanup();
      if (!grabbed) {
        onPetTapRef.current();
        return;
      }
      setIsGrabbed(false);
      const now = performance.now();
      const refSample = samples[0] || { x: curX, y: curY, t: now - 30 };
      const dt = Math.max(0.018, (now - refSample.t) / 1000);
      const vx = Math.max(-2400, Math.min(2400, (curX - refSample.x) / dt));
      const vy = Math.max(-2400, Math.min(2400, (curY - refSample.y) / dt));
      const releaseSpeed = Math.hypot(vx, vy);

      startThrowPhysics(curX, curY, vx, vy, releaseSpeed);

      if (onPetThrowRef.current) {
        if (releaseSpeed >= 860) {
          onPetThrowRef.current('hard');
        } else if (releaseSpeed >= 130 || maxDist > 18) {
          onPetThrowRef.current('soft');
        } else {
          onPetThrowRef.current('soft');
        }
      } else {
        onPetTapRef.current();
      }
    };

    window.addEventListener('pointermove', onMove, { passive: false });
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  };

  const isDarkRoom = save.room === 'dormitorio' && save.isSleeping;
  const isDirty = save.stats.hygiene < 48 || save.poops.length >= 3;
  const isGrumpy =
    !save.isSleeping &&
    (isAngry || save.stats.hunger < 25 || save.stats.thirst < 25 || save.stats.mood < 28);

  const availableFoods = FOOD_ITEMS.filter((item) => (save.inventory[item.id] || 0) > 0);
  const ownedBiomeDefs = GARDEN_BIOMES.filter((b) => save.ownedBiomes.includes(b.id));
  const draggedFoodDef = foodDrag?.moved ? FOOD_BY_ID.get(foodDrag.itemId) || null : null;

  const interiorRoom = save.room !== 'jardin' ? save.room : null;
  const equippedInSlotId = interiorRoom ? save.roomStyles[interiorRoom][selectedSlot] : undefined;
  const equippedInSlotDef = equippedInSlotId ? ROOM_DECOR_BY_ID.get(equippedInSlotId) : undefined;
  const equippedColorId: FurnitureColorId =
    (equippedInSlotId && save.decorColors[equippedInSlotId]) || 'default';
  const ownedSlotDecor = interiorRoom
    ? ROOM_DECOR_CATALOG.filter(
        (d) => d.room === interiorRoom && d.slot === selectedSlot && save.ownedDecor.includes(d.id)
      )
    : [];

  const panelSurfaceClass = isDarkRoom
    ? 'bg-[#1a2042]/97 border-[3px] border-[#5b6bc2] text-[#f1f5f9] shadow-[inset_0_2px_0_rgba(255,255,255,0.12),inset_0_-2px_0_#0f142e,0_8px_18px_rgba(8,11,28,0.68)]'
    : 'bg-[#fbf1d8]/97 border-[3px] border-[#4f3c26] text-[#352c22] shadow-[inset_0_2px_0_#fffdf5,inset_0_-2px_0_#d7be8f,0_8px_18px_rgba(37,29,18,0.34)]';

  const panelHeaderClass = isDarkRoom
    ? 'bg-[#252e5c] border-b-2 border-[#3e4b8c] text-[#fde68a]'
    : 'bg-[#ead5ab] border-b-2 border-[#bfa06b] text-[#453118]';

  const actionTileClass = isDarkRoom
    ? 'bg-[#252d5c] hover:bg-[#2f3970] border-2 border-[#48569e] text-[#f1f5f9] shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_2px_0_#101530] active:translate-y-[1px]'
    : 'bg-[#f6ead0] hover:bg-[#fffaf0] border-2 border-[#9e7c4d] text-[#352c22] shadow-[inset_0_2px_0_#fffdf5,0_2px_0_#b39464] active:translate-y-[1px]';

  const triggerBtnClass = isDarkRoom
    ? 'bg-[#1f264f]/95 hover:bg-[#293266] border-2 border-[#5463b0] text-[#edf2ff] shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_3px_0_#10142c]'
    : 'bg-[#fbf1d8]/95 hover:bg-[#fffdf5] border-2 border-[#4f3c26] text-[#352c22] shadow-[inset_0_2px_0_#fffdf5,0_3px_0_#7d5d36]';

  const handleCareAndClose = (supplyId: CareSupplyId) => {
    onCareAction(supplyId);
    setDrawerTab(null);
  };

  const toggleTab = (tab: Exclude<DrawerTab, null>) => {
    setColorOpen(false);
    setDrawerTab((prev) => (prev === tab ? null : tab));
  };

  return (
    <div
      ref={stageRef}
      onPointerDown={(e) => updateLookFromClientX(e.clientX)}
      className={`relative flex-1 w-full flex flex-col justify-between overflow-hidden bg-[#5fc444] ${
        compactChatMode ? 'min-h-[168px]' : 'min-h-0'
      } ${throwShake ? 'animate-mg-shake' : ''}`}
    >
      {/* FULL-BLEED 16-BIT PIXEL ART ROOM BACKDROP */}
      <PixelRoomCanvas
        room={save.room}
        gardenBiome={save.gardenBiome}
        isSleeping={save.isSleeping}
        roomStyles={save.roomStyles}
        decorColors={save.decorColors}
        decorOffsets={save.decorOffsets}
        editingSlot={drawerTab === 'muebles' && interiorRoom ? selectedSlot : null}
      />

      {/* TOP STAGE ROW: Owned biome switcher in Jardín + quiet contextual feedback */}
      <div className="relative z-10 flex items-center justify-between pt-2 px-3 min-h-[34px] gap-2">
        {save.room === 'jardin' && ownedBiomeDefs.length > 1 ? (
          <div className="inline-flex items-center gap-1 bg-[#fbf1d8]/95 border-2 border-[#4f3c26] p-0.5 max-w-[68%] overflow-x-auto no-scrollbar shadow-[0_2px_0_#7d5d36]">
            {ownedBiomeDefs.map((b) => {
              const active = save.gardenBiome === b.id;
              return (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => onChangeBiome(b.id)}
                  className={`px-2 py-1 text-[10px] font-pixel font-bold transition-colors cursor-pointer whitespace-nowrap inline-flex items-center gap-1 ${
                    active
                      ? 'bg-[#3d426b] text-[#fff8e7]'
                      : 'text-[#4f3c26] hover:bg-[#e8d7b2]'
                  }`}
                >
                  {active && <Sprout className="w-3 h-3 text-[#8ee08b]" />}
                  <span>{b.label.split(' ')[0]}</span>
                </button>
              );
            })}
          </div>
        ) : (
          <div />
        )}

        {briefFeedback && (
          <div
            className={`px-2.5 py-1 border-2 text-[11px] font-pixel font-bold transition-all ${
              isDarkRoom
                ? 'bg-[#1a2042]/95 border-[#5463b0] text-[#fde68a]'
                : 'bg-[#fbf1d8]/95 border-[#4f3c26] text-[#352c22] shadow-[0_2px_0_#7d5d36]'
            }`}
          >
            {briefFeedback}
          </div>
        )}
      </div>

      {/* INTERACTIVE FLOOR EXCREMENTOS */}
      {save.poops.map((poop) => (
        <button
          key={poop.id}
          type="button"
          onClick={() => onCleanPoop(poop.id)}
          title="Toca para limpiar"
          style={{ left: `${poop.xPct}%`, top: `${poop.yPct}%` }}
          className="absolute z-20 -translate-x-1/2 -translate-y-1/2 group cursor-pointer focus:outline-none hover:scale-115 active:scale-90 transition-transform"
        >
          <img
            src={poopDataUrls[poopFrame]}
            alt="Excremento"
            className="w-10 h-10 pixelated drop-shadow-[0_3px_0_rgba(20,30,42,0.3)]"
          />
          <span className="sr-only">Recoger excremento</span>
        </button>
      ))}

      {/* CENTERPIECE: SMALLER, GROUNDED 16-BIT POKÉMON INTEGRATED INTO ROOM FLOOR */}
      <div
        className={`relative z-10 flex-1 flex flex-col items-center justify-end px-4 ${
          compactChatMode ? 'pb-1.5 lg:pb-4' : 'pb-2 sm:pb-4'
        }`}
      >
        <div className="relative flex flex-col items-center justify-end">
          {/* Drag-to-feed drop cue */}
          {foodDrag?.moved && (
            <div
              className={`mb-2 px-2.5 py-1 border-2 text-[11px] font-pixel font-bold transition-all ${
                foodDrag.overPet
                  ? 'bg-[#fae39e] border-[#7a4f10] text-[#422a08] scale-105'
                  : 'bg-[#fbf1d8]/95 border-[#4f3c26] text-[#453829]'
              }`}
            >
              {foodDrag.overPet
                ? `Suelta para dar de comer a ${save.nickname}`
                : `Acerca el plato hasta ${save.nickname}`}
            </div>
          )}

          {/* Contextual cozy speech bubble */}
          {speechBubble && !foodDrag?.moved && (
            <button
              type="button"
              onClick={onTapSpeechBubble}
              className={`relative border-2 font-medium leading-snug text-center cursor-pointer transition-transform hover:scale-[1.01] active:scale-[0.99] ${
                compactChatMode
                  ? 'mb-1 max-w-[240px] px-2.5 py-1 text-[11px] lg:mb-1.5 lg:max-w-[300px] lg:px-3 lg:py-1.5 lg:text-[13px]'
                  : 'mb-1.5 max-w-[260px] sm:max-w-[300px] px-3 py-1.5 text-xs sm:text-[13px]'
              } ${
                isDarkRoom
                  ? 'bg-[#1a2042]/95 border-[#5463b0] text-[#f1f5f9] shadow-[0_4px_0_#0e1229]'
                  : 'bg-[#fffdf8]/95 border-[#4f3c26] text-[#352c22] shadow-[0_4px_0_rgba(79,60,38,0.28)]'
              }`}
            >
              <span>{speechBubble}</span>
              <span
                aria-hidden="true"
                className={`absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-2.5 h-2.5 rotate-45 border-r-2 border-b-2 ${
                  isDarkRoom
                    ? 'bg-[#1a2042] border-[#5463b0]'
                    : 'bg-[#fffdf8] border-[#4f3c26]'
                }`}
              />
            </button>
          )}

          {/* Pixel Zzz when sleeping */}
          {save.isSleeping && (
            <div className="pointer-events-none absolute top-4 right-4 flex flex-col items-end font-pixel">
              <span className="animate-zzz text-xl font-bold text-[#fef08a] drop-shadow-[0_2px_0_#1e293b]">
                Z
              </span>
              <span
                className="animate-zzz text-sm font-bold text-[#bae6fd] drop-shadow-[0_2px_0_#1e293b]"
                style={{ animationDelay: '0.9s' }}
              >
                z
              </span>
            </div>
          )}

          {/* Floating interaction particles */}
          <div className="pointer-events-none absolute inset-0 overflow-visible">
            {particles.map((p) => (
              <span
                key={p.id}
                style={{ left: `${p.leftPct}%`, top: `${p.topPct}%` }}
                className="animate-float-up absolute text-xl select-none drop-shadow-[0_2px_0_rgba(20,25,40,0.35)]"
              >
                {p.emoji}
              </span>
            ))}
          </div>

          {/* Interactive Pixel-Art Pokémon Centerpiece */}
          {isGrabbed && (
            <div
              className={`mb-2 px-2.5 py-1 border-2 text-[11px] font-pixel font-bold transition-all ${
                isDarkRoom
                  ? 'bg-[#1a2042]/95 border-[#5463b0] text-[#fde68a]'
                  : 'bg-[#fbf1d8]/95 border-[#4f3c26] text-[#453a2e]'
              }`}
            >
              Suelta suave para jugar o fuerte para lanzarlo
            </div>
          )}

          <div
            ref={petDropZoneRef}
            role="button"
            tabIndex={0}
            onPointerDown={handlePetPointerDown}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onPetTap();
              }
            }}
            aria-label={`Acariciar o agarrar a ${save.nickname}`}
            className={`relative group focus:outline-none select-none touch-none rounded-full transition-colors ${
              isGrabbed ? 'cursor-grabbing z-30' : 'cursor-grab'
            } ${foodDrag?.overPet ? 'ring-4 ring-[#f4c454]/75 bg-[#f4c454]/10' : ''}`}
          >
            <div
              ref={petTransformRef}
              className={`relative flex items-center justify-center will-change-transform ${
                !isGrabbed ? animClass || (save.isSleeping ? 'animate-pet-sleep' : '') : ''
              }`}
            >
              <PixelPokemonSprite
                dex={save.dex}
                isShiny={Boolean(save.isShiny)}
                room={save.room}
                gardenBiome={save.gardenBiome}
                isSleeping={save.isSleeping}
                isDirty={isDirty}
                isExcited={isExcited}
                isGrumpy={isGrumpy}
                isSick={save.isSick}
                isGrabbed={isGrabbed}
                isFeedTarget={Boolean(foodDrag?.overPet)}
                lookTargetX={lookTargetX}
                soapLevel={save.room === 'bano' ? soapLevel : 0}
                equippedClothing={save.equippedClothing}
                ownedAnimations={save.ownedAnimations}
                activeTrick={activeTrick}
                trickTick={trickTick}
                reaction={reaction}
                reactionTick={reactionTick}
                sizePx={192}
                className={
                  compactChatMode
                    ? '!w-[136px] !h-[136px] sm:!w-[152px] sm:!h-[152px] lg:!w-[216px] lg:!h-[216px]'
                    : 'sm:w-[216px] sm:h-[216px]'
                }
              />
            </div>
          </div>
        </div>
      </div>

      {/* COMPACT 16-BIT PIXEL ROOM DRAWERS (hidden on mobile while chat dock is open so Pokémon stays clear) */}
      <div
        className={`relative z-20 px-2.5 pb-2 flex-col items-center ${
          compactChatMode ? 'hidden lg:flex' : 'flex'
        }`}
      >
        {drawerTab && (
          <div
            className={`relative w-full max-w-md mb-1.5 overflow-hidden transition-opacity duration-150 ${panelSurfaceClass} ${
              foodDrag?.moved ? 'opacity-20 pointer-events-none' : 'opacity-100'
            }`}
          >
            {/* 16-BIT FRAMED MINI TITLEBAR WITH PIXEL RIVETS */}
            <div className={`px-2.5 py-1 flex items-center justify-between gap-2 ${panelHeaderClass}`}>
              <div className="flex items-center gap-1.5 min-w-0">
                <span
                  aria-hidden="true"
                  className={`w-1.5 h-1.5 shrink-0 ${isDarkRoom ? 'bg-[#8da2fb]' : 'bg-[#a67628]'}`}
                />
                {drawerTab === 'botiquin' ? (
                  <HeartPulse className="w-3.5 h-3.5 shrink-0 text-[#dc2626]" />
                ) : drawerTab === 'muebles' ? (
                  <Armchair className="w-3.5 h-3.5 shrink-0" />
                ) : save.room === 'cocina' ? (
                  <Utensils className="w-3.5 h-3.5 shrink-0" />
                ) : save.room === 'bano' ? (
                  <CareSupplyPixelIcon id="jabon_espuma" size={14} />
                ) : save.room === 'dormitorio' ? (
                  <Moon className="w-3.5 h-3.5 shrink-0" />
                ) : (
                  <CareSupplyPixelIcon id="pelota_jardin" size={14} />
                )}
                <span className="text-[11px] font-pixel font-bold tracking-tight truncate">
                  {drawerTab === 'botiquin'
                    ? 'Botiquín de Emergencia'
                    : drawerTab === 'muebles'
                    ? 'Decorar Habitación'
                    : save.room === 'cocina'
                    ? `Despensa (${availableFoods.length})`
                    : save.room === 'bano'
                    ? soapLevel > 0
                      ? 'Baño · ¡Aclara con Ducha!'
                      : 'Spa y Aseo'
                    : save.room === 'dormitorio'
                    ? 'Descanso y Nanas'
                    : 'Juegos del Jardín'}
                </span>
              </div>

              <button
                type="button"
                onClick={() => setDrawerTab(null)}
                aria-label="Cerrar menú de sala"
                className={`w-5 h-5 border flex items-center justify-center cursor-pointer transition-colors shrink-0 ${
                  isDarkRoom
                    ? 'bg-[#1a2042] hover:bg-[#313b75] border-[#5b6bc2] text-[#fde68a]'
                    : 'bg-[#fbf1d8] hover:bg-[#fffaf0] border-[#8c6b3d] text-[#4f3c26]'
                }`}
              >
                <X className="w-3 h-3" />
              </button>
            </div>

            <div className="relative p-2">
              {/* Bottom Corner Pixel Rivets */}
              <span aria-hidden="true" className="absolute bottom-1 left-1 w-1 h-1 bg-[#c59b45]" />
              <span aria-hidden="true" className="absolute bottom-1 right-1 w-1 h-1 bg-[#c59b45]" />

            {/* TAB 1: ACCIONES DE LA SALA */}
            {drawerTab === 'accion' && save.room === 'jardin' && (
              <div className="grid grid-cols-3 gap-1.5">
                <button
                  type="button"
                  onClick={() => handleCareAndClose('pelota_jardin')}
                  className={`min-h-[40px] px-1.5 py-1 text-[11px] font-pixel font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-all ${actionTileClass} ${
                    !save.ownedCareTools.pelota_jardin ? 'opacity-70' : ''
                  }`}
                >
                  {save.ownedCareTools.pelota_jardin ? (
                    <CareSupplyPixelIcon id="pelota_jardin" size={16} />
                  ) : (
                    <Lock className="w-3.5 h-3.5 text-[#8c7d6b]" />
                  )}
                  <span className="leading-none">Pelota</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleCareAndClose('burbujero')}
                  className={`min-h-[40px] px-1.5 py-1 text-[11px] font-pixel font-bold flex items-center justify-center gap-1 cursor-pointer transition-all ${actionTileClass} ${
                    save.bathSupplies.burbujero <= 0 ? 'opacity-65' : ''
                  }`}
                >
                  <CareSupplyPixelIcon id="burbujero" size={16} />
                  <span className="leading-none truncate">
                    Pompas{' '}
                    <span className="px-1 py-0.5 bg-[#e6d1a3] border border-[#b89758] text-[9px] font-num">
                      x{save.bathSupplies.burbujero}
                    </span>
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => handleCareAndClose('vitamina_baya')}
                  className={`min-h-[40px] px-1.5 py-1 text-[11px] font-pixel font-bold flex items-center justify-center gap-1 cursor-pointer transition-all ${actionTileClass} ${
                    save.bathSupplies.vitamina_baya <= 0 ? 'opacity-65' : ''
                  }`}
                >
                  <CareSupplyPixelIcon id="vitamina_baya" size={16} />
                  <span className="leading-none truncate">
                    Vitam.{' '}
                    <span className="px-1 py-0.5 bg-[#e6d1a3] border border-[#b89758] text-[9px] font-num">
                      x{save.bathSupplies.vitamina_baya}
                    </span>
                  </span>
                </button>
              </div>
            )}

            {drawerTab === 'accion' && save.room === 'cocina' && (
              <div className="space-y-1">
                {availableFoods.length === 0 ? (
                  <div className="text-center py-2 px-2 text-[11px] font-pixel text-[#6f6354]">
                    Despensa vacía · Compra comida o bebida en Tienda.
                  </div>
                ) : (
                  <>
                    <div className="flex items-center justify-between px-0.5 text-[10px] font-pixel text-[#756756]">
                      <span className="inline-flex items-center gap-1 truncate">
                        <Hand className="w-3 h-3 text-[#b58024] shrink-0" />
                        Toca o arrastra hasta {save.nickname}
                      </span>
                      <span className="font-num shrink-0">{availableFoods.length} tipos</span>
                    </div>
                    <div className="flex items-center gap-1.5 overflow-x-auto touch-pan-x no-scrollbar pb-0.5">
                      {availableFoods.map((item) => {
                        const qty = save.inventory[item.id] || 0;
                        const isBeingDragged = foodDrag?.moved && foodDrag.itemId === item.id;
                        return (
                          <div
                            key={item.id}
                            role="button"
                            tabIndex={0}
                            onPointerDown={(e) => startFoodDrag(item.id, e)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                onFeed(item.id);
                              }
                            }}
                            className={`shrink-0 min-h-[40px] px-2 py-1 flex items-center gap-1.5 cursor-pointer active:cursor-grabbing select-none transition-all ${actionTileClass} ${
                              isBeingDragged ? 'opacity-40' : ''
                            }`}
                          >
                            <ItemPixelIcon item={item} size={22} />
                            <div className="text-left leading-tight pointer-events-none">
                              <div className="text-[11px] font-pixel font-bold whitespace-nowrap">
                                {item.name}
                              </div>
                              <div className="inline-block mt-0.5 px-1 bg-[#e6d1a3] border border-[#b89758] text-[9px] font-num font-bold text-[#4a3210]">
                                x{qty}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </>
                )}
              </div>
            )}

            {drawerTab === 'accion' && save.room === 'bano' && (
              <div className="grid grid-cols-5 gap-1">
                <button
                  type="button"
                  onClick={() => onBathAction('soap')}
                  className={`min-h-[42px] px-1 py-1 text-[10px] font-pixel font-bold flex flex-col items-center justify-center gap-0.5 cursor-pointer transition-all ${actionTileClass} ${
                    save.bathSupplies.jabon_espuma <= 0 ? 'opacity-65' : ''
                  }`}
                >
                  <CareSupplyPixelIcon id="jabon_espuma" size={16} />
                  <span className="leading-none truncate max-w-full">
                    Jabón <span className="font-num opacity-80">x{save.bathSupplies.jabon_espuma}</span>
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => onBathAction('rinse')}
                  className={`min-h-[42px] px-1 py-1 text-[10px] font-pixel font-bold flex flex-col items-center justify-center gap-0.5 cursor-pointer transition-all ${
                    soapLevel > 0
                      ? 'bg-[#dcfce7] hover:bg-[#bbf7d0] border-2 border-[#16a34a] text-[#14532d] shadow-[inset_0_1px_0_#ffffff,0_2px_0_#15803d]'
                      : actionTileClass
                  } ${save.bathSupplies.agua_ducha <= 0 ? 'opacity-65' : ''}`}
                >
                  <CareSupplyPixelIcon id="agua_ducha" size={16} />
                  <span className="leading-none truncate max-w-full">
                    Ducha <span className="font-num opacity-80">x{save.bathSupplies.agua_ducha}</span>
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => onBathAction('dry')}
                  className={`min-h-[42px] px-1 py-1 text-[10px] font-pixel font-bold flex flex-col items-center justify-center gap-0.5 cursor-pointer transition-all ${actionTileClass} ${
                    !save.hasHairDryer ? 'opacity-70' : ''
                  }`}
                >
                  {save.hasHairDryer ? (
                    <CareSupplyPixelIcon id="secador_aire" size={16} />
                  ) : (
                    <Lock className="w-3.5 h-3.5 text-[#8c7d6b]" />
                  )}
                  <span className="leading-none">Secar</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleCareAndClose('cepillo_pelaje')}
                  className={`min-h-[42px] px-1 py-1 text-[10px] font-pixel font-bold flex flex-col items-center justify-center gap-0.5 cursor-pointer transition-all ${actionTileClass} ${
                    !save.ownedCareTools.cepillo_pelaje ? 'opacity-70' : ''
                  }`}
                >
                  {save.ownedCareTools.cepillo_pelaje ? (
                    <CareSupplyPixelIcon id="cepillo_pelaje" size={16} />
                  ) : (
                    <Lock className="w-3.5 h-3.5 text-[#8c7d6b]" />
                  )}
                  <span className="leading-none">Cepillo</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleCareAndClose('colonia_floral')}
                  className={`min-h-[42px] px-1 py-1 text-[10px] font-pixel font-bold flex flex-col items-center justify-center gap-0.5 cursor-pointer transition-all ${actionTileClass} ${
                    save.bathSupplies.colonia_floral <= 0 ? 'opacity-65' : ''
                  }`}
                >
                  <CareSupplyPixelIcon id="colonia_floral" size={16} />
                  <span className="leading-none truncate max-w-full">
                    Col. <span className="font-num opacity-80">x{save.bathSupplies.colonia_floral}</span>
                  </span>
                </button>
              </div>
            )}

            {drawerTab === 'accion' && save.room === 'dormitorio' && (
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    onToggleSleep();
                    setDrawerTab(null);
                  }}
                  className={`min-h-[42px] px-2.5 py-1 text-[11px] font-pixel font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
                    save.isSleeping
                      ? 'bg-[#f4c454] hover:bg-[#eab53c] border-2 border-[#9c6b17] text-[#3a2608] shadow-[inset_0_2px_0_#fff3c4,0_2px_0_#7d5d36]'
                      : 'bg-[#3d426b] hover:bg-[#313659] border-2 border-[#1e2240] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_2px_0_#151830]'
                  }`}
                >
                  {save.isSleeping ? (
                    <>
                      <Sun className="w-3.5 h-3.5" />
                      <span>Encender luz</span>
                    </>
                  ) : (
                    <>
                      <Moon className="w-3.5 h-3.5" />
                      <span>Dormir</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => handleCareAndClose('caja_musica')}
                  className={`min-h-[42px] px-2.5 py-1 text-[11px] font-pixel font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-all ${actionTileClass} ${
                    !save.ownedCareTools.caja_musica ? 'opacity-70' : ''
                  }`}
                >
                  {save.ownedCareTools.caja_musica ? (
                    <CareSupplyPixelIcon id="caja_musica" size={16} />
                  ) : (
                    <Lock className="w-3.5 h-3.5 text-[#8c7d6b]" />
                  )}
                  <span>Caja de Nana</span>
                </button>
              </div>
            )}

            {/* TAB 2: BOTIQUÍN COMPACTO */}
            {drawerTab === 'botiquin' && (
              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    ['jarabe_baya', 'Jarabe'],
                    ['pocion_curativa', 'Poción'],
                    ['antidoto_estelar', 'Elixir'],
                  ] as const
                ).map(([medId, label]) => {
                  const qty = save.bathSupplies[medId] || 0;
                  return (
                    <button
                      key={medId}
                      type="button"
                      onClick={() => handleCareAndClose(medId)}
                      className={`min-h-[42px] px-1.5 py-1 text-[11px] font-pixel font-bold inline-flex items-center justify-center gap-1 cursor-pointer transition-all ${
                        save.isSick && qty > 0
                          ? 'bg-[#dcfce7] hover:bg-[#bbf7d0] border-2 border-[#16a34a] text-[#14532d] shadow-[inset_0_1px_0_#ffffff,0_2px_0_#15803d]'
                          : actionTileClass
                      } ${qty === 0 ? 'opacity-60' : ''}`}
                    >
                      <CareSupplyPixelIcon id={medId} size={16} />
                      <span className="truncate">
                        {label}{' '}
                        <span className="px-1 py-0.5 bg-[#e6d1a3] border border-[#b89758] text-[9px] font-num">
                          x{qty}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {/* TAB 3: EDITOR COMPACTO DE MUEBLES DE LA HABITACIÓN */}
            {drawerTab === 'muebles' && interiorRoom && (
              <div className="space-y-1.5">
                {/* Slot selector + quick Color / Quitar actions */}
                <div className="flex items-center justify-between gap-1.5">
                  <div className="grid grid-cols-4 gap-1 flex-1">
                    {SLOT_LABELS.map((slot) => {
                      const active = selectedSlot === slot.id;
                      const hasItem = Boolean(save.roomStyles[interiorRoom][slot.id]);
                      return (
                        <button
                          key={slot.id}
                          type="button"
                          onClick={() => {
                            setSelectedSlot(slot.id);
                            setColorOpen(false);
                          }}
                          className={`min-h-[28px] px-1 text-[10px] font-pixel font-bold border-2 cursor-pointer transition-colors truncate ${
                            active
                              ? 'bg-[#f4c454] border-[#8c6014] text-[#3a2505]'
                              : actionTileClass
                          } ${!hasItem && !active ? 'opacity-70' : ''}`}
                        >
                          {slot.short}
                        </button>
                      );
                    })}
                  </div>

                  {equippedInSlotDef && (
                    <div className="inline-flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => setColorOpen((c) => !c)}
                        title={`Cambiar color (${FURNITURE_RECOLOR_PRICE} monedas)`}
                        aria-label="Cambiar color del mueble"
                        className={`min-h-[28px] px-1.5 border-2 text-[10px] font-pixel font-bold inline-flex items-center gap-1 cursor-pointer ${
                          colorOpen
                            ? 'bg-[#fae39e] border-[#8c6014] text-[#3a2505]'
                            : actionTileClass
                        }`}
                      >
                        <Palette className="w-3 h-3" />
                        <span className="font-num">{FURNITURE_RECOLOR_PRICE}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setColorOpen(false);
                          onRemoveDecor?.(interiorRoom, selectedSlot);
                        }}
                        title="Quitar mueble de este hueco"
                        aria-label="Quitar mueble"
                        className="min-h-[28px] px-1.5 bg-[#fee2e2] hover:bg-[#fecaca] border-2 border-[#b91c1c] text-[#991b1b] text-[10px] font-pixel font-bold inline-flex items-center justify-center cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  )}
                </div>

                {/* Move position OR Color swatches for active slot */}
                {equippedInSlotDef && !colorOpen && (
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-pixel font-bold truncate min-w-0">
                      {equippedInSlotDef.name}
                    </span>
                    <div className="inline-flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        aria-label="Mover izquierda"
                        onClick={() => onMoveDecor?.(interiorRoom, selectedSlot, -14, 0)}
                        className={`w-6 h-6 flex items-center justify-center cursor-pointer ${actionTileClass}`}
                      >
                        <ArrowLeft className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        aria-label="Mover arriba"
                        onClick={() => onMoveDecor?.(interiorRoom, selectedSlot, 0, -10)}
                        className={`w-6 h-6 flex items-center justify-center cursor-pointer ${actionTileClass}`}
                      >
                        <ArrowUp className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        aria-label="Mover abajo"
                        onClick={() => onMoveDecor?.(interiorRoom, selectedSlot, 0, 10)}
                        className={`w-6 h-6 flex items-center justify-center cursor-pointer ${actionTileClass}`}
                      >
                        <ArrowDown className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        aria-label="Mover derecha"
                        onClick={() => onMoveDecor?.(interiorRoom, selectedSlot, 14, 0)}
                        className={`w-6 h-6 flex items-center justify-center cursor-pointer ${actionTileClass}`}
                      >
                        <ArrowRight className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        aria-label="Centrar mueble"
                        title="Centrar"
                        onClick={() => onMoveDecor?.(interiorRoom, selectedSlot, 0, 0, true)}
                        className={`w-6 h-6 flex items-center justify-center cursor-pointer ${actionTileClass}`}
                      >
                        <RotateCcw className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                )}

                {equippedInSlotDef && colorOpen && (
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[10px] font-pixel font-bold">
                      <span className="truncate">Color de {equippedInSlotDef.name}</span>
                      <span className="inline-flex items-center gap-1 shrink-0">
                        <PixelCoinIcon size={10} /> {FURNITURE_RECOLOR_PRICE}
                      </span>
                    </div>
                    <div className="flex items-center gap-1 overflow-x-auto no-scrollbar pb-0.5">
                      {FURNITURE_COLORS.map((c) => {
                        const selected = equippedColorId === c.id;
                        return (
                          <button
                            key={c.id}
                            type="button"
                            title={c.name}
                            aria-label={`Pintar de ${c.name}`}
                            onClick={() => onChangeDecorColor?.(equippedInSlotDef.id, c.id)}
                            style={{ backgroundColor: c.hex }}
                            className={`w-5 h-5 shrink-0 border-2 flex items-center justify-center cursor-pointer ${
                              selected
                                ? 'border-[#2b2640] ring-2 ring-[#f4c454] scale-110'
                                : 'border-[#6b583d]'
                            }`}
                          >
                            {selected && (
                              <Check className="w-2.5 h-2.5 text-[#1f1c2e] drop-shadow-[0_0_2px_#ffffff]" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Compact horizontal strip of owned furniture for this slot */}
                <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
                  {ownedSlotDecor.length === 0 ? (
                    <span className="text-[10px] font-pixel opacity-75 py-0.5">
                      Sin muebles propios en este hueco · Compra en Tienda &gt; Casa.
                    </span>
                  ) : (
                    ownedSlotDecor.map((item) => {
                      const active = equippedInSlotId === item.id;
                      const col = save.decorColors[item.id] || 'default';
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => onEquipDecor?.(item.id)}
                          className={`shrink-0 px-1.5 py-1 border-2 inline-flex items-center gap-1 text-[10px] font-pixel font-bold cursor-pointer ${
                            active
                              ? 'bg-[#fae39e] border-[#8c6014] text-[#3a2505]'
                              : actionTileClass
                          }`}
                        >
                          <img
                            src={getInteriorItemDataUrl(item.id, col)}
                            alt={item.name}
                            className="w-4 h-4 pixelated object-contain"
                          />
                          <span className="whitespace-nowrap">{item.name}</span>
                        </button>
                      );
                    })
                  )}
                </div>
              </div>
            )}
            </div>
          </div>
        )}

        {/* COMPACT 16-BIT TRIGGER BAR */}
        <div className="flex items-center justify-center gap-1.5 flex-wrap">
          <button
            type="button"
            onClick={() => toggleTab('accion')}
            aria-expanded={drawerTab === 'accion'}
            className={`min-h-[34px] px-3 py-1 text-[11px] font-pixel font-bold inline-flex items-center gap-1.5 cursor-pointer transition-all active:translate-y-[1px] ${
              drawerTab === 'accion'
                ? 'bg-[#f4c454] border-2 border-[#4f3c26] text-[#3a2505] shadow-[inset_0_1px_0_#fff3c4,0_2px_0_#7d5d36]'
                : triggerBtnClass
            }`}
          >
            <span>{ROOM_DRAWER_LABEL[save.room]}</span>
            {save.room === 'cocina' && (
              <span className="text-[10px] font-num opacity-75">· {availableFoods.length}</span>
            )}
            {save.room === 'bano' && soapLevel > 0 && (
              <span className="text-[10px] opacity-80">· Aclarar</span>
            )}
            {save.room === 'dormitorio' && save.isSleeping && (
              <span className="text-[10px] opacity-80">· Zzz</span>
            )}
            {drawerTab === 'accion' ? (
              <ChevronDown className="w-3.5 h-3.5 opacity-80" />
            ) : (
              <ChevronUp className="w-3.5 h-3.5 opacity-80" />
            )}
          </button>

          <button
            type="button"
            onClick={() => toggleTab('botiquin')}
            aria-expanded={drawerTab === 'botiquin'}
            className={`relative min-h-[34px] px-2.5 py-1 text-[11px] font-pixel font-bold inline-flex items-center gap-1 cursor-pointer transition-all active:translate-y-[1px] ${
              drawerTab === 'botiquin'
                ? 'bg-[#f4c454] border-2 border-[#4f3c26] text-[#3a2505] shadow-[inset_0_1px_0_#fff3c4,0_2px_0_#7d5d36]'
                : triggerBtnClass
            }`}
          >
            <HeartPulse
              className={`w-3.5 h-3.5 ${save.isSick ? 'text-[#ef4444] animate-pulse' : ''}`}
            />
            <span>Botiquín</span>
            {save.isSick && (
              <span className="w-2 h-2 bg-[#ef4444] border border-[#7f1d1d]" />
            )}
          </button>

          {interiorRoom && (
            <button
              type="button"
              onClick={() => toggleTab('muebles')}
              aria-expanded={drawerTab === 'muebles'}
              className={`min-h-[34px] px-2.5 py-1 text-[11px] font-pixel font-bold inline-flex items-center gap-1 cursor-pointer transition-all active:translate-y-[1px] ${
                drawerTab === 'muebles'
                  ? 'bg-[#f4c454] border-2 border-[#4f3c26] text-[#3a2505] shadow-[inset_0_1px_0_#fff3c4,0_2px_0_#7d5d36]'
                  : triggerBtnClass
              }`}
            >
              <Armchair className="w-3.5 h-3.5" />
              <span>Muebles</span>
            </button>
          )}
        </div>
      </div>

      {/* FLOATING DRAGGED PIXEL FOOD GHOST */}
      {draggedFoodDef && foodDrag && (
        <div
          style={{
            left: foodDrag.x,
            top: foodDrag.y,
          }}
          className="fixed z-50 pointer-events-none -translate-x-1/2 -translate-y-1/2 flex flex-col items-center"
        >
          <div
            className={`w-13 h-13 border-2 flex items-center justify-center shadow-lg transition-transform ${
              foodDrag.overPet
                ? 'bg-[#fae39e] border-[#7a4f10] scale-115'
                : 'bg-[#fffcf5] border-[#4f3c26] scale-105'
            }`}
          >
            <ItemPixelIcon item={draggedFoodDef} size={36} />
          </div>
        </div>
      )}
    </div>
  );
};
