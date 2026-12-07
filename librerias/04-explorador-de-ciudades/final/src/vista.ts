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

export function pintarResultados(resultados: Resultado[], activo: number): void {
  const campo = $<HTMLInputElement>('buscar');
  const lista = $<HTMLUListElement>('resultados');
  lista.replaceChildren(...resultados.map((r, i) => {
    const li = el('li', 'resultado');
    li.id = `op-${r.ciudad.id}`;
    li.setAttribute('role', 'option');
    li.setAttribute('aria-selected', String(i === activo));
    li.dataset.id = r.ciudad.id;
    const nombre = el('b', 'nombre');
    nombre.append(...tramos(r.ciudad.nombre, r.coincidencias).map((t) => el(t.coincide ? 'mark' : 'u', '', t.texto)));
    const barra = el('span', 'barra');
    barra.append(el('i'));
    barra.style.setProperty('--parecido', `${r.parecido}%`);
    li.append(nombre, el('small', 'pais', r.ciudad.pais), barra, el('em', 'parecido', `${r.parecido} %`));
    return li;
  }));
  lista.hidden = resultados.length === 0;
  campo.setAttribute('aria-expanded', String(resultados.length > 0));
  if (activo >= 0 && resultados[activo]) campo.setAttribute('aria-activedescendant', `op-${resultados[activo].ciudad.id}`);
  else campo.removeAttribute('aria-activedescendant');
}
// FIN PASO 5

// PASO 6: la ficha de la ciudad elegida
// Al elegir una ciudad, la lista se cierra y aparece su ficha: el nombre, el país y dónde está. La
// nota de abajo explica por qué apareció, si lo que escribiste no era igual. Es una región «viva»
// (aria-live) en el HTML: un lector de pantalla la lee sola cuando cambia.

export function pintarFicha(ciudad: Ciudad, nota: string): void {
  $('ficha').hidden = false;
  $('ficha-nombre').textContent = ciudad.nombre;
  $('ficha-datos').textContent = `${ciudad.pais} · ${coordenadas(ciudad)}`;
  $('nota').textContent = nota;
}
// FIN PASO 6

// PASO 8: las favoritas
// Abajo a la izquierda, un botón por favorita: llevar el mapa hasta ella, y una × para quitarla.
// La × tiene un aria-label, porque «×» solo no le dice nada a un lector de pantalla. El botón de la
// ficha dice si la ciudad ya está guardada con aria-pressed: es un botón que se prende y se apaga.

export function pintarFavoritas(favoritas: Favorita[]): void {
  const lista = $<HTMLUListElement>('favoritas');
  lista.replaceChildren(...favoritas.map((f) => {
    const li = el('li', 'chip');
    li.dataset.id = f.id;
    const ir = el('button', 'ir', f.nombre);
    ir.type = 'button';
    ir.title = `${f.nombre}, ${f.pais}`;
    const quitar = el('button', 'quitar', '×');
    quitar.type = 'button';
    quitar.setAttribute('aria-label', `Quitar ${f.nombre} de las favoritas`);
    li.append(ir, quitar);
    return li;
  }));
  $('sin-favoritas').hidden = favoritas.length > 0;
}

export function marcarGuardada(guardada: boolean): void {
  const boton = $<HTMLButtonElement>('guardar');
  boton.setAttribute('aria-pressed', String(guardada));
  boton.lastChild!.textContent = guardada ? ' Guardada' : ' Guardar';
}
// FIN PASO 8

// PASO 9: bajo el capó
// El panel de abajo a la derecha muestra la última llamada a cada librería y lo que devolvió: así se
// ve qué hace cada una, y cuánto tarda. `codigo` va en un <code>; el CSS lo colorea.

export function pintarCapo(cual: 'fuse' | 'idb', codigo: string, dato: string): void {
  $(`capo-${cual}-codigo`).textContent = codigo;
  $(`capo-${cual}-dato`).textContent = dato;
}
// FIN PASO 9
