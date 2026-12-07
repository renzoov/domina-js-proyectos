// proyecto18.ts: el parser de Markdown que escribiste en el proyecto 18, pasado a TypeScript.
// Ya está hecho: sirve para comparar. Es el mismo de los pasos 2 a 5 de aquel proyecto, sin el
// árbol ni los números de línea. Escapa todo lo que escribe la persona, quita el HTML pegado y los
// enlaces a «javascript:», y entiende títulos, párrafos, listas, citas, código, imágenes, enlaces,
// negrita y cursiva. No entiende tablas, casillas, tachado ni direcciones sueltas: eso lo agrega marked.

export interface Resultado18 {
  html: string;
  /** Lo que quitó, en palabras: «Se quitó el atributo onerror: podía correr código (XSS).» */
  avisos: string[];
}

const ESCAPES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const escapar = (cadena: string) => cadena.replace(/[&<>"']/g, (c) => ESCAPES[c]);

/** Solo http, https y mailto, o una ruta de la misma página (fotos/arequipa.jpg) */
function urlSegura(url: string): boolean {
  try {
    return ['http:', 'https:', 'mailto:', 'notas:'].includes(new URL(url, 'notas://local/').protocol);
  } catch {
    return false;
  }
}

const EN_LINEA = /(`+)(.+?)\1|!\[([^\]]*)\]\(((?:[^()\s]|\([^()\s]*\))+)\)|\[([^\]]+)\]\(((?:[^()\s]|\([^()\s]*\))+)\)|\*\*(.+?)\*\*|\*([^*\s][^*]*?)\*/g;

function enLinea(cadena: string, avisos: string[]): string {
  let html = '';
  let desde = 0;
  for (const m of cadena.matchAll(EN_LINEA)) {
    html += escapar(cadena.slice(desde, m.index)) + pieza(m, avisos);
    desde = m.index + m[0].length;
  }
  return html + escapar(cadena.slice(desde));
}

function pieza(m: RegExpExecArray | RegExpMatchArray, avisos: string[]): string {
  const [, , codigo, alt, imagen, texto, url, fuerte, em] = m;
  if (codigo !== undefined) return `<code>${escapar(codigo)}</code>`;
  if (imagen !== undefined) {
    if (urlSegura(imagen)) return `<img src="${escapar(imagen)}" alt="${escapar(alt)}">`;
    avisos.push(`Se quitó una imagen con una dirección peligrosa (${imagen.split(':')[0]}:).`);
    return escapar(alt);
  }
  if (url !== undefined) {
    if (urlSegura(url)) return `<a href="${escapar(url)}">${enLinea(texto, avisos)}</a>`;
    avisos.push(`Se quitó un enlace a ${url.split(':')[0]}: podía correr código al hacer clic.`);
    return enLinea(texto, avisos);
  }
  if (fuerte !== undefined) return `<strong>${enLinea(fuerte, avisos)}</strong>`;
  return `<em>${enLinea(em, avisos)}</em>`;
}

type Nodo =
  | { tipo: 'titulo'; nivel: number; html: string }
  | { tipo: 'parrafo'; html: string }
  | { tipo: 'codigo'; texto: string }
  | { tipo: 'separador' }
  | { tipo: 'html' }
  | { tipo: 'cita'; hijos: Nodo[] }
  | { tipo: 'lista'; ordenada: boolean; items: { html: string; hijos: Nodo[] }[] };

type Lector = (lineas: string[], i: number, avisos: string[]) => { nodo: Nodo; hasta: number };

const ITEM = /^(\s*)([-*+]|\d+[.)])\s+(.*)$/;

const LECTORES: { empieza: RegExp; leer: Lector }[] = [
  { empieza: /^```/, leer: leerCodigo },
  { empieza: /^#{1,6}\s/, leer: leerTitulo },
  { empieza: /^\s*([-*_])(\s*\1){2,}\s*$/, leer: (_, i) => ({ nodo: { tipo: 'separador' }, hasta: i + 1 }) },
  { empieza: /^\s*<\/?[a-zA-Z!]/, leer: leerHtml },
  { empieza: /^>/, leer: leerCita },
  { empieza: ITEM, leer: leerLista },
];

function parsear(lineas: string[], avisos: string[]): Nodo[] {
  const nodos: Nodo[] = [];
  let i = 0;
  while (i < lineas.length) {
    if (!lineas[i].trim()) {
      i++;
      continue;
    }
    const lector = LECTORES.find(({ empieza }) => empieza.test(lineas[i]));
    const { nodo, hasta } = (lector?.leer ?? leerParrafo)(lineas, i, avisos);
    nodos.push(nodo);
    i = hasta;
  }
  return nodos;
}

function leerTitulo(lineas: string[], i: number, avisos: string[]) {
  const [, marcas, contenido] = lineas[i].match(/^(#{1,6})\s+(.*)$/)!;
  return { nodo: { tipo: 'titulo', nivel: marcas.length, html: enLinea(contenido, avisos) } as Nodo, hasta: i + 1 };
}

function leerCodigo(lineas: string[], i: number) {
  let j = i + 1;
  while (j < lineas.length && !/^```\s*$/.test(lineas[j])) j++;
  return { nodo: { tipo: 'codigo', texto: lineas.slice(i + 1, j).join('\n') } as Nodo, hasta: j + 1 };
}

function leerHtml(lineas: string[], i: number, avisos: string[]) {
  let j = i;
  while (j < lineas.length && lineas[j].trim()) j++;
  const crudo = lineas.slice(i, j).join('\n');
  const atributo = crudo.match(/\s(on\w+)\s*=/i)?.[1];
  const motivo = /<script/i.test(crudo) ? 'una etiqueta <script>' : atributo ? `el atributo ${atributo}` : 'HTML escrito a mano';
  avisos.push(`Se quitó ${motivo}: podía correr código (XSS).`);
  return { nodo: { tipo: 'html' } as Nodo, hasta: j };
}

function leerParrafo(lineas: string[], i: number, avisos: string[]) {
  let j = i + 1;
  while (j < lineas.length && lineas[j].trim() && !LECTORES.some(({ empieza }) => empieza.test(lineas[j]))) j++;
  const contenido = lineas.slice(i, j).map((l) => l.trim()).join(' ');
  return { nodo: { tipo: 'parrafo', html: enLinea(contenido, avisos) } as Nodo, hasta: j };
}

function leerCita(lineas: string[], i: number, avisos: string[]) {
  let j = i;
  while (j < lineas.length && /^>/.test(lineas[j])) j++;
  const adentro = lineas.slice(i, j).map((l) => l.replace(/^>\s?/, ''));
  return { nodo: { tipo: 'cita', hijos: parsear(adentro, avisos) } as Nodo, hasta: j };
}

function leerLista(lineas: string[], i: number, avisos: string[]) {
  const [, sangria, marca] = lineas[i].match(ITEM)!;
  const items: { contenido: string; debajo: string[] }[] = [];
  let j = i;
  while (j < lineas.length) {
    const m = lineas[j].match(ITEM);
    if (m && m[1].length === sangria.length) items.push({ contenido: m[3], debajo: [] });
    else if (items.length && lineas[j].startsWith(sangria + '  ') && lineas[j].trim()) items.at(-1)!.debajo.push(lineas[j].slice(sangria.length + 2));
    else break;
    j++;
  }
  const lista = items.map(({ contenido, debajo }) => ({ html: enLinea(contenido, avisos), hijos: parsear(debajo, avisos) }));
  return { nodo: { tipo: 'lista', ordenada: /\d/.test(marca), items: lista } as Nodo, hasta: j };
}

function aHtml(nodos: Nodo[]): string {
  return nodos
    .map((n) => {
      switch (n.tipo) {
        case 'titulo': return `<h${n.nivel}>${n.html}</h${n.nivel}>`;
        case 'parrafo': return `<p>${n.html}</p>`;
        case 'codigo': return `<pre><code>${escapar(n.texto)}</code></pre>`;
        case 'separador': return '<hr>';
        case 'cita': return `<blockquote>${aHtml(n.hijos)}</blockquote>`;
        case 'lista': {
          const etiqueta = n.ordenada ? 'ol' : 'ul';
          return `<${etiqueta}>${n.items.map((it) => `<li>${it.html}${aHtml(it.hijos)}</li>`).join('')}</${etiqueta}>`;
        }
        default: return ''; // el HTML pegado no se muestra
      }
    })
    .join('\n');
}

/** El Markdown convertido con tu parser del proyecto 18 */
export function parser18(md: string): Resultado18 {
  const avisos: string[] = [];
  const html = aHtml(parsear(md.replace(/\r\n/g, '\n').split('\n'), avisos));
  return { html, avisos };
}
