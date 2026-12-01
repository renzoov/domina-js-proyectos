// Pruebas de la Bitácora de paseos con GPS (Contra tu fantasma), una por paso.
// Las corre herramientas/proyectos.mjs (en el repositorio de domina-js) con Playwright:
// sirve la página por http (el Service Worker no trabaja con file://) con el app.js tal como
// queda después de cada paso, y evalúa cada prueba en ella. Corren en orden, en la misma página.
// Cada paso abre la página en un navegador limpio: IndexedDB y localStorage empiezan vacíos.
//
// El GPS no se puede usar de verdad en un navegador sin pantalla: las pruebas cambian
// navigator.geolocation.watchPosition por uno falso, que entrega las posiciones que le damos.

const respirar = (ms = 60) => `await new Promise((listo) => setTimeout(listo, ${ms}))`;
/** Espera hasta que la condición se cumpla (o pase el tiempo) */
const esperarHasta = (condicion, ms = 8000) => `await (async () => {
  const fin = Date.now() + ${ms};
  while (!(${condicion}) && Date.now() < fin) await new Promise((listo) => setTimeout(listo, 50));
})()`;
/** Un GPS falso: window.darPosicion(lat, lon, precision) entrega una posición; window.errorGps(código) un error */
const gpsFalso = `navigator.geolocation.watchPosition = (ok, mal) => { window.darPosicion = (lat, lon, accuracy = 5) => ok({ coords: { latitude: lat, longitude: lon, accuracy } }); window.fallarGps = (code) => mal({ code }); return 7; };
  navigator.geolocation.clearWatch = (id) => (window.gpsApagado = id);`;

export const pruebas = [
  {
    paso: 1,
    que: 'los datos de ejemplo, los formatos con unidades y las pestañas',
    codigo: `(() => {
      const formatos = enKm(3812) === '3,8' && /^3,8\\skm$/.test(kilometros.format(3.81)) && /^6\\sm$/.test(metros.format(6.2))
        && /^4,7\\skm\\/h$/.test(kmPorHora.format(4.7));
      document.querySelector('#pestanas [data-vista="paseos"]').click();
      const paseos = document.querySelector('#vista-paseos').classList.contains('activa') && !document.querySelector('#vista-grabar').classList.contains('activa')
        && document.querySelector('#pestanas [data-vista="paseos"]').getAttribute('aria-current') === 'page';
      mostrarVista('grabar');
      return EJEMPLOS.length === 4 && Object.keys(PARADAS).length === 4 && HOY_DE_EJEMPLO.ritmos.length === 4 && formatos && paseos
        && !document.querySelector('#pestanas [data-vista="paseos"]').hasAttribute('aria-current');
    })()`,
  },
  {
    paso: 2,
    que: 'las fechas con Temporal y las duraciones: 48:12, 1:04:12 y el ritmo',
    codigo: `(() => reloj(2892000) === '48:12' && reloj(3852000) === '1:04:12' && reloj(5400) === '0:05' && reloj(-3) === '0:00'
      && ritmo(761000) === '12:41' && ritmo(Infinity) === '–' && ritmo(0) === '–'
      && /sáb.*28.*nov/.test(dia(Date.UTC(2026, 10, 28, 22, 10))) && /^sábado 28 de noviembre$/.test(diaLargo(Date.UTC(2026, 10, 28, 22, 10))))()`,
  },
  {
    paso: 3,
    que: 'Haversine: la distancia entre dos puntos y las distancias acumuladas',
    codigo: `(() => {
      const unGrado = distanciaEntre({ lat: 0, lon: 0 }, { lat: 1, lon: 0 });
      const malecon = distanciaEntre({ lat: -12.1258, lon: -77.0365 }, { lat: -12.1197, lon: -77.0417 });
      const lista = acumulados([{ lat: 0, lon: 0 }, { lat: 0, lon: 0.001 }, { lat: 0, lon: 0.002 }]);
      return Math.abs(unGrado - 111195) < 5 && Math.abs(malecon - 885) < 15 && lista.length === 3 && lista[0] === 0
        && Math.abs(lista[2] - 222.4) < 1 && distanciaTotal([]) === 0 && distanciaEntre({ lat: 5, lon: 5 }, { lat: 5, lon: 5 }) === 0;
    })()`,
  },
  {
    paso: 4,
    que: 'el recorrido en SVG: la proyección cabe en el dibujo, y se dibuja con su punto',
    codigo: `(() => {
      const linea = [{ lat: -12.12, lon: -77.03 }, { lat: -12.11, lon: -77.04 }, { lat: -12.10, lon: -77.035 }];
      const [p] = proyectar([linea], 300, 200, 20);
      const dentro = p.every(([x, y]) => x >= 19.9 && x <= 280.1 && y >= 19.9 && y <= 180.1);
      const norteArriba = p[2][1] < p[0][1];
      estado.puntos = linea;
      pintarMapa();
      const dibujo = mapa.querySelector('path.yo') && mapa.querySelector('circle.punto-yo') && mapaVacio.hidden && mapa.getAttribute('viewBox')?.startsWith('0 0 ');
      estado.puntos = [];
      pintarMapa();
      return p.length === 3 && dentro && norteArriba && Boolean(dibujo) && !mapa.querySelector('path.yo') && !mapaVacio.hidden
        && comoRuta([[1, 2], [3.25, 4]]) === 'M1.0 2.0L3.3 4.0';
    })()`,
  },
  {
    paso: 5,
    que: 'grabar: Empezar, los puntos del GPS (ignora los malos), Pausar y Terminar',
    codigo: `(async () => {
      ${gpsFalso}
      empezarBoton.click();
      const grabando = estado.grabando && empezarBoton.hidden && !terminarBoton.hidden && !pausarBoton.hidden;
      darPosicion(-12.1258, -77.0365);
      darPosicion(-12.1259, -77.0365); // 11 m
      darPosicion(-12.1259, -77.03651); // menos de 3 m: se ignora
      darPosicion(-12.1300, -77.0400, 80); // poca precisión: se ignora
      const precision = /^GPS ±80\\sm$/.test(gpsSalida.textContent);
      darPosicion(-12.1268, -77.0365);
      const puntos = precision && estado.puntos.length === 3;
      pausarBoton.click();
      darPosicion(-12.1290, -77.0365);
      const enPausa = estado.pausado && estado.puntos.length === 3 && pausarBoton.textContent.trim() === 'Seguir';
      pausarBoton.click();
      const cifras = distanciaSalida.textContent === '0,1' && /^0:0\\d$/.test(tiempoSalida.textContent);
      terminarBoton.click();
      ${respirar(80)};
      return grabando && puntos && enPausa && cifras && !estado.grabando && window.gpsApagado === 7 && !empezarBoton.hidden && terminarBoton.hidden;
    })()`,
  },
  {
    paso: 6,
    que: 'trazar() arma el paseo de ejemplo y simular() lo reproduce como si viniera del GPS',
    codigo: `(async () => {
      const ruta = trazar(PARADAS.malecon, [700]);
      const total = distanciaTotal(ruta);
      const tiempos = ruta.every((p, i) => i === 0 || p.t >= ruta[i - 1].t) && Math.abs(ruta.at(-1).t - total * 700) < 1000;
      simular(3000);
      ${esperarHasta('!estado.grabando')}
      return ruta.length > 300 && total > 3500 && total < 4200 && tiempos && !estado.grabando
        && Math.abs(distanciaTotal(estado.puntos) - total) < 80;
    })()`,
  },
  {
    paso: 7,
    que: 'mientras grabas, la pantalla queda encendida; al terminar, se suelta',
    codigo: `(async () => {
      let pedidos = 0;
      navigator.wakeLock.request = async () => {
        pedidos++;
        const falso = new EventTarget();
        falso.release = async () => falso.dispatchEvent(new Event('release'));
        return falso;
      };
      ${gpsFalso}
      empezarBoton.click();
      ${respirar()};
      const encendida = pedidos === 1 && pantallaSalida.textContent === 'Pantalla encendida';
      candado.dispatchEvent(new Event('release'));
      const suelta = pantallaSalida.textContent === 'La pantalla puede apagarse';
      document.dispatchEvent(new Event('visibilitychange'));
      ${respirar()};
      const otraVez = pedidos === 2 && Boolean(candado);
      terminarBoton.click();
      ${respirar()};
      return encendida && suelta && otraVez && !candado && pantallaSalida.textContent === 'La pantalla puede apagarse';
    })()`,
  },
  {
    paso: 8,
    que: 'IndexedDB: los ejemplos sembrados, el paseo nuevo guardado y la lista con miniaturas',
    codigo: `(async () => {
      ${esperarHasta('base && estado.paseos.length >= 4')}
      const ids = estado.paseos.map((p) => p.id);
      const antes = estado.paseos.length;
      const sembrados = EJEMPLOS.every((e) => ids.includes(e.id)) && estado.paseos.filter((p) => p.ejemplo).every((p) => p.puntos.length > 50 && p.duracion > 0)
        && listaPaseos.children.length === antes && listaPaseos.querySelector('img') && /\\(ejemplo\\)/.test(listaPaseos.textContent);
      simular(4000);
      ${esperarHasta('!estado.grabando && estado.paseos.length === antes + 1')}
      const guardados = await operar('readonly', (almacen) => almacen.getAll());
      const nuevo = estado.paseos[0];
      return sembrados && guardados.length === antes + 1 && !nuevo.ejemplo && /^Paseo del /.test(nuevo.nombre) && nuevo.distancia > 3500
        && listaPaseos.children.length === antes + 1 && listaPaseos.firstElementChild.querySelector('svg path')
        && typeof guardado.textContent === 'string';
    })()`,
  },
  {
    paso: 9,
    que: 'el fantasma: tiempoEn() interpola, el aviso dice si vas adelante o atrás, y se elige en la lista',
    codigo: `(async () => {
      ${esperarHasta('estado.fantasma')}
      const elegido = estado.fantasma?.id === 'ejemplo-malecon' && listaPaseos.querySelector('input:checked')?.value === 'ejemplo-malecon'
        && /Malecón de Miraflores/.test(leyendaFantasma.textContent) && /^Contra: /.test(avisoTitulo.textContent);
      const paseo = { puntos: [{ lat: 0, lon: 0, t: 0 }, { lat: 0, lon: 0.009, t: 600000 }], distancia: 1000 };
      const mitad = Math.abs(tiempoEn(paseo, distanciaEntre(paseo.puntos[0], paseo.puntos[1]) / 2) - 300000) < 1 && tiempoEn(paseo, 5000) === null;
      estado.grabando = true;
      pintarAviso(1000, 700000); // el fantasma (12:44 el km 1) tardó ~764 s en llegar a 1000 m
      const adelante = avisoFantasma.dataset.estado === 'adelante' && /^Vas 1 min 0\\d s adelante$/.test(avisoTitulo.textContent);
      pintarAviso(1000, 800000);
      const atras = avisoFantasma.dataset.estado === 'atras' && /atrás$/.test(avisoTitulo.textContent);
      estado.grabando = false;
      const radio = listaPaseos.querySelector('input[value="ejemplo-kennedy"]');
      radio.checked = true;
      radio.dispatchEvent(new Event('change', { bubbles: true }));
      const cambio = estado.fantasma.id === 'ejemplo-kennedy' && localStorage.getItem('bitacora-fantasma') === 'ejemplo-kennedy';
      elegirFantasma('ejemplo-malecon');
      return elegido && mitad && adelante && atras && cambio && cuantoTiempo(42000) === '42 s' && cuantoTiempo(-65000) === '1 min 05 s';
    })()`,
  },
  {
    paso: 10,
    que: 'al terminar: los parciales por km, quién ganó y la tabla contra el fantasma',
    codigo: `(async () => {
      const malecon = estado.paseos.find((p) => p.id === 'ejemplo-malecon');
      const suyos = parciales(malecon);
      const kms = suyos.length >= 4 && suyos[0].km === '1' && Math.abs(suyos[0].ms - 764000) < 2000 && Math.abs(suyos[1].ms - 760000) < 2000;
      simular(4000);
      ${esperarHasta('!estado.grabando && estado.ultimo')}
      ${respirar(100)}
      const filas = [...parcialesCuerpo.rows];
      return kms && resultadoTitulo.textContent === '¡Le ganaste!' && /^A Malecón de Miraflores, por /.test(resultadoSub.textContent)
        && document.querySelector('#vista-resultado').classList.contains('activa') && !parcialesTabla.hidden && filas.length >= 4
        && filas[0].cells[1].classList.contains('mejor') && !exportarBoton.disabled && mapaResultado.querySelectorAll('path').length === 2;
    })()`,
  },
  {
    paso: 11,
    que: 'xml`` escapa lo de afuera, y el GPX tiene un trkpt por punto',
    codigo: `(() => {
      const nombre = 'Ana & Beto <3';
      const seguro = String(xml\`<name>\${nombre}</name>\`) === '<name>Ana &amp; Beto &lt;3</name>';
      const anidado = String(xml\`<a>\${[xml\`<b>\${'x"y'}</b>\`, xml\`<b>z</b>\`]}</a>\`) === '<a><b>x&quot;y</b><b>z</b></a>';
      const paseo = { nombre: 'Paseo de prueba & cía', inicio: Date.UTC(2026, 11, 1, 22, 3), puntos: [{ lat: -12.1, lon: -77.03, t: 0 }, { lat: -12.101, lon: -77.031, t: 60000 }] };
      const texto = aGpx(paseo);
      const doc = new DOMParser().parseFromString(texto, 'application/xml');
      const pts = doc.getElementsByTagName('trkpt');
      return seguro && anidado && !doc.querySelector('parsererror') && pts.length === 2 && pts[0].getAttribute('lat') === '-12.100000'
        && pts[1].textContent === '2026-12-01T22:04:00Z' && doc.querySelector('name').textContent === 'Paseo de prueba & cía'
        && nombreDeArchivo('Paseo del martes 1 de diciembre') === 'paseo-del-martes-1-de-diciembre';
    })()`,
  },
  {
    paso: 12,
    que: 'el Service Worker se registra y guarda la app en su caché',
    codigo: `(async () => {
      const registro = await registrarServicio();
      if (!registro) return false;
      // ready se cumple cuando el Service Worker se activa; si la instalación falla, nunca: por eso, un límite
      const listo = await Promise.race([navigator.serviceWorker.ready.then(() => true), new Promise((fin) => setTimeout(() => fin(false), 10000))]);
      if (!listo) return false;
      ${esperarHasta('false', 300)}
      const cache = await caches.open('bitacora-v1');
      const guardados = (await cache.keys()).map((pedido) => new URL(pedido.url).pathname);
      return guardados.includes('/app.js') && guardados.includes('/index.html') && guardados.includes('/fotos/lima.jpg')
        && typeof pedidoDeInstalar !== 'undefined';
    })()`,
  },
];
