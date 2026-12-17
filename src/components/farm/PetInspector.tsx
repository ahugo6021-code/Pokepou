import React, { useEffect, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Check,
  CheckCircle2,
  Clock,
  Compass,
  Droplets,
  Fence,
  Heart,
  HeartPulse,
  Home,
  Lock,
  Moon,
  Pencil,
  ShieldAlert,
  Shirt,
  Smile,
  Sparkles,
  Trash2,
  Users,
  Utensils,
  X,
} from 'lucide-react';
import { MEDICINES } from '../../farm/catalog';
import {
  CLOTHING_ITEMS,
  CLOTHING_MAP,
  CLOTHING_STYLE_LABELS,
  evaluateClothingReaction,
  getExpeditionExhaustion,
  getExpeditionLoseChance,
  getPokemonClothingPreferences,
  getPokemonExpeditionLootTable,
} from '../../farm/clothing';
import { getClothingDataUrl } from '../../farm/clothingArt';
import {
  ACCESSORIES,
  ACCESSORY_MAP,
  MATERIAL_MAP,
  MATERIALS,
  POKEMON_DROP_INTERVAL_SEC,
} from '../../farm/crafting';
import {
  evaluateEnclosureCompatibility,
  getEffectivePairScore,
  getRelationshipMeta,
} from '../../farm/enclosures';
import {
  CLEAN_COOLDOWN_MS,
  formatDurationHMS,
  getEvolutionRequirements,
  PET_COOLDOWN_MS,
  PLAY_COOLDOWN_MS,
} from '../../farm/engine';
import { getMedicineDataUrl } from '../../farm/pixelArt';
import { FEATURE_UNLOCK_LEVELS } from '../../farm/progression';
import type { EnclosureInfo, FarmPokemon, FarmSaveData, MedicineId } from '../../farm/types';
import { POKEDEX_MAP, TYPES, getPortraitUrl } from '../../game/pokedex';
import { FOODS, FOOD_CATEGORY_LABELS, FOOD_MAP } from '../../sanctuary/foods';
import { FoodPixelIcon, MaterialPixelIcon } from '../../sanctuary/FoodPixelIcon';
import { BEHAVIOR_LABELS, MOOD_META, PERSONALITIES, getLifeStage } from '../../sanctuary/speciesMeta';
import { CareMinigameModal, type MinigameMode } from './CareMinigameModal';

type InspectorTab = 'estado' | 'cuidar' | 'aventura' | 'estilo';

interface Props {
  pet: FarmPokemon;
  save: FarmSaveData;
  enclosures: EnclosureInfo[];
  onClose: () => void;
  onRename: (uid: string, name: string) => void;
  onCompleteGroom: (uid: string, quality: number) => void;
  onCompleteClean: (uid: string, quality: number) => void;
  onCompletePlay: (uid: string, scoreRatio: number) => void;
  onRest: (uid: string) => void;
  onFeed: (uid: string, foodId: string) => void;
  onUseMedicine: (uid: string, medId: MedicineId) => void;
  onAssignEnclosure: (uid: string, enclosureId: string) => void;
  onCollectDrop: (uid: string) => void;
  onEvolve: (uid: string) => void;
  onEquipAccessory: (uid: string, accId: string | null) => void;
  onEquipClothing: (uid: string, clothingId: string | null) => void;
  onSendExpedition: (uid: string, durationMin: 1 | 10) => void;
  onClaimExpedition: (uid: string) => void;
  onGiveDirectTreat: (uid: string, materialId: string) => void;
  onSetHouseMascot: (uid: string | null) => void;
  onRelease: (uid: string) => void;
}

const StatBar: React.FC<{ label: string; value: number; barColor: string }> = ({
  label,
  value,
  barColor,
}) => {
  const pct = Math.max(0, Math.min(100, Math.round(value)));
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-[11px] font-bold">
        <span className="text-[#b8ccf5]">{label}</span>
        <span className="font-num text-white">{pct}%</span>
      </div>
      <div className="h-2.5 rounded-full bg-[#090f26] border border-[#2a3c7c] overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-300 ${barColor}`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
};

export const PetInspector: React.FC<Props> = ({
  pet,
  save,
  enclosures,
  onClose,
  onRename,
  onCompleteGroom,
  onCompleteClean,
  onCompletePlay,
  onRest,
  onFeed,
  onUseMedicine,
  onAssignEnclosure,
  onCollectDrop,
  onEvolve,
  onEquipAccessory,
  onEquipClothing,
  onSendExpedition,
  onClaimExpedition,
  onGiveDirectTreat,
  onSetHouseMascot,
  onRelease,
}) => {
  const [tab, setTab] = useState<InspectorTab>(() => (pet.health !== 'sano' ? 'cuidar' : 'estado'));
  const [careSub, setCareSub] = useState<'comida' | 'botiquin'>(() =>
    pet.health !== 'sano' ? 'botiquin' : 'comida'
  );
  const [editingName, setEditingName] = useState(false);
  const [draftName, setDraftName] = useState(pet.nickname);
  const [minigame, setMinigame] = useState<MinigameMode | null>(null);
  const [confirmRelease, setConfirmRelease] = useState(false);
  const [nowMs, setNowMs] = useState(Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 500);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    setDraftName(pet.nickname);
    setEditingName(false);
    setMinigame(null);
    setConfirmRelease(false);
    if (pet.health !== 'sano') {
      setTab('cuidar');
      setCareSub('botiquin');
    } else if (pet.expedition && Date.now() >= pet.expedition.endsAtMs) {
      setTab('aventura');
    } else {
      setTab('estado');
      setCareSub('comida');
    }
  }, [pet.uid]);

  const sp = POKEDEX_MAP.get(pet.dex);
  const pMeta = PERSONALITIES[pet.personality];
  const moodMeta = MOOD_META[pet.mood];
  const favFood = FOOD_MAP.get(pet.favoriteFoodId);
  const hatedFood = FOOD_MAP.get(pet.dislikedFoodId);
  const dropMat = MATERIAL_MAP.get(pet.dropMaterialId);
  const dropPct = Math.min(100, Math.round((pet.dropProgressSec / POKEMON_DROP_INTERVAL_SEC) * 100));
  const typeNames = (sp?.types || []).map((t) => TYPES[t]?.name || t).join(' · ');
  const evoCheck = getEvolutionRequirements(pet, save.coins);
  const nextEvoSp = evoCheck.nextDex ? POKEDEX_MAP.get(evoCheck.nextDex) : null;
  const isHouseMascot = save.house?.mascotPetUid === pet.uid;
  const currentEnc = enclosures.find((e) => e.id === pet.enclosureId) || null;
  const rawCompat = evaluateEnclosureCompatibility(pet, currentEnc, save);
  const compat = isHouseMascot
    ? {
        score: 100,
        status: 'ideal' as const,
        pros: [
          '🏠 Vive dentro de Mi Casa: hábitat siempre 100% propicio para cualquier especie.',
          '✨ No sufre estrés por clima ni incompatibilidad de terreno.',
        ],
        cons: [] as string[],
      }
    : rawCompat;
  const hasCombatBoost = Boolean(pet.combatBoostUntilMs && pet.combatBoostUntilMs > nowMs);
  const consecutiveExp = pet.consecutiveExpeditions || 0;

  const penmates = save.pokemon
    .filter((o) => o.uid !== pet.uid && o.enclosureId === pet.enclosureId)
    .map((other) => {
      const score = getEffectivePairScore(save, pet, other);
      return { other, score, meta: getRelationshipMeta(score), samePen: true };
    });
  const outsideNotables = save.pokemon
    .filter((o) => o.uid !== pet.uid && o.enclosureId !== pet.enclosureId)
    .map((other) => {
      const score = getEffectivePairScore(save, pet, other);
      return { other, score, meta: getRelationshipMeta(score), samePen: false };
    })
    .filter((r) => r.score <= -25 || r.score >= 45)
    .slice(0, 3);
  const relationshipList = [...penmates, ...outsideNotables].sort((a, b) => a.score - b.score);

  // Real-time foraging expedition state
  const activeExp = pet.expedition;
  const isOnExp = Boolean(activeExp);
  const expRemSec = activeExp ? Math.max(0, Math.ceil((activeExp.endsAtMs - nowMs) / 1000)) : 0;
  const expTotalSec = activeExp ? activeExp.durationMin * 60 : 60;
  const expPct = activeExp
    ? Math.min(100, Math.max(0, Math.round(((expTotalSec - expRemSec) / Math.max(1, expTotalSec)) * 100)))
    : 0;
  const expReady = Boolean(activeExp && nowMs >= activeExp.endsAtMs);
  const expLoot = getPokemonExpeditionLootTable(pet.dex);
  const exh1 = getExpeditionExhaustion(1);
  const exh10 = getExpeditionExhaustion(10);
  const risk1 = Math.round(getExpeditionLoseChance(pet, 1, save.pokemon.length) * 100);
  const risk10 = Math.round(getExpeditionLoseChance(pet, 10, save.pokemon.length) * 100);
  const canStartExp = !isOnExp && pet.health === 'sano' && pet.energy >= 25 && pet.hunger >= 20;

  // Clothing wardrobe state (Level 15+)
  const clothingUnlocked = save.level >= FEATURE_UNLOCK_LEVELS.clothing_shop;
  const clothingPrefs = getPokemonClothingPreferences(pet);
  const equippedClothing = pet.equippedClothingId ? CLOTHING_MAP.get(pet.equippedClothingId) || null : null;
  const clothingReaction = pet.equippedClothingId
    ? evaluateClothingReaction(pet, pet.equippedClothingId)
    : null;
  const ownedClothes = CLOTHING_ITEMS.filter((c) => (save.clothingInventory[c.id] || 0) > 0);

  const petCd = Math.max(0, Math.ceil((PET_COOLDOWN_MS - (nowMs - pet.lastPetAt)) / 1000));
  const cleanCd = Math.max(0, Math.ceil((CLEAN_COOLDOWN_MS - (nowMs - pet.lastCleanAt)) / 1000));
  const playCd = Math.max(0, Math.ceil((PLAY_COOLDOWN_MS - (nowMs - pet.lastPlayAt)) / 1000));

  const spriteUrl = `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/${
    pet.isShiny ? 'shiny/' : ''
  }${pet.dex}.gif`;
  const fallbackUrl = sp ? getPortraitUrl(sp.pad, pet.isShiny) : '';

  const availableFoods = FOODS.filter((f) => (save.foodInventory[f.id] || 0) > 0);
  const directTreats = MATERIALS.filter(
    (m) => Boolean(m.directTreat) && (save.materialInventory[m.id] || 0) > 0
  );
  const ownedAccessories = ACCESSORIES.filter((a) => (save.accessoryInventory[a.id] || 0) > 0);
  const equippedAcc = pet.equippedAccessoryId ? ACCESSORY_MAP.get(pet.equippedAccessoryId) || null : null;
  const availableMeds = MEDICINES.filter((m) => (save.medicineInventory[m.id] || 0) > 0);

  // Alert indicators per tab
  const estadoAlert = pet.dropReadyQty > 0 || evoCheck.canEvolve;
  const cuidarAlert =
    pet.health !== 'sano' ||
    Boolean(pet.activeRequest && !isOnExp) ||
    pet.hunger < 30 ||
    pet.hygiene < 30;
  const aventuraAlert =
    expReady || compat.status === 'peligroso' || compat.status === 'incomodo';
  const estiloAlert = clothingReaction?.reaction === 'odia';

  const commitName = () => {
    if (draftName.trim()) onRename(pet.uid, draftName.trim());
    setEditingName(false);
  };

  const headerGrad =
    pet.preferredTheme === 'Acuático' || pet.preferredTheme === 'Nevado'
      ? 'from-[#2da4b5] to-[#19778a]'
      : pet.preferredTheme === 'Árido' || pet.preferredTheme === 'Volcánico'
      ? 'from-[#df7428] to-[#b84c12]'
      : pet.preferredTheme === 'Jungla' || pet.preferredTheme === 'Boscoso'
      ? 'from-[#3ab554] to-[#218536]'
      : pet.preferredTheme === 'Otoñal'
      ? 'from-[#8f4ae8] to-[#6324ba]'
      : 'from-[#357ae8] to-[#1e54ba]';

  const compatBadge =
    compat.status === 'ideal'
      ? 'bg-[#22c55e] text-[#052e16]'
      : compat.status === 'aceptable'
      ? 'bg-[#ffd026] text-[#16182c]'
      : compat.status === 'incomodo'
      ? 'bg-[#f97316] text-white'
      : 'bg-[#ef4444] text-white';

  const tabs: Array<{
    id: InspectorTab;
    label: string;
    icon: React.ReactNode;
    alert: boolean;
  }> = [
    { id: 'estado', label: 'Estado', icon: <Activity className="w-3.5 h-3.5" />, alert: estadoAlert },
    { id: 'cuidar', label: 'Cuidar', icon: <Heart className="w-3.5 h-3.5" />, alert: cuidarAlert },
    { id: 'aventura', label: 'Aventura', icon: <Compass className="w-3.5 h-3.5" />, alert: aventuraAlert },
    { id: 'estilo', label: 'Estilo', icon: <Shirt className="w-3.5 h-3.5" />, alert: estiloAlert },
  ];

  return (
    <>
      <div
        onClick={onClose}
        className="fixed inset-0 z-35 flex items-center justify-center p-3.5 sm:p-6 bg-[#070d24]/55 backdrop-blur-[2px]"
      >
        <aside
          onClick={(e) => e.stopPropagation()}
          className="arcade-window w-full max-w-[540px] max-h-[84%] flex flex-col rounded-2xl text-white overflow-hidden"
        >
          {/* Compact Single-Row Header */}
          <div
            className={`arcade-card rounded-none border-0 border-b-2 border-[#0c1229] bg-gradient-to-b ${headerGrad} px-3.5 py-2 flex items-center gap-2.5 shrink-0`}
          >
            <div className="arcade-icon-box w-11 h-11 rounded-xl flex items-center justify-center shrink-0 relative z-10">
              <img
                src={spriteUrl}
                alt={pet.nickname}
                onError={(e) => {
                  const img = e.currentTarget;
                  if (img.dataset.fb !== '1' && fallbackUrl) {
                    img.dataset.fb = '1';
                    img.src = fallbackUrl;
                  }
                }}
                className="max-h-9 max-w-9 object-contain [image-rendering:pixelated]"
              />
            </div>

            <div className="min-w-0 flex-1 relative z-10">
              {editingName ? (
                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    maxLength={18}
                    autoFocus
                    value={draftName}
                    onChange={(e) => setDraftName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') commitName();
                      if (e.key === 'Escape') setEditingName(false);
                    }}
                    className="w-full rounded-lg border-2 border-[#ffd026] bg-[#0e1636] px-2.5 py-0.5 text-sm font-bold text-white focus:outline-none"
                  />
                  <button
                    onClick={commitName}
                    aria-label="Guardar nombre"
                    className="w-7 h-7 rounded-lg bg-[#ffd026] text-[#16182c] flex items-center justify-center shrink-0 cursor-pointer"
                  >
                    <Check className="w-4 h-4 stroke-[3]" />
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-1.5 flex-wrap">
                  <h2 className="font-arcade arcade-text text-base sm:text-lg font-bold truncate leading-tight">
                    {pet.nickname}
                  </h2>
                  <button
                    onClick={() => setEditingName(true)}
                    aria-label="Cambiar nombre"
                    className="p-1 rounded-md bg-black/25 hover:bg-black/45 text-white cursor-pointer"
                  >
                    <Pencil className="w-3 h-3" />
                  </button>
                  <span className="text-[11px] font-bold text-[#fef08a] whitespace-nowrap">
                    · {moodMeta.label}
                  </span>
                </div>
              )}

              <div className="text-[11px] font-semibold text-white/92 truncate">
                {sp?.name} · {typeNames} · {pet.ageDays}d ({getLifeStage(pet.ageDays)})
                {pet.isShiny ? ' · ★ SHINY' : ''}
                {(pet.battleWins || 0) > 0 ? ` · ${pet.battleWins}V` : ''}
                {hasCombatBoost ? ' · +12%' : ''}
              </div>
            </div>

            <button
              onClick={onClose}
              aria-label="Cerrar ficha"
              className="relative z-10 w-8 h-8 rounded-full bg-white border-2 border-[#0c1229] flex items-center justify-center text-[#e53935] hover:scale-105 active:scale-95 transition-transform cursor-pointer shrink-0"
            >
              <X className="w-4 h-4 stroke-[3]" />
            </button>
          </div>

          {/* Sleek Single-Line Segmented Tab Bar */}
          <div className="grid grid-cols-4 gap-1.5 px-2.5 py-1.5 bg-[#0d1536] border-b-2 border-[#263875] shrink-0">
            {tabs.map((t) => {
              const active = tab === t.id;
              return (
                <button
                  key={t.id}
                  onClick={() => setTab(t.id)}
                  className={`relative h-9 rounded-xl border-2 px-2 flex items-center justify-center gap-1.5 text-[11px] sm:text-xs font-extrabold whitespace-nowrap transition-all cursor-pointer ${
                    active
                      ? 'bg-gradient-to-b from-[#ffd026] to-[#f59e0b] text-[#16182c] border-white shadow'
                      : 'bg-[#152254] text-[#b8ccf5] border-[#2c438a] hover:bg-[#1e3173] hover:text-white'
                  }`}
                >
                  {t.icon}
                  <span>{t.label}</span>
                  {t.alert && (
                    <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-[#ef4444] border border-white" />
                  )}
                </button>
              );
            })}
          </div>

          {/* Focused Scrollable Tab Body (min-h-0 guarantees zero clipping!) */}
          <div className="flex-1 min-h-0 overflow-y-auto p-3 sm:p-4 space-y-3">
          {/* ============ TAB 1: ESTADO ============ */}
          {tab === 'estado' && (
            <>
              {/* Active Comic Request Banner */}
              {pet.activeRequest && !isOnExp && (
                <button
                  type="button"
                  onClick={() => setTab('cuidar')}
                  className="w-full text-left rounded-xl bg-white text-[#0f172a] border-2 border-[#0f172a] px-3 py-2 text-xs font-extrabold flex items-center justify-between gap-2 shadow cursor-pointer hover:bg-amber-50"
                >
                  <span>💬 “{pet.activeRequest.text}”</span>
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#ffd026] text-[#111b40] whitespace-nowrap">
                    +28m → Cuidar
                  </span>
                </button>
              )}

              {/* Health / Behavior Status */}
              {pet.health !== 'sano' ? (
                <div className="arcade-card bg-gradient-to-b from-[#de5252] to-[#b52d2d] p-3 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0 relative z-10">
                    <AlertTriangle className="w-4 h-4 text-[#ffd026] shrink-0" />
                    <div className="text-xs font-bold text-white leading-snug">
                      Está <span className="capitalize underline">{pet.health}</span>.{' '}
                      {pet.health === 'debilitado'
                        ? '¡Cúralo pronto para que recupere vitalidad!'
                        : 'Usa medicina o dale descanso en Cuidar.'}
                    </div>
                  </div>
                  <button
                    disabled={isOnExp}
                    onClick={() => {
                      setTab('cuidar');
                      setCareSub('botiquin');
                    }}
                    className="arcade-btn-gold disabled:opacity-50 relative z-10 rounded-lg text-xs font-extrabold px-2.5 py-1.5 whitespace-nowrap cursor-pointer"
                  >
                    Ir a Curar
                  </button>
                </div>
              ) : (
                <div className="rounded-xl bg-[#0d1536] border-2 border-[#263875] px-3 py-2 text-xs flex items-center justify-between">
                  <span className="text-[#9cb4e6]">
                    Salud: <strong className="text-[#52e06b]">Sano</strong>
                  </span>
                  <span className="font-semibold text-white truncate ml-2">
                    {isOnExp ? 'De expedición real' : isHouseMascot ? '🏠 En Mi Casa' : BEHAVIOR_LABELS[pet.behavior]}
                  </span>
                </div>
              )}

              {/* House Mascot Assignment Card */}
              <div
                className={`rounded-xl border-2 p-2.5 flex items-center justify-between gap-2 text-xs ${
                  isHouseMascot
                    ? 'bg-[#231947] border-[#c084fc]/80'
                    : 'bg-[#0d1536] border-[#263875]'
                }`}
              >
                <div className="min-w-0">
                  <div className="font-extrabold text-white flex items-center gap-1.5">
                    <Home className="w-3.5 h-3.5 text-[#f0abfc] shrink-0" />
                    <span>{isHouseMascot ? 'Mascota de Mi Casa' : 'Vivir dentro de Mi Casa'}</span>
                  </div>
                  <div className="text-[10.5px] text-[#b8ccf5] leading-snug">
                    {isHouseMascot
                      ? 'Hábitat 100% ideal siempre · No sale al exterior.'
                      : 'En tu casa nunca sufre por hábitat y se queda dentro.'}
                  </div>
                </div>
                <button
                  type="button"
                  disabled={isOnExp}
                  onClick={() => onSetHouseMascot(isHouseMascot ? null : pet.uid)}
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-extrabold whitespace-nowrap cursor-pointer shrink-0 disabled:opacity-50 ${
                    isHouseMascot
                      ? 'bg-[#17234f] hover:bg-[#223475] border border-[#60a5fa] text-[#dbe8ff]'
                      : 'bg-[#7c3aed] hover:bg-[#6d28d9] border border-[#d8b4fe] text-white'
                  }`}
                >
                  {isHouseMascot ? 'Sacar al patio' : 'Llevar a casa'}
                </button>
              </div>

              {/* 6 Core Needs */}
              <div className="grid grid-cols-2 gap-2.5 rounded-xl bg-[#0d1536] border-2 border-[#263875] p-3">
                <StatBar
                  label="Vitalidad"
                  value={pet.vitality}
                  barColor={pet.vitality < 45 ? 'bg-[#ef4444]' : 'bg-[#22c55e]'}
                />
                <StatBar label="Saciedad" value={pet.hunger} barColor="bg-[#ffbe2e]" />
                <StatBar label="Felicidad" value={pet.happiness} barColor="bg-[#45d963]" />
                <StatBar label="Higiene" value={pet.hygiene} barColor="bg-[#38bdf8]" />
                <StatBar label="Energía" value={pet.energy} barColor="bg-[#a78bfa]" />
                <StatBar label="Vínculo" value={pet.bond} barColor="bg-[#f472b6]" />
              </div>

              {/* Resource Production Card */}
              <div className="rounded-xl bg-[#0d1536] border-2 border-[#263875] p-3 flex items-center justify-between gap-2 text-xs">
                <div className="min-w-0 flex-1">
                  <div className="font-bold text-[#ffd026] flex items-center gap-1.5">
                    <MaterialPixelIcon materialId={pet.dropMaterialId} size={18} />
                    <span>Produce: {dropMat?.name || 'Recurso'}</span>
                  </div>
                  <div className="text-[11px] text-[#b4c8f2] mt-0.5">
                    {pet.dropReadyQty > 0
                      ? `¡${pet.dropReadyQty} unidad(es) lista(s) para recoger!`
                      : `Progreso: ${dropPct}% (requiere estar sano y feliz)`}
                  </div>
                </div>
                {pet.dropReadyQty > 0 && (
                  <button
                    onClick={() => onCollectDrop(pet.uid)}
                    className="arcade-btn-gold rounded-lg px-3 py-2 text-xs font-extrabold whitespace-nowrap cursor-pointer shrink-0"
                  >
                    Recoger ×{pet.dropReadyQty}
                  </button>
                )}
              </div>

              {/* Evolution Tracker */}
              {evoCheck.hasNextStage && (
                <div className="rounded-xl bg-[#0d1536] border-2 border-[#3b529e] p-3 space-y-2 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-arcade text-sm font-bold text-[#ffd026] flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4" />
                      <span>Evolución → {nextEvoSp?.name || 'Siguiente fase'}</span>
                    </span>
                    <span className="font-num text-[11px] font-bold text-[#9dd6ff] whitespace-nowrap">
                      {Math.floor(evoCheck.currentPoints)} / {evoCheck.requiredPoints} pts
                    </span>
                  </div>
                  <div className="h-2.5 rounded-full bg-[#070d24] border border-[#2a3c7c] overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-[#f59e0b] to-[#fde047] transition-all duration-300"
                      style={{
                        width: `${Math.min(100, (evoCheck.currentPoints / Math.max(1, evoCheck.requiredPoints)) * 100)}%`,
                      }}
                    />
                  </div>
                  {evoCheck.canEvolve ? (
                    <button
                      onClick={() => onEvolve(pet.uid)}
                      className="arcade-btn-gold w-full rounded-xl font-arcade text-sm font-bold py-2.5 px-4 flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Sparkles className="w-4 h-4" />
                      <span>¡Evolucionar ({evoCheck.requiredCoins} monedas)!</span>
                    </button>
                  ) : (
                    <div className="space-y-0.5 text-[11px] text-[#b4c8f2]">
                      {evoCheck.missing.map((m, idx) => (
                        <div key={idx}>• {m}</div>
                      ))}
                      <div className="text-[10px] text-[#ffd026] pt-0.5 leading-snug">
                        Sube la barra mimando, bañando, jugando, dando su comida favorita, completando expediciones/batallas o con Tónico Evo (+90 pts).
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Release Pokémon (Permanent, Zero Reward) */}
              <div className="rounded-xl bg-[#180f24] border-2 border-rose-900/80 p-3 space-y-2 text-xs">
                {save.pokemon.length <= 1 ? (
                  <div className="flex items-center justify-between gap-2 text-rose-200/75">
                    <span className="flex items-center gap-1.5 font-bold">
                      <Trash2 className="w-3.5 h-3.5 shrink-0" />
                      <span>Liberar Pokémon</span>
                    </span>
                    <span className="text-[11px] font-semibold">
                      No puedes liberar a tu único Pokémon
                    </span>
                  </div>
                ) : !confirmRelease ? (
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-bold text-rose-200">Liberar a {pet.nickname}</div>
                      <div className="text-[10.5px] text-rose-200/70">
                        Lo elimina de tu granja sin recibir monedas ni objetos.
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setConfirmRelease(true)}
                      className="px-3 py-1.5 rounded-lg bg-rose-900/80 hover:bg-rose-700 border border-rose-400/70 text-rose-100 text-[11px] font-extrabold flex items-center gap-1.5 whitespace-nowrap cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Liberar</span>
                    </button>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <p className="text-[11px] font-bold text-rose-100 leading-snug">
                      ¿Seguro que quieres liberar a <span className="text-[#ffd026]">{pet.nickname}</span>? Se marchará para siempre y no recibirás nada a cambio.
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setConfirmRelease(false)}
                        className="py-1.5 rounded-lg bg-[#152254] hover:bg-[#1e3173] border border-[#3955ad] text-xs font-extrabold text-white cursor-pointer"
                      >
                        Cancelar
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setConfirmRelease(false);
                          onRelease(pet.uid);
                        }}
                        className="py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 border border-rose-200 text-xs font-extrabold text-white cursor-pointer"
                      >
                        Sí, liberar ya
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </>
          )}

          {/* ============ TAB 2: CUIDAR ============ */}
          {tab === 'cuidar' && (
            <>
              {isOnExp && (
                <div className="rounded-xl bg-sky-950/75 border-2 border-sky-400 p-3 text-xs text-sky-100 font-bold">
                  {pet.nickname} está de expedición real. Podrás cuidarlo en cuanto regrese.
                </div>
              )}

              {/* Care Gratitude Tip Banner */}
              <div className="rounded-xl bg-amber-950/55 border-2 border-amber-400/70 px-3 py-2 text-[11px] text-amber-100 font-bold flex items-center gap-2">
                <span className="text-base shrink-0">💎</span>
                <span>
                  Mimar, bañar o jugar deja <strong className="text-[#ffd026]">propina en monedas</strong> y una{' '}
                  <strong className="text-[#ffd026]">Piedrita Brillante (48m)</strong> si queda feliz.
                </span>
              </div>

              {/* 4 Tactile Care Actions */}
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => !isOnExp && petCd === 0 && setMinigame('groom')}
                  disabled={isOnExp || petCd > 0}
                  className="disabled:opacity-45 min-h-[52px] rounded-xl px-3 py-2 bg-gradient-to-b from-[#e85678] to-[#b82c4e] border-2 border-[#16182c] flex items-center justify-center gap-2 text-white text-xs font-extrabold cursor-pointer active:translate-y-0.5"
                >
                  <Heart className="w-4 h-4 shrink-0" />
                  <span className="font-num">{petCd > 0 ? `Mimar (${formatDurationHMS(petCd)})` : 'Mimar (aleatorio)'}</span>
                </button>

                <button
                  onClick={() => !isOnExp && cleanCd === 0 && setMinigame('clean')}
                  disabled={isOnExp || cleanCd > 0}
                  className="disabled:opacity-45 min-h-[52px] rounded-xl px-3 py-2 bg-gradient-to-b from-[#38bdf8] to-[#0284c7] border-2 border-[#16182c] flex items-center justify-center gap-2 text-white text-xs font-extrabold cursor-pointer active:translate-y-0.5"
                >
                  <Droplets className="w-4 h-4 shrink-0" />
                  <span className="font-num">{cleanCd > 0 ? `Bañar (${formatDurationHMS(cleanCd)})` : 'Bañar (aleatorio)'}</span>
                </button>

                <button
                  onClick={() => !isOnExp && playCd === 0 && setMinigame('play')}
                  disabled={isOnExp || playCd > 0 || pet.health !== 'sano' || pet.energy < 18}
                  className="disabled:opacity-45 min-h-[52px] rounded-xl px-3 py-2 bg-gradient-to-b from-[#45cf60] to-[#22963b] border-2 border-[#16182c] flex items-center justify-center gap-2 text-white text-xs font-extrabold cursor-pointer active:translate-y-0.5"
                >
                  <Smile className="w-4 h-4 shrink-0" />
                  <span className="font-num">{playCd > 0 ? `Jugar (${formatDurationHMS(playCd)})` : 'Jugar (aleatorio)'}</span>
                </button>

                <button
                  disabled={isOnExp}
                  onClick={() => onRest(pet.uid)}
                  className="disabled:opacity-45 min-h-[52px] rounded-xl px-3 py-2 bg-gradient-to-b from-[#7a52e5] to-[#522db5] border-2 border-[#16182c] flex items-center justify-center gap-2 text-white text-xs font-extrabold cursor-pointer active:translate-y-0.5"
                >
                  <Moon className="w-4 h-4 shrink-0" />
                  <span>Dormir / Descansar</span>
                </button>
              </div>

              {/* Comida vs Botiquín Switcher */}
              <div className="grid grid-cols-2 gap-1.5 pt-1">
                <button
                  onClick={() => setCareSub('comida')}
                  className={`py-2 rounded-xl border-2 text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer ${
                    careSub === 'comida'
                      ? 'bg-[#e58c28] border-[#ffd026] text-white'
                      : 'bg-[#111b40] border-[#263875] text-[#b4c8f2]'
                  }`}
                >
                  <Utensils className="w-3.5 h-3.5" />
                  <span>Despensa ({availableFoods.length + directTreats.length})</span>
                </button>
                <button
                  onClick={() => setCareSub('botiquin')}
                  className={`py-2 rounded-xl border-2 text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer ${
                    careSub === 'botiquin'
                      ? 'bg-[#2da4b5] border-[#7dd3fc] text-white'
                      : 'bg-[#111b40] border-[#263875] text-[#b4c8f2]'
                  }`}
                >
                  <HeartPulse className="w-3.5 h-3.5" />
                  <span>
                    Botiquín ({availableMeds.length}){pet.health !== 'sano' ? ' !' : ''}
                  </span>
                </button>
              </div>

              {careSub === 'comida' ? (
                <div className="rounded-xl border-2 border-[#394e96] bg-[#0d1536] p-3 space-y-2.5">
                  <div className="flex items-center justify-between text-[11px] font-bold">
                    <span className="text-[#86efac]">★ Fav: {favFood?.name || 'Bayas'}</span>
                    <span className="text-[#fca5a5]">✕ Odia: {hatedFood?.name || '—'}</span>
                  </div>
                  {availableFoods.length === 0 ? (
                    <p className="text-xs text-[#b4c8f2]">
                      Sin comida cocinada. Compra fruta en la Tienda u hornea pan/postres en tus talleres.
                    </p>
                  ) : (
                    <div className="grid grid-cols-2 gap-1.5 max-h-52 overflow-y-auto">
                      {availableFoods.map((f) => {
                        const qty = save.foodInventory[f.id] || 0;
                        const isFav = pet.favoriteFoodId === f.id;
                        const isHated = pet.dislikedFoodId === f.id || pet.dislikedCategory === f.category;
                        return (
                          <button
                            key={f.id}
                            disabled={isOnExp}
                            onClick={() => onFeed(pet.uid, f.id)}
                            className={`disabled:opacity-50 flex items-center gap-2 rounded-lg p-2 text-left border-2 text-xs font-bold cursor-pointer ${
                              isHated
                                ? 'border-rose-500 bg-rose-950/60 text-rose-200'
                                : isFav
                                ? 'border-[#ffd026] bg-[#2a3b82] text-white'
                                : 'border-[#273978] bg-[#0b122e] text-[#dbe8ff] hover:border-[#4b67bd]'
                            }`}
                          >
                            <FoodPixelIcon foodId={f.id} size={22} />
                            <div className="min-w-0 flex-1">
                              <div className="truncate">
                                {f.name}
                                {isFav ? ' ★' : isHated ? ' ✕' : ''}
                              </div>
                              <div className="font-num text-[11px] text-[#ffd026]">
                                ×{qty} {isHated ? '· Odia' : ''}
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {directTreats.length > 0 && (
                    <div className="pt-2 border-t border-[#2b408c] space-y-1.5">
                      <div className="text-[11px] font-bold text-[#86efac]">
                        Bayas y hierbas frescas (capricho directo)
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {directTreats.map((mat) => {
                          const qty = save.materialInventory[mat.id] || 0;
                          return (
                            <button
                              key={mat.id}
                              disabled={isOnExp}
                              onClick={() => onGiveDirectTreat(pet.uid, mat.id)}
                              className="disabled:opacity-50 px-2.5 py-1.5 rounded-lg bg-[#0d1c3d] hover:bg-[#162d5e] border border-[#34d399]/70 text-[11px] font-bold text-[#d1fae5] flex items-center gap-1.5 cursor-pointer"
                            >
                              <MaterialPixelIcon materialId={mat.id} size={15} />
                              <span>
                                {mat.name} ×{qty}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="rounded-xl border-2 border-[#ff6b6b]/70 bg-[#181842] p-3 space-y-2">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="text-[#ff9c9c]">Botiquín de pociones</span>
                    <span className="text-[10px] font-semibold text-[#9eb5e6]">Edificio Tienda</span>
                  </div>
                  {availableMeds.length === 0 ? (
                    <p className="text-xs text-[#b4c8f2]">
                      No tienes medicinas. Cómpralas en el edificio Tienda o usa la Enfermería Spa.
                    </p>
                  ) : (
                    <div className="grid grid-cols-1 gap-1.5">
                      {availableMeds.map((m) => {
                        const qty = save.medicineInventory[m.id] || 0;
                        return (
                          <button
                            key={m.id}
                            disabled={isOnExp}
                            onClick={() => onUseMedicine(pet.uid, m.id)}
                            className="disabled:opacity-50 flex items-center gap-2.5 rounded-lg p-2.5 text-left border-2 border-[#2b3e82] bg-[#0b122e] hover:border-[#ffd026] text-xs cursor-pointer"
                          >
                            <img
                              src={getMedicineDataUrl(m.id)}
                              alt={m.name}
                              className="w-7 h-7 [image-rendering:pixelated]"
                            />
                            <div className="min-w-0 flex-1">
                              <div className="font-bold text-white">
                                {m.name} <span className="font-num text-[#ffd026]">×{qty}</span>
                              </div>
                              <div className="text-[11px] text-[#b4c8f2] truncate">{m.description}</div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </>
          )}

          {/* ============ TAB 3: AVENTURA & HÁBITAT ============ */}
          {tab === 'aventura' && (
            <>
              {/* Real-Time Foraging Expedition Card */}
              <div
                className={`rounded-xl border-2 p-3 space-y-2.5 text-xs ${
                  expReady
                    ? 'border-[#ffd026] bg-emerald-950/75'
                    : isOnExp
                    ? 'border-[#38bdf8] bg-[#10204a]'
                    : 'border-[#334d99] bg-[#0f1940]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-arcade text-sm font-bold text-[#ffd026] flex items-center gap-1.5">
                    <Compass className="w-4 h-4" />
                    <span>Expedición Real</span>
                  </span>
                  <span className="text-[10px] font-bold text-[#9dd6ff] truncate">{expLoot.zoneName}</span>
                </div>

                {/* Consecutive expedition fatigue indicator */}
                {consecutiveExp >= 2 && (
                  <div className="rounded-lg bg-amber-950/75 border border-amber-400 px-2.5 py-1.5 text-[11px] font-bold text-amber-200 flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                    <span>
                      Fatiga acumulada: {consecutiveExp} salidas seguidas. Dale Dormir o Spa para evitar estrés.
                    </span>
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-1.5">
                  {expLoot.primaryItems.map((matId) => {
                    const mat = MATERIAL_MAP.get(matId);
                    return (
                      <span
                        key={matId}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#09112b] border border-[#2c438a] text-[10px] font-bold text-[#dbe8ff]"
                      >
                        <MaterialPixelIcon materialId={matId} size={14} />
                        <span>{mat?.name || matId}</span>
                      </span>
                    );
                  })}
                  {expLoot.bonusItems.slice(0, 2).map((matId) => {
                    const mat = MATERIAL_MAP.get(matId);
                    return (
                      <span
                        key={matId}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#1e1b4b] border border-[#8b5cf6]/60 text-[10px] font-bold text-[#e9d5ff]"
                      >
                        <MaterialPixelIcon materialId={matId} size={14} />
                        <span>{mat?.name || matId}</span>
                      </span>
                    );
                  })}
                </div>

                {isOnExp ? (
                  expReady ? (
                    <button
                      onClick={() => onClaimExpedition(pet.uid)}
                      className="arcade-btn-gold w-full py-2.5 rounded-xl font-arcade text-sm font-bold cursor-pointer animate-pulse"
                    >
                      ¡Recibir Botín de Expedición!
                    </button>
                  ) : (
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-[11px] font-bold text-[#bae6fd]">
                        <span className="flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5 text-[#ffd026]" />
                          Explorando ({activeExp?.durationMin} min reales)...
                        </span>
                        <span className="font-mono text-[#ffd026]">{formatDurationHMS(expRemSec)}</span>
                      </div>
                      <div className="h-2.5 rounded-full bg-[#070d24] border border-[#2a3c7c] overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-[#38bdf8] to-[#52e06b] transition-all duration-300"
                          style={{ width: `${expPct}%` }}
                        />
                      </div>
                    </div>
                  )
                ) : (
                  <div className="space-y-2">
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        disabled={!canStartExp}
                        onClick={() => onSendExpedition(pet.uid, 1)}
                        className={`rounded-xl p-2.5 border-2 text-left transition-all ${
                          canStartExp
                            ? 'bg-[#172a66] hover:bg-[#203885] border-[#38bdf8] cursor-pointer'
                            : 'bg-[#0b122e] border-[#25366b] opacity-50 cursor-not-allowed'
                        }`}
                      >
                        <div className="font-arcade text-xs font-bold text-[#ffd026]">1 min real</div>
                        <div className="text-[10px] text-white font-bold mt-0.5">
                          {exh1.minQty}–{exh1.maxQty} obj · +{exh1.xpReward} EXP
                        </div>
                        <div className="text-[10px] text-[#fca5a5] mt-0.5">
                          -{exh1.energyLoss} Ene · Riesgo {risk1}%
                        </div>
                      </button>

                      <button
                        disabled={!canStartExp}
                        onClick={() => onSendExpedition(pet.uid, 10)}
                        className={`rounded-xl p-2.5 border-2 text-left transition-all ${
                          canStartExp
                            ? 'bg-[#2a1c54] hover:bg-[#3a2773] border-[#c084fc] cursor-pointer'
                            : 'bg-[#0b122e] border-[#25366b] opacity-50 cursor-not-allowed'
                        }`}
                      >
                        <div className="font-arcade text-xs font-bold text-[#ffd026]">10 min reales</div>
                        <div className="text-[10px] text-white font-bold mt-0.5">
                          {exh10.minQty}–{exh10.maxQty} obj · +{exh10.xpReward} EXP
                        </div>
                        <div className="text-[10px] text-[#fca5a5] mt-0.5">
                          -{exh10.energyLoss} Ene · Riesgo {risk10}%
                        </div>
                      </button>
                    </div>
                    {!canStartExp && (
                      <div className="text-[10px] font-bold text-[#fca5a5]">
                        Necesita estar sano, ≥25% energía y ≥20% saciedad para salir.
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Enclosure Selector */}
              <div className="rounded-xl bg-[#0d1536] border-2 border-[#263875] p-3 space-y-2">
                <span className="font-arcade text-sm font-bold text-[#ffd026] flex items-center gap-1.5">
                  <Fence className="w-4 h-4" />
                  <span>Recinto y Bioma</span>
                </span>
                {enclosures.length === 0 ? (
                  <p className="text-xs text-[#ffd026]">
                    Construye un recinto cerrado con vallas para alojar a tus Pokémon.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 gap-1.5">
                    {enclosures.map((enc, idx) => {
                      const active = enc.id === pet.enclosureId;
                      const previewComp = evaluateEnclosureCompatibility(pet, enc, save);
                      return (
                        <button
                          key={enc.id}
                          onClick={() => onAssignEnclosure(pet.uid, enc.id)}
                          className={`w-full text-left rounded-lg px-3 py-2 text-xs font-bold border-2 transition-colors flex items-center justify-between cursor-pointer ${
                            active
                              ? 'border-[#ffd026] bg-[#1e2f6e] text-white'
                              : 'border-[#253670] bg-[#0a1029] text-[#b4c8f2] hover:border-[#4b67bd]'
                          }`}
                        >
                          <span>
                            Recinto #{idx + 1} · {enc.dominantTheme}
                          </span>
                          <span
                            className={`font-num ${
                              previewComp.score >= 80
                                ? 'text-[#52e06b]'
                                : previewComp.score < 45
                                ? 'text-[#f87171]'
                                : 'text-[#ffd026]'
                            }`}
                          >
                            {previewComp.score}%
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Environmental Sensitivity */}
              <div
                className={`rounded-xl border-2 p-3 space-y-2 text-xs ${
                  compat.status === 'peligroso' || compat.status === 'incomodo'
                    ? 'border-[#ef4444] bg-[#2a1228]'
                    : 'border-[#263875] bg-[#0d1536]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-arcade text-sm font-bold text-[#ffd026] flex items-center gap-1.5">
                    <ShieldAlert className="w-4 h-4" />
                    <span>Sensibilidad Ambiental</span>
                  </span>
                  <span className={`rounded-md px-2 py-0.5 text-[11px] font-num font-extrabold ${compatBadge}`}>
                    {compat.score}% · {compat.status.toUpperCase()}
                  </span>
                </div>
                {compat.cons.map((c, i) => (
                  <div key={i} className="flex items-start gap-1.5 text-[#fca5a5] font-semibold leading-snug">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#ef4444]" />
                    <span>{c}</span>
                  </div>
                ))}
                {compat.pros.map((pr, i) => (
                  <div key={i} className="flex items-start gap-1.5 text-[#86efac] font-semibold leading-snug">
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#4ade80]" />
                    <span>{pr}</span>
                  </div>
                ))}
              </div>

              {/* Social Relationships */}
              <div className="rounded-xl bg-[#0d1536] border-2 border-[#263875] p-3 space-y-2 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-arcade text-sm font-bold text-[#ffd026] flex items-center gap-1.5">
                    <Users className="w-4 h-4 text-[#7dd3fc]" />
                    <span>Amigos y Enemigos</span>
                  </span>
                  <span className="text-[10px] text-[#9eb5e6]">{penmates.length} en su corral</span>
                </div>
                {relationshipList.length === 0 ? (
                  <p className="text-[11px] text-[#b4c8f2] leading-snug">
                    Está solo en su corral. Al convivir con otros Pokémon forjarán amistades o rivalidades.
                  </p>
                ) : (
                  <div className="space-y-1.5">
                    {relationshipList.map(({ other, score, meta, samePen }) => (
                      <div
                        key={other.uid}
                        className={`rounded-lg px-2.5 py-1.5 border flex items-center justify-between gap-2 ${
                          score <= -20
                            ? 'bg-rose-950/55 border-rose-500/60'
                            : score >= 25
                            ? 'bg-emerald-950/45 border-emerald-500/50'
                            : 'bg-[#131e4a] border-[#2c438a]'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="font-bold text-white truncate">
                            {other.nickname}
                            {!samePen && (
                              <span className="text-[10px] text-[#9eb5e6] font-normal ml-1">(otro corral)</span>
                            )}
                          </div>
                        </div>
                        <span
                          className={`px-2 py-0.5 rounded-md border font-extrabold text-[10px] whitespace-nowrap shrink-0 ${meta.badgeClass}`}
                        >
                          {meta.icon} {meta.label} ({score > 0 ? `+${score}` : score})
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}

          {/* ============ TAB 4: ESTILO & PERFIL ============ */}
          {tab === 'estilo' && (
            <>
              {/* Clothing Wardrobe */}
              <div className="rounded-xl bg-[#0d1536] border-2 border-[#394e96] p-3 space-y-2.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-arcade text-sm font-bold text-[#f472b6] flex items-center gap-1.5">
                    <Shirt className="w-4 h-4" />
                    <span>Vestuario Pokémon</span>
                  </span>
                  <span className="text-[10px] font-bold text-[#9eb5e6] flex items-center gap-1">
                    {clothingUnlocked ? (
                      <span>Edificio Tienda</span>
                    ) : (
                      <>
                        <Lock className="w-3 h-3" />
                        <span>Nv.{FEATURE_UNLOCK_LEVELS.clothing_shop}</span>
                      </>
                    )}
                  </span>
                </div>

                <div className="flex flex-wrap gap-1.5 text-[10px]">
                  <span className="px-2 py-0.5 rounded bg-emerald-950/70 border border-emerald-500/60 text-emerald-200 font-bold">
                    Ama: {clothingPrefs.lovedStyles.map((s) => CLOTHING_STYLE_LABELS[s]).join(', ')}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-rose-950/70 border border-rose-500/60 text-rose-200 font-bold">
                    Odia: {clothingPrefs.hatedStyles.map((s) => CLOTHING_STYLE_LABELS[s]).join(', ')}
                  </span>
                </div>

                {equippedClothing && clothingReaction && (
                  <div
                    className={`rounded-xl border-2 p-2.5 flex items-center gap-2.5 ${
                      clothingReaction.reaction === 'ama'
                        ? 'bg-emerald-950/65 border-emerald-400'
                        : clothingReaction.reaction === 'odia'
                        ? 'bg-rose-950/65 border-rose-400'
                        : 'bg-[#152254] border-[#3d56ab]'
                    }`}
                  >
                    <img
                      src={getClothingDataUrl(equippedClothing.id)}
                      alt={equippedClothing.name}
                      className="w-9 h-9 object-contain [image-rendering:pixelated] shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="font-bold text-white flex items-center gap-1.5">
                        <span className="truncate">{equippedClothing.name}</span>
                        <span
                          className={`text-[10px] px-1.5 py-0.5 rounded font-extrabold ${
                            clothingReaction.reaction === 'ama'
                              ? 'bg-emerald-400 text-[#052e16]'
                              : clothingReaction.reaction === 'odia'
                              ? 'bg-rose-500 text-white'
                              : 'bg-[#ffd026] text-[#16182c]'
                          }`}
                        >
                          {clothingReaction.reaction === 'ama'
                            ? '¡Le encanta!'
                            : clothingReaction.reaction === 'odia'
                            ? '¡La odia!'
                            : 'Bien'}
                        </span>
                      </div>
                      <div className="text-[10px] text-[#d6e4ff] mt-0.5 leading-snug">
                        {clothingReaction.reason}
                      </div>
                    </div>
                    <button
                      disabled={isOnExp}
                      onClick={() => onEquipClothing(pet.uid, null)}
                      className="text-[10px] font-bold text-rose-300 hover:underline shrink-0 cursor-pointer disabled:opacity-50"
                    >
                      Quitar
                    </button>
                  </div>
                )}

                {ownedClothes.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {ownedClothes.map((item) => {
                      const active = pet.equippedClothingId === item.id;
                      const react = evaluateClothingReaction(pet, item.id);
                      return (
                        <button
                          key={item.id}
                          disabled={isOnExp}
                          onClick={() => onEquipClothing(pet.uid, active ? null : item.id)}
                          className={`px-2 py-1.5 rounded-lg border text-[10px] font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50 ${
                            active
                              ? 'bg-[#2a3f88] border-[#ffd026] text-white'
                              : react.reaction === 'odia'
                              ? 'bg-[#2a1228] border-rose-500/70 text-rose-200'
                              : 'bg-[#121c44] border-[#314891] text-[#cde0ff] hover:border-[#5574cc]'
                          }`}
                        >
                          <img
                            src={getClothingDataUrl(item.id)}
                            alt={item.name}
                            className="w-5 h-5 [image-rendering:pixelated]"
                          />
                          <span>{item.name}</span>
                          {react.reaction === 'ama' && <span className="text-[#4ade80]">★</span>}
                          {react.reaction === 'odia' && <span className="text-rose-400">✕</span>}
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className="text-[11px] text-[#9eb5e6]">
                    {clothingUnlocked
                      ? 'Compra prendas en la Boutique del edificio Tienda.'
                      : `La Tienda de Ropa se desbloquea en el Nivel ${FEATURE_UNLOCK_LEVELS.clothing_shop}.`}
                  </div>
                )}
              </div>

              {/* Crafted Accessory */}
              <div className="rounded-xl bg-[#0d1536] border-2 border-[#263875] p-3 space-y-2 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-[#f0abfc]">Accesorio artesanal</span>
                  {equippedAcc ? (
                    <button
                      onClick={() => onEquipAccessory(pet.uid, null)}
                      className="text-[10px] font-bold text-rose-300 hover:underline cursor-pointer"
                    >
                      Quitar ({equippedAcc.name})
                    </button>
                  ) : (
                    <span className="text-[10px] text-[#9eb5e6]">Ninguno</span>
                  )}
                </div>
                {ownedAccessories.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {ownedAccessories.map((acc) => {
                      const active = pet.equippedAccessoryId === acc.id;
                      return (
                        <button
                          key={acc.id}
                          onClick={() => onEquipAccessory(pet.uid, active ? null : acc.id)}
                          className={`px-2 py-1.5 rounded-lg border text-[10px] font-bold flex items-center gap-1 cursor-pointer ${
                            active
                              ? 'bg-[#2a3f88] border-[#ffd026] text-white'
                              : 'bg-[#121c44] border-[#314891] text-[#cde0ff] hover:border-[#5574cc]'
                          }`}
                        >
                          <span
                            className="w-2.5 h-2.5 rounded-full border border-white"
                            style={{ background: acc.badgeColor }}
                          />
                          <span>{acc.name}</span>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className="text-[11px] text-[#9eb5e6]">
                    Fabrica lazos o collares en el Taller de Accesorios (Nv.{FEATURE_UNLOCK_LEVELS.accessories}).
                  </div>
                )}
              </div>

              {/* Personality & Food Tastes */}
              <div className="rounded-xl bg-[#0d1536] border-2 border-[#263875] p-3 space-y-1.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-[#9cb4e6] font-semibold">Temperamento</span>
                  <span className="font-arcade text-sm font-bold text-[#ffd026]">{pMeta.label}</span>
                </div>
                <p className="text-[#cfe0ff] leading-snug">{pMeta.summary}</p>
                <div className="text-[11px] font-bold text-sky-300 bg-[#152254] rounded-lg px-2 py-1 border border-[#2c438a]">
                  Efecto: {pMeta.impactText}
                </div>
                <div className="pt-1.5 border-t border-[#263875] flex items-center justify-between">
                  <span className="text-[#9cb4e6] font-semibold">Comida favorita</span>
                  <span className="flex items-center gap-1.5 font-bold text-[#86efac]">
                    {favFood && <FoodPixelIcon foodId={favFood.id} size={18} />}
                    <span>{favFood?.name || 'Bayas'}</span>
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[#9cb4e6] font-semibold">Detesta</span>
                  <span className="font-bold text-[#fca5a5]">
                    {hatedFood?.name || 'Comida'} ({FOOD_CATEGORY_LABELS[pet.dislikedCategory]})
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[#9cb4e6] font-semibold">Bioma preferido</span>
                  <span className="font-bold text-[#52e06b]">{pet.preferredTheme}</span>
                </div>
              </div>
            </>
          )}
          </div>
        </aside>
      </div>

      {/* Interactive Care Mini-Game Modal */}
      {minigame && (
        <CareMinigameModal
          pet={pet}
          mode={minigame}
          onClose={() => setMinigame(null)}
          onComplete={(q) => {
            const activeMode = minigame;
            setMinigame(null);
            if (activeMode === 'groom') onCompleteGroom(pet.uid, q);
            else if (activeMode === 'clean') onCompleteClean(pet.uid, q);
            else if (activeMode === 'play') onCompletePlay(pet.uid, q);
          }}
        />
      )}
    </>
  );
};
