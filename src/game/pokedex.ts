import { EPIC_DEXES_6_9, LEGENDARY_DEXES_6_9, RAW_POKEDEX_650_1025 } from './pokedexGen6to9';
import { buildExpandedMovesForSpecies } from './pokexpertoMoves';
import { getPokemonArenaSpeed } from './speeds';
import type { AimType, MoveDef, MoveSpecialEffect, PokemonSpecies, RarityTier, TypeKey } from './types';
export type { PokemonSpecies, TypeKey };

export interface TypeInfo {
  name: string;
  badge: string;
  hex: string;
}

export const TYPES: Record<TypeKey, TypeInfo> = {
  fuego:     { name: 'Fuego',     badge: 'bg-orange-600 text-white',     hex: '#f97316' },
  agua:      { name: 'Agua',      badge: 'bg-blue-600 text-white',       hex: '#38bdf8' },
  planta:    { name: 'Planta',    badge: 'bg-emerald-600 text-white',    hex: '#22c55e' },
  electrico: { name: 'Eléctrico', badge: 'bg-yellow-400 text-slate-950', hex: '#facc15' },
  psiquico:  { name: 'Psíquico',  badge: 'bg-pink-600 text-white',       hex: '#ec4899' },
  lucha:     { name: 'Lucha',     badge: 'bg-red-700 text-white',        hex: '#ef4444' },
  dragon:    { name: 'Dragón',    badge: 'bg-indigo-600 text-white',     hex: '#6366f1' },
  siniestro: { name: 'Siniestro', badge: 'bg-purple-900 text-white',     hex: '#a855f7' },
  fantasma:  { name: 'Fantasma',  badge: 'bg-indigo-900 text-white',     hex: '#818cf8' },
  acero:     { name: 'Acero',     badge: 'bg-slate-500 text-white',      hex: '#cbd5e1' },
  roca:      { name: 'Roca',      badge: 'bg-stone-600 text-white',      hex: '#d6d3d1' },
  tierra:    { name: 'Tierra',    badge: 'bg-amber-700 text-white',      hex: '#d97706' },
  hielo:     { name: 'Hielo',     badge: 'bg-cyan-400 text-slate-950',   hex: '#22d3ee' },
  volador:   { name: 'Volador',   badge: 'bg-sky-500 text-slate-950',    hex: '#7dd3fc' },
  bicho:     { name: 'Bicho',     badge: 'bg-lime-600 text-white',       hex: '#84cc16' },
  veneno:    { name: 'Veneno',    badge: 'bg-fuchsia-700 text-white',    hex: '#c026d3' },
  normal:    { name: 'Normal',    badge: 'bg-slate-600 text-white',      hex: '#e2e8f0' },
  hada:      { name: 'Hada',      badge: 'bg-pink-400 text-slate-950',   hex: '#f472b6' },
};

const TYPE_CODES: Record<string, TypeKey> = {
  F: 'fuego', W: 'agua', G: 'planta', E: 'electrico', P: 'psiquico',
  L: 'lucha', D: 'dragon', S: 'siniestro', H: 'fantasma', A: 'acero',
  R: 'roca', T: 'tierra', I: 'hielo', V: 'volador', B: 'bicho',
  X: 'veneno', N: 'normal', Y: 'hada',
};

const EFFECTIVENESS: Record<TypeKey, Partial<Record<TypeKey, number>>> = {
  fuego:     { planta: 2, hielo: 2, bicho: 2, acero: 2, fuego: 0.5, agua: 0.5, roca: 0.5, dragon: 0.5 },
  agua:      { fuego: 2, tierra: 2, roca: 2, agua: 0.5, planta: 0.5, dragon: 0.5 },
  planta:    { agua: 2, tierra: 2, roca: 2, fuego: 0.5, planta: 0.5, veneno: 0.5, volador: 0.5, bicho: 0.5, dragon: 0.5, acero: 0.5 },
  electrico: { agua: 2, volador: 2, electrico: 0.5, planta: 0.5, dragon: 0.5, tierra: 0.25 },
  psiquico:  { lucha: 2, veneno: 2, psiquico: 0.5, acero: 0.5, siniestro: 0.25 },
  lucha:     { normal: 2, hielo: 2, roca: 2, siniestro: 2, acero: 2, hada: 0.5, veneno: 0.5, volador: 0.5, psiquico: 0.5, bicho: 0.5, fantasma: 0.25 },
  dragon:    { dragon: 2, acero: 0.5, hada: 0.25 },
  siniestro: { psiquico: 2, fantasma: 2, lucha: 0.5, siniestro: 0.5, hada: 0.5 },
  fantasma:  { psiquico: 2, fantasma: 2, siniestro: 0.5, normal: 0.25 },
  acero:     { hielo: 2, roca: 2, hada: 2, fuego: 0.5, agua: 0.5, electrico: 0.5, acero: 0.5 },
  roca:      { fuego: 2, hielo: 2, volador: 2, bicho: 2, lucha: 0.5, tierra: 0.5, acero: 0.5 },
  tierra:    { fuego: 2, electrico: 2, veneno: 2, roca: 2, acero: 2, planta: 0.5, bicho: 0.5, volador: 0.25 },
  hielo:     { planta: 2, tierra: 2, volador: 2, dragon: 2, fuego: 0.5, agua: 0.5, hielo: 0.5, acero: 0.5 },
  volador:   { planta: 2, lucha: 2, bicho: 2, electrico: 0.5, roca: 0.5, acero: 0.5 },
  bicho:     { planta: 2, psiquico: 2, siniestro: 2, fuego: 0.5, lucha: 0.5, veneno: 0.5, volador: 0.5, fantasma: 0.5, acero: 0.5, hada: 0.5 },
  veneno:    { planta: 2, hada: 2, veneno: 0.5, tierra: 0.5, roca: 0.5, fantasma: 0.5, acero: 0.25 },
  normal:    { roca: 0.5, acero: 0.5, fantasma: 0.25 },
  hada:      { lucha: 2, dragon: 2, siniestro: 2, fuego: 0.5, veneno: 0.5, acero: 0.5 },
};

export function calcMultiplier(atkType: TypeKey, defTypes: TypeKey[]): number {
  let m = 1;
  const row = EFFECTIVENESS[atkType] || {};
  for (const dt of defTypes) {
    const val = row[dt];
    if (val !== undefined) m *= val;
  }
  return m;
}

const RAW_POKEDEX_649 = [
  "Bulbasaur:GX","Ivysaur:GX","Venusaur:GX","Charmander:F","Charmeleon:F","Charizard:FV","Squirtle:W","Wartortle:W","Blastoise:W",
  "Caterpie:B","Metapod:B","Butterfree:BV","Weedle:BX","Kakuna:BX","Beedrill:BX","Pidgey:NV","Pidgeotto:NV","Pidgeot:NV",
  "Rattata:N","Raticate:N","Spearow:NV","Fearow:NV","Ekans:X","Arbok:X","Pikachu:E","Raichu:E","Sandshrew:T","Sandslash:T",
  "Nidoran♀:X","Nidorina:X","Nidoqueen:XT","Nidoran♂:X","Nidorino:X","Nidoking:XT","Clefairy:Y","Clefable:Y","Vulpix:F","Ninetales:F",
  "Jigglypuff:NY","Wigglytuff:NY","Zubat:XV","Golbat:XV","Oddish:GX","Gloom:GX","Vileplume:GX","Paras:BG","Parasect:BG",
  "Venonat:BX","Venomoth:BX","Diglett:T","Dugtrio:T","Meowth:N","Persian:N","Psyduck:W","Golduck:W","Mankey:L","Primeape:L",
  "Growlithe:F","Arcanine:F","Poliwag:W","Poliwhirl:W","Poliwrath:WL","Abra:P","Kadabra:P","Alakazam:P","Machop:L","Machoke:L","Machamp:L",
  "Bellsprout:GX","Weepinbell:GX","Victreebel:GX","Tentacool:WX","Tentacruel:WX","Geodude:RT","Graveler:RT","Golem:RT",
  "Ponyta:F","Rapidash:F","Slowpoke:WP","Slowbro:WP","Magnemite:EA","Magneton:EA","Farfetch'd:NV","Doduo:NV","Dodrio:NV",
  "Seel:W","Dewgong:WI","Grimer:X","Muk:X","Shellder:W","Cloyster:WI","Gastly:HX","Haunter:HX","Gengar:HX","Onix:RT",
  "Drowzee:P","Hypno:P","Krabby:W","Kingler:W","Voltorb:E","Electrode:E","Exeggcute:GP","Exeggutor:GP","Cubone:T","Marowak:T",
  "Hitmonlee:L","Hitmonchan:L","Lickitung:N","Koffing:X","Weezing:X","Rhyhorn:TR","Rhydon:TR","Chansey:N","Tangela:G","Kangaskhan:N",
  "Horsea:W","Seadra:W","Goldeen:W","Seaking:W","Staryu:W","Starmie:WP","Mr. Mime:PY","Scyther:BV","Jynx:IP","Electabuzz:E","Magmar:F",
  "Pinsir:B","Tauros:N","Magikarp:W","Gyarados:WV","Lapras:WI","Ditto:N","Eevee:N","Vaporeon:W","Jolteon:E","Flareon:F",
  "Porygon:N","Omanyte:RW","Omastar:RW","Kabuto:RW","Kabutops:RW","Aerodactyl:RV","Snorlax:N","Articuno:IV","Zapdos:EV","Moltres:FV",
  "Dratini:D","Dragonair:D","Dragonite:DV","Mewtwo:P","Mew:P",
  "Chikorita:G","Bayleef:G","Meganium:G","Cyndaquil:F","Quilava:F","Typhlosion:F","Totodile:W","Croconaw:W","Feraligatr:W",
  "Sentret:N","Furret:N","Hoothoot:NV","Noctowl:NV","Ledyba:BV","Ledian:BV","Spinarak:BX","Ariados:BX","Crobat:XV",
  "Chinchou:WE","Lanturn:WE","Pichu:E","Cleffa:Y","Igglybuff:NY","Togepi:Y","Togetic:YV","Natu:PV","Xatu:PV",
  "Mareep:E","Flaaffy:E","Ampharos:E","Bellossom:G","Marill:WY","Azumarill:WY","Sudowoodo:R","Politoed:W",
  "Hoppip:GV","Skiploom:GV","Jumpluff:GV","Aipom:N","Sunkern:G","Sunflora:G","Yanma:BV","Wooper:WT","Quagsire:WT",
  "Espeon:P","Umbreon:S","Murkrow:SV","Slowking:WP","Misdreavus:H","Unown:P","Wobbuffet:P","Girafarig:NP",
  "Pineco:B","Forretress:BA","Dunsparce:N","Gligar:TV","Steelix:AT","Snubbull:Y","Granbull:Y","Qwilfish:WX",
  "Scizor:BA","Shuckle:BR","Heracross:BL","Sneasel:SI","Teddiursa:N","Ursaring:N","Slugma:F","Magcargo:FR",
  "Swinub:IT","Piloswine:IT","Corsola:WR","Remoraid:W","Octillery:W","Delibird:IV","Mantine:WV","Skarmory:AV",
  "Houndour:SF","Houndoom:SF","Kingdra:WD","Phanpy:T","Donphan:T","Porygon2:N","Stantler:N","Smeargle:N",
  "Tyrogue:L","Hitmontop:L","Smoochum:IP","Elekid:E","Magby:F","Miltank:N","Blissey:N","Raikou:E","Entei:F","Suicune:W",
  "Larvitar:RT","Pupitar:RT","Tyranitar:RS","Lugia:PV","Ho-Oh:FV","Celebi:PG",
  "Treecko:G","Grovyle:G","Sceptile:G","Torchic:F","Combusken:FL","Blaziken:FL","Mudkip:W","Marshtomp:WT","Swampert:WT",
  "Poochyena:S","Mightyena:S","Zigzagoon:N","Linoone:N","Wurmple:B","Silcoon:B","Beautifly:BV","Cascoon:B","Dustox:BX",
  "Lotad:WG","Lombre:WG","Ludicolo:WG","Seedot:G","Nuzleaf:GS","Shiftry:GS","Taillow:NV","Swellow:NV","Wingull:WV","Pelipper:WV",
  "Ralts:PY","Kirlia:PY","Gardevoir:PY","Surskit:BW","Masquerain:BV","Shroomish:G","Breloom:GL","Slakoth:N","Vigoroth:N","Slaking:N",
  "Nincada:BT","Ninjask:BV","Shedinja:BH","Whismur:N","Loudred:N","Exploud:N","Makuhita:L","Hariyama:L","Azurill:NY","Nosepass:R",
  "Skitty:N","Delcatty:N","Sableye:SH","Mawile:AY","Aron:AR","Lairon:AR","Aggron:AR","Meditite:LP","Medicham:LP",
  "Electrike:E","Manectric:E","Plusle:E","Minun:E","Volbeat:B","Illumise:B","Roselia:GX","Gulpin:X","Swalot:X",
  "Carvanha:WS","Sharpedo:WS","Wailmer:W","Wailord:W","Numel:FT","Camerupt:FT","Torkoal:F","Spoink:P","Grumpig:P",
  "Spinda:N","Trapinch:T","Vibrava:TD","Flygon:TD","Cacnea:G","Cacturne:GS","Swablu:NV","Altaria:DV","Zangoose:N","Seviper:X",
  "Lunatone:RP","Solrock:RP","Barboach:WT","Whiscash:WT","Corphish:W","Crawdaunt:WS","Baltoy:TP","Claydol:TP",
  "Lileep:RG","Cradily:RG","Anorith:RB","Armaldo:RB","Feebas:W","Milotic:W","Castform:N","Kecleon:N",
  "Shuppet:H","Banette:H","Duskull:H","Dusclops:H","Tropius:GV","Chimecho:P","Absol:S","Wynaut:P","Snorunt:I","Glalie:I",
  "Spheal:IW","Sealeo:IW","Walrein:IW","Clamperl:W","Huntail:W","Gorebyss:W","Relicanth:WR","Luvdisc:W",
  "Bagon:D","Shelgon:D","Salamence:DV","Beldum:AP","Metang:AP","Metagross:AP","Regirock:R","Regice:I","Registeel:A",
  "Latias:DP","Latios:DP","Kyogre:W","Groudon:T","Rayquaza:DV","Jirachi:AP","Deoxys:P",
  "Turtwig:G","Grotle:G","Torterra:GT","Chimchar:F","Monferno:FL","Infernape:FL","Piplup:W","Prinplup:W","Empoleon:WA",
  "Starly:NV","Staravia:NV","Staraptor:NV","Bidoof:N","Bibarel:NW","Kricketot:B","Kricketune:B","Shinx:E","Luxio:E","Luxray:E",
  "Budew:GX","Roserade:GX","Cranidos:R","Rampardos:R","Shieldon:RA","Bastiodon:RA","Burmy:B","Wormadam:BG","Mothim:BV",
  "Combee:BV","Vespiquen:BV","Pachirisu:E","Buizel:W","Floatzel:W","Cherubi:G","Cherrim:G","Shellos:W","Gastrodon:WT",
  "Ambipom:N","Drifloon:HV","Drifblim:HV","Buneary:N","Lopunny:N","Mismagius:H","Honchkrow:SV","Glameow:N","Purugly:N",
  "Chingling:P","Stunky:XS","Skuntank:XS","Bronzor:AP","Bronzong:AP","Bonsly:R","Mime Jr.:PY","Happiny:N","Chatot:NV",
  "Spiritomb:HS","Gible:DT","Gabite:DT","Garchomp:DT","Munchlax:N","Riolu:L","Lucario:LA","Hippopotas:T","Hippowdon:T",
  "Skorupi:XB","Drapion:XS","Croagunk:XL","Toxicroak:XL","Carnivine:G","Finneon:W","Lumineon:W","Mantyke:WV",
  "Snover:GI","Abomasnow:GI","Weavile:SI","Magnezone:EA","Lickilicky:N","Rhyperior:TR","Tangrowth:G","Electivire:E","Magmortar:F",
  "Togekiss:YV","Yanmega:BV","Leafeon:G","Glaceon:I","Gliscor:TV","Mamoswine:IT","Porygon-Z:N","Gallade:PL","Probopass:RA",
  "Dusknoir:H","Froslass:IH","Rotom:EH","Uxie:P","Mesprit:P","Azelf:P","Dialga:AD","Palkia:WD","Heatran:FA","Regigigas:N",
  "Giratina:HD","Cresselia:P","Phione:W","Manaphy:W","Darkrai:S","Shaymin:G","Arceus:N",
  "Victini:PF","Snivy:G","Servine:G","Serperior:G","Tepig:F","Pignite:FL","Emboar:FL","Oshawott:W","Dewott:W","Samurott:W",
  "Patrat:N","Watchog:N","Lillipup:N","Herdier:N","Stoutland:N","Purrloin:S","Liepard:S","Pansage:G","Simisage:G",
  "Pansear:F","Simisear:F","Panpour:W","Simipour:W","Munna:P","Musharna:P","Pidove:NV","Tranquill:NV","Unfezant:NV",
  "Blitzle:E","Zebstrika:E","Roggenrola:R","Boldore:R","Gigalith:R","Woobat:PV","Swoobat:PV","Drilbur:T","Excadrill:TA",
  "Audino:N","Timburr:L","Gurdurr:L","Conkeldurr:L","Tympole:W","Palpitoad:WT","Seismitoad:WT","Throh:L","Sawk:L",
  "Sewaddle:BG","Swadloon:BG","Leavanny:BG","Venipede:BX","Whirlipede:BX","Scolipede:BX","Cottonee:GY","Whimsicott:GY",
  "Petilil:G","Lilligant:G","Basculin:W","Sandile:TS","Krokorok:TS","Krookodile:TS","Darumaka:F","Darmanitan:F","Maractus:G",
  "Dwebble:BR","Crustle:BR","Scraggy:SL","Scrafty:SL","Sigilyph:PV","Yamask:H","Cofagrigus:H","Tirtouga:WR","Carracosta:WR",
  "Archen:RV","Archeops:RV","Trubbish:X","Garbodor:X","Zorua:S","Zoroark:S","Minccino:N","Cinccino:N","Gothita:P","Gothorita:P","Gothitelle:P",
  "Solosis:P","Duosion:P","Reuniclus:P","Ducklett:WV","Swanna:WV","Vanillite:I","Vanillish:I","Vanilluxe:I","Deerling:NG","Sawsbuck:NG",
  "Emolga:EV","Karrablast:B","Escavalier:BA","Foongus:GX","Amoonguss:GX","Frillish:WH","Jellicent:WH","Alomomola:W",
  "Joltik:BE","Galvantula:BE","Ferroseed:GA","Ferrothorn:GA","Klink:A","Klang:A","Klinklang:A","Tynamo:E","Eelektrik:E","Eelektross:E",
  "Elgyem:P","Beheeyem:P","Litwick:HF","Lampent:HF","Chandelure:HF","Axew:D","Fraxure:D","Haxorus:D","Cubchoo:I","Beartic:I",
  "Cryogonal:I","Shelmet:B","Accelgor:B","Stunfisk:TE","Mienfoo:L","Mienshao:L","Druddigon:D","Golett:TH","Golurk:TH",
  "Pawniard:SA","Bisharp:SA","Bouffalant:N","Rufflet:NV","Braviary:NV","Vullaby:SV","Mandibuzz:SV","Heatmor:F","Durant:BA",
  "Deino:SD","Zweilous:SD","Hydreigon:SD","Larvesta:BF","Volcarona:BF","Cobalion:AL","Terrakion:RL","Virizion:GL",
  "Tornadus:V","Thundurus:EV","Reshiram:DF","Zekrom:DE","Landorus:TV","Kyurem:DI","Keldeo:WL","Meloetta:NP","Genesect:BA",
];

function mkMv(
  name: string,
  type: TypeKey,
  aimType: AimType,
  opts: Partial<{
    count: number;
    spreadDeg: number;
    hits: number;
    power: number;
    cd: number;
    eCost: number;
    eGain: number;
    range: number;
    speed: number;
    radius: number;
    isUlt: boolean;
    ultStyle: MoveDef['ultStyle'];
    special: MoveSpecialEffect;
  }>,
  effectLabel: string,
  desc: string
): MoveDef {
  const rawCd = opts.cd || 2.2;
  const cd = opts.isUlt
    ? Number(Math.max(11.5, rawCd + 3.0).toFixed(1))
    : Number((rawCd * 1.28 + 0.2).toFixed(1));
  const baseRange = opts.range || 540;
  const scaledRange = aimType === 'melee' ? Math.round(baseRange * 1.12) : Math.round(baseRange * 1.22);
  const scaledSpeed = Math.round((opts.speed || 540) * 1.26);
  return {
    name,
    type,
    aimType,
    count: opts.count || 1,
    spreadDeg: opts.spreadDeg || 0,
    hits: opts.hits || 1,
    power: opts.power || 96,
    cd,
    eCost: opts.eCost || 0,
    eGain: opts.eGain !== undefined ? opts.eGain : 16,
    range: scaledRange,
    speed: scaledSpeed,
    radius: opts.radius || 115,
    isUlt: !!opts.isUlt,
    ultStyle: opts.ultStyle,
    effectLabel,
    special: opts.special || { selfAtkMult: 1.15, selfAtkDur: 2.5 },
    desc,
  };
}

// Reusable coherent special profiles
const SP_GLASS_CANNON: MoveSpecialEffect = { selfSpeedMult: 1.35, selfSpeedDur: 3.0, selfDefMult: 0.78, selfDefDur: 3.0 };
const SP_BURN: MoveSpecialEffect = { dotKind: 'burn', dotDps: 20, dotDur: 3.0 };
const SP_BURN_HEAVY: MoveSpecialEffect = { dotKind: 'burn', dotDps: 28, dotDur: 3.5, knockbackMult: 1.3 };
const SP_POISON: MoveSpecialEffect = { dotKind: 'poison', dotDps: 22, dotDur: 3.5, targetDefMult: 0.85, targetDefDur: 3.0 };
const SP_SURF_WAVE: MoveSpecialEffect = { waveWidth: 78, pierce: true, knockbackMult: 1.45, targetSlowMult: 0.62, targetSlowDur: 3.0 };
const SP_SLOW_3S: MoveSpecialEffect = { targetSlowMult: 0.65, targetSlowDur: 3.0 };
const SP_SHIELD_3S: MoveSpecialEffect = { selfDefMult: 1.28, selfDefDur: 3.0 };
const SP_ARMOR_BREAK: MoveSpecialEffect = { targetDefMult: 0.78, targetDefDur: 3.5, knockbackMult: 1.25 };
const SP_LIFESTEAL: MoveSpecialEffect = { lifestealPct: 0.30 };
const SP_CRIT_SLASH: MoveSpecialEffect = { critChance: 0.35, selfSpeedMult: 1.15, selfSpeedDur: 2.0 };
const SP_SPARK_STUN: MoveSpecialEffect = { selfSpeedMult: 1.25, selfSpeedDur: 2.5, stunExtra: 0.16 };
const SP_ATK_SURGE: MoveSpecialEffect = { selfAtkMult: 1.25, selfAtkDur: 3.2 };
const SP_ULT_KNOCK: MoveSpecialEffect = { knockbackMult: 1.6, stunExtra: 0.25, selfAtkMult: 1.20, selfAtkDur: 4.0 };

const SIGNATURE_FAMILIES: Array<{ dexes: number[]; moves: MoveDef[] }> = [
  {
    dexes: [1, 2, 3],
    moves: [
      mkMv('Hoja Afilada', 'planta', 'fan', { count: 3, spreadDeg: 34, power: 92, cd: 1.9, range: 540, special: SP_CRIT_SLASH }, '35% Crítico · +15% Vel', '3 hojas cortantes en abanico con alta probabilidad crítica.'),
      mkMv('Látigo Cepa', 'planta', 'melee', { hits: 3, power: 118, cd: 3.2, eCost: 12, range: 155, special: SP_SLOW_3S }, 'Ralentiza 3s', 'Combo de 3 latigazos que entorpecen al rival.'),
      mkMv('Bomba Lodo', 'veneno', 'zone', { power: 138, cd: 5.2, eCost: 22, range: 440, radius: 115, special: SP_POISON }, 'Veneno 3.5s · -15% Def rival', 'Detonación tóxica que envenena y debilita la defensa.'),
      mkMv('Planta Feroz', 'planta', 'zone', { power: 295, cd: 9.0, eCost: 100, eGain: 0, range: 460, radius: 155, isUlt: true, ultStyle: 'vortex', special: { ...SP_LIFESTEAL, targetSlowMult: 0.58, targetSlowDur: 3.5 } }, 'ULT Vórtice · Roba 30% PS', 'Vórtice de raíces gigantes que atrapa al rival y drena vitalidad.'),
      mkMv('Rayo Solar', 'planta', 'beam', { power: 155, cd: 5.8, eCost: 30, range: 640, special: SP_ATK_SURGE }, '+25% Ataque 3s', 'Haz solar que potencia los ataques siguientes.'),
      mkMv('Drenadoras', 'planta', 'line', { count: 3, power: 88, cd: 2.3, eCost: 10, range: 560, special: SP_LIFESTEAL }, 'Roba 30% PS', '3 semillas parásitas que curan al impactar.'),
    ],
  },
  {
    dexes: [4, 5, 6, 58, 59],
    moves: [
      mkMv('Lanzallamas', 'fuego', 'fan', { count: 5, spreadDeg: 42, power: 94, cd: 2.0, range: 420, special: SP_BURN }, 'Quemadura 3s', 'Aliento ígneo en abanico que quema al rival.'),
      mkMv('Garra Dragón', 'dragon', 'melee', { hits: 3, power: 122, cd: 3.3, eCost: 14, range: 140, special: SP_CRIT_SLASH }, '35% Crítico · +15% Vel', '3 zarpazos dracónicos críticos.'),
      mkMv('Tajo Aéreo', 'volador', 'line', { count: 1, power: 104, cd: 2.5, eCost: 12, range: 600, speed: 620, special: { stunExtra: 0.22, selfSpeedMult: 1.2, selfSpeedDur: 2.5 } }, '+20% Vel · Retroceso', 'Cuchilla de viento que acelera al usuario y aturde.'),
      mkMv('Anillo Ígneo', 'fuego', 'zone', { power: 300, cd: 9.0, eCost: 100, eGain: 0, range: 480, radius: 150, isUlt: true, ultStyle: 'meteor', special: SP_BURN_HEAVY }, 'ULT Meteoros · Quemadura', 'Lluvia de meteoros volcánicos que caen del cielo en la zona.'),
      mkMv('Envite Ígneo', 'fuego', 'melee', { hits: 1, power: 136, cd: 3.6, eCost: 18, range: 180, special: { ...SP_GLASS_CANNON, recoilPct: 0.1 } }, '+35% Vel / -22% Def (3s)', 'Embestida furiosa: sube velocidad a cambio de defensa.'),
      mkMv('Onda Ígnea', 'fuego', 'zone', { power: 138, cd: 5.2, eCost: 22, range: 430, radius: 120, special: SP_BURN }, 'Quemadura 3s', 'Explosión térmica en la zona.'),
    ],
  },
  {
    dexes: [7, 8, 9, 130, 131, 350],
    moves: [
      mkMv('Hidropulso', 'agua', 'line', { count: 1, power: 96, cd: 1.9, range: 600, speed: 560, special: { stunExtra: 0.15, knockbackMult: 1.25 } }, 'Aturde + Empuje', 'Disparo de agua comprimida que desestabiliza.'),
      mkMv('Giro Rápido', 'normal', 'melee', { hits: 3, power: 114, cd: 3.1, eCost: 12, range: 145, special: SP_SHIELD_3S }, '+28% Defensa 3s', '3 impactos giratorios que refuerzan la guardia.'),
      mkMv('Foco Resplandor', 'acero', 'line', { count: 1, power: 110, cd: 2.7, eCost: 14, range: 620, speed: 620, special: SP_ARMOR_BREAK }, '-22% Def rival 3.5s', 'Rayo metálico que perfora la armadura enemiga.'),
      mkMv('Hidrocañón', 'agua', 'wave', { power: 295, cd: 9.0, eCost: 100, eGain: 0, range: 700, speed: 520, isUlt: true, ultStyle: 'tsunami', special: { waveWidth: 120, pierce: true, knockbackMult: 1.75, targetSlowMult: 0.55, targetSlowDur: 3.5 } }, 'ULT Tsunami · Ralentiza 3.5s', 'Maremoto gigantesco que barre el estadio y frena al rival.'),
      mkMv('Rayo Hielo', 'hielo', 'line', { count: 1, power: 102, cd: 2.5, eCost: 12, range: 600, speed: 590, special: SP_SLOW_3S }, 'Congela/Ralentiza 3s', 'Haz criogénico que ralentiza durante 3 segundos.'),
      mkMv('Surf', 'agua', 'wave', { count: 1, power: 118, cd: 3.2, eCost: 16, range: 640, speed: 520, special: SP_SURF_WAVE }, 'Ola amplia · Ralentiza 3s', 'Gran ola de largo alcance que arrastra y ralentiza 3s.'),
    ],
  },
  {
    dexes: [25, 26, 172],
    moves: [
      mkMv('Rayo', 'electrico', 'line', { count: 1, power: 96, cd: 1.8, range: 620, speed: 660, special: SP_SPARK_STUN }, '+25% Vel · Aturde', 'Descarga eléctrica rápida que energiza al usuario.'),
      mkMv('Cola Férrea', 'acero', 'melee', { hits: 1, power: 124, cd: 3.2, eCost: 14, range: 155, special: SP_ARMOR_BREAK }, '-22% Def rival 3.5s', 'Golpe metálico que rompe la defensa rival.'),
      mkMv('Chispazo', 'electrico', 'fan', { count: 5, spreadDeg: 62, power: 94, cd: 2.5, eCost: 12, range: 390, special: SP_SPARK_STUN }, '+25% Vel · Aturde', 'Abanico eléctrico amplio de 62°.'),
      mkMv('Placaje Eléctrico', 'electrico', 'line', { power: 295, cd: 9.0, eCost: 100, eGain: 0, range: 400, isUlt: true, ultStyle: 'rush', special: { ...SP_GLASS_CANNON, stunExtra: 0.35 } }, 'ULT Embestida · +35% Vel', 'Carga eléctrica imparable con explosión voltaica al final.'),
      mkMv('Bola Voltio', 'electrico', 'line', { count: 3, power: 92, cd: 2.2, eCost: 10, range: 590, speed: 620, special: { selfSpeedMult: 1.28, selfSpeedDur: 2.5 } }, '+28% Vel 2.5s', '3 esferas eléctricas seguidas que aceleran el paso.'),
      mkMv('Ataque Rápido', 'normal', 'melee', { hits: 3, power: 114, cd: 2.9, eCost: 12, range: 145, special: SP_GLASS_CANNON }, '+35% Vel / -22% Def (3s)', '3 embestidas temerarias a máxima velocidad.'),
    ],
  },
  {
    dexes: [92, 93, 94, 607, 608, 609],
    moves: [
      mkMv('Bola Sombra', 'fantasma', 'line', { count: 1, power: 98, cd: 1.9, range: 600, speed: 560, special: SP_ARMOR_BREAK }, '-22% Def rival 3.5s', 'Orbe espectral que debilita la resistencia rival.'),
      mkMv('Garra Umbría', 'fantasma', 'melee', { hits: 3, power: 120, cd: 3.2, eCost: 14, range: 145, special: SP_CRIT_SLASH }, '35% Crítico · +15% Vel', '3 zarpazos fantasmales críticos.'),
      mkMv('Onda Tóxica', 'veneno', 'zone', { power: 138, cd: 5.2, eCost: 22, range: 440, radius: 120, special: SP_POISON }, 'Veneno 3.5s · -15% Def', 'Erupción tóxica en la mira.'),
      mkMv('Tinieblas', 'fantasma', 'zone', { power: 295, cd: 9.0, eCost: 100, eGain: 0, range: 470, radius: 160, isUlt: true, ultStyle: 'vortex', special: { ...SP_LIFESTEAL, targetSlowMult: 0.60, targetSlowDur: 3.5 } }, 'ULT Vórtice · Roba 30% PS', 'Singularidad espectral que atrae al enemigo y drena vida.'),
      mkMv('Pulso Umbrío', 'siniestro', 'fan', { count: 5, spreadDeg: 50, power: 94, cd: 2.5, eCost: 14, range: 430, special: { stunExtra: 0.16, knockbackMult: 1.25 } }, 'Aturde + Empuje', 'Abanico de ondas oscuras que frenan al objetivo.'),
      mkMv('Bomba Lodo', 'veneno', 'line', { count: 3, power: 92, cd: 2.3, eCost: 12, range: 570, special: SP_POISON }, 'Veneno 3.5s', '3 proyectiles tóxicos en línea.'),
    ],
  },
  {
    dexes: [143],
    moves: [
      mkMv('Golpe Cuerpo', 'normal', 'melee', { hits: 1, power: 134, cd: 3.0, eCost: 12, range: 160, special: { ...SP_SLOW_3S, knockbackMult: 1.4 } }, 'Ralentiza 3s · Empuje', 'Planchazo pesado que aplasta y frena al rival.'),
      mkMv('Surf', 'agua', 'wave', { count: 1, power: 114, cd: 3.4, eCost: 16, range: 630, speed: 500, special: SP_SURF_WAVE }, 'Ola amplia · Ralentiza 3s', 'Ola expansiva de gran alcance que ralentiza 3s.'),
      mkMv('Terremoto', 'tierra', 'zone', { power: 146, cd: 5.2, eCost: 22, range: 420, radius: 135, special: SP_SLOW_3S }, 'Ralentiza 3s', 'Sacudida sísmica en gran área.'),
      mkMv('Giga Impacto', 'normal', 'melee', { power: 310, cd: 9.5, eCost: 100, eGain: 0, range: 360, radius: 145, isUlt: true, ultStyle: 'rush', special: { ...SP_SHIELD_3S, knockbackMult: 1.85, stunExtra: 0.3 } }, 'ULT Embestida · +28% Def', 'Carga titánica imparable con onda sísmica final.'),
      mkMv('Triturar', 'siniestro', 'melee', { hits: 1, power: 126, cd: 3.2, eCost: 14, range: 150, special: SP_ARMOR_BREAK }, '-22% Def rival 3.5s', 'Mordisco destructor de defensas.'),
      mkMv('Puño Hielo', 'hielo', 'melee', { hits: 3, power: 118, cd: 3.1, eCost: 14, range: 145, special: SP_SLOW_3S }, 'Ralentiza 3s', '3 puñetazos helados.'),
    ],
  },
  {
    dexes: [147, 148, 149, 329, 330, 371, 372, 373, 384, 633, 634, 635],
    moves: [
      mkMv('Pulso Dragón', 'dragon', 'line', { count: 1, power: 100, cd: 1.9, range: 610, speed: 590, special: SP_ATK_SURGE }, '+25% Ataque 3.2s', 'Onda dracónica directa que amplifica el poder.'),
      mkMv('Garra Dragón', 'dragon', 'melee', { hits: 3, power: 122, cd: 3.2, eCost: 14, range: 150, special: SP_CRIT_SLASH }, '35% Crítico', '3 zarpazos dracónicos precisos.'),
      mkMv('Vendaval', 'volador', 'fan', { count: 5, spreadDeg: 52, power: 96, cd: 2.4, eCost: 14, range: 440, special: { knockbackMult: 1.4, selfSpeedMult: 1.2, selfSpeedDur: 2.5 } }, '+20% Vel · Gran empuje', 'Ráfaga de viento en abanico que repele.'),
      mkMv('Cometa Draco', 'dragon', 'zone', { power: 305, cd: 9.5, eCost: 100, eGain: 0, range: 510, radius: 165, isUlt: true, ultStyle: 'meteor', special: SP_ULT_KNOCK }, 'ULT Meteoros · +20% Atq', 'Bombardeo de 4 cometas dracónicos desde el cielo.'),
      mkMv('Enfado', 'dragon', 'melee', { hits: 1, power: 138, cd: 3.5, eCost: 16, range: 175, special: SP_GLASS_CANNON }, '+35% Vel / -22% Def (3s)', 'Furia desenfrenada: máxima velocidad a costa de defensa.'),
      mkMv('Lanzallamas', 'fuego', 'fan', { count: 5, spreadDeg: 42, power: 94, cd: 2.3, eCost: 12, range: 420, special: SP_BURN }, 'Quemadura 3s', 'Aliento de fuego en abanico.'),
    ],
  },
  {
    dexes: [63, 64, 65, 150, 151],
    moves: [
      mkMv('Onda Mental', 'psiquico', 'line', { count: 1, power: 102, cd: 1.9, range: 630, speed: 630, special: SP_ATK_SURGE }, '+25% Ataque 3.2s', 'Proyectil psíquico que carga energía ofensiva.'),
      mkMv('Psicocorte', 'psiquico', 'melee', { hits: 3, power: 122, cd: 3.2, eCost: 14, range: 150, special: SP_CRIT_SLASH }, '35% Crítico', '3 cortes telequinéticos letales.'),
      mkMv('Esfera Aural', 'lucha', 'line', { count: 1, power: 108, cd: 2.5, eCost: 14, range: 610, speed: 580, special: SP_ARMOR_BREAK }, '-22% Def rival 3.5s', 'Esfera de aura pura que rompe defensas.'),
      mkMv('Psicoataque', 'psiquico', 'zone', { power: 305, cd: 9.5, eCost: 100, eGain: 0, range: 490, radius: 175, isUlt: true, ultStyle: 'nova', special: { ...SP_ULT_KNOCK, targetDefMult: 0.72, targetDefDur: 4.0 } }, 'ULT Supernova · -28% Def rival', 'Supernova astral con pilares psíquicos explosivos.'),
      mkMv('Bola Sombra', 'fantasma', 'line', { count: 3, power: 94, cd: 2.4, eCost: 14, range: 590, special: SP_SLOW_3S }, 'Ralentiza 3s', '3 orbes espectrales en línea.'),
      mkMv('Psíquico', 'psiquico', 'zone', { power: 142, cd: 5.2, eCost: 24, range: 460, radius: 125, special: { targetDefMult: 0.8, targetDefDur: 3.0 } }, '-20% Def rival 3s', 'Implosión astral en la zona.'),
    ],
  },
  {
    dexes: [251],
    moves: [
      mkMv('Hoja Mágica', 'planta', 'fan', { count: 3, spreadDeg: 36, power: 96, cd: 1.9, range: 560, special: SP_LIFESTEAL }, 'Roba 30% PS', '3 hojas luminosas que restauran salud.'),
      mkMv('Psicorrayo', 'psiquico', 'line', { count: 1, power: 98, cd: 2.0, range: 610, speed: 590, special: { selfSpeedMult: 1.25, selfSpeedDur: 2.5 } }, '+25% Vel 2.5s', 'Rayo psíquico del bosque que agiliza al usuario.'),
      mkMv('Lluevehojas', 'planta', 'zone', { power: 140, cd: 5.2, eCost: 22, range: 450, radius: 120, special: SP_ATK_SURGE }, '+25% Ataque 3.2s', 'Tormenta de hojas en la mira.'),
      mkMv('Pulso del Tiempo', 'psiquico', 'zone', { power: 295, cd: 9.0, eCost: 100, eGain: 0, range: 480, radius: 160, isUlt: true, ultStyle: 'vortex', special: { ...SP_SLOW_3S, selfSpeedMult: 1.35, selfSpeedDur: 3.5 } }, 'ULT Vórtice · +35% Vel', 'Vórtice temporal que atrapa al rival y te acelera.'),
      mkMv('Cortefuria', 'bicho', 'melee', { hits: 3, power: 116, cd: 3.2, eCost: 14, range: 140, special: SP_CRIT_SLASH }, '35% Crítico', '3 golpes rápidos a corta distancia.'),
      mkMv('Energibola', 'planta', 'line', { count: 1, power: 104, cd: 2.5, eCost: 14, range: 600, special: SP_ARMOR_BREAK }, '-22% Def rival', 'Esfera de energía esmeralda.'),
    ],
  },
  {
    dexes: [246, 247, 248],
    moves: [
      mkMv('Roca Afilada', 'roca', 'line', { count: 3, power: 96, cd: 2.1, range: 580, special: SP_CRIT_SLASH }, '35% Crítico', '3 pilares afilados de piedra.'),
      mkMv('Triturar', 'siniestro', 'melee', { hits: 1, power: 128, cd: 3.3, eCost: 15, range: 150, special: SP_ARMOR_BREAK }, '-22% Def rival 3.5s', 'Mordisco brutal destructor de armaduras.'),
      mkMv('Avalancha', 'roca', 'zone', { power: 142, cd: 5.2, eCost: 22, range: 440, radius: 125, special: { stunExtra: 0.25, targetSlowMult: 0.68, targetSlowDur: 3.0 } }, 'Aturde · Ralentiza 3s', 'Derrumbe rocoso en la zona.'),
      mkMv('Lluvia Roca', 'roca', 'fan', { count: 7, spreadDeg: 68, power: 300, cd: 9.5, eCost: 100, eGain: 0, range: 640, speed: 600, isUlt: true, ultStyle: 'barrage', special: SP_ULT_KNOCK }, 'ULT Andanada · Gran empuje', 'Descarga en abanico de 7 meteoros de energía oscura.'),
      mkMv('Pulso Umbrío', 'siniestro', 'fan', { count: 5, spreadDeg: 50, power: 94, cd: 2.5, eCost: 14, range: 420, special: SP_SHIELD_3S }, '+28% Defensa 3s', 'Abanico oscuro con aura protectora.'),
      mkMv('Terremoto', 'tierra', 'zone', { power: 140, cd: 5.2, eCost: 22, range: 430, radius: 130, special: SP_SLOW_3S }, 'Ralentiza 3s', 'Fisura sísmica en la mira.'),
    ],
  },
  {
    dexes: [252, 253, 254],
    moves: [
      mkMv('Hoja Aguda', 'planta', 'melee', { hits: 3, power: 122, cd: 3.1, eCost: 14, range: 150, special: SP_CRIT_SLASH }, '35% Crítico · +15% Vel', '3 tajos de hoja a gran velocidad.'),
      mkMv('Energibola', 'planta', 'line', { count: 1, power: 98, cd: 1.9, range: 600, special: SP_ARMOR_BREAK }, '-22% Def rival 3.5s', 'Esfera esmeralda perforante.'),
      mkMv('Pulso Dragón', 'dragon', 'fan', { count: 3, spreadDeg: 38, power: 96, cd: 2.4, eCost: 14, range: 520, special: SP_ATK_SURGE }, '+25% Ataque 3.2s', '3 ondas dracónicas en abanico.'),
      mkMv('Planta Feroz', 'planta', 'fan', { count: 7, spreadDeg: 64, power: 295, cd: 9.0, eCost: 100, eGain: 0, range: 620, speed: 620, isUlt: true, ultStyle: 'barrage', special: SP_LIFESTEAL }, 'ULT Andanada · Roba 30% PS', 'Barrido de 7 hojas solares en abanico curativo.'),
      mkMv('Tijera X', 'bicho', 'melee', { hits: 1, power: 124, cd: 3.2, eCost: 14, range: 145, special: SP_GLASS_CANNON }, '+35% Vel / -22% Def (3s)', 'Corte cruzado de altísima movilidad.'),
      mkMv('Lluevehojas', 'planta', 'zone', { power: 140, cd: 5.2, eCost: 22, range: 450, radius: 120, special: SP_SLOW_3S }, 'Ralentiza 3s', 'Descarga de hojas afiladas.'),
    ],
  },
  {
    dexes: [255, 256, 257, 390, 391, 392],
    moves: [
      mkMv('Patada Ígnea', 'fuego', 'melee', { hits: 3, power: 124, cd: 3.2, eCost: 14, range: 150, special: SP_BURN }, 'Quemadura 3s', 'Combo de 3 patadas ardientes.'),
      mkMv('Lanzallamas', 'fuego', 'fan', { count: 5, spreadDeg: 42, power: 94, cd: 2.0, range: 410, special: SP_BURN }, 'Quemadura 3s', 'Abanico de fuego frontal.'),
      mkMv('A Bocajarro', 'lucha', 'melee', { hits: 3, power: 132, cd: 3.5, eCost: 16, range: 140, special: SP_GLASS_CANNON }, '+35% Vel / -22% Def (3s)', '3 golpes frenéticos: sube velocidad y baja tu defensa.'),
      mkMv('Envite Ígneo', 'fuego', 'line', { power: 300, cd: 9.0, eCost: 100, eGain: 0, range: 400, isUlt: true, ultStyle: 'rush', special: { ...SP_BURN_HEAVY, selfSpeedMult: 1.35, selfSpeedDur: 3.0 } }, 'ULT Embestida · Quemadura', 'Carga ardiente imparable con explosión de impacto.'),
      mkMv('Onda Certera', 'lucha', 'line', { count: 1, power: 108, cd: 2.6, eCost: 14, range: 590, special: SP_ARMOR_BREAK }, '-22% Def rival', 'Esfera de energía marcial.'),
      mkMv('Ultrapuño', 'lucha', 'melee', { hits: 1, power: 122, cd: 3.0, eCost: 12, range: 155, special: { selfSpeedMult: 1.3, selfSpeedDur: 2.5 } }, '+30% Vel 2.5s', 'Golpe veloz de un impacto.'),
    ],
  },
  {
    dexes: [258, 259, 260, 393, 394, 395, 382],
    moves: [
      mkMv('Agua Lodosa', 'agua', 'fan', { count: 5, spreadDeg: 52, power: 96, cd: 2.2, range: 430, special: SP_SLOW_3S }, 'Ralentiza 3s', 'Abanico de agua y lodo que frena al rival.'),
      mkMv('Surf', 'agua', 'wave', { count: 1, power: 118, cd: 3.1, eCost: 15, range: 640, speed: 520, special: SP_SURF_WAVE }, 'Ola amplia · Ralentiza 3s', 'Ola masiva de largo alcance que ralentiza 3s.'),
      mkMv('Terremoto', 'tierra', 'zone', { power: 142, cd: 5.2, eCost: 22, range: 440, radius: 125, special: SP_SLOW_3S }, 'Ralentiza 3s', 'Sacudida sísmica en área.'),
      mkMv('Hidrocañón', 'agua', 'wave', { power: 300, cd: 9.0, eCost: 100, eGain: 0, range: 700, speed: 520, isUlt: true, ultStyle: 'tsunami', special: { waveWidth: 124, pierce: true, knockbackMult: 1.75, targetSlowMult: 0.55, targetSlowDur: 3.5 } }, 'ULT Tsunami · Ralentiza 3.5s', 'Maremoto masivo que arrasa la arena entera.'),
      mkMv('Machada', 'lucha', 'melee', { hits: 1, power: 126, cd: 3.3, eCost: 15, range: 150, special: SP_SHIELD_3S }, '+28% Defensa 3s', 'Impacto pesado que refuerza la postura.'),
      mkMv('Ventisca', 'hielo', 'fan', { count: 5, spreadDeg: 48, power: 96, cd: 2.6, eCost: 14, range: 430, special: SP_SLOW_3S }, 'Ralentiza 3s', 'Ráfaga glacial en abanico.'),
    ],
  },
  {
    dexes: [280, 281, 282, 475],
    moves: [
      mkMv('Fuerza Lunar', 'hada', 'line', { count: 1, power: 102, cd: 2.0, range: 610, special: SP_LIFESTEAL }, 'Roba 30% PS', 'Orbe lunar de energía feérica curativa.'),
      mkMv('Psicocorte', 'psiquico', 'melee', { hits: 3, power: 120, cd: 3.2, eCost: 14, range: 145, special: SP_CRIT_SLASH }, '35% Crítico', '3 cortes psíquicos seguidos.'),
      mkMv('Brillo Mágico', 'hada', 'fan', { count: 5, spreadDeg: 55, power: 94, cd: 2.3, eCost: 12, range: 420, special: SP_ATK_SURGE }, '+25% Ataque 3.2s', 'Destello en abanico de 55°.'),
      mkMv('Supernova', 'hada', 'zone', { power: 295, cd: 9.0, eCost: 100, eGain: 0, range: 480, radius: 170, isUlt: true, ultStyle: 'nova', special: SP_ULT_KNOCK }, 'ULT Supernova · +20% Atq', 'Explosión feérica de pilares luminosos en área.'),
      mkMv('Bola Sombra', 'fantasma', 'line', { count: 3, power: 92, cd: 2.3, eCost: 12, range: 580, special: SP_ARMOR_BREAK }, '-22% Def rival', '3 esferas espectrales.'),
      mkMv('A Bocajarro', 'lucha', 'melee', { hits: 3, power: 128, cd: 3.3, eCost: 15, range: 140, special: SP_GLASS_CANNON }, '+35% Vel / -22% Def (3s)', 'Combo marcial temerario.'),
    ],
  },
  {
    dexes: [212, 374, 375, 376, 483],
    moves: [
      mkMv('Puño Meteoro', 'acero', 'melee', { hits: 3, power: 124, cd: 3.2, eCost: 14, range: 150, special: SP_ATK_SURGE }, '+25% Ataque 3.2s', '3 impactos meteóricos que cargan fuerza.'),
      mkMv('Foco Resplandor', 'acero', 'line', { count: 1, power: 102, cd: 2.0, range: 610, special: SP_SHIELD_3S }, '+28% Defensa 3s', 'Rayo metálico con blindaje magnético.'),
      mkMv('Cabezazo Zen', 'psiquico', 'melee', { hits: 1, power: 126, cd: 3.3, eCost: 15, range: 170, special: { stunExtra: 0.25 } }, 'Aturde +0.25s', 'Embestida psíquica contundente.'),
      mkMv('Distorsión', 'dragon', 'zone', { power: 300, cd: 9.5, eCost: 100, eGain: 0, range: 480, radius: 175, isUlt: true, ultStyle: 'nova', special: { ...SP_ULT_KNOCK, targetSlowMult: 0.60, targetSlowDur: 3.0 } }, 'ULT Supernova · Frena 3s', 'Nova temporal de acero y dragón con pilares de choque.'),
      mkMv('Terremoto', 'tierra', 'zone', { power: 140, cd: 5.2, eCost: 22, range: 430, radius: 125, special: SP_SLOW_3S }, 'Ralentiza 3s', 'Onda sísmica en la zona.'),
      mkMv('Puño Bala', 'acero', 'line', { count: 3, power: 92, cd: 2.1, eCost: 10, range: 580, special: { selfSpeedMult: 1.25, selfSpeedDur: 2.5 } }, '+25% Vel 2.5s', '3 ráfagas metálicas rápidas.'),
    ],
  },
  {
    dexes: [383, 443, 444, 445],
    moves: [
      mkMv('Garra Dragón', 'dragon', 'melee', { hits: 3, power: 122, cd: 3.2, eCost: 14, range: 145, special: SP_CRIT_SLASH }, '35% Crítico', '3 zarpazos dracónicos.'),
      mkMv('Carga Dragón', 'dragon', 'melee', { hits: 1, power: 134, cd: 3.5, eCost: 16, range: 180, special: SP_GLASS_CANNON }, '+35% Vel / -22% Def (3s)', 'Embestida dracónica de altísima velocidad.'),
      mkMv('Terremoto', 'tierra', 'zone', { power: 142, cd: 5.2, eCost: 22, range: 430, radius: 130, special: SP_SLOW_3S }, 'Ralentiza 3s', 'Onda sísmica en la mira.'),
      mkMv('Filo del Abismo', 'tierra', 'zone', { power: 305, cd: 9.5, eCost: 100, eGain: 0, range: 490, radius: 165, isUlt: true, ultStyle: 'meteor', special: SP_ULT_KNOCK }, 'ULT Meteoros · Gran empuje', 'Lluvia tectónica de rocas gigantes desde el cielo.'),
      mkMv('Roca Afilada', 'roca', 'line', { count: 3, power: 94, cd: 2.3, eCost: 12, range: 570, special: SP_CRIT_SLASH }, '35% Crítico', '3 rocas afiladas en línea.'),
      mkMv('Lanzallamas', 'fuego', 'fan', { count: 5, spreadDeg: 42, power: 94, cd: 2.4, eCost: 14, range: 410, special: SP_BURN }, 'Quemadura 3s', 'Aliento ígneo en abanico.'),
    ],
  },
  {
    dexes: [447, 448],
    moves: [
      mkMv('Esfera Aural', 'lucha', 'line', { count: 1, power: 98, cd: 1.8, range: 620, speed: 590, special: SP_ATK_SURGE }, '+25% Ataque 3.2s', 'Proyectil de aura que potencia el siguiente golpe.'),
      mkMv('A Bocajarro', 'lucha', 'melee', { hits: 3, power: 130, cd: 3.3, eCost: 15, range: 140, special: SP_GLASS_CANNON }, '+35% Vel / -22% Def (3s)', 'Combo frenético: velocidad explosiva, baja defensa.'),
      mkMv('Velocidad Extrema', 'normal', 'melee', { hits: 3, power: 118, cd: 3.0, eCost: 13, range: 165, special: { selfSpeedMult: 1.32, selfSpeedDur: 2.8 } }, '+32% Vel 2.8s', '3 golpes ultrarrápidos.'),
      mkMv('Onda Certera', 'lucha', 'fan', { count: 5, spreadDeg: 58, power: 300, cd: 9.0, eCost: 100, eGain: 0, range: 640, speed: 620, isUlt: true, ultStyle: 'barrage', special: { ...SP_ULT_KNOCK, targetDefMult: 0.72, targetDefDur: 3.5 } }, 'ULT Andanada · -28% Def', 'Abanico de 5 esferas de aura gigantes que rompen defensas.'),
      mkMv('Garra Metal', 'acero', 'melee', { hits: 3, power: 116, cd: 3.0, eCost: 12, range: 140, special: SP_SHIELD_3S }, '+28% Defensa 3s', '3 zarpazos acerados defensivos.'),
      mkMv('Pulso Dragón', 'dragon', 'line', { count: 1, power: 104, cd: 2.5, eCost: 14, range: 590, special: SP_ARMOR_BREAK }, '-22% Def rival', 'Onda dracónica directa.'),
    ],
  },
  {
    dexes: [484, 487, 491, 493],
    moves: [
      mkMv('Pulso Umbrío', 'siniestro', 'fan', { count: 5, spreadDeg: 52, power: 96, cd: 2.0, range: 430, special: SP_ARMOR_BREAK }, '-22% Def rival', 'Abanico de ondas oscuras.'),
      mkMv('Brecha Negra', 'siniestro', 'zone', { power: 142, cd: 5.2, eCost: 22, range: 450, radius: 125, special: { ...SP_SLOW_3S, dotKind: 'poison', dotDps: 18, dotDur: 3.0 } }, 'Drena · Ralentiza 3s', 'Vórtice sombrío que entorpece al rival.'),
      mkMv('Bola Sombra', 'fantasma', 'line', { count: 1, power: 102, cd: 2.1, range: 610, special: SP_LIFESTEAL }, 'Roba 30% PS', 'Orbe espectral directo.'),
      mkMv('Sentencia', 'dragon', 'zone', { power: 310, cd: 9.5, eCost: 100, eGain: 0, range: 500, radius: 185, isUlt: true, ultStyle: 'nova', special: SP_ULT_KNOCK }, 'ULT Supernova · Juicio', 'Pilares celestiales de juicio que estallan en la zona.'),
      mkMv('Corte Vacío', 'dragon', 'melee', { hits: 3, power: 124, cd: 3.2, eCost: 14, range: 150, special: SP_CRIT_SLASH }, '35% Crítico', '3 cortes espaciales.'),
      mkMv('Surf', 'agua', 'wave', { count: 1, power: 118, cd: 3.1, eCost: 15, range: 640, speed: 520, special: SP_SURF_WAVE }, 'Ola amplia · Ralentiza 3s', 'Ola dimensional de largo alcance.'),
    ],
  },
  {
    dexes: [570, 571, 610, 611, 612, 636, 637, 643, 644, 646, 649],
    moves: [
      mkMv('Pulso Umbrío', 'siniestro', 'fan', { count: 5, spreadDeg: 52, power: 96, cd: 2.1, range: 420, special: SP_ARMOR_BREAK }, '-22% Def rival', 'Abanico de ondas oscuras.'),
      mkMv('Tajo Umbrío', 'siniestro', 'melee', { hits: 3, power: 120, cd: 3.2, eCost: 14, range: 145, special: SP_CRIT_SLASH }, '35% Crítico', '3 cortes sombríos seguidos.'),
      mkMv('Lanzallamas', 'fuego', 'line', { count: 1, power: 102, cd: 2.2, eCost: 12, range: 590, special: SP_BURN }, 'Quemadura 3s', 'Disparo ígneo en línea recta.'),
      mkMv('Rayo Fusión', 'electrico', 'fan', { count: 7, spreadDeg: 66, power: 305, cd: 9.5, eCost: 100, eGain: 0, range: 650, speed: 640, isUlt: true, ultStyle: 'barrage', special: SP_SPARK_STUN }, 'ULT Andanada · Aturde', 'Descarga múltiple en abanico de 7 esferas legendarias.'),
      mkMv('Bola Sombra', 'fantasma', 'zone', { power: 138, cd: 5.0, eCost: 22, range: 440, radius: 120, special: SP_SLOW_3S }, 'Ralentiza 3s', 'Explosión espectral en la zona.'),
      mkMv('Garra Dragón', 'dragon', 'melee', { hits: 1, power: 128, cd: 3.2, eCost: 14, range: 150, special: SP_GLASS_CANNON }, '+35% Vel / -22% Def (3s)', 'Embiste veloz con garras dracónicas.'),
    ],
  },
  {
    dexes: [656, 657, 658, 722, 723, 724, 906, 907, 908],
    moves: [
      mkMv('Shuriken de Agua', 'agua', 'fan', { count: 5, spreadDeg: 40, power: 92, cd: 1.8, range: 520, speed: 690, special: { selfSpeedMult: 1.24, selfSpeedDur: 2.5 } }, '+24% Vel 2.5s', 'Estrellas ninja rápidas en abanico.'),
      mkMv('Tajo Umbrío', 'siniestro', 'melee', { hits: 3, power: 122, cd: 3.0, eCost: 14, range: 150, special: SP_CRIT_SLASH }, '35% Crítico', '3 cortes veloces de sombra.'),
      mkMv('Truco Floral', 'planta', 'line', { count: 3, power: 98, cd: 2.2, eCost: 12, range: 580, special: SP_CRIT_SLASH }, 'Crítico garantizado', 'Proyectiles precisos que siempre buscan el punto débil.'),
      mkMv('Lluvia Ninja', 'agua', 'fan', { count: 7, spreadDeg: 62, power: 295, cd: 9.0, eCost: 100, eGain: 0, range: 640, speed: 680, isUlt: true, ultStyle: 'barrage', special: SP_SLOW_3S }, 'ULT Andanada · Ralentiza', 'Ráfaga de 7 shurikens gigantes a máxima velocidad.'),
      mkMv('Surf', 'agua', 'wave', { count: 1, power: 118, cd: 3.1, eCost: 15, range: 640, speed: 520, special: SP_SURF_WAVE }, 'Ola amplia · Ralentiza 3s', 'Ola expansiva que frena al rival.'),
      mkMv('Ida y Vuelta', 'bicho', 'melee', { hits: 1, power: 124, cd: 2.9, eCost: 12, range: 170, special: SP_GLASS_CANNON }, '+35% Vel / -22% Def (3s)', 'Embiste táctico de gran movilidad.'),
    ],
  },
  {
    dexes: [885, 886, 887, 888, 889, 935, 936, 937, 1007, 1008],
    moves: [
      mkMv('Dracoflechas', 'dragon', 'line', { count: 3, power: 102, cd: 2.0, range: 610, speed: 670, special: SP_ARMOR_BREAK }, '-22% Def rival', '3 disparos dracónicos a alta velocidad.'),
      mkMv('Espada Lamento', 'fuego', 'melee', { hits: 3, power: 126, cd: 3.1, eCost: 15, range: 155, special: SP_LIFESTEAL }, 'Roba 30% PS', '3 tajos ardientes que drenan salud.'),
      mkMv('Cañón Armadura', 'fuego', 'beam', { count: 1, power: 138, cd: 3.8, eCost: 20, range: 640, special: SP_GLASS_CANNON }, '+35% Vel / -22% Def (3s)', 'Descarga concentrada de energía.'),
      mkMv('Impacto Colisión', 'dragon', 'zone', { power: 310, cd: 9.4, eCost: 100, eGain: 0, range: 500, radius: 185, isUlt: true, ultStyle: 'nova', special: SP_ULT_KNOCK }, 'ULT Supernova · Empuje', 'Estallido legendario que sacude toda la arena.'),
      mkMv('Electroderiva', 'electrico', 'melee', { hits: 1, power: 134, cd: 3.3, eCost: 16, range: 175, special: SP_SPARK_STUN }, 'Aturde + Vel', 'Embestida relámpago de alto voltaje.'),
      mkMv('Tajo Supremo', 'acero', 'melee', { hits: 2, power: 128, cd: 3.2, eCost: 14, range: 155, special: SP_SHIELD_3S }, '+28% Defensa 3s', 'Tajo regio que refuerza la guardia.'),
    ],
  },
];

const SIGNATURE_BY_DEX = new Map<number, MoveDef[]>();
for (const fam of SIGNATURE_FAMILIES) {
  for (const d of fam.dexes) SIGNATURE_BY_DEX.set(d, fam.moves);
}

function buildMovesForSpecies(
  dex: number,
  name: string,
  types: TypeKey[],
  archetype: PokemonSpecies['archetype']
): { isSignature: boolean; moves: MoveDef[] } {
  const sig = SIGNATURE_BY_DEX.get(dex);
  if (sig) {
    return {
      isSignature: true,
      moves: buildExpandedMovesForSpecies(dex, name, types, archetype, sig),
    };
  }
  return {
    isSignature: false,
    moves: buildExpandedMovesForSpecies(dex, name, types, archetype),
  };
}

const LEGENDARY_DEXES = new Set([
  144, 145, 146, 150, 151,
  243, 244, 245, 249, 250, 251,
  377, 378, 379, 380, 381, 382, 383, 384, 385, 386,
  480, 481, 482, 483, 484, 485, 486, 487, 488, 489, 490, 491, 492, 493,
  494, 638, 639, 640, 641, 642, 643, 644, 645, 646, 647, 648, 649,
  ...LEGENDARY_DEXES_6_9,
]);

const EPIC_DEXES = new Set([
  3, 6, 9, 18, 34, 38, 59, 65, 68, 76, 94, 103, 121, 130, 131, 142, 143, 149,
  154, 157, 160, 169, 181, 196, 197, 208, 212, 214, 229, 230, 242, 248,
  254, 257, 260, 282, 289, 306, 330, 348, 350, 359, 365, 373, 376,
  389, 392, 395, 398, 405, 407, 409, 411, 430, 445, 448, 452, 461, 462, 464, 466, 467, 468, 472, 473, 474, 475, 477, 478,
  497, 500, 503, 530, 534, 553, 555, 567, 571, 576, 579, 589, 596, 598, 604, 609, 612, 623, 625, 628, 635, 637,
  ...EPIC_DEXES_6_9,
]);

function getSpeciesTierAndPrices(
  dex: number,
  types: TypeKey[]
): { tier: RarityTier; coinPrice: number; shinyTokenPrice: number } {
  if (LEGENDARY_DEXES.has(dex)) return { tier: 'legendary', coinPrice: 5500, shinyTokenPrice: 12 };
  if (EPIC_DEXES.has(dex)) return { tier: 'epic', coinPrice: 2800, shinyTokenPrice: 8 };
  if (types.includes('dragon') || types.includes('psiquico') || types.includes('acero') || dex % 3 === 0) {
    return { tier: 'rare', coinPrice: 1400, shinyTokenPrice: 5 };
  }
  return { tier: 'common', coinPrice: 650, shinyTokenPrice: 3 };
}

function getArchetypeAndStats(
  dex: number,
  types: TypeKey[],
  tier: RarityTier
): {
  archetype: PokemonSpecies['archetype'];
  stats: PokemonSpecies['stats'];
} {
  const tierPowerBonus = tier === 'legendary' ? 0.04 : tier === 'epic' ? 0.02 : 0;
  const tierHpBonus = tier === 'legendary' ? 45 : tier === 'epic' ? 20 : 0;
  const speed = getPokemonArenaSpeed(dex);

  if (types.includes('roca') || types.includes('acero') || types.includes('tierra') || dex === 143) {
    return {
      archetype: 'Tanque',
      stats: { hp: 1190 + tierHpBonus, speed, power: 0.96 + tierPowerBonus, defense: 1.10 },
    };
  }
  if (types.includes('electrico') || types.includes('volador') || types.includes('bicho')) {
    return {
      archetype: 'Velocista',
      stats: { hp: 1045 + tierHpBonus, speed, power: 1.06 + tierPowerBonus, defense: 0.98 },
    };
  }
  if (types.includes('siniestro') || types.includes('fantasma') || types.includes('lucha')) {
    return {
      archetype: 'Asesino',
      stats: { hp: 1055 + tierHpBonus, speed, power: 1.10 + tierPowerBonus, defense: 0.96 },
    };
  }
  if (types.includes('psiquico') || types.includes('fuego') || types.includes('hielo') || types.includes('dragon')) {
    return {
      archetype: 'Artillero',
      stats: { hp: 1070 + tierHpBonus, speed, power: 1.08 + tierPowerBonus, defense: 0.99 },
    };
  }
  return {
    archetype: 'Equilibrado',
    stats: { hp: 1115 + tierHpBonus, speed, power: 1.03 + tierPowerBonus, defense: 1.03 },
  };
}

export const TIER_LABELS: Record<RarityTier, { label: string; textClass: string }> = {
  common:    { label: 'Común',      textClass: 'text-slate-300' },
  rare:      { label: 'Raro',       textClass: 'text-sky-300' },
  epic:      { label: 'Épico',      textClass: 'text-amber-300' },
  legendary: { label: 'Legendario', textClass: 'text-rose-300' },
};

export const STARTER_UNLOCKED_DEXES = [1, 4, 7, 133];

export const POKEDEX: PokemonSpecies[] = [];
export const POKEDEX_MAP = new Map<number, PokemonSpecies>();

const RAW_POKEDEX_1025 = [...RAW_POKEDEX_649, ...RAW_POKEDEX_650_1025];

RAW_POKEDEX_1025.forEach((entry, idx) => {
  const dex = idx + 1;
  const splitIdx = entry.lastIndexOf(':');
  const name = entry.slice(0, splitIdx);
  const code = entry.slice(splitIdx + 1);
  const types = code.split('').map((c) => TYPE_CODES[c] || 'normal');
  const gen =
    dex <= 151
      ? 1
      : dex <= 251
      ? 2
      : dex <= 386
      ? 3
      : dex <= 493
      ? 4
      : dex <= 649
      ? 5
      : dex <= 721
      ? 6
      : dex <= 809
      ? 7
      : dex <= 905
      ? 8
      : 9;

  const { tier, coinPrice, shinyTokenPrice } = getSpeciesTierAndPrices(dex, types);
  const { archetype, stats } = getArchetypeAndStats(dex, types, tier);
  const mvInfo = buildMovesForSpecies(dex, name, types, archetype);

  const pk: PokemonSpecies = {
    dex,
    pad: String(dex).padStart(4, '0'),
    name,
    gen,
    types,
    archetype,
    stats,
    isSignature: mvInfo.isSignature,
    movePool: mvInfo.moves,
    tier,
    coinPrice,
    shinyTokenPrice,
  };
  POKEDEX.push(pk);
  POKEDEX_MAP.set(dex, pk);
});

export const SPRITE_BASE = 'https://raw.githubusercontent.com/PMDCollab/SpriteCollab/master/sprite';
export const PORTRAIT_BASE = 'https://raw.githubusercontent.com/PMDCollab/SpriteCollab/master/portrait';

export function getPortraitUrl(pad: string, isShiny = false): string {
  return `${PORTRAIT_BASE}/${pad}/${isShiny ? '0000/0001/' : ''}Normal.png`;
}
