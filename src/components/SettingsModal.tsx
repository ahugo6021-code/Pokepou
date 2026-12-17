import React, { useState } from 'react';
import {
  Check,
  Cloud,
  CloudOff,
  Gamepad2,
  Loader2,
  LogOut,
  Monitor,
  RotateCcw,
  Settings,
  Sparkles,
  UserRound,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import { sfx } from '../game/audio';
import { detectUserProvider, type AuthActionResult } from '../game/firebase';
import {
  createDefaultSettings,
  type GameSettings,
  type GraphicsQuality,
  type ParticleQuality,
  type TouchScale,
} from '../game/settings';

type SettingsTab = 'graphics' | 'audio' | 'gameplay' | 'account';

interface SettingsModalProps {
  settings: GameSettings;
  user: User | null;
  cloudSyncStatus: 'idle' | 'syncing' | 'saved' | 'error';
  onUpdateSettings: (patch: Partial<GameSettings>) => void;
  onResetSettings: () => void;
  onSignInGoogle: () => Promise<AuthActionResult>;
  onSignInApple: () => Promise<AuthActionResult>;
  onSignOut: () => Promise<void>;
  onForceCloudSync: () => Promise<void>;
  onClose: () => void;
}

const ToggleRow: React.FC<{
  label: string;
  desc: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}> = ({ label, desc, checked, onChange }) => (
  <button
    type="button"
    onClick={() => {
      sfx.uiClick();
      onChange(!checked);
    }}
    className="w-full pv-card px-3 py-2.5 flex items-center justify-between gap-3 text-left cursor-pointer"
  >
    <div className="min-w-0">
      <div className="text-xs font-bold text-slate-100">{label}</div>
      <div className="text-[11px] text-slate-400 leading-snug">{desc}</div>
    </div>
    <span
      className={`w-10 h-5 rounded-full transition-colors p-0.5 flex items-center shrink-0 ${
        checked ? 'bg-amber-500 justify-end' : 'bg-white/15 justify-start'
      }`}
    >
      <span className="w-4 h-4 rounded-full bg-white shadow" />
    </span>
  </button>
);

const SegmentRow = <T extends string>({
  label,
  desc,
  value,
  options,
  onChange,
}: {
  label: string;
  desc: string;
  value: T;
  options: Array<{ value: T; label: string }>;
  onChange: (next: T) => void;
}) => (
  <div className="pv-card px-3 py-2.5 space-y-2">
    <div>
      <div className="text-xs font-bold text-slate-100">{label}</div>
      <div className="text-[11px] text-slate-400">{desc}</div>
    </div>
    <div className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}>
      {options.map((opt) => {
        const active = value === opt.value;
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => {
              sfx.uiClick();
              onChange(opt.value);
            }}
            className={`py-1.5 px-2 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
              active
                ? 'bg-amber-500/25 border border-amber-400/60 text-amber-200'
                : 'bg-white/5 border border-white/10 text-slate-300 hover:bg-white/10'
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  </div>
);

const VolumeSlider: React.FC<{
  label: string;
  value: number;
  disabled?: boolean;
  onChange: (v: number) => void;
}> = ({ label, value, disabled, onChange }) => {
  const pct = Math.round(value * 100);
  return (
    <div className={`pv-card px-3 py-2.5 space-y-1.5 ${disabled ? 'opacity-50' : ''}`}>
      <div className="flex items-center justify-between text-xs">
        <span className="font-bold text-slate-100">{label}</span>
        <span className="font-num font-bold text-amber-300">{pct}%</span>
      </div>
      <input
        type="range"
        min={0}
        max={100}
        step={1}
        disabled={disabled}
        value={pct}
        onChange={(e) => onChange(Number(e.target.value) / 100)}
        className="w-full accent-amber-400 cursor-pointer h-1.5 rounded-lg bg-white/15"
      />
    </div>
  );
};

export const SettingsModal: React.FC<SettingsModalProps> = ({
  settings,
  user,
  cloudSyncStatus,
  onUpdateSettings,
  onResetSettings,
  onSignInGoogle,
  onSignInApple,
  onSignOut,
  onForceCloudSync,
  onClose,
}) => {
  const [tab, setTab] = useState<SettingsTab>('graphics');
  const [authBusy, setAuthBusy] = useState<'google' | 'apple' | 'signout' | 'sync' | null>(null);
  const [authFeedback, setAuthFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  const provider = detectUserProvider(user);

  const handleLink = async (which: 'google' | 'apple') => {
    if (authBusy) return;
    sfx.uiClick();
    setAuthFeedback(null);
    setAuthBusy(which);
    const res = which === 'google' ? await onSignInGoogle() : await onSignInApple();
    setAuthBusy(null);
    if (res.ok) {
      setAuthFeedback({ kind: 'ok', text: 'Cuenta vinculada y progreso sincronizado en la nube.' });
    } else if (res.error) {
      setAuthFeedback({ kind: 'err', text: res.error });
    }
  };

  const handleLogout = async () => {
    if (authBusy) return;
    sfx.uiClick();
    setAuthFeedback(null);
    setAuthBusy('signout');
    try {
      await onSignOut();
      setAuthFeedback({ kind: 'ok', text: 'Sesión cerrada. Sigues jugando con guardado local.' });
    } finally {
      setAuthBusy(null);
    }
  };

  const handleManualSync = async () => {
    if (authBusy || !user) return;
    sfx.uiClick();
    setAuthFeedback(null);
    setAuthBusy('sync');
    try {
      await onForceCloudSync();
      setAuthFeedback({ kind: 'ok', text: 'Progreso guardado en la nube correctamente.' });
    } catch {
      setAuthFeedback({ kind: 'err', text: 'No se pudo sincronizar ahora. Inténtalo de nuevo.' });
    } finally {
      setAuthBusy(null);
    }
  };

  const tabs: Array<{ id: SettingsTab; label: string; icon: React.ReactNode }> = [
    { id: 'graphics', label: 'Gráficos', icon: <Monitor className="w-3.5 h-3.5" /> },
    { id: 'audio', label: 'Sonido', icon: <Volume2 className="w-3.5 h-3.5" /> },
    { id: 'gameplay', label: 'Calidad de vida', icon: <Gamepad2 className="w-3.5 h-3.5" /> },
    { id: 'account', label: 'Cuenta', icon: <UserRound className="w-3.5 h-3.5" /> },
  ];

  return (
    <div className="pv-panel pv-sheet w-full max-w-xl max-h-[88dvh] flex flex-col gap-3">
      {/* Header */}
      <div className="flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-amber-500/20 border border-amber-400/40 flex items-center justify-center">
            <Settings className="w-4 h-4 text-amber-300" />
          </div>
          <div>
            <h2 className="font-display text-base font-bold text-slate-50 leading-tight">Ajustes</h2>
            <p className="text-[11px] text-slate-400">Gráficos, partículas, audio, calidad de vida y cuenta</p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="pv-icon pv-btn"
          aria-label="Cerrar ajustes"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Tabs */}
      <div className="grid grid-cols-4 gap-1.5 shrink-0">
        {tabs.map((t) => {
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                sfx.uiClick();
                setTab(t.id);
              }}
              className={`py-2 px-2 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                active
                  ? 'bg-amber-500/20 border border-amber-400/55 text-amber-200'
                  : 'bg-white/5 border border-white/10 text-slate-300 hover:bg-white/10'
              }`}
            >
              {t.icon}
              <span className="truncate">{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* Content */}
      <div className="flex-1 min-h-0 overflow-y-auto pr-0.5 space-y-2.5">
        {tab === 'graphics' && (
          <>
            <SegmentRow<GraphicsQuality>
              label="Calidad gráfica"
              desc="Ajusta la nitidez del lienzo (resolución DPR) y efectos visuales del estadio."
              value={settings.graphicsQuality}
              options={[
                { value: 'low', label: 'Baja' },
                { value: 'medium', label: 'Media' },
                { value: 'high', label: 'Alta' },
                { value: 'ultra', label: 'Ultra' },
              ]}
              onChange={(graphicsQuality) => onUpdateSettings({ graphicsQuality })}
            />

            <SegmentRow<ParticleQuality>
              label="Partículas y efectos"
              desc="Controla la cantidad de chispas, llamas, hojas y explosiones en combate."
              value={settings.particleQuality}
              options={[
                { value: 'off', label: 'Ninguna' },
                { value: 'low', label: 'Bajas' },
                { value: 'medium', label: 'Medias' },
                { value: 'high', label: 'Altas' },
              ]}
              onChange={(particleQuality) => onUpdateSettings({ particleQuality })}
            />

            <ToggleRow
              label="Sacudida de cámara"
              desc="Vibración visual del estadio al recibir o conectar golpes fuertes."
              checked={settings.screenShake}
              onChange={(screenShake) => onUpdateSettings({ screenShake })}
            />

            <ToggleRow
              label="Flashes de impacto y Ultimate"
              desc="Destellos luminosos y oscurecimiento dramático al lanzar ataques definitivos."
              checked={settings.impactFlash}
              onChange={(impactFlash) => onUpdateSettings({ impactFlash })}
            />

            <ToggleRow
              label="Batalla animada en el menú"
              desc="Desactívalo para ahorrar batería y mejorar rendimiento en dispositivos antiguos."
              checked={settings.animatedLobbyBg}
              onChange={(animatedLobbyBg) => onUpdateSettings({ animatedLobbyBg })}
            />

            <ToggleRow
              label="Mostrar contador de FPS"
              desc="Muestra los fotogramas por segundo en una esquina discreta."
              checked={settings.showFps}
              onChange={(showFps) => onUpdateSettings({ showFps })}
            />
          </>
        )}

        {tab === 'audio' && (
          <>
            <ToggleRow
              label="Silenciar todo el sonido"
              desc="Apaga al instante tanto la música como los efectos de combate."
              checked={settings.muted}
              onChange={(muted) => onUpdateSettings({ muted })}
            />

            <VolumeSlider
              label="Volumen general"
              value={settings.masterVolume}
              disabled={settings.muted}
              onChange={(masterVolume) => onUpdateSettings({ masterVolume })}
            />

            <VolumeSlider
              label="Música (Menú y Combate)"
              value={settings.musicVolume}
              disabled={settings.muted}
              onChange={(musicVolume) => onUpdateSettings({ musicVolume })}
            />

            <VolumeSlider
              label="Efectos de sonido (SFX)"
              value={settings.sfxVolume}
              disabled={settings.muted}
              onChange={(sfxVolume) => onUpdateSettings({ sfxVolume })}
            />

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  if (settings.muted) onUpdateSettings({ muted: false });
                  sfx.coinPurchase();
                }}
                className="pv-btn px-3 py-2 text-xs font-bold text-amber-200 flex items-center gap-1.5 cursor-pointer"
              >
                {settings.muted ? <VolumeX className="w-3.5 h-3.5" /> : <Sparkles className="w-3.5 h-3.5" />}
                <span>Probar efectos</span>
              </button>
            </div>
          </>
        )}

        {tab === 'gameplay' && (
          <>
            <ToggleRow
              label="Controles táctiles en pantalla"
              desc="Muestra joystick virtual y botones de ataque táctiles durante la batalla."
              checked={settings.touchMode}
              onChange={(touchMode) => onUpdateSettings({ touchMode })}
            />

            <SegmentRow<TouchScale>
              label="Tamaño de controles táctiles"
              desc="Ajusta el tamaño del joystick y botones de habilidad en móvil o tablet."
              value={settings.touchScale}
              options={[
                { value: 'compact', label: 'Compacto' },
                { value: 'normal', label: 'Normal' },
                { value: 'large', label: 'Grande' },
              ]}
              onChange={(touchScale) => onUpdateSettings({ touchScale })}
            />

            <ToggleRow
              label="Mira táctica de habilidades"
              desc="Muestra la trayectoria y alcance al mantener pulsado un ataque."
              checked={settings.tacticalAimEnabled}
              onChange={(tacticalAimEnabled) => onUpdateSettings({ tacticalAimEnabled })}
            />

            <ToggleRow
              label="Números de daño flotantes"
              desc="Muestra daño, críticos y avisos de eficacia sobre los Pokémon en combate."
              checked={settings.damageNumbers}
              onChange={(damageNumbers) => onUpdateSettings({ damageNumbers })}
            />

            <ToggleRow
              label="Avisos de buffos y debufos"
              desc="Muestra los indicadores de mejoras y estados alterados de tu Pokémon."
              checked={settings.statusNotices}
              onChange={(statusNotices) => onUpdateSettings({ statusNotices })}
            />

            <ToggleRow
              label="Vibración háptica"
              desc="Pequeña vibración en móvil al hacer Dash, impactos fuertes o K.O."
              checked={settings.haptics}
              onChange={(haptics) => onUpdateSettings({ haptics })}
            />

            <div className="pt-1 flex justify-end">
              <button
                type="button"
                onClick={() => {
                  sfx.uiClick();
                  onResetSettings();
                  void createDefaultSettings();
                }}
                className="pv-btn px-3 py-2 text-xs font-semibold text-slate-300 hover:text-white flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Restablecer ajustes por defecto</span>
              </button>
            </div>
          </>
        )}

        {tab === 'account' && (
          <div className="space-y-3">
            <div className="pv-card p-3.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border ${
                    user
                      ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-300'
                      : 'bg-slate-500/15 border-white/15 text-slate-300'
                  }`}
                >
                  {user ? <Cloud className="w-5 h-5" /> : <CloudOff className="w-5 h-5" />}
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-bold text-slate-100 truncate">
                    {user
                      ? user.displayName || (provider === 'apple' ? 'Cuenta de Apple' : 'Cuenta de Google')
                      : 'Modo Invitado'}
                  </div>
                  <div className="text-[11px] text-slate-400">
                    {user
                      ? provider === 'apple'
                        ? 'Vinculado con Apple · Guardado en la nube'
                        : 'Vinculado con Google · Guardado en la nube'
                      : 'Progreso guardado solo en este dispositivo'}
                  </div>
                </div>
              </div>

              {user && (
                <span
                  className={`px-2 py-1 rounded-lg text-[10px] font-bold shrink-0 flex items-center gap-1 ${
                    cloudSyncStatus === 'syncing'
                      ? 'bg-sky-500/20 text-sky-200 border border-sky-400/40'
                      : cloudSyncStatus === 'error'
                      ? 'bg-rose-500/20 text-rose-200 border border-rose-400/40'
                      : 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/40'
                  }`}
                >
                  {cloudSyncStatus === 'syncing' ? (
                    <>
                      <Loader2 className="w-3 h-3 animate-spin" />
                      <span>Guardando</span>
                    </>
                  ) : cloudSyncStatus === 'error' ? (
                    <span>Error sync</span>
                  ) : (
                    <>
                      <Check className="w-3 h-3" />
                      <span>Sincronizado</span>
                    </>
                  )}
                </span>
              )}
            </div>

            {!user ? (
              <div className="space-y-2">
                <p className="text-[11px] text-slate-300 leading-relaxed px-0.5">
                  Vincula ahora tu partida de invitado para subir tu equipo, monedas, Estrellas y récord a la nube sin perder nada:
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={authBusy !== null}
                    onClick={() => handleLink('google')}
                    className="h-10 px-3 rounded-xl bg-white hover:bg-slate-100 text-slate-900 font-bold text-xs flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                  >
                    {authBusy === 'google' && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    <span>Vincular con Google</span>
                  </button>
                  <button
                    type="button"
                    disabled={authBusy !== null}
                    onClick={() => handleLink('apple')}
                    className="h-10 px-3 rounded-xl bg-slate-950 hover:bg-black text-white border border-white/25 font-bold text-xs flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                  >
                    {authBusy === 'apple' && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    <span>Vincular con Apple</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={authBusy !== null}
                  onClick={handleManualSync}
                  className="pv-btn h-10 px-3 text-xs font-bold text-sky-200 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                >
                  {authBusy === 'sync' ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Cloud className="w-3.5 h-3.5" />
                  )}
                  <span>Guardar ahora en la nube</span>
                </button>
                <button
                  type="button"
                  disabled={authBusy !== null}
                  onClick={handleLogout}
                  className="pv-btn h-10 px-3 text-xs font-bold text-rose-300 hover:text-rose-200 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                >
                  {authBusy === 'signout' ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <LogOut className="w-3.5 h-3.5" />
                  )}
                  <span>Cerrar sesión</span>
                </button>
              </div>
            )}

            {authFeedback && (
              <div
                className={`rounded-xl px-3 py-2 text-[11px] leading-relaxed border ${
                  authFeedback.kind === 'ok'
                    ? 'bg-emerald-500/15 border-emerald-400/35 text-emerald-200'
                    : 'bg-rose-500/15 border-rose-400/35 text-rose-200'
                }`}
              >
                {authFeedback.text}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
