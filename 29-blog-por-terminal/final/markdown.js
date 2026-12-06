// Markdown a HTML, sin librerías: lo justo para los posts de un blog.
// Lo usa tinta.js, en cada hilo (worker_threads). No toca archivos: recibe texto y devuelve texto.
//
//   ## Título          → <h2>
//   párrafo            → <p>          (las líneas seguidas son un solo párrafo)
//   - uno / 1. uno     → <ul> / <ol>
//   > cita             → <blockquote>
//   ```js … ```        → <pre><code>
//   ---                → <hr>
//   ![foto](x.jpg "pie") sola en su párrafo → <figure>
//   **negrita**, *cursiva*, `código` y [enlaces](https://…) dentro del texto

// PASO 3: dentro del texto
// Primero se escapa todo: así un «<script>» escrito en el post se ve tal cual, y no se ejecuta. Después
// se buscan los patrones de Markdown. Lo que va entre comillas invertidas se aparta antes, para que
// adentro no cambie nada: `**esto**` se ve con sus asteriscos.
export function escapar(texto) {
  return String(texto).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#39;');
}

/** ¿Este enlace se puede poner en un href? Solo http, https, mailto, anclas y rutas del mismo sitio */
export function enlaceSeguro(url) {
  if (/^(?:https?:|mailto:)/i.test(url)) return true;
  return !/^[\w+.-]*:/.test(url) && !url.startsWith('//'); // sin protocolo: es del mismo sitio (javascript: no pasa)
}

function imagen(alt, src) {
  if (!enlaceSeguro(src)) return escapar(alt);
  return `<img src="${escapar(src)}" alt="${escapar(alt)}" loading="lazy">`;
}

export function enLinea(texto) {
  const apartados = [];
  const apartar = (html) => `\u0000${apartados.push(html) - 1}\u0000`;
  let salida = texto.replace(/`([^`]+)`/g, (_, codigo) => apartar(`<code>${escapar(codigo)}</code>`));
  // Las fotos y los enlaces se arman con el texto original y se apartan ya armados
  salida = salida.replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, (_, alt, src) => apartar(imagen(alt, src)));
  salida = salida.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, etiqueta, href) => {
    const adentro = enLinea(etiqueta);
    return apartar(enlaceSeguro(href) ? `<a href="${escapar(href)}">${adentro}</a>` : adentro);
  });
  salida = escapar(salida)
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[^\w*])\*([^*\s][^*]*?)\*(?![\w*])/g, '$1<em>$2</em>')
    .replace(/(^|[^\w])_([^_\s][^_]*?)_(?!\w)/g, '$1<em>$2</em>');
  return salida.replace(/\u0000(\d+)\u0000/g, (_, n) => apartados[n]);
}
// FIN PASO 3

// PASO 4: los bloques
// Se recorre el texto línea por línea. Cada línea dice qué bloque empieza (un título, una lista, una
// cita…) o si sigue el que estaba abierto. Lo de adentro de cada bloque lo convierte enLinea(), del paso 3.
const TITULO = /^(#{1,6})\s+(.*)$/;
const VINETA = /^[-*]\s+(.*)$/;
const NUMERO = /^\d+[.)]\s+(.*)$/;
const CITA = /^>\s?(.*)$/;
const CERCA = /^```\s*([\w-]*)\s*$/;
const SEPARADOR = /^(?:-{3,}|\*{3,})$/;
const SOLO_FOTO = /^!\[([^\]]*)\]\(([^)\s]+)(?:\s+"([^"]*)")?\)$/;

export function convertir(markdown) {
  const lineas = markdown.replace(/\r\n?/g, '\n').split('\n');
  const html = [];
  let i = 0;
  while (i < lineas.length) {
    const linea = lineas[i].trimEnd();
    if (!linea.trim()) {
      i++;
      continue;
    }
    // Un bloque de código: todo, hasta la cerca que lo cierra, tal cual (solo escapado)
    const cerca = linea.match(CERCA);
    if (cerca) {
      const codigo = [];
      i++;
      while (i < lineas.length && !CERCA.test(lineas[i].trim())) codigo.push(lineas[i++]);
      i++; // la cerca que cierra
      const clase = cerca[1] ? ` class="lenguaje-${cerca[1]}"` : '';
      html.push(`<pre><code${clase}>${escapar(codigo.join('\n'))}</code></pre>`);
      continue;
    }
    const titulo = linea.match(TITULO);
    if (titulo) {
      const n = titulo[1].length;
      html.push(`<h${n}>${enLinea(titulo[2])}</h${n}>`);
      i++;
      continue;
    }
    if (SEPARADOR.test(linea.trim())) {
      html.push('<hr>');
      i++;
      continue;
    }
    // Las listas y las citas siguen mientras las líneas empiecen igual
    const lista = VINETA.test(linea) ? ['ul', VINETA] : NUMERO.test(linea) ? ['ol', NUMERO] : null;
    if (lista) {
      const [etiqueta, patron] = lista;
      const items = [];
      while (i < lineas.length && patron.test(lineas[i])) items.push(`<li>${enLinea(lineas[i++].match(patron)[1].trim())}</li>`);
      html.push(`<${etiqueta}>${items.join('')}</${etiqueta}>`);
      continue;
    }
    if (CITA.test(linea)) {
      const texto = [];
      while (i < lineas.length && CITA.test(lineas[i])) texto.push(lineas[i++].match(CITA)[1].trim());
      html.push(`<blockquote><p>${enLinea(texto.join(' '))}</p></blockquote>`);
      continue;
    }
    // Un párrafo: las líneas que siguen hasta una vacía o hasta que empiece otro bloque
    const parrafo = [];
    while (i < lineas.length && lineas[i].trim() && !empiezaBloque(lineas[i])) parrafo.push(lineas[i++].trim());
    const texto = parrafo.join(' ');
    const foto = texto.match(SOLO_FOTO);
    if (foto) {
      const [, alt, src, pie] = foto;
      html.push(`<figure>${imagen(alt, src)}${pie ? `<figcaption>${enLinea(pie)}</figcaption>` : ''}</figure>`);
    } else {
      html.push(`<p>${enLinea(texto)}</p>`);
    }
  }
  return html.join('\n');
}

function empiezaBloque(linea) {
  const t = linea.trim();
  return TITULO.test(t) || VINETA.test(t) || NUMERO.test(t) || CITA.test(t) || CERCA.test(t) || SEPARADOR.test(t);
}
// FIN PASO 4
