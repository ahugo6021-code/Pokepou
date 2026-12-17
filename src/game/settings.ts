export type GraphicsQuality = 'low' | 'medium' | 'high' | 'ultra';
export type ParticleQuality = 'off' | 'low' | 'medium' | 'high';
export type TouchScale = 'compact' | 'normal' | 'large';

export interface GameSettings {
  graphicsQuality: GraphicsQuality;
  particleQuality: ParticleQuality;
  screenShake: boolean;
  impactFlash: boolean;
  showFps: boolean;
  animatedLobbyBg: boolean;
  masterVolume: number; // 0..1
  musicVolume: number;  // 0..1
  sfxVolume: number;    // 0..1
  muted: boolean;
  touchMode: boolean;
  tacticalAimEnabled: boolean;
  damageNumbers: boolean;
  statusNotices: boolean;
  haptics: boolean;
  touchScale: TouchScale;
}

const SETTINGS_STORAGE_KEY = 'pokearena_settings_v1';

const isTouchDefault =
  typeof window !== 'undefined' &&
  ('ontouchstart' in window || navigator.maxTouchPoints > 0 || window.innerWidth < 900);

export function createDefaultSettings(): GameSettings {
  return {
    graphicsQuality: isTouchDefault ? 'medium' : 'high',
    particleQuality: isTouchDefault ? 'medium' : 'high',
    screenShake: true,
    impactFlash: true,
    showFps: false,
    animatedLobbyBg: true,
    masterVolume: 0.85,
    musicVolume: 0.75,
    sfxVolume: 0.85,
    muted: false,
    touchMode: isTouchDefault,
    tacticalAimEnabled: true,
    damageNumbers: true,
    statusNotices: true,
    haptics: isTouchDefault,
    touchScale: 'normal',
  };
}

function clamp01(val: unknown, fallback: number): number {
  if (typeof val !== 'number' || !Number.isFinite(val)) return fallback;
  return Math.max(0, Math.min(1, Math.round(val * 100) / 100));
}

export function sanitizeSettings(raw: unknown): GameSettings {
  const def = createDefaultSettings();
  if (!raw || typeof raw !== 'object') return def;
  const o = raw as Record<string, unknown>;

  const graphicsQuality: GraphicsQuality =
    o.graphicsQuality === 'low' ||
    o.graphicsQuality === 'medium' ||
    o.graphicsQuality === 'high' ||
    o.graphicsQuality === 'ultra'
      ? o.graphicsQuality
      : def.graphicsQuality;

  const particleQuality: ParticleQuality =
    o.particleQuality === 'off' ||
    o.particleQuality === 'low' ||
    o.particleQuality === 'medium' ||
    o.particleQuality === 'high'
      ? o.particleQuality
      : def.particleQuality;

  const touchScale: TouchScale =
    o.touchScale === 'compact' || o.touchScale === 'normal' || o.touchScale === 'large'
      ? o.touchScale
      : def.touchScale;

  return {
    graphicsQuality,
    particleQuality,
    screenShake: typeof o.screenShake === 'boolean' ? o.screenShake : def.screenShake,
    impactFlash: typeof o.impactFlash === 'boolean' ? o.impactFlash : def.impactFlash,
    showFps: typeof o.showFps === 'boolean' ? o.showFps : def.showFps,
    animatedLobbyBg: typeof o.animatedLobbyBg === 'boolean' ? o.animatedLobbyBg : def.animatedLobbyBg,
    masterVolume: clamp01(o.masterVolume, def.masterVolume),
    musicVolume: clamp01(o.musicVolume, def.musicVolume),
    sfxVolume: clamp01(o.sfxVolume, def.sfxVolume),
    muted: typeof o.muted === 'boolean' ? o.muted : def.muted,
    touchMode: typeof o.touchMode === 'boolean' ? o.touchMode : def.touchMode,
    tacticalAimEnabled:
      typeof o.tacticalAimEnabled === 'boolean' ? o.tacticalAimEnabled : def.tacticalAimEnabled,
    damageNumbers: typeof o.damageNumbers === 'boolean' ? o.damageNumbers : def.damageNumbers,
    statusNotices: typeof o.statusNotices === 'boolean' ? o.statusNotices : def.statusNotices,
    haptics: typeof o.haptics === 'boolean' ? o.haptics : def.haptics,
    touchScale,
  };
}

export function loadSettings(): GameSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return createDefaultSettings();
    return sanitizeSettings(JSON.parse(raw));
  } catch {
    return createDefaultSettings();
  }
}

export function saveSettings(settings: GameSettings): void {
  try {
    localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(sanitizeSettings(settings)));
  } catch {
    // Ignore storage quota errors
  }
}

export function getDprCapForQuality(q: GraphicsQuality): number {
  switch (q) {
    case 'low':
      return 0.9;
    case 'medium':
      return 1.0;
    case 'high':
      return 1.25;
    case 'ultra':
      return 1.5;
  }
}

export function getParticleScaleForQuality(q: ParticleQuality): { mult: number; max: number } {
  switch (q) {
    case 'off':
      return { mult: 0, max: 0 };
    case 'low':
      return { mult: 0.25, max: 55 };
    case 'medium':
      return { mult: 0.45, max: 110 };
    case 'high':
      return { mult: 0.68, max: 185 };
  }
}
