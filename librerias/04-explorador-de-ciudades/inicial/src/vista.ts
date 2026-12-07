// vista.ts: lo que se ve fuera del mapa. La lista de resultados, la ficha de la ciudad elegida, las
// favoritas y el panel «Bajo el capó». Recibe datos y pinta: no busca ni guarda nada.
import { tramos, type Resultado } from './buscador';
import { coordenadas } from './buscador'; // PASO 6
import type { Ciudad } from './ciudades'; // PASO 6
import type { Favorita } from './favoritas'; // PASO 8

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;

/** Crea un elemento con su clase y su texto (el texto entra como texto: nunca como HTML) */
function el<K extends keyof HTMLElementTagNameMap>(etiqueta: K, clase = '', texto = ''): HTMLElementTagNameMap[K] {
  const e = document.createElement(etiqueta);
  if (clase) e.className = clase;
  if (texto) e.textContent = texto;
  return e;
}

// PASO 5: la lista de resultados
// Cada resultado es un <li role="option"> con el nombre (las letras que coinciden, en <mark>; las
// que no, en <u>, que el CSS pinta de rojo), el país, una barra con el parecido y el número.
// El buscador es un «combobox», el patrón de ARIA para un campo con una lista de sugerencias: el
// campo dice si la lista está abierta (aria-expanded) y cuál opción está marcada
// (aria-activedescendant). El foco se queda en el campo; las flechas solo cambian la marcada.

// Tu código va aquí

// FIN PASO 5


// PASO 6: la ficha de la ciudad elegida
// Al elegir una ciudad, la lista se cierra y aparece su ficha: el nombre, el país y dónde está. La
// nota de abajo explica por qué apareció, si lo que escribiste no era igual. Es una región «viva»
// (aria-live) en el HTML: un lector de pantalla la lee sola cuando cambia.

// Tu código va aquí

// FIN PASO 6


// PASO 8: las favoritas
// Abajo a la izquierda, un botón por favorita: llevar el mapa hasta ella, y una × para quitarla.
// La × tiene un aria-label, porque «×» solo no le dice nada a un lector de pantalla. El botón de la
// ficha dice si la ciudad ya está guardada con aria-pressed: es un botón que se prende y se apaga.

// Tu código va aquí

// FIN PASO 8


// PASO 9: bajo el capó
// El panel de abajo a la derecha muestra la última llamada a cada librería y lo que devolvió: así se
// ve qué hace cada una, y cuánto tarda. `codigo` va en un <code>; el CSS lo colorea.

// Tu código va aquí

// FIN PASO 9
