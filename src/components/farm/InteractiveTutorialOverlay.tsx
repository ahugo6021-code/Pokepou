import React, { useEffect } from 'react';
import { ArrowLeft, ArrowRight, Check, Sparkles, X } from 'lucide-react';
import { ANCESTRAL_TREE_COORDS, FARM_PLOT_ORIGIN } from '../../farm/state';
import type { FarmEngine } from '../../farm/engine';
import type { FarmSaveData } from '../../farm/types';
import { PokemonThumb } from './PokemonThumb';

interface InteractiveTutorialOverlayProps {
  save: FarmSaveData;
  engine: FarmEngine;
  onFinish: () => void;
}

interface TutorialStepDef {
  title: string;
  body: string;
  tip: string;
  position: 'top-left' | 'bottom-center' | 'center';
  focus: (save: FarmSaveData, engine: FarmEngine) => void;
}

const STEPS: TutorialStepDef[] = [
  {
    title: '1. Tu Perfil, Nivel y Recompensas',
    body: 'Toca tu avatar arriba a la izquierda para elegir cualquier Pokémon (¡o Shiny!) como foto de perfil y cambiar tu nombre. Cada acción te da +EXP y monedas visibles.',
    tip: 'Al subir de nivel desbloqueas parcelas, cultivos, edificios y 7 Pokémon Ayudantes paseando por tu granja.',
    position: 'top-left',
    focus: (_save, engine) => engine.focusWorldCoords(47, 31),
  },
  {
    title: '2. Huerta: Toca o Desliza ("Barrer")',
    body: 'Tienes 16 parcelas para plantar 7 cultivos distintos (trigo, menta, caña, fresa, baya estrella, cacao y baya dorada). Cuando brillen con aviso, desliza el dedo por encima para cosecharlos todos de golpe.',
    tip: 'Las bayas y hierbas alimentan tus edificios o se dan como capricho directo a tus Pokémon.',
    position: 'bottom-center',
    focus: (_save, engine) => engine.focusWorldCoords(FARM_PLOT_ORIGIN.col + 2, FARM_PLOT_ORIGIN.row + 2),
  },
  {
    title: '3. Tus Pokémon, Recintos y Bocadillos',
    body: 'Toca cualquier Pokémon para cuidarlo con minijuegos, ver qué comida ama u odia, equiparle accesorios y recoger sus materiales. Si pide algo en un bocadillo de cómic, cúmplelo para ganar bonos.',
    tip: 'Cada especie es sensible al bioma de su recinto: ¡mantén a Pikachu lejos del agua o a Charmander fuera de la nieve!',
    position: 'bottom-center',
    focus: (save, engine) => {
      const first = save.pokemon[0];
      if (first) engine.focusWorldCoords(first.x / 40, first.y / 40);
      else engine.focusWorldCoords(45, 34);
    },
  },
  {
    title: '4. Edificios Independientes, Visitas y Legendario',
    body: 'Toca la Panadería, el Árbol Ancestral, el Tablón de Encargos o el Camión directamente en el mapa. Encima del Árbol aparece un Legendario Semanal y a la plaza llegan entrenadores y Pokémon perdidos.',
    tip: 'En la Zona Salvaje puedes capturar 1 Pokémon nuevo cada 24 horas; el Refugio y la Guardería te ayudan a ampliar tu familia.',
    position: 'bottom-center',
    focus: (_save, engine) => engine.focusWorldCoords(ANCESTRAL_TREE_COORDS.col + 1, ANCESTRAL_TREE_COORDS.row + 1),
  },
  {
    title: '5. Construye, Decora y Mueve Todo',
    body: 'Desde el botón Construir tienes 18 edificios únicos (Fuente Termal, Cafetería, Pastelería, Taller de Accesorios, Mirador, Puesto de Cebos, Álbum...), vallas y biomas. ¡Puedes mover casi cualquier edificio cuando quieras!',
    tip: 'Entra también en tu Casa para decorarla con más de 60 muebles, suelos y papeles de pared.',
    position: 'bottom-center',
    focus: (_save, engine) => engine.focusWorldCoords(47, 30),
  },
];

export const InteractiveTutorialOverlay: React.FC<InteractiveTutorialOverlayProps> = ({
  save,
  engine,
  onFinish,
}) => {
  const stepIdx = Math.max(0, Math.min(STEPS.length - 1, save.tutorialStep || 0));
  const step = STEPS[stepIdx];

  useEffect(() => {
    step.focus(save, engine);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stepIdx]);

  const posClass =
    step.position === 'top-left'
      ? 'top-16 left-3 sm:left-4'
      : 'bottom-16 left-1/2 -translate-x-1/2';

  const isLast = stepIdx === STEPS.length - 1;

  return (
    <div className="fixed inset-0 z-40 pointer-events-none">
      {/* Soft spotlight vignette that keeps live farm visible */}
      <div className="absolute inset-0 bg-[#070d1f]/38" />

      {/* Center pulsing map target beacon on camera focus */}
      {stepIdx >= 1 && stepIdx <= 3 && (
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-28 h-28 rounded-full border-4 border-[#ffd026] shadow-[0_0_30px_rgba(255,208,38,0.65)] animate-pulse" />
      )}

      {/* Guided Callout Card */}
      <div
        className={`pointer-events-auto fixed ${posClass} w-[min(94vw,470px)] arcade-window rounded-2xl overflow-hidden text-white shadow-2xl`}
      >
        <div className="px-4 py-2.5 bg-gradient-to-r from-[#357ae8] to-[#1e54ba] border-b-2 border-[#0b1024] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Sparkles className="w-4 h-4 text-[#ffd026] shrink-0" />
            <span className="font-arcade text-sm sm:text-base font-bold truncate">
              {step.title}
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span className="text-[11px] font-num font-bold text-[#ffd026]">
              {stepIdx + 1}/{STEPS.length}
            </span>
            <button
              onClick={onFinish}
              aria-label="Saltar guía"
              className="w-7 h-7 rounded-full bg-white border-2 border-[#0c1229] flex items-center justify-center text-[#e53935] cursor-pointer"
            >
              <X className="w-3.5 h-3.5 stroke-[3]" />
            </button>
          </div>
        </div>

        <div className="p-3.5 bg-[#14204a] space-y-2.5">
          <div className="flex items-start gap-3">
            <div className="w-12 h-12 rounded-xl bg-[#0d1536] border-2 border-[#ffd026] flex items-center justify-center shrink-0">
              <PokemonThumb
                dex={save.playerProfile?.avatarDex || 25}
                isShiny={Boolean(save.playerProfile?.avatarShiny)}
                size={42}
              />
            </div>
            <div className="space-y-1.5 text-xs leading-relaxed text-[#e6efff]">
              <p>{step.body}</p>
              <p className="text-[11px] font-semibold text-[#ffd026] bg-[#0d1536] border border-[#2f458c] rounded-lg px-2.5 py-1.5">
                💡 {step.tip}
              </p>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 pt-1">
            <button
              disabled={stepIdx === 0}
              onClick={() => engine.setTutorialStep(stepIdx - 1)}
              className="disabled:opacity-40 px-3 py-1.5 rounded-xl bg-[#0d1536] border-2 border-[#354e99] text-xs font-bold text-white flex items-center gap-1 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Anterior</span>
            </button>

            <div className="flex items-center gap-1.5">
              {STEPS.map((_, idx) => (
                <span
                  key={idx}
                  className={`h-2 rounded-full transition-all ${
                    idx === stepIdx ? 'w-5 bg-[#ffd026]' : 'w-2 bg-[#364d94]'
                  }`}
                />
              ))}
            </div>

            {isLast ? (
              <button
                onClick={onFinish}
                className="arcade-btn-green px-4 py-1.5 rounded-xl text-xs font-extrabold flex items-center gap-1 cursor-pointer"
              >
                <Check className="w-4 h-4 stroke-[3]" />
                <span>¡A jugar!</span>
              </button>
            ) : (
              <button
                onClick={() => engine.setTutorialStep(stepIdx + 1)}
                className="arcade-btn-gold px-4 py-1.5 rounded-xl text-xs font-extrabold flex items-center gap-1 cursor-pointer"
              >
                <span>Siguiente</span>
                <ArrowRight className="w-3.5 h-3.5 stroke-[3]" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
