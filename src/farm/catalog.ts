import type {
  BallDef,
  BallId,
  CaregiverRank,
  FarmSaveData,
  FenceDef,
  FenceId,
  FurnitureColorId,
  HouseFloorId,
  HouseStyleDef,
  HouseWallId,
  InteriorItemDef,
  MedicineDef,
  MedicineId,
  MissionDef,
  PropDef,
  TerrainDef,
  TerrainId,
} from './types';

export const TERRAINS: TerrainDef[] = [
  { id: 'grass', name: 'Césped', pricePerTile: 7, description: 'Hierba verde fresca y natural.', swatch: '#5fc444' },
  { id: 'flower_grass', name: 'Prado floral', pricePerTile: 12, description: 'Césped frondoso con flores silvestres.', swatch: '#3c9c43' },
  { id: 'farmland', name: 'Tierra de plantar', pricePerTile: 24, description: 'Tierra fértil labrada para dar aspecto de huerta y cultivos.', swatch: '#7c4a26' },
  { id: 'water', name: 'Agua', pricePerTile: 22, description: 'Estanque cristalino. Vital para Agua, ¡molesta a Fuego y Eléctrico!', swatch: '#3c86e0' },
  { id: 'sand', name: 'Arena playa', pricePerTile: 15, description: 'Arena costera dorada junto al agua.', swatch: '#d6c26e' },
  { id: 'desert_sand', name: 'Desierto', pricePerTile: 19, description: 'Dunas ocres ardientes para Tierra, Roca y Fuego.', swatch: '#e5a94c' },
  { id: 'autumn_grass', name: 'Prado otoñal', pricePerTile: 19, description: 'Suelo cubierto de hojas ámbar y cobrizas.', swatch: '#d97834' },
  { id: 'jungle_grass', name: 'Selva jungla', pricePerTile: 22, description: 'Suelo tropical exuberante para Planta y Bicho.', swatch: '#227a45' },
  { id: 'snow', name: 'Nieve', pricePerTile: 25, description: 'Manto nevado suave. Ideal para tipo Hielo, ¡daña a Fuego!', swatch: '#e4f0fb' },
  { id: 'ice', name: 'Hielo glaciar', pricePerTile: 30, description: 'Cristal helado azulado para hábitats árticos.', swatch: '#7dd3fc' },
  { id: 'volcanic', name: 'Tierra volcánica', pricePerTile: 32, description: 'Basalto cálido con brasas para Fuego y Dragón.', swatch: '#4a3536' },
  { id: 'mud', name: 'Barro húmedo', pricePerTile: 14, description: 'Tierra fangosa favorita de Tierra, Veneno y Agua.', swatch: '#875a3a' },
  { id: 'dirt_path', name: 'Camino tierra', pricePerTile: 11, description: 'Sendero rural para unir recintos y casas.', swatch: '#d4a464' },
  { id: 'stone_path', name: 'Empedrado', pricePerTile: 19, description: 'Camino de adoquines limpio y resistente.', swatch: '#8c97ab' },
  { id: 'brick_path', name: 'Camino ladrillo', pricePerTile: 24, description: 'Adoquín cálido de ladrillo para plazas y edificios.', swatch: '#b85c42' },
  { id: 'wood_deck', name: 'Tarima madera', pricePerTile: 25, description: 'Suelo cálido de tablones para zonas acogedoras.', swatch: '#ad713c' },
  { id: 'moss_stone', name: 'Piedra musgosa', pricePerTile: 21, description: 'Losas antiguas cubiertas de musgo esmeralda de bosque.', swatch: '#5f8a62' },
  { id: 'sakura_grass', name: 'Prado sakura', pricePerTile: 24, description: 'Hierba fresca salpicada de pétalos rosados de cerezo.', swatch: '#7cc96f' },
  { id: 'cobble_warm', name: 'Adoquín dorado', pricePerTile: 22, description: 'Piedrecitas cálidas color miel para patios acogedores.', swatch: '#c9a36a' },
  { id: 'white_marble', name: 'Mármol plaza', pricePerTile: 34, description: 'Baldosas elegantes de mármol blanco y dorado.', swatch: '#ede9df' },
  { id: 'clover_meadow', name: 'Campo de trébol', pricePerTile: 16, description: 'Manto espeso de tréboles de la suerte muy vibrante.', swatch: '#2da64f' },
  { id: 'golden_wheat_floor', name: 'Suelo de paja', pricePerTile: 15, description: 'Paja dorada mullida para graneros y corrales.', swatch: '#e2bd56' },
];

export const TERRAIN_MAP = new Map<TerrainId, TerrainDef>(TERRAINS.map((t) => [t.id, t]));

export const FENCES: FenceDef[] = [
  { id: 'wood_fence', name: 'Valla de madera', price: 16, description: 'Cercado clásico de granja. Se conecta automáticamente.', swatch: '#9a6434' },
  { id: 'white_fence', name: 'Valla blanca', price: 28, description: 'Valla pintada de jardín elegante.', swatch: '#e2e8f0' },
  { id: 'hedge_fence', name: 'Seto vivo', price: 32, description: 'Valla natural de hojas frondosas con bayas.', swatch: '#2e8b47' },
  { id: 'stone_wall', name: 'Muro de piedra', price: 44, description: 'Cercado sólido ideal para especies fuertes o roca.', swatch: '#64748b' },
  { id: 'wood_gate', name: 'Puerta de valla', price: 36, description: 'Puerta decorativa que mantiene el recinto cerrado.', swatch: '#b4743c' },
  { id: 'bamboo_fence', name: 'Valla de bambú', price: 26, description: 'Cercado zen de cañas verdes atadas a mano.', swatch: '#65a30d' },
  { id: 'iron_fence', name: 'Verja de hierro', price: 48, description: 'Elegante verja oscura forjada estilo mansión.', swatch: '#334155' },
  { id: 'sakura_hedge', name: 'Seto sakura', price: 42, description: 'Seto florido rosado con aroma dulce primaveral.', swatch: '#f472b6' },
  { id: 'pastel_pink_fence', name: 'Valla rosa pastel', price: 30, description: 'Madera pintada en rosa suave muy dulce.', swatch: '#f6a8c6' },
  { id: 'sky_blue_fence', name: 'Valla azul cielo', price: 30, description: 'Cercado luminoso azul celeste de primavera.', swatch: '#82c4f8' },
  { id: 'mint_fence', name: 'Valla verde menta', price: 30, description: 'Pintura menta fresca ideal para jardines.', swatch: '#6ee7b7' },
  { id: 'lavender_fence', name: 'Valla lavanda', price: 32, description: 'Cercado lila pastel relajante y mágico.', swatch: '#b99cf5' },
  { id: 'sunshine_fence', name: 'Valla amarilla sol', price: 30, description: 'Valla alegre amarillo mantequilla muy soleada.', swatch: '#fbd34d' },
  { id: 'coral_fence', name: 'Valla coral', price: 32, description: 'Madera cálida en tono coral veraniego.', swatch: '#fb8c78' },
  { id: 'red_barn_fence', name: 'Valla roja granero', price: 28, description: 'Clásica pintura roja rural de granja.', swatch: '#dc2626' },
  { id: 'teal_fence', name: 'Valla turquesa', price: 34, description: 'Acabado turquesa vibrante para zonas costeras.', swatch: '#2dd4bf' },
  { id: 'walnut_fence', name: 'Valla nogal oscuro', price: 26, description: 'Madera noble barnizada en nogal profundo.', swatch: '#6b3a1d' },
  { id: 'gold_royal_fence', name: 'Verja dorada real', price: 64, description: 'Cercado elegante con acabado dorado brillante.', swatch: '#eab308' },
];

export const FENCE_MAP = new Map<FenceId, FenceDef>(FENCES.map((f) => [f.id, f]));

export const FURNITURE_COLORS: Array<{ id: FurnitureColorId; name: string; hex: string }> = [
  { id: 'default', name: 'Original', hex: '#94a3b8' },
  { id: 'cream', name: 'Crema', hex: '#f8f0dc' },
  { id: 'rose', name: 'Rosa Pastel', hex: '#f498bc' },
  { id: 'sky', name: 'Azul Cielo', hex: '#82c6f8' },
  { id: 'mint', name: 'Menta', hex: '#74e4b6' },
  { id: 'lavender', name: 'Lavanda', hex: '#bc9cf4' },
  { id: 'butter', name: 'Amarillo', hex: '#fce076' },
  { id: 'coral', name: 'Coral', hex: '#f88c7a' },
  { id: 'walnut', name: 'Nogal', hex: '#986444' },
  { id: 'charcoal', name: 'Carbón', hex: '#5c667c' },
  { id: 'emerald', name: 'Esmeralda', hex: '#40b270' },
  { id: 'gold', name: 'Dorado', hex: '#f5c43e' },
];

export const PROPS: PropDef[] = [
  // --- 28 EDIFICIOS E INSTALACIONES COLOCABLES PROGRESIVAMENTE ---
  { id: 'mill_building', name: 'Molino de Grano', category: 'facility', price: 210, widthTiles: 2, heightTiles: 2, comfort: 16, requiredLevel: 2, uniqueFacility: true, biomeAffinity: 'pradera', description: 'Muele trigo, caña y bayas en Harina de Trigo, Azúcar Refinado y Polvo de Baya.' },
  { id: 'order_board', name: 'Tablón de Encargos', category: 'facility', price: 150, widthTiles: 2, heightTiles: 1, comfort: 8, requiredLevel: 2, uniqueFacility: true, biomeAffinity: 'hogar', description: 'Pedidos de lotes concretos con grandes premios de EXP y monedas.' },
  { id: 'bakery_building', name: 'Panadería Artesanal', category: 'facility', price: 280, widthTiles: 2, heightTiles: 2, comfort: 18, requiredLevel: 3, uniqueFacility: true, biomeAffinity: 'hogar', description: 'Usa Harina de Trigo del Molino para hornear pan artesano, pizzas y hamburguesas.' },
  { id: 'lumber_mill', name: 'Aserradero y Cantera', category: 'facility', price: 350, widthTiles: 2, heightTiles: 2, comfort: 14, requiredLevel: 4, uniqueFacility: true, biomeAffinity: 'bosque', description: 'Produce Madera Pulida y lotes de Chatarra Curiosa para talleres y gachapon.' },
  { id: 'market_stall', name: 'Mercado Intercambio', category: 'facility', price: 320, widthTiles: 2, heightTiles: 2, comfort: 16, requiredLevel: 4, uniqueFacility: true, biomeAffinity: 'hogar', description: 'Vende sobrantes o canjea cosechas por Ultra Balls y objetos raros.' },
  { id: 'mystery_vending', name: 'Expendedora Misteriosa', category: 'facility', price: 420, widthTiles: 2, heightTiles: 2, comfort: 20, requiredLevel: 5, uniqueFacility: true, biomeAffinity: 'hogar', description: '¡Gachapon sorpresa! Mete monedas, bayas o chatarra y saca tesoros u objetos graciosos.' },
  { id: 'cafe_building', name: 'Cafetería de Bayas', category: 'facility', price: 460, widthTiles: 2, heightTiles: 2, comfort: 20, requiredLevel: 5, uniqueFacility: true, biomeAffinity: 'hogar', description: 'Prepara infusiones de menta, tés calientes y batidos de bayas.' },
  { id: 'delivery_truck', name: 'Camión Envío Grande', category: 'facility', price: 560, widthTiles: 2, heightTiles: 2, comfort: 14, requiredLevel: 5, uniqueFacility: true, biomeAffinity: 'hogar', description: 'El Envío Grande: llega con 3–4 cajas contrarreloj y suelta un Cofre Gordo de monedas.' },
  { id: 'apiary_hive', name: 'Colmenar Artesanal', category: 'facility', price: 560, widthTiles: 2, heightTiles: 2, comfort: 20, requiredLevel: 6, uniqueFacility: true, biomeAffinity: 'pradera', description: 'Produce Miel Dorada y Jalea Real a partir de hierbas y bayas.' },
  { id: 'hot_spring', name: 'Estanque Termal', category: 'facility', price: 500, widthTiles: 2, heightTiles: 2, comfort: 24, requiredLevel: 6, uniqueFacility: true, biomeAffinity: 'agua', description: 'Baño relajante en grupo: baja estrés, limpia higiene y recarga energía.' },
  { id: 'social_nursery', name: 'Guardería Social', category: 'facility', price: 650, widthTiles: 2, heightTiles: 2, comfort: 24, requiredLevel: 7, uniqueFacility: true, biomeAffinity: 'hogar', description: 'Envía de 2 a 4 Pokémon para que se conozcan, hagan amistad y mejoren su convivencia.' },
  { id: 'dairy_jam_building', name: 'Quesería y Mermeladas', category: 'facility', price: 680, widthTiles: 2, heightTiles: 2, comfort: 20, requiredLevel: 7, uniqueFacility: true, biomeAffinity: 'pradera', description: 'Transforma leche, miel y azúcar en quesos y mermeladas de alto valor.' },
  { id: 'greenhouse_building', name: 'Invernadero Cristal', category: 'facility', price: 1080, widthTiles: 2, heightTiles: 2, comfort: 26, requiredLevel: 8, uniqueFacility: true, biomeAffinity: 'jungla', description: 'Cultiva Bayas Estrella, Cacao y Bayas Doradas bajo techo durante todo el día.' },
  { id: 'fruit_dryer', name: 'Secadero de Frutas', category: 'facility', price: 1180, widthTiles: 2, heightTiles: 2, comfort: 20, requiredLevel: 9, uniqueFacility: true, biomeAffinity: 'otono', description: 'Seca fresas y hierbas en Bayas Secas y Té Seco para multiplicar el Polvo de Baya.' },
  { id: 'pastry_building', name: 'Pastelería Dulce', category: 'facility', price: 1280, widthTiles: 2, heightTiles: 2, comfort: 24, requiredLevel: 9, uniqueFacility: true, biomeAffinity: 'hogar', description: 'Cupcakes, tartas reales con Polvo de Baya y helados gourmet de altísimo vínculo.' },
  { id: 'pokemon_hotel', name: 'Hotel Pokémon (Crías)', category: 'facility', price: 1480, widthTiles: 3, heightTiles: 2, comfort: 30, requiredLevel: 10, uniqueFacility: true, biomeAffinity: 'hogar', description: 'Aloja a 2 Pokémon de la misma especie para que procreen y obtengas una cría suya.' },
  { id: 'play_park', name: 'Zona de Juegos', category: 'facility', price: 1320, widthTiles: 2, heightTiles: 2, comfort: 24, requiredLevel: 10, uniqueFacility: true, biomeAffinity: 'pradera', description: 'Columpios y parque para subir felicidad y vínculo en grupo.' },
  { id: 'toy_workshop', name: 'Taller de Juguetes', category: 'facility', price: 1480, widthTiles: 2, heightTiles: 2, comfort: 24, requiredLevel: 11, uniqueFacility: true, biomeAffinity: 'hogar', description: 'Crea Juguetes Arcoíris y Tarros de Caramelos con Madera Pulida y Polvo de Baya.' },
  { id: 'accessory_workshop', name: 'Taller Accesorios', category: 'facility', price: 1520, widthTiles: 2, heightTiles: 2, comfort: 24, requiredLevel: 11, uniqueFacility: true, biomeAffinity: 'hogar', description: 'Fabrica lazos, gorritos, collares y camas para equipar a tus Pokémon.' },
  { id: 'apothecary_building', name: 'Botica Alquímica', category: 'facility', price: 1780, widthTiles: 2, heightTiles: 2, comfort: 22, requiredLevel: 12, uniqueFacility: true, biomeAffinity: 'otono', description: 'Destila Cura Total, Vitaminas y Tónicos de Evolución.' },
  { id: 'infirmary_spa', name: 'Enfermería y Spa', category: 'facility', price: 1680, widthTiles: 2, heightTiles: 2, comfort: 26, requiredLevel: 12, uniqueFacility: true, biomeAffinity: 'hogar', description: 'Camitas e infusiones para curar y calmar criaturas cansadas o tímidas.' },
  { id: 'refuge_hut', name: 'Caseta de Acogida', category: 'facility', price: 1880, widthTiles: 2, heightTiles: 2, comfort: 22, requiredLevel: 14, uniqueFacility: true, biomeAffinity: 'bosque', description: 'Llegan Pokémon perdidos o curiosos que se unen si les das lo que piden.' },
  { id: 'bait_stall', name: 'Puesto de Cebos', category: 'facility', price: 1980, widthTiles: 2, heightTiles: 2, comfort: 20, requiredLevel: 14, uniqueFacility: true, biomeAffinity: 'pradera', description: 'Prepara aromas dulces, florales y místicos para atraer especies.' },
  { id: 'clothing_boutique', name: 'Boutique Pokémon', category: 'facility', price: 2150, widthTiles: 2, heightTiles: 2, comfort: 30, requiredLevel: 15, uniqueFacility: true, biomeAffinity: 'hogar', description: 'Tienda de moda Pokémon con sombreros, prendas y accesorios en pixel art.' },
  { id: 'ballsmith_building', name: 'Taller Poké Balls', category: 'facility', price: 2450, widthTiles: 2, heightTiles: 2, comfort: 24, requiredLevel: 18, uniqueFacility: true, biomeAffinity: 'volcan', description: 'Forja Super Balls, Ultra Balls y Lujo Balls con minerales.' },
  { id: 'photo_cabin', name: 'Cabaña Fotógrafo', category: 'facility', price: 2250, widthTiles: 2, heightTiles: 2, comfort: 22, requiredLevel: 18, uniqueFacility: true, biomeAffinity: 'hogar', description: 'Toma fotos especiales para guardarlas en tu Álbum del Santuario.' },
  { id: 'watch_tower', name: 'Torre Observación', category: 'facility', price: 2780, widthTiles: 2, heightTiles: 2, comfort: 20, requiredLevel: 20, uniqueFacility: true, biomeAffinity: 'bosque', description: 'Mirador con prismáticos: avisa de clima, especies raras y Legendarios.' },
  { id: 'pokeball_gachapon', name: 'Gachapón Poké Ball', category: 'facility', price: 120, widthTiles: 2, heightTiles: 2, comfort: 22, requiredLevel: 1, uniqueFacility: true, biomeAffinity: 'hogar', description: '¡1 tirada gratis cada día real! Suelta una Poké Ball cápsula con un Pokémon sorpresa.' },
  { id: 'welcome_dish', name: 'Plato de Bienvenida', category: 'facility', price: 180, widthTiles: 2, heightTiles: 1, comfort: 18, requiredLevel: 3, uniqueFacility: true, biomeAffinity: 'pradera', description: 'Deja pasteles, tés o bayas fuera y descubre Combinaciones Secretas para atraer Pokémon raros.' },
  { id: 'rescue_raffle', name: 'Rifa de Rescate', category: 'facility', price: 290, widthTiles: 2, heightTiles: 2, comfort: 20, requiredLevel: 4, uniqueFacility: true, biomeAffinity: 'hogar', description: 'Adopta Huevos Misteriosos con cáscaras pintadas cuya especie es sorpresa hasta eclosionar.' },
  { id: 'music_stage', name: 'Escenario Musical', category: 'facility', price: 540, widthTiles: 2, heightTiles: 2, comfort: 26, requiredLevel: 6, uniqueFacility: true, biomeAffinity: 'pradera', description: 'Toca melodías que alegran a la granja, calman líderes de manada y atraen visitantes.' },
  { id: 'plush_workshop', name: 'Juguetería Peluches', category: 'facility', price: 360, widthTiles: 2, heightTiles: 2, comfort: 26, requiredLevel: 4, uniqueFacility: true, biomeAffinity: 'hogar', description: 'Cose peluches de Pikachu, Eevee, Snorlax y de colección con Algodón, Hilo Dorado y Nácar.' },
  { id: 'mineral_forge', name: 'Forja de Minerales', category: 'facility', price: 480, widthTiles: 2, heightTiles: 2, comfort: 22, requiredLevel: 5, uniqueFacility: true, biomeAffinity: 'volcan', description: 'Funde Cobre, Cuarzo y Gemas Astrales en lámparas, campanas, medallones y Super Balls.' },
  { id: 'candle_atelier', name: 'Taller de Velas', category: 'facility', price: 540, widthTiles: 2, heightTiles: 2, comfort: 26, requiredLevel: 6, uniqueFacility: true, biomeAffinity: 'otono', description: 'Moldea Cera de Abeja, Polen y Lavanda en velas perfumadas, bálsamos e incienso.' },
  { id: 'pottery_kiln', name: 'Horno de Alfarería', category: 'facility', price: 690, widthTiles: 2, heightTiles: 2, comfort: 24, requiredLevel: 7, uniqueFacility: true, biomeAffinity: 'desierto', description: 'Hornea Arcilla del Río, Arena Cristalina y Pigmento Índigo en cerámica fina y estatuillas.' },
  { id: 'loom_atelier', name: 'Telar Artesanal', category: 'facility', price: 840, widthTiles: 2, heightTiles: 2, comfort: 28, requiredLevel: 8, uniqueFacility: true, biomeAffinity: 'hogar', description: 'Teje Lana Esponjosa, Seda Silvestre y Tinte de Bayas en bufandas, mantas y tapices reales.' },
  { id: 'choco_parlor', name: 'Chocolatería Helados', category: 'facility', price: 1120, widthTiles: 2, heightTiles: 2, comfort: 30, requiredLevel: 10, uniqueFacility: true, biomeAffinity: 'nieve', description: 'Elabora tabletas de cacao, bombones de fresa y copas con Vainilla y Hielo Eterno.' },
  { id: 'ancestral_tree', name: 'Árbol Ancestral', category: 'facility', price: 3250, widthTiles: 3, heightTiles: 3, comfort: 48, requiredLevel: 20, uniqueFacility: true, biomeAffinity: 'bosque', description: 'Monumento sagrado mejorable en 5 fases con ventajas para toda la granja.' },

  // Gran colección de árboles y vegetación
  { id: 'tree_oak', name: 'Roble verde', category: 'vegetation', price: 58, widthTiles: 1, heightTiles: 1, comfort: 8, biomeAffinity: 'bosque', description: 'Árbol frondoso de copa esmeralda con bayas.' },
  { id: 'tree_apple', name: 'Manzano frutal', category: 'vegetation', price: 75, widthTiles: 1, heightTiles: 1, comfort: 10, biomeAffinity: 'pradera', description: 'Árbol repleto de manzanas rojas maduras.' },
  { id: 'tree_birch', name: 'Abedul dorado', category: 'vegetation', price: 82, widthTiles: 1, heightTiles: 1, comfort: 10, requiredLevel: 3, biomeAffinity: 'otono', description: 'Tronco blanco esbelto con copa amarillo oro.' },
  { id: 'tree_sakura', name: 'Cerezo rosa', category: 'vegetation', price: 105, widthTiles: 1, heightTiles: 1, comfort: 12, requiredLevel: 4, biomeAffinity: 'pradera', description: 'Árbol en flor con pétalos rosados.' },
  { id: 'tree_autumn', name: 'Arce otoñal', category: 'vegetation', price: 92, widthTiles: 1, heightTiles: 1, comfort: 11, requiredLevel: 4, biomeAffinity: 'otono', description: 'Follaje cálido naranja y ámbar de otoño.' },
  { id: 'tree_willow', name: 'Sauce llorón', category: 'vegetation', price: 102, widthTiles: 1, heightTiles: 1, comfort: 12, requiredLevel: 3, biomeAffinity: 'agua', description: 'Ramas colgantes suaves perfectas junto al agua.' },
  { id: 'tree_jungle', name: 'Árbol de jungla', category: 'vegetation', price: 102, widthTiles: 1, heightTiles: 1, comfort: 12, requiredLevel: 6, biomeAffinity: 'jungla', description: 'Árbol tropical alto con lianas esmeralda.' },
  { id: 'tree_bamboo', name: 'Bambú verde', category: 'vegetation', price: 72, widthTiles: 1, heightTiles: 1, comfort: 10, requiredLevel: 5, biomeAffinity: 'jungla', description: 'Tallos altos de bambú fresco para tipo Planta.' },
  { id: 'tree_cypress', name: 'Ciprés elegante', category: 'vegetation', price: 78, widthTiles: 1, heightTiles: 1, comfort: 9, requiredLevel: 3, biomeAffinity: 'bosque', description: 'Árbol alto y estrecho de jardín mediterráneo.' },
  { id: 'tree_pine', name: 'Pino nevado', category: 'vegetation', price: 88, widthTiles: 1, heightTiles: 1, comfort: 11, requiredLevel: 8, biomeAffinity: 'nieve', description: 'Conífera cubierta de nieve fresca.' },
  { id: 'tree_palm', name: 'Palmera tropical', category: 'vegetation', price: 95, widthTiles: 1, heightTiles: 1, comfort: 10, requiredLevel: 5, biomeAffinity: 'agua', description: 'Palmera alta perfecta junto a arena o agua.' },
  { id: 'tree_lemon', name: 'Limonero soleado', category: 'vegetation', price: 84, widthTiles: 1, heightTiles: 1, comfort: 10, requiredLevel: 2, biomeAffinity: 'pradera', description: 'Árbol mediterráneo cargado de limones amarillos.' },
  { id: 'tree_orange', name: 'Naranjo dulce', category: 'vegetation', price: 86, widthTiles: 1, heightTiles: 1, comfort: 10, requiredLevel: 2, biomeAffinity: 'pradera', description: 'Copa frondosa llena de naranjas aromáticas.' },
  { id: 'tree_wisteria', name: 'Glicinia violeta', category: 'vegetation', price: 135, widthTiles: 1, heightTiles: 1, comfort: 14, requiredLevel: 5, biomeAffinity: 'otono', description: 'Árbol encantado con racimos colgantes de flores lilas.' },
  { id: 'tree_cherry_blossom_big', name: 'Gran Cerezo Místico', category: 'vegetation', price: 185, widthTiles: 2, heightTiles: 2, comfort: 18, requiredLevel: 7, biomeAffinity: 'pradera', description: 'Majestuoso cerezo centenario que llena el aire de pétalos.' },
  { id: 'tree_crystal', name: 'Árbol de Cristal', category: 'vegetation', price: 195, widthTiles: 1, heightTiles: 1, comfort: 16, requiredLevel: 9, biomeAffinity: 'nieve', description: 'Árbol translúcido helado con reflejos turquesa.' },
  { id: 'cactus', name: 'Cactus del desierto', category: 'vegetation', price: 54, widthTiles: 1, heightTiles: 1, comfort: 8, requiredLevel: 4, biomeAffinity: 'desierto', description: 'Cactus espinoso con flor amarilla de dunas.' },
  { id: 'bush', name: 'Arbusto verde', category: 'vegetation', price: 28, widthTiles: 1, heightTiles: 1, comfort: 4, biomeAffinity: 'pradera', description: 'Matita redonda de hojas suaves.' },
  { id: 'flower_bush', name: 'Arbusto de flores', category: 'vegetation', price: 38, widthTiles: 1, heightTiles: 1, comfort: 6, biomeAffinity: 'pradera', description: 'Arbusto lleno de flores de colores.' },
  { id: 'berry_bush', name: 'Arbusto de bayas', category: 'vegetation', price: 48, widthTiles: 1, heightTiles: 1, comfort: 8, biomeAffinity: 'bosque', description: 'Cargado de bayas azules y rojas silvestres.' },
  { id: 'rose_bush', name: 'Rosal rojo', category: 'vegetation', price: 56, widthTiles: 1, heightTiles: 1, comfort: 8, requiredLevel: 3, biomeAffinity: 'pradera', description: 'Rosas escarlata muy perfumadas.' },
  { id: 'lavender_bush', name: 'Lavanda aromática', category: 'vegetation', price: 58, widthTiles: 1, heightTiles: 1, comfort: 9, requiredLevel: 4, biomeAffinity: 'hogar', description: 'Arbusto morado que relaja a los Pokémon.' },
  { id: 'tulip_patch', name: 'Jardín de tulipanes', category: 'vegetation', price: 48, widthTiles: 1, heightTiles: 1, comfort: 8, biomeAffinity: 'pradera', description: 'Tulipanes rojos, amarillos y lilas recién abiertos.' },
  { id: 'hydrangea_bush', name: 'Hortensias azules', category: 'vegetation', price: 62, widthTiles: 1, heightTiles: 1, comfort: 9, requiredLevel: 3, biomeAffinity: 'agua', description: 'Flores celestes exuberantes que aman la lluvia.' },
  { id: 'fern_bush', name: 'Helecho selvático', category: 'vegetation', price: 42, widthTiles: 1, heightTiles: 1, comfort: 6, requiredLevel: 5, biomeAffinity: 'jungla', description: 'Frondas verdes húmedas para hábitats de jungla.' },
  { id: 'sunflower_patch', name: 'Girasoles altos', category: 'vegetation', price: 52, widthTiles: 1, heightTiles: 1, comfort: 8, biomeAffinity: 'pradera', description: 'Girasoles soleados que alegran la granja.' },
  { id: 'autumn_bush', name: 'Arbusto otoñal', category: 'vegetation', price: 44, widthTiles: 1, heightTiles: 1, comfort: 6, requiredLevel: 4, biomeAffinity: 'otono', description: 'Matorral rojizo y dorado de otoño.' },
  { id: 'mushrooms', name: 'Setas del bosque', category: 'vegetation', price: 32, widthTiles: 1, heightTiles: 1, comfort: 5, biomeAffinity: 'otono', description: 'Grupo de setas rojas moteadas.' },
  { id: 'glow_mushrooms', name: 'Setas luminiscentes', category: 'vegetation', price: 78, widthTiles: 1, heightTiles: 1, comfort: 11, requiredLevel: 5, biomeAffinity: 'otono', description: 'Hongos brillantes cian y violeta para jardines nocturnos.' },
  { id: 'rock_small', name: 'Piedra musgosa', category: 'vegetation', price: 26, widthTiles: 1, heightTiles: 1, comfort: 4, biomeAffinity: 'desierto', description: 'Roca decorativa con toque natural.' },
  { id: 'rock_big', name: 'Peñasco grande', category: 'vegetation', price: 56, widthTiles: 1, heightTiles: 1, comfort: 8, requiredLevel: 3, biomeAffinity: 'desierto', description: 'Roca robusta para criaturas de Roca o Tierra.' },
  { id: 'moss_boulder', name: 'Roca de musgo', category: 'vegetation', price: 68, widthTiles: 1, heightTiles: 1, comfort: 9, requiredLevel: 2, biomeAffinity: 'bosque', description: 'Peñasco antiguo recubierto de musgo verde suave.' },
  { id: 'zen_rocks', name: 'Rocas zen', category: 'vegetation', price: 72, widthTiles: 1, heightTiles: 1, comfort: 10, requiredLevel: 4, biomeAffinity: 'hogar', description: 'Piedras equilibradas en torre que transmiten calma.' },
  { id: 'crystal_cluster', name: 'Cristales amatista', category: 'vegetation', price: 115, widthTiles: 1, heightTiles: 1, comfort: 13, requiredLevel: 6, biomeAffinity: 'otono', description: 'Geoda morada reluciente adorada por Psíquico y Hada.' },
  { id: 'snow_rock', name: 'Cristal de hielo', category: 'vegetation', price: 88, widthTiles: 1, heightTiles: 1, comfort: 11, requiredLevel: 8, biomeAffinity: 'nieve', description: 'Formación cristalina gélida para tipo Hielo.' },
  { id: 'volcanic_vent', name: 'Roca magmática', category: 'vegetation', price: 105, widthTiles: 1, heightTiles: 1, comfort: 12, requiredLevel: 10, biomeAffinity: 'volcan', description: 'Piedra volcánica tibia amada por tipo Fuego.' },
  { id: 'lilypad', name: 'Nenúfar floral', category: 'vegetation', price: 44, widthTiles: 1, heightTiles: 1, comfort: 7, biomeAffinity: 'agua', description: 'Hoja flotante con flor rosa para el agua.' },
  { id: 'reed_patch', name: 'Juncos de orilla', category: 'vegetation', price: 36, widthTiles: 1, heightTiles: 1, comfort: 6, biomeAffinity: 'agua', description: 'Tallos verdes con espigas marrones para bordes de lagos.' },

  // Muebles y utilería exterior de granja
  { id: 'barrel', name: 'Barril de madera', category: 'furniture', price: 42, widthTiles: 1, heightTiles: 1, comfort: 4, biomeAffinity: 'hogar', description: 'Barril clásico de granja con aros de hierro.' },
  { id: 'crate', name: 'Caja de madera', category: 'furniture', price: 36, widthTiles: 1, heightTiles: 1, comfort: 4, biomeAffinity: 'hogar', description: 'Caja de suministros y bayas.' },
  { id: 'wheat_bale', name: 'Fardo de heno', category: 'furniture', price: 46, widthTiles: 1, heightTiles: 1, comfort: 6, biomeAffinity: 'pradera', description: 'Heno dorado atado ideal para corrales.' },
  { id: 'scarecrow', name: 'Espantapájaros', category: 'furniture', price: 74, widthTiles: 1, heightTiles: 1, comfort: 8, requiredLevel: 3, biomeAffinity: 'pradera', description: 'Guardián simpático para tu zona de cultivos.' },
  { id: 'water_trough', name: 'Abrevadero', category: 'furniture', price: 86, widthTiles: 1, heightTiles: 1, comfort: 10, biomeAffinity: 'agua', description: 'Bebedero de madera con agua fresca.' },
  { id: 'well_stone', name: 'Pozo de piedra', category: 'furniture', price: 185, widthTiles: 1, heightTiles: 1, comfort: 14, requiredLevel: 4, biomeAffinity: 'hogar', description: 'Pozo rústico con tejadillo y cubo.' },
  { id: 'wagon_wood', name: 'Carreta rústica', category: 'furniture', price: 165, widthTiles: 2, heightTiles: 1, comfort: 12, requiredLevel: 4, biomeAffinity: 'hogar', description: 'Carreta cargada de cosechas recién recogidas.' },
  { id: 'swing_wood', name: 'Columpio jardín', category: 'furniture', price: 145, widthTiles: 1, heightTiles: 1, comfort: 14, requiredLevel: 5, biomeAffinity: 'pradera', description: 'Columpio adorable que divierte a tus Pokémon.' },
  { id: 'gazebo', name: 'Cenador madera', category: 'furniture', price: 315, widthTiles: 2, heightTiles: 2, comfort: 22, requiredLevel: 7, biomeAffinity: 'hogar', description: 'Pérgola techada ideal para recintos de lujo.' },
  { id: 'bench', name: 'Banco de madera', category: 'furniture', price: 64, widthTiles: 1, heightTiles: 1, comfort: 8, biomeAffinity: 'pradera', description: 'Banco acogedor para observar a tus criaturas.' },
  { id: 'picnic_table', name: 'Mesa de picnic', category: 'furniture', price: 115, widthTiles: 2, heightTiles: 1, comfort: 12, requiredLevel: 3, biomeAffinity: 'hogar', description: 'Mesa con bancos para compartir comida.' },
  { id: 'lamp_post', name: 'Farol cálido', category: 'furniture', price: 80, widthTiles: 1, heightTiles: 1, comfort: 9, biomeAffinity: 'hogar', description: 'Ilumina suavemente los recintos por la noche.' },
  { id: 'campfire', name: 'Hoguera cálida', category: 'furniture', price: 102, widthTiles: 1, heightTiles: 1, comfort: 13, requiredLevel: 2, biomeAffinity: 'volcan', description: 'Calienta a Fuego y Dragón (¡evítala junto a Hielo!).' },
  { id: 'fountain', name: 'Fuente de piedra', category: 'furniture', price: 245, widthTiles: 2, heightTiles: 2, comfort: 18, requiredLevel: 6, biomeAffinity: 'agua', description: 'Fuente ornamental refrescante para tipo Agua.' },
  { id: 'pet_bed', name: 'Cama acogedora', category: 'furniture', price: 92, widthTiles: 1, heightTiles: 1, comfort: 12, biomeAffinity: 'hogar', description: 'Cojín mullido que reduce el estrés al descansar.' },
  { id: 'feeder_bowl', name: 'Comedero lleno', category: 'furniture', price: 76, widthTiles: 1, heightTiles: 1, comfort: 10, biomeAffinity: 'hogar', description: 'Cuenco de madera repleto de bayas.' },
  { id: 'flower_pot', name: 'Maceta floral', category: 'furniture', price: 36, widthTiles: 1, heightTiles: 1, comfort: 5, biomeAffinity: 'pradera', description: 'Macetero de barro con flores vibrantes.' },
  { id: 'signpost', name: 'Cartel de madera', category: 'furniture', price: 28, widthTiles: 1, heightTiles: 1, comfort: 3, biomeAffinity: 'hogar', description: 'Indicador rústico para señalizar tus recintos.' },
  { id: 'lantern_sakura', name: 'Farol Sakura', category: 'furniture', price: 98, widthTiles: 1, heightTiles: 1, comfort: 11, requiredLevel: 4, biomeAffinity: 'pradera', description: 'Farolillo de madera con luz rosa cálida para paseos.' },
  { id: 'lantern_stone', name: 'Linterna de Piedra', category: 'furniture', price: 112, widthTiles: 1, heightTiles: 1, comfort: 12, requiredLevel: 5, biomeAffinity: 'otono', description: 'Farol japonés de piedra tallada para jardines.' },
  { id: 'park_bench_fancy', name: 'Banco de Hierro', category: 'furniture', price: 94, widthTiles: 1, heightTiles: 1, comfort: 10, requiredLevel: 3, biomeAffinity: 'hogar', description: 'Banco elegante de parque con reposabrazos.' },
  { id: 'flower_arch', name: 'Arco Floral', category: 'furniture', price: 190, widthTiles: 2, heightTiles: 1, comfort: 18, requiredLevel: 6, biomeAffinity: 'pradera', description: 'Arco decorativo cubierto de rosas y enredaderas.' },
  { id: 'mailbox', name: 'Buzón de Granja', category: 'furniture', price: 58, widthTiles: 1, heightTiles: 1, comfort: 6, biomeAffinity: 'hogar', description: 'Buzón rojo simpático para la entrada de tu casa.' },
  { id: 'birdbath', name: 'Fuente de Pajaritos', category: 'furniture', price: 118, widthTiles: 1, heightTiles: 1, comfort: 11, requiredLevel: 4, biomeAffinity: 'agua', description: 'Pequeña fuente de piedra donde beben las aves.' },
  { id: 'wooden_bridge_decor', name: 'Puente de Jardín', category: 'furniture', price: 155, widthTiles: 2, heightTiles: 1, comfort: 14, requiredLevel: 3, biomeAffinity: 'agua', description: 'Pasarela arqueada de madera con barandillas.' },
  { id: 'hammock_cozy', name: 'Hamaca de Siesta', category: 'furniture', price: 130, widthTiles: 2, heightTiles: 1, comfort: 15, requiredLevel: 3, biomeAffinity: 'pradera', description: 'Hamaca rayada entre postes para descansar al sol.' },
  { id: 'tent_camping', name: 'Tienda de Campaña', category: 'furniture', price: 240, widthTiles: 2, heightTiles: 2, comfort: 19, requiredLevel: 4, biomeAffinity: 'bosque', description: 'Acampada acogedora de lona verde con farolillo.' },
  { id: 'berry_cart', name: 'Carrito de Bayas', category: 'furniture', price: 175, widthTiles: 2, heightTiles: 1, comfort: 15, requiredLevel: 3, biomeAffinity: 'hogar', description: 'Puesto móvil con toldo repleto de bayas frescas.' },
  { id: 'flower_cart', name: 'Carreta de Flores', category: 'furniture', price: 185, widthTiles: 2, heightTiles: 1, comfort: 16, requiredLevel: 4, biomeAffinity: 'pradera', description: 'Carrito romántico rebosante de ramos primaverales.' },
  { id: 'statue_pikachu', name: 'Estatua Pikachu', category: 'furniture', price: 260, widthTiles: 1, heightTiles: 1, comfort: 18, requiredLevel: 5, biomeAffinity: 'hogar', description: 'Escultura de mármol y oro en honor a Pikachu.' },
  { id: 'statue_eevee', name: 'Estatua Eevee', category: 'furniture', price: 260, widthTiles: 1, heightTiles: 1, comfort: 18, requiredLevel: 5, biomeAffinity: 'hogar', description: 'Escultura ornamental tallada de Eevee en pedestal.' },
  { id: 'wind_chime_post', name: 'Poste Campanillas', category: 'furniture', price: 96, widthTiles: 1, heightTiles: 1, comfort: 11, requiredLevel: 3, biomeAffinity: 'pradera', description: 'Suena dulcemente cuando sopla viento en la granja.' },
  { id: 'bonfire_pit', name: 'Fogata Campamento', category: 'furniture', price: 165, widthTiles: 2, heightTiles: 1, comfort: 16, requiredLevel: 4, biomeAffinity: 'volcan', description: 'Círculo de piedras con troncos para reunirse de noche.' },
  { id: 'wooden_pergola', name: 'Pérgola Glicinias', category: 'furniture', price: 320, widthTiles: 2, heightTiles: 2, comfort: 24, requiredLevel: 6, biomeAffinity: 'pradera', description: 'Cenador abierto cubierto de flores lilas colgantes.' },

  // Peluches
  { id: 'plush_pikachu', name: 'Peluche Pikachu', category: 'plush', price: 145, widthTiles: 1, heightTiles: 1, comfort: 14, requiredLevel: 2, biomeAffinity: 'hogar', description: 'Peluche suave amarillo que alegra a cualquier recinto.' },
  { id: 'plush_eevee', name: 'Peluche Eevee', category: 'plush', price: 145, widthTiles: 1, heightTiles: 1, comfort: 14, requiredLevel: 3, biomeAffinity: 'hogar', description: 'Adorable muñeco esponjoso de Eevee.' },
  { id: 'plush_snorlax', name: 'Peluche Snorlax', category: 'plush', price: 220, widthTiles: 1, heightTiles: 1, comfort: 18, requiredLevel: 5, biomeAffinity: 'hogar', description: 'Cojín gigante de Snorlax, perfecto para siestas.' },
  { id: 'plush_pokeball', name: 'Cojín Poké Ball', category: 'plush', price: 105, widthTiles: 1, heightTiles: 1, comfort: 10, biomeAffinity: 'hogar', description: 'Cojín redondo muy colorido para jugar.' },
  { id: 'plush_jigglypuff', name: 'Peluche Jigglypuff', category: 'plush', price: 155, widthTiles: 1, heightTiles: 1, comfort: 15, requiredLevel: 3, biomeAffinity: 'hogar', description: 'Muñeco rosado súper redondo que calma a los tímidos.' },
  { id: 'plush_bulbasaur', name: 'Peluche Bulbasaur', category: 'plush', price: 160, widthTiles: 1, heightTiles: 1, comfort: 15, requiredLevel: 3, biomeAffinity: 'bosque', description: 'Peluche verde pastel con bulbo mullido en el lomo.' },

  // Gran variedad de Casas y Edificios Exteriores
  { id: 'house_red', name: 'Cabaña Roja', category: 'house', price: 420, widthTiles: 3, heightTiles: 3, comfort: 24, requiredLevel: 4, biomeAffinity: 'hogar', description: 'Casita acogedora de tejado rojo clásico.' },
  { id: 'house_cottage', name: 'Cabaña de Paja', category: 'house', price: 450, widthTiles: 3, heightTiles: 3, comfort: 25, requiredLevel: 5, biomeAffinity: 'pradera', description: 'Casita rural con techo dorado de paja.' },
  { id: 'house_barn', name: 'Granero Rojo', category: 'house', price: 530, widthTiles: 3, heightTiles: 3, comfort: 28, requiredLevel: 6, biomeAffinity: 'hogar', description: 'Granero clásico de granja para almacenar cosechas.' },
  { id: 'house_blue', name: 'Cabaña Costera', category: 'house', price: 490, widthTiles: 3, heightTiles: 3, comfort: 26, requiredLevel: 6, biomeAffinity: 'agua', description: 'Refugio marinero de tejado azul celeste.' },
  { id: 'house_green', name: 'Cabaña Botánica', category: 'house', price: 490, widthTiles: 3, heightTiles: 3, comfort: 26, requiredLevel: 7, biomeAffinity: 'bosque', description: 'Casa natural de tejado verde bosque.' },
  { id: 'house_yellow', name: 'Cabaña del Desierto', category: 'house', price: 530, widthTiles: 3, heightTiles: 3, comfort: 28, requiredLevel: 8, biomeAffinity: 'desierto', description: 'Cabaña soleada de tejado dorado.' },
  { id: 'house_cabin', name: 'Cabaña de Troncos', category: 'house', price: 660, widthTiles: 3, heightTiles: 3, comfort: 30, requiredLevel: 9, biomeAffinity: 'jungla', description: 'Cabaña rústica de madera oscura de explorador.' },
  { id: 'house_windmill', name: 'Molino de Viento', category: 'house', price: 760, widthTiles: 3, heightTiles: 3, comfort: 32, requiredLevel: 10, biomeAffinity: 'pradera', description: 'Molino giratorio animado para moler grano.' },
  { id: 'house_greenhouse', name: 'Invernadero Cristal', category: 'house', price: 880, widthTiles: 3, heightTiles: 3, comfort: 34, requiredLevel: 12, biomeAffinity: 'jungla', description: 'Refugio acristalado luminoso para tipo Planta.' },
  { id: 'house_purple', name: 'Casa Mística', category: 'house', price: 740, widthTiles: 3, heightTiles: 3, comfort: 30, requiredLevel: 13, biomeAffinity: 'otono', description: 'Mansión violeta ideal para Fantasma y Psíquico.' },
  { id: 'house_pink', name: 'Casita de Cerezo', category: 'house', price: 790, widthTiles: 3, heightTiles: 3, comfort: 30, requiredLevel: 14, biomeAffinity: 'pradera', description: 'Refugio pastel de tejado rosado para Hadas.' },
  { id: 'house_mushroom', name: 'Casita Seta Gigante', category: 'house', price: 620, widthTiles: 3, heightTiles: 3, comfort: 29, requiredLevel: 6, biomeAffinity: 'otono', description: 'Casa de cuento con cúpula roja moteada de lunares blancos.' },
  { id: 'house_treehouse', name: 'Casa del Árbol', category: 'house', price: 740, widthTiles: 3, heightTiles: 3, comfort: 32, requiredLevel: 8, biomeAffinity: 'bosque', description: 'Refugio elevado en la copa de un gran roble con escalera.' },
  { id: 'house_beach_hut', name: 'Chiringuito Tropical', category: 'house', price: 680, widthTiles: 3, heightTiles: 3, comfort: 30, requiredLevel: 7, biomeAffinity: 'agua', description: 'Cabaña veraniega de bambú y techo de palmera.' },
  { id: 'house_bakery_cottage', name: 'Casita de Jengibre', category: 'house', price: 890, widthTiles: 3, heightTiles: 3, comfort: 34, requiredLevel: 11, biomeAffinity: 'hogar', description: 'Hogar dulcísimo decorado con glaseado crema y caramelos.' },
  { id: 'house_observatory', name: 'Observatorio Estelar', category: 'house', price: 1180, widthTiles: 3, heightTiles: 3, comfort: 36, requiredLevel: 15, biomeAffinity: 'otono', description: 'Cúpula azul zafiro con telescopio dorado hacia las estrellas.' },
  { id: 'house_pagoda', name: 'Pagoda Oriental', category: 'house', price: 1080, widthTiles: 3, heightTiles: 3, comfort: 35, requiredLevel: 18, biomeAffinity: 'otono', description: 'Templo escalonado tradicional de madera y jade.' },
  { id: 'house_snow', name: 'Chalet Alpino', category: 'house', price: 990, widthTiles: 3, heightTiles: 3, comfort: 32, requiredLevel: 20, biomeAffinity: 'nieve', description: 'Refugio alpino con tejado nevado para tipo Hielo.' },
  { id: 'house_stone', name: 'Torreón de Piedra', category: 'house', price: 1420, widthTiles: 3, heightTiles: 3, comfort: 36, requiredLevel: 25, biomeAffinity: 'volcan', description: 'Fortaleza pétrea resistente para Dragón y Roca.' },
];

export const PROP_MAP = new Map<string, PropDef>(PROPS.map((p) => [p.id, p]));

/**
 * Store-only price multiplier: buying directly in Tienda Valserena is noticeably more expensive
 * so players are rewarded for gathering materials and crafting in their farm workshops!
 * Crafting sell values, Order Board payouts, and Build-mode construction costs are untouched.
 */
export type StorePriceKind =
  | 'food'
  | 'medicine'
  | 'ball'
  | 'decor'
  | 'fence'
  | 'interior'
  | 'clothing';

export function getStorePrice(basePrice: number, kind: StorePriceKind): number {
  if (basePrice <= 0) return 0;
  const mult =
    kind === 'food'
      ? 2.25
      : kind === 'medicine'
      ? 2.1
      : kind === 'ball'
      ? 2.0
      : kind === 'decor' || kind === 'fence'
      ? 1.65
      : 1.55;
  return Math.max(basePrice + 10, Math.round((basePrice * mult) / 5) * 5);
}

// --- PLAYER HOUSE INTERIOR CATALOG ---

export const HOUSE_FLOORS: HouseStyleDef<HouseFloorId>[] = [
  { id: 'warm_oak', name: 'Parquet Roble', price: 0, swatch: '#b97e4a', accent: '#946032', description: 'Madera cálida clásica de cabaña.' },
  { id: 'dark_walnut', name: 'Nogal Oscuro', price: 85, swatch: '#6d452c', accent: '#4e2f1d', description: 'Tablones elegantes de madera oscura.' },
  { id: 'sage_planks', name: 'Madera Salvia', price: 98, swatch: '#89a07a', accent: '#6d8260', description: 'Tablones verdosos suaves estilo botánico.' },
  { id: 'checker_tile', name: 'Baldosa Retro', price: 110, swatch: '#efe5d1', accent: '#8b6f5c', description: 'Suelo ajedrezado ideal para cocina y baño.' },
  { id: 'cream_carpet', name: 'Moqueta Crema', price: 125, swatch: '#ebdcb9', accent: '#d6c297', description: 'Textura suave y muy mullida.' },
  { id: 'terracotta', name: 'Terracota Cálida', price: 118, swatch: '#c46c47', accent: '#9e5032', description: 'Baldosas rústicas soleadas.' },
  { id: 'marble_cream', name: 'Mármol Marfil', price: 165, swatch: '#f1ede4', accent: '#cbd5e1', description: 'Suelo luminoso de mármol veteado elegante.' },
  { id: 'tatami_mat', name: 'Tatami Tradicional', price: 145, swatch: '#c8be7c', accent: '#5a6e3e', description: 'Esterilla tejida serena estilo zen.' },
  { id: 'starry_carpet', name: 'Moqueta Estelar', price: 180, swatch: '#283668', accent: '#ffd026', description: 'Alfombra azul noche con estrellitas doradas.' },
  { id: 'cherry_wood', name: 'Madera Cerezo', price: 135, swatch: '#9c4c48', accent: '#c9726b', description: 'Parquet cálido rojizo de madera de cerezo pulida.' },
  { id: 'pastel_mosaic', name: 'Mosaico Pastel', price: 150, swatch: '#bae6fd', accent: '#fbcfe8', description: 'Azulejos alegres celeste, menta y crema.' },
  { id: 'moss_rug_floor', name: 'Suelo Jardín Interior', price: 155, swatch: '#4d9b58', accent: '#84cc16', description: 'Moqueta botánica mullida estilo invernadero.' },
  { id: 'nordic_blue_wood', name: 'Madera Azul Nórdico', price: 120, swatch: '#648db3', accent: '#3b5c7d', description: 'Tablones pintados en azul nórdico sereno.' },
  { id: 'velvet_rose_carpet', name: 'Moqueta Rosa Terciopelo', price: 130, swatch: '#db87a5', accent: '#f7bdd2', description: 'Alfombra mullida en rosa terciopelo romántico.' },
  { id: 'mint_fresh_tile', name: 'Baldosa Menta Fresca', price: 115, swatch: '#a7f3d0', accent: '#5bb595', description: 'Azulejos frescos en verde menta brillante.' },
  { id: 'honey_pine_wood', name: 'Pino Miel Claro', price: 95, swatch: '#e3b868', accent: '#a87c32', description: 'Madera luminosa tono miel de cabaña soleada.' },
  { id: 'lavender_carpet', name: 'Moqueta Lavanda', price: 130, swatch: '#b79ee0', accent: '#dfd0f7', description: 'Alfombra suave lila lavanda muy relajante.' },
  { id: 'slate_stone_floor', name: 'Piedra Pizarra', price: 140, swatch: '#64748b', accent: '#334155', description: 'Losas modernas gris pizarra de estilo minimalista.' },
  { id: 'coral_ceramic', name: 'Cerámica Coral', price: 125, swatch: '#f28b79', accent: '#9c4338', description: 'Baldosas artesanales en cálido tono coral.' },
  { id: 'ebony_parquet', name: 'Parquet Ébano', price: 155, swatch: '#2e2930', accent: '#17131a', description: 'Madera elegante negro ébano de lujo.' },
  { id: 'emerald_mosaic', name: 'Mosaico Esmeralda', price: 165, swatch: '#10b981', accent: '#0f3d2c', description: 'Teselas brillantes color verde esmeralda.' },
  { id: 'peach_checker', name: 'Baldosa Melocotón', price: 115, swatch: '#fdba74', accent: '#ffedd5', description: 'Suelo ajedrezado dulce crema y melocotón.' },
];

export const HOUSE_WALLS: HouseStyleDef<HouseWallId>[] = [
  { id: 'cream_plaster', name: 'Crema Acogedora', price: 0, swatch: '#f3e5c8', accent: '#d9c39e', description: 'Pared clara y luminosa de hogar.' },
  { id: 'warm_wood', name: 'Panel de Madera', price: 75, swatch: '#a36a3e', accent: '#7c4c29', description: 'Revestimiento rústico de cabaña.' },
  { id: 'sage_stripe', name: 'Rayas Verde Oliva', price: 105, swatch: '#7e9968', accent: '#647d51', description: 'Papel pintado elegante que combina con el sofá.' },
  { id: 'sky_pastel', name: 'Cielo Pastel', price: 98, swatch: '#9dc7e8', accent: '#7aa9cf', description: 'Tonos celestes serenos y frescos.' },
  { id: 'blush_floral', name: 'Rosa Floral', price: 115, swatch: '#eab3c0', accent: '#d48d9f', description: 'Papel pintado delicado con florecillas.' },
  { id: 'cozy_brick', name: 'Ladrillo Cálido', price: 130, swatch: '#b25b43', accent: '#8a402c', description: 'Pared de ladrillo vista estilo estudio.' },
  { id: 'lavender_dream', name: 'Lavanda Suave', price: 135, swatch: '#c9b6e8', accent: '#9b7ed4', description: 'Tonos lilas relajantes con moldura blanca.' },
  { id: 'midnight_stars', name: 'Noche Estrellada', price: 165, swatch: '#1e2c5c', accent: '#ffd026', description: 'Pared azul profundo con constelaciones doradas.' },
  { id: 'sunflower_wall', name: 'Girasol Campestre', price: 140, swatch: '#f4d378', accent: '#d99d1a', description: 'Papel alegre amarillo miel con motitas florales.' },
  { id: 'mint_tile', name: 'Azulejo Menta', price: 120, swatch: '#a7f3d0', accent: '#34d399', description: 'Pared brillante de cerámica verde menta fresca.' },
  { id: 'sakura_wall', name: 'Mural Cerezo', price: 155, swatch: '#fbcfe8', accent: '#f472b6', description: 'Papel artesanal rosado con ramitas de sakura.' },
  { id: 'cottage_stripes', name: 'Rayas Campestres', price: 118, swatch: '#fef3c7', accent: '#93c5fd', description: 'Rayas suaves crema y azul cielo de casa de campo.' },
  { id: 'terracotta_wall', name: 'Terracota Cálida', price: 110, swatch: '#c96f4d', accent: '#9e4d30', description: 'Estuco mediterráneo cálido color terracota.' },
  { id: 'navy_gold_wall', name: 'Azul Marino Real', price: 150, swatch: '#1b2b52', accent: '#ffd026', description: 'Pared azul marino elegante con detalles dorados.' },
  { id: 'forest_emerald_wall', name: 'Verde Bosque', price: 125, swatch: '#1e5c42', accent: '#2c7a59', description: 'Rayas clásicas en verde esmeralda profundo.' },
  { id: 'butter_yellow_wall', name: 'Amarillo Mantequilla', price: 100, swatch: '#fef08a', accent: '#eab308', description: 'Pared luminosa amarillo suave muy acogedora.' },
  { id: 'soft_coral_wall', name: 'Coral Suave', price: 115, swatch: '#fda4af', accent: '#fb7185', description: 'Tonos coral delicados con franjas suaves.' },
  { id: 'peach_cream_wall', name: 'Melocotón Dulce', price: 108, swatch: '#fed7aa', accent: '#fb923c', description: 'Papel pintado cálido color melocotón y crema.' },
  { id: 'turquoise_breeze_wall', name: 'Brisa Turquesa', price: 122, swatch: '#5eead4', accent: '#14b8a6', description: 'Pared vibrante en azul turquesa refrescante.' },
  { id: 'slate_modern_wall', name: 'Gris Pizarra Moderno', price: 128, swatch: '#475569', accent: '#334155', description: 'Panelado gris grafito de estilo contemporáneo.' },
  { id: 'plum_velvet_wall', name: 'Morado Ciruela', price: 145, swatch: '#6b2159', accent: '#a21caf', description: 'Pared elegante borgoña-ciruela aterciopelada.' },
  { id: 'cloud_white_wall', name: 'Blanco Nube', price: 90, swatch: '#f8fafc', accent: '#cbd5e1', description: 'Blanco puro y luminoso que combina con todo.' },
];

export const INTERIOR_ITEMS: InteriorItemDef[] = [
  // SALÓN Y ESTAR
  { id: 'sofa_green', name: 'Sofá Oliva 2 Plazas', category: 'living', price: 66, widthTiles: 2, heightTiles: 1, description: 'Sofá acolchado verde oliva con patas de madera.' },
  { id: 'sofa_cream', name: 'Sofá Crema Nube', category: 'living', price: 80, widthTiles: 2, heightTiles: 1, description: 'Sofá mullido color marfil con cojines dorados.' },
  { id: 'sofa_berry', name: 'Sofá Terciopelo Rosa', category: 'living', price: 88, widthTiles: 2, heightTiles: 1, description: 'Sofá elegante color frambuesa pastel.' },
  { id: 'armchair_green', name: 'Sillón Oliva', category: 'living', price: 42, widthTiles: 1, heightTiles: 1, description: 'Sillón cómodo de lectura.' },
  { id: 'beanbag_blue', name: 'Puf Azul Mullido', category: 'living', price: 38, widthTiles: 1, heightTiles: 1, description: 'Puf redondo súper cómodo para descansar.' },
  { id: 'coffee_table', name: 'Mesita de Centro', category: 'living', price: 40, widthTiles: 2, heightTiles: 1, description: 'Mesa baja con revistitas y taza caliente.' },
  { id: 'tv_retro', name: 'Televisor Retro', category: 'living', price: 100, widthTiles: 2, heightTiles: 1, description: 'Mueble con TV retro y consola de videojuegos.' },
  { id: 'piano_wood', name: 'Piano Vertical', category: 'living', price: 145, widthTiles: 2, heightTiles: 1, description: 'Piano de madera lustrada con banqueta.' },
  { id: 'fireplace', name: 'Chimenea Encendida', category: 'living', price: 128, widthTiles: 2, heightTiles: 2, description: 'Chimenea rústica con fuego vivo crepitante.' },
  { id: 'bookshelf_dark', name: 'Estantería Nogal', category: 'living', price: 58, widthTiles: 1, heightTiles: 2, description: 'Librería llena de enciclopedias Pokémon.' },
  { id: 'bookshelf_light', name: 'Estantería Roble', category: 'living', price: 56, widthTiles: 1, heightTiles: 2, description: 'Librería clara con plantas y libros.' },
  { id: 'grandfather_clock', name: 'Reloj de Péndulo', category: 'living', price: 96, widthTiles: 1, heightTiles: 2, description: 'Reloj alto clásico con detalles dorados.' },
  { id: 'floor_lamp', name: 'Lámpara de Pie', category: 'living', price: 38, widthTiles: 1, heightTiles: 1, description: 'Lámpara cálida con pantalla crema.' },
  { id: 'record_player', name: 'Tocadiscos Vintage', category: 'living', price: 76, widthTiles: 1, heightTiles: 1, description: 'Mueble con vinilos y tocadiscos retro.' },
  { id: 'dining_table', name: 'Mesa de Madera', category: 'living', price: 52, widthTiles: 2, heightTiles: 1, description: 'Mesa robusta de roble para comer o trabajar.' },
  { id: 'wood_chair', name: 'Silla de Roble', category: 'living', price: 22, widthTiles: 1, heightTiles: 1, description: 'Silla clásica de madera.' },
  { id: 'desk_study', name: 'Escritorio de Estudio', category: 'living', price: 94, widthTiles: 2, heightTiles: 1, description: 'Mesa de trabajo con portátil, libreta y flexo.' },
  { id: 'rug_striped', name: 'Alfombra Rayada', category: 'living', price: 45, widthTiles: 3, heightTiles: 2, rugLayer: true, description: 'Alfombra tejida con franjas cálidas.' },
  { id: 'rug_oval', name: 'Alfombra Oval Verde', category: 'living', price: 38, widthTiles: 2, heightTiles: 2, rugLayer: true, description: 'Alfombra ovalada trenzada muy acogedora.' },
  { id: 'rug_pokeball', name: 'Alfombra Poké Ball', category: 'living', price: 66, widthTiles: 2, heightTiles: 2, rugLayer: true, description: 'Alfombra redonda icónica roja y blanca.' },
  { id: 'rug_star', name: 'Alfombra Estrella', category: 'living', price: 60, widthTiles: 2, heightTiles: 2, rugLayer: true, description: 'Alfombra dorada con brillo celestial.' },

  // COCINA Y COMEDOR
  { id: 'fridge', name: 'Nevera Retro', category: 'kitchen', price: 90, widthTiles: 1, heightTiles: 2, description: 'Frigorífico repleto de bayas frescas.' },
  { id: 'stove_oven', name: 'Cocina con Horno', category: 'kitchen', price: 86, widthTiles: 1, heightTiles: 1, description: 'Fogones con horno para preparar tartas y pokochos.' },
  { id: 'kitchen_sink', name: 'Encimera Fregadero', category: 'kitchen', price: 66, widthTiles: 2, heightTiles: 1, description: 'Mueble de cocina de madera con grifo y cajones.' },
  { id: 'kitchen_counter', name: 'Mueble de Cocina', category: 'kitchen', price: 48, widthTiles: 1, heightTiles: 1, description: 'Armario bajo con cajones y utensilios.' },
  { id: 'coffee_bar', name: 'Estación de Café', category: 'kitchen', price: 82, widthTiles: 1, heightTiles: 1, description: 'Cafetera espresso con molinillo y tazas.' },
  { id: 'pantry_shelf', name: 'Alacena de Tarros', category: 'kitchen', price: 68, widthTiles: 1, heightTiles: 2, description: 'Vitrina llena de mermeladas, miel y especias.' },
  { id: 'kitchen_island', name: 'Isla de Cocina', category: 'kitchen', price: 94, widthTiles: 2, heightTiles: 1, description: 'Barra central con tabla de cortar y pan fresco.' },
  { id: 'tea_table', name: 'Mesita con Tetera', category: 'kitchen', price: 45, widthTiles: 1, heightTiles: 1, description: 'Mesa auxiliar con tetera verde y tazas.' },
  { id: 'pie_table', name: 'Mesa con Tarta', category: 'kitchen', price: 50, widthTiles: 1, heightTiles: 1, description: 'Tarta recién horneada sobre mesa rústica.' },
  { id: 'fruit_basket_table', name: 'Mesita de Frutas', category: 'kitchen', price: 40, widthTiles: 1, heightTiles: 1, description: 'Cesta rebosante de bayas y manzanas.' },

  // BAÑO Y SPA
  { id: 'bathtub', name: 'Bañera Lavanda', category: 'bathroom', price: 108, widthTiles: 2, heightTiles: 1, description: 'Bañera espumosa con agua aromática lavanda.' },
  { id: 'hinoki_tub', name: 'Bañera Termal Madera', category: 'bathroom', price: 135, widthTiles: 2, heightTiles: 1, description: 'Tina japonesa humeante con sales minerales.' },
  { id: 'bathroom_sink', name: 'Lavabo Clásico', category: 'bathroom', price: 52, widthTiles: 1, heightTiles: 1, description: 'Lavabo de porcelana con espejo.' },
  { id: 'toilet', name: 'Inodoro Porcelana', category: 'bathroom', price: 46, widthTiles: 1, heightTiles: 1, description: 'Sanitario limpio con tapa de madera.' },
  { id: 'towel_rack', name: 'Toallero Cálido', category: 'bathroom', price: 32, widthTiles: 1, heightTiles: 1, description: 'Estante con toallas dobladas y jabones.' },
  { id: 'laundry_basket', name: 'Cesto de Mimbre', category: 'bathroom', price: 26, widthTiles: 1, heightTiles: 1, description: 'Cesta tejida acogedora para ropa y mantas.' },
  { id: 'ironing_board', name: 'Tabla de Planchar', category: 'bathroom', price: 34, widthTiles: 1, heightTiles: 1, description: 'Tabla plegable con plancha lista.' },

  // DORMITORIO
  { id: 'bed_cozy', name: 'Cama Acogedora', category: 'bedroom', price: 100, widthTiles: 2, heightTiles: 2, description: 'Cama grande con edredón cálido y almohadas.' },
  { id: 'bed_sky', name: 'Cama Cielo Azul', category: 'bedroom', price: 115, widthTiles: 2, heightTiles: 2, description: 'Cama mullida azul celeste con edredón nube.' },
  { id: 'bed_sakura', name: 'Cama Flor Sakura', category: 'bedroom', price: 122, widthTiles: 2, heightTiles: 2, description: 'Cama romántica rosa pastel con dosel suave.' },
  { id: 'wardrobe_oak', name: 'Armario Ropero', category: 'bedroom', price: 88, widthTiles: 2, heightTiles: 2, description: 'Armario grande con puertas de madera tallada.' },
  { id: 'nightstand_lamp', name: 'Mesilla con Velador', category: 'bedroom', price: 36, widthTiles: 1, heightTiles: 1, description: 'Mesita de noche con lamparita encendida.' },
  { id: 'vanity_table', name: 'Tocador con Espejo', category: 'bedroom', price: 78, widthTiles: 2, heightTiles: 1, description: 'Tocador con perfumes, cepillos y espejito.' },
  { id: 'dresser', name: 'Cómoda de Madera', category: 'bedroom', price: 56, widthTiles: 2, heightTiles: 1, description: 'Mueble con cajones y velita aromática.' },
  { id: 'tall_mirror', name: 'Espejo de Pie', category: 'bedroom', price: 48, widthTiles: 1, heightTiles: 2, description: 'Espejo con marco tallado de nogal.' },
  { id: 'pet_cushion_in', name: 'Camita Interior', category: 'bedroom', price: 40, widthTiles: 1, heightTiles: 1, description: 'Cojín suave con cuenco para tus mascotas.' },

  // DECORACIÓN, PLANTAS, CUADROS Y COLECCIONABLES
  { id: 'potted_plant', name: 'Planta de Interior', category: 'decor', price: 24, widthTiles: 1, heightTiles: 1, description: 'Maceta con brotes verdes frescos.' },
  { id: 'monstera_pot', name: 'Monstera Grande', category: 'decor', price: 38, widthTiles: 1, heightTiles: 1, description: 'Planta tropical frondosa en macetero crema.' },
  { id: 'bonsai_tree', name: 'Bonsái Sakura', category: 'decor', price: 54, widthTiles: 1, heightTiles: 1, description: 'Pequeño cerezo bonsái en bandeja cerámica.' },
  { id: 'aquarium_large', name: 'Acuario Panorámico', category: 'decor', price: 115, widthTiles: 2, heightTiles: 1, description: 'Gran pecera iluminada con corales y peces.' },
  { id: 'fishbowl_stand', name: 'Pecera sobre Mesita', category: 'decor', price: 60, widthTiles: 1, heightTiles: 1, description: 'Pecera luminosa con pececito dorado.' },
  { id: 'trophy_case', name: 'Vitrina de Trofeos', category: 'decor', price: 108, widthTiles: 1, heightTiles: 2, description: 'Vitrina con medallas y copas del Santuario.' },
  { id: 'plush_shelf', name: 'Estante de Peluches', category: 'decor', price: 84, widthTiles: 2, heightTiles: 1, description: 'Mueble repleto de peluches Pokémon adorables.' },
  { id: 'guitar_stand', name: 'Guitarra Acústica', category: 'decor', price: 50, widthTiles: 1, heightTiles: 1, description: 'Guitarra de madera apoyada en soporte.' },
  { id: 'candle_cluster', name: 'Velas Aromáticas', category: 'decor', price: 25, widthTiles: 1, heightTiles: 1, description: 'Trío de velas cálidas sobre mesita baja.' },
  { id: 'globe_stand', name: 'Globo Terráqueo', category: 'decor', price: 46, widthTiles: 1, heightTiles: 1, description: 'Globo clásico de explorador de regiones.' },
  { id: 'radio_table', name: 'Radio Retro', category: 'decor', price: 36, widthTiles: 1, heightTiles: 1, description: 'Pequeña radio blanca sobre taburete.' },
  { id: 'storage_boxes', name: 'Cajas de Almacén', category: 'decor', price: 20, widthTiles: 1, heightTiles: 1, description: 'Cajas apiladas de mudanza y recuerdos.' },
  { id: 'wall_painting', name: 'Cuadro Paisaje', category: 'decor', price: 42, widthTiles: 1, heightTiles: 1, wallMounted: true, description: 'Pintura enmarcada para colgar en la pared.' },
  { id: 'wall_poster_pika', name: 'Póster Pikachu', category: 'decor', price: 40, widthTiles: 1, heightTiles: 1, wallMounted: true, description: 'Lámina colorida enmarcada de Pikachu.' },
  { id: 'wall_window', name: 'Ventana Soleada', category: 'decor', price: 62, widthTiles: 2, heightTiles: 1, wallMounted: true, description: 'Ventana con cortinas y vistas al cielo azul.' },
  { id: 'wall_shelf_plants', name: 'Balda con Plantitas', category: 'decor', price: 36, widthTiles: 1, heightTiles: 1, wallMounted: true, description: 'Estante flotante con macetas colgantes.' },
  { id: 'wall_wreath', name: 'Corona Floral Pared', category: 'decor', price: 34, widthTiles: 1, heightTiles: 1, wallMounted: true, description: 'Guirnalda de bayas y hojas para la pared.' },
  { id: 'wall_garland', name: 'Guirnalda de Luces', category: 'decor', price: 44, widthTiles: 2, heightTiles: 1, wallMounted: true, description: 'Banderines luminosos cálidos para el salón.' },
  { id: 'wall_clock', name: 'Reloj de Pared', category: 'decor', price: 32, widthTiles: 1, heightTiles: 1, wallMounted: true, description: 'Reloj redondo de madera para la pared.' },
  { id: 'wall_utensils', name: 'Utensilios Colgantes', category: 'decor', price: 30, widthTiles: 1, heightTiles: 1, wallMounted: true, description: 'Cucharones y sartenes colgados en pared.' },
  // 11 NUEVOS MUEBLES Y DECORACIONES DE INTERIOR
  { id: 'sofa_velvet_blue', name: 'Sofá Terciopelo Azul', category: 'living', price: 96, widthTiles: 2, heightTiles: 1, description: 'Sofá elegante azul zafiro con botones dorados.' },
  { id: 'arcade_cabinet', name: 'Máquina Arcade Retro', category: 'living', price: 148, widthTiles: 1, heightTiles: 2, description: 'Recreativa iluminada con minijuegos clásicos.' },
  { id: 'tea_set_lowtable', name: 'Mesa Kotatsu con Té', category: 'living', price: 112, widthTiles: 2, heightTiles: 2, description: 'Mesita japonesa cálida con manta y tetera humeante.' },
  { id: 'indoor_swing_chair', name: 'Silla Colgante Mimbre', category: 'living', price: 88, widthTiles: 1, heightTiles: 1, description: 'Sillón balancín boho con cojín pastel.' },
  { id: 'canopy_bed', name: 'Cama Real con Dosel', category: 'bedroom', price: 165, widthTiles: 2, heightTiles: 2, description: 'Cama majestuosa con cortinas vaporosas crema.' },
  { id: 'sewing_table', name: 'Mesa de Costura', category: 'bedroom', price: 76, widthTiles: 2, heightTiles: 1, description: 'Taller casero con máquina de coser y telas coloridas.' },
  { id: 'cat_tower', name: 'Árbol Rascador', category: 'decor', price: 74, widthTiles: 1, heightTiles: 2, description: 'Torre mullida de juegos para Pokémon juguetones.' },
  { id: 'indoor_fountain', name: 'Fuente Zen Interior', category: 'bathroom', price: 92, widthTiles: 1, heightTiles: 1, description: 'Pequeña cascada de bambú relajante.' },
  { id: 'terrarium_stand', name: 'Terrario Botánico', category: 'decor', price: 86, widthTiles: 1, heightTiles: 1, description: 'Cúpula de cristal con musgo y florecillas vivas.' },
  { id: 'wall_neon_star', name: 'Neón Estrella Pared', category: 'decor', price: 58, widthTiles: 1, heightTiles: 1, wallMounted: true, description: 'Letrero luminoso dorado que brilla con estilo.' },
  { id: 'wall_tapestries', name: 'Tapiz del Valle', category: 'decor', price: 64, widthTiles: 2, heightTiles: 1, wallMounted: true, description: 'Tapiz bordado artesanal de las montañas de Valserena.' },
];

export const INTERIOR_ITEM_MAP = new Map<string, InteriorItemDef>(
  INTERIOR_ITEMS.map((item) => [item.id, item])
);

// --- POKEBALLS (HARDER CATCH RATES EXCEPT MASTER BALL = 100%!) ---

export const POKEBALLS: BallDef[] = [
  {
    id: 'pokeball',
    name: 'Poké Ball',
    price: 65,
    catchRateMult: 0.48,
    description: 'Captura básica exigente (×0.48). Solo recomendada para especies comunes.',
    topColor: '#e11d48',
    bandColor: '#1e293b',
  },
  {
    id: 'superball',
    name: 'Super Ball',
    price: 175,
    catchRateMult: 0.82,
    description: 'Índice mejorado (×0.82). Útil para especies poco comunes o raras.',
    topColor: '#2563eb',
    bandColor: '#dc2626',
  },
  {
    id: 'ultraball',
    name: 'Ultra Ball',
    price: 380,
    catchRateMult: 1.25,
    description: 'Alta precisión (×1.25). Recomendada para especies épicas o esquivas.',
    topColor: '#1e293b',
    bandColor: '#facc15',
  },
  {
    id: 'lujoball',
    name: 'Lujo Ball',
    price: 450,
    catchRateMult: 0.96,
    bondBonus: 24,
    description: 'Captura ×0.96 y la cría llega con +24 de vínculo inicial.',
    topColor: '#27272a',
    bandColor: '#f59e0b',
  },
  {
    id: 'masterball',
    name: 'Master Ball',
    price: 3400,
    catchRateMult: 99,
    guaranteed: true,
    description: 'Captura 100% garantizada sin fallo, perfecta para un Shiny o Legendario.',
    topColor: '#7c3aed',
    bandColor: '#f472b6',
  },
];

export const BALL_MAP = new Map<BallId, BallDef>(POKEBALLS.map((b) => [b.id, b]));

export const MEDICINES: MedicineDef[] = [
  {
    id: 'pocion',
    name: 'Poción',
    price: 68,
    curesSick: false,
    energyRestore: 42,
    happinessBoost: 10,
    bondBoost: 2,
    vitalityRestore: 18,
    description: 'Recupera +42 energía y +18 vitalidad.',
    color: '#a855f7',
  },
  {
    id: 'superpocion',
    name: 'Superpoción',
    price: 150,
    curesSick: false,
    energyRestore: 85,
    happinessBoost: 20,
    bondBoost: 4,
    vitalityRestore: 38,
    description: 'Recupera +85 energía y +38 vitalidad.',
    color: '#f43f5e',
  },
  {
    id: 'curatotal',
    name: 'Cura Total',
    price: 125,
    curesSick: true,
    energyRestore: 28,
    happinessBoost: 16,
    bondBoost: 6,
    vitalityRestore: 40,
    description: 'Cura resfriados, fatiga, estrés y estado debilitado.',
    color: '#eab308',
  },
  {
    id: 'vitamina',
    name: 'Vitamina Calma',
    price: 165,
    curesSick: true,
    energyRestore: 50,
    happinessBoost: 36,
    bondBoost: 10,
    vitalityRestore: 65,
    description: 'Sana malestares graves, restaura vitalidad y calma el estrés.',
    color: '#22c55e',
  },
  {
    id: 'caramelo',
    name: 'Caramelo Vínculo',
    price: 240,
    curesSick: false,
    energyRestore: 18,
    happinessBoost: 18,
    bondBoost: 18,
    vitalityRestore: 15,
    description: 'Aumenta +18 el vínculo de crianza.',
    color: '#38bdf8',
  },
  {
    id: 'tonico_evo',
    name: 'Tónico Evolución',
    price: 0,
    curesSick: false,
    energyRestore: 35,
    happinessBoost: 25,
    bondBoost: 15,
    vitalityRestore: 45,
    growthHoursBoost: 12,
    shopHidden: true,
    description: 'Fabricado en la Botica Alquímica. Suma +12h reales de crecimiento evolutivo.',
    color: '#f472b6',
  },
];

export const MEDICINE_MAP = new Map<MedicineId, MedicineDef>(MEDICINES.map((m) => [m.id, m]));

// --- PROGRESSION: CAREGIVER RANKS UP TO LEVEL 150 ---

export const CAREGIVER_RANKS: CaregiverRank[] = [
  { rank: 1, title: 'Aprendiz de Reserva', minLevel: 1, badgeColor: '#38bdf8', perks: 'Corral inicial, expediciones de 1m/10m y tu hogar.' },
  { rank: 2, title: 'Panadero del Valle', minLevel: 2, badgeColor: '#fb923c', perks: 'Panadería Artesanal y Tablón de Encargos.' },
  { rank: 3, title: 'Cuidador de Guardería', minLevel: 5, badgeColor: '#4ade80', perks: 'Guardería, Zona Salvaje, Cafetería y ayudantes.' },
  { rank: 4, title: 'Maestro Artesano', minLevel: 10, badgeColor: '#facc15', perks: 'Quesería, Camión, Pastelería y Parque de Juegos.' },
  { rank: 5, title: 'Estilista Pokémon', minLevel: 15, badgeColor: '#f472b6', perks: 'Tienda de Ropa Pokémon, Botica y Refugio.' },
  { rank: 6, title: 'Guardián Ancestral', minLevel: 20, badgeColor: '#c084fc', perks: 'Árbol Ancestral, Mirador, Legendario Semanal y Mew.' },
  { rank: 7, title: 'Cazador de Estrellas', minLevel: 35, badgeColor: '#22d3ee', perks: 'Amuleto Iris, alta costura y sectores avanzados.' },
  { rank: 8, title: 'Soberano de Biomas', minLevel: 60, badgeColor: '#a78bfa', perks: 'Todos los biomas del mapa y reliquias lunares.' },
  { rank: 9, title: 'Centurión Valserena', minLevel: 100, badgeColor: '#fbbf24', perks: 'Prestigio de Nivel 100 rumbo a la cima absoluta.' },
  { rank: 10, title: 'Leyenda Eterna Nv.150', minLevel: 150, badgeColor: '#f43f5e', perks: 'Honor supremo máximo del Santuario Valserena.' },
];

export function getCaregiverRank(level: number): CaregiverRank {
  let best = CAREGIVER_RANKS[0];
  for (const r of CAREGIVER_RANKS) {
    if (level >= r.minLevel) best = r;
  }
  return best;
}

export const MISSIONS: MissionDef[] = [
  {
    id: 'm_care_3',
    title: 'Manos Cariñosas',
    description: 'Completa 3 minijuegos de cuidado (Ritmo, Burbujas o Atrapa Bayas).',
    category: 'cuidado',
    target: 3,
    rewardCoins: 150,
    rewardXp: 75,
    rewardItemLabel: '3× Poké Ball',
    rewardBall: { id: 'pokeball', qty: 3 },
  },
  {
    id: 'm_requests_3',
    title: 'Escucha a tus Mascotas',
    description: 'Cumple 3 peticiones de los bocadillos de cómic de tus Pokémon.',
    category: 'cuidado',
    target: 3,
    rewardCoins: 180,
    rewardXp: 90,
    rewardItemLabel: '2× Trigo Dorado',
    rewardMaterial: { id: 'trigo', qty: 2 },
  },
  {
    id: 'm_harvest_4',
    title: 'Primera Cosecha',
    description: 'Planta y cosecha 4 cultivos en tu Tierra de Plantar.',
    category: 'produccion',
    target: 4,
    rewardCoins: 190,
    rewardXp: 95,
    rewardItemLabel: '2× Leche Mu-Mu',
    rewardMaterial: { id: 'leche_mu', qty: 2 },
  },
  {
    id: 'm_drops_4',
    title: 'Cosecha de Recursos',
    description: 'Recoge 4 recursos naturales producidos por tus Pokémon.',
    category: 'produccion',
    target: 4,
    rewardCoins: 210,
    rewardXp: 105,
    rewardItemLabel: '2× Super Ball',
    rewardBall: { id: 'superball', qty: 2 },
  },
  {
    id: 'm_craft_2',
    title: 'Artesano de Granja',
    description: 'Construye una máquina (Horno, Quesería...) y fabrica 2 productos.',
    category: 'produccion',
    target: 2,
    rewardCoins: 260,
    rewardXp: 130,
    rewardItemLabel: '2× Miel Dorada',
    rewardMaterial: { id: 'miel_dorada', qty: 2 },
  },
  {
    id: 'm_compat_85',
    title: 'Hábitat y Convivencia',
    description: 'Consigue al menos 85% de compatibilidad en un recinto vallado.',
    category: 'habitat',
    target: 85,
    rewardCoins: 230,
    rewardXp: 115,
    rewardItemLabel: '2× Super Ball',
    rewardBall: { id: 'superball', qty: 2 },
  },
  {
    id: 'm_house_5',
    title: 'Hogar Dulce Hogar',
    description: 'Entra en "Mi Casa" y coloca al menos 10 muebles o decoraciones.',
    category: 'hogar',
    target: 10,
    rewardCoins: 220,
    rewardXp: 100,
    rewardItemLabel: 'Chimenea gratis',
    rewardInterior: 'fireplace',
  },
  {
    id: 'm_catch_3',
    title: 'Cazador Paciente',
    description: 'Captura 3 Pokémon de primera fase en la Zona Salvaje.',
    category: 'coleccion',
    target: 3,
    rewardCoins: 280,
    rewardXp: 135,
    rewardItemLabel: '2× Ultra Ball',
    rewardBall: { id: 'ultraball', qty: 2 },
  },
  {
    id: 'm_enclosures_3',
    title: 'Arquitecto de Recintos',
    description: 'Construye al menos 3 recintos cerrados con vallas en tu granja.',
    category: 'habitat',
    target: 3,
    rewardCoins: 270,
    rewardXp: 135,
  },
  {
    id: 'm_sectors_3',
    title: 'Expansión de Biomas',
    description: 'Desbloquea 3 sectores en total en tu mapa (contando el central).',
    category: 'habitat',
    target: 3,
    rewardCoins: 360,
    rewardXp: 175,
    rewardItemLabel: '2× Lujo Ball',
    rewardBall: { id: 'lujoball', qty: 2 },
  },
  {
    id: 'm_hatch_2',
    title: 'Paciencia de Guardería',
    description: 'Incuba y eclosiona 2 huevos en La Guardería (2h+ reales).',
    category: 'coleccion',
    target: 2,
    rewardCoins: 420,
    rewardXp: 210,
  },
  {
    id: 'm_evolve_1',
    title: 'Criador Dedicado',
    description: 'Consigue hacer evolucionar a tu primer Pokémon tras días de buen trato.',
    category: 'coleccion',
    target: 1,
    rewardCoins: 650,
    rewardXp: 320,
    rewardItemLabel: '3× Ultra Ball',
    rewardBall: { id: 'ultraball', qty: 3 },
  },
  {
    id: 'm_shiny_1',
    title: 'Milagro Brillante',
    description: 'Encuentra o eclosiona tu primer Pokémon Shiny (¡son muy raros!).',
    category: 'shiny',
    target: 1,
    rewardCoins: 1400,
    rewardXp: 520,
    rewardItemLabel: '1× Master Ball',
    rewardBall: { id: 'masterball', qty: 1 },
  },
];

export const SHINY_CHARM_PRICE = 2600;
export const SHINY_CHARM_MIN_LEVEL = 25;
export const INCUBATOR_UPGRADE_COSTS = [680, 1650];

/**
 * Returns all unique facility buildings unlocked at `level` that are not yet
 * placed on the farm map. Used to gate leveling up until current-level buildings are built.
 */
export function getMissingFacilitiesForLevel(
  save: Pick<FarmSaveData, 'level' | 'objects'>,
  level = save.level
): PropDef[] {
  const placedPropIds = new Set(save.objects.map((o) => o.propId));
  return PROPS.filter(
    (p) =>
      p.category === 'facility' &&
      (p.requiredLevel ?? 1) === level &&
      !placedPropIds.has(p.id)
  );
}

