// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

import type { Story } from '../../story/index.ts'

// The same voices as in the lines: Buñuelo shouts, Tinta says usted to everybody, Fira haggles, Susurro whispers.
export const story: Story = {
  letter: { title: 'La carta sin dirección', lines: [
    ['dog', 'worry', '¡Hay una carta en el fondo de la bolsa! ¡Sin dirección, sin nombre, sin sello!'],
    ['cat', 'think', 'Entonces, quien la envía es muy despistado. O muy prudente.'],
    ['dog', 'idle', '¡Un cartero sin dirección es como una cola sin perro! ¡La llevaré conmigo hasta encontrar la puerta!'],
    ['cat', 'idle', 'No la arrugue. Es buen papel.'],
  ] },
  headphones: { title: 'Los auriculares', lines: [
    ['fox', 'think', 'Susurro, tesoro, ¿te los quitas al menos para dormir? ¡Te hago precio por un estuche!'],
    ['hedgehog', 'worry', 'no… o sea, sí… o sea, duermo sin hacer ruido…'],
    ['fox', 'idle', '¿Y qué es lo que suena ahí dentro?'],
    ['hedgehog', 'think', 'es… algo mío. ¿te lo cuento otro día?…'],
  ] },
  pencil: { title: 'El lápiz rojo', lines: [
    ['dog', 'happy', '¡Tinta, qué lápiz tan bonito! ¿De dónde lo sacaste?'],
    ['cat', 'idle', 'Es un regalo. De mi maestra. Lo gastó casi entero en mis cuadernos.'],
    ['dog', 'worry', '¿Tú? ¡¿Tú cometías errores?!'],
    ['cat', 'think', 'Veintitrés en un solo dictado. No se lo diga a nadie. Es un secreto y un récord.'],
  ] },
  button: { title: 'No se vende', lines: [
    ['hedgehog', 'think', 'Fira… ¿cuánto cuesta ese botón? el del frasco, el que está aparte…'],
    ['fox', 'worry', '¿Ese? Ese no se vende.'],
    ['hedgehog', 'worry', 'pero tú dijiste que se vende todo…'],
    ['fox', 'idle', 'Todo menos el primero. ¡Me lo dieron por la primera palabra que no olvidé!'],
  ] },
  handwriting: { title: 'La letra', lines: [
    ['cat', 'think', 'He examinado su carta sin dirección. Por fuera. Abrir el correo ajeno es de mala educación.'],
    ['dog', 'cheer', '¡¿Y qué?! ¡¿Y qué?!'],
    ['cat', 'idle', 'Detrás hay una sola palabra: «hola». Con minúscula. Y tres puntos.'],
    ['dog', 'think', 'Tres puntos… ¡¿Quién de aquí pone siempre tres puntos?!'],
    ['hedgehog', 'worry', 'uy… me voy… dejé una cinta puesta…'],
  ] },
  postcards: { title: 'Las postales', lines: [
    ['fox', 'think', 'Buñuelo, ¡tengo cuarenta postales tuyas bajo el mostrador! ¿Para qué escribes, si nos vemos todos los días?'],
    ['dog', 'happy', '¡Por si una noche te pones triste y yo no estoy cerca! ¡Sacas una postal y ahí estoy!'],
    ['fox', 'sad', 'Ay, qué cosas dices… Me entró algo en el ojo. Polvo del mercado.'],
  ] },
  thunder: { title: 'La tormenta', lines: [
    ['hedgehog', 'worry', 'ahí fuera truena… truena mucho…'],
    ['dog', 'cheer', '¡Es el cielo, que está moviendo los muebles! ¿Me puedo sentar contigo? ¡Estar solito me da miedo!'],
    ['hedgehog', 'idle', '¿a ti?… bueno… si te da miedo… siéntate…'],
    ['dog', 'happy', '¡Gracias! ¡Eres un erizo muy valiente!'],
  ] },
  mistake: { title: 'La errata', lines: [
    ['cat', 'worry', 'Una catástrofe. Se me ha escapado una errata. En mi propia nota.'],
    ['fox', 'happy', '¡Y quién se va a dar cuenta, tesoro!'],
    ['cat', 'sad', 'Buñuelo. La ha enmarcado y ha escrito debajo: «Tinta también es humana».'],
    ['fox', 'celebrate', '¡Ja! ¡Ese cuadro te lo compro!'],
    ['cat', 'idle', 'No se vende. He pedido quedármelo.'],
  ] },
  bell: { title: 'El timbre callado', lines: [
    ['fox', 'idle', 'Toma, Susurro. Un timbre para tu puerta. Suena tan bajito que solo lo oyen los amigos.'],
    ['hedgehog', 'worry', '¿cuánto te debo?…'],
    ['fox', 'worry', 'Un «buenos días». En voz alta.'],
    ['hedgehog', 'happy', 'buenos días… ay. me salió…'],
    ['fox', 'happy', '¡Pues ya está pagado! ¡Y no doy cambio!'],
  ] },
  second: { title: 'La segunda carta', lines: [
    ['dog', 'cheer', '¡Otra! ¡Otra vez sin dirección! ¡Y dentro suena algo!'],
    ['cat', 'think', 'El sobre no está cerrado. Por lo tanto, se puede leer.'],
    ['dog', 'think', '¡Dentro hay una sola palabra: «{word}»!'],
    ['cat', 'idle', 'Buena palabra. Escrita con esmero. Alguien está aprendiendo con nosotros.'],
  ] },
  suspects: { title: 'Los sospechosos', lines: [
    ['cat', 'think', 'Empieza el interrogatorio. Fira, ¿es usted quien escribe cartas sin dirección?'],
    ['fox', 'worry', '¿Yo? ¿Sin dirección? ¿Y desperdiciar un sello? ¡Por quién me tomas!'],
    ['cat', 'idle', 'Convincente. ¿Buñuelo?'],
    ['dog', 'worry', '¡Yo no fui! ¡Yo lo habría escrito todo! ¡Dos veces! ¡Y con un mapa!'],
    ['cat', 'think', 'Queda uno. Y está callando a gritos.'],
  ] },
  tape: { title: 'Lo que suena dentro', lines: [
    ['hedgehog', 'worry', 'está bien… se puede escuchar. pero solo un ratito…'],
    ['dog', 'think', '¡Pero si ese… soy yo! ¡Me estoy riendo! ¡Y esa es Fira, peleándose con una etiqueta!'],
    ['cat', 'worry', 'Y mi ronroneo. Tenía la certeza de que nadie lo había oído.'],
    ['hedgehog', 'idle', 'grabo sus voces… cuando estoy a solas y todo calla, las pongo, y ya no hay tanto silencio…'],
    ['fox', 'sad', 'Otra vez ese polvo del mercado…'],
  ] },
  confession: { title: 'La confesión', lines: [
    ['hedgehog', 'worry', 'las cartas… son mías. quería escribirles a todos a la vez…'],
    ['hedgehog', 'sad', 'pero en un sobre no existe esa dirección: «a todos los que quiero»…'],
    ['dog', 'celebrate', '¡Sí existe! ¡Desde ahora existe! ¡Soy el cartero y lo autorizo!'],
    ['cat', 'idle', 'Desde el punto de vista ortográfico, una dirección impecable.'],
  ] },
  answer: { title: 'La respuesta', lines: [
    ['fox', 'cheer', '¡Le contestamos a Susurro! ¡Una palabra cada uno, corta y con el corazón!'],
    ['dog', 'happy', '¡La mía es «abrazo»! ¿La puedo poner ocho veces?'],
    ['cat', 'think', 'La mía: «aquí». Revisada, sin errores.'],
    ['fox', 'happy', 'Y la mía: «gratis». ¡Él sabe lo que me ha costado!'],
    ['hedgehog', 'celebrate', 'la leí… ¿puedo estar hoy sin auriculares?…'],
  ] },
  sign: { title: 'El letrero', lines: [
    ['fox', 'think', '¿Quién corrigió anoche mi letrero? ¡Ayer decía «Se benden botones» y hoy dice «Se venden»!'],
    ['cat', 'idle', 'No tengo la menor idea. El viento, supongo.'],
    ['fox', 'happy', '¿Un viento con lápiz rojo?'],
    ['cat', 'think', 'Un viento con ortografía. Quedan muy pocos.'],
  ] },
  sick: { title: 'Un día sin Buñuelo', lines: [
    ['dog', 'sad', '¡Achís! Patas de trapo, nariz seca… ¡¿Y las cartas?!'],
    ['cat', 'cheer', 'Quédese en la cama. Hoy repartimos nosotros. Yo voy por orden alfabético.'],
    ['fox', 'cheer', '¡Y yo me encargo del mercado! ¡Sin cobrar el envío! ¡Casi!'],
    ['hedgehog', 'cheer', 'yo llevé tres cartas… y en una puerta toqué el timbre yo mismo…'],
    ['dog', 'happy', '¡Soy el enfermo más sano del mundo!'],
  ] },
  goodDog: { title: '«Para un buen perro»', lines: [
    ['dog', 'think', '¡Aquí hay un paquete que dice «Para un buen perro»! ¡¿Para quién será?!'],
    ['cat', 'idle', 'He consultado la lista de buenos perros. Tiene un solo nombre.'],
    ['fox', 'happy', '¡Ábrelo ya, tesoro! ¡Tardé medio día en hacer ese lazo!'],
    ['dog', 'celebrate', '¡Una bolsa nueva! ¡Con un bolsillo para cada uno! ¡Voy a llorar y luego a lamerlos a todos!'],
  ] },
  address: { title: 'La dirección', lines: [
    ['dog', 'think', '¿Se acuerdan de la primera carta sin dirección? ¡Nunca la abrí!'],
    ['hedgehog', 'idle', 'ya se puede… ya sé para quién es…'],
    ['cat', 'think', 'Leo. «Gracias por venir. Contigo las palabras suenan distinto. Por ejemplo, “{word}”».'],
    ['fox', 'happy', 'Y abajo, por fin, la dirección: ¡«Para quien está leyendo esto ahora mismo»!'],
    ['dog', 'celebrate', '¡Entregada! ¡En propia mano! ¡La carta más importante de mi vida!'],
  ] },
  day7: { title: 'Siete días', lines: [
    ['dog', 'celebrate', '¡Una semana! ¡Una semana entera! ¡No me salté ni una puerta!'],
    ['cat', 'happy', 'Siete días. Ya no es un impulso. Es una costumbre.'],
    ['fox', 'cheer', '¡Invito yo! ¡A té! ¡Es barato, pero está caliente!'],
    ['hedgehog', 'happy', 'grabé nuestra alegría… será la pista siete…'],
  ] },
  day30: { title: 'Treinta días', lines: [
    ['cat', 'celebrate', 'Treinta días. Cierro la libreta y abro el cuaderno gordo.'],
    ['dog', 'celebrate', '¡Un mes! ¡Gasté dos suelas y no me arrepiento de ninguna!'],
    ['hedgehog', 'celebrate', 'hoy dije «hurra» con voz normal… ¿se oyó?…'],
    ['fox', 'celebrate', '¡Se oyó, tesoro! ¡Se oyó en todo el mercado!'],
  ] },
  day50: { title: 'Cincuenta días', lines: [
    ['fox', 'celebrate', '¡Cincuenta! ¡En mi puesto eso da derecho a silla, té y una fila de gente pidiendo autógrafos!'],
    ['hedgehog', 'happy', 'cincuenta días… hice con ellos una melodía. corta, pero da saltitos…'],
    ['dog', 'celebrate', '¡A bailar! ¡Yo llevo el paso! ¡Cuidado con la cola!'],
  ] },
  day100: { title: 'Cien días', lines: [
    ['dog', 'celebrate', '¡Cien! ¡Conté con las patas, luego con sellos y luego con patas ajenas!'],
    ['cat', 'celebrate', 'Cien días. Me pongo de pie. No lo hago casi nunca.'],
    ['fox', 'celebrate', '¡Hoy cierro el puesto y lo celebramos! ¡Es la primera vez en mi vida, apunten la fecha!'],
    ['hedgehog', 'celebrate', 'me quité los auriculares… esto quiero oírlo de verdad…'],
  ] },
  day200: { title: 'Doscientos días', lines: [
    ['hedgehog', 'celebrate', 'doscientos… es como cien, dos veces. pero más calentito…'],
    ['cat', 'happy', 'He empezado a escribir un libro sobre usted. De momento, ni una sola corrección.'],
    ['fox', 'celebrate', '¡La primera edición la vendo yo! ¡Lo dije primero!'],
    ['dog', 'celebrate', '¡Y yo la reparto! ¡A todas las direcciones! ¡Y a quien no tenga dirección, también!'],
  ] },
  day365: { title: 'Un año entero', lines: [
    ['dog', 'celebrate', '¡Un año! ¡Vimos la primavera, el verano, el otoño, el invierno y aquel charco gigante!'],
    ['fox', 'celebrate', '¡En todo el año no tuve mejor clientela que tú! ¡Y esta vez no estoy regateando!'],
    ['hedgehog', 'celebrate', 'escuché la primera cinta y la de hoy… ahora suenas con más aplomo…'],
    ['cat', 'celebrate', 'Trescientos sesenta y cinco días. No pongo punto. Aquí va una coma,'],
  ] },
}
