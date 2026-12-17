import React from 'react';
import { FoodPixelIcon, MaterialPixelIcon } from '../../sanctuary/FoodPixelIcon';
import type { CareSupplyId, FoodItem, NavTabId } from '../../pet/types';

export const ItemPixelIcon: React.FC<{
  item: Pick<FoodItem, 'pixelIcon'>;
  size?: number;
  className?: string;
}> = React.memo(({ item, size = 28, className = '' }) => {
  if (item.pixelIcon.kind === 'material') {
    return <MaterialPixelIcon materialId={item.pixelIcon.id} size={size} className={className} />;
  }
  return <FoodPixelIcon foodId={item.pixelIcon.id} size={size} className={className} />;
});

export const PixelCoinIcon: React.FC<{ size?: number; className?: string }> = React.memo(
  ({ size = 18, className = '' }) => (
    <svg
      width={size}
      height={size}
      viewBox="0 0 12 12"
      shapeRendering="crispEdges"
      className={`shrink-0 ${className}`}
      aria-hidden="true"
    >
      <rect x="3" y="1" width="6" height="10" fill="#5b3b09" />
      <rect x="2" y="2" width="8" height="8" fill="#5b3b09" />
      <rect x="1" y="3" width="10" height="6" fill="#5b3b09" />
      <rect x="3" y="2" width="6" height="8" fill="#f59e0b" />
      <rect x="2" y="3" width="8" height="6" fill="#facc15" />
      <rect x="3" y="3" width="5" height="2" fill="#fef08a" />
      <rect x="5" y="4" width="2" height="4" fill="#d97706" />
      <rect x="5" y="4" width="1" height="3" fill="#fffbeb" />
    </svg>
  )
);

export const PixelTrophyIcon: React.FC<{ size?: number; className?: string }> = React.memo(
  ({ size = 18, className = '' }) => (
    <svg
      width={size}
      height={size}
      viewBox="0 0 14 14"
      shapeRendering="crispEdges"
      className={`shrink-0 ${className}`}
      aria-hidden="true"
    >
      {/* Cup outline */}
      <rect x="3" y="1" width="8" height="7" fill="#5c3610" />
      <rect x="1" y="2" width="2" height="4" fill="#5c3610" />
      <rect x="11" y="2" width="2" height="4" fill="#5c3610" />
      {/* Cup gold */}
      <rect x="4" y="2" width="6" height="5" fill="#f59e0b" />
      <rect x="5" y="2" width="3" height="4" fill="#fde047" />
      <rect x="5" y="2" width="1" height="3" fill="#fef9c3" />
      <rect x="2" y="3" width="1" height="2" fill="#facc15" />
      <rect x="11" y="3" width="1" height="2" fill="#facc15" />
      {/* Stem & Base */}
      <rect x="6" y="8" width="2" height="3" fill="#5c3610" />
      <rect x="6" y="8" width="2" height="2" fill="#d97706" />
      <rect x="3" y="10" width="8" height="3" fill="#5c3610" />
      <rect x="4" y="11" width="6" height="1" fill="#f59e0b" />
    </svg>
  )
);

export const PixelPokeballIcon: React.FC<{ size?: number; className?: string }> = React.memo(
  ({ size = 34, className = '' }) => (
    <svg
      width={size}
      height={size}
      viewBox="0 0 14 14"
      shapeRendering="crispEdges"
      className={`shrink-0 ${className}`}
      aria-hidden="true"
    >
      <rect x="4" y="1" width="6" height="12" fill="#1e2436" />
      <rect x="2" y="2" width="10" height="10" fill="#1e2436" />
      <rect x="1" y="4" width="12" height="6" fill="#1e2436" />
      <rect x="4" y="2" width="6" height="4" fill="#ef4444" />
      <rect x="2" y="4" width="10" height="2" fill="#dc2626" />
      <rect x="3" y="3" width="4" height="2" fill="#f87171" />
      <rect x="4" y="3" width="2" height="1" fill="#fecaca" />
      <rect x="2" y="8" width="10" height="2" fill="#e2e8f0" />
      <rect x="4" y="8" width="6" height="4" fill="#f8fafc" />
      <rect x="4" y="10" width="6" height="2" fill="#cbd5e1" />
      <rect x="2" y="6" width="10" height="2" fill="#1e2436" />
      <rect x="5" y="5" width="4" height="4" fill="#1e2436" />
      <rect x="6" y="6" width="2" height="2" fill="#ffffff" />
    </svg>
  )
);

// --- CRISP 14x14 PIXEL-ART CARE SUPPLY & TOOL ICONS (9 items!) ---
export const CareSupplyPixelIcon: React.FC<{
  id: CareSupplyId;
  size?: number;
  className?: string;
}> = React.memo(({ id, size = 24, className = '' }) => {
  if (id === 'jabon_espuma') {
    return (
      <svg width={size} height={size} viewBox="0 0 14 14" shapeRendering="crispEdges" className={`shrink-0 ${className}`} aria-hidden="true">
        <rect x="9" y="1" width="3" height="3" fill="#2c6f99" />
        <rect x="10" y="2" width="1" height="1" fill="#e0f7ff" />
        <rect x="2" y="2" width="2" height="2" fill="#7dd3fc" />
        <rect x="2" y="5" width="10" height="7" fill="#244f73" />
        <rect x="1" y="6" width="12" height="5" fill="#244f73" />
        <rect x="3" y="6" width="8" height="5" fill="#7dd3fc" />
        <rect x="2" y="7" width="10" height="3" fill="#bae6fd" />
        <rect x="3" y="7" width="6" height="1" fill="#ffffff" />
        <rect x="3" y="10" width="8" height="1" fill="#38bdf8" />
      </svg>
    );
  }
  if (id === 'agua_ducha') {
    return (
      <svg width={size} height={size} viewBox="0 0 14 14" shapeRendering="crispEdges" className={`shrink-0 ${className}`} aria-hidden="true">
        <rect x="2" y="1" width="5" height="2" fill="#334155" />
        <rect x="5" y="2" width="4" height="2" fill="#475569" />
        <rect x="4" y="4" width="7" height="3" fill="#1e293b" />
        <rect x="5" y="5" width="5" height="1" fill="#cbd5e1" />
        <rect x="4" y="8" width="1" height="2" fill="#38bdf8" />
        <rect x="7" y="8" width="1" height="2" fill="#0ea5e9" />
        <rect x="10" y="8" width="1" height="2" fill="#38bdf8" />
        <rect x="3" y="11" width="1" height="2" fill="#7dd3fc" />
        <rect x="6" y="11" width="1" height="2" fill="#38bdf8" />
        <rect x="9" y="11" width="1" height="2" fill="#0284c7" />
      </svg>
    );
  }
  if (id === 'secador_aire') {
    return (
      <svg width={size} height={size} viewBox="0 0 14 14" shapeRendering="crispEdges" className={`shrink-0 ${className}`} aria-hidden="true">
        <rect x="2" y="3" width="7" height="5" fill="#7c4711" />
        <rect x="3" y="4" width="5" height="3" fill="#facc15" />
        <rect x="3" y="4" width="4" height="1" fill="#fef08a" />
        <rect x="9" y="4" width="2" height="3" fill="#475569" />
        <rect x="3" y="8" width="3" height="5" fill="#7c4711" />
        <rect x="4" y="8" width="1" height="4" fill="#d97706" />
        <rect x="11" y="3" width="2" height="1" fill="#f59e0b" />
        <rect x="12" y="5" width="2" height="1" fill="#fb923c" />
        <rect x="11" y="7" width="2" height="1" fill="#f59e0b" />
      </svg>
    );
  }
  if (id === 'cepillo_pelaje') {
    return (
      <svg width={size} height={size} viewBox="0 0 14 14" shapeRendering="crispEdges" className={`shrink-0 ${className}`} aria-hidden="true">
        {/* Soft grooming brush */}
        <rect x="2" y="2" width="10" height="5" fill="#6b3416" />
        <rect x="3" y="3" width="8" height="3" fill="#d98b48" />
        <rect x="4" y="3" width="5" height="1" fill="#f5c78e" />
        {/* Bristles */}
        <rect x="3" y="7" width="1" height="3" fill="#fef3c7" />
        <rect x="5" y="7" width="1" height="3" fill="#fde68a" />
        <rect x="7" y="7" width="1" height="3" fill="#fef3c7" />
        <rect x="9" y="7" width="1" height="3" fill="#fde68a" />
        <rect x="10" y="7" width="1" height="3" fill="#fef3c7" />
        {/* Sparkle */}
        <rect x="11" y="10" width="2" height="2" fill="#facc15" />
      </svg>
    );
  }
  if (id === 'colonia_floral') {
    return (
      <svg width={size} height={size} viewBox="0 0 14 14" shapeRendering="crispEdges" className={`shrink-0 ${className}`} aria-hidden="true">
        {/* Perfume bottle */}
        <rect x="5" y="1" width="4" height="2" fill="#9d174d" />
        <rect x="6" y="3" width="2" height="2" fill="#cbd5e1" />
        <rect x="3" y="5" width="8" height="8" fill="#831843" />
        <rect x="4" y="6" width="6" height="6" fill="#f472b6" />
        <rect x="5" y="7" width="4" height="4" fill="#fbcfe8" />
        <rect x="5" y="7" width="2" height="2" fill="#ffffff" />
        <rect x="11" y="2" width="2" height="1" fill="#f9a8d4" />
        <rect x="10" y="4" width="2" height="1" fill="#fbcfe8" />
      </svg>
    );
  }
  if (id === 'pelota_jardin') {
    return (
      <svg width={size} height={size} viewBox="0 0 14 14" shapeRendering="crispEdges" className={`shrink-0 ${className}`} aria-hidden="true">
        {/* Bouncy garden beach/play ball */}
        <rect x="4" y="1" width="6" height="12" fill="#1e293b" />
        <rect x="2" y="2" width="10" height="10" fill="#1e293b" />
        <rect x="1" y="4" width="12" height="6" fill="#1e293b" />
        <rect x="4" y="2" width="3" height="5" fill="#ef4444" />
        <rect x="7" y="2" width="3" height="5" fill="#facc15" />
        <rect x="2" y="4" width="2" height="6" fill="#38bdf8" />
        <rect x="10" y="4" width="2" height="6" fill="#4ade80" />
        <rect x="4" y="7" width="6" height="5" fill="#f8fafc" />
        <rect x="5" y="5" width="4" height="4" fill="#ffffff" />
      </svg>
    );
  }
  if (id === 'burbujero') {
    return (
      <svg width={size} height={size} viewBox="0 0 14 14" shapeRendering="crispEdges" className={`shrink-0 ${className}`} aria-hidden="true">
        {/* Bubble wand + rainbow bubbles */}
        <rect x="2" y="9" width="2" height="4" fill="#7c3aed" />
        <rect x="3" y="6" width="4" height="4" fill="#6d28d9" />
        <rect x="4" y="7" width="2" height="2" fill="#e0f2fe" />
        <rect x="8" y="2" width="4" height="4" fill="#38bdf8" />
        <rect x="9" y="3" width="2" height="2" fill="#f0f9ff" />
        <rect x="9" y="8" width="3" height="3" fill="#f472b6" />
        <rect x="10" y="9" width="1" height="1" fill="#ffffff" />
        <rect x="5" y="2" width="2" height="2" fill="#a78bfa" />
      </svg>
    );
  }
  if (id === 'vitamina_baya') {
    return (
      <svg width={size} height={size} viewBox="0 0 14 14" shapeRendering="crispEdges" className={`shrink-0 ${className}`} aria-hidden="true">
        {/* Vitamin capsule / tonic jar */}
        <rect x="4" y="1" width="6" height="2" fill="#166534" />
        <rect x="3" y="3" width="8" height="10" fill="#14532d" />
        <rect x="4" y="4" width="6" height="8" fill="#4ade80" />
        <rect x="5" y="5" width="4" height="6" fill="#bbf7d0" />
        {/* Plus cross */}
        <rect x="6" y="6" width="2" height="4" fill="#15803d" />
        <rect x="5" y="7" width="4" height="2" fill="#15803d" />
      </svg>
    );
  }
  if (id === 'jarabe_baya') {
    return (
      <svg width={size} height={size} viewBox="0 0 14 14" shapeRendering="crispEdges" className={`shrink-0 ${className}`} aria-hidden="true">
        <rect x="5" y="1" width="4" height="2" fill="#8b5a2b" />
        <rect x="5" y="3" width="4" height="2" fill="#d9eefc" />
        <rect x="3" y="5" width="8" height="8" fill="#5e2444" />
        <rect x="4" y="6" width="6" height="6" fill="#ec4899" />
        <rect x="5" y="7" width="4" height="4" fill="#f9a8d4" />
        <rect x="6" y="7" width="2" height="4" fill="#ffffff" />
        <rect x="5" y="8" width="4" height="2" fill="#ffffff" />
      </svg>
    );
  }
  if (id === 'pocion_curativa') {
    return (
      <svg width={size} height={size} viewBox="0 0 14 14" shapeRendering="crispEdges" className={`shrink-0 ${className}`} aria-hidden="true">
        <rect x="5" y="1" width="4" height="2" fill="#593a1f" />
        <rect x="5" y="3" width="4" height="2" fill="#9ca3af" />
        <rect x="3" y="5" width="8" height="8" fill="#1e3a5f" />
        <rect x="4" y="6" width="6" height="6" fill="#22c55e" />
        <rect x="5" y="7" width="4" height="4" fill="#86efac" />
        <rect x="6" y="7" width="2" height="4" fill="#ffffff" />
        <rect x="5" y="8" width="4" height="2" fill="#ffffff" />
      </svg>
    );
  }
  if (id === 'antidoto_estelar') {
    return (
      <svg width={size} height={size} viewBox="0 0 14 14" shapeRendering="crispEdges" className={`shrink-0 ${className}`} aria-hidden="true">
        <rect x="5" y="1" width="4" height="2" fill="#b45309" />
        <rect x="5" y="3" width="4" height="2" fill="#fde68a" />
        <rect x="3" y="5" width="8" height="8" fill="#312e81" />
        <rect x="4" y="6" width="6" height="6" fill="#6366f1" />
        <rect x="6" y="7" width="2" height="4" fill="#fef08a" />
        <rect x="5" y="8" width="4" height="2" fill="#fef08a" />
        <rect x="4" y="6" width="1" height="1" fill="#ffffff" />
        <rect x="9" y="10" width="1" height="1" fill="#ffffff" />
      </svg>
    );
  }
  // caja_musica
  return (
    <svg width={size} height={size} viewBox="0 0 14 14" shapeRendering="crispEdges" className={`shrink-0 ${className}`} aria-hidden="true">
      {/* Cozy music box + note */}
      <rect x="2" y="6" width="10" height="7" fill="#5c361a" />
      <rect x="3" y="7" width="8" height="5" fill="#b46936" />
      <rect x="4" y="8" width="6" height="3" fill="#f5d79b" />
      <rect x="6" y="9" width="2" height="1" fill="#7c4711" />
      {/* Floating music note */}
      <rect x="6" y="1" width="4" height="1" fill="#6366f1" />
      <rect x="6" y="2" width="1" height="3" fill="#6366f1" />
      <rect x="9" y="2" width="1" height="3" fill="#818cf8" />
      <rect x="5" y="4" width="2" height="2" fill="#4f46e5" />
      <rect x="8" y="4" width="2" height="2" fill="#6366f1" />
    </svg>
  );
});

/** Crisp 16x16 pixel-art emblems for the 12 minigame arcade cards */
export const MinigamePixelEmblem: React.FC<{ id: string; size?: number }> = React.memo(
  ({ id, size = 34 }) => {
    const common = {
      width: size,
      height: size,
      viewBox: '0 0 16 16',
      shapeRendering: 'crispEdges' as const,
      className: 'shrink-0 pixelated',
      'aria-hidden': true as const,
    };

    switch (id) {
      case 'doodle_jump':
        return (
          <svg {...common}>
            <rect x="2" y="12" width="12" height="3" fill="#1e4d2b" />
            <rect x="3" y="12" width="10" height="2" fill="#4ade80" />
            <rect x="5" y="4" width="6" height="6" fill="#92400e" />
            <rect x="6" y="5" width="4" height="4" fill="#fde047" />
            <rect x="7" y="2" width="2" height="2" fill="#ffffff" />
            <rect x="6" y="3" width="4" height="1" fill="#ffffff" />
          </svg>
        );
      case 'berry_whack':
        return (
          <svg {...common}>
            <rect x="2" y="10" width="12" height="4" fill="#166534" />
            <rect x="3" y="9" width="10" height="2" fill="#22c55e" />
            <rect x="5" y="4" width="6" height="6" fill="#581c87" />
            <rect x="6" y="5" width="4" height="4" fill="#c084fc" />
            <rect x="7" y="2" width="2" height="2" fill="#4ade80" />
            <rect x="7" y="5" width="1" height="1" fill="#ffffff" />
          </svg>
        );
      case 'berry_catch':
        return (
          <svg {...common}>
            <rect x="4" y="2" width="4" height="4" fill="#dc2626" />
            <rect x="5" y="1" width="2" height="1" fill="#22c55e" />
            <rect x="10" y="4" width="3" height="3" fill="#facc15" />
            <rect x="2" y="10" width="12" height="4" fill="#7c4722" />
            <rect x="3" y="11" width="10" height="2" fill="#d9934c" />
          </svg>
        );
      case 'pixel_breakout':
        return (
          <svg {...common}>
            <rect x="1" y="2" width="4" height="2" fill="#ef4444" />
            <rect x="6" y="2" width="4" height="2" fill="#facc15" />
            <rect x="11" y="2" width="4" height="2" fill="#22c55e" />
            <rect x="3" y="5" width="4" height="2" fill="#38bdf8" />
            <rect x="9" y="5" width="4" height="2" fill="#c084fc" />
            <rect x="7" y="8" width="3" height="3" fill="#ffffff" />
            <rect x="7" y="8" width="3" height="1" fill="#ef4444" />
            <rect x="3" y="13" width="10" height="2" fill="#1e293b" />
            <rect x="4" y="13" width="8" height="1" fill="#7dd3fc" />
          </svg>
        );
      case 'penalty_keeper':
        return (
          <svg {...common}>
            <rect x="2" y="2" width="12" height="2" fill="#f8fafc" />
            <rect x="2" y="4" width="2" height="10" fill="#f8fafc" />
            <rect x="12" y="4" width="2" height="10" fill="#f8fafc" />
            <rect x="5" y="6" width="6" height="6" fill="#1e293b" />
            <rect x="6" y="7" width="4" height="4" fill="#ffffff" />
            <rect x="7" y="8" width="2" height="2" fill="#1e293b" />
          </svg>
        );
      case 'rhythm_beat':
        return (
          <svg {...common}>
            <rect x="5" y="2" width="7" height="2" fill="#fde047" />
            <rect x="5" y="4" width="2" height="8" fill="#fde047" />
            <rect x="10" y="4" width="2" height="7" fill="#fde047" />
            <rect x="3" y="10" width="4" height="3" fill="#f43f5e" />
            <rect x="8" y="9" width="4" height="3" fill="#38bdf8" />
          </svg>
        );
      case 'berry_match3':
        return (
          <svg {...common}>
            <rect x="2" y="2" width="5" height="5" fill="#ef4444" />
            <rect x="9" y="2" width="5" height="5" fill="#facc15" />
            <rect x="2" y="9" width="5" height="5" fill="#38bdf8" />
            <rect x="9" y="9" width="5" height="5" fill="#4ade80" />
            <rect x="3" y="3" width="2" height="2" fill="#fecaca" />
            <rect x="10" y="3" width="2" height="2" fill="#fef08a" />
            <rect x="3" y="10" width="2" height="2" fill="#bae6fd" />
            <rect x="10" y="10" width="2" height="2" fill="#bbf7d0" />
          </svg>
        );
      case 'obstacle_runner':
        return (
          <svg {...common}>
            <rect x="1" y="12" width="14" height="3" fill="#166534" />
            <rect x="2" y="11" width="12" height="2" fill="#4ade80" />
            <rect x="9" y="7" width="4" height="4" fill="#64748b" />
            <rect x="10" y="8" width="2" height="2" fill="#cbd5e1" />
            <rect x="3" y="5" width="4" height="4" fill="#fb923c" />
            <rect x="4" y="6" width="2" height="2" fill="#fef08a" />
          </svg>
        );
      case 'color_simon':
        return (
          <svg {...common}>
            <rect x="2" y="2" width="5" height="5" fill="#3b82f6" />
            <rect x="9" y="2" width="5" height="5" fill="#ef4444" />
            <rect x="2" y="9" width="5" height="5" fill="#22c55e" />
            <rect x="9" y="9" width="5" height="5" fill="#f97316" />
            <rect x="6" y="6" width="4" height="4" fill="#1e293b" />
            <rect x="7" y="7" width="2" height="2" fill="#fde047" />
          </svg>
        );
      case 'berry_cups':
        return (
          <svg {...common}>
            <rect x="2" y="5" width="12" height="9" fill="#7c4722" />
            <rect x="3" y="6" width="10" height="7" fill="#c78342" />
            <rect x="6" y="7" width="4" height="1" fill="#fef08a" />
            <rect x="9" y="8" width="1" height="2" fill="#fef08a" />
            <rect x="7" y="9" width="2" height="1" fill="#fef08a" />
            <rect x="7" y="11" width="2" height="1" fill="#fef08a" />
          </svg>
        );
      case 'glass_bridge':
        return (
          <svg {...common}>
            <rect x="2" y="3" width="5" height="4" fill="#38bdf8" />
            <rect x="9" y="3" width="5" height="4" fill="#7dd3fc" />
            <rect x="2" y="9" width="5" height="4" fill="#0284c7" />
            <rect x="9" y="9" width="5" height="4" fill="#38bdf8" />
            <rect x="3" y="4" width="2" height="1" fill="#ffffff" />
            <rect x="10" y="10" width="2" height="1" fill="#ffffff" />
          </svg>
        );
      default:
        return (
          <svg {...common}>
            <rect x="2" y="2" width="5" height="6" fill="#fef08a" />
            <rect x="3" y="3" width="3" height="4" fill="#ef4444" />
            <rect x="9" y="8" width="5" height="6" fill="#fef08a" />
            <rect x="10" y="9" width="3" height="4" fill="#ef4444" />
            <rect x="9" y="2" width="5" height="5" fill="#475569" />
            <rect x="2" y="9" width="5" height="5" fill="#475569" />
          </svg>
        );
    }
  }
);

// --- CRISP 14x14 PIXEL-ART NAVIGATION TAB ICONS ---
export const PixelNavIcon: React.FC<{
  tab: NavTabId;
  size?: number;
  className?: string;
}> = React.memo(({ tab, size = 24, className = '' }) => {
  if (tab === 'jardin') {
    return (
      <svg width={size} height={size} viewBox="0 0 14 14" shapeRendering="crispEdges" className={`shrink-0 ${className}`} aria-hidden="true">
        <rect x="2" y="2" width="4" height="3" fill="#1e5c2b" />
        <rect x="3" y="3" width="3" height="2" fill="#5cc95c" />
        <rect x="8" y="2" width="4" height="3" fill="#1e5c2b" />
        <rect x="8" y="3" width="3" height="2" fill="#80e374" />
        <rect x="6" y="4" width="2" height="5" fill="#2d7a36" />
        <rect x="3" y="9" width="8" height="3" fill="#5c361a" />
        <rect x="4" y="10" width="6" height="2" fill="#8f582c" />
        <rect x="2" y="11" width="10" height="2" fill="#5c361a" />
      </svg>
    );
  }
  if (tab === 'cocina') {
    return (
      <svg width={size} height={size} viewBox="0 0 14 14" shapeRendering="crispEdges" className={`shrink-0 ${className}`} aria-hidden="true">
        <rect x="6" y="1" width="2" height="2" fill="#6b3e1b" />
        <rect x="8" y="1" width="3" height="2" fill="#3da345" />
        <rect x="3" y="3" width="8" height="9" fill="#7f1d1d" />
        <rect x="2" y="4" width="10" height="7" fill="#7f1d1d" />
        <rect x="4" y="4" width="6" height="7" fill="#ef4444" />
        <rect x="3" y="5" width="8" height="5" fill="#dc2626" />
        <rect x="4" y="5" width="2" height="2" fill="#fca5a5" />
      </svg>
    );
  }
  if (tab === 'bano') {
    return (
      <svg width={size} height={size} viewBox="0 0 14 14" shapeRendering="crispEdges" className={`shrink-0 ${className}`} aria-hidden="true">
        <rect x="3" y="2" width="5" height="5" fill="#2a8ab5" />
        <rect x="4" y="3" width="3" height="3" fill="#bae6fd" />
        <rect x="4" y="3" width="1" height="1" fill="#ffffff" />
        <rect x="8" y="6" width="4" height="4" fill="#2a8ab5" />
        <rect x="9" y="7" width="2" height="2" fill="#e0f2fe" />
        <rect x="3" y="8" width="4" height="4" fill="#38bdf8" />
        <rect x="4" y="9" width="2" height="2" fill="#ffffff" />
      </svg>
    );
  }
  if (tab === 'dormitorio') {
    return (
      <svg width={size} height={size} viewBox="0 0 14 14" shapeRendering="crispEdges" className={`shrink-0 ${className}`} aria-hidden="true">
        <rect x="5" y="1" width="5" height="2" fill="#6b4b12" />
        <rect x="3" y="3" width="5" height="8" fill="#6b4b12" />
        <rect x="5" y="11" width="6" height="2" fill="#6b4b12" />
        <rect x="6" y="2" width="3" height="2" fill="#fde047" />
        <rect x="4" y="4" width="3" height="6" fill="#facc15" />
        <rect x="6" y="10" width="4" height="2" fill="#fde047" />
        <rect x="5" y="3" width="2" height="2" fill="#fef9c3" />
        <rect x="10" y="3" width="1" height="1" fill="#facc15" />
        <rect x="11" y="6" width="1" height="1" fill="#fde047" />
      </svg>
    );
  }
  if (tab === 'juegos') {
    return (
      <svg width={size} height={size} viewBox="0 0 14 14" shapeRendering="crispEdges" className={`shrink-0 ${className}`} aria-hidden="true">
        <rect x="2" y="4" width="10" height="6" fill="#2b3252" />
        <rect x="1" y="5" width="12" height="5" fill="#2b3252" />
        <rect x="2" y="5" width="10" height="4" fill="#cbd5e1" />
        <rect x="2" y="9" width="3" height="2" fill="#2b3252" />
        <rect x="9" y="9" width="3" height="2" fill="#2b3252" />
        <rect x="4" y="6" width="1" height="3" fill="#334155" />
        <rect x="3" y="7" width="3" height="1" fill="#334155" />
        <rect x="9" y="6" width="1" height="1" fill="#ef4444" />
        <rect x="10" y="7" width="1" height="1" fill="#3b82f6" />
      </svg>
    );
  }
  return (
    <svg width={size} height={size} viewBox="0 0 14 14" shapeRendering="crispEdges" className={`shrink-0 ${className}`} aria-hidden="true">
      <rect x="1" y="2" width="12" height="4" fill="#6b3416" />
      <rect x="2" y="3" width="2" height="2" fill="#e05a3a" />
      <rect x="4" y="3" width="2" height="2" fill="#fff7e6" />
      <rect x="6" y="3" width="2" height="2" fill="#e05a3a" />
      <rect x="8" y="3" width="2" height="2" fill="#fff7e6" />
      <rect x="10" y="3" width="2" height="2" fill="#e05a3a" />
      <rect x="2" y="6" width="10" height="7" fill="#6b3416" />
      <rect x="3" y="7" width="8" height="5" fill="#f5e6c8" />
      <rect x="4" y="8" width="3" height="4" fill="#b46936" />
      <rect x="8" y="8" width="2" height="2" fill="#7dd3fc" />
    </svg>
  );
});

export const PixelShopTabIcon: React.FC<{
  tab: 'comida' | 'bano' | 'ropa' | 'muebles' | 'escenarios' | 'animaciones';
  size?: number;
}> = React.memo(({ tab, size = 16 }) => {
  if (tab === 'comida') return <FoodPixelIcon foodId="cherry" size={size} />;
  if (tab === 'bano') return <CareSupplyPixelIcon id="jabon_espuma" size={size} />;
  if (tab === 'ropa') {
    return (
      <svg width={size} height={size} viewBox="0 0 12 12" shapeRendering="crispEdges" className="shrink-0" aria-hidden="true">
        <rect x="3" y="2" width="6" height="8" fill="#1e3a8a" />
        <rect x="1" y="3" width="10" height="3" fill="#1e3a8a" />
        <rect x="4" y="3" width="4" height="6" fill="#60a5fa" />
        <rect x="2" y="4" width="8" height="2" fill="#93c5fd" />
      </svg>
    );
  }
  if (tab === 'muebles') {
    return (
      <svg width={size} height={size} viewBox="0 0 12 12" shapeRendering="crispEdges" className="shrink-0" aria-hidden="true">
        <rect x="3" y="1" width="6" height="5" fill="#5c361a" />
        <rect x="4" y="2" width="4" height="3" fill="#c08046" />
        <rect x="2" y="6" width="8" height="2" fill="#5c361a" />
        <rect x="3" y="6" width="6" height="1" fill="#d99b52" />
        <rect x="3" y="8" width="1" height="3" fill="#5c361a" />
        <rect x="8" y="8" width="1" height="3" fill="#5c361a" />
      </svg>
    );
  }
  if (tab === 'escenarios') {
    return (
      <svg width={size} height={size} viewBox="0 0 12 12" shapeRendering="crispEdges" className="shrink-0" aria-hidden="true">
        <rect x="3" y="1" width="6" height="10" fill="#1e40af" />
        <rect x="1" y="3" width="10" height="6" fill="#1e40af" />
        <rect x="2" y="2" width="8" height="8" fill="#38bdf8" />
        <rect x="3" y="3" width="3" height="3" fill="#4ade80" />
        <rect x="7" y="5" width="3" height="3" fill="#22c55e" />
      </svg>
    );
  }
  return (
    <svg width={size} height={size} viewBox="0 0 12 12" shapeRendering="crispEdges" className="shrink-0" aria-hidden="true">
      <rect x="5" y="1" width="2" height="10" fill="#d97706" />
      <rect x="1" y="5" width="10" height="2" fill="#d97706" />
      <rect x="5" y="2" width="2" height="8" fill="#fde047" />
      <rect x="2" y="5" width="8" height="2" fill="#fde047" />
      <rect x="5" y="5" width="2" height="2" fill="#ffffff" />
    </svg>
  );
});
