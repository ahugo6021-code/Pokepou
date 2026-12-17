import { POKEXPERTO_RAW_MOVES, type RawPokexpertoMove } from './pokexpertoData';
import type { AimType, MoveDef, MoveSpecialEffect, TypeKey } from './types';

function hashStr(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function pickAimType(name: string, type: TypeKey, cat: 'F' | 'E' | 'O', power: number, desc: string): AimType {
  const n = name.toLowerCase();
  const d = desc.toLowerCase();
  if (cat === 'O') {
    if (
      d.includes('rival') ||
      d.includes('objetivo') ||
      d.includes('envenena') ||
      d.includes('quema') ||
      d.includes('paraliza') ||
      d.includes('duerme')
    ) {
      return 'zone';
    }
    return 'melee';
  }
  if (/surf|ola|marea|tsunami|avalancha|agua lodosa|viento|vendaval|onda/.test(n)) {
    return type === 'agua' || type === 'hielo' ? 'wave' : 'fan';
  }
  if (/rayo|haz|láser|laser|cañón|canon|foco|hiper|disparo|pulso|chorro|hidro/.test(n) && cat === 'E') {
    return power >= 100 ? 'beam' : 'line';
  }
  if (
    /lluvia|tormenta|terremoto|erupción|erupcion|explosión|explosion|estallido|meteoro|cometa|trueno|ventisca|granizo|arena|tierra|temblor|bomba|niebla|polvo/.test(
      n
    )
  ) {
    return 'zone';
  }
  if (/abanico|aliento|llamas|ráfaga|rafaga|chispazo|brillo|voz|canto|rugido|hoja|pétalo|petalo|espora|burbuja|polen/.test(n)) {
    return 'fan';
  }
  if (cat === 'F') {
    if (/roca|pedrada|flecha|dardo|bala|shuriken|hueso|lanzar|disparo|semilla|pin|aguijón|aguijon|carámbano|carambano/.test(n)) {
      return 'line';
    }
    return 'melee';
  }
  const h = hashStr(name);
  if (power >= 105) return h % 2 === 0 ? 'zone' : 'beam';
  return (['line', 'fan', 'zone'] as AimType[])[h % 3];
}

function inferEffect(
  name: string,
  type: TypeKey,
  cat: 'F' | 'E' | 'O',
  power: number,
  desc: string
): { special: MoveSpecialEffect; effectLabel: string } {
  const d = desc.toLowerCase();
  const n = name.toLowerCase();

  // Status moves provide authentic, tactical buffs or debuffs in real-time combat
  if (cat === 'O') {
    if (
      d.includes('recupera') ||
      d.includes('ps') ||
      /síntesis|sintesis|recuperación|recuperacion|descanso|respiro|luz lunar|deseo/.test(n)
    ) {
      return {
        special: { lifestealPct: 0.45, selfDefMult: 1.24, selfDefDur: 3.5 },
        effectLabel: 'Roba 45% PS · +24% Def',
      };
    }
    if (d.includes('aumenta') && (d.includes('ataque') || d.includes('atq'))) {
      const strong = d.includes('dos niveles') || d.includes('mucho');
      return {
        special: { selfAtkMult: strong ? 1.38 : 1.28, selfAtkDur: 4.5 },
        effectLabel: strong ? '+38% Atq 4.5s' : '+28% Atq 4.5s',
      };
    }
    if (d.includes('aumenta') && d.includes('velocidad')) {
      return {
        special: { selfSpeedMult: 1.36, selfSpeedDur: 4.5 },
        effectLabel: '+36% Vel 4.5s',
      };
    }
    if (d.includes('aumenta') && d.includes('defensa')) {
      return {
        special: { selfDefMult: 1.38, selfDefDur: 4.5 },
        effectLabel: '+38% Def 4.5s',
      };
    }
    if (d.includes('quema')) {
      return {
        special: { dotKind: 'burn', dotDps: 26, dotDur: 4.0 },
        effectLabel: 'Quemadura 4s',
      };
    }
    if (d.includes('envenena') || d.includes('veneno') || /tóxico|toxico/.test(n)) {
      return {
        special: { dotKind: 'poison', dotDps: 26, dotDur: 4.5, targetDefMult: 0.82, targetDefDur: 3.5 },
        effectLabel: 'Veneno 4.5s · -18% Def',
      };
    }
    if (d.includes('paraliza') || d.includes('duerme') || d.includes('confunde') || d.includes('velocidad al rival')) {
      return {
        special: { targetSlowMult: 0.56, targetSlowDur: 4.0, stunExtra: 0.25 },
        effectLabel: 'Ralentiza 4s · Aturde',
      };
    }
    if (d.includes('reduce') || d.includes('baja')) {
      if (d.includes('defensa')) {
        return {
          special: { targetDefMult: 0.72, targetDefDur: 4.5 },
          effectLabel: '-28% Def rival 4.5s',
        };
      }
      return {
        special: { targetSlowMult: 0.68, targetSlowDur: 3.8, targetDefMult: 0.84, targetDefDur: 3.8 },
        effectLabel: 'Debilita rival 3.8s',
      };
    }
    return {
      special: { selfAtkMult: 1.24, selfAtkDur: 4.0, selfDefMult: 1.22, selfDefDur: 4.0 },
      effectLabel: '+24% Atq · +22% Def',
    };
  }

  // Damaging moves: parse Pokéxperto effect descriptions
  if (d.includes('quema') || (type === 'fuego' && power >= 75)) {
    return {
      special: { dotKind: 'burn', dotDps: power >= 100 ? 25 : 19, dotDur: 3.2 },
      effectLabel: 'Quemadura 3.2s',
    };
  }
  if (d.includes('envenena') || (type === 'veneno' && power >= 70)) {
    return {
      special: { dotKind: 'poison', dotDps: 22, dotDur: 3.5, targetDefMult: 0.86, targetDefDur: 3.0 },
      effectLabel: 'Veneno 3.5s · -14% Def',
    };
  }
  if (d.includes('recupera') || d.includes('absorbe') || d.includes('mitad del daño')) {
    return {
      special: { lifestealPct: 0.32 },
      effectLabel: 'Roba 32% PS',
    };
  }
  if (d.includes('retroceso') && d.includes('usuario')) {
    return {
      special: { selfSpeedMult: 1.32, selfSpeedDur: 3.0, selfDefMult: 0.8, selfDefDur: 3.0, recoilPct: 0.08 },
      effectLabel: '+32% Vel / -20% Def',
    };
  }
  if (d.includes('crítico') || d.includes('critico')) {
    return {
      special: { critChance: 0.36, selfSpeedMult: 1.16, selfSpeedDur: 2.2 },
      effectLabel: '36% Crítico · +16% Vel',
    };
  }
  if (d.includes('retroceder') || d.includes('paraliza') || d.includes('congela')) {
    return {
      special: { targetSlowMult: 0.64, targetSlowDur: 3.0, stunExtra: 0.2 },
      effectLabel: 'Ralentiza 3s · Aturde',
    };
  }
  if ((d.includes('baja') || d.includes('reduce')) && d.includes('defensa') && d.includes('rival')) {
    return {
      special: { targetDefMult: 0.78, targetDefDur: 3.5, knockbackMult: 1.2 },
      effectLabel: '-22% Def rival 3.5s',
    };
  }
  if (d.includes('aumenta') && d.includes('ataque')) {
    return {
      special: { selfAtkMult: 1.26, selfAtkDur: 3.5 },
      effectLabel: '+26% Atq 3.5s',
    };
  }
  if (d.includes('aumenta') && d.includes('defensa')) {
    return {
      special: { selfDefMult: 1.28, selfDefDur: 3.5 },
      effectLabel: '+28% Def 3.5s',
    };
  }
  if ((d.includes('aumenta') && d.includes('velocidad')) || d.includes('siempre ataca primero') || d.includes('prioridad')) {
    return {
      special: { selfSpeedMult: 1.28, selfSpeedDur: 2.8 },
      effectLabel: '+28% Vel 2.8s',
    };
  }

  switch (type) {
    case 'agua':
    case 'hielo':
    case 'tierra':
      return { special: { targetSlowMult: 0.68, targetSlowDur: 2.8 }, effectLabel: 'Ralentiza 2.8s' };
    case 'electrico':
    case 'volador':
      return { special: { selfSpeedMult: 1.22, selfSpeedDur: 2.5, stunExtra: 0.14 }, effectLabel: '+22% Vel · Aturde' };
    case 'acero':
    case 'roca':
      return { special: { selfDefMult: 1.24, selfDefDur: 3.0 }, effectLabel: '+24% Def 3s' };
    case 'planta':
    case 'hada':
    case 'bicho':
      return { special: { lifestealPct: 0.25 }, effectLabel: 'Roba 25% PS' };
    case 'lucha':
    case 'siniestro':
    case 'fantasma':
      return { special: { targetDefMult: 0.82, targetDefDur: 3.2 }, effectLabel: '-18% Def rival' };
    case 'dragon':
    case 'psiquico':
      return { special: { selfAtkMult: 1.22, selfAtkDur: 3.0 }, effectLabel: '+22% Atq 3s' };
    default:
      return { special: { selfSpeedMult: 1.18, selfSpeedDur: 2.4, knockbackMult: 1.2 }, effectLabel: '+18% Vel · Empuje' };
  }
}

function pickUltStyle(name: string, type: TypeKey, aim: AimType): NonNullable<MoveDef['ultStyle']> {
  const n = name.toLowerCase();
  if (/tsunami|hidro|ola|marea|frío|frio|ventisca|glaci/.test(n) || type === 'agua' || type === 'hielo') return 'tsunami';
  if (/cometa|meteoro|roca|erupci|llamarada|anillo|terremoto|fisura|abismo/.test(n) || type === 'fuego' || type === 'roca' || type === 'tierra' || type === 'dragon') return 'meteor';
  if (/vórtice|vortice|tiniebla|brecha|planta|raíz|raiz|tóxico|toxico|sombra|agujero/.test(n) || type === 'planta' || type === 'fantasma' || type === 'veneno') return 'vortex';
  if (/impacto|placaje|envite|puño|puno|patada|embestida|carga|acometida/.test(n) || type === 'lucha' || aim === 'melee') return 'rush';
  if (/nova|juicio|sentencia|psico|lunar|brillo|electro|trueno|estelar/.test(n) || type === 'psiquico' || type === 'hada' || type === 'electrico') return 'nova';
  return 'barrage';
}

export function buildMoveDefFromRaw(raw: RawPokexpertoMove, asUltimate = false): MoveDef {
  const [name, type, cat, rawPower, desc] = raw;
  const aimType = pickAimType(name, type, cat, rawPower, desc);
  const { special, effectLabel } = inferEffect(name, type, cat, rawPower, desc);
  const dLower = desc.toLowerCase();
  const isMulti =
    dLower.includes('2 a 5') ||
    dLower.includes('2 veces') ||
    dLower.includes('dos veces') ||
    dLower.includes('3 veces');

  if (asUltimate) {
    const ultStyle = pickUltStyle(name, type, aimType);
    const ultAim: AimType =
      ultStyle === 'tsunami' ? 'wave' : ultStyle === 'barrage' ? 'fan' : ultStyle === 'rush' ? 'line' : 'zone';
    const ultPower = Math.min(315, Math.max(285, Math.round(270 + Math.min(150, rawPower || 110) * 0.28)));
    const ultSpecial: MoveSpecialEffect =
      ultStyle === 'tsunami'
        ? { ...special, waveWidth: 118, pierce: true, knockbackMult: 1.65 }
        : {
            ...special,
            knockbackMult: Math.max(1.45, special.knockbackMult || 1.45),
            stunExtra: Math.max(0.2, special.stunExtra || 0.2),
          };
    return {
      name,
      type,
      aimType: ultAim,
      count: ultStyle === 'barrage' ? 7 : 1,
      spreadDeg: ultStyle === 'barrage' ? 64 : 0,
      hits: 1,
      power: ultPower,
      cd: 12.0,
      eCost: 100,
      eGain: 0,
      range: ultStyle === 'tsunami' ? 840 : ultStyle === 'rush' ? 500 : 600,
      speed: ultStyle === 'tsunami' ? 650 : 770,
      radius: 170,
      isUlt: true,
      ultStyle,
      effectLabel: `ULT · ${effectLabel}`,
      special: ultSpecial,
      desc,
    };
  }

  const effectiveBase = cat === 'O' ? 62 : Math.max(40, Math.min(140, rawPower || 65));
  const scaledPower =
    cat === 'O'
      ? 68
      : aimType === 'zone' || aimType === 'beam'
      ? Math.round(118 + (effectiveBase - 40) * 0.34)
      : aimType === 'melee'
      ? Math.round(110 + (effectiveBase - 40) * 0.32)
      : Math.round(94 + (effectiveBase - 40) * 0.28);

  const rawCd =
    cat === 'O'
      ? 3.8
      : aimType === 'zone' || aimType === 'beam'
      ? 4.6
      : aimType === 'wave'
      ? 3.1
      : aimType === 'melee'
      ? 2.8
      : effectiveBase >= 85
      ? 2.5
      : 1.9;
  const cd = Number((rawCd * 1.28 + 0.2).toFixed(1));
  const eCost =
    cat === 'O'
      ? 14
      : aimType === 'zone' || aimType === 'beam'
      ? 20
      : effectiveBase >= 85
      ? 14
      : effectiveBase >= 65
      ? 10
      : 0;

  return {
    name,
    type,
    aimType,
    count: aimType === 'fan' ? (isMulti ? 5 : 3) : aimType === 'line' && isMulti ? 3 : 1,
    spreadDeg: aimType === 'fan' ? (isMulti ? 52 : 38) : 0,
    hits:
      aimType === 'melee' &&
      (isMulti || /puño|puno|garra|patada|bofetón|bofeton|corte|tajo/.test(name.toLowerCase()))
        ? 3
        : 1,
    power: scaledPower,
    cd,
    eCost,
    eGain: eCost === 0 ? 17 : 13,
    range: aimType === 'melee' ? 170 : aimType === 'zone' ? 550 : aimType === 'wave' ? 780 : 720,
    speed: aimType === 'wave' ? 650 : 750,
    radius: aimType === 'zone' ? 125 : 108,
    isUlt: false,
    effectLabel,
    special: aimType === 'wave' ? { ...special, waveWidth: 82, pierce: true } : special,
    desc,
  };
}

interface TypeBucket {
  basic: RawPokexpertoMove[];
  physical: RawPokexpertoMove[];
  special: RawPokexpertoMove[];
  damaging: RawPokexpertoMove[];
  status: RawPokexpertoMove[];
  ult: RawPokexpertoMove[];
  all: RawPokexpertoMove[];
}

const BUCKETS_BY_TYPE: Record<TypeKey, TypeBucket> = {} as Record<TypeKey, TypeBucket>;
const ALL_TYPES: TypeKey[] = [
  'fuego', 'agua', 'planta', 'electrico', 'psiquico', 'lucha', 'dragon', 'siniestro',
  'fantasma', 'acero', 'roca', 'tierra', 'hielo', 'volador', 'bicho', 'veneno', 'normal', 'hada',
];

for (const t of ALL_TYPES) {
  const ofType = POKEXPERTO_RAW_MOVES.filter((m) => m[1] === t);
  const physical = ofType.filter((m) => m[2] === 'F');
  const special = ofType.filter((m) => m[2] === 'E');
  const damaging = ofType.filter((m) => m[2] !== 'O');
  const status = ofType.filter((m) => m[2] === 'O');
  const basic = damaging.filter((m) => m[3] > 0 && m[3] <= 80);
  const ult = damaging.filter((m) => m[3] >= 100);
  const dmgFallback = damaging.length > 0 ? damaging : ofType;
  BUCKETS_BY_TYPE[t] = {
    basic: basic.length > 0 ? basic : dmgFallback,
    physical: physical.length > 0 ? physical : dmgFallback,
    special: special.length > 0 ? special : dmgFallback,
    damaging: dmgFallback,
    status: status.length > 0 ? status : ofType,
    ult: ult.length > 0 ? ult : dmgFallback.slice().sort((a, b) => b[3] - a[3]).slice(0, 6),
    all: ofType,
  };
}

export const MAX_MOVES_PER_POKEMON = 8;

function pickDeterministic(
  pool: RawPokexpertoMove[],
  seed: number,
  usedNames: Set<string>
): RawPokexpertoMove | null {
  if (pool.length === 0) return null;
  const start = Math.abs(seed) % pool.length;
  // Coprime stride varies by seed so different species of the same type sample distinct subsets
  const stride = pool.length > 5 ? ((Math.abs(seed) % 4) * 2 + 3) : 1;
  for (let i = 0; i < pool.length; i++) {
    const candidate = pool[(start + i * stride) % pool.length];
    const key = candidate[0].toLowerCase();
    if (!usedNames.has(key)) {
      usedNames.add(key);
      return candidate;
    }
  }
  return null;
}

/**
 * Builds up to 8 moves per Pokémon from the full 902-move Pokéxperto catalog,
 * matched to the Pokémon's type(s) & archetype, with distinct subsets per species
 * (not every Pokémon of a type learns the same moves).
 */
export function buildExpandedMovesForSpecies(
  dex: number,
  name: string,
  types: TypeKey[],
  archetype: 'Velocista' | 'Tanque' | 'Artillero' | 'Asesino' | 'Equilibrado',
  signatureMoves?: MoveDef[]
): MoveDef[] {
  const t1 = types[0] || 'normal';
  const t2 = types[1] || null;
  const b1 = BUCKETS_BY_TYPE[t1];
  const b2 = t2 ? BUCKETS_BY_TYPE[t2] : null;
  const bNorm = BUCKETS_BY_TYPE.normal;

  const seed = hashStr(`${dex}_${name}_${t1}_${t2 || 'mono'}_${archetype}`);
  const prefersPhysical = archetype === 'Asesino' || archetype === 'Tanque';
  const prefersSpecial = archetype === 'Artillero';

  const used = new Set<string>();
  const result: MoveDef[] = [];

  if (signatureMoves && signatureMoves.length > 0) {
    for (const m of signatureMoves) {
      if (result.length >= MAX_MOVES_PER_POKEMON) break;
      const key = m.name.toLowerCase();
      if (!used.has(key)) {
        used.add(key);
        result.push({ ...m, special: { ...m.special } });
      }
    }
    const extraPools: RawPokexpertoMove[][] = [
      prefersPhysical ? b1.physical : prefersSpecial ? b1.special : b1.all,
      b1.status,
      ...(b2 ? [b2.all, b2.status] : [b1.all]),
    ];
    let step = 0;
    while (result.length < MAX_MOVES_PER_POKEMON && step < 12) {
      const pool = extraPools[step % extraPools.length];
      const picked = pickDeterministic(pool, seed + step * 31 + dex * 5, used);
      if (picked) {
        result.push(buildMoveDefFromRaw(picked, false));
      }
      step++;
    }
    return result.slice(0, MAX_MOVES_PER_POKEMON);
  }

  const primaryPool = prefersPhysical ? b1.physical : prefersSpecial ? b1.special : b1.damaging;
  const altPrimaryPool = prefersPhysical ? b1.special : b1.physical;

  // Slot 0 (Q): fast primary damaging attack (always eCost: 0)
  const qRaw = pickDeterministic(b1.basic, seed + 11, used) || pickDeterministic(b1.damaging, seed + 11, used);
  if (qRaw) {
    const qMv = buildMoveDefFromRaw(qRaw, false);
    qMv.eCost = 0;
    qMv.cd = Number(Math.min(qMv.cd, 2.6).toFixed(1));
    result.push(qMv);
  }

  // Slot 1 (E): secondary type or contrasting damaging primary move (never a status move by default)
  const ePool = b2 ? (prefersPhysical ? b2.physical : prefersSpecial ? b2.special : b2.damaging) : primaryPool;
  const eRaw = pickDeterministic(ePool, seed + 29, used) || pickDeterministic(b1.damaging, seed + 29, used);
  if (eRaw) result.push(buildMoveDefFromRaw(eRaw, false));

  // Slot 2 (R): strong damaging primary attack
  const rRaw = pickDeterministic(primaryPool, seed + 53, used) || pickDeterministic(b1.damaging, seed + 53, used);
  if (rRaw) result.push(buildMoveDefFromRaw(rRaw, false));

  // Slot 3 (F): Ultimate move from primary (or secondary) type
  const ultPool = b2 && dex % 3 === 0 ? b2.ult : b1.ult;
  const ultRaw = pickDeterministic(ultPool, seed + 79, used) || pickDeterministic(b1.damaging, seed + 79, used);
  if (ultRaw) result.push(buildMoveDefFromRaw(ultRaw, true));

  // Slots 4–7: varied Pokéxperto moves of the Pokémon's type(s), max 8 total
  const extraOrder: RawPokexpertoMove[][] = b2
    ? [b1.status, b2.all, altPrimaryPool, b2.status, b1.all]
    : [b1.status, altPrimaryPool, b1.all, t1 === 'normal' ? b1.status : bNorm.basic];

  const targetCount = dex % 5 === 0 ? 7 : MAX_MOVES_PER_POKEMON;
  let idx = 0;
  while (result.length < targetCount && idx < 16) {
    const pool = extraOrder[idx % extraOrder.length];
    const raw = pickDeterministic(pool, seed + 101 + idx * 37, used);
    if (raw) {
      result.push(buildMoveDefFromRaw(raw, false));
    }
    idx++;
  }

  return result.slice(0, MAX_MOVES_PER_POKEMON);
}
