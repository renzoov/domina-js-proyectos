// Tambo: un chat en tiempo real.
// Parte A (pasos 1 a 7): entre las pestañas de un mismo navegador, sin servidor.
// Parte B (pasos 8 a 12): el mismo chat con un servidor hecho con Node, sin librerías (servidor.js).
// guion.js ya viene hecho: PERSONAS, SALAS, historialInicial(), correrGuion()…

const $ = (selector) => document.querySelector(selector);
const lista = $('#mensajes');
const formulario = $('#formulario');
const entrada = $('#entrada');
const plantillaMensaje = $('#tpl-mensaje');
const plantillaPersona = $('#tpl-persona');

const estado = {
  yo: sessionStorage.getItem('tambo:yo') ?? 'ana', // sessionStorage es de cada pestaña: cada una puede ser otra persona
  sala: SALA_INICIAL,
  mensajes: historialInicial(),
  leidos: {}, // sala → hora del último mensaje que viste en ella
  pestanas: new Map(), // 'pestaña/persona' → hora de su último latido (PASO 4)
  escribiendo: new Map(), // persona → { sala, hasta } (PASO 5)
  conexion: 'local', // 'local', 'pestanas', 'servidor' o 'reconectando'
  lider: false, // ¿esta pestaña es la líder? (PASO 6)
};

/** Marca como leído todo menos los últimos SIN_LEER[sala] mensajes de cada sala, como en una primera visita */
function marcarLeidos() {
  for (const sala of SALAS) {
    const deLaSala = estado.mensajes.filter((m) => m.sala === sala);
    estado.leidos[sala] = deLaSala.at(-SIN_LEER[sala] - 1)?.hora ?? 0;
  }
}
marcarLeidos();

// Mientras no haya otro, el «transporte» se habla a sí mismo: lo que envías se procesa aquí mismo.
// En el PASO 3 lo cambias por uno entre pestañas, y en el PASO 12, por uno que habla con el servidor.
let transporte = { enviar: (dato) => procesar(dato) };

// PASO 1: pintar la sala y el marcador
// Cada mensaje sale de la plantilla <template id="tpl-mensaje">. Su texto va con textContent, nunca
// con innerHTML: lo escribió otra persona, y si trae <img onerror=…>, se ve como texto y no se ejecuta.
// El marcador muestra, en cada sala, cuántos mensajes tienes sin leer.

// Tu código va aquí

// FIN PASO 1


// PASO 2: enviar, recibir y cambiar de sala
// enviar() arma el mensaje y se lo da al transporte; procesar() decide qué hacer con lo que llega.
// Cada mensaje lleva un id: más adelante, el tuyo te va a llegar de vuelta desde el servidor, y
// con el id se sabe que ya lo tienes.

// Tu código va aquí

// FIN PASO 2


// PASO 3: hablar con las otras pestañas (BroadcastChannel)
// Todas las pestañas de Tambo abren un canal con el mismo nombre. Lo que una publica les llega a
// las demás, pero no a ella misma: por eso enviar() también lo procesa aquí.

// Tu código va aquí

// FIN PASO 3


// PASO 4: quién está conectado
// Cada pestaña tiene un id propio y da un «latido» cada 5 segundos: «sigo aquí, soy Ana». Si una
// pestaña no late en 12 segundos, se fue: se cerró, se colgó o se cortó la conexión. Al cerrarse
// avisa con un «adiós», pero no hay que confiar en eso: si se corta la luz, no avisa nadie.

// Tu código va aquí

// FIN PASO 4


// PASO 5: avisar que alguien está escribiendo
// Mientras escribes, Tambo avisa a los demás, pero como mucho una vez cada 2 segundos: no hace falta
// un aviso por cada tecla. El aviso vence solo a los 5 segundos, si no llega otro antes.

// Tu código va aquí

// FIN PASO 5


// PASO 6: una sola pestaña líder (Web Locks)
// Si cada pestaña guardara el historial, se pisarían; si cada una corriera el guion de Rosa y Lucho,
// cada frase saldría repetida. Lo hace una sola: la que tiene el candado «tambo-lider». Las demás
// esperan en la fila, y cuando la líder se cierra, el navegador le da el candado a la siguiente.

// Tu código va aquí

// FIN PASO 6


// PASO 7: tiempos relativos y la cinta del estadio
// Intl.RelativeTimeFormat arma «hace 5 min», «hace 2 h» o «ayer» en el idioma que le pidas;
// tú eliges la unidad. La cinta de abajo pasa lo último de las otras salas y el estado de la conexión.

// Tu código va aquí

// FIN PASO 7


// PASO 12: el cliente habla con el servidor
// Si la página la sirvió servidor.js, Tambo deja el canal entre pestañas y usa el servidor:
// recibe todo por un EventSource (Server-Sent Events) y envía con fetch. Si se corta la conexión,
// EventSource vuelve a conectarse solo, y el servidor le manda lo que se perdió.

// Tu código va aquí

// FIN PASO 12
