import React from 'react';
import { Castle, Swords, Users } from 'lucide-react';

export interface ModeVisualMeta {
  accentHex: string;
  badgeClass: string;
  iconClass: string;
  Icon: React.ComponentType<{ className?: string }>;
}

export function getModeVisualMeta(modeId: string): ModeVisualMeta {
  switch (modeId) {
    case 'tower':
      return {
        accentHex: '#c084fc',
        badgeClass: 'bg-violet-500/20 border-violet-400/45',
        iconClass: 'text-violet-300',
        Icon: Castle,
      };
    case 'mp_pvp':
      return {
        accentHex: '#818cf8',
        badgeClass: 'bg-indigo-500/20 border-indigo-400/50',
        iconClass: 'text-indigo-300',
        Icon: Swords,
      };
    case 'mp_coop':
      return {
        accentHex: '#34d399',
        badgeClass: 'bg-emerald-500/20 border-emerald-400/50',
        iconClass: 'text-emerald-300',
        Icon: Users,
      };
    case 'trainer4v4':
    default:
      return {
        accentHex: '#f43f5e',
        badgeClass: 'bg-rose-500/20 border-rose-400/45',
        iconClass: 'text-rose-300',
        Icon: Swords,
      };
  }
}

export const GameModeIcon: React.FC<{
  modeId: string;
  sizeClass?: string;
  iconSizeClass?: string;
}> = ({ modeId, sizeClass = 'w-8 h-8', iconSizeClass = 'w-4 h-4' }) => {
  const meta = getModeVisualMeta(modeId);
  const { Icon } = meta;
  return (
    <div
      className={`${sizeClass} rounded-lg border flex items-center justify-center shrink-0 ${meta.badgeClass}`}
    >
      <Icon className={`${iconSizeClass} ${meta.iconClass}`} />
    </div>
  );
};
