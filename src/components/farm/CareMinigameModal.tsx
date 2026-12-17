import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Droplets,
  Heart,
  Music,
  Sparkles,
  Star,
  Wind,
  X,
} from 'lucide-react';
import { sanctuaryAudio } from '../../sanctuary/sanctuaryAudio';
import { isVirtualLandscapeActive } from '../../game/fullscreen';
import type { FarmPokemon } from '../../farm/types';
import { PokemonThumb } from './PokemonThumb';

export type MinigameMode = 'groom' | 'clean' | 'play';
type GroomVariant = 'abrazos' | 'siesta' | 'mimo';
type CleanVariant = 'burbujas' | 'chorro' | 'secado';
type PlayVariant = 'berries' | 'ball' | 'memory';
type AnyVariant = GroomVariant | CleanVariant | PlayVariant;

interface CareMinigameModalProps {
  pet: FarmPokemon;
  mode: MinigameMode;
  onComplete: (quality: number) => void;
  onClose: () => void;
}

// Track last played variant per mode so every session feels fresh & never repeats twice in a row
const lastVariantByMode: Partial<Record<MinigameMode, AnyVariant>> = {};

const MODE_VARIANTS: Record<MinigameMode, AnyVariant[]> = {
  groom: ['abrazos', 'siesta', 'mimo'],
  clean: ['burbujas', 'chorro', 'secado'],
  play: ['berries', 'ball', 'memory'],
};

function pickRandomVariant(mode: MinigameMode): AnyVariant {
  const pool = MODE_VARIANTS[mode];
  const prev = lastVariantByMode[mode];
  const filtered = prev ? pool.filter((v) => v !== prev) : pool;
  const chosen = filtered[Math.floor(Math.random() * filtered.length)] || pool[0];
  lastVariantByMode[mode] = chosen;
  return chosen;
}

const VARIANT_META: Record<
  AnyVariant,
  { title: string; subtitle: string; badge: string; accent: string }
> = {
  abrazos: {
    title: 'Lluvia de Corazones',
    subtitle: 'Atrapa los corazones brillantes antes de que se desvanezcan',
    badge: 'Mimos al Azar',
    accent: 'from-rose-500 via-pink-500 to-fuchsia-500',
  },
  siesta: {
    title: 'Melodía de Siesta',
    subtitle: 'Toca justo cuando la estrella cruce el arco dorado musical',
    badge: 'Ritmo Suave',
    accent: 'from-indigo-500 via-violet-500 to-pink-500',
  },
  mimo: {
    title: 'Cepillado Relajante',
    subtitle: 'Desliza suavemente el cepillo sobre tu Pokémon para llenar su aura',
    badge: 'Caricias',
    accent: 'from-pink-500 via-rose-400 to-amber-400',
  },
  burbujas: {
    title: 'Baño de Espuma',
    subtitle: 'Frota las manchas de barro hasta dejar a tu Pokémon reluciente',
    badge: 'Higiene Spa',
    accent: 'from-sky-500 via-cyan-400 to-teal-400',
  },
  chorro: {
    title: 'Ducha de Burbujas',
    subtitle: 'Explota las burbujas iridiscentes que suben del baño termal',
    badge: 'Espuma Viva',
    accent: 'from-cyan-500 via-sky-500 to-blue-500',
  },
  secado: {
    title: 'Brisa de Toalla',
    subtitle: 'Seca las gotitas de agua tocándolas con ráfagas cálidas',
    badge: 'Secado Express',
    accent: 'from-teal-500 via-emerald-400 to-amber-400',
  },
  berries: {
    title: 'Lluvia de Bayas',
    subtitle: 'Mueve a tu Pokémon para atrapar bayas dulces y esquivar piñas',
    badge: 'Reflejos',
    accent: 'from-amber-500 via-orange-500 to-emerald-500',
  },
  ball: {
    title: 'Pelota Saltarina',
    subtitle: '¡Toca la pelota antes de que caiga al césped y encadena combos!',
    badge: 'Volea Park',
    accent: 'from-emerald-500 via-lime-500 to-amber-400',
  },
  memory: {
    title: 'Eco Elemental',
    subtitle: 'Observa la secuencia de cristales y repítela sin equivocarte',
    badge: 'Memoria',
    accent: 'from-violet-500 via-sky-500 to-amber-400',
  },
};

// --- 60FPS CANVAS PARTICLE ENGINE ---

type ParticleShape = 'heart' | 'bubble' | 'droplet' | 'star' | 'note' | 'confetti' | 'sparkle' | 'petal';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
  shape: ParticleShape;
  rot: number;
  vrot: number;
  gravity: number;
}

function drawHeart(ctx: CanvasRenderingContext2D, r: number) {
  ctx.beginPath();
  ctx.moveTo(0, r * 0.35);
  ctx.bezierCurveTo(-r * 1.1, -r * 0.4, -r * 0.65, -r * 1.15, 0, -r * 0.45);
  ctx.bezierCurveTo(r * 0.65, -r * 1.15, r * 1.1, -r * 0.4, 0, r * 0.35);
  ctx.closePath();
  ctx.fill();
}

function drawStar4(ctx: CanvasRenderingContext2D, r: number) {
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const ang = (i * Math.PI) / 4;
    const rad = i % 2 === 0 ? r : r * 0.38;
    const px = Math.cos(ang) * rad;
    const py = Math.sin(ang) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
}

function drawParticle(ctx: CanvasRenderingContext2D, p: Particle) {
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, p.alpha));
  ctx.translate(p.x, p.y);
  ctx.rotate(p.rot);

  if (p.shape === 'heart') {
    ctx.fillStyle = p.color;
    drawHeart(ctx, p.size);
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.beginPath();
    ctx.arc(-p.size * 0.3, -p.size * 0.42, p.size * 0.16, 0, Math.PI * 2);
    ctx.fill();
  } else if (p.shape === 'bubble') {
    ctx.strokeStyle = p.color;
    ctx.lineWidth = 1.8;
    ctx.fillStyle = 'rgba(224,242,254,0.22)';
    ctx.beginPath();
    ctx.arc(0, 0, p.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath();
    ctx.arc(-p.size * 0.34, -p.size * 0.34, p.size * 0.24, 0, Math.PI * 2);
    ctx.fill();
  } else if (p.shape === 'droplet') {
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.moveTo(0, -p.size);
    ctx.quadraticCurveTo(p.size * 0.85, p.size * 0.2, 0, p.size);
    ctx.quadraticCurveTo(-p.size * 0.85, p.size * 0.2, 0, -p.size);
    ctx.closePath();
    ctx.fill();
  } else if (p.shape === 'star' || p.shape === 'sparkle') {
    ctx.fillStyle = p.color;
    drawStar4(ctx, p.size);
  } else if (p.shape === 'note') {
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.ellipse(-p.size * 0.2, p.size * 0.35, p.size * 0.42, p.size * 0.3, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(p.size * 0.12, -p.size * 0.85, Math.max(1.8, p.size * 0.18), p.size * 1.15);
    ctx.fillRect(p.size * 0.12, -p.size * 0.85, p.size * 0.55, Math.max(2, p.size * 0.24));
  } else if (p.shape === 'petal') {
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.ellipse(0, 0, p.size * 0.9, p.size * 0.45, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // confetti
    ctx.fillStyle = p.color;
    ctx.fillRect(-p.size * 0.65, -p.size * 0.32, p.size * 1.3, p.size * 0.64);
  }

  ctx.restore();
}

interface FloatingFx {
  id: number;
  x: number;
  y: number;
  text: string;
  color: string;
}

interface HugOrb {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  golden: boolean;
}

interface MudSpot {
  id: number;
  x: number;
  y: number;
  hp: number;
  scale: number;
}

interface SoapBubble {
  id: number;
  x: number;
  y: number;
  vy: number;
  sway: number;
  size: number;
  rainbow: boolean;
}

interface WetDrop {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
}

interface FallingBerry {
  id: number;
  x: number;
  y: number;
  vy: number;
  kind: 'strawberry' | 'oran' | 'golden' | 'pinecone';
}

const CRYSTAL_PADS = [
  { id: 0, label: 'Fuego', color: 'from-orange-400 to-rose-600', ring: 'border-amber-200', hex: '#fb923c', freq: 523 },
  { id: 1, label: 'Agua', color: 'from-sky-400 to-blue-600', ring: 'border-cyan-200', hex: '#38bdf8', freq: 659 },
  { id: 2, label: 'Planta', color: 'from-emerald-400 to-green-600', ring: 'border-lime-200', hex: '#4ade80', freq: 784 },
  { id: 3, label: 'Rayo', color: 'from-yellow-300 to-amber-500', ring: 'border-yellow-100', hex: '#fde047', freq: 988 },
];

export const CareMinigameModal: React.FC<CareMinigameModalProps> = ({
  pet,
  mode,
  onComplete,
  onClose,
}) => {
  const [variant] = useState<AnyVariant>(() => pickRandomVariant(mode));
  const [progress, setProgress] = useState(0); // 0..100
  const [combo, setCombo] = useState(0);
  const [bestCombo, setBestCombo] = useState(0);
  const [done, setDone] = useState(false);
  const [petPulse, setPetPulse] = useState(false);
  const [petMoodText, setPetMoodText] = useState<string | null>(null);
  const [floaters, setFloaters] = useState<FloatingFx[]>([]);

  // Refs for arena & 60fps canvas particle layer
  const arenaRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<Particle[]>([]);
  const nextIdRef = useRef(1);
  const doneRef = useRef(false);

  // Variant states
  const [hugOrbs, setHugOrbs] = useState<HugOrb[]>([]);
  const [rhythmPos, setRhythmPos] = useState(15);
  const rhythmPosRef = useRef(15);
  const rhythmDirRef = useRef(1);
  const [rhythmZone, setRhythmZone] = useState({ start: 36, width: 28 });
  const [brushPos, setBrushPos] = useState<{ x: number; y: number; active: boolean }>({
    x: 50,
    y: 50,
    active: false,
  });
  const lastBrushRef = useRef<{ x: number; y: number } | null>(null);

  const [mudSpots, setMudSpots] = useState<MudSpot[]>([]);
  const [soapBubbles, setSoapBubbles] = useState<SoapBubble[]>([]);
  const [wetDrops, setWetDrops] = useState<WetDrop[]>([]);

  const [catcherX, setCatcherX] = useState(50);
  const catcherXRef = useRef(50);
  const [berries, setBerries] = useState<FallingBerry[]>([]);

  const [ballPos, setBallPos] = useState({ x: 50, y: 34 });
  const ballStateRef = useRef({ x: 50, y: 34, vx: 22, vy: -14 });

  const [memSeq, setMemSeq] = useState<number[]>([]);
  const [memInputIdx, setMemInputIdx] = useState(0);
  const [memShowing, setMemShowing] = useState(false);
  const [memLit, setMemLit] = useState<number | null>(null);
  const [memRound, setMemRound] = useState(1);

  const meta = VARIANT_META[variant];

  const getArenaPoint = useCallback((clientX: number, clientY: number) => {
    const el = arenaRef.current;
    if (!el) return { px: 50, py: 50 };
    const rect = el.getBoundingClientRect();
    let nx: number;
    let ny: number;
    if (isVirtualLandscapeActive()) {
      nx = (clientY - rect.top) / Math.max(1, rect.height);
      ny = 1 - (clientX - rect.left) / Math.max(1, rect.width);
    } else {
      nx = (clientX - rect.left) / Math.max(1, rect.width);
      ny = (clientY - rect.top) / Math.max(1, rect.height);
    }
    return {
      px: Math.max(4, Math.min(96, nx * 100)),
      py: Math.max(6, Math.min(94, ny * 100)),
    };
  }, []);

  const emitBurst = useCallback(
    (
      pctX: number,
      pctY: number,
      shapes: ParticleShape[],
      colors: string[],
      count = 16,
      speed = 135
    ) => {
      const canvas = canvasRef.current;
      const w = canvas ? canvas.width : 500;
      const h = canvas ? canvas.height : 300;
      const cx = (pctX / 100) * w;
      const cy = (pctY / 100) * h;

      for (let i = 0; i < count; i++) {
        const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.5;
        const mag = speed * (0.45 + Math.random() * 0.85);
        const shape = shapes[i % shapes.length];
        particlesRef.current.push({
          x: cx + (Math.random() - 0.5) * 10,
          y: cy + (Math.random() - 0.5) * 10,
          vx: Math.cos(ang) * mag,
          vy: Math.sin(ang) * mag - (shape === 'bubble' || shape === 'note' ? 55 : 28),
          size: shape === 'bubble' ? 5 + Math.random() * 8 : 5 + Math.random() * 6,
          color: colors[i % colors.length],
          alpha: 1,
          life: 0,
          maxLife: 0.55 + Math.random() * 0.55,
          shape,
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 6,
          gravity: shape === 'bubble' || shape === 'note' || shape === 'heart' ? -35 : 220,
        });
      }
    },
    []
  );

  const spawnFloater = useCallback((x: number, y: number, text: string, color = '#fde047') => {
    const id = nextIdRef.current++;
    setFloaters((prev) => [...prev.slice(-10), { id, x, y, text, color }]);
    window.setTimeout(() => {
      setFloaters((prev) => prev.filter((f) => f.id !== id));
    }, 820);
  }, []);

  const triggerPetReaction = useCallback((msg?: string) => {
    setPetPulse(true);
    if (msg) setPetMoodText(msg);
    window.setTimeout(() => setPetPulse(false), 260);
  }, []);

  const addScore = useCallback(
    (delta: number, pctX: number, pctY: number, label: string, color = '#fde047', hitCombo = true) => {
      if (doneRef.current) return;
      if (hitCombo) {
        setCombo((c) => {
          const next = c + 1;
          setBestCombo((b) => Math.max(b, next));
          return next;
        });
      }
      spawnFloater(pctX, pctY, label, color);
      triggerPetReaction();

      setProgress((prev) => {
        const next = Math.min(100, prev + delta);
        if (next >= 100 && !doneRef.current) {
          doneRef.current = true;
          setDone(true);
          sanctuaryAudio.upgrade();
          emitBurst(
            50,
            45,
            ['confetti', 'star', 'heart', 'sparkle'],
            ['#fde047', '#f472b6', '#38bdf8', '#4ade80', '#fb923c', '#c084fc'],
            48,
            230
          );
          setPetMoodText('¡Le ha encantado!');
        }
        return next;
      });
    },
    [emitBurst, spawnFloater, triggerPetReaction]
  );

  // 60FPS Particle Canvas Animation Loop + Gentle Ambient Particles
  useEffect(() => {
    const canvas = canvasRef.current;
    const arena = arenaRef.current;
    if (!canvas || !arena) return;

    const resize = () => {
      canvas.width = Math.max(300, Math.round(arena.clientWidth));
      canvas.height = Math.max(220, Math.round(arena.clientHeight));
    };
    resize();

    let raf = 0;
    let last = performance.now();
    let ambientTimer = 0;

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        // Ambient floating particles specific to each care theme
        ambientTimer += dt;
        if (ambientTimer > 0.24 && particlesRef.current.length < 140) {
          ambientTimer = 0;
          if (mode === 'groom') {
            particlesRef.current.push({
              x: Math.random() * canvas.width,
              y: -8,
              vx: (Math.random() - 0.5) * 28,
              vy: 24 + Math.random() * 24,
              size: 4 + Math.random() * 4,
              color: Math.random() < 0.5 ? '#fbcfe8' : '#f9a8d4',
              alpha: 0.72,
              life: 0,
              maxLife: 3.4,
              shape: 'petal',
              rot: Math.random() * 6,
              vrot: (Math.random() - 0.5) * 2.5,
              gravity: 4,
            });
          } else if (mode === 'clean') {
            particlesRef.current.push({
              x: Math.random() * canvas.width,
              y: canvas.height + 8,
              vx: (Math.random() - 0.5) * 22,
              vy: -(32 + Math.random() * 34),
              size: 4 + Math.random() * 7,
              color: Math.random() < 0.5 ? '#bae6fd' : '#e0f2fe',
              alpha: 0.65,
              life: 0,
              maxLife: 3.0,
              shape: 'bubble',
              rot: 0,
              vrot: 0,
              gravity: -6,
            });
          } else {
            particlesRef.current.push({
              x: Math.random() * canvas.width,
              y: Math.random() * canvas.height,
              vx: (Math.random() - 0.5) * 18,
              vy: -14 - Math.random() * 14,
              size: 3 + Math.random() * 3.5,
              color: Math.random() < 0.5 ? '#fef08a' : '#86efac',
              alpha: 0.68,
              life: 0,
              maxLife: 2.2,
              shape: 'sparkle',
              rot: 0,
              vrot: 2.5,
              gravity: 0,
            });
          }
        }

        const alive: Particle[] = [];
        for (const p of particlesRef.current) {
          p.life += dt;
          if (p.life >= p.maxLife) continue;
          p.vy += p.gravity * dt;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.rot += p.vrot * dt;
          const t = p.life / p.maxLife;
          p.alpha = t < 0.15 ? t / 0.15 : Math.max(0, 1 - (t - 0.15) / 0.85);
          drawParticle(ctx, p);
          alive.push(p);
        }
        particlesRef.current = alive;
      }
      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    window.addEventListener('resize', resize);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, [mode]);

  // --- VARIANT INITIALIZERS & LOOPS ---

  // 1. GROOM: ABRAZOS (Floating glowing hearts)
  useEffect(() => {
    if (variant !== 'abrazos' || done) return;
    const makeOrb = (): HugOrb => ({
      id: nextIdRef.current++,
      x: 12 + Math.random() * 76,
      y: 16 + Math.random() * 66,
      vx: (Math.random() - 0.5) * 26,
      vy: (Math.random() - 0.5) * 20,
      golden: Math.random() < 0.28,
    });
    setHugOrbs([makeOrb(), makeOrb(), makeOrb(), makeOrb()]);

    const timer = window.setInterval(() => {
      setHugOrbs((prev) => {
        const moved = prev.map((o) => {
          let nx = o.x + o.vx * 0.05;
          let ny = o.y + o.vy * 0.05;
          let vx = o.vx;
          let vy = o.vy;
          if (nx < 10 || nx > 90) {
            vx = -vx;
            nx = Math.max(10, Math.min(90, nx));
          }
          if (ny < 14 || ny > 84) {
            vy = -vy;
            ny = Math.max(14, Math.min(84, ny));
          }
          return { ...o, x: nx, y: ny, vx, vy };
        });
        if (moved.length < 4 && Math.random() < 0.35) {
          moved.push(makeOrb());
        }
        return moved;
      });
    }, 50);
    return () => clearInterval(timer);
  }, [variant, done]);

  // 2. GROOM: SIESTA (Rhythm lullaby bar)
  useEffect(() => {
    if (variant !== 'siesta' || done) return;
    let raf = 0;
    let last = performance.now();
    const step = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      let next = rhythmPosRef.current + rhythmDirRef.current * 72 * dt;
      if (next >= 95) {
        next = 95;
        rhythmDirRef.current = -1;
      } else if (next <= 5) {
        next = 5;
        rhythmDirRef.current = 1;
      }
      rhythmPosRef.current = next;
      setRhythmPos(next);
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [variant, done]);

  // 3. CLEAN: BURBUJAS (Scrub mud spots around Pokémon)
  useEffect(() => {
    if (variant !== 'burbujas' || done) return;
    const spots: MudSpot[] = Array.from({ length: 7 }).map((_, i) => ({
      id: nextIdRef.current++,
      x: 24 + ((i * 19) % 52) + (Math.random() - 0.5) * 10,
      y: 26 + ((i * 23) % 46) + (Math.random() - 0.5) * 8,
      hp: 2,
      scale: 0.9 + Math.random() * 0.25,
    }));
    setMudSpots(spots);
  }, [variant, done]);

  // 4. CLEAN: CHORRO (Rising iridescent soap bubbles)
  useEffect(() => {
    if (variant !== 'chorro' || done) return;
    const makeBubble = (startY?: number): SoapBubble => ({
      id: nextIdRef.current++,
      x: 12 + Math.random() * 76,
      y: startY ?? 88 + Math.random() * 10,
      vy: 15 + Math.random() * 14,
      sway: Math.random() * Math.PI * 2,
      size: 40 + Math.floor(Math.random() * 16),
      rainbow: Math.random() < 0.26,
    });
    setSoapBubbles([makeBubble(72), makeBubble(54), makeBubble(82), makeBubble(40)]);

    const timer = window.setInterval(() => {
      setSoapBubbles((prev) => {
        const next = prev
          .map((b) => ({
            ...b,
            y: b.y - b.vy * 0.055,
            x: Math.max(8, Math.min(92, b.x + Math.sin(b.sway + b.y * 0.12) * 0.7)),
          }))
          .filter((b) => b.y > 4);
        while (next.length < 5) {
          next.push(makeBubble());
        }
        return next;
      });
    }, 55);
    return () => clearInterval(timer);
  }, [variant, done]);

  // 5. CLEAN: SECADO (Shaking water drops off pet)
  useEffect(() => {
    if (variant !== 'secado' || done) return;
    const makeDrop = (): WetDrop => ({
      id: nextIdRef.current++,
      x: 18 + Math.random() * 64,
      y: 18 + Math.random() * 60,
      vx: (Math.random() - 0.5) * 28,
      vy: (Math.random() - 0.5) * 24,
    });
    setWetDrops([makeDrop(), makeDrop(), makeDrop(), makeDrop(), makeDrop()]);

    const timer = window.setInterval(() => {
      setWetDrops((prev) => {
        const moved = prev.map((d) => {
          let nx = d.x + d.vx * 0.05;
          let ny = d.y + d.vy * 0.05;
          let vx = d.vx;
          let vy = d.vy;
          if (nx < 10 || nx > 90) {
            vx = -vx;
            nx = Math.max(10, Math.min(90, nx));
          }
          if (ny < 14 || ny > 84) {
            vy = -vy;
            ny = Math.max(14, Math.min(84, ny));
          }
          return { ...d, x: nx, y: ny, vx, vy };
        });
        if (moved.length < 4 && Math.random() < 0.32) moved.push(makeDrop());
        return moved;
      });
    }, 50);
    return () => clearInterval(timer);
  }, [variant, done]);

  // 6. PLAY: BERRIES (Catch falling berries, dodge pinecones)
  useEffect(() => {
    if (variant !== 'berries' || done) return;
    setBerries([]);
    let spawnAcc = 0;

    const timer = window.setInterval(() => {
      spawnAcc += 50;
      setBerries((prev) => {
        const kept: FallingBerry[] = [];
        for (const b of prev) {
          const ny = b.y + b.vy * 0.05;
          if (ny >= 74 && ny <= 90 && Math.abs(b.x - catcherXRef.current) < 13) {
            if (b.kind === 'pinecone') {
              sanctuaryAudio.dislike();
              setCombo(0);
              spawnFloater(b.x, 76, '¡Uy! Piña', '#fb7185');
              emitBurst(b.x, 76, ['sparkle'], ['#fb7185', '#f97316'], 10, 110);
            } else {
              sanctuaryAudio.harvest();
              const pts = b.kind === 'golden' ? 24 : 15;
              const col = b.kind === 'golden' ? '#fde047' : b.kind === 'oran' ? '#38bdf8' : '#fb7185';
              emitBurst(b.x, 76, ['star', 'sparkle', 'heart'], [col, '#ffffff', '#4ade80'], 16, 150);
              addScore(pts, b.x, 74, b.kind === 'golden' ? '+24 ★' : `+${pts}`, col);
            }
            continue;
          }
          if (ny < 98) kept.push({ ...b, y: ny });
        }
        if (spawnAcc >= 560 && kept.length < 6) {
          spawnAcc = 0;
          const r = Math.random();
          const kind: FallingBerry['kind'] =
            r < 0.18 ? 'pinecone' : r < 0.36 ? 'golden' : r < 0.68 ? 'strawberry' : 'oran';
          kept.push({
            id: nextIdRef.current++,
            x: 10 + Math.random() * 80,
            y: 4,
            vy: 34 + Math.random() * 18,
            kind,
          });
        }
        return kept;
      });
    }, 50);
    return () => clearInterval(timer);
  }, [variant, done, addScore, emitBurst, spawnFloater]);

  // 7. PLAY: BALL (Bouncy Poké-Beach-Ball Volley)
  useEffect(() => {
    if (variant !== 'ball' || done) return;
    ballStateRef.current = { x: 50, y: 30, vx: 24, vy: -12 };
    setBallPos({ x: 50, y: 30 });

    const timer = window.setInterval(() => {
      const b = ballStateRef.current;
      b.vy += 58 * 0.035;
      b.x += b.vx * 0.035;
      b.y += b.vy * 0.035;
      if (b.x < 10) {
        b.x = 10;
        b.vx = Math.abs(b.vx);
      } else if (b.x > 90) {
        b.x = 90;
        b.vx = -Math.abs(b.vx);
      }
      if (b.y < 14) {
        b.y = 14;
        b.vy = Math.abs(b.vy) * 0.7;
      }
      if (b.y > 86) {
        // Soft bounce off grass resets combo gently
        b.y = 84;
        b.vy = -44;
        setCombo(0);
      }
      setBallPos({ x: b.x, y: b.y });
    }, 35);
    return () => clearInterval(timer);
  }, [variant, done]);

  // 8. PLAY: MEMORY (Elemental Crystal Echo)
  const playMemorySequence = useCallback((seq: number[]) => {
    setMemShowing(true);
    setMemInputIdx(0);
    seq.forEach((padId, idx) => {
      window.setTimeout(() => {
        setMemLit(padId);
        sanctuaryAudio.tap();
        window.setTimeout(() => {
          setMemLit(null);
          if (idx === seq.length - 1) setMemShowing(false);
        }, 380);
      }, 460 + idx * 560);
    });
  }, []);

  useEffect(() => {
    if (variant !== 'memory' || done) return;
    const seq = [Math.floor(Math.random() * 4), Math.floor(Math.random() * 4)];
    setMemSeq(seq);
    setMemRound(1);
    playMemorySequence(seq);
  }, [variant, done, playMemorySequence]);

  // --- INTERACTION HANDLERS ---

  const handlePopHugOrb = (orb: HugOrb) => {
    if (done) return;
    sanctuaryAudio.pet();
    setHugOrbs((prev) => prev.filter((o) => o.id !== orb.id));
    const pts = orb.golden ? 22 : 14;
    emitBurst(
      orb.x,
      orb.y,
      ['heart', 'sparkle', 'star'],
      orb.golden ? ['#fde047', '#f472b6', '#ffffff'] : ['#fb7185', '#f472b6', '#fbcfe8'],
      orb.golden ? 22 : 14,
      155
    );
    addScore(pts, orb.x, orb.y, orb.golden ? '¡Abrazo Dorado +22!' : `+${pts} ♥`, orb.golden ? '#fde047' : '#f472b6');
  };

  const handleRhythmTap = () => {
    if (done) return;
    const p = rhythmPosRef.current;
    const hit = p >= rhythmZone.start && p <= rhythmZone.start + rhythmZone.width;
    if (hit) {
      sanctuaryAudio.pet();
      emitBurst(
        p,
        62,
        ['note', 'star', 'heart'],
        ['#fde047', '#c084fc', '#f472b6', '#ffffff'],
        20,
        160
      );
      addScore(22, p, 56, '¡Armonía Perfecta! ♪', '#fde047');
      const nextW = Math.max(18, rhythmZone.width - 2);
      setRhythmZone({
        start: 16 + Math.floor(Math.random() * (68 - nextW)),
        width: nextW,
      });
    } else {
      sanctuaryAudio.dislike();
      setCombo(0);
      spawnFloater(p, 58, '¡Sigue el compás!', '#fda4af');
    }
  };

  const handleBrushMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (variant !== 'mimo' || done) return;
    if (e.buttons === 0 && e.pointerType === 'mouse') return;
    const { px, py } = getArenaPoint(e.clientX, e.clientY);
    setBrushPos({ x: px, y: py, active: true });

    const prev = lastBrushRef.current;
    const dist = prev ? Math.hypot(px - prev.x, py - prev.y) : 12;
    const nearPet = Math.hypot(px - 50, py - 50) < 29;
    if (nearPet && dist >= 4.5) {
      lastBrushRef.current = { x: px, y: py };
      if (Math.random() < 0.35) sanctuaryAudio.pet();
      emitBurst(px, py, ['heart', 'sparkle'], ['#f472b6', '#fde047', '#fbcfe8'], 6, 95);
      addScore(4.2, px, py, '♥', '#f9a8d4', false);
      setCombo((c) => c + 1);
    }
  };

  const handleScrubMud = (spot: MudSpot) => {
    if (done) return;
    sanctuaryAudio.water();
    emitBurst(spot.x, spot.y, ['bubble', 'sparkle', 'droplet'], ['#38bdf8', '#e0f2fe', '#ffffff'], 16, 145);
    if (spot.hp > 1) {
      setMudSpots((prev) => prev.map((s) => (s.id === spot.id ? { ...s, hp: s.hp - 1 } : s)));
      spawnFloater(spot.x, spot.y, '¡Casi limpio!', '#bae6fd');
    } else {
      setMudSpots((prev) => prev.filter((s) => s.id !== spot.id));
      addScore(15, spot.x, spot.y, '¡Reluciente! ✨', '#38bdf8');
    }
  };

  const handlePopBubble = (b: SoapBubble) => {
    if (done) return;
    sanctuaryAudio.water();
    setSoapBubbles((prev) => prev.filter((x) => x.id !== b.id));
    const pts = b.rainbow ? 22 : 13;
    emitBurst(
      b.x,
      b.y,
      ['bubble', 'droplet', 'sparkle'],
      b.rainbow ? ['#f472b6', '#fde047', '#38bdf8', '#4ade80'] : ['#38bdf8', '#bae6fd', '#ffffff'],
      b.rainbow ? 22 : 14,
      160
    );
    addScore(pts, b.x, b.y, b.rainbow ? '¡Arcoíris +22!' : `+${pts} 🫧`, b.rainbow ? '#fde047' : '#7dd3fc');
  };

  const handleDryDrop = (d: WetDrop) => {
    if (done) return;
    sanctuaryAudio.tap();
    setWetDrops((prev) => prev.filter((x) => x.id !== d.id));
    emitBurst(d.x, d.y, ['droplet', 'sparkle', 'star'], ['#fde047', '#6ee7b7', '#ffffff'], 16, 150);
    addScore(15, d.x, d.y, '¡Seco y suave! ✨', '#6ee7b7');
  };

  const handleMoveCatcher = (e: React.PointerEvent<HTMLDivElement>) => {
    if (variant !== 'berries' || done) return;
    const { px } = getArenaPoint(e.clientX, e.clientY);
    catcherXRef.current = px;
    setCatcherX(px);
  };

  const handleTapBall = () => {
    if (done) return;
    sanctuaryAudio.play();
    const b = ballStateRef.current;
    b.vy = -52 - Math.random() * 14;
    b.vx = (Math.random() < 0.5 ? -1 : 1) * (20 + Math.random() * 24);
    emitBurst(b.x, b.y, ['star', 'sparkle', 'confetti'], ['#fde047', '#4ade80', '#38bdf8', '#fb7185'], 18, 175);
    addScore(17, b.x, b.y, combo >= 3 ? `¡VOLEA ×${combo + 1}!` : '¡Volea! ★', '#fde047');
  };

  const handleMemoryPress = (padId: number) => {
    if (done || memShowing) return;
    const pad = CRYSTAL_PADS[padId];
    setMemLit(padId);
    window.setTimeout(() => setMemLit(null), 210);
    const padX = padId % 2 === 0 ? 34 : 66;
    const padY = padId < 2 ? 34 : 68;

    if (memSeq[memInputIdx] === padId) {
      sanctuaryAudio.play();
      emitBurst(padX, padY, ['star', 'sparkle', 'note'], [pad.hex, '#ffffff'], 16, 145);
      const nextIdx = memInputIdx + 1;
      if (nextIdx >= memSeq.length) {
        const nextRound = memRound + 1;
        addScore(34, 50, 48, `¡Ronda ${memRound} perfecta! ♪`, '#fde047');
        if (!doneRef.current && nextRound <= 3) {
          setMemRound(nextRound);
          const nextSeq = [...memSeq, Math.floor(Math.random() * 4)];
          setMemSeq(nextSeq);
          window.setTimeout(() => playMemorySequence(nextSeq), 620);
        }
      } else {
        setMemInputIdx(nextIdx);
        spawnFloater(padX, padY, '✓', pad.hex);
      }
    } else {
      sanctuaryAudio.dislike();
      setCombo(0);
      spawnFloater(50, 50, '¡Escucha otra vez!', '#fda4af');
      window.setTimeout(() => playMemorySequence(memSeq), 550);
    }
  };

  const qualityScore = Math.min(1, 0.72 + Math.min(0.28, bestCombo * 0.04));
  const stars = qualityScore >= 0.94 ? 3 : qualityScore >= 0.8 ? 2 : 1;

  // Theme backdrop styling
  const backdropClass =
    mode === 'groom'
      ? 'bg-[radial-gradient(circle_at_50%_20%,rgba(244,114,182,0.45),transparent_55%),linear-gradient(180deg,#2d1547_0%,#471a52_52%,#2a193d_100%)]'
      : mode === 'clean'
      ? 'bg-[radial-gradient(circle_at_50%_20%,rgba(56,189,248,0.45),transparent_55%),linear-gradient(180deg,#0c2d52_0%,#0e4f73_55%,#0b2f45_100%)]'
      : 'bg-[radial-gradient(circle_at_50%_15%,rgba(250,204,21,0.38),transparent_52%),linear-gradient(180deg,#163826_0%,#1f5432_58%,#133322_100%)]';

  return (
    <div className="fixed inset-0 w-full h-full z-50 flex items-center justify-center p-3 sm:p-5 bg-[#050918]/86 backdrop-blur-sm">
      <div className="w-full max-w-2xl h-[470px] arcade-window rounded-2xl overflow-hidden flex flex-col text-white shadow-2xl">
        {/* Sleek Single-Row Header + Progress + Combo (frees ~50px vertical stage room for Pokémon!) */}
        <div
          className={`px-3 sm:px-4 py-1.5 bg-gradient-to-r ${meta.accent} border-b-[3px] border-[#0a1026] flex items-center justify-between gap-2.5 shrink-0`}
        >
          <div className="flex items-center gap-2 min-w-0 shrink-0 max-w-[44%]">
            <div className="w-7 h-7 rounded-lg bg-black/25 border border-white/40 flex items-center justify-center shrink-0 shadow-inner">
              {mode === 'groom' ? (
                <Heart className="w-3.5 h-3.5 text-white fill-white/40" />
              ) : mode === 'clean' ? (
                <Droplets className="w-3.5 h-3.5 text-white fill-white/40" />
              ) : (
                <Sparkles className="w-3.5 h-3.5 text-white" />
              )}
            </div>
            <div className="min-w-0 leading-tight">
              <div className="flex items-center gap-1.5">
                <h2 className="font-display text-xs sm:text-sm leading-tight truncate drop-shadow">
                  {meta.title}
                </h2>
                <span className="hidden sm:inline px-1.5 py-0.5 rounded bg-black/30 border border-white/30 text-[9px] font-extrabold uppercase tracking-wider shrink-0">
                  🎲 {meta.badge}
                </span>
              </div>
              <p className="text-[10px] text-white/90 font-semibold truncate">
                {pet.nickname} · {meta.badge}
              </p>
            </div>
          </div>

          {/* Inline Progress Bar */}
          <div className="flex-1 min-w-[85px] max-w-[230px] space-y-0.5">
            <div className="flex items-center justify-between text-[10px] font-extrabold drop-shadow">
              <span className="text-white/90 truncate">Progreso</span>
              <span className="font-mono text-[#ffe97d] tabular-nums">{Math.round(progress)}%</span>
            </div>
            <div className="h-2.5 rounded-full bg-[#070c22]/85 border border-white/35 overflow-hidden p-0.5">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#ffe047] via-[#fff3a1] to-[#52e06b] transition-all duration-150 shadow-[0_0_10px_rgba(255,255,255,0.6)]"
                style={{ width: `${Math.min(100, progress)}%` }}
              />
            </div>
          </div>

          {/* Combo + Close */}
          <div className="flex items-center gap-1.5 shrink-0">
            <div className="px-2 py-0.5 rounded-lg bg-black/35 border border-white/30 text-center leading-tight">
              <div className="text-[8px] font-bold uppercase tracking-wider text-white/80">Combo</div>
              <div className="font-mono text-[11px] font-black text-[#ffe97d] tabular-nums">
                ×{combo}
              </div>
            </div>
            <button
              onClick={onClose}
              className="w-7 h-7 rounded-lg bg-black/30 hover:bg-black/45 border border-white/30 flex items-center justify-center text-white cursor-pointer shrink-0"
              aria-label="Cerrar minijuego"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Interactive Arena (Explicit flex-1 + min-h-[150px] so it NEVER collapses and Pokémon is ALWAYS visible!) */}
        <div
          ref={arenaRef}
          onPointerMove={(e) => {
            if (variant === 'mimo') handleBrushMove(e);
            if (variant === 'berries') handleMoveCatcher(e);
          }}
          onPointerDown={(e) => {
            if (variant === 'mimo') handleBrushMove(e);
            if (variant === 'berries') handleMoveCatcher(e);
          }}
          onPointerUp={() => {
            if (variant === 'mimo') setBrushPos((p) => ({ ...p, active: false }));
          }}
          className={`relative flex-1 min-h-[150px] overflow-hidden select-none touch-none ${backdropClass}`}
        >
          {/* Decorative Illustrated Scenery Layer */}
          <svg
            className="absolute inset-0 w-full h-full pointer-events-none opacity-45"
            viewBox="0 0 600 340"
            preserveAspectRatio="none"
          >
            <ellipse cx="300" cy="310" rx="340" ry="70" fill="rgba(255,255,255,0.12)" />
            <ellipse cx="300" cy="272" rx="145" ry="32" fill="rgba(0,0,0,0.22)" />
            {mode === 'clean' && (
              <>
                <circle cx="85" cy="70" r="24" fill="rgba(186,230,253,0.16)" />
                <circle cx="520" cy="90" r="32" fill="rgba(186,230,253,0.14)" />
              </>
            )}
            {mode === 'play' && (
              <>
                <path
                  d="M0 30 Q150 65 300 32 T600 30"
                  stroke="rgba(253,224,71,0.35)"
                  strokeWidth="3"
                  fill="none"
                />
              </>
            )}
          </svg>

          {/* 60FPS Particle Canvas Layer */}
          <canvas
            ref={canvasRef}
            className="absolute inset-0 w-full h-full pointer-events-none z-20"
          />

          {/* Center Pokémon Pedestal (Shown in all modes except Berries & Memory which have dedicated stage) */}
          {variant !== 'berries' && variant !== 'memory' && (
            <div className="absolute inset-0 pointer-events-none z-10 flex flex-col items-center justify-center p-2">
              <div
                className={`relative flex items-center justify-center h-[min(112px,78%)] aspect-square transition-transform duration-200 ${
                  petPulse ? 'scale-110 -translate-y-1.5' : 'scale-100'
                }`}
              >
                {/* Soft glowing aura behind Pokémon */}
                <div
                  className="absolute -inset-3 rounded-full blur-xl opacity-60"
                  style={{
                    background:
                      mode === 'groom'
                        ? 'radial-gradient(circle,#f472b6,transparent 70%)'
                        : mode === 'clean'
                        ? 'radial-gradient(circle,#38bdf8,transparent 70%)'
                        : 'radial-gradient(circle,#fde047,transparent 70%)',
                  }}
                />
                <PokemonThumb
                  dex={pet.dex}
                  isShiny={pet.isShiny}
                  size={112}
                  className="relative z-10 w-full h-full object-contain drop-shadow-[0_6px_12px_rgba(0,0,0,0.5)]"
                />
              </div>
              {petMoodText && (
                <div className="absolute top-2 right-2.5 px-2.5 py-0.5 rounded-full bg-black/60 border border-white/35 text-[11px] font-extrabold text-amber-200 shadow">
                  {petMoodText}
                </div>
              )}
            </div>
          )}

          {/* --- VARIANT 1: GROOM ABRAZOS --- */}
          {variant === 'abrazos' && !done && (
            <>
              {hugOrbs.map((orb) => (
                <button
                  key={orb.id}
                  onPointerDown={() => handlePopHugOrb(orb)}
                  style={{ left: `${orb.x}%`, top: `${orb.y}%` }}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 z-30 w-13 h-13 rounded-full flex items-center justify-center cursor-pointer transition-transform active:scale-75 shadow-[0_6px_18px_rgba(0,0,0,0.4)] border-2 ${
                    orb.golden
                      ? 'bg-gradient-to-br from-yellow-200 via-amber-400 to-rose-500 border-yellow-100 animate-pulse'
                      : 'bg-gradient-to-br from-pink-300 via-rose-500 to-fuchsia-600 border-pink-100'
                  }`}
                >
                  <Heart
                    className={`w-6 h-6 ${
                      orb.golden ? 'text-white fill-yellow-100' : 'text-white fill-white/80'
                    }`}
                  />
                </button>
              ))}
            </>
          )}

          {/* --- VARIANT 3: GROOM MIMO (BRUSH CURSOR) --- */}
          {variant === 'mimo' && !done && brushPos.active && (
            <div
              style={{ left: `${brushPos.x}%`, top: `${brushPos.y}%` }}
              className="absolute -translate-x-1/2 -translate-y-1/2 z-30 w-12 h-12 rounded-full border-2 border-amber-200 bg-gradient-to-br from-pink-400/70 to-amber-300/70 shadow-[0_0_20px_rgba(253,224,71,0.8)] pointer-events-none flex items-center justify-center"
            >
              <Sparkles className="w-6 h-6 text-white" />
            </div>
          )}

          {/* --- VARIANT 4: CLEAN BURBUJAS (SCRUB MUD SPOTS) --- */}
          {variant === 'burbujas' && !done && (
            <>
              {mudSpots.map((spot) => (
                <button
                  key={spot.id}
                  onPointerDown={() => handleScrubMud(spot)}
                  style={{
                    left: `${spot.x}%`,
                    top: `${spot.y}%`,
                    transform: `translate(-50%,-50%) scale(${spot.scale})`,
                  }}
                  className="absolute z-30 w-13 h-13 rounded-full cursor-pointer transition-all active:scale-75 flex items-center justify-center"
                >
                  <div
                    className={`w-full h-full rounded-[44%_56%_58%_42%/48%_44%_56%_52%] border-2 shadow-lg flex items-center justify-center ${
                      spot.hp === 2
                        ? 'bg-gradient-to-br from-amber-800 via-amber-950 to-stone-900 border-amber-700/80'
                        : 'bg-gradient-to-br from-sky-200/85 via-cyan-300/75 to-white/90 border-white'
                    }`}
                  >
                    {spot.hp === 1 ? (
                      <Sparkles className="w-5 h-5 text-sky-700" />
                    ) : (
                      <span className="w-3 h-3 rounded-full bg-amber-600/50" />
                    )}
                  </div>
                </button>
              ))}
            </>
          )}

          {/* --- VARIANT 5: CLEAN CHORRO (RISING IRIDESCENT BUBBLES) --- */}
          {variant === 'chorro' && !done && (
            <>
              {soapBubbles.map((b) => (
                <button
                  key={b.id}
                  onPointerDown={() => handlePopBubble(b)}
                  style={{
                    left: `${b.x}%`,
                    top: `${b.y}%`,
                    width: `${b.size}px`,
                    height: `${b.size}px`,
                  }}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 z-30 rounded-full cursor-pointer active:scale-75 transition-transform border-2 shadow-[inset_0_0_12px_rgba(255,255,255,0.75)] ${
                    b.rainbow
                      ? 'bg-gradient-to-tr from-pink-400/55 via-cyan-300/55 to-yellow-200/65 border-yellow-100'
                      : 'bg-gradient-to-tr from-sky-400/45 via-cyan-200/50 to-white/65 border-sky-100'
                  }`}
                >
                  <span className="absolute top-1.5 left-2 w-2.5 h-2 rounded-full bg-white/90 rotate-[-25deg]" />
                </button>
              ))}
            </>
          )}

          {/* --- VARIANT 6: CLEAN SECADO (DRY WATER DROPS) --- */}
          {variant === 'secado' && !done && (
            <>
              {wetDrops.map((d) => (
                <button
                  key={d.id}
                  onPointerDown={() => handleDryDrop(d)}
                  style={{ left: `${d.x}%`, top: `${d.y}%` }}
                  className="absolute -translate-x-1/2 -translate-y-1/2 z-30 w-12 h-12 rounded-full bg-gradient-to-b from-sky-200 via-cyan-400 to-blue-600 border-2 border-white shadow-[0_6px_16px_rgba(14,165,233,0.55)] flex items-center justify-center cursor-pointer active:scale-75"
                >
                  <Wind className="w-5 h-5 text-white" />
                </button>
              ))}
            </>
          )}

          {/* --- VARIANT 7: PLAY BERRIES (CATCH FALLING BERRIES) --- */}
          {variant === 'berries' && !done && (
            <>
              {berries.map((b) => (
                <div
                  key={b.id}
                  style={{ left: `${b.x}%`, top: `${b.y}%` }}
                  className="absolute -translate-x-1/2 -translate-y-1/2 z-20 pointer-events-none"
                >
                  <div
                    className={`w-9 h-9 rounded-full border-2 shadow-lg flex items-center justify-center ${
                      b.kind === 'pinecone'
                        ? 'bg-gradient-to-br from-amber-800 to-stone-900 border-rose-400'
                        : b.kind === 'golden'
                        ? 'bg-gradient-to-br from-yellow-200 via-amber-400 to-orange-500 border-white shadow-[0_0_16px_#fde047]'
                        : b.kind === 'oran'
                        ? 'bg-gradient-to-br from-sky-300 to-blue-600 border-sky-100'
                        : 'bg-gradient-to-br from-rose-400 to-red-600 border-pink-100'
                    }`}
                  >
                    <Star
                      className={`w-4 h-4 ${
                        b.kind === 'pinecone'
                          ? 'text-rose-300'
                          : 'text-white fill-white/75'
                      }`}
                    />
                  </div>
                </div>
              ))}
              {/* Player-controlled Pokémon catcher (anchored safely inside bottom edge) */}
              <div
                style={{ left: `${catcherX}%` }}
                className="absolute bottom-1.5 -translate-x-1/2 z-20 pointer-events-none flex flex-col items-center"
              >
                <PokemonThumb
                  dex={pet.dex}
                  isShiny={pet.isShiny}
                  size={66}
                  className="drop-shadow-[0_4px_10px_rgba(0,0,0,0.55)]"
                />
                <div className="w-16 h-2.5 rounded-full bg-amber-300/40 blur-xs -mt-1.5" />
              </div>
            </>
          )}

          {/* --- VARIANT 8: PLAY BALL (VOLLEY BEACH BALL) --- */}
          {variant === 'ball' && !done && (
            <button
              onPointerDown={handleTapBall}
              style={{ left: `${ballPos.x}%`, top: `${ballPos.y}%` }}
              className="absolute -translate-x-1/2 -translate-y-1/2 z-30 w-15 h-15 rounded-full cursor-pointer active:scale-90 transition-transform shadow-[0_8px_24px_rgba(0,0,0,0.45)] border-[3px] border-slate-900 overflow-hidden"
            >
              <div className="w-full h-1/2 bg-gradient-to-b from-rose-400 to-red-600" />
              <div className="w-full h-1.5 bg-slate-900" />
              <div className="w-full h-1/2 bg-gradient-to-b from-white to-slate-200" />
              <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-5 h-5 rounded-full bg-amber-300 border-2 border-slate-900 shadow" />
            </button>
          )}

          {/* --- VARIANT 9: PLAY MEMORY (SIDE-BY-SIDE POKÉMON + 2x2 CRYSTAL PADS) --- */}
          {variant === 'memory' && !done && (
            <div className="absolute inset-0 z-30 flex items-center justify-center gap-3 sm:gap-6 px-3 sm:px-6 py-2">
              <div className="flex flex-col items-center justify-center gap-1.5 w-[124px] sm:w-[165px] shrink-0 text-center">
                <div className="relative flex items-center justify-center">
                  <div
                    className="absolute -inset-3 rounded-full blur-lg opacity-55"
                    style={{ background: 'radial-gradient(circle,#fde047,transparent 70%)' }}
                  />
                  <PokemonThumb
                    dex={pet.dex}
                    isShiny={pet.isShiny}
                    size={84}
                    className="relative z-10 drop-shadow-[0_4px_10px_rgba(0,0,0,0.5)]"
                  />
                </div>
                <div className="px-2 py-1 rounded-xl bg-black/55 border border-white/25 text-[10px] sm:text-xs font-extrabold leading-tight">
                  {memShowing ? '👀 Observa el orden...' : `✨ Ronda ${memRound}/3`}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2 flex-1 max-w-[270px]">
                {CRYSTAL_PADS.map((pad) => {
                  const lit = memLit === pad.id;
                  return (
                    <button
                      key={pad.id}
                      disabled={memShowing}
                      onPointerDown={() => handleMemoryPress(pad.id)}
                      className={`h-14 sm:h-16 rounded-xl border-2 bg-gradient-to-br ${pad.color} ${pad.ring} font-display text-xs sm:text-sm text-white shadow-lg transition-all cursor-pointer disabled:cursor-default flex flex-col items-center justify-center gap-0.5 ${
                        lit ? 'scale-105 brightness-135 shadow-[0_0_24px_#ffffff]' : 'opacity-85 hover:opacity-100'
                      }`}
                    >
                      <Sparkles className="w-4 h-4" />
                      <span>{pad.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Floating Score Popups */}
          {floaters.map((f) => (
            <div
              key={f.id}
              style={{ left: `${f.x}%`, top: `${f.y}%`, color: f.color }}
              className="absolute -translate-x-1/2 -translate-y-1/2 z-30 pointer-events-none font-display text-sm drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)] animate-bounce"
            >
              {f.text}
            </div>
          ))}

          {/* Victory Celebration Stage (Compact + Scroll-Safe) */}
          {done && (
            <div className="absolute inset-0 z-40 bg-[#070e26]/82 backdrop-blur-sm flex flex-col items-center justify-center p-3 text-center gap-1.5 overflow-y-auto">
              <div className="flex items-center gap-1">
                {[1, 2, 3].map((s) => (
                  <Star
                    key={s}
                    className={`w-6 h-6 sm:w-7 sm:h-7 ${
                      s <= stars ? 'text-amber-300 fill-amber-300 drop-shadow-[0_0_10px_#fde047]' : 'text-slate-600'
                    }`}
                  />
                ))}
              </div>
              <div className="relative">
                <PokemonThumb dex={pet.dex} isShiny={pet.isShiny} size={68} />
                <CheckCircle2 className="w-6 h-6 text-emerald-400 bg-[#070e26] rounded-full absolute -bottom-1 -right-1" />
              </div>
              <h3 className="font-display text-base sm:text-lg text-white leading-tight">
                ¡{pet.nickname} está radiante!
              </h3>
              <p className="text-[11px] sm:text-xs text-sky-100 max-w-sm">
                Mejor racha: <strong className="text-amber-300">×{bestCombo}</strong> · Calidad:{' '}
                <strong className="text-emerald-300">{Math.round(qualityScore * 100)}%</strong>
              </p>
            </div>
          )}
        </div>

        {/* Dedicated Bottom Controls Dock for SIESTA (NEVER overlaps the Pokémon!) */}
        {variant === 'siesta' && !done && (
          <div className="px-3 py-2 bg-[#0d1433] border-t-2 border-violet-400/55 flex items-center gap-2.5 shrink-0">
            <div className="relative flex-1 h-9 rounded-xl bg-[#070b1f] border-2 border-indigo-400/50 overflow-hidden">
              <div
                className="absolute top-0 bottom-0 bg-gradient-to-r from-pink-500/75 via-amber-300/90 to-pink-500/75 border-x-2 border-white shadow-[0_0_16px_rgba(253,224,71,0.7)]"
                style={{ left: `${rhythmZone.start}%`, width: `${rhythmZone.width}%` }}
              />
              <div
                className="absolute top-1 bottom-1 w-6 -ml-3 rounded-full bg-white border-2 border-violet-600 shadow-[0_0_14px_#ffffff] flex items-center justify-center"
                style={{ left: `${rhythmPos}%` }}
              >
                <Music className="w-3.5 h-3.5 text-violet-700" />
              </div>
            </div>
            <button
              onPointerDown={handleRhythmTap}
              className="px-3.5 sm:px-5 py-2 rounded-xl arcade-btn-gold font-display text-xs sm:text-sm cursor-pointer whitespace-nowrap shrink-0"
            >
              ♪ Tocar Acorde ♪
            </button>
          </div>
        )}

        {/* Dedicated Compact Instruction Strip for MIMO / BERRIES / OTHER MODES */}
        {!done && variant !== 'siesta' && (
          <div className="px-3 py-1.5 bg-[#0d1638] border-t border-[#253775] text-center text-[11px] font-bold text-sky-100 shrink-0 truncate">
            {variant === 'mimo'
              ? `✨ Mantén pulsado y frota suavemente sobre ${pet.nickname}`
              : variant === 'berries'
              ? '🍓 Desliza el dedo o ratón a izquierda / derecha para atrapar bayas'
              : meta.subtitle}
          </div>
        )}

        {/* Guaranteed Always-Visible Sticky Footer Button when Minigame Completes! */}
        {done && (
          <div className="px-3.5 py-2.5 bg-[#0d1638] border-t-2 border-[#ffd026]/70 flex items-center justify-between gap-3 shrink-0">
            <div className="text-[11px] text-sky-100 font-bold truncate">
              ✨ ¡Cuidado completado al {Math.round(qualityScore * 100)}%!
            </div>
            <button
              onClick={() => onComplete(qualityScore)}
              className="arcade-btn-gold px-5 py-2 rounded-xl font-display text-xs sm:text-sm cursor-pointer shrink-0 shadow-lg"
            >
              Siguiente · Reclamar ✨
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
