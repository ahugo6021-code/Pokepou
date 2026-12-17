import React, { useEffect, useState } from 'react';
import {
  Check,
  Edit3,
  Heart,
  MapPin,
  Moon,
  Sparkles,
  Smile,
  Utensils,
  X,
} from 'lucide-react';
import { getEvolutionTargets } from '../../game/evolutions';
import { getPortraitUrl, POKEDEX_MAP, TYPES } from '../../game/pokedex';
import { FoodPixelIcon } from '../../sanctuary/FoodPixelIcon';
import { FOOD_CATEGORY_LABELS, FOOD_MAP, FOODS } from '../../sanctuary/foods';
import {
  BEHAVIOR_LABELS,
  generateCreatureThought,
  getLifeStage,
  getTimePhase,
  HABITAT_LIST,
  HABITATS_META,
  MOOD_META,
  PERSONALITIES,
} from '../../sanctuary/speciesMeta';
import type { HabitatId, SanctuaryCreature, WeatherKind } from '../../sanctuary/types';

interface CreatureInspectorProps {
  creature: SanctuaryCreature;
  inventory: Record<string, number>;
  weather: WeatherKind;
  gameHours: number;
  canRelease: boolean;
  onClose: () => void;
  onRename: (name: string) => void;
  onPet: () => void;
  onPlay: () => void;
  onRest: () => void;
  onFeed: (foodId: string) => void;
  onMoveHabitat: (habitatId: HabitatId) => void;
  onEvolve: () => void;
  onRelease: () => void;
}

function getPokeApiArtUrl(dex: number, isShiny: boolean): string {
  return `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${
    isShiny ? 'shiny/' : ''
  }${dex}.png`;
}

const MeterRow: React.FC<{
  label: string;
  value: number;
  statusText: string;
  barClass: string;
}> = ({ label, value, statusText, barClass }) => {
  const pct = Math.max(0, Math.min(100, Math.round(value)));
  return (
    <div className="space-y-1">
      <div className="flex items-baseline justify-between text-xs">
        <span className="font-medium text-stone-200">{label}</span>
        <span className="font-num tabular-nums text-stone-400">
          {pct}% · {statusText}
        </span>
      </div>
      <div className="h-2 w-full rounded-full bg-white/10 overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-200 ${barClass}`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
};

export const CreatureInspector: React.FC<CreatureInspectorProps> = ({
  creature,
  inventory,
  weather,
  gameHours,
  canRelease,
  onClose,
  onRename,
  onPet,
  onPlay,
  onRest,
  onFeed,
  onMoveHabitat,
  onEvolve,
  onRelease,
}) => {
  const sp = POKEDEX_MAP.get(creature.dex);
  const personality = PERSONALITIES[creature.personality];
  const mood = MOOD_META[creature.mood];
  const favFood = FOOD_MAP.get(creature.favoriteFoodId);
  const prefHab = HABITATS_META[creature.preferredHabitat];
  const currHab = HABITATS_META[creature.assignedHabitat];
  const phase = getTimePhase(gameHours);
  const thought = generateCreatureThought(creature, weather, phase);
  const evoTargets = getEvolutionTargets(creature.dex);
  const canEvolve = evoTargets.length > 0 && creature.bond >= 80;

  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState(creature.nickname);
  const [showFoodTray, setShowFoodTray] = useState(false);
  const [confirmRelease, setConfirmRelease] = useState(false);
  const [imgSrc, setImgSrc] = useState(() =>
    sp ? getPortraitUrl(sp.pad, creature.isShiny) : getPokeApiArtUrl(creature.dex, creature.isShiny)
  );

  useEffect(() => {
    setNameDraft(creature.nickname);
    setEditingName(false);
    setConfirmRelease(false);
    setImgSrc(
      sp ? getPortraitUrl(sp.pad, creature.isShiny) : getPokeApiArtUrl(creature.dex, creature.isShiny)
    );
  }, [creature.uid, creature.dex, creature.isShiny, creature.nickname, sp]);

  const availableFoods = FOODS.filter((f) => (inventory[f.id] || 0) > 0).sort((a, b) => {
    const scoreA = a.id === creature.favoriteFoodId ? 2 : a.category === creature.likedCategory ? 1 : 0;
    const scoreB = b.id === creature.favoriteFoodId ? 2 : b.category === creature.likedCategory ? 1 : 0;
    return scoreB - scoreA;
  });

  const handleSaveName = () => {
    const trimmed = nameDraft.trim();
    if (trimmed) onRename(trimmed);
    setEditingName(false);
  };

  const inIdealHabitat = creature.assignedHabitat === creature.preferredHabitat;

  return (
    <aside
      aria-label={`Información de ${creature.nickname}`}
      className="fixed z-30 right-3 bottom-20 sm:top-16 sm:bottom-20 w-[calc(100vw-24px)] sm:w-[376px] max-h-[72dvh] sm:max-h-none flex flex-col bg-[#141d19]/96 border border-stone-200/15 rounded-2xl shadow-2xl overflow-hidden text-stone-100"
    >
      {/* Top Identity Section */}
      <div className="p-4 border-b border-stone-200/10 flex items-start gap-3.5">
        <div className="w-16 h-16 rounded-xl bg-black/35 border border-stone-200/12 flex items-center justify-center shrink-0 overflow-hidden">
          <img
            src={imgSrc}
            alt={sp?.name || creature.nickname}
            referrerPolicy="no-referrer"
            onError={() => {
              const fallback = getPokeApiArtUrl(creature.dex, creature.isShiny);
              if (imgSrc !== fallback) setImgSrc(fallback);
            }}
            className="w-14 h-14 object-contain"
            style={{ imageRendering: 'pixelated' }}
          />
        </div>

        <div className="min-w-0 flex-1">
          {editingName ? (
            <div className="flex items-center gap-1.5">
              <input
                type="text"
                value={nameDraft}
                maxLength={18}
                autoFocus
                onChange={(e) => setNameDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleSaveName();
                  if (e.key === 'Escape') setEditingName(false);
                }}
                className="w-full px-2.5 py-1 text-sm rounded-lg bg-black/45 border border-emerald-400/50 text-stone-100 outline-none select-text"
              />
              <button
                type="button"
                onClick={handleSaveName}
                className="p-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white shrink-0"
                aria-label="Guardar nombre"
              >
                <Check className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-1.5">
              <h2 className="font-sanctuary text-lg font-semibold text-stone-50 truncate">
                {creature.isShiny ? '★ ' : ''}
                {creature.nickname}
              </h2>
              <button
                type="button"
                onClick={() => setEditingName(true)}
                className="p-1 rounded-md text-stone-400 hover:text-stone-100 hover:bg-white/8 transition-colors shrink-0"
                aria-label="Cambiar nombre"
                title="Cambiar nombre"
              >
                <Edit3 className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          <p className="text-xs text-stone-400 mt-0.5 truncate">
            {sp?.name || 'Criatura'} · #{String(creature.dex).padStart(3, '0')} ·{' '}
            {sp?.types.map((t) => TYPES[t]?.name || t).join(' / ')}
          </p>
          <p className="text-xs text-stone-400 mt-0.5 font-num tabular-nums">
            Edad: {creature.ageDays} {creature.ageDays === 1 ? 'día' : 'días'} · {getLifeStage(creature.ageDays)}
          </p>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="p-1.5 rounded-lg text-stone-400 hover:text-white hover:bg-white/10 transition-colors shrink-0"
          aria-label="Cerrar panel"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Scrollable Details */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {/* Live Feeling & Inner Thought */}
        <div className="space-y-1">
          <div className="flex items-center justify-between text-xs">
            <span className="text-stone-400">Sentimiento actual</span>
            <span className={`font-semibold ${mood.toneClass}`}>{mood.label}</span>
          </div>
          <p className="text-[13px] leading-relaxed text-stone-200 italic">“{thought}”</p>
        </div>

        <hr className="border-stone-200/10" />

        {/* Vital Meters */}
        <div className="space-y-2.5">
          <MeterRow
            label="Saciedad"
            value={creature.hunger}
            statusText={creature.hunger < 30 ? 'Hambriento' : creature.hunger > 75 ? 'Lleno' : 'Bien'}
            barClass={creature.hunger < 30 ? 'bg-orange-400' : 'bg-emerald-500'}
          />
          <MeterRow
            label="Felicidad"
            value={creature.happiness}
            statusText={creature.happiness >= 85 ? 'Radiante' : creature.happiness >= 55 ? 'Contento' : 'Necesita mimos'}
            barClass="bg-amber-400"
          />
          <MeterRow
            label="Energía"
            value={creature.energy}
            statusText={creature.energy < 25 ? 'Cansado' : 'Activo'}
            barClass="bg-sky-400"
          />
          <MeterRow
            label="Vínculo"
            value={creature.bond}
            statusText={creature.bond >= 80 ? 'Inseparable' : creature.bond >= 45 ? 'Cercano' : 'Conociéndote'}
            barClass="bg-rose-400"
          />
        </div>

        <hr className="border-stone-200/10" />

        {/* Character, Behavior & Tastes */}
        <div className="space-y-2.5 text-xs">
          <div className="flex items-start justify-between gap-3">
            <span className="text-stone-400 shrink-0">Carácter</span>
            <div className="text-right">
              <div className="font-semibold text-stone-100">{personality.label}</div>
              <div className="text-stone-400 mt-0.5">{personality.summary}</div>
            </div>
          </div>

          <div className="flex items-center justify-between gap-3">
            <span className="text-stone-400">Comportamiento</span>
            <span className="font-medium text-stone-200">{BEHAVIOR_LABELS[creature.behavior]}</span>
          </div>

          <div className="flex items-center justify-between gap-3">
            <span className="text-stone-400">Comida favorita</span>
            <div className="flex items-center gap-1.5 font-medium text-stone-100">
              {favFood && <FoodPixelIcon foodId={favFood.id} size={18} />}
              <span>{favFood?.name || 'Bayas'}</span>
            </div>
          </div>

          <div className="flex items-center justify-between gap-3">
            <span className="text-stone-400">Categoría preferida</span>
            <span className="text-stone-200">{FOOD_CATEGORY_LABELS[creature.likedCategory]}</span>
          </div>

          <div className="flex items-center justify-between gap-3">
            <span className="text-stone-400">Hábitat ideal</span>
            <span className={inIdealHabitat ? 'text-emerald-300 font-medium' : 'text-amber-300 font-medium'}>
              {prefHab.name} · {inIdealHabitat ? 'En su hogar' : `Ahora en ${currHab.name}`}
            </span>
          </div>
        </div>

        {/* Habitat Assignment Selector */}
        <div className="space-y-1.5">
          <div className="flex items-center gap-1.5 text-xs text-stone-400">
            <MapPin className="w-3.5 h-3.5" />
            <span>Mover a otro hábitat</span>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {HABITAT_LIST.map((h) => {
              const active = creature.assignedHabitat === h.id;
              const isPref = creature.preferredHabitat === h.id;
              return (
                <button
                  key={h.id}
                  type="button"
                  onClick={() => onMoveHabitat(h.id)}
                  className={`px-2.5 py-2 rounded-lg text-xs font-medium text-left transition-colors whitespace-nowrap truncate border ${
                    active
                      ? 'bg-emerald-600/25 border-emerald-400/60 text-emerald-100'
                      : 'bg-white/5 border-white/10 text-stone-300 hover:bg-white/10'
                  }`}
                >
                  {h.name.split(' ')[0]}
                  {isPref ? ' · Ideal' : ''}
                </button>
              );
            })}
          </div>
        </div>

        {/* Quick Food Tray */}
        {showFoodTray && (
          <div className="pt-1 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-stone-200">Elige qué ofrecerle</span>
              <button
                type="button"
                onClick={() => setShowFoodTray(false)}
                className="text-stone-400 hover:text-stone-200"
              >
                Ocultar
              </button>
            </div>
            {availableFoods.length === 0 ? (
              <p className="text-xs text-stone-400 py-2">
                No tienes comida disponible en la despensa. Cosecha en la Huerta o compra en Despensa.
              </p>
            ) : (
              <div className="grid grid-cols-2 gap-1.5 max-h-44 overflow-y-auto pr-0.5">
                {availableFoods.map((f) => {
                  const qty = inventory[f.id] || 0;
                  const isFav = f.id === creature.favoriteFoodId;
                  return (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => onFeed(f.id)}
                      className={`flex items-center gap-2 p-2 rounded-lg border text-left transition-colors ${
                        isFav
                          ? 'bg-amber-500/15 border-amber-400/45 hover:bg-amber-500/25'
                          : 'bg-white/5 border-white/10 hover:bg-white/10'
                      }`}
                    >
                      <FoodPixelIcon foodId={f.id} size={22} />
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-medium text-stone-100 truncate">{f.name}</div>
                        <div className="text-[11px] font-num tabular-nums text-stone-400">
                          x{qty}
                          {isFav ? ' · Favorita' : ''}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Evolution Ready Action */}
        {canEvolve && (
          <button
            type="button"
            onClick={onEvolve}
            className="w-full py-2.5 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-stone-950 font-semibold text-xs flex items-center justify-center gap-2 transition-colors"
          >
            <Sparkles className="w-4 h-4" />
            <span>Evolucionar por vínculo ({Math.round(creature.bond)}%)</span>
          </button>
        )}

        {/* Optional Release */}
        {canRelease && (
          <div className="pt-1">
            {!confirmRelease ? (
              <button
                type="button"
                onClick={() => setConfirmRelease(true)}
                className="text-xs text-stone-500 hover:text-stone-300 transition-colors"
              >
                Liberar a la naturaleza
              </button>
            ) : (
              <div className="flex items-center justify-between gap-2 text-xs text-stone-300 pt-1">
                <span>¿Despedirte de {creature.nickname}?</span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmRelease(false)}
                    className="px-2.5 py-1 rounded-md bg-white/10 hover:bg-white/15"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    onClick={onRelease}
                    className="px-2.5 py-1 rounded-md bg-rose-700 hover:bg-rose-600 text-white"
                  >
                    Confirmar
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Primary Pet Care Action Bar */}
      <div className="p-3 border-t border-stone-200/12 bg-black/25 grid grid-cols-4 gap-2">
        <button
          type="button"
          onClick={onPet}
          className="flex flex-col items-center justify-center gap-1 py-2 px-1 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition-colors"
        >
          <Heart className="w-4 h-4" />
          <span className="whitespace-nowrap">Acariciar</span>
        </button>
        <button
          type="button"
          onClick={() => setShowFoodTray((prev) => !prev)}
          className={`flex flex-col items-center justify-center gap-1 py-2 px-1 rounded-xl text-xs font-semibold transition-colors border ${
            showFoodTray
              ? 'bg-amber-500 text-stone-950 border-amber-400'
              : 'bg-white/8 hover:bg-white/14 text-stone-100 border-white/10'
          }`}
        >
          <Utensils className="w-4 h-4" />
          <span className="whitespace-nowrap">Alimentar</span>
        </button>
        <button
          type="button"
          onClick={onPlay}
          className="flex flex-col items-center justify-center gap-1 py-2 px-1 rounded-xl bg-white/8 hover:bg-white/14 border border-white/10 text-stone-100 text-xs font-semibold transition-colors"
        >
          <Smile className="w-4 h-4" />
          <span className="whitespace-nowrap">Jugar</span>
        </button>
        <button
          type="button"
          onClick={onRest}
          className="flex flex-col items-center justify-center gap-1 py-2 px-1 rounded-xl bg-white/8 hover:bg-white/14 border border-white/10 text-stone-100 text-xs font-semibold transition-colors"
        >
          <Moon className="w-4 h-4" />
          <span className="whitespace-nowrap">Descansar</span>
        </button>
      </div>
    </aside>
  );
};
