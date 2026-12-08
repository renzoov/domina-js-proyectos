// Lo que la página muestra del servidor (ya está hecho): cada petición a /api, con lo que tardó,
// cuándo salió el primer byte, cuántos bytes mandó, la memoria del proceso mientras tanto y lo
// que anotaron las rutas (el logo antes y después, y cada PDF con sus milisegundos).
// No es parte del generador: es la ventana para verlo trabajar.
import { AsyncLocalStorage } from 'node:async_hooks';

const MAXIMO = 30;
let numero = 0;

/** Las últimas peticiones, la más nueva al final (también las que todavía están en curso) */
export const actividad = [];

// AsyncLocalStorage guarda «la petición de ahora» a lo largo de todo lo que hace, también después
// de un await: así anotar() sabe a qué petición pertenece lo que anota
const enCurso = new AsyncLocalStorage();

/** Lo llaman las rutas: anotar({ logo }) o anotar({ pdf: { archivo, nombre, bytes, ms } }) */
export function anotar(dato) {
  const entrada = enCurso.getStore();
  if (!entrada) return;
  if (dato.logo) entrada.logo = dato.logo;
  if (dato.pdf) entrada.pdfs.push({ ...dato.pdf, listo: desde(entrada) });
}

const desde = (entrada) => Math.round(performance.now() - entrada.inicio);
const megas = () => Math.round(process.memoryUsage().rss / 1e5) / 10;

/** Middleware de Express: anota las peticiones a /api (menos /api/actividad, que es la página mirando) */
export function conRegistro(pedido, respuesta, siguiente) {
  if (!pedido.path.startsWith('/api/') || pedido.path === '/api/actividad') return siguiente();
  const entrada = {
    n: ++numero, hora: Date.now(), metodo: pedido.method, ruta: pedido.originalUrl,
    estado: null, ms: null, primerByte: null, bytes: 0, error: null, enCurso: true,
    logo: null, pdfs: [], memoria: [megas()],
  };
  Object.defineProperty(entrada, 'inicio', { value: performance.now() }); // no sale en el JSON
  actividad.push(entrada);
  if (actividad.length > MAXIMO) actividad.shift();
  const reloj = setInterval(() => entrada.memoria.length < 600 && entrada.memoria.push(megas()), 50);

  // Cada pedazo que sale: el primero marca el primer byte; si es un error en JSON, se guarda el mensaje
  const contar = (datos) => {
    if (!datos?.length) return;
    entrada.primerByte ??= desde(entrada);
    entrada.bytes += datos.length;
    if (respuesta.statusCode >= 400 && /json/.test(String(respuesta.getHeader('content-type')))) {
      try {
        entrada.error = JSON.parse(String(datos)).error;
      } catch {}
    }
  };
  const { write, end } = respuesta;
  respuesta.write = function (datos, ...resto) {
    contar(datos);
    return write.call(this, datos, ...resto);
  };
  respuesta.end = function (datos, ...resto) {
    if (datos && typeof datos !== 'function') contar(datos);
    return end.call(this, datos, ...resto);
  };
  respuesta.on('close', () => {
    clearInterval(reloj);
    entrada.memoria.push(megas());
    entrada.estado = respuesta.writableFinished ? respuesta.statusCode : 499;
    entrada.ms = desde(entrada);
    entrada.enCurso = false;
  });
  return enCurso.run(entrada, siguiente);
}
