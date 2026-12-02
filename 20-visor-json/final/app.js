// ─────────────────────────────────────────────────────────────
// Visor de JSON gigante: Explorador
// Proyecto 20 de domina-js: https://domina-js.pages.dev/proyectos
//
// El código va en el orden en que se construye en la guía.
// Cada parte empieza con «PASO n» y termina con «FIN PASO n».
// Una línea que termina en «// PASO n» se agrega más tarde, en ese paso,
// dentro de código que ya estaba escrito.
// ─────────────────────────────────────────────────────────────

'use strict';


// PASO 1: los archivos de ejemplo y los formatos
// Los ejemplos no vienen en un archivo: se fabrican aquí. crearEjemplo(10000)
// arma 10.000 registros de fotos (cada uno con 10 nodos: 100.004 en total) y
// los convierte en texto con JSON.stringify, con sangría, como un archivo
// de verdad. romper() le quita una coma, para tener un archivo con un error.

const LUGARES = [
  { lugar: 'Machu Picchu', pais: 'Perú', foto: 'machu-picchu', etiquetas: ['ruinas', 'montaña'] },
  { lugar: 'Cusco', pais: 'Perú', foto: 'cusco', etiquetas: ['plaza', 'catedral'] },
  { lugar: 'Arequipa', pais: 'Perú', foto: 'arequipa', etiquetas: ['catedral', 'volcán'] },
  { lugar: 'Huacachina', pais: 'Perú', foto: 'huacachina', etiquetas: ['oasis', 'dunas'] },
  { lugar: 'Punta Hermosa', pais: 'Perú', foto: 'punta-hermosa', etiquetas: ['playa', 'surf'] },
  { lugar: 'Parque Kennedy', pais: 'Perú', foto: 'kennedy', etiquetas: ['parque', 'gatos'] },
  { lugar: 'Plaza Mayor', pais: 'España', foto: 'madrid', etiquetas: ['plaza', 'mercado'] },
  { lugar: 'Teotihuacán', pais: 'México', foto: 'teotihuacan', etiquetas: ['pirámides', 'ruinas'] },
];

function crearEjemplo(total) {
  const fotos = Array.from({ length: total }, (_, i) => {
    const { lugar, pais, foto, etiquetas } = LUGARES[i % LUGARES.length];
    return { id: i + 1, lugar, pais, foto: `fotos/${foto}.jpg`, visitas: (i * 7919) % 3000, etiquetas, favorita: i % 3 === 0 };
  });
  return JSON.stringify({ archivo: 'fotos.json', total, fotos }, null, 2);
}

/** El mismo texto con una coma menos: la que va después de "id": 6123 */
const romper = (texto) => texto.replace('"id": 6123,', '"id": 6123');

const estado = {
  archivos: [
    { nombre: 'fotos.json', crear: () => crearEjemplo(10000) },
    { nombre: 'pocas-fotos.json', crear: () => crearEjemplo(12) },
    { nombre: 'roto.json', crear: () => romper(crearEjemplo(10000)) },
  ],
  actual: 0,
  datos: undefined,          // lo que se leyó del archivo abierto
  abiertos: new Set(['$']),  // las ramas abiertas, por su camino
  filas: [],                 // las filas del árbol que se pueden ver
  sel: null,                 // el camino del nodo elegido
};

const $ = (selector) => document.querySelector(selector);
const aviso = $('#aviso');

const numero = new Intl.NumberFormat('es');
const kb = new Intl.NumberFormat('es', { style: 'unit', unit: 'kilobyte', maximumFractionDigits: 0 });
const mb = new Intl.NumberFormat('es', { style: 'unit', unit: 'megabyte', minimumFractionDigits: 1, maximumFractionDigits: 1 });
/** Cuánto pesa un texto: new Blob([texto]).size son sus bytes en UTF-8 */
function peso(texto) {
  const bytes = new Blob([texto]).size;
  return bytes >= 1e6 ? mb.format(bytes / 1e6) : kb.format(Math.max(1, bytes / 1000));
}

const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };
const escapar = (cadena) => String(cadena).replace(/[&<>"]/g, (c) => ESCAPES[c]);

const archivoActual = () => estado.archivos[estado.actual];

function pintarArchivos() {
  $('#archivos').replaceChildren(...estado.archivos.map((archivo, i) => {
    const li = document.createElement('li');
    li.innerHTML = `<button type="button" data-archivo="${i}"><svg class="icono" aria-hidden="true"><use href="#i-doc" /></svg><span>${escapar(archivo.nombre)}<small></small></span></button>`;
    li.querySelector('small').textContent = archivo.error ? 'con un error' : archivo.texto ? peso(archivo.texto) : 'ejemplo';
    li.classList.toggle('roto', Boolean(archivo.error));
    if (i === estado.actual) li.firstElementChild.setAttribute('aria-current', 'true');
    return li;
  }));
}

async function abrir(i) {
  estado.actual = i;
  const archivo = archivoActual();
  archivo.texto ??= archivo.crear(); // se fabrica la primera vez que se abre
  $('#archivo-titulo').textContent = archivo.nombre;
  $('#archivo-detalle').textContent = peso(archivo.texto);
  pintarArchivos();
  const leyendo = performance.mark('leer'); // PASO 10
  const resultado = await leer(archivo.texto); // PASO 2
  performance.measure('leer', { start: leyendo.startTime }); // PASO 10
  if (i === estado.actual) mostrarArchivo(resultado); // PASO 2
}

$('#archivos').addEventListener('click', (evento) => {
  const boton = evento.target.closest('[data-archivo]');
  if (boton) abrir(Number(boton.dataset.archivo));
});

let temporizadorAviso;
function avisar(mensaje) {
  aviso.textContent = mensaje;
  aviso.hidden = false;
  clearTimeout(temporizadorAviso);
  temporizadorAviso = setTimeout(() => (aviso.hidden = true), 3500);
}

function arrancar() {
  abrir(0);
}
// FIN PASO 1


// PASO 2: leer el archivo en un Web Worker
// JSON.parse de un archivo grande tarda, y mientras tanto la página no
// responde. El Worker lo lee en otro hilo. Su código es la función lector():
// se convierte en texto, junto con las funciones que el paso 3 agregue a
// PARTES_DEL_LECTOR, y con eso se crea el Worker. leer(texto) envía el texto
// y devuelve una promesa que se cumple cuando el Worker contesta.

const PARTES_DEL_LECTOR = [];

function lector() {
  self.onmessage = ({ data: { id, texto } }) => {
    const inicio = performance.now();
    try {
      self.postMessage({ id, valor: JSON.parse(texto), ms: performance.now() - inicio });
    } catch (error) {
      // desde el paso 3, buscarError() encuentra la línea y la columna
      const detalle = typeof buscarError === 'function' ? buscarError(texto) : null;
      self.postMessage({ id, error: detalle ?? { mensaje: error.message }, ms: performance.now() - inicio });
    }
  };
}

let trabajador = null;
const pendientes = new Map();
let ultimoPedido = 0;

function crearTrabajador() {
  const codigo = [...PARTES_DEL_LECTOR, lector].map(String).join('\n\n') + '\n\nlector();';
  const nuevo = new Worker(URL.createObjectURL(new Blob([codigo], { type: 'text/javascript' })));
  nuevo.addEventListener('message', ({ data }) => {
    pendientes.get(data.id)?.(data);
    pendientes.delete(data.id);
  });
  return nuevo;
}

function leer(texto) {
  trabajador ??= crearTrabajador(); // se crea la primera vez
  return new Promise((listo) => {
    const id = ++ultimoPedido;
    pendientes.set(id, listo);
    trabajador.postMessage({ id, texto });
  });
}

function mostrarArchivo({ valor, error, ms }) {
  const archivo = archivoActual();
  archivo.error = error ?? null;
  estado.datos = error ? undefined : valor;
  $('#error').hidden = !error;
  $('#arbol').hidden = Boolean(error);
  $('#resumen').textContent = error ? 'El archivo tiene un error.' : `JSON.parse tardó ${numero.format(Math.round(ms))} ms dentro del Web Worker.`;
  if (error) pintarError(error);
  pintarArchivos();
  const contando = performance.mark('contar'); // PASO 10
  pintarEstadisticas(); // PASO 4
  performance.measure('contar', { start: contando.startTime }); // PASO 10
  reiniciarArbol(); // PASO 5
}

function pintarError(error) {
  $('#error-titulo').textContent = error.linea ? `Línea ${numero.format(error.linea)}, columna ${error.columna}` : 'El archivo no es un JSON válido';
  $('#error-mensaje').textContent = error.mensaje;
  $('#error-codigo').innerHTML = '';
  pintarFragmento(error); // PASO 3
}
// FIN PASO 2


// PASO 3: la línea exacta del error
// El mensaje de JSON.parse cambia en cada navegador, y algunos no dicen
// dónde está el error. buscarError() recorre el texto carácter por carácter,
// con las reglas de JSON, y se detiene en el primero que no cumple: así
// sabe la posición, y con ella la línea, la columna y qué esperaba ahí.
// Corre dentro del Worker: por eso se agrega a PARTES_DEL_LECTOR.

function buscarError(texto) {
  let i = 0;
  const fallar = (mensaje) => {
    throw { mensaje, posicion: i };
  };
  const espacios = () => {
    while (i < texto.length && ' \t\n\r'.includes(texto[i])) i++;
  };
  const cadena = () => {
    i++; // la comilla que abre
    while (i < texto.length && texto[i] !== '"') {
      if (texto[i] === '\n') fallar('Falta cerrar una comilla: una cadena no puede seguir en la línea siguiente.');
      i += texto[i] === '\\' ? 2 : 1; // \" no cierra la cadena
    }
    if (i >= texto.length) fallar('Falta cerrar una comilla.');
    i++;
  };
  const valor = () => {
    espacios();
    const c = texto[i];
    if (c === '{' || c === '[') {
      const cierre = c === '{' ? '}' : ']';
      i++;
      espacios();
      if (texto[i] === cierre) return i++;
      for (;;) {
        if (c === '{') {
          espacios();
          if (texto[i] !== '"') fallar(texto[i] === '}' ? 'Sobra una coma antes de «}».' : 'Aquí va una clave, entre comillas dobles.');
          cadena();
          espacios();
          if (texto[i] !== ':') fallar('Después de una clave van dos puntos «:».');
          i++;
        }
        valor();
        espacios();
        if (texto[i] === ',') {
          i++;
          continue;
        }
        if (texto[i] === cierre) return i++;
        fallar(texto[i] === '"' ? 'Falta una coma antes de esta clave.' : `Esperaba una coma o «${cierre}».`);
      }
    }
    if (c === '"') return cadena();
    for (const palabra of ['true', 'false', 'null']) if (texto.startsWith(palabra, i)) return (i += palabra.length);
    const cifra = /^-?(0|[1-9]\d*)(\.\d+)?([eE][+-]?\d+)?/.exec(texto.slice(i, i + 40));
    if (cifra) return (i += cifra[0].length);
    if (c === undefined) fallar('El archivo termina antes de tiempo: falta cerrar algo.');
    if (c === ']' || c === '}') fallar(`Sobra una coma antes de «${c}».`);
    fallar(c === "'" ? 'Las cadenas van entre comillas dobles, no simples.' : `«${c}» no puede empezar un valor.`);
  };

  try {
    valor();
    espacios();
    if (i < texto.length) fallar('Sobra texto después del final.');
    return null; // no encontró nada: el error será otro
  } catch (error) {
    if (!('posicion' in error)) return null;
    let linea = 1;
    let inicioDeLinea = 0;
    for (let k = 0; k < error.posicion; k++) {
      if (texto[k] === '\n') {
        linea++;
        inicioDeLinea = k + 1;
      }
    }
    const desde = Math.max(1, linea - 3);
    const fragmento = texto.split('\n', linea + 1).slice(desde - 1).map((t, k) => ({ n: desde + k, texto: t }));
    return { mensaje: error.mensaje, linea, columna: error.posicion - inicioDeLinea + 1, fragmento };
  }
}
PARTES_DEL_LECTOR.push(buscarError);

function pintarFragmento({ linea, columna, mensaje, fragmento = [] }) {
  const html = fragmento.map(({ n, texto }) => {
    let contenido = escapar(texto);
    if (n === linea) {
      const c = columna - 1;
      contenido = `${escapar(texto.slice(0, c))}<span class="marca">${escapar(texto[c] ?? ' ')}</span>${escapar(texto.slice(c + 1))}`;
    }
    // el texto va en su propio span: en un contenedor flex, unos espacios sueltos no se dibujan
    return `<div class="ln${n === linea ? ' mala' : ''}"><span class="num">${numero.format(n)}</span><span>${contenido}</span></div>`;
  });
  const flecha = `<div class="ln"><span class="num"></span><span>${' '.repeat(columna - 1)}<span class="flecha">▲ ${escapar(mensaje)}</span></span></div>`;
  $('#error-codigo').innerHTML = html.join('') + flecha;
}
// FIN PASO 3


// PASO 4: recorrer el árbol con un generador
// nodos() es una función generadora (function*): entrega los nodos de a uno
// con yield, y se pausa hasta que le pidan el siguiente. Para los hijos de
// un objeto o una lista, yield* entrega todo lo que entrega otra llamada a
// nodos(). Cada nodo trae su camino (como $.fotos[3].lugar) y la lista de
// caminos de sus padres. Con un for...of se cuentan los nodos, los niveles
// y los tipos, sin armar ninguna lista enorme.

/** El camino de un hijo: $.fotos, $.fotos[3], $["con espacios"] */
function hijoDe(camino, clave) {
  if (typeof clave === 'number') return `${camino}[${clave}]`;
  return /^[A-Za-z_$][\w$]*$/.test(clave) ? `${camino}.${clave}` : `${camino}[${JSON.stringify(clave)}]`;
}

function tipoDe(valor) {
  if (valor === null) return 'null';
  if (Array.isArray(valor)) return 'lista';
  return { object: 'objeto', string: 'texto', number: 'número', boolean: 'booleano' }[typeof valor];
}

function* nodos(valor, camino = '$', clave = null, nivel = 0, padres = []) {
  yield { valor, camino, clave, nivel, padres };
  if (valor === null || typeof valor !== 'object') return;
  padres.push(camino);
  const lista = Array.isArray(valor);
  for (const [k, hijo] of Object.entries(valor)) {
    const clave = lista ? Number(k) : k;
    yield* nodos(hijo, hijoDe(camino, clave), clave, nivel + 1, padres);
  }
  padres.pop();
}

function pintarEstadisticas() {
  if (estado.datos === undefined) {
    $('#tipos').replaceChildren();
    return;
  }
  let total = 0;
  let profundidad = 0;
  const tipos = {};
  for (const { valor, nivel } of nodos(estado.datos)) {
    total++;
    profundidad = Math.max(profundidad, nivel);
    tipos[tipoDe(valor)] = (tipos[tipoDe(valor)] ?? 0) + 1;
  }
  estado.total = total;
  $('#archivo-detalle').textContent = `${peso(archivoActual().texto)} · ${numero.format(total)} nodos · ${profundidad} niveles`;
  $('#tipos').replaceChildren(...Object.entries(tipos).map(([tipo, cuantos]) => {
    const etiqueta = document.createElement('span');
    etiqueta.textContent = `${tipo} ${numero.format(cuantos)}`;
    return etiqueta;
  }));
}
// FIN PASO 4


// PASO 5: las filas del árbol, con otro generador
// filas() entrega las filas que se ven: un objeto o una lista abiertos dan una
// fila que abre, las de sus hijos y una que cierra; uno cerrado, una sola
// fila con un resumen. Las ramas abiertas se guardan en el Set
// estado.abiertos, por su camino. Cada fila se dibuja con su número, su
// sangría y sus colores; la flecha abre o cierra la rama.

function* filas(valor, camino = '$', clave = null, nivel = 0, ultimo = true) {
  const coma = ultimo ? '' : ',';
  if (valor === null || typeof valor !== 'object') {
    yield { tipo: 'hoja', valor, camino, clave, nivel, coma };
    return;
  }
  if (!estado.abiertos.has(camino)) {
    yield { tipo: 'plegado', valor, camino, clave, nivel, coma };
    return;
  }
  yield { tipo: 'abre', valor, camino, clave, nivel };
  const lista = Array.isArray(valor);
  const claves = Object.keys(valor);
  for (let i = 0; i < claves.length; i++) {
    const k = lista ? i : claves[i];
    yield* filas(valor[claves[i]], hijoDe(camino, k), k, nivel + 1, i === claves.length - 1);
  }
  yield { tipo: 'cierra', valor, camino, clave, nivel, coma };
}

const arbol = $('#arbol');
const relleno = $('#relleno');
const pintadas = $('#pintadas');
const ALTO = 22; // px: el alto de cada fila (el mismo que --alto en estilos.css)

/** Un valor simple, con el color de su tipo */
function valorHtml(valor) {
  if (typeof valor === 'string') return `<span class="s">${escapar(JSON.stringify(valor))}</span>`;
  const clase = { number: 'n', boolean: 'b' }[typeof valor] ?? 'nl';
  return `<span class="${clase}">${escapar(String(valor))}</span>`;
}

/** Un objeto o una lista cerrados: sus dos primeros valores simples, o cuántos elementos tiene */
function resumenHtml(valor) {
  if (Array.isArray(valor)) return `<span class="p">[</span><span class="r"> ${numero.format(valor.length)} ${valor.length === 1 ? 'elemento' : 'elementos'} </span><span class="p">]</span>`;
  const simples = Object.entries(valor).filter(([, v]) => v === null || typeof v !== 'object').slice(0, 2);
  const partes = simples.map(([k, v]) => `<span class="k">${escapar(JSON.stringify(k))}</span><span class="p">: </span>${valorHtml(v)}`);
  return `<span class="p">{ </span>${partes.join('<span class="p">, </span>')}<span class="r">${Object.keys(valor).length > simples.length ? ', …' : ''}</span><span class="p"> }</span>`;
}

function htmlFila(fila, i) {
  const { tipo, valor, clave, nivel } = fila;
  const lista = Array.isArray(valor);
  const nombre = typeof clave === 'string' ? `<span class="k">${escapar(JSON.stringify(clave))}</span><span class="p">: </span>` : '';
  const coma = fila.coma ? '<span class="p">,</span>' : '';
  let contenido;
  if (tipo === 'hoja') contenido = nombre + valorHtml(valor) + coma;
  else if (tipo === 'plegado') contenido = nombre + resumenHtml(valor) + coma;
  else if (tipo === 'abre') contenido = nombre + `<span class="p">${lista ? '[' : '{'}</span>`;
  else contenido = `<span class="p">${lista ? ']' : '}'}</span>` + coma;
  const giro = tipo === 'abre' || tipo === 'plegado'
    ? `<button type="button" class="giro" data-giro aria-expanded="${tipo === 'abre'}" aria-label="${tipo === 'abre' ? 'Cerrar' : 'Abrir'} ${escapar(clave ?? 'la raíz')}"><svg class="icono" aria-hidden="true"><use href="#i-giro" /></svg></button>`
    : '<span class="giro"></span>';
  const nodo = tipo === 'cierra' ? `<span class="nodo">${contenido}</span>` : `<button type="button" class="nodo" data-nodo>${contenido}</button>`;
  // elegida: la fila del nodo y todas las de adentro, hasta su cierre
  const sel = estado.sel;
  const elegida = sel && (fila.camino === sel || fila.camino.startsWith(sel + '.') || fila.camino.startsWith(sel + '[')) ? ' sel' : '';
  return `<div class="fila${elegida}" data-i="${i}" style="--nivel:${nivel}"><span class="num">${numero.format(i + 1)}</span>${giro}${nodo}</div>`;
}

function actualizarFilas() {
  const armando = performance.mark('filas'); // PASO 10
  estado.filas = estado.datos === undefined ? [] : [...filas(estado.datos)];
  performance.measure('filas', { start: armando.startTime }); // PASO 10
  pintarFilas();
}

function pintarFilas() {
  let [desde, hasta] = [0, estado.filas.length];
  [desde, hasta] = ventana(); // PASO 6
  const dibujando = performance.mark('dibujar'); // PASO 10
  relleno.style.height = `${estado.filas.length * ALTO}px`;
  pintadas.style.transform = `translateY(${desde * ALTO}px)`;
  pintadas.innerHTML = estado.filas.slice(desde, hasta).map((fila, k) => htmlFila(fila, desde + k)).join('');
  estado.dibujadas = hasta - desde;
  performance.measure('dibujar', { start: dibujando.startTime }); // PASO 10
}

/** Al abrir otro archivo: la raíz y sus hijos directos, abiertos; nada elegido */
function reiniciarArbol() {
  estado.abiertos = new Set(['$']);
  if (estado.datos !== null && typeof estado.datos === 'object') {
    for (const [k, hijo] of Object.entries(estado.datos)) {
      if (hijo !== null && typeof hijo === 'object') estado.abiertos.add(hijoDe('$', Array.isArray(estado.datos) ? Number(k) : k));
    }
  }
  estado.sel = null;
  arbol.scrollTop = 0;
  actualizarFilas();
  pintarDetalle(null); // PASO 7
}

function alternar(i) {
  const { camino } = estado.filas[i];
  if (estado.abiertos.has(camino)) estado.abiertos.delete(camino);
  else estado.abiertos.add(camino);
  actualizarFilas();
  pintadas.querySelector(`.fila[data-i="${i}"] [data-giro]`)?.focus(); // el foco sigue en la misma flecha
}

arbol.addEventListener('click', (evento) => {
  const fila = evento.target.closest('.fila');
  if (!fila) return;
  if (evento.target.closest('[data-giro]')) alternar(Number(fila.dataset.i));
  else if (evento.target.closest('[data-nodo]')) seleccionar(Number(fila.dataset.i)); // PASO 7
});
// FIN PASO 5


// PASO 6: dibujar solo lo que se ve
// Con 10.000 fotos, el árbol tiene 10.004 filas, y crearlas todas en el DOM
// es lento. La lista virtual dibuja solo las que caben en la pantalla, más
// unas pocas de margen. Un div vacío (#relleno) tiene el alto de todas las
// filas, para que la barra de desplazamiento sea la de verdad, y las filas
// dibujadas se mueven con translateY hasta donde está mirando la persona.

const MARGEN = 12; // filas de más, arriba y abajo, para que no se vean huecos al bajar rápido

function ventana() {
  const desde = Math.max(0, Math.floor(arbol.scrollTop / ALTO) - MARGEN);
  const hasta = Math.min(estado.filas.length, Math.ceil((arbol.scrollTop + arbol.clientHeight) / ALTO) + MARGEN);
  return [desde, hasta];
}

arbol.addEventListener('scroll', pintarFilas);
// FIN PASO 6


// PASO 7: el nodo elegido
// Al tocar una fila, el panel de la derecha muestra el nodo: su camino (listo
// para copiar y usar en JavaScript), su tipo y sus campos. Si tiene un campo
// con una imagen (un texto que termina en .jpg, .png o .webp), la muestra.
// Los botones copian con navigator.clipboard.

const detalle = {
  foto: $('#detalle-foto'),
  ruta: $('#detalle-ruta'),
  titulo: $('#detalle-titulo'),
  tipo: $('#detalle-tipo'),
  campos: $('#detalle-campos'),
  copiarRuta: $('#copiar-ruta'),
  copiarValor: $('#copiar-valor'),
};
const IMAGEN = /^(?!javascript:)[^"<>]+\.(jpe?g|png|webp|gif|avif)$/i;

function seleccionar(i) {
  const fila = estado.filas[i];
  estado.sel = fila.camino;
  pintarFilas();
  // el padre: la fila de arriba más cercana con un nivel menos
  let padre = null;
  for (let j = i - 1; j >= 0; j--) {
    if (estado.filas[j].nivel < fila.nivel) {
      padre = estado.filas[j];
      break;
    }
  }
  pintarDetalle(fila, padre);
}

/** El camino como código: datos.fotos[3].lugar */
const comoCodigo = (camino) => camino.replace(/^\$/, 'datos');

function pintarDetalle(fila, padre = null) {
  detalle.copiarRuta.disabled = detalle.copiarValor.disabled = !fila;
  const roto = Boolean(archivoActual().error);
  detalle.copiarRuta.parentElement.hidden = roto; // sin árbol no hay nada que copiar
  if (!fila) {
    detalle.foto.hidden = true;
    detalle.ruta.textContent = '';
    detalle.titulo.textContent = roto ? 'No hay árbol' : 'Elige un nodo';
    detalle.tipo.textContent = roto ? 'Corrige la línea marcada y vuelve a abrir el archivo.' : 'Toca una fila del árbol para ver su contenido.';
    detalle.campos.replaceChildren();
    return;
  }
  const { valor, clave, camino } = fila;
  const esObjeto = valor !== null && typeof valor === 'object';
  // el título: el campo «lugar» o «nombre», suyo o (si es un valor suelto) de su registro; si no, su clave
  const registro = esObjeto ? valor : padre?.valor ?? {};
  detalle.titulo.textContent = (registro.lugar ?? registro.nombre ?? registro.titulo) || (typeof clave === 'number' ? `[${clave}]` : clave ?? 'raíz');
  detalle.ruta.textContent = comoCodigo(camino);
  const cuantos = esObjeto ? Object.keys(valor).length : 0;
  detalle.tipo.textContent = esObjeto ? `${tipoDe(valor)} · ${numero.format(cuantos)} ${Array.isArray(valor) ? 'elementos' : 'claves'}` : tipoDe(valor);
  const imagen = [valor, ...Object.values(registro)].find((v) => typeof v === 'string' && IMAGEN.test(v));
  detalle.foto.hidden = !imagen;
  if (imagen) detalle.foto.src = imagen;
  detalle.foto.alt = imagen ? `La imagen de ${detalle.titulo.textContent}` : '';
  const pares = esObjeto ? Object.entries(valor).slice(0, 14) : [['valor', valor]];
  detalle.campos.innerHTML = pares.map(([k, v]) => {
    const html = v !== null && typeof v === 'object' ? resumenHtml(v) : valorHtml(v);
    return `<dt>${escapar(Array.isArray(valor) ? `[${k}]` : k)}</dt><dd>${html}</dd>`;
  }).join('');
}

async function copiar(texto, que) {
  try {
    await navigator.clipboard.writeText(texto);
    avisar(`Se copió ${que}.`);
  } catch {
    avisar('El navegador no dejó copiar: selecciona el texto y usa Ctrl+C.');
  }
}

detalle.copiarRuta.addEventListener('click', () => copiar(comoCodigo(estado.sel), 'la ruta'));
detalle.copiarValor.addEventListener('click', () => {
  const fila = estado.filas.find((f) => f.camino === estado.sel);
  copiar(JSON.stringify(fila.valor, null, 2), 'el valor');
});
// FIN PASO 7


// PASO 8: buscar sin congelar la página
// Buscar en 100.000 nodos de una vez traba la página. Con el generador del
// paso 4 se puede hacer de a poco: se piden nodos durante unos 8 ms, se
// muestran los resultados que van saliendo y se le da paso al navegador con
// await, para que dibuje y atienda las teclas. Si la persona escribe otra
// cosa, la búsqueda vieja se abandona en su siguiente pausa.

const buscador = $('#buscar');
const cuenta = $('#buscar-cuenta');
let busqueda = { vuelta: 0, resultados: [], actual: -1, terminada: true };

function coincide(clave, valor, texto) {
  if (typeof clave === 'string' && clave.toLowerCase().includes(texto)) return true;
  return valor !== null && typeof valor !== 'object' && String(valor).toLowerCase().includes(texto);
}

async function buscar(texto) {
  const vuelta = busqueda.vuelta + 1;
  busqueda = { vuelta, resultados: [], actual: -1, terminada: false };
  texto = texto.trim().toLowerCase();
  if (!texto || estado.datos === undefined) {
    busqueda.terminada = true;
    return pintarCuenta();
  }
  const recorrido = nodos(estado.datos);
  for (;;) {
    const hasta = performance.now() + 8;
    let paso;
    while (performance.now() < hasta) {
      for (let k = 0; k < 400 && !(paso = recorrido.next()).done; k++) {
        const { valor, clave, camino, padres } = paso.value;
        if (coincide(clave, valor, texto)) {
          busqueda.resultados.push({ camino, padres: [...padres] }); // padres cambia: se guarda una copia
          if (busqueda.resultados.length === 1) irA(0);
        }
      }
      if (paso.done) break;
    }
    busqueda.terminada = paso.done;
    pintarCuenta();
    if (paso.done) return;
    await new Promise((listo) => setTimeout(listo)); // la pausa: el navegador dibuja y atiende teclas
    if (vuelta !== busqueda.vuelta) return; // llegó otra búsqueda: esta se abandona
  }
}

function pintarCuenta() {
  const { resultados, actual, terminada } = busqueda;
  if (!buscador.value.trim()) cuenta.textContent = '';
  else if (!resultados.length) cuenta.textContent = terminada ? 'sin resultados' : 'buscando…';
  else cuenta.textContent = `${numero.format(actual + 1)} de ${numero.format(resultados.length)}${terminada ? '' : '…'}`;
}

/** Abre las ramas hasta el resultado n, lo elige y lo trae a la vista */
function irA(n) {
  const resultado = busqueda.resultados[n];
  if (!resultado) return;
  busqueda.actual = n;
  for (const padre of resultado.padres) estado.abiertos.add(padre);
  actualizarFilas();
  const i = estado.filas.findIndex((f) => f.camino === resultado.camino && f.tipo !== 'cierra');
  arbol.scrollTop = i * ALTO - arbol.clientHeight / 2;
  seleccionar(i);
  pintarCuenta();
}

function mover(paso) {
  const total = busqueda.resultados.length;
  if (total) irA((busqueda.actual + paso + total) % total);
}

let esperaBusqueda;
buscador.addEventListener('input', () => {
  clearTimeout(esperaBusqueda);
  esperaBusqueda = setTimeout(() => buscar(buscador.value), 150);
});
buscador.addEventListener('keydown', (evento) => {
  if (evento.key !== 'Enter') return;
  evento.preventDefault();
  mover(evento.shiftKey ? -1 : 1);
});
$('#siguiente').addEventListener('click', () => mover(1));
$('#anterior').addEventListener('click', () => mover(-1));
// FIN PASO 8


// PASO 9: abrir tus propios archivos
// Un <input type="file"> o soltar un archivo en el árbol: file.text()
// devuelve su contenido, y el Worker lo lee como a los de ejemplo.

const MAXIMO = 300e6; // bytes: más que esto, el navegador puede quedarse sin memoria

async function agregarArchivo(archivo) {
  if (!archivo) return;
  if (archivo.size > MAXIMO) return avisar('El archivo pesa más de 300 MB: es demasiado para el navegador.');
  estado.archivos.push({ nombre: archivo.name, texto: await archivo.text() });
  abrir(estado.archivos.length - 1);
}

$('#abrir').addEventListener('change', (evento) => {
  agregarArchivo(evento.target.files[0]);
  evento.target.value = ''; // así se puede volver a abrir el mismo
});

const centro = $('#centro');
centro.addEventListener('dragover', (evento) => {
  evento.preventDefault(); // sin esto no se puede soltar
  $('#soltar').hidden = false;
});
centro.addEventListener('dragleave', (evento) => {
  if (!centro.contains(evento.relatedTarget)) $('#soltar').hidden = true;
});
centro.addEventListener('drop', (evento) => {
  evento.preventDefault();
  $('#soltar').hidden = true;
  agregarArchivo(evento.dataTransfer.files[0]);
});
// FIN PASO 9


// PASO 10: medir cuánto tarda cada parte
// performance.mark() pone una marca de tiempo (y la devuelve), y
// performance.measure() mide desde el momento de esa marca hasta ahora.
// Cada medida usa su propia marca: si se abren dos archivos seguidos, una
// medida no se confunde con la marca de la otra. Las líneas de los pasos anteriores que
// terminan en «// PASO 10» marcan y miden: leer, contar, armar las filas y
// dibujarlas. Un PerformanceObserver recibe cada medida y el panel de la
// izquierda las muestra, junto con cuántas filas hay dibujadas.

const tiempos = new Map();
const ms = new Intl.NumberFormat('es', { maximumFractionDigits: 1 });
// «ida y vuelta» tarda más que JSON.parse: suma lo que cuesta copiar el resultado del Worker a la página
const NOMBRES = { leer: 'ida y vuelta al Worker', contar: 'contar nodos', filas: 'armar filas', dibujar: 'dibujar' };

new PerformanceObserver((lista) => {
  for (const medida of lista.getEntries()) {
    if (!(medida.name in NOMBRES)) continue;
    tiempos.set(medida.name, medida.duration);
    performance.clearMeasures(medida.name); // si no, se acumulan para siempre
    performance.clearMarks(medida.name); // la medida ya tomó su inicio: la marca no hace falta
  }
  pintarTiempos();
}).observe({ type: 'measure' });

function pintarTiempos() {
  const html = [...tiempos].map(([nombre, duracion]) => `<div><dt>${NOMBRES[nombre]}</dt><dd>${ms.format(duracion)} ms</dd></div>`);
  html.push(`<div><dt>filas dibujadas</dt><dd>${numero.format(estado.dibujadas ?? 0)} de ${numero.format(estado.filas.length)}</dd></div>`);
  $('#tiempos').innerHTML = html.join('');
}
// FIN PASO 10


// ARRANQUE (desde el PASO 1): abre el primer archivo de ejemplo
arrancar();
