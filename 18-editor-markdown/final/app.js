// ─────────────────────────────────────────────────────────────
// Editor de Markdown: Plano
// Proyecto 18 de domina-js: https://domina-js.pages.dev/proyectos
//
// El código va en el orden en que se construye en la guía.
// Cada parte empieza con «PASO n» y termina con «FIN PASO n».
// Una línea que termina en «// PASO n» se agrega más tarde, en ese paso,
// dentro de código que ya estaba escrito.
// ─────────────────────────────────────────────────────────────

'use strict';


// PASO 1: los documentos y los paneles
// Un documento es un id y su texto en Markdown; su nombre sale del primer
// título. Arriba, una pestaña por documento; tocarla lo abre en el editor.
// En el teléfono se ve un panel a la vez: las pestañas de abajo eligen cuál.

const EJEMPLOS = [
  `# Ceviche limeño

Un clásico de **Lima**: pescado fresco, *limón* y ají.

![Ceviche con camote](fotos/ceviche.jpg)

## Ingredientes
- 500 g de pescado blanco
- 8 limones
- 1 cebolla morada

> No lo dejes más de 3 minutos en el limón.

## Preparación
1. Corta el pescado en cubos de \`2 cm\`.
2. Exprime los limones **justo antes**.

<img src=x onerror="robar()">
[La receta de mi abuela](https://es.wikipedia.org/wiki/Cebiche)`,
  `# Clase 7: expresiones regulares

Una expresión regular describe un **patrón** de texto.

## Lo que vimos
- Clases: \`\\d\`, \`\\w\` y \`[a-z]\`
- Cuantificadores
  - \`+\` es *una o más*
  - \`*\` es *cero o más*
- Grupos con \`( )\`

> **Ojo:** un patrón muy general atrapa de más.
> - \`.*\` se come todo lo que puede
> - \`.*?\` se detiene lo antes posible

\`\`\`js
const fecha = /(\\d{2})\\/(\\d{2})\\/(\\d{4})/;
'hoy es 01/12/2026'.match(fecha)[3]; // '2026'
\`\`\`

---

Tarea: escribir un patrón para los correos.`,
  `# Viaje a Cusco

Tres días en el **ombligo del mundo**.

![La Plaza de Armas del Cusco](fotos/cusco.jpg)

1. Primer día: la ciudad
   - Plaza de Armas
   - San Blas
2. Segundo día: el Valle Sagrado
3. Tercer día: Machu Picchu

> Lleva abrigo: de noche hace frío.

[Mapa del recorrido](javascript:alert(document.cookie))`,
];

const estado = {
  documentos: EJEMPLOS.map((texto, i) => ({ id: `ejemplo-${i + 1}`, texto })),
  actual: 'ejemplo-1',
  nodos: [],    // el árbol del documento abierto (paso 4)
  avisos: [],   // lo que el parser quitó por seguridad
};

const $ = (selector) => document.querySelector(selector);
const texto = $('#texto');
const documentos = $('#documentos');
const mesa = $('#mesa');
const aviso = $('#aviso');

const documentoActual = () => estado.documentos.find((doc) => doc.id === estado.actual);

/** El nombre de un documento: su primer título, sin los # */
function nombreDe(doc) {
  return doc.texto.match(/^#{1,6}\s+(.+)$/m)?.[1].trim() || 'Sin título';
}

function pintarPestanas() {
  documentos.replaceChildren(...estado.documentos.map((doc) => {
    const boton = document.createElement('button');
    boton.type = 'button';
    boton.dataset.id = doc.id;
    boton.innerHTML = '<svg class="icono" aria-hidden="true"><use href="#i-doc" /></svg><span></span>';
    boton.querySelector('span').textContent = nombreDe(doc);
    if (doc.id === estado.actual) boton.setAttribute('aria-current', 'true');
    return boton;
  }));
}

function abrir(id) {
  estado.actual = id;
  texto.value = documentoActual().texto;
  texto.scrollTop = 0;
  pintarPestanas();
  estado.marcado = 0; // PASO 8
  actualizar(); // PASO 4
}

documentos.addEventListener('click', (evento) => {
  const boton = evento.target.closest('button[data-id]');
  if (boton) abrir(boton.dataset.id);
});

$('#pestanas').addEventListener('click', (evento) => {
  const boton = evento.target.closest('button[data-panel]');
  if (!boton) return;
  mesa.dataset.panel = boton.dataset.panel;
  for (const otro of $('#pestanas').querySelectorAll('button')) otro.setAttribute('aria-pressed', String(otro === boton));
});

let temporizadorAviso;
function avisar(mensaje) {
  aviso.textContent = mensaje;
  aviso.hidden = false;
  clearTimeout(temporizadorAviso);
  temporizadorAviso = setTimeout(() => (aviso.hidden = true), 3800);
}

function arrancar() {
  cargarDocumentos(); // PASO 9
  abrir(estado.actual);
}
// FIN PASO 1


// PASO 2: lo que nunca debe llegar al HTML tal cual
// Todo lo que escribe la persona es texto, aunque parezca HTML. escapar()
// cambia los cinco caracteres que el navegador lee como código: así
// <script> se ve escrito, pero no corre. Y un enlace solo puede ir a http,
// https, mailto o a un archivo de la misma página: «javascript:alert()»
// también es una dirección, y correría al hacer clic.

const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const escapar = (cadena) => String(cadena).replace(/[&<>"']/g, (c) => ESCAPES[c]);

function urlSegura(url) {
  try {
    const { protocol } = new URL(url, location.href); // una ruta relativa toma el protocolo de la página
    return ['http:', 'https:', 'mailto:', location.protocol].includes(protocol);
  } catch {
    return false; // no se pudo leer como dirección
  }
}
// FIN PASO 2


// PASO 3: lo de adentro de una línea, con expresiones regulares
// Una sola expresión regular busca, en orden, código `así`, imágenes, enlaces,
// **negrita** y *cursiva*. matchAll() devuelve cada coincidencia con su
// posición: el texto entre coincidencias se escapa, y cada coincidencia se
// convierte en su etiqueta. El texto de un enlace o de una negrita puede
// tener más formato adentro: por eso enLinea() se llama a sí misma.

// una dirección puede tener paréntesis adentro, de un nivel: (?:[^()\s]|\([^()\s]*\))+
const EN_LINEA = /(`+)(.+?)\1|!\[([^\]]*)\]\(((?:[^()\s]|\([^()\s]*\))+)\)|\[([^\]]+)\]\(((?:[^()\s]|\([^()\s]*\))+)\)|\*\*(.+?)\*\*|\*([^*\s][^*]*?)\*/g;

function enLinea(cadena, ctx = { avisos: [] }, linea = 0) {
  let html = '';
  let desde = 0;
  for (const m of cadena.matchAll(EN_LINEA)) {
    html += escapar(cadena.slice(desde, m.index)) + pieza(m, ctx, linea);
    desde = m.index + m[0].length;
  }
  return html + escapar(cadena.slice(desde));
}

function pieza(m, ctx, linea) {
  const [, , codigo, alt, imagen, texto, url, fuerte, em] = m;
  if (codigo !== undefined) return `<code>${escapar(codigo)}</code>`;
  if (imagen !== undefined) {
    if (urlSegura(imagen)) return `<img src="${escapar(imagen)}" alt="${escapar(alt)}">`;
    ctx.avisos.push({ linea, texto: `Se quitó una imagen con una dirección peligrosa (${escapar(imagen.split(':')[0])}:).` });
    return escapar(alt);
  }
  if (url !== undefined) {
    if (urlSegura(url)) return `<a href="${escapar(url)}" target="_blank" rel="noopener noreferrer">${enLinea(texto, ctx, linea)}</a>`;
    ctx.avisos.push({ linea, texto: `Se quitó un enlace a <code>${escapar(url.split(':')[0])}:</code>: podía correr código al hacer clic.` });
    return enLinea(texto, ctx, linea);
  }
  if (fuerte !== undefined) return `<strong>${enLinea(fuerte, ctx, linea)}</strong>`;
  return `<em>${enLinea(em, ctx, linea)}</em>`;
}
// FIN PASO 3


// PASO 4: los bloques y la vista previa
// El documento se lee línea por línea. Cada tipo de bloque tiene su
// «lector»: una expresión regular que reconoce cómo empieza y una función
// que lo lee entero y devuelve un nodo. El resultado es una lista de nodos,
// el árbol del documento. Cada nodo recuerda en qué líneas está.
// aHtml() convierte el árbol en HTML. El HTML pegado en el Markdown no pasa:
// se quita, y un aviso dice qué traía de peligroso.

const LECTORES = [
  { empieza: /^```/, leer: leerCodigo },
  { empieza: /^#{1,6}\s/, leer: leerTitulo },
  { empieza: /^\s*([-*_])(\s*\1){2,}\s*$/, leer: leerSeparador },
  { empieza: /^\s*<\/?[a-zA-Z!]/, leer: leerHtml },
];

/** lineas: un array de líneas; primera: el número de la primera, en el documento */
function parsear(lineas, primera, ctx) {
  const nodos = [];
  let i = 0;
  while (i < lineas.length) {
    if (!lineas[i].trim()) {
      i++;
      continue;
    }
    const lector = LECTORES.find(({ empieza }) => empieza.test(lineas[i]));
    const { nodo, hasta } = (lector?.leer ?? leerParrafo)(lineas, i, primera, ctx);
    nodos.push(nodo);
    i = hasta;
  }
  return nodos;
}

/** Un nodo nuevo, con su número y las líneas que ocupa (desde y hasta son índices en lineas) */
const nodo = (ctx, tipo, primera, desde, hasta, datos) => ({ id: ctx.ids++, tipo, linea: primera + desde, fin: primera + hasta - 1, ...datos });

function leerTitulo(lineas, i, primera, ctx) {
  const [, marcas, contenido] = lineas[i].match(/^(#{1,6})\s+(.*)$/);
  return { nodo: nodo(ctx, 'titulo', primera, i, i + 1, { nivel: marcas.length, texto: contenido, html: enLinea(contenido, ctx, primera + i) }), hasta: i + 1 };
}

function leerSeparador(lineas, i, primera, ctx) {
  return { nodo: nodo(ctx, 'separador', primera, i, i + 1), hasta: i + 1 };
}

function leerCodigo(lineas, i, primera, ctx) {
  const lenguaje = lineas[i].slice(3).trim();
  let j = i + 1;
  while (j < lineas.length && !/^```\s*$/.test(lineas[j])) j++;
  const codigo = lineas.slice(i + 1, j).join('\n');
  return { nodo: nodo(ctx, 'codigo', primera, i, Math.min(j + 1, lineas.length), { lenguaje, texto: codigo }), hasta: j + 1 };
}

function leerHtml(lineas, i, primera, ctx) {
  let j = i;
  while (j < lineas.length && lineas[j].trim()) j++;
  const crudo = lineas.slice(i, j).join('\n');
  const atributo = crudo.match(/\s(on\w+)\s*=/i)?.[1];
  const motivo = /<script/i.test(crudo) ? 'una etiqueta <code>&lt;script&gt;</code>' : atributo ? `el atributo <code>${escapar(atributo)}</code>` : 'HTML escrito a mano';
  ctx.avisos.push({ linea: primera + i, texto: `Se quitó ${motivo}: podía correr código (XSS).` });
  return { nodo: nodo(ctx, 'html', primera, i, j, { texto: crudo }), hasta: j };
}

function leerParrafo(lineas, i, primera, ctx) {
  let j = i + 1;
  while (j < lineas.length && lineas[j].trim() && !LECTORES.some(({ empieza }) => empieza.test(lineas[j]))) j++;
  const contenido = lineas.slice(i, j).map((l) => l.trim()).join(' ');
  return { nodo: nodo(ctx, 'parrafo', primera, i, j, { texto: contenido, html: enLinea(contenido, ctx, primera + i) }), hasta: j };
}

function aHtml(nodos) {
  return nodos.map((n) => {
    const marca = `data-nodo="${n.id}"`;
    switch (n.tipo) {
      case 'titulo': return `<h${n.nivel} ${marca}>${n.html}</h${n.nivel}>`;
      case 'parrafo': return `<p ${marca}>${n.html}</p>`;
      case 'codigo': return `<pre ${marca}><code>${colorearBloque(n.texto)}</code></pre>`;
      case 'separador': return `<hr ${marca}>`;
      case 'cita': return `<blockquote ${marca}>${aHtml(n.hijos)}</blockquote>`; // PASO 5
      case 'lista': return `<${n.ordenada ? 'ol' : 'ul'} ${marca}>${aHtml(n.hijos)}</${n.ordenada ? 'ol' : 'ul'}>`; // PASO 5
      case 'item': return `<li ${marca}>${n.html}${aHtml(n.hijos)}</li>`; // PASO 5
      default: return ''; // el HTML pegado no se muestra
    }
  }).join('');
}

let colorearBloque = escapar; // el código de un bloque, tal cual: el paso 6 le da colores

const vista = $('#vista');
const avisos = $('#avisos');

/** Lee el documento y pinta todo lo que depende de él */
function actualizar() {
  documentoActual().texto = texto.value;
  const ctx = { ids: 0, avisos: [] };
  estado.nodos = parsear(texto.value.split('\n'), 1, ctx);
  estado.avisos = ctx.avisos;
  // es seguro: enLinea y aHtml escaparon todo lo que escribió la persona
  vista.innerHTML = aHtml(estado.nodos) || '<p class="vista-vacia">Escribe algo a la izquierda y aquí verás cómo queda.</p>';
  pintarAvisos();
  pintarResaltado(); // PASO 6
  pintarArbol(); // PASO 7
  guardarPronto(); // PASO 9
}

let avisosPintados = '';
function pintarAvisos() {
  const icono = '<svg class="icono" aria-hidden="true"><use href="#i-escudo" /></svg>';
  const html = estado.avisos.length
    ? estado.avisos.map(({ linea, texto: mensaje }) => `<p>${icono}<span><b>Línea ${linea}.</b> ${mensaje}</span></p>`).join('')
    : `<p class="bien">${icono}<span>Nada peligroso en este documento.</span></p>`;
  // #avisos es role="status": cada cambio se lee en voz alta, así que solo se toca si cambió
  if (html === avisosPintados) return;
  avisosPintados = html;
  avisos.innerHTML = html;
}

let pedido = 0;
texto.addEventListener('input', () => {
  documentoActual().texto = texto.value; // ya mismo: si cambias de documento antes del cuadro, no se pierde la tecla
  // leer y pintar, un cuadro por vez: si escribes rápido, se lee una vez por cuadro
  cancelAnimationFrame(pedido);
  pedido = requestAnimationFrame(actualizar);
});
// FIN PASO 4


// PASO 5: la recursión, para lo que va adentro de otra cosa
// Una cita puede tener párrafos, listas y hasta otra cita, y un ítem de
// lista puede tener otra lista adentro. En vez de un caso para cada
// combinación, el lector quita su propia marca (el «>» o la sangría) y
// le pasa esas líneas a parsear(), la misma función de siempre.

const ITEM = /^(\s*)([-*+]|\d+[.)])\s+(.*)$/;

function leerCita(lineas, i, primera, ctx) {
  let j = i;
  while (j < lineas.length && /^>/.test(lineas[j])) j++;
  const adentro = lineas.slice(i, j).map((l) => l.replace(/^>\s?/, ''));
  const cita = nodo(ctx, 'cita', primera, i, j);
  cita.hijos = parsear(adentro, primera + i, ctx);
  return { nodo: cita, hasta: j };
}

function leerLista(lineas, i, primera, ctx) {
  const [, sangria, marca] = lineas[i].match(ITEM);
  const items = [];
  let j = i;
  while (j < lineas.length) {
    const m = lineas[j].match(ITEM);
    if (m && m[1].length === sangria.length) {
      items.push({ desde: j, contenido: m[3], debajo: [] });
    } else if (items.length && lineas[j].startsWith(sangria + '  ') && lineas[j].trim()) {
      items.at(-1).debajo.push(lineas[j].slice(sangria.length + 2)); // lo que va dentro del ítem, sin su sangría
    } else break;
    j++;
  }
  const lista = nodo(ctx, 'lista', primera, i, j, { ordenada: /\d/.test(marca) });
  lista.hijos = items.map(({ desde, contenido, debajo }) => {
    const item = nodo(ctx, 'item', primera, desde, desde + 1 + debajo.length, { texto: contenido, html: enLinea(contenido, ctx, primera + desde) });
    item.hijos = parsear(debajo, primera + desde + 1, ctx);
    return item;
  });
  return { nodo: lista, hasta: j };
}

LECTORES.push({ empieza: /^>/, leer: leerCita }, { empieza: ITEM, leer: leerLista });
// FIN PASO 5


// PASO 6: el Markdown con colores
// Un textarea solo muestra texto de un color. El truco: debajo hay un <pre>
// con el mismo texto, la misma letra y el mismo tamaño, pero con colores;
// el textarea, encima, tiene el texto transparente y solo se ve su cursor.
// Al desplazar uno, se desplaza el otro. Los colores salen de las mismas
// expresiones regulares del parser.

const resaltado = $('#resaltado');
const gris = (marca) => `<span class="t-marca">${escapar(marca)}</span>`;

function colorearEnLinea(cadena) {
  let html = '';
  let desde = 0;
  for (const x of cadena.matchAll(EN_LINEA)) {
    html += escapar(cadena.slice(desde, x.index));
    const [todo, tildes, codigo, alt, imagen, etiqueta, url, fuerte, em] = x;
    if (codigo !== undefined) html += gris(tildes) + `<span class="t-cod">${escapar(codigo)}</span>` + gris(tildes);
    else if (imagen !== undefined) html += gris('![') + `<span class="t-em">${escapar(alt)}</span>` + gris('](') + `<span class="t-url">${escapar(imagen)}</span>` + gris(')');
    else if (url !== undefined) html += gris('[') + `<span class="t-enlace">${escapar(etiqueta)}</span>` + gris('](') + `<span class="${urlSegura(url) ? 't-url' : 't-peligro'}">${escapar(url)}</span>` + gris(')');
    else if (fuerte !== undefined) html += gris('**') + `<span class="t-fuerte">${escapar(fuerte)}</span>` + gris('**');
    else html += gris('*') + `<span class="t-em">${escapar(em)}</span>` + gris('*');
    desde = x.index + todo.length;
  }
  return html + escapar(cadena.slice(desde));
}

function colorear(fuente) {
  let enCodigo = false;
  return fuente.split('\n').map((linea) => {
    if (/^```/.test(linea)) {
      enCodigo = !enCodigo;
      return gris(linea);
    }
    if (enCodigo) return colorearCodigo(linea);
    let x;
    if ((x = linea.match(/^(#{1,6}\s+)(.*)$/))) return gris(x[1]) + `<span class="t-titulo">${colorearEnLinea(x[2])}</span>`;
    if (/^\s*<\/?[a-zA-Z!]/.test(linea)) return `<span class="t-peligro">${escapar(linea)}</span>`;
    if ((x = linea.match(/^((?:>\s?)+)(.*)$/))) return gris(x[1]) + `<span class="t-cita">${colorearEnLinea(x[2])}</span>`;
    if ((x = linea.match(/^(\s*(?:[-*+]|\d+[.)])\s+)(.*)$/))) return gris(x[1]) + colorearEnLinea(x[2]);
    if (/^\s*([-*_])(\s*\1){2,}\s*$/.test(linea)) return gris(linea);
    return colorearEnLinea(linea);
  });
}

// El código de los bloques también va con colores: otra expresión regular,
// con un grupo por tipo de pieza (comentario, cadena, palabra clave, número)
const JS = /(\/\/.*$)|('(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*")|\b(const|let|var|function|return|if|else|for|of|new|class|await|async)\b|\b(\d+)\b/g;
const CLASES = ['t-comentario', 't-cadena', 't-clave', 't-numero'];

function colorearCodigo(linea) {
  let html = '';
  let desde = 0;
  for (const x of linea.matchAll(JS)) {
    const grupo = x.slice(1).findIndex((parte) => parte !== undefined); // cuál de los cuatro grupos coincidió
    html += escapar(linea.slice(desde, x.index)) + `<span class="${CLASES[grupo]}">${escapar(x[0])}</span>`;
    desde = x.index + x[0].length;
  }
  return `<span class="t-codigo">${html + escapar(linea.slice(desde))}</span>`;
}
colorearBloque = (codigo) => codigo.split('\n').map(colorearCodigo).join('\n');

function pintarResaltado() {
  const lineas = colorear(texto.value);
  // el <pre> necesita una línea más al final, o el último salto no ocupa lugar
  // un renglón por línea, con su número (el CSS lo dibuja a la izquierda, con ::before)
  resaltado.innerHTML = lineas.map((html, i) => `<span class="renglon" data-linea="${i + 1}">${html}</span>`).join('');
  resaltado.closest('.capas').classList.add('coloreado'); // desde ahora, el textarea deja ver los colores de abajo
  seguirDesplazamiento();
}

function seguirDesplazamiento() {
  resaltado.parentElement.scrollTop = texto.scrollTop;
}
texto.addEventListener('scroll', seguirDesplazamiento);
// FIN PASO 6


// PASO 7: el árbol del documento, dibujado como un plano
// El árbol se pinta con la misma idea que se leyó: una función que dibuja
// una lista de nodos, y para los hijos de cada nodo se llama a sí misma.
// Arriba, cuántos nodos hay y cuántos niveles de profundidad tiene: dos
// funciones recursivas más, de una línea cada una.

const arbol = $('#arbol');

const contar = (nodos = []) => nodos.reduce((suma, n) => suma + 1 + contar(n.hijos), 0);
const profundidad = (nodos = []) => (nodos.length ? 1 + Math.max(...nodos.map((n) => profundidad(n.hijos))) : 0);

function resumen(n) {
  // el texto del HTML que armó el parser: un <template> no carga imágenes ni corre nada
  const plano = (html) => {
    const molde = document.createElement('template');
    molde.innerHTML = html;
    return molde.content.textContent.trim();
  };
  const corto = (cadena) => (cadena.length > 26 ? `${cadena.slice(0, 25)}…` : cadena);
  switch (n.tipo) {
    case 'titulo': return [`h${n.nivel}`, corto(plano(n.html))];
    case 'parrafo': {
      const imagen = n.texto.match(/^!\[([^\]]*)\]\(.*\)$/); // un párrafo que es solo una imagen
      return imagen ? ['img', corto(imagen[1])] : ['p', corto(plano(n.html))];
    }
    case 'item': return ['li', corto(plano(n.html))];
    case 'lista': return [n.ordenada ? 'ol' : 'ul', `${n.hijos.length} ítems`];
    case 'cita': return ['blockquote', `${n.hijos.length} ${n.hijos.length === 1 ? 'bloque' : 'bloques'}`];
    case 'codigo': return ['pre', n.lenguaje || 'código'];
    case 'separador': return ['hr', ''];
    default: return ['html', 'quitado'];
  }
}

function ramas(nodos) {
  const ul = document.createElement('ul');
  ul.className = 'ramas';
  for (const n of nodos) {
    const li = document.createElement('li');
    const boton = document.createElement('button');
    const [nombre, detalle] = resumen(n);
    boton.type = 'button';
    boton.className = n.tipo === 'html' ? 'nodo quitado' : 'nodo';
    boton.dataset.nodo = n.id;
    boton.innerHTML = `<b>${nombre}</b>${detalle ? `<span>· ${escapar(detalle)}</span>` : ''}`;
    boton.title = n.linea === n.fin ? `Línea ${n.linea}` : `Líneas ${n.linea} a ${n.fin}`;
    li.append(boton);
    if (n.hijos?.length) li.append(ramas(n.hijos));
    ul.append(li);
  }
  return ul;
}

function pintarArbol() {
  const total = contar(estado.nodos);
  $('#arbol-cuenta').textContent = `${total} ${total === 1 ? 'nodo' : 'nodos'} · ${profundidad(estado.nodos)} niveles`;
  if (!total) {
    arbol.innerHTML = '<p class="arbol-vacio">El documento está vacío.</p>';
    return;
  }
  arbol.replaceChildren(ramas(estado.nodos));
  marcarNodo(document.activeElement === texto ? nodoEnLinea(estado.nodos, lineaDelCursor())?.id ?? null : estado.marcado); // PASO 8
}
// FIN PASO 7


// PASO 8: el árbol y el texto, conectados
// Tocar un nodo del árbol selecciona sus líneas en el editor y lo marca en
// la vista previa. Y al revés: al mover el cursor por el editor, el árbol
// marca el nodo más profundo que contiene esa línea. Las dos búsquedas
// recorren el árbol con recursión.

/** El nodo con ese id, buscando en todo el árbol */
function buscar(nodos, id) {
  for (const n of nodos) {
    if (n.id === id) return n;
    const adentro = buscar(n.hijos ?? [], id);
    if (adentro) return adentro;
  }
  return null;
}

/** El nodo más profundo que contiene esa línea */
function nodoEnLinea(nodos, linea) {
  const n = nodos.find((x) => x.linea <= linea && linea <= x.fin);
  return n ? nodoEnLinea(n.hijos ?? [], linea) ?? n : null;
}

function marcarNodo(id) {
  estado.marcado = id;
  for (const viejo of document.querySelectorAll('.nodo[aria-current], .vista .marcado')) {
    viejo.removeAttribute('aria-current');
    viejo.classList.remove('marcado');
  }
  if (id == null) return;
  arbol.querySelector(`.nodo[data-nodo="${id}"]`)?.setAttribute('aria-current', 'true');
  vista.querySelector(`[data-nodo="${id}"]`)?.classList.add('marcado');
  const n = buscar(estado.nodos, id);
  for (const renglon of resaltado.children) {
    const linea = Number(renglon.dataset.linea);
    renglon.classList.toggle('actual', Boolean(n) && n.linea <= linea && linea <= n.fin);
  }
}

/** Dónde empieza cada línea, en caracteres: para seleccionar con setSelectionRange */
function inicioDeLinea(linea) {
  return texto.value.split('\n').slice(0, linea - 1).reduce((suma, l) => suma + l.length + 1, 0);
}

arbol.addEventListener('click', (evento) => {
  const boton = evento.target.closest('.nodo');
  if (!boton) return;
  const n = buscar(estado.nodos, Number(boton.dataset.nodo));
  marcarNodo(n.id);
  texto.focus({ preventScroll: true });
  texto.setSelectionRange(inicioDeLinea(n.linea), inicioDeLinea(n.fin + 1) - 1);
  texto.scrollTop = (n.linea - 3) * parseFloat(getComputedStyle(texto).lineHeight);
  vista.querySelector(`[data-nodo="${n.id}"]`)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
});

/** En qué línea está el cursor */
const lineaDelCursor = () => texto.value.slice(0, texto.selectionStart).split('\n').length;

document.addEventListener('selectionchange', () => {
  // solo con el cursor quieto: con una selección (por ejemplo, la que hizo el árbol), no se cambia la marca
  if (document.activeElement !== texto || texto.selectionStart !== texto.selectionEnd) return;
  marcarNodo(nodoEnLinea(estado.nodos, lineaDelCursor())?.id ?? null);
});
// FIN PASO 8


// PASO 9: varios documentos, guardados en localStorage
// Los documentos se guardan como JSON en localStorage, medio segundo
// después de la última tecla: así no se escribe en cada letra. «Nuevo» crea
// uno con un título para cambiar, y «Borrar» pide confirmación.

const CLAVE = 'plano-documentos';
let temporizadorGuardar;

function cargarDocumentos() {
  try {
    const guardado = JSON.parse(localStorage.getItem(CLAVE));
    if (Array.isArray(guardado?.documentos) && guardado.documentos.length) {
      estado.documentos = guardado.documentos;
      estado.actual = guardado.documentos.some((doc) => doc.id === guardado.actual) ? guardado.actual : guardado.documentos[0].id;
    }
  } catch {} // sin nada guardado (o roto), quedan los de ejemplo
}

function guardarPronto() {
  clearTimeout(temporizadorGuardar);
  temporizadorGuardar = setTimeout(guardar, 500);
  // el nombre de la pestaña sigue al primer título
  const pestana = documentos.querySelector(`[data-id="${estado.actual}"] span`);
  if (pestana) pestana.textContent = nombreDe(documentoActual());
}

function guardar() {
  try {
    localStorage.setItem(CLAVE, JSON.stringify({ documentos: estado.documentos, actual: estado.actual }));
  } catch {
    avisar('No se pudo guardar: el navegador no deja usar localStorage.');
  }
}

$('#nuevo').addEventListener('click', () => {
  const doc = { id: `doc-${Date.now()}`, texto: '# Documento nuevo\n\n' };
  estado.documentos.push(doc);
  abrir(doc.id);
  texto.focus();
  texto.setSelectionRange(2, 17); // «Documento nuevo», listo para escribir encima
  guardar();
});

$('#borrar').addEventListener('click', () => {
  const doc = documentoActual();
  if (!confirm(`¿Borrar «${nombreDe(doc)}»? No se puede deshacer.`)) return;
  estado.documentos = estado.documentos.filter((otro) => otro !== doc);
  if (!estado.documentos.length) estado.documentos.push({ id: `doc-${Date.now()}`, texto: '# Documento nuevo\n\n' });
  abrir(estado.documentos[0].id);
  guardar();
  avisar(`Se borró «${nombreDe(doc)}».`);
});
// FIN PASO 9


// PASO 10: exportar a un archivo HTML
// La vista previa ya es HTML seguro: se pone dentro de una página completa,
// con su título y un poco de estilo, se convierte en un Blob y se descarga
// con un <a download>, igual que en el proyecto 16.

const ESTILO_EXPORTADO = 'body{max-width:68ch;margin:40px auto;padding:0 20px;background:#0b1f3a;color:#d6e6ff;font:17px/1.6 system-ui,sans-serif}'
  + 'h1,h2,h3,strong{color:#fff}a{color:#7cc4ff}img{max-width:100%;height:auto}blockquote{margin:0;padding:8px 16px;border:1px solid #24497a;color:#9fb6d6}'
  + 'code{font-family:ui-monospace,monospace;color:#9ff0c4}pre{padding:12px;background:#0a1c35;border:1px solid #24497a;overflow-x:auto}pre code{color:#d6e6ff}'
  + '.t-comentario{color:#7f9cc4;font-style:italic}.t-cadena{color:#9ff0c4}.t-clave{color:#7cc4ff}.t-numero{color:#b9d4ff}';

function paginaExportada() {
  const titulo = escapar(nombreDe(documentoActual()));
  return `<!doctype html>\n<html lang="es">\n<head>\n<meta charset="utf-8">\n<title>${titulo}</title>\n<style>${ESTILO_EXPORTADO}</style>\n</head>\n<body>\n${aHtml(estado.nodos)}\n</body>\n</html>\n`;
}

$('#exportar').addEventListener('click', () => {
  const archivo = new Blob([paginaExportada()], { type: 'text/html' });
  const enlace = document.createElement('a');
  enlace.href = URL.createObjectURL(archivo);
  enlace.download = `${nombreDe(documentoActual()).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'documento'}.html`;
  enlace.click();
  setTimeout(() => URL.revokeObjectURL(enlace.href), 1000);
  avisar(`Se descargó ${enlace.download}.`);
});
// FIN PASO 10


// ARRANQUE (desde el PASO 1): abre el primer documento (desde el paso 9, el último que se usó)
arrancar();
