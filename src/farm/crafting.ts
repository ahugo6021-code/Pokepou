import { POKEDEX_MAP } from '../game/pokedex';
import type { BallId, MachineId, MedicineId, OrderRequirement } from './types';

// --- HAY DAY MATERIALS: POKÉMON DROPS + CROPS (BERRIES, HERBS, WHEAT, SUGAR CANE...) ---

export interface MaterialDef {
  id: string;
  name: string;
  source: 'pokemon' | 'crop';
  color: string;
  accent: string;
  sellPrice: number;
  directTreat?: { hunger: number; happiness: number; stressRelief: number };
  description: string;
}

export const MATERIALS: MaterialDef[] = [
  // Pokémon Resource Drops (raw inputs kept affordable so crafting multiplies their value!)
  {
    id: 'leche_mu',
    name: 'Leche Mu-Mu',
    source: 'pokemon',
    color: '#f8fafc',
    accent: '#93c5fd',
    sellPrice: 15,
    description: 'Leche cremosa de Miltank, Mareep y herbívoros. Esencial en Quesería, Cafetería y Pastelería.',
  },
  {
    id: 'veneno_puro',
    name: 'Esencia Venenosa',
    source: 'pokemon',
    color: '#a855f7',
    accent: '#581c87',
    sellPrice: 18,
    description: 'Gota tóxica de Zubat, Ekans y tipo Veneno. Base de antídotos en la Botica.',
  },
  {
    id: 'miel_dorada',
    name: 'Miel Dorada',
    source: 'pokemon',
    color: '#facc15',
    accent: '#b45309',
    sellPrice: 16,
    directTreat: { hunger: 12, happiness: 14, stressRelief: 10 },
    description: 'Néctar dulce de Combee, Caterpie y tipo Bicho. Ideal para Tetería, Mermeladas o capricho directo.',
  },
  {
    id: 'chispa_pura',
    name: 'Chispa Eléctrica',
    source: 'pokemon',
    color: '#fde047',
    accent: '#ca8a04',
    sellPrice: 18,
    description: 'Carga estática de Pikachu y tipo Eléctrico. Necesaria para el Taller y cebos luminosos.',
  },
  {
    id: 'brasa_viva',
    name: 'Brasa Viva',
    source: 'pokemon',
    color: '#fb923c',
    accent: '#c2410c',
    sellPrice: 16,
    description: 'Calor ardiente de Charmander y tipo Fuego. Alimenta la Panadería y el Tostador.',
  },
  {
    id: 'agua_manantial',
    name: 'Agua Pura',
    source: 'pokemon',
    color: '#38bdf8',
    accent: '#0369a1',
    sellPrice: 12,
    description: 'Agua cristalina de Squirtle y tipo Agua. Usada en masas, tés y pociones.',
  },
  {
    id: 'huevo_fresco',
    name: 'Huevo de Granja',
    source: 'pokemon',
    color: '#fef3c7',
    accent: '#d97706',
    sellPrice: 15,
    description: 'Producido por Pidgey, Chansey y tipo Volador. Fundamental en Panadería y Pastelería.',
  },
  {
    id: 'hoja_aromatica',
    name: 'Hoja Medicinal',
    source: 'pokemon',
    color: '#4ade80',
    accent: '#15803d',
    sellPrice: 12,
    description: 'Brotes curativos de Bulbasaur y tipo Planta. Clave en la Botica e Infusiones.',
  },
  {
    id: 'mineral_fino',
    name: 'Mineral Puro',
    source: 'pokemon',
    color: '#94a3b8',
    accent: '#475569',
    sellPrice: 20,
    description: 'Gema de Geodude, Onix, Roca, Tierra y Acero. Sirve para Poké Balls y mejoras.',
  },
  {
    id: 'escarcha_pura',
    name: 'Escarcha Cristalina',
    source: 'pokemon',
    color: '#bae6fd',
    accent: '#0284c7',
    sellPrice: 20,
    description: 'Cristal helado de tipo Hielo. Indispensable para helados gourmet y batidos fríos.',
  },
  {
    id: 'lana_suave',
    name: 'Lana Suave',
    source: 'pokemon',
    color: '#fce7f3',
    accent: '#db2777',
    sellPrice: 14,
    description: 'Vellón mullido de Eevee, Wooloo y tipo Normal. Base del Taller de Accesorios.',
  },
  {
    id: 'polvo_estelar',
    name: 'Polvo Estelar',
    source: 'pokemon',
    color: '#e879f9',
    accent: '#86198f',
    sellPrice: 30,
    description: 'Brillo raro de Hada, Psíquico, Fantasma y Dragón. Crea Tónicos de Evolución y cebos místicos.',
  },

  // Harvested Crops (raw forage/crops — processed items multiply their value!)
  {
    id: 'trigo',
    name: 'Trigo Dorado',
    source: 'crop',
    color: '#eab308',
    accent: '#a16207',
    sellPrice: 8,
    description: 'Cereal dorado básico. Muélelo en el Molino para multiplicar su valor.',
  },
  {
    id: 'hierba_menta',
    name: 'Hierba Menta',
    source: 'crop',
    color: '#34d399',
    accent: '#047857',
    sellPrice: 10,
    directTreat: { hunger: 10, happiness: 12, stressRelief: 16 },
    description: 'Hierba fresca calmante. Alimenta la Cafetería, Panadería, Enfermería o sirve de capricho.',
  },
  {
    id: 'cana_azucar',
    name: 'Caña de Azúcar',
    source: 'crop',
    color: '#86efac',
    accent: '#15803d',
    sellPrice: 12,
    description: 'Tallos dulces para Azúcar Refinado, tartas, mermeladas y batidos.',
  },
  {
    id: 'fresa_campo',
    name: 'Baya Fresa',
    source: 'crop',
    color: '#fb7185',
    accent: '#be123c',
    sellPrice: 14,
    directTreat: { hunger: 16, happiness: 18, stressRelief: 8 },
    description: 'Baya roja jugosa. Perfecta para Pastelería, Mermeladas o como capricho directo.',
  },
  {
    id: 'baya_estrella',
    name: 'Baya Estrella',
    source: 'crop',
    color: '#38bdf8',
    accent: '#1d4ed8',
    sellPrice: 18,
    directTreat: { hunger: 18, happiness: 22, stressRelief: 14 },
    description: 'Baya aromática brillante para Tetería, Mermeladas y caprichos favoritos.',
  },
  {
    id: 'cacao_grano',
    name: 'Grano de Cacao',
    source: 'crop',
    color: '#92400e',
    accent: '#451a03',
    sellPrice: 22,
    description: 'Cacao exótico para repostería de lujo y chocolates calientes.',
  },
  {
    id: 'baya_dorada',
    name: 'Baya Dorada',
    source: 'crop',
    color: '#fde047',
    accent: '#b45309',
    sellPrice: 36,
    directTreat: { hunger: 25, happiness: 28, stressRelief: 20 },
    description: 'Baya legendaria para Ultra Balls, Mermelada Real y Tónicos de Evolución.',
  },
  // --- MATERIALES INTERMEDIOS Y PROCESADOS (Molino, Secadero, Colmenar, Aserradero, Chatarra) ---
  {
    id: 'harina_trigo',
    name: 'Harina de Trigo',
    source: 'crop',
    color: '#fef3c7',
    accent: '#d97706',
    sellPrice: 24,
    description: 'Trigo molido fino en el Molino. Paso esencial para Pan Artesano, Pizzas y Cupcakes.',
  },
  {
    id: 'azucar_refinado',
    name: 'Azúcar Refinado',
    source: 'crop',
    color: '#f8fafc',
    accent: '#94a3b8',
    sellPrice: 32,
    description: 'Caña de azúcar refinada en el Molino para repostería fina y mermeladas.',
  },
  {
    id: 'polvo_baya',
    name: 'Polvo de Baya',
    source: 'crop',
    color: '#f472b6',
    accent: '#be185d',
    sellPrice: 42,
    directTreat: { hunger: 12, happiness: 18, stressRelief: 12 },
    description: 'Polvo aromático molido en el Molino a partir de bayas secas o frescas. ¡Da magia a tartas y tés!',
  },
  {
    id: 'bayas_secas',
    name: 'Bayas Secas',
    source: 'crop',
    color: '#c2410c',
    accent: '#7c2d12',
    sellPrice: 34,
    directTreat: { hunger: 14, happiness: 14, stressRelief: 8 },
    description: 'Frutas deshidratadas en el Secadero. Se muelen en el Molino para obtener Polvo de Baya.',
  },
  {
    id: 'te_seco',
    name: 'Hojas de Té Seco',
    source: 'crop',
    color: '#65a30d',
    accent: '#365314',
    sellPrice: 36,
    description: 'Mezcla curada de menta y hojas aromáticas del Secadero para infusiones premium.',
  },
  {
    id: 'jalea_real',
    name: 'Jalea Real',
    source: 'pokemon',
    color: '#fbbf24',
    accent: '#92400e',
    sellPrice: 68,
    directTreat: { hunger: 22, happiness: 30, stressRelief: 24 },
    description: 'Elixir dorado producido en el Colmenar Artesanal. Muy valorado en encargos y postres.',
  },
  {
    id: 'hoja_viento',
    name: 'Hoja de Brisa',
    source: 'crop',
    color: '#34d399',
    accent: '#047857',
    sellPrice: 28,
    directTreat: { hunger: 10, happiness: 16, stressRelief: 14 },
    description: 'Hoja plateada arrastrada por el viento de la granja. Da frescura y buen dinero.',
  },
  {
    id: 'gota_lluvia',
    name: 'Rocío de Lluvia',
    source: 'pokemon',
    color: '#38bdf8',
    accent: '#0284c7',
    sellPrice: 30,
    description: 'Gota pura recogida en días lluviosos. Encanta a los Pokémon de tipo Agua.',
  },
  {
    id: 'cristal_arcoiris',
    name: 'Prisma Arcoíris',
    source: 'pokemon',
    color: '#f472b6',
    accent: '#7c3aed',
    sellPrice: 95,
    directTreat: { hunger: 20, happiness: 35, stressRelief: 30 },
    description: 'Fragmento iridiscente que aparece bajo un arcoíris. Vale una pequeña fortuna.',
  },
  {
    id: 'madera_pulida',
    name: 'Madera Pulida',
    source: 'crop',
    color: '#b45309',
    accent: '#451a03',
    sellPrice: 36,
    description: 'Tablones finos del Aserradero usados para talleres, juguetes y encargos de construcción.',
  },
  {
    id: 'chatarra_antigua',
    name: 'Chatarra Curiosa',
    source: 'pokemon',
    color: '#94a3b8',
    accent: '#475569',
    sellPrice: 18,
    description: 'Tornillos, chapas y reliquias que encuentran tus Pokémon. ¡Métele 2 a la Máquina Expendedora Misteriosa!',
  },
  {
    id: 'sal_marina',
    name: 'Sal Marina',
    source: 'crop',
    color: '#e0f2fe',
    accent: '#38bdf8',
    sellPrice: 32,
    description: 'Cristales salinos refinados en el Molino. Potencian galletas de combate, quesos y platos salados.',
  },
  {
    id: 'aceite_baya',
    name: 'Aceite de Baya',
    source: 'crop',
    color: '#fb923c',
    accent: '#c2410c',
    sellPrice: 40,
    description: 'Esencia prensada en el Molino. Da vigor a Galletas de Fuerza, Elixires y repostería.',
  },
  {
    id: 'arcilla_roja',
    name: 'Arcilla Roja',
    source: 'crop',
    color: '#ea580c',
    accent: '#7c2d12',
    sellPrice: 28,
    description: 'Barro moldeable del Aserradero para forjar Poké Balls artesanales, jarrones y juguetes.',
  },
  {
    id: 'fibra_seda',
    name: 'Fibra de Seda',
    source: 'crop',
    color: '#f5d0fe',
    accent: '#a21caf',
    sellPrice: 50,
    description: 'Hilo sedoso curado en el Secadero. Útil para accesorios, redes y cojines mullidos.',
  },
  {
    id: 'gema_combate',
    name: 'Gema de Combate',
    source: 'pokemon',
    color: '#ef4444',
    accent: '#7f1d1d',
    sellPrice: 120,
    description: 'Cristal cargado de valor ganado en el Campo de Batalla o tallado en el Aserradero. Base del Elixir de Combate.',
  },
  {
    id: 'piedra_brillante',
    name: 'Piedrita Brillante',
    source: 'pokemon',
    color: '#38bdf8',
    accent: '#ec4899',
    sellPrice: 48,
    description: 'Preciosa piedrita de regalo que sueltan tus Pokémon cuando los dejas felices tras mimarlos, bañarlos o jugar.',
  },
  // --- NUEVOS MATERIALES RECOLECTABLES (Nodos del mapa, Huerta y Expediciones) ---
  {
    id: 'algodon_suave',
    name: 'Algodón Suave',
    source: 'crop',
    color: '#f8fafc',
    accent: '#cbd5e1',
    sellPrice: 16,
    description: 'Copos mullidos recogidos en Arbustos de Algodón del mapa o la Huerta. Base de la Juguetería de Peluches.',
  },
  {
    id: 'hilo_dorado',
    name: 'Hilo Dorado',
    source: 'crop',
    color: '#fde047',
    accent: '#b45309',
    sellPrice: 22,
    description: 'Hebras brillantes de Árboles de Seda del mapa y expediciones. Sirve para coser peluches y tapices.',
  },
  {
    id: 'boton_nacar',
    name: 'Botón de Nácar',
    source: 'pokemon',
    color: '#e0f2fe',
    accent: '#7dd3fc',
    sellPrice: 24,
    description: 'Botoncitos perlados hallados en Árboles de Seda y expediciones. Dan vida a los ojos de los peluches.',
  },
  {
    id: 'mineral_cobre',
    name: 'Mineral de Cobre',
    source: 'pokemon',
    color: '#ea580c',
    accent: '#9a3412',
    sellPrice: 20,
    description: 'Mena cobriza extraída de Vetas de Cobre en el mapa. Se funde en la Forja de Minerales.',
  },
  {
    id: 'cuarzo_brillante',
    name: 'Cuarzo Brillante',
    source: 'pokemon',
    color: '#fbcfe8',
    accent: '#db2777',
    sellPrice: 28,
    description: 'Cristal rosado luminoso de Vetas de Cobre. Base de lámparas y campanas en la Forja.',
  },
  {
    id: 'gema_astral',
    name: 'Gema Astral',
    source: 'pokemon',
    color: '#818cf8',
    accent: '#3730a3',
    sellPrice: 44,
    description: 'Piedra celeste rara de Vetas de Cobre y expediciones de 10m. Forja Medallones Estelares.',
  },
  {
    id: 'cera_abeja',
    name: 'Cera de Abeja',
    source: 'pokemon',
    color: '#fbbf24',
    accent: '#92400e',
    sellPrice: 18,
    description: 'Cera natural recolectada en Panales Silvestres del mapa. Indispensable en el Taller de Velas.',
  },
  {
    id: 'polen_dorado',
    name: 'Polen Dorado',
    source: 'crop',
    color: '#fef08a',
    accent: '#ca8a04',
    sellPrice: 24,
    description: 'Polen perfumado de Panales Silvestres. Aromatiza velas, bálsamos y postres.',
  },
  {
    id: 'lavanda_seca',
    name: 'Lavanda del Valle',
    source: 'crop',
    color: '#c084fc',
    accent: '#6b21a8',
    sellPrice: 18,
    directTreat: { hunger: 8, happiness: 14, stressRelief: 22 },
    description: 'Flor morada relajante de Arbustos del mapa o la Huerta. Calma al instante y perfuma velas.',
  },
  {
    id: 'arcilla_rio',
    name: 'Arcilla del Río',
    source: 'crop',
    color: '#c2410c',
    accent: '#7c2d12',
    sellPrice: 16,
    description: 'Barro fino recogido en Orillas de Arcilla del mapa. Se moldea en el Horno de Alfarería.',
  },
  {
    id: 'arena_cristalina',
    name: 'Arena Cristalina',
    source: 'crop',
    color: '#bae6fd',
    accent: '#0284c7',
    sellPrice: 22,
    description: 'Arena pura de Orillas de Arcilla para esmaltes de porcelana y jarrones.',
  },
  {
    id: 'pigmento_indigo',
    name: 'Pigmento Índigo',
    source: 'crop',
    color: '#4f46e5',
    accent: '#1e1b4b',
    sellPrice: 28,
    description: 'Tinte mineral azul intenso de Orillas de Arcilla. Decora cerámica de lujo y tapices.',
  },
  {
    id: 'lana_esponjosa',
    name: 'Lana Esponjosa',
    source: 'pokemon',
    color: '#fff1f2',
    accent: '#fb7185',
    sellPrice: 20,
    description: 'Vellón mullido de Brotes de Hielo y expediciones. Tejido en el Telar Artesanal.',
  },
  {
    id: 'seda_silvestre',
    name: 'Seda Silvestre',
    source: 'crop',
    color: '#f0abfc',
    accent: '#86198f',
    sellPrice: 26,
    description: 'Capullo brillante recogido en Árboles de Seda del mapa. Base de mantas y capas.',
  },
  {
    id: 'tinte_bayas',
    name: 'Tinte de Bayas',
    source: 'crop',
    color: '#f43f5e',
    accent: '#881337',
    sellPrice: 22,
    description: 'Extracto colorido de Brotes del mapa para teñir telas en el Telar Artesanal.',
  },
  {
    id: 'vainilla_silvestre',
    name: 'Vainilla Silvestre',
    source: 'crop',
    color: '#fef3c7',
    accent: '#92400e',
    sellPrice: 24,
    description: 'Vaina dulce de Arbustos de Algodón del mapa. Esencial en la Chocolatería y Heladería.',
  },
  {
    id: 'hielo_eterno',
    name: 'Hielo Eterno',
    source: 'pokemon',
    color: '#7dd3fc',
    accent: '#0369a1',
    sellPrice: 28,
    description: 'Escarcha mágica de Brotes de Hielo del mapa que nunca se derrite. Ideal para helados supremos.',
  },
  // --- PRODUCTOS ARTESANALES DE ALTO VALOR (Multiplican ganancias al fabricarse) ---
  {
    id: 'peluche_artesanal',
    name: 'Peluche de Colección',
    source: 'crop',
    color: '#f472b6',
    accent: '#9d174d',
    sellPrice: 135,
    description: 'Peluche cosido a mano en la Juguetería de Peluches. Se vende por una gran suma en encargos y cofre.',
  },
  {
    id: 'lingote_cobre',
    name: 'Lingote de Cobre',
    source: 'pokemon',
    color: '#f97316',
    accent: '#7c2d12',
    sellPrice: 78,
    description: 'Metal fundido en la Forja de Minerales. Paso base para campanas, lámparas y Poké Balls.',
  },
  {
    id: 'lampara_cuarzo',
    name: 'Lámpara de Cuarzo',
    source: 'pokemon',
    color: '#f9a8d4',
    accent: '#be185d',
    sellPrice: 155,
    description: 'Lámpara cálida forjada con cuarzo y cobre que emite una luz relajante.',
  },
  {
    id: 'campana_bronce',
    name: 'Campana de Bronce',
    source: 'pokemon',
    color: '#facc15',
    accent: '#854d0e',
    sellPrice: 145,
    description: 'Campana melodiosa de la Forja de Minerales, muy codiciada por viajeros.',
  },
  {
    id: 'medallon_estelar',
    name: 'Medallón Estelar',
    source: 'pokemon',
    color: '#818cf8',
    accent: '#312e81',
    sellPrice: 240,
    description: 'Joya celestial tallada en la Forja con Gema Astral. Vale una fortuna.',
  },
  {
    id: 'vela_lavanda',
    name: 'Vela de Lavanda',
    source: 'crop',
    color: '#c084fc',
    accent: '#581c87',
    sellPrice: 112,
    description: 'Vela artesanal perfumada del Taller de Velas que calma el ambiente.',
  },
  {
    id: 'balsamo_cera',
    name: 'Bálsamo de Cera',
    source: 'crop',
    color: '#fde047',
    accent: '#a16207',
    sellPrice: 128,
    directTreat: { hunger: 12, happiness: 26, stressRelief: 32 },
    description: 'Ungüento suave del Taller de Velas. Calma el estrés de tus Pokémon o se vende muy bien.',
  },
  {
    id: 'incienso_valle',
    name: 'Incienso del Valle',
    source: 'crop',
    color: '#a78bfa',
    accent: '#4c1d95',
    sellPrice: 165,
    description: 'Aroma místico de polen, cera y lavanda muy demandado en pedidos especiales.',
  },
  {
    id: 'maceta_terracota',
    name: 'Maceta Terracota',
    source: 'crop',
    color: '#ea580c',
    accent: '#7c2d12',
    sellPrice: 96,
    description: 'Cerámica horneada a mano en el Horno de Alfarería.',
  },
  {
    id: 'tetera_porcelana',
    name: 'Tetera de Porcelana',
    source: 'crop',
    color: '#e0f2fe',
    accent: '#0369a1',
    sellPrice: 158,
    description: 'Tetera fina esmaltada con arena cristalina y pigmento índigo.',
  },
  {
    id: 'jarron_valle',
    name: 'Jarrón del Valle',
    source: 'crop',
    color: '#6366f1',
    accent: '#1e1b4b',
    sellPrice: 195,
    description: 'Pieza de galería del Horno de Alfarería muy pagada por coleccionistas.',
  },
  {
    id: 'estatuilla_pokemon',
    name: 'Estatuilla Pokémon',
    source: 'crop',
    color: '#fbbf24',
    accent: '#92400e',
    sellPrice: 235,
    description: 'Figura artesanal pintada a mano en cerámica y oro.',
  },
  {
    id: 'bufanda_lana',
    name: 'Bufanda de Lana',
    source: 'crop',
    color: '#fb7185',
    accent: '#9f1239',
    sellPrice: 124,
    description: 'Prenda cálida tejida en el Telar Artesanal con lana esponjosa y tinte de bayas.',
  },
  {
    id: 'manta_nube',
    name: 'Manta de Nube',
    source: 'crop',
    color: '#f5d0fe',
    accent: '#86198f',
    sellPrice: 178,
    description: 'Manta ultraligera de seda silvestre y algodón del Telar Artesanal.',
  },
  {
    id: 'tapiz_santuario',
    name: 'Tapiz del Santuario',
    source: 'crop',
    color: '#6366f1',
    accent: '#312e81',
    sellPrice: 245,
    description: 'Obra textil bordada con hilo dorado y seda silvestre.',
  },
  {
    id: 'tableta_cacao',
    name: 'Tableta de Cacao',
    source: 'crop',
    color: '#78350f',
    accent: '#451a03',
    sellPrice: 132,
    directTreat: { hunger: 26, happiness: 30, stressRelief: 16 },
    description: 'Chocolate artesanal de la Chocolatería. ¡Un manjar para vender o regalar!',
  },
  {
    id: 'bombones_fresa',
    name: 'Bombones de Fresa',
    source: 'crop',
    color: '#e11d48',
    accent: '#881337',
    sellPrice: 168,
    directTreat: { hunger: 24, happiness: 38, stressRelief: 22 },
    description: 'Caja de bombones rellenos de fresa y vainilla de la Chocolatería.',
  },
  {
    id: 'copa_suprema',
    name: 'Copa Helada Suprema',
    source: 'crop',
    color: '#38bdf8',
    accent: '#0369a1',
    sellPrice: 220,
    directTreat: { hunger: 32, happiness: 44, stressRelief: 28 },
    description: 'Postre frío con Hielo Eterno, vainilla y cacao de la Chocolatería y Heladería.',
  },
];

export const MATERIAL_MAP = new Map<string, MaterialDef>(MATERIALS.map((m) => [m.id, m]));

// --- 7 LEVEL-UNLOCKED FARM CROPS (WITH CUSTOM PIXEL-ART STAGE SPRITES!) ---

export interface CropDef {
  id: string;
  materialId: string;
  name: string;
  seedPrice: number;
  growSec: number;
  yieldQty: number;
  minLevel: number;
  color: string;
  xpReward: number;
}

export const CROPS: CropDef[] = [
  { id: 'trigo', materialId: 'trigo', name: 'Trigo Dorado', seedPrice: 12, growSec: 90, yieldQty: 2, minLevel: 6, color: '#eab308', xpReward: 14 },
  { id: 'hierba_menta', materialId: 'hierba_menta', name: 'Hierba Menta', seedPrice: 16, growSec: 120, yieldQty: 2, minLevel: 6, color: '#34d399', xpReward: 18 },
  { id: 'cana_azucar', materialId: 'cana_azucar', name: 'Caña de Azúcar', seedPrice: 20, growSec: 165, yieldQty: 2, minLevel: 7, color: '#4ade80', xpReward: 22 },
  { id: 'fresa_campo', materialId: 'fresa_campo', name: 'Baya Fresa', seedPrice: 28, growSec: 220, yieldQty: 2, minLevel: 8, color: '#f43f5e', xpReward: 28 },
  { id: 'baya_estrella', materialId: 'baya_estrella', name: 'Baya Estrella', seedPrice: 40, growSec: 300, yieldQty: 2, minLevel: 10, color: '#38bdf8', xpReward: 36 },
  { id: 'cacao_grano', materialId: 'cacao_grano', name: 'Cacao Exótico', seedPrice: 54, growSec: 420, yieldQty: 2, minLevel: 12, color: '#92400e', xpReward: 46 },
  { id: 'baya_dorada', materialId: 'baya_dorada', name: 'Baya Dorada', seedPrice: 78, growSec: 600, yieldQty: 2, minLevel: 16, color: '#facc15', xpReward: 65 },
  { id: 'algodon_suave', materialId: 'algodon_suave', name: 'Algodón Suave', seedPrice: 18, growSec: 130, yieldQty: 2, minLevel: 6, color: '#f8fafc', xpReward: 22 },
  { id: 'lavanda_seca', materialId: 'lavanda_seca', name: 'Lavanda del Valle', seedPrice: 24, growSec: 180, yieldQty: 2, minLevel: 7, color: '#c084fc', xpReward: 26 },
];

export const CROP_MAP = new Map<string, CropDef>(CROPS.map((c) => [c.id, c]));

// --- DETERMINE EXACT RESOURCE DROPPED BY EVERY POKÉMON ---

const SPECIFIC_DROPS: Record<number, string> = {
  241: 'leche_mu',
  179: 'leche_mu',
  672: 'leche_mu',
  41: 'veneno_puro',
  23: 'veneno_puro',
  88: 'veneno_puro',
  109: 'veneno_puro',
  415: 'miel_dorada',
  216: 'miel_dorada',
  10: 'miel_dorada',
  13: 'miel_dorada',
  172: 'chispa_pura',
  25: 'chispa_pura',
  4: 'brasa_viva',
  7: 'agua_manantial',
  1: 'hoja_aromatica',
  440: 'huevo_fresco',
  113: 'huevo_fresco',
  16: 'huevo_fresco',
  255: 'huevo_fresco',
  133: 'lana_suave',
  831: 'lana_suave',
  74: 'mineral_fino',
  95: 'mineral_fino',
};

export function inferPokemonDropMaterial(dex: number): string {
  if (SPECIFIC_DROPS[dex]) return SPECIFIC_DROPS[dex];
  const sp = POKEDEX_MAP.get(dex);
  const types = sp?.types || ['normal'];
  if (types.includes('veneno')) return 'veneno_puro';
  if (types.includes('bicho')) return 'miel_dorada';
  if (types.includes('electrico')) return 'chispa_pura';
  if (types.includes('fuego')) return 'brasa_viva';
  if (types.includes('agua')) return 'agua_manantial';
  if (types.includes('hielo')) return 'escarcha_pura';
  if (types.includes('planta')) return 'hoja_aromatica';
  if (types.includes('volador')) return 'huevo_fresco';
  if (types.includes('roca') || types.includes('tierra') || types.includes('acero')) return 'mineral_fino';
  if (types.includes('hada') || types.includes('psiquico') || types.includes('fantasma') || types.includes('siniestro') || types.includes('dragon')) {
    return 'polvo_estelar';
  }
  return dex % 2 === 0 ? 'leche_mu' : 'lana_suave';
}

export const POKEMON_DROP_INTERVAL_SEC = 160;

// --- CRAFTABLE ACCESSORIES (EQUIPPABLE ON FAVORITE POKÉMON!) ---

export interface AccessoryDef {
  id: string;
  name: string;
  badgeColor: string;
  accentColor: string;
  moodBonus: number;
  compatBonus: number;
  description: string;
}

export const ACCESSORIES: AccessoryDef[] = [
  {
    id: 'lazo_rojo',
    name: 'Lazo de Seda Rojo',
    badgeColor: '#ef4444',
    accentColor: '#fecaca',
    moodBonus: 8,
    compatBonus: 6,
    description: 'Lazo suave hecho a mano. Aumenta la alegría y el cariño diario.',
  },
  {
    id: 'gorro_paja',
    name: 'Sombrero Campestre',
    badgeColor: '#f59e0b',
    accentColor: '#fef3c7',
    moodBonus: 6,
    compatBonus: 10,
    description: 'Protege del sol y mejora la comodidad en cualquier recinto.',
  },
  {
    id: 'collar_estrella',
    name: 'Collar Estrella',
    badgeColor: '#38bdf8',
    accentColor: '#e0f2fe',
    moodBonus: 12,
    compatBonus: 8,
    description: 'Collar luminoso que calma el estrés de criaturas tímidas.',
  },
  {
    id: 'corona_flores',
    name: 'Corona de Flores',
    badgeColor: '#ec4899',
    accentColor: '#fce7f3',
    moodBonus: 14,
    compatBonus: 12,
    description: 'Guirnalda aromática de bayas y menta. Muy querida por todos.',
  },
  {
    id: 'cama_nube',
    name: 'Cojín Nube de Lana',
    badgeColor: '#a78bfa',
    accentColor: '#ede9fe',
    moodBonus: 10,
    compatBonus: 14,
    description: 'Cama mullida portátil que reduce el cansancio y el estrés.',
  },
  {
    id: 'pelota_arcoiris',
    name: 'Juguete Arcoíris',
    badgeColor: '#22c55e',
    accentColor: '#dcfce7',
    moodBonus: 15,
    compatBonus: 10,
    description: 'Juguete interactivo que entretiene al Pokémon todo el día.',
  },
];

export const ACCESSORY_MAP = new Map<string, AccessoryDef>(ACCESSORIES.map((a) => [a.id, a]));

// --- 7 STANDALONE PLACEABLE PRODUCTION BUILDINGS / MACHINES ---

export interface MachineDef {
  id: MachineId;
  buildingPropId: string;
  name: string;
  subtitle: string;
  minLevel: number;
  buildCostCoins: number;
  buildMaterials: Array<{ materialId: string; qty: number }>;
  gradient: string;
  accent: string;
}

export const MACHINES: MachineDef[] = [
  {
    id: 'mill',
    buildingPropId: 'mill_building',
    name: 'Molino del Santuario',
    subtitle: 'Convierte trigo, caña y bayas en Harina, Azúcar Refinado y Polvo de Baya.',
    minLevel: 2,
    buildCostCoins: 210,
    buildMaterials: [{ materialId: 'trigo', qty: 3 }],
    gradient: 'from-[#d97706] to-[#92400e]',
    accent: '#fbbf24',
  },
  {
    id: 'bakery',
    buildingPropId: 'bakery_building',
    name: 'Panadería Artesanal',
    subtitle: 'Hornea Pan Artesano, Pan de Hierbas, Pizzas y Hamburguesas con harina.',
    minLevel: 3,
    buildCostCoins: 280,
    buildMaterials: [{ materialId: 'harina_trigo', qty: 2 }],
    gradient: 'from-[#df7428] to-[#b54c12]',
    accent: '#fb923c',
  },
  {
    id: 'lumber_mill',
    buildingPropId: 'lumber_mill',
    name: 'Aserradero y Cantera',
    subtitle: 'Transforma recursos en Madera Pulida, minerales refinados y chatarra útil.',
    minLevel: 4,
    buildCostCoins: 350,
    buildMaterials: [{ materialId: 'mineral_fino', qty: 2 }],
    gradient: 'from-[#92400e] to-[#5c2808]',
    accent: '#d97706',
  },
  {
    id: 'cafe',
    buildingPropId: 'cafe_building',
    name: 'Cafetería / Tetería de Bayas',
    subtitle: 'Prepara infusiones de menta, tés de bayas y batidos relajantes.',
    minLevel: 5,
    buildCostCoins: 460,
    buildMaterials: [
      { materialId: 'hierba_menta', qty: 3 },
      { materialId: 'agua_manantial', qty: 2 },
    ],
    gradient: 'from-[#1f9d74] to-[#13694d]',
    accent: '#34d399',
  },
  {
    id: 'apiary',
    buildingPropId: 'apiary_hive',
    name: 'Colmenar Artesanal',
    subtitle: 'Cosecha Miel Dorada y Jalea Real aromática a partir de flores y bayas.',
    minLevel: 6,
    buildCostCoins: 560,
    buildMaterials: [
      { materialId: 'hierba_menta', qty: 2 },
      { materialId: 'madera_pulida', qty: 2 },
    ],
    gradient: 'from-[#eab308] to-[#a16207]',
    accent: '#fde047',
  },
  {
    id: 'dairy',
    buildingPropId: 'dairy_jam_building',
    name: 'Quesería y Mermeladas',
    subtitle: 'Transforma leche, miel y azúcar en quesos curados y mermeladas.',
    minLevel: 7,
    buildCostCoins: 680,
    buildMaterials: [
      { materialId: 'leche_mu', qty: 3 },
      { materialId: 'fresa_campo', qty: 3 },
    ],
    gradient: 'from-[#357ae8] to-[#1e54ba]',
    accent: '#60a5fa',
  },
  {
    id: 'greenhouse',
    buildingPropId: 'greenhouse_building',
    name: 'Invernadero de Cristal',
    subtitle: 'Cultiva Bayas Estrella, Cacao Exótico y Bayas Doradas en clima controlado.',
    minLevel: 8,
    buildCostCoins: 1080,
    buildMaterials: [
      { materialId: 'madera_pulida', qty: 3 },
      { materialId: 'hoja_aromatica', qty: 3 },
    ],
    gradient: 'from-[#059669] to-[#065f46]',
    accent: '#6ee7b7',
  },
  {
    id: 'fruit_dryer',
    buildingPropId: 'fruit_dryer',
    name: 'Secadero de Frutas y Té',
    subtitle: 'Deshidrata bayas y hierbas en Bayas Secas y Hojas de Té Seco para el Molino.',
    minLevel: 9,
    buildCostCoins: 1180,
    buildMaterials: [
      { materialId: 'fresa_campo', qty: 3 },
      { materialId: 'hierba_menta', qty: 3 },
    ],
    gradient: 'from-[#c2410c] to-[#7c2d12]',
    accent: '#fdba74',
  },
  {
    id: 'pastry',
    buildingPropId: 'pastry_building',
    name: 'Pastelería Dulce',
    subtitle: 'Elabora cupcakes, tartas de fresa y helados gourmet con harina y polvo de baya.',
    minLevel: 9,
    buildCostCoins: 1280,
    buildMaterials: [
      { materialId: 'harina_trigo', qty: 3 },
      { materialId: 'azucar_refinado', qty: 2 },
    ],
    gradient: 'from-[#e85678] to-[#b82c4e]',
    accent: '#f472b6',
  },
  {
    id: 'toy_workshop',
    buildingPropId: 'toy_workshop',
    name: 'Taller de Cerámica y Juguetes',
    subtitle: 'Crea juguetes interactivos, pelotas arcoíris y piezas artesanales de alto valor.',
    minLevel: 11,
    buildCostCoins: 1480,
    buildMaterials: [
      { materialId: 'madera_pulida', qty: 3 },
      { materialId: 'lana_suave', qty: 2 },
    ],
    gradient: 'from-[#0284c7] to-[#1e40af]',
    accent: '#7dd3fc',
  },
  {
    id: 'accessories',
    buildingPropId: 'accessory_workshop',
    name: 'Taller de Accesorios',
    subtitle: 'Crea lazos, gorritos, collares, camas y coronas para equipar a tus Pokémon.',
    minLevel: 11,
    buildCostCoins: 1520,
    buildMaterials: [
      { materialId: 'lana_suave', qty: 3 },
      { materialId: 'hierba_menta', qty: 3 },
    ],
    gradient: 'from-[#d946ef] to-[#9333ea]',
    accent: '#f0abfc',
  },
  {
    id: 'apothecary',
    buildingPropId: 'apothecary_building',
    name: 'Botica Alquímica',
    subtitle: 'Destila hierbas y polvo estelar en Cura Total, Vitaminas y Tónicos.',
    minLevel: 12,
    buildCostCoins: 1780,
    buildMaterials: [
      { materialId: 'hoja_aromatica', qty: 3 },
      { materialId: 'polvo_estelar', qty: 2 },
    ],
    gradient: 'from-[#7c3aed] to-[#5b21b6]',
    accent: '#c084fc',
  },
  {
    id: 'ballsmith',
    buildingPropId: 'ballsmith_building',
    name: 'Taller de Poké Balls',
    subtitle: 'Forja Super Balls, Ultra Balls y Lujo Balls con minerales y bayas.',
    minLevel: 18,
    buildCostCoins: 2450,
    buildMaterials: [
      { materialId: 'mineral_fino', qty: 4 },
      { materialId: 'chispa_pura', qty: 3 },
    ],
    gradient: 'from-[#d99d1a] to-[#a86e08]',
    accent: '#facc15',
  },
  // --- 6 NUEVOS EDIFICIOS ARTESANALES CON MATERIALES EXCLUSIVOS ---
  {
    id: 'plush_workshop',
    buildingPropId: 'plush_workshop',
    name: 'Juguetería de Peluches',
    subtitle: 'Cose peluches reales para decorar tu granja y peluches de colección con Algodón, Hilo Dorado y Nácar.',
    minLevel: 4,
    buildCostCoins: 360,
    buildMaterials: [
      { materialId: 'algodon_suave', qty: 2 },
      { materialId: 'hilo_dorado', qty: 1 },
    ],
    gradient: 'from-[#ec4899] to-[#be185d]',
    accent: '#f9a8d4',
  },
  {
    id: 'mineral_forge',
    buildingPropId: 'mineral_forge',
    name: 'Forja de Minerales',
    subtitle: 'Funde Cobre, Cuarzo y Gemas Astrales en lámparas, campanas, medallones y Poké Balls.',
    minLevel: 5,
    buildCostCoins: 480,
    buildMaterials: [
      { materialId: 'mineral_cobre', qty: 3 },
      { materialId: 'cuarzo_brillante', qty: 1 },
    ],
    gradient: 'from-[#ea580c] to-[#9a3412]',
    accent: '#fb923c',
  },
  {
    id: 'candle_atelier',
    buildingPropId: 'candle_atelier',
    name: 'Taller de Velas y Aromas',
    subtitle: 'Moldea Cera de Abeja, Polen Dorado y Lavanda en velas perfumadas, bálsamos e incienso.',
    minLevel: 6,
    buildCostCoins: 540,
    buildMaterials: [
      { materialId: 'cera_abeja', qty: 2 },
      { materialId: 'lavanda_seca', qty: 2 },
    ],
    gradient: 'from-[#9333ea] to-[#581c87]',
    accent: '#d8b4fe',
  },
  {
    id: 'pottery_kiln',
    buildingPropId: 'pottery_kiln',
    name: 'Horno de Alfarería',
    subtitle: 'Tornea Arcilla del Río, Arena Cristalina y Pigmento Índigo en macetas, teteras y estatuillas.',
    minLevel: 7,
    buildCostCoins: 690,
    buildMaterials: [
      { materialId: 'arcilla_rio', qty: 3 },
      { materialId: 'arena_cristalina', qty: 2 },
    ],
    gradient: 'from-[#c2410c] to-[#7c2d12]',
    accent: '#fdba74',
  },
  {
    id: 'loom_atelier',
    buildingPropId: 'loom_atelier',
    name: 'Telar Artesanal',
    subtitle: 'Teje Lana Esponjosa, Seda Silvestre y Tinte de Bayas en bufandas, mantas y tapices de lujo.',
    minLevel: 8,
    buildCostCoins: 840,
    buildMaterials: [
      { materialId: 'lana_esponjosa', qty: 2 },
      { materialId: 'seda_silvestre', qty: 2 },
    ],
    gradient: 'from-[#4f46e5] to-[#312e81]',
    accent: '#a5b4fc',
  },
  {
    id: 'choco_parlor',
    buildingPropId: 'choco_parlor',
    name: 'Chocolatería y Heladería',
    subtitle: 'Crea tabletas de cacao, bombones y copas heladas supremas con Vainilla y Hielo Eterno.',
    minLevel: 10,
    buildCostCoins: 1120,
    buildMaterials: [
      { materialId: 'vainilla_silvestre', qty: 2 },
      { materialId: 'hielo_eterno', qty: 2 },
    ],
    gradient: 'from-[#0284c7] to-[#78350f]',
    accent: '#7dd3fc',
  },
];

export const MACHINE_MAP = new Map<MachineId, MachineDef>(MACHINES.map((m) => [m.id, m]));
export const MACHINE_BY_BUILDING_PROP = new Map<string, MachineDef>(
  MACHINES.map((m) => [m.buildingPropId, m])
);

// --- CRAFTING RECIPES ---

export interface CraftRecipeDef {
  id: string;
  machineId: MachineId;
  name: string;
  durationSec: number;
  ingredients: Array<{ materialId: string; qty: number }>;
  outputKind: 'food' | 'medicine' | 'ball' | 'accessory' | 'material' | 'prop';
  outputId: string;
  outputQty: number;
  xpReward: number;
  description: string;
}

export const CRAFT_RECIPES: CraftRecipeDef[] = [
  // Molino del Santuario (Paso intermedio clásico!)
  {
    id: 'rec_harina_trigo',
    machineId: 'mill',
    name: 'Harina de Trigo',
    durationSec: 55,
    ingredients: [{ materialId: 'trigo', qty: 2 }],
    outputKind: 'material',
    outputId: 'harina_trigo',
    outputQty: 2,
    xpReward: 22,
    description: 'Muele Trigo Dorado en harina fina para hornear en la Panadería y Pastelería.',
  },
  {
    id: 'rec_azucar_refinado',
    machineId: 'mill',
    name: 'Azúcar Refinado',
    durationSec: 70,
    ingredients: [{ materialId: 'cana_azucar', qty: 2 }],
    outputKind: 'material',
    outputId: 'azucar_refinado',
    outputQty: 2,
    xpReward: 26,
    description: 'Muele Caña de Azúcar en cristales dulces para postres y mermeladas.',
  },
  {
    id: 'rec_polvo_baya_fresca',
    machineId: 'mill',
    name: 'Polvo de Baya (Fresas)',
    durationSec: 95,
    ingredients: [{ materialId: 'fresa_campo', qty: 2 }],
    outputKind: 'material',
    outputId: 'polvo_baya',
    outputQty: 2,
    xpReward: 34,
    description: 'Tritura bayas frescas en un polvo dulce y aromático para repostería.',
  },
  {
    id: 'rec_polvo_baya_seca',
    machineId: 'mill',
    name: 'Polvo de Baya Premium (Secas)',
    durationSec: 85,
    ingredients: [{ materialId: 'bayas_secas', qty: 2 }],
    outputKind: 'material',
    outputId: 'polvo_baya',
    outputQty: 3,
    xpReward: 44,
    description: '¡Rinde ×3! Usa Bayas Secas del Secadero para obtener mucho más Polvo de Baya.',
  },
  {
    id: 'rec_sal_marina',
    machineId: 'mill',
    name: 'Sal Marina Cristalina',
    durationSec: 65,
    ingredients: [
      { materialId: 'agua_manantial', qty: 2 },
      { materialId: 'mineral_fino', qty: 1 },
    ],
    outputKind: 'material',
    outputId: 'sal_marina',
    outputQty: 3,
    xpReward: 28,
    description: 'Refina agua y minerales en Sal Marina para recetas de energía y combate.',
  },
  {
    id: 'rec_aceite_baya',
    machineId: 'mill',
    name: 'Aceite de Baya Prensado',
    durationSec: 90,
    ingredients: [
      { materialId: 'fresa_campo', qty: 2 },
      { materialId: 'trigo', qty: 1 },
    ],
    outputKind: 'material',
    outputId: 'aceite_baya',
    outputQty: 2,
    xpReward: 34,
    description: 'Aceite aromático indispensable para Galletas de Fuerza y Elixires.',
  },

  // Aserradero y Cantera
  {
    id: 'rec_madera_pulida',
    machineId: 'lumber_mill',
    name: 'Madera Pulida',
    durationSec: 90,
    ingredients: [
      { materialId: 'hoja_aromatica', qty: 2 },
      { materialId: 'trigo', qty: 1 },
    ],
    outputKind: 'material',
    outputId: 'madera_pulida',
    outputQty: 2,
    xpReward: 30,
    description: 'Tablones tratados para talleres, juguetes y encargos de obra.',
  },
  {
    id: 'rec_chatarra_reciclada',
    machineId: 'lumber_mill',
    name: 'Lote de Chatarra Curiosa',
    durationSec: 110,
    ingredients: [{ materialId: 'mineral_fino', qty: 2 }],
    outputKind: 'material',
    outputId: 'chatarra_antigua',
    outputQty: 3,
    xpReward: 32,
    description: 'Piezas y tuercas curiosas perfectas para la Máquina Expendedora Misteriosa.',
  },
  {
    id: 'rec_arcilla_roja',
    machineId: 'lumber_mill',
    name: 'Bloques de Arcilla Roja',
    durationSec: 85,
    ingredients: [
      { materialId: 'agua_manantial', qty: 1 },
      { materialId: 'mineral_fino', qty: 1 },
    ],
    outputKind: 'material',
    outputId: 'arcilla_roja',
    outputQty: 3,
    xpReward: 30,
    description: 'Arcilla fina lista para Poké Balls artesanales, cerámica y juguetes.',
  },
  {
    id: 'rec_pokeball_artesanal',
    machineId: 'lumber_mill',
    name: 'Poké Balls Artesanales',
    durationSec: 130,
    ingredients: [
      { materialId: 'arcilla_roja', qty: 2 },
      { materialId: 'chatarra_antigua', qty: 1 },
    ],
    outputKind: 'ball',
    outputId: 'pokeball' as BallId,
    outputQty: 2,
    xpReward: 42,
    description: 'Fabrica 2× Poké Balls útiles para la Zona Salvaje y el Campo de Batalla.',
  },
  {
    id: 'rec_gema_combate',
    machineId: 'lumber_mill',
    name: 'Tallar Gema de Combate',
    durationSec: 180,
    ingredients: [
      { materialId: 'mineral_fino', qty: 2 },
      { materialId: 'brasa_viva', qty: 1 },
    ],
    outputKind: 'material',
    outputId: 'gema_combate',
    outputQty: 1,
    xpReward: 52,
    description: 'Gema energética para preparar Elixires de Combate.',
  },

  // Colmenar Artesanal
  {
    id: 'rec_miel_colmena',
    machineId: 'apiary',
    name: 'Miel Dorada de Colmena',
    durationSec: 115,
    ingredients: [
      { materialId: 'hierba_menta', qty: 2 },
      { materialId: 'fresa_campo', qty: 1 },
    ],
    outputKind: 'material',
    outputId: 'miel_dorada',
    outputQty: 3,
    xpReward: 36,
    description: 'Cosecha pura de miel floral para tés, mermeladas y encargos.',
  },
  {
    id: 'rec_jalea_real',
    machineId: 'apiary',
    name: 'Jalea Real Suprema',
    durationSec: 210,
    ingredients: [
      { materialId: 'miel_dorada', qty: 2 },
      { materialId: 'baya_estrella', qty: 1 },
    ],
    outputKind: 'material',
    outputId: 'jalea_real',
    outputQty: 2,
    xpReward: 58,
    description: 'Elixir dorado nutritivo muy buscado en pedidos de alto nivel y caprichos.',
  },

  // Invernadero de Cristal
  {
    id: 'rec_inv_estrella',
    machineId: 'greenhouse',
    name: 'Cultivo Baya Estrella',
    durationSec: 150,
    ingredients: [
      { materialId: 'agua_manantial', qty: 2 },
      { materialId: 'hoja_aromatica', qty: 1 },
    ],
    outputKind: 'material',
    outputId: 'baya_estrella',
    outputQty: 3,
    xpReward: 42,
    description: 'Cultivo protegido de Baya Estrella aromática.',
  },
  {
    id: 'rec_inv_cacao',
    machineId: 'greenhouse',
    name: 'Cultivo Cacao Tropical',
    durationSec: 190,
    ingredients: [
      { materialId: 'agua_manantial', qty: 1 },
      { materialId: 'brasa_viva', qty: 1 },
      { materialId: 'hoja_aromatica', qty: 1 },
    ],
    outputKind: 'material',
    outputId: 'cacao_grano',
    outputQty: 3,
    xpReward: 48,
    description: 'Granos de cacao cálido ideales para repostería de lujo.',
  },
  {
    id: 'rec_inv_dorada',
    machineId: 'greenhouse',
    name: 'Baya Dorada de Invernadero',
    durationSec: 320,
    ingredients: [
      { materialId: 'baya_estrella', qty: 2 },
      { materialId: 'jalea_real', qty: 1 },
    ],
    outputKind: 'material',
    outputId: 'baya_dorada',
    outputQty: 2,
    xpReward: 74,
    description: 'Cultiva Bayas Doradas de máxima pureza sin esperar días.',
  },

  // Secadero de Frutas y Té
  {
    id: 'rec_bayas_secas',
    machineId: 'fruit_dryer',
    name: 'Bayas Secas al Sol',
    durationSec: 110,
    ingredients: [
      { materialId: 'fresa_campo', qty: 2 },
      { materialId: 'hierba_menta', qty: 1 },
    ],
    outputKind: 'material',
    outputId: 'bayas_secas',
    outputQty: 3,
    xpReward: 38,
    description: 'Fruta concentrada lista para moler en el Molino y obtener ×3 Polvo de Baya.',
  },
  {
    id: 'rec_te_seco',
    machineId: 'fruit_dryer',
    name: 'Hojas de Té Seco',
    durationSec: 130,
    ingredients: [
      { materialId: 'hierba_menta', qty: 2 },
      { materialId: 'hoja_aromatica', qty: 2 },
    ],
    outputKind: 'material',
    outputId: 'te_seco',
    outputQty: 3,
    xpReward: 42,
    description: 'Hojas secadas lentamente para preparar tés relajantes y encargos.',
  },
  {
    id: 'rec_fibra_seda',
    machineId: 'fruit_dryer',
    name: 'Carrete de Fibra de Seda',
    durationSec: 140,
    ingredients: [
      { materialId: 'lana_suave', qty: 2 },
      { materialId: 'miel_dorada', qty: 1 },
    ],
    outputKind: 'material',
    outputId: 'fibra_seda',
    outputQty: 2,
    xpReward: 44,
    description: 'Hilo trenzado de gran calidad para juguetes, accesorios y encargos.',
  },

  // Taller de Cerámica y Juguetes
  {
    id: 'rec_pelota_arcoiris',
    machineId: 'toy_workshop',
    name: 'Juguete Arcoíris',
    durationSec: 220,
    ingredients: [
      { materialId: 'madera_pulida', qty: 2 },
      { materialId: 'polvo_baya', qty: 1 },
      { materialId: 'lana_suave', qty: 1 },
    ],
    outputKind: 'accessory',
    outputId: 'pelota_arcoiris',
    outputQty: 1,
    xpReward: 72,
    description: 'Juguete equipable que dispara la felicidad diaria (+15 felicidad).',
  },
  {
    id: 'rec_caramelo_ceramico',
    machineId: 'toy_workshop',
    name: 'Tarro de Caramelos Raros',
    durationSec: 280,
    ingredients: [
      { materialId: 'azucar_refinado', qty: 2 },
      { materialId: 'polvo_baya', qty: 2 },
      { materialId: 'jalea_real', qty: 1 },
    ],
    outputKind: 'medicine',
    outputId: 'caramelo' as MedicineId,
    outputQty: 1,
    xpReward: 84,
    description: 'Tarro artesanal con un Caramelo de Vínculo y Felicidad.',
  },

  // Panadería Artesanal (ahora usa Harina de Trigo del Molino!)
  {
    id: 'rec_pan',
    machineId: 'bakery',
    name: 'Pan Artesano',
    durationSec: 80,
    ingredients: [
      { materialId: 'harina_trigo', qty: 2 },
      { materialId: 'agua_manantial', qty: 1 },
    ],
    outputKind: 'food',
    outputId: 'artisan_bread',
    outputQty: 2,
    xpReward: 28,
    description: 'Horneado con Harina de Trigo del Molino. Muy saciante y pedido en encargos.',
  },
  {
    id: 'rec_focaccia',
    machineId: 'bakery',
    name: 'Pan de Hierbas y Menta',
    durationSec: 115,
    ingredients: [
      { materialId: 'harina_trigo', qty: 2 },
      { materialId: 'hierba_menta', qty: 2 },
    ],
    outputKind: 'food',
    outputId: 'herb_salad',
    outputQty: 2,
    xpReward: 34,
    description: 'Pan aromático con harina fina y menta fresca que calma el estrés.',
  },
  {
    id: 'rec_pizza',
    machineId: 'bakery',
    name: 'Pizza al Horno',
    durationSec: 185,
    ingredients: [
      { materialId: 'harina_trigo', qty: 2 },
      { materialId: 'leche_mu', qty: 1 },
      { materialId: 'brasa_viva', qty: 1 },
    ],
    outputKind: 'food',
    outputId: 'pizza',
    outputQty: 2,
    xpReward: 42,
    description: 'Masa crujiente de harina artesana; sube muchísimo la felicidad.',
  },
  {
    id: 'rec_burger',
    machineId: 'bakery',
    name: 'Hamburguesa Granja',
    durationSec: 225,
    ingredients: [
      { materialId: 'harina_trigo', qty: 2 },
      { materialId: 'hoja_aromatica', qty: 1 },
      { materialId: 'huevo_fresco', qty: 1 },
    ],
    outputKind: 'food',
    outputId: 'burger',
    outputQty: 2,
    xpReward: 48,
    description: 'Festín completo que llena casi por completo.',
  },
  {
    id: 'rec_power_cookie',
    machineId: 'bakery',
    name: 'Galleta de Fuerza',
    durationSec: 145,
    ingredients: [
      { materialId: 'harina_trigo', qty: 2 },
      { materialId: 'aceite_baya', qty: 1 },
      { materialId: 'sal_marina', qty: 1 },
    ],
    outputKind: 'food',
    outputId: 'power_cookie',
    outputQty: 2,
    xpReward: 46,
    description: '¡Da +10% de probabilidad de victoria en el Campo de Batalla y recupera energía!',
  },

  // Cafetería / Tetería de Bayas
  {
    id: 'rec_infusion_menta',
    machineId: 'cafe',
    name: 'Infusión de Menta',
    durationSec: 95,
    ingredients: [
      { materialId: 'hierba_menta', qty: 2 },
      { materialId: 'agua_manantial', qty: 1 },
    ],
    outputKind: 'food',
    outputId: 'berry_tea',
    outputQty: 2,
    xpReward: 28,
    description: 'Bebida tibia aromática que alivia la fatiga y relaja a tímidos.',
  },
  {
    id: 'rec_batido_bayas',
    machineId: 'cafe',
    name: 'Batido de Baya Estrella',
    durationSec: 150,
    ingredients: [
      { materialId: 'baya_estrella', qty: 2 },
      { materialId: 'leche_mu', qty: 1 },
      { materialId: 'cana_azucar', qty: 1 },
    ],
    outputKind: 'food',
    outputId: 'berry_smoothie',
    outputQty: 2,
    xpReward: 40,
    description: 'Batido cremoso y chispeante con gran subida de vínculo.',
  },
  {
    id: 'rec_nectar',
    machineId: 'cafe',
    name: 'Té de Miel y Fresa',
    durationSec: 140,
    ingredients: [
      { materialId: 'miel_dorada', qty: 1 },
      { materialId: 'fresa_campo', qty: 1 },
      { materialId: 'hierba_menta', qty: 1 },
    ],
    outputKind: 'food',
    outputId: 'honey_mug',
    outputQty: 2,
    xpReward: 38,
    description: 'Taza humeante muy pedida en el Tablón de Encargos.',
  },
  {
    id: 'rec_friendship_tea',
    machineId: 'cafe',
    name: 'Té de Amistad',
    durationSec: 155,
    ingredients: [
      { materialId: 'hierba_menta', qty: 2 },
      { materialId: 'miel_dorada', qty: 1 },
      { materialId: 'fresa_campo', qty: 1 },
    ],
    outputKind: 'food',
    outputId: 'friendship_tea',
    outputQty: 2,
    xpReward: 48,
    description: 'Sube +18 la amistad con todos los compañeros del recinto y suaviza enemistades.',
  },
  {
    id: 'rec_pocion_herbal',
    machineId: 'cafe',
    name: 'Poción Herbal Casera',
    durationSec: 120,
    ingredients: [
      { materialId: 'hoja_aromatica', qty: 2 },
      { materialId: 'agua_manantial', qty: 1 },
    ],
    outputKind: 'medicine',
    outputId: 'pocion' as MedicineId,
    outputQty: 2,
    xpReward: 38,
    description: '2× Pociones naturales listas para aliviar el cansancio o un resfriado.',
  },

  // Quesería y Fábrica de Mermeladas
  {
    id: 'rec_cheese',
    machineId: 'dairy',
    name: 'Queso Curado Mu-Mu',
    durationSec: 140,
    ingredients: [{ materialId: 'leche_mu', qty: 2 }],
    outputKind: 'food',
    outputId: 'cheese',
    outputQty: 2,
    xpReward: 32,
    description: 'Queso artesanal nutritivo de alto valor.',
  },
  {
    id: 'rec_mermelada',
    machineId: 'dairy',
    name: 'Mermelada de Baya Fresa',
    durationSec: 165,
    ingredients: [
      { materialId: 'fresa_campo', qty: 2 },
      { materialId: 'cana_azucar', qty: 2 },
    ],
    outputKind: 'food',
    outputId: 'berry_jam',
    outputQty: 2,
    xpReward: 42,
    description: 'Tarro artesanal irresistible en pasteles y pedidos del camión.',
  },
  {
    id: 'rec_mermelada_real',
    machineId: 'dairy',
    name: 'Mermelada Dorada Real',
    durationSec: 260,
    ingredients: [
      { materialId: 'baya_dorada', qty: 1 },
      { materialId: 'baya_estrella', qty: 1 },
      { materialId: 'miel_dorada', qty: 1 },
    ],
    outputKind: 'food',
    outputId: 'golden_jam',
    outputQty: 2,
    xpReward: 64,
    description: 'Delicia de lujo con enorme efecto en felicidad y vínculo.',
  },

  // Pastelería Dulce (usa Harina, Azúcar Refinado y Polvo de Baya del Molino!)
  {
    id: 'rec_cupcake',
    machineId: 'pastry',
    name: 'Cupcake Glaseado',
    durationSec: 185,
    ingredients: [
      { materialId: 'harina_trigo', qty: 1 },
      { materialId: 'azucar_refinado', qty: 2 },
      { materialId: 'huevo_fresco', qty: 1 },
    ],
    outputKind: 'food',
    outputId: 'cupcake',
    outputQty: 2,
    xpReward: 50,
    description: 'Bizcocho de harina fina y azúcar glaseado que dispara la felicidad.',
  },
  {
    id: 'rec_tart',
    machineId: 'pastry',
    name: 'Tarta Real de Fresa',
    durationSec: 280,
    ingredients: [
      { materialId: 'harina_trigo', qty: 1 },
      { materialId: 'polvo_baya', qty: 2 },
      { materialId: 'azucar_refinado', qty: 1 },
      { materialId: 'cacao_grano', qty: 1 },
    ],
    outputKind: 'food',
    outputId: 'strawberry_tart',
    outputQty: 2,
    xpReward: 74,
    description: 'Repostería fina con Polvo de Baya del Molino que enamora a cualquier Pokémon.',
  },
  {
    id: 'rec_icecream',
    machineId: 'pastry',
    name: 'Helado de Escarcha',
    durationSec: 220,
    ingredients: [
      { materialId: 'escarcha_pura', qty: 1 },
      { materialId: 'leche_mu', qty: 1 },
      { materialId: 'azucar_refinado', qty: 1 },
    ],
    outputKind: 'food',
    outputId: 'ice_cream',
    outputQty: 2,
    xpReward: 54,
    description: 'Postre helado perfecto para días cálidos y tipo Hielo.',
  },

  // Taller de Accesorios y Collares
  {
    id: 'rec_lazo_rojo',
    machineId: 'accessories',
    name: 'Lazo de Seda Rojo',
    durationSec: 160,
    ingredients: [
      { materialId: 'lana_suave', qty: 2 },
      { materialId: 'fresa_campo', qty: 1 },
    ],
    outputKind: 'accessory',
    outputId: 'lazo_rojo',
    outputQty: 1,
    xpReward: 48,
    description: 'Accesorio equipable (+alegría y vínculo para tu Pokémon).',
  },
  {
    id: 'rec_gorro_paja',
    machineId: 'accessories',
    name: 'Sombrero Campestre',
    durationSec: 180,
    ingredients: [
      { materialId: 'trigo', qty: 3 },
      { materialId: 'lana_suave', qty: 1 },
    ],
    outputKind: 'accessory',
    outputId: 'gorro_paja',
    outputQty: 1,
    xpReward: 52,
    description: 'Gorrito artesanal (+10% comodidad de hábitat).',
  },
  {
    id: 'rec_collar_estrella',
    machineId: 'accessories',
    name: 'Collar Estrella',
    durationSec: 240,
    ingredients: [
      { materialId: 'baya_estrella', qty: 2 },
      { materialId: 'mineral_fino', qty: 1 },
      { materialId: 'polvo_estelar', qty: 1 },
    ],
    outputKind: 'accessory',
    outputId: 'collar_estrella',
    outputQty: 1,
    xpReward: 68,
    description: 'Collar mágico que relaja y embellece a tu criatura favorita.',
  },
  {
    id: 'rec_corona_flores',
    machineId: 'accessories',
    name: 'Corona de Flores',
    durationSec: 210,
    ingredients: [
      { materialId: 'hierba_menta', qty: 2 },
      { materialId: 'fresa_campo', qty: 2 },
      { materialId: 'miel_dorada', qty: 1 },
    ],
    outputKind: 'accessory',
    outputId: 'corona_flores',
    outputQty: 1,
    xpReward: 62,
    description: 'Corona floral equipable (+14 felicidad y +12% confort).',
  },
  {
    id: 'rec_cama_nube',
    machineId: 'accessories',
    name: 'Cojín Nube de Lana',
    durationSec: 260,
    ingredients: [
      { materialId: 'lana_suave', qty: 3 },
      { materialId: 'polvo_estelar', qty: 1 },
    ],
    outputKind: 'accessory',
    outputId: 'cama_nube',
    outputQty: 1,
    xpReward: 74,
    description: 'Cama mullida equipable (+14% confort y descanso suave).',
  },

  // Botica Alquímica
  {
    id: 'rec_curatotal',
    machineId: 'apothecary',
    name: 'Cura Total Natural',
    durationSec: 220,
    ingredients: [
      { materialId: 'veneno_puro', qty: 1 },
      { materialId: 'hoja_aromatica', qty: 2 },
      { materialId: 'agua_manantial', qty: 1 },
    ],
    outputKind: 'medicine',
    outputId: 'curatotal' as MedicineId,
    outputQty: 2,
    xpReward: 54,
    description: 'Antídoto refinado que cura cualquier dolencia.',
  },
  {
    id: 'rec_vitamina',
    machineId: 'apothecary',
    name: 'Vitamina Calma Suprema',
    durationSec: 300,
    ingredients: [
      { materialId: 'miel_dorada', qty: 2 },
      { materialId: 'hierba_menta', qty: 2 },
      { materialId: 'polvo_estelar', qty: 1 },
    ],
    outputKind: 'medicine',
    outputId: 'vitamina' as MedicineId,
    outputQty: 2,
    xpReward: 68,
    description: 'Recupera vitalidad y elimina el estrés severo.',
  },
  {
    id: 'rec_tonico_evo',
    machineId: 'apothecary',
    name: 'Tónico de Evolución',
    durationSec: 600,
    ingredients: [
      { materialId: 'polvo_estelar', qty: 2 },
      { materialId: 'baya_dorada', qty: 2 },
      { materialId: 'veneno_puro', qty: 1 },
      { materialId: 'lana_suave', qty: 1 },
    ],
    outputKind: 'medicine',
    outputId: 'tonico_evo' as MedicineId,
    outputQty: 1,
    xpReward: 120,
    description: 'Elixir valioso: +12h de crecimiento evolutivo y +15 vínculo.',
  },
  {
    id: 'rec_battle_elixir',
    machineId: 'apothecary',
    name: 'Elixir de Combate',
    durationSec: 260,
    ingredients: [
      { materialId: 'gema_combate', qty: 1 },
      { materialId: 'aceite_baya', qty: 1 },
      { materialId: 'miel_dorada', qty: 2 },
    ],
    outputKind: 'food',
    outputId: 'battle_elixir',
    outputQty: 2,
    xpReward: 78,
    description: 'Restaura 60% de energía y concede +15% de victoria en el Campo de Batalla.',
  },

  // Taller de Poké Balls
  {
    id: 'rec_superball',
    machineId: 'ballsmith',
    name: 'Forjar Super Ball',
    durationSec: 260,
    ingredients: [
      { materialId: 'mineral_fino', qty: 2 },
      { materialId: 'agua_manantial', qty: 1 },
    ],
    outputKind: 'ball',
    outputId: 'superball' as BallId,
    outputQty: 2,
    xpReward: 56,
    description: '2× Super Ball forjadas a mano.',
  },
  {
    id: 'rec_ultraball',
    machineId: 'ballsmith',
    name: 'Forjar Ultra Ball',
    durationSec: 420,
    ingredients: [
      { materialId: 'mineral_fino', qty: 3 },
      { materialId: 'chispa_pura', qty: 2 },
      { materialId: 'baya_dorada', qty: 1 },
    ],
    outputKind: 'ball',
    outputId: 'ultraball' as BallId,
    outputQty: 2,
    xpReward: 85,
    description: '2× Ultra Ball de alta precisión.',
  },
  {
    id: 'rec_lujoball',
    machineId: 'ballsmith',
    name: 'Forjar Lujo Ball',
    durationSec: 460,
    ingredients: [
      { materialId: 'mineral_fino', qty: 2 },
      { materialId: 'polvo_estelar', qty: 2 },
      { materialId: 'lana_suave', qty: 2 },
    ],
    outputKind: 'ball',
    outputId: 'lujoball' as BallId,
    outputQty: 2,
    xpReward: 92,
    description: '2× Lujo Ball forradas con lana suave (+vínculo inicial).',
  },

  // === 1. JUGUETERÍA DE PELUCHES (plush_workshop) ===
  {
    id: 'rec_peluche_artesanal',
    machineId: 'plush_workshop',
    name: 'Peluche de Colección',
    durationSec: 120,
    ingredients: [
      { materialId: 'algodon_suave', qty: 2 },
      { materialId: 'hilo_dorado', qty: 1 },
    ],
    outputKind: 'material',
    outputId: 'peluche_artesanal',
    outputQty: 2,
    xpReward: 48,
    description: '2× Peluches cosidos a mano. ¡Muy rentables en el Cofre, Visitantes y Tablón!',
  },
  {
    id: 'rec_plush_pikachu',
    machineId: 'plush_workshop',
    name: 'Peluche Pikachu (Decoración)',
    durationSec: 150,
    ingredients: [
      { materialId: 'algodon_suave', qty: 2 },
      { materialId: 'hilo_dorado', qty: 1 },
      { materialId: 'boton_nacar', qty: 1 },
    ],
    outputKind: 'prop',
    outputId: 'plush_pikachu',
    outputQty: 1,
    xpReward: 62,
    description: '¡Fabrica un Peluche Pikachu real para colocar en cualquier recinto sin pagar en la Tienda!',
  },
  {
    id: 'rec_plush_eevee',
    machineId: 'plush_workshop',
    name: 'Peluche Eevee (Decoración)',
    durationSec: 150,
    ingredients: [
      { materialId: 'algodon_suave', qty: 2 },
      { materialId: 'lana_esponjosa', qty: 1 },
      { materialId: 'boton_nacar', qty: 1 },
    ],
    outputKind: 'prop',
    outputId: 'plush_eevee',
    outputQty: 1,
    xpReward: 64,
    description: 'Muñeco esponjoso de Eevee listo para colocar desde el menú Construir.',
  },
  {
    id: 'rec_plush_jigglypuff',
    machineId: 'plush_workshop',
    name: 'Peluche Jigglypuff (Decoración)',
    durationSec: 165,
    ingredients: [
      { materialId: 'algodon_suave', qty: 2 },
      { materialId: 'tinte_bayas', qty: 1 },
      { materialId: 'boton_nacar', qty: 1 },
    ],
    outputKind: 'prop',
    outputId: 'plush_jigglypuff',
    outputQty: 1,
    xpReward: 68,
    description: 'Peluche rosado colocable que alegra y calma recintos.',
  },
  {
    id: 'rec_plush_snorlax',
    machineId: 'plush_workshop',
    name: 'Peluche Snorlax Gigante (Decoración)',
    durationSec: 220,
    ingredients: [
      { materialId: 'algodon_suave', qty: 4 },
      { materialId: 'hilo_dorado', qty: 2 },
      { materialId: 'boton_nacar', qty: 2 },
    ],
    outputKind: 'prop',
    outputId: 'plush_snorlax',
    outputQty: 1,
    xpReward: 90,
    description: 'Cojín gigante de Snorlax (+18 confort) fabricado en tu Juguetería.',
  },

  // === 2. FORJA DE MINERALES (mineral_forge) ===
  {
    id: 'rec_lingote_cobre',
    machineId: 'mineral_forge',
    name: 'Lingote de Cobre',
    durationSec: 95,
    ingredients: [{ materialId: 'mineral_cobre', qty: 2 }],
    outputKind: 'material',
    outputId: 'lingote_cobre',
    outputQty: 2,
    xpReward: 38,
    description: 'Funde Mineral de Cobre en 2 lingotes brillantes.',
  },
  {
    id: 'rec_lampara_cuarzo',
    machineId: 'mineral_forge',
    name: 'Lámpara de Cuarzo',
    durationSec: 160,
    ingredients: [
      { materialId: 'lingote_cobre', qty: 1 },
      { materialId: 'cuarzo_brillante', qty: 2 },
    ],
    outputKind: 'material',
    outputId: 'lampara_cuarzo',
    outputQty: 2,
    xpReward: 64,
    description: '2× Lámparas luminosas de altísimo valor en ventas y pedidos.',
  },
  {
    id: 'rec_campana_bronce',
    machineId: 'mineral_forge',
    name: 'Campana de Bronce',
    durationSec: 145,
    ingredients: [
      { materialId: 'lingote_cobre', qty: 2 },
      { materialId: 'hilo_dorado', qty: 1 },
    ],
    outputKind: 'material',
    outputId: 'campana_bronce',
    outputQty: 2,
    xpReward: 58,
    description: '2× Campanas musicales forjadas a mano.',
  },
  {
    id: 'rec_medallon_estelar',
    machineId: 'mineral_forge',
    name: 'Medallón Estelar',
    durationSec: 230,
    ingredients: [
      { materialId: 'lingote_cobre', qty: 1 },
      { materialId: 'cuarzo_brillante', qty: 1 },
      { materialId: 'gema_astral', qty: 1 },
    ],
    outputKind: 'material',
    outputId: 'medallon_estelar',
    outputQty: 2,
    xpReward: 88,
    description: '2× Medallones de lujo con enorme precio de venta.',
  },
  {
    id: 'rec_forge_superball',
    machineId: 'mineral_forge',
    name: 'Forjar Super Balls de Cobre',
    durationSec: 170,
    ingredients: [
      { materialId: 'lingote_cobre', qty: 1 },
      { materialId: 'cuarzo_brillante', qty: 1 },
    ],
    outputKind: 'ball',
    outputId: 'superball' as BallId,
    outputQty: 2,
    xpReward: 56,
    description: '¡Fabrica 2× Super Ball baratas en vez de comprarlas caras en la Tienda!',
  },

  // === 3. TALLER DE VELAS Y AROMAS (candle_atelier) ===
  {
    id: 'rec_vela_lavanda',
    machineId: 'candle_atelier',
    name: 'Vela de Lavanda',
    durationSec: 110,
    ingredients: [
      { materialId: 'cera_abeja', qty: 2 },
      { materialId: 'lavanda_seca', qty: 1 },
    ],
    outputKind: 'material',
    outputId: 'vela_lavanda',
    outputQty: 2,
    xpReward: 46,
    description: '2× Velas aromáticas relajantes listas para vender o entregar.',
  },
  {
    id: 'rec_balsamo_cera',
    machineId: 'candle_atelier',
    name: 'Bálsamo de Cera',
    durationSec: 135,
    ingredients: [
      { materialId: 'cera_abeja', qty: 1 },
      { materialId: 'polen_dorado', qty: 2 },
    ],
    outputKind: 'material',
    outputId: 'balsamo_cera',
    outputQty: 2,
    xpReward: 54,
    description: '2× Bálsamos suaves que también sirven como capricho calmante.',
  },
  {
    id: 'rec_incienso_valle',
    machineId: 'candle_atelier',
    name: 'Incienso del Valle',
    durationSec: 185,
    ingredients: [
      { materialId: 'cera_abeja', qty: 1 },
      { materialId: 'polen_dorado', qty: 1 },
      { materialId: 'lavanda_seca', qty: 2 },
    ],
    outputKind: 'material',
    outputId: 'incienso_valle',
    outputQty: 2,
    xpReward: 70,
    description: '2× Varitas aromáticas premium muy buscadas en el Tablón.',
  },
  {
    id: 'rec_candle_vitamina',
    machineId: 'candle_atelier',
    name: 'Vitamina Aromática Casera',
    durationSec: 190,
    ingredients: [
      { materialId: 'polen_dorado', qty: 2 },
      { materialId: 'lavanda_seca', qty: 2 },
    ],
    outputKind: 'medicine',
    outputId: 'vitamina' as MedicineId,
    outputQty: 2,
    xpReward: 62,
    description: 'Fabrica 2× Vitaminas calmantes sin gastar monedas en la Tienda.',
  },

  // === 4. HORNO DE ALFARERÍA (pottery_kiln) ===
  {
    id: 'rec_maceta_terracota',
    machineId: 'pottery_kiln',
    name: 'Maceta Terracota',
    durationSec: 105,
    ingredients: [{ materialId: 'arcilla_rio', qty: 2 }],
    outputKind: 'material',
    outputId: 'maceta_terracota',
    outputQty: 2,
    xpReward: 42,
    description: '2× Macetas artesanales cocidas en el horno.',
  },
  {
    id: 'rec_tetera_porcelana',
    machineId: 'pottery_kiln',
    name: 'Tetera de Porcelana',
    durationSec: 165,
    ingredients: [
      { materialId: 'arcilla_rio', qty: 2 },
      { materialId: 'arena_cristalina', qty: 2 },
    ],
    outputKind: 'material',
    outputId: 'tetera_porcelana',
    outputQty: 2,
    xpReward: 66,
    description: '2× Teteras finas esmaltadas con cristal del río.',
  },
  {
    id: 'rec_jarron_valle',
    machineId: 'pottery_kiln',
    name: 'Jarrón del Valle',
    durationSec: 195,
    ingredients: [
      { materialId: 'arcilla_rio', qty: 2 },
      { materialId: 'arena_cristalina', qty: 1 },
      { materialId: 'pigmento_indigo', qty: 1 },
    ],
    outputKind: 'material',
    outputId: 'jarron_valle',
    outputQty: 2,
    xpReward: 78,
    description: '2× Jarrones índigo de colección con gran valor comercial.',
  },
  {
    id: 'rec_estatuilla_pokemon',
    machineId: 'pottery_kiln',
    name: 'Estatuilla Pokémon',
    durationSec: 240,
    ingredients: [
      { materialId: 'arcilla_rio', qty: 2 },
      { materialId: 'pigmento_indigo', qty: 2 },
      { materialId: 'hilo_dorado', qty: 1 },
    ],
    outputKind: 'material',
    outputId: 'estatuilla_pokemon',
    outputQty: 2,
    xpReward: 94,
    description: '2× Estatuillas esmaltadas a mano que pagan fortunas en encargos.',
  },

  // === 5. TELAR ARTESANAL (loom_atelier) ===
  {
    id: 'rec_bufanda_lana',
    machineId: 'loom_atelier',
    name: 'Bufanda de Lana',
    durationSec: 125,
    ingredients: [
      { materialId: 'lana_esponjosa', qty: 2 },
      { materialId: 'tinte_bayas', qty: 1 },
    ],
    outputKind: 'material',
    outputId: 'bufanda_lana',
    outputQty: 2,
    xpReward: 52,
    description: '2× Bufandas abrigadas tejidas con lana esponjosa.',
  },
  {
    id: 'rec_manta_nube',
    machineId: 'loom_atelier',
    name: 'Manta de Nube',
    durationSec: 180,
    ingredients: [
      { materialId: 'seda_silvestre', qty: 2 },
      { materialId: 'algodon_suave', qty: 2 },
    ],
    outputKind: 'material',
    outputId: 'manta_nube',
    outputQty: 2,
    xpReward: 74,
    description: '2× Mantas suavísimas de seda silvestre y algodón.',
  },
  {
    id: 'rec_tapiz_santuario',
    machineId: 'loom_atelier',
    name: 'Tapiz del Santuario',
    durationSec: 245,
    ingredients: [
      { materialId: 'seda_silvestre', qty: 2 },
      { materialId: 'hilo_dorado', qty: 2 },
      { materialId: 'pigmento_indigo', qty: 1 },
    ],
    outputKind: 'material',
    outputId: 'tapiz_santuario',
    outputQty: 2,
    xpReward: 96,
    description: '2× Tapices reales tejidos con oro y seda.',
  },

  // === 6. CHOCOLATERÍA Y HELADERÍA (choco_parlor) ===
  {
    id: 'rec_tableta_cacao',
    machineId: 'choco_parlor',
    name: 'Tableta de Cacao',
    durationSec: 130,
    ingredients: [
      { materialId: 'cacao_grano', qty: 2 },
      { materialId: 'vainilla_silvestre', qty: 1 },
    ],
    outputKind: 'material',
    outputId: 'tableta_cacao',
    outputQty: 2,
    xpReward: 56,
    description: '2× Tabletas gourmet de cacao y vainilla (se venden caro o sirven de capricho).',
  },
  {
    id: 'rec_bombones_fresa',
    machineId: 'choco_parlor',
    name: 'Bombones de Fresa',
    durationSec: 170,
    ingredients: [
      { materialId: 'cacao_grano', qty: 1 },
      { materialId: 'fresa_campo', qty: 2 },
      { materialId: 'vainilla_silvestre', qty: 1 },
    ],
    outputKind: 'material',
    outputId: 'bombones_fresa',
    outputQty: 2,
    xpReward: 72,
    description: '2× Cajas de bombones rellenos que adoran los Pokémon y los clientes.',
  },
  {
    id: 'rec_copa_suprema',
    machineId: 'choco_parlor',
    name: 'Copa Helada Suprema',
    durationSec: 215,
    ingredients: [
      { materialId: 'hielo_eterno', qty: 2 },
      { materialId: 'vainilla_silvestre', qty: 1 },
      { materialId: 'miel_dorada', qty: 1 },
    ],
    outputKind: 'material',
    outputId: 'copa_suprema',
    outputQty: 2,
    xpReward: 88,
    description: '2× Copas heladas de Hielo Eterno y miel con gran ganancia y felicidad.',
  },
];

export const RECIPE_MAP = new Map<string, CraftRecipeDef>(CRAFT_RECIPES.map((r) => [r.id, r]));

// 16 Farm Crop Plots: unlock progressively from Nv.6+ (early wheat/strawberries/sugar cane come from Pokémon Expeditions!)
export const CROP_PLOT_UNLOCK_LEVELS = [6, 6, 7, 7, 8, 9, 10, 11, 12, 14, 16, 18, 20, 24, 28, 32];
export const CROP_PLOT_UNLOCK_COSTS = [120, 165, 220, 280, 350, 430, 520, 620, 740, 880, 1040, 1220, 1420, 1650, 1920, 2250];

export function describeRequirementSource(req: OrderRequirement): string {
  if (req.kind === 'material') {
    switch (req.itemId) {
      case 'trigo':
        return 'Expediciones (Planta/Normal/Fuego) o Huerta (Nv.6).';
      case 'fresa_campo':
        return 'Expediciones (Planta/Bicho/Volador/Normal) o Huerta (Nv.8).';
      case 'cana_azucar':
        return 'Expediciones (Agua/Hielo/Normal) o Huerta (Nv.7).';
      case 'hierba_menta':
        return 'Expediciones (Planta/Agua/Hada) o Huerta (Nv.6).';
      case 'baya_estrella':
        return 'Expediciones 10m o Invernadero (Nv.8) / Huerta (Nv.10).';
      case 'cacao_grano':
        return 'Expediciones 10m o Invernadero (Nv.8) / Huerta (Nv.12).';
      case 'baya_dorada':
        return 'Expediciones 10m (raro), Invernadero (Nv.8) o Huerta (Nv.16).';
      case 'harina_trigo':
        return 'Se muele en el Molino (Nv.2) usando Trigo Dorado.';
      case 'azucar_refinado':
        return 'Se muele en el Molino (Nv.2) usando Caña de Azúcar.';
      case 'polvo_baya':
        return 'En el Molino (Nv.2) con Baya Fresa o Bayas Secas.';
      case 'sal_marina':
        return 'En el Molino (Nv.2) con Agua Pura y Mineral Puro.';
      case 'aceite_baya':
        return 'En el Molino (Nv.2) con Baya Fresa y Trigo.';
      case 'madera_pulida':
        return 'En el Aserradero (Nv.4) con Hoja Medicinal y Trigo.';
      case 'arcilla_roja':
        return 'En el Aserradero (Nv.4) con Agua Pura y Mineral Puro.';
      case 'chatarra_antigua':
        return 'Aserradero (Nv.4) o expediciones de Roca/Acero.';
      case 'gema_combate':
        return 'Campo de Batalla (Nv.2) o tallada en el Aserradero (Nv.4).';
      case 'bayas_secas':
        return 'En el Secadero de Frutas (Nv.9) con Fresa y Menta.';
      case 'te_seco':
        return 'En el Secadero de Frutas (Nv.9) con Menta y Hoja Medicinal.';
      case 'fibra_seda':
        return 'En el Secadero de Frutas (Nv.9) con Lana Suave y Miel.';
      case 'jalea_real':
        return 'En el Colmenar Artesanal (Nv.6) con Miel Dorada y Baya Estrella.';
      case 'piedra_brillante':
        return 'Propina al mimar, limpiar o jugar con tus Pokémon felices.';
      case 'algodon_suave':
      case 'vainilla_silvestre':
      case 'lavanda_seca':
        return 'Toca los Arbustos de Algodón y Lavanda del mapa, la Huerta o Expediciones.';
      case 'mineral_cobre':
      case 'cuarzo_brillante':
      case 'gema_astral':
        return 'Toca las Vetas de Cobre y Cuarzo repartidas por el mapa o Expediciones.';
      case 'cera_abeja':
      case 'polen_dorado':
        return 'Toca los Árboles con Panal Silvestre del mapa o Expediciones.';
      case 'arcilla_rio':
      case 'arena_cristalina':
      case 'pigmento_indigo':
        return 'Toca las Orillas de Arcilla y Cristal del mapa o Expediciones.';
      case 'seda_silvestre':
      case 'hilo_dorado':
      case 'boton_nacar':
        return 'Toca los Árboles de Seda y Capullos del mapa o Expediciones.';
      case 'hielo_eterno':
      case 'lana_esponjosa':
      case 'tinte_bayas':
        return 'Toca los Brotes de Hielo y Lana del mapa o Expediciones.';
      case 'peluche_artesanal':
        return 'Se cose en la Juguetería de Peluches (Nv.4).';
      case 'lingote_cobre':
      case 'lampara_cuarzo':
      case 'campana_bronce':
      case 'medallon_estelar':
        return 'Se forja en la Forja de Minerales (Nv.5).';
      case 'vela_lavanda':
      case 'balsamo_cera':
      case 'incienso_valle':
        return 'Se moldea en el Taller de Velas y Aromas (Nv.6).';
      case 'maceta_terracota':
      case 'tetera_porcelana':
      case 'jarron_valle':
      case 'estatuilla_pokemon':
        return 'Se hornea en el Horno de Alfarería (Nv.7).';
      case 'bufanda_lana':
      case 'manta_nube':
      case 'tapiz_santuario':
        return 'Se teje en el Telar Artesanal (Nv.8).';
      case 'tableta_cacao':
      case 'bombones_fresa':
      case 'copa_suprema':
        return 'Se prepara en la Chocolatería y Heladería (Nv.10).';
      default:
        return 'Se obtiene cuidando Pokémon, tocando nodos de recursos del mapa o en Expediciones.';
    }
  }
  if (req.kind === 'food') {
    const rec = CRAFT_RECIPES.find((r) => r.outputKind === 'food' && r.outputId === req.itemId);
    if (rec) {
      const mach = MACHINE_MAP.get(rec.machineId);
      return `Fabrícalo en ${mach?.name || 'Taller'} (Nv.${mach?.minLevel || 2}) o cómpralo en Tienda Valserena.`;
    }
    return 'Cómpralo en Tienda Valserena (Comida) o cultívalo en la huerta.';
  }
  if (req.kind === 'ball') {
    if (req.itemId === 'pokeball') return 'Tienda Valserena o Aserradero (Nv.4).';
    return `Tienda Valserena, Mercado (Nv.4) o Taller de Poké Balls (Nv.18).`;
  }
  if (req.kind === 'medicine') {
    if (req.itemId === 'tonico_evo') return 'Botica Alquímica (Nv.12) o Mercado (Nv.4).';
    return 'Tienda Valserena (Botica) o fabrícalo en Cafetería / Botica.';
  }
  return 'Fabrícalo en Taller de Accesorios o Taller de Juguetes (Nv.11).';
}
