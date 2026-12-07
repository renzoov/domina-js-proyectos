// resaltado.ts: los colores del Markdown en el editor, y los del HTML en «Ver el código».
// Ya está hecho: es la misma idea del paso 6 del proyecto 18. Detrás del <textarea> (con el texto
// transparente) hay un <pre> con el mismo texto, escapado y con <span> de colores. Los dos tienen
// la misma letra, el mismo tamaño y el mismo relleno: se ven como uno solo.
// Lo peligroso (un on… o un «javascript:») va en rojo, para verlo antes de que llegue a la página.

const ESCAPES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };
export const escapar = (texto: string) => texto.replace(/[&<>"]/g, (c) => ESCAPES[c]);

const span = (clase: string, texto: string) => `<span class="${clase}">${escapar(texto)}</span>`;

const PELIGRO = /^(on\w+|href|src)$/i;
const ES_PELIGROSO = (nombre: string, valor: string) => /^on/i.test(nombre) || (PELIGRO.test(nombre) && /^\s*javascript:/i.test(valor));

// <etiqueta atributo="valor" …> y </etiqueta>
const ETIQUETA = /<(\/?)([a-zA-Z][\w-]*)((?:\s+[^\s=>/]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+))?)*)\s*(\/?)>/g;
const ATRIBUTO = /(\s+)([^\s=>/]+)(?:(\s*=\s*)("[^"]*"|'[^']*'|[^\s>]+))?/g;

function colorearAtributos(atributos: string): string {
  return atributos.replace(ATRIBUTO, (_, espacio: string, nombre: string, igual?: string, valor?: string) => {
    const malo = ES_PELIGROSO(nombre, valor?.replace(/^["']|["']$/g, '') ?? '');
    const marca = /^data-quitado$/i.test(nombre) ? 't-quitado' : malo ? 't-peligro' : '';
    const par = span('t-attr', nombre) + (igual ? span('t-marca', igual) + span('t-valor', valor ?? '') : '');
    return escapar(espacio) + (marca ? `<span class="${marca}">${par}</span>` : par);
  });
}

/** Un pedazo de HTML con colores: etiquetas, atributos y valores, y lo peligroso en rojo */
export function colorearHtml(html: string): string {
  let salida = '';
  let desde = 0;
  for (const m of html.matchAll(ETIQUETA)) {
    const [todo, cierre, nombre, atributos, sola] = m;
    salida += escapar(html.slice(desde, m.index));
    const clase = /^script$/i.test(nombre) ? 't-etiqueta t-peligro' : 't-etiqueta';
    salida += `<span class="${clase}">${escapar(`<${cierre}${nombre}`)}</span>${colorearAtributos(atributos)}<span class="t-etiqueta">${escapar(`${sola}>`)}</span>`;
    desde = m.index + todo.length;
  }
  return salida + escapar(html.slice(desde));
}

// Lo de adentro de una línea: código, imágenes, enlaces, negrita, cursiva, tachado y direcciones
const EN_LINEA = /(`[^`]+`)|(!?\[)([^\]]*)(\]\()([^)\s]*)(\))|(\*\*[^*]+\*\*)|(\*[^*\s][^*]*\*)|(~~[^~]+~~)|(https?:\/\/[^\s)<]+)|(<\/?[a-zA-Z][^>]*>)/g;

function colorearEnLinea(linea: string): string {
  let salida = '';
  let desde = 0;
  for (const m of linea.matchAll(EN_LINEA)) {
    salida += escapar(linea.slice(desde, m.index));
    const [todo, codigo, abre, texto, medio, url, cierra, fuerte, em, tachado, direccion, etiqueta] = m;
    if (codigo) salida += span('t-codigo', codigo);
    else if (abre) {
      const malo = /^\s*javascript:/i.test(url);
      const enlace = span('t-marca', abre) + span(abre === '[' ? 't-enlace' : 't-alt', texto) + span('t-marca', medio) + span(malo ? 't-peligro' : 't-url', url) + span('t-marca', cierra);
      salida += enlace;
    } else if (fuerte) salida += span('t-marca', '**') + span('t-fuerte', fuerte.slice(2, -2)) + span('t-marca', '**');
    else if (em) salida += span('t-marca', '*') + span('t-em', em.slice(1, -1)) + span('t-marca', '*');
    else if (tachado) salida += span('t-marca', '~~') + span('t-tachado', tachado.slice(2, -2)) + span('t-marca', '~~');
    else if (direccion) salida += span('t-url', direccion);
    else if (etiqueta) salida += colorearHtml(etiqueta);
    desde = m.index + todo.length;
  }
  return salida + escapar(linea.slice(desde));
}

/** El Markdown entero, línea por línea, con colores */
export function colorearMd(md: string): string {
  let enCodigo = false;
  const lineas = md.split('\n').map((linea) => {
    if (/^```/.test(linea)) {
      enCodigo = !enCodigo;
      return span('t-marca', linea);
    }
    if (enCodigo) return span('t-codigo', linea);
    const titulo = linea.match(/^(#{1,6}\s)(.*)$/);
    if (titulo) return span('t-marca', titulo[1]) + `<span class="t-titulo">${colorearEnLinea(titulo[2])}</span>`;
    if (/^\s*<\/?[a-zA-Z!]/.test(linea)) return colorearHtml(linea);
    if (/^\s*\|/.test(linea)) return linea.split('|').map((celda) => colorearEnLinea(celda)).join(span('t-marca', '|'));
    const lista = linea.match(/^(\s*)([-*+]|\d+[.)])(\s+)(\[[ xX]\]\s)?(.*)$/);
    if (lista) return escapar(lista[1]) + span('t-lista', lista[2]) + escapar(lista[3]) + (lista[4] ? span('t-casilla', lista[4]) : '') + colorearEnLinea(lista[5]);
    const cita = linea.match(/^(>\s?)(.*)$/);
    if (cita) return span('t-marca', cita[1]) + `<span class="t-cita">${colorearEnLinea(cita[2])}</span>`;
    return colorearEnLinea(linea);
  });
  // Un salto al final, para que el <pre> mida lo mismo que el textarea cuando el texto termina en una línea vacía
  return lineas.join('\n') + '\n';
}
