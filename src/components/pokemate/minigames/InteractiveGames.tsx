import React, { useEffect, useRef, useState } from 'react';
import { playSfx } from '../../../pokemate/sound';
import type { MinigameFinishPayload } from './ArcadeCanvasGames';

interface SimpleGameProps {
  onFinish: (result: MinigameFinishPayload) => void;
  onExit: () => void;
}

// 2. BURBUJAS Y CACAS EXPRESS
export const BubblesGame: React.FC<SimpleGameProps> = ({ onFinish, onExit }) => {
  interface Spot {
    id: number;
    x: number;
    y: number;
    kind: 'bubble' | 'poop' | 'golden';
  }
  const [spots, setSpots] = useState<Spot[]>([]);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [timeLeft, setTimeLeft] = useState(22);
  const scoreRef = useRef(0);
  const idRef = useRef(1);
  const doneRef = useRef(false);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 1) {
          if (!doneRef.current) {
            doneRef.current = true;
            playSfx('win');
            const s = scoreRef.current;
            onFinish({
              score: s,
              coins: Math.max(15, Math.round(s * 0.45)),
              summary: `¡Dejaste el tablero reluciente con ${s} puntos!`,
            });
          }
          return 0;
        }
        return t - 1;
      });
    }, 1000);

    const spawner = window.setInterval(() => {
      setSpots((prev) => {
        const next = prev.length > 9 ? prev.slice(1) : [...prev];
        const r = Math.random();
        next.push({
          id: idRef.current++,
          x: 10 + Math.random() * 80,
          y: 12 + Math.random() * 76,
          kind: r < 0.16 ? 'golden' : r < 0.46 ? 'poop' : 'bubble',
        });
        return next;
      });
    }, 520);

    return () => {
      window.clearInterval(timer);
      window.clearInterval(spawner);
    };
  }, [onFinish]);

  const popSpot = (spot: Spot) => {
    setSpots((prev) => prev.filter((s) => s.id !== spot.id));
    const pts = spot.kind === 'golden' ? 24 : spot.kind === 'poop' ? 16 : 10;
    playSfx(spot.kind === 'poop' ? 'clean' : 'bubble');
    setCombo((c) => c + 1);
    setScore((prev) => {
      const next = prev + pts + Math.min(10, combo);
      scoreRef.current = next;
      return next;
    });
  };

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-[#162040] border-2 border-[#0b1024] font-arcade text-xs sm:text-sm">
        <span className="text-[#ffd026]">🫧 {score} pts (x{Math.max(1, combo)})</span>
        <span className="text-sky-300">⏱ {timeLeft}s</span>
        <button type="button" onClick={onExit} className="px-2 py-0.5 rounded bg-rose-600 text-white text-xs cursor-pointer">
          Salir
        </button>
      </div>
      <div className="relative h-[270px] rounded-xl border-[3px] border-[#0b1024] bg-gradient-to-b from-[#38bdf8] to-[#1e4d8c] overflow-hidden select-none">
        {spots.map((spot) => (
          <button
            key={spot.id}
            type="button"
            onPointerDown={() => popSpot(spot)}
            style={{ left: `${spot.x}%`, top: `${spot.y}%` }}
            className={`absolute -translate-x-1/2 -translate-y-1/2 w-12 h-12 rounded-xl border-2 border-[#0b1024] flex items-center justify-center text-2xl shadow-[0_3px_0_#0b1024] active:scale-90 transition-transform cursor-pointer ${
              spot.kind === 'golden'
                ? 'bg-[#ffd026]'
                : spot.kind === 'poop'
                ? 'bg-[#c4864d]'
                : 'bg-[#e6f9ff]'
            }`}
          >
            {spot.kind === 'golden' ? '✨' : spot.kind === 'poop' ? '💩' : '🫧'}
          </button>
        ))}
      </div>
      <p className="text-center text-xs text-slate-300">
        ¡Toca rápido burbujas 🫧, cacas sorpresa 💩 y brillos dorados ✨!
      </p>
    </div>
  );
};

// 3. RITMO DE MIMOS Y PALMAS
export const RhythmGame: React.FC<SimpleGameProps> = ({ onFinish, onExit }) => {
  interface Note {
    id: number;
    lane: number;
    y: number; // 0..100
  }
  const LANES = [
    { label: '💖', color: '#f472b6', key: '1' },
    { label: '👏', color: '#ffd026', key: '2' },
    { label: '🎵', color: '#38bdf8', key: '3' },
    { label: '✨', color: '#52e06b', key: '4' },
  ];
  const [notes, setNotes] = useState<Note[]>([]);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [feedback, setFeedback] = useState('¡Pulsa cuando lleguen a la barra dorada!');
  const [timeLeft, setTimeLeft] = useState(24);
  const notesRef = useRef<Note[]>([]);
  const scoreRef = useRef(0);
  const idRef = useRef(1);
  const doneRef = useRef(false);

  const hitLane = (lane: number) => {
    const idx = notesRef.current.findIndex((n) => n.lane === lane && n.y >= 68 && n.y <= 96);
    if (idx !== -1) {
      const note = notesRef.current[idx];
      notesRef.current.splice(idx, 1);
      const perfect = Math.abs(note.y - 82) < 7;
      const pts = perfect ? 22 : 12;
      playSfx(perfect ? 'combo' : 'pet');
      setCombo((c) => c + 1);
      setFeedback(perfect ? '¡PERFECTO! 💖' : '¡BIEN! ✨');
      setScore((s) => {
        const next = s + pts;
        scoreRef.current = next;
        return next;
      });
      setNotes([...notesRef.current]);
    } else {
      setCombo(0);
      setFeedback('¡Uy, demasiado pronto!');
      playSfx('miss');
    }
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === '1' || e.key === 'a') hitLane(0);
      if (e.key === '2' || e.key === 's') hitLane(1);
      if (e.key === '3' || e.key === 'd') hitLane(2);
      if (e.key === '4' || e.key === 'f') hitLane(3);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    let spawnAcc = 0;
    let last = performance.now();
    let raf = 0;
    const countdown = window.setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 1) {
          if (!doneRef.current) {
            doneRef.current = true;
            playSfx('win');
            const s = scoreRef.current;
            onFinish({
              score: s,
              coins: Math.max(15, Math.round(s * 0.42)),
              summary: `¡Concierto de mimos completado con ${s} puntos!`,
            });
          }
          return 0;
        }
        return t - 1;
      });
    }, 1000);

    const tick = (now: number) => {
      if (doneRef.current) return;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      spawnAcc += dt;
      if (spawnAcc >= 0.62) {
        spawnAcc = 0;
        notesRef.current.push({ id: idRef.current++, lane: Math.floor(Math.random() * 4), y: 0 });
      }
      notesRef.current = notesRef.current
        .map((n) => ({ ...n, y: n.y + dt * 52 }))
        .filter((n) => n.y < 103);
      setNotes([...notesRef.current]);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      window.clearInterval(countdown);
    };
  }, [onFinish]);

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-[#162040] border-2 border-[#0b1024] font-arcade text-xs sm:text-sm">
        <span className="text-[#ffd026]">🎵 {score} pts (x{combo})</span>
        <span className="text-pink-300 truncate mx-2">{feedback}</span>
        <span className="text-sky-300">⏱ {timeLeft}s</span>
        <button type="button" onClick={onExit} className="ml-2 px-2 py-0.5 rounded bg-rose-600 text-white text-xs cursor-pointer">
          Salir
        </button>
      </div>
      <div className="relative h-[220px] grid grid-cols-4 gap-2 p-2 rounded-xl border-[3px] border-[#0b1024] bg-[#0e1736] overflow-hidden">
        <div className="pointer-events-none absolute left-0 right-0 top-[82%] h-3 -translate-y-1/2 bg-[#ffd026]/40 border-y-2 border-[#ffd026]" />
        {LANES.map((lane, idx) => (
          <div key={lane.key} className="relative bg-[#17234d] rounded-lg border border-[#2b3c75] overflow-hidden">
            {notes
              .filter((n) => n.lane === idx)
              .map((n) => (
                <div
                  key={n.id}
                  style={{ top: `${n.y}%`, backgroundColor: lane.color }}
                  className="absolute left-1/2 -translate-x-1/2 -translate-y-1/2 w-10 h-10 rounded-lg border-2 border-[#0b1024] flex items-center justify-center text-xl shadow-[0_2px_0_#0b1024]"
                >
                  {lane.label}
                </div>
              ))}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-4 gap-2">
        {LANES.map((lane, idx) => (
          <button
            key={lane.key}
            type="button"
            onPointerDown={() => hitLane(idx)}
            style={{ backgroundColor: lane.color }}
            className="py-3 rounded-xl border-2 border-[#0b1024] text-[#0b1024] font-arcade text-lg shadow-[0_4px_0_#0b1024] active:translate-y-0.5 cursor-pointer"
          >
            {lane.label}
          </button>
        ))}
      </div>
    </div>
  );
};

// 4. ¿DÓNDE ESTÁ LA SORPRESA? (SHELL SHUFFLE)
export const CupsGame: React.FC<SimpleGameProps> = ({ onFinish, onExit }) => {
  const [round, setRound] = useState(1);
  const [score, setScore] = useState(0);
  const [phase, setPhase] = useState<'reveal' | 'shuffling' | 'pick' | 'result'>('reveal');
  const [positions, setPositions] = useState([0, 1, 2]);
  const [prizeCup, setPrizeCup] = useState(1);
  const [pickedCup, setPickedCup] = useState<number | null>(null);
  const [msg, setMsg] = useState('¡Fíjate bien dónde está la estrella dorada!');

  const startRound = (nextRound: number) => {
    const winning = Math.floor(Math.random() * 3);
    setPrizeCup(winning);
    setPickedCup(null);
    setPhase('reveal');
    setMsg(`Ronda ${nextRound}/5: ¡Mira dónde se esconde el premio!`);

    window.setTimeout(() => {
      setPhase('shuffling');
      setMsg('¡Mezclando las cápsulas... sigue la pista!');
      let swaps = 4 + nextRound * 2;
      const speed = Math.max(210, 440 - nextRound * 45);
      const iv = window.setInterval(() => {
        setPositions((prev) => {
          const copy = [...prev];
          const a = Math.floor(Math.random() * 3);
          const b = (a + 1 + Math.floor(Math.random() * 2)) % 3;
          const tmp = copy[a];
          copy[a] = copy[b];
          copy[b] = tmp;
          return copy;
        });
        playSfx('tap');
        swaps -= 1;
        if (swaps <= 0) {
          window.clearInterval(iv);
          setPhase('pick');
          setMsg('¿Cuál cápsula guarda el premio? ¡Tócala!');
        }
      }, speed);
    }, 1100);
  };

  useEffect(() => {
    startRound(1);
  }, []);

  const pickCup = (cupId: number) => {
    if (phase !== 'pick') return;
    setPickedCup(cupId);
    setPhase('result');
    const won = cupId === prizeCup;
    const gained = won ? 30 + round * 10 : 0;
    const nextScore = score + gained;
    setScore(nextScore);
    playSfx(won ? 'combo' : 'miss');
    setMsg(won ? `¡Acertaste! +${gained} puntos 🎉` : '¡Casi! Estaba en la otra cápsula.');

    window.setTimeout(() => {
      if (round >= 5) {
        playSfx('win');
        onFinish({
          score: nextScore,
          coins: Math.max(15, Math.round(nextScore * 0.45)),
          summary: `¡Superaste las 5 rondas con ${nextScore} puntos!`,
          extraFoodId: nextScore >= 120 ? 'pokelito_arcoiris' : undefined,
        });
      } else {
        const nr = round + 1;
        setRound(nr);
        startRound(nr);
      }
    }, 1100);
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-[#162040] border-2 border-[#0b1024] font-arcade text-xs sm:text-sm">
        <span className="text-[#ffd026]">🎁 {score} pts</span>
        <span className="text-sky-300">Ronda {round}/5</span>
        <button type="button" onClick={onExit} className="px-2 py-0.5 rounded bg-rose-600 text-white text-xs cursor-pointer">
          Salir
        </button>
      </div>
      <div className="relative h-[220px] rounded-xl border-[3px] border-[#0b1024] bg-[#1a2952] flex flex-col items-center justify-center p-4">
        <p className="font-arcade text-sm text-amber-200 mb-6 text-center">{msg}</p>
        <div className="relative w-full max-w-[360px] h-28">
          {[0, 1, 2].map((cupId) => {
            const slot = positions.indexOf(cupId);
            const leftPct = slot === 0 ? 16 : slot === 1 ? 50 : 84;
            const showPrize = (phase === 'reveal' || phase === 'result') && cupId === prizeCup;
            const lifted = showPrize || (phase === 'result' && pickedCup === cupId);
            return (
              <button
                key={cupId}
                type="button"
                disabled={phase !== 'pick'}
                onClick={() => pickCup(cupId)}
                style={{ left: `${leftPct}%` }}
                className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 transition-all duration-200 flex flex-col items-center cursor-pointer disabled:cursor-default"
              >
                <div
                  className={`w-20 h-20 rounded-2xl border-[3px] border-[#0b1024] bg-gradient-to-b from-[#ef4444] via-[#ef4444] to-[#ffffff] flex items-center justify-center shadow-[0_5px_0_#0b1024] transition-transform ${
                    lifted ? '-translate-y-6' : ''
                  }`}
                >
                  <div className="w-6 h-6 rounded-full bg-white border-[3px] border-[#0b1024]" />
                </div>
                {showPrize && <span className="text-2xl -mt-3 animate-bounce">🌟</span>}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

// 5. COCINA EXPRESS / BATIDO RÁPIDO
export const KitchenGame: React.FC<SimpleGameProps> = ({ onFinish, onExit }) => {
  const INGREDIENTS = [
    { id: 'fresa', emoji: '🍓', name: 'Fresa' },
    { id: 'baya', emoji: '🫐', name: 'Aranja' },
    { id: 'miel', emoji: '🍯', name: 'Miel' },
    { id: 'leche', emoji: '🥛', name: 'Leche' },
    { id: 'limon', emoji: '🍋', name: 'Limón' },
    { id: 'menta', emoji: '🍃', name: 'Menta' },
  ];

  const makeOrder = () => [
    INGREDIENTS[Math.floor(Math.random() * INGREDIENTS.length)],
    INGREDIENTS[Math.floor(Math.random() * INGREDIENTS.length)],
    INGREDIENTS[Math.floor(Math.random() * INGREDIENTS.length)],
  ];

  const [order, setOrder] = useState(makeOrder);
  const [picked, setPicked] = useState<string[]>([]);
  const [score, setScore] = useState(0);
  const [ordersDone, setOrdersDone] = useState(0);
  const [timeLeft, setTimeLeft] = useState(26);
  const scoreRef = useRef(0);
  const doneRef = useRef(false);

  useEffect(() => {
    const iv = window.setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 1) {
          if (!doneRef.current) {
            doneRef.current = true;
            playSfx('win');
            const s = scoreRef.current;
            onFinish({
              score: s,
              coins: Math.max(15, Math.round(s * 0.45)),
              summary: `¡Serviste pedidos deliciosos sumando ${s} puntos!`,
              extraDrinkId: s >= 90 ? 'batido_fresa' : 'zumo_aranja',
            });
          }
          return 0;
        }
        return t - 1;
      });
    }, 1000);
    return () => window.clearInterval(iv);
  }, [onFinish]);

  const selectIng = (id: string) => {
    const step = picked.length;
    if (order[step].id === id) {
      playSfx('tap');
      const nextPicked = [...picked, id];
      if (nextPicked.length === 3) {
        playSfx('combo');
        setOrdersDone((o) => o + 1);
        setScore((s) => {
          const ns = s + 30;
          scoreRef.current = ns;
          return ns;
        });
        setPicked([]);
        setOrder(makeOrder());
      } else {
        setPicked(nextPicked);
      }
    } else {
      playSfx('miss');
      setPicked([]);
    }
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-[#162040] border-2 border-[#0b1024] font-arcade text-xs sm:text-sm">
        <span className="text-[#ffd026]">🍹 {score} pts ({ordersDone} platos)</span>
        <span className="text-sky-300">⏱ {timeLeft}s</span>
        <button type="button" onClick={onExit} className="px-2 py-0.5 rounded bg-rose-600 text-white text-xs cursor-pointer">
          Salir
        </button>
      </div>
      <div className="p-4 rounded-xl border-[3px] border-[#0b1024] bg-[#213163] text-center">
        <p className="text-xs font-arcade text-amber-300 mb-2">PEDIDO ACTUAL (en orden):</p>
        <div className="flex items-center justify-center gap-3">
          {order.map((ing, i) => (
            <div
              key={`${ing.id}_${i}`}
              className={`w-16 h-16 rounded-xl border-2 border-[#0b1024] flex flex-col items-center justify-center ${
                i < picked.length ? 'bg-[#52e06b] text-[#0b1024]' : 'bg-[#0e1736] text-white'
              }`}
            >
              <span className="text-2xl">{ing.emoji}</span>
              <span className="text-[10px] font-bold">{ing.name}</span>
            </div>
          ))}
        </div>
      </div>
      <div className="grid grid-cols-3 gap-2">
        {INGREDIENTS.map((ing) => (
          <button
            key={ing.id}
            type="button"
            onClick={() => selectIng(ing.id)}
            className="py-3 rounded-xl border-2 border-[#0b1024] bg-[#f5deb3] hover:bg-[#ffe9c2] text-[#111936] font-arcade text-sm shadow-[0_4px_0_#0b1024] active:translate-y-0.5 cursor-pointer flex flex-col items-center"
          >
            <span className="text-2xl">{ing.emoji}</span>
            <span>{ing.name}</span>
          </button>
        ))}
      </div>
    </div>
  );
};

// 7. REFLEJOS DE EXPRESIONES
export const ExpressionsGame: React.FC<SimpleGameProps> = ({ onFinish, onExit }) => {
  const PROMPTS = [
    { id: 'food', cue: '🤤 "¡Mi tripa ruge!"', btn: '🍎 Dar Baya' },
    { id: 'water', cue: '🥵 "¡Qué sed tengo!"', btn: '💧 Dar Agua' },
    { id: 'pet', cue: '🥹 "¡Quiero abracito!"', btn: '💖 Dar Mimo' },
    { id: 'clean', cue: '🤢 "¡Huele fatal!"', btn: '🧹 Limpiar' },
  ];
  const [target, setTarget] = useState(() => PROMPTS[Math.floor(Math.random() * PROMPTS.length)]);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [timeLeft, setTimeLeft] = useState(22);
  const scoreRef = useRef(0);
  const doneRef = useRef(false);

  useEffect(() => {
    const iv = window.setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 1) {
          if (!doneRef.current) {
            doneRef.current = true;
            playSfx('win');
            const s = scoreRef.current;
            onFinish({
              score: s,
              coins: Math.max(14, Math.round(s * 0.45)),
              summary: `¡Reaccionaste con reflejos de campeón (${s} pts)!`,
            });
          }
          return 0;
        }
        return t - 1;
      });
    }, 1000);
    return () => window.clearInterval(iv);
  }, [onFinish]);

  const answer = (id: string) => {
    if (id === target.id) {
      playSfx('combo');
      const ns = score + 15 + Math.min(15, streak * 2);
      setScore(ns);
      scoreRef.current = ns;
      setStreak((st) => st + 1);
    } else {
      playSfx('miss');
      setStreak(0);
    }
    setTarget(PROMPTS[Math.floor(Math.random() * PROMPTS.length)]);
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-[#162040] border-2 border-[#0b1024] font-arcade text-xs sm:text-sm">
        <span className="text-[#ffd026]">😄 {score} pts (racha x{streak})</span>
        <span className="text-sky-300">⏱ {timeLeft}s</span>
        <button type="button" onClick={onExit} className="px-2 py-0.5 rounded bg-rose-600 text-white text-xs cursor-pointer">
          Salir
        </button>
      </div>
      <div className="py-8 px-4 rounded-xl border-[3px] border-[#0b1024] bg-[#fffdf5] text-[#0b1024] text-center shadow-[0_5px_0_#0b1024]">
        <div className="font-arcade text-xl sm:text-2xl">{target.cue}</div>
      </div>
      <div className="grid grid-cols-2 gap-2.5">
        {PROMPTS.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => answer(p.id)}
            className="py-4 rounded-xl border-2 border-[#0b1024] bg-[#243870] hover:bg-[#314a91] text-white font-arcade text-base shadow-[0_4px_0_#0b1024] active:translate-y-0.5 cursor-pointer"
          >
            {p.btn}
          </button>
        ))}
      </div>
    </div>
  );
};

// 8. LLUVIA DE MONEDAS Y ESTRELLAS
export const CoinRainGame: React.FC<SimpleGameProps> = ({ onFinish, onExit }) => {
  interface FallingCoin {
    id: number;
    x: number;
    y: number;
    kind: 'coin' | 'star' | 'gem';
  }
  const [items, setItems] = useState<FallingCoin[]>([]);
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(20);
  const scoreRef = useRef(0);
  const idRef = useRef(1);
  const doneRef = useRef(false);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 1) {
          if (!doneRef.current) {
            doneRef.current = true;
            playSfx('win');
            const s = scoreRef.current;
            onFinish({
              score: s,
              coins: Math.max(22, Math.round(s * 0.65)),
              summary: `¡Atrapaste una fortuna estelar (${s} pts)!`,
            });
          }
          return 0;
        }
        return t - 1;
      });
    }, 1000);

    const tick = window.setInterval(() => {
      setItems((prev) => {
        const moved = prev.map((it) => ({ ...it, y: it.y + 7.5 })).filter((it) => it.y < 96);
        if (moved.length < 10) {
          const r = Math.random();
          moved.push({
            id: idRef.current++,
            x: 8 + Math.random() * 84,
            y: 4,
            kind: r < 0.14 ? 'gem' : r < 0.42 ? 'star' : 'coin',
          });
        }
        return moved;
      });
    }, 160);

    return () => {
      window.clearInterval(timer);
      window.clearInterval(tick);
    };
  }, [onFinish]);

  const grab = (item: FallingCoin) => {
    setItems((prev) => prev.filter((x) => x.id !== item.id));
    const pts = item.kind === 'gem' ? 28 : item.kind === 'star' ? 16 : 10;
    playSfx(item.kind === 'gem' ? 'combo' : 'coin');
    setScore((s) => {
      const ns = s + pts;
      scoreRef.current = ns;
      return ns;
    });
  };

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-[#162040] border-2 border-[#0b1024] font-arcade text-xs sm:text-sm">
        <span className="text-[#ffd026]">🪙 {score} pts</span>
        <span className="text-sky-300">⏱ {timeLeft}s</span>
        <button type="button" onClick={onExit} className="px-2 py-0.5 rounded bg-rose-600 text-white text-xs cursor-pointer">
          Salir
        </button>
      </div>
      <div className="relative h-[270px] rounded-xl border-[3px] border-[#0b1024] bg-gradient-to-b from-[#131d40] via-[#1f3066] to-[#2c448a] overflow-hidden select-none">
        {items.map((it) => (
          <button
            key={it.id}
            type="button"
            onPointerDown={() => grab(it)}
            style={{ left: `${it.x}%`, top: `${it.y}%` }}
            className="absolute -translate-x-1/2 -translate-y-1/2 w-12 h-12 rounded-xl border-2 border-[#0b1024] bg-[#ffd026]/95 flex items-center justify-center text-2xl shadow-[0_3px_0_#0b1024] active:scale-90 cursor-pointer"
          >
            {it.kind === 'gem' ? '💎' : it.kind === 'star' ? '🌟' : '🪙'}
          </button>
        ))}
      </div>
      <p className="text-center text-xs text-slate-300">
        ¡Toca todas las monedas 🪙, estrellas 🌟 y gemas 💎 que puedas!
      </p>
    </div>
  );
};
