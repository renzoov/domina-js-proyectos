// vista.ts: dibuja la lista de socios, los filtros y la ficha del elegido. No cambia datos: recibe
// las filas y las muestra. Los cambios los hace main.ts.

import type { Fila } from './socios';

/** Crea un elemento con su clase y su texto (el texto siempre con textContent: viene de un archivo) */
export function crear<K extends keyof HTMLElementTagNameMap>(etiqueta: K, clase = '', texto = ''): HTMLElementTagNameMap[K] {
  const el = document.createElement(etiqueta);
  if (clase) el.className = clase;
  if (texto) el.textContent = texto;
  return el;
}

/** 2384 → «2.384» */
export const formato = (n: number): string => n.toLocaleString('es-ES', { useGrouping: 'always' });

// PASO 6: la lista de socios
// Cada socio es un botón con su foto (o sus iniciales, si el CSV no trae foto), su nombre y, debajo,
// su correo o, si tiene errores, el primero, en rosado. El elegido lleva aria-current. Todo el texto
// entra con textContent: viene de un archivo, y un nombre podría traer HTML.
// Son miles de botones: content-visibility (en el CSS) hace que el navegador no dibuje los que no se ven.
import { CAMPOS } from './esquema';

const iniciales = (nombre: string): string =>
  nombre.split(/[\s,]+/).filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join('') || '?';

/** La foto del socio, o un círculo con sus iniciales, de un color que sale de su número de línea */
export function avatar(fila: Fila, clase = 'av'): HTMLElement {
  if (fila.foto) {
    const img = crear('img', clase);
    img.src = `fotos/${fila.foto}`;
    img.alt = '';
    img.loading = 'lazy';
    return img;
  }
  const letras = crear('span', `${clase} letras`, iniciales(fila.crudo.nombre));
  letras.style.setProperty('--tono', String((fila.linea * 47) % 360));
  letras.setAttribute('aria-hidden', 'true');
  return letras;
}

export const primerError = (fila: Fila): string | undefined => CAMPOS.map((c) => fila.errores[c]).find(Boolean);

export function pintarLista(ul: HTMLElement, filas: Fila[], elegida: string | null): void {
  ul.replaceChildren(
    ...filas.map((fila) => {
      const error = primerError(fila);
      const boton = crear('button', error ? 'socio mal' : 'socio');
      boton.type = 'button';
      boton.dataset.id = fila.id;
      if (fila.id === elegida) boton.setAttribute('aria-current', 'true');
      const texto = crear('span', 'txt');
      texto.append(crear('b', '', fila.crudo.nombre.trim() || 'Sin nombre'), crear('span', '', error ?? fila.crudo.correo));
      boton.append(avatar(fila), texto);
      if (error) boton.append(crear('span', 'alerta', '!'), crear('span', 'sr-only', ' (tiene errores)'));
      const li = crear('li');
      li.append(boton);
      return li;
    }),
  );
  if (!filas.length) ul.append(crear('li', 'vacia', 'No hay socios que mostrar'));
}
// FIN PASO 6


// PASO 7: filtros y búsqueda
// filtrar() deja las filas del filtro elegido (todas, las listas, las que tienen errores, o las que
// tienen un error en un campo) y, entre esas, las que coinciden con la búsqueda, sin importar las
// tildes ni las mayúsculas: «nunez» encuentra a Núñez. pintarFiltros marca el botón activo con aria-pressed.
import type { Campo } from './esquema';

export type Filtro = 'todas' | 'listas' | 'errores' | Campo;

const comparable = (texto: string) => texto.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();

export function filtrar(filas: Fila[], filtro: Filtro, busqueda: string): Fila[] {
  const q = comparable(busqueda.trim());
  return filas.filter((f) => {
    if (f.descartada) return false;
    if (filtro === 'listas' && !f.socio) return false;
    if (filtro === 'errores' && f.socio) return false;
    if (filtro !== 'todas' && filtro !== 'listas' && filtro !== 'errores' && !f.errores[filtro]) return false;
    return !q || comparable(`${f.crudo.nombre} ${f.crudo.correo}`).includes(q);
  });
}

export function pintarFiltros(nav: HTMLElement, filtro: Filtro): void {
  nav.querySelectorAll<HTMLElement>('[data-filtro]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.filtro === filtro)));
}
// FIN PASO 7


// PASO 8: la ficha de un socio
// A la derecha, el socio elegido: su foto, un aviso con lo que hay que corregir, un campo por dato
// (el que tiene error, marcado, con su mensaje debajo y aria-invalid), la fila tal como vino en el
// archivo, con la celda mala resaltada, y sus ids: el v7 de la fila, con la hora que trae adentro,
// al lado de uno de crypto.randomUUID(), que no dice nada. Sin socio elegido, un resumen.
import { ETIQUETAS } from './esquema';
import { fechaDeId, idAlAzar } from './ids';
import type { Cuentas } from './socios';

const COLUMNA_DE_CAMPO: Record<string, Campo> = { nombre: 'nombre', correo: 'correo', telefono: 'telefono', fecha: 'fecha' };
const hora = new Intl.DateTimeFormat('es', { dateStyle: 'long', timeStyle: 'medium' });

function boton(texto: string, clase: string, accion: string, tipo: 'button' | 'submit' = 'button'): HTMLButtonElement {
  const b = crear('button', clase, texto);
  b.type = tipo;
  b.dataset.accion = accion;
  return b;
}

function resumenSinFicha(ficha: HTMLElement, cuentas: Cuentas): void {
  const caja = crear('div', 'resumen');
  caja.append(
    crear('h2', '', 'Elige un socio'),
    crear('p', '', `De los ${formato(cuentas.todas)} socios, ${formato(cuentas.listas)} están listos y ${formato(cuentas.conErrores)} tienen algo que corregir.`),
  );
  if (cuentas.conErrores) caja.append(boton('Ir al primer error', 'p', 'primer-error'));
  ficha.replaceChildren(caja);
}

export function pintarFicha(ficha: HTMLElement, fila: Fila | null, cuentas: Cuentas, archivo: string): void {
  if (!fila) return resumenSinFicha(ficha, cuentas);
  const errores = CAMPOS.filter((c) => fila.errores[c]);

  const cab = crear('header', 'cab');
  const nombre = crear('div');
  nombre.append(crear('h2', '', fila.crudo.nombre.trim() || 'Sin nombre'), crear('p', 'linea', `línea ${fila.linea} de ${archivo}`));
  cab.append(avatar(fila, 'grande'), nombre, boton('Volver a la lista', 's volver', 'cerrar'));

  const aviso = errores.length
    ? crear('p', 'aviso mal', `${errores.length === 1 ? 'Hay 1 dato' : `Hay ${errores.length} datos`} para corregir. Corrígelos y la fila pasa a «Listos».`)
    : crear('p', 'aviso ok', 'Esta fila está lista: sale en el CSV limpio.');

  const form = crear('form', 'campos');
  form.id = 'form-ficha';
  form.noValidate = true;
  for (const campo of CAMPOS) {
    const label = crear('label');
    const input = crear('input');
    input.name = campo;
    input.value = fila.crudo[campo];
    input.autocomplete = 'off';
    label.append(crear('span', '', ETIQUETAS[campo]), input);
    const error = fila.errores[campo];
    if (error) {
      input.setAttribute('aria-invalid', 'true');
      input.setAttribute('aria-describedby', `error-${campo}`);
      const msg = crear('small', '', error);
      msg.id = `error-${campo}`;
      label.append(msg);
    }
    form.append(label);
  }
  const acciones = crear('div', 'acc');
  acciones.append(boton(errores.length ? 'Guardar y siguiente error' : 'Guardar cambios', 'p', 'guardar', 'submit'), boton('Descartar fila', 's', 'descartar'));
  form.append(acciones);

  const original = crear('div', 'original');
  const codigo = crear('code');
  fila.celdas.forEach(({ columna, valor }, i) => {
    if (i) codigo.append(',');
    const campo = COLUMNA_DE_CAMPO[columna];
    const texto = /[",\n]/.test(valor) ? `"${valor.replaceAll('"', '""')}"` : valor;
    codigo.append(campo && fila.errores[campo] ? crear('mark', '', texto || '(vacío)') : texto);
  });
  original.append(crear('b', '', `Así vino en ${archivo} · línea ${fila.linea}`), codigo);

  const ids = crear('div', 'ids');
  const v7 = crear('div', 'id');
  v7.append(crear('b', '', 'uuid v7 · el de esta fila'), crear('code', '', fila.id), crear('small', '', `Trae la hora adentro: ${hora.format(fechaDeId(fila.id))}.`));
  const v4 = crear('div', 'id');
  v4.append(crear('b', '', 'crypto.randomUUID()'), crear('code', '', idAlAzar()), crear('small', '', 'Todo al azar: no dice cuándo se creó.'));
  ids.append(v7, v4);

  ficha.replaceChildren(cab, aviso, form, original, ids);
}
// FIN PASO 8
