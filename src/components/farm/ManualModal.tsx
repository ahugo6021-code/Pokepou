import React, { useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Clock,
  Compass,
  Factory,
  Hand,
  Heart,
  HelpCircle,
  Lock,
  Shirt,
  Sparkles,
} from 'lucide-react';
import {
  CLOTHING_CATEGORY_LABELS,
  CLOTHING_ITEMS,
  CLOTHING_STYLE_LABELS,
  describeMaterialSources,
  getPokemonExpeditionLootTable,
} from '../../farm/clothing';
import { getClothingDataUrl } from '../../farm/clothingArt';
import { CRAFT_RECIPES, MACHINES, MATERIAL_MAP, MATERIALS } from '../../farm/crafting';
import { formatDurationHMS } from '../../farm/engine';
import { getBallDataUrl, getMedicineDataUrl, getPropDataUrl } from '../../farm/pixelArt';
import {
  FEATURE_UNLOCK_LEVELS,
  LEVEL_UNLOCK_MILESTONES,
  xpNeededForLevel,
} from '../../farm/progression';
import type { BallId, ClothingCategory, FarmSaveData, MedicineId } from '../../farm/types';
import { FoodPixelIcon, MaterialPixelIcon } from '../../sanctuary/FoodPixelIcon';
import { PokemonThumb } from './PokemonThumb';

type ManualTab = 'basics' | 'items' | 'expeditions' | 'progression' | 'buildings' | 'clothing';

interface Props {
  save: FarmSaveData;
  onClose: () => void;
}

const EXPEDITION_EXAMPLES = [
  { dex: 1, title: 'Planta y Bicho', subtitle: 'Bulbasaur, Caterpie, Oddish...' },
  { dex: 7, title: 'Agua y Hielo', subtitle: 'Squirtle, Psyduck, Lapras...' },
  { dex: 4, title: 'Fuego y Dragón', subtitle: 'Charmander, Vulpix, Dratini...' },
  { dex: 25, title: 'Eléctrico y Volador', subtitle: 'Pikachu, Pidgey, Mareep...' },
  { dex: 74, title: 'Roca, Tierra y Acero', subtitle: 'Geodude, Diglett, Aron...' },
  { dex: 133, title: 'Normal y Generales', subtitle: 'Eevee, Meowth, Miltank...' },
  { dex: 151, title: 'Psíquico, Hada y Fantasma', subtitle: 'Gastly, Clefairy, Mew...' },
];

// Minimum level at which each material can be discovered/produced (no spoilers for locked systems!)
const MATERIAL_MIN_LEVEL: Record<string, number> = {
  sal_marina: 1,
  aceite_baya: 1,
  arcilla_roja: 1,
  fibra_seda: 1,
  gema_combate: FEATURE_UNLOCK_LEVELS.battle_arena,
  harina_trigo: FEATURE_UNLOCK_LEVELS.mill,
  azucar_refinado: FEATURE_UNLOCK_LEVELS.mill,
  polvo_baya: FEATURE_UNLOCK_LEVELS.mill,
  madera_pulida: FEATURE_UNLOCK_LEVELS.lumber_mill,
  chatarra_antigua: FEATURE_UNLOCK_LEVELS.lumber_mill,
  jalea_real: FEATURE_UNLOCK_LEVELS.apiary,
  bayas_secas: FEATURE_UNLOCK_LEVELS.fruit_dryer,
  te_seco: FEATURE_UNLOCK_LEVELS.fruit_dryer,
  baya_estrella: FEATURE_UNLOCK_LEVELS.crop_plots,
  cacao_grano: FEATURE_UNLOCK_LEVELS.greenhouse,
  baya_dorada: FEATURE_UNLOCK_LEVELS.greenhouse,
};

export const ManualModal: React.FC<Props> = ({ save, onClose }) => {
  const [tab, setTab] = useState<ManualTab>('basics');
  const [clothCat, setClothCat] = useState<'all' | ClothingCategory>('all');

  const xpNext = xpNeededForLevel(save.level);
  const clothingUnlocked = save.level >= FEATURE_UNLOCK_LEVELS.clothing_shop;

  // Strictly filter EVERYTHING by current player level (zero future spoilers!)
  const visibleMaterials = MATERIALS.filter((mat) => {
    const minLvl = MATERIAL_MIN_LEVEL[mat.id] ?? 1;
    const owned = save.materialInventory[mat.id] || 0;
    return save.level >= minLvl || owned > 0;
  });
  const hiddenMaterialsCount = MATERIALS.length - visibleMaterials.length;

  const unlockedMilestones = LEVEL_UNLOCK_MILESTONES.filter((ms) => ms.level <= save.level);
  const nextMilestone = LEVEL_UNLOCK_MILESTONES.find((ms) => ms.level > save.level) || null;

  const unlockedMachines = MACHINES.filter((m) => save.level >= m.minLevel);
  const nextMachine = MACHINES.find((m) => m.minLevel > save.level) || null;

  const unlockedClothes = CLOTHING_ITEMS.filter((c) => save.level >= c.minLevel);
  const filteredClothes =
    clothCat === 'all' ? unlockedClothes : unlockedClothes.filter((c) => c.category === clothCat);
  const hiddenClothesCount = CLOTHING_ITEMS.length - unlockedClothes.length;

  const tabs: Array<{ id: ManualTab; label: string; icon: React.ReactNode }> = [
    { id: 'basics', label: 'Guía y Controles', icon: <HelpCircle className="w-4 h-4" /> },
    { id: 'items', label: `Ítems (${visibleMaterials.length})`, icon: <Sparkles className="w-4 h-4" /> },
    { id: 'expeditions', label: 'Expediciones (1m/10m)', icon: <Compass className="w-4 h-4" /> },
    { id: 'progression', label: `Tu Progreso (Nv.${save.level})`, icon: <Clock className="w-4 h-4" /> },
    { id: 'buildings', label: `Talleres (${unlockedMachines.length})`, icon: <Factory className="w-4 h-4" /> },
  ];
  if (clothingUnlocked) {
    tabs.push({
      id: 'clothing',
      label: `Boutique (${unlockedClothes.length})`,
      icon: <Shirt className="w-4 h-4" />,
    });
  }

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#070d24]/80 backdrop-blur-sm p-3 sm:p-5">
      <div className="arcade-window w-full max-w-5xl max-h-[92dvh] rounded-2xl flex flex-col overflow-hidden text-white">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-[#283978] bg-[#131d47]">
          <div className="flex items-center gap-3">
            <button
              onClick={onClose}
              aria-label="Volver"
              className="w-10 h-10 rounded-full bg-white border-[2.5px] border-[#0c1229] shadow-md flex items-center justify-center text-[#e53935] hover:scale-105 active:scale-95 transition-transform cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-5 h-5 stroke-[3]" />
            </button>
            <div>
              <h2 className="font-arcade arcade-text text-xl sm:text-2xl font-bold flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-[#ffd026]" />
                <span>Manual del Santuario</span>
              </h2>
              <p className="text-xs text-[#a9c2f2]">
                Guía adaptada a tu Nivel {save.level} · Solo muestra sistemas y objetos ya desbloqueados
              </p>
            </div>
          </div>

          <div className="rounded-xl bg-[#0d1536] border-2 border-[#344d96] px-3.5 py-2 text-xs font-num font-bold text-[#ffd026]">
            Nivel {save.level} · {save.xp}/{xpNext} EXP
          </div>
        </div>

        {/* Tab Bar */}
        <div className="flex items-center gap-2 px-5 py-3 bg-[#0e173a] border-b border-[#253670] overflow-x-auto">
          {tabs.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-extrabold whitespace-nowrap cursor-pointer border-2 flex items-center gap-2 transition-all ${
                tab === t.id
                  ? 'bg-[#ffd026] text-[#16182c] border-[#16182c] shadow'
                  : 'bg-[#121d4a] text-[#bfd3fa] border-[#2b4085] hover:bg-[#1a2966]'
              }`}
            >
              {t.icon}
              <span>{t.label}</span>
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5">
          {/* TAB 0: BASICS, CONTROLS & LEVEL-UNLOCKED MECHANICS */}
          {tab === 'basics' && (
            <div className="space-y-4">
              {/* Drag & Drop Controls */}
              <div className="rounded-2xl bg-gradient-to-br from-[#162a68] to-[#111c45] border-2 border-[#60a5fa] p-4 sm:p-5 space-y-2.5">
                <div className="font-arcade text-lg font-bold text-[#ffd026] flex items-center gap-2">
                  <Hand className="w-5 h-5 text-[#7dd3fc]" />
                  <span>Mantener Pulsado para Mover Libremente</span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs text-[#e0f2fe] leading-relaxed">
                  <div className="rounded-xl bg-[#0b1330]/80 border border-[#324f9c] p-3 space-y-1">
                    <div className="font-extrabold text-[#fde047]">Mover Pokémon entre corrales</div>
                    <p>
                      <strong>Mantén pulsado</strong> sobre cualquier Pokémon en el mapa (~0,4 s) para
                      levantarlo y arrastrarlo libremente. Verás iluminarse los{' '}
                      <strong className="text-[#86efac]">recintos cerrados con vallas</strong> donde puedes
                      soltarlo. ¡No podrás dejarlo fuera de una valla!
                    </p>
                  </div>
                  <div className="rounded-xl bg-[#0b1330]/80 border border-[#324f9c] p-3 space-y-1">
                    <div className="font-extrabold text-[#fde047]">Mover edificios, árboles y vallas</div>
                    <p>
                      En <strong>Modo Construir</strong>, <strong>mantén pulsado</strong> cualquier edificio,
                      valla, árbol, seto o mueble ya colocado para levantarlo y soltarlo en otra casilla libre
                      (tu Casa, la Guardería, la Tienda Valserena y el Campo de Batalla son fijos). Puedes
                      plegar la barra de construcción con la flecha para ver toda tu granja o casa sin estorbos.
                    </p>
                  </div>
                </div>
              </div>

              {/* Strict Care + 6 Expressive Minigames */}
              <div className="rounded-2xl bg-[#111c42] border-2 border-[#3b57ab] p-4 sm:p-5 space-y-3">
                <div className="font-arcade text-lg font-bold text-[#ffd026] flex items-center gap-2">
                  <Heart className="w-5 h-5 text-[#fb7185]" />
                  <span>Cuidado Exigente y 6 Minijuegos Táctiles</span>
                </div>
                <p className="text-xs text-[#dbeafe] leading-relaxed">
                  Tus Pokémon ahora son muy sensibles a su entorno, compañeros, alimentación y cariño.
                  Hablan contigo mediante <strong>bocadillos de cómic</strong> reaccionando a la hora real,
                  sus vecinos de corral, los edificios cercanos o si pasan hambre y estrés.
                </p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                  <div className="rounded-xl bg-[#0b1330] border border-[#f472b6]/40 p-3 space-y-1.5">
                    <div className="font-extrabold text-[#f9a8d4]">3 Minijuegos de Mimar</div>
                    <ul className="space-y-1 text-[#dbeafe]">
                      <li>
                        • <strong>Atrapar Abrazos:</strong> Toca corazones y estrellas; encadena 4+ para activar el{' '}
                        <strong className="text-[#fde047]">¡Modo Achuchón!</strong>
                      </li>
                      <li>
                        • <strong>Arrullo Suave:</strong> Desliza muy despacio para acunar. ¡Si corres demasiado se
                        enfada (<em>«¡Ey, con calma!»</em>)!
                      </li>
                      <li>
                        • <strong>Adivina el Mimo:</strong> Observa su pista animada y elige el gesto correcto.
                      </li>
                    </ul>
                  </div>
                  <div className="rounded-xl bg-[#0b1330] border border-[#38bdf8]/40 p-3 space-y-1.5">
                    <div className="font-extrabold text-[#7dd3fc]">3 Minijuegos de Limpiar</div>
                    <ul className="space-y-1 text-[#dbeafe]">
                      <li>
                        • <strong>Burbujas Pop:</strong> Frota el jabón y explota pompas brillantes.
                      </li>
                      <li>
                        • <strong>Chorro Puntería:</strong> Apunta el chorro de agua hacia las manchas de barro.
                      </li>
                      <li>
                        • <strong>Secado Divertido:</strong> Se sacude empapado; pasa la toalla/secador por las
                        gotas voladoras.
                      </li>
                    </ul>
                  </div>
                </div>
                <div className="rounded-xl bg-[#162354] border border-[#4c6bc7] px-3.5 py-2.5 text-xs text-[#fef08a] font-semibold">
                  Consejo: Superar el 72% en cualquier minijuego otorga monedas y EXP extra. Dar comida odiada o
                  dejarlo junto a un hábitat que detesta (p. ej. Fuego junto al agua) genera estrés y enfermedad.
                </div>
              </div>

              {/* Always-unlocked Store, Album & Relationships */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="rounded-2xl bg-[#111c42] border-2 border-[#34d399]/60 p-4 space-y-1.5">
                  <div className="font-arcade text-base font-bold text-[#6ee7b7]">
                    Tienda Valserena y Álbum (Desde Nivel 1)
                  </div>
                  <p className="text-xs text-[#d1fae5] leading-relaxed">
                    Toca el <strong>edificio Tienda Valserena</strong> en tu mapa para comprar Poké Balls,
                    bayas, pociones, vallas, decoración, muebles para tu casa y ropa (Nv.15+). En el{' '}
                    <strong>Álbum</strong> verás todos los Pokémon en cuadrícula y podrás tocar cualquiera para
                    abrir su ficha detallada.
                  </p>
                </div>

                <div className="rounded-2xl bg-[#111c42] border-2 border-[#f472b6]/60 p-4 space-y-1.5">
                  <div className="font-arcade text-base font-bold text-[#fbcfe8]">
                    Amistad y Enemistad entre Pokémon
                  </div>
                  <p className="text-xs text-[#fce7f3] leading-relaxed">
                    Cada par de Pokémon puede volverse <strong>Mejores Amigos</strong> o{' '}
                    <strong>Enemigos / Archienemigos</strong> según sus elementos y temperamento. Los enemigos en
                    el mismo corral generan estrés: sepáralos arrastrándolos o reconcílialos con{' '}
                    <strong>Té de Amistad</strong> o la <strong>Guardería Social</strong>.
                  </p>
                </div>
              </div>

              {/* Level-Gated Unlocked Systems Cards (ZERO spoilers for future levels!) */}
              <div className="space-y-2.5">
                <h3 className="font-arcade text-base font-bold text-[#ffd026]">
                  Edificios y Sistemas Activos en tu Nivel ({save.level})
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                  {save.level >= FEATURE_UNLOCK_LEVELS.battle_arena && (
                    <div className="rounded-xl bg-[#111c42] border-2 border-[#ef4444]/75 p-3.5 space-y-1">
                      <div className="font-arcade text-sm font-bold text-[#fca5a5]">
                        El Campo de Batalla (Nv.{FEATURE_UNLOCK_LEVELS.battle_arena})
                      </div>
                      <p className="text-[#dbeafe] leading-relaxed">
                        Acude al estadio en tu mapa (máx. <strong>3 combates diarios</strong>). Elige a uno de
                        tus Pokémon y revisa su <strong>probabilidad real de victoria</strong> frente a un rival
                        aleatorio. Durante el duelo debes superar un <strong>minijuego táctico de 3 golpes</strong>:
                        si fallas o pierdes, <strong>tu Pokémon se debilita para siempre</strong>; si ganas,
                        puedes quedarte al rival con <strong>captura 100% garantizada</strong>.
                      </p>
                    </div>
                  )}

                  {save.level >= FEATURE_UNLOCK_LEVELS.mill && (
                    <div className="rounded-xl bg-[#111c42] border-2 border-[#d97706]/70 p-3.5 space-y-1">
                      <div className="font-arcade text-sm font-bold text-[#fde047]">
                        Molino del Santuario (Nv.{FEATURE_UNLOCK_LEVELS.mill})
                      </div>
                      <p className="text-[#dbeafe] leading-relaxed">
                        Muele Trigo en <strong>Harina de Trigo</strong>, Caña en{' '}
                        <strong>Azúcar Refinado</strong> y Bayas en <strong>Polvo de Baya</strong>. Es el paso
                        intermedio clave para hornear en la Panadería y Pastelería.
                      </p>
                    </div>
                  )}

                  {save.level >= FEATURE_UNLOCK_LEVELS.daycare && (
                    <div className="rounded-xl bg-[#111c42] border-2 border-[#a855f7]/70 p-3.5 space-y-1">
                      <div className="font-arcade text-sm font-bold text-[#e9d5ff]">
                        La Guardería de Huevos (Nv.{FEATURE_UNLOCK_LEVELS.daycare})
                      </div>
                      <p className="text-[#dbeafe] leading-relaxed">
                        Incuba huevos en tiempo real para conseguir especies aleatorias nuevas y elegir si las
                        adoptas o las liberas a cambio de monedas.
                      </p>
                    </div>
                  )}

                  {save.level >= FEATURE_UNLOCK_LEVELS.wild && (
                    <div className="rounded-xl bg-[#111c42] border-2 border-[#38bdf8]/70 p-3.5 space-y-1">
                      <div className="font-arcade text-sm font-bold text-[#7dd3fc]">
                        Zona Salvaje Exigente (Nv.{FEATURE_UNLOCK_LEVELS.wild})
                      </div>
                      <p className="text-[#dbeafe] leading-relaxed">
                        Puedes refrescar los Pokémon salvajes <strong>1 vez al día</strong>. La captura depende
                        de su rareza (Común, Raro, Épico, Legendario) y los ★ Shiny se resisten mucho más. Solo
                        la Master Ball garantiza 100%.
                      </p>
                    </div>
                  )}

                  {save.level >= FEATURE_UNLOCK_LEVELS.lumber_mill && (
                    <div className="rounded-xl bg-[#111c42] border-2 border-[#b45309]/70 p-3.5 space-y-1">
                      <div className="font-arcade text-sm font-bold text-[#fdba74]">
                        Aserradero y Cantera (Nv.{FEATURE_UNLOCK_LEVELS.lumber_mill})
                      </div>
                      <p className="text-[#dbeafe] leading-relaxed">
                        Produce <strong>Madera Pulida</strong> y lotes de <strong>Chatarra Curiosa</strong> para
                        construir talleres avanzados y jugar en la Expendedora Misteriosa.
                      </p>
                    </div>
                  )}

                  {save.level >= FEATURE_UNLOCK_LEVELS.mystery_vending && (
                    <div className="rounded-xl bg-[#111c42] border-2 border-[#ec4899]/70 p-3.5 space-y-1">
                      <div className="font-arcade text-sm font-bold text-[#fbcfe8]">
                        Máquina Expendedora Misteriosa (Nv.{FEATURE_UNLOCK_LEVELS.mystery_vending})
                      </div>
                      <p className="text-[#dbeafe] leading-relaxed">
                        Gachapon del santuario: introduce <strong>280 monedas</strong>,{' '}
                        <strong>3 bayas</strong> o <strong>2 de Chatarra Curiosa</strong> y recibe tesoros raros,
                        Poké Balls, comida gourmet o sorpresas cómicas.
                      </p>
                    </div>
                  )}

                  {save.level >= FEATURE_UNLOCK_LEVELS.apiary && (
                    <div className="rounded-xl bg-[#111c42] border-2 border-[#eab308]/70 p-3.5 space-y-1">
                      <div className="font-arcade text-sm font-bold text-[#fef08a]">
                        Colmenar Artesanal y Huerta (Nv.{FEATURE_UNLOCK_LEVELS.apiary})
                      </div>
                      <p className="text-[#dbeafe] leading-relaxed">
                        Cosecha <strong>Miel Dorada</strong> y <strong>Jalea Real</strong> en el Colmenar, y ara
                        tus primeras parcelas en la Huerta para plantar sin depender solo de expediciones.
                      </p>
                    </div>
                  )}

                  {save.level >= FEATURE_UNLOCK_LEVELS.social_nursery && (
                    <div className="rounded-xl bg-[#111c42] border-2 border-[#34d399]/70 p-3.5 space-y-1">
                      <div className="font-arcade text-sm font-bold text-[#6ee7b7]">
                        Guardería Social (Nv.{FEATURE_UNLOCK_LEVELS.social_nursery})
                      </div>
                      <p className="text-[#dbeafe] leading-relaxed">
                        Envía de <strong>2 a 4 Pokémon</strong> durante 3 minutos reales para que jueguen juntos,
                        suban su amistad y mejoren permanentemente su convivencia en el mismo recinto.
                      </p>
                    </div>
                  )}

                  {save.level >= FEATURE_UNLOCK_LEVELS.greenhouse && (
                    <div className="rounded-xl bg-[#111c42] border-2 border-[#10b981]/70 p-3.5 space-y-1">
                      <div className="font-arcade text-sm font-bold text-[#a7f3d0]">
                        Invernadero de Cristal (Nv.{FEATURE_UNLOCK_LEVELS.greenhouse})
                      </div>
                      <p className="text-[#dbeafe] leading-relaxed">
                        Produce <strong>Baya Estrella</strong>, <strong>Cacao</strong> y{' '}
                        <strong>Baya Dorada</strong> en clima controlado durante todo el año.
                      </p>
                    </div>
                  )}

                  {save.level >= FEATURE_UNLOCK_LEVELS.fruit_dryer && (
                    <div className="rounded-xl bg-[#111c42] border-2 border-[#f97316]/70 p-3.5 space-y-1">
                      <div className="font-arcade text-sm font-bold text-[#fed7aa]">
                        Secadero de Frutas y Pastelería (Nv.{FEATURE_UNLOCK_LEVELS.fruit_dryer})
                      </div>
                      <p className="text-[#dbeafe] leading-relaxed">
                        Seca bayas y hierbas para multiplicar el <strong>Polvo de Baya</strong> en el Molino y
                        hornear postres de lujo en la Pastelería Dulce.
                      </p>
                    </div>
                  )}

                  {save.level >= FEATURE_UNLOCK_LEVELS.pokemon_hotel && (
                    <div className="rounded-xl bg-[#111c42] border-2 border-[#f43f5e]/70 p-3.5 space-y-1">
                      <div className="font-arcade text-sm font-bold text-[#fecdd3]">
                        Hotel Pokémon — Crianza (Nv.{FEATURE_UNLOCK_LEVELS.pokemon_hotel})
                      </div>
                      <p className="text-[#dbeafe] leading-relaxed">
                        Aloja a <strong>2 Pokémon de la misma familia evolutiva</strong> (10 min reales, 450
                        monedas) para obtener una cría garantizada de su especie base con{' '}
                        <strong>×3 probabilidad Shiny</strong>.
                      </p>
                    </div>
                  )}

                  {save.level >= FEATURE_UNLOCK_LEVELS.toy_workshop && (
                    <div className="rounded-xl bg-[#111c42] border-2 border-[#38bdf8]/70 p-3.5 space-y-1">
                      <div className="font-arcade text-sm font-bold text-[#bae6fd]">
                        Taller de Juguetes y Accesorios (Nv.{FEATURE_UNLOCK_LEVELS.toy_workshop})
                      </div>
                      <p className="text-[#dbeafe] leading-relaxed">
                        Fabrica el <strong>Juguete Arcoíris</strong>, tarros de caramelos y accesorios
                        equipables que elevan la felicidad y confort de tus Pokémon.
                      </p>
                    </div>
                  )}

                  {clothingUnlocked && (
                    <div className="rounded-xl bg-[#111c42] border-2 border-[#c084fc]/70 p-3.5 space-y-1">
                      <div className="font-arcade text-sm font-bold text-[#f5d0fe]">
                        Boutique de Ropa Pokémon (Nv.{FEATURE_UNLOCK_LEVELS.clothing_shop})
                      </div>
                      <p className="text-[#dbeafe] leading-relaxed">
                        Viste a tus compañeros con prendas pixel-art. Cada especie ama unos estilos (+confort y
                        felicidad) y detesta otros.
                      </p>
                    </div>
                  )}
                </div>

                {nextMilestone && (
                  <div className="rounded-xl bg-[#0b1330] border border-[#2f468c] px-4 py-3 text-xs text-[#9fc2ff] flex items-center gap-2.5">
                    <Lock className="w-4 h-4 text-[#ffd026] shrink-0" />
                    <span>
                      Al alcanzar el <strong className="text-[#ffd026]">Nivel {nextMilestone.level}</strong>{' '}
                      desbloquearás nuevas mecánicas y se añadirán automáticamente a este Manual.
                    </span>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 1: HOW TO GET EVERY UNLOCKED ITEM (NO SPOILERS) */}
          {tab === 'items' && (
            <div className="space-y-4">
              <div className="rounded-2xl bg-[#142254] border-2 border-[#3b57ab] p-4 text-sm text-[#dbeafe] leading-relaxed">
                <strong className="text-[#ffd026]">Cómo obtener ingredientes:</strong> Consigue trigo, bayas,
                caña y hierbas mandando a tus Pokémon en{' '}
                <strong className="text-[#86efac]">Expediciones de 1 min o 10 min reales</strong> desde su
                ficha, y recogiendo los recursos que producen en sus recintos.
                {save.level >= FEATURE_UNLOCK_LEVELS.crop_plots && (
                  <> También puedes sembrar y cosechar en tus parcelas de la Huerta.</>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {visibleMaterials.map((mat) => {
                  const owned = save.materialInventory[mat.id] || 0;
                  return (
                    <div
                      key={mat.id}
                      className="rounded-2xl bg-[#111c42] border-2 border-[#2f468c] p-4 flex items-start gap-4"
                    >
                      <div className="arcade-icon-box w-14 h-14 rounded-xl flex items-center justify-center shrink-0">
                        <MaterialPixelIcon materialId={mat.id} size={36} />
                      </div>
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-arcade text-base font-bold text-white truncate">
                            {mat.name}
                          </span>
                          <span className="rounded-lg bg-[#0b1330] border border-[#324a94] px-2.5 py-0.5 text-xs font-num font-bold text-[#ffd026] shrink-0">
                            Tienes ×{owned}
                          </span>
                        </div>
                        <p className="text-xs text-[#9dd6ff] font-semibold leading-snug">
                          {describeMaterialSources(mat.id)}
                        </p>
                        <p className="text-xs text-[#b8cef5] leading-snug">{mat.description}</p>
                      </div>
                    </div>
                  );
                })}
              </div>

              {hiddenMaterialsCount > 0 && (
                <div className="rounded-xl bg-[#0b1330] border border-[#2f468c] px-4 py-3 text-xs text-[#9fc2ff] flex items-center gap-2">
                  <Lock className="w-4 h-4 text-[#ffd026] shrink-0" />
                  <span>
                    Hay <strong>{hiddenMaterialsCount}</strong> materiales adicionales que se revelarán
                    conforme subas de nivel y desbloquees nuevos talleres.
                  </span>
                </div>
              )}
            </div>
          )}

          {/* TAB 2: EXPEDITIONS */}
          {tab === 'expeditions' && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="rounded-2xl bg-gradient-to-b from-[#1e3a8a] to-[#172554] border-2 border-[#60a5fa] p-4 space-y-2">
                  <div className="font-arcade text-lg font-bold text-[#ffd026]">
                    Expedición Rápida · 1 minuto real
                  </div>
                  <ul className="text-xs text-[#e0f2fe] space-y-1.5 leading-relaxed">
                    <li>• Trae <strong>2 a 4 ingredientes</strong> según el tipo del Pokémon.</li>
                    <li>• Vuelve cansado (-26 energía, -24 saciedad, -14 higiene).</li>
                    <li>
                      • Riesgo muy bajo de perderse (<strong>~1.5%</strong>, o 0% si es tu único Pokémon o tiene
                      Vínculo ≥ 80 y está descansado).
                    </li>
                  </ul>
                </div>

                <div className="rounded-2xl bg-gradient-to-b from-[#7c2d12] to-[#431407] border-2 border-[#fb923c] p-4 space-y-2">
                  <div className="font-arcade text-lg font-bold text-[#fde047]">
                    Expedición Larga · 10 minutos reales
                  </div>
                  <ul className="text-xs text-[#ffedd5] space-y-1.5 leading-relaxed">
                    <li>
                      • Trae <strong>7 a 12 ingredientes</strong> incluyendo botín poco común de su zona.
                    </li>
                    <li>• Vuelve muy agotado y hambriento (-62 energía, -58 saciedad, -35 higiene).</li>
                    <li>
                      • Mayor riesgo de perderse (<strong>~6%</strong>, sube si sale enfermo o sin energía; 0% si
                      es tu último Pokémon).
                    </li>
                  </ul>
                </div>
              </div>

              <div className="space-y-3">
                <h3 className="font-arcade text-base font-bold text-[#ffd026]">
                  Qué trae cada tipo de Pokémon
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {EXPEDITION_EXAMPLES.map((ex) => {
                    const loot = getPokemonExpeditionLootTable(ex.dex);
                    const allowedLoot = Array.from(new Set([...loot.primaryItems, ...loot.bonusItems])).filter(
                      (matId) => {
                        const minLvl = MATERIAL_MIN_LEVEL[matId] ?? 1;
                        return save.level >= minLvl || (save.materialInventory[matId] || 0) > 0;
                      }
                    );
                    return (
                      <div
                        key={ex.dex}
                        className="rounded-2xl bg-[#111c42] border-2 border-[#2f468c] p-4 flex items-start gap-4"
                      >
                        <div className="w-16 h-16 rounded-xl bg-[#1a2b66] border border-[#4a69c7] flex items-center justify-center shrink-0">
                          <PokemonThumb dex={ex.dex} size={54} />
                        </div>
                        <div className="min-w-0 flex-1 space-y-2">
                          <div>
                            <div className="font-arcade text-base font-bold text-white">{ex.title}</div>
                            <div className="text-xs text-[#9dd6ff]">
                              {loot.zoneName} · {ex.subtitle}
                            </div>
                          </div>
                          <div className="flex flex-wrap gap-2">
                            {allowedLoot.slice(0, 6).map((matId) => {
                              const m = MATERIAL_MAP.get(matId);
                              return (
                                <span
                                  key={matId}
                                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#0b1330] border border-[#2d438a] px-2 py-1 text-[11px] font-bold text-[#dce8ff]"
                                >
                                  <MaterialPixelIcon materialId={matId} size={16} />
                                  <span>{m?.name || matId}</span>
                                </span>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: STRICTLY LEVEL-LOCKED PROGRESSION HISTORY (NO FUTURE SPOILERS!) */}
          {tab === 'progression' && (
            <div className="space-y-4">
              <div className="rounded-2xl bg-[#142254] border-2 border-[#3b57ab] p-4 text-sm text-[#dbeafe] leading-relaxed">
                Aquí solo aparecen los logros y sistemas que ya has alcanzado hasta el{' '}
                <strong className="text-[#ffd026]">Nivel {save.level}</strong>. Cada vez que subas a un nuevo
                hito, tu <strong className="text-[#7dd3fc]">Bot Guía interactivo</strong> te presentará la
                novedad sin adelantarte sorpresas futuras.
              </div>

              <div className="space-y-3">
                {unlockedMilestones.map((ms) => (
                  <div
                    key={ms.level}
                    className="rounded-2xl border-2 p-4 flex flex-col sm:flex-row items-start gap-4 bg-[#12264a] border-[#4ade80]/70"
                  >
                    <div className="flex items-center gap-3 shrink-0">
                      <div className="w-14 h-14 rounded-xl border-2 flex flex-col items-center justify-center font-num font-extrabold bg-[#22c55e] text-[#052e16] border-[#052e16]">
                        <span className="text-[10px] uppercase">Nv.</span>
                        <span className="text-lg leading-none">{ms.level}</span>
                      </div>
                      <div className="w-14 h-14 rounded-xl bg-[#1a2b66] border border-[#3c57ad] flex items-center justify-center">
                        <PokemonThumb dex={ms.guideDex} size={46} />
                      </div>
                    </div>

                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-[#4ade80] shrink-0" />
                        <h4 className="font-arcade text-base font-bold text-white">{ms.title}</h4>
                      </div>
                      <p className="text-xs text-[#cbdcf7] leading-relaxed">{ms.summary}</p>
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {ms.unlocks.map((u, idx) => (
                          <span
                            key={idx}
                            className="rounded-lg bg-[#0a112c] border border-[#2c4287] px-2.5 py-1 text-[11px] font-semibold text-[#e2ecff]"
                          >
                            • {u}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                ))}

                {/* Single mystery teaser for ONLY the very next milestone (no title/item spoilers!) */}
                {nextMilestone && (
                  <div className="rounded-2xl border-2 border-dashed border-[#ffd026]/65 bg-[#0e1634] p-4 flex items-center gap-4">
                    <div className="w-14 h-14 rounded-xl border-2 border-[#ffd026] bg-[#172452] flex flex-col items-center justify-center font-num font-extrabold text-[#ffd026] shrink-0">
                      <span className="text-[10px] uppercase">Nv.</span>
                      <span className="text-lg leading-none">{nextMilestone.level}</span>
                    </div>
                    <div className="space-y-1">
                      <div className="font-arcade text-base font-bold text-[#ffd026] flex items-center gap-1.5">
                        <Lock className="w-4 h-4" />
                        <span>Próximo desbloqueo en Nivel {nextMilestone.level}</span>
                      </div>
                      <p className="text-xs text-[#b8cef5]">
                        Sigue cuidando a tus Pokémon, completando minijuegos y expediciones para descubrir qué se
                        abre en el Nivel {nextMilestone.level}.
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 4: UNLOCKED WORKSHOPS & RECIPES ONLY */}
          {tab === 'buildings' && (
            <div className="space-y-5">
              {unlockedMachines.length === 0 ? (
                <div className="rounded-2xl bg-[#111c42] border-2 border-[#324a94] p-6 text-center space-y-2">
                  <Lock className="w-8 h-8 text-[#ffd026] mx-auto" />
                  <div className="font-arcade text-lg font-bold text-white">
                    Todavía no has desbloqueado talleres de producción
                  </div>
                  <p className="text-xs text-[#b8cef5] max-w-md mx-auto">
                    Sube al <strong className="text-[#ffd026]">Nivel {FEATURE_UNLOCK_LEVELS.mill}</strong>{' '}
                    cuidando a tu primer Pokémon y haciendo expediciones para abrir tu primer taller.
                  </p>
                </div>
              ) : (
                unlockedMachines.map((m) => {
                  const recipes = CRAFT_RECIPES.filter((r) => r.machineId === m.id);
                  return (
                    <div
                      key={m.id}
                      className="rounded-2xl bg-[#111c42] border-2 border-[#324a94] p-4 sm:p-5 space-y-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-3.5">
                          <div className="arcade-icon-box w-14 h-14 rounded-xl flex items-center justify-center shrink-0">
                            <img
                              src={getPropDataUrl(m.buildingPropId)}
                              alt={m.name}
                              className="w-11 h-11 object-contain [image-rendering:pixelated]"
                            />
                          </div>
                          <div>
                            <div className="font-arcade text-lg font-bold text-white">{m.name}</div>
                            <div className="text-xs text-[#b8cef5]">{m.subtitle}</div>
                          </div>
                        </div>
                        <span className="rounded-xl px-3 py-1.5 text-xs font-extrabold font-num border-2 bg-emerald-900/70 border-emerald-400 text-emerald-200">
                          Nv.{m.minLevel} · {m.buildCostCoins} monedas
                        </span>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                        {recipes.map((rec) => (
                          <div
                            key={rec.id}
                            className="rounded-xl bg-[#0b1330] border border-[#2b4085] p-3.5 flex items-start gap-3"
                          >
                            <div className="w-11 h-11 rounded-lg bg-[#162354] border border-[#3852a3] flex items-center justify-center shrink-0">
                              {rec.outputKind === 'food' ? (
                                <FoodPixelIcon foodId={rec.outputId} size={30} />
                              ) : rec.outputKind === 'material' ? (
                                <MaterialPixelIcon materialId={rec.outputId} size={30} />
                              ) : rec.outputKind === 'ball' ? (
                                <img
                                  src={getBallDataUrl(rec.outputId as BallId)}
                                  alt={rec.name}
                                  className="w-8 h-8 [image-rendering:pixelated]"
                                />
                              ) : rec.outputKind === 'medicine' ? (
                                <img
                                  src={getMedicineDataUrl(rec.outputId as MedicineId)}
                                  alt={rec.name}
                                  className="w-8 h-8 [image-rendering:pixelated]"
                                />
                              ) : (
                                <Sparkles className="w-5 h-5 text-[#f0abfc]" />
                              )}
                            </div>
                            <div className="min-w-0 flex-1 space-y-1.5">
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-bold text-xs text-white truncate">
                                  {rec.name} ×{rec.outputQty}
                                </span>
                                <span className="text-[11px] font-mono text-[#9dd6ff] shrink-0">
                                  {formatDurationHMS(rec.durationSec)}
                                </span>
                              </div>
                              <div className="flex flex-wrap gap-1.5">
                                {rec.ingredients.map((ing) => (
                                  <span
                                    key={ing.materialId}
                                    className="inline-flex items-center gap-1 rounded-md bg-[#131e4a] px-2 py-0.5 text-[10px] font-bold text-[#dbeafe]"
                                  >
                                    <MaterialPixelIcon materialId={ing.materialId} size={13} />
                                    <span>
                                      {ing.qty}× {MATERIAL_MAP.get(ing.materialId)?.name || ing.materialId}
                                    </span>
                                  </span>
                                ))}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })
              )}

              {nextMachine && (
                <div className="rounded-xl bg-[#0b1330] border border-[#2f468c] px-4 py-3 text-xs text-[#9fc2ff] flex items-center gap-2">
                  <Lock className="w-4 h-4 text-[#ffd026] shrink-0" />
                  <span>
                    En <strong className="text-[#ffd026]">Nivel {nextMachine.minLevel}</strong> se revelará un
                    nuevo taller de producción.
                  </span>
                </div>
              )}
            </div>
          )}

          {/* TAB 5: POKÉMON CLOTHING (ONLY VISIBLE ONCE NV.15+ AND FILTERED BY LEVEL) */}
          {tab === 'clothing' && clothingUnlocked && (
            <div className="space-y-4">
              <div className="rounded-2xl bg-gradient-to-r from-[#581c87]/80 to-[#1e1b4b] border-2 border-[#c084fc] p-4 text-sm text-[#f3e8ff] leading-relaxed">
                <strong className="text-[#ffd026]">Boutique de Ropa Pokémon:</strong> Compra prendas pixel art
                entrando en el <strong>edificio Tienda Valserena → Ropa Pokémon</strong> o colocando el edificio{' '}
                <strong>Boutique Pokémon</strong>. ¡Cada Pokémon ama ciertos estilos (+12% confort, +felicidad) y
                detesta otros (-10% confort, +estrés)!
              </div>

              <div className="flex items-center gap-2 overflow-x-auto pb-1">
                <button
                  onClick={() => setClothCat('all')}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-extrabold cursor-pointer border-2 ${
                    clothCat === 'all'
                      ? 'bg-[#ffd026] text-[#16182c] border-[#16182c]'
                      : 'bg-[#10193d] text-[#b8cef5] border-[#2d438a]'
                  }`}
                >
                  Desbloqueadas ({unlockedClothes.length})
                </button>
                {(['sombrero', 'prenda', 'accesorio'] as ClothingCategory[]).map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setClothCat(cat)}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-extrabold cursor-pointer border-2 ${
                      clothCat === cat
                        ? 'bg-[#ffd026] text-[#16182c] border-[#16182c]'
                        : 'bg-[#10193d] text-[#b8cef5] border-[#2d438a]'
                    }`}
                  >
                    {CLOTHING_CATEGORY_LABELS[cat]}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredClothes.map((item) => {
                  const st = CLOTHING_STYLE_LABELS[item.style];
                  const owned = save.clothingInventory[item.id] || 0;
                  return (
                    <div
                      key={item.id}
                      className="rounded-2xl bg-[#111c42] border-2 border-[#324a94] p-4 flex items-start gap-3.5"
                    >
                      <div className="arcade-icon-box w-14 h-14 rounded-xl flex items-center justify-center shrink-0">
                        <img
                          src={getClothingDataUrl(item.id)}
                          alt={item.name}
                          className="w-11 h-11 [image-rendering:pixelated]"
                        />
                      </div>
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="font-arcade text-sm font-bold text-white leading-tight">
                          {item.name}
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className="rounded-md px-2 py-0.5 text-[10px] font-extrabold text-[#0f172a]"
                            style={{ background: st.color }}
                          >
                            {st.label}
                          </span>
                          <span className="rounded-md bg-[#0b1330] px-2 py-0.5 text-[10px] font-num font-bold text-[#ffd026]">
                            Nv.{item.minLevel} · {item.price}m
                          </span>
                          {owned > 0 && (
                            <span className="rounded-md bg-emerald-900 px-2 py-0.5 text-[10px] font-bold text-emerald-200">
                              ×{owned}
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-[#b8cef5] leading-snug">{item.description}</p>
                      </div>
                    </div>
                  );
                })}
              </div>

              {hiddenClothesCount > 0 && (
                <div className="rounded-xl bg-[#0b1330] border border-[#2f468c] px-4 py-3 text-xs text-[#9fc2ff] flex items-center gap-2">
                  <Lock className="w-4 h-4 text-[#ffd026] shrink-0" />
                  <span>
                    Quedan <strong>{hiddenClothesCount}</strong> prendas de colección por descubrir en niveles
                    superiores.
                  </span>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
