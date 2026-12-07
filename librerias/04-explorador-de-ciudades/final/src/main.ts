// main.ts: arranca el explorador. Junta las piezas de los otros archivos: el mapa, el buscador y las
// favoritas, y decide qué pasa con cada tecla y cada clic. Desde el paso 4, cada paso le agrega unas líneas.
import 'leaflet/dist/leaflet.css';
import './estilos.css';

// ARRANQUE (desde el PASO 4): el mapa del mundo
import { crearMapa } from './mapa';
import { CIUDADES } from './ciudades'; // PASO 5
import { buscar, crearBuscador, type Resultado } from './buscador'; // PASO 5
import { pintarResultados } from './vista'; // PASO 5
import { capa, marcador, volarA } from './mapa'; // PASO 6
import { explicar } from './buscador'; // PASO 6
import type { Ciudad } from './ciudades'; // PASO 6
import { pintarFicha } from './vista'; // PASO 6
import { INICIALES } from './ciudades'; // PASO 8
import { abrir, guardar, listar, quitar, type Favorita } from './favoritas'; // PASO 8
import { marcarGuardada, pintarFavoritas } from './vista'; // PASO 8
import { pintarCapo } from './vista'; // PASO 9
import { CLAVE, UMBRALES, leerTolerancia, type Tolerancia } from './buscador'; // PASO 10

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const mapa = crearMapa($('mapa'));

const campo = $<HTMLInputElement>('buscar'); // PASO 5
let fuse = crearBuscador(CIUDADES); // PASO 5
let resultados: Resultado[] = []; // PASO 5
let activo = -1; // PASO 5
let tolerancia: Tolerancia = leerTolerancia(localStorage); // PASO 10
fuse = crearBuscador(CIUDADES, UMBRALES[tolerancia]); // PASO 10

/** «1 favorita», «3 favoritas» */ // PASO 9
const cuantas = (n: number, palabra: string) => `${n} ${palabra}${n === 1 ? '' : 's'}`; // PASO 9
/** Los milisegundos desde `inicio`, con una coma: «0,3 ms» */ // PASO 9
const ms = (inicio: number) => `${(performance.now() - inicio).toLocaleString('es', { maximumFractionDigits: 1 })} ms`; // PASO 9

// Buscar con cada letra que se escribe, y mostrar los resultados con el primero marcado // PASO 5
function buscarAhora(): void { // PASO 5
  const inicio = performance.now(); // PASO 9
  resultados = buscar(fuse, campo.value); // PASO 5
  if (campo.value.trim()) pintarCapo('fuse', `fuse.search('${campo.value.trim()}')`, `${cuantas(resultados.length, 'resultado')} · ${ms(inicio)}`); // PASO 9
  activo = resultados.length ? 0 : -1; // PASO 5
  pintarResultados(resultados, activo); // PASO 5
} // PASO 5
campo.addEventListener('input', buscarAhora); // PASO 5

// Elegir una ciudad: cerrar la lista, marcarla en el mapa, volar hasta ella y mostrar su ficha // PASO 6
const capaElegida = capa(mapa); // PASO 6
let elegida: Ciudad | null = null; // PASO 6
function elegir(ciudad: Ciudad, nota: string): void { // PASO 6
  elegida = ciudad; // PASO 6
  resultados = []; // PASO 6
  activo = -1; // PASO 6
  pintarResultados(resultados, activo); // PASO 6
  capaElegida.clearLayers(); // PASO 6
  marcador(ciudad, 'elegida').addTo(capaElegida); // PASO 6
  volarA(mapa, ciudad); // PASO 6
  pintarFicha(ciudad, nota); // PASO 6
  marcarGuardada(favoritas.some((f) => f.id === ciudad.id)); // PASO 8
} // PASO 6

// El teclado en el buscador: flechas para marcar, Enter para elegir, Escape para cerrar // PASO 6
campo.addEventListener('keydown', (e) => { // PASO 6
  if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && resultados.length) { // PASO 6
    e.preventDefault(); // PASO 6
    activo = (activo + (e.key === 'ArrowDown' ? 1 : -1) + resultados.length) % resultados.length; // PASO 6
    pintarResultados(resultados, activo); // PASO 6
  } else if (e.key === 'Enter') { // PASO 6
    e.preventDefault(); // PASO 6
    if (resultados[activo]) elegir(resultados[activo].ciudad, explicar(campo.value, resultados[activo])); // PASO 6
  } else if (e.key === 'Escape') { // PASO 6
    resultados = []; // PASO 6
    pintarResultados(resultados, -1); // PASO 6
  } // PASO 6
}); // PASO 6
// Con el mouse: mousedown sin su comportamiento normal, para que el foco no se vaya del campo // PASO 6
$('resultados').addEventListener('mousedown', (e) => e.preventDefault()); // PASO 6
$('resultados').addEventListener('click', (e) => { // PASO 6
  const id = (e.target as Element).closest<HTMLElement>('.resultado')?.dataset.id; // PASO 6
  const r = resultados.find((x) => x.ciudad.id === id); // PASO 6
  if (r) elegir(r.ciudad, explicar(campo.value, r)); // PASO 6
}); // PASO 6

// Las favoritas: en IndexedDB, en la lista de abajo y en el mapa // PASO 8
const db = await abrir('explorador', INICIALES); // PASO 8
let favoritas: Favorita[] = await listar(db); // PASO 8
const capaFavoritas = capa(mapa); // PASO 8
function mostrarFavoritas(): void { // PASO 8
  pintarFavoritas(favoritas); // PASO 8
  capaFavoritas.clearLayers(); // PASO 8
  favoritas.forEach((f) => marcador(f, 'favorita').addTo(capaFavoritas)); // PASO 8
  if (elegida) marcarGuardada(favoritas.some((f) => f.id === elegida!.id)); // PASO 8
} // PASO 8
mostrarFavoritas(); // PASO 8
pintarCapo('idb', "db.getAllFromIndex('favoritas', 'guardada')", `${cuantas(favoritas.length, 'favorita')} en IndexedDB`); // PASO 9

async function guardarOQuitar(ciudad: Ciudad): Promise<void> { // PASO 8
  const ya = favoritas.some((f) => f.id === ciudad.id); // PASO 8
  const inicio = performance.now(); // PASO 9
  if (ya) await quitar(db, ciudad.id); // PASO 8
  else await guardar(db, ciudad); // PASO 8
  favoritas = await listar(db); // PASO 8
  mostrarFavoritas(); // PASO 8
  pintarCapo('idb', ya ? `db.delete('favoritas', '${ciudad.id}')` : `db.put('favoritas', { id: '${ciudad.id}', … })`, `${cuantas(favoritas.length, 'favorita')} · ${ms(inicio)}`); // PASO 9
} // PASO 8
$('guardar').addEventListener('click', () => { // PASO 8
  if (elegida) guardarOQuitar(elegida); // PASO 8
}); // PASO 8
$('favoritas').addEventListener('click', async (e) => { // PASO 8
  const boton = (e.target as Element).closest('button'); // PASO 8
  const ciudad = CIUDADES.find((c) => c.id === boton?.closest<HTMLElement>('li')?.dataset.id); // PASO 8
  if (!boton || !ciudad) return; // PASO 8
  if (boton.classList.contains('ir')) return elegir(ciudad, ''); // PASO 8
  await guardarOQuitar(ciudad); // PASO 8
  ($('favoritas').querySelector<HTMLElement>('.ir') ?? campo).focus(); // PASO 8
}); // PASO 8

// La tolerancia: otro threshold es otro buscador. Se guarda, y se vuelve a buscar // PASO 10
$<HTMLInputElement>(`tol-${tolerancia}`).checked = true; // PASO 10
$('tolerancia').addEventListener('change', (e) => { // PASO 10
  tolerancia = (e.target as HTMLInputElement).value as Tolerancia; // PASO 10
  localStorage.setItem(CLAVE, tolerancia); // PASO 10
  fuse = crearBuscador(CIUDADES, UMBRALES[tolerancia]); // PASO 10
  if (campo.value.trim()) buscarAhora(); // PASO 10
}); // PASO 10
