// main.ts: arranca el planificador. Junta las piezas de los otros archivos: guarda el día, lo dibuja
// y decide qué pasa cuando sueltas una tarea. Desde el paso 5, cada paso le agrega unas líneas.
import './estilos.css';

// ARRANQUE (desde el PASO 5): el día de ejemplo, dibujado en las tres listas
import { EJEMPLO, copiar, horario, type Dia } from './dia';
import { pintarListas, pintarResumen } from './vista';
import { moverAhora, pintarHora, pintarReloj } from './vista'; // PASO 6
import { INFO, donde, hhmm, mover, vecino, type Lugar } from './dia'; // PASO 7
import { activarArrastre, activarTeclado } from './arrastre'; // PASO 7
import { entrar } from './animar'; // PASO 8
import { animarCambio } from './animar'; // PASO 9
import { cargar, guardar, tareaNueva, type Momento } from './dia'; // PASO 10

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const reloj = document.getElementById('reloj') as unknown as SVGSVGElement; // PASO 6
const app = $('app'); // PASO 8

let dia: Dia = copiar(EJEMPLO);
dia = cargar(localStorage); // PASO 10

/** Los minutos que pasaron desde la medianoche: las 10:42 son 642 */ // PASO 6
const ahora = () => new Date().getHours() * 60 + new Date().getMinutes(); // PASO 6

// Calcular el horario y dibujar todo lo que depende del día
function pintar(): void {
  const bloques = horario(dia);
  pintarListas(dia, bloques);
  pintarResumen(dia);
  pintarReloj(reloj, bloques, ahora()); // PASO 6
  pintarHora(ahora(), bloques); // PASO 6
  guardar(localStorage, dia); // PASO 10
}

// La hora del centro y el punto de «ahora» avanzan solos, cada 20 segundos // PASO 6
setInterval(() => { // PASO 6
  pintarHora(ahora(), horario(dia)); // PASO 6
  moverAhora(reloj, ahora()); // PASO 6
}, 20_000); // PASO 6

// Lo último que pasó: cada librería cuenta lo que hizo, lo más nuevo arriba // PASO 9
function anotar(quien: string, texto: string): void { // PASO 9
  const li = document.createElement('li'); // PASO 9
  const b = document.createElement('b'); // PASO 9
  b.textContent = quien; // PASO 9
  li.append(b, ` ${texto}`); // PASO 9
  $('registro').querySelector('.vacio')?.remove(); // PASO 9
  $('registro').prepend(li); // PASO 9
  while ($('registro').children.length > 4) $('registro').lastElementChild!.remove(); // PASO 9
} // PASO 9

// Mover una tarea: al soltarla con el mouse o el dedo, o con Alt + flecha // PASO 7
function cambiar(id: string, a: Lugar, como: 'Sortable' | 'El teclado'): void { // PASO 7
  const desde = donde(dia, id)!; // PASO 7
  const antes = new Map(horario(dia).map((b) => [b.tarea.id, b])); // PASO 9
  dia = mover(dia, id, a); // PASO 7
  pintar(); // PASO 7
  const bloques = horario(dia); // PASO 9
  const nuevo = bloques.find((b) => b.tarea.id === id)!; // PASO 9
  const corridas = bloques.filter((b) => b.tarea.id !== id && antes.get(b.tarea.id)?.inicio !== b.inicio).length; // PASO 9
  const segundos = animarCambio(reloj, antes, bloques, id); // PASO 9
  const de = INFO[desde.momento].nombre; // PASO 9
  const hacia = INFO[a.momento].nombre.toLowerCase(); // PASO 9
  anotar(como, `movió «${nuevo.tarea.titulo}» ${desde.momento === a.momento ? `dentro de la ${hacia}` : `de la ${de.toLowerCase()} a la ${hacia}`}, al lugar ${a.indice + 1}.`); // PASO 9
  anotar('GSAP', `llevó su arco de las ${hhmm(antes.get(id)!.inicio)} a las ${hhmm(nuevo.inicio)} en ${String(segundos).replace('.', ',')} s${corridas ? `, y corrió ${corridas === 1 ? 'otra tarea' : `${corridas} tareas más`}` : ''}.`); // PASO 9
  if (como === 'El teclado') document.querySelector<HTMLElement>(`.tarea[data-id="${CSS.escape(id)}"]`)?.focus(); // PASO 7
} // PASO 7
activarArrastre((id, a) => cambiar(id, a, 'Sortable')); // PASO 7
activarTeclado((id, sentido) => { // PASO 7
  const a = vecino(dia, id, sentido); // PASO 7
  if (a) cambiar(id, a, 'El teclado'); // PASO 7
}); // PASO 7

// Agregar una tarea al final de un momento, y volver al día de ejemplo // PASO 10
$<HTMLFormElement>('nueva').addEventListener('submit', (e) => { // PASO 10
  e.preventDefault(); // PASO 10
  const titulo = $<HTMLInputElement>('nueva-titulo'); // PASO 10
  const momento = $<HTMLSelectElement>('nueva-momento').value as Momento; // PASO 10
  const tarea = tareaNueva(titulo.value, Number($<HTMLSelectElement>('nueva-minutos').value)); // PASO 10
  const antes = new Map(horario(dia).map((b) => [b.tarea.id, b])); // PASO 10
  dia = { ...dia, [momento]: [...dia[momento], tarea] }; // PASO 10
  pintar(); // PASO 10
  const bloque = horario(dia).find((b) => b.tarea.id === tarea.id)!; // PASO 10
  animarCambio(reloj, antes, horario(dia), tarea.id); // PASO 10
  anotar('Nueva', `«${tarea.titulo}» quedó en la ${INFO[momento].nombre.toLowerCase()}, a las ${hhmm(bloque.inicio)}.`); // PASO 10
  titulo.value = ''; // PASO 10
  titulo.focus(); // PASO 10
}); // PASO 10
$('reiniciar').addEventListener('click', () => { // PASO 10
  dia = copiar(EJEMPLO); // PASO 10
  pintar(); // PASO 10
  entrar(app); // PASO 10
}); // PASO 10

pintar();
entrar(app); // PASO 8
$('repetir').addEventListener('click', () => entrar(app)); // PASO 8
