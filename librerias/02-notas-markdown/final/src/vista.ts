// vista.ts: lo que se ve. La lista de notas, la página en la compu y en el teléfono, el informe
// de lo que se quitó, el aviso del robo y el código de la página. Recibe datos y dibuja: lo que
// decide está en notas.ts y en convertir.ts.

// PASO 6: la página en la compu y en el teléfono
// El HTML de la nota entra con innerHTML: es la única forma de que el navegador lo lea como
// etiquetas. Por eso tiene que llegar limpio, y armar() es quien lo limpia. Todo lo demás (los
// títulos de la lista, por ejemplo) entra con textContent, que nunca se lee como HTML.
// La misma página se dibuja dos veces. No hay dos diseños: el CSS usa consultas de contenedor
// (@container), que miran el ancho de la pantalla de cada aparato, no el de la ventana.
import type { Nota } from './notas';
import { tituloDe } from './notas';
import type { Pagina } from './convertir';

export function pintarPagina(pagina: HTMLElement, p: Pagina): void {
  pagina.innerHTML = p.html;
}

export function pintarLista(lista: HTMLElement, notas: Nota[], actual: string): void {
  lista.replaceChildren(
    ...notas.map((nota) => {
      const li = document.createElement('li');
      const boton = document.createElement('button');
      boton.type = 'button';
      boton.dataset.id = nota.id;
      if (nota.id === actual) boton.setAttribute('aria-current', 'true');
      const titulo = document.createElement('b');
      titulo.textContent = tituloDe(nota.texto);
      const lineas = nota.texto.split('\n').filter((l) => l.trim() && !/^#\s/.test(l));
      const resumen = document.createElement('span');
      resumen.textContent = lineas.length ? `${lineas.length} ${lineas.length === 1 ? 'línea' : 'líneas'}` : 'vacía';
      boton.append(titulo, resumen);
      li.append(boton);
      return li;
    }),
  );
}
// FIN PASO 6


// PASO 7: el informe y las marcas en la página
// El informe de abajo a la izquierda cambia con el modo:
//   - con DOMPurify, verde: qué quitó, con el código que traía;
//   - solo con marked, rojo: lo mismo, pero eso llegó a la página sin revisar;
//   - con tu parser, azul: sus avisos, y lo que la nota trae y él no entiende.
// En la página, cada elemento con data-quitado (lo marcó el gancho del paso 4) recibe al lado una
// etiqueta verde con lo que perdió. Todo se arma con createElement y textContent: el código que
// traía la nota se muestra como texto, nunca como HTML.
import type { Modo, Quitado } from './convertir';
import { describir } from './convertir';

const crear = (etiqueta: string, clase: string, texto = '') => {
  const el = document.createElement(etiqueta);
  el.className = clase;
  el.textContent = texto;
  return el;
};

export function marcarQuitados(pagina: HTMLElement): void {
  for (const el of pagina.querySelectorAll<HTMLElement>('[data-quitado]')) {
    const nombres = el.dataset.quitado!.split(' ').map((n) => (n === 'href' ? 'href javascript:' : n));
    el.after(crear('span', 'quitado', `DOMPurify quitó ${nombres.join(' y ')}`));
  }
}

export interface Informe {
  modo: Modo;
  /** Lo que DOMPurify quita, o quitaría, de esta nota */
  quitado: Quitado[];
  /** Los avisos de tu parser del 18 */
  avisos: string[];
  /** Lo que la nota trae y tu parser no entiende */
  noEntiende: string[];
}

const TITULOS: Record<Modo, (n: number) => string> = {
  seguro: (n) => (n ? `DOMPurify revisó la nota y quitó ${n === 1 ? '1 cosa' : `${n} cosas`}` : 'DOMPurify revisó la nota: no había nada peligroso'),
  marked: (n) => (n ? `Solo marked: ${n === 1 ? '1 cosa peligrosa llegó' : `${n} cosas peligrosas llegaron`} a la página` : 'Solo marked: esta nota no trae nada peligroso'),
  propio: (n) => (n ? `Tu parser del 18 quitó ${n === 1 ? '1 cosa' : `${n} cosas`}` : 'Tu parser del 18 no tuvo que quitar nada'),
};

export function pintarInforme(caja: HTMLElement, { modo, quitado, avisos, noEntiende }: Informe): void {
  caja.dataset.modo = modo;
  const cuantas = modo === 'propio' ? avisos.length : quitado.length;
  const partes: HTMLElement[] = [crear('p', 'informe-t', TITULOS[modo](cuantas))];
  if (modo === 'propio') {
    if (avisos.length) partes.push(lista(avisos.map((a) => [a, ''])));
    if (noEntiende.length) partes.push(crear('p', 'informe-n', `No entiende ${new Intl.ListFormat('es').format(noEntiende)}: se ven como texto. marked sí los convierte.`));
  } else if (quitado.length) {
    partes.push(lista(quitado.map((q) => [describir(q), q.valor])));
    partes.push(crear('p', 'informe-n', modo === 'seguro' ? 'Lo demás llegó igual: los títulos, las fotos, los enlaces.' : 'El <script> no corre con innerHTML, pero los on… y los javascript: sí.'));
  }
  caja.replaceChildren(...partes);
}

function lista(filas: [string, string][]): HTMLElement {
  const ul = crear('ul', 'informe-l');
  for (const [que, codigo] of filas) {
    const li = crear('li', '', que);
    if (codigo.trim()) li.append(crear('code', '', codigo.trim()));
    ul.append(li);
  }
  return ul;
}
// FIN PASO 7


// PASO 8: el aviso del robo
// Solo con marked, el onerror de la nota trampa llama a robar(document.cookie), y eso corre en
// tu página, con tus permisos. Un ataque de verdad mandaría la cookie a otro servidor con fetch;
// aquí robar() solo la muestra. pintarRobo() dice qué leyó y cuántas veces corrió: cada vez que
// la página se vuelve a dibujar, la imagen rota se crea de nuevo y su onerror corre otra vez.

export function pintarRobo(caja: HTMLElement, cookie: string, veces: number): void {
  caja.querySelector('#robo-cookie')!.textContent = cookie || '(no había cookie)';
  caja.querySelector('#robo-veces')!.textContent = veces === 1 ? 'Corrió 1 vez.' : `Corrió ${veces} veces: una cada vez que la página se volvió a dibujar.`;
  caja.hidden = false;
}
// FIN PASO 8


// PASO 10: ver el código de la página
// «Ver el código» cambia la pantalla de la compu por el HTML que le llegó, con colores, como el
// «Ver código fuente» del navegador. Con DOMPurify se ven en verde los data-quitado; solo con
// marked, en rojo, los on… y los javascript: que llegaron enteros. marked junta todo en pocas
// líneas: antes de colorear, se pone cada etiqueta de bloque en su propia línea.
import { colorearHtml } from './resaltado';

const BLOQUES = /(<\/(?:h[1-6]|p|li|ul|ol|blockquote|table|thead|tbody|tr|pre)>)(?!\n)/g;

export function pintarCodigo(pre: HTMLElement, html: string): void {
  pre.innerHTML = colorearHtml(html.replace(BLOQUES, '$1\n').trim());
}
// FIN PASO 10
