// main.ts: arranca el importador. Junta las piezas de los otros archivos: lee el CSV, dibuja la
// lista y la ficha, y escucha lo que hace la persona. Desde el paso 6, cada paso le agrega unas líneas.
import './estilos.css';

// ARRANQUE (desde el PASO 6): leer el CSV de ejemplo, dibujar la lista y escuchar a la persona
import { leerCsv } from './lector';
import { contar, crearFila, type Fila } from './socios';
import { formato, pintarLista } from './vista';
import { filtrar, pintarFiltros, type Filtro } from './vista'; // PASO 7
import type { Cuentas } from './socios'; // PASO 7
import { pintarFicha } from './vista'; // PASO 8
import { CAMPOS, type Crudo } from './esquema'; // PASO 9
import { corregir, descartar, siguienteError } from './socios'; // PASO 9
import { activarSoltar, esCsv } from './lector'; // PASO 10
import { csvLimpio, descargar, nombreLimpio } from './exportar'; // PASO 11

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const lista = $('lista');
const ficha = $('ficha'); // PASO 8

let filas: Fila[] = [];
let archivo = 'socios.csv';
let leyendo = false;
let elegida: string | null = null;
let filtro: Filtro = 'todas'; // PASO 7
let busqueda = ''; // PASO 7
let alDeshacer: (() => void) | null = null; // PASO 9
let temporizador = 0;

function pintar(): void {
  const cuentas = contar(filas);
  let visibles = filas;
  visibles = filtrar(visibles, filtro, busqueda); // PASO 7
  pintarLista(lista, visibles, elegida);
  $('cuantos').textContent = leyendo ? `Leyendo ${archivo}…` : `${formato(visibles.length)} de ${formato(cuentas.todas)} socios`;
  pintarCuentas(cuentas); // PASO 7
  pintarFiltros($('filtros'), filtro); // PASO 7
  pintarFicha(ficha, filas.find((f) => f.id === elegida) ?? null, cuentas, archivo); // PASO 8
  $('app').classList.toggle('con-ficha', elegida !== null); // PASO 8
  $<HTMLButtonElement>('exportar').disabled = leyendo || !cuentas.listas; // PASO 11
}

// El anillo de la izquierda: cuántas partes del archivo leyó Papa Parse
function pintarAvance(parte: number, partes: number): void {
  $('partes').textContent = `${parte} / ${partes}`;
  $('anillo').style.setProperty('--avance', String(parte / partes));
}

// Los números de cada filtro // PASO 7
function pintarCuentas(c: Cuentas): void { // PASO 7
  const numeros: Record<string, number> = { todas: c.todas, listas: c.listas, errores: c.conErrores, ...c.porCampo }; // PASO 7
  for (const [clave, n] of Object.entries(numeros)) $(`n-${clave}`).textContent = formato(n); // PASO 7
} // PASO 7

function avisar(texto: string): void {
  $('aviso-texto').textContent = texto;
  $('deshacer').hidden = !alDeshacer; // PASO 9
  $('aviso').classList.add('visible');
  clearTimeout(temporizador);
  temporizador = window.setTimeout(() => $('aviso').classList.remove('visible'), 5000);
}

async function importar(nuevo: File): Promise<void> {
  archivo = nuevo.name;
  filas = [];
  elegida = null;
  leyendo = true;
  $('archivo-nombre').textContent = archivo;
  pintarAvance(0, 1);
  pintar();
  try {
    // Cada parte que lee Papa Parse se revisa con Zod y se dibuja: entre parte y parte, la página responde
    await leerCsv(nuevo, (leidas, avance) => {
      filas.push(...leidas.map((leida) => crearFila(leida)));
      pintarAvance(avance.parte, avance.partes);
      pintar();
    });
    avisar(`Leíste ${formato(filas.length)} filas de ${archivo}`);
  } catch {
    avisar(`No se pudo leer ${archivo}`);
  }
  leyendo = false;
  pintar();
}

function elegir(id: string | null): void {
  elegida = id;
  pintar();
  if (id) lista.querySelector<HTMLElement>(`[data-id="${CSS.escape(id)}"]`)?.focus();
  if (id) (ficha.querySelector<HTMLElement>('[aria-invalid="true"]') ?? ficha.querySelector<HTMLElement>('input'))?.focus(); // PASO 8
}

lista.addEventListener('click', (e) => {
  const boton = (e.target as HTMLElement).closest<HTMLElement>('[data-id]');
  if (boton) elegir(boton.dataset.id!);
});

$('filtros').addEventListener('click', (e) => { // PASO 7
  const boton = (e.target as HTMLElement).closest<HTMLElement>('[data-filtro]'); // PASO 7
  if (!boton) return; // PASO 7
  filtro = boton.dataset.filtro as Filtro; // PASO 7
  pintar(); // PASO 7
}); // PASO 7
$<HTMLInputElement>('buscar').addEventListener('input', (e) => { // PASO 7
  busqueda = (e.target as HTMLInputElement).value; // PASO 7
  pintar(); // PASO 7
}); // PASO 7

// Volver a la lista: el foco vuelve al socio que estaba elegido // PASO 8
function volver(): void { // PASO 8
  const id = elegida; // PASO 8
  elegir(null); // PASO 8
  lista.querySelector<HTMLElement>(`[data-id="${CSS.escape(id ?? '')}"]`)?.focus(); // PASO 8
} // PASO 8
ficha.addEventListener('click', (e) => { // PASO 8
  const accion = (e.target as HTMLElement).closest<HTMLElement>('[data-accion]')?.dataset.accion; // PASO 8
  if (accion === 'cerrar') volver(); // PASO 8
  if (accion === 'primer-error') elegir(filas.find((f) => !f.socio && !f.descartada)?.id ?? null); // PASO 8
  if (accion === 'descartar') descartarElegida(); // PASO 9
}); // PASO 8
document.addEventListener('keydown', (e) => { // PASO 8
  if (e.key === 'Escape' && elegida) volver(); // PASO 8
}); // PASO 8

// Guardar: Zod revisa otra vez lo que escribió la persona // PASO 9
ficha.addEventListener('submit', (e) => { // PASO 9
  e.preventDefault(); // PASO 9
  const datos = new FormData(e.target as HTMLFormElement); // PASO 9
  const crudo = Object.fromEntries(CAMPOS.map((c) => [c, String(datos.get(c) ?? '')])) as Crudo; // PASO 9
  const i = filas.findIndex((f) => f.id === elegida); // PASO 9
  if (i < 0) return; // PASO 9
  filas[i] = corregir(filas[i], crudo); // PASO 9
  alDeshacer = null; // PASO 9
  if (!filas[i].socio) { // PASO 9
    pintar(); // PASO 9
    ficha.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus(); // PASO 9
    return avisar('Todavía hay un dato por corregir'); // PASO 9
  } // PASO 9
  avisar(`${filas[i].socio!.nombre} quedó listo`); // PASO 9
  elegir(siguienteError(filas, filas[i].id)?.id ?? null); // PASO 9
}); // PASO 9

// Descartar: la fila sale de la lista y del CSV limpio, pero se puede deshacer // PASO 9
function descartarElegida(): void { // PASO 9
  const i = filas.findIndex((f) => f.id === elegida); // PASO 9
  if (i < 0) return; // PASO 9
  const fila = filas[i]; // PASO 9
  filas[i] = descartar(fila); // PASO 9
  alDeshacer = () => { // PASO 9
    filas[filas.findIndex((f) => f.id === fila.id)] = descartar(fila, false); // PASO 9
    elegir(fila.id); // PASO 9
  }; // PASO 9
  avisar(`Descartaste la línea ${fila.linea}: no sale en el CSV limpio`); // PASO 9
  elegir(siguienteError(filas, fila.id)?.id ?? null); // PASO 9
} // PASO 9
$('deshacer').addEventListener('click', () => { // PASO 9
  alDeshacer?.(); // PASO 9
  alDeshacer = null; // PASO 9
  $('aviso').classList.remove('visible'); // PASO 9
}); // PASO 9

// Otro archivo: elegido con el botón o soltado encima de la página // PASO 10
const rechazar = (nombre: string) => avisar(`«${nombre}» no es un CSV`); // PASO 10
$<HTMLInputElement>('elegir').addEventListener('change', (e) => { // PASO 10
  const input = e.target as HTMLInputElement; // PASO 10
  const elegido = input.files?.[0]; // PASO 10
  if (elegido && esCsv(elegido)) void importar(elegido); // PASO 10
  else if (elegido) rechazar(elegido.name); // PASO 10
  input.value = ''; // PASO 10
}); // PASO 10
activarSoltar($('app'), (soltado) => void importar(soltado), rechazar); // PASO 10

$('exportar').addEventListener('click', () => { // PASO 11
  descargar(csvLimpio(filas), nombreLimpio(archivo)); // PASO 11
  const listas = contar(filas).listas; // PASO 11
  avisar(`Bajaste ${nombreLimpio(archivo)}: ${listas === 1 ? '1 socio' : `${formato(listas)} socios`}, cada uno con su id`); // PASO 11
}); // PASO 11

// Al abrir, el CSV de ejemplo: 2.384 socios del club, 43 con algún error
fetch('socios.csv')
  .then((r) => r.blob())
  .then((blob) => importar(new File([blob], 'socios.csv', { type: 'text/csv' })));
