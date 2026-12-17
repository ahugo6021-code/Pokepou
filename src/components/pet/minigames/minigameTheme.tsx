import React, { useEffect, useState } from 'react';
import { Sparkles, Trophy, X } from 'lucide-react';
import { PixelCoinIcon } from '../ItemPixelIcon';

interface MinigameShellProps {
  title: string;
  subtitle: string;
  badgeText: string;
  badgeAlert?: boolean;
  shakeTick?: number;
  maxWidthClass?: string;
  onClose: () => void;
  children: React.ReactNode;
}

/**
 * Shared cozy 16-bit pixel-art minigame modal frame matching the reference aesthetic:
 * Warm cream card (#fbf4e3), deep slate-indigo header (#3b416c),
 * chunky beveled gold score/streak badge (#f4c454), micro-shake feedback, and circular cream close button.
 */
export const MinigameShell: React.FC<MinigameShellProps> = ({
  title,
  subtitle,
  badgeText,
  badgeAlert = false,
  shakeTick = 0,
  maxWidthClass = 'max-w-[460px]',
  onClose,
  children,
}) => {
  const [shaking, setShaking] = useState(false);
  const [confirmExitOpen, setConfirmExitOpen] = useState(false);

  useEffect(() => {
    if (shakeTick <= 0) return;
    setShaking(true);
    const id = window.setTimeout(() => setShaking(false), 300);
    return () => window.clearTimeout(id);
  }, [shakeTick]);

  return (
    <div className="fixed inset-0 z-50 bg-[#1c203b]/72 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4">
      <div
        className={`relative w-full ${maxWidthClass} bg-[#fbf4e3] rounded-2xl border-2 border-[#cbb48c] shadow-[0_14px_34px_rgba(24,28,54,0.42)] overflow-hidden flex flex-col max-h-[95dvh] ${
          shaking ? 'animate-mg-shake' : ''
        }`}
      >
        <div className="px-4 py-3 bg-[#3b416c] border-b-2 border-[#232746] text-white flex items-center justify-between gap-2.5 shrink-0">
          <div className="min-w-0">
            <h2 className="font-pixel text-base sm:text-[17px] font-bold leading-tight truncate drop-shadow-[0_1px_0_#1c203b]">
              {title}
            </h2>
            <p className="text-[11px] text-[#cfd6f5] leading-snug mt-0.5 line-clamp-2">
              {subtitle}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span
              className={`px-3 py-1.5 rounded-xl font-num text-xs font-bold leading-none border-2 whitespace-nowrap ${
                badgeAlert
                  ? 'bg-[#ef4444] border-[#991b1b] text-white animate-pulse shadow-[0_2px_0_#7f1d1d]'
                  : 'bg-[#f4c454] border-[#b57f1b] text-[#3d2506] shadow-[inset_0_2px_0_#fff3c4,0_2px_0_#8f6212]'
              }`}
            >
              {badgeText}
            </span>
            <button
              type="button"
              onClick={() => setConfirmExitOpen(true)}
              aria-label="Cerrar minijuego"
              className="w-9 h-9 rounded-full bg-[#fbf4e3] hover:bg-[#fffdf7] border-2 border-[#c7b38e] shadow-[inset_0_2px_0_#ffffff,0_2px_0_#232746] flex items-center justify-center cursor-pointer active:translate-y-0.5 transition-transform"
            >
              <X className="w-4 h-4 text-[#3b416c] stroke-[2.6]" />
            </button>
          </div>
        </div>
        {children}

        {confirmExitOpen && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Confirmar salida del minijuego"
            className="absolute inset-0 z-40 bg-[#171b36]/82 backdrop-blur-[1px] flex items-center justify-center p-4"
          >
            <div className="w-full max-w-[320px] bg-[#fbf4e3] border-[3px] border-[#3b3022] rounded-xl p-4 text-center space-y-3 shadow-[inset_0_2px_0_#fffdf5,0_8px_0_rgba(14,17,36,0.55)]">
              <div className="inline-flex items-center justify-center w-11 h-11 rounded-lg bg-[#fee2e2] border-2 border-[#b91c1c] mx-auto shadow-[inset_0_2px_0_#fff5f5]">
                <svg viewBox="0 0 16 16" className="w-6 h-6 pixelated" aria-hidden="true">
                  <rect x="7" y="1" width="2" height="2" fill="#991b1b" />
                  <rect x="6" y="3" width="4" height="2" fill="#dc2626" />
                  <rect x="5" y="5" width="6" height="3" fill="#ef4444" />
                  <rect x="4" y="8" width="8" height="4" fill="#dc2626" />
                  <rect x="3" y="12" width="10" height="2" fill="#991b1b" />
                  <rect x="7" y="5" width="2" height="5" fill="#fffdf5" />
                  <rect x="7" y="11" width="2" height="2" fill="#fffdf5" />
                </svg>
              </div>

              <div className="space-y-1">
                <h3 className="font-pixel text-base font-bold text-[#2f283b]">
                  ¿Estás seguro?
                </h3>
                <p className="text-xs text-[#5d5348] leading-relaxed">
                  Si sales antes de terminar, perderás el progreso y las recompensas de esta partida.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setConfirmExitOpen(false)}
                  className="min-h-[42px] px-3 py-2 rounded-xl cozy-gold-btn font-pixel text-xs font-bold cursor-pointer"
                >
                  Seguir jugando
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="min-h-[42px] px-3 py-2 rounded-xl bg-[#e04848] hover:bg-[#ef5656] text-white border-2 border-[#8c1d1d] shadow-[inset_0_2px_0_#fca5a5,0_3px_0_#7f1d1d] font-pixel text-xs font-bold cursor-pointer active:translate-y-0.5"
                >
                  Salir
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

interface MinigameResultCardProps {
  headline: string;
  score: number;
  scoreUnit?: string;
  previousBest?: number;
  coins: number;
  detailLine?: string;
  onClaim: () => void;
}

/**
 * Unified, crisp end-of-game summary showing Score, ¡NUEVO RÉCORD!, Monedas & XP.
 */
export const MinigameResultCard: React.FC<MinigameResultCardProps> = ({
  headline,
  score,
  scoreUnit = 'pts',
  previousBest = 0,
  coins,
  detailLine,
  onClaim,
}) => {
  const clampedCoins = Math.max(1, Math.min(10, Math.round(coins)));
  const xpGain = Math.min(26, 6 + Math.round(clampedCoins * 1.8));
  const isNewRecord = score > 0 && score > previousBest;

  return (
    <div className="bg-[#fbf4e3] border-2 border-[#cbb48c] rounded-2xl p-4 sm:p-5 text-center space-y-3 max-w-[300px] w-full shadow-[0_12px_28px_rgba(18,22,44,0.45)]">
      {isNewRecord && (
        <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#fef3c7] border border-[#d9a63a] text-[#7c470c] text-[11px] font-pixel font-bold">
          <Trophy className="w-3.5 h-3.5 text-[#ca8a04]" />
          <span>¡NUEVO RÉCORD!</span>
        </div>
      )}
      <div className="font-pixel text-lg font-bold text-[#35324a] leading-tight">{headline}</div>
      {detailLine && <div className="text-xs text-[#69627a]">{detailLine}</div>}

      <div className="grid grid-cols-3 gap-1.5 pt-1">
        <div className="rounded-xl bg-[#fffdf6] border border-[#dfd0b0] py-2 px-1">
          <div className="text-[10px] font-pixel text-[#7a6d5d]">Puntuación</div>
          <div className="font-num text-sm font-bold text-[#35324a] mt-0.5">
            {score} {scoreUnit}
          </div>
        </div>
        <div className="rounded-xl bg-[#fef6d4] border border-[#e0ba58] py-2 px-1">
          <div className="text-[10px] font-pixel text-[#7c5310]">Monedas</div>
          <div className="font-num text-sm font-bold text-[#945e0d] mt-0.5 inline-flex items-center justify-center gap-1">
            <PixelCoinIcon size={13} />+{clampedCoins}
          </div>
        </div>
        <div className="rounded-xl bg-[#eef2ff] border border-[#c7d2fe] py-2 px-1">
          <div className="text-[10px] font-pixel text-[#4338ca]">Exp</div>
          <div className="font-num text-sm font-bold text-[#3730a3] mt-0.5 inline-flex items-center justify-center gap-0.5">
            <Sparkles className="w-3 h-3" />+{xpGain}
          </div>
        </div>
      </div>

      {!isNewRecord && previousBest > 0 && (
        <div className="text-[11px] font-num text-[#7a6d5d]">
          Tu récord anterior: <span className="font-bold text-[#35324a]">{previousBest}</span>
        </div>
      )}

      <button
        type="button"
        onClick={onClaim}
        className="w-full py-2.5 rounded-xl cozy-gold-btn font-pixel text-sm font-bold cursor-pointer"
      >
        Cobrar premio
      </button>
    </div>
  );
};

interface PixelRibbonBannerProps {
  text: string;
  tone?: 'blue' | 'gold' | 'red';
  className?: string;
}

/**
 * 16-bit RPG blue-and-gold folded ribbon prompt banner (from reference mockup).
 */
export const PixelRibbonBanner: React.FC<PixelRibbonBannerProps> = ({
  text,
  tone = 'blue',
  className = '',
}) => {
  const palette =
    tone === 'red'
      ? {
          tail: 'bg-[#9b2c2c] border-[#5c1616]',
          body: 'bg-[#c94a4a] border-[#f4c454] text-[#fffdf5]',
        }
      : tone === 'gold'
      ? {
          tail: 'bg-[#b57f1b] border-[#6b470c]',
          body: 'bg-[#e8b443] border-[#fff3c4] text-[#3d2506]',
        }
      : {
          tail: 'bg-[#365c94] border-[#22355c]',
          body: 'bg-[#4e80c4] border-[#e6b64c] text-[#ffffff]',
        };

  return (
    <div className={`relative inline-flex items-center justify-center ${className}`}>
      {/* Left folded ribbon tail */}
      <span
        aria-hidden="true"
        className={`w-3.5 h-6 -mr-1.5 translate-y-1 border-2 rounded-l-sm ${palette.tail}`}
      />
      {/* Main beveled ribbon */}
      <div
        className={`relative z-10 px-4 py-1.5 border-2 rounded-sm font-pixel text-xs sm:text-[13px] font-bold tracking-tight shadow-[0_3px_0_rgba(35,39,70,0.32)] ${palette.body}`}
      >
        <span className="drop-shadow-[0_1px_0_rgba(24,28,54,0.55)]">{text}</span>
      </div>
      {/* Right folded ribbon tail */}
      <span
        aria-hidden="true"
        className={`w-3.5 h-6 -ml-1.5 translate-y-1 border-2 rounded-r-sm ${palette.tail}`}
      />
    </div>
  );
};

// ============================================================================
// REUSABLE 16-BIT COZY PIXEL-ART CANVAS DRAWING HELPERS
// ============================================================================

export function drawCozySkyAndMountains(
  ctx: CanvasRenderingContext2D,
  W: number,
  horizonY: number,
  scrollOffset = 0
) {
  // Stepped bright sky bands
  const bands = ['#6cc0ec', '#87d1f4', '#a8e1f9', '#caeffd'];
  const bh = Math.ceil(horizonY / bands.length);
  for (let i = 0; i < bands.length; i++) {
    ctx.fillStyle = bands[i];
    ctx.fillRect(0, i * bh, W, bh + 1);
  }

  // Fluffy layered pixel clouds
  for (let i = 0; i < 4; i++) {
    const cx = Math.round(
      (((i * 124 + 28 - scrollOffset * 0.1) % (W + 96)) + (W + 96)) % (W + 96) - 48
    );
    const cy = 20 + (i % 2) * 26;
    ctx.fillStyle = '#d4eefc';
    ctx.fillRect(cx + 4, cy + 12, 56, 6);
    ctx.fillStyle = '#f8fdff';
    ctx.fillRect(cx + 2, cy + 4, 60, 10);
    ctx.fillRect(cx + 12, cy - 4, 36, 10);
    ctx.fillRect(cx + 22, cy - 8, 18, 6);
  }

  // Distant misty blue-green mountain ridges
  ctx.fillStyle = '#90c7bf';
  for (let x = -40; x < W + 60; x += 48) {
    const mx = Math.round(x - ((scrollOffset * 0.18) % 48));
    const h = 34 + ((Math.abs(Math.floor(x / 48)) * 13) % 24);
    ctx.fillRect(mx, horizonY - h, 52, h);
    ctx.fillRect(mx + 10, horizonY - h - 10, 32, 12);
    ctx.fillRect(mx + 18, horizonY - h - 16, 16, 8);
  }

  // Mid-distance soft green hills
  ctx.fillStyle = '#6fb07c';
  for (let x = -40; x < W + 80; x += 64) {
    const hx = Math.round(x - ((scrollOffset * 0.32) % 64));
    const h = 22 + ((Math.abs(Math.floor(x / 64)) * 9) % 14);
    ctx.fillRect(hx, horizonY - h, 68, h);
    ctx.fillRect(hx + 12, horizonY - h - 8, 44, 10);
  }
}

export function drawPixelPineTree(
  ctx: CanvasRenderingContext2D,
  x: number,
  baseY: number,
  scale = 1
) {
  const s = scale;
  const px = Math.round(x);
  const py = Math.round(baseY);
  // Trunk
  ctx.fillStyle = '#5c381c';
  ctx.fillRect(px - Math.round(4 * s), py - Math.round(14 * s), Math.round(8 * s), Math.round(14 * s));
  // Layered conifer tiers
  const tiers = [
    { w: 38, y: 12, h: 14 },
    { w: 30, y: 24, h: 14 },
    { w: 22, y: 36, h: 12 },
    { w: 12, y: 46, h: 10 },
  ];
  for (const t of tiers) {
    const w = Math.round(t.w * s);
    const y = py - Math.round((t.y + t.h) * s);
    const h = Math.round(t.h * s);
    ctx.fillStyle = '#255c38';
    ctx.fillRect(px - Math.round(w / 2), y, w, h);
    ctx.fillStyle = '#3b864f';
    ctx.fillRect(px - Math.round(w / 2) + 2, y, w - 6, Math.max(4, h - 3));
    ctx.fillStyle = '#62b368';
    ctx.fillRect(px - Math.round(w / 2) + 4, y + 1, Math.max(4, Math.round(w * 0.45)), Math.max(3, Math.round(h * 0.45)));
  }
}

export function drawPixelRoundTree(
  ctx: CanvasRenderingContext2D,
  x: number,
  baseY: number,
  scale = 1
) {
  const s = scale;
  const px = Math.round(x);
  const py = Math.round(baseY);
  // Textured wood trunk
  ctx.fillStyle = '#4f2c15';
  ctx.fillRect(px - Math.round(6 * s), py - Math.round(28 * s), Math.round(12 * s), Math.round(28 * s));
  ctx.fillStyle = '#7a4824';
  ctx.fillRect(px - Math.round(4 * s), py - Math.round(28 * s), Math.round(7 * s), Math.round(26 * s));
  // Lush layered pixel canopy
  const cw = Math.round(46 * s);
  const ch = Math.round(34 * s);
  const topY = py - Math.round(56 * s);
  ctx.fillStyle = '#21542d';
  ctx.fillRect(px - Math.round(cw / 2), topY + 6, cw, ch - 4);
  ctx.fillRect(px - Math.round(cw * 0.38), topY, Math.round(cw * 0.76), ch + 4);
  ctx.fillStyle = '#3d8f44';
  ctx.fillRect(px - Math.round(cw / 2) + 3, topY + 7, cw - 8, ch - 10);
  ctx.fillRect(px - Math.round(cw * 0.34), topY + 2, Math.round(cw * 0.68), ch - 6);
  ctx.fillStyle = '#75c458';
  ctx.fillRect(px - Math.round(cw * 0.32), topY + 4, Math.round(cw * 0.52), Math.round(ch * 0.42));
  ctx.fillStyle = '#a4e372';
  ctx.fillRect(px - Math.round(cw * 0.24), topY + 6, Math.round(cw * 0.28), Math.round(ch * 0.2));
}

export function drawPixelDirtCliffGround(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  groundY: number,
  scrollOffset = 0
) {
  // Warm grassy meadow strip behind trail
  ctx.fillStyle = '#5ab04a';
  ctx.fillRect(0, groundY - 12, W, 14);
  ctx.fillStyle = '#82cf5f';
  ctx.fillRect(0, groundY - 12, W, 5);

  // Textured warm dirt path with pebbles
  ctx.fillStyle = '#cca06a';
  ctx.fillRect(0, groundY, W, 16);
  ctx.fillStyle = '#dfb783';
  ctx.fillRect(0, groundY + 2, W, 5);
  ctx.fillStyle = '#a67b49';
  for (let i = 0; i < 16; i++) {
    const px = Math.round(
      (((i * 34 - scrollOffset) % (W + 32)) + (W + 32)) % (W + 32) - 16
    );
    ctx.fillRect(px, groundY + 5 + (i % 3) * 3, 6 + (i % 2) * 3, 3);
  }

  // Tufted lush grass lip overhanging the cliff
  const cliffY = groundY + 16;
  ctx.fillStyle = '#2d7a36';
  ctx.fillRect(0, cliffY, W, 8);
  ctx.fillStyle = '#6ec452';
  ctx.fillRect(0, cliffY, W, 4);
  for (let x = 0; x < W; x += 12) {
    const tx = Math.round(x - (scrollOffset % 12));
    ctx.fillStyle = '#388e3c';
    ctx.fillRect(tx, cliffY + 6, 6, 4);
  }

  // Multi-tone rocky brown cliff wall
  const rockY = cliffY + 8;
  const rockH = Math.max(12, H - rockY);
  ctx.fillStyle = '#7d4a26';
  ctx.fillRect(0, rockY, W, rockH);
  for (let x = -16; x < W + 24; x += 22) {
    const rx = Math.round(x - (scrollOffset % 22));
    ctx.fillStyle = '#9e6234';
    ctx.fillRect(rx + 2, rockY + 3, 16, 12);
    ctx.fillStyle = '#b87742';
    ctx.fillRect(rx + 4, rockY + 4, 10, 5);
    ctx.fillStyle = '#5c3419';
    ctx.fillRect(rx, rockY + 15, 20, 4);
    ctx.fillRect(rx + 18, rockY + 2, 4, 16);
  }

  // Bottom mossy dark grass trim
  ctx.fillStyle = '#21542d';
  ctx.fillRect(0, H - 6, W, 6);
  ctx.fillStyle = '#3d8f44';
  for (let x = 0; x < W; x += 10) {
    ctx.fillRect(x, H - 8, 6, 4);
  }
}

export function drawPixelPurpleBerry(ctx: CanvasRenderingContext2D, cx: number, cy: number) {
  const x = Math.round(cx);
  const y = Math.round(cy);
  // Leaf
  ctx.fillStyle = '#23592d';
  ctx.fillRect(x - 1, y - 10, 6, 4);
  ctx.fillStyle = '#5ec45e';
  ctx.fillRect(x, y - 9, 4, 3);
  // Outline
  ctx.fillStyle = '#2d1c4d';
  ctx.fillRect(x - 6, y - 6, 12, 12);
  ctx.fillRect(x - 8, y - 4, 16, 8);
  // Purple berry body + shine
  ctx.fillStyle = '#6c49b8';
  ctx.fillRect(x - 6, y - 4, 12, 8);
  ctx.fillRect(x - 4, y - 5, 8, 10);
  ctx.fillStyle = '#9772e8';
  ctx.fillRect(x - 4, y - 4, 6, 5);
  ctx.fillStyle = '#efe7ff';
  ctx.fillRect(x - 3, y - 3, 3, 2);
}

export function drawPixelGoldCoin(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  spinPhase: number
) {
  const x = Math.round(cx);
  const y = Math.round(cy);
  const w = Math.max(4, Math.round(Math.abs(Math.cos(spinPhase)) * 12));
  const hw = Math.round(w / 2);
  ctx.fillStyle = '#6e470c';
  ctx.fillRect(x - hw - 2, y - 7, w + 4, 14);
  ctx.fillStyle = '#f4c454';
  ctx.fillRect(x - hw, y - 5, w, 10);
  if (w >= 6) {
    ctx.fillStyle = '#fff5be';
    ctx.fillRect(x - hw + 1, y - 4, Math.max(2, Math.floor(w * 0.45)), 6);
  }
}

export const PixelHeartIcon: React.FC<{ active?: boolean; size?: number; className?: string }> =
  React.memo(({ active = true, size = 16, className = '' }) => (
    <svg
      width={size}
      height={size}
      viewBox="0 0 12 12"
      shapeRendering="crispEdges"
      className={`shrink-0 pixelated ${className}`}
      aria-hidden="true"
    >
      <rect x="2" y="2" width="3" height="1" fill="#181c36" />
      <rect x="7" y="2" width="3" height="1" fill="#181c36" />
      <rect x="1" y="3" width="10" height="4" fill="#181c36" />
      <rect x="2" y="7" width="8" height="2" fill="#181c36" />
      <rect x="4" y="9" width="4" height="2" fill="#181c36" />
      <rect x="5" y="11" width="2" height="1" fill="#181c36" />
      <rect x="2" y="3" width="3" height="2" fill={active ? '#ef4444' : '#475569'} />
      <rect x="7" y="3" width="3" height="2" fill={active ? '#ef4444' : '#475569'} />
      <rect x="2" y="4" width="8" height="3" fill={active ? '#dc2626' : '#334155'} />
      <rect x="3" y="7" width="6" height="2" fill={active ? '#dc2626' : '#334155'} />
      <rect x="5" y="9" width="2" height="1" fill={active ? '#b91c1c' : '#1e293b'} />
      {active && <rect x="3" y="4" width="2" height="1" fill="#fecaca" />}
    </svg>
  ));

export const PixelBombIcon: React.FC<{ size?: number; className?: string }> = React.memo(
  ({ size = 28, className = '' }) => (
    <svg
      width={size}
      height={size}
      viewBox="0 0 14 14"
      shapeRendering="crispEdges"
      className={`shrink-0 pixelated ${className}`}
      aria-hidden="true"
    >
      <rect x="9" y="1" width="2" height="2" fill="#facc15" />
      <rect x="11" y="2" width="2" height="1" fill="#ef4444" />
      <rect x="8" y="2" width="2" height="2" fill="#a16207" />
      <rect x="5" y="3" width="4" height="2" fill="#1e293b" />
      <rect x="3" y="5" width="8" height="7" fill="#0f172a" />
      <rect x="2" y="6" width="10" height="5" fill="#0f172a" />
      <rect x="4" y="5" width="6" height="6" fill="#334155" />
      <rect x="3" y="6" width="8" height="4" fill="#475569" />
      <rect x="4" y="6" width="2" height="2" fill="#cbd5e1" />
      <rect x="5" y="9" width="4" height="1" fill="#1e293b" />
    </svg>
  )
);

export const PixelRottenBerryIcon: React.FC<{ size?: number; className?: string }> = React.memo(
  ({ size = 28, className = '' }) => (
    <svg
      width={size}
      height={size}
      viewBox="0 0 14 14"
      shapeRendering="crispEdges"
      className={`shrink-0 pixelated ${className}`}
      aria-hidden="true"
    >
      <rect x="6" y="1" width="2" height="2" fill="#4d7c0f" />
      <rect x="4" y="3" width="6" height="9" fill="#1a2e05" />
      <rect x="2" y="5" width="10" height="5" fill="#1a2e05" />
      <rect x="4" y="4" width="6" height="7" fill="#65a30d" />
      <rect x="3" y="5" width="8" height="5" fill="#84cc16" />
      <rect x="4" y="6" width="2" height="2" fill="#365314" />
      <rect x="8" y="6" width="2" height="2" fill="#365314" />
      <rect x="5" y="9" width="4" height="1" fill="#365314" />
      <rect x="1" y="2" width="2" height="2" fill="#bef264" />
      <rect x="11" y="3" width="2" height="2" fill="#a3e635" />
    </svg>
  )
);

export const PixelSoccerBallIcon: React.FC<{ size?: number; className?: string }> = React.memo(
  ({ size = 28, className = '' }) => (
    <svg
      width={size}
      height={size}
      viewBox="0 0 14 14"
      shapeRendering="crispEdges"
      className={`shrink-0 pixelated ${className}`}
      aria-hidden="true"
    >
      <rect x="4" y="1" width="6" height="12" fill="#1e293b" />
      <rect x="2" y="2" width="10" height="10" fill="#1e293b" />
      <rect x="1" y="4" width="12" height="6" fill="#1e293b" />
      <rect x="4" y="2" width="6" height="10" fill="#f8fafc" />
      <rect x="2" y="4" width="10" height="6" fill="#f8fafc" />
      <rect x="6" y="5" width="2" height="3" fill="#1e293b" />
      <rect x="5" y="6" width="4" height="2" fill="#1e293b" />
      <rect x="4" y="2" width="2" height="2" fill="#334155" />
      <rect x="8" y="2" width="2" height="2" fill="#334155" />
      <rect x="2" y="7" width="2" height="2" fill="#334155" />
      <rect x="10" y="7" width="2" height="2" fill="#334155" />
      <rect x="5" y="10" width="4" height="2" fill="#cbd5e1" />
    </svg>
  )
);

