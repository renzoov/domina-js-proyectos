// vista.ts: lo que se ve. Las tres listas, el resumen de cada momento, el reloj de 24 horas y la
// hora del centro. Recibe datos y dibuja: lo que decide está en dia.ts, y las cuentas, en reloj.ts.

// PASO 5: las tres listas y el resumen
// Cada tarea es un <li> con su icono, su título y su hora, y un asa (⋮⋮) para arrastrarla. Lleva
// su id en data-id: así, al soltarla, se sabe cuál era. El título entra con textContent, que nunca se
// lee como HTML: una tarea llamada «<b>hola</b>» se ve tal cual. Los iconos sí entran con innerHTML,
// pero son SVG escritos aquí mismo, no algo que escribió alguien.
// pintarResumen() pone, en las fotos de abajo y en la tarjeta de la derecha, cuántas tareas y
// cuánto tiempo tiene cada momento.
import { INFO, MOMENTOS, duracion, hhmm, totales, type Bloque, type Dia, type Icono } from './dia';

const ICONOS: Record<Icono | 'asa', string> = {
  correr: '<circle cx="14" cy="4.5" r="2"/><path d="M8 21l3-6 3 2v4M11 15l1.5-6 3.5 3 3 1M12.5 9L8 10.5 6 13"/>',
  correo: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
  tel: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/>',
  plato: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/>',
  globo: '<path d="M4 5h16v11H10l-5 4v-4H4z"/><path d="M8 9h8M8 12h5"/>',
  bolsa: '<path d="M5 8h14l-1 12H6zM9 8V6a3 3 0 0 1 6 0v2"/>',
  olla: '<path d="M4 10h16v6a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4zM2 10h20M9 6.5c0-1 1-1 1-2.5M14 6.5c0-1 1-1 1-2.5"/>',
  planta: '<path d="M12 21v-9M12 12C12 8 9 6 5 6c0 4 3 6 7 6zM12 15c0-4 3-6 7-6 0 4-3 6-7 6zM8 21h8"/>',
  libro: '<path d="M4 19V5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2 2 2 0 0 0 2 2h13"/>',
  punto: '<circle cx="12" cy="12" r="8"/><path d="M8.5 12.5l2.5 2.5 4.5-5"/>',
  asa: '<circle cx="9" cy="6" r="1"/><circle cx="15" cy="6" r="1"/><circle cx="9" cy="12" r="1"/><circle cx="15" cy="12" r="1"/><circle cx="9" cy="18" r="1"/><circle cx="15" cy="18" r="1"/>',
};

const icono = (nombre: Icono | 'asa', clase = 'i') =>
  `<svg class="${clase}" viewBox="0 0 24 24" aria-hidden="true">${ICONOS[nombre]}</svg>`;

const $ = (id: string) => document.getElementById(id)!;
const cuantas = (n: number) => (n === 1 ? '1 tarea' : `${n} tareas`);

function tareaLi(b: Bloque): HTMLLIElement {
  const li = document.createElement('li');
  li.className = 'tarea';
  li.dataset.id = b.tarea.id;
  li.tabIndex = 0;
  li.classList.toggle('pasada', b.pasada);
  li.innerHTML = icono(b.tarea.icono);
  const texto = document.createElement('div');
  texto.className = 'tx';
  const titulo = document.createElement('b');
  titulo.textContent = b.tarea.titulo;
  const hora = document.createElement('small');
  hora.textContent = `${hhmm(b.inicio)} · ${duracion(b.tarea.minutos)}`;
  if (b.pasada) hora.textContent += ' · se pasa';
  if (b.pasada) li.title = `Termina a las ${hhmm(b.fin)}, después de que se acaba su momento`;
  texto.append(titulo, hora);
  li.append(texto);
  li.insertAdjacentHTML('beforeend', icono('asa', 'i asa'));
  return li;
}

export function pintarListas(dia: Dia, bloques: Bloque[]): void {
  for (const m of MOMENTOS) {
    $(`lista-${m}`).replaceChildren(...bloques.filter((b) => b.momento === m).map(tareaLi));
    $(`cuenta-${m}`).textContent = cuantas(dia[m].length);
  }
}

export function pintarResumen(dia: Dia): void {
  const tiempo = totales(dia);
  for (const m of MOMENTOS) {
    $(`foto-${m}`).textContent = `${cuantas(dia[m].length)} · ${duracion(tiempo[m])}`;
    $(`total-${m}`).textContent = duracion(tiempo[m]);
  }
}
// FIN PASO 5


// PASO 6: el reloj de 24 horas
// El reloj es un <svg> que se dibuja entero cada vez: un anillo de fondo, los tres tramos del día
// apenas marcados, las horas, un arco por tarea con el color de su momento y su etiqueta afuera. Los
// elementos de SVG se crean con createElementNS: con createElement serían etiquetas HTML y no se
// verían. Cada arco y cada etiqueta llevan el data-id de su tarea, para animarlos en el paso 9.
// Las etiquetas se reparten por lado (derecha e izquierda) y separar() las aleja si quedan pegadas.
// Una línea fina une cada etiqueta con su arco.
// pintarHora() pone en el centro la hora de ahora y la tarea que sigue.
import { CENTRO, RADIO, arco, punto, separar } from './reloj';

const SVG = 'http://www.w3.org/2000/svg';

function crear<K extends keyof SVGElementTagNameMap>(nombre: K, atributos: Record<string, string | number>): SVGElementTagNameMap[K] {
  const el = document.createElementNS(SVG, nombre);
  for (const [k, v] of Object.entries(atributos)) el.setAttribute(k, String(v));
  return el;
}

/** El arco de un bloque: las tareas muy cortas se dibujan de 12 minutos, para que se vean */
export const arcoDe = (inicio: number, fin: number) => arco(inicio, Math.max(fin, inicio + 12));

export function pintarReloj(svg: SVGSVGElement, bloques: Bloque[], ahora: number): void {
  const titulo = svg.querySelector('title');
  svg.replaceChildren(...(titulo ? [titulo] : []));
  svg.append(crear('circle', { class: 'fondo', cx: CENTRO, cy: CENTRO, r: RADIO }));
  for (const m of MOMENTOS) svg.append(crear('path', { class: 'tramo', 'data-momento': m, d: arco(INFO[m].desde + 2, INFO[m].hasta - 2) }));
  for (let h = 0; h < 24; h += 3) {
    const p = punto(h * 60, RADIO - 48);
    const hora = crear('text', { class: 'hr', x: p.x, y: p.y + 4 });
    hora.textContent = String(h).padStart(2, '0');
    svg.append(hora);
  }
  for (const b of bloques) {
    svg.append(crear('path', { class: `arco${b.pasada ? ' pasada' : ''}`, 'data-id': b.tarea.id, 'data-momento': b.momento, d: arcoDe(b.inicio, b.fin) }));
  }

  // Las etiquetas, por lado y de arriba abajo
  const etiquetas = bloques.map((b) => ({ b, p: punto((b.inicio + Math.max(b.fin, b.inicio + 12)) / 2, RADIO + 40) }));
  for (const derecha of [true, false]) {
    const lado = etiquetas.filter((e) => (e.p.x >= CENTRO) === derecha).sort((a, b) => a.p.y - b.p.y);
    const alturas = separar(lado.map((e) => e.p.y), 24);
    lado.forEach((e, i) => {
      const y = alturas[i];
      const x = e.p.x + (derecha ? 6 : -6);
      const borde = punto((e.b.inicio + Math.max(e.b.fin, e.b.inicio + 12)) / 2, RADIO + 25);
      svg.append(crear('path', { class: 'guia', 'data-id': e.b.tarea.id, d: `M${borde.x.toFixed(1)} ${borde.y.toFixed(1)} L${(x + (derecha ? -4 : 4)).toFixed(1)} ${y.toFixed(1)}` }));
      const texto = crear('text', { class: 'etq', 'data-id': e.b.tarea.id, x, y: y + 5, 'text-anchor': derecha ? 'start' : 'end' });
      texto.textContent = e.b.tarea.titulo;
      svg.append(texto);
    });
  }

  svg.append(crear('circle', { class: 'ahora', r: 11 }));
  moverAhora(svg, ahora);
}

/** Pone el punto de «ahora» en su lugar del reloj, sin volver a dibujar lo demás */
export function moverAhora(svg: SVGSVGElement, ahora: number): void {
  const p = punto(ahora);
  svg.querySelector('.ahora')?.setAttribute('cx', p.x.toFixed(1));
  svg.querySelector('.ahora')?.setAttribute('cy', p.y.toFixed(1));
}

const PARTES: [number, string][] = [[0, 'de la madrugada'], [6 * 60, 'de la mañana'], [12 * 60, 'de la tarde'], [18 * 60, 'de la noche']];

export function pintarHora(ahora: number, bloques: Bloque[]): void {
  $('ahora').textContent = hhmm(ahora);
  $('parte').textContent = PARTES.findLast(([desde]) => ahora >= desde)![1];
  const sigue = bloques.filter((b) => b.inicio > ahora).sort((a, b) => a.inicio - b.inicio)[0];
  $('siguiente-texto').textContent = sigue ? `${sigue.tarea.titulo}, en ${duracion(sigue.inicio - ahora)}` : 'Ya no queda nada por hoy';
}
// FIN PASO 6
