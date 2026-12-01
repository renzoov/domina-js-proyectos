// Pruebas de la Galería SPA con compresor (Gris con un acento), una por paso.
// Las corre herramientas/proyectos.mjs (en el repositorio de domina-js) con Playwright:
// sirve la página por http (fetch y el Web Worker no trabajan con file://) con el app.js
// tal como queda después de cada paso, y evalúa cada prueba en ella. Corren en orden, en la
// misma página. Cada paso abre la página en un navegador limpio: localStorage empieza vacío.

/** Espera hasta que la condición se cumpla (o pase el tiempo) */
const esperarHasta = (condicion, ms = 8000) => `await (async () => {
  const fin = Date.now() + ${ms};
  while (!(${condicion}) && Date.now() < fin) await new Promise((listo) => setTimeout(listo, 50));
})()`;
/** Cambia el hash y espera a que el router lo pinte (con View Transitions, el cambio llega un cuadro después) */
const ir = (hash, condicion) => `location.hash = '${hash}'; ${esperarHasta(condicion, 3000)};`;
const fila = (id) => `document.querySelector('#filas tr[data-id="${id}"]')`;

export const pruebas = [
  {
    paso: 1,
    que: 'los datos de ejemplo, los pesos con sus unidades y la tabla con una fila por foto',
    codigo: `(() => {
      const formatos = /^3,1\\sMB$/.test(peso(3100000)) && /^402\\skB$/.test(peso(402000)) && peso(null) === '–'
        && /^−87\\s?%$/.test(cambio(1000, 130)) && cambio(0, 5) === '–';
      const filasHechas = document.querySelectorAll('#filas tr').length === EJEMPLOS.length;
      const conFoto = ${fila('cusco')}?.querySelector('img').getAttribute('src') === 'fotos/cusco.jpg';
      return EJEMPLOS.length === 10 && formatos && filasHechas && conFoto
        && document.querySelector('#cuenta-todas').textContent === '10';
    })()`,
  },
  {
    paso: 2,
    que: 'fetch trae cada foto de ejemplo como un Blob, y la tabla muestra su peso original',
    codigo: `(async () => {
      ${esperarHasta('estado.fotos.every((foto) => foto.original)')};
      const blobs = estado.fotos.every((foto) => foto.original instanceof Blob && foto.original.type === 'image/jpeg' && foto.original.size > 50000);
      const enLaTabla = /\\d\\s(kB|MB)$/.test(${fila('cusco')}.querySelector('[data-original]').textContent);
      const falta = await cargarFoto({ archivo: 'fotos/no-existe.jpg' }).then(() => false, () => true);
      return blobs && enLaTabla && falta;
    })()`,
  },
  {
    paso: 3,
    que: 'el router: las rutas con parámetros, el menú, la lista de favoritas y la página que no existe',
    codigo: `(async () => {
      const iguales = (a, b) => JSON.stringify(a) === JSON.stringify(b);
      const patrones = iguales(coincidir('/:lista/:id', '/todas/cusco'), { lista: 'todas', id: 'cusco' })
        && coincidir('/subir', '/todas') === null && coincidir('/:lista', '/todas/cusco') === null
        && resolver('#/favoritas').pagina === 'lista' && resolver('#/nada').pagina === 'perdida' && resolver('#/nada/mas').pagina === 'perdida'
        && resolver('').parametros.lista === 'todas' && resolver('#/subir').pagina === 'subir';
      ${ir('#/subir', "!document.querySelector('#pagina-subir').hidden")}
      const subir = document.querySelector('#pagina-lista').hidden && document.querySelector('#titulo').textContent === 'Subir fotos'
        && document.querySelector('#menu [data-lista="subir"]').getAttribute('aria-current') === 'page';
      ${ir('#/favoritas', "estado.lista === 'favoritas' && !document.querySelector('#pagina-lista').hidden")}
      const favoritas = document.querySelectorAll('#filas tr').length === estado.favoritas.size && document.querySelector('#titulo').textContent === 'Favoritas';
      ${ir('#/todas/cusco', "estado.elegida === 'cusco'")}
      const elegida = ${fila('cusco')}.getAttribute('aria-current') === 'true' && ${fila('cusco')}.querySelector('a').getAttribute('href') === '#/todas/cusco'
        && document.querySelectorAll('#filas tr').length === estado.fotos.length;
      ${ir('#/no-existe', "!document.querySelector('#pagina-perdida').hidden")}
      const perdida = document.querySelector('#ruta-perdida').textContent === '#/no-existe';
      ${ir('#/todas', "estado.pagina === 'lista' && estado.elegida === null")}
      return patrones && subir && favoritas && elegida && perdida;
    })()`,
  },
  {
    paso: 4,
    que: 'cada cambio de página pasa por document.startViewTransition',
    codigo: `(async () => {
      if (!document.startViewTransition) return typeof animar === 'function';
      const original = document.startViewTransition.bind(document);
      let llamadas = 0;
      document.startViewTransition = (cambio) => { llamadas++; return original(cambio); };
      ${ir('#/todas/arequipa', "estado.elegida === 'arequipa'")}
      document.startViewTransition = original;
      return llamadas === 1 && estado.elegida === 'arequipa';
    })()`,
  },
  {
    paso: 5,
    que: 'el Web Worker comprime un Blob a WebP, más chico y con el lado mayor en 1600 px',
    codigo: `(async () => {
      const original = await (await fetch('fotos/huacachina.jpg')).blob();
      const r = await comprimir(original, 60);
      const bien = r.blob instanceof Blob && ['image/webp', 'image/jpeg'].includes(r.blob.type) && r.blob.size < original.size
        && Math.max(r.ancho, r.alto) === 1600 && r.anchoOriginal === 2000 && r.ancho / r.alto > 1.8;
      const conError = await comprimir(new Blob(['esto no es una foto'], { type: 'image/jpeg' })).then(() => false, () => true);
      return bien && conError;
    })()`,
  },
  {
    paso: 6,
    que: 'la cola comprime las diez fotos de a una, y suma lo que ahorraste',
    codigo: `(async () => {
      ${esperarHasta("estado.fotos.every((foto) => foto.webp) && !procesando", 60000)};
      const tabla = estado.fotos.every((foto) => /\\d\\s(kB|MB)$/.test(document.querySelector('#filas tr[data-id="' + foto.id + '"]').querySelector('[data-webp]').textContent));
      const ahorro = !/^0\\s/.test(document.querySelector('#ahorro-total').textContent) && parseFloat(document.querySelector('#medidor').style.width) > 0;
      return tabla && ahorro && document.querySelector('#cola-texto').textContent === 'Todo comprimido' && cola.length === 0;
    })()`,
  },
  {
    paso: 7,
    que: 'la foto elegida en grande, con el antes y el después, sus pesos y la descarga',
    codigo: `(async () => {
      ${ir('#/todas/huacachina', "estado.elegida === 'huacachina' && buscarFoto('huacachina').webp")}
      const foto = buscarFoto('huacachina');
      const imagenes = document.querySelector('#img-original').getAttribute('src') === 'fotos/huacachina.jpg'
        && document.querySelector('#img-webp').src.startsWith('blob:') && document.querySelector('#comparar').classList.contains('lista');
      const pesos = document.querySelector('#peso-webp').textContent === peso(foto.webp.size) && document.querySelector('#vista-titulo').textContent === 'Huacachina';
      const baja = document.querySelector('#descargar').href === foto.urlWebp && /^huacachina\\.(webp|jpg)$/.test(document.querySelector('#descargar').download);
      const linea = document.querySelector('#corte');
      linea.value = 30;
      linea.dispatchEvent(new Event('input'));
      const corte = document.querySelector('#comparar').style.getPropertyValue('--corte') === '30%';
      // la dirección vieja se libera al reemplazarla
      const vieja = foto.urlWebp;
      guardarResultado(foto, { blob: foto.webp, ancho: foto.ancho, alto: foto.alto, anchoOriginal: foto.anchoOriginal, altoOriginal: foto.altoOriginal });
      const liberada = await fetch(vieja).then(() => false, () => true);
      return imagenes && pesos && baja && corte && liberada && foto.urlWebp !== vieja;
    })()`,
  },
  {
    paso: 8,
    que: 'mover «Calidad» vuelve a comprimir, con un solo pedido a la vez y el último valor',
    codigo: `(async () => {
      ${ir('#/todas/madrid', "estado.elegida === 'madrid' && buscarFoto('madrid').webp")}
      const foto = buscarFoto('madrid');
      const antes = foto.webp.size;
      const original = comprimir;
      let pedidos = 0;
      comprimir = (...args) => { pedidos++; return original(...args); };
      const control = document.querySelector('#calidad');
      for (const valor of [70, 60, 50, 40, 30, 25, 20]) {
        control.value = valor;
        control.dispatchEvent(new Event('input'));
      }
      ${esperarHasta('foto.calidad === 20 && !recomprimiendo', 15000)};
      comprimir = original;
      return foto.webp.size < antes && pedidos <= 3 && document.querySelector('#calidad-valor').textContent === '20';
    })()`,
  },
  {
    paso: 9,
    que: 'subir fotos: un archivo elegido o soltado se agrega arriba, se comprime y se muestra',
    codigo: `(async () => {
      const lienzo = document.createElement('canvas');
      lienzo.width = 900;
      lienzo.height = 600;
      const pincel = lienzo.getContext('2d');
      pincel.fillStyle = '#c84';
      pincel.fillRect(0, 0, 900, 600);
      pincel.fillStyle = '#48c';
      pincel.fillRect(200, 150, 400, 300);
      const jpg = await new Promise((listo) => lienzo.toBlob(listo, 'image/jpeg', 0.95));
      const gato = new File([jpg], 'Mi gato.jpg', { type: 'image/jpeg' });
      const texto = new File(['hola'], 'notas.txt', { type: 'text/plain' });
      const antes = estado.fotos.length;
      const nuevas = agregarArchivos([gato, texto]);
      ${esperarHasta("estado.elegida === 'mi-gato-1' && buscarFoto('mi-gato-1').webp", 15000)};
      const agregada = nuevas.length === 1 && estado.fotos[0].id === 'mi-gato-1' && estado.fotos.length === antes + 1
        && location.hash === '#/todas/mi-gato-1' && document.querySelector('#filas tr').dataset.id === 'mi-gato-1';
      const datos = new DataTransfer();
      datos.items.add(new File([jpg], 'Playa.jpg', { type: 'image/jpeg' }));
      document.querySelector('.fila-soltar').dispatchEvent(new DragEvent('drop', { dataTransfer: datos, bubbles: true, cancelable: true }));
      ${esperarHasta("buscarFoto('playa-2')?.webp", 15000)};
      return agregada && estado.fotos.length === antes + 2 && document.querySelector('#cuenta-todas').textContent === String(antes + 2);
    })()`,
  },
  {
    paso: 10,
    que: 'favoritas: cuatro de ejemplo, marcar y desmarcar, y se guardan en localStorage',
    codigo: `(async () => {
      const deEjemplo = document.querySelector('#cuenta-favoritas').textContent === '4' && estado.favoritas.has('cusco');
      ${ir('#/todas/arequipa', "estado.elegida === 'arequipa'")}
      const boton = document.querySelector('#favorita');
      boton.click();
      const marcada = estado.favoritas.has('arequipa') && boton.getAttribute('aria-pressed') === 'true'
        && JSON.parse(localStorage.getItem('galeria-favoritas')).includes('arequipa') && document.querySelector('#cuenta-favoritas').textContent === '5';
      boton.click();
      const desmarcada = !estado.favoritas.has('arequipa') && boton.getAttribute('aria-pressed') === 'false'
        && !JSON.parse(localStorage.getItem('galeria-favoritas')).includes('arequipa');
      ${ir('#/favoritas', "estado.lista === 'favoritas'")}
      const lista = document.querySelectorAll('#filas tr').length === 4;
      ${ir('#/todas', "estado.lista === 'todas'")}
      return deEjemplo && marcada && desmarcada && lista;
    })()`,
  },
];
