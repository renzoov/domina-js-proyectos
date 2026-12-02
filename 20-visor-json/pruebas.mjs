// Pruebas del Visor de JSON gigante (Explorador), una por paso.
// Las corre herramientas/proyectos.mjs (en el repositorio de domina-js) con Playwright:
// abre la página con el app.js tal como queda después de cada paso y evalúa cada prueba
// en ella. Corren en orden, en la misma página.

/** Espera hasta que la condición se cumpla (o pase el tiempo) */
const esperarHasta = (condicion, ms = 15000) => `await (async () => {
  const fin = Date.now() + ${ms};
  while (!(${condicion}) && Date.now() < fin) await new Promise((listo) => setTimeout(listo, 30));
})()`;
const cargado = esperarHasta('estado.datos !== undefined && estado.actual === 0');

export const pruebas = [
  {
    paso: 1,
    que: 'los archivos de ejemplo: 10.000 fotos fabricadas, uno roto, y el peso con su unidad',
    codigo: `(() => {
      const pocas = JSON.parse(crearEjemplo(12));
      const registro = pocas.fotos[1];
      const forma = pocas.fotos.length === 12 && registro.id === 2 && registro.lugar === 'Cusco' && registro.foto === 'fotos/cusco.jpg' && registro.etiquetas.length === 2;
      const roto = romper('{ "id": 6123, "x": 1 }') === '{ "id": 6123 "x": 1 }';
      const lista = [...document.querySelectorAll('#archivos button')].map((b) => b.textContent);
      return forma && roto && /^2\\skB$/.test(peso('x'.repeat(2000))) && lista.length === 3 && lista[0].startsWith('fotos.json')
        && document.querySelector('#archivo-titulo').textContent === 'fotos.json';
    })()`,
  },
  {
    paso: 2,
    que: 'el Web Worker lee el JSON y contesta con una promesa',
    codigo: `(async () => {
      const bien = await leer('{"a": [1, 2]}');
      const mal = await leer('{"a": ');
      ${cargado};
      return bien.valor.a[1] === 2 && typeof bien.ms === 'number' && typeof mal.error.mensaje === 'string' && mal.valor === undefined
        && estado.datos.fotos.length === 10000 && document.querySelector('#resumen').textContent.includes('Web Worker');
    })()`,
  },
  {
    paso: 3,
    que: 'la línea y la columna exactas de un error, y el fragmento con la marca',
    codigo: `(async () => {
      const coma = buscarError('{"a": 1\\n  "b": 2}');
      const bien = coma.linea === 2 && coma.columna === 3 && coma.mensaje.includes('coma') && buscarError('[1, 2]') === null
        && buscarError("{'a': 1}").mensaje.includes('comillas dobles') && buscarError('[1, 2,]').mensaje.includes('Sobra una coma');
      abrir(2);
      ${esperarHasta("!document.querySelector('#error').hidden")};
      const pantalla = document.querySelector('#error-titulo').textContent === 'Línea 73.471, columna 7'
        && document.querySelector('#error-codigo .mala .marca')?.textContent === '"' && document.querySelector('#arbol').hidden;
      await abrir(0);
      ${cargado};
      return bien && pantalla && document.querySelector('#error').hidden;
    })()`,
  },
  {
    paso: 4,
    que: 'el generador nodos() recorre todo y cuenta 100.004 nodos en 4 niveles',
    codigo: `(async () => {
      ${cargado};
      const lista = [...nodos({ a: [1, { b: null }] })];
      const caminos = lista.map((n) => n.camino).join(' ') === '$ $.a $.a[0] $.a[1] $.a[1].b';
      const generador = typeof nodos({}).next === 'function';
      return caminos && generador && lista[4].nivel === 3 && hijoDe('$', 'con espacio') === '$["con espacio"]' && tipoDe(null) === 'null'
        && estado.total === 100004 && document.querySelector('#archivo-detalle').textContent.includes('100.004 nodos · 4 niveles');
    })()`,
  },
  {
    paso: 5,
    que: 'las filas del árbol salen de otro generador, y la flecha abre y cierra una rama',
    codigo: `(async () => {
      ${cargado};
      const guardados = estado.abiertos;
      estado.abiertos = new Set(['$']);
      const prueba = [...filas({ a: [1, 2], b: 'x' })];
      estado.abiertos = guardados;
      const tipos = prueba.map((f) => f.tipo).join(',') === 'abre,plegado,hoja,cierra' && prueba[1].coma === ',' && prueba[2].coma === '';
      const todas = estado.filas.length === 10006 && estado.filas[3].camino === '$.fotos';
      document.querySelector('.fila[data-i="3"] [data-giro]').click();
      const cerrada = estado.filas.length === 5 && document.querySelector('.fila[data-i="3"] [data-giro]').getAttribute('aria-expanded') === 'false';
      document.querySelector('.fila[data-i="3"] [data-giro]').click();
      return tipos && todas && cerrada && estado.filas.length === 10006 && document.querySelector('.fila[data-i="4"] .nodo').textContent.includes('"Machu Picchu"');
    })()`,
  },
  {
    paso: 6,
    que: 'la lista virtual: solo se dibujan las filas que se ven, y siguen al desplazamiento',
    codigo: `(async () => {
      ${cargado};
      const arbol = document.querySelector('#arbol');
      const pocas = document.querySelectorAll('#pintadas .fila').length < 120;
      const alto = document.querySelector('#relleno').style.height === (10006 * 22) + 'px';
      arbol.scrollTop = 5000 * 22;
      arbol.dispatchEvent(new Event('scroll'));
      const primera = Number(document.querySelector('#pintadas .fila').dataset.i);
      arbol.scrollTop = 0;
      arbol.dispatchEvent(new Event('scroll'));
      return pocas && alto && primera >= 4980 && primera <= 5000;
    })()`,
  },
  {
    paso: 7,
    que: 'al elegir una fila, el detalle muestra su ruta, sus campos y su foto',
    codigo: `(async () => {
      ${cargado};
      seleccionar(estado.filas.findIndex((f) => f.camino === '$.fotos[1]'));
      const foto = document.querySelector('#detalle-foto');
      const registro = document.querySelector('#detalle-titulo').textContent === 'Cusco' && document.querySelector('#detalle-ruta').textContent === 'datos.fotos[1]'
        && !foto.hidden && foto.getAttribute('src') === 'fotos/cusco.jpg' && document.querySelectorAll('#detalle-campos dt').length === 7
        && document.querySelector('.fila.sel') !== null && !document.querySelector('#copiar-ruta').disabled;
      document.querySelector('.fila[data-i="1"] [data-nodo]').click();
      const simple = estado.sel === '$.archivo' && document.querySelector('#detalle-titulo').textContent === 'archivo' && document.querySelector('#detalle-foto').hidden;
      return registro && simple && comoCodigo('$.a[1]') === 'datos.a[1]';
    })()`,
  },
  {
    paso: 8,
    que: 'buscar de a poco con el generador: 2500 resultados, ir al siguiente, y abandonar una búsqueda vieja',
    codigo: `(async () => {
      ${cargado};
      const caja = document.querySelector('#buscar');
      caja.value = 'cusco';
      caja.dispatchEvent(new Event('input'));
      ${esperarHasta('busqueda.terminada && busqueda.resultados.length > 0')};
      const encontro = busqueda.resultados.length === 2500 && estado.sel === '$.fotos[1].lugar' && document.querySelector('#buscar-cuenta').textContent === '1 de 2500';
      document.querySelector('#siguiente').click();
      const siguiente = estado.sel === '$.fotos[1].foto' && document.querySelector('#buscar-cuenta').textContent === '2 de 2500';
      const vieja = buscar('a');
      const nueva = buscar('dunas');
      await Promise.all([vieja, nueva]);
      ${esperarHasta('busqueda.terminada')};
      const abandono = busqueda.resultados.length === 1250 && coincide('Lugar', 1, 'lug') && !coincide(null, {}, 'x');
      caja.value = '';
      await buscar('');
      return encontro && siguiente && abandono && document.querySelector('#buscar-cuenta').textContent === '';
    })()`,
  },
  {
    paso: 9,
    que: 'abrir un archivo propio, elegido o soltado',
    codigo: `(async () => {
      await agregarArchivo(new File(['{"hola": [1, 2, 3]}'], 'mio.json', { type: 'application/json' }));
      ${esperarHasta("estado.datos?.hola?.length === 3")};
      const propio = estado.archivos.length === 4 && document.querySelector('#archivo-titulo').textContent === 'mio.json';
      const datos = new DataTransfer();
      datos.items.add(new File(['[true, null]'], 'soltado.json', { type: 'application/json' }));
      document.querySelector('#centro').dispatchEvent(new DragEvent('drop', { dataTransfer: datos, bubbles: true, cancelable: true }));
      ${esperarHasta('Array.isArray(estado.datos) && estado.datos.length === 2')};
      const soltado = estado.archivos.length === 5 && document.querySelectorAll('#archivos button').length === 5;
      abrir(0);
      ${cargado};
      return propio && soltado;
    })()`,
  },
  {
    paso: 10,
    que: 'performance.mark y measure: el panel muestra cuánto tardó cada parte',
    codigo: `(async () => {
      abrir(0);
      ${esperarHasta("estado.filas.length === 10006 && tiempos.size === 4 && document.querySelector('#tiempos').textContent.includes('de 10.006')")};
      const texto = document.querySelector('#tiempos').textContent;
      return ['leer', 'contar', 'filas', 'dibujar'].every((n) => tiempos.get(n) >= 0) && texto.includes('ida y vuelta al Worker') && /filas dibujadas\\d+ de 10\\.006/.test(texto);
    })()`,
  },
];
