// main.ts: arranca Chamba. Junta las piezas de los otros archivos: lee los tableros, los dibuja
// y escucha lo que hace la persona. Desde el paso 4, cada paso le agrega unas líneas.
import './estilos.css';
import './componentes/chamba-tarea'; // registra <chamba-tarea> (paso 3)

// ARRANQUE (desde el PASO 4): cargar los tableros, dibujarlos y escuchar a la persona
import type { Tablero } from './tipos';
import { tablerosDeEjemplo } from './semilla';
import { pintarFilas, pintarPestanas, resumen } from './vista';
import { pintarDetalle } from './vista'; // PASO 5
import { agregar, borrar, editar, ErrorDeMovida, marcar, mover, posicionDe, type Nueva } from './tablero'; // PASO 6
import { COLUMNAS, type ColumnaId, type Etiqueta, type PersonaId, type Tarea } from './tipos'; // PASO 6
import { guardarTablero, leerTableros } from './almacen'; // PASO 7
import { activarArrastre } from './arrastre'; // PASO 8
import { activarTeclado } from './arrastre'; // PASO 9
import { Historial } from './tablero'; // PASO 10
import { leerTablero as leerGuardado } from './almacen'; // PASO 11
import { alCambiarEnOtra, avisarCambio } from './sincronia'; // PASO 11
import { ErrorDeArchivo, exportar, leerTablero } from './archivo'; // PASO 12

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const filas = $('filas');
const buscar = $<HTMLInputElement>('buscar');

let tableros: Tablero[] = tablerosDeEjemplo();
const guardados = await leerTableros(); // PASO 7
// Primero el que viene antes: getAll() los devuelve ordenados por id, no por fecha // PASO 7
if (guardados.length) tableros = guardados.sort((a, b) => a.fecha.localeCompare(b.fecha)); // PASO 7
else for (const t of tableros) await guardarTablero(t); // PASO 7
let actual = tableros[0].id;
let filtro = '';
let seleccion: string | null = null; // PASO 5
const historial = new Historial(); // PASO 10
let sinRed = 0; // PASO 13

const tablero = (): Tablero => tableros.find((t) => t.id === actual) ?? tableros[0];

function pintar(): void {
  const ahora = Date.now();
  const foco = recordarFoco(); // PASO 5
  pintarPestanas($('pestanas'), tableros, actual);
  pintarFilas(filas, tablero(), ahora, filtro);
  $('resumen').textContent = resumen(tablero(), ahora);
  const elegida = tablero().tareas.find((t) => t.id === seleccion); // PASO 5
  if (elegida) filas.querySelector(`chamba-tarea[data-id="${CSS.escape(elegida.id)}"]`)?.classList.add('elegida'); // PASO 5
  pintarDetalle($('panel'), tablero(), elegida, ahora); // PASO 5
  $('panel').classList.toggle('abierto', Boolean(elegida)); // PASO 5
  $<HTMLButtonElement>('deshacer').disabled = !historial.puedeDeshacer; // PASO 10
  $<HTMLButtonElement>('rehacer').disabled = !historial.puedeRehacer; // PASO 10
  if (foco) (document.querySelector<HTMLElement>(foco) ?? filas.querySelector<HTMLElement>(`[data-id="${CSS.escape(seleccion ?? '')}"]`))?.focus(); // PASO 5
}

$('pestanas').addEventListener('click', (e) => {
  const boton = (e.target as HTMLElement).closest<HTMLElement>('[data-tablero]');
  if (!boton) return;
  actual = boton.dataset.tablero!;
  seleccion = null; // PASO 5
  historial.vaciar(); // PASO 10
  pintar();
});

buscar.addEventListener('input', () => {
  filtro = buscar.value;
  pintar();
});

// Para no perder el foco al volver a dibujar: qué tarjeta o qué control lo tenía // PASO 5
function recordarFoco(): string | null { // PASO 5
  const activo = document.activeElement as HTMLElement | null; // PASO 5
  const tarjeta = activo?.closest<HTMLElement>('chamba-tarea'); // PASO 5
  if (tarjeta) return `chamba-tarea[data-id="${CSS.escape(tarjeta.dataset.id!)}"]`; // PASO 5
  if (!activo?.closest('#panel') || !activo.dataset.accion) return null; // PASO 5
  return `#panel [data-accion="${activo.dataset.accion}"]${activo.dataset.item ? `[data-item="${activo.dataset.item}"]` : ''}`; // PASO 5
} // PASO 5

function elegir(id: string | null): void { // PASO 5
  seleccion = id === seleccion ? null : id; // PASO 5
  pintar(); // PASO 5
} // PASO 5

filas.addEventListener('click', (e) => { // PASO 5
  const tarjeta = (e.target as HTMLElement).closest<HTMLElement>('chamba-tarea'); // PASO 5
  if (tarjeta) elegir(tarjeta.dataset.id!); // PASO 5
}); // PASO 5

filas.addEventListener('keydown', (e) => { // PASO 5
  const tarjeta = (e.target as HTMLElement).closest<HTMLElement>('chamba-tarea'); // PASO 5
  if (tarjeta && e.key === 'Enter' && !tarjeta.classList.contains('tomada')) elegir(tarjeta.dataset.id!); // PASO 5
}); // PASO 5

$('panel').addEventListener('click', (e) => { // PASO 5
  const boton = (e.target as HTMLElement).closest<HTMLElement>('button[data-accion]'); // PASO 5
  if (!boton || !seleccion) return; // PASO 5
  const id = seleccion; // PASO 5
  if (boton.dataset.accion === 'cerrar') { // PASO 5
    elegir(null); // PASO 5
    filas.querySelector<HTMLElement>(`[data-id="${CSS.escape(id)}"]`)?.focus(); // PASO 5
  } // PASO 5
  const orden = COLUMNAS.map((c) => c.id); // PASO 6
  const columna = tablero().tareas.find((t) => t.id === id)?.columna; // PASO 6
  if (boton.dataset.accion === 'avanzar' && columna) moverTarea(id, orden[orden.indexOf(columna) + 1], Infinity); // PASO 6
  if (boton.dataset.accion === 'editar') abrirFormulario(tablero().tareas.find((t) => t.id === id)); // PASO 6
  if (boton.dataset.accion === 'borrar') borrarTarea(id, boton); // PASO 6
}); // PASO 5

// Un aviso que aparece abajo unos segundos (y el lector de pantalla lo lee: role="status") // PASO 6
let avisoTiempo = 0; // PASO 6
function avisar(texto: string): void { // PASO 6
  const aviso = $('aviso'); // PASO 6
  aviso.textContent = texto; // PASO 6
  aviso.classList.add('ver'); // PASO 6
  clearTimeout(avisoTiempo); // PASO 6
  avisoTiempo = window.setTimeout(() => aviso.classList.remove('ver'), 3500); // PASO 6
} // PASO 6

// Pone un tablero nuevo en lugar del de antes (y lo guarda); cambiar() además lo anota para deshacer // PASO 6
function poner(nuevo: Tablero): void { // PASO 6
  tableros = tableros.map((t) => (t.id === nuevo.id ? nuevo : t)); // PASO 6
  pintar(); // PASO 6
  void guardar(nuevo); // PASO 7
} // PASO 6

function cambiar(nuevo: Tablero): void { // PASO 6
  historial.hacer(tablero()); // PASO 10
  poner(nuevo); // PASO 6
} // PASO 6

function moverTarea(id: string, columna: ColumnaId, posicion: number): boolean { // PASO 6
  const tarea = tablero().tareas.find((t) => t.id === id); // PASO 6
  if (tarea?.columna === columna && posicionDe(tablero(), id) === posicion) return true; // PASO 6
  try { // PASO 6
    cambiar(mover(tablero(), id, columna, posicion, Date.now())); // PASO 6
    return true; // PASO 6
  } catch (error) { // PASO 6
    if (!(error instanceof ErrorDeMovida)) throw error; // PASO 6
    avisar(error.message); // PASO 6
    return false; // PASO 6
  } // PASO 6
} // PASO 6

$('panel').addEventListener('change', (e) => { // PASO 6
  const control = e.target as HTMLInputElement | HTMLSelectElement; // PASO 6
  if (!seleccion) return; // PASO 6
  if (control.dataset.accion === 'item') cambiar(marcar(tablero(), seleccion, Number(control.dataset.item), (control as HTMLInputElement).checked)); // PASO 6
  if (control.dataset.accion === 'mover') moverTarea(seleccion, control.value as ColumnaId, Infinity); // PASO 6
}); // PASO 6

// Borrar pregunta en el mismo botón: el primer clic lo pone en rojo («Sí, borrarla»), el segundo borra // PASO 6
function borrarTarea(id: string, boton: HTMLElement): void { // PASO 6
  if (!boton.classList.contains('seguro')) { // PASO 6
    boton.classList.add('seguro'); // PASO 6
    boton.textContent = 'Sí, borrarla'; // PASO 6
    return; // PASO 6
  } // PASO 6
  // La tarjeta de al lado se queda con el foco, para seguir con el teclado donde estabas // PASO 6
  const tarjeta = filas.querySelector<HTMLElement>(`chamba-tarea[data-id="${CSS.escape(id)}"]`); // PASO 6
  const vecina = (tarjeta?.nextElementSibling ?? tarjeta?.previousElementSibling) as HTMLElement | null; // PASO 6
  const titulo = tablero().tareas.find((t) => t.id === id)?.titulo; // PASO 6
  seleccion = null; // PASO 6
  cambiar(borrar(tablero(), id)); // PASO 6
  avisar(`Borraste «${titulo}»`); // PASO 6
  const foco = vecina?.dataset.id && filas.querySelector<HTMLElement>(`[data-id="${CSS.escape(vecina.dataset.id)}"]`); // PASO 6
  (foco || buscar).focus(); // PASO 6
} // PASO 6

// El mismo diálogo sirve para crear una tarea y para editarla: editando dice cuál // PASO 6
const dialogo = $<HTMLDialogElement>('dialogo-nueva'); // PASO 6
const form = $<HTMLFormElement>('form-nueva'); // PASO 6
let editando: string | null = null; // PASO 6
function abrirFormulario(tarea?: Tarea): void { // PASO 6
  editando = tarea?.id ?? null; // PASO 6
  form.reset(); // PASO 6
  $('dn-t').textContent = tarea ? `Editar ${tarea.id}` : 'Nueva tarea'; // PASO 6
  $('enviar-nueva').textContent = tarea ? 'Guardar cambios' : 'Agregar a Ideas'; // PASO 6
  if (tarea) { // PASO 6
    const campo = (nombre: string) => form.elements.namedItem(nombre) as HTMLInputElement | HTMLSelectElement; // PASO 6
    campo('titulo').value = tarea.titulo; // PASO 6
    campo('etiqueta').value = tarea.etiqueta; // PASO 6
    campo('persona').value = tarea.persona ?? ''; // PASO 6
    campo('vence').value = tarea.vence ?? ''; // PASO 6
  } // PASO 6
  dialogo.showModal(); // PASO 6
} // PASO 6
$('nueva').addEventListener('click', () => abrirFormulario()); // PASO 6
$('cancelar-nueva').addEventListener('click', () => dialogo.close()); // PASO 6
// Al cerrar, el foco vuelve al botón que abrió el diálogo; si era «Editar», pintar() lo reemplazó // PASO 6
dialogo.addEventListener('close', () => { // PASO 6
  if (editando) $('panel').querySelector<HTMLElement>('[data-accion="editar"]')?.focus(); // PASO 6
}); // PASO 6
form.addEventListener('submit', (e) => { // PASO 6
  const datos = new FormData(form); // PASO 6
  const titulo = String(datos.get('titulo')).trim(); // PASO 6
  if (!titulo) return e.preventDefault(); // PASO 6
  const nueva: Nueva = { // PASO 6
    titulo, // PASO 6
    etiqueta: datos.get('etiqueta') as Etiqueta, // PASO 6
    persona: (datos.get('persona') || null) as PersonaId | null, // PASO 6
    vence: String(datos.get('vence')) || null, // PASO 6
  }; // PASO 6
  if (editando) cambiar(editar(tablero(), editando, nueva)); // PASO 6
  else cambiar(agregar(tablero(), nueva, Date.now())); // PASO 6
}); // PASO 6

async function guardar(t: Tablero): Promise<void> { // PASO 7
  await guardarTablero(t); // PASO 7
  avisarCambio(t.id); // PASO 11
  if (!navigator.onLine) sinRed++; // PASO 13
  pintarConexion(); // PASO 13
} // PASO 7

activarArrastre(filas, moverTarea); // PASO 8

function anunciar(texto: string): void { // PASO 9
  $('voz').textContent = texto; // PASO 9
} // PASO 9
activarTeclado(filas, tablero, moverTarea, anunciar); // PASO 9

function deshacer(): void { // PASO 10
  const antes = historial.deshacer(tablero()); // PASO 10
  if (!antes) return; // PASO 10
  poner(antes); // PASO 10
  avisar('Deshiciste el último cambio'); // PASO 10
} // PASO 10

function rehacer(): void { // PASO 10
  const despues = historial.rehacer(tablero()); // PASO 10
  if (!despues) return; // PASO 10
  poner(despues); // PASO 10
  avisar('Volviste a hacer el cambio'); // PASO 10
} // PASO 10

$('deshacer').addEventListener('click', deshacer); // PASO 10
$('rehacer').addEventListener('click', rehacer); // PASO 10
document.addEventListener('keydown', (e) => { // PASO 10
  if (!(e.ctrlKey || e.metaKey) || e.key.toLowerCase() !== 'z') return; // PASO 10
  // En un campo de texto, Ctrl+Z deshace lo que escribiste: ese es del navegador // PASO 10
  if (e.target instanceof Element && e.target.closest('input, select, dialog')) return; // PASO 10
  e.preventDefault(); // PASO 10
  if (e.shiftKey) rehacer(); // PASO 10
  else deshacer(); // PASO 10
}); // PASO 10

alCambiarEnOtra(async (id) => { // PASO 11
  const nuevo = await leerGuardado(id); // PASO 11
  if (!nuevo) return; // PASO 11
  const existe = tableros.some((t) => t.id === id); // PASO 11
  tableros = existe ? tableros.map((t) => (t.id === id ? nuevo : t)) : [...tableros, nuevo]; // PASO 11
  if (id === actual) historial.vaciar(); // PASO 11
  pintar(); // PASO 11
}); // PASO 11

$('exportar').addEventListener('click', () => exportar(tablero())); // PASO 12
$<HTMLInputElement>('importar').addEventListener('change', async (e) => { // PASO 12
  const input = e.target as HTMLInputElement; // PASO 12
  const archivo = input.files?.[0]; // PASO 12
  input.value = ''; // PASO 12
  if (!archivo) return; // PASO 12
  try { // PASO 12
    const nuevo = leerTablero(await archivo.text()); // PASO 12
    // Si ya hay uno con ese id, entra como copia: importar nunca pisa lo que tienes // PASO 12
    if (tableros.some((t) => t.id === nuevo.id)) { // PASO 12
      nuevo.id = `${nuevo.id}-${Date.now().toString(36)}`; // PASO 12
      nuevo.nombre += ' (copia)'; // PASO 12
    } // PASO 12
    tableros = [...tableros, nuevo]; // PASO 12
    actual = nuevo.id; // PASO 12
    seleccion = null; // PASO 12
    historial.vaciar(); // PASO 12
    await guardar(nuevo); // PASO 12
    pintar(); // PASO 12
    avisar(`Importaste «${nuevo.nombre}»`); // PASO 12
  } catch (error) { // PASO 12
    if (!(error instanceof ErrorDeArchivo)) throw error; // PASO 12
    avisar(`No se pudo importar: ${error.message}`); // PASO 12
  } // PASO 12
}); // PASO 12

function pintarConexion(): void { // PASO 13
  const conexion = $('conexion'); // PASO 13
  const cambios = sinRed === 1 ? '1 cambio' : `${sinRed} cambios`; // PASO 13
  conexion.className = navigator.onLine ? 'conexion en-linea' : 'conexion sin-red'; // PASO 13
  conexion.textContent = navigator.onLine ? 'En línea' : 'Sin conexión'; // PASO 13
  $('guardado').textContent = navigator.onLine ? 'Todo se guarda en este equipo' : `Todo se guarda en este equipo · ${cambios} desde que se cortó`; // PASO 13
} // PASO 13
addEventListener('online', () => { // PASO 13
  sinRed = 0; // PASO 13
  pintarConexion(); // PASO 13
}); // PASO 13
addEventListener('offline', pintarConexion); // PASO 13
pintarConexion(); // PASO 13
// Solo en la versión armada (npm run build): en npm run dev, la caché te mostraría código viejo // PASO 13
if ('serviceWorker' in navigator && import.meta.env.PROD) navigator.serviceWorker.register('./sw.js'); // PASO 13

pintar();
