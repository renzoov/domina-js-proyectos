// Pruebas del Editor de Markdown (Plano), una por paso.
// Las corre herramientas/proyectos.mjs (en el repositorio de domina-js) con Playwright:
// abre la página con el app.js tal como queda después de cada paso y evalúa cada prueba
// en ella. Corren en orden, en la misma página. Cada paso abre la página en un navegador
// limpio: localStorage empieza vacío.

/** Espera hasta que la condición se cumpla (o pase el tiempo) */
const esperarHasta = (condicion, ms = 3000) => `await (async () => {
  const fin = Date.now() + ${ms};
  while (!(${condicion}) && Date.now() < fin) await new Promise((listo) => setTimeout(listo, 30));
})()`;
const tipos = (nodos) => `${nodos}.map((n) => n.tipo).join(',')`;

export const pruebas = [
  {
    paso: 1,
    que: 'tres documentos de ejemplo, sus pestañas con el nombre del primer título, y los paneles del teléfono',
    codigo: `(() => {
      const pestanas = [...document.querySelectorAll('#documentos button')];
      const nombres = pestanas.map((b) => b.textContent.trim()).join('|') === 'Ceviche limeño|Clase 7: expresiones regulares|Viaje a Cusco';
      const nombre = nombreDe({ texto: 'hola\\n## Dos  ' }) === 'Dos' && nombreDe({ texto: 'sin títulos' }) === 'Sin título';
      pestanas[1].click();
      const abre = document.querySelector('#texto').value.startsWith('# Clase 7') && estado.actual === 'ejemplo-2'
        && document.querySelector('#documentos [aria-current]').dataset.id === 'ejemplo-2';
      document.querySelector('#pestanas [data-panel="arbol"]').click();
      const panel = document.querySelector('#mesa').dataset.panel === 'arbol' && document.querySelector('#pestanas [data-panel="arbol"]').getAttribute('aria-pressed') === 'true';
      document.querySelector('#pestanas [data-panel="editor"]').click();
      abrir('ejemplo-1');
      return EJEMPLOS.length === 3 && nombres && nombre && abre && panel;
    })()`,
  },
  {
    paso: 2,
    que: 'escapar() vuelve texto el HTML, y urlSegura() rechaza javascript: y data:',
    codigo: `(() => escapar('<img onerror="x">') === '&lt;img onerror=&quot;x&quot;&gt;' && escapar("a & 'b'") === 'a &amp; &#39;b&#39;'
      && urlSegura('https://es.wikipedia.org') && urlSegura('mailto:hola@ejemplo.pe') && urlSegura('fotos/cusco.jpg')
      && !urlSegura('javascript:alert(1)') && !urlSegura('  JavaScript:alert(1)') && !urlSegura('data:text/html,<script>x</script>'))()`,
  },
  {
    paso: 3,
    que: 'enLinea(): negrita, cursiva, código, enlaces con formato adentro, y los enlaces peligrosos quitados',
    codigo: `(() => {
      const basico = enLinea('Hola **mundo** y *tú*') === 'Hola <strong>mundo</strong> y <em>tú</em>';
      const codigo = enLinea('usa \`<b>\` así') === 'usa <code>&lt;b&gt;</code> así';
      const enlace = enLinea('[**ya**](https://ejemplo.pe)') === '<a href="https://ejemplo.pe" target="_blank" rel="noopener noreferrer"><strong>ya</strong></a>';
      const imagen = enLinea('![Cusco](fotos/cusco.jpg)') === '<img src="fotos/cusco.jpg" alt="Cusco">';
      const ctx = { avisos: [] };
      const peligro = enLinea('[clic](javascript:alert(1))', ctx, 7) === 'clic' && ctx.avisos.length === 1 && ctx.avisos[0].linea === 7;
      return basico && codigo && enlace && imagen && peligro && enLinea('<script>') === '&lt;script&gt;';
    })()`,
  },
  {
    paso: 4,
    que: 'los bloques: títulos, párrafos, código y el HTML pegado, que se quita con su aviso; la vista previa en vivo',
    codigo: `(async () => {
      const ctx = { ids: 0, avisos: [] };
      const nodos = parsear(['# Hola', '', 'texto uno', 'texto dos', '\`\`\`js', 'a < b', '\`\`\`', '', '<script>robar()</script>'], 1, ctx);
      const arbol = ${tipos('nodos')} === 'titulo,parrafo,codigo,html' && nodos[1].texto === 'texto uno texto dos' && nodos[1].linea === 3 && nodos[1].fin === 4
        && nodos[2].texto === 'a < b' && nodos[2].lenguaje === 'js' && nodos[3].linea === 9 && ctx.avisos.length === 1;
      const html = aHtml(nodos);
      const pre = document.createElement('template');
      pre.innerHTML = html;
      const seguro = pre.content.querySelector('pre[data-nodo="2"] code')?.textContent === 'a < b' && html.includes('a &lt; b') && !html.includes('<script');
      const vista = document.querySelector('#vista h1')?.textContent === 'Ceviche limeño' && !document.querySelector('#vista [onerror]')
        && document.querySelector('#avisos').textContent.includes('onerror');
      const area = document.querySelector('#texto');
      const antes = area.value;
      area.value = antes + '\\n\\nUn **párrafo** nuevo';
      area.dispatchEvent(new Event('input'));
      ${esperarHasta("document.querySelector('#vista > :last-child')?.textContent === 'Un párrafo nuevo'")};
      const vivo = document.querySelector('#vista > :last-child').innerHTML === 'Un <strong>párrafo</strong> nuevo';
      area.value = antes;
      area.dispatchEvent(new Event('input'));
      ${esperarHasta("document.querySelector('#vista > :last-child')?.textContent !== 'Un párrafo nuevo'")};
      return arbol && seguro && vista && vivo;
    })()`,
  },
  {
    paso: 5,
    que: 'la recursión: citas dentro de citas, listas dentro de ítems y listas numeradas',
    codigo: `(() => {
      const ctx = { ids: 0, avisos: [] };
      const [cita] = parsear(['> uno', '> > dos', '>', '> - a', '> - b'], 1, ctx);
      const citas = cita.tipo === 'cita' && ${tipos('cita.hijos')} === 'parrafo,cita,lista' && cita.hijos[1].hijos[0].texto === 'dos' && cita.hijos[2].hijos.length === 2;
      const [lista, numerada] = parsear(['- a', '  - b', '  - c', '- d', '', '1. x', '2. y'], 1, { ids: 0, avisos: [] });
      const anidada = lista.tipo === 'lista' && !lista.ordenada && lista.hijos.length === 2 && lista.hijos[0].hijos[0].tipo === 'lista'
        && lista.hijos[0].hijos[0].hijos.length === 2 && lista.hijos[0].fin === 3 && lista.hijos[0].hijos[0].hijos[1].linea === 3;
      const html = aHtml([lista]);
      return citas && anidada && numerada.ordenada && html.startsWith('<ul data-nodo="0"><li data-nodo="1">a<ul data-nodo="2"><li data-nodo="3">b</li>')
        && document.querySelectorAll('#vista ul > li').length === 3 && document.querySelector('#vista blockquote p') !== null;
    })()`,
  },
  {
    paso: 6,
    que: 'el Markdown con colores, debajo del textarea, con un número por línea',
    codigo: `(() => {
      const lineas = document.querySelector('#texto').value.split('\\n').length;
      const capa = document.querySelector('.capas').classList.contains('coloreado') && document.querySelectorAll('#resaltado .renglon').length === lineas
        && document.querySelector('#resaltado .t-peligro')?.textContent.includes('onerror');
      const colores = colorear('**a** y [b](javascript:x)')[0].includes('<span class="t-fuerte">a</span>') && colorear('[b](javascript:x)')[0].includes('t-peligro');
      const codigo = colorear('\`\`\`\\n# no es título\\n\`\`\`');
      return capa && colores && codigo[1].includes('t-cod') && !codigo[1].includes('t-titulo');
    })()`,
  },
  {
    paso: 7,
    que: 'el árbol: un botón por nodo, con sus ramas, y cuántos nodos y niveles tiene',
    codigo: `(() => {
      abrir('ejemplo-1');
      const ceviche = contar(estado.nodos) === 15 && profundidad(estado.nodos) === 2 && document.querySelectorAll('#arbol .nodo').length === 15
        && document.querySelector('#arbol-cuenta').textContent === '15 nodos · 2 niveles' && document.querySelector('#arbol .nodo.quitado') !== null
        && document.querySelector('#arbol > ul > li:nth-child(3) .nodo').textContent === 'img· Ceviche con camote';
      abrir('ejemplo-2');
      const clase = profundidad(estado.nodos) === 4 && document.querySelectorAll('#arbol ul ul ul').length > 0;
      abrir('ejemplo-1');
      return ceviche && clase && contar([]) === 0 && profundidad([]) === 0;
    })()`,
  },
  {
    paso: 8,
    que: 'tocar un nodo selecciona sus líneas y lo marca en la vista; mover el cursor marca su nodo',
    codigo: `(async () => {
      abrir('ejemplo-1');
      const lista = estado.nodos.find((n) => n.tipo === 'lista');
      document.querySelector('#arbol .nodo[data-nodo="' + lista.id + '"]').click();
      const area = document.querySelector('#texto');
      const selecciona = area.selectionStart === inicioDeLinea(8) && area.selectionEnd === inicioDeLinea(11) - 1
        && document.querySelector('#arbol .nodo[aria-current]').dataset.nodo === String(lista.id) && document.querySelector('#vista ul.marcado') !== null;
      area.focus();
      area.setSelectionRange(inicioDeLinea(16) + 3, inicioDeLinea(16) + 3);
      ${esperarHasta("buscar(estado.nodos, estado.marcado)?.linea === 16")};
      const cursor = buscar(estado.nodos, estado.marcado).tipo === 'item' && document.querySelector('#vista li.marcado')?.textContent.startsWith('Exprime');
      return selecciona && cursor && nodoEnLinea(estado.nodos, 9).tipo === 'item' && nodoEnLinea(estado.nodos, 2) === null && buscar(estado.nodos, 999) === null;
    })()`,
  },
  {
    paso: 9,
    que: 'los documentos se guardan en localStorage; «Nuevo» y «Borrar» funcionan',
    codigo: `(async () => {
      const area = document.querySelector('#texto');
      area.value = area.value.replace('# Ceviche limeño', '# Ceviche de mi casa');
      area.dispatchEvent(new Event('input'));
      ${esperarHasta("localStorage.getItem('plano-documentos')?.includes('Ceviche de mi casa')", 2000)};
      const guarda = JSON.parse(localStorage.getItem('plano-documentos')).documentos.length === 3
        && document.querySelector('#documentos [aria-current] span').textContent === 'Ceviche de mi casa';
      document.querySelector('#nuevo').click();
      const nuevo = estado.documentos.length === 4 && area.value.startsWith('# Documento nuevo') && area.selectionStart === 2 && area.selectionEnd === 17
        && document.querySelectorAll('#documentos button').length === 4;
      const original = window.confirm;
      window.confirm = () => true;
      document.querySelector('#borrar').click();
      window.confirm = original;
      const borra = estado.documentos.length === 3 && JSON.parse(localStorage.getItem('plano-documentos')).documentos.length === 3;
      area.value = area.value.replace('# Ceviche de mi casa', '# Ceviche limeño');
      area.dispatchEvent(new Event('input'));
      return guarda && nuevo && borra;
    })()`,
  },
  {
    paso: 10,
    que: 'exportar arma una página HTML completa y segura, y la descarga',
    codigo: `(() => {
      abrir('ejemplo-1');
      const pagina = paginaExportada();
      const bien = pagina.startsWith('<!doctype html>') && pagina.includes('<title>Ceviche limeño</title>') && pagina.includes('<h1 data-nodo="0">Ceviche limeño</h1>')
        && !pagina.includes('onerror') && !pagina.includes('<script');
      const crear = URL.createObjectURL;
      let blob = null;
      URL.createObjectURL = (b) => { blob = b; return crear(b); };
      const clic = HTMLAnchorElement.prototype.click;
      let descarga = '';
      HTMLAnchorElement.prototype.click = function () { descarga = this.download; };
      document.querySelector('#exportar').click();
      URL.createObjectURL = crear;
      HTMLAnchorElement.prototype.click = clic;
      return bien && blob?.type === 'text/html' && descarga === 'ceviche-limeno.html';
    })()`,
  },
];
