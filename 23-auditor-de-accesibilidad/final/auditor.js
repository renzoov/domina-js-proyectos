// ─────────────────────────────────────────────────────────────
// Auditor de accesibilidad: Radiografía
// Proyecto 23 de domina-js: https://domina-js.pages.dev/proyectos
//
// Revisa la página donde se carga: la de ejemplo (index.html) o cualquier otra,
// desde un marcador del navegador. No usa nada del HTML de la página:
// el panel se arma desde aquí, dentro de un Shadow DOM.
//
// El código va en el orden en que se construye en la guía.
// Cada parte empieza con «PASO n» y termina con «FIN PASO n».
// Una línea que termina en «// PASO n» se agrega más tarde, en ese paso,
// dentro de código que ya estaba escrito.
// ─────────────────────────────────────────────────────────────

'use strict';

// De dónde se cargó este archivo: el CSS y las fuentes del panel están a su lado.
// (Si lo pegas en la consola no hay <script>, y se usa la copia publicada.)
const BASE = document.currentScript?.src || 'https://domina-js-proyectos.pages.dev/23-auditor-de-accesibilidad/final/auditor.js';

// El id del elemento que lleva el panel: el auditor no se revisa a sí mismo
const ID_PANEL = 'auditor-rayos';

const GRAVEDADES = ['grave', 'serio', 'leve'];

const estado = {
  hallazgos: [],         // los problemas encontrados, ordenados por gravedad
  pasan: 0,              // cuántas revisiones salieron bien
  elegido: null,         // el hallazgo que se está mirando
  filtro: 'todos',       // qué gravedad muestra el informe
  ignorados: new Set(),  // las claves de los hallazgos que decidiste ignorar (PASO 8)
};

// Cada vez que algo cambia se llama a pintar(), y pintar() hace todo lo que hay en este Set.
const alPintar = new Set();
function pintar() {
  for (const tarea of alPintar) tarea();
}

// Los hallazgos que cuentan: los que no ignoraste
const activos = () => estado.hallazgos.filter((h) => !estado.ignorados.has(h.clave));

/** Escapa un texto para meterlo en HTML */
const escapar = (texto) => String(texto).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

// El panel: su HTML ya está hecho. Se pone dentro del Shadow DOM en el PASO 5.
const PLANTILLA = `
<section class="panel" aria-label="Radiografía, el auditor de accesibilidad">
  <header class="barra">
    <h2 class="marca"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="3" width="16" height="18" rx="2"/><path d="M12 6v12M8 9h8M8 12h8M9 15h6"/></svg>Radiografía</h2>
    <p class="sitio" id="sitio"></p>
    <p class="cuentas" id="cuentas"></p>
    <div class="botones">
      <button type="button" id="revisar" title="Revisar de nuevo"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12a8 8 0 1 1-2.3-5.6M20 4v5h-5"/></svg><span>Revisar</span></button>
      <button type="button" id="plegar" class="solo-angosto" aria-expanded="true">Ver página</button>
      <button type="button" id="cerrar" aria-label="Cerrar el auditor"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
    </div>
  </header>
  <div class="rayos" id="rayos">
    <p class="rotulo">El esqueleto · TreeWalker</p>
    <canvas id="placa" role="img" aria-label="La página en radiografía: el contorno de cada elemento, y una mancha en cada problema"></canvas>
    <i class="ventana" id="ventana" hidden></i>
    <i class="barrido" id="barrido"></i>
  </div>
  <section class="informe" id="informe" aria-labelledby="informe-titulo">
    <header class="informe-cabeza">
      <h3 id="informe-titulo">Informe · <span id="total">0</span> hallazgos</h3>
      <button type="button" id="achicar" aria-expanded="true" aria-controls="informe-cuerpo" aria-label="Achicar el informe"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button>
    </header>
    <div class="informe-cuerpo" id="informe-cuerpo">
      <div class="filtros" role="group" aria-label="Mostrar">
        <button type="button" data-filtro="todos" aria-pressed="true">Todos</button>
        <button type="button" data-filtro="grave" aria-pressed="false">Graves</button>
        <button type="button" data-filtro="serio" aria-pressed="false">Serios</button>
        <button type="button" data-filtro="leve" aria-pressed="false">Leves</button>
      </div>
      <ol class="hallazgos" id="hallazgos"></ol>
      <p class="vacio" id="vacio" hidden>Nada que mostrar con este filtro.</p>
      <div class="detalle" id="detalle" hidden></div>
      <p class="pasan" id="pasan"></p>
    </div>
  </section>
  <p class="aviso" id="aviso" role="status"></p>
</section>
<div class="marco" id="marco" hidden><span id="marco-n"></span></div>`;


// PASO 1: Recorrer la página
// Un TreeWalker recorre los elementos en el orden en que están en la página.
// Su filtro decide, para cada uno, si se mira (ACCEPT), se salta él solo (SKIP)
// o se salta con todo lo que tiene adentro (REJECT).
const NO_SE_MIRAN = new Set(['script', 'style', 'template', 'noscript', 'link', 'meta', 'head']);

/** ¿Se ve este elemento? (los que están con display: none o visibility: hidden, no) */
function visible(elemento) {
  if (elemento.checkVisibility) return elemento.checkVisibility({ visibilityProperty: true });
  const estilo = getComputedStyle(elemento);
  return estilo.display !== 'none' && estilo.visibility !== 'hidden';
}

/** Todos los elementos visibles de la página (o de una parte), en orden. Entra en los Shadow DOM abiertos. */
function* recorrer(raiz = document.body) {
  const caminante = document.createTreeWalker(raiz, NodeFilter.SHOW_ELEMENT, {
    acceptNode(nodo) {
      if (nodo.id === ID_PANEL || NO_SE_MIRAN.has(nodo.localName)) return NodeFilter.FILTER_REJECT;
      return visible(nodo) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
    },
  });
  for (let nodo = caminante.nextNode(); nodo; nodo = caminante.nextNode()) {
    yield nodo;
    if (nodo.shadowRoot) yield* recorrer(nodo.shadowRoot);
  }
}

/** Los textos que tiene un elemento justo adentro (sin los de sus hijos), sin los que son solo espacios */
function textosDe(elemento) {
  return [...elemento.childNodes].filter((nodo) => nodo.nodeType === Node.TEXT_NODE && nodo.data.trim());
}

/** Un selector CSS corto para nombrar un elemento en el informe: p.meta, figure.portada > img… */
function selectorDe(elemento) {
  if (elemento === document.documentElement) return 'html';
  const partes = [];
  for (let nodo = elemento; nodo?.nodeType === Node.ELEMENT_NODE && nodo !== document.body && partes.length < 4; nodo = nodo.parentElement) {
    if (nodo.id) {
      partes.unshift('#' + CSS.escape(nodo.id));
      break;
    }
    let parte = nodo.localName;
    const clase = nodo.classList[0];
    if (clase) parte += '.' + CSS.escape(clase);
    // Si con la clase ya hay uno solo en la página, alcanza
    if (clase && document.querySelectorAll([parte, ...partes].join(' > ')).length === 1) {
      partes.unshift(parte);
      break;
    }
    // Si no, se dice cuál es entre sus hermanos de la misma etiqueta
    const iguales = nodo.parentElement ? [...nodo.parentElement.children].filter((h) => h.localName === nodo.localName) : [];
    if (iguales.length > 1) parte += `:nth-of-type(${iguales.indexOf(nodo) + 1})`;
    partes.unshift(parte);
    if (document.querySelectorAll(partes.join(' > ')).length === 1) break;
  }
  return partes.join(' > ');
}
// FIN PASO 1


// PASO 2: Las reglas, con herencia
// Cada regla es una clase que hereda de Regla. La base dice qué sabe hacer una regla
// (a qué elementos se aplica, cómo los revisa, cómo se arregla lo que encuentra),
// y cada hija cambia solo lo suyo. auditar() no conoce ninguna regla en particular:
// les pide a todas lo mismo.
class Hallazgo {
  constructor(regla, elemento, datos = {}) {
    this.regla = regla;
    this.elemento = elemento;
    this.datos = datos;
    this.clave = `${regla.id} ${selectorDe(elemento)}`;
  }
  get gravedad() { return this.regla.gravedad; }
  get titulo() { return this.regla.titulo(this); }
  get explicacion() { return this.regla.explicacion(this); }
  get arreglo() { return this.regla.arreglo(this); }
}

class Regla {
  id = 'regla';
  categoria = '';
  gravedad = 'leve';
  /** Antes de recorrer la página: las reglas que recuerdan algo lo ponen en cero aquí */
  empezar() {}
  /** ¿Esta regla mira este elemento? */
  aplica(elemento) { return false; }
  /** Revisa un elemento: devuelve un Hallazgo si tiene el problema, o null si pasa */
  revisar(elemento) { return null; }
  /** Después de recorrer: los problemas de la página entera */
  terminar() { return []; }
  titulo(hallazgo) { return 'Problema'; }
  explicacion(hallazgo) { return ''; }
  arreglo(hallazgo) { return ''; }
  /** Un arreglo de prueba, aplicado en la página misma (PASO 8) */
  probar(hallazgo) {}
}

/** El nombre que un lector de pantalla dice para un elemento (una versión simple de la regla del W3C) */
function nombreAccesible(elemento) {
  const ids = elemento.getAttribute('aria-labelledby');
  if (ids) {
    const texto = ids.split(/\s+/).map((id) => document.getElementById(id)?.textContent ?? '').join(' ').trim();
    if (texto) return texto;
  }
  const etiqueta = elemento.getAttribute('aria-label')?.trim();
  if (etiqueta) return etiqueta;
  if (elemento.labels?.length) return [...elemento.labels].map((l) => l.textContent).join(' ').trim();
  if (elemento.localName === 'img') return elemento.getAttribute('alt')?.trim() ?? '';
  // El texto de adentro, contando el alt de las imágenes y saltando lo que está escondido para el lector
  let texto = '';
  const caminante = document.createTreeWalker(elemento, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, {
    acceptNode: (nodo) => (nodo.nodeType === Node.ELEMENT_NODE && nodo.getAttribute('aria-hidden') === 'true'
      ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT),
  });
  for (let nodo = caminante.nextNode(); nodo; nodo = caminante.nextNode()) {
    if (nodo.nodeType === Node.TEXT_NODE) texto += nodo.data;
    else if (nodo.localName === 'img') texto += ' ' + (nodo.getAttribute('alt') ?? '');
  }
  return texto.replace(/\s+/g, ' ').trim() || elemento.getAttribute('title')?.trim() || '';
}

/** Palabras sacadas de un nombre de archivo o de una clase: «machu-picchu.jpg» → «Machu picchu» */
function palabrasDe(texto) {
  const limpio = decodeURIComponent(texto).replace(/\.[a-z0-9]+$/i, '').replace(/[-_#.]+/g, ' ').trim();
  return limpio ? limpio[0].toUpperCase() + limpio.slice(1) : '';
}

class ReglaAlt extends Regla {
  id = 'alt';
  categoria = 'Imágenes';
  gravedad = 'grave';
  aplica(elemento) { return elemento.localName === 'img' && elemento.getAttribute('role') !== 'presentation'; }
  revisar(img) { return img.hasAttribute('alt') ? null : new Hallazgo(this, img, { archivo: img.src.split('/').pop() }); }
  titulo() { return 'Imagen sin texto alternativo'; }
  explicacion() {
    return 'No tiene alt: un lector de pantalla dice «imagen» y nada más, o lee el nombre del archivo. Si la foto cuenta algo, describe lo que muestra; si es solo un adorno, pon alt="".';
  }
  arreglo(h) { return `<img src="${h.datos.archivo}" alt="Describe lo que muestra la foto">`; }
  probar(h) { h.elemento.alt = palabrasDe(h.datos.archivo); }
}

class ReglaNombre extends Regla {
  id = 'nombre';
  categoria = 'Formularios';
  gravedad = 'grave';
  aplica(elemento) {
    return elemento.localName === 'button' || (elemento.localName === 'a' && elemento.hasAttribute('href'))
      || elemento.getAttribute('role') === 'button';
  }
  revisar(elemento) {
    if (nombreAccesible(elemento)) return null;
    // Una idea de nombre, sacada de su id o su clase: <button class="buscar"> → «Buscar»
    return new Hallazgo(this, elemento, { sugerido: palabrasDe(elemento.id || elemento.classList[0] || '') || 'Describe qué hace' });
  }
  titulo(h) { return h.elemento.localName === 'a' ? 'Enlace sin nombre' : 'Botón sin nombre'; }
  explicacion() { return 'No tiene texto, aria-label ni title: un lector de pantalla dice solo «botón», sin decir para qué es.'; }
  arreglo(h) { return `<${h.elemento.localName} aria-label="${h.datos.sugerido}">…</${h.elemento.localName}>`; }
  probar(h) { h.elemento.setAttribute('aria-label', h.datos.sugerido); }
}

class ReglaEtiqueta extends Regla {
  id = 'etiqueta';
  categoria = 'Formularios';
  gravedad = 'grave';
  aplica(elemento) {
    if (elemento.localName === 'select' || elemento.localName === 'textarea') return true;
    return elemento.localName === 'input' && !['hidden', 'submit', 'button', 'reset', 'image'].includes(elemento.type);
  }
  revisar(campo) {
    if (nombreAccesible(campo)) return null;
    return new Hallazgo(this, campo, { placeholder: campo.placeholder });
  }
  titulo() { return 'Campo sin etiqueta'; }
  explicacion(h) {
    return h.datos.placeholder
      ? `Solo tiene placeholder («${h.datos.placeholder}»): desaparece apenas escribes, y varios lectores de pantalla no lo leen.`
      : 'Nada dice qué hay que escribir en él.';
  }
  arreglo(h) {
    const nombre = h.elemento.name || 'campo';
    return `<label for="${nombre}">Tu correo</label>\n<input id="${nombre}" type="${h.elemento.type}">`;
  }
  probar(h) { h.elemento.setAttribute('aria-label', h.datos.placeholder || 'Campo'); }
}

const VAGOS = new Set(['clic aquí', 'click aquí', 'aquí', 'click here', 'here', 'leer más', 'ver más', 'más', 'link', 'enlace']);

class ReglaEnlaceVago extends Regla {
  id = 'vago';
  categoria = 'Enlaces';
  gravedad = 'leve';
  aplica(elemento) { return elemento.localName === 'a' && elemento.hasAttribute('href'); }
  revisar(enlace) {
    const texto = nombreAccesible(enlace).toLowerCase().replace(/[.:!¡]/g, '').trim();
    if (!VAGOS.has(texto)) return null;
    // Una idea de texto, sacada de adónde lleva: #album-de-fotos → «Album de fotos»
    const destino = enlace.getAttribute('href').split(/[/#?]/).filter(Boolean).pop() ?? '';
    return new Hallazgo(this, enlace, { texto: enlace.textContent.trim(), sugerido: palabrasDe(destino) || 'Adónde lleva el enlace' });
  }
  titulo() { return 'Enlace que no dice adónde va'; }
  explicacion(h) {
    return `Dice «${h.datos.texto}». Quien recorre la lista de enlaces de la página escucha eso, sin la frase de alrededor.`;
  }
  arreglo(h) { return `<a href="${h.elemento.getAttribute('href')}">${h.datos.sugerido}</a>`; }
  probar(h) { h.elemento.textContent = h.datos.sugerido; }
}

class ReglaIdioma extends Regla {
  id = 'idioma';
  categoria = 'Página';
  gravedad = 'leve';
  // No mira elementos: revisa la página entera al final
  terminar() {
    return document.documentElement.lang.trim() ? [] : [new Hallazgo(this, document.documentElement)];
  }
  titulo() { return 'La página no dice su idioma'; }
  explicacion() { return 'Falta lang en <html>: el lector de pantalla elige la voz por su cuenta, y puede leer el español con pronunciación en inglés.'; }
  arreglo() { return '<html lang="es">'; }
  probar() { document.documentElement.lang = (navigator.language || 'es').split('-')[0]; }
}

const REGLAS = [ReglaAlt, ReglaNombre, ReglaEtiqueta, ReglaEnlaceVago, ReglaIdioma];

/** Revisa la página entera con todas las reglas */
function auditar() {
  const reglas = REGLAS.map((Clase) => new Clase());
  const hallazgos = [];
  let pasan = 0;
  for (const regla of reglas) regla.empezar();
  for (const elemento of recorrer()) {
    for (const regla of reglas) {
      if (!regla.aplica(elemento)) continue;
      const hallazgo = regla.revisar(elemento);
      if (hallazgo) hallazgos.push(hallazgo);
      else pasan++;
    }
  }
  for (const regla of reglas) hallazgos.push(...regla.terminar());
  // Primero los graves; dentro de cada gravedad, en el orden de la página
  hallazgos.sort((a, b) => GRAVEDADES.indexOf(a.gravedad) - GRAVEDADES.indexOf(b.gravedad)
    || (a.elemento.compareDocumentPosition(b.elemento) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));
  estado.hallazgos = hallazgos;
  estado.pasan = pasan;
  return hallazgos;
}
// FIN PASO 2


// PASO 3: El contraste
// El color del texto y el de su fondo, convertidos a luminancia (cuánta luz dan),
// y la razón entre los dos. El texto chico necesita 4,5 : 1; el grande, 3 : 1.
const lienzoColor = document.createElement('canvas').getContext('2d', { willReadFrequently: true });

/** Cualquier color de CSS (rgb, hex, hsl, oklch…) a [r, g, b, a]: el canvas lo entiende por nosotros */
function colorDe(css) {
  // Al recibir un color, el canvas lo devuelve escrito como #rrggbb o rgba(r, g, b, a): se lee de ahí
  lienzoColor.fillStyle = '#000';
  lienzoColor.fillStyle = css;
  const normal = lienzoColor.fillStyle;
  if (normal.startsWith('#')) return [1, 3, 5].map((i) => parseInt(normal.slice(i, i + 2), 16)).concat(1);
  const numeros = normal.match(/^rgba?\(([^)]+)\)$/)?.[1].split(',').map(Number);
  if (numeros) return [numeros[0], numeros[1], numeros[2], numeros[3] ?? 1];
  // Los colores que no son sRGB (oklch, display-p3…): se pinta un píxel y se lee
  lienzoColor.clearRect(0, 0, 1, 1);
  lienzoColor.fillRect(0, 0, 1, 1);
  const [r, g, b, a] = lienzoColor.getImageData(0, 0, 1, 1).data;
  return [r, g, b, a / 255];
}

/** Pone un color con transparencia sobre otro opaco */
function mezclar([r, g, b, a], [r2, g2, b2]) {
  return [r * a + r2 * (1 - a), g * a + g2 * (1 - a), b * a + b2 * (1 - a), 1];
}

const hex = ([r, g, b]) => '#' + [r, g, b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');

/** La luminancia relativa, como la define WCAG: 0 es negro, 1 es blanco */
function luminancia([r, g, b]) {
  const canal = (v) => {
    const c = v / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * canal(r) + 0.7152 * canal(g) + 0.0722 * canal(b);
}

/** La razón de contraste entre dos colores: de 1 (iguales) a 21 (negro y blanco) */
function contraste(a, b) {
  const [claro, oscuro] = [luminancia(a), luminancia(b)].sort((x, y) => y - x);
  return (claro + 0.05) / (oscuro + 0.05);
}

const formatoRazon = (razon) => `${(Math.floor(razon * 100) / 100).toFixed(2).replace('.', ',')} : 1`;

/** El fondo que hay detrás de un elemento: sube por sus padres juntando capas, hasta una opaca. null si hay una imagen. */
function fondoDe(elemento) {
  const capas = [];
  for (let nodo = elemento; nodo; nodo = nodo.parentElement ?? nodo.getRootNode().host) {
    const estilo = getComputedStyle(nodo);
    if (estilo.backgroundImage !== 'none') return null;
    const color = colorDe(estilo.backgroundColor);
    if (color[3] > 0) capas.push(color);
    if (color[3] === 1) break;
  }
  // Abajo de todo, el blanco de la ventana
  return capas.reduceRight((abajo, capa) => mezclar(capa, abajo), [255, 255, 255, 1]);
}

/** Acerca el color del texto al negro o al blanco hasta que llegue al mínimo */
function sugerirColor(texto, fondo, minimo) {
  const hacia = contraste([0, 0, 0], fondo) >= contraste([255, 255, 255], fondo) ? [0, 0, 0] : [255, 255, 255];
  for (let t = 0.01; t <= 1; t += 0.01) {
    const color = texto.map((v, i) => Math.round(v + (hacia[i] - v) * t));
    if (contraste(color, fondo) >= minimo) return color;
  }
  return hacia;
}

class ReglaContraste extends Regla {
  id = 'contraste';
  categoria = 'Contraste';
  gravedad = 'serio';
  aplica(elemento) { return textosDe(elemento).length > 0; }
  revisar(elemento) {
    const estilo = getComputedStyle(elemento);
    const fondo = fondoDe(elemento);
    if (!fondo) return null;  // con una imagen de fondo no se puede saber: no se cuenta
    const texto = mezclar(colorDe(estilo.color), fondo);
    const tamano = parseFloat(estilo.fontSize);
    const grande = tamano >= 24 || (tamano >= 18.66 && Number(estilo.fontWeight) >= 700);
    const minimo = grande ? 3 : 4.5;
    const razon = contraste(texto, fondo);
    if (razon >= minimo) return null;
    return new Hallazgo(this, elemento, { texto, fondo, razon, minimo, grande, sugerido: sugerirColor(texto, fondo, minimo) });
  }
  titulo(h) { return `Poco contraste: ${formatoRazon(h.datos.razon)}`; }
  explicacion(h) {
    const { texto, fondo, minimo, grande } = h.datos;
    return `El texto ${hex(texto)} sobre ${hex(fondo)} casi no se distingue. ${grande ? 'El texto grande' : 'El texto de este tamaño'} necesita ${String(minimo).replace('.', ',')} : 1.`;
  }
  arreglo(h) { return `${selectorDe(h.elemento)} {\n  color: ${hex(h.datos.sugerido)};\n}`; }
  probar(h) { h.elemento.style.color = hex(h.datos.sugerido); }
}

REGLAS.push(ReglaContraste);
// FIN PASO 3


// PASO 4: Los títulos en orden
// Esta regla tiene memoria: recuerda el nivel del título anterior.
// Por eso usa empezar(), que la base deja vacío: lo pone en cero antes de cada revisión.
class ReglaTitulos extends Regla {
  id = 'titulos';
  categoria = 'Títulos';
  gravedad = 'serio';
  empezar() {
    this.anterior = 0;
    this.hayH1 = false;
  }
  aplica(elemento) { return /^h[1-6]$/.test(elemento.localName); }
  revisar(titulo) {
    const nivel = Number(titulo.localName[1]);
    const anterior = this.anterior;
    this.anterior = nivel;
    if (nivel === 1) this.hayH1 = true;
    // Bajar de a uno (h1 → h2) o volver a subir (h3 → h2) está bien; saltar (h1 → h3), no
    if (anterior && nivel > anterior + 1) return new Hallazgo(this, titulo, { de: anterior, a: nivel });
    return null;
  }
  titulo(h) { return `Título fuera de orden: h${h.datos.de} → h${h.datos.a}`; }
  explicacion(h) {
    return `Después de un h${h.datos.de} viene un h${h.datos.a}: falta un h${h.datos.de + 1}. Quien recorre la página por sus títulos cree que se saltó una sección.`;
  }
  arreglo(h) { return `<h${h.datos.de + 1}>${h.elemento.textContent.trim()}</h${h.datos.de + 1}>`; }
  probar(h) {
    // Un elemento no puede cambiar de etiqueta: se arma otro igual y se cambia por el viejo
    const nuevo = document.createElement(`h${h.datos.de + 1}`);
    for (const atributo of h.elemento.attributes) nuevo.setAttribute(atributo.name, atributo.value);
    nuevo.append(...h.elemento.childNodes);
    h.elemento.replaceWith(nuevo);
  }
}

REGLAS.push(ReglaTitulos);
// FIN PASO 4


// PASO 5: El panel, en un Shadow DOM
// El panel vive dentro de un shadow root: los estilos de la página no lo alcanzan,
// y los suyos no se escapan a la página. Así se ve igual en cualquier sitio.
let anfitrion = null;    // el elemento que lleva el shadow root
let sombra = null;       // el shadow root
let control = null;      // un AbortController: al cerrar, saca todos los oyentes de una vez
let margenOriginal = '';

const $p = (selector) => sombra.querySelector(selector);

let ocultarAviso;
function avisar(texto) {
  const aviso = $p('#aviso');
  aviso.textContent = texto;
  aviso.classList.add('visible');
  clearTimeout(ocultarAviso);
  ocultarAviso = setTimeout(() => aviso.classList.remove('visible'), 4000);
}

/** Las fuentes del panel: @font-face no funciona dentro de un shadow root, va en la página */
function cargarFuentes() {
  if (document.getElementById(ID_PANEL + '-fuentes')) return;
  const url = (archivo) => new URL(`fuentes/${archivo}`, BASE);
  const estilo = document.createElement('style');
  estilo.id = ID_PANEL + '-fuentes';
  estilo.textContent = [['IBM Plex Sans Condensed', 400, 'plex-cond-400'], ['IBM Plex Sans Condensed', 600, 'plex-cond-600'],
    ['IBM Plex Sans Condensed', 700, 'plex-cond-700'], ['IBM Plex Mono', 400, 'plex-mono-400'], ['IBM Plex Mono', 500, 'plex-mono-500']]
    .map(([familia, peso, archivo]) => `@font-face{font-family:'${familia}';font-weight:${peso};font-display:swap;src:url(${url(archivo + '.woff2')}) format('woff2')}`)
    .join('\n');
  document.head.append(estilo);
}

/** En pantallas anchas, corre la página a la izquierda para que el panel no la tape */
const ancho = matchMedia('(min-width: 900px)');
function hacerLugar() {
  document.documentElement.style.marginRight = anfitrion && ancho.matches ? `${Math.min(innerWidth / 2, 760)}px` : margenOriginal;
}

function abrirAuditor() {
  if (anfitrion) return;
  cargarFuentes();
  anfitrion = document.createElement('div');
  anfitrion.id = ID_PANEL;
  // Estilos en línea: ganan a cualquier regla de la página que apunte a los div
  anfitrion.style.cssText = 'position:fixed;inset:0;z-index:2147483647;pointer-events:none;margin:0;padding:0;border:0;background:none;';
  sombra = anfitrion.attachShadow({ mode: 'open' });
  // Mientras el CSS no llega, el panel queda invisible (el CSS le devuelve la opacidad)
  sombra.innerHTML = `<style>.panel,.marco{opacity:0}</style><link rel="stylesheet" href="${new URL('auditor.css', BASE)}">${PLANTILLA}`;
  document.body.append(anfitrion);
  // Cuando llega el CSS, el panel cambia de forma: se pinta de nuevo
  sombra.querySelector('link').addEventListener('load', () => pintar());
  margenOriginal = document.documentElement.style.marginRight;
  control = new AbortController();
  const { signal } = control;

  hacerLugar();
  addEventListener('resize', hacerLugar, { signal });
  $p('#sitio').textContent = location.host || 'archivo local';
  $p('#cerrar').addEventListener('click', cerrarAuditor, { signal });
  $p('#revisar').addEventListener('click', () => revisar(true), { signal });
  $p('#achicar').addEventListener('click', () => {
    const abierto = $p('#achicar').getAttribute('aria-expanded') === 'true';
    $p('#achicar').setAttribute('aria-expanded', String(!abierto));
    $p('#achicar').setAttribute('aria-label', abierto ? 'Agrandar el informe' : 'Achicar el informe');
    $p('#informe').classList.toggle('achicado', abierto);
  }, { signal });
  // En pantallas angostas el panel tapa todo: este botón lo baja para ver la página
  $p('#plegar').addEventListener('click', () => {
    const plegado = $p('.panel').classList.toggle('plegado');
    $p('#plegar').setAttribute('aria-expanded', String(!plegado));
    $p('#plegar').textContent = plegado ? 'Ver panel' : 'Ver página';
    pintar();
  }, { signal });
  sombra.addEventListener('keydown', (evento) => {
    if (evento.key === 'Escape') cerrarAuditor();
  }, { signal });
  for (const boton of sombra.querySelectorAll('[data-filtro]')) {
    boton.addEventListener('click', () => {
      estado.filtro = boton.dataset.filtro;
      pintar();
    }, { signal });
  }
  conectarRayos(); // PASO 6
  conectarInforme(); // PASO 7
  conectarCambios(); // PASO 8
  revisar(true);
}

function cerrarAuditor() {
  if (!anfitrion) return;
  control.abort();
  anfitrion.remove();
  anfitrion = sombra = null;
  estado.elegido = null;
  document.documentElement.style.marginRight = margenOriginal;
}

/** Revisa de nuevo y lo muestra todo */
function revisar(conBarrido = false) {
  auditar();
  if (estado.elegido) estado.elegido = estado.hallazgos.find((h) => h.clave === estado.elegido.clave) ?? null;
  pintar();
  if (conBarrido) {
    const rayos = $p('#rayos');
    rayos.classList.remove('barriendo');
    void rayos.offsetWidth;  // así la animación vuelve a empezar
    rayos.classList.add('barriendo');
  }
}

/** El nombre de la gravedad, en plural o en singular */
const nombreGravedad = (gravedad, cuantos = 1) => (cuantos === 1 ? gravedad : gravedad + 's');

function pintarInforme() {
  if (!sombra) return;
  const lista = activos();
  const cuenta = (g) => lista.filter((h) => h.gravedad === g).length;
  $p('#cuentas').innerHTML = GRAVEDADES.map((g) => `<span class="${g}"><b>${cuenta(g)}</b> ${nombreGravedad(g, cuenta(g))}</span>`).join(' ');
  $p('#total').textContent = lista.length;
  $p('#pasan').textContent = `${estado.pasan} revisiones pasan`;
  for (const boton of sombra.querySelectorAll('[data-filtro]')) boton.setAttribute('aria-pressed', String(boton.dataset.filtro === estado.filtro));

  const mostrados = estado.hallazgos.filter((h) => estado.filtro === 'todos' || h.gravedad === estado.filtro);
  $p('#hallazgos').innerHTML = mostrados.map((h) => {
    const ignorado = estado.ignorados.has(h.clave);
    return `<li><button type="button" class="fila ${h.gravedad}${ignorado ? ' ignorado' : ''}" data-clave="${escapar(h.clave)}" aria-current="${h === estado.elegido}">
      <b>${lista.indexOf(h) + 1 || '·'}</b><span>${escapar(h.titulo)}</span><code>${escapar(selectorDe(h.elemento))}</code>
      <em>${ignorado ? 'Ignorado' : h.gravedad}</em></button></li>`;
  }).join('');
  $p('#vacio').hidden = mostrados.length > 0;
}

alPintar.add(pintarInforme);
// FIN PASO 5


// PASO 6: La radiografía
// Un canvas dibuja la página entera en chico: el contorno de cada elemento que
// devuelve recorrer(), una raya por cada línea de texto, las fotos en negativo,
// y una mancha que brilla en cada hallazgo. Un recuadro marca la parte que se ve.
const rayos = { escala: 1, manchas: [] };

/** Dónde está un elemento en la página entera (no en la ventana) */
function rectDe(elemento) {
  const r = elemento.getBoundingClientRect();
  return { x: r.left + scrollX, y: r.top + scrollY, ancho: r.width, alto: r.height };
}

/** El punto de la radiografía donde va la mancha de un hallazgo */
function puntoDe(hallazgo) {
  if (hallazgo.elemento === document.documentElement) return { x: 14, y: 14 };
  const r = rectDe(hallazgo.elemento);
  return { x: (r.x + r.ancho / 2) * rayos.escala, y: (r.y + Math.min(r.alto, 200) / 2) * rayos.escala };
}

function dibujarRayos() {
  // Hasta que llega el CSS, el panel no tiene su forma: no hay dónde dibujar
  if (!sombra?.querySelector('link').sheet) return;
  const placa = $p('#placa');
  const caja = $p('#rayos');
  const anchoPlaca = caja.clientWidth - 36;
  const altoPlaca = caja.clientHeight - 52;
  const anchoPagina = document.documentElement.getBoundingClientRect().width;
  const altoPagina = document.documentElement.scrollHeight;
  // La página entera a la vista, como una placa; si es muy larga, por lo menos a la mitad del ancho
  // (y nunca más de 15.000 píxeles de alto: un canvas tan alto ya no se dibuja)
  const porAncho = anchoPlaca / anchoPagina;
  rayos.escala = Math.min(Math.max(Math.min(porAncho, altoPlaca / altoPagina), porAncho * 0.5), 15000 / altoPagina);
  const ancho = anchoPagina * rayos.escala;
  const alto = altoPagina * rayos.escala;
  const ppp = devicePixelRatio || 1;
  placa.width = Math.round(ancho * ppp);
  placa.height = Math.round(alto * ppp);
  placa.style.width = `${ancho}px`;
  placa.style.height = `${alto}px`;
  caja.style.setProperty('--alto-placa', `${alto}px`);

  const ctx = placa.getContext('2d');
  ctx.setTransform(ppp * rayos.escala, 0, 0, ppp * rayos.escala, 0, 0);
  ctx.fillStyle = '#061a25';
  ctx.fillRect(0, 0, anchoPagina, altoPagina);
  const linea = 1 / rayos.escala;  // una línea de 1 píxel en la radiografía, sea cual sea la escala

  for (const elemento of recorrer()) {
    const r = rectDe(elemento);
    if (!r.ancho || !r.alto) continue;
    if (elemento.localName === 'img' && elemento.complete && elemento.naturalWidth) {
      // La foto en negativo y teñida de celeste, como en el negatoscopio
      ctx.save();
      ctx.filter = 'grayscale(1) invert(1) sepia(1) hue-rotate(150deg) saturate(2) brightness(.6)';
      ctx.globalAlpha = 0.75;
      // Recorta la foto como la muestra la página (object-fit: cover), para que no se estire
      const escala = Math.max(r.ancho / elemento.naturalWidth, r.alto / elemento.naturalHeight);
      const sw = r.ancho / escala;
      const sh = r.alto / escala;
      ctx.drawImage(elemento, (elemento.naturalWidth - sw) / 2, (elemento.naturalHeight - sh) / 2, sw, sh, r.x, r.y, r.ancho, r.alto);
      ctx.restore();
    }
    ctx.strokeStyle = 'rgba(127, 233, 255, .38)';
    ctx.lineWidth = linea;
    ctx.strokeRect(r.x, r.y, r.ancho, r.alto);
    // El texto: una raya por cada renglón, del ancho que ocupa
    ctx.fillStyle = 'rgba(191, 244, 255, .4)';
    for (const texto of textosDe(elemento)) {
      const rango = document.createRange();
      rango.selectNodeContents(texto);
      for (const renglon of rango.getClientRects()) {
        const alto = renglon.height * 0.42;
        ctx.fillRect(renglon.left + scrollX, renglon.top + scrollY + (renglon.height - alto) / 2, renglon.width, alto);
      }
    }
  }

  // Las manchas, en coordenadas de la radiografía
  ctx.setTransform(ppp, 0, 0, ppp, 0, 0);
  ctx.globalCompositeOperation = 'lighter';
  rayos.manchas = [];
  activos().forEach((hallazgo, i) => {
    const { x, y } = puntoDe(hallazgo);
    const elegido = hallazgo === estado.elegido;
    const radio = elegido ? 36 : 24;
    const brillo = ctx.createRadialGradient(x, y, 0, x, y, radio);
    brillo.addColorStop(0, '#fff');
    brillo.addColorStop(0.2, '#ffc59b');
    brillo.addColorStop(0.45, 'rgba(255, 138, 61, .85)');
    brillo.addColorStop(1, 'rgba(255, 138, 61, 0)');
    ctx.fillStyle = brillo;
    ctx.fillRect(x - radio, y - radio, radio * 2, radio * 2);
    rayos.manchas.push({ x, y, hallazgo, n: i + 1 });
  });
  ctx.globalCompositeOperation = 'source-over';
  // El número de cada mancha, y un aro en la elegida
  ctx.font = '600 11px "IBM Plex Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const { x, y, hallazgo, n } of rayos.manchas) {
    if (hallazgo === estado.elegido) {
      ctx.strokeStyle = '#ffb37d';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, y, 22, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = '#04111a';
    ctx.fillText(n, x, y + 0.5);
  }
  moverVentana();
}

/** El recuadro que marca qué parte de la página se ve */
function moverVentana() {
  if (!sombra?.querySelector('link').sheet) return;
  const ventana = $p('#ventana');
  ventana.hidden = false;
  ventana.style.top = `${scrollY * rayos.escala}px`;
  ventana.style.height = `${innerHeight * rayos.escala}px`;
  ventana.style.width = $p('#placa').style.width;
  ventana.style.left = `${$p('#placa').offsetLeft}px`;
}

function conectarRayos() {
  const { signal } = control;
  const placa = $p('#placa');
  addEventListener('scroll', moverVentana, { passive: true, signal });
  // Cuando cambia el tamaño del panel (o de la ventana), se dibuja de nuevo
  let espera;
  const redibujar = () => {
    cancelAnimationFrame(espera);
    espera = requestAnimationFrame(dibujarRayos);
  };
  const observador = new ResizeObserver(redibujar);
  observador.observe($p('#rayos'));
  observador.observe(document.documentElement);
  signal.addEventListener('abort', () => {
    observador.disconnect();
    rayos.manchas = [];
  });
  // Las fotos que terminan de cargar después
  for (const img of document.images) if (!img.complete) img.addEventListener('load', redibujar, { once: true, signal });
  // Un clic en la radiografía: en una mancha, elige ese hallazgo; en otro lado, lleva la página ahí
  placa.addEventListener('click', (evento) => {
    const caja = placa.getBoundingClientRect();
    const x = evento.clientX - caja.left;
    const y = evento.clientY - caja.top;
    const mancha = rayos.manchas.find((m) => Math.hypot(m.x - x, m.y - y) < 20);
    if (mancha) return elegir(mancha.hallazgo); // PASO 7
    scrollTo({ top: y / rayos.escala - innerHeight / 2, behavior: suave() });
  }, { signal });
}

const suave = () => (matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth');

alPintar.add(dibujarRayos);
// FIN PASO 6


// PASO 7: Elegir un hallazgo
// Elegir uno lleva la página hasta el elemento, lo enmarca, y abre su detalle:
// qué pasa, el código del elemento, y cómo arreglarlo. El código va con colores.

/** Colores para un trozo de HTML o de CSS (ya escapado) */
function colorear(codigo) {
  return escapar(codigo).replace(
    /(&lt;\/?[\w-]+|\/?&gt;)|([\w-]+)(=)(&quot;[^&]*?&quot;)|(#[0-9a-f]{3,8}\b)|([\w-]+)(?=:\s)|([{}])/gi,
    (todo, etiqueta, atributo, igual, valor, color, propiedad, llave) => {
      if (etiqueta) return `<span class="c-etiqueta">${etiqueta}</span>`;
      if (atributo) return `<span class="c-atributo">${atributo}</span>=<span class="c-valor">${valor}</span>`;
      if (color) return `<span class="c-color">${color}</span>`;
      if (propiedad) return `<span class="c-propiedad">${propiedad}</span>`;
      return `<span class="c-llave">${llave}</span>`;
    });
}

/** La etiqueta de apertura de un elemento, acortada, para mostrarla en el detalle */
function codigoDe(elemento) {
  if (elemento === document.documentElement) return '<html>';
  const atributos = [...elemento.attributes].filter((a) => a.name !== 'style' || elemento.style.color).map((a) => {
    let valor = a.value;
    if (a.name === 'src' || a.name === 'href') valor = valor.split('/').pop();
    if (valor.length > 40) valor = valor.slice(0, 37) + '…';
    return ` ${a.name}="${valor}"`;
  }).join('');
  const texto = elemento.textContent.replace(/\s+/g, ' ').trim();
  const adentro = texto ? (texto.length > 36 ? texto.slice(0, 34) + '…' : texto) : '';
  const vacio = ['img', 'input', 'br', 'hr', 'meta', 'link', 'source'].includes(elemento.localName);
  return `<${elemento.localName}${atributos}>${vacio ? '' : `${adentro}</${elemento.localName}>`}`;
}

function elegir(hallazgo) {
  estado.elegido = hallazgo;
  pintar();
  if (!hallazgo) return;
  if (hallazgo.elemento === document.documentElement) scrollTo({ top: 0, behavior: suave() });
  else hallazgo.elemento.scrollIntoView({ block: 'center', behavior: suave() });
}

function pintarDetalle() {
  if (!sombra) return;
  const h = estado.elegido;
  const detalle = $p('#detalle');
  detalle.hidden = !h;
  if (!h) return;
  const n = activos().indexOf(h) + 1;
  let muestras = '';
  if (h.regla instanceof ReglaContraste) {
    const { texto, fondo, sugerido, minimo } = h.datos;
    muestras = `<div class="muestras">
      <span class="muestra" style="color:${hex(texto)};background:${hex(fondo)}">Aa<small>${formatoRazon(h.datos.razon)}</small></span>
      <span class="muestra" style="color:${hex(sugerido)};background:${hex(fondo)}">Aa<small>${formatoRazon(contraste(sugerido, fondo))}</small></span>
      <p>Necesita <b>${String(minimo).replace('.', ',')} : 1</b>. Con <code>${hex(sugerido)}</code> llega.</p></div>`;
  }
  const acciones = ['<button type="button" class="principal" data-accion="copiar">Copiar el arreglo</button>'];
  acciones.push('<button type="button" data-accion="probar">Probar en la página</button>'); // PASO 8
  acciones.push(`<button type="button" data-accion="ignorar">${estado.ignorados.has(h.clave) ? 'Recuperar' : 'Ignorar'}</button>`); // PASO 8
  detalle.innerHTML = `
    <p class="det-dato"><b>${n || '·'}</b> ${h.gravedad} · ${escapar(h.regla.categoria)}</p>
    <h4>${escapar(h.titulo)}</h4>
    <p>${escapar(h.explicacion)}</p>
    ${muestras}
    <p class="det-rotulo">El elemento</p>
    <pre><code>${colorear(codigoDe(h.elemento))}</code></pre>
    <p class="det-rotulo">El arreglo</p>
    <pre><code>${colorear(h.arreglo)}</code></pre>
    <div class="acciones">${acciones.join('')}</div>`;
}

/** El marco que rodea al elemento elegido en la página: lo sigue cuadro a cuadro */
let cuadroMarco = 0;
function seguirMarco() {
  cancelAnimationFrame(cuadroMarco);
  if (!sombra) return;
  const marco = $p('#marco');
  const h = estado.elegido;
  // En pantallas angostas el panel tapa la página: el marco solo va cuando está plegado
  const tapada = !ancho.matches && !$p('.panel').classList.contains('plegado');
  if (!h || h.elemento === document.documentElement || !h.elemento.isConnected || tapada) {
    marco.hidden = true;
    return;
  }
  const r = h.elemento.getBoundingClientRect();
  marco.hidden = false;
  marco.style.translate = `${r.left - 6}px ${r.top - 6}px`;
  marco.style.width = `${r.width + 12}px`;
  marco.style.height = `${r.height + 12}px`;
  $p('#marco-n').textContent = activos().indexOf(h) + 1 || '·';
  cuadroMarco = requestAnimationFrame(seguirMarco);
}

async function copiarArreglo() {
  try {
    await navigator.clipboard.writeText(estado.elegido.arreglo);
    avisar('Arreglo copiado.');
  } catch {
    avisar('El navegador no dejó copiar: selecciona el código y cópialo a mano.');
  }
}

function conectarInforme() {
  const { signal } = control;
  const lista = $p('#hallazgos');
  lista.addEventListener('click', (evento) => {
    const fila = evento.target.closest('.fila');
    if (fila) elegir(estado.hallazgos.find((h) => h.clave === fila.dataset.clave));
  }, { signal });
  // Con las flechas, de un hallazgo al siguiente
  lista.addEventListener('keydown', (evento) => {
    if (evento.key !== 'ArrowDown' && evento.key !== 'ArrowUp') return;
    evento.preventDefault();
    const filas = [...lista.querySelectorAll('.fila')];
    const actual = filas.indexOf(sombra.activeElement);
    const siguiente = filas[Math.max(0, Math.min(filas.length - 1, actual + (evento.key === 'ArrowDown' ? 1 : -1)))];
    if (!siguiente) return;
    elegir(estado.hallazgos.find((h) => h.clave === siguiente.dataset.clave));
    $p(`.fila[data-clave="${CSS.escape(siguiente.dataset.clave)}"]`)?.focus();
  }, { signal });
  $p('#detalle').addEventListener('click', (evento) => {
    const accion = evento.target.closest('[data-accion]')?.dataset.accion;
    if (accion === 'copiar') copiarArreglo();
    if (accion === 'probar') probarArreglo(); // PASO 8
    if (accion === 'ignorar') ignorar(estado.elegido); // PASO 8
  }, { signal });
  signal.addEventListener('abort', () => cancelAnimationFrame(cuadroMarco));
}

alPintar.add(pintarDetalle);
alPintar.add(seguirMarco);
// FIN PASO 7


// PASO 8: Seguir los cambios
// Un MutationObserver avisa cuando la página cambia. Entonces se revisa de nuevo,
// y lo que ya no está, se arregló. «Probar en la página» aplica un arreglo de prueba
// (cada regla sabe hacer el suyo), e «Ignorar» lo saca de la cuenta y lo recuerda.
const claveIgnorados = () => `rayos:ignorados:${location.host}${location.pathname}`;

function leerIgnorados() {
  try {
    estado.ignorados = new Set(JSON.parse(localStorage.getItem(claveIgnorados())) ?? []);
  } catch {
    estado.ignorados = new Set();
  }
}

function ignorar(hallazgo) {
  if (estado.ignorados.has(hallazgo.clave)) estado.ignorados.delete(hallazgo.clave);
  else estado.ignorados.add(hallazgo.clave);
  try {
    localStorage.setItem(claveIgnorados(), JSON.stringify([...estado.ignorados]));
  } catch {}
  avisar(estado.ignorados.has(hallazgo.clave) ? 'Ignorado: queda al final de la lista, y no cuenta.' : 'Recuperado.');
  pintar();
}

function probarArreglo() {
  const h = estado.elegido;
  h.regla.probar(h);
  avisar('Arreglo de prueba aplicado: recarga la página y vuelve como estaba.');
}

function conectarCambios() {
  const { signal } = control;
  leerIgnorados();
  let espera;
  const observador = new MutationObserver((cambios) => {
    // Los cambios que hace el propio auditor (el margen de <html>, su panel) no cuentan
    const ajenos = cambios.filter((c) => !(c.target === document.documentElement && c.attributeName === 'style')
      && ![...c.addedNodes, ...c.removedNodes].some((n) => n.id === ID_PANEL || n.id === ID_PANEL + '-fuentes'));
    if (!ajenos.length) return;
    clearTimeout(espera);
    espera = setTimeout(() => {
      const antes = estado.elegido;
      const lista = activos();
      revisar();
      // El elegido ya no está: se arregló. Pasa al que seguía.
      if (antes && !estado.elegido) {
        avisar(`Arreglado: ${antes.titulo}.`);
        const siguiente = activos()[Math.min(lista.indexOf(antes), activos().length - 1)] ?? null;
        estado.elegido = siguiente;
        pintar();
      }
    }, 250);
  });
  observador.observe(document.documentElement, { subtree: true, childList: true, attributes: true, characterData: true });
  signal.addEventListener('abort', () => {
    observador.disconnect();
    clearTimeout(espera);
  });
}
// FIN PASO 8


// ARRANQUE (desde el PASO 5): abrir el auditor apenas carga
abrirAuditor();
