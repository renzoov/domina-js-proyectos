// main.ts: arranca la libreta. Junta las piezas de los otros archivos: lee lo que escribes, arma
// la página y la dibuja en la compu y en el teléfono. Desde el paso 6, cada paso le agrega unas líneas.
import './estilos.css';

// ARRANQUE (desde el PASO 6): abrir la primera nota y volver a dibujar la página con cada tecla
import { EJEMPLOS, direccionDe, tituloDe, type Nota } from './notas';
import { armar, type Modo } from './convertir';
import { pintarLista, pintarPagina } from './vista';
import { colorearMd } from './resaltado';
import { noEntiende } from './convertir'; // PASO 7
import { marcarQuitados, pintarInforme } from './vista'; // PASO 7
import { pintarRobo } from './vista'; // PASO 8
import { cargar, guardar, notaNueva } from './notas'; // PASO 9
import { pintarCodigo } from './vista'; // PASO 10

declare global { // PASO 8
  interface Window { robar: (cookie: string) => void } // PASO 8
} // PASO 8

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const texto = $<HTMLTextAreaElement>('texto');
const resaltado = $('resaltado');
const paginas = [$('pagina-compu'), $('pagina-tele')];

let notas: Nota[] = EJEMPLOS.map((n) => ({ ...n }));
let actual = notas[0].id;
({ notas, actual } = cargar(localStorage)); // PASO 9
let modo: Modo = 'seguro';
let veces = 0; // PASO 8
let alDeshacer: (() => void) | null = null; // PASO 9
let temporizador = 0; // PASO 9
let verCodigo = false; // PASO 10

const notaActual = () => notas.find((n) => n.id === actual)!;

// Armar la página con el modo elegido y dibujarla en los dos aparatos
function pintar(): void {
  const nota = notaActual();
  const pagina = armar(nota.texto, modo);
  for (const p of paginas) pintarPagina(p, pagina);
  for (const p of paginas) marcarQuitados(p); // PASO 7
  $('direccion').textContent = direccionDe(tituloDe(nota.texto));
  pintarLista($('notas'), notas, actual);
  const quitado = modo === 'seguro' ? pagina.quitado : armar(nota.texto, 'seguro').quitado; // PASO 7
  pintarInforme($('informe'), { modo, quitado, avisos: pagina.avisos, noEntiende: noEntiende(nota.texto) }); // PASO 7
  for (const b of $('modos').querySelectorAll<HTMLElement>('[data-modo]')) b.setAttribute('aria-pressed', String(b.dataset.modo === modo)); // PASO 7
  $('app').dataset.modo = modo; // PASO 7
  if (verCodigo) pintarCodigo($('codigo'), pagina.html); // PASO 10
}

// Los colores del editor, detrás del texto
const pintarEditor = () => (resaltado.innerHTML = colorearMd(texto.value));

function abrir(id: string): void {
  actual = id;
  texto.value = notaActual().texto;
  texto.scrollTop = 0;
  pintarEditor();
  pintar();
  guardar(localStorage, { notas, actual }); // PASO 9
}

texto.addEventListener('input', () => {
  notaActual().texto = texto.value;
  pintarEditor();
  pintar();
  guardar(localStorage, { notas, actual }); // PASO 9
});
// El <pre> de colores se desplaza junto con el texto
texto.addEventListener('scroll', () => {
  resaltado.scrollTop = texto.scrollTop;
  resaltado.scrollLeft = texto.scrollLeft;
});

$('notas').addEventListener('click', (e) => {
  const boton = (e.target as HTMLElement).closest<HTMLElement>('[data-id]');
  if (!boton) return;
  abrir(boton.dataset.id!);
  $('notas').querySelector<HTMLElement>('[aria-current="true"]')?.focus();
});

// Los tres modos: con DOMPurify, solo con marked, o con tu parser del 18 // PASO 7
function elegirModo(nuevo: Modo): void { // PASO 7
  modo = nuevo; // PASO 7
  veces = 0; // PASO 8
  $('robo').hidden = true; // PASO 8
  pintar(); // PASO 7
} // PASO 7
$('modos').addEventListener('click', (e) => { // PASO 7
  const boton = (e.target as HTMLElement).closest<HTMLElement>('[data-modo]'); // PASO 7
  if (boton) elegirModo(boton.dataset.modo as Modo); // PASO 7
}); // PASO 7

// La nota trampa llama a robar(): una cookie de ejemplo para que tenga algo que leer // PASO 8
document.cookie = 'sesion=ana-7f3a9c2e; path=/; SameSite=Strict'; // PASO 8
window.robar = (cookie) => { // PASO 8
  veces++; // PASO 8
  pintarRobo($('robo'), cookie, veces); // PASO 8
}; // PASO 8
$('proteger').addEventListener('click', () => elegirModo('seguro')); // PASO 8
$('cerrar-robo').addEventListener('click', () => ($('robo').hidden = true)); // PASO 8

// Nueva nota, y borrar la abierta (con Deshacer) // PASO 9
function avisar(mensaje: string): void { // PASO 9
  $('aviso-texto').textContent = mensaje; // PASO 9
  $('deshacer').hidden = !alDeshacer; // PASO 9
  $('aviso').classList.add('visible'); // PASO 9
  clearTimeout(temporizador); // PASO 9
  temporizador = window.setTimeout(() => $('aviso').classList.remove('visible'), 5000); // PASO 9
} // PASO 9
$('nueva').addEventListener('click', () => { // PASO 9
  const nota = notaNueva(); // PASO 9
  notas.push(nota); // PASO 9
  abrir(nota.id); // PASO 9
  texto.focus(); // PASO 9
  texto.setSelectionRange(2, 12); // PASO 9
}); // PASO 9
$('borrar').addEventListener('click', () => { // PASO 9
  const antes = notas; // PASO 9
  const borrada = notaActual(); // PASO 9
  notas = notas.filter((n) => n.id !== borrada.id); // PASO 9
  if (!notas.length) notas.push(notaNueva()); // PASO 9
  alDeshacer = () => { // PASO 9
    notas = antes; // PASO 9
    abrir(borrada.id); // PASO 9
  }; // PASO 9
  abrir(notas[Math.max(0, antes.indexOf(borrada) - 1)]?.id ?? notas[0].id); // PASO 9
  avisar(`Borraste «${tituloDe(borrada.texto)}»`); // PASO 9
}); // PASO 9
$('deshacer').addEventListener('click', () => { // PASO 9
  alDeshacer?.(); // PASO 9
  alDeshacer = null; // PASO 9
  $('aviso').classList.remove('visible'); // PASO 9
}); // PASO 9

// Ver el código: la pantalla de la compu muestra el HTML que le llegó // PASO 10
$('ver-codigo').addEventListener('click', () => { // PASO 10
  verCodigo = !verCodigo; // PASO 10
  $('ver-codigo').setAttribute('aria-pressed', String(verCodigo)); // PASO 10
  $('codigo').hidden = !verCodigo; // PASO 10
  $('pagina-compu').hidden = verCodigo; // PASO 10
  pintar(); // PASO 10
}); // PASO 10

abrir(actual);
