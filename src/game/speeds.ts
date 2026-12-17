// Canonical Pokédex Base Speed stats for all 1,025 Pokémon (Gen 1–9, National Dex #001–#1025)
// Used to compute authentic, clearly distinct movement speeds in real-time arena combat.

const GEN1_SPEEDS: number[] = [
  // 1-15: Bulbasaur..Beedrill
  45, 60, 80, 65, 80, 100, 43, 58, 78, 45, 30, 70, 50, 35, 75,
  // 16-30: Pidgey..Nidorina
  56, 71, 101, 72, 97, 70, 100, 55, 80, 90, 110, 40, 65, 41, 56,
  // 31-45: Nidoqueen..Vileplume
  76, 50, 65, 85, 35, 60, 65, 100, 20, 45, 55, 90, 30, 40, 50,
  // 46-60: Paras..Poliwag
  25, 30, 45, 90, 95, 120, 90, 115, 55, 85, 70, 95, 60, 95, 90,
  // 61-75: Poliwhirl..Graveler
  90, 70, 90, 105, 120, 35, 45, 55, 40, 55, 70, 70, 100, 20, 35,
  // 76-90: Golem..Shellder
  45, 90, 105, 15, 30, 45, 70, 60, 75, 110, 45, 70, 25, 50, 40,
  // 91-105: Cloyster..Marowak
  70, 80, 95, 110, 70, 42, 67, 50, 75, 100, 150, 40, 55, 35, 45,
  // 106-120: Hitmonlee..Staryu
  87, 76, 30, 35, 60, 25, 40, 50, 60, 90, 60, 85, 63, 68, 85,
  // 121-135: Starmie..Jolteon
  115, 90, 105, 95, 105, 93, 85, 110, 80, 81, 60, 48, 55, 65, 130,
  // 136-151: Flareon..Mew
  65, 40, 35, 55, 55, 80, 130, 30, 85, 100, 90, 50, 70, 80, 130, 100,
];

const GEN2_SPEEDS: number[] = [
  // 152-166: Chikorita..Ledian
  45, 60, 80, 65, 80, 100, 43, 58, 78, 20, 90, 50, 70, 55, 85,
  // 167-181: Spinarak..Ampharos
  30, 40, 130, 67, 67, 60, 15, 15, 20, 40, 70, 95, 35, 45, 55,
  // 182-196: Bellossom..Espeon
  50, 40, 50, 30, 70, 50, 80, 110, 85, 30, 30, 95, 15, 35, 110,
  // 197-211: Umbreon..Qwilfish
  65, 91, 30, 85, 48, 33, 85, 15, 40, 45, 85, 30, 30, 45, 85,
  // 212-226: Scizor..Mantine
  65, 5, 85, 115, 40, 55, 20, 30, 50, 50, 35, 65, 45, 75, 70,
  // 227-241: Skarmory..Miltank
  70, 65, 95, 85, 40, 50, 60, 85, 75, 35, 70, 65, 95, 83, 100,
  // 242-251: Blissey..Celebi
  55, 115, 100, 85, 41, 51, 61, 110, 90, 100,
];

const GEN3_SPEEDS: number[] = [
  // 252-266: Treecko..Silcoon
  70, 95, 120, 45, 55, 80, 40, 50, 60, 35, 70, 60, 100, 20, 15,
  // 267-281: Beautifly..Kirlia
  65, 15, 65, 30, 50, 70, 30, 60, 80, 85, 125, 85, 65, 40, 50,
  // 282-296: Gardevoir..Makuhita
  80, 65, 80, 35, 70, 30, 90, 100, 40, 160, 40, 28, 48, 68, 25,
  // 297-311: Hariyama..Plusle
  50, 20, 30, 50, 90, 50, 50, 30, 40, 50, 60, 80, 65, 105, 95,
  // 312-326: Minun..Grumpig
  95, 85, 85, 65, 40, 55, 65, 95, 60, 60, 35, 40, 20, 60, 80,
  // 327-341: Spinda..Corphish
  60, 10, 70, 100, 35, 55, 50, 80, 90, 65, 70, 70, 60, 60, 35,
  // 342-356: Crawdaunt..Dusclops
  55, 55, 75, 23, 43, 75, 45, 80, 81, 70, 40, 45, 65, 25, 25,
  // 357-371: Tropius..Bagon
  51, 65, 75, 23, 50, 80, 25, 45, 65, 32, 52, 52, 55, 97, 50,
  // 372-386: Shelgon..Deoxys
  50, 100, 30, 50, 70, 50, 50, 50, 110, 110, 90, 90, 95, 100, 150,
];

const GEN4_SPEEDS: number[] = [
  // 387-401: Turtwig..Kricketot
  31, 36, 56, 61, 81, 108, 40, 50, 60, 60, 80, 100, 31, 71, 25,
  // 402-416: Kricketune..Vespiquen
  65, 45, 60, 70, 55, 90, 58, 58, 30, 30, 36, 36, 66, 70, 40,
  // 417-431: Pachirisu..Glameow
  95, 85, 115, 45, 85, 34, 39, 115, 70, 80, 85, 105, 105, 71, 85,
  // 432-446: Purugly..Munchlax
  112, 45, 74, 84, 23, 33, 10, 60, 30, 91, 35, 42, 82, 102, 5,
  // 447-461: Riolu..Weavile
  60, 90, 32, 47, 65, 95, 50, 85, 46, 66, 91, 50, 40, 60, 125,
  // 462-476: Magnezone..Probopass
  60, 50, 40, 50, 95, 83, 80, 95, 95, 65, 95, 80, 90, 80, 40,
  // 477-493: Dusknoir..Arceus
  45, 110, 91, 95, 80, 115, 90, 100, 77, 100, 90, 85, 80, 100, 125, 100, 120,
];

const GEN5_SPEEDS: number[] = [
  // 494-508: Victini..Stoutland
  100, 63, 83, 113, 45, 55, 65, 45, 60, 70, 55, 77, 55, 60, 80,
  // 509-523: Purrloin..Zebstrika
  66, 106, 64, 101, 64, 101, 64, 101, 24, 29, 43, 65, 93, 76, 116,
  // 524-538: Roggenrola..Throh
  15, 20, 25, 72, 114, 68, 88, 50, 35, 40, 45, 64, 69, 74, 45,
  // 539-553: Sawk..Krookodile
  85, 42, 42, 92, 57, 47, 112, 66, 116, 30, 90, 98, 65, 74, 92,
  // 554-568: Darumaka..Trubbish
  50, 95, 60, 55, 45, 48, 58, 97, 30, 30, 22, 32, 70, 110, 65,
  // 569-583: Garbodor..Vanillish
  75, 65, 105, 75, 115, 45, 55, 65, 20, 30, 30, 55, 98, 44, 59,
  // 584-598: Vanilluxe..Ferrothorn
  79, 75, 95, 103, 20, 20, 15, 30, 40, 60, 65, 65, 108, 10, 20,
  // 599-613: Klink..Cubchoo
  30, 50, 90, 60, 40, 50, 30, 40, 20, 55, 80, 57, 67, 97, 40,
  // 614-628: Beartic..Braviary
  50, 105, 25, 145, 32, 65, 105, 48, 35, 55, 60, 70, 55, 60, 80,
  // 629-643: Vullaby..Reshiram
  60, 80, 65, 109, 38, 58, 98, 60, 100, 108, 108, 108, 111, 111, 90,
  // 644-649: Zekrom..Genesect
  90, 101, 95, 108, 90, 99,
];

const GEN6_SPEEDS: number[] = [
  // 650-664: Chespin..Scatterbug
  38, 57, 64, 60, 73, 104, 71, 97, 122, 57, 78, 62, 84, 126, 35,
  // 665-679: Spewpa..Honedge
  29, 89, 72, 106, 42, 52, 75, 52, 68, 43, 58, 102, 68, 104, 28,
  // 680-694: Doublade..Helioptile
  35, 60, 23, 29, 49, 72, 45, 73, 50, 68, 30, 44, 44, 59, 70,
  // 695-709: Heliolisk..Trevenant
  109, 48, 71, 46, 58, 60, 118, 101, 50, 40, 60, 80, 75, 38, 56,
  // 710-721: Pumpkaboo..Volcanion
  51, 84, 28, 28, 55, 123, 99, 99, 95, 50, 70, 70,
];

const GEN7_SPEEDS: number[] = [
  // 722-736: Rowlet..Grubbin
  42, 52, 70, 70, 90, 60, 40, 50, 60, 65, 75, 60, 45, 45, 46,
  // 737-751: Charjabug..Dewpider
  36, 43, 63, 43, 93, 84, 124, 64, 64, 82, 45, 25, 35, 45, 27,
  // 752-766: Araquanid..Passimian
  42, 35, 45, 15, 30, 77, 117, 50, 60, 32, 62, 72, 100, 60, 80,
  // 767-781: Wimpod..Dhelmise
  80, 40, 15, 35, 5, 59, 95, 60, 35, 65, 36, 96, 65, 36, 40,
  // 782-796: Jangmo-o..Xurkitree
  45, 65, 85, 130, 95, 75, 85, 37, 37, 97, 97, 103, 79, 151, 83,
  // 797-809: Celesteela..Melmetal
  61, 109, 43, 79, 65, 125, 73, 121, 13, 107, 143, 34, 34,
];

const GEN8_SPEEDS: number[] = [
  // 810-824: Grookey..Blipbug
  65, 80, 85, 69, 94, 119, 71, 91, 120, 25, 20, 57, 77, 67, 45,
  // 825-839: Dottler..Coalossal
  30, 90, 50, 90, 10, 60, 48, 88, 44, 74, 26, 121, 30, 50, 30,
  // 840-854: Applin..Sinistea
  20, 70, 30, 46, 71, 85, 66, 136, 40, 75, 45, 65, 32, 42, 50,
  // 855-869: Polteageist..Alcremie
  70, 39, 49, 29, 50, 70, 60, 95, 50, 30, 65, 70, 30, 30, 64,
  // 870-884: Falinks..Duraludon
  75, 15, 20, 65, 70, 50, 72, 97, 35, 30, 75, 55, 75, 55, 85,
  // 885-899: Dreepy..Wyrdeer
  82, 102, 142, 138, 138, 130, 72, 97, 105, 200, 80, 30, 130, 80, 65,
  // 900-905: Kleavor..Enamorus
  85, 50, 78, 120, 85, 106,
];

const GEN9_SPEEDS: number[] = [
  // 906-920: Sprigatito..Lokix
  65, 83, 123, 36, 49, 66, 50, 65, 85, 35, 65, 45, 71, 45, 92,
  // 921-935: Pawmi..Charcadet
  60, 85, 105, 75, 111, 49, 95, 30, 39, 39, 65, 25, 35, 35, 35,
  // 936-950: Armarouge..Klawf
  75, 85, 45, 45, 70, 125, 51, 85, 62, 110, 60, 90, 70, 100, 75,
  // 951-965: Capsakid..Varoom
  50, 75, 45, 95, 75, 105, 58, 78, 94, 95, 120, 82, 75, 100, 47,
  // 966-980: Revavroom..Clodsire
  90, 121, 65, 60, 86, 34, 68, 110, 43, 73, 70, 35, 82, 90, 20,
  // 981-995: Farigiraf..Iron Thorns
  60, 55, 50, 87, 111, 55, 135, 81, 101, 50, 136, 50, 108, 116, 72,
  // 996-1010: Frigibax..Iron Leaves
  55, 62, 87, 10, 84, 70, 135, 45, 100, 119, 136, 135, 135, 109, 104,
  // 1011-1025: Dipplin..Pecharunt
  40, 50, 70, 80, 106, 99, 110, 85, 44, 91, 75, 124, 124, 60, 88,
];

const ALL_BASE_SPEEDS: number[] = [
  ...GEN1_SPEEDS,
  ...GEN2_SPEEDS,
  ...GEN3_SPEEDS,
  ...GEN4_SPEEDS,
  ...GEN5_SPEEDS,
  ...GEN6_SPEEDS,
  ...GEN7_SPEEDS,
  ...GEN8_SPEEDS,
  ...GEN9_SPEEDS,
];

export function getPokemonBaseSpeed(dex: number): number {
  const idx = dex - 1;
  if (idx >= 0 && idx < ALL_BASE_SPEEDS.length) {
    return ALL_BASE_SPEEDS[idx];
  }
  return 75;
}

/**
 * Maps canonical Pokédex Base Speed (5..200) to snappy, clearly differentiated
 * arena movement speed (world units/sec):
 *  - Shuckle (5)      -> 155
 *  - Slowpoke (15)    -> 172
 *  - Snorlax (30)     -> 195
 *  - Bulbasaur (45)   -> 217
 *  - Tyranitar (61)   -> 239
 *  - Blastoise (78)   -> 262
 *  - Venusaur (80)    -> 264
 *  - Pikachu (90)     -> 277
 *  - Charizard (100)  -> 290
 *  - Gengar (110)     -> 303
 *  - Greninja (122)   -> 318
 *  - Jolteon/Mewtwo (130) -> 328
 *  - Dragapult (142)  -> 342
 *  - Electrode (150)  -> 352
 *  - Ninjask (160)    -> 364
 *  - Regieleki (200)  -> 412
 */
export function getPokemonArenaSpeed(dex: number): number {
  const base = Math.max(5, Math.min(200, getPokemonBaseSpeed(dex)));
  return Math.round(145 + Math.pow(base / 100, 0.88) * 145);
}
