import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Coins,
  Flame,
  Heart,
  ShieldAlert,
  Sparkles,
  Swords,
  Trophy,
  X,
  Zap,
} from 'lucide-react';
import { POKEBALLS } from '../../farm/catalog';
import {
  BATTLE_DAILY_LIMIT,
  calculateBattleWinChance,
  formatDurationHMS,
  type BattleOpponent,
  type BattleOutcome,
  type FarmEngine,
} from '../../farm/engine';
import { getBallDataUrl } from '../../farm/pixelArt';
import type { BallId, FarmSaveData } from '../../farm/types';
import { TYPES } from '../../game/pokedex';
import { sanctuaryAudio } from '../../sanctuary/sanctuaryAudio';
import { PokemonThumb } from './PokemonThumb';

interface Props {
  save: FarmSaveData;
  engine: FarmEngine;
  onClose: () => void;
}

type ArenaStage = 'select' | 'battle' | 'capture' | 'captured_done' | 'defeat';

const TIER_META: Record<BattleOpponent['tier'], { label: string; cls: string }> = {
  common: { label: 'Común', cls: 'bg-slate-700/80 border-slate-400/50 text-slate-100' },
  rare: { label: 'Raro', cls: 'bg-sky-700/80 border-sky-400/60 text-sky-100' },
  epic: { label: 'Épico', cls: 'bg-violet-700/80 border-violet-400/60 text-violet-100' },
  legendary: { label: '★ Legendario', cls: 'bg-amber-600/85 border-amber-300 text-amber-50' },
};

const TOTAL_ROUNDS = 3;
const REQUIRED_HITS = 2;

export const BattleArenaModal: React.FC<Props> = ({ save, engine, onClose }) => {
  const remainingToday = engine.getBattleRemainingToday();

  const [arenaSlot, setArenaSlot] = useState<{ opponent: BattleOpponent; expiresAtMs: number }>(() =>
    engine.getOrRollActiveBattleOpponent()
  );
  const opponent = arenaSlot.opponent;
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [stage, setStage] = useState<ArenaStage>('select');
  const [selectedUid, setSelectedUid] = useState<string | null>(() => {
    const first = save.pokemon.find((p) => !engine.isPetBusy(p.uid));
    return first?.uid || null;
  });

  useEffect(() => {
    const id = window.setInterval(() => {
      const n = Date.now();
      setNowMs(n);
      if (stage === 'select' && n >= arenaSlot.expiresAtMs) {
        setArenaSlot(engine.getOrRollActiveBattleOpponent());
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [stage, arenaSlot.expiresAtMs, engine]);

  const rotationRemSec = Math.max(0, Math.ceil((arenaSlot.expiresAtMs - nowMs) / 1000));

  // Combat & Tactical Timing Mini-game state
  const [round, setRound] = useState(1);
  const [hits, setHits] = useState(0);
  const [misses, setMisses] = useState(0);
  const [myHp, setMyHp] = useState(100);
  const [oppHp, setOppHp] = useState(100);
  const [cursorPos, setCursorPos] = useState(0); // 0..100
  const [zoneStart, setZoneStart] = useState(38);
  const [zoneWidth, setZoneWidth] = useState(24);
  const [roundFeedback, setRoundFeedback] = useState<string | null>(null);
  const [clashAnim, setClashAnim] = useState<'none' | 'player' | 'enemy'>('none');
  const [inputLocked, setInputLocked] = useState(false);

  const [outcome, setOutcome] = useState<BattleOutcome | null>(null);
  const [capturedName, setCapturedName] = useState<string | null>(null);
  const [throwingBallId, setThrowingBallId] = useState<BallId | null>(null);

  const cursorRef = useRef(0);
  const dirRef = useRef(1);
  const rafRef = useRef(0);
  const lastTimeRef = useRef(0);

  const availablePets = useMemo(
    () => save.pokemon.filter((p) => !engine.isPetBusy(p.uid)),
    [save.pokemon, engine]
  );

  const selectedPet = useMemo(
    () => availablePets.find((p) => p.uid === selectedUid) || availablePets[0] || null,
    [availablePets, selectedUid]
  );

  const winAnalysis = useMemo(() => {
    if (!selectedPet) return null;
    return calculateBattleWinChance(selectedPet, opponent);
  }, [selectedPet, opponent]);

  const totalBalls = useMemo(
    () => POKEBALLS.reduce((sum, b) => sum + (save.ballInventory[b.id] || 0), 0),
    [save.ballInventory]
  );

  // Smooth RAF sweep for the mandatory tactical timing mini-game
  useEffect(() => {
    if (stage !== 'battle' || inputLocked) return;

    const speed = 95 + (round - 1) * 32; // Faster each round!
    lastTimeRef.current = performance.now();

    const step = (now: number) => {
      const dt = Math.min(0.05, (now - lastTimeRef.current) / 1000);
      lastTimeRef.current = now;
      let next = cursorRef.current + dirRef.current * speed * dt;
      if (next >= 100) {
        next = 100;
        dirRef.current = -1;
      } else if (next <= 0) {
        next = 0;
        dirRef.current = 1;
      }
      cursorRef.current = next;
      setCursorPos(next);
      rafRef.current = requestAnimationFrame(step);
    };

    rafRef.current = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafRef.current);
  }, [stage, round, inputLocked]);

  const setupRound = (nextRound: number) => {
    const width = nextRound === 1 ? 26 : nextRound === 2 ? 22 : 18;
    const start = 14 + Math.floor(Math.random() * (72 - width));
    setZoneWidth(width);
    setZoneStart(start);
    cursorRef.current = Math.random() < 0.5 ? 4 : 96;
    dirRef.current = cursorRef.current < 50 ? 1 : -1;
    setCursorPos(cursorRef.current);
    setRound(nextRound);
    setInputLocked(false);
  };

  const handleStartBattle = () => {
    if (!selectedPet || remainingToday <= 0 || save.pokemon.length <= 1) return;
    sanctuaryAudio.play();
    setHits(0);
    setMisses(0);
    setMyHp(100);
    setOppHp(100);
    setRoundFeedback(null);
    setOutcome(null);
    setClashAnim('none');
    setStage('battle');
    setupRound(1);
  };

  const finishCombat = (passedMinigame: boolean) => {
    if (!selectedPet) return;
    const res = engine.resolveArenaBattle(selectedPet.uid, opponent, passedMinigame);
    if (!res) {
      setStage('select');
      return;
    }
    setOutcome(res);
    if (res.won) {
      setOppHp(0);
      setStage('capture');
    } else {
      setMyHp(0);
      setStage('defeat');
    }
  };

  const handleStrike = () => {
    if (stage !== 'battle' || inputLocked || !selectedPet) return;
    setInputLocked(true);
    const pos = cursorRef.current;
    const hit = pos >= zoneStart && pos <= zoneStart + zoneWidth;

    const nextHits = hits + (hit ? 1 : 0);
    const nextMisses = misses + (hit ? 0 : 1);
    setHits(nextHits);
    setMisses(nextMisses);

    if (hit) {
      sanctuaryAudio.upgrade();
      setClashAnim('player');
      setOppHp((prev) => Math.max(12, prev - 34));
      setRoundFeedback(`¡Golpe preciso! (${nextHits}/${REQUIRED_HITS} aciertos)`);
    } else {
      sanctuaryAudio.dislike();
      setClashAnim('enemy');
      setMyHp((prev) => Math.max(12, prev - 42));
      setRoundFeedback(`¡Fallaste la maniobra! ${opponent.name} contraataca`);
    }

    window.setTimeout(() => {
      setClashAnim('none');
      // If player already missed 2 rounds, they can't reach 2/3 hits -> immediate defeat!
      if (nextMisses > TOTAL_ROUNDS - REQUIRED_HITS) {
        finishCombat(false);
        return;
      }
      if (round >= TOTAL_ROUNDS) {
        finishCombat(nextHits >= REQUIRED_HITS);
        return;
      }
      setupRound(round + 1);
    }, 650);
  };

  // Spacebar shortcut for tactical strike during battle
  useEffect(() => {
    if (stage !== 'battle') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'Enter') {
        e.preventDefault();
        handleStrike();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const handleThrowGuaranteedBall = (ballId: BallId) => {
    if (throwingBallId) return;
    sanctuaryAudio.tap();
    setThrowingBallId(ballId);
    window.setTimeout(() => {
      const res = engine.captureDefeatedArenaPokemon(opponent, ballId);
      setThrowingBallId(null);
      if (res.success) {
        setCapturedName(res.nickname || opponent.name);
        setStage('captured_done');
      }
    }, 650);
  };

  const handleNextOpponent = () => {
    setArenaSlot(engine.getOrRollActiveBattleOpponent());
    setOutcome(null);
    setCapturedName(null);
    setStage('select');
    const first = save.pokemon.find((p) => !engine.isPetBusy(p.uid));
    setSelectedUid(first?.uid || null);
  };

  const tierInfo = TIER_META[opponent.tier];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2.5 bg-[#060a19]/88 backdrop-blur-sm">
      <div className="w-full max-w-4xl arcade-window rounded-2xl overflow-hidden flex flex-col max-h-[93dvh] text-white">
        {/* Header */}
        <div className="px-4 py-2.5 bg-gradient-to-r from-[#991b1b] via-[#b91c1c] to-[#d97706] border-b-[3px] border-[#0a1026] flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-black/30 border-2 border-amber-300/60 flex items-center justify-center shrink-0">
              <Swords className="w-5 h-5 text-amber-300" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-lg leading-tight truncate">
                El Campo de Batalla
              </h2>
              <p className="text-[11px] text-amber-100 font-semibold truncate">
                Vence al rival aleatorio para capturarlo (100%) · Combates restantes hoy: {remainingToday}/{BATTLE_DAILY_LIMIT}
              </p>
            </div>
          </div>
          {stage !== 'battle' && (
            <button
              onClick={onClose}
              className="w-8 h-8 rounded-lg bg-black/30 hover:bg-black/45 border border-white/25 flex items-center justify-center text-white cursor-pointer shrink-0"
              aria-label="Cerrar Campo de Batalla"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* STAGE 1: SELECTION & WIN PROBABILITY ANALYSIS */}
        {stage === 'select' && (
          <div className="flex-1 overflow-y-auto p-3.5 space-y-3 bg-[#0d1534]">
            {save.pokemon.length <= 1 ? (
              <div className="rounded-2xl border-2 border-amber-400/60 bg-[#131d47] p-6 text-center space-y-3">
                <ShieldAlert className="w-12 h-12 text-amber-300 mx-auto" />
                <h3 className="font-display text-xl text-white">
                  Necesitas al menos 2 Pokémon para entrar al Campo de Batalla
                </h3>
                <p className="text-xs text-slate-200 max-w-md mx-auto leading-relaxed">
                  Como un Pokémon derrotado en combate se debilita para siempre, el Campo de Batalla protege a tu único compañero para que nunca te quedes sin ninguno.
                  Consigue otro Pokémon en el <strong>Gachapón Diario de Poké Ball</strong>, en la Zona Salvaje, en el Plato de Bienvenida o incubando un huevo.
                </p>
                <button
                  onClick={onClose}
                  className="arcade-btn-gold px-5 py-2.5 rounded-xl text-xs font-extrabold cursor-pointer"
                >
                  Volver a la granja
                </button>
              </div>
            ) : remainingToday <= 0 ? (
              <div className="rounded-2xl border-2 border-amber-500/40 bg-[#131d47] p-6 text-center space-y-3">
                <Trophy className="w-11 h-11 text-amber-300 mx-auto" />
                <h3 className="font-display text-xl text-white">
                  Límite diario alcanzado (3/3 combates hoy)
                </h3>
                <p className="text-xs text-slate-300 max-w-md mx-auto">
                  El Campo de Batalla permite un máximo de 3 combates por día real para que tus Pokémon descansen. ¡Vuelve mañana por nuevos rivales!
                </p>
                <button
                  onClick={onClose}
                  className="arcade-btn-gold px-5 py-2 rounded-xl text-xs font-extrabold cursor-pointer"
                >
                  Volver a la granja
                </button>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {/* Random Rival Card */}
                  <div className="rounded-2xl border-2 border-rose-500/50 bg-gradient-to-br from-[#2a1226] via-[#1a153a] to-[#0f1736] p-3.5 flex flex-col justify-between gap-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-extrabold uppercase tracking-wider text-rose-300">
                        Rival Aleatorio en Arena
                      </span>
                      <span className={`px-2 py-0.5 rounded-md border text-[10px] font-extrabold ${tierInfo.cls}`}>
                        {tierInfo.label}
                      </span>
                    </div>

                    <div className="flex items-center gap-3.5">
                      <div className="relative w-20 h-20 rounded-2xl bg-black/35 border-2 border-rose-400/40 flex items-center justify-center shrink-0">
                        <PokemonThumb dex={opponent.dex} isShiny={opponent.isShiny} size={68} />
                        {opponent.isShiny && (
                          <span className="absolute -top-2 -right-2 px-1.5 py-0.5 rounded-md bg-amber-400 text-slate-950 text-[9px] font-black shadow">
                            ★ SHINY
                          </span>
                        )}
                      </div>
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-display text-lg text-white truncate">
                            {opponent.name}
                          </span>
                          <span className="text-xs font-num font-extrabold text-amber-300 bg-black/30 px-2 py-0.5 rounded-md">
                            Nv. {opponent.level}
                          </span>
                        </div>
                        <div className="flex flex-wrap gap-1">
                          {opponent.types.map((t) => {
                            const info = TYPES[t as keyof typeof TYPES];
                            return (
                              <span
                                key={t}
                                className={`px-2 py-0.5 rounded text-[10px] font-extrabold ${info?.badge || 'bg-slate-600 text-white'}`}
                              >
                                {info?.name || t}
                              </span>
                            );
                          })}
                        </div>
                        <p className="text-[11px] text-rose-200/90">
                          Si lo vences podrás lanzarle cualquier Poké Ball con <strong>100% de captura</strong>.
                        </p>
                        <div className="inline-flex items-center gap-1 rounded-md bg-black/35 border border-amber-400/40 px-2 py-0.5 text-[10px] font-bold text-amber-200">
                          <Clock className="w-3 h-3 shrink-0" />
                          <span>Permanece aquí hasta derrotarlo o en {formatDurationHMS(rotationRemSec)}</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Win Probability & Risk Card */}
                  <div className="rounded-2xl border-2 border-[#2d4185] bg-[#131d47] p-3.5 flex flex-col justify-between gap-2">
                    {selectedPet && winAnalysis ? (
                      <>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-extrabold uppercase tracking-wider text-sky-200">
                            Probabilidad Real de Victoria
                          </span>
                          <span
                            className={`font-num text-2xl font-black ${
                              winAnalysis.winPercent >= 65
                                ? 'text-emerald-300'
                                : winAnalysis.winPercent >= 42
                                ? 'text-amber-300'
                                : 'text-rose-400'
                            }`}
                          >
                            {winAnalysis.winPercent}%
                          </span>
                        </div>

                        <div className="w-full h-3 rounded-full bg-[#090f26] border border-[#2a3c7a] overflow-hidden">
                          <div
                            className={`h-full transition-all duration-300 ${
                              winAnalysis.winPercent >= 65
                                ? 'bg-gradient-to-r from-emerald-500 to-lime-400'
                                : winAnalysis.winPercent >= 42
                                ? 'bg-gradient-to-r from-amber-500 to-yellow-300'
                                : 'bg-gradient-to-r from-rose-600 to-orange-500'
                            }`}
                            style={{ width: `${winAnalysis.winPercent}%` }}
                          />
                        </div>

                        <div className="grid grid-cols-2 gap-1.5">
                          {winAnalysis.factors.map((f) => (
                            <div
                              key={f.label}
                              className="rounded-lg bg-[#0b122e] border border-[#263875] px-2 py-1 text-[10px]"
                            >
                              <div className="flex items-center justify-between font-extrabold">
                                <span className="text-slate-300">{f.label}</span>
                                <span
                                  className={
                                    f.delta > 0
                                      ? 'text-emerald-300'
                                      : f.delta < 0
                                      ? 'text-rose-400'
                                      : 'text-slate-400'
                                  }
                                >
                                  {f.delta > 0 ? `+${f.delta}%` : `${f.delta}%`}
                                </span>
                              </div>
                              <div className="text-slate-400 truncate">{f.detail}</div>
                            </div>
                          ))}
                        </div>
                      </>
                    ) : (
                      <div className="text-xs text-slate-300 text-center py-4">
                        No tienes ningún Pokémon disponible ahora mismo para combatir.
                      </div>
                    )}
                  </div>
                </div>

                {/* Mandatory Warning Banner */}
                <div className="rounded-xl border-2 border-rose-500/70 bg-rose-950/75 px-3 py-2 flex items-start gap-2.5 text-xs text-rose-100">
                  <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
                  <div className="space-y-0.5">
                    <p className="font-extrabold text-rose-200">
                      ¡Combate de alto riesgo! Si pierdes, tu Pokémon se debilitará PARA SIEMPRE.
                    </p>
                    <p className="text-[11px] text-rose-200/90">
                      Durante la pelea deberás acertar al menos <strong>2 de 3 golpes tácticos</strong> en la barra de precisión. Si fallas el minijuego perderás automáticamente aunque tu probabilidad sea alta.
                    </p>
                  </div>
                </div>

                {/* Player Pokémon Selector */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-extrabold text-sky-200">
                    <span>Elige a tu luchador ({availablePets.length} disponibles)</span>
                    <span className="text-[11px] text-amber-200">
                      Poké Balls listas para captura: {totalBalls}
                    </span>
                  </div>

                  {availablePets.length === 0 ? (
                    <div className="rounded-xl bg-[#131d47] border border-[#2a3d80] p-4 text-center text-xs text-slate-300">
                      Todos tus Pokémon están ocupados o no tienes Pokémon en la granja.
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2 max-h-48 overflow-y-auto pr-1">
                      {availablePets.map((pet) => {
                        const active = selectedPet?.uid === pet.uid;
                        const analysis = calculateBattleWinChance(pet, opponent);
                        const hasBoost = Boolean(pet.combatBoostUntilMs && pet.combatBoostUntilMs > Date.now());
                        return (
                          <button
                            key={pet.uid}
                            onClick={() => {
                              sanctuaryAudio.tap();
                              setSelectedUid(pet.uid);
                            }}
                            className={`rounded-xl p-2 border-2 text-left transition-all cursor-pointer flex items-center gap-2 ${
                              active
                                ? 'border-[#ffd026] bg-[#1e3170] ring-2 ring-[#ffd026]/35'
                                : 'border-[#26397a] bg-[#0f183d] hover:border-[#4b67bd]'
                            }`}
                          >
                            <PokemonThumb dex={pet.dex} isShiny={pet.isShiny} size={40} />
                            <div className="min-w-0 flex-1">
                              <div className="text-xs font-extrabold truncate flex items-center gap-1">
                                {pet.nickname}
                                {hasBoost && <Flame className="w-3 h-3 text-amber-300 shrink-0" />}
                              </div>
                              <div className="text-[10px] text-slate-300 flex items-center gap-1.5">
                                <span className="flex items-center gap-0.5">
                                  <Zap className="w-2.5 h-2.5 text-yellow-300" />
                                  {Math.round(pet.energy)}%
                                </span>
                                <span className="flex items-center gap-0.5">
                                  <Heart className="w-2.5 h-2.5 text-pink-300" />
                                  {Math.round(pet.happiness)}%
                                </span>
                              </div>
                              <div
                                className={`text-[10px] font-num font-black ${
                                  analysis.winPercent >= 65
                                    ? 'text-emerald-300'
                                    : analysis.winPercent >= 42
                                    ? 'text-amber-300'
                                    : 'text-rose-400'
                                }`}
                              >
                                Victoria: {analysis.winPercent}%
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Action Footer */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-[#263875]">
                  <p className="text-[11px] text-slate-300">
                    {totalBalls === 0
                      ? '⚠ No tienes Poké Balls: podrás pelear pero no capturar al rival. Compra en el edificio Tienda.'
                      : 'Consejo: dales Galletas de Fuerza o descansa su energía para subir tu probabilidad.'}
                  </p>
                  <button
                    onClick={handleStartBattle}
                    disabled={!selectedPet}
                    className="arcade-btn-gold px-5 py-2.5 rounded-xl text-sm font-black flex items-center gap-2 cursor-pointer disabled:opacity-45"
                  >
                    <Swords className="w-4 h-4" />
                    <span>¡Iniciar Combate!</span>
                  </button>
                </div>
              </>
            )}
          </div>
        )}

        {/* STAGE 2: LIVE COMBAT & MANDATORY TACTICAL MINI-GAME */}
        {stage === 'battle' && selectedPet && winAnalysis && (
          <div className="flex-1 overflow-y-auto p-4 bg-gradient-to-b from-[#1a1333] via-[#131d47] to-[#0b1129] space-y-4">
            {/* Arena Clash Field */}
            <div className="rounded-2xl border-2 border-[#354b96] bg-gradient-to-r from-[#3a1626] via-[#1b244e] to-[#13294d] p-4 grid grid-cols-2 gap-4 relative overflow-hidden">
              {/* Player Side */}
              <div className="flex flex-col items-center gap-2">
                <div className="w-full max-w-[200px] space-y-1">
                  <div className="flex items-center justify-between text-xs font-extrabold">
                    <span className="truncate text-emerald-200">{selectedPet.nickname}</span>
                    <span className="font-num text-[11px]">{myHp}% PS</span>
                  </div>
                  <div className="h-2.5 rounded-full bg-black/50 border border-white/15 overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-emerald-500 to-lime-300 transition-all duration-300"
                      style={{ width: `${myHp}%` }}
                    />
                  </div>
                </div>
                <div
                  className={`transition-transform duration-200 ${
                    clashAnim === 'player'
                      ? 'translate-x-5 scale-110'
                      : clashAnim === 'enemy'
                      ? '-translate-x-3 opacity-75'
                      : ''
                  }`}
                >
                  <PokemonThumb dex={selectedPet.dex} isShiny={selectedPet.isShiny} size={92} />
                </div>
              </div>

              {/* Opponent Side */}
              <div className="flex flex-col items-center gap-2">
                <div className="w-full max-w-[200px] space-y-1">
                  <div className="flex items-center justify-between text-xs font-extrabold">
                    <span className="truncate text-rose-200">{opponent.name}</span>
                    <span className="font-num text-[11px]">{oppHp}% PS</span>
                  </div>
                  <div className="h-2.5 rounded-full bg-black/50 border border-white/15 overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-rose-500 to-orange-400 transition-all duration-300"
                      style={{ width: `${oppHp}%` }}
                    />
                  </div>
                </div>
                <div
                  className={`transition-transform duration-200 ${
                    clashAnim === 'enemy'
                      ? '-translate-x-5 scale-110'
                      : clashAnim === 'player'
                      ? 'translate-x-3 opacity-75'
                      : ''
                  }`}
                >
                  <PokemonThumb dex={opponent.dex} isShiny={opponent.isShiny} size={92} />
                </div>
              </div>
            </div>

            {/* Tactical Precision Timing Bar */}
            <div className="rounded-2xl border-2 border-amber-400/50 bg-[#0d1536] p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-black uppercase tracking-wider text-amber-300">
                    Maniobra Táctica · Ronda {round} de {TOTAL_ROUNDS}
                  </div>
                  <div className="text-[11px] text-slate-300">
                    Detén el marcador dentro de la zona verde/dorada (necesitas {REQUIRED_HITS}/{TOTAL_ROUNDS} aciertos · Prob. combate {winAnalysis.winPercent}%)
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  {Array.from({ length: TOTAL_ROUNDS }).map((_, idx) => {
                    const status =
                      idx < hits
                        ? 'bg-emerald-400 border-emerald-200'
                        : idx < hits + misses
                        ? 'bg-rose-500 border-rose-300'
                        : 'bg-slate-800 border-slate-600';
                    return <span key={idx} className={`w-4 h-4 rounded-full border-2 ${status}`} />;
                  })}
                </div>
              </div>

              {/* Moving Timing Track */}
              <div className="relative h-10 rounded-xl bg-[#070b1c] border-2 border-[#2d4185] overflow-hidden select-none">
                {/* Sweet Spot Zone */}
                <div
                  className="absolute top-0 bottom-0 bg-gradient-to-r from-emerald-500/80 via-amber-300/90 to-emerald-500/80 border-x-2 border-white/80"
                  style={{ left: `${zoneStart}%`, width: `${zoneWidth}%` }}
                />
                {/* Moving Marker */}
                <div
                  className="absolute top-0 bottom-0 w-2.5 -ml-1.5 bg-white shadow-[0_0_12px_#fde047] border border-slate-950 rounded-full"
                  style={{ left: `${cursorPos}%` }}
                />
              </div>

              {roundFeedback && (
                <div className="text-center text-xs font-extrabold text-amber-200">
                  {roundFeedback}
                </div>
              )}

              <button
                onClick={handleStrike}
                disabled={inputLocked}
                className="w-full arcade-btn-gold py-3 rounded-xl text-base font-black uppercase tracking-wide cursor-pointer disabled:opacity-50"
              >
                ⚔ ¡ATACAR AHORA! (Espacio / Tocar)
              </button>
            </div>
          </div>
        )}

        {/* STAGE 3: VICTORY -> GUARANTEED 100% POKÉ BALL CAPTURE */}
        {stage === 'capture' && outcome && (
          <div className="flex-1 overflow-y-auto p-5 bg-gradient-to-b from-[#0f2933] via-[#131d47] to-[#0b1129] text-center space-y-4">
            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/60 text-emerald-200 text-xs font-extrabold">
              <Trophy className="w-4 h-4 text-amber-300" />
              <span>¡VICTORIA EN EL CAMPO DE BATALLA!</span>
            </div>

            <div className="flex flex-col items-center gap-2">
              <div className="relative w-24 h-24 rounded-2xl bg-black/35 border-2 border-emerald-400/60 flex items-center justify-center">
                <PokemonThumb dex={opponent.dex} isShiny={opponent.isShiny} size={80} />
                {opponent.isShiny && (
                  <span className="absolute -top-2 -right-2 px-2 py-0.5 rounded-md bg-amber-400 text-slate-950 text-[10px] font-black">
                    ★ SHINY
                  </span>
                )}
              </div>
              <h3 className="font-display text-xl text-white">
                ¡Has vencido a {opponent.name}!
              </h3>
              <div className="flex items-center justify-center gap-3 text-xs font-extrabold">
                <span className="text-amber-300 flex items-center gap-1">
                  <Coins className="w-3.5 h-3.5" /> +{outcome.rewardCoins} monedas
                </span>
                <span className="text-sky-300">+{outcome.rewardXp} EXP</span>
                <span className="text-rose-300">+1 Gema de Combate</span>
              </div>
            </div>

            <div className="rounded-2xl border-2 border-emerald-400/50 bg-[#0d1536] p-4 max-w-xl mx-auto space-y-3">
              <div className="flex items-center justify-center gap-1.5 text-sm font-black text-emerald-300">
                <Sparkles className="w-4 h-4" />
                <span>Elige una Poké Ball — Captura 100% Garantizada</span>
              </div>

              {totalBalls === 0 ? (
                <div className="text-xs text-rose-200 bg-rose-950/60 border border-rose-500/40 rounded-xl p-3">
                  No te quedan Poké Balls en tu cofre. Compra Poké Balls en el <strong>edificio Tienda</strong> de tu granja antes del próximo combate.
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {POKEBALLS.map((ball) => {
                    const qty = save.ballInventory[ball.id] || 0;
                    if (qty <= 0) return null;
                    const busy = throwingBallId === ball.id;
                    return (
                      <button
                        key={ball.id}
                        disabled={Boolean(throwingBallId)}
                        onClick={() => handleThrowGuaranteedBall(ball.id)}
                        className="rounded-xl p-2.5 border-2 border-emerald-400/50 bg-[#13254a] hover:bg-[#1a3363] hover:border-amber-300 transition-all cursor-pointer flex flex-col items-center gap-1 disabled:opacity-50"
                      >
                        <img
                          src={getBallDataUrl(ball.id)}
                          alt={ball.name}
                          className={`w-9 h-9 [image-rendering:pixelated] ${busy ? 'animate-bounce' : ''}`}
                        />
                        <span className="text-xs font-extrabold text-white">{ball.name}</span>
                        <span className="text-[10px] font-num font-bold text-emerald-300">
                          Stock ×{qty} · 100%
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

              {totalBalls === 0 && (
                <button
                  onClick={onClose}
                  className="arcade-btn-gold px-5 py-2 rounded-xl text-xs font-extrabold cursor-pointer"
                >
                  Salir al Santuario
                </button>
              )}
            </div>
          </div>
        )}

        {/* STAGE 4: CAPTURED CONFIRMATION */}
        {stage === 'captured_done' && (
          <div className="flex-1 p-6 bg-[#0d1536] text-center space-y-4 flex flex-col items-center justify-center">
            <CheckCircle2 className="w-12 h-12 text-emerald-400" />
            <PokemonThumb dex={opponent.dex} isShiny={opponent.isShiny} size={88} />
            <h3 className="font-display text-2xl text-white">
              ¡{capturedName || opponent.name} ahora es tuyo!
            </h3>
            <p className="text-xs text-slate-300 max-w-md">
              Ya ha sido enviado a uno de tus recintos vallados y registrado en tu Álbum del Santuario.
            </p>
            <div className="flex items-center gap-2.5 pt-2">
              {engine.getBattleRemainingToday() > 0 && save.pokemon.length > 1 && (
                <button
                  onClick={handleNextOpponent}
                  className="arcade-btn-gold px-4 py-2 rounded-xl text-xs font-extrabold cursor-pointer"
                >
                  Siguiente Rival ({engine.getBattleRemainingToday()}/{BATTLE_DAILY_LIMIT})
                </button>
              )}
              <button
                onClick={onClose}
                className="arcade-btn-green px-5 py-2 rounded-xl text-xs font-extrabold cursor-pointer"
              >
                Ir a verlo en la granja
              </button>
            </div>
          </div>
        )}

        {/* STAGE 5: DEFEAT -> PERMANENT FAINT */}
        {stage === 'defeat' && outcome && (
          <div className="flex-1 p-6 bg-gradient-to-b from-[#2b0f1c] via-[#17112b] to-[#0b1024] text-center space-y-4 flex flex-col items-center justify-center">
            <div className="w-14 h-14 rounded-2xl bg-rose-950 border-2 border-rose-500/70 flex items-center justify-center">
              <ShieldAlert className="w-8 h-8 text-rose-400" />
            </div>
            <h3 className="font-display text-2xl text-rose-200">
              Derrota en el Campo de Batalla
            </h3>
            <p className="text-sm font-bold text-white max-w-md">
              {outcome.lostPetName} fue derrotado por {opponent.name} y se ha debilitado para siempre...
            </p>
            <p className="text-xs text-rose-200/85 max-w-md">
              {outcome.reason === 'minigame_failed'
                ? 'Motivo: no lograste completar al menos 2 de 3 golpes tácticos en el minijuego.'
                : `Motivo: el rival resultó vencedor en el choque final (tu probabilidad era del ${outcome.winPercent}%).`}
            </p>
            <div className="flex items-center gap-2.5 pt-2">
              {engine.getBattleRemainingToday() > 0 && save.pokemon.length > 1 && (
                <button
                  onClick={handleNextOpponent}
                  className="px-4 py-2 rounded-xl bg-[#192659] border-2 border-[#3952a3] text-xs font-extrabold text-white cursor-pointer hover:bg-[#233575]"
                >
                  Otro combate ({engine.getBattleRemainingToday()}/{BATTLE_DAILY_LIMIT})
                </button>
              )}
              <button
                onClick={onClose}
                className="arcade-btn-gold px-5 py-2 rounded-xl text-xs font-extrabold cursor-pointer"
              >
                Volver a la granja
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
