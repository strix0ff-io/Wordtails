// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

import type { Story } from '../../story/index.ts'

// The same voices as in lines.ts: friends who answer each other. No line shows a plural "you" (vosotros or ustedes).
export const story: Story = {
  letter: { title: 'Una carta sin dirección', lines: [
    ['dog', 'worry', '¡Tinta, mira, una carta! ¡Estaba en el fondo de la bolsa y no dice para quién es!'],
    ['cat', 'think', '¿Y cuánto tiempo lleva ahí?'],
    ['dog', 'idle', '¡Ni idea! ¿La abrimos?'],
    ['cat', 'idle', '¿Cómo la vamos a abrir? No es nuestra. Guárdala tú, a lo mejor alguien la está buscando.'],
  ] },
  headphones: { title: 'Los auriculares', lines: [
    ['fox', 'think', 'Susurro, ¿tú te quitas eso alguna vez? ¿O también duermes con los auriculares puestos?'],
    ['hedgehog', 'worry', 'no… bueno, a veces. me duermo y siguen sonando'],
    ['fox', 'idle', '¿Y qué escuchas? ¡A ver, déjame oír!'],
    ['hedgehog', 'think', 'pues… nada, cosas mías. otro día te lo cuento, ¿sí?'],
  ] },
  pencil: { title: 'El lápiz rojo', lines: [
    ['dog', 'happy', '¡Uy, qué lápiz más bonito! ¿De dónde lo sacaste, Tinta?'],
    ['cat', 'idle', 'Me lo regaló mi maestra. Con ese me corregía todos los cuadernos.'],
    ['dog', 'worry', '¡¿A ti?! ¿Tú escribías con errores?'],
    ['cat', 'think', 'Veintitrés en un solo dictado. No se lo cuentes a nadie.'],
  ] },
  button: { title: 'No se vende', lines: [
    ['hedgehog', 'think', '¿y ese botón cuánto cuesta? el que está ahí aparte…'],
    ['fox', 'worry', '¿Ese? ¡No, ese no lo vendo!'],
    ['hedgehog', 'worry', 'ay, perdón… pensaba que vendías todo'],
    ['fox', 'idle', '¿Y por qué me pides perdón? Es que ese fue el primero. Me lo dieron cuando me aprendí mi primera palabra.'],
  ] },
  handwriting: { title: 'La letra', lines: [
    ['cat', 'think', 'Estuve mirando la carta esa, la que no tiene dirección. Solo por fuera, no la abrí.'],
    ['dog', 'cheer', '¡¿Y?! ¿Qué dice?'],
    ['cat', 'idle', 'Detrás dice «hola…». Con minúscula, y con tres puntos.'],
    ['dog', 'think', 'Tres puntos… Espera, ¿y quién de nosotros escribe así?'],
    ['hedgehog', 'worry', 'uy… me voy, que dejé el agua en el fuego…'],
  ] },
  postcards: { title: 'Las postales', lines: [
    ['fox', 'think', '¡Buñuelo, ya tengo cuarenta postales tuyas! ¿Para qué me escribes, si nos vemos todos los días?'],
    ['dog', 'happy', '¡Por si una noche estás triste y no estoy yo! Así por lo menos lees una postal.'],
    ['fox', 'sad', 'Ay, ya, ya… Se me metió algo en el ojo.'],
  ] },
  thunder: { title: 'La tormenta', lines: [
    ['hedgehog', 'worry', 'está tronando… suena muy fuerte…'],
    ['dog', 'cheer', '¡Si son solo truenos! Oye, ¿me puedo sentar contigo? ¡Es que me da miedo estar solo!'],
    ['hedgehog', 'idle', '¿a ti…? bueno… si te da miedo… siéntate…'],
    ['dog', 'happy', '¡Uf, gracias! Contigo da menos miedo.'],
  ] },
  mistake: { title: 'La errata', lines: [
    ['cat', 'worry', 'Qué horror. Se me pasó una errata, y en una nota mía.'],
    ['fox', 'happy', '¡Bah, quién se va a dar cuenta!'],
    ['cat', 'sad', 'Buñuelo ya se dio cuenta. La puso en un marco y escribió debajo: «Tinta también se equivoca».'],
    ['fox', 'celebrate', '¡Ja! ¡Ay, dámela, que la cuelgo en mi casa!'],
    ['cat', 'idle', 'No te la doy. La verdad, me gusta.'],
  ] },
  bell: { title: 'Un timbre bajito', lines: [
    ['fox', 'idle', '¡Susurro, te encontré un timbre para la puerta! Escucha qué bajito suena, con este ni te asustas.'],
    ['hedgehog', 'worry', 'ay… sí que suena bajito. ¿cuánto cuesta?'],
    ['fox', 'worry', '¡Dime hola bien fuerte y es tuyo! Es que nunca te oigo.'],
    ['hedgehog', 'happy', 'hola… uy, ¿muy fuerte?'],
    ['fox', 'happy', '¡Así está perfecto!'],
  ] },
  second: { title: 'Otra carta', lines: [
    ['dog', 'cheer', '¡Uy, otra carta! ¡Y tampoco dice para quién es! ¿Esta tampoco se puede abrir?'],
    ['cat', 'think', 'Esta sí. Ni siquiera está cerrada.'],
    ['dog', 'think', '¡Aquí solo hay una palabra: «{word}»! ¡Nada más!'],
    ['cat', 'idle', 'Qué buena letra. ¿Será alguien que también está aprendiendo palabras?'],
  ] },
  suspects: { title: 'Los sospechosos', lines: [
    ['cat', 'think', 'A ver, ¿quién escribe estas cartas? Fira, ¿eres tú?'],
    ['fox', 'worry', '¿Yo? ¡Si yo quiero decir algo, voy y lo digo! ¿Para qué voy a comprar sobres?'],
    ['cat', 'idle', 'Sí, tiene sentido. ¿Buñuelo?'],
    ['dog', 'worry', '¡Yo no fui! ¡Yo habría firmado! ¡Y habría puesto la dirección, que soy cartero!'],
    ['cat', 'think', 'Ajá. ¿Y Susurro por qué está tan callado hoy?'],
  ] },
  tape: { title: 'Lo que oye Susurro', lines: [
    ['hedgehog', 'worry', 'bueno, aquí está… pero sin reírse, ¿eh?'],
    ['dog', 'think', '¡Uy, si ese que se ríe soy yo! ¿Y esa es Fira? ¿A quién le grita así?'],
    ['cat', 'worry', 'Espera, ¿la que ronronea soy yo? ¿Y eso se oye?'],
    ['hedgehog', 'idle', 'a veces grabo cuando estamos juntos… por las noches, solo, me aburro. lo pongo y es como si estuviéramos todos'],
    ['fox', 'sad', 'Pues otra vez se me metió algo en el ojo…'],
  ] },
  confession: { title: 'La confesión', lines: [
    ['hedgehog', 'worry', 'las cartas… fui yo. quería escribir a todos a la vez, y no sabía qué poner en el sobre'],
    ['hedgehog', 'sad', 'es que no iba a poner «para todos los que quiero»… ¿cómo se entrega eso?'],
    ['dog', 'celebrate', '¿Cómo que cómo? ¡Soy cartero! ¡Tú ponlo así, que ya me encargo yo!'],
    ['cat', 'idle', 'Pues es una buena dirección. Se entiende que es para nosotros.'],
  ] },
  answer: { title: 'La respuesta', lines: [
    ['fox', 'cheer', '¡Vamos a contestarle a Susurro! Pero una palabra cada uno, ¡que si no, no acabamos nunca!'],
    ['dog', 'happy', '¡Yo pongo «abrazo»! ¿Lo puedo poner ocho veces?'],
    ['cat', 'think', 'Con una basta, Buñuelo. Entonces yo pongo «contigo».'],
    ['fox', 'happy', '¡Y yo «gratis»! ¡Es la primera vez que escribo eso!'],
    ['hedgehog', 'celebrate', 'ya lo leí… gracias. ¿puedo quedarme un rato aquí hoy? sin los auriculares'],
  ] },
  sign: { title: 'El letrero', lines: [
    ['fox', 'think', 'A ver, ¿quién me corrigió el letrero? ¡Ayer decía «Se bende de todo», y ahora dice «Se vende de todo»!'],
    ['cat', 'idle', 'Mira tú. Ni me había fijado.'],
    ['fox', 'happy', '¡Sí, claro, no te habías fijado! ¡Si está escrito con lápiz rojo!'],
    ['cat', 'think', 'Lápices rojos tiene mucha gente. Por lo menos ahora está bien.'],
  ] },
  sick: { title: 'Un día sin Buñuelo', lines: [
    ['dog', 'sad', 'Ay, creo que estoy enfermo… ¿Y las cartas?'],
    ['cat', 'cheer', 'Las llevamos nosotros. Tú quédate en la cama.'],
    ['fox', 'cheer', '¡Y toma té! Las del mercado las llevo yo, ¡si de todas formas voy para allá!'],
    ['hedgehog', 'cheer', 'yo ya llevé tres… y una vez hasta toqué el timbre, yo solo'],
    ['dog', 'happy', '¿Tú solo? ¡No me digas! ¡Muy bien, Susurro!'],
  ] },
  goodDog: { title: '«Para un buen perro»', lines: [
    ['dog', 'think', '¡Aquí hay un paquete que dice «Para un buen perro»! ¿Para quién será?'],
    ['cat', 'idle', 'Buñuelo, aquí solo hay un perro.'],
    ['fox', 'happy', '¡Ábrelo ya! ¡Que estuve medio día envolviéndolo!'],
    ['dog', 'celebrate', '¿Es para mí? ¿De verdad? ¡Ay, una bolsa nueva! ¡Y con un bolsillo para cada uno! ¡Voy a llorar!'],
  ] },
  address: { title: 'La dirección', lines: [
    ['dog', 'think', '¿Y la primera carta, la que no tenía dirección? ¡Todavía la llevo conmigo, ni la abrí!'],
    ['hedgehog', 'idle', 'pues ábrela… dentro dice para quién es'],
    ['cat', 'think', 'Dame, la leo yo. «gracias por estar aquí… contigo es más divertido aprender palabras. ahora yo también me sé “{word}”».'],
    ['fox', 'happy', '¡Ay, si aquí abajo hay más! ¡«para quien está leyendo esto ahora»!'],
    ['dog', 'celebrate', '¡Pero si eres tú! ¡Toma, es tuya! ¡Bien, por fin la entregué!'],
  ] },
  day7: { title: 'Siete días', lines: [
    ['dog', 'celebrate', '¡Oye, ya llevas una semana seguida! ¡Una semana!'],
    ['cat', 'happy', '¿Ya una semana? Pues no me había dado cuenta.'],
    ['fox', 'cheer', '¿Y qué hacemos aquí sin comer nada? ¡Tengo empanadas!'],
    ['hedgehog', 'happy', 'uy, empanadas… ¿de qué?'],
  ] },
  day30: { title: 'Treinta días', lines: [
    ['cat', 'celebrate', 'Espera, ¿ya va un mes?'],
    ['dog', 'celebrate', '¡Un mes! ¡Treinta días! ¡Bieeen!'],
    ['hedgehog', 'celebrate', 'bieeen… oye, que eso es mucho'],
    ['fox', 'celebrate', '¡Claro que es mucho! Bueno, ¿quién trae el pastel?'],
  ] },
  day50: { title: 'Cincuenta días', lines: [
    ['fox', 'celebrate', '¡Cincuenta días! ¡Susurro, pon música!'],
    ['hedgehog', 'happy', 'voy… tengo una canción por aquí. es mía, la hice yo'],
    ['dog', 'celebrate', '¿La hiciste tú? ¡Qué bueno! ¡Vamos a bailar!'],
  ] },
  day100: { title: 'Cien días', lines: [
    ['dog', 'celebrate', '¡Cien! ¡Cien días! ¡¿Puedes creerlo?!'],
    ['cat', 'celebrate', 'Pues no, la verdad.'],
    ['fox', 'celebrate', '¡Se acabó, cierro el puesto! ¡Vamos a celebrarlo!'],
    ['hedgehog', 'celebrate', 'un momento, que me quito los auriculares… ya, vamos'],
  ] },
  day200: { title: 'Doscientos días', lines: [
    ['hedgehog', 'celebrate', 'doscientos días… es más de medio año'],
    ['cat', 'happy', 'Sí, yo también hice la cuenta. Es mucho.'],
    ['fox', 'celebrate', '¡Muchísimo! ¡Yo llevo medio año queriendo poner un estante!'],
    ['dog', 'celebrate', 'Bueno, ¿y no celebramos? ¡Que yo vi un pastel por ahí!'],
  ] },
  day365: { title: 'Un año entero', lines: [
    ['dog', 'celebrate', '¡Un año! ¡Llevas un año entero!'],
    ['fox', 'celebrate', '¿Un año ya? ¿Y todavía no te cansas de nosotros?'],
    ['hedgehog', 'celebrate', 'bueno, si sigues aquí… será que no'],
    ['cat', 'celebrate', 'Felicidades. Pongo una coma, que mañana seguimos,'],
  ] },
}
