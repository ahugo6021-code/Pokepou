import React, { useEffect, useRef } from 'react';
import { loadPokemonSprites, renderPokemonSprite } from '../../game/sprites';
import type { FighterState } from '../../game/types';
import { getClothingSprite } from '../../farm/clothingArt';
import { ALLOWED_EYEWEAR_IDS } from '../../pet/catalog';
import {
  clearSilhouetteCache,
  getFitPokemonScale,
  getPokemonSilhouetteBounds,
} from '../../pet/spriteFit';
import type {
  EquippedClothing,
  GardenBiome,
  PetAnimationId,
  PetReaction,
  RoomId,
} from '../../pet/types';

interface PixelPokemonSpriteProps {
  dex: number;
  isShiny?: boolean;
  room?: RoomId;
  gardenBiome?: GardenBiome;
  isSleeping: boolean;
  isDirty: boolean;
  isExcited: boolean;
  isGrumpy?: boolean;
  isSick?: boolean;
  isGrabbed?: boolean;
  isFeedTarget?: boolean;
  lookTargetX?: number | null;
  soapLevel: number;
  equippedClothing?: EquippedClothing;
  ownedAnimations?: PetAnimationId[];
  activeTrick?: PetAnimationId | null;
  trickTick?: number;
  reaction?: PetReaction | null;
  reactionTick?: number;
  sizePx?: number;
  enableWander?: boolean;
  className?: string;
}

function clampVal(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function getAmbientFilter(
  room: RoomId,
  biome: GardenBiome,
  sleeping: boolean,
  dirty: boolean,
  sick: boolean,
  soap: number
): string {
  if (sleeping) return 'brightness(0.84) saturate(0.86) contrast(0.98)';
  if (sick) return 'saturate(0.76) hue-rotate(-14deg) brightness(0.95)';
  if (dirty && soap < 35) return 'sepia(0.16) saturate(0.9) brightness(0.96)';

  if (room === 'cocina') return 'brightness(1.01) saturate(0.98) sepia(0.05)';
  if (room === 'bano') return 'brightness(1.02) saturate(0.96) contrast(0.99)';
  if (room === 'dormitorio') return 'brightness(0.98) saturate(0.96) sepia(0.04)';

  // Jardín biome lighting integration
  if (biome === 'nieve') return 'brightness(1.03) saturate(0.93) contrast(0.98)';
  if (biome === 'desierto' || biome === 'otono') return 'brightness(1.01) sepia(0.08) saturate(0.98)';
  if (biome === 'estelar') return 'brightness(0.92) saturate(0.94) contrast(1.02)';
  if (biome === 'sakura') return 'brightness(1.01) saturate(0.97)';
  return 'brightness(0.99) saturate(0.96)';
}

function getShadowColor(room: RoomId, biome: GardenBiome, sleeping: boolean): [string, string] {
  if (sleeping) return ['rgba(12, 16, 38, 0.42)', 'rgba(12, 16, 38, 0.18)'];
  if (room === 'bano') return ['rgba(32, 62, 82, 0.28)', 'rgba(32, 62, 82, 0.12)'];
  if (room === 'cocina' || room === 'dormitorio') {
    return ['rgba(58, 38, 22, 0.30)', 'rgba(58, 38, 22, 0.12)'];
  }
  if (biome === 'nieve') return ['rgba(48, 72, 108, 0.28)', 'rgba(48, 72, 108, 0.12)'];
  if (biome === 'estelar') {
    return ['rgba(16, 12, 34, 0.38)', 'rgba(16, 12, 34, 0.16)'];
  }
  return ['rgba(26, 56, 30, 0.30)', 'rgba(26, 56, 30, 0.12)'];
}

function drawPixelHeart(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, color: string) {
  const px = Math.round(x);
  const py = Math.round(y);
  ctx.fillStyle = color;
  ctx.fillRect(px - s * 2, py - s, s, s);
  ctx.fillRect(px + s, py - s, s, s);
  ctx.fillRect(px - s * 3, py, s * 6, s);
  ctx.fillRect(px - s * 2, py + s, s * 4, s);
  ctx.fillRect(px - s, py + s * 2, s * 2, s);
}

function drawPixelNote(ctx: CanvasRenderingContext2D, x: number, y: number, color: string) {
  const px = Math.round(x);
  const py = Math.round(y);
  ctx.fillStyle = color;
  ctx.fillRect(px, py - 8, 2, 10);
  ctx.fillRect(px + 2, py - 8, 5, 2);
  ctx.fillRect(px - 3, py, 5, 4);
}

/**
 * Renders any of the 1,025 Pokémon in a cohesive, grounded 16-bit pixel-art scale
 * blended naturally into the current room/biome with:
 * - Fitted Hats (`sombrero`) & Glasses (`ALLOWED_EYEWEAR_IDS`) ONLY (zero body clothes)
 * - Soft multi-layered contact shadow & subtle scene-matched lighting tint
 * - 7+ distinct affection & expressive animations (nuzzle, twirl, proud, head_tilt, snuggle, giggle, bounce)
 * - Autonomous walking, dust puffs, and Drag-to-Feed anticipation feedback
 */
export const PixelPokemonSprite: React.FC<PixelPokemonSpriteProps> = ({
  dex,
  isShiny = false,
  room = 'jardin',
  gardenBiome = 'pradera',
  isSleeping,
  isDirty,
  isExcited,
  isGrumpy = false,
  isSick = false,
  isGrabbed = false,
  isFeedTarget = false,
  lookTargetX = null,
  soapLevel,
  equippedClothing,
  ownedAnimations,
  activeTrick = null,
  trickTick = 0,
  reaction = null,
  reactionTick = 0,
  sizePx = 196,
  enableWander = true,
  className = '',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const propsRef = useRef({
    dex,
    isShiny,
    room,
    gardenBiome,
    isSleeping,
    isDirty,
    isExcited,
    isGrumpy,
    isSick,
    isGrabbed,
    isFeedTarget,
    lookTargetX,
    soapLevel,
    equippedClothing,
    ownedAnimations,
    activeTrick,
    reaction,
    enableWander,
  });
  propsRef.current = {
    dex,
    isShiny,
    room,
    gardenBiome,
    isSleeping,
    isDirty,
    isExcited,
    isGrumpy,
    isSick,
    isGrabbed,
    isFeedTarget,
    lookTargetX,
    soapLevel,
    equippedClothing,
    ownedAnimations,
    activeTrick,
    reaction,
    enableWander,
  };

  const trickStartRef = useRef<number>(0);
  useEffect(() => {
    if (trickTick > 0 && activeTrick) {
      trickStartRef.current = performance.now();
    }
  }, [trickTick, activeTrick]);

  const reactionStartRef = useRef<number>(-99999);
  useEffect(() => {
    if (reactionTick > 0 && reaction) {
      reactionStartRef.current = performance.now();
    }
  }, [reactionTick, reaction]);

  useEffect(() => {
    let alive = true;
    void loadPokemonSprites(dex, Boolean(isShiny)).then(() => {
      if (alive) clearSilhouetteCache(dex);
    });
    return () => {
      alive = false;
    };
  }, [dex, isShiny]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    const startMs = performance.now();
    let nextAutoTrickAt = 7.5 + Math.random() * 5;
    let autoTrickId: PetAnimationId | null = null;
    let autoTrickStartSec = -10;

    const draw = (now: number) => {
      const {
        dex: d,
        isShiny: shiny,
        room: curRoom,
        gardenBiome: curBiome,
        isSleeping: sleeping,
        isDirty: dirty,
        isExcited: excited,
        isGrumpy: grumpy,
        isSick: sick,
        isGrabbed: grabbed,
        isFeedTarget: feedTarget,
        lookTargetX: lookX,
        soapLevel: soap,
        equippedClothing: clothes,
        ownedAnimations: ownedAnims,
        activeTrick: trick,
        reaction: curReaction,
        enableWander: wander,
      } = propsRef.current;

      const t = (now - startMs) / 1000;
      const manualTrickElapsed = trick ? (now - trickStartRef.current) / 1000 : 99;
      const manualTrickRunning = Boolean(trick && manualTrickElapsed < 1.9);

      const reactionElapsed = curReaction ? (now - reactionStartRef.current) / 1000 : 99;
      const reactionRunning = Boolean(curReaction && reactionElapsed >= 0 && reactionElapsed < 1.65);

      if (
        wander &&
        !sleeping &&
        !grumpy &&
        !sick &&
        !grabbed &&
        !manualTrickRunning &&
        !reactionRunning &&
        !feedTarget &&
        t >= nextAutoTrickAt
      ) {
        const pool: PetAnimationId[] =
          ownedAnims && ownedAnims.length > 0 ? ownedAnims : ['salto_alegre', 'paseo_feliz'];
        autoTrickId = pool[Math.floor(Math.random() * pool.length)];
        autoTrickStartSec = t;
        nextAutoTrickAt = t + 8.5 + Math.random() * 6.5;
      }

      const autoTrickElapsed = t - autoTrickStartSec;
      const autoTrickRunning = Boolean(
        wander &&
          !sleeping &&
          !grumpy &&
          !sick &&
          !grabbed &&
          !manualTrickRunning &&
          !reactionRunning &&
          !feedTarget &&
          autoTrickId &&
          autoTrickElapsed < 1.85
      );

      const runningTrick = manualTrickRunning ? trick : autoTrickRunning ? autoTrickId : null;
      const trickElapsed = manualTrickRunning ? manualTrickElapsed : autoTrickElapsed;

      const W = canvas.width;
      const H = canvas.height;
      ctx.clearRect(0, 0, W, H);
      ctx.imageSmoothingEnabled = false;

      let offsetX = 0;
      let jumpY = 0;
      let dirX = 0;
      let dirZ = 1;
      let animState: FighterState = 'IDLE';
      let animSpeed = 0.92;
      let rotation = 0;
      let scaleX = 1;
      let scaleY = 1;
      let isWalkingDust = false;

      if (grabbed) {
        // Playful wiggly dangle while held in the air!
        animState = 'MOVE';
        animSpeed = 1.75;
        rotation = Math.sin(t * 15) * 0.14;
        scaleX = 0.94 + Math.sin(t * 15) * 0.04;
        scaleY = 1.07 - Math.sin(t * 15) * 0.04;
        jumpY = -4;
      } else if (feedTarget && !sleeping) {
        // Excited anticipation when player drags food near the Pokémon!
        animState = 'MOVE';
        animSpeed = 1.6;
        jumpY = -Math.abs(Math.sin(t * 11)) * 11;
        scaleX = 1.04 + Math.sin(t * 11) * 0.04;
        scaleY = 1.04 - Math.sin(t * 11) * 0.04;
      } else if (sleeping) {
        animState = 'IDLE';
        animSpeed = 0.24;
        jumpY = 4;
        if (reactionRunning && (curReaction === 'snuggle' || curReaction === 'nuzzle')) {
          const p = reactionElapsed / 1.65;
          rotation = Math.sin(p * Math.PI * 4) * 0.05;
          scaleX = 1 + Math.sin(p * Math.PI * 4) * 0.04;
        }
      } else if (reactionRunning && curReaction) {
        const p = Math.min(1, reactionElapsed / 1.65);
        if (curReaction === 'nuzzle') {
          animState = 'IDLE';
          offsetX = Math.sin(p * Math.PI * 4) * 10;
          rotation = Math.sin(p * Math.PI * 4) * 0.11;
          scaleX = 1 + Math.sin(p * Math.PI * 2) * 0.06;
          scaleY = 1 - Math.sin(p * Math.PI * 2) * 0.04;
        } else if (curReaction === 'twirl') {
          animState = 'MOVE';
          animSpeed = 1.6;
          const angle = p * Math.PI * 4;
          dirX = Math.sin(angle);
          dirZ = Math.cos(angle);
          jumpY = -Math.sin(p * Math.PI) * 24;
        } else if (curReaction === 'proud') {
          animState = 'STARTUP';
          animSpeed = 1.2;
          jumpY = -Math.sin(p * Math.PI) * 10;
          scaleX = 1.08;
          scaleY = 1.1;
        } else if (curReaction === 'head_tilt') {
          animState = 'IDLE';
          rotation = Math.sin(p * Math.PI * 3) * 0.14;
          jumpY = -Math.abs(Math.sin(p * Math.PI * 2)) * 4;
        } else if (curReaction === 'snuggle') {
          animState = 'IDLE';
          scaleX = 1.06 + Math.sin(p * Math.PI * 5) * 0.05;
          scaleY = 0.94 - Math.sin(p * Math.PI * 5) * 0.04;
          offsetX = Math.sin(p * Math.PI * 3) * 5;
        } else if (curReaction === 'giggle') {
          animState = 'MOVE';
          animSpeed = 1.5;
          jumpY = -Math.abs(Math.sin(p * Math.PI * 7)) * 10;
          rotation = Math.sin(p * Math.PI * 10) * 0.07;
        } else if (curReaction === 'bounce' || curReaction === 'hearts') {
          animState = 'MOVE';
          animSpeed = 1.4;
          jumpY = -Math.abs(Math.sin(p * Math.PI * 3)) * 22;
          scaleY = 1 + Math.sin(p * Math.PI * 6) * 0.06;
        } else if (curReaction === 'sparkle') {
          animState = 'STARTUP';
          animSpeed = 1.4;
          jumpY = -Math.sin(p * Math.PI) * 16;
          scaleX = 1 + Math.sin(p * Math.PI) * 0.07;
          scaleY = 1 + Math.sin(p * Math.PI) * 0.07;
        } else if (curReaction === 'eat') {
          // Rhythmic munching squash & stretch followed by a delighted hop!
          animState = 'MOVE';
          animSpeed = 1.5;
          if (p < 0.7) {
            const chew = Math.sin(p * Math.PI * 10);
            scaleX = 1.07 + chew * 0.09;
            scaleY = 0.93 - chew * 0.08;
            jumpY = -Math.abs(chew) * 4;
          } else {
            const hp = (p - 0.7) / 0.3;
            jumpY = -Math.sin(hp * Math.PI) * 18;
            scaleX = 0.96 + Math.sin(hp * Math.PI) * 0.08;
            scaleY = 1.08 - Math.sin(hp * Math.PI) * 0.04;
          }
        } else if (curReaction === 'drink') {
          // Refreshing gulp rhythm + happy wiggle
          animState = 'IDLE';
          const gulp = Math.sin(p * Math.PI * 6);
          scaleX = 0.97 + gulp * 0.07;
          scaleY = 1.03 - gulp * 0.06;
          rotation = Math.sin(p * Math.PI * 4) * 0.06;
          jumpY = -Math.abs(Math.sin(p * Math.PI * 3)) * 8;
        } else if (curReaction === 'heal') {
          // Revitalizing float + sparkle stretch
          animState = 'STARTUP';
          animSpeed = 1.3;
          jumpY = -Math.sin(p * Math.PI) * 20;
          scaleX = 1 + Math.sin(p * Math.PI) * 0.09;
          scaleY = 1 + Math.sin(p * Math.PI) * 0.09;
        } else if (curReaction === 'sick') {
          animState = 'STUNNED';
          offsetX = Math.sin(p * Math.PI * 16) * 3.5;
          scaleY = 0.94;
          scaleX = 1.05;
        } else if (curReaction === 'grumpy') {
          animState = 'STUNNED';
          offsetX = Math.sin(p * Math.PI * 10) * 5;
          jumpY = -Math.abs(Math.sin(p * Math.PI * 4)) * 9;
        } else if (curReaction === 'sleepy') {
          animState = 'IDLE';
          animSpeed = 0.4;
          rotation = Math.sin(p * Math.PI * 2) * 0.08;
          scaleY = 0.95;
        } else {
          animState = 'MOVE';
          rotation = Math.sin(p * Math.PI * 6) * 0.08;
        }
      } else if (runningTrick) {
        const p = Math.min(1, trickElapsed / 1.85);
        if (runningTrick === 'salto_alegre') {
          animState = 'MOVE';
          jumpY = -Math.abs(Math.sin(p * Math.PI * 3)) * 26;
          scaleY = 1 + Math.sin(p * Math.PI * 6) * 0.05;
        } else if (runningTrick === 'paseo_feliz') {
          animState = 'MOVE';
          const wave = Math.sin(p * Math.PI * 2);
          offsetX = wave * 28;
          dirX = Math.cos(p * Math.PI * 2) >= 0 ? 1 : -1;
          dirZ = 0.35;
          jumpY = -Math.abs(Math.sin(p * Math.PI * 8)) * 4;
          isWalkingDust = true;
        } else if (runningTrick === 'giro_estrella') {
          animState = 'MOVE';
          const angle = p * Math.PI * 4;
          dirX = Math.sin(angle);
          dirZ = Math.cos(angle);
          jumpY = -Math.sin(p * Math.PI) * 20;
        } else if (runningTrick === 'baile_ritmo') {
          animState = 'MOVE';
          offsetX = Math.sin(p * Math.PI * 6) * 14;
          rotation = Math.sin(p * Math.PI * 6) * 0.11;
          jumpY = -Math.abs(Math.sin(p * Math.PI * 6)) * 11;
        } else if (runningTrick === 'chispa_poder') {
          animState = 'STARTUP';
          animSpeed = 1.5;
          jumpY = -Math.sin(p * Math.PI) * 13;
          scaleX = 1 + Math.sin(p * Math.PI) * 0.07;
          scaleY = 1 + Math.sin(p * Math.PI) * 0.07;
        } else if (runningTrick === 'voltereta') {
          animState = 'MOVE';
          jumpY = -Math.sin(p * Math.PI) * 32;
          rotation = p * Math.PI * 2;
        } else if (runningTrick === 'carrera_turbo') {
          animState = 'MOVE';
          animSpeed = 2.2;
          const dash = Math.sin(p * Math.PI * 4);
          offsetX = dash * 32;
          dirX = Math.cos(p * Math.PI * 4) >= 0 ? 1 : -1;
          dirZ = 0.2;
          jumpY = -Math.abs(Math.sin(p * Math.PI * 10)) * 7;
          isWalkingDust = true;
        } else {
          animState = 'STARTUP';
          animSpeed = 1.35;
          jumpY = -Math.sin(p * Math.PI * 2) * 10 - 4;
        }
      } else if (excited) {
        animState = 'MOVE';
        animSpeed = 1.4;
        jumpY = -Math.abs(Math.sin(t * 9.5)) * 11;
      } else if (sick) {
        // Shivering and droopy posture when ill
        animState = 'STUNNED';
        animSpeed = 0.55;
        offsetX = Math.sin(t * 22) * 2.2;
        scaleX = 1.04;
        scaleY = 0.93 + Math.sin(t * 2.5) * 0.02;
        rotation = Math.sin(t * 2.2) * 0.04;
      } else if (grumpy) {
        const stompCycle = t % 3.4;
        if (stompCycle < 0.7) {
          animState = 'STUNNED';
          jumpY = -Math.abs(Math.sin(stompCycle * 12)) * 6;
          offsetX = Math.sin(stompCycle * 26) * 3;
        } else {
          animState = 'IDLE';
          dirX = Math.sin(t * 0.6) > 0 ? 0.35 : -0.35;
        }
      } else if (wander) {
        // Richer, livelier autonomous roaming with gentle squash & stretch hops across the room
        const cycle = t % 16;
        if (cycle < 3.0) {
          animState = 'IDLE';
          const breath = Math.sin(t * 2.6);
          scaleX = 1 + breath * 0.025;
          scaleY = 1 - breath * 0.025;
          const look = Math.sin(t * 0.95);
          dirX = Math.abs(look) > 0.55 ? (look > 0 ? 0.45 : -0.45) : 0;
        } else if (cycle < 6.0) {
          const p = (cycle - 3.0) / 3.0;
          animState = 'MOVE';
          animSpeed = 1.15;
          offsetX = Math.sin(p * Math.PI * 0.5) * 36;
          dirX = 0.85;
          dirZ = 0.45;
          const hop = Math.abs(Math.sin(p * Math.PI * 4));
          jumpY = -hop * 5;
          scaleX = 1.04 - hop * 0.07;
          scaleY = 0.96 + hop * 0.08;
          isWalkingDust = true;
        } else if (cycle < 7.4) {
          const p = (cycle - 6.0) / 1.4;
          animState = 'MOVE';
          offsetX = 36;
          dirX = 0;
          const hop = Math.abs(Math.sin(p * Math.PI * 2));
          jumpY = -hop * 15;
          scaleX = 1.07 - hop * 0.12;
          scaleY = 0.93 + hop * 0.14;
        } else if (cycle < 11.4) {
          const p = (cycle - 7.4) / 4.0;
          animState = 'MOVE';
          animSpeed = 1.15;
          offsetX = 36 - p * 72; // Glide smoothly from +36 to -36
          dirX = -0.85;
          dirZ = 0.45;
          const hop = Math.abs(Math.sin(p * Math.PI * 5));
          jumpY = -hop * 5;
          scaleX = 1.04 - hop * 0.07;
          scaleY = 0.96 + hop * 0.08;
          isWalkingDust = true;
        } else if (cycle < 14.0) {
          const p = (cycle - 11.4) / 2.6;
          animState = 'MOVE';
          animSpeed = 1.1;
          offsetX = -36 * (1 - p);
          dirX = 0.85;
          dirZ = 0.45;
          const hop = Math.abs(Math.sin(p * Math.PI * 3));
          jumpY = -hop * 4;
          scaleX = 1.03 - hop * 0.05;
          scaleY = 0.97 + hop * 0.06;
          isWalkingDust = true;
        } else {
          const p = (cycle - 14.0) / 2.0;
          animState = 'IDLE';
          rotation = Math.sin(p * Math.PI * 2) * 0.04;
          scaleX = 1 + Math.sin(p * Math.PI * 2) * 0.03;
          scaleY = 1 - Math.sin(p * Math.PI * 2) * 0.03;
        }

        // Gently turn toward where the player recently tapped/interacted on the stage
        if (lookX !== null && Math.abs(lookX) > 0.12 && !isWalkingDust) {
          dirX = clampVal(lookX * 0.95, -0.9, 0.9);
          dirZ = 0.55;
        }
      }

      const cx = W * 0.5 + offsetX;
      const footY = H * 0.85;

      // Grounded multi-layered pixel-soft contact shadow matched to room/biome (hidden when lifted)
      if (!grabbed) {
        const airFactor = Math.max(0.5, 1 + jumpY / 95);
        const [innerShadow, outerShadow] = getShadowColor(curRoom, curBiome, sleeping);
        ctx.fillStyle = outerShadow;
        ctx.beginPath();
        ctx.ellipse(cx, footY + 3, 44 * airFactor, 11 * airFactor, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = innerShadow;
        ctx.beginPath();
        ctx.ellipse(cx, footY + 2, 30 * airFactor, 7 * airFactor, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Subtle walking dust puffs integrated with floor
      if (isWalkingDust) {
        const dustDir = dirX >= 0 ? -1 : 1;
        for (let i = 0; i < 2; i++) {
          const phase = (t * 4 + i * 0.5) % 1;
          const dx = cx + dustDir * (16 + phase * 18);
          const dy = footY - phase * 6;
          ctx.fillStyle = `rgba(255, 248, 232, ${(1 - phase) * 0.55})`;
          ctx.fillRect(Math.round(dx), Math.round(dy), 4, 4);
        }
      }

      // Warm golden anticipation halo when dragging food onto Pokémon
      if (feedTarget && !sleeping) {
        ctx.strokeStyle = 'rgba(244, 196, 84, 0.85)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(cx, footY + 2, 48 + Math.sin(t * 9) * 4, 13, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Special pixel sparkle aura for high-level tricks or proud/snuggle reactions
      if (
        (runningTrick &&
          (runningTrick === 'chispa_poder' ||
            runningTrick === 'aura_campeon' ||
            runningTrick === 'fuegos_artificio' ||
            runningTrick === 'leyenda_100')) ||
        (reactionRunning && (curReaction === 'sparkle' || curReaction === 'proud'))
      ) {
        const ringColor =
          runningTrick === 'leyenda_100'
            ? '#fde047'
            : runningTrick === 'fuegos_artificio'
            ? '#f472b6'
            : '#facc15';
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2 + t * 4.2;
          const rad = 52 + Math.sin(t * 7 + i) * 8;
          const px = Math.round(cx + Math.cos(a) * rad);
          const py = Math.round(footY - 52 + jumpY + Math.sin(a) * (rad * 0.65));
          ctx.fillStyle = i % 2 === 0 ? ringColor : '#ffffff';
          ctx.fillRect(px - 2, py - 2, 5, 5);
        }
      }

      // Smaller, grounded Pokémon scale that blends naturally with furniture & scenery
      const targetBodyPx = 96;
      const fitScale = getFitPokemonScale(d, targetBodyPx);
      const bounds = getPokemonSilhouetteBounds(d, fitScale);

      ctx.save();
      ctx.translate(cx, footY + jumpY);
      if (rotation !== 0) ctx.rotate(rotation);
      if (scaleX !== 1 || scaleY !== 1) ctx.scale(scaleX, scaleY);

      ctx.filter = getAmbientFilter(curRoom, curBiome, sleeping, dirty, sick, soap);
      renderPokemonSprite(ctx, d, Boolean(shiny), 0, 0, fitScale, dirX, dirZ, t * animSpeed, animState, 0);
      ctx.filter = 'none';

      // Rosy pixel blush during nuzzle/snuggle affection!
      if (reactionRunning && (curReaction === 'nuzzle' || curReaction === 'snuggle')) {
        const blushY = Math.round(bounds.coreMinY + bounds.coreHeight * 0.42);
        const blushSpread = Math.round(bounds.headWidth * 0.28);
        ctx.fillStyle = 'rgba(244, 114, 182, 0.58)';
        ctx.fillRect(Math.round(bounds.headCenterX - blushSpread - 5), blushY, 8, 4);
        ctx.fillRect(Math.round(bounds.headCenterX + blushSpread - 3), blushY, 8, 4);
      }

      // ONLY well-fitted Glasses & Hats — ZERO body garments!
      if (clothes) {
        if (clothes.accesorio && ALLOWED_EYEWEAR_IDS.has(clothes.accesorio)) {
          const spr = getClothingSprite(clothes.accesorio);
          const sz = clampVal(bounds.headWidth * 0.64, 22, 38);
          ctx.drawImage(
            spr,
            Math.round(bounds.headCenterX - sz / 2),
            Math.round(bounds.coreMinY + bounds.coreHeight * 0.17),
            Math.round(sz),
            Math.round(sz * 0.84)
          );
        }

        if (clothes.sombrero) {
          const spr = getClothingSprite(clothes.sombrero);
          const sz = clampVal(bounds.headWidth * 0.72, 26, 46);
          ctx.drawImage(
            spr,
            Math.round(bounds.headCenterX - sz / 2),
            Math.round(bounds.headTopY - sz * 0.72),
            Math.round(sz),
            Math.round(sz)
          );
        }
      }

      ctx.restore();

      // Subtle permanent Shiny 4-point pixel star sparkles!
      if (shiny && !sleeping) {
        const starSpots = [
          [-38, -82, 0.0],
          [38, -74, 1.3],
          [-44, -36, 2.5],
          [42, -32, 3.6],
        ];
        for (const [sxOff, syOff, phase] of starSpots) {
          const pulse = Math.sin(t * 3.4 + phase);
          if (pulse > 0.15) {
            const sx = Math.round(cx + sxOff);
            const sy = Math.round(footY + jumpY + syOff - pulse * 5);
            const col = pulse > 0.7 ? '#ffffff' : '#fde047';
            ctx.fillStyle = col;
            ctx.fillRect(sx - 1, sy - 3, 2, 7);
            ctx.fillRect(sx - 3, sy - 1, 7, 2);
          }
        }
      }

      // Canvas-native crisp pixel overlays (hearts, notes, crumbs, water droplets, healing crosses, sick thermometer)
      if (reactionRunning && curReaction) {
        const p = Math.min(1, reactionElapsed / 1.65);
        const fade = p < 0.75 ? 1 : (1 - p) / 0.25;
        ctx.save();
        ctx.globalAlpha = clampVal(fade, 0, 1);
        if (curReaction === 'nuzzle' || curReaction === 'hearts' || curReaction === 'snuggle') {
          drawPixelHeart(ctx, cx - 34, footY - 82 - p * 26, 2, '#f43f5e');
          drawPixelHeart(ctx, cx + 32, footY - 72 - p * 32, 2, '#fb7185');
          drawPixelHeart(ctx, cx + 4, footY - 102 - p * 20, 2, '#fda4af');
        } else if (curReaction === 'twirl' || curReaction === 'giggle') {
          drawPixelNote(ctx, cx - 38, footY - 78 - p * 24, '#f59e0b');
          drawPixelNote(ctx, cx + 36, footY - 86 - p * 20, '#38bdf8');
        } else if (curReaction === 'eat') {
          // Flying golden berry crumbs!
          const crumbColors = ['#f59e0b', '#fbbf24', '#ef4444', '#fde047'];
          for (let i = 0; i < 6; i++) {
            const ang = (i / 6) * Math.PI * 2 + 0.3;
            const dist = 16 + p * 36;
            const px = Math.round(cx + Math.cos(ang) * dist);
            const py = Math.round(footY - 52 + Math.sin(ang) * dist * 0.65 + p * p * 18);
            ctx.fillStyle = crumbColors[i % crumbColors.length];
            ctx.fillRect(px, py, 4, 4);
          }
        } else if (curReaction === 'drink') {
          // Sparkling cyan water droplets!
          for (let i = 0; i < 6; i++) {
            const dx = (i - 2.5) * 14;
            const dy = -48 - p * 34 + Math.sin(i * 1.9) * 8;
            ctx.fillStyle = i % 2 === 0 ? '#38bdf8' : '#bae6fd';
            ctx.fillRect(Math.round(cx + dx), Math.round(footY + dy), 4, 5);
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(Math.round(cx + dx + 1), Math.round(footY + dy + 1), 1, 2);
          }
        } else if (curReaction === 'heal') {
          // Rising bright green & gold pixel healing plus signs!
          for (let i = 0; i < 5; i++) {
            const hx = Math.round(cx + (i - 2) * 20 + Math.sin(p * 6 + i) * 4);
            const hy = Math.round(footY - 40 - p * 54 - (i % 2) * 14);
            ctx.fillStyle = i % 2 === 0 ? '#22c55e' : '#facc15';
            ctx.fillRect(hx - 1, hy - 4, 3, 9);
            ctx.fillRect(hx - 4, hy - 1, 9, 3);
          }
        }
        ctx.restore();
      }

      // Crisp pixel-art anger mark (💢) when grumpy or hit hard!
      if ((grumpy || (reactionRunning && curReaction === 'grumpy')) && !sleeping && !grabbed) {
        const ax = Math.round(cx + 34);
        const ay = Math.round(footY + jumpY - 94 + Math.sin(t * 9) * 2);
        ctx.fillStyle = '#fecaca';
        ctx.fillRect(ax - 7, ay - 7, 14, 14);
        ctx.fillStyle = '#dc2626';
        // Pixel 💢 4-corner brackets
        ctx.fillRect(ax - 5, ay - 5, 4, 2);
        ctx.fillRect(ax - 5, ay - 3, 2, 2);
        ctx.fillRect(ax + 1, ay - 5, 4, 2);
        ctx.fillRect(ax + 3, ay - 3, 2, 2);
        ctx.fillRect(ax - 5, ay + 1, 2, 2);
        ctx.fillRect(ax - 5, ay + 3, 4, 2);
        ctx.fillRect(ax + 3, ay + 1, 2, 2);
        ctx.fillRect(ax + 1, ay + 3, 4, 2);
      }

      // Playful surprised sweat sparks when held in the air!
      if (grabbed) {
        const bob = Math.sin(t * 14) * 3;
        ctx.fillStyle = '#7dd3fc';
        ctx.fillRect(Math.round(cx - 42), Math.round(footY - 78 + bob), 4, 6);
        ctx.fillRect(Math.round(cx + 38), Math.round(footY - 74 - bob), 4, 6);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(Math.round(cx - 41), Math.round(footY - 77 + bob), 2, 2);
        ctx.fillRect(Math.round(cx + 39), Math.round(footY - 73 - bob), 2, 2);
      }

      // Crisp pixel-art sick thermometer & shivering sweat drop when ill!
      if (sick && !sleeping) {
        const tx = Math.round(cx + 34);
        const ty = Math.round(footY - 90 + Math.sin(t * 4) * 3);
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(tx - 1, ty - 1, 8, 20);
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(tx, ty, 6, 18);
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(tx + 2, ty + 4, 2, 11);
        ctx.fillRect(tx + 1, ty + 13, 4, 4);
        // Blue dizzy sweat drop on opposite side
        const sx = Math.round(cx - 38);
        const sy = Math.round(footY - 78 + ((t * 14) % 12));
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(sx + 1, sy, 2, 2);
        ctx.fillRect(sx, sy + 2, 4, 4);
        ctx.fillStyle = '#e0f2fe';
        ctx.fillRect(sx + 1, sy + 3, 1, 2);
      }

      // Subtle pixel dirt smudges adapted to solid core bounds
      if (dirty && soap < 35) {
        const specks = [
          [cx + bounds.coreCenterX - bounds.coreWidth * 0.22, footY + bounds.coreMinY + bounds.coreHeight * 0.48, 6, 3],
          [cx + bounds.coreCenterX + bounds.coreWidth * 0.18, footY + bounds.coreMinY + bounds.coreHeight * 0.34, 5, 3],
          [cx + bounds.coreCenterX + bounds.coreWidth * 0.10, footY + bounds.coreMinY + bounds.coreHeight * 0.72, 7, 3],
        ];
        for (const [sx, sy, sw, sh] of specks) {
          ctx.fillStyle = 'rgba(105, 65, 32, 0.46)';
          ctx.fillRect(Math.round(sx), Math.round(sy), sw, sh);
          ctx.fillStyle = 'rgba(72, 42, 18, 0.48)';
          ctx.fillRect(Math.round(sx) + 1, Math.round(sy) + 1, sw - 2, sh - 1);
        }
      }

      // Crisp pixel-art soap foam bubbles in bathroom around the silhouette
      if (soap > 0) {
        const count = Math.min(9, Math.ceil(soap / 11));
        const spots = [
          [-0.44, 0.22, 14],
          [0.42, 0.18, 16],
          [0.0, 0.02, 13],
          [-0.46, 0.56, 14],
          [0.44, 0.52, 15],
          [-0.14, 0.78, 16],
          [0.20, 0.76, 13],
          [-0.28, 0.74, 12],
          [0.12, 0.10, 13],
        ];
        for (let i = 0; i < count; i++) {
          const [rx, ry, r] = spots[i];
          const bx = Math.round(
            cx + bounds.coreCenterX + rx * bounds.coreWidth + Math.sin(t * 2.5 + i) * 3
          );
          const by = Math.round(
            footY + jumpY + bounds.coreMinY + ry * bounds.coreHeight + Math.cos(t * 2.2 + i * 1.3) * 3
          );
          const s = Math.round(r);
          ctx.fillStyle = '#7dd3fc';
          ctx.fillRect(bx - s / 2 + 2, by - s / 2, s - 4, s);
          ctx.fillRect(bx - s / 2, by - s / 2 + 2, s, s - 4);
          ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
          ctx.fillRect(bx - s / 2 + 2, by - s / 2 + 2, s - 4, s - 4);
          ctx.fillStyle = '#bae6fd';
          ctx.fillRect(bx - s / 2 + 3, by - s / 2 + 3, 3, 3);
        }
      }

      raf = requestAnimationFrame(draw);
    };

    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <canvas
      ref={canvasRef}
      width={280}
      height={280}
      style={{ width: sizePx, height: sizePx }}
      className={`pixelated block select-none ${className}`}
    />
  );
};
