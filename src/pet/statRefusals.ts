import type { PetStats } from './types';

export type StatRefusalKind = keyof PetStats | 'healthy';

const REFUSAL_BANK: Record<StatRefusalKind, string[]> = {
  hunger: [
    '¡No quiero comer ahora, qué asco! ¡Voy a explotar!',
    '¡Puaj, ni un bocado más! Tengo la tripa a reventar.',
    '¡Guárdame eso para luego! Si como algo más me pongo redondo.',
    '¡Uff, qué empacho! Hoy ya he comido como un Snorlax.',
    'Ni aunque sea mi plato favorito… ¡tengo el estómago al 100%!',
    'Mmm… paso. ¡Ahora mismo la comida me da hasta cosa!',
    '¡Stop comida! Necesito hacer la digestión antes de probar nada más.',
    '¿Más comida otra vez? ¡Que me va a dar dolor de barriga!',
    '¡Ni una migaja más! Estoy más lleno que un barril de bayas.',
  ],
  thirst: [
    '¡Puaj, más líquido no! Sueno como un globo de agua al andar.',
    '¡No quiero beber ahora! Se me va a encharcar hasta la cabeza.',
    'Ni una gotita más, por favor… ¡estoy hidratadísimo!',
    '¿Otra bebida? ¡Que no soy un Vaporeon, voy a reventar!',
    '¡Qué pesadez con la bebida! Espera a que me entre sed de verdad.',
    '¡Basta de tragos! Tengo la tripa haciendo gluglú.',
    'Ahora mismo no me entra ni un sorbito, qué agobio.',
    '¡No quiero beber más! Me voy a convertir en una fuente.',
  ],
  hygiene: [
    '¡Otra ducha no, qué frío! ¡Si brillo más que un espejo!',
    '¡Que ya estoy limpísimo! Me vas a gastar el color de tanto frotar.',
    '¡Puaj, más jabón no! Ya huelo a flores desde el jardín.',
    '¡Déjame en paz con el agua! No tengo ni una mota de polvo.',
    '¿Ducharme otra vez? ¡Pero si parezco recién salido de un spa!',
    '¡No quiero más baño! Me van a salir arrugas en las patas.',
    '¡Alto ahí con la esponja! Mi higiene ya está al máximo.',
    '¡Qué obsesión con la ducha! Si estoy reluciente, mírame.',
  ],
  energy: [
    '¡Ya no estoy cansado, quiero jugar! ¡Nada de dormir ahora!',
    '¿Dormir con toda esta energía? ¡Ni hablar, vamos a hacer algo!',
    '¡Tengo las pilas al 100%! ¡No pienso cerrar ni un ojo!',
    '¡Qué aburrido irse a la cama ahora! ¡Llévame al jardín o a jugar!',
    '¡Imposible dormirme así! Me sobran ganas de saltar y correr.',
    '¡Deja esa manta! Estoy más despierto que un Jolteon con café.',
    '¡No tengo nada de sueño! ¡Quiero aventura, no siesta!',
    '¿Otra vez a dormir? ¡Si acabo de recargarme a tope!',
  ],
  love: [
    '¡Ya muchos mimos por hoy! ¡Me vas a derretir de tanto cariño!',
    '¡Para ya, qué empalague! Ya sé que me quieres muchísimo.',
    '¡Basta de achuchones por ahora, que me da vergüenza!',
    '¡Uf, demasiados abrazos seguidos! Déjame respirar un segundo, ja ja.',
    '¡Mi corazón va a estallar de amor! Mejor juguemos a algo.',
    '¡Oye, no me sobes tanto ahora! Ya tengo el cariño a tope.',
    '¡Para, para, que me haces cosquillas y no puedo ni moverme!',
    '¡Ya tuve mi dosis máxima de mimos! Ahora toca otra cosa.',
  ],
  mood: [
    '¡Estoy tan feliz que no me cabe más alegría! Dame un respiro.',
    '¡Mi ánimo ya está por las nubes! ¡No puedo estar más contento!',
    '¡Uf, tanta diversión seguida me va a dar risa infinita!',
    '¡Ya me lo pasé bomba! Ahora prefiero hacer otra cosa distinta.',
    '¡Tengo el ánimo al 100%, no hace falta animarme más!',
    '¡Estoy rebosante de buen humor! Guarda eso para cuando me aburra.',
    '¡Basta de juegos por un momento, que ya no doy más de la risa!',
    '¡Mi medidor de alegría echó chispas! Ya no necesito más diversión ahora.',
  ],
  healthy: [
    '¡Pero si estoy sanísimo como un roble! No necesito medicina ahora.',
    '¡Puaj, jarabe sin estar malito no, por favor!',
    '¡Estoy fuerte y sano! Guárdame esa medicina para cuando haga falta.',
  ],
};

const recentIndices: Record<StatRefusalKind, number[]> = {
  hunger: [],
  thirst: [],
  hygiene: [],
  energy: [],
  love: [],
  mood: [],
  healthy: [],
};

export function pickStatRefusalLine(kind: StatRefusalKind): string {
  const list = REFUSAL_BANK[kind];
  const recent = recentIndices[kind];
  const candidates = list
    .map((_, idx) => idx)
    .filter((idx) => !recent.includes(idx));
  const pool = candidates.length > 0 ? candidates : list.map((_, idx) => idx);
  const chosen = pool[Math.floor(Math.random() * pool.length)];
  recent.push(chosen);
  if (recent.length > 3) recent.shift();
  return list[chosen];
}
