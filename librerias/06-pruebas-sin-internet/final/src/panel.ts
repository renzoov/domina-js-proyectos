// panel.ts: el panel «¿Llevo paraguas?» de una ciudad, armado dentro de un elemento cualquiera. Así se
// puede montar en la página (main.ts) y también en una prueba, en un <div> suelto (panel.test.ts).
import { pedirConFetch, type Opciones, type Respuesta } from './api';
import type { Ciudad } from './ciudades';
import { LLUVIA, aDias, etiqueta, veredicto, type Dia } from './clima';
import { crearGrafico, mostrar } from './graficos';

// PASO 7: El panel, con sus cuatro estados
// montarPanel() escribe el panel dentro de raiz y devuelve cargar(), que pide el pronóstico y lo
// muestra. El panel pasa por cuatro estados, y cada uno se ve distinto:
// - esperando: raiz lleva aria-busy="true" (un lector de pantalla sabe que está cargando), y encima del
//   gráfico, un aviso con role="status" cuenta los segundos;
// - con datos: el veredicto, la lista de días y el gráfico, con un aria-label que dice los números;
// - vacío: Open-Meteo contestó bien, pero sin días;
// - con error: un aviso con role="alert" (se lee apenas aparece), el mensaje del ErrorClima y el botón
//   Reintentar.
// Los roles y los textos no son un adorno: son lo que buscan las pruebas del paso 8, igual que una
// persona que no ve la pantalla. pedir y tiempo se pueden cambiar: las pruebas usan un tiempo corto.
export interface OpcionesPanel {
  pedir?: (ciudad: Ciudad, opciones?: Opciones) => Promise<Respuesta>;
  tiempo?: number;
}

export function montarPanel(raiz: HTMLElement, ciudad: Ciudad, { pedir = pedirConFetch, tiempo = 8000 }: OpcionesPanel = {}) {
  raiz.classList.add('panel');
  raiz.innerHTML = `
    <p class="sup">${ciudad.nombre} · esta semana</p>
    <h2>¿Llevo <em>paraguas</em>?</h2>
    <p class="veredicto"></p>
    <ul class="dias" aria-label="Lluvia de cada día"></ul>
    <div class="grafico">
      <canvas role="img"></canvas>
      <div class="velo" hidden></div>
    </div>`;
  const $ = <T extends HTMLElement>(selector: string) => raiz.querySelector(selector) as T;
  const lienzo = $<HTMLCanvasElement>('canvas');
  const velo = $<HTMLDivElement>('.velo');
  const grafico = crearGrafico(lienzo);
  let reloj = 0;

  /** El veredicto: el título en <strong> y el detalle como texto (con nodos: nada se lee como HTML) */
  function escribirVeredicto(dias: Dia[]) {
    const { respuesta, titulo, detalle } = veredicto(dias);
    const p = $<HTMLParagraphElement>('.veredicto');
    p.dataset.respuesta = respuesta;
    const fuerte = document.createElement('strong');
    fuerte.textContent = `${titulo}:`;
    p.replaceChildren(fuerte, ` ${detalle}`);
  }

  /** La lista de la semana: un día por fila, con su barra y su número */
  function escribirDias(dias: Dia[]) {
    $('.dias').replaceChildren(...dias.map((d) => {
      const li = document.createElement('li');
      li.classList.toggle('si', d.probabilidad >= LLUVIA);
      li.style.setProperty('--p', `${d.probabilidad}%`);
      const nombre = document.createElement('b');
      nombre.textContent = etiqueta(d.fecha);
      const barra = document.createElement('i');
      const numero = document.createElement('em');
      numero.textContent = `${d.probabilidad} %`;
      li.append(nombre, barra, numero);
      return li;
    }));
  }

  /** El aviso encima del gráfico: su rol, su clase y lo que lleva adentro (o null para esconderlo) */
  function avisar(rol: 'status' | 'alert' | null, clase = '', ...contenido: (Node | string)[]) {
    velo.hidden = !rol;
    velo.className = `velo ${clase}`;
    if (rol) velo.setAttribute('role', rol);
    else velo.removeAttribute('role');
    velo.replaceChildren(...contenido);
  }

  const texto = (etiquetaHtml: string, contenido: string) => {
    const el = document.createElement(etiquetaHtml);
    el.textContent = contenido;
    return el;
  };

  async function cargar(): Promise<void> {
    raiz.setAttribute('aria-busy', 'true');
    raiz.dataset.estado = 'esperando';
    const inicio = performance.now();
    const segundos = texto('b', '0,0 s');
    avisar('status', 'esperando', texto('i', ''), texto('span', 'Esperando a Open-Meteo… '), segundos);
    clearInterval(reloj);
    reloj = window.setInterval(() => {
      segundos.textContent = `${((performance.now() - inicio) / 1000).toFixed(1).replace('.', ',')} s`;
    }, 100);
    try {
      const { pronostico } = await pedir(ciudad, { tiempo });
      const dias = aDias(pronostico);
      escribirVeredicto(dias);
      escribirDias(dias);
      mostrar(grafico, dias);
      const numeros = dias.map((d) => d.probabilidad).join(', ');
      lienzo.setAttribute('aria-label', dias.length
        ? `${ciudad.nombre}: probabilidad de lluvia de ${etiqueta(dias[0].fecha)} a ${etiqueta(dias.at(-1)!.fecha)}: ${numeros} %.`
        : `${ciudad.nombre}: sin días.`);
      raiz.dataset.estado = dias.length ? 'datos' : 'vacio';
      if (dias.length) avisar(null);
      else avisar('status', 'vacio', texto('b', 'Sin días para mostrar'), texto('span', 'Open-Meteo contestó, pero sin días.'));
    } catch (e) {
      escribirVeredicto([]);
      $<HTMLParagraphElement>('.veredicto').lastChild!.textContent = ' no hay pronóstico.';
      escribirDias([]);
      mostrar(grafico, []);
      lienzo.setAttribute('aria-label', `${ciudad.nombre}: sin datos.`);
      raiz.dataset.estado = 'error';
      const boton = texto('button', 'Reintentar') as HTMLButtonElement;
      boton.type = 'button';
      boton.addEventListener('click', () => cargar());
      avisar('alert', 'mal', texto('b', (e as Error).message), boton);
    } finally {
      clearInterval(reloj);
      raiz.setAttribute('aria-busy', 'false');
    }
  }

  return { cargar };
}
// FIN PASO 7
