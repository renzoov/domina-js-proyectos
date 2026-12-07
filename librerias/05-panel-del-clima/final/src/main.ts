// main.ts: arranca el panel. Junta las piezas de los otros archivos: pide el pronóstico de dos ciudades,
// lo muestra en los gráficos y en la lista, y decide qué pasa con cada cambio. Desde el paso 5, cada paso
// le agrega unas líneas.
import './estilos.css';

// ARRANQUE (desde el PASO 5): dos gráficos, con la lluvia de Cusco y de Tokio, pedida con axios
import { porId, type Ciudad } from './ciudades';
import { aDias } from './clima';
import { pedirConAxios, type Opciones } from './api';
import { crearGrafico, mostrar, type Grafico } from './graficos';
import { lluvia, pintarDias, pintarRespuesta } from './vista'; // PASO 6
import { CIUDADES } from './ciudades'; // PASO 7
import { crearTurnos } from './api'; // PASO 7
import { pedirConFetch } from './api'; // PASO 8
import type { Via } from './clima'; // PASO 8
import { pintarPeticion } from './vista'; // PASO 8
import { pintarAviso } from './vista'; // PASO 9
import { CLAVE, leerPreferencias } from './clima'; // PASO 10

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const principal = crearGrafico($<HTMLCanvasElement>('g-principal'));
const comparado = crearGrafico($<HTMLCanvasElement>('g-comparar'));
let elegida = porId('cusco');
let otra = porId('tokio');
let pedir = pedirConAxios;
let via: Via = 'axios'; // PASO 8
const preferencias = leerPreferencias(localStorage); // PASO 10
elegida = porId(preferencias.ciudad); // PASO 10
otra = porId(preferencias.comparar); // PASO 10
via = preferencias.via; // PASO 10
pedir = via === 'fetch' ? pedirConFetch : pedirConAxios; // PASO 10
$<HTMLInputElement>(`via-${via}`).checked = true; // PASO 10
const guardarPreferencias = () => localStorage.setItem(CLAVE, JSON.stringify({ ciudad: elegida.id, comparar: otra.id, via })); // PASO 10

/** Pide el pronóstico de una ciudad y lo muestra en un gráfico. Devuelve los días y la respuesta */
async function mostrarEn(grafico: Grafico, ciudad: Ciudad, opciones: Opciones) {
  const respuesta = await pedir(ciudad, opciones);
  const dias = aDias(respuesta.pronostico);
  mostrar(grafico, ciudad.nombre, dias);
  return { dias, respuesta };
}

const nuevoTurno = crearTurnos(); // PASO 7
/** El error de un pedido que falló, o null si salió bien */ // PASO 9
const fallo = (r: PromiseSettledResult<unknown>) => (r.status === 'rejected' ? (r.reason as Error) : null); // PASO 9

// Las dos ciudades a la vez. Promise.allSettled espera a los dos pedidos aunque uno falle, y dice qué
// pasó con cada uno (Promise.all, en cambio, falla entero apenas falla uno)
async function cargar(): Promise<void> {
  const opciones: Opciones = {};
  opciones.senal = nuevoTurno(); // PASO 7
  const ensayo = $<HTMLSelectElement>('ensayo').value; // PASO 9
  if (ensayo === 'tiempo') opciones.tiempo = 1; // PASO 9
  if (ensayo === 'dias') opciones.dias = 30; // PASO 9
  $('t-principal').textContent = elegida.nombre; // PASO 7
  $('panel').setAttribute('aria-busy', 'true'); // PASO 7
  const resultados = await Promise.allSettled([mostrarEn(principal, elegida, opciones), mostrarEn(comparado, otra, opciones)]);
  if (opciones.senal?.aborted) return; // PASO 7
  $('panel').setAttribute('aria-busy', 'false'); // PASO 7
  const [uno] = resultados; // PASO 6
  const dias = uno.status === 'fulfilled' ? uno.value.dias : []; // PASO 6
  pintarRespuesta(dias); // PASO 6
  pintarDias(dias); // PASO 6
  lluvia(dias[0]?.probabilidad ?? 0); // PASO 6
  if (uno.status === 'fulfilled') pintarPeticion(via, uno.value.respuesta); // PASO 8
  pintarAviso('principal', fallo(uno)); // PASO 9
  pintarAviso('comparar', fallo(resultados[1])); // PASO 9
}

// Elegir las ciudades: las opciones salen de la lista, y cada cambio vuelve a pedir // PASO 7
const selCiudad = $<HTMLSelectElement>('ciudad'); // PASO 7
const selComparar = $<HTMLSelectElement>('comparar'); // PASO 7
for (const s of [selCiudad, selComparar]) s.append(...CIUDADES.map((c) => new Option(c.nombre, c.id))); // PASO 7
selCiudad.value = elegida.id; // PASO 7
selComparar.value = otra.id; // PASO 7
selCiudad.addEventListener('change', () => { // PASO 7
  elegida = porId(selCiudad.value); // PASO 7
  guardarPreferencias(); // PASO 10
  cargar(); // PASO 7
}); // PASO 7
selComparar.addEventListener('change', () => { // PASO 7
  otra = porId(selComparar.value); // PASO 7
  guardarPreferencias(); // PASO 10
  cargar(); // PASO 7
}); // PASO 7

// fetch o axios: otra función para pedir, y se vuelve a pedir // PASO 8
$('via').addEventListener('change', (e) => { // PASO 8
  via = (e.target as HTMLInputElement).value as Via; // PASO 8
  pedir = via === 'fetch' ? pedirConFetch : pedirConAxios; // PASO 8
  guardarPreferencias(); // PASO 10
  cargar(); // PASO 8
}); // PASO 8

// Ensayar un error, y reintentar // PASO 9
$('ensayo').addEventListener('change', cargar); // PASO 9
document.querySelectorAll('.reintentar').forEach((b) => b.addEventListener('click', cargar)); // PASO 9

cargar();
