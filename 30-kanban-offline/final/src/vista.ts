// La vista: dibuja el tablero (las filas de pedidos) y el detalle de la tarea elegida.
// No cambia datos: recibe el tablero y lo muestra. Los cambios los hace main.ts.

import type { Tablero, Tarea } from './tipos';

// PASO 4: las filas del tablero
// Cada columna es una fila, como en la pantalla de una cocina: los pedidos entran por la izquierda.
// pintarFilas llena las cuatro filas que ya están en index.html (busca cada una por su data-columna)
// con un <chamba-tarea> por tarea, y pone el número de cada una. Si la fila tiene límite y está
// llena, lo dice. El filtro de la búsqueda deja solo las tareas cuyo título o número lo contienen.
import { ChambaTarea, crear } from './componentes/chamba-tarea';
import { COLUMNAS } from './tipos';
import { faltan } from './fechas';

export function coincide(tarea: Tarea, filtro: string): boolean {
  const f = filtro.trim().toLocaleLowerCase('es');
  return !f || `${tarea.id} ${tarea.titulo} ${tarea.etiqueta}`.toLocaleLowerCase('es').includes(f);
}

export function pintarFilas(raiz: HTMLElement, tablero: Tablero, ahora: number, filtro = ''): void {
  for (const col of COLUMNAS) {
    const fila = raiz.querySelector<HTMLElement>(`[data-columna="${col.id}"]`);
    if (!fila) continue;
    const todas = tablero.tareas.filter((t) => t.columna === col.id);
    const visibles = todas.filter((t) => coincide(t, filtro));
    const lugar = fila.querySelector<HTMLElement>('.ped')!;
    lugar.replaceChildren(
      ...visibles.map((t) => {
        const tarjeta = new ChambaTarea();
        lugar.append(tarjeta); // conectada primero: así connectedCallback ya corrió al mostrarla
        tarjeta.mostrar(t, ahora);
        return tarjeta;
      }),
    );
    if (!visibles.length) lugar.append(crear('p', 'vacia', filtro ? 'Nada con esa búsqueda' : 'Nada por aquí'));
    fila.querySelector('.cuenta')!.textContent = String(todas.length);
    const lleno = 'limite' in col && todas.length >= col.limite;
    fila.classList.toggle('llena', lleno);
  }
}

/** Las pestañas de los tableros, arriba */
export function pintarPestanas(nav: HTMLElement, tableros: Tablero[], actual: string): void {
  nav.replaceChildren(
    ...tableros.map((t) => {
      const b = crear('button', 'pestana', t.nombre);
      b.type = 'button';
      b.dataset.tablero = t.id;
      b.setAttribute('aria-current', String(t.id === actual));
      return b;
    }),
  );
}

/** El resumen de la franja de abajo: «19 tareas · faltan 7 días» */
export function resumen(tablero: Tablero, ahora: number): string {
  const dias = faltan(tablero.fecha, ahora);
  const cuando = dias > 1 ? `faltan ${dias} días` : dias === 1 ? 'es mañana' : dias === 0 ? 'es hoy' : 'ya pasó';
  return `${tablero.tareas.length} tareas · ${cuando}`;
}
// FIN PASO 4


// PASO 5: el detalle de una tarea
// Al elegir una tarea, el panel de la derecha muestra todo: la foto, cuánto lleva en Haciendo,
// quién la hace, cuándo vence y su lista. Los controles (las casillas de la lista, el botón para
// pasarla a la fila siguiente, el selector «Mover a», «Editar» y «Borrar») llevan data-accion:
// main.ts los escucha todos juntos, desde el panel. Sin tarea elegida, el panel muestra un resumen del tablero.
import { avatar } from './componentes/chamba-tarea';
import { PERSONAS } from './tipos';
import { cuantosDias, diasDesde, fechaLarga, tiempoDe } from './fechas';

const SIGUIENTE = { ideas: 'hacer', hacer: 'haciendo', haciendo: 'hecho', hecho: null } as const;

function dato(dl: HTMLElement, nombre: string, ...valor: (Node | string)[]): void {
  const dd = crear('dd');
  dd.append(...valor);
  dl.append(crear('dt', '', nombre), dd);
}

export function pintarDetalle(panel: HTMLElement, tablero: Tablero, tarea: Tarea | undefined, ahora: number): void {
  panel.replaceChildren();
  if (!tarea) {
    const vacio = crear('div', 'pc vacio');
    vacio.append(crear('h2', '', tablero.nombre), crear('p', 'cuando', resumen(tablero, ahora)));
    const dl = crear('dl', 'dl');
    for (const col of COLUMNAS) dato(dl, col.nombre, String(tablero.tareas.filter((t) => t.columna === col.id).length));
    vacio.append(dl, crear('p', 'ayuda', 'Elige una tarea para ver su detalle. Con el teclado: Tab hasta una tarea y Enter. Para moverla, Espacio y las flechas.'));
    panel.append(vacio);
    return;
  }
  const columna = COLUMNAS.find((c) => c.id === tarea.columna)!;
  if (tarea.foto) {
    const img = crear('img', 'foto');
    img.src = `fotos/${tarea.foto}`;
    img.alt = '';
    panel.append(img);
  }
  const pc = crear('div', 'pc');
  const num = crear('p', 'num', `${tarea.id} · `);
  num.append(crear('span', '', tarea.etiqueta), ` · ${columna.nombre}`);
  pc.append(num, crear('h2', '', tarea.titulo));

  if (tarea.columna === 'haciendo') {
    const dias = diasDesde(tarea.movidaEn, ahora);
    const lleva = crear('p', `lleva ${tiempoDe(dias)}`, 'Lleva en Haciendo');
    lleva.append(crear('b', '', cuantosDias(dias)));
    pc.append(lleva);
  }

  const dl = crear('dl', 'dl');
  const quien = tarea.persona ? PERSONAS[tarea.persona] : 'Nadie todavía';
  dato(dl, 'Responsable', avatar(tarea.persona), quien);
  dato(dl, 'Vence', tarea.vence ? fechaLarga(tarea.vence) : 'Sin fecha');
  dato(dl, 'Tablero', tablero.nombre);
  pc.append(dl);

  if (tarea.lista.length) {
    const hechas = tarea.lista.filter((i) => i.hecho).length;
    const h3 = crear('h3', '', 'Lista');
    h3.append(crear('span', '', `${hechas} de ${tarea.lista.length}`));
    const ul = crear('ul', 'li');
    tarea.lista.forEach((item, i) => {
      const label = crear('label', item.hecho ? 'ok' : '');
      const caja = crear('input');
      caja.type = 'checkbox';
      caja.checked = item.hecho;
      caja.dataset.accion = 'item';
      caja.dataset.item = String(i);
      label.append(caja, crear('span', '', item.texto));
      const li = crear('li');
      li.append(label);
      ul.append(li);
    });
    pc.append(h3, ul);
  }

  const acc = crear('div', 'acc');
  const siguiente = SIGUIENTE[tarea.columna];
  if (siguiente) {
    const nombre = COLUMNAS.find((c) => c.id === siguiente)!.nombre;
    const boton = crear('button', 'p', `Mover a ${nombre}`);
    boton.type = 'button';
    boton.dataset.accion = 'avanzar';
    acc.append(boton);
  }
  const mover = crear('label', 'mover', 'Mover a ');
  const select = crear('select');
  select.dataset.accion = 'mover';
  for (const col of COLUMNAS) {
    const op = crear('option', '', col.nombre);
    op.value = col.id;
    op.selected = col.id === tarea.columna;
    select.append(op);
  }
  mover.append(select);
  const cerrar = crear('button', 's', 'Cerrar');
  cerrar.type = 'button';
  cerrar.dataset.accion = 'cerrar';
  acc.append(mover, cerrar);
  const otras = crear('div', 'acc otras');
  for (const [accion, texto] of [['editar', 'Editar'], ['borrar', 'Borrar']]) {
    const boton = crear('button', `s ${accion}`, texto);
    boton.type = 'button';
    boton.dataset.accion = accion;
    otras.append(boton);
  }
  pc.append(acc, otras);
  panel.append(pc);
}
// FIN PASO 5
