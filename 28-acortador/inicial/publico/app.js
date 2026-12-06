// Cortito, el panel: lo que se ve en el navegador. Le pide todo al servidor (servidor.js) con fetch,
// y escucha los pedidos en vivo con EventSource. Hay dos vistas de lo mismo: la consola y el ovillo.

const $ = (selector) => document.querySelector(selector);
const SVG = 'http://www.w3.org/2000/svg';
const numero = new Intl.NumberFormat('es', { useGrouping: 'always' }); // «1.284»: en español, sin esto, 1284 va sin punto

const estado = {
  enlaces: [], // lo que devuelve GET /api/enlaces
  elegido: null, // la clave del enlace que se está mirando
  stats: null, // lo que devuelve GET /api/enlaces/:clave/clics (PASO 10)
  pedidos: 0, // cuántos pedidos llegaron por el stream en vivo (PASO 11)
};

/** Un elemento con su clase y su texto (siempre textContent: lo que viene del servidor es texto) */
function crear(etiqueta, clase, texto) {
  const nodo = document.createElement(etiqueta);
  if (clase) nodo.className = clase;
  if (texto !== undefined) nodo.textContent = texto;
  return nodo;
}

/** Un elemento de SVG con sus atributos */
function crearSvg(etiqueta, atributos = {}) {
  const nodo = document.createElementNS(SVG, etiqueta);
  for (const [nombre, valor] of Object.entries(atributos)) nodo.setAttribute(nombre, valor);
  return nodo;
}

/** El enlace corto completo, con la dirección de este servidor */
const corto = (clave) => `${location.host}/${clave}`;
const enlaceElegido = () => estado.enlaces.find((e) => e.clave === estado.elegido);
/** «wikipedia», «openstreetmap»: el nombre del sitio, sin www ni el país */
const sitioDe = (destino) => new URL(destino).hostname.split('.').at(-2) ?? '';

// PASO 9: el panel: entrar, listar, crear y borrar
// api() habla con el servidor y convierte sus errores en excepciones con el mensaje que mandó.
// Con un 401 (sin sesión), pide la clave del panel.

// Tu código va aquí

// FIN PASO 9


// PASO 10: las estadísticas: la consulta, el gráfico y la tabla
// El panel muestra la consulta que corrió el servidor, coloreada, y su resultado como barras de SVG.
// El gráfico se dibuja al tamaño real de su caja, y se vuelve a dibujar si la caja cambia.

// Tu código va aquí

// FIN PASO 10


// PASO 11: los pedidos en vivo (EventSource)
// Cada pedido que atiende el servidor llega por el stream: se pinta como una línea de consola con sus
// colores. Un 302 es un clic: el contador de ese enlace sube sin volver a preguntarle nada al servidor.

// Tu código va aquí

// FIN PASO 11


// PASO 12: la vista «Ovillo»
// La misma información, enrollada: el enlace largo entra como un hilo en un ovillo del tamaño de sus
// clics, con la etiqueta del enlace corto. Abajo, todos los ovillos, para elegir otro.

// Tu código va aquí

// FIN PASO 12
