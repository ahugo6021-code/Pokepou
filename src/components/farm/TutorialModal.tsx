import React, { useState } from 'react';
import { BookOpen, ChevronLeft, ChevronRight, Clock, Factory, Heart, Sparkles, X } from 'lucide-react';

interface TutorialModalProps {
  onClose: () => void;
}

const STEPS = [
  {
    title: '1. Bienvenido a tu Santuario Pokémon',
    badge: 'Primeros pasos',
    gradient: 'from-[#2e963d] to-[#1a6e28]',
    icon: <Heart className="w-7 h-7 text-white" />,
    points: [
      'Toca a cualquier Pokémon para ver su hambre, higiene, vitalidad, temperamento y comida favorita… ¡y la comida que DETESTA!',
      'Tus Pokémon te hablan con bocadillos de cómic pidiéndote cosas. Cumple sus peticiones para ganar monedas, XP y vínculo extra.',
      'Los cuidados usan 3 minijuegos arcade divertidos: Ritmo de Cariño, Ducha de Burbujas y Atrapa Bayas.',
    ],
  },
  {
    title: '2. Biomas, Convivencia y Temperamentos',
    badge: 'Cuidado exigente',
    gradient: 'from-[#2f78e8] to-[#194fa8]',
    icon: <Sparkles className="w-7 h-7 text-white" />,
    points: [
      'Cada especie es muy sensible a su entorno: Charmander o Pikachu no toleran agua; los tipo Agua necesitan estanques.',
      '¡Vigila la convivencia! Juntar rivales elementales (Fuego + Agua) o Pokémon revoltosos/enfadicas con tímidos genera estrés.',
      'Cada individuo tiene su propio carácter único (revoltoso, tranquilo, glotón, cariñoso...) que cambia su hambre, higiene y producción.',
    ],
  },
  {
    title: '3. Huerta, Máquinas y Recursos (Estilo Granja)',
    badge: 'Producción',
    gradient: 'from-[#df7428] to-[#b54c12]',
    icon: <Factory className="w-7 h-7 text-white" />,
    points: [
      'Cada Pokémon sano produce su material único: Miltank da Leche Mu-Mu, Zubat da Esencia Venenosa, Pikachu da Chispas, etc.',
      'Planta Trigo, Caña, Fresas, Cacao y Bayas Doradas en tu Huerta de la plaza central.',
      'Sube de nivel para desbloquear máquinas en el Taller (Horno de Pan, Quesería, Pastelería, Botica Alquímica y Taller de Poké Balls) y fabrica comida, medicinas, Tónicos y Poké Balls.',
    ],
  },
  {
    title: '4. Capturas, Guardería y Evolución Lenta',
    badge: 'Progresión real',
    gradient: 'from-[#8f4ae8] to-[#672ac2]',
    icon: <Clock className="w-7 h-7 text-white" />,
    points: [
      'En la Zona Salvaje y los Huevos solo aparecen Pokémon en Fase Inicial. Atraparlos es un reto: usa buenas Poké Balls (solo la Master Ball asegura 100%).',
      'Los Huevos de la Guardería tardan entre 2 y 16 horas REALES en eclosionar y siguen avanzando aunque cierres el juego.',
      'Evolucionar requiere días reales de buen cuidado, alto vínculo y monedas (o acelerar con Tónicos de Evolución del Taller).',
      '¡OJO CON EL TIEMPO REAL! Si abandonas la granja días o semanas sin cuidarlos, tus Pokémon se debilitarán y podrían marcharse para siempre.',
    ],
  },
];

export const TutorialModal: React.FC<TutorialModalProps> = ({ onClose }) => {
  const [step, setStep] = useState(0);
  const current = STEPS[step];
  const isLast = step === STEPS.length - 1;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-[#070d1f]/85 backdrop-blur-sm">
      <div className="w-full max-w-lg arcade-window rounded-2xl overflow-hidden flex flex-col max-h-[92dvh]">
        <div
          className={`px-4 py-3 bg-gradient-to-r ${current.gradient} border-b-[3px] border-[#0a1026] flex items-center justify-between gap-2`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-black/25 border-2 border-white/30 flex items-center justify-center shrink-0">
              {current.icon}
            </div>
            <div className="min-w-0">
              <div className="text-[10px] font-bold uppercase tracking-wider text-white/85 flex items-center gap-1">
                <BookOpen className="w-3 h-3" /> Guía del Cuidador · {current.badge}
              </div>
              <h2 className="font-display text-lg text-white leading-tight truncate">{current.title}</h2>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg bg-black/25 hover:bg-black/40 border border-white/25 flex items-center justify-center text-white shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 bg-[#172452] overflow-y-auto space-y-2.5">
          {current.points.map((pt, i) => (
            <div
              key={i}
              className="flex items-start gap-2.5 p-2.5 rounded-xl bg-[#20326c] border-2 border-[#3650a3] text-xs text-[#edf3ff] leading-relaxed"
            >
              <span className="w-5 h-5 rounded-full bg-[#ffd026] text-[#111b40] font-display text-xs flex items-center justify-center shrink-0 mt-0.5">
                {i + 1}
              </span>
              <span>{pt}</span>
            </div>
          ))}

          {/* Step Dots */}
          <div className="flex items-center justify-center gap-2 pt-1">
            {STEPS.map((_, idx) => (
              <button
                key={idx}
                onClick={() => setStep(idx)}
                className={`h-2.5 rounded-full transition-all ${
                  idx === step ? 'w-7 bg-[#ffd026]' : 'w-2.5 bg-[#3a539c]'
                }`}
              />
            ))}
          </div>
        </div>

        <div className="px-4 py-2.5 bg-[#10193b] border-t-2 border-[#2a3f78] flex items-center justify-between gap-2">
          <button
            disabled={step === 0}
            onClick={() => setStep((s) => Math.max(0, s - 1))}
            className="px-3 py-2 rounded-xl bg-[#1f3066] hover:bg-[#2a4088] disabled:opacity-40 text-white text-xs font-bold flex items-center gap-1 border border-[#3a549c]"
          >
            <ChevronLeft className="w-4 h-4" /> Anterior
          </button>
          <span className="text-[11px] font-mono text-[#9eb5e6]">
            Paso {step + 1} / {STEPS.length}
          </span>
          {isLast ? (
            <button
              onClick={onClose}
              className="px-5 py-2 rounded-xl bg-gradient-to-b from-[#ffd026] to-[#d99d1a] text-[#111b40] font-display text-xs border-2 border-[#fff3b0] shadow"
            >
              ¡Empezar a jugar!
            </button>
          ) : (
            <button
              onClick={() => setStep((s) => Math.min(STEPS.length - 1, s + 1))}
              className="px-4 py-2 rounded-xl bg-gradient-to-b from-[#3ec24b] to-[#22852d] text-white font-display text-xs border-2 border-[#a7f3d0] flex items-center gap-1"
            >
              Siguiente <ChevronRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
