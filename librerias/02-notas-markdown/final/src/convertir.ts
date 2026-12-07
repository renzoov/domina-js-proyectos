// convertir.ts: de Markdown a una página. marked convierte el texto en HTML, DOMPurify le quita lo
// peligroso, y armar() junta todo según cómo se pidió: con las dos, solo con marked, o con tu
// parser del proyecto 18. Las pruebas corren en Node, con jsdom haciendo de navegador.

// PASO 2: de Markdown a HTML, con marked
// marked.parse() recibe el Markdown y devuelve el HTML como texto. Con gfm (el Markdown de GitHub,
// que viene prendido) entiende también tablas, casillas «- [x]», ~~tachado~~ y direcciones sueltas.
// Lo que marked no hace es revisar: el HTML escrito a mano dentro del Markdown pasa tal cual, con
// su onerror y su «javascript:». Es a propósito: marked solo convierte. Limpiar es otro trabajo.
// async: false le dice que no hay extensiones que esperar, y TypeScript sabe que devuelve un string.
import { marked } from 'marked';

export function conMarked(md: string): string {
  return marked.parse(md, { async: false, gfm: true });
}
// FIN PASO 2


// PASO 3: limpiar el HTML con DOMPurify
// DOMPurify.sanitize() lee el HTML con el mismo lector del navegador, recorre cada etiqueta y cada
// atributo, y saca los que pueden correr código: <script>, los on… (onerror, onclick), y los href
// que empiezan con «javascript:». Todo lo demás llega igual: títulos, tablas, fotos, enlaces.
// Después de cada limpieza, DOMPurify.removed dice qué sacó: una etiqueta entera ({ element }) o
// un atributo ({ attribute, from }). quitadoDe() lo pasa a algo que se puede mostrar.
import DOMPurify, { type RemovedAttribute, type RemovedElement } from 'dompurify';

export interface Quitado {
  /** «etiqueta» si sacó el elemento entero; «atributo» si solo le sacó un atributo */
  tipo: 'etiqueta' | 'atributo';
  /** script, onerror, href… */
  nombre: string;
  /** En qué etiqueta estaba el atributo: img, a… */
  en: string;
  /** Lo que traía adentro: el código que hubiera corrido */
  valor: string;
}

export interface Limpio {
  html: string;
  quitado: Quitado[];
}

const etiquetaDe = (nodo: Node) => nodo.nodeName.toLowerCase();

function quitadoDe(r: RemovedElement | RemovedAttribute): Quitado {
  if ('element' in r) return { tipo: 'etiqueta', nombre: etiquetaDe(r.element), en: '', valor: r.element.textContent ?? '' };
  return { tipo: 'atributo', nombre: r.attribute?.name ?? '?', en: etiquetaDe(r.from), valor: r.attribute?.value ?? '' };
}

export function limpiar(html: string): Limpio {
  const limpio = DOMPurify.sanitize(html);
  return { html: limpio, quitado: DOMPurify.removed.map(quitadoDe) };
}

/** Lo que se quitó, en palabras: «el onerror de un <img>» */
export function describir(q: Quitado): string {
  if (q.tipo === 'etiqueta') return `la etiqueta <${q.nombre}>`;
  if (q.nombre === 'href') return `un enlace a ${q.valor.split(':')[0].trim().toLowerCase()}:`;
  return `el ${q.nombre} de un <${q.en}>`;
}
// FIN PASO 3


// PASO 4: los ganchos de DOMPurify
// Un gancho (hook) es una función que DOMPurify llama en un momento de la limpieza.
// «afterSanitizeAttributes» corre al terminar con los atributos de cada elemento, y sirve para dos cosas:
//   - marcar dónde quitó algo: los atributos que sacó de este elemento ya están en DOMPurify.removed,
//     con from igual al elemento. data-quitado guarda sus nombres, y la página dibuja ahí un aviso;
//   - que los enlaces a otros sitios se abran en otra pestaña, con rel="noopener noreferrer", para
//     que esa página no pueda tocar la tuya con window.opener.
// Lo que agrega un gancho después de limpiar ya no se revisa: por eso solo agrega valores fijos o
// nombres de atributos, nunca algo que venga de la nota.
DOMPurify.addHook('afterSanitizeAttributes', (nodo) => {
  const quitados = DOMPurify.removed.filter((r) => 'from' in r && r.from === nodo).map((r) => (r as RemovedAttribute).attribute?.name);
  if (quitados.length) nodo.setAttribute('data-quitado', quitados.join(' '));
  if (nodo.tagName === 'A' && /^https?:/i.test(nodo.getAttribute('href') ?? '')) {
    nodo.setAttribute('target', '_blank');
    nodo.setAttribute('rel', 'noopener noreferrer');
  }
});
// FIN PASO 4


// PASO 5: tres formas de armar la página
// armar() es lo único que usa la pantalla. Según el modo:
//   - «seguro»: marked y después DOMPurify. Lo que hace cualquier app de verdad;
//   - «marked»: solo marked. El HTML de la nota llega entero a la página, con su ataque;
//   - «propio»: tu parser del proyecto 18, que no deja pasar HTML pero entiende menos Markdown.
// noEntiende() busca en el texto lo que marked convierte y tu parser no, para mostrar la diferencia.
import { parser18 } from './proyecto18';

export type Modo = 'seguro' | 'marked' | 'propio';

export interface Pagina {
  html: string;
  /** Lo que sacó DOMPurify (solo en «seguro») */
  quitado: Quitado[];
  /** Lo que avisó tu parser (solo en «propio») */
  avisos: string[];
}

export function armar(md: string, modo: Modo): Pagina {
  if (modo === 'propio') return { quitado: [], ...parser18(md) };
  const html = conMarked(md);
  if (modo === 'marked') return { html, quitado: [], avisos: [] };
  return { ...limpiar(html), avisos: [] };
}

const EXTRAS: [string, RegExp][] = [
  ['tablas', /^\s*\|.*\|\s*$/m],
  ['casillas', /^\s*[-*+] \[[ xX]\]/m],
  ['tachado', /~~[^~\n]+~~/],
  ['direcciones sueltas', /(^|[\s(])https?:\/\/[^\s)]+/m],
];

/** Lo que trae la nota que tu parser del proyecto 18 no entiende */
export const noEntiende = (md: string): string[] => EXTRAS.filter(([, re]) => re.test(md.replace(/\]\([^)]*\)/g, ']'))).map(([nombre]) => nombre);
// FIN PASO 5
