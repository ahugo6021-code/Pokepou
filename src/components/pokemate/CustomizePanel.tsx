import React, { useState } from 'react';
import {
  DECOR_CATALOG,
  FLOOR_CATALOG,
  FURNITURE_CATALOG,
  LIGHTING_META,
  ROOM_META,
  ROOM_ORDER,
  WALL_CATALOG,
} from '../../pokemate/catalog';
import { TONE_OPTIONS } from '../../pokemate/personality';
import type {
  ConversationTone,
  LightingId,
  PokemateSave,
  RoomId,
  TimeMode,
  WeatherKind,
} from '../../pokemate/types';
import { PWAInstallButton } from '../farm/PWAInstallButton';

interface CustomizePanelProps {
  save: PokemateSave;
  onChangeRoom: (room: RoomId) => void;
  onSelectWall: (wallId: string) => void;
  onSelectFloor: (floorId: string) => void;
  onSelectFurniture: (furnId: string) => void;
  onToggleDecor: (decorId: string) => void;
  onSelectLighting: (lightingId: LightingId) => void;
  onUpdatePetIdentity: (patch: {
    nickname?: string;
    tone?: ConversationTone;
    shiny?: boolean;
    spriteTint?: string;
  }) => void;
  onUpdateSettings: (patch: Partial<PokemateSave['settings']>) => void;
  onOpenPokemonSelector: () => void;
}

export const CustomizePanel: React.FC<CustomizePanelProps> = ({
  save,
  onChangeRoom,
  onSelectWall,
  onSelectFloor,
  onSelectFurniture,
  onToggleDecor,
  onSelectLighting,
  onUpdatePetIdentity,
  onUpdateSettings,
  onOpenPokemonSelector,
}) => {
  const [section, setSection] = useState<'paredes' | 'suelos' | 'muebles' | 'decor' | 'ambiente' | 'identidad'>('paredes');
  const [nickDraft, setNickDraft] = useState(save.pet.nickname);
  const [playerDraft, setPlayerDraft] = useState(save.settings.playerName);
  const roomCfg = save.rooms[save.currentRoom];

  return (
    <div className="flex flex-col h-full rounded-2xl border-[3px] border-[#0b1024] bg-[#141f42] shadow-[0_6px_0_#0b1024] overflow-hidden">
      {/* Top section tabs + room target */}
      <div className="px-3 py-2.5 bg-[#1b2957] border-b-[3px] border-[#0b1024] space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {[
              { id: 'paredes' as const, label: '🖼️ Paredes/Biomas' },
              { id: 'suelos' as const, label: '🟩 Suelos' },
              { id: 'muebles' as const, label: '🛋️ Muebles' },
              { id: 'decor' as const, label: '🏮 Decoración' },
              { id: 'ambiente' as const, label: '🌦️ Luz y Clima' },
              { id: 'identidad' as const, label: '🎭 Pokémon y Tú' },
            ].map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setSection(s.id)}
                className={`shrink-0 px-2.5 py-1.5 rounded-lg border-2 border-[#0b1024] font-arcade text-xs cursor-pointer ${
                  section === s.id
                    ? 'bg-[#ffd026] text-[#0b1024] shadow-[0_3px_0_#9a6f00]'
                    : 'bg-[#0e1736] text-slate-200 hover:bg-[#223266]'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>

        {section !== 'identidad' && (
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            <span className="text-[11px] text-slate-300 shrink-0 mr-1">Editando:</span>
            {ROOM_ORDER.map((rid) => (
              <button
                key={rid}
                type="button"
                onClick={() => onChangeRoom(rid)}
                className={`shrink-0 px-2 py-0.5 rounded border border-[#0b1024] text-xs font-arcade cursor-pointer ${
                  save.currentRoom === rid ? 'bg-[#38bdf8] text-[#0b1024]' : 'bg-[#0e1736] text-slate-300'
                }`}
              >
                {ROOM_META[rid].emoji} {ROOM_META[rid].shortName}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="flex-1 overflow-y-auto p-3">
        {section === 'paredes' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {WALL_CATALOG.map((w) => {
              const owned = w.price === 0 || save.inventory.ownedWalls.includes(w.id);
              const active = roomCfg.wallId === w.id;
              return (
                <div key={w.id} className={`p-3 rounded-xl border-2 ${active ? 'border-[#ffd026] bg-[#243978]' : 'border-[#0b1024] bg-[#1b2957]'}`}>
                  <div className="h-10 rounded-lg border-2 border-[#0b1024] mb-2" style={{ background: `linear-gradient(90deg, ${w.previewColor} 70%, ${w.accentColor} 70%)` }} />
                  <h3 className="font-arcade text-sm text-white">{w.name}</h3>
                  <p className="text-[11px] text-slate-300 mt-0.5">{w.description}</p>
                  <button
                    type="button"
                    disabled={!owned && save.coins < w.price}
                    onClick={() => onSelectWall(w.id)}
                    className={`mt-2 w-full py-1.5 rounded-lg border-2 border-[#0b1024] font-arcade text-xs cursor-pointer disabled:opacity-45 ${
                      active ? 'bg-[#52e06b] text-[#0b1024]' : owned ? 'bg-[#38bdf8] text-[#0b1024]' : 'bg-[#ffd026] text-[#0b1024]'
                    }`}
                  >
                    {active ? '✓ Activo' : owned ? 'Aplicar' : `Comprar (${w.price}🪙)`}
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {section === 'suelos' && (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
            {FLOOR_CATALOG.map((f) => {
              const owned = f.price === 0 || save.inventory.ownedFloors.includes(f.id);
              const active = roomCfg.floorId === f.id;
              return (
                <div key={f.id} className={`p-2.5 rounded-xl border-2 ${active ? 'border-[#ffd026] bg-[#243978]' : 'border-[#0b1024] bg-[#1b2957]'}`}>
                  <div className="h-10 rounded-lg border-2 border-[#0b1024] mb-2" style={{ background: `repeating-linear-gradient(45deg, ${f.baseColor}, ${f.baseColor} 10px, ${f.altColor} 10px, ${f.altColor} 20px)` }} />
                  <h3 className="font-arcade text-xs text-white truncate">{f.name}</h3>
                  <button
                    type="button"
                    disabled={!owned && save.coins < f.price}
                    onClick={() => onSelectFloor(f.id)}
                    className={`mt-2 w-full py-1.5 rounded-lg border-2 border-[#0b1024] font-arcade text-xs cursor-pointer disabled:opacity-45 ${
                      active ? 'bg-[#52e06b] text-[#0b1024]' : owned ? 'bg-[#38bdf8] text-[#0b1024]' : 'bg-[#ffd026] text-[#0b1024]'
                    }`}
                  >
                    {active ? '✓ Activo' : owned ? 'Usar' : `${f.price}🪙`}
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {section === 'muebles' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            {FURNITURE_CATALOG.map((fu) => {
              const owned = fu.price === 0 || save.inventory.ownedFurniture.includes(fu.id);
              const active = roomCfg.furnitureId === fu.id;
              return (
                <div key={fu.id} className={`p-3 rounded-xl border-2 flex flex-col justify-between ${active ? 'border-[#ffd026] bg-[#243978]' : 'border-[#0b1024] bg-[#1b2957]'}`}>
                  <div>
                    <div className="h-8 rounded-lg border-2 border-[#0b1024] mb-2" style={{ background: `linear-gradient(90deg, ${fu.primaryHex} 65%, ${fu.secondaryHex} 65%)` }} />
                    <h3 className="font-arcade text-sm text-white">{fu.name}</h3>
                    <p className="text-[11px] text-slate-300 mt-0.5">{fu.description}</p>
                  </div>
                  <button
                    type="button"
                    disabled={!owned && save.coins < fu.price}
                    onClick={() => onSelectFurniture(fu.id)}
                    className={`mt-2 w-full py-1.5 rounded-lg border-2 border-[#0b1024] font-arcade text-xs cursor-pointer disabled:opacity-45 ${
                      active ? 'bg-[#52e06b] text-[#0b1024]' : owned ? 'bg-[#38bdf8] text-[#0b1024]' : 'bg-[#ffd026] text-[#0b1024]'
                    }`}
                  >
                    {active ? '✓ Colocado' : owned ? 'Colocar' : `Comprar (${fu.price}🪙)`}
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {section === 'decor' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {DECOR_CATALOG.map((d) => {
              const owned = d.price === 0 || save.inventory.ownedDecor.includes(d.id);
              const placed = roomCfg.decorIds.includes(d.id);
              return (
                <div key={d.id} className={`p-3 rounded-xl border-2 flex flex-col justify-between ${placed ? 'border-[#ffd026] bg-[#243978]' : 'border-[#0b1024] bg-[#1b2957]'}`}>
                  <div>
                    <h3 className="font-arcade text-sm text-white">{d.name}</h3>
                    <p className="text-[11px] text-slate-300 mt-0.5">{d.description}</p>
                  </div>
                  <button
                    type="button"
                    disabled={!owned && save.coins < d.price}
                    onClick={() => onToggleDecor(d.id)}
                    className={`mt-2.5 w-full py-1.5 rounded-lg border-2 border-[#0b1024] font-arcade text-xs cursor-pointer disabled:opacity-45 ${
                      placed ? 'bg-rose-500 text-white' : owned ? 'bg-[#52e06b] text-[#0b1024]' : 'bg-[#ffd026] text-[#0b1024]'
                    }`}
                  >
                    {placed ? 'Quitar de la sala' : owned ? 'Poner en la sala' : `Comprar (${d.price}🪙)`}
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {section === 'ambiente' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="p-3.5 rounded-xl border-2 border-[#0b1024] bg-[#1b2957] space-y-2">
              <h3 className="font-arcade text-sm text-[#ffd026]">💡 Iluminación de {ROOM_META[save.currentRoom].shortName}</h3>
              <div className="grid grid-cols-2 gap-2">
                {(Object.keys(LIGHTING_META) as LightingId[]).map((lid) => {
                  const meta = LIGHTING_META[lid];
                  const active = roomCfg.lightingId === lid;
                  return (
                    <button
                      key={lid}
                      type="button"
                      onClick={() => onSelectLighting(lid)}
                      className={`px-2.5 py-2 rounded-lg border-2 border-[#0b1024] font-arcade text-xs cursor-pointer ${
                        active ? 'bg-[#ffd026] text-[#0b1024]' : 'bg-[#0e1736] text-slate-200'
                      }`}
                    >
                      {meta.badge} {meta.name}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="p-3.5 rounded-xl border-2 border-[#0b1024] bg-[#1b2957] space-y-3">
              <div>
                <h3 className="font-arcade text-sm text-sky-300 mb-1.5">🕒 Hora del Mundo</h3>
                <div className="grid grid-cols-4 gap-1.5">
                  {(['auto', 'dia', 'atardecer', 'noche'] as TimeMode[]).map((tm) => (
                    <button
                      key={tm}
                      type="button"
                      onClick={() => onUpdateSettings({ timeMode: tm })}
                      className={`py-1.5 rounded-lg border-2 border-[#0b1024] font-arcade text-xs capitalize cursor-pointer ${
                        save.settings.timeMode === tm ? 'bg-[#38bdf8] text-[#0b1024]' : 'bg-[#0e1736] text-slate-200'
                      }`}
                    >
                      {tm}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="font-arcade text-sm text-emerald-300 mb-1.5">🌦️ Clima del Exterior</h3>
                <div className="grid grid-cols-4 gap-1.5">
                  {(
                    [
                      { id: 'soleado', label: '☀️ Sol' },
                      { id: 'lluvia', label: '🌧️ Lluvia' },
                      { id: 'nieve', label: '❄️ Nieve' },
                      { id: 'brisa', label: '🍃 Brisa' },
                    ] as Array<{ id: WeatherKind; label: string }>
                  ).map((w) => (
                    <button
                      key={w.id}
                      type="button"
                      onClick={() => onUpdateSettings({ weather: w.id })}
                      className={`py-1.5 rounded-lg border-2 border-[#0b1024] font-arcade text-xs cursor-pointer ${
                        save.settings.weather === w.id ? 'bg-[#52e06b] text-[#0b1024]' : 'bg-[#0e1736] text-slate-200'
                      }`}
                    >
                      {w.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="font-arcade text-sm text-pink-300 mb-1.5">🎨 Filtro Visual</h3>
                <div className="grid grid-cols-5 gap-1.5">
                  {(['none', 'warm', 'retro', 'vivid', 'pastel'] as const).map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => onUpdateSettings({ tintFilter: f })}
                      className={`py-1 rounded-lg border-2 border-[#0b1024] font-arcade text-[11px] capitalize cursor-pointer ${
                        save.settings.tintFilter === f ? 'bg-[#f472b6] text-[#0b1024]' : 'bg-[#0e1736] text-slate-200'
                      }`}
                    >
                      {f === 'none' ? 'Original' : f}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {section === 'identidad' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="p-3.5 rounded-xl border-2 border-[#0b1024] bg-[#1b2957] space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-arcade text-sm text-[#ffd026]">🐾 Tu Pokémon Protagonista</h3>
                <button
                  type="button"
                  onClick={onOpenPokemonSelector}
                  className="px-2.5 py-1 rounded-lg border-2 border-[#0b1024] bg-[#ffd026] text-[#0b1024] font-arcade text-xs cursor-pointer"
                >
                  Cambiar Pokémon (1025)
                </button>
              </div>
              <div>
                <label className="text-xs text-slate-300 block mb-1">Apodo del Pokémon</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    maxLength={24}
                    value={nickDraft}
                    onChange={(e) => setNickDraft(e.target.value)}
                    className="flex-1 bg-[#0e1736] border-2 border-[#0b1024] rounded-lg px-2.5 py-1.5 text-sm text-white"
                  />
                  <button
                    type="button"
                    onClick={() => nickDraft.trim() && onUpdatePetIdentity({ nickname: nickDraft.trim() })}
                    className="px-3 py-1.5 rounded-lg border-2 border-[#0b1024] bg-[#52e06b] text-[#0b1024] font-arcade text-xs cursor-pointer"
                  >
                    Guardar
                  </button>
                </div>
              </div>

              <div>
                <label className="text-xs text-slate-300 block mb-1.5">Tono conversacional en Chat IA</label>
                <div className="grid grid-cols-2 gap-1.5">
                  {TONE_OPTIONS.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => onUpdatePetIdentity({ tone: t.id })}
                      className={`p-2 rounded-lg border-2 border-[#0b1024] text-left cursor-pointer ${
                        save.pet.tone === t.id ? 'bg-[#ffd026] text-[#0b1024]' : 'bg-[#0e1736] text-slate-200'
                      }`}
                    >
                      <div className="font-arcade text-xs">{t.emoji} {t.label}</div>
                      <div className="text-[10px] opacity-80">{t.desc}</div>
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => onUpdatePetIdentity({ shiny: !save.pet.shiny })}
                  className={`px-3 py-1.5 rounded-lg border-2 border-[#0b1024] font-arcade text-xs cursor-pointer ${
                    save.pet.shiny ? 'bg-[#ffd026] text-[#0b1024]' : 'bg-[#0e1736] text-slate-200'
                  }`}
                >
                  ✨ Variante Variocolor (Shiny): {save.pet.shiny ? 'Sí' : 'No'}
                </button>
                <select
                  value={save.pet.spriteTint}
                  onChange={(e) => onUpdatePetIdentity({ spriteTint: e.target.value })}
                  className="bg-[#0e1736] border-2 border-[#0b1024] rounded-lg px-2 py-1.5 text-xs text-white"
                >
                  <option value="none">Color Sprite: Normal</option>
                  <option value="warm">Matiz Cálido</option>
                  <option value="cool">Matiz Frío</option>
                  <option value="pastel">Matiz Pastel</option>
                </select>
              </div>
            </div>

            <div className="p-3.5 rounded-xl border-2 border-[#0b1024] bg-[#1b2957] space-y-3">
              <h3 className="font-arcade text-sm text-sky-300">👤 Tu Perfil y Preferencias</h3>
              <div>
                <label className="text-xs text-slate-300 block mb-1">Tu nombre (el Pokémon te llamará así)</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    maxLength={22}
                    value={playerDraft}
                    onChange={(e) => setPlayerDraft(e.target.value)}
                    className="flex-1 bg-[#0e1736] border-2 border-[#0b1024] rounded-lg px-2.5 py-1.5 text-sm text-white"
                  />
                  <button
                    type="button"
                    onClick={() => playerDraft.trim() && onUpdateSettings({ playerName: playerDraft.trim() })}
                    className="px-3 py-1.5 rounded-lg border-2 border-[#0b1024] bg-[#38bdf8] text-[#0b1024] font-arcade text-xs cursor-pointer"
                  >
                    Guardar
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => onUpdateSettings({ soundEnabled: !save.settings.soundEnabled })}
                  className={`py-2 rounded-lg border-2 border-[#0b1024] font-arcade text-xs cursor-pointer ${
                    save.settings.soundEnabled ? 'bg-[#52e06b] text-[#0b1024]' : 'bg-[#0e1736] text-slate-300'
                  }`}
                >
                  🔊 Efectos: {save.settings.soundEnabled ? 'ON' : 'OFF'}
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateSettings({ musicEnabled: !save.settings.musicEnabled })}
                  className={`py-2 rounded-lg border-2 border-[#0b1024] font-arcade text-xs cursor-pointer ${
                    save.settings.musicEnabled ? 'bg-[#ffd026] text-[#0b1024]' : 'bg-[#0e1736] text-slate-300'
                  }`}
                >
                  🎵 Música suave: {save.settings.musicEnabled ? 'ON' : 'OFF'}
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateSettings({ ttsEnabled: !save.settings.ttsEnabled })}
                  className={`col-span-2 py-2 rounded-lg border-2 border-[#0b1024] font-arcade text-xs cursor-pointer ${
                    save.settings.ttsEnabled ? 'bg-[#38bdf8] text-[#0b1024]' : 'bg-[#0e1736] text-slate-300'
                  }`}
                >
                  🗣️ Voz hablada en Chat IA: {save.settings.ttsEnabled ? 'Activada' : 'Desactivada'}
                </button>
              </div>

              <div>
                <div className="flex justify-between text-xs text-slate-300">
                  <span>Velocidad de voz (TTS)</span>
                  <span className="font-num text-[#ffd026]">{save.settings.ttsRate.toFixed(2)}x</span>
                </div>
                <input
                  type="range"
                  min={80}
                  max={130}
                  value={Math.round(save.settings.ttsRate * 100)}
                  onChange={(e) => onUpdateSettings({ ttsRate: Number(e.target.value) / 100 })}
                  className="w-full accent-[#38bdf8]"
                />
              </div>

              <div className="pt-1 flex items-center justify-between gap-2">
                <span className="text-xs text-slate-300">Instalar como App en tu móvil:</span>
                <PWAInstallButton />
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
