import { MAX_LEVEL, type LevelUnlockMilestone } from './types';

export { MAX_LEVEL };

// Steep long-term XP curve: early levels feel rewarding, reaching Nv.150 is a true prestige journey!
export function xpNeededForLevel(level: number): number {
  const clamped = Math.max(1, Math.min(MAX_LEVEL, Math.floor(level)));
  if (clamped <= 5) {
    return Math.round(180 + (clamped - 1) * 160 + (clamped - 1) * (clamped - 1) * 45);
  }
  if (clamped <= 20) {
    return Math.round(650 + (clamped - 5) * 340 + (clamped - 5) * (clamped - 5) * 58);
  }
  return Math.round(
    9500 + (clamped - 20) * 1450 + Math.pow(clamped - 20, 1.85) * 135
  );
}

// Strict linear unlock levels so every level-up unlocks exciting new buildings & mechanics!
export const FEATURE_UNLOCK_LEVELS = {
  album: 1, // Available from Level 1!
  expeditions: 1,
  pokeball_gachapon: 1, // Daily Pokéball Gachapon available right away!
  battle_arena: 2, // Campo de Batalla unlocked at Level 2!
  mill: 2,
  orders: 2,
  welcome_dish: 3, // Plato de Bienvenida / Altar de Merienda
  bakery: 3,
  daycare: 3,
  wild: 4,
  rescue_raffle: 4, // Subasta / Rifa de Huevos Misteriosos
  lumber_mill: 4,
  market: 4,
  cafe: 5,
  mystery_vending: 5,
  truck: 5,
  music_stage: 6, // Escenario Musical del Santuario
  apiary: 6,
  hot_spring: 6,
  crop_plots: 6,
  dairy: 7,
  social_nursery: 7,
  greenhouse: 8,
  fruit_dryer: 9,
  pastry: 9,
  pokemon_hotel: 10,
  play_park: 10,
  toy_workshop: 11,
  accessories: 11,
  apothecary: 12,
  infirmary: 12,
  refuge: 14,
  bait: 14,
  clothing_shop: 15,
  ballsmith: 18,
  photo_cabin: 18,
  ancestral_tree: 20,
  watch_tower: 20,
  legendary: 20,
  shiny_charm: 25,
} as const;

export const LEVEL_UNLOCK_MILESTONES: LevelUnlockMilestone[] = [
  {
    level: 1,
    title: '¡Bienvenido a tu Santuario!',
    summary:
      'Empiezas con tu casa, el edificio de la Tienda Valserena, un corral inicial, monedas para arrancar y tu Álbum del Santuario.',
    howToUse:
      'Toca el edificio Tienda en el mapa para comprar Poké Balls, comida o medicinas. Toca a tu Pokémon para cuidarlo o mandarlo a Expediciones reales, y mantén pulsado para arrastrarlo entre corrales vallados.',
    unlocks: [
      'Edificio Tienda Valserena abierto desde el inicio en tu granja',
      'Álbum / Registro del Santuario (disponible desde el Nivel 1)',
      '750 monedas iniciales + expediciones reales y minijuegos táctiles',
    ],
    actionLabel: 'Ver a mi Pokémon',
    actionKind: 'pokemon',
    guideDex: 25,
  },
  {
    level: 2,
    title: '¡Campo de Batalla, Molino y Encargos!',
    summary:
      'Se abre el Campo de Batalla en el mapa (3 combates al día con captura garantizada tras vencer, ¡pero cuidado: si pierdes o fallas el minijuego tu Pokémon se debilita para siempre!), además del Molino y el Tablón de Encargos.',
    howToUse:
      'Toca el Campo de Batalla en la zona sur-este de tu granja para desafiar a un Pokémon aleatorio, o abre Construir para colocar el Molino de Grano y empezar a fabricar Harina, Sal Marina y Aceite de Baya.',
    unlocks: [
      'Campo de Batalla en el mapa (3/día · victoria = captura 100%, derrota = pérdida permanente)',
      'Edificio Molino (Harina de Trigo, Azúcar Refinado, Sal Marina y Aceite de Baya)',
      'Tablón de Encargos con pedidos diarios de monedas y EXP',
    ],
    actionLabel: 'Ir al Campo de Batalla',
    actionKind: 'battle_arena',
    guideDex: 133,
  },
  {
    level: 3,
    title: '¡Panadería Artesanal y La Guardería!',
    summary:
      'Usa la Harina de Trigo de tu Molino en la Panadería Artesanal y desbloquea La Guardería de Huevos junto con Chansey ayudante.',
    howToUse:
      'Coloca la Panadería desde Construir para hornear Pan Artesano y Pizzas con tu harina. Abre Menú Pokémon → La Guardería para incubar huevos en tiempo real.',
    unlocks: [
      'Panadería Artesanal (usa Harina de Trigo del Molino para pan, focaccia y pizza)',
      'La Guardería de Huevos (incubación en tiempo real)',
      'Ayudante Chansey (protege la vitalidad de tu santuario)',
    ],
    actionLabel: 'Ir a Construir',
    actionKind: 'build',
    guideDex: 113,
  },
  {
    level: 4,
    title: '¡Zona Salvaje, Aserradero y Mercado!',
    summary:
      'Sal a explorar la Zona Salvaje (1 refresco diario y capturas exigentes según rareza), abre el Aserradero de madera/piedra y el Mercado.',
    howToUse:
      'Compra Poké Balls en Tiendas y entra en Zona Salvaje desde Menú Pokémon. Construye el Aserradero para fabricar Madera Pulida y kits de vallas.',
    unlocks: [
      'Zona Salvaje (1 refresco al día · ratio según rareza del Pokémon)',
      'Aserradero y Cantera (fabrica Madera Pulida y lotes para tu granja)',
      'Mercado de Intercambio (canjea cosechas por objetos valiosos)',
    ],
    actionLabel: 'Ir a Zona Salvaje',
    actionKind: 'wild',
    guideDex: 4,
  },
  {
    level: 5,
    title: '¡El Envío Grande, Expendedora y Cafetería!',
    summary:
      '¡Llega el Camión de El Envío Grande con 3 cajas contrarreloj y cofre gordo de monedas! Además desbloqueas la Expendedora Misteriosa y la Cafetería.',
    howToUse:
      'Construye el Camión Mensajero, la Expendedora Misteriosa y la Cafetería desde Construir. Machamp también se une para acelerar tus talleres un +35%.',
    unlocks: [
      'El Envío Grande (Camión con 3–4 cajas antes de irse y Cofre Gordo de monedas)',
      'Máquina Expendedora Misteriosa (gachapon con monedas, bayas o chatarra)',
      'Cafetería / Tetería de Bayas y Ayudante Machamp (+35% talleres)',
    ],
    actionLabel: 'Ir a Construir',
    actionKind: 'build',
    guideDex: 68,
  },
  {
    level: 6,
    title: '¡Colmenar Artesanal, Estanque Termal y Huerta!',
    summary:
      'Desbloqueas el Colmenar para producir Miel y Jalea Real, el Estanque Termal para bañar en grupo y tus primeras parcelas de cultivo.',
    howToUse:
      'Coloca el Colmenar Artesanal y el Estanque Termal desde Construir. También puedes desbloquear parcelas en la huerta para sembrar tus propios cultivos.',
    unlocks: [
      'Colmenar Artesanal (produce Miel Dorada y Jalea Real)',
      'Estanque / Fuente Termal (baño relajante grupal)',
      'Primeras parcelas de cultivo en la huerta y Sector Llanura del Sur',
    ],
    actionLabel: 'Ir a Construir',
    actionKind: 'build',
    guideDex: 7,
  },
  {
    level: 7,
    title: '¡Guardería Social y Quesería!',
    summary:
      'Desbloqueas la Guardería Social para que tus Pokémon se conozcan, hagan amigos y mejoren su convivencia, además de la Quesería.',
    howToUse:
      'Construye la Guardería Social y envía de 2 a 4 Pokémon para que jueguen juntos y suban su amistad real (¡incluso especies difíciles acabarán llevándose bien!).',
    unlocks: [
      'Guardería Social / Club de Amigos (mejora relaciones y convivencia real)',
      'Quesería y Fábrica de Mermeladas',
    ],
    actionLabel: 'Construir Guardería Social',
    actionKind: 'build',
    guideDex: 241,
  },
  {
    level: 8,
    title: '¡Invernadero de Cristal y Huerta con Sunflora!',
    summary:
      'El Invernadero produce bayas raras e ingredientes botánicos sin depender del clima y Sunflora acelera todos los cultivos.',
    howToUse:
      'Coloca el Invernadero de Cristal para destilar extractos y bayas exóticas en tu granja.',
    unlocks: [
      'Invernadero de Cristal (cultiva Bayas Estrella, Cacao y Bayas Doradas)',
      'Ayudante Sunflora (+30% velocidad en cultivos) y Sector Valle Otoñal',
    ],
    actionLabel: 'Ir a Construir',
    actionKind: 'build',
    guideDex: 192,
  },
  {
    level: 9,
    title: '¡Secadero de Frutas y Pastelería Dulce!',
    summary:
      'Deshidrata bayas y hojas en el Secadero para moler Polvo de Baya en el Molino y hornear los postres más codiciados en la Pastelería Dulce.',
    howToUse:
      'Usa el Secadero de Frutas para crear Bayas Secas y Té Seco; muélelas en el Molino y hornea Tartas Reales y Cupcakes en la Pastelería.',
    unlocks: [
      'Secadero de Frutas y Té (produce Bayas Secas y Hojas de Té Seco)',
      'Pastelería Dulce (Cupcakes, Tarta Real con Polvo de Baya y Helado)',
    ],
    actionLabel: 'Ir a Construir',
    actionKind: 'build',
    guideDex: 39,
  },
  {
    level: 10,
    title: '¡HOTEL POKÉMON (CRIANZA) y Zona de Juegos!',
    summary:
      '¡Gran desbloqueo! En el Hotel Pokémon puedes alojar a dos Pokémon de la misma especie para que procreen y nazca una cría de esa misma especie.',
    howToUse:
      'Construye el Hotel Pokémon desde Construir, selecciona una pareja de la misma especie (o familia evolutiva) y espera a que aparezca su huevo exclusivo con mayor probabilidad Shiny.',
    unlocks: [
      'Hotel Pokémon / Criadero (procrea crías de la misma especie)',
      'Zona de Juegos / Parque grupal y Ayudante Ditto',
      'Sectores Desierto Dorado y Laguna Azul disponibles',
    ],
    actionLabel: 'Construir Hotel Pokémon',
    actionKind: 'build',
    guideDex: 132,
  },
  {
    level: 11,
    title: '¡Taller de Juguetes y Taller de Accesorios!',
    summary:
      'Fabrica pelotas, sonajeros, cerámicas artesanales y accesorios equipables que suben muchísimo la felicidad y el valor de tus encargos.',
    howToUse:
      'Construye el Taller de Cerámica y Juguetes y el Taller de Accesorios para crear piezas artesanales para tus Pokémon y pedidos especiales.',
    unlocks: [
      'Taller de Cerámica y Juguetes (produce juguetes, regalos y cerámica)',
      'Taller de Accesorios (lazos, gorros, collares y cojines equipables)',
    ],
    actionLabel: 'Ir a Construir',
    actionKind: 'build',
    guideDex: 175,
  },
  {
    level: 12,
    title: '¡Botica Alquímica y Enfermería Spa!',
    summary:
      'Destila medicinas avanzadas, Tónicos de Evolución y ofrece descanso terapéutico a Pokémon fatigados o tímidos.',
    howToUse:
      'Coloca la Botica Alquímica para fabricar Cura Total y Tónicos, y la Enfermería Spa para sanar al grupo.',
    unlocks: [
      'Botica Alquímica (Cura Total, Vitaminas y Tónico Evolución)',
      'Enfermería y Spa de Descanso',
    ],
    actionLabel: 'Ir a Construir',
    actionKind: 'build',
    guideDex: 1,
  },
  {
    level: 14,
    title: '¡Refugio de Acogida y Puesto de Cebos!',
    summary:
      'Ahora llegarán Pokémon perdidos a tu santuario que podrás acoger, y podrás usar aromas para atraer especies raras.',
    howToUse:
      'Construye la Caseta de Acogida y el Puesto de Cebos. Atiende a los visitantes en el mapa para que decidan quedarse.',
    unlocks: [
      'Caseta de Acogida / Refugio de Pokémon perdidos',
      'Puesto de Cebos y Aromas (aumenta visitas y probabilidad Shiny)',
    ],
    actionLabel: 'Ir a Construir',
    actionKind: 'build',
    guideDex: 175,
  },
  {
    level: 15,
    title: '¡BOUTIQUE DE ROPA POKÉMON!',
    summary:
      '¡Gran hito! Se abre la Tienda de Ropa Pokémon con sombreros, prendas y accesorios en pixel art. ¡Cuidado: a cada Pokémon le gustan unos estilos y detesta otros!',
    howToUse:
      'Abre Cofre → Tiendas → Ropa Pokémon (o construye la Boutique Pokémon en tu mapa). Compra prendas y vístelas desde la ficha de cada Pokémon para ver su reacción.',
    unlocks: [
      'Tienda de Ropa Pokémon (24 prendas y accesorios pixel art)',
      'Edificio Boutique Pokémon colocable en el mapa',
      'Sistema de gustos de moda: ¡cada Pokémon ama u odia estilos distintos!',
    ],
    actionLabel: 'Ir a Tienda de Ropa',
    actionKind: 'shop_clothing',
    guideDex: 133,
  },
  {
    level: 18,
    title: '¡Taller de Poké Balls y Cabaña del Fotógrafo!',
    summary:
      'Forja tus propias Super, Ultra y Lujo Balls con minerales y toma fotos especiales para tu Álbum del Santuario.',
    howToUse:
      'Construye el Taller de Poké Balls y la Cabaña del Fotógrafo para inmortalizar recuerdos en tu Álbum.',
    unlocks: [
      'Taller de Poké Balls',
      'Cabaña del Fotógrafo (fotos especiales para tu Álbum)',
    ],
    actionLabel: 'Ir a Construir',
    actionKind: 'build',
    guideDex: 74,
  },
  {
    level: 20,
    title: '¡Árbol Ancestral, Mirador y Legendario Semanal!',
    summary:
      'Alcanzas la maestría del Santuario: desbloqueas el Árbol Ancestral mejorable, la Torre de Observación, Mew ayudante y el evento de Legendario Semanal.',
    howToUse:
      'Construye el Árbol Ancestral y la Torre de Observación para mejorar todo tu santuario y reunir ofrendas para el Legendario de la semana.',
    unlocks: [
      'Árbol Ancestral del Santuario (5 fases de mejora)',
      'Torre de Observación / Mirador y Evento Legendario Semanal',
      'Ayudante Mew (bendición mágica global)',
    ],
    actionLabel: 'Ir a Construir',
    actionKind: 'build',
    guideDex: 151,
  },
  {
    level: 25,
    title: '¡Amuleto Iris y Alta Costura!',
    summary:
      'El legendario Amuleto Iris aparece en la tienda para multiplicar los encuentros Shiny, junto a nuevas prendas exclusivas.',
    howToUse:
      'Visita la sección Especial de Tiendas y la Boutique de Ropa para coleccionar piezas de prestigio.',
    unlocks: [
      'Amuleto Iris disponible en Tiendas (×3 probabilidad Shiny)',
      'Nuevas prendas de nivel 25+ en la Boutique Pokémon',
      'Sector Cumbres Nevadas disponible',
    ],
    actionLabel: 'Ver Tiendas',
    actionKind: 'shop',
    guideDex: 196,
  },
  {
    level: 40,
    title: '¡Prestigio de Guardián Mayor!',
    summary:
      'Tu santuario es famoso en toda la región. Se desbloquean joyas mágicas y el sector de Tierras Volcánicas.',
    howToUse:
      'Expande tu mapa hacia Tierras Volcánicas y equipa a tus favoritos con accesorios de lujo en la Boutique.',
    unlocks: [
      'Sector Tierras Volcánicas disponible',
      'Joyería y abrigos de gala en la Boutique Pokémon',
    ],
    actionLabel: 'Ver Boutique',
    actionKind: 'shop_clothing',
    guideDex: 149,
  },
  {
    level: 65,
    title: '¡Maestro de Reliquias Lunares!',
    summary:
      'Solo los cuidadores más constantes alcanzan el Nivel 65. Nuevas reliquias de vestuario se abren para tus Pokémon.',
    howToUse:
      'Visita la Boutique Pokémon para conseguir el Anillo de Plata Lunar y seguir subiendo rumbo al Nivel 150.',
    unlocks: ['Anillo de Plata Lunar en la Boutique Pokémon', 'Rango Leyenda de Plata'],
    actionLabel: 'Ver Boutique',
    actionKind: 'shop_clothing',
    guideDex: 197,
  },
  {
    level: 80,
    title: '¡Túnica Dorada Mística!',
    summary:
      'Has demostrado una dedicación extraordinaria. La prenda más codiciada de la Boutique ya está disponible.',
    howToUse: 'Consigue la Túnica Dorada Mística en la Tienda de Ropa Pokémon.',
    unlocks: ['Túnica Dorada Mística en la Boutique Pokémon'],
    actionLabel: 'Ver Boutique',
    actionKind: 'shop_clothing',
    guideDex: 249,
  },
  {
    level: 100,
    title: '¡Centurión del Santuario!',
    summary:
      'Nivel 100 alcanzado. Eres una auténtica leyenda viva de Granja Valserena; aún quedan 50 niveles de prestigio supremo.',
    howToUse: 'Sigue completando tu colección Shiny, crianza en el Hotel y expediciones rumbo al Nivel 150.',
    unlocks: ['Emblema Centurión de Oro', 'Prestigio hacia el Nivel 150'],
    actionLabel: 'Ver Álbum',
    actionKind: 'album',
    guideDex: 384,
  },
  {
    level: 150,
    title: '¡LEYENDA ABSOLUTA NV. 150!',
    summary:
      '¡Lo lograste! Has coronado el nivel máximo 150 de Granja Valserena. Tu santuario es eterno.',
    howToUse: 'Disfruta de tu santuario maestro decorando, coleccionando Shinies y criando especies únicas.',
    unlocks: ['Título Supremo: Guardián Eterno Nv. 150'],
    actionLabel: 'Ver Álbum',
    actionKind: 'album',
    guideDex: 151,
  },
];

export function getMilestoneForLevel(level: number): LevelUnlockMilestone | undefined {
  return LEVEL_UNLOCK_MILESTONES.find((m) => m.level === level);
}
