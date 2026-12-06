// <chamba-tarea>: la tarjeta de una tarea, como un elemento propio del HTML.
// La vista crea una por tarea y le pasa los datos con mostrar(); el componente sabe dibujarse.

import type { Tarea } from '../tipos';

// PASO 3: un componente para cada tarea
// Un Web Component es una clase que extiende HTMLElement; customElements.define le da un nombre
// con guion, y desde ahí <chamba-tarea> funciona como cualquier etiqueta. No usa Shadow DOM: así
// los estilos de estilos.css le llegan. Todo el texto entra con textContent, nunca con innerHTML:
// el título lo escribe la persona (o llega en un archivo importado) y podría traer HTML.
import { cuantosDias, diasDesde, faltan, fechaCorta, tiempoDe } from '../fechas';

export const INICIALES: Record<string, string> = { ana: 'A', diego: 'D', tomas: 'T', lucho: 'L' };

/** Crea un elemento con su clase y, si se da, su texto */
export function crear<K extends keyof HTMLElementTagNameMap>(etiqueta: K, clase = '', texto?: string): HTMLElementTagNameMap[K] {
  const el = document.createElement(etiqueta);
  if (clase) el.className = clase;
  if (texto !== undefined) el.textContent = texto;
  return el;
}

export function avatar(persona: string | null): HTMLElement {
  const av = crear('span', 'av', persona ? INICIALES[persona] : '?');
  av.dataset.persona = persona ?? 'nadie';
  av.setAttribute('aria-hidden', 'true');
  return av;
}

export class ChambaTarea extends HTMLElement {
  #tarea: Tarea | null = null;

  get tarea(): Tarea | null {
    return this.#tarea;
  }

  connectedCallback(): void {
    this.tabIndex = 0;
    this.setAttribute('role', 'button');
    this.draggable = true;
  }

  /** Dibuja la tarjeta con los datos de la tarea; «ahora» es para contar los días */
  mostrar(tarea: Tarea, ahora: number): void {
    this.#tarea = tarea;
    this.dataset.id = tarea.id;
    this.replaceChildren();
    const hechas = tarea.lista.filter((i) => i.hecho).length;

    if (tarea.columna === 'hecho') {
      this.className = 'tarea chip';
      this.append(crear('span', 'ok', '✓'), crear('span', 'titulo', tarea.titulo), avatar(tarea.persona));
      this.setAttribute('aria-label', `${tarea.id}: ${tarea.titulo}, hecha`);
      return;
    }

    const cab = crear('header', 'cab');
    cab.append(crear('span', 'num', tarea.id));
    let aviso = '';
    if (tarea.columna === 'haciendo') {
      // En la plancha, la cabecera muestra los días y se pinta según cuántos son
      const dias = diasDesde(tarea.movidaEn, ahora);
      const tiempo = tiempoDe(dias);
      this.className = `tarea en-plancha ${tiempo}`;
      cab.append(crear('span', 'dato', cuantosDias(dias)));
      const barra = crear('div', 'barra');
      const relleno = crear('i');
      relleno.style.width = `${Math.min(100, Math.max(8, (dias / 7) * 100))}%`;
      barra.append(relleno);
      this.append(cab, barra);
      aviso = `, lleva ${cuantosDias(dias)} en Haciendo`;
    } else {
      this.className = 'tarea';
      cab.append(crear('span', 'dato', tarea.etiqueta));
      this.append(cab);
    }

    if (tarea.foto) {
      const img = crear('img', 'foto');
      img.src = `fotos/${tarea.foto}`;
      img.alt = '';
      img.loading = 'lazy';
      img.draggable = false;
      this.append(img);
    } else {
      this.classList.add('sin-foto');
    }
    this.append(crear('h3', 'titulo', tarea.titulo));

    const pie = crear('footer', 'pie');
    // Fuera de Haciendo, la etiqueta ya está arriba: abajo solo se repite si hay lugar
    if (tarea.columna === 'haciendo' || !tarea.vence) pie.append(crear('span', '', tarea.etiqueta));
    if (tarea.lista.length) pie.append(crear('span', 'mono', `${hechas}/${tarea.lista.length}`));
    if (tarea.vence) {
      const dias = faltan(tarea.vence, ahora);
      const vence = crear('span', dias <= 3 ? 'vence pronto' : 'vence', dias < 0 ? 'vencida' : dias <= 3 ? `vence en ${cuantosDias(dias)}` : fechaCorta(tarea.vence));
      pie.append(vence);
    }
    pie.append(avatar(tarea.persona));
    this.append(pie);
    this.setAttribute('aria-label', `${tarea.id}: ${tarea.titulo}${aviso}`);
  }
}

customElements.define('chamba-tarea', ChambaTarea);
// FIN PASO 3
